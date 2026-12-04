import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCoachAccess } from '../../store/authStore.js'
import { deleteAvanzo, listAvanzi, mangiaAvanzo } from '../../services/pasti.js'
import { pastoDefault, todayIso } from '../../utils/recipeMacros.js'

const r0 = (n) => Math.round(n ?? 0)
const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',')
const giorni = (iso) => {
  const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5)
  return d <= 0 ? 'oggi' : d === 1 ? 'ieri' : `${d} giorni fa`
}

/**
 * Avanzi in frigo: "Ne mangio 1" li segna come pasto di adesso. Solo con il PIN Coach.
 * ricettaId → solo gli avanzi di quella ricetta. refreshKey → ricarica quando cambia.
 */
export default function AvanziList({ ricettaId = null, refreshKey = 0, title = 'Avanzi in frigo', showLinks = false, wrap = (x) => x }) {
  const { hasCoach: canEdit } = useCoachAccess()
  const [avanzi, setAvanzi] = useState([])
  const [busy, setBusy] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = useCallback(() => {
    if (!canEdit) return
    listAvanzi().then(
      (all) => setAvanzi(ricettaId ? all.filter((a) => a.ricettaId === ricettaId) : all),
      () => setAvanzi([])
    )
  }, [canEdit, ricettaId])

  useEffect(load, [load, refreshKey])

  if (!canEdit || !avanzi.length) return null

  const mangia = async (a) => {
    setBusy(a.id)
    setMsg(null)
    const pasto = pastoDefault()
    try {
      await mangiaAvanzo(a.id, { porzioni: Math.min(1, a.porzioni), data: todayIso(), pasto })
      setMsg(`Segnato: ${a.titolo}, ${pasto.toLowerCase()} di oggi (${r0(a.perPorzione.kcal * Math.min(1, a.porzioni))} kcal).`)
      load()
    } catch (err) {
      setMsg(err.message)
    } finally {
      setBusy(null)
    }
  }

  const butta = async (a) => {
    if (!window.confirm(`Togliere “${a.titolo}” dagli avanzi (buttato o regalato)?`)) return
    setBusy(a.id)
    try {
      await deleteAvanzo(a.id)
      load()
    } catch (err) {
      setMsg(err.message)
    } finally {
      setBusy(null)
    }
  }

  return wrap(
    <div>
      <h3 className="text-sm font-semibold text-stone-800">{title}</h3>
      <ul className="mt-1 divide-y divide-stone-100">
        {avanzi.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
            <span className="min-w-0 flex-1">
              {showLinks && a.ricettaId ? (
                <Link to={`/recipes/${a.ricettaId}`} className="block text-[15px] text-stone-800 underline-offset-2 hover:underline">{a.titolo}</Link>
              ) : (
                <span className="block text-[15px] text-stone-800">{a.titolo}</span>
              )}
              <span className="block text-xs text-stone-500 tabular-nums">
                {fmt(a.porzioni)} porz. · {r0(a.perPorzione.kcal)} kcal e P {r0(a.perPorzione.p)} g a porzione · {giorni(a.creato)}
              </span>
            </span>
            <button type="button" className="btn-primary !py-2 !px-3 text-sm" disabled={busy === a.id} onClick={() => mangia(a)}>
              Ne mangio {a.porzioni < 1 ? fmt(a.porzioni) : 1}
            </button>
            <button type="button" className="btn-secondary !py-2 !px-3 text-sm" disabled={busy === a.id} onClick={() => butta(a)} aria-label={`Togli ${a.titolo} dagli avanzi`}>
              Togli
            </button>
          </li>
        ))}
      </ul>
      {msg ? <p className="mt-1 text-sm text-teal-700">{msg}</p> : null}
    </div>
  )
}
