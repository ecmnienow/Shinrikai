import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import { clamp, plateau, ramp } from '../nure/kin'

/*
 * Coreografia da mulher das neves, no espaço do tronco em pé, com as trilhas de braço da Nure-onna (ArmKey). Na isca os dois braços
 * só têm um assunto, o bebê; livres dele, o de cá chama para o frio e sopra a neve da palma, e o de lá conduz a nevasca.
 */
/** from é a faixa de que ela veio, de onde a pose passa para a de agora. */
export type Stage = { s: number; lure: boolean }
export type Act = Stage & { marks: Marks; from: Stage }

const at = (time: number, [, ...rest]: ArmKey): ArmKey => [time, ...rest] as ArmKey

/** Ciclo da isca: nina, ajeita a manta, nina de novo, estende o bebê ao viajante e o recolhe. */
export const LURE_CYCLE = 18
const UNDER_HEAD: ArmKey = [0, 316, 166, 46, -0.5, 1, -0.3, 84, 4, 0]
const UNDER_HEAD_UP: ArmKey = [0, 313, 162.6, 47, -0.5, 1, -0.3, 80, 2, 0]
const UNDER_LEGS: ArmKey = [0, 366, 168, 44, 1, 0.6, -0.2, 58, 4, 0]
const UNDER_LEGS_UP: ArmKey = [0, 364, 169.6, 44, 1, 0.6, -0.2, 54, 8, 0]
const HOLD_NEAR = clip(LURE_CYCLE, [
  at(0, UNDER_HEAD), at(1.5, UNDER_HEAD_UP), at(3, UNDER_HEAD),
  [4.6, 318, 165, 45, -0.5, 1, -0.3, 86, 6, 0],
  [7, 317, 166.4, 46, -0.5, 1, -0.3, 84, 4, 0],
  at(8.5, UNDER_HEAD_UP), at(9.8, UNDER_HEAD),
  [11.6, 278, 149, 46, -0.3, 1, -0.3, 70, -8, 0],
  [12.6, 275, 146.6, 47, -0.3, 1, -0.3, 72, -12, 0],
  [13.8, 276, 149, 46, -0.3, 1, -0.3, 70, -6, 0],
  [15.6, 319, 163, 44, -0.5, 1, -0.3, 86, 10, 0],
  at(LURE_CYCLE, UNDER_HEAD),
], [[0, 'cup'], [11, 'cup'], [12.6, 'spill'], [13.8, 'cup'], [LURE_CYCLE, 'cup']])
const HOLD_FAR = clip(LURE_CYCLE, [
  at(0, UNDER_LEGS), at(1.5, UNDER_LEGS_UP), at(3, UNDER_LEGS),
  [4.2, 362, 158, 53, 1, 0.6, -0.2, 34, 4, 0],
  [4.8, 359, 156, 55, 1, 0.6, -0.2, 26, 16, 0],
  [5.4, 362, 158, 54, 1, 0.6, -0.2, 34, 2, 0],
  [6, 359, 159, 55, 1, 0.6, -0.2, 28, 18, 0],
  at(7.2, UNDER_LEGS), at(8.5, UNDER_LEGS_UP), at(9.8, UNDER_LEGS),
  [11.6, 333, 161, 52, 1, 0.8, -0.2, 50, 0, 0],
  [12.6, 330, 159, 53, 1, 0.8, -0.2, 52, -4, 0],
  [13.8, 332, 161, 52, 1, 0.8, -0.2, 50, 0, 0],
  [15.6, 367, 166, 43, 1, 0.6, -0.2, 58, 10, 0],
  at(LURE_CYCLE, UNDER_LEGS),
], [[0, 'cup'], [3.4, 'rest'], [4.6, 'pinch'], [5.3, 'pinch'], [6, 'stroke'], [7, 'cup'], [LURE_CYCLE, 'cup']])
/** Quanto a cabeça pende para o viajante, no pedido. */
export const pleaOf = ({ lure }: Act, t: number) => (lure ? -5 * plateau(t % LURE_CYCLE, 10.4, 11.8, 13.6, 15.2) : 0)

