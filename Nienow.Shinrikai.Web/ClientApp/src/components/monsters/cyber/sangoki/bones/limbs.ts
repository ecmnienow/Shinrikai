import { add, angleOf, pt, samples, type Pt } from '../../../../battle/art'
import { go, type LimbSlot } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { blade, swell } from '../armor/kit'
import { footOf, pads, restOf, talon, toeNodes } from '../armor/limbs'
import { spike } from '../armor/skull'
import { joint } from '../armor/vertebra'
import { damper } from '../systems/parts'
import { along, long, type Bone } from './bone'

/*
 * Ossos das patas, no eixo dos músculos de chapa: o úmero e o fêmur sob o canal aceso, dois ossos no antebraço e na canela, um
 * de cada lado dele, e as pontas do cotovelo e do calcâneo dentro das lâminas da armadura. As juntas repetem os cubos dela.
 */
const head = (c: Pt, r: number): Mark[] => [['ink', oval(c, r + 1.8)], ...joint(c, r)]
/** Osso de a até b, afastado do eixo em s0 e s1. */
const beside = (a: Pt, b: Pt, s0: number, s1: number, half: number[]) => {
  const f = along(a, b)
  return long(f(0.04, s0), f(0.97, s1), half, 0.26)
}
/** Osso k da pata; a ponta (tip) é peça à parte, para deitar no chão quando cai. */
type Part = { k: number; marks: Mark[]; tip?: boolean; c?: Pt; axis?: number }
const point = (k: number, a: Pt, b: Pt, tip: Pt, bow: number): Part => ({ k, tip: true, ...spike(0, a, b, tip, bow) })
const fore = (r: Pt[]): Part[] => {
  const f = [0, 1, 2].map((k) => along(r[k], r[k + 1]))
  return [
    point(0, add(r[0], [2, -9]), add(r[0], [11, -5]), add(r[0], [18, -23]), 2), { k: 0, marks: [...long(r[0], r[1], [7.8, 5.5, 4.2, 4, 4.8, 6.3]), ...head(r[0], 6.8)] },
    point(1, f[1](-0.1, -3), f[1](0.16, -6), f[1](-0.27, -16), 1.2), { k: 1, marks: [...beside(r[1], r[2], -4, -2.8, [3.2, 2.2, 1.95, 2.7]), ...beside(r[1], r[2], 4, 2.8, [3.4, 2.4, 2.1, 2.9]), ...head(r[1], 4.5)] },
    { k: 2, marks: [...long(r[2], r[3], [4.2, 2.9, 3.9]), ...head(r[2], 3.3)] },
  ]
}
const hind = (r: Pt[]): Part[] => {
  const f = [0, 1, 2].map((k) => along(r[k], r[k + 1]))
  return [
    point(0, go(r[0], 4, 11), go(r[0], 26, 11), go(r[0], 20, 31), 2), { k: 0, marks: [...long(r[0], r[1], [9.8, 6.8, 5.2, 5, 6, 8]), ...head(r[0], 8.4)] },
    { k: 1, marks: [...beside(r[1], r[2], -5, -3.4, [3.9, 2.7, 2.4, 3.3]), ...beside(r[1], r[2], 5, 3.4, [3.5, 2.4, 2.2, 3]), ...head(r[1], 5.6)] },
    point(2, f[2](-0.16, -3), f[2](0.22, -5.4), f[2](-0.3, -20), 1.6), { k: 2, marks: [...long(r[2], r[3], [4.9, 3.4, 4.7]), ...head(r[2], 4.1)] },
  ]
}
export const limbBones = (part0: LimbSlot): Bone[] => {
  const isHind = part0.endsWith('ind')
  const r = restOf(part0)
  return (isHind ? hind : fore)(r).map(({ k, marks, tip, c = lerp(r[k], r[k + 1], 0.5), axis = angleOf(r[k], r[k + 1]) }) => ({ slot: `${part0}${k}`, from: 20, c, w: tip ? 3 : [8, 5, 4][k], axis, marks }))
}
/** Escápula, sob a ombreira: só nas patas de cá. */
export const SCAPULA: Bone = { slot: 'front-1', from: 20, c: [392, 170], w: 6, axis: -32, marks: [
  ...blade([[366, 178], [376, 167], [390, 158.6], [404, 155], [414, 156]], [[371, 187], [381.6, 176.4], [394, 167.4], [406, 161.6], [414.6, 159.6]], 0.44, true),
  ['navy', 'M376 177.4L386 168L397 162L405 159.4L405.4 161L397.6 164.4L387.4 170.6L377.4 180Z'], ['aura', 'M378 177L387 169.2L403 161'], ['neon', 'M378 177L387 169.2L403 161'], ['seam', 'M375.4 167.8L380.8 177M399 156.6L401.6 163.8'], ['bolt', '371.6 181 .8 410 158 .7'],
] }

/** Dedo i sem a chapa: as duas falanges e a garra, nos nós do dedo blindado. */
export const toeBone = (part0: LimbSlot, i: number) => {
  const [knuckle, knot, root, tip] = toeNodes(part0, i)
  const phalanx = (a: Pt, b: Pt, w: number) => {
    const edge = (side: number) => samples(4).map((u) => go(lerp(a, b, u), angleOf(a, b), 0, side * (w - 0.8 * swell(u))))
    return blade(edge(1), edge(-1), 0.44, true)
  }
  const marks: Mark[] = [...talon(root, tip, 2.1), ...phalanx(knot, root, 1.9), ...phalanx(knuckle, knot, 2.2), ['azure', oval(knot, 1.1)], ['bolt', `${pt(root)} .7`], ...damper(add(knuckle, [2, -3]), add(lerp(knuckle, knot, 0.82), [0, -2]), 0.9)]
  return { c: lerp(knuckle, tip, 0.5), axis: angleOf(knuckle, tip), w: 4, marks }
}
/** Tarso: a peça que junta os três dedos, sobre as almofadas. */
export const tarsus = (part0: LimbSlot): Mark[] => {
  const at = footOf(part0)
  const run = (ps: number[][]) => ps.map(([x, y]) => at(x, y))
  return [
    ...pads(part0, [2.6, -2.6, -7]), ...blade(run([[5.4, -2.6], [1, -4.6], [-4, -3.2], [-9, -0.4]]), run([[5.4, 3.4], [1, 4.8], [-3.8, 4.6], [-8.6, 4.2]]), 0.42, true),
    ...head(at(0.6, 0), 2.6),
  ]
}
