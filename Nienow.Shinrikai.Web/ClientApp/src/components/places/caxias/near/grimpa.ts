import type { Pt } from '../../../battle/art'
import { at, Batch, disc, fill, stroke, tint, type Ink, type Rng } from '../draw'
import type { Season } from '../layout'
import { lance, sunny } from './shapes'

/** A grimpa de perto: ramos, cordões de folhas duras em ponta de lança e a pinha. */
const cubic = (p: Pt[], t: number) =>
  [0, 1].map((k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k]) as Pt
type Tone = { dark: string; shade: string; body: string; lit: string; hot: string }
const tones = (list: string[]): Tone => ({ dark: list[0], shade: list[1], body: list[2], lit: list[3], hot: list[4] })
// Três planos por tufo, do fundo na sombra ao da frente no sol; no inverno, o verde esfria e a borda da folha pega geada.
const PLANES = [
  [['#0B1F1B', '#12322A', '#1A4231', '#24543A', '#356B45'], ['#0C2419', '#1B4A2C', '#2B6637', '#4C8A40', '#7DAE50'],
    ['#0E2A1A', '#23582F', '#3B7A3A', '#75A646', '#D2E584']],
  [['#0D2220', '#18382F', '#22493A', '#305E49', '#527B66'], ['#0F281F', '#22503A', '#346B48', '#5D8F62', '#98B892'],
    ['#122E21', '#2A5C3C', '#478052', '#86AC7C', '#CFE0CB']],
].map((set) => set.map(tones))
const STRAW = tones(['#3E2A18', '#7A5730', '#A67C42', '#D3AC66', '#F6E0A2'])

/**
 * Cordão: um raminho com as folhas em espiral, cada uma dobrada na quilha. As de trás ficam escuras, as dos lados abrem em
 * V e as da frente cobrem o raminho, encurtadas. dry é a parte da ponta que já secou. Soma nas camadas do feixe, que os
 * cordões vizinhos dividem para a grimpa inteira caber em poucos caminhos.
 */
type Sheaf = { stem: string; layers: Batch[] }
const sheaf = (): Sheaf => ({ stem: '', layers: Array.from({ length: 4 }, () => new Batch()) })
const cord = (r: Rng, { stem, layers }: Sheaf, p: Pt[], z: number, tone: Tone, dry = 0, thin = 1): Sheaf => {
  const n = Math.round(Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]) / (z * 0.3) * thin) + 2
  for (let i = n; i >= 0; i--) {
    const t = 0.1 + (i / n) * 0.9
    const [[x, y], b] = [cubic(p, t), cubic(p, t + 0.02)]
    const [g, ink, k] = [Math.atan2(b[1] - y, b[0] - x), t > 1 - dry ? STRAW : tone, z * (0.82 + 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1)))]
    const leaf = (layer: number, a: number, l: number, breadth: number, [low, high]: [string, string]) => {
      const w = breadth * thin
      const s = sunny(a)
      layers[layer].add(ink.dark, lance(x, y, l + 1.2, w + 1.1, a))
      layers[layer].add(low, lance(x, y, l, w, a, s === 1 ? -1 : 1))
      layers[layer].add(high, lance(x, y, l, w, a, s))
    }
    leaf(0, g + (i % 2 ? 0.95 : -0.95) + r(-0.1, 0.1), k * 0.94, k * 0.3, [ink.shade, ink.body])
    for (const side of [-1, 1]) {
      const a = g + side * r(0.52, 0.72)
      const up = Math.cos(a) * -0.45 - Math.sin(a) * 0.75 > 0.1
      leaf(side < 0 ? 1 : 2, a, k * r(0.98, 1.12), k * 0.3, up ? [ink.body, ink.lit] : [ink.shade, ink.body])
    }
    if (i % 2) leaf(3, g + r(-0.24, 0.24), k * 0.86, k * 0.32, [ink.body, i % 6 === 1 ? ink.hot : ink.lit])
  }
  return { layers, stem: `${stem}M${at(p[0])}C${at(p[1])} ${at(p[2])} ${at(p[3])}` }
}
const inks = ({ stem, layers }: Sheaf, z: number): Ink[] => [stroke(stem, '#3A2619', z * 0.3), stroke(stem, '#8A6240', z * 0.11), ...layers.flatMap((l) => l.fills())]

export type Spray = { p: Pt; dir: number; n: number; z: number; len: number; dry?: number[] }
/** Tufo da ponta do galho: três leques de cordões que se abrem e sobem na ponta, como um candelabro. */
export const spray = (r: Rng, { p: [x, y], dir, n, z, len, dry = [] }: Spray, s: Season): Ink[] =>
  PLANES[s === 3 ? 1 : 0].flatMap((tone, k) => {
    const m = n - k
    const halves = [sheaf(), sheaf()]
    for (let i = 0; i < m; i++) {
      const g = dir + ((i + 0.5 + r(-0.18, 0.18)) / m - 0.5) * 2.75
      const l = len * r(0.8, 1.05) * (1 - k * 0.14)
      const [c, q] = [Math.cos(g), Math.sin(g)]
      halves[i % 2] = cord(r, halves[i % 2], [[x - c * 4, y - q * 4], [x + c * l * 0.4, y + q * l * 0.3 + l * 0.16], [x + c * l * 0.84, y + q * l * 0.62 + l * 0.12],
        [x + c * l, y + q * l - l * 0.16]], z * (0.94 + k * 0.05), tone, k && dry.includes(i) ? 0.32 + k * 0.1 : 0)
    }
    return halves.flatMap((h) => inks(h, z))
  }).concat(fill(disc([x, y], z * 0.32, z * 0.26), '#4A3222'), fill(disc([x - 0.8, y - 0.8], z * 0.18, z * 0.13), '#A67C54'))
