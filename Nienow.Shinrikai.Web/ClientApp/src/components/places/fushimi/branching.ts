import { add, angleOf, at, dist, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'

/**
 * Madeira do primeiro plano: a geometria comum a galho, ramo e raiz (contorno com nós, faixas de luz e sombra, neve) e o
 * esqueleto do galho do alto à esquerda, de onde Bough tira a casca e Leaves pendura flores e folhas.
 */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const rand = (a: number, b: number, seed: number) => lerp(a, b, noise(seed))
export const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
export const poly = (ps: Pt[]) => `${line(ps)}Z`
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const through = (ps: Pt[]) =>
  ps.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === ps.length - 3 ? ps[ps.length - 1] : mid(p, ps[i + 2]))}`).join('')
/** Curva suave pelos pontos (3 ou mais), que viram controles. */
export const smooth = (ps: Pt[]) => `M${pt(ps[0])}${through(ps)}`
/** Ponto no sistema de quem nasce em c e aponta para deg: x ao longo, y de través. */
export const local = (c: Pt, deg: number, x: number, y: number): Pt => add(c, add(polar(x, deg), polar(y, deg + 90)))

/** Galho ao longo da cúbica c, do raio r[0] ao r[1]; rise é o trecho em que ele ainda se destaca de onde nasce (raiz). */
export type Limb = { c: Pt[]; r: Pt; seed: number; rise?: number }
const normal = (c: Pt[], t: number) => frame(c, Math.min(0.98, Math.max(0.02, t)))
// O galho serpenteia de nó em nó: galho de cúbica lisa parece mangueira.
export const along = ({ c, r, seed }: Limb, t: number): Pt => {
  const [x, y] = at(c, t)
  const { nx, ny } = normal(c, t)
  const w = r[0] * 0.34 * Math.sin(t * 13 + seed) * Math.sin(Math.PI * Math.min(1, t * 1.6))
  return [x + nx * w, y + ny * w]
}
export const radius = ({ r, seed, rise = 0 }: Limb, t: number) =>
  lerp(r[0], r[1], t ** 0.85) * (t < rise ? (t / rise) ** 0.7 : 1) * (0.94 + 0.2 * Math.max(0, Math.sin(t * 24 + seed * 1.7)) ** 6 + 0.08 * Math.sin(t * 41 + seed))
export const heading = ({ c }: Limb, t: number) => {
  const { tx, ty } = normal(c, t)
  return angleOf([0, 0], [tx, ty])
}
/** Linha à fração f do raio, contada para baixo na tela (-1 em cima, 1 embaixo) seja qual for o rumo do galho. */
export const contour = (l: Limb, f: number, n = 22, t0 = 0, t1 = 1) => samples(n).map((k): Pt => {
  const t = lerp(t0, t1, k)
  const { nx, ny } = normal(l.c, t)
  return add(along(l, t), polar(radius(l, t) * f * (ny < 0 ? -1 : 1), angleOf([0, 0], [nx, ny])))
})
export const strip = (l: Limb, a: number, b: number, n = 22, t0 = 0, t1 = 1) => poly([...contour(l, a, n, t0, t1), ...contour(l, b, n, t0, t1).reverse()])
export const wood = (l: Limb) => strip(l, -1, 1)
/** Neve pousada em cima: lombo de altura d, grosso no meio, com falhas onde o vento levou. */
export const snowOn = (l: Limb, d: number, spans: Pt[] = [[0.02, 0.36], [0.4, 0.71], [0.74, 0.99]]) => spans.map(([t0, t1], j) => {
  // A base escorre um pouco pela casca, aqui mais, ali menos.
  const bed = contour(l, -0.5, 13, t0, t1).map(([x, y], k): Pt => [x, y + (k % 13 ? rand(-0.12, 0.62, l.seed + j * 17 + k + 60) * Math.min(3.4, l.r[0]) : 0)])
  const lid = bed.map(([x, y], k): Pt => {
    const swell = Math.sin((Math.PI * k) / 13) ** 0.6
    return [x, y - (radius(l, lerp(t0, t1, k / 13)) * 0.45 + d * rand(0.75, 1.2, l.seed + j * 11 + k)) * swell]
  })
  return `${smooth(bed)}${through([...lid].reverse())}Z`
}).join('')

const fork = (l: Limb, t: number, turn: number, len: number, bend: number, seed: number): Limb => {
  const base = along(l, t)
  const a = heading(l, t) + turn
  const r = radius(l, t) * 0.62
  return { c: [base, add(base, polar(len * 0.34, a)), add(base, polar(len * 0.68, a + bend * 0.5)), add(base, polar(len, a + bend))], r: [r, Math.max(1, r * 0.34)], seed }
}

/** Raminho: u é a altura dele no galho (0 na base, 1 na ponta); depth, o plano (0 atrás, 2 na frente). */
export type Twig = Limb & { depth: number; u: number }
const twigsOf = (l: Limb, k0: number): Twig[] => {
  const len = dist(l.c[0], l.c[3])
  const n = Math.max(3, Math.round(len / 21))
  return Array.from({ length: n + 1 }, (_, k): Twig => {
    const seed = l.seed + k0 + k * 13
    const u = k === n ? 1 : 0.12 + (0.84 * (k + noise(seed) * 0.6)) / n
    const side = k === n ? 0.15 : k % 2 ? 1 : -1
    const span = rand(24, 46, seed + 1) * lerp(1.1, 0.78, u)
    return { ...fork(l, u, side * rand(36, 66, seed + 2), span, -side * rand(6, 34, seed + 3), seed), r: [Math.max(1.3, Math.min(2.3, radius(l, u) * 0.5)), 0.6], depth: Math.floor(noise(seed + 4) * 3), u }
  })
}

const MAIN: Limb = { c: [[-26, 52], [84, 20], [196, 66], [372, 30]], r: [10.5, 2.4], seed: 7101 }
const LOW: Limb = { c: [[-26, 104], [34, 100], [84, 126], [128, 180]], r: [7.6, 2], seed: 7207 }
const HIGH: Limb = { c: [[-26, 4], [60, 10], [150, -2], [262, 14]], r: [5, 1.4], seed: 7311 }
/** Os três galhos que entram no quadro, do de trás ao da frente, cada um com as forquilhas; cada grupo balança inteiro. */
export const BOUGHS = [
  [HIGH, fork(HIGH, 0.42, 34, 70, 12, 7321)],
  [LOW, fork(LOW, 0.3, 52, 74, -22, 7221), fork(LOW, 0.52, -44, 82, 34, 7231)],
  [MAIN, fork(MAIN, 0.27, 42, 168, -30, 7121), fork(MAIN, 0.5, 46, 104, -34, 7131), fork(MAIN, 0.62, -34, 74, 26, 7141), fork(MAIN, 0.74, 32, 72, -10, 7151)],
].map((limbs) => ({ limbs, pivot: limbs[0].c[0], twigs: limbs.flatMap((l, k) => twigsOf(l, 400 + k * 170)) }))

/** Lente da base c à ponta em deg, com meia largura w e a barriga na fração belly. */
export const lens = (c: Pt, len: number, deg: number, w: number, belly = 0.45) =>
  `M${pt(c)}Q${pt(local(c, deg, len * belly, -w * 2))} ${pt(local(c, deg, len, 0))}Q${pt(local(c, deg, len * belly, w * 2))} ${pt(c)}Z`
export const disc = ([x, y]: Pt, r: number, flat = 1) =>
  `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * flat)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r * flat)} 0 1 0 ${num(-2 * r)} 0Z`

/**
 * O tronco do cedro é um cilindro: o que está nele é medido pelo ângulo em volta (0 de frente, negativo para a esquerda,
 * o lado do sol), para se apertar nas beiras. As caneluras do pé crescem até virar raiz.
 */
export const axis = (y: number) => 1246 + Math.sin(y / 90) * 3
export const girth = (y: number) => 38 + 42 * Math.max(0, (y - 540) / 180) ** 2
export const onTrunk = (deg: number, y: number, out = 0): Pt => {
  const a = (deg * Math.PI) / 180
  const flute = 1 + 0.07 * Math.max(0, (y - 480) / 240) * Math.cos(a * 7)
  return [axis(y) + (girth(y) * flute + out) * Math.sin(a), y]
}
