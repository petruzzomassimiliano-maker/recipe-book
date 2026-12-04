import { useEffect, useMemo, useState } from 'react'
import { addPasto } from '../../services/pasti.js'
import { loadMacroEngine, niceGrams, pastoDefault, todayIso } from '../../utils/recipeMacros.js'

const PASTI = ['Colazione', 'Pranzo', 'Cena', 'Spuntini']
const MODES = [
  { id: 'porzioni', label: 'Porzioni', unit: '' },
  { id: 'kcal', label: 'Kcal', unit: 'kcal' },
  { id: 'p', label: 'Proteine', unit: 'g' }
]
const r0 = (n) => Math.round(n ?? 0)
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',')

function Macro({ label, value, unit = 'g', strong = false }) {
  return (
    <div className="rounded-xl bg-stone-50 px-3 py-2 text-center">
      <div className={`tabular-nums ${strong ? 'text-lg font-semibold text-stone-900' : 'text-base font-semibold text-stone-800'}`}>
        {r0(value)}
        <span className="text-xs font-normal text-stone-500"> {unit}</span>
      </div>
      <div className="text-[11px] uppercase tracking-wide text-stone-500">{label}</div>
    </div>
  )
}

/**
 * Valori nutrizionali per porzione, dosi in grammi per quanto mangi (o per un obiettivo
 * di kcal / proteine) e "Ho mangiato questa" → diario letto dal cruscotto Coach.
 */
