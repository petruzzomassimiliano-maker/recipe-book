import { useEffect, useMemo, useState } from 'react'
import { addPasto } from '../../services/pasti.js'
import { loadMacroEngine, niceGrams, pastoDefault, todayIso } from '../../utils/recipeMacros.js'
import AvanziList from './AvanziList.jsx'

const PASTI = ['Colazione', 'Pranzo', 'Cena', 'Spuntini']
const KEYS = ['kcal', 'p', 'c', 'f', 'fib']
const MODES = [
  { id: 'grammi', label: 'Ho pesato', unit: '' },
  { id: 'porzioni', label: 'Porzioni', unit: '' },
  { id: 'kcal', label: 'Kcal', unit: 'kcal' },
  { id: 'p', label: 'Proteine', unit: 'g' }
]
const r0 = (n) => Math.round(n ?? 0)
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',')
const toNum = (s) => {
  const n = Number(String(s ?? '').replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}
const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]))
const times = (m, f) => Object.fromEntries(KEYS.map((k) => [k, (m[k] || 0) * f]))

function Macro({ label, value, unit = 'g', strong = false }) {
  return (
    <div className="rounded-xl bg-stone-50 px-2 py-2 text-center">
      <div className={`tabular-nums ${strong ? 'text-lg font-semibold text-stone-900' : 'text-base font-semibold text-stone-800'}`}>
        {r0(value)}
        <span className="text-xs font-normal text-stone-500"> {unit}</span>
      </div>
      <div className="text-[11px] uppercase tracking-wide text-stone-500">{label}</div>
    </div>
  )
}

function NumInput({ value, onChange, label, step = 1, className = 'w-20' }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      className={`${className} rounded-xl border border-stone-200 px-2.5 py-2 text-base tabular-nums text-right`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
    />
  )
}

/**
 * Valori nutrizionali per porzione. "Quanto ne mangi?":
 *  - Ho pesato: grammi reali di ogni ingrediente, porzioni venute e mangiate; il resto va negli avanzi
 *  - Porzioni / Kcal / Proteine: dosi in grammi per quanto vuoi mangiare
 * "Ho mangiato questa" → diario letto dal cruscotto Coach.
 */
