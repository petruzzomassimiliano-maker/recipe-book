import { apiFetch } from './api.js'
import { useAuthStore } from '../store/authStore.js'

/** Pasti e avanzi: dati personali, servono il token Coach (PIN Coach), non il PIN di famiglia. */
function coachFetch(path, options = {}) {
  const { coachToken } = useAuthStore.getState()
  return apiFetch(path, { ...options, headers: { ...(options.headers || {}), Authorization: `Bearer ${coachToken || ''}` } })
}

export async function unlockCoach(pin) {
  const res = await apiFetch('/api/auth/coach-unlock', { method: 'POST', body: JSON.stringify({ pin }) })
  useAuthStore.getState().setCoachToken(res.data.token)
  return true
}

export function listPasti(da) {
  return coachFetch(`/api/pasti${da ? `?da=${encodeURIComponent(da)}` : ''}`)
}

export function addPasto(voce) {
  return coachFetch('/api/pasti', { method: 'POST', body: JSON.stringify(voce) })
}

export function deletePasto(id) {
  return coachFetch(`/api/pasti/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Avanzi in frigo: arrivano insieme ai pasti (GET /api/pasti → { avanzi }). */
export async function listAvanzi() {
  const res = await coachFetch(`/api/pasti?da=${new Date().toISOString().slice(0, 10)}`)
  return res.avanzi || []
}

export function mangiaAvanzo(id, { porzioni = 1, data, pasto }) {
  return coachFetch(`/api/pasti/avanzi/${encodeURIComponent(id)}/mangia`, {
    method: 'POST',
    body: JSON.stringify({ porzioni, data, pasto })
  })
}

export function deleteAvanzo(id) {
  return coachFetch(`/api/pasti/avanzi/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
