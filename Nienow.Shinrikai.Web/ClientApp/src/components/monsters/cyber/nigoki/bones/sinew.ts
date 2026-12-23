import { angleOf, samples, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import { DORSAL_AXES, LIMBS, NECK_AXES, SACRAL_AXES, TAIL_AXES, TAIL_NODES, type Axis } from '../frame'
import type { Mark } from '../ink'
import type { Module } from '../kit'
import { shaded, smooth, stroke } from './sculpt'
import { ribLine } from './trunk'

/*
 * Músculo artificial: feixes de fibra escura que nascem numa crista do osso e terminam em tendão de aço na outra. Dão corpo ao
 * esqueleto entre a queda da subarmadura e o fim, e vão se rompendo antes dos ossos.
 */
/** Feixe pela linha dada, com o ventre de meia largura w. */
const bundle = (line: Pt[], w: number): Mark[] => {
  const axis = smooth(line, false, 7)
  const n = axis.length - 1
  const course = (i: number) => angleOf(axis[Math.max(0, i - 1)], axis[Math.min(n, i + 1)])
  const at = (i: number, s: number) => go(axis[i], course(i), 0, s * w * (0.2 + 0.8 * Math.sin(Math.PI * Math.min(1, Math.max(0, (i / n - 0.04) / 0.92))) ** 0.8))
  const side = (s: number) => axis.map((_, i) => at(i, s))
  const belly = `M${[...side(-1), ...side(1).reverse()].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`
  return [
    ['tendon', stroke(axis)], ['bound', belly], ['dark', belly], ['vein', [-0.72, -0.3, 0.12, 0.54].map((s) => stroke(side(s).slice(1, -1))).join('')], ['hair', [-0.5, -0.08, 0.34, 0.76].map((s) => stroke(side(s).slice(1, -1))).join('')],
    ['edge', stroke(side(-0.86).slice(2, -2))], ['bolt', [axis[0], axis[n]].map((p) => `${p.map((v) => v.toFixed(1)).join(' ')} .9`).join(' ')],
  ]
}
const sinew = (slot: string, from: number, line: Pt[], w: number, far = false): Module => ({ slot, from, bare: true, axis: angleOf(line[0], line[line.length - 1]), w: 2.4, c: line[Math.floor(line.length / 2)], marks: far ? shaded(bundle(line, w)) : bundle(line, w) })
const axis = (a: Pt, b: Pt): Axis => (t, d) => go(lerp(a, b, t), angleOf(a, b), 0, d)

const arm = (name: 'near' | 'far', k: number, from: number): Module[] => {
  const [shoulder, elbow, wrist] = LIMBS[name]
  const [upper, lower, far] = [axis(shoulder, elbow), axis(elbow, wrist), name === 'far']
  return [
    sinew('torso', from + 1, [upper(0.22, 6 * k), upper(0.6, 10.6 * k), lower(-0.12, 11 * k)], 5.4 * k, far), sinew('torso', from, [upper(0.3, -7 * k), upper(0.66, -10 * k), lower(0.1, -6.4 * k)], 5 * k, far),
    sinew(name, from + 1, [lower(0.02, 9 * k), lower(0.36, 11 * k), lower(0.94, 5.6 * k)], 4.4 * k, far), sinew(name, from + 2, [lower(0.04, -7.4 * k), lower(0.34, -9.8 * k), lower(0.94, -5 * k)], 3.8 * k, far),
  ]
}
const shin = (name: 'haunch' | 'farHind', k: number, from: number): Module[] => {
  const on = axis(LIMBS[name][1], LIMBS[name][2])
  const far = name === 'farHind'
  return [sinew(name, from, [on(0.06, 6 * k), on(0.4, 11.4 * k), on(0.84, 15 * k)], 6 * k, far), sinew(name, from + 1, [on(0.12, -9.4 * k), on(0.44, -11 * k), on(0.96, -5 * k)], 4 * k, far)]
}
/** Feixe de uma vértebra à outra, à distância d do eixo. */
const between = (slot: string, on: Axis, from: number, d: number, w: number) => sinew(slot, from, [on(-0.02, d * 0.86), on(0.5, d * 1.08), on(1.02, d * 0.86)], w)

export const SINEWS: Module[] = [
  ...arm('far', 0.86, 13), ...shin('farHind', 0.84, 12), ...arm('near', 1, 16), ...shin('haunch', 1, 15),
  // Coxa: do ílio à patela e do ísquio ao joelho
  sinew('haunch', 16, [[215, 272], [221, 282], [217, 297]], 5), sinew('haunch', 17, [[157, 316], [178, 311], [202, 301]], 5),
  ...NECK_AXES.flatMap((on, i) => [between(`neck${i}`, on, 15 + (i % 2), -15 + i, 4), between(`neck${i}`, on, 16 + (i % 2), 10 - i * 0.6, 3.6)]),
  ...DORSAL_AXES.slice(1).map((on, i) => between('torso', on, 15 + (i % 3), -14, 3.6)), ...SACRAL_AXES.flatMap((on, i) => [between('rump', on, 16, -13, 3.6), between('rump', on, 15 + (i % 2), 9.6, 3.8)]),
  ...TAIL_AXES.slice(0, 7).flatMap((on, i) => { const k = TAIL_NODES[i].up / 27; return [between(`tail${i}`, on, 12 + Math.floor((9 - i) * 0.8), -13 * k, 3.4 * k), between(`tail${i}`, on, 11 + Math.floor((9 - i) * 0.8), 9 * k, 3.6 * k)] }),
  // Entre as costelas, na metade de cima
  ...samples(5).map((_, i): Module => {
    const [a, b] = [smooth(ribLine(i), false, 5), smooth(ribLine(i + 1), false, 5)]
    const strands = samples(8).map((_, k) => [a[k + 3], b[k + 5]])
    return { slot: 'torso', from: 15 + (i % 4), bare: true, burns: true, marks: [['muscle', strands.map((s) => stroke(s)).join('')], ['vein', strands.map((s) => stroke(s)).join('')]] }
  }),
  // Peitoral, do esterno ao úmero, e o trapézio, da escápula à cernelha
  { ...sinew('girdle', 16, [[372, 240], [338, 250], [300, 256]], 7), opens: 12 }, { ...sinew('shoulder', 15, [[257, 155], [288, 158], [320, 176]], 5), opens: 12 },
  // Voo: o deltoide, o bíceps da asa e o extensor do punho
  sinew('arm', 16, [[264, 158], [243, 165], [226, 168.6]], 5), sinew('arm', 15, [[238, 194], [204, 180], [166, 158]], 5), sinew('arm', 14, [[156, 141], [146.6, 110], [153.6, 70]], 3.8), sinew('arm', 15, [[168.6, 140], [173, 112], [163, 70]], 3.2),
  // Mandíbula: o temporal, por baixo da gola, e o masseter
  sinew('head', 17, [[334, 48], [348, 58], [360, 70]], 6), sinew('head', 16, [[352, 66], [357, 76], [358, 88]], 5),
]
