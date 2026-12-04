/**
 * Macro di una ricetta calcolate dagli ingredienti (database USDA, vedi skills/piano-macro).
 * I dati (~16 KB) si caricano solo quando serve.
 */
let enginePromise = null

export function loadMacroEngine() {
  if (!enginePromise) {
    enginePromise = Promise.all([import('../data/nutrienti.json'), import('./macroCore.js')]).then(
      ([data, core]) => {
        const { usda, alimenti } = data.default || data
        return core.createMacro(usda, alimenti)
      }
    )
  }
  return enginePromise
}

/** Grammi "da ricetta": 1 g sotto i 10 g, 5 g sopra i 100 g. */
export function niceGrams(g) {
  if (g == null) return null
  if (g < 10) return Math.max(0.5, Math.round(g * 2) / 2)
  if (g < 100) return Math.round(g)
  return Math.round(g / 5) * 5
}

export function pastoDefault(d = new Date()) {
  const h = d.getHours()
  if (h < 11) return 'Colazione'
  if (h < 15) return 'Pranzo'
  if (h < 18) return 'Spuntini'
  return 'Cena'
}

export function todayIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
