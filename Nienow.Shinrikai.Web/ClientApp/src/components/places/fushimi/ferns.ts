import { add, at, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { heading, line, poly, rand } from './branching'

/**
 * Plantas de beira de caminho, em perspectiva de quem está de pé: samambaia, capim e as flores miúdas de cada estação.
 */
export type Frond = { left: string; right: string; rib: string; gleam: string; cap: string }

// Pina: folíolo comprido de borda recortada em lóbulos, curvado para a ponta da fronde.
const pinna = (c: Pt, len: number, deg: number, wide: number, curl: number) => {
  const p = (t: number, v: number) => add(add(c, polar(len * t, deg + curl * t)), polar(v * wide * (1 - t) ** 0.6, deg + curl * t + 90))
  const half = (side: number) => samples(8).map((t, k) => p(t, side * (k % 2 ? 1.2 : 0.62)))
  return { leaf: poly([...half(-1), ...half(1).reverse()]), mid: `M${pt(c)}Q${pt(p(0.5, 0))} ${pt(p(0.92, 0))}` }
}
/** Fronde em arco: sobe no rumo deg e cai com o peso; o lado de baixo do arco, em escorço, é mais curto. */
const frond = (base: Pt, deg: number, len: number, seed: number): Frond => {
  const lean = Math.cos((deg * Math.PI) / 180)
  const c: Pt[] = [base, add(base, polar(len * 0.42, deg - lean * 12)), add(base, [lean * len * 0.8, Math.sin((deg * Math.PI) / 180) * len * 0.8]), add(base, [lean * len * 1.02 + rand(-3, 3, seed), Math.sin((deg * Math.PI) / 180) * len * 0.62 + Math.abs(lean) * len * 0.16])]
  const n = Math.round(len / 4.8)
  const pinnae = (side: number) => Array.from({ length: n }, (_, k) => {
    const t = 0.13 + (0.86 * k) / n
    const reach = len * 0.31 * Math.sin(Math.PI * (0.2 + 0.78 * t)) ** 0.9 * (side * lean > 0 ? 0.8 : 1) * rand(0.9, 1.08, seed + k)
    return pinna(at(c, t), reach, heading({ c, r: [1, 1], seed: 0 }, t) + side * (76 - 30 * t), Math.max(0.9, len * 0.036 * (1.15 - t * 0.7)), -side * 18)
  })
  const [left, right] = [pinnae(-1), pinnae(1)]
  return {
    left: left.map((q) => q.leaf).join(''),
    right: right.map((q) => q.leaf).join(''),
    rib: line(samples(10).map((t) => at(c, t))),
    gleam: [...left, ...right].map((q) => q.mid).join(''),
    cap: line(samples(6).map((t) => add(at(c, 0.34 + t * 0.4), [0, -0.8]))),
  }
}
/** Touceira de samambaia: frondes em roda; as de trás primeiro e mais curtas, por causa do olho alto. */
export const fern = ([x, y]: Pt, len: number, n: number, seed: number, from = -172, to = -8) => Array.from({ length: n }, (_, k) => {
  const deg = from + ((to - from) * (k + rand(0.2, 0.8, seed + k))) / n
  return { deg, frond: frond([x + rand(-3, 3, seed + k + 20), y + rand(-1, 2, seed + k + 30)], deg, len * rand(0.8, 1.12, seed + k + 40), seed + k * 7) }
}).sort((a, b) => Math.abs(a.deg + 90) - Math.abs(b.deg + 90)).map(({ frond: f }) => f)

/** Lâmina de capim em arco, da base larga à ponta fina. */
export const grass = ([x, y]: Pt, len: number, deg: number, w: number) => {
  const tip = add([x, y], polar(len, deg))
  const bow: Pt = [x + (tip[0] - x) * 0.3, y + (tip[1] - y) * 0.75]
  return `M${pt([x - w, y])}Q${pt([bow[0] - w * 0.6, bow[1]])} ${pt(tip)}Q${pt([bow[0] + w * 0.6, bow[1] + w * 0.4])} ${pt([x + w, y])}Z`
}
/** Moita de capim: três tons, do fundo escuro às lâminas acesas. */
export const clump = ([x, y]: Pt, wide: number, len: number, n: number, seed: number) => [0, 1, 2].map((tone) =>
  Array.from({ length: n }, (_, k) => {
    const q = seed + tone * 60 + k
    const u = noise(q) * 2 - 1
    return grass([x + u * wide * 0.5, y + tone * 1.5], len * rand(0.55, 1.1, q + 0.3) * (1 - 0.35 * Math.abs(u)), -90 + u * 46 + rand(-16, 16, q + 0.6), rand(0.7, 1.4, q + 0.8))
  }).join(''))

/** Violeta (sumire): duas pétalas em cima, duas de lado e o lábio riscado, na ponta da haste em gancho. */
export const violet = (base: Pt, h: number, lean: number, seed: number) => {
  const [x, y] = add(base, [lean, -h])
  const k = rand(0.85, 1.15, seed) * 0.95
  const petal = (deg: number, len: number, w: number) => {
    const p = (a: number, r: number) => pt(add([x, y], polar(r * k, deg + a)))
    return `M${pt([x, y])}C${p(-w, len * 0.7)} ${p(-w * 0.7, len * 1.1)} ${p(0, len)}C${p(w * 0.7, len * 1.1)} ${p(w, len * 0.7)} ${pt([x, y])}Z`
  }
  return {
    stem: `M${pt(base)}C${pt([base[0], base[1] - h * 0.6])} ${pt([x + lean * 0.2, y - 5])} ${pt([x, y - 1])}`,
    top: petal(-122, 5.4, 34) + petal(-58, 5.4, 34),
    side: petal(168, 5.2, 30) + petal(12, 5.2, 30),
    lip: petal(90, 6, 40),
    lines: [72, 90, 108].map((a) => `M${pt([x, y])}L${pt(add([x, y], polar(4 * k, a)))}`).join(''),
    eye: `M${num(x)} ${num(y)}h.1`,
  }
}