/** Chama à japonesa, colhe neve na palma, leva-a aos lábios e a sopra; o braço acompanha o que o vento leva. */
const CALL_CYCLE = 14
const REACH: ArmKey = [0, 253, 142, 26, -0.2, 1, -0.3, -46, -6, 0]
const CALLING = clip(CALL_CYCLE, [
  at(0, REACH),
  [1.3, 257, 124, 32, -0.2, 1, -0.3, -46, -22, 0],
  [1.9, 254, 132, 35, -0.2, 1, -0.3, -54, 34, 0],
  [2.5, 258, 123, 32, -0.2, 1, -0.3, -47, -22, 0],
  [3.1, 255, 131, 35, -0.2, 1, -0.3, -54, 34, 0],
  [3.8, 257, 126, 33, -0.2, 1, -0.3, -46, -14, 0],
  [5.2, 262, 136, 40, -0.2, 1, -0.3, 66, -4, 0],
  [6.2, 268, 132, 44, -0.3, 1, -0.3, 78, 4, 0],
  [7.2, 322, 123, 58, 0.2, 1, -0.3, 66, -54, 14],
  [8.6, 322, 121, 58, 0.2, 1, -0.3, 64, -60, 14],
  [9.8, 266, 118, 42, -0.3, 1, -0.3, 74, -18, 0],
  [11.2, 251, 134, 30, -0.2, 1, -0.3, 30, -10, 4],
  [12.6, 251, 146, 25, -0.2, 1, -0.3, -36, 8, -6],
  at(CALL_CYCLE, REACH),
], [[0, 'open'], [1.2, 'call'], [1.85, 'fold'], [2.45, 'call'], [3.05, 'fold'], [3.8, 'open'], [5, 'open'], [6.1, 'cup'], [7.2, 'open'], [8.6, 'open'], [9.4, 'spill'], [10.4, 'fan'], [12.4, 'rest'], [CALL_CYCLE, 'open']])
/** Neve na palma: quando ela se junta, e o sopro, em segundos do ciclo. */
const GATHER = 5.4
const BLOW = 8
/** Quanta neve há na palma e há quanto tempo ela foi soprada, em segundos (negativo antes disso). */
export function palmSnow({ s, lure, marks: { reveal, hide, worse, better, attack, hit } }: Act, t: number) {
  const u = t % CALL_CYCLE
  const calm = ramp(t - Math.max(reveal, hide, worse, better, attack, hit), 2.4, 3)
  return { heap: s < 2 && !lure ? calm * ramp(u, GATHER, GATHER + 0.9) * (u < BLOW + 2.6 ? 1 : 0) : 0, blown: u - BLOW }
}

/** A manga recolhida ao peito; o vento a abre, o braço sobe conduzindo a nevasca, com a mão como batuta, e volta. */
const STORM_CYCLE = 17
const CHEST: ArmKey = [0, 368, 154, 46, 1, 0.5, -0.3, 24, 10, 0]
const STORM = clip(STORM_CYCLE, [
  at(0, CHEST),
  [2.4, 367, 152, 46, 1, 0.5, -0.3, 26, 14, 0],
  at(4.2, CHEST),
  [5.4, 424, 150, 38, 0.9, 0.9, -0.3, 16, -16, 0],
  [6.6, 445, 128, 22, 0.7, 1, -0.3, 16, -10, 4],
  [7.8, 443, 100, 20, 0.7, 1, -0.2, 34, -26, 0],
  [8.8, 430, 92, 24, 0.8, 1, -0.2, 44, 16, 0],
  [9.8, 447, 101, 22, 0.7, 1, -0.2, 30, -26, 0],
  [10.8, 431, 93, 24, 0.8, 1, -0.2, 44, 14, 0],
  [12, 447, 112, 24, 0.7, 1, -0.2, 24, -20, 0],
  [13.4, 436, 158, 28, 0.8, 0.9, -0.3, 10, 12, -6],
  [15, 400, 166, 42, 1, 0.6, -0.3, 22, 4, 0],
  at(STORM_CYCLE, CHEST),
], [[0, 'rest'], [2.4, 'hold'], [4.2, 'rest'], [5.3, 'open'], [6.6, 'fan'], [7.8, 'open'], [8.8, 'fan'], [9.8, 'open'], [10.8, 'fan'], [12, 'open'], [13.4, 'rest'], [STORM_CYCLE, 'rest']])

