import type { Pt } from '../../battle/art'
import { at, Batch, disc, fill, line, poly, puff, stroke, tint, type Ink, type Rng } from './draw'

/**
 * Araucárias da Réplica. A copa muda com a idade e com o lugar: a nova é um cone de verticilos regulares, do chão à ponta; a
 * adulta perde os galhos de baixo e abre em cúpula ou em taça, com as pontas todas na mesma altura; a de campo aberto fica em
 * andares separados; e a velha é torta, falhada, com galho seco.
 */
export type Habit = 'cup' | 'dome' | 'tiers' | 'young' | 'old'
type Form = {
  // Onde a copa começa e acaba, em fração da altura a partir do topo.
  bare: number; tip: number; whorls: number; n: number
  // Alcance e subida da ponta do galho por verticilo (t = 0 no de baixo, 1 no de cima).
  reach: (t: number) => number; rise: (t: number) => number
  // Almofadas ao longo do galho: posição e tamanho; pad é a base do tamanho, em fração da copa.
  pads: [number, number][]; pad: number
  gaps?: number; skew?: number; dead?: number; tone?: string
}
const FORMS: Record<Habit, Form> = {
  cup: { bare: 0.5, tip: 0.13, whorls: 5, n: 12, reach: (t) => 0.78 + 0.3 * t - 0.5 * t ** 4, rise: (t) => 0.31 - 0.25 * t, pads: [[1, 1], [0.9, 0.72]], pad: 0.07, tone: '#3F6B4E' },
  dome: { bare: 0.42, tip: 0.05, whorls: 6, n: 11, reach: (t) => 0.9 + 0.1 * Math.sin(t * 3) - 0.6 * t ** 2.4, rise: (t) => 0.06 + 0.035 * t, pads: [[1, 1], [0.86, 0.8], [0.66, 0.55]], pad: 0.078 },
  tiers: { bare: 0.6, tip: 0.05, whorls: 5, n: 10, reach: (t) => 1 - 0.62 * t, rise: (t) => 0.03 + 0.02 * t, pads: [[1, 0.86], [0.86, 0.8], [0.7, 0.6]], pad: 0.074, tone: '#2F5F5A' },
  young: { bare: 0.9, tip: 0.02, whorls: 11, n: 9, reach: (t) => 1.02 - 0.94 * t ** 0.9, rise: (t) => 0.012 + 0.03 * t, pads: [[1, 0.8], [0.76, 0.86], [0.52, 0.74], [0.3, 0.5]], pad: 0.088, tone: '#7FA24C' },
  old: { bare: 0.36, tip: 0.06, whorls: 5, n: 9, reach: (t) => 1 - 0.44 * t ** 1.6, rise: (t) => 0.07 + 0.05 * t, pads: [[1, 1.06], [0.86, 0.8]], pad: 0.086, gaps: 0.42, skew: 0.3, dead: 8, tone: '#7A7F4A' },
}

export type Pine = { habit?: Habit; haze?: number; mist?: string; lean?: number; cones?: boolean; detail?: number }
type Pad = { x: number; y: number; z: number; v: number; t: number }

/**
 * Almofadas de folhas, um maço por vez: massa escura, corpo e as agulhas que saem em leque, acesas do lado do sol. As de um
 * maço, vizinhas em profundidade, dividem os mesmos caminhos: uma peça por almofada somava 9 mil nós no pinheiral.
 */
const cushions = (r: Rng, pads: Pad[], x: number, w: number, [deep, dark, mid, light, hot]: string[], count: number): Ink[] => {
  const [shadow, body, needles] = [new Batch(), new Batch(), new Batch()]
  for (const p of pads) {
    const lit = 0.34 + 0.26 * p.t + 0.22 * p.v - ((p.x - x) / w) * 0.75
    shadow.add(deep, puff(r, p.x, p.y + p.z * 0.08, p.z, p.z * 0.56, 9))
    body.add(lit > 0.5 ? mid : dark, puff(r, p.x - p.z * 0.1, p.y - p.z * 0.12, p.z * 0.8, p.z * 0.4, 8))
    for (let i = 0; i < count; i++) {
      const [g, q, k] = [r(-3.4, 0.26), r(0.35, 1), r(0.74, 1.06)]
      const [c, e] = [Math.cos(g) * p.z, Math.sin(g) * p.z]
      const sun = lit - Math.cos(g) * 0.24 - Math.sin(g) * 0.2 * q + r(-0.2, 0.2)
      needles.add(sun > 0.86 ? hot : sun > 0.58 ? light : sun > 0.3 ? mid : dark, line([[p.x + c * q * 0.7, p.y + e * 0.42 * q], [p.x + c * k, p.y + e * 0.66 * k]]))
    }
  }
  return [...shadow.fills(), ...body.fills(), ...needles.strokes(Math.max(0.6, pads[0].z * 0.085))]
}