export default function NutritionSection({ id, recipe, withEdit }) {
  const [engine, setEngine] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [mode, setMode] = useState('grammi')
  const [value, setValue] = useState('1')
  const [pesi, setPesi] = useState([])
  const [fatte, setFatte] = useState('')
  const [mangiate, setMangiate] = useState('1')
  const [salvaAvanzi, setSalvaAvanzi] = useState(true)
  const [pasto, setPasto] = useState(pastoDefault)
  const [data, setData] = useState(todayIso)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [refreshAvanzi, setRefreshAvanzi] = useState(0)

  useEffect(() => {
    loadMacroEngine().then(setEngine, (e) => setLoadError(e.message))
  }, [])

  const a = useMemo(() => (engine ? engine.analyse(recipe) : null), [engine, recipe])

  // per ogni ingrediente: valori per 100 g (null = non riconosciuto)
  const per100 = useMemo(() => {
    if (!engine || !a) return []
    return a.righe.map((r) => {
      const food = r.alimento ? engine.matchFood(r.nome) : null
      if (!food) return null
      const v = engine.per100(food)
      return { ...v, trascurabile: Boolean(food.t) }
    })
  }, [engine, a])

  const resetPesi = () => {
    if (!a) return
    setPesi(a.righe.map((r) => (r.g != null && r.g > 0 ? String(niceGrams(r.g)) : '')))
    setFatte(String(a.porzioni))
    setMangiate('1')
  }

  useEffect(() => {
    setMode('grammi')
    setValue('1')
    setMsg(null)
    setSalvaAvanzi(true)
  }, [recipe.id])

  useEffect(resetPesi, [a]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- modalità "Ho pesato" ----
  const pentola = useMemo(() => {
    const tot = zero()
    per100.forEach((v, i) => {
      if (!v) return
      const g = toNum(pesi[i])
      for (const k of KEYS) tot[k] += (v[k] * g) / 100
    })
    return tot
  }, [per100, pesi])
  const nFatte = toNum(fatte)
  const nMangiate = Math.min(toNum(mangiate), nFatte)
  const perPorzionePesata = nFatte > 0 ? times(pentola, 1 / nFatte) : zero()
  const nAvanzi = Math.max(0, Math.round((nFatte - nMangiate) * 100) / 100)

  // ---- modalità porzioni / kcal / proteine ----
  const porzioni = useMemo(() => {
    if (!a) return 0
    const v = toNum(value)
    if (!v) return 0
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

  const pesato = mode === 'grammi'
  const porzMangiate = pesato ? nMangiate : porzioni
  const tot = pesato ? times(perPorzionePesata, nMangiate) : times(a.porzione, porzioni)
  const conAvanzi = pesato && salvaAvanzi && nAvanzi > 0
  const puoiSalvare = (porzMangiate > 0 && tot.kcal >= 0) || conAvanzi
  const factor = porzioni / a.porzioni
  const righe = a.righe.filter((r) => r.g != null && r.g > 0)
  const nonQuant = a.righe.filter((r) => r.g == null)

  const save = withEdit(async () => {
    if (!puoiSalvare) return
    setBusy(true)
    setMsg(null)
    try {
      await addPasto({
        data,
        pasto,
        ricettaId: recipe.id,
        titolo: recipe.title,
        porzioni: porzMangiate,
        ...tot,
        ...(conAvanzi ? { avanzo: { porzioni: nAvanzi, perPorzione: perPorzionePesata } } : {})
      })
      const quando = data === todayIso() ? 'di oggi' : `del ${data.split('-').reverse().join('/')}`
      const parti = []
      if (porzMangiate > 0) parti.push(`${pasto.toLowerCase()} ${quando}, ${r0(tot.kcal)} kcal`)
      if (conAvanzi) parti.push(`${fmt(nAvanzi)} porzioni negli avanzi`)
      setMsg({ ok: true, text: `Salvato: ${parti.join(' · ')}.` })
      setRefreshAvanzi((n) => n + 1)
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

      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mt-3">
        <Macro label="kcal" value={a.porzione.kcal} unit="" strong />
        <Macro label="Prot." value={a.porzione.p} />
        <Macro label="Carb." value={a.porzione.c} />
        <Macro label="Grassi" value={a.porzione.f} />
        <Macro label="Fibre" value={a.porzione.fib} />
      </div>

      <AvanziList
        ricettaId={recipe.id}
        refreshKey={refreshAvanzi}
        title="Ne hai in frigo"
        wrap={(x) => <div className="mt-4 rounded-xl bg-teal-50/60 border border-teal-100 p-3">{x}</div>}
      />

      <div className="mt-4 rounded-xl border border-stone-200 p-3 sm:p-4">
        <h3 className="text-sm font-semibold text-stone-800">Quanto ne mangi?</h3>
        <div className="mt-2 flex flex-wrap rounded-xl border border-stone-200 overflow-hidden w-fit" role="radiogroup" aria-label="Calcola per">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              className={`min-h-[40px] px-3 text-sm ${mode === m.id ? 'bg-teal-600 text-white' : 'bg-stone-50 text-stone-700'}`}
              onClick={() => {
                setMode(m.id)
                setMsg(null)
                if (m.id !== 'grammi') {
                  setValue(m.id === 'porzioni' ? '1' : m.id === 'kcal' ? String(r0(a.porzione.kcal / 50) * 50 || 500) : String(r0(a.porzione.p / 5) * 5 || 30))
                }
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        {pesato ? (
          <>
            <p className="mt-3 text-xs text-stone-500">
              Grammi <strong>crudi</strong> di tutto quello che hai cucinato. Cambia solo quelli diversi dalla ricetta; 0 se non l&apos;hai messo.
              {' '}
              <button type="button" className="underline text-teal-700" onClick={resetPesi}>ripristina</button>
            </p>
            <ul className="mt-1 divide-y divide-stone-100">
              {a.righe.map((r, i) => {
                const v = per100[i]
                return (
                  <li key={i} className="flex items-center gap-3 py-1.5">
                    <span className="min-w-0 flex-1 text-[15px] text-stone-800">
                      {r.nome}
                      {!v ? <span className="block text-xs text-amber-700">non riconosciuto: non conteggiato</span> : null}
                      {v && r.g == null && !v.trascurabile ? <span className="block text-xs text-stone-400">ricetta: {r.quantita}</span> : null}
                    </span>
                    {v && !v.trascurabile ? (
                      <span className="inline-flex items-center gap-1 text-sm text-stone-500">
                        <NumInput
                          value={pesi[i] ?? ''}
                          onChange={(val) => setPesi((p) => p.map((x, j) => (j === i ? val : x)))}
                          label={`Grammi di ${r.nome}`}
                        />
                        g
                      </span>
                    ) : v ? (
                      <span className="text-xs text-stone-400">trascurabile</span>
                    ) : null}
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-sm text-stone-600 tabular-nums">
              Tutta la pentola: <strong>{r0(pentola.kcal)} kcal</strong> · P {r0(pentola.p)} g
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-700">
              <label className="inline-flex items-center gap-2">
                Porzioni venute
                <NumInput value={fatte} onChange={setFatte} label="Porzioni venute" step={0.5} className="w-16" />
              </label>
              <label className="inline-flex items-center gap-2">
                Ne mangi ora
                <NumInput value={mangiate} onChange={setMangiate} label="Porzioni mangiate ora" step={0.25} className="w-16" />
              </label>
            </div>
            {nFatte > 0 ? (
              <p className="mt-2 text-xs text-stone-500 tabular-nums">
                1 porzione = {r0(perPorzionePesata.kcal)} kcal · P {r0(perPorzionePesata.p)} g · C {r0(perPorzionePesata.c)} g · G {r0(perPorzionePesata.f)} g
              </p>
            ) : null}
            {nAvanzi > 0 ? (
              <label className="mt-2 flex items-center gap-2 text-sm text-stone-700 min-h-[40px]">
                <input type="checkbox" className="w-5 h-5 accent-teal-600" checked={salvaAvanzi} onChange={(e) => setSalvaAvanzi(e.target.checked)} />
                Metti {fmt(nAvanzi)} porzioni negli avanzi
              </label>
            ) : null}
          </>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-sm text-stone-600">
                <NumInput
                  value={value}
                  onChange={setValue}
                  step={mode === 'porzioni' ? 0.25 : mode === 'kcal' ? 50 : 5}
                  className="w-24"
                  label={mode === 'porzioni' ? 'Porzioni' : mode === 'kcal' ? 'Kcal desiderate' : 'Grammi di proteine desiderati'}
                />
                {MODES.find((m) => m.id === mode).unit}
              </label>
              {mode !== 'porzioni' && porzioni > 0 ? (
                <span className="text-sm text-teal-700">= {fmt(porzioni)} porzioni</span>
              ) : null}
            </div>
            {porzioni > 0 ? (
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
            ) : null}
          </>
        )}

        {porzMangiate > 0 ? (
          <p className="mt-3 text-sm text-stone-700 tabular-nums">
            Mangi: <strong>{r0(tot.kcal)} kcal</strong> · P {r0(tot.p)} g · C {r0(tot.c)} g · G {r0(tot.f)} g · fibre {r0(tot.fib)} g
          </p>
        ) : null}

        {puoiSalvare ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {porzMangiate > 0 ? (
              <>
                <select className="rounded-xl border border-stone-200 px-3 py-2 text-base bg-white min-h-[44px]" value={pasto} onChange={(e) => setPasto(e.target.value)} aria-label="Pasto">
                  {PASTI.map((p) => <option key={p}>{p}</option>)}
                </select>
                <input type="date" className="rounded-xl border border-stone-200 px-3 py-2 text-base min-h-[44px]" value={data} max={todayIso()} onChange={(e) => setData(e.target.value || todayIso())} aria-label="Giorno" />
              </>
            ) : null}
            <button type="button" className="btn-primary !py-2.5 !px-4 text-sm" onClick={save} disabled={busy}>
              {busy ? 'Salvo…' : porzMangiate > 0 ? 'Ho mangiato questa' : 'Salva negli avanzi'}
            </button>
          </div>
        ) : null}
        {msg ? <p className={`mt-2 text-sm ${msg.ok ? 'text-teal-700' : 'text-red-600'}`}>{msg.text}</p> : null}
      </div>

      {a.avvisi.length ? (
        <p className="mt-3 text-xs text-stone-500">
          Valori indicativi: {a.avvisi.slice(0, 3).join('; ')}
          {a.avvisi.length > 3 ? ` e altri ${a.avvisi.length - 3}` : ''}.
        </p>
      ) : null}
    </section>
  )
}
