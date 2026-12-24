import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import { gripTrack, mixGrip, type Grip } from '../nure/hand'
import { clamp, plateau, ramp, ring, track } from '../nure/kin'

/*
 * Coreografia dos braços da ningyo, no espaço do tronco das mulheres (o da Nure-onna), com as trilhas de braço de lá
 * (ArmKey). Na isca a mão de cá penteia a mecha em três passadas de 6 s, no ciclo de 18 s do canto e da piscadela, e a de
 * lá se apoia na laje e sobe uma vez para brincar com a pérola do colar e chamar o aluno. Revelada, os braços ondulam como
 * dentro d'água; a partir de 50% são garras, e no fim ela se arrasta na pedra.
 */
export type Act = { s: number; lure: boolean; marks: Marks; strike: number; from: { s: number; lure: boolean } }

const at = (time: number, [, ...rest]: ArmKey): ArmKey => [time, ...rest] as ArmKey
export const LAP = 18

// Uma passada, do alto da mecha à ponta: a palma virada para ela, os dedos para cima e o pente atravessado no cabelo.
const TOP: ArmKey = [0, 304, 106, 20, -0.8, 0.9, -0.1, 90, 0, 0]
const HIGH: ArmKey = [0, 302, 116, 23, -0.7, 1, -0.2, 88, 4, 0]
const MID: ArmKey = [0, 298, 141, 27, -0.5, 1, -0.3, 84, 15, 0]
const LOW: ArmKey = [0, 291, 164, 30, -0.4, 1, -0.3, 84, 48, 0]
const END: ArmKey = [0, 268, 168, 33, -0.2, 1, -0.3, 87, 56, 0]
/*
 * O seio e o flanco de cá são puxados pelo braço (stroke, em Ningyo.tsx): a mão desce em 4,2 s e volta ao alto em 1,8 s em
 * todas as passadas, que só mudam no que acontece no caminho e na volta.
 */
const COMBING = clip(LAP, [
  // Desce sem parar, solta a ponta e sacode duas vezes a água do pente.
  at(0, TOP), at(1, HIGH), at(2.1, MID), at(3, LOW), at(4.1, END),
  [4.4, 262, 158, 38, -0.2, 1, -0.3, 78, 10, 0],
  [4.6, 264, 163, 40, -0.2, 1, -0.3, 70, 44, 0],
  [4.78, 262, 154, 38, -0.2, 1, -0.3, 74, -8, 0],
  [4.96, 265, 160, 40, -0.2, 1, -0.3, 72, 40, 0],
  [5.4, 284, 130, 36, -0.5, 1, -0.2, 80, 12, 0],
  // Acha um nó no meio da mecha: volta um dedo, insiste duas vezes e passa.
  at(6, TOP), at(7, HIGH), at(7.9, MID),
  [8.2, 300, 135, 27, -0.5, 1, -0.3, 82, 22, 0],
  [8.5, 297, 143, 28, -0.5, 1, -0.3, 84, 10, 6],
  [8.8, 299, 137, 28, -0.5, 1, -0.3, 82, 22, 0],
  at(9.4, LOW), at(10.1, END),
  // Vira o pente para a lua e olha a água nos dentes dele.
  [10.6, 276, 140, 44, -0.3, 1, -0.3, 96, 20, 10],
  [11.2, 282, 122, 40, -0.5, 1, -0.2, 99, 26, 14],
  // A última é comprida: puxa a mecha para fora, para o aluno ver, e a ergue nas costas dos dedos.
  at(12, TOP), at(13, HIGH), at(14, MID),
  [15, 282, 162, 34, -0.3, 1, -0.3, 86, 44, 0],
  [16.1, 260, 158, 38, -0.2, 1, -0.3, 90, 54, -4],
  [16.7, 264, 138, 38, -0.3, 1, -0.3, 84, 20, 0],
  [17.3, 286, 116, 32, -0.6, 1, -0.2, 88, 8, 0],
  at(LAP, TOP),
], [[0, 'press'], [LAP, 'press']])
// Os dedos deitados sobre a costa do pente e o polegar por trás; na volta afrouxam, sem largar.
const LOOSE: Grip = [[14, 20, 9, 5], [16, 22, 10, 1], [19, 24, 11, -4], [25, 28, 13, -10], [14, 22, 14, 14]]
const TIGHT: Grip = [[21, 27, 14, 3], [23, 29, 15, 0], [27, 31, 16, -3], [33, 35, 18, -7], [12, 26, 16, 18]]
const KUSHI: Clip = { ...COMBING, grip: (t) => mixGrip(LOOSE, TIGHT, plateau(t % 6, 0.2, 1.4, 3.6, 4.4)) }

