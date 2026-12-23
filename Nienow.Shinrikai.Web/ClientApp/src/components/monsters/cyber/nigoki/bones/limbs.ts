import { angleOf, polar, samples, add, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import { CLAW_FALLS, FOOT_SHOWS, LIMBS, toFar, TOES, type Axis } from '../frame'
import type { Mark } from '../ink'
import { bone, type Bone } from './bone'
import { flat, gem, long, pin, shaded, stroke, tusk, type Girth } from './sculpt'

/*
 * Patas. Na frente: úmero, rádio e ulna com o olécrano, carpo em pedras e quatro dedos. Atrás: fêmur, patela, tíbia e fíbula,
 * calcâneo, tarso e os dedos. Cada garra tem o próprio osso, na mesma dobra da blindada.
 */
/** Eixo do osso: t ao longo dele e d para trás da pata (positivo) ou para a frente. */
const axis = (a: Pt, b: Pt): Axis => (t, d) => go(lerp(a, b, t), angleOf(a, b), 0, d)
const wide = (k: number, list: Girth): Girth => list.map(([l, r]) => [l * k, r * k])
/** Pedra do carpo ou do tarso. */
const stone = (c: Pt, r: number, turn: number) => flat(samples(5).slice(1).map((u) => add(c, polar(r * (0.88 + 0.2 * Math.sin(u * 17 + turn)), turn + u * 360))), { deep: 0.9 })
/** Dedo do metacarpo à raiz da garra: um osso por trecho, o primeiro mais grosso. */
const finger = (ps: Pt[], w: number) => ps.slice(0, -1).flatMap((p, i) => {
  const [a, b] = [p, ps[i + 1]]
  const k = w * (1 - 0.1 * i)
  return long([a, go(lerp(a, b, 0.5), angleOf(a, b), 0, -0.5), b], [[k * 1.16, k * 1.1], [k * 0.74, k * 0.74], [k * 0.68, k * 0.68], [k * 1.08, k * 1.08]], { grain: false })
})
/** Garra, com o encaixe dela na ponta do dedo. */
const talon = (ps: Pt[], w: number): Mark[] => [
  ...tusk(ps, w, { rings: 3, taper: 0.66 }), ...flat([go(ps[0], 0, -w * 0.9, -w), go(ps[0], 0, w * 0.5, -w * 1.2), go(ps[0], 0, w * 1.1, 0), go(ps[0], 0, w * 0.4, w * 1.1), go(ps[0], 0, -w * 0.9, w * 0.8)], { deep: 0.9 }),
  ['scar', stroke([lerp(ps[0], ps[1], 0.6), ps[1]])],
]

// ——— Patas da frente ———
/** Dedos da mão de cá, do carpo à raiz da garra, e a garra de cada um; o polegar primeiro. */
const FINGERS: Pt[][] = [[[296, 374], [287, 391], [277, 400]], [[299, 376], [305, 392], [310, 401]], [[304, 376], [318, 389], [328, 391.4], [336, 398]], [[308, 373], [325, 384], [340, 386.4], [352.6, 395]]]
const TALONS: Pt[][] = [[[277, 400], [265.6, 403.6], [260.8, 419]], [[310, 401], [321, 411], [323.6, 434]], [[336, 398], [348.6, 409], [350.6, 432]], [[352.6, 395], [365.4, 405], [369, 425.4]]]
/** Os da mão de lá, do fundo para a frente. */
const FAR_ORDER = [1, 2, 3, 0]
const ARMS = {
  near: { slots: ['torso', 'near'], k: 1, digits: [0, 1, 3, 2].map((i) => FINGERS[i]) },
  far: { slots: ['torso', 'far'], k: 0.88, digits: FAR_ORDER.map((i) => FINGERS[i].map(toFar(i))) },
} satisfies Record<string, { slots: string[]; k: number; digits: Pt[][] }>
const arm = (name: keyof typeof ARMS): Bone[] => {
  const [[shoulder, elbow, wrist, knuckle], { slots, k, digits }] = [LIMBS[name], ARMS[name]]
  const tone = name === 'far' ? shaded : (marks: Mark[]) => marks
  const [upper, lower, hand] = [axis(shoulder, elbow), axis(elbow, wrist), axis(wrist, knuckle)]
  return [
    bone(slots[0], tone([
      ...long([upper(0, 0), upper(0.4, -1.6), upper(0.7, -1), upper(1, 0)], wide(k, [[6.4, 6.4], [7.6, 6], [6.4, 4.4], [4, 3.6], [3.7, 3.7], [5, 5.4], [7.4, 7.6]])),
      // Crista em que o músculo do ombro se prende
      ...flat([upper(0.2, -5 * k), upper(0.32, -9.6 * k), upper(0.46, -9 * k), upper(0.6, -4 * k), upper(0.44, -3 * k)]),
    ]), { folds: [`${name}Arm`] }),
    bone(slots[1], tone([
      ...tusk([lower(0.02, 8 * k), lower(-0.12, 12 * k), lower(-0.3, 13 * k)], 3.2 * k, { rings: 3 }),
      ...long([lower(-0.08, 7.4 * k), lower(0.2, 5.8 * k), lower(0.6, 4.8 * k), lower(1, 3.8 * k)], wide(k, [[3.6, 3.6], [4.6, 4], [2.8, 2.8], [2.2, 2.2], [2.2, 2.2], [3.2, 3]])),
      ...long([lower(0.02, -3.4 * k), lower(0.34, -5.4 * k), lower(0.7, -4.6 * k), lower(1, -3.2 * k)], wide(k, [[4.8, 4.2], [3, 2.8], [2.5, 2.5], [2.9, 2.9], [4.6, 4]])),
      ...pin(elbow, 3.4 * k),
    ])),
    bone(slots[1], tone([
      ...digits.flatMap((ps) => finger(ps, 2.7 * k)),
      ...([[0.3, 5], [0.36, 0], [0.3, -5], [0.02, 7], [-0.02, 0.6], [0.02, -6]] as Pt[]).flatMap(([t, d], i) => stone(hand(t, d * k), 4.5 * k, i * 40)),
      ...gem([hand(0.02, 2 * k), hand(0.08, 0.4 * k), hand(0.02, -1.2 * k), hand(-0.06, 0.4 * k)]),
    ]), { folds: [`${name}Paw`] }),
  ]
}

// ——— Patas de trás ———
/** talons: a dobra e a ponta de cada garra; as da pata de lá estão em CLAWS. opens: o degrau em que o pé aparece. folds: as juntas da queda, da coxa ao pé. */
type Leg = { slots: string[]; folds: string[][]; k: number; digits: Pt[][]; talons?: Pt[][]; opens?: number }
const LEGS: Record<'haunch' | 'farHind', Leg> = {
  haunch: { slots: ['haunch', 'haunch', 'shank'], folds: [['haunch'], ['haunch'], []], k: 1.1, digits: ([[163, 356], [160, 357], [156.4, 356]] as Pt[]).map((root, i) => [root, ...TOES.shank[i]]),
    talons: [[[183.6, 390], [191.4, 403.6]], [[174, 396.4], [181.4, 410]], [[161, 401], [168, 414]]], opens: CLAW_FALLS.shank },
  farHind: { slots: ['farHind', 'farHind', 'farHind'], folds: [['farThigh'], ['farThigh', 'farShin'], ['farThigh', 'farShin', 'farFoot']], k: 0.9, digits: [[[209, 368], [223, 379], [233, 381], [242, 383]], [[206, 370], [219, 381], [230, 387.6]], [[204, 371], [212, 383], [220, 388]]] },
}
const leg = (name: keyof typeof LEGS): Bone[] => {
  const [[hip, knee, hock, knuckle], { slots, folds, k, digits, talons, opens }] = [LIMBS[name], LEGS[name]]
  const tone = name === 'farHind' ? shaded : (marks: Mark[]) => marks
  const [thigh, shin, foot] = [axis(hip, knee), axis(knee, hock), axis(hock, knuckle)]
  // A canela dobra para trás: a frente dela é o lado negativo.
  return [
    bone(slots[2], tone([
      ...digits.flatMap((ps) => finger(ps, 2.9 * k)),
      ...flat([shin(1.1, -2 * k), shin(1.12, 5 * k), shin(1.03, 11 * k), shin(0.92, 16.6 * k), shin(0.82, 19 * k), shin(0.78, 15.6 * k), shin(0.86, 10 * k), shin(0.92, 5 * k), shin(0.94, 0)], { deep: 0.8 }),
      ...([[0.06, 3], [0.1, -4], [0.24, 0]] as Pt[]).flatMap(([t, d], i) => stone(foot(t, d * k), 4.3 * k, i * 50)),
    ]), { opens, folds: folds[2] }),
    ...(talons ? [bone(slots[2], talons.flatMap((ps, i) => talon([digits[i][digits[i].length - 1], ...ps], 3.5 * k)), { opens: FOOT_SHOWS })] : []),
    bone(slots[1], tone([
      ...long([shin(0.02, -7.4 * k), shin(0.4, -7.6 * k), shin(0.76, -6 * k), shin(1, -4.4 * k)], wide(k, [[2.6, 2.4], [1.7, 1.7], [1.5, 1.5], [1.7, 1.7], [2.5, 2.5]]), { grain: false }),
      ...long([shin(0.01, 0.6 * k), shin(0.34, 1.6 * k), shin(0.7, 1 * k), shin(1, 0.6 * k)], wide(k, [[6.4, 6], [5.4, 4.4], [3.6, 3.4], [3.1, 3.1], [3.4, 3.4], [5, 4.8]])),
    ]), { folds: folds[1] }),
    bone(slots[0], tone([
      ...long([thigh(0.1, 0), thigh(0.5, -1.4 * k), thigh(1, 0)], wide(k, [[7, 7], [5.8, 5.4], [4.6, 4.4], [5, 5], [7.4, 7.2]])),
      ...flat([thigh(1, -6.6 * k), thigh(1.14, -8.6 * k), thigh(1.3, -5 * k), thigh(1.34, 0.6 * k), thigh(1.2, 3 * k), thigh(1.12, -2 * k)], { deep: 0.9 }), ...pin(knee, 3.6 * k),
    ]), { folds: folds[0] }),
  ]
}

// ——— Garras, na dobra de cada dedo ———
const claw = (slot: keyof typeof CLAW_FALLS, ps: Pt[], w: number, far = false) => bone(slot, far ? shaded(talon(ps, w)) : talon(ps, w), { opens: CLAW_FALLS[slot] })
const CLAWS: Bone[] = [
  claw('clawN0', TALONS[0], 3.6), claw('clawN1', TALONS[1], 4.2), claw('clawN2', TALONS[2], 4.2), claw('clawN3', TALONS[3], 4),
  ...(['clawF0', 'clawF1', 'clawF2', 'clawF3'] as const).map((slot, i) => claw(slot, TALONS[i].map(toFar(i)), i ? 3.6 : 3.2, true)), claw('clawH', [[242, 383], [256, 385], [262.8, 397.6]], 3.2, true), claw('hook', [[232, 386.6], [246, 388.4], [253.6, 402]], 3.2, true),
]

export const LIMB_BONES = { farHind: leg('farHind'), far: arm('far'), near: arm('near'), haunch: leg('haunch'), claws: CLAWS }
