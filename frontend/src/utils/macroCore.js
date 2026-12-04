// GENERATO da skills/piano-macro/scripts/build-web.mjs: non modificare a mano.
/**
 * Calcolo delle macro di una ricetta dagli ingredienti. Puro JavaScript, senza dipendenze:
 * lo usano sia lo script macro.mjs (Node) sia il sito Ricettario (browser).
 * FONTE UNICA: skills/piano-macro/scripts/core.mjs. La copia nel frontend si rigenera con
 *   node skills/piano-macro/scripts/build-web.mjs
 *
 * createMacro(usda, alimenti) → { fold, matchFood, per100, analyse }
 *   usda: { fdc_id: [desc, kcal, p, fat, carb_totali, fibre, …] }  alimenti: data/alimenti.json
 */
export function createMacro(USDA, ALIMENTI) {
  const FOODS = { ...ALIMENTI }
  const DEF = FOODS._info.unita_default
  delete FOODS._info

  const fold = (s) =>
    String(s ?? '')
      .toLowerCase()
      .replace(/&frac12;/g, ' ½ ')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[’'`]/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/[^a-z0-9½%.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  const ALIASES = Object.entries(FOODS)
    .flatMap(([key, f]) => f.a.map((a) => ({ key, alias: fold(a) })))
    .sort((x, y) => y.alias.length - x.alias.length)

  function matchFood(name) {
    const n = ` ${fold(name)} `
    const hit = ALIASES.find(({ alias }) => n.includes(` ${alias} `))
    return hit ? { key: hit.key, ...FOODS[hit.key] } : null
  }

  /** per 100 g: { kcal, p, f, c (disponibili, senza fibre), fib, fonte } */
  function per100(food) {
    if (food.t) return { kcal: 0, p: 0, f: 0, c: 0, fib: 0, fonte: 'trascurabile' }
    const v = food.v || USDA[food.fdc]?.slice(1, 6)
    if (!v) throw new Error(`Valori mancanti per ${food.key} (fdc ${food.fdc})`)
    const [kcal, p, f, ct, fib] = v.map((x) => x ?? 0)
    return { kcal, p, f, c: Math.max(0, ct - fib), fib, fonte: food.v ? 'stima' : `USDA ${food.fdc}` }
  }

  function parseQty(q, name) {
    let s = String(q ?? '').trim().toLowerCase()
    if (!s) {
      // "succo di limone ½" → quantity inside the name
      const m = fold(name).match(/(?:^| )(½|\d+(?:[.,]\d+)?)(?: |$)/)
      if (m && !/foglie/.test(fold(name))) s = m[1]
    }
    if (!s || /q\.?\s*b/.test(s)) return null
    s = s.replace('½', '0.5').replace(',', '.')
    const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/)
    if (frac) return Number(frac[1]) / Number(frac[2])
    const range = s.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/)
    if (range) return (Number(range[1]) + Number(range[2])) / 2
    const n = parseFloat(s)
    return Number.isFinite(n) ? n : null
  }

  const UNIT_IN_NAME = /^(bicchier[ei]|cucchiai[a-z]*|cucchian[a-z]*|fett[a-z]*)\b/

  /** grams of one ingredient line for the WHOLE recipe; null = non quantificabile */
  function grams(ing, food, servings) {
    let unit = fold(ing.unit)
    if (!unit) unit = (fold(ing.name).match(UNIT_IN_NAME) || [])[1] || ''
    const q = parseQty(ing.quantity, ing.name)
    const ml = food.ml || 1
    if (q == null) {
      if (food.t) return { g: 0 }
      if (food.qb != null) return { g: food.qb * servings, nota: `q.b. stimato ${food.qb} g/porz.` }
      return { g: null, nota: 'q.b. senza stima' }
    }
    const per = (g) => ({ g: q * g })
    if (/^(g|gr|grammi)$/.test(unit)) return per(1)
    if (/^(kg|chili)$/.test(unit)) return per(1000)
    if (/^ml$/.test(unit)) return per(ml)
    if (/^cl$/.test(unit)) return per(10 * ml)
    if (/^(l|lt|litri?)$/.test(unit)) return per(1000 * ml)
    if (/^cucchiain|^cucchian/.test(unit)) return per(food.cc ?? DEF.cc * ml)
    if (/^cucchiai/.test(unit)) return per((food.cs ?? DEF.cs * ml) * (/abbondant/.test(unit) ? 1.3 : 1))
    if (/^pizzic/.test(unit)) return per(DEF.pizzico)
    if (/^spicch/.test(unit)) return per(food.pz ?? DEF.spicchio)
    if (/^bicchier/.test(unit)) return per(DEF.bicchiere_ml * ml)
    if (/^tazz/.test(unit)) return per(DEF.tazza_ml * ml)
    if (food.t) return { g: 0 }
    if (/^(mazzett|ciuffett|rametti?|rametto|foglie)/.test(unit)) return { g: 0 }
    if (food.pz != null) return per(food.pz)
    return { g: null, nota: `unità "${ing.unit || '—'}" senza peso per ${food.key}` }
  }

  function analyse(recipe) {
    const servingsRaw = Number(recipe.metadata?.servings ?? recipe.servings)
    const servings = servingsRaw > 0 ? servingsRaw : 1
    const rows = []
    const tot = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 }
    const avvisi = []
    if (!(servingsRaw > 0)) avvisi.push('porzioni non indicate: considerata 1')
    for (const ing of recipe.ingredients || []) {
      const food = matchFood(ing.name)
      const row = { nome: ing.name, quantita: [ing.quantity, ing.unit].filter(Boolean).join(' ') || 'q.b.', sezione: ing.section || null }
      if (!food) {
        row.nota = 'ingrediente non riconosciuto'
        avvisi.push(`non riconosciuto: ${ing.name}`)
        rows.push(row)
        continue
      }
      const { g, nota } = grams(ing, food, servings)
      row.alimento = food.key
      if (nota) row.nota = nota
      if (g == null) {
        if (!food.t) avvisi.push(`non quantificato: ${ing.name} (${row.quantita})`)
        rows.push(row)
        continue
      }
      const v = per100(food)
      row.g = Math.round(g * 10) / 10
      row.fonte = v.fonte
      for (const k of Object.keys(tot)) {
        row[k] = (v[k] * g) / 100
        tot[k] += row[k]
      }
      if (food.nota && !food.t) row.nota = [row.nota, food.nota].filter(Boolean).join('; ')
      rows.push(row)
    }
    const porz = Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, v / servings]))
    return { id: recipe.id, titolo: recipe.title, porzioni: servings, righe: rows, totale: tot, porzione: porz, avvisi }
  }

  return { fold, matchFood, per100, analyse }
}