/** O pente na mecha: [tempo, em que ponto dela ele está (0 na têmpora, 1 na ponta), quanto ela vai com ele]. */
const LOCK = track([
  [0, 0.13, 1], [1, 0.2, 1], [2.1, 0.4, 1], [3, 0.6, 1], [4.1, 0.93, 1], [4.45, 0.99, 0], [5.6, 0.13, 0],
  [6, 0.13, 1], [7, 0.2, 1], [7.9, 0.4, 1], [8.8, 0.4, 1], [9.4, 0.6, 1], [10.1, 0.93, 1], [10.45, 0.99, 0], [11.6, 0.13, 0],
  [12, 0.13, 1], [13, 0.2, 1], [14, 0.4, 1], [15, 0.64, 1], [16.1, 0.96, 1], [16.5, 0.99, 0], [17.6, 0.13, 0], [LAP, 0.13, 1],
], LAP)
export const lockAt = (t: number) => LOCK(t) as [along: number, force: number]
/** Balanço da ponta da mecha: o do vento e o da volta, quando o pente a solta. */
export const swayOf = (t: number) => [4.3, 10.3, 16.3].reduce((sum, slip) => sum - 17 * ring((((t - slip) % LAP) + LAP) % LAP, 0.62, 0.9), 1.6 * Math.sin(t * 0.9))
/** A água que a mecha larga nos dentes cai deles nestes instantes: no fim das passadas e a cada sacudida. */
export const COMB_SHEDS = [1.6, 2.7, 3.5, 4.44, 4.6, 4.82, 5, 7.6, 8.3, 8.6, 10.2, 11, 13.4, 14.6, 16.2]

/** Mão de lá espalmada na laje, ao lado do quadril, com o pulso dobrado para trás pelo peso. */
const ROCK: ArmKey = [0, 415, 213, 4, 1, 0.1, -0.5, 2, -48, 0]
const PEARL: ArmKey = [0, 377, 160, 42, 1, 0.8, -0.3, 40, 20, 30]
/*
 * Mão de lá na isca: apoia o corpo e tamborila; quando ela abre os olhos, sobe e rola a pérola em gota entre os dedos, e na
 * piscadela chama o aluno, de palma para baixo.
 */
const PEARLING = clip(LAP, [
  at(0, ROCK), at(7.4, ROCK),
  [8.3, 426, 158, 30, 1, 0.5, -0.4, 40, 6, 0],
  [8.9, 404, 142, 48, 1, 0.8, -0.3, 44, 4, 24],
  at(9.4, PEARL),
  [10, 378, 158.8, 43, 1, 0.8, -0.3, 50, 26, 26],
  [10.6, 376.2, 161, 42, 1, 0.8, -0.3, 32, 14, 32],
  [11.2, 378, 158.8, 43, 1, 0.8, -0.3, 50, 26, 26],
  at(12, PEARL),
  [13, 404, 136, 40, 0.9, 0.9, -0.3, 30, -8, 0],
  [13.9, 421, 115, 30, 0.7, 1, -0.3, -20, -16, 0],
  [14.35, 418, 120, 34, 0.7, 1, -0.3, -30, 32, 0],
  [14.8, 421, 114, 30, 0.7, 1, -0.3, -20, -18, 0],
  [15.25, 418, 119, 34, 0.7, 1, -0.3, -30, 34, 0],
  [15.7, 422, 114, 30, 0.7, 1, -0.3, -16, -14, 0],
  [16.7, 428, 156, 20, 1, 0.5, -0.4, -4, -8, 0],
  at(17.6, ROCK), at(LAP, ROCK),
], [
  [0, 'press'], [7.4, 'press'], [8.3, 'rest'], [9.2, 'touch'], [9.5, 'twirl'], [12, 'twirl'], [12.8, 'fan'], [13.8, 'call'], [14.3, 'fold'],
  [14.75, 'call'], [15.2, 'fold'], [15.7, 'call'], [16.6, 'rest'], [17.5, 'press'], [LAP, 'press'],
])
/** Quanto a pérola vai com os dedos de lá. */
export const pearlHeld = (t: number) => plateau(t % LAP, 9.5, 9.9, 11.9, 12.3)
export const drumming = ({ s, lure }: { s: number; lure: boolean }, t: number) => (lure ? plateau(t % LAP, 1.6, 2.2, 5.4, 6) : s < 2 ? plateau(t % PRESSING_CYCLE, 0.8, 1.4, 3, 3.6) : 0)

