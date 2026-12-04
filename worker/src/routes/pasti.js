import { Hono } from 'hono'
import { familyMiddleware, requireCoach } from '../middleware/auth.js'

/**
 * Pasti mangiati presi dal Ricettario ("Ho mangiato questa"), con le macro già
 * calcolate dal sito. Dati personali: lettura e scrittura solo con il PIN di famiglia. Li legge
 * anche il cruscotto Coach.
 * File su Dropbox: /users/pasti.json →
 *   { voci: [{ id, data, pasto, ricettaId, titolo, porzioni, grammi?, kcal, p, c, f, fib, creato }] }
 * (grammi = peso del piatto, se pesato). Gli avanzi in frigo sono stati tolti il 04/12/2026.
 */
const PATH = '/users/pasti.json'
const KEEP_DAYS = 400
const PASTI = ['Colazione', 'Pranzo', 'Cena', 'Spuntini']
const MACRO_MAX = { kcal: 10000, p: 1000, c: 2000, f: 1000, fib: 500 }

const pasti = new Hono()
pasti.use('*', requireCoach, familyMiddleware)

const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const num = (v, max) => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null
}
const macros = (src) => {
  const out = {}
  for (const [k, max] of Object.entries(MACRO_MAX)) out[k] = num(src?.[k] ?? 0, max)
  return Object.values(out).some((v) => v == null) ? null : out
}

async function load(dbx) {
  const raw = await dbx.readJSON(PATH)
  return { voci: Array.isArray(raw?.voci) ? raw.voci : [] }
}

async function save(dbx, doc) {
  const limite = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10)
  await dbx.createFolderIfNotExists('/users')
  await dbx.writeJSON(PATH, {
    voci: doc.voci.filter((v) => v.data >= limite),
    aggiornato: new Date().toISOString()
  })
}

function nuovaVoce(b, extra = {}) {
  const m = macros(b)
  const porzioni = num(b.porzioni, 50)
  if (!isDay(b.data) || !m || !porzioni) return null
  return {
    id: crypto.randomUUID(),
    data: b.data,
    pasto: PASTI.includes(b.pasto) ? b.pasto : 'Spuntini',
    ricettaId: typeof b.ricettaId === 'string' ? b.ricettaId.slice(0, 80) : null,
    titolo: String(b.titolo || '').trim().slice(0, 140) || 'Ricetta',
    porzioni,
    ...(num(b.grammi, 5000) ? { grammi: Math.round(num(b.grammi, 5000)) } : {}),
    ...m,
    ...extra,
    creato: new Date().toISOString()
  }
}

// GET /api/pasti?da=YYYY-MM-DD&a=YYYY-MM-DD → voci (array)
pasti.get('/', async (c) => {
  const da = c.req.query('da')
  const a = c.req.query('a')
  let { voci } = await load(c.get('dbx'))
  if (isDay(da)) voci = voci.filter((v) => v.data >= da)
  if (isDay(a)) voci = voci.filter((v) => v.data <= a)
  voci.sort((x, y) => (x.data + x.creato < y.data + y.creato ? 1 : -1))
  return c.json({ success: true, data: voci })
})

// POST /api/pasti  { data, pasto, ricettaId, titolo, porzioni, grammi?, kcal, p, c, f, fib }
pasti.post('/', async (c) => {
  const b = await c.req.json().catch(() => null)
  if (!b) return c.json({ error: 'Richiesta non valida' }, 400)
  const voce = nuovaVoce(b)
  if (!voce) return c.json({ error: 'Data, porzioni o macro non valide' }, 400)
  const doc = await load(c.get('dbx'))
  doc.voci.push(voce)
  await save(c.get('dbx'), doc)
  return c.json({ success: true, data: voce }, 201)
})

pasti.delete('/:id', async (c) => {
  const doc = await load(c.get('dbx'))
  const before = doc.voci.length
  doc.voci = doc.voci.filter((v) => v.id !== c.req.param('id'))
  if (doc.voci.length === before) return c.json({ error: 'Voce non trovata' }, 404)
  await save(c.get('dbx'), doc)
  return c.json({ success: true })
})

export default pasti
