import type { Pt } from '../../battle/art'
import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import type { Grip } from '../nure/hand'
import { plateau } from '../nure/kin'
import { lerpTable } from '../parts/proportions'

/*
 * Coreografia dos braços da moça da estrada, no espaço do tronco da Nure-onna (ArmKey, em nure/clips.ts). O ciclo é o de 24 s do
 * Kitsune.css, com que ele tem de casar: a borla da máscara (2 a 4,2 s), a cabeça que pende (4,8 a 9,6), a rajada (13,4 a 20),
 * as pregas da gola (15,7 a 19,1) e o sorriso com a piscadela (de 21 em diante).
 */
export const CYCLE = 24
/** cycle leva o relógio do svg ao das animações do CSS, que começam em outro instante. */
export type Act = { lure: boolean; real: boolean; marks: Marks; cycle: (t: number) => number }

const at = (time: number, [, ...rest]: ArmKey): ArmKey => [time, ...rest] as ArmKey
/** Lanterna caída na mão, com o cotovelo solto; a mão de lá, no quadril. */
const HELD: ArmKey = [0, 268, 151, 32, 0, 1, -0.2, -10, 0, -30]
const HIP: ArmKey = [0, 413, 205, 18, 1, 0.05, -0.5, 31, 36, 0]
/** A mão que junta as duas golas no peito, e a que esconde o riso. */
const COLLAR: ArmKey = [0, 374, 151, 46, 1, 0.6, -0.2, 34, 6, 10]
const LIPS: ArmKey = [0, 372, 106, 46, 1, 0.7, -0.2, 20, 14, 0]

/** Balança a lanterna, ergue-a para ver quem vem, resiste ao vento e, no fim, acena com ela. */
const LANTERN = clip(CYCLE, [
  at(0, HELD),
  [2.2, 265, 153, 31, 0, 1, -0.2, -6, 4, -26],
  [4.2, 269, 149, 32, 0, 1, -0.2, -12, -2, -33],
  [5.3, 274, 156, 30, 0, 1, -0.2, -10, 6, -28],
  [6.8, 258, 112, 28, -0.1, 1, -0.2, 0, -4, -34],
  [8.3, 253, 108, 32, -0.1, 1, -0.2, 6, -8, -36],
  [9.8, 258, 114, 28, -0.1, 1, -0.2, 0, 0, -34],
  [11.4, 265, 153, 31, 0, 1, -0.2, -8, 6, -26],
  at(13.2, HELD),
  [14, 281, 158, 34, 0, 1, -0.2, -10, 4, -44],
  [14.8, 275, 151, 36, 0, 1, -0.2, -4, -6, -44],
  [15.7, 280, 156, 35, 0, 1, -0.2, -10, 2, -46],
  [16.7, 274, 150, 36, 0, 1, -0.2, -4, -4, -44],
  [17.8, 279, 155, 35, 0, 1, -0.2, -8, 2, -46],
  [18.9, 274, 152, 34, 0, 1, -0.2, -6, -2, -42],
  [20.4, 266, 152, 32, 0, 1, -0.2, -10, 2, -22],
  [21.7, 263, 138, 31, 0, 1, -0.2, -4, -4, -32],
  [22.3, 265, 145, 31, 0, 1, -0.2, -8, 4, -26],
  [22.9, 263, 137, 31, 0, 1, -0.2, -4, -4, -32],
  at(CYCLE, HELD),
], [[0, 'hold'], [CYCLE, 'hold']])