/*
 * Revelada, até 50%: o braço de cá ondula na direção do aluno, o pulso puxando os dedos como a cauda puxa a nadadeira,
 * alisa a tona d'água e chama três vezes, sempre de palma para baixo.
 */
const FLOW = clip(14, [
  [0, 258, 146, 24, -0.2, 1, -0.4, -62, 4, 0],
  [1.1, 252, 130, 30, -0.2, 1, -0.4, -60, 34, 0],
  [2.2, 249, 152, 28, -0.2, 1, -0.4, -64, -26, 0],
  [3.3, 252, 128, 32, -0.2, 1, -0.4, -58, 36, 4],
  [4.4, 250, 150, 30, -0.2, 1, -0.4, -64, -22, 0],
  // A tona d'água, de fora para dentro e de volta.
  [5.8, 276, 160, 42, -0.4, 1, -0.4, -70, 22, 6],
  [7.4, 254, 160, 34, -0.2, 1, -0.4, -66, 6, 12],
  [8.6, 258, 118, 34, -0.2, 1, -0.4, -52, -22, 0],
  [9.1, 256, 123, 38, -0.2, 1, -0.4, -58, 34, 0],
  [9.6, 259, 116, 34, -0.2, 1, -0.4, -52, -24, 0],
  [10.1, 256, 122, 38, -0.2, 1, -0.4, -58, 36, 0],
  [10.6, 259, 116, 34, -0.2, 1, -0.4, -52, -24, 0],
  [11.1, 256, 122, 38, -0.2, 1, -0.4, -58, 34, 0],
  [12, 262, 126, 32, -0.2, 1, -0.4, -50, -8, 6],
  [14, 258, 146, 24, -0.2, 1, -0.4, -62, 4, 0],
], [
  [0, 'open'], [1.2, 'rest'], [2.3, 'fan'], [3.4, 'rest'], [4.5, 'fan'], [5.8, 'open'], [7.3, 'fan'], [8.5, 'call'], [9.05, 'fold'], [9.55, 'call'],
  [10.05, 'fold'], [10.55, 'call'], [11.05, 'fold'], [11.8, 'fan'], [14, 'open'],
])
/** A de lá aperta a pedra, os nós saltados, e uma vez se ergue aberta, escorrendo, como uma nadadeira. */
const PRESSING = clip(13, [
  at(0, ROCK), at(5.6, ROCK),
  [6.6, 430, 168, 18, 1, 0.5, -0.4, 6, 14, 0],
  [7.8, 442, 124, 22, 0.6, 1, -0.3, 34, -28, 0],
  [8.9, 446, 132, 26, 0.6, 1, -0.3, 16, 24, 6],
  [10, 443, 122, 24, 0.6, 1, -0.3, 40, -26, -4],
  [11.4, 430, 172, 16, 1, 0.5, -0.4, 6, 4, 0],
  at(12.3, ROCK), at(13, ROCK),
], [
  [0, 'press'], [3.4, 'press'], [4.2, 'clutch'], [5.4, 'press'], [6.4, 'rest'], [7.6, 'fan'], [8.9, 'rest'], [10, 'fan'], [11.4, 'rest'],
  [12.2, 'press'], [13, 'press'],
])
const PRESSING_CYCLE = PRESSING.length

