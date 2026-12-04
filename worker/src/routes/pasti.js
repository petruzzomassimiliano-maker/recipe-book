import { Hono } from 'hono'
import { familyMiddleware, requireCoach } from '../middleware/auth.js'

/**
 * Pasti mangiati presi dal Ricettario ("Ho mangiato questa") e avanzi in frigo, con le macro già
 * calcolate dal sito. Dati personali: lettura e scrittura solo con il PIN di famiglia. Li legge
 * anche il cruscotto Coach.
 * File su Dropbox: /users/pasti.json →
 *   { voci:   [{ id, data, pasto, ricettaId, titolo, porzioni, kcal, p, c, f, fib, avanzoId?, creato }],
 *     avanzi: [{ id, ricettaId, titolo, porzioni, perPorzione: { kcal, p, c, f, fib }, unita?, creato }] }
 * Avanzi pesati (unita: 'g'): porzioni = etti rimasti (grammi / 100), perPorzione = macro per 100 g.
 * Le voci possono avere grammi (peso del piatto).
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
const r1 = (n) => Math.round(n * 10) / 10

async function load(dbx) {
  const raw = await dbx.readJSON(PATH)
  return {
    voci: Array.isArray(raw?.voci) ? raw.voci : [],
    avanzi: Array.isArray(raw?.avanzi) ? raw.avanzi : []
  }
}

async function save(dbx, doc) {
  const limite = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10)
  await dbx.createFolderIfNotExists('/users')
  await dbx.writeJSON(PATH, {
    voci: doc.voci.filter((v) => v.data >= limite),
    avanzi: doc.avanzi.filter((a) => a.porzioni > 0.01),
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

// GET /api/pasti?da=YYYY-MM-DD&a=YYYY-MM-DD → voci (array); avanzi a parte
pasti.get('/', async (c) => {
  const da = c.req.query('da')
  const a = c.req.query('a')
  let { voci, avanzi } = await load(c.get('dbx'))
  if (isDay(da)) voci = voci.filter((v) => v.data >= da)
  if (isDay(a)) voci = voci.filter((v) => v.data <= a)
  voci.sort((x, y) => (x.data + x.creato < y.data + y.creato ? 1 : -1))
  return c.json({ success: true, data: voci, avanzi })
})

// POST /api/pasti  { data, pasto, ricettaId, titolo, porzioni, kcal, p, c, f, fib, avanzo?: { porzioni, perPorzione } }
pasti.post('/', async (c) => {
  const b = await c.req.json().catch(() => null)
  if (!b) return c.json({ error: 'Richiesta non valida' }, 400)
  const doc = await load(c.get('dbx'))
  let voce = null
  if (Number(b.porzioni) > 0) {
    voce = nuovaVoce(b)
    if (!voce) return c.json({ error: 'Data, porzioni o macro non valide' }, 400)
    doc.voci.push(voce)
  }
  let avanzo = null
  if (b.avanzo) {
    const porzioni = num(b.avanzo.porzioni, 50)
    const per = macros(b.avanzo.perPorzione)
    if (!porzioni || !per) return c.json({ error: 'Avanzo non valido' }, 400)
    avanzo = {
      id: crypto.randomUUID(),
      ricettaId: typeof b.ricettaId === 'string' ? b.ricettaId.slice(0, 80) : null,
      titolo: String(b.titolo || '').trim().slice(0, 140) || 'Ricetta',
      porzioni,
      perPorzione: per,
      ...(b.avanzo.unita === 'g' ? { unita: 'g' } : {}),
      creato: new Date().toISOString()
    }
    doc.avanzi.push(avanzo)
  }
  if (!voce && !avanzo) return c.json({ error: 'Niente da salvare' }, 400)
  await save(c.get('dbx'), doc)
  return c.json({ success: true, data: voce, avanzo }, 201)
})

// POST /api/pasti/avanzi/:id/mangia  { porzioni, data, pasto }
pasti.post('/avanzi/:id/mangia', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  const doc = await load(c.get('dbx'))
  const av = doc.avanzi.find((a) => a.id === c.req.param('id'))
  if (!av) return c.json({ error: 'Avanzo non trovato' }, 404)
  const porzioni = Math.min(num(b.porzioni ?? 1, 50) || 0, av.porzioni)
  if (!porzioni) return c.json({ error: 'Porzioni non valide' }, 400)
  const tot = Object.fromEntries(Object.entries(av.perPorzione).map(([k, v]) => [k, r1(v * porzioni)]))
  const grammi = av.unita === 'g' ? Math.round(porzioni * 100) : null
  const voce = nuovaVoce({ ...b, ...tot, porzioni, grammi, ricettaId: av.ricettaId, titolo: av.titolo }, { avanzoId: av.id })
  if (!voce) return c.json({ error: 'Data non valida' }, 400)
  doc.voci.push(voce)
  av.porzioni = Math.round((av.porzioni - porzioni) * 100) / 100
  await save(c.get('dbx'), doc)
  return c.json({ success: true, data: voce, avanzo: av.porzioni > 0.01 ? av : null }, 201)
})

// DELETE /api/pasti/avanzi/:id  (buttato o regalato)
pasti.delete('/avanzi/:id', async (c) => {
  const doc = await load(c.get('dbx'))
  const before = doc.avanzi.length
  doc.avanzi = doc.avanzi.filter((a) => a.id !== c.req.param('id'))
  if (doc.avanzi.length === before) return c.json({ error: 'Avanzo non trovato' }, 404)
  await save(c.get('dbx'), doc)
  return c.json({ success: true })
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
