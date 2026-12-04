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