/** De 50% em diante a mão trinca: ela a estende mais baixo, a fecha para sentir o gelo e o braço cede. */
const CRACKED_NEAR = clip(10, [
  [0, 258, 160, 26, -0.2, 1, -0.4, -36, 10, 0],
  [2, 256, 150, 32, -0.2, 1, -0.4, -40, -14, 0],
  [3.4, 268, 156, 40, -0.3, 1, -0.4, 50, 6, 0],
  [5, 270, 154, 41, -0.3, 1, -0.4, 62, 18, 0],
  [6.4, 262, 158, 34, -0.2, 1, -0.4, 6, 0, 0],
  [7.6, 262, 172, 26, -0.3, 1, -0.4, -30, 26, 0],
  [10, 258, 160, 26, -0.2, 1, -0.4, -36, 10, 0],
], [[0, 'rest'], [1.9, 'open'], [3.4, 'plead'], [5, 'hold'], [6.2, 'open'], [7.6, 'limp'], [10, 'rest']])
const CRACKED_FAR = clip(9, [
  [0, 372, 158, 46, 1, 0.5, -0.3, 26, 14, 0],
  [2.6, 370, 155, 47, 1, 0.5, -0.3, 28, 18, 0],
  [4, 416, 156, 38, 0.9, 0.9, -0.3, 14, -10, 0],
  [5.4, 432, 136, 26, 0.8, 1, -0.3, 18, -14, 0],
  [6.6, 424, 160, 30, 0.9, 0.9, -0.3, 14, 20, 0],
  [9, 372, 158, 46, 1, 0.5, -0.3, 26, 14, 0],
], [[0, 'clutch'], [2.6, 'clutch'], [3.8, 'rest'], [5.4, 'claw'], [6.6, 'limp'], [8, 'rest'], [9, 'clutch']])
/** No fim o braço pesa: a mão pende, sobe um palmo num esforço e cai; a de lá aperta a rachadura do peito. */
const SPENT_NEAR = clip(9, [
  [0, 278, 190, 22, -0.4, 0.9, -0.4, -10, 34, 0],
  [3, 278, 191.4, 22, -0.4, 0.9, -0.4, -8, 38, 0],
  [5, 264, 170, 30, -0.3, 1, -0.4, -26, -6, 0],
  [5.8, 264, 172, 30, -0.3, 1, -0.4, -26, 4, 0],
  [7, 277, 191, 22, -0.4, 0.9, -0.4, -10, 40, 0],
  [9, 278, 190, 22, -0.4, 0.9, -0.4, -10, 34, 0],
], [[0, 'limp'], [3.4, 'limp'], [5, 'plead'], [5.8, 'rest'], [6.9, 'limp'], [9, 'limp']])
const SPENT_FAR = clip(6, [
  [0, 384, 160, 42, 1, 0.4, -0.3, 30, 12, 0],
  [3, 383, 161.6, 42, 1, 0.4, -0.3, 28, 18, 0],
  [6, 384, 160, 42, 1, 0.4, -0.3, 30, 12, 0],
], [[0, 'press'], [3, 'clutch'], [6, 'press']])
/** Deitada de lado na neve: o de cá largado adiante da cabeça e o de lá, por cima do peito, com a mão no chão. */
const MELTED: Record<Side, Pose> = {
  near: read('near', clip(1, [[0, 309.6, 60, 10, 0.05, 0, 1, -90, 12, 0], [1, 309.6, 60, 10, 0.05, 0, 1, -90, 12, 0]], [[0, 'limp'], [1, 'limp']]), 0),
  far: read('far', clip(1, [[0, 333, 136, 40, 0.1, 1, 0.3, 10, 24, 0], [1, 333, 136, 40, 0.1, 1, 0.3, 10, 24, 0]], [[0, 'limp'], [1, 'limp']]), 0),
}
/** O tombo do tronco, de 0 a 1, no ritmo da queda do cabelo (YukiOnna.tsx, fallingHair). */
export const fallenAt = ({ s, marks }: Act, t: number) => (s === 4 ? clamp((t - marks.dead - 0.3) / 0.9) ** 1.7 : 0)

const IDLE: Record<Side, Clip[]> = { near: [CALLING, CALLING, CRACKED_NEAR, SPENT_NEAR, SPENT_NEAR], far: [STORM, STORM, CRACKED_FAR, SPENT_FAR, SPENT_FAR] }

