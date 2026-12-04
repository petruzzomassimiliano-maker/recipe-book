import { apiFetch } from './api.js'

/** Pasti mangiati dal Ricettario (servono il PIN di famiglia). */
export function listPasti(da) {
  return apiFetch(`/api/pasti${da ? `?da=${encodeURIComponent(da)}` : ''}`)
}

export function addPasto(voce) {
  return apiFetch('/api/pasti', { method: 'POST', body: JSON.stringify(voce) })
}

export function deletePasto(id) {
  return apiFetch(`/api/pasti/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Avanzi in frigo: arrivano insieme ai pasti (GET /api/pasti → { avanzi }). */
export async function listAvanzi() {
  const res = await apiFetch(`/api/pasti?da=${new Date().toISOString().slice(0, 10)}`)
  return res.avanzi || []
}

export function mangiaAvanzo(id, { porzioni = 1, data, pasto }) {
  return apiFetch(`/api/pasti/avanzi/${encodeURIComponent(id)}/mangia`, {
    method: 'POST',
    body: JSON.stringify({ porzioni, data, pasto })
  })
}

export function deleteAvanzo(id) {
  return apiFetch(`/api/pasti/avanzi/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
