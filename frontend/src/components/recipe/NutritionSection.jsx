import { useEffect, useMemo, useState } from 'react'
import { loadMacroEngine } from '../../utils/recipeMacros.js'

const r0 = (n) => Math.round(n ?? 0)
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',')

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

/** Valori nutrizionali per porzione, stimati dagli ingredienti. Visibili a tutti. */
export default function NutritionSection({ id, recipe }) {
  const [engine, setEngine] = useState(null)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    loadMacroEngine().then(setEngine, (e) => setLoadError(e.message))
  }, [])

  const a = useMemo(() => (engine ? engine.analyse(recipe) : null), [engine, recipe])

  if (loadError) return null
  if (!a) {
    return (
      <section id={id} className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 scroll-mt-24">
        <h2 className="text-lg font-semibold text-stone-900">Valori nutrizionali</h2>
        <p className="text-sm text-stone-400 mt-2">Calcolo…</p>
      </section>
    )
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

      {a.avvisi.length ? (
        <p className="mt-3 text-xs text-stone-500">
          Valori indicativi: {a.avvisi.slice(0, 3).join('; ')}
          {a.avvisi.length > 3 ? ` e altri ${a.avvisi.length - 3}` : ''}.
        </p>
      ) : null}
    </section>
  )
}
