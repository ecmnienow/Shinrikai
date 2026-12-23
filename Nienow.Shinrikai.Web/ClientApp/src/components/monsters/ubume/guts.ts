import { noise, type Pt } from '../../battle/art'
import { fix, lerp, mixPt, p2, ramp, smooth, type Pen } from '../nure/kin'

/*
 * Vísceras que saem do ventre aberto, no espaço da saia (que é o do cenário: ela não gira com o tronco). Cada alça é um laço
 * que balança como peso morto; a partir da metade da vida uma ponta chega ao rio e a correnteza a leva, para a direita.
 */
type Loop = { from: Pt; to: Pt; drop: number; lean: number; seed: number }
/** Na ordem de pintura. A alça k só aparece depois de sair dela (LOOP_AT). */
const LOOPS: Loop[] = [
  { from: [374, 201], to: [362, 203], drop: 34, lean: 9, seed: 1 },
  { from: [354, 201], to: [365, 203], drop: 56, lean: -7, seed: 2.4 },
  { from: [351, 200], to: [360, 203], drop: 24, lean: -10, seed: 4 },
  { from: [369, 203], to: [378, 199], drop: 44, lean: 12, seed: 5.7 },
]
export const LOOP_AT = [3, 4, 5, 9]
export const TRAIL_AT = 6

const line = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
const along = (p: Pt[], u: number): Pt => {
  const k = Math.min(p.length - 1.001, Math.max(0, u) * (p.length - 1))
  return mixPt(p[Math.floor(k)], p[Math.floor(k) + 1], k - Math.floor(k))
}
/** Vasos do mesentério: fios curtos que atravessam a tripa de viés. */
const vessels = (p: Pt[], seed: number) => Array.from({ length: 9 }, (_, i) => {
  const [a, b] = [along(p, (i + 0.4) / 9), along(p, (i + 0.9) / 9)]
  const n = noise(seed + i) - 0.5
  return `M${fix(a[0] - 1.8)} ${fix(a[1] + n)}Q${fix((a[0] + b[0]) / 2 + n * 3)} ${fix((a[1] + b[1]) / 2)} ${fix(b[0] + 1.6)} ${fix(b[1] - n)}`
}).join('')

/** out é quanto elas já desceram; swing, o tranco do corpo que elas repetem com atraso; floor, a linha d'água. */
export function drawGuts(ink: Pen, t: number, out: number, swing: number, floor: number) {
  LOOPS.forEach(({ from, to, drop, lean, seed }, i) => {
    if (!ink.has(`gut.${i}`)) return
    const sway = 2.4 * Math.sin(t * 1.3 + seed) + 0.8 * Math.sin(t * 2.9 + seed * 2) + swing * (0.7 + 0.15 * i)
    const d = drop * out
    const low: Pt = [(from[0] + to[0]) / 2 + lean + sway, Math.min(floor + 2, (from[1] + to[1]) / 2 + d)]
    // O laço desce do lado em que nasce, senão ele se cruza e vira nó.
    const turn = Math.sign(from[0] - to[0])
    const points: Pt[] = [
      from,
      [from[0] + 3 * turn + lean * 0.4 + sway * 0.3, from[1] + d * 0.42],
      [low[0] + 6 * turn, low[1] - Math.min(7, d * 0.3)],
      low,
      [low[0] - 6.4 * turn, low[1] - Math.min(8, d * 0.32)],
      [to[0] - 3.4 * turn + lean * 0.4 + sway * 0.3, to[1] + d * 0.36],
      to,
    ]
    ink.d(`gut.${i}`, line(points))
    ink.d(`gut.${i}.light`, line(points.slice(1, 6).map(([x, y]): Pt => [x - 1.3, y - 0.8])))
    ink.d(`gut.${i}.vessels`, vessels(points, seed * 9))
    // Fio viscoso que se estica da curva de baixo até pingar.
    const age = (t * 0.45 + seed) % 1
    ink.d(`gut.${i}.drip`, `M${p2(low)}m0 3.4q${fix(0.4 * sway)} ${fix(2 + 6 * age)} ${fix(0.2 * sway)} ${fix(3 + 11 * age * age)}`)
  })
  if (!ink.has('gut.trail')) return
  const reach = ramp(out, 0.6, 1)
  const wave = (x: number) => 1.6 * Math.sin(t * 1.7 - x * 0.06) + 0.8 * Math.sin(t * 2.6 - x * 0.11)
  const hung: Pt[] = [[365, 201], [371 + swing * 0.4, 223], [365 + swing * 0.7 + 1.5 * Math.sin(t * 1.2), 251], [374 + swing * 0.4, floor - 6]]
  const afloat = [0, 1, 2, 3, 4, 5, 6].map((k): Pt => {
    const x = 384 + k * lerp(6, 21, reach)
    return [x, floor + 3 + k * 0.5 + wave(x) + 3.4 * Math.sin(k * 1.9 + t * 0.5) * (k / 6)]
  })
  ink.d('gut.trail', line([...hung, ...afloat]))
  ink.d('gut.trail.light', line([...hung, ...afloat].map(([x, y]): Pt => [x - 0.8, y - 1.2])))
  ink.d('gut.trail.vessels', vessels([...hung, ...afloat], 77))
}
