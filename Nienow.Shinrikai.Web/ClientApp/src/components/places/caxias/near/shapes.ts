import type { Pt } from '../../../battle/art'
import { at, line, poly, type Ink, type Rng } from '../draw'

/**
 * Formas do primeiro plano. De perto, cada folha se lê pelas duas metades, a acesa e a da sombra, com a nervura no meio;
 * side escolhe a metade (1 à direita de quem olha da base para a ponta, -1 à esquerda) e 0 dá a folha inteira.
 */
export type Side = -1 | 0 | 1
/** A metade que olha para o sol, que vem do alto e da esquerda, numa folha que aponta para a. */
export const sunny = (a: number): Side => (0.6 * Math.sin(a) - 0.8 * Math.cos(a) > 0 ? 1 : -1)
const frame = (x: number, y: number, a: number) => (u: number, v: number): Pt => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]

/** Folha em ponta de lança, da base (x, y) para o lado a. */
export const lance = (x: number, y: number, l: number, w: number, a: number, side: Side = 0) => {
  const to = frame(x, y, a)
  const rib = (s: number) => at(to(l * 0.3, w * s))
  return `M${at([x, y])}Q${rib(side || 1)} ${at(to(l, 0))}${side ? '' : `Q${rib(-1)} ${at([x, y])}`}Z`
}
/** Lâmina de capim: sobe da base, curva para dx, e a ponta cai de droop (parte da altura). */
export const sward = (x: number, y: number, h: number, dx: number, w: number, droop = 0) =>
  `M${at([x - w / 2, y])}Q${at([x - w / 2 + dx * 0.15, y - h])} ${at([x + dx, y - h * (1 - droop)])}Q${at([x + w * 1.1 + dx * 0.15, y - h + w * 1.6])} ${at([x + w / 2, y])}Z`

export type Bow = [Pt, Pt, Pt]
export const bez = ([a, b, c]: Bow, t: number): Pt => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]) as Pt
/** Fita ao longo da curva, de meia largura w(t). */
export const ribbon = (bow: Bow, w: (t: number) => number, side: Side = 0, n = 9) => {
  const edge = (s: number) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const [p, q] = [bez(bow, i / n), bez(bow, i / n + 0.01)]
    const k = (w(i / n) * s) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)
    return [p[0] - (q[1] - p[1]) * k, p[1] + (q[0] - p[0]) * k]
  })
  return poly([...edge(side || 1), ...edge(side ? 0 : -1).reverse()])
}

const breadth = (t: number) => Math.sin(Math.PI * t ** 0.78) ** 0.85
/** Metade de folha larga de borda serrilhada. */
export const broad = (x: number, y: number, l: number, w: number, a: number, side: Side, teeth = 7) => {
  const to = frame(x, y, a)
  return poly([[x, y], ...Array.from({ length: teeth * 2 - 1 }, (_, i) => {
    const t = (i + 1) / (teeth * 2)
    return to(t * l + (i % 2 ? 0 : l * 0.03), w * side * breadth(t) * (i % 2 ? 0.9 : 1.03))
  }), to(l * 1.04, 0)])
}
/** Nervuras da folha larga: a do meio e as que sobem para a borda. */
export const veins = (x: number, y: number, l: number, w: number, a: number) => {
  const to = frame(x, y, a)
  return line([[x, y], to(l, 0)]) + [0.16, 0.34, 0.52, 0.7].flatMap((t) => [-1, 1].map((s) => line([to(t * l, 0),
    to((t + 0.17) * l, w * s * breadth(t + 0.17) * 0.84)]))).join('')
}
/** Junta peças iguais que quase não se cobrem, camada por camada, para um buquê inteiro caber em poucos caminhos. */
export const layered = (items: Ink[][]): Ink[] => {
  const merged = new Map<string, Ink>()
  for (let k = 0; k < Math.max(...items.map((i) => i.length)); k++) for (const ink of items.flatMap((i) => i[k] ?? [])) {
    const { d, ...style } = ink
    const key = k + JSON.stringify(style)
    merged.set(key, { ...ink, d: (merged.get(key)?.d ?? '') + d })
  }
  return [...merged.values()]
}
/** Contorno fechado e anguloso, para casca e pedra: n cantos em volta do centro. */
export const chip = (r: Rng, x: number, y: number, rx: number, ry: number, n = 7, jag = 0.24) => {
  const a0 = r(6.28)
  return poly(Array.from({ length: n }, (_, i): Pt => {
    const [a, k] = [a0 + ((i + r(-0.22, 0.22)) / n) * 6.283, 1 - r(jag)]
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
  }))
}