/** Quadril; ajeita a mecha atrás da orelha; quadril; fecha a gola que o vento abriu; quadril. */
const FAR = clip(CYCLE, [
  at(0, HIP),
  at(0.9, HIP),
  [1.65, 403, 154, 42, 1, 0.5, -0.3, 46, -4, 0],
  [2.3, 398, 104, 35, 1, 0.8, -0.3, 44, -4, 18],
  [2.65, 396, 98, 34, 1, 1, -0.3, 40, -10, 30],
  [3, 397.6, 94, 34, 1, 1, -0.3, 48, -16, 30],
  [3.4, 402, 98, 30, 1, 1, -0.3, 60, -20, 28],
  [3.85, 409, 114, 33, 1, 0.7, -0.3, 56, -2, 10],
  [4.55, 408, 152, 40, 1, 0.5, -0.3, 48, -6, 0],
  at(5.6, HIP),
  [9, 413.6, 206.6, 18, 1, 0.05, -0.5, 27, 40, 0],
  at(13.4, HIP),
  [14.35, 438, 142, 14, 0.8, 1, -0.3, 34, -16, 0],
  [15.05, 402, 132, 44, 1, 0.8, -0.3, 34, -6, 0],
  at(15.75, COLLAR),
  [16.5, 372, 148, 46, 1, 0.6, -0.2, 34, 12, 10],
  [17.2, 376, 153, 46, 1, 0.6, -0.2, 32, 2, 8],
  [18, 373, 149.6, 46, 1, 0.6, -0.2, 34, 9, 10],
  at(18.95, COLLAR),
  [19.6, 402, 158, 42, 1, 0.5, -0.3, 36, -4, 0],
  [20.3, 425, 180, 28, 1, 0.3, -0.4, 34, 8, 0],
  at(21.3, HIP),
  at(CYCLE, HIP),
], [
  [0, 'press'], [0.9, 'press'], [1.6, 'rest'], [2.2, 'open'], [2.5, 'pinch'], [3.4, 'pinch'], [3.8, 'open'], [4.5, 'rest'], [5.6, 'press'],
  [13.4, 'press'], [14.2, 'splay'], [15, 'open'], [15.7, 'clutch'], [18.95, 'clutch'], [19.5, 'open'], [20.3, 'rest'], [21.3, 'press'], [CYCLE, 'press'],
])
/** Quanto a mecha está presa entre o polegar e o indicador. */
export const lockAt = (u: number) => plateau(u % CYCLE, 2.45, 2.65, 3.45, 3.75)
/** Rajada: arranca a lanterna para trás e deita as mangas, com o vaivém do cabelo. */
export const gustAt = (u: number) => plateau(u % CYCLE, 13.4, 14.6, 18.8, 20.2) * (0.75 + 0.25 * Math.sin(u * 6.5))