export default function NutritionSection({ id, recipe, withEdit }) {
  const [engine, setEngine] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [mode, setMode] = useState('porzioni')
  const [value, setValue] = useState('1')
  const [pasto, setPasto] = useState(pastoDefault)
  const [data, setData] = useState(todayIso)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    loadMacroEngine().then(setEngine, (e) => setLoadError(e.message))
  }, [])

  useEffect(() => {
    setMode('porzioni')
    setValue('1')
    setMsg(null)
  }, [recipe.id])

  const a = useMemo(() => (engine ? engine.analyse(recipe) : null), [engine, recipe])

  const porzioni = useMemo(() => {
    if (!a) return 0
    const v = Number(String(value).replace(',', '.'))
    if (!Number.isFinite(v) || v <= 0) return 0
    if (mode === 'porzioni') return Math.min(50, v)
    const per = a.porzione[mode]
    if (!per) return 0
    return Math.min(50, Math.round((v / per) * 20) / 20)
  }, [a, mode, value])

  if (loadError) return null
  if (!a) {
    return (
      <section id={id} className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 scroll-mt-24">
        <h2 className="text-lg font-semibold text-stone-900">Valori nutrizionali</h2>
        <p className="text-sm text-stone-400 mt-2">Calcolo…</p>
      </section>
    )
  }

  const tot = Object.fromEntries(['kcal', 'p', 'c', 'f', 'fib'].map((k) => [k, a.porzione[k] * porzioni]))
  const factor = porzioni / a.porzioni
  const righe = a.righe.filter((r) => r.g != null && r.g > 0)
  const nonQuant = a.righe.filter((r) => r.g == null)
  const avvisi = a.avvisi.length

  const save = withEdit(async () => {
    if (!porzioni) return
    setBusy(true)
    setMsg(null)
    try {
      await addPasto({
        data,
        pasto,
        ricettaId: recipe.id,
        titolo: recipe.title,
        porzioni,
        kcal: tot.kcal,
        p: tot.p,
        c: tot.c,
        f: tot.f,
        fib: tot.fib
      })
      setMsg({ ok: true, text: `Aggiunto: ${pasto.toLowerCase()} ${data === todayIso() ? 'di oggi' : `del ${data.split('-').reverse().join('/')}`}, ${r0(tot.kcal)} kcal.` })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  })

  return (
    <section id={id} className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-stone-900">Valori nutrizionali</h2>
        <span className="text-xs text-stone-500">
          1 porzione su {fmt(a.porzioni)} · stima dagli ingredienti
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 mt-3">
        <Macro label="kcal" value={a.porzione.kcal} unit="" strong />
        <Macro label="Proteine" value={a.porzione.p} />
        <Macro label="Carboidr." value={a.porzione.c} />
        <Macro label="Grassi" value={a.porzione.f} />
        <Macro label="Fibre" value={a.porzione.fib} />
      </div>

      <div className="mt-5 rounded-xl border border-stone-200 p-3 sm:p-4">
        <h3 className="text-sm font-semibold text-stone-800">Quanto ne mangi?</h3>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-stone-200 overflow-hidden" role="radiogroup" aria-label="Calcola per">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                className={`min-h-[40px] px-3 text-sm ${mode === m.id ? 'bg-teal-600 text-white' : 'bg-stone-50 text-stone-700'}`}
                onClick={() => {
                  setMode(m.id)
                  setValue(m.id === 'porzioni' ? '1' : m.id === 'kcal' ? String(r0(a.porzione.kcal / 50) * 50 || 500) : String(r0(a.porzione.p / 5) * 5 || 30))
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5 text-sm text-stone-600">
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={mode === 'porzioni' ? 0.25 : mode === 'kcal' ? 50 : 5}
              className="w-24 rounded-xl border border-stone-200 px-3 py-2 text-base tabular-nums"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-label={mode === 'porzioni' ? 'Porzioni' : mode === 'kcal' ? 'Kcal desiderate' : 'Grammi di proteine desiderati'}
            />
            {MODES.find((m) => m.id === mode).unit}
          </label>
          {mode !== 'porzioni' && porzioni > 0 ? (
            <span className="text-sm text-teal-700">= {fmt(porzioni)} porzioni</span>
          ) : null}
        </div>

        {porzioni > 0 ? (
          <>
            <p className="mt-3 text-sm text-stone-700 tabular-nums">
              <strong>{r0(tot.kcal)} kcal</strong> · P {r0(tot.p)} g · C {r0(tot.c)} g · G {r0(tot.f)} g · fibre {r0(tot.fib)} g
            </p>
            <details className="mt-2">
              <summary className="text-sm text-teal-700 cursor-pointer min-h-[36px] flex items-center">Dosi in grammi per {fmt(porzioni)} porzioni</summary>
              <ul className="mt-1 text-sm divide-y divide-stone-100">
                {righe.map((r, i) => (
                  <li key={i} className="flex justify-between gap-3 py-1.5">
                    <span className="text-stone-700">{r.nome}</span>
                    <span className="tabular-nums font-semibold text-stone-900">{niceGrams(r.g * factor)} g</span>
                  </li>
                ))}
                {nonQuant.map((r, i) => (
                  <li key={`q${i}`} className="flex justify-between gap-3 py-1.5">
                    <span className="text-stone-500">{r.nome}</span>
                    <span className="text-stone-400">{r.quantita}</span>
                  </li>
                ))}
              </ul>
            </details>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select className="rounded-xl border border-stone-200 px-3 py-2 text-sm bg-white min-h-[44px]" value={pasto} onChange={(e) => setPasto(e.target.value)} aria-label="Pasto">
                {PASTI.map((p) => <option key={p}>{p}</option>)}
              </select>
              <input type="date" className="rounded-xl border border-stone-200 px-3 py-2 text-sm min-h-[44px]" value={data} max={todayIso()} onChange={(e) => setData(e.target.value || todayIso())} aria-label="Giorno" />
              <button type="button" className="btn-primary !py-2.5 !px-4 text-sm" onClick={save} disabled={busy}>
                {busy ? 'Salvo…' : 'Ho mangiato questa'}
              </button>
            </div>
            {msg ? <p className={`mt-2 text-sm ${msg.ok ? 'text-teal-700' : 'text-red-600'}`}>{msg.text}</p> : null}
          </>
        ) : null}
      </div>

      {avvisi ? (
        <p className="mt-3 text-xs text-stone-500">
          Valori indicativi: {a.avvisi.slice(0, 3).join('; ')}
          {avvisi > 3 ? ` e altri ${avvisi - 3}` : ''}.
        </p>
      ) : null}
    </section>
  )
}
