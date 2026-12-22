import { noise, num, pt, type Pt } from '../../battle/art'
import { lerp } from '../fluelen/draw'

/**
 * Bambuzal (mōsōchiku): colmos lisos de nós marcados, que sobem juntos e só arqueiam no terço de cima, onde nasce a
 * pluma de folhas pendentes. Vem em fileiras, da escura do fundo à acesa da frente.
 */
type Culm = { c: [Pt, Pt, Pt]; w: number; dir: number; h: number; seed: number }
const along = ({ c }: Culm, t: number) => lerp(lerp(c[0], c[1], t), lerp(c[1], c[2], t), t)

const culmsOf = (foot: Pt, width: number, h: number, n: number, seed: number): Culm[] => Array.from({ length: n }, (_, k) => {
  const x = foot[0] + ((k + 0.2 + noise(seed + k) * 0.6) / n - 0.5) * width
  const tall = h * (0.78 + noise(seed + k * 3) * 0.3)
  const dir = noise(seed + k * 5) < 0.64 ? -1 : 1
  const bow = dir * tall * (0.12 + noise(seed + k * 7) * 0.2)
  const y = foot[1] + noise(seed + k * 9) * h * 0.05
  return { c: [[x, y], [x + bow * 0.1, y - tall * 0.95], [x + bow, y - tall]], w: h * 0.011 * (0.8 + noise(seed + k * 11) * 0.5), dir, h: tall, seed: seed + k * 37 }
})

// Folha de bambu: lança estreita que pende do raminho.
const blade = ([x, y]: Pt, len: number, lean: number) =>
  `M${pt([x, y])}q${num(len * (lean * 0.5 - 0.09))} ${num(len * 0.5)} ${num(len * lean)} ${num(len)}q${num(len * (0.16 - lean * 0.4))} ${num(-len * 0.52)} ${num(-len * lean)} ${num(-len)}Z`

// Raminho com o leque de folhas: sai do colmo na horizontal, e as folhas caem dele em molho.
const spray = (culm: Culm, t: number, dir: number, k: number, size: number, leaves: number) => {
  const [x, y] = along(culm, t)
  const reach = culm.h * size * (0.7 + noise(k) * 0.6)
  return Array.from({ length: leaves }, (_, i) => {
    const u = (i + 0.6) / leaves
    const p: Pt = [x + dir * reach * u, y - reach * 0.3 * Math.sin(u * 2.4)]
    return blade(p, reach * (0.5 + noise(k + i) * 0.35), dir * 0.32 + (noise(k + i * 3) - 0.5) * 0.7)
  }).join('')
}
const plume = (culms: Culm[], from: number, size: number, leaves: number, gap: number, shift: number) => culms.map((c) =>
  Array.from({ length: Math.ceil((1 - from) / gap) }, (_, i) => {
    const t = from + i * gap + shift
    return t > 1 ? '' : [-1, 1].map((dir) => spray(c, t, dir, c.seed + i * 13 + dir * 3 + shift * 90, size * (1.15 - Math.abs(t - 0.78) * 1.6), leaves)).join('')
  }).join('')).join('')

const stalk = (c: Culm, dx: number) => `M${pt([c.c[0][0] + dx, c.c[0][1]])}Q${pt([c.c[1][0] + dx, c.c[1][1]])} ${pt(c.c[2])}`
/** Nós do colmo: anéis cada vez mais espaçados para o alto. */
const rings = (c: Culm) => Array.from({ length: 11 }, (_, i) => {
  const [x, y] = along(c, 0.03 + ((i + noise(c.seed)) / 11) ** 0.9 * 0.62)
  return `M${num(x - c.w * 0.75)} ${num(y)}h${num(c.w * 1.5)}`
}).join('')

export type Rank = { culm: string; shine: string; rings: string; deep: string; body: string; lit: string; snow: string; w: number }
export const grove = (foot: Pt, width: number, h: number, seed: number): Rank[] => [0, 1, 2].map((rank) => {
  const culms = culmsOf([foot[0] + (rank - 1) * width * 0.04, foot[1] + rank * h * 0.03], width * (1 - rank * 0.08), h * (1.05 - rank * 0.13), [9, 8, 7][rank], seed + rank * 501)
  return {
    culm: culms.map((c) => stalk(c, 0)).join(''),
    shine: culms.map((c) => stalk(c, -c.w * 0.25)).join(''),
    rings: culms.map(rings).join(''),
    deep: plume(culms, 0.46, 0.17, 4, 0.13, 0),
    body: plume(culms, 0.5, 0.15, 4, 0.12, 0.03),
    lit: plume(culms.filter((c) => c.dir < 0 || rank > 1), 0.6, 0.11, 3, 0.13, 0.06),
    snow: plume(culms, 0.62, 0.1, 3, 0.16, 0.02),
    w: h * 0.013,
  }
})
