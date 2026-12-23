import type { Pt } from '../../../battle/art'
import { fill, line, poly, stroke, tint, type Ink, type Rng } from '../draw'
import type { Season } from '../layout'

/**
 * Folha da uva americana da serra (Isabel, Bordô): larga, de três lobos rasos e borda dentada, com o verso de feltro claro.
 * Em medidas da meia largura: o pecíolo em (0, 0) e a ponta para +v.
 */
const HALF: Pt[] = [[0, 0], [0.12, -0.2], [0.4, -0.33], [0.7, -0.2], [0.8, 0.04], [1, 0.42], [0.72, 0.62], [0.52, 0.94], [0, 1.3]]
/** Dentes de serra: cada um sobe devagar e volta de uma vez, para o lado de fora do contorno. */
const toothed = (pts: Pt[], depth: number) => pts.flatMap((p, i): Pt[] => {
  const q = pts[i + 1]
  if (!q || i === 0) return [p]
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
  const n = Math.max(1, Math.round(Math.hypot(dx, dy) / 0.17))
  return Array.from({ length: n }, (_, k) => [0.02, 0.66].map((t): Pt => {
    const [f, out] = [(k + t) / n, t > 0.5 ? depth / Math.hypot(dx, dy) : 0]
    return [p[0] + dx * f + dy * out, p[1] + dy * f - dx * out]
  })).flat()
})
// Contorno de longe, de meia distância e de perto.
const EDGE: Pt[][] = [[[0, -0.12], [0.55, -0.3], [0.98, 0.4], [0.62, 0.6], [0.45, 0.92], [0, 1.28]], HALF, [...toothed(HALF, 0.075), [0, 1.34]]]
const RIBS: Pt[][] = [[[0, 0], [0, 1.2]], [[0, 0], [0.88, 0.42]], [[0, 0], [-0.88, 0.42]], [[0, 0], [0.62, -0.18]], [[0, 0], [-0.62, -0.18]]]
const TWIGS: Pt[][] = [0.32, 0.58, 0.82].flatMap((v): Pt[][] => [[[0, v], [0.36 - v * 0.12, v + 0.24]], [[0, v + 0.05], [v * 0.12 - 0.36, v + 0.29]]])
  .concat([1, -1].flatMap((k): Pt[][] => [
    [[0.36 * k, 0.17], [0.62 * k, 0.12]], [[0.4 * k, 0.19], [0.5 * k, 0.52]], [[0.62 * k, 0.3], [0.84 * k, 0.2]], [[0.62 * k, 0.3], [0.7 * k, 0.55]],
    [[0.3 * k, -0.09], [0.36 * k, -0.27]],
  ]))
// A lâmina estufa entre as nervuras: a cova fica do lado delas que não vê o sol.
const DIPS: Pt[][] = [
  [[0, 0], [0, 1.16], [0.15, 0.62]], [[0, 0], [0.84, 0.42], [0.42, 0.36]], [[0, 0], [-0.84, 0.42], [-0.36, 0.32]], [[0, 0], [0.6, -0.17], [0.36, 0.02]],
  [[0, 0], [-0.6, -0.17], [-0.34, 0]],
]

/** z é a meia largura em px e a, o giro; l e r encolhem cada metade (a dobra na nervura) e bend entorta a ponta. */
export type Blade = { x: number; y: number; z: number; a: number; l?: number; r?: number; flat?: number; bend?: number }
const mapper = ({ x, y, z, a, l = 1, r = 1, flat = 1, bend = 0 }: Blade, k = 1) => {
  const [c, s] = [Math.cos(a) * z, Math.sin(a) * z]
  return ([u, v]: Pt): Pt => {
    const [p, q] = [u * k * (u < 0 ? l : r) + bend * v * v, ((v - 0.45) * k + 0.45) * flat]
    return [x + p * c - q * s, y + p * s + q * c]
  }
}
const mirror = (pts: Pt[]) => pts.map(([u, v]): Pt => [-u, v]).reverse()
export const outline = (level: number, b: Blade, k = 1) => poly([...EDGE[level], ...mirror(EDGE[level]).slice(1)].map(mapper(b, k)))
/** Metade da folha do lado que a dobra escurece. */
export const halfLeaf = (level: number, b: Blade, side = 1) => poly((side > 0 ? EDGE[level] : mirror(EDGE[level])).map(mapper(b)))
export const ribs = (b: Blade) => RIBS.slice(0, 3).map((v) => line(v.map(mapper(b)))).join('')

