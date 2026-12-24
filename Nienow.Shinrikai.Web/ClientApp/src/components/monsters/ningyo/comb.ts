import type { Pt } from '../../battle/art'
import { palmOf, type HandPose } from '../nure/hand'
import { cos, fix, p2, plus, sin, times, type V3 } from '../nure/kin'
import { lock } from '../YukiOnna'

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
  [-6.4, -4.4, -2.9, -0.6, 0.9, 3.2, 5.3, 6.6].map((v, i) => `M${p2(at(31 + (i % 3), v * 0.86))}Q${p2(at(25, v))} ${p2(at(18.4 + (i % 2), v))}`).join('')

/** Mecha de cá em repouso: da têmpora, por cima do ombro, até a altura do quadril. */
const HANGING: Pt[] = [[347, 63.4], [309, 92], [279, 142], [274, 194]]
/** A mecha com o ponto along dela levado a point por force (0 a 1); root é a têmpora, que gira com a cabeça. */
export function combed(root: Pt, point: V3, along: number, force: number, sway: number) {
  const v = 1 - along
  const w = [v ** 3, 3 * v * v * along, 3 * v * along * along, along ** 3]
  const free = HANGING.map(([x, y], i): Pt => (i ? [x + (sway * i * i) / 9, y] : root))
  const [dx, dy] = [0, 1].map((k) => force * (point[k] - free.reduce((sum, p, i) => sum + w[i] * p[k], 0)))
  const share = 1 / (w[1] ** 2 + w[2] ** 2 + w[3] ** 2)
  return lock(free.map(([x, y], i): Pt => (i ? [x + dx * w[i] * share, y + dy * w[i] * share] : [x, y])), 4, 7.5, 5, 3)
}
