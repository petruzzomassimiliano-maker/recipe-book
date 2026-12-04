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