const HOLD: [number, 'hold'][] = [[0, 'hold'], [3, 'hold']]
/** O aluno acertou: ela se encolhe, a lanterna salta e a mão corre para o peito. */
const HIT: Beat = {
  near: clip(1.8, [[0, 270, 146, 32, 0, 1, -0.2, -8, 0, -34], [0.24, 272, 128, 32, -0.1, 1, -0.2, 0, -6, -46], [0.6, 278, 152, 33, 0, 1, -0.2, -8, 4, -46], [1.1, 273, 149, 33, 0, 1, -0.2, -8, 0, -40], at(1.8, HELD)], HOLD, false),
  far: clip(1.8, [[0, 420, 158, 28, 1, 0.5, -0.4, 40, 0, 0], [0.3, 424, 132, 30, 1, 0.8, -0.3, 40, -28, 0], [0.7, 374, 146, 46, 1, 0.6, -0.2, 34, 12, 8], at(1.2, COLLAR), [1.8, 418, 172, 34, 1, 0.4, -0.3, 34, 0, 0]],
    [[0, 'rest'], [0.25, 'splay'], [0.62, 'press'], [1.2, 'press'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.38, 1.2, 1.8),
}
/** O aluno errou: ela lhe estende a lanterna no rosto e ri por trás da manga. */
const LAUGH: Beat = {
  near: clip(2.4, [[0, 274, 146, 32, 0, 1, -0.2, -8, 4, -22], [0.26, 274, 140, 31, -0.1, 1, -0.2, 0, -4, -42], [0.6, 251, 118, 38, -0.1, 1, -0.2, 6, -8, -38], [1.5, 253, 114, 38, -0.1, 1, -0.2, 4, 0, -38], at(2.4, HELD)], HOLD, false),
  far: clip(2.4, [[0, 422, 160, 28, 1, 0.5, -0.4, 40, 0, 0], at(0.55, LIPS), [0.75, 371, 103.6, 46, 1, 0.7, -0.2, 22, 18, 0], at(0.95, LIPS), [1.15, 371, 103.8, 46, 1, 0.7, -0.2, 22, 18, 0], at(1.35, LIPS), [1.6, 373, 107, 46, 1, 0.7, -0.2, 20, 12, 0], [2.4, 424, 166, 28, 1, 0.4, -0.4, 38, 0, 0]],
    [[0, 'rest'], [0.5, 'rest'], [1.5, 'rest'], [2.4, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.35, 1.6, 2.4),
}
/** Descoberta: a mão vai à máscara que cai, não a pega e tenta esconder as orelhas que brotam; a outra some com a lanterna. */
const REVEAL: Beat = {
  near: clip(2.6, [[0, 270, 144, 32, 0, 1, -0.2, -6, 0, -34], [0.36, 270, 122, 30, -0.1, 1, -0.2, 2, -8, -46], [0.75, 266, 130, 33, -0.1, 1, -0.2, 0, 2, -44], [1.25, 257, 110, 30, -0.1, 1, -0.2, 0, -8, -42], [2.6, 257, 110, 30, -0.1, 1, -0.2, 0, -6, -42]], HOLD, false),
  far: clip(2.6, [[0, 420, 176, 28, 1, 0.4, -0.4, 40, 6, 0], [0.46, 402, 76, 20, 1, 0.3, -0.2, 60, 4, 0], [0.62, 404, 88, 24, 1, 0.3, -0.2, 60, 26, 0], [0.92, 397, 64, 18, 1, 0.2, -0.2, 66, 34, 0], [1.25, 398, 66, 18, 1, 0.2, -0.2, 66, 40, 0], [2.6, 398, 66, 18, 1, 0.2, -0.2, 66, 40, 0]],
    [[0, 'splay'], [0.4, 'splay'], [0.6, 'clutch'], [0.82, 'open'], [1.05, 'press'], [2.6, 'press']], false),
  weight: (t) => plateau(t, 0, 0.5, 3, 4),
}
/** De volta: sai da fumaça com o riso atrás da manga e a lanterna baixa, que ela ergue como se nada tivesse acontecido. */
const RETURN: Beat = {
  near: clip(3.4, [[0, 284, 178, 28, -0.2, 1, -0.2, -10, 4, -34], [1.3, 280, 174, 30, -0.1, 1, -0.2, -10, 4, -34], [2.3, 260, 122, 30, -0.1, 1, -0.2, 0, -8, -36], at(3.4, HELD)], HOLD, false),
  far: clip(3.4, [at(0, LIPS), [1.5, 371, 104, 46, 1, 0.7, -0.2, 22, 18, 0], at(1.7, LIPS), [1.9, 371, 104, 46, 1, 0.7, -0.2, 22, 18, 0], at(2.1, LIPS), [2.7, 408, 154, 42, 1, 0.5, -0.3, 40, -6, 0], at(3.4, HIP)], [[0, 'rest'], [2.1, 'rest'], [2.7, 'open'], [3.4, 'press']], false),
  weight: (t) => plateau(t, -1, 0, 2.8, 3.4),
}

/** Dedos em volta da vara, com o polegar por cima do indicador. */
const POLE: Grip = [[58, 78, 40, 0], [64, 80, 42, 0], [68, 82, 44, 0], [72, 84, 46, 0], [40, 50, 40, 20]]
/*
 * No corpo realista o braço encolhe mais que o tronco e a cabeça menos que ele: o alvo da mão de lá (altura do pulso) muda para
 * ela chegar ao mesmo ponto do rosto, da gola e do quadril.
 */
const NUDGE_X: Pt[] = [[60, -11], [108, -9], [151, -9], [201, 4]]
const NUDGE_Y: Pt[] = [[60, 0], [108, -2.4], [151, -1], [201, -3]]

const IDLE: Record<Side, Clip> = { near: LANTERN, far: FAR }
/** Pose de um braço no instante t do svg: o ciclo e, por cima, o que estiver acontecendo. */
export function gestureOf(side: Side, { lure, real, marks, cycle }: Act, t: number): Pose {
  let pose = read(side, IDLE[side], cycle(t))
  // A volta vem por último: o erro que a traz também é um ataque.
  const beats: [Beat, number, boolean][] = [[HIT, marks.hit, lure], [LAUGH, marks.attack, lure], [REVEAL, marks.reveal, !lure], [RETURN, marks.hide, lure]]
  beats.forEach(([beat, from, on]) => {
    const u = t - from
    if (on && u >= 0 && u < beat.near.length) pose = blend(side, pose, read(side, beat[side], u), beat.weight(u))
  })
  if (side === 'near') return { ...pose, grip: POLE }
  const [x, y, z] = pose.wrist
  return real ? { ...pose, wrist: [x + lerpTable(NUDGE_X, y, false), y + lerpTable(NUDGE_Y, y, false), z] } : pose
}
