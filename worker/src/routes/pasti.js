import { Hono } from 'hono'
import { familyMiddleware, requireEditor } from '../middleware/auth.js'

/**
 * Pasti mangiati presi dal Ricettario ("Ho mangiato questa"), con le macro già calcolate dal sito.
 * Dati personali: lettura e scrittura solo con il PIN di famiglia. Li legge anche il cruscotto Coach.
 * File su Dropbox: /users/pasti.json → { voci: [{ id, data, pasto, ricettaId, titolo, porzioni, kcal, p, c, f, fib, creato }] }
 */
const PATH = '/users/pasti.json'
const KEEP_DAYS = 400
const PASTI = ['Colazione', 'Pranzo', 'Cena', 'Spuntini']

const pasti = new Hono()
pasti.use('*', familyMiddleware, requireEditor)

const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const num = (v, max) => {
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null
}

async function load(dbx) {
  const raw = await dbx.readJSON(PATH)
  return Array.isArray(raw?.voci) ? raw.voci : []
}

async function save(dbx, voci) {
  const limite = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10)
  await dbx.createFolderIfNotExists('/users')
  await dbx.writeJSON(PATH, { voci: voci.filter((v) => v.data >= limite), aggiornato: new Date().toISOString() })
}

// GET /api/pasti?da=YYYY-MM-DD&a=YYYY-MM-DD
pasti.get('/', async (c) => {
  const da = c.req.query('da')
  const a = c.req.query('a')
  let voci = await load(c.get('dbx'))
  if (isDay(da)) voci = voci.filter((v) => v.data >= da)
  if (isDay(a)) voci = voci.filter((v) => v.data <= a)
  voci.sort((x, y) => (x.data + x.creato < y.data + y.creato ? 1 : -1))
  return c.json({ success: true, data: voci })
})

pasti.post('/', async (c) => {
  const b = await c.req.json().catch(() => null)
  if (!b || !isDay(b.data)) return c.json({ error: 'Data non valida' }, 400)
  const voce = {
    id: crypto.randomUUID(),
    data: b.data,
    pasto: PASTI.includes(b.pasto) ? b.pasto : 'Spuntini',
    ricettaId: typeof b.ricettaId === 'string' ? b.ricettaId.slice(0, 80) : null,
    titolo: String(b.titolo || '').trim().slice(0, 140) || 'Ricetta',
    porzioni: num(b.porzioni, 50),
    kcal: num(b.kcal, 10000),
    p: num(b.p, 1000),
    c: num(b.c, 2000),
    f: num(b.f, 1000),
    fib: num(b.fib, 500),
    creato: new Date().toISOString()
  }
  if (voce.porzioni == null || voce.porzioni <= 0 || voce.kcal == null || voce.p == null || voce.c == null || voce.f == null) {
    return c.json({ error: 'Porzioni o macro non valide' }, 400)
  }
  const voci = await load(c.get('dbx'))
  voci.push(voce)
  await save(c.get('dbx'), voci)
  return c.json({ success: true, data: voce }, 201)
})

pasti.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const voci = await load(c.get('dbx'))
  const rest = voci.filter((v) => v.id !== id)
  if (rest.length === voci.length) return c.json({ error: 'Voce non trovata' }, 404)
  await save(c.get('dbx'), rest)
  return c.json({ success: true })
})

export default pasti
