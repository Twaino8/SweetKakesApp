// Kitchen conversions. Volumes use US measures (1 cup = 236.6 ml), as in her recipes.

export type Unit = 'tsp' | 'tbsp' | 'floz' | 'cup' | 'ml' | 'l' | 'g' | 'kg' | 'oz' | 'lb'

export const VOLUME: Record<string, number> = { tsp: 4.929, tbsp: 14.787, floz: 29.574, cup: 236.588, ml: 1, l: 1000 } // in ml
export const WEIGHT: Record<string, number> = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592 } // in g

export const UNIT_LABEL: Record<Unit, string> = {
  tsp: 'tsp', tbsp: 'tbsp', floz: 'fl oz', cup: 'cup', ml: 'ml', l: 'litre', g: 'g', kg: 'kg', oz: 'oz', lb: 'lb',
}

/** Grams in one level US cup. */
export const DENSITY: { name: string; gPerCup: number }[] = [
  { name: 'All-purpose flour', gPerCup: 125 },
  { name: 'White sugar', gPerCup: 200 },
  { name: 'Brown sugar (packed)', gPerCup: 213 },
  { name: 'Icing sugar', gPerCup: 120 },
  { name: 'Butter / margarine', gPerCup: 227 },
  { name: 'Cocoa powder', gPerCup: 85 },
  { name: 'Vegetable oil', gPerCup: 218 },
  { name: 'Milk', gPerCup: 240 },
  { name: 'Heavy cream', gPerCup: 238 },
  { name: 'Water', gPerCup: 237 },
  { name: 'Cream cheese', gPerCup: 232 },
  { name: 'Sour cream', gPerCup: 230 },
  { name: 'Honey / syrup', gPerCup: 340 },
  { name: 'Cornstarch', gPerCup: 128 },
  { name: 'Graham cracker crumbs', gPerCup: 100 },
  { name: 'Raisins / currants', gPerCup: 150 },
  { name: 'Chopped nuts', gPerCup: 120 },
  { name: 'Desiccated coconut', gPerCup: 85 },
]

export const isVolume = (u: Unit) => u in VOLUME

/**
 * Convert an amount to every other unit. Volume ↔ weight needs an ingredient,
 * because a cup of flour weighs far less than a cup of sugar.
 */
export function convertAll(amount: number, from: Unit, gPerCup: number | null): { unit: Unit; value: number }[] {
  const out: { unit: Unit; value: number }[] = []
  let ml: number | null = null
  let g: number | null = null
  if (isVolume(from)) {
    ml = amount * VOLUME[from]
    if (gPerCup) g = (ml / VOLUME.cup) * gPerCup
  } else {
    g = amount * WEIGHT[from]
    if (gPerCup) ml = (g / gPerCup) * VOLUME.cup
  }
  if (ml !== null) for (const u of Object.keys(VOLUME) as Unit[]) if (u !== from) out.push({ unit: u, value: ml / VOLUME[u] })
  if (g !== null) for (const u of Object.keys(WEIGHT) as Unit[]) if (u !== from) out.push({ unit: u, value: g / WEIGHT[u] })
  return out
}

/** Friendly number: kitchen fractions for spoons and cups, sensible decimals elsewhere. */
export function nice(value: number, unit: Unit) {
  if (!isFinite(value)) return '—'
  if (unit === 'cup' || unit === 'tsp' || unit === 'tbsp') {
    const whole = Math.floor(value + 1e-9)
    const frac = value - whole
    const fracs: [number, string][] = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']]
    let best = fracs[0]
    for (const f of fracs) if (Math.abs(frac - f[0]) < Math.abs(frac - best[0])) best = f
    if (Math.abs(frac - best[0]) < 0.04) {
      const w = best[0] === 1 ? whole + 1 : whole
      const s = `${w || ''}${best[1]}`
      return s || '0'
    }
  }
  if (value >= 100) return Math.round(value).toLocaleString('en-JM')
  if (value >= 10) return value.toFixed(1).replace(/\.0$/, '')
  if (value >= 1) return value.toFixed(2).replace(/\.?0+$/, '')
  return value.toFixed(3).replace(/\.?0+$/, '')
}

/** Multiplier to scale a round-cake recipe from one pan diameter to another (by area). */
export const panFactor = (fromIn: number, toIn: number) => (toIn * toIn) / (fromIn * fromIn)

export const OVEN: { label: string; f: string; c: string; gas: string }[] = [
  { label: 'Very cool', f: '225–250', c: '110–120', gas: '¼–½' },
  { label: 'Cool', f: '275–300', c: '140–150', gas: '1–2' },
  { label: 'Warm', f: '325', c: '160–170', gas: '3' },
  { label: 'Moderate', f: '350', c: '180', gas: '4' },
  { label: 'Moderately hot', f: '375', c: '190', gas: '5' },
  { label: 'Hot', f: '400–425', c: '200–220', gas: '6–7' },
  { label: 'Very hot', f: '450–475', c: '230–240', gas: '8–9' },
]