/** Instante da revelação em que o bebê, já de gelo, se parte: até ali os braços ainda o seguram. */
export const SHATTER = 0.62
/** O gelo se parte e ela abre os braços para a nevasca, palmas para cima, e os recolhe já como a mulher das neves. */
const REVEAL: Beat = {
  near: clip(2.6, [[0, 292, 150, 44, -0.4, 1, -0.3, 60, -10, 0], [SHATTER, 292, 148, 44, -0.4, 1, -0.3, 60, -14, 0], [1.2, 258, 112, 24, -0.4, 1, -0.2, 40, -28, 0], [1.8, 252, 116, 24, -0.3, 1, -0.2, 10, -20, 0], at(2.6, REACH)],
    [[0, 'cup'], [0.6, 'splay'], [1.2, 'splay'], [1.9, 'fan'], [2.6, 'open']], false),
  far: clip(2.6, [[0, 372, 156, 48, 1, 0.7, -0.2, 50, -6, 0], [SHATTER, 380, 152, 48, 1, 0.7, -0.2, 50, -10, 0], [1.2, 442, 112, 26, 0.8, 1, -0.2, 40, -28, 0], [1.8, 446, 116, 24, 0.7, 1, -0.2, 26, -18, 0], [2.6, 420, 158, 34, 0.9, 0.8, -0.3, 18, 4, 0]],
    [[0, 'cup'], [0.6, 'splay'], [1.2, 'splay'], [1.9, 'fan'], [2.6, 'rest']], false),
  weight: (t) => plateau(t, SHATTER - 0.06, SHATTER + 0.34, 2, 2.6),
}
/** Rajada: recolhe as mãos à boca, e a de cá empurra o frio para o aluno. */
const ATTACK: Beat = {
  near: clip(1.7, [[0, 292, 124, 44, -0.5, 1, -0.2, 60, 10, 0], [0.26, 306, 120, 46, -0.6, 1, -0.2, 40, 20, 0], [0.5, 251, 138, 40, -0.2, 1, -0.3, -20, -52, 0], [1, 250, 140, 38, -0.2, 1, -0.3, -20, -46, 0], at(1.7, REACH)],
    [[0, 'cup'], [0.26, 'hold'], [0.46, 'splay'], [1, 'splay'], [1.7, 'open']], false),
  far: clip(1.7, [[0, 414, 140, 34, 0.9, 0.9, -0.3, 24, -6, 0], [0.26, 398, 126, 42, 1, 0.8, -0.2, 40, 14, 0], [0.55, 445, 122, 22, 0.7, 1, -0.3, 20, -26, 0], [1.1, 444, 126, 22, 0.7, 1, -0.3, 18, -14, 0], [1.7, 426, 152, 30, 0.9, 0.9, -0.3, 16, 4, 0]],
    [[0, 'rest'], [0.26, 'hold'], [0.5, 'splay'], [1.1, 'open'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.28, 1.1, 1.7),
}
/** Golpe: o gelo estala; ela ergue o antebraço de cá na frente do rosto e a outra mão corre para o peito. */
const HIT: Beat = {
  near: clip(1.7, [[0, 276, 134, 34, -0.3, 1, -0.3, 0, -6, 0], [0.34, 298, 98, 44, -0.6, 1, -0.2, -40, -6, 0], [0.7, 300, 106, 46, -0.6, 1, -0.2, -44, 20, 0], [1.7, 268, 144, 32, -0.3, 1, -0.3, -30, 0, 0]],
    [[0, 'rest'], [0.3, 'splay'], [0.6, 'spasm'], [1, 'claw'], [1.7, 'rest']], false),
  far: clip(1.7, [[0, 410, 156, 36, 0.9, 0.8, -0.3, 22, 0, 0], [0.3, 424, 142, 32, 0.9, 0.9, -0.3, 22, -26, 0], [0.75, 377, 154, 46, 1, 0.5, -0.3, 28, 14, 0], [1.2, 377, 155, 46, 1, 0.5, -0.3, 28, 12, 0], [1.7, 396, 160, 42, 1, 0.6, -0.3, 24, 6, 0]],
    [[0, 'rest'], [0.28, 'splay'], [0.7, 'clutch'], [1.2, 'clutch'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.32, 1.1, 1.7),
}
/** Curada: as palmas sobem e a neve volta para ela. */
const BETTER: Beat = {
  near: clip(1.9, [[0, 270, 158, 34, -0.3, 1, -0.3, 60, 0, 0], [0.9, 258, 116, 34, -0.3, 1, -0.2, 74, -26, 0], at(1.9, REACH)], [[0, 'cup'], [0.9, 'fan'], [1.9, 'open']], false),
  far: clip(1.9, [[0, 412, 162, 36, 0.9, 0.8, -0.3, 60, 0, 0], [0.9, 440, 112, 30, 0.7, 1, -0.2, 70, -26, 0], [1.9, 424, 152, 32, 0.9, 0.9, -0.3, 30, 0, 0]], [[0, 'cup'], [0.9, 'fan'], [1.9, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.45, 1.2, 1.9),
}
/** Na isca, o susto e o apelo: ela aperta o bebê contra o peito, ou o estende de novo ao aluno que errou. */
const SHIELD: Beat = {
  near: clip(1.8, [at(0, UNDER_HEAD), [0.4, 324, 158, 42, -0.5, 1, -0.3, 88, 14, 0], [1.1, 324, 159, 42, -0.5, 1, -0.3, 88, 14, 0], at(1.8, UNDER_HEAD)], [[0, 'cup'], [1.8, 'cup']], false),
  far: clip(1.8, [at(0, UNDER_LEGS), [0.4, 366, 160, 48, 1, 0.6, -0.2, 44, 14, 0], [1.1, 366, 161, 48, 1, 0.6, -0.2, 44, 14, 0], at(1.8, UNDER_LEGS)], [[0, 'cup'], [0.4, 'clutch'], [1.1, 'clutch'], [1.8, 'cup']], false),
  weight: (t) => plateau(t, 0, 0.35, 1.1, 1.8),
}
const OFFER: Beat = {
  near: clip(2.4, [[0, 300, 158, 46, -0.4, 1, -0.3, 78, 0, 0], [0.7, 276, 147, 47, -0.3, 1, -0.3, 72, -12, 0], [1.5, 276, 148, 47, -0.3, 1, -0.3, 72, -8, 0], at(2.4, UNDER_HEAD)], [[0, 'cup'], [0.8, 'spill'], [2.4, 'cup']], false),
  far: clip(2.4, [[0, 352, 166, 48, 1, 0.7, -0.2, 54, 0, 0], [0.7, 331, 159, 53, 1, 0.8, -0.2, 52, -4, 0], [1.5, 331, 160, 53, 1, 0.8, -0.2, 52, 0, 0], at(2.4, UNDER_LEGS)], [[0, 'cup'], [2.4, 'cup']], false),
  weight: (t) => plateau(t, 0, 0.5, 1.6, 2.4),
}

const idleOf = (side: Side, { s, lure }: Stage, t: number) => read(side, lure ? (side === 'near' ? HOLD_NEAR : HOLD_FAR) : IDLE[side][s], t)

/** Pose de um braço no instante t: o ciclo da faixa e, por cima, o que estiver acontecendo. */
export function gestureOf(side: Side, act: Act, t: number): Pose {
  const { s, lure, marks, from } = act
  const { worse, better, reveal, hide, dead } = marks
  // O bebê de gelo ainda está nos braços: a troca de pose só começa quando ele se parte.
  const passed = ramp(t - Math.max(worse, better, reveal + SHATTER, hide, dead), 0, 0.6)
  let pose = passed < 1 ? blend(side, idleOf(side, from, t), idleOf(side, act, t), passed) : idleOf(side, act, t)
  const beats: [Beat, number, boolean][] = lure
    ? [[SHIELD, marks.hit, true], [OFFER, marks.attack, true]]
    : [[REVEAL, reveal, true], [BETTER, better, s < 4], [HIT, marks.hit, s < 4 && marks.hit !== reveal], [ATTACK, marks.attack, s < 4]]
  beats.forEach(([beat, start, on]) => {
    const u = t - start
    if (on && u >= 0 && u < beat.near.length) pose = blend(side, pose, read(side, beat[side], u), beat.weight(u))
  })
  return s === 4 ? blend(side, pose, MELTED[side], fallenAt(act, t)) : pose
}
/** Tremor de frio na isca; depois, de fraqueza. */
export const trembling = ({ s, lure }: Act) => (lure ? 0.4 : [0, 0, 0.6, 1.4, 0][s])