// Do fundo escuro ao aceso, por estação; a nervura, o verso e, onde o sol atravessa, a lâmina.
export const TONES = [
  ['#3F6B2B', '#5E8F36', '#84B142', '#ACCF58', '#D8EA8A'],
  ['#173A1E', '#2A5D27', '#478230', '#76A93A', '#B4CF52'],
  ['#4A2219', '#8A3420', '#C4602A', '#E09C36', '#F3CD66'],
]
// Nem toda videira vira junto: umas ficam cor de vinho e outras ainda guardam o verde.
export const WINE = ['#371620', '#5E1F2C', '#8C2F38', '#B84B3E', '#DE8E58']
export const LATE = ['#34361A', '#5F6428', '#8C8C36', '#BAB048', '#E2D880']
const RIB = ['#DDEB98', '#BFD978', '#F8DE98']
const BACK = [['#8AA868', '#C2D894'], ['#74976A', '#A9C48E'], ['#A8794E', '#D9B27C']]
const GLOW = [['#C8E455', '#7FA83A'], ['#A8CF3E', '#5C8C2C'], ['#F2B23C', '#B4542A']]
// As cores do outono, folha a folha, conforme a videira: a de ouro e laranja, a de vinho e a que ainda está verde.
const TURNED = [
  [['#D9982E', '#F2C855'], ['#C8682A', '#EC9C42'], ['#B8542A', '#E07C3C']], [['#6E2430', '#A83C48'], ['#8E3030', '#C8543E'], ['#A8452A', '#D8703A']],
  [['#8A8A34', '#C6BE50'], ['#A89034', '#DCC058'], ['#6E7A30', '#A8AC48']],
]
export const ramp = (inks: string[], t: number) => {
  const k = Math.max(0, Math.min(0.999, t)) * (inks.length - 1)
  return tint(inks[Math.floor(k)], inks[Math.floor(k) + 1], k % 1)
}

/** Folha de perto: sombra na de baixo, as duas metades da dobra, o relevo, as nervuras e o fio de luz na borda. */
export const leaf = (r: Rng, b: Blade, lit: number, s: Exclude<Season, 3>, hue = 0): Ink[] => {
  const [back, glow, turned] = [r() < 0.05, r() < 0.2 && lit > 0.5, TURNED[r() < 0.8 ? hue : Math.floor(r(3))][Math.floor(r(3))]]
  const [body, rib] = back
    ? [tint(BACK[s][0], BACK[s][1], lit), tint(BACK[s][1], '#FFFFFF', 0.35)]
    : glow ? GLOW[s] : [s === 2 ? tint(tint(turned[0], '#3A1A16', 0.55), turned[1], lit) : ramp(TONES[s], lit), tint(RIB[s], TONES[s][1], 0.8 - lit * 0.5)]
  const deep = tint(body, s === 2 ? '#3A1512' : '#12301C', 0.34)
  const place = mapper(b)
  const dry = s === 2 && !back && r() < 0.42
  return [
    fill(outline(1, { ...b, x: b.x + b.z * 0.2, y: b.y + b.z * 0.26 }), s === 2 ? '#2A100C' : '#0C2415', 0.42),
    fill(outline(2, b), dry ? tint('#5E3A20', '#A87440', lit) : deep),
    ...(dry ? [fill(outline(1, b, 0.9), deep), fill(halfLeaf(1, { ...b, z: b.z * 0.9 }, -1), body)] : [fill(halfLeaf(2, b, -1), body)]),
    fill(DIPS.map((d) => poly(d.map(place))).join(''), glow ? rib : '#10261A', glow ? 0.35 : 0.24),
    ...(s === 2 && !back ? [stroke(RIBS.map((v) => line(v.map(place))).join(''), turned[1], b.z * 0.2, 0.4)] : []),
    ...(b.z > 9 ? [stroke(TWIGS.map((v) => line(v.map(place))).join(''), rib, b.z * 0.028, 0.45)] : []),
    stroke(RIBS.map((v) => line(v.map(place))).join(''), rib, Math.max(0.5, b.z * 0.055), 0.78),
    ...(lit > 0.55 && !dry ? [stroke(line(mirror(EDGE[1]).slice(3, 8).map(place)), tint(body, '#FFFFD0', 0.5), Math.max(0.5, b.z * 0.045), 0.6)] : []),
  ]
}
/** Folha deitada, desenhada pelo chão: put leva a medida da folha ao ponto da tela. */
export const layLeaf = (level: number, put: (p: Pt) => Pt) => poly([...EDGE[level], ...mirror(EDGE[level]).slice(1)].map(put))
export const layRibs = (put: (p: Pt) => Pt) => RIBS.map((v) => line(v.map(put))).join('')