/** Tronco reto de casca cinza, com os anéis dos verticilos caídos, o lado do sol e a base que alarga. */
const bole = (r: Rng, tx: (y: number) => number, base: number, top: number, h: number, tw: number, bare: number, bark: string, barkLit: string, detail: number): Ink[] => {
  const side = (k: number): Pt[] => [[tx(base) + tw * k * 0.86, base], [tx(base) + tw * k * 0.6, base - h * 0.03], [tx(base - h * 0.3) + tw * k * 0.5, base - h * 0.3], [tx(top) + tw * k * 0.17, top + h * 0.06]]
  const strip = (a: number, b: number) => poly([...side(a), ...side(b).reverse()])
  let [rings, plates] = ['', '']
  for (let y = top + h * bare; y < base; y += h * 0.017) {
    const w = tw * (0.36 + 0.2 * ((y - top) / h))
    rings += `M${at([tx(y) - w, y])}q${at([w, tw * 0.22])} ${at([2 * w, 0])}`
    if (detail > 1) for (let i = 0; i < 3; i++) plates += `M${at([tx(y) + r(-0.8, 0.5) * w, y + r(0, h * 0.01)])}l${at([r(0.1, 0.3) * tw, r(-0.6, 0.6)])}`
  }
  return [
    fill(strip(-1, 1), bark), fill(strip(-0.92, -0.18), barkLit, 0.75), fill(strip(-0.86, -0.56), tint(barkLit, '#FFE8C8', 0.4), 0.5), stroke(rings, bark, Math.max(0.5, tw * 0.15), 0.6),
    ...(plates ? [stroke(plates, tint(barkLit, '#FFE8C8', 0.3), 0.8, 0.55)] : []),
  ]
}

