import { dist, type Pt } from '../../battle/art'
import { relief, rings, type Relief } from '../fushimi/contour'
import { fbm } from './layout'

/**
 * Nuvens como campos de densidade: ruído esticado na direção do vento e torcido por outro ruído, somado a massas postas à
 * mão. De cada campo saem três pilhas de curvas de nível translúcidas, que juntas fazem o degradê: o corpo, a beirada
 * voltada para a luz e a barriga em sombra.
 */
// Massa posta à mão: centro, raios e quanto ela junta (ou, negativa, abre) de nuvem.
export type Mass = [number, number, number, number, number]
export type Bank = {
  seed: number
  // Direção do vento em graus e tamanho dos grumos ao longo e através dele, em px.
  wind: number
  along: number
  across: number
  warp: number
  masses: Mass[]
  // Densidade em que a nuvem começa e em que ela fecha.
  from: number
  to: number
  // Lado de onde vem a luz, em px: a distância é o quanto o relevo se estende.
  sun: Pt
  octaves?: number
}
export type Stack = { body: string[]; lit: string[]; dark: string[] }

// Trecho de céu que a serra não cobre.
const [X0, Y0, X1, Y1, STEP] = [150, -24, 1300, 282, 5]
const STEPS = 9

const r1 = (v: number) => Math.round(v * 10) / 10
/** Curvas de nível em comandos relativos, sem os vértices que ficam a menos de 3 px do anterior: um terço do peso.
 * Anéis estreitos ficam de fora: soltos no céu, viram discos. */
const contour = (field: Relief, level: number) => rings(field, level, 8).filter((ring) => Math.max(...ring.map((p) => p[0])) - Math.min(...ring.map((p) => p[0])) > 58).map((ring) => {
  const p = ring.filter((q, k) => k % 2 === 0 || dist(q, ring[k - 1]) > 4.6)
  const mids = p.map((a, k): Pt => [r1((a[0] + p[(k + 1) % p.length][0]) / 2), r1((a[1] + p[(k + 1) % p.length][1]) / 2)])
  return `M${mids[p.length - 1].join(' ')}${p.map((q, k) => {
    const from = mids[(k + p.length - 1) % p.length]
    return `q${r1(q[0] - from[0])} ${r1(q[1] - from[1])} ${r1(mids[k][0] - from[0])} ${r1(mids[k][1] - from[1])}`
  }).join('')}z`
}).join('')

export function stack({ seed, wind, along, across, warp, masses, from, to, sun, octaves = 4 }: Bank): Stack {
  const [cos, sin] = [Math.cos((wind * Math.PI) / 180), Math.sin((wind * Math.PI) / 180)]
  const density = (x: number, y: number) => {
    const push = (fbm(x / 170, y / 90, seed + 5000, 2) - 0.5) * warp
    const [u, v] = [(x * cos + y * sin + push) / along, (y * cos - x * sin + push * 0.7) / across]
    return masses.reduce((sum, [cx, cy, rx, ry, k]) => sum + k * Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2), fbm(u, v, seed, octaves))
  }
  const thick = (d: number) => Math.min(1, Math.max(0, (d - from) / (to - from)))
  const field = relief(X0, Y0, X1, Y1, STEP, density)
  // A luz compara a densidade com a de alguns passos adiante na própria grade, em vez de calcular outra.
  const [di, dj] = sun.map((v) => Math.round(v / STEP))
  const slope: Relief = { ...field, at: (i, j) => {
    const [d, ahead] = [field.at(i, j), field.at(i + di, j + dj)]
    return d < -5 ? -9 : (d - (ahead < -5 ? d : ahead)) * thick(d) ** 0.5
  } }
  const back = { ...slope, at: (i: number, j: number) => (slope.at(i, j) < -5 ? -9 : -slope.at(i, j)) }
  const levels = Array.from({ length: STEPS }, (_, k) => k / STEPS)
  return {
    body: levels.map((k) => contour(field, from + (to - from) * k)),
    lit: levels.slice(0, 5).map((k) => contour(slope, 0.02 + k * 0.16)),
    dark: levels.slice(0, 5).map((k) => contour(back, 0.02 + k * 0.16)),
  }
}