/** Grimpa seca, inteira cor de palha: pendurada antes de cair, ou já no chão. */
export const dryGrimpa = (r: Rng, p: Pt[], z: number) => inks(cord(r, sheaf(), p, z, STRAW, 0, 0.62), z)

export type Arm = [Pt, Pt, Pt, Pt]
/** Galho: escuro embaixo, aceso em cima, com a casca em anéis e os cotocos dos raminhos que caíram. */
export const arm = (r: Rng, p: Arm, w: number): Ink[] => {
  const d = (dy: number) => `M${at([p[0][0], p[0][1] + dy])}C${p.slice(1).map(([x, y]) => at([x, y + dy])).join(' ')}`
  const n = Math.round((p[3][0] - p[0][0]) / 4.6)
  const [rings, chips, stubs] = [[] as string[], [] as string[], [] as string[]]
  for (let i = 1; i < n; i++) {
    const [x, y] = cubic(p, i / n + r(-0.01, 0.01))
    rings.push(`M${at([x, y - w * 0.46])}q${at([w * 0.24, w * 0.44])} ${at([r(-0.6, 0.6), w * 0.9])}`)
    if (i % 2) chips.push(lance(x - 2, y - w * r(0.02, 0.32), r(4, 8), w * 0.13, r(-0.1, 0.25)))
    if (i % 6 === 3) stubs.push(`M${at([x, y - w * 0.3])}l${at([r(1, 3), -r(3, 5)])}`)
  }
  return [stroke(d(0.8), '#1F1512', w + 1.4), stroke(d(0), '#5B4032', w), stroke(d(-w * 0.2), '#8C6A51', w * 0.5), stroke(stubs.join(''), '#4A3428', 2.2),
    stroke(rings.join(''), '#33231C', 0.9, 0.75), fill(chips.join(''), '#C7A482'), stroke(d(-w * 0.4), '#E6CBA6', w * 0.12, 0.85)]
}

/** Pinha fêmea: uma bola de escamas em espiral, cada uma com a unha virada para o ápice; ripe vai de verde (0) a madura (1). */
export const pinha = (r: Rng, [x, y]: Pt, R: number, ripe: number): Ink[] => {
  const ink = (a: string, b: string) => tint(a, b, ripe)
  const ramp = [ink('#15301E', '#24170F'), ink('#264E2A', '#4A2F1A'), ink('#3F6E35', '#714A26'), ink('#678F44', '#996B36'), ink('#A3BC62', '#C59552'),
    ink('#DDE79A', '#F2D498')]
  const [tiles, nails, N, tilt] = [new Batch(), new Batch(), 150, 0.95]
  for (let i = N; i >= 0; i--) {
    const [th, ph] = [Math.acos(1 - (1.86 * (i + 0.5)) / N), i * 2.39996]
    const [u, v0, w0] = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]
    const [v, w] = [v0 * Math.cos(tilt) + w0 * -Math.sin(tilt), v0 * Math.sin(tilt) + w0 * Math.cos(tilt)]
    if (w < -0.08) continue
    // A unha aponta para o ápice, que fica no alto e virado para quem olha.
    const a = Math.atan2(-(Math.cos(tilt) - v), -u)
    const [px, py, lit] = [x + u * R, y - v * R, -u * 0.5 + v * 0.55 + w * 0.42 + r(-0.07, 0.07)]
    const [l, k] = [R * 0.34 * (0.5 + 0.5 * w), R * 0.24 * (0.6 + 0.4 * w)]
    const q = Math.max(0, Math.min(3, Math.floor(lit * 3.4 + 0.7)))
    tiles.add(ramp[0], lance(px - Math.cos(a) * l * 0.5, py - Math.sin(a) * l * 0.5, l * 1.1, k * 1.2, a))
    tiles.add(ramp[q + 1], lance(px - Math.cos(a) * l * 0.42, py - Math.sin(a) * l * 0.42, l * 0.92, k * 0.86, a))
    nails.add(ramp[Math.min(5, q + 2)], lance(px, py, l * 0.95, k * 0.26, a + u * 0.3))
  }
  return [
    fill(disc([x, y], R * 0.98, R * 0.95), ramp[0]), ...tiles.fills(), ...nails.fills(), fill(disc([x + R * 0.1, y + R * 0.1], R * 0.98, R * 0.94), '#1A0F0A', 0.12),
    ...[0, 1].map((k) => fill(Array.from({ length: 21 }, (_, i) => -4.5 + (i + k * 0.5) * 0.3)
      .map((a) => lance(x + Math.cos(a) * R * 0.86, y + Math.sin(a) * R * 0.84, R * r(0.24, 0.34), R * 0.09, a - 0.3 * Math.cos(a))).join(''), ramp[k + 2])),
  ]
}