/** Araucária de base em (x, base), altura h e copa w; az dá a volta no tronco, e a metade de trás fica escura. */
export const araucaria = (r: Rng, [x, base]: Pt, h: number, w: number, { habit = 'dome', haze = 0, mist = '#A9C6D6', lean = 0, cones = false, detail = 1 }: Pine = {}): Ink[] => {
  const { bare, tip, whorls, n, reach, rise, pads: along, pad, gaps = 0, skew = 0, dead = 0, tone } = FORMS[habit]
  const hue = (c: string) => tint(tone ? tint(c, tone, 0.26) : c, mist, haze)
  const [bark, barkLit] = ['#3A2F2B', '#8D7461'].map((c) => tint(c, mist, haze))
  const leaves = ['#0B201D', '#143329', '#234C34', '#41703B', '#8FA552'].map(hue)
  const top = base - h
  const tx = (y: number) => x + (lean * (base - y)) / h
  const tw = Math.max(1.4, h * (habit === 'young' ? 0.017 : 0.022))
  const pads: Pad[] = []
  const limbs = ['', '']
  const tips: Pt[] = []
  for (let k = 0; k < whorls; k++) {
    const t = k / (whorls - 1)
    const y0 = top + h * (bare - (bare - tip) * t)
    const m = Math.max(5, Math.round(n - t * 3))
    for (let i = 0; i < m; i++) {
      if (r() < gaps * (1 - t * 0.6)) continue
      const az = ((i + r(-0.3, 0.3)) / m) * 6.283 + k * 0.7
      const [u, v] = [Math.cos(az), Math.sin(az)]
      const l = (w / 2) * reach(t) * r(0.84, 1.08) * (1 + skew * u) * (gaps ? r(0.7, 1.12) : 1)
      const up = h * rise(t) * r(0.8, 1.25)
      const [ex, ey, y1] = [tx(y0) + u * l, y0 - up + v * l * 0.13, y0 + r(-0.012, 0.02) * h]
      const x1 = tx(y1)
      const c1: Pt = [x1 + u * l * 0.4, y1 + h * 0.03 + v * l * 0.05]
      const c2: Pt = [x1 + u * l * 0.82, y1 + h * 0.012 + v * l * 0.1]
      const on = (q: number): Pt => [0, 1].map((a) => (1 - q) ** 3 * [x1, y1][a] + 3 * (1 - q) ** 2 * q * c1[a] + 3 * (1 - q) * q * q * c2[a] + q ** 3 * [ex, ey][a]) as Pt
      limbs[v < 0 ? 0 : 1] += `M${at([x1, y1])}C${at(c1)} ${at(c2)} ${at([ex, ey])}`
      const z = w * pad * r(0.86, 1.12)
      for (const [q, size] of along) {
        const [a, b] = on(q)
        pads.push({ x: a, y: b - z * 0.06, z: z * size, v: v - (1 - q) * 0.4, t })
      }
      // Tufo de cima, que arredonda a ponta em cacho.
      if (habit !== 'young') pads.push({ x: ex + r(-0.5, 0.5) * z, y: ey - z * 0.42, z: z * 0.68, v: v - 0.02, t })
      if (v > 0) tips.push([ex, ey])
    }
  }
  if (habit === 'young') pads.push({ x: tx(top), y: top + h * 0.01, z: w * 0.05, v: 1, t: 1 }, { x: tx(top), y: top + h * 0.045, z: w * 0.075, v: 0.9, t: 1 })
  pads.sort((a, b) => a.v - b.v)
  const bundle = detail > 1 ? 2 : haze > 0.2 ? 9 : 4
  const layer = (v0: number, v1: number) => {
    const list = pads.filter((p) => p.v >= v0 && p.v < v1)
    return Array.from({ length: Math.ceil(list.length / bundle) }, (_, k) => cushions(r, list.slice(k * bundle, (k + 1) * bundle), x, w, leaves, detail > 0 ? 26 : 14)).flat()
  }
  const lw = Math.max(0.7, tw * 0.3)
  // Galhos secos abaixo da copa, com a ponta quebrada.
  const snags = Array.from({ length: dead }, (_, i) => {
    const [y, side, l] = [top + h * (bare + 0.03 + i * 0.045 + r(0.02)), i % 2 ? 1 : -1, w * r(0.1, 0.26)]
    return { y, side, l, end: [tx(y) + side * l, y - l * r(0.02, 0.3)] as Pt }
  })
  return [
    ...layer(-9, -0.15), stroke(limbs[0], bark, lw), ...bole(r, tx, base, top, h, tw, bare, bark, barkLit, detail),
    ...(dead ? [stroke(snags.map(({ y, side, l, end }) => `M${at([tx(y), y])}Q${at([tx(y) + side * l * 0.6, y + l * 0.06])} ${at(end)}`).join(''), tint('#6E625A', mist, haze), lw)] : []),
    ...layer(-0.15, 0.35), stroke(limbs[1], bark, lw), stroke(limbs[1], barkLit, lw * 0.3, 0.8), ...layer(0.35, 9),
    ...(cones ? pinecones(r, tips.filter((_, i) => i % 4 === 1), h * 0.0095, mist, haze) : []),
  ]
}

/** Pinhas maduras do outono: bolas castanhas de um palmo, na ponta de alguns galhos. */
const pinecones = (r: Rng, tips: Pt[], z: number, mist: string, haze: number): Ink[] => {
  const spots = tips.map(([x, y]): Pt => [x + r(-1, 1) * z * 2, y + z * 0.6])
  return [
    fill(spots.map((p) => disc(p, z)).join(''), tint('#4A2C18', mist, haze)), fill(spots.map(([x, y]) => disc([x - z * 0.24, y - z * 0.26], z * 0.66)).join(''), tint('#9A6436', mist, haze)),
  ]
}