/** De 50% a 25%: a garra de cá se arma junto do rosto, arranha o ar em cruz e risca a laje de longe para perto. */
const TALON = clip(10, [
  [0, 264, 136, 28, -0.2, 1, -0.4, -66, 6, 0],
  [1.3, 284, 102, 26, -0.5, 1, -0.3, -46, -26, 0],
  [2.2, 287, 99, 24, -0.5, 1, -0.3, -42, -32, 0],
  [2.55, 252, 138, 44, -0.2, 1, -0.4, -52, 28, 0],
  [3.3, 260, 116, 34, -0.2, 1, -0.4, -78, -28, 0],
  [3.65, 258, 160, 42, -0.2, 1, -0.4, -40, 28, 0],
  // As garras na pedra.
  [5, 284, 190, 24, -0.9, 0.6, -0.4, -44, 10, 0],
  [5.6, 286, 199, 18, -1, 0.4, -0.3, -44, -16, 0],
  [7.4, 302, 205, 22, -1, 0.2, -0.4, -48, -22, 0],
  [8.4, 280, 166, 34, -0.6, 0.9, -0.4, -60, -20, 0],
  [10, 264, 136, 28, -0.2, 1, -0.4, -66, 6, 0],
], [
  [0, 'claw'], [1.2, 'splay'], [2.2, 'splay'], [2.5, 'claw'], [3.2, 'splay'], [3.6, 'claw'], [4.8, 'splay'], [5.5, 'claw'], [7.2, 'clutch'],
  [8.2, 'splay'], [9.2, 'claw'], [10, 'claw'],
])
/** A de lá sai da pedra em garra, abre e fecha ao lado do rosto e volta a cravar os dedos na laje. */
const BRANDISH = clip(8.4, [
  at(0, ROCK), at(2.2, ROCK),
  [3.1, 434, 142, 14, 1, 0.6, -0.3, 20, -10, 0],
  [4, 440, 112, 22, 0.7, 1, -0.3, 12, -30, 0],
  [4.7, 430, 120, 30, 0.7, 1, -0.3, 6, 18, 0],
  [5.4, 441, 110, 24, 0.7, 1, -0.3, 18, -30, 0],
  [6.4, 432, 162, 22, 1, 0.4, -0.4, 10, 0, 0],
  at(7, ROCK), at(8.4, ROCK),
], [[0, 'clutch'], [1.2, 'press'], [2, 'clutch'], [3, 'claw'], [3.9, 'splay'], [4.6, 'claw'], [5.3, 'splay'], [6.4, 'claw'], [7.1, 'clutch'], [8.4, 'clutch']])

/** No fim das forças: a mão de cá se ergue tremendo para o aluno, cai na laje e se arrasta de volta, cravando os dedos. */
const CRAWL = clip(12, [
  [0, 304, 205, 20, -1, 0.2, -0.4, -48, -24, 0],
  [2.2, 304, 206, 20, -1, 0.2, -0.4, -46, -18, 0],
  [3.8, 274, 164, 36, -0.5, 1, -0.4, -50, 6, 0],
  [5.2, 260, 146, 38, -0.3, 1, -0.4, -42, -16, 0],
  [6.2, 262, 150, 38, -0.3, 1, -0.4, -48, 10, 0],
  [6.75, 280, 198, 20, -0.9, 0.5, -0.4, -44, -20, 0],
  [6.95, 280, 194, 21, -0.9, 0.5, -0.4, -44, -8, 0],
  [7.2, 280, 199, 18, -0.9, 0.5, -0.3, -44, -20, 0],
  [8.2, 281, 199, 18, -0.9, 0.5, -0.3, -44, -22, 0],
  [9, 290, 202, 19, -1, 0.3, -0.4, -46, -14, 0],
  [9.6, 291, 202, 19, -1, 0.3, -0.4, -46, -24, 0],
  [10.6, 303, 205, 20, -1, 0.2, -0.4, -48, -14, 0],
  [12, 304, 205, 20, -1, 0.2, -0.4, -48, -24, 0],
], [
  [0, 'press'], [2.4, 'limp'], [3.8, 'rest'], [5, 'open'], [6.1, 'limp'], [6.7, 'splay'], [7.3, 'limp'], [8.2, 'press'], [8.8, 'clutch'],
  [9.5, 'press'], [10.4, 'clutch'], [11.4, 'press'], [12, 'press'],
])
/** A de lá aperta a ferida da cauda, afrouxa para olhar o sangue e aperta de novo. */
const STANCH = clip(9, [
  [0, 419, 210, 12, 1, 0, -0.4, 20, -30, 0],
  [3.6, 419.6, 211, 12, 1, 0, -0.4, 18, -34, 0],
  [5, 424, 188, 26, 1, 0.2, -0.4, 42, -6, 0],
  [6.2, 424, 187, 27, 1, 0.2, -0.4, 50, 10, 0],
  [7.4, 419, 210, 12, 1, 0, -0.4, 20, -28, 0],
  [9, 419, 210, 12, 1, 0, -0.4, 20, -30, 0],
], [[0, 'clutch'], [1.8, 'press'], [3.4, 'clutch'], [4.8, 'rest'], [6, 'limp'], [7.2, 'press'], [7.8, 'clutch'], [9, 'clutch']])

