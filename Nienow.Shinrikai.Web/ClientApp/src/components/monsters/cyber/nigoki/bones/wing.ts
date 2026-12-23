import { angleOf, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import { ribbon, stretch, WING, type Axis } from '../frame'
import type { Mark } from '../ink'
import { bone, type Bone } from './bone'
import { flat, hollow, long, pin, stroke, tusk } from './sculpt'

/*
 * Asa: o úmero com a crista em que o músculo do voo se prende, ulna e rádio separados, o carpo com a garra do polegar e quatro
 * dedos em falanges com nós. O dedo mestre leva o canal de plasma por dentro.
 */
const { shoulder, elbow, spurRoot, spur, fingers } = WING
const upper: Axis = (t, d) => go(lerp(shoulder, elbow, t), angleOf(shoulder, elbow), 0, d)

const ARM: Mark[] = [
  // Esporão que estica a membrana junto do corpo
  ...tusk([spurRoot, lerp(spurRoot, spur, 0.5), spur], 2.8, { rings: 3 }), ...long([upper(0.76, -5), [185, 175], spurRoot], [[2.6, 2.6], [1.7, 1.7], [1.7, 1.7], [2.7, 2.7]], { grain: false }),
  // Ulna, atrás, com os botões em que a membrana se prende, e o rádio, na frente
  ...long([[157.6, 149], [152.6, 122], [153, 92], [156.4, 64]], [[4.8, 4.4], [3, 3], [2.5, 2.5], [2.5, 2.5], [2.8, 2.8], [4, 4]]), ['hole', '153.6 130 .8 152.4 118 .8 152.2 106 .8 152.6 94 .8 153.8 82 .8'],
  ...long([[166, 146], [168.4, 120], [166, 92], [161.6, 64]], [[3.6, 3.6], [2.2, 2.2], [1.8, 1.8], [2, 2], [3.2, 3.2]]),
  ...flat([upper(0.06, 5), upper(0.12, 12), upper(0.22, 14.4), upper(0.34, 12), upper(0.48, 4), upper(0.3, 3)], { deep: 0.8 }), ...hollow([upper(0.18, 8), upper(0.24, 10), upper(0.34, 7.4), upper(0.26, 5.4)]),
  ...long([upper(0, 0), upper(0.34, 1.6), upper(0.7, 1.4), upper(1, 0)], [[8.6, 8], [8, 8], [5.4, 5.4], [4.4, 4.4], [4.5, 4.5], [6, 6], [8, 7.6]]),
  // Olécrano da asa
  ...flat([upper(1.02, -6), upper(1.12, -7.6), upper(1.2, -2), upper(1.14, 4), upper(1.04, 5.6)], { deep: 0.9 }), ...pin(elbow, 4), ...pin(shoulder, 5.4),
]

/** Dedo em falanges, entre os cortes dados: um osso com nó em cada ponta, e a última afinada. */
const digit = (slot: string, ps: Pt[], cuts: number[], w: number, plasma = false): Bone[] => cuts.slice(0, -1).map((t0, i): Bone => {
  const run = stretch(ps, t0, cuts[i + 1], 4)
  const k = w * (1 - 0.5 * t0)
  if (i === cuts.length - 2) return bone(slot, tusk(run, k * 1.1, { rings: 3, taper: 0.7 }))
  const [a, b] = ribbon(stretch(ps, t0 + 0.03, cuts[i + 1] - 0.03, 6), () => k * 0.42)
  return bone(slot, [
    ...long(run, [[k * 1.4, k * 1.4], [k * 0.94, k * 0.94], [k * 0.78, k * 0.78], [k * 0.78, k * 0.78], [k * 0.92, k * 0.92], [k * 1.32, k * 1.32]], { grain: false }),
    ...(plasma ? [['navy', `M${[...a, ...b.slice().reverse()].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`], ['neon', stroke(stretch(ps, t0 + 0.05, cuts[i + 1] - 0.05, 6))]] as Mark[] : [['hair', stroke(run.slice(1, -1))]] as Mark[]),
  ])
})

const HAND: Mark[] = [
  ...tusk([[161, 45], [175, 36.4], [188, 36.8], [197, 46]], 6, { rings: 4, taper: 0.7 }),
  ...flat([[152, 52], [154, 45], [161, 40], [168, 41.6], [169, 49], [165.6, 57], [159, 60.6], [153, 58]], { deep: 0.7 }), ...flat([[153, 44], [157, 38.6], [163, 36], [161, 41.6], [156, 46]], { deep: 0.9 }), ...pin([160.6, 50], 4),
]
export const WING_BONES: Bone[] = [
  bone('arm', ARM), ...digit('fin', fingers[0], [0, 0.42, 0.76, 1], 2.1), ...digit('finger1', fingers[1], [0, 0.32, 0.62, 0.84, 1], 2.4), ...digit('finger2', fingers[2], [0, 0.22, 0.46, 0.68, 0.86, 1], 3.2, true), ...digit('finger3', fingers[3], [0, 0.36, 0.7, 1], 2.5), bone('cap', HAND),
]
