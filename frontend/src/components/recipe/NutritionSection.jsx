import { useEffect, useMemo, useState } from 'react'
import { addPasto } from '../../services/pasti.js'
import { loadMacroEngine, niceGrams, pastoDefault, todayIso } from '../../utils/recipeMacros.js'
import AvanziList from './AvanziList.jsx'

const PASTI = ['Colazione', 'Pranzo', 'Cena', 'Spuntini']
const KEYS = ['kcal', 'p', 'c', 'f', 'fib']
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

/** Ultimo peso cotto e kcal desiderate, ricordati sul dispositivo (per ricetta). */
const mem = {
  get: (k) => { try { return localStorage.getItem(`rb:${k}`) || '' } catch { return '' } },
  set: (k, v) => { try { localStorage.setItem(`rb:${k}`, String(v)) } catch { /* privato */ } }
}

/**
 * Valori nutrizionali per porzione e "Quanto ne mangi?" col metodo a peso:
 * peso cotto totale + peso del piatto → quota della ricetta → macro. Il resto va negli avanzi in grammi.
 * "Senza bilancia" usa le porzioni. "Ho cambiato le dosi" corregge i grammi crudi degli ingredienti.
 * "Ho mangiato questa" → diario letto dal cruscotto Coach.
 */
export default function NutritionSection({ id, recipe }) {
  const [engine, setEngine] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [senzaBilancia, setSenzaBilancia] = useState(false)
  const [cotto, setCotto] = useState('')
  const [piatto, setPiatto] = useState('')
  const [obiettivo, setObiettivo] = useState(() => mem.get('kcalPasto') || '600')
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
    setSenzaBilancia(false)
    setCotto(mem.get(`cotto:${recipe.id}`))
    setPiatto('')
    setMsg(null)
    setSalvaAvanzi(true)
  }, [recipe.id])

  useEffect(resetPesi, [a]) // eslint-disable-line react-hooks/exhaustive-deps

  // tutta la pentola, dai grammi crudi (quelli della ricetta o corretti)
  const { pentola, crudo } = useMemo(() => {
    const tot = zero()
    let g = 0
    per100.forEach((v, i) => {
      if (!v) return
      const q = toNum(pesi[i])
      g += q
      for (const k of KEYS) tot[k] += (v[k] * q) / 100
    })
    return { pentola: tot, crudo: g }
  }, [per100, pesi])

  if (loadError) return null
  if (!a) {
    return (
      <section id={id} className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 scroll-mt-24">
        <h2 className="text-lg font-semibold text-stone-900">Valori nutrizionali</h2>
        <p className="text-sm text-stone-400 mt-2">Calcolo…</p>
      </section>
    )
  }

  // ---- a peso ----
  const gCotto = toNum(cotto)
  const gPiatto = Math.min(toNum(piatto), gCotto || Infinity)
  const per100Cotto = gCotto > 0 ? times(pentola, 100 / gCotto) : null
  const restoG = gCotto > 0 ? Math.max(0, Math.round(gCotto - gPiatto)) : 0
  const kcalObiettivo = toNum(obiettivo)
  const gPerObiettivo = per100Cotto?.kcal > 0 && kcalObiettivo > 0 ? Math.round((kcalObiettivo / per100Cotto.kcal) * 100 / 5) * 5 : null

  // ---- senza bilancia (porzioni) ----
  const nFatte = toNum(fatte)
  const nMangiate = Math.min(toNum(mangiate), nFatte)
  const perPorzione = nFatte > 0 ? times(pentola, 1 / nFatte) : zero()
  const nAvanzi = Math.max(0, Math.round((nFatte - nMangiate) * 100) / 100)

  const quota = senzaBilancia ? (nFatte > 0 ? nMangiate / nFatte : 0) : gCotto > 0 ? gPiatto / gCotto : 0
  const tot = times(pentola, quota)
  const mangia = quota > 0
  const resto = senzaBilancia ? nAvanzi : restoG
  const conAvanzi = salvaAvanzi && (senzaBilancia ? nAvanzi > 0 : restoG >= 20)
  const puoiSalvare = mangia || conAvanzi
  const modificate = a.righe.some((r, i) => per100[i] && !per100[i].trascurabile && String(r.g != null && r.g > 0 ? niceGrams(r.g) : '') !== String(pesi[i] ?? ''))

  const save = async () => {
    if (!puoiSalvare) return
    setBusy(true)
    setMsg(null)
    try {
      const avanzo = !conAvanzi
        ? null
        : senzaBilancia
          ? { porzioni: nAvanzi, perPorzione }
          : { unita: 'g', porzioni: Math.round(restoG) / 100, perPorzione: per100Cotto }
      await addPasto({
        data,
        pasto,
        ricettaId: recipe.id,
        titolo: recipe.title,
        porzioni: mangia ? Math.max(0.01, Math.round(quota * a.porzioni * 100) / 100) : 0,
        ...(!senzaBilancia && mangia ? { grammi: Math.round(gPiatto) } : {}),
        ...tot,
        ...(avanzo ? { avanzo } : {})
      })
      if (!senzaBilancia && gCotto > 0) mem.set(`cotto:${recipe.id}`, Math.round(gCotto))
      const quando = data === todayIso() ? 'di oggi' : `del ${data.split('-').reverse().join('/')}`
      const parti = []
      if (mangia) parti.push(`${pasto.toLowerCase()} ${quando}, ${r0(tot.kcal)} kcal`)
      if (conAvanzi) parti.push(senzaBilancia ? `${fmt(nAvanzi)} porzioni negli avanzi` : `${restoG} g negli avanzi`)
      setMsg({ ok: true, text: `Salvato: ${parti.join(' · ')}.` })
      setPiatto('')
      setRefreshAvanzi((n) => n + 1)
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }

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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-stone-800">Quanto ne mangi?</h3>
          <button
            type="button"
            className="text-sm text-teal-700 underline min-h-[36px]"
            onClick={() => { setSenzaBilancia((v) => !v); setMsg(null) }}
          >
            {senzaBilancia ? 'con la bilancia' : 'senza bilancia'}
          </button>
        </div>

        {senzaBilancia ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-700">
            <label className="inline-flex items-center gap-2">
              Porzioni venute
              <NumInput value={fatte} onChange={setFatte} label="Porzioni venute" step={0.5} className="w-16" />
            </label>
            <label className="inline-flex items-center gap-2">
              Ne mangi
              <NumInput value={mangiate} onChange={setMangiate} label="Porzioni mangiate" step={0.25} className="w-16" />
            </label>
          </div>
        ) : (
          <>
            <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 text-sm text-stone-700 max-w-sm">
              <label htmlFor="rb-cotto">Peso cotto totale</label>
              <span className="inline-flex items-center gap-1">
                <input id="rb-cotto" type="number" inputMode="decimal" min={0} step={10} placeholder={crudo ? String(Math.round(crudo)) : ''}
                  className="w-24 rounded-xl border border-stone-200 px-2.5 py-2 text-base tabular-nums text-right"
                  value={cotto} onChange={(e) => setCotto(e.target.value)} />
                g
              </span>
              <label htmlFor="rb-piatto">Il mio piatto</label>
              <span className="inline-flex items-center gap-1">
                <input id="rb-piatto" type="number" inputMode="decimal" min={0} step={5}
                  className="w-24 rounded-xl border border-stone-200 px-2.5 py-2 text-base tabular-nums text-right"
                  value={piatto} onChange={(e) => setPiatto(e.target.value)} />
                g
              </span>
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              {gCotto > 0
                ? <>Pesa tutto a fine cottura, senza la pentola. 100 g = {r0(per100Cotto.kcal)} kcal · P {r0(per100Cotto.p)} g</>
                : <>Pesa tutto a fine cottura, senza la pentola{crudo ? <> (a crudo erano {Math.round(crudo)} g · <button type="button" className="underline text-teal-700" onClick={() => setCotto(String(Math.round(crudo)))}>usa questo</button>, va bene se non perde o prende acqua)</> : null}.</>}
            </p>
            {gPerObiettivo ? (
              <p className="mt-1 text-xs text-teal-800 flex flex-wrap items-center gap-1">
                Per
                <input type="number" inputMode="numeric" min={0} step={50} aria-label="Kcal che vuoi mangiare"
                  className="w-16 rounded-lg border border-stone-200 px-1.5 py-0.5 text-xs tabular-nums text-right"
                  value={obiettivo} onChange={(e) => { setObiettivo(e.target.value); mem.set('kcalPasto', e.target.value) }} />
                kcal metti <strong>{gPerObiettivo} g</strong> nel piatto
                {gPerObiettivo < gCotto ? null : ' (più di quanto ce n’è)'}
              </p>
            ) : null}
          </>
        )}

        <details className="mt-2" open={modificate || undefined}>
          <summary className="text-sm text-teal-700 cursor-pointer min-h-[36px] flex items-center">
            Ho cambiato le dosi{modificate ? ' (modificate)' : ''}
          </summary>
          <p className="text-xs text-stone-500">
            Grammi <strong>crudi</strong> che hai usato davvero. Cambia solo quelli diversi dalla ricetta; 0 se non l&apos;hai messo.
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
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            Tutta la pentola: {r0(pentola.kcal)} kcal · P {r0(pentola.p)} g
          </p>
        </details>

        {mangia ? (
          <p className="mt-3 text-sm text-stone-700 tabular-nums">
            Mangi: <strong>{r0(tot.kcal)} kcal</strong> · P {r0(tot.p)} g · C {r0(tot.c)} g · G {r0(tot.f)} g · fibre {r0(tot.fib)} g
          </p>
        ) : null}

        {resto > 0 && (senzaBilancia || restoG >= 20) ? (
          <label className="mt-2 flex items-center gap-2 text-sm text-stone-700 min-h-[40px]">
            <input type="checkbox" className="w-5 h-5 accent-teal-600" checked={salvaAvanzi} onChange={(e) => setSalvaAvanzi(e.target.checked)} />
            Metti {senzaBilancia ? `${fmt(nAvanzi)} porzioni` : `i ${restoG} g rimasti`} negli avanzi
          </label>
        ) : null}

        {puoiSalvare ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {mangia ? (
              <>
                <select className="rounded-xl border border-stone-200 px-3 py-2 text-base bg-white min-h-[44px]" value={pasto} onChange={(e) => setPasto(e.target.value)} aria-label="Pasto">
                  {PASTI.map((p) => <option key={p}>{p}</option>)}
                </select>
                <input type="date" className="rounded-xl border border-stone-200 px-3 py-2 text-base min-h-[44px]" value={data} max={todayIso()} onChange={(e) => setData(e.target.value || todayIso())} aria-label="Giorno" />
              </>
            ) : null}
            <button type="button" className="btn-primary !py-2.5 !px-4 text-sm" onClick={save} disabled={busy}>
              {busy ? 'Salvo…' : mangia ? 'Ho mangiato questa' : 'Salva negli avanzi'}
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
