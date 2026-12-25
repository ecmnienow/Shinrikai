import { at, frame, noise, type Pt } from '../../battle/art'
import { palmOf, type HandPose } from '../body/hand'
import { cos, fix, flat, lerp, plus, ramp, sin, times, type V3 } from '../body/kin'
import { brush } from '../face/pen'

/*
 * O pente (kushi) na mão de cá e a mecha que ele penteia, os dois tirados da mão no mesmo quadro: a mecha passa pelo meio
 * dos dentes e cede para onde a mão a leva.
 */
/** Inclinação do pente para o lado da palma: ele acompanha os dedos, que se dobram sobre a costa. */
const TILT = 16
/** at leva um ponto do pente (o do desenho em Kushi, com os dentes em +x) para o espaço do tronco. */
export function combIn(hand: HandPose) {
  const [x, y, z] = hand.axes
  const teeth = plus(times(x, cos(TILT)), times(z, sin(TILT)))
  const spine = palmOf(hand, 23, 0.4, 5.4)
  const at = (u: number, v: number): V3 => plus(spine, plus(times(teeth, u - 15), times(y, v)))
  const [ox, oy] = at(0, 0)
  return { at, matrix: `matrix(${[teeth[0], teeth[1], y[0], y[1], ox, oy].map(fix).join(' ')})` }
}
export type Comb = ReturnType<typeof combIn>
/** Fios que entram pelos dentes e somem embaixo da costa, por cima do pente. */
export const veil = ({ at }: Comb) =>
  Array.from({ length: 13 }, (_, i) => {
    const v = -6.6 + 1.1 * i
    const [from, to, curl] = [28 + 5 * noise(i + 91), 18.4 + 1.6 * noise(i + 101), 1.4 + 1.6 * noise(i + 111)]
    return brush([at(from, v * 0.72 - 2 * curl), at(25, v * 0.9 - 0.6 * curl), at(21.6, v), at(to, v)].map(flat), (t) => 0.6 * Math.sin(Math.PI * 0.9 * t))
  }).join('')

/** Mecha de cá em repouso: da têmpora, por cima do ombro, até a altura do quadril. */
const HANGING: Pt[] = [[333, 74], [304, 98], [279, 142], [274, 194]]
const ROPES = 6
/** A mecha encharcada ao longo de uma espinha: cordas que se colam umas às outras, cada uma com o volume, os fios e o brilho dela. */
function ropes(spine: Pt[]) {
  const all = Array.from({ length: ROPES }, (_, i) => {
    const [lane, end] = [(2 * (i + 0.5)) / ROPES - 1, 1.08 - 0.26 * noise(i + 61)]
    /** Ponto da corda na altura t, a off larguras do meio dela. */
    const on = (t: number, off = 0): Pt => {
      const [[x, y], { nx, ny }] = [at(spine, t * end), frame(spine, t * end)]
      const across = (3 + 3.4 * ramp(t, 0, 0.6)) * (lane + 0.12 * Math.sin(t * 6 + i * 2)) + off
      return [x + nx * across, y + ny * across]
    }
    const run = (t0: number, t1: number, width: (t: number) => number, off = 0) => brush(Array.from({ length: 7 }, (_, k) => on(lerp(t0, t1, k / 6), off)), width)
    const full = (t: number) => (1.5 + 1.2 * ramp(t, 0, 0.5)) * Math.min(1, (1 - t) / 0.3) ** 0.7
    const glow = (c: number, long: number, wide: number) => run(c - long, c + long, (t) => wide * Math.sin(Math.PI * t), -0.3)
    const [high, low] = [0.3 + 0.1 * noise(i + 71), 0.64 + 0.12 * noise(i + 81)]
    return {
      deep: run(0, 1, (t) => full(t) + 0.7 * Math.min(1, (1 - t) * 8)), body: run(0, 1, full), strand: run(0.06, 0.92, (t) => 0.26 * Math.sin(Math.PI * t), 0.55),
      lit: glow(high, 0.12, 0.75) + glow(low, 0.09, 0.6), core: glow(high, 0.08, 0.3) + glow(low, 0.05, 0.24),
    }
  })
  const layer = (name: keyof (typeof all)[number]) => all.map((rope) => rope[name]).join('')
  return { deep: layer('deep'), body: layer('body'), strand: layer('strand'), lit: layer('lit'), core: layer('core') }
}
/** A mecha com o ponto along dela levado a point por force (0 a 1); root é a têmpora, que gira com a cabeça. */
export function combed(root: Pt, point: V3, along: number, force: number, sway: number) {
  const v = 1 - along
  const w = [v ** 3, 3 * v * v * along, 3 * v * along * along, along ** 3]
  const free = HANGING.map(([x, y], i): Pt => (i ? [x + (sway * i * i) / 9, y] : root))
  const [dx, dy] = [0, 1].map((k) => force * (point[k] - free.reduce((sum, p, i) => sum + w[i] * p[k], 0)))
  const share = 1 / (w[1] ** 2 + w[2] ** 2 + w[3] ** 2)
  return ropes(free.map(([x, y], i): Pt => (i ? [x + dx * w[i] * share, y + dy * w[i] * share] : [x, y])))
}