const IDLE: Record<Side, Clip[]> = { near: [FLOW, FLOW, TALON, CRAWL, CRAWL], far: [PRESSING, PRESSING, BRANDISH, STANCH, STANCH] }
const idleOf = (side: Side, { s, lure }: { s: number; lure: boolean }, t: number) => read(side, lure ? (side === 'near' ? KUSHI : PEARLING) : IDLE[side][s], t)

// Gestos de uma vez só, contados do evento.
/** Bote: arma a garra atrás da cabeça, atira o braço com o tronco e rasga de cima para baixo. */
const LUNGE: Beat = {
  near: clip(1.2, [
    [0, 286, 112, 20, -0.5, 1, -0.3, -54, -20, 0],
    [0.16, 300, 92, 14, -0.7, 1, -0.2, -40, -36, 0],
    [0.34, 251, 122, 44, -0.2, 1, -0.4, -44, -8, 0],
    [0.52, 256, 158, 44, -0.2, 1, -0.4, -46, 34, 0],
    [1.2, 258, 148, 30, -0.2, 1, -0.4, -58, 6, 0],
  ], [[0, 'claw'], [0.16, 'splay'], [0.34, 'claw'], [0.7, 'hold'], [1.2, 'rest']], false),
  far: clip(1.2, [
    at(0, ROCK),
    [0.22, 440, 122, -2, 0.9, 0.7, -0.3, 30, -30, 0],
    [0.5, 446, 130, -8, 0.8, 0.8, -0.3, 40, -10, 0],
    [1.2, 430, 172, 14, 1, 0.4, -0.4, 20, 0, 0],
  ], [[0, 'clutch'], [0.2, 'splay'], [0.5, 'claw'], [1.2, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.2, 0.74, 1.2),
}
/** O outro bote: a garra varre de fora para dentro, rente à água, e a de lá cruza por cima. */
const SWEEP: Beat = {
  near: clip(1.4, [
    [0, 272, 150, 20, -0.4, 1, -0.4, -60, 0, 0],
    [0.18, 254, 166, 6, -0.4, 1, -0.6, -70, -30, 0],
    [0.4, 262, 146, 48, -0.2, 1, -0.3, -30, 0, -10],
    [0.56, 300, 128, 58, -0.5, 1, 0, -10, 40, -10],
    [1.4, 266, 146, 32, -0.3, 1, -0.4, -58, 0, 0],
  ], [[0, 'claw'], [0.18, 'splay'], [0.42, 'claw'], [0.8, 'claw'], [1.4, 'rest']], false),
  far: clip(1.4, [
    [0, 430, 128, 12, 0.9, 0.8, -0.3, 30, -20, 0],
    [0.3, 432, 95, 6, 0.9, 0.7, -0.3, 34, -34, 0],
    [0.54, 380, 104, 52, 1, -0.4, -0.3, 6, 6, 0],
    [0.7, 360, 118, 56, 1, -0.5, -0.3, 30, 20, 0],
    // Volta por fora, para não cruzar o tronco.
    [0.96, 436, 112, 34, 0.9, 0.7, -0.3, 34, -14, 0],
    [1.4, 432, 166, 18, 1, 0.5, -0.4, 20, 0, 0],
  ], [[0, 'claw'], [0.3, 'splay'], [0.52, 'claw'], [0.84, 'claw'], [1.4, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.2, 1, 1.4),
}
/** Golpe: cruza os braços diante do rosto e do peito, é jogada para trás e se fecha sobre o flanco. */
const GUARD: Beat = {
  near: clip(1.7, [
    [0, 296, 136, 26, -0.6, 0.9, -0.3, -28, 0, 0],
    [0.16, 328, 100, 52, -0.9, 0.9, 0.1, -70, -12, 0],
    [0.36, 314, 114, 46, -0.8, 0.9, 0, -58, 28, 0],
    [0.7, 325, 172, 38, -1, 0.1, -0.2, 28, 10, -8],
    [1.2, 325, 174, 38, -1, 0.1, -0.2, 28, 6, -8],
    [1.7, 288, 158, 30, -0.6, 0.9, -0.3, -40, 0, 0],
  ], [[0, 'rest'], [0.14, 'splay'], [0.34, 'spasm'], [0.66, 'press'], [0.8, 'clutch'], [1.2, 'clutch'], [1.7, 'rest']], false),
  far: clip(1.7, [
    [0, 418, 146, 22, 1, 0.5, -0.4, 30, 0, 0],
    [0.18, 392, 106, 54, 1, 0.8, 0, -24, -14, 0],
    [0.4, 416, 116, 40, 0.9, 0.8, -0.2, 6, -30, 0],
    [0.9, 434, 158, 16, 1, 0.5, -0.4, 16, 10, 0],
    at(1.7, ROCK),
  ], [[0, 'rest'], [0.16, 'splay'], [0.4, 'spasm'], [1, 'claw'], [1.6, 'press'], [1.7, 'press']], false),
  weight: (t) => plateau(t, 0, 0.14, 1.15, 1.7),
}
/** Revelação: o braço de cá rompe a água com a mão aberta, o de lá vem atrás, mais baixo, as nadadeiras se abrem e eles descem em leque. */
const REVEAL: Beat = {
  near: clip(2.6, [
    [0, 294, 164, 30, -0.6, 0.9, -0.3, -30, 24, 0],
    [0.7, 284, 74, 20, -0.7, 0.9, -0.2, -34, 22, 0],
    [1.15, 266, 78, 26, -0.6, 0.9, -0.2, -26, -30, 6],
    [1.9, 252, 118, 33, -0.2, 1, -0.4, -44, 16, 0],
    [2.6, 257, 144, 26, -0.2, 1, -0.4, -62, 0, 0],
  ], [[0, 'rest'], [0.4, 'open'], [0.95, 'splay'], [1.4, 'splay'], [2.1, 'fan'], [2.6, 'open']], false),
  far: clip(2.6, [
    at(0, ROCK), at(0.3, ROCK),
    [0.9, 440, 142, 22, 0.8, 0.8, -0.3, 10, 20, 0],
    [1.45, 450, 112, 24, 0.7, 1, -0.3, 24, -28, -6],
    [2, 444, 146, 22, 0.8, 0.9, -0.3, 16, 12, 0],
    at(2.6, ROCK),
  ], [[0, 'press'], [0.4, 'press'], [0.8, 'rest'], [1.2, 'open'], [1.5, 'splay'], [1.9, 'fan'], [2.3, 'rest'], [2.6, 'press']], false),
  weight: (t) => plateau(t, 0, 0.3, 2.1, 2.6),
}
/** Volta à isca: os braços boiam enquanto a água sobe, e a mão de cá alcança o pente e a mecha. */
const HIDE: Beat = {
  near: clip(2.2, [
    [0, 266, 134, 26, -0.3, 1, -0.4, -58, -10, 0],
    [0.8, 280, 176, 34, -0.5, 1, -0.4, 10, 10, 0],
    [1.5, 288, 132, 34, -0.5, 1, -0.3, 80, 14, 0],
    [2.2, 303, 110, 22, -0.8, 0.9, -0.1, 88, 2, 0],
  ], [[0, 'open'], [0.7, 'rest'], [1.2, 'press'], [2.2, 'press']], false),
  far: clip(2.2, [
    [0, 428, 146, 18, 0.9, 0.7, -0.4, 30, 0, 0],
    [1, 438, 156, 20, 0.8, 0.9, -0.4, 20, -20, 0],
    at(2.2, ROCK),
  ], [[0, 'open'], [1, 'fan'], [1.8, 'rest'], [2.2, 'press']], false),
  weight: (t) => plateau(t, 0, 0.3, 1.6, 2.2),
}
/** Perde uma faixa: a onda quebra sobre ela, que cobre o rosto com os antebraços e é empurrada para baixo. */
const WORSE: Beat = {
  near: clip(1.8, [
    [0, 296, 132, 26, -0.6, 0.9, -0.3, -28, 0, 0],
    [0.5, 334, 94, 54, -0.9, 0.9, 0.1, -68, -10, 0],
    [0.8, 328, 106, 50, -0.9, 0.9, 0.1, -62, 26, 0],
    [1.8, 284, 154, 28, -0.6, 0.9, -0.3, -60, 0, 0],
  ], [[0, 'rest'], [0.45, 'open'], [0.75, 'splay'], [1, 'spasm'], [1.8, 'rest']], false),
  far: clip(1.8, [
    [0, 416, 150, 22, 1, 0.6, -0.3, 0, 0, 0],
    [0.55, 386, 90, 57, 1, 0.8, 0.1, -32, -8, 0],
    [0.85, 392, 102, 52, 1, 0.8, 0.1, -28, 26, 0],
    [1.8, 424, 168, 18, 1, 0.5, -0.4, 0, 0, 0],
  ], [[0, 'rest'], [0.5, 'open'], [0.8, 'splay'], [1.05, 'spasm'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0.1, 0.46, 1.1, 1.8),
}
/** Curada pelo erro do aluno: as palmas para cima erguem o mar em volta dela. */
const BETTER: Beat = {
  near: clip(1.9, [
    [0, 284, 166, 30, -0.6, 0.8, -0.4, 86, 0, 0],
    [0.9, 266, 118, 38, -0.4, 1, -0.3, 84, -24, 0],
    [1.9, 258, 142, 28, -0.2, 1, -0.4, 0, 0, 0],
  ], [[0, 'cup'], [0.9, 'fan'], [1.9, 'open']], false),
  far: clip(1.9, [
    [0, 420, 172, 22, 1, 0.4, -0.4, 84, 0, 0],
    [0.9, 440, 120, 32, 0.7, 1, -0.3, 86, -24, 0],
    [1.9, 428, 166, 18, 1, 0.5, -0.4, 30, 0, 0],
  ], [[0, 'cup'], [0.9, 'fan'], [1.9, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.42, 1.2, 1.9),
}

const LIMP = gripTrack([[0, 'limp'], [1, 'limp']])(0)
/** Derrotada, de bruços: no espaço do tronco em pé, que o tombo do CSS gira. O braço de cá pende pela borda da laje. */
export const FALLEN: Record<Side, Pose> = {
  near: { wrist: [304, 85, 10], pole: [-0.4, -1.6, 3.6], turn: 20, flex: -40, tilt: 0, grip: LIMP },
  far: { wrist: [353, 181, 28], pole: [1, 0.3, -0.2], turn: 40, flex: 10, tilt: 0, grip: LIMP },
}
/** Quanto o corpo já tombou: parado até 0,18 s e depois acelerando, como em ningyo-slump (1,2 s); late atrasa o que vem mole. */
export const fallen = ({ s, lure, marks }: Act, t: number, late = 0) => (s === 4 && !lure ? clamp((t - marks.dead - 0.18 - late) / 1.02) ** 1.9 : 0)

/** Pose de um braço no instante t: o gesto da faixa e, por cima, os que estiverem correndo. */
export function gestureOf(side: Side, act: Act, t: number): Pose {
  const { lure, marks, strike } = act
  const passed = ramp(t - Math.max(marks.reveal, marks.hide, marks.worse, marks.better, marks.dead), 0, 0.6)
  let pose = idleOf(side, act, t)
  if (passed < 1) pose = blend(side, idleOf(side, act.from, t), pose, passed)
  const beats: [Beat, number, boolean][] = [
    [REVEAL, marks.reveal, !lure], [HIDE, marks.hide, lure], [WORSE, marks.worse, !lure], [BETTER, marks.better, !lure], [GUARD, marks.hit, !lure],
    [strike % 2 ? LUNGE : SWEEP, marks.attack, !lure],
  ]
  beats.forEach(([beat, from, on]) => {
    const u = t - from
    if (on && u >= 0 && u < beat[side].length) pose = blend(side, pose, read(side, beat[side], u), beat.weight(u))
  })
  // O pente não cai enquanto ela alcança a mecha.
  if (lure && side === 'near') pose = { ...pose, grip: KUSHI.grip(t) }
  return blend(side, pose, FALLEN[side], fallen(act, t, side === 'near' ? 0.05 : 0.18))
}
export const trembling = ({ s, lure }: Act) => (lure ? 0 : [0, 0, 0.6, 1.8, 0][s])
