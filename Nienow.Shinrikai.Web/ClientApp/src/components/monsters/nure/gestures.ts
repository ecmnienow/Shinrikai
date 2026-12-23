import { BATH, bathDrum, bathHead, bathHold, bathReleases, bathToss, CARESSING, type Hold } from './bath'
import { posture } from './arm'
import { chain, clip, type ArmKey, type Clip, type Side } from './clips'
import { gripTrack, mixGrip, turnOnScreen, type Grip } from './hand'
import { clamp, lerp, mix3, plateau, ramp, track, type V3 } from './kin'

/*
 * Coreografia dos braços da Nure-onna, no espaço do tronco em pé. Cada gesto é uma trilha do pulso (posição, para onde
 * aponta o cotovelo e os três giros da mão, ver ArmKey) e outra dos dedos, com tempos próprios: os dedos se preparam
 * antes de o braço chegar e assentam depois. O da isca mora em bath.ts. O idle de cada faixa repete sem fim; ataque, golpe, revelação e troca de faixa
 * entram por cima dele e devolvem o braço de onde ele estiver.
 */
export type Pose = { wrist: V3; pole: V3; turn: number; flex: number; tilt: number; grip: Grip }
/** Marcos do relógio do svg em que cada coisa começou; -Infinity quando já estava assim desde a montagem. */
export type Marks = { attack: number; hit: number; reveal: number; hide: number; worse: number; better: number; dead: number }
/** strike conta os ataques, que se revezam entre três botes diferentes; caress é a isca sem censura, em que a mão de lá acaricia o seio. */
export type Mood = { s: number; lure: boolean; caress: boolean; marks: Marks; strike: number; stand?: Stand }
/** Outra mulher com este corpo, de pé na água (a ubume): onde ela apara o cabelo e para onde a cabeça se vira. */
export type Stand = { floor: (t: number) => number; head: (t: number) => number }

/*
 * Cobra desperta (até a metade da vida): o braço de cá ondula para o aluno como uma cabeça de cobra, chama, vira a palma
 * e fecha os dedos um a um; o de lá descansa no quadril, joga o cabelo para trás e se abre num leque.
 */
const PROUD_NEAR = clip(13, [
  [0, 253, 152, 20, -0.2, 1, -0.4, -50, -8, 0],
  [1.4, 250, 134, 28, -0.2, 1, -0.4, -38, 18, 6],
  [2.4, 260, 111, 35, -0.2, 1, -0.4, -38, -26, 0],
  [3, 256, 117, 38, -0.2, 1, -0.4, -48, 38, 0],
  [3.6, 260, 110, 35, -0.2, 1, -0.4, -40, -26, 0],
  [4.2, 256, 116, 38, -0.2, 1, -0.4, -48, 38, 0],
  [4.8, 260, 112, 35, -0.2, 1, -0.4, -39, -20, 0],
  [6.2, 252, 144, 33, -0.2, 1, -0.4, 44, -6, 4],
  [7.4, 255, 147, 35, -0.2, 1, -0.4, 95, -12, 0],
  [9, 260, 140, 38, -0.2, 1, -0.4, 91, 14, -6],
  [10.2, 250, 142, 30, -0.2, 1, -0.4, 18, 0, 0],
  [11.6, 248, 156, 20, -0.2, 1, -0.4, -58, 14, -8],
  [13, 253, 152, 20, -0.2, 1, -0.4, -50, -8, 0],
], [
  [0, 'open'], [1.3, 'rest'], [2.3, 'call'], [2.95, 'fold'], [3.55, 'call'], [4.15, 'fold'], [4.8, 'call'], [6, 'open'], [7.3, 'fan'],
  [8.8, 'hold'], [9.6, 'hold'], [10.4, 'fan'], [11.6, 'rest'], [13, 'open'],
])
const PROUD_FAR = clip(17, [
  [0, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [5, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [6.2, 421, 124, 12, 1, 0.4, -0.3, 72, 8, 0],
  [7.2, 401, 92, 14, 1, 0.3, -0.4, 74, 22, 0],
  [8.2, 412, 104, -4, 1, 0.6, -0.1, 90, 30, 0],
  [9.4, 434, 128, 4, 0.8, 0.9, -0.3, 43, -24, 0],
  [10.6, 447, 124, 18, 0.6, 1, -0.3, -30, -14, 6],
  [12, 441, 134, 22, 0.6, 1, -0.3, 2, 10, -4],
  [13.4, 420, 160, 18, 1, 0.5, -0.4, -10, 6, 0],
  [14.8, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [17, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
], [
  [0, 'press'], [5, 'press'], [6.2, 'rest'], [7, 'comb'], [8.2, 'comb'], [9.3, 'flick'], [10.4, 'fan'], [12, 'open'], [13.4, 'rest'], [14.9, 'press'], [17, 'press'],
])

/*
 * Ferida e em fúria (de 50% a 25%): as duas mãos viram garra. A de cá arranha o ar, some acima da cabeça e desce num
 * bote curto; a de lá fica armada ao lado, abrindo e fechando.
 */
const FURY_NEAR = clip(9, [
  [0, 262, 138, 27, -0.2, 1, -0.4, -65, 6, 0],
  [1.1, 255, 119, 38, -0.2, 1, -0.4, -44, -28, 0],
  [1.6, 265, 144, 38, -0.2, 1, -0.4, -69, 30, 0],
  [2.8, 252, 149, 28, -0.2, 1, -0.4, -41, -4, 6],
  [4.4, 282, 86, 30, -0.6, 1, -0.2, -43, -22, 0],
  [5.6, 280, 84, 33, -0.6, 1, -0.2, -38, -30, 0],
  [6.05, 252, 144, 43, -0.3, 1, -0.4, -46, 32, 0],
  [7.2, 250, 154, 33, -0.2, 1, -0.4, -57, 12, 0],
  [9, 262, 138, 27, -0.2, 1, -0.4, -65, 6, 0],
], [[0, 'claw'], [1.1, 'splay'], [1.55, 'claw'], [3, 'open'], [4.3, 'splay'], [5.6, 'splay'], [5.95, 'claw'], [7.2, 'hold'], [8.2, 'splay'], [9, 'claw']])
const FURY_FAR = clip(7.4, [
  [0, 430, 128, 20, 0.8, 0.9, -0.3, 15, -10, 0],
  [1.8, 442, 110, 28, 0.7, 1, -0.3, 9, -26, 0],
  [2.5, 426, 124, 26, 0.7, 1, -0.3, 15, 22, 0],
  [4.4, 422, 142, 18, 1, 0.6, -0.4, 31, 6, 0],
  [7.4, 430, 128, 20, 0.8, 0.9, -0.3, 15, -10, 0],
], [[0, 'claw'], [1.7, 'splay'], [2.4, 'claw'], [4.4, 'rest'], [5.8, 'splay'], [7.4, 'claw']])

/*
 * No fim das forças (≤25%): a mão de cá aperta o rasgo do flanco, se afasta para olhar o sangue e volta; a de lá
 * sustenta o corpo no quadril.
 */
const SPENT_NEAR = clip(11, [
  [0, 326, 176, 38, -1, 0, -0.2, 37, 6, -8],
  [4.6, 326, 177, 38, -1, 0, -0.2, 36, 8, -8],
  [6, 289, 147, 37, -0.7, 0.8, -0.2, 94, 10, 0],
  [7.6, 291, 145, 38, -0.7, 0.8, -0.2, 97, 24, 0],
  [9.4, 325, 175, 38, -1, 0, -0.2, 34, 6, -8],
  [11, 326, 176, 38, -1, 0, -0.2, 37, 6, -8],
], [[0, 'clutch'], [4.6, 'clutch'], [5.8, 'rest'], [6.8, 'limp'], [7.8, 'rest'], [9.2, 'press'], [9.9, 'clutch'], [11, 'clutch']])
const SPENT_FAR = clip(6, [
  [0, 400, 192, 16, 1, 0.1, -0.5, 29, 30, 0],
  [3, 400.6, 193.6, 16, 1, 0.1, -0.5, 25, 34, 0],
  [6, 400, 192, 16, 1, 0.1, -0.5, 29, 30, 0],
], [[0, 'press'], [3, 'clutch'], [6, 'press']])

/*
 * Variações: cada faixa alterna o ciclo de cima com um segundo, que começa e acaba na mesma pose, para ela não repetir o
 * mesmo gesto a cada poucos segundos.
 */
/** Mão-serpente: o antebraço vira pescoço e a mão, cabeça; ela dança de um lado para o outro e dá dois botes no aluno. */
const SERPENT_HAND = clip(13, [
  [0, 253, 152, 20, -0.2, 1, -0.4, -50, -8, 0],
  [1.4, 277, 113, 26, -0.1, 1, -0.3, -84, 44, 0],
  [2.4, 290, 109, 26, -0.1, 1, -0.3, -88, 58, 8],
  [3.4, 266, 107, 28, -0.1, 1, -0.3, -86, 48, -8],
  [4.4, 286, 107, 27, -0.1, 1, -0.3, -88, 62, 6],
  [4.95, 292, 106, 26, -0.1, 1, -0.3, -88, 70, 0],
  [5.2, 250, 124, 40, -0.2, 1, -0.4, -70, 6, 0],
  [5.45, 251, 126, 40, -0.2, 1, -0.4, -70, 14, 0],
  [6.4, 281, 108, 28, -0.1, 1, -0.3, -86, 56, 0],
  [7.3, 265, 112, 28, -0.1, 1, -0.3, -84, 46, -8],
  [8.2, 287, 106, 27, -0.1, 1, -0.3, -88, 66, 4],
  [8.45, 248, 134, 43, -0.2, 1, -0.4, -65, 4, 0],
  [8.7, 250, 135, 43, -0.2, 1, -0.4, -65, 16, 0],
  [9.8, 277, 110, 28, -0.1, 1, -0.3, -80, 40, 0],
  [11.4, 260, 136, 28, -0.2, 1, -0.4, -20, 0, 4],
  [13, 253, 152, 20, -0.2, 1, -0.4, -50, -8, 0],
], [
  [0, 'open'], [1.3, 'snake'], [4.8, 'snake'], [5.12, 'gape'], [5.3, 'gape'], [5.5, 'snake'], [6.6, 'snake'], [7.2, 'gape'], [7.7, 'snake'],
  [8.15, 'snake'], [8.4, 'gape'], [8.55, 'gape'], [8.75, 'snake'], [9.8, 'snake'], [11.2, 'fan'], [13, 'open'],
], false)

/** Enrola um cacho da mecha de lá no indicador, em três voltas, puxa e solta: ele salta de volta. */
const TWIRL_TURNS: ArmKey[] = Array.from({ length: 13 }, (_, i): ArmKey => {
  const a = (i / 4) * 2 * Math.PI
  return [2.8 + i * 0.42, 414 + 3.4 * Math.cos(a), 112 + 3 * Math.sin(a), 28 + 2 * Math.sin(a), 0.8, 1, -0.2, 88 + 10 * Math.sin(a), 24 + 10 * Math.cos(a), 5 * Math.sin(a)]
})
const TWIRLING = clip(15, [
  [0, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [1.4, 420, 132, 20, 1, 0.7, -0.3, 80, 12, 0],
  [2.3, 416, 112, 28, 0.8, 1, -0.2, 94, 30, 0],
  ...TWIRL_TURNS,
  [8.8, 425, 117, 31, 0.8, 1, -0.2, 94, 20, 0],
  [9.6, 437, 122, 34, 0.7, 1, -0.2, 96, 26, 4],
  [9.85, 445, 119, 33, 0.7, 1, -0.2, 54, -24, 0],
  [11.2, 432, 134, 22, 0.8, 0.9, -0.3, 46, -8, 0],
  [13.4, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [15, 399, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
], [
  [0, 'press'], [1.3, 'rest'], [2.2, 'open'], [2.7, 'twirl'], [8.6, 'twirl'], [9.5, 'pinch'], [9.8, 'flick'], [10.8, 'fan'], [12.4, 'rest'], [13.5, 'press'], [15, 'press'],
], false)

/** Afia as garras: esfrega as pontas perto do rosto, experimenta o fio e risca o ar duas vezes. */
const WHETTING = clip(9, [
  [0, 262, 138, 27, -0.2, 1, -0.4, -65, 6, 0],
  [1.2, 287, 103, 35, -0.4, 1, -0.2, -42, -10, 0],
  [2, 288, 100, 37, -0.4, 1, -0.2, -31, 4, 6],
  [2.7, 285, 102, 37, -0.4, 1, -0.2, -45, -8, -6],
  [3.4, 288, 100, 37, -0.4, 1, -0.2, -29, 6, 6],
  [4.6, 275, 96, 35, -0.3, 1, -0.3, 86, 12, 0],
  [5.4, 287, 84, 27, -0.5, 1, -0.2, -51, -34, 0],
  [5.75, 251, 134, 43, -0.2, 1, -0.4, -54, 26, 0],
  [6.2, 255, 106, 33, -0.2, 1, -0.4, -84, -30, 0],
  [6.55, 262, 154, 43, -0.2, 1, -0.4, -37, 26, 0],
  [7.6, 252, 149, 33, -0.2, 1, -0.4, -52, 0, 0],
  [9, 262, 138, 27, -0.2, 1, -0.4, -65, 6, 0],
], [
  [0, 'claw'], [1.1, 'whet'], [1.6, 'claw'], [2.1, 'whet'], [2.6, 'claw'], [3.1, 'whet'], [3.7, 'whet'], [4.6, 'splay'], [5.4, 'claw'],
  [5.65, 'splay'], [5.9, 'claw'], [6.4, 'splay'], [6.7, 'claw'], [7.8, 'rest'], [9, 'claw'],
], false)
/** A de lá rasga o ar para baixo e arrasta as garras pela própria cabeleira. */
const RAKING = clip(7.4, [
  [0, 430, 128, 20, 0.8, 0.9, -0.3, 15, -10, 0],
  [1.1, 418, 100, 10, 1, 0.6, -0.2, 64, 18, 0],
  [2.6, 432, 132, 2, 1, 0.5, -0.2, 95, 26, 0],
  [3.6, 447, 124, 18, 0.6, 1, -0.3, 20, -30, 0],
  [4, 437, 149, 33, 0.8, 0.8, -0.3, 59, 24, 0],
  [5.4, 424, 140, 22, 0.9, 0.8, -0.3, 24, 0, 0],
  [7.4, 430, 128, 20, 0.8, 0.9, -0.3, 15, -10, 0],
], [[0, 'claw'], [1, 'comb'], [2.6, 'comb'], [3.5, 'splay'], [3.95, 'claw'], [5.4, 'rest'], [6.4, 'splay'], [7.4, 'claw']], false)

/** Último pedido: solta a ferida e estende a mão ao aluno, que treme, se fecha no vazio e cai de volta. */
const PLEADING = clip(11, [
  [0, 326, 176, 38, -1, 0, -0.2, 37, 6, -8],
  [1.6, 293, 160, 35, -0.6, 0.9, -0.3, 22, 0, 0],
  [3.4, 260, 142, 38, -0.3, 1, -0.4, -4, -12, 0],
  [5, 255, 140, 39, -0.3, 1, -0.4, 21, -16, 4],
  [6.2, 257, 145, 38, -0.3, 1, -0.4, 11, 14, 0],
  [7.2, 272, 174, 33, -0.5, 0.9, -0.4, -16, 30, 0],
  [9, 325, 175, 38, -1, 0, -0.2, 34, 6, -8],
  [11, 326, 176, 38, -1, 0, -0.2, 37, 6, -8],
], [[0, 'clutch'], [1.5, 'rest'], [3.2, 'plead'], [4.8, 'open'], [6, 'hold'], [7, 'limp'], [8.8, 'press'], [9.5, 'clutch'], [11, 'clutch']], false)

const IDLE: Record<Side, Clip[]> = {
  near: [chain(PROUD_NEAR, SERPENT_HAND), chain(PROUD_NEAR, SERPENT_HAND), chain(FURY_NEAR, WHETTING), chain(SPENT_NEAR, PLEADING), SPENT_NEAR],
  far: [chain(PROUD_FAR, TWIRLING), chain(PROUD_FAR, TWIRLING), chain(FURY_FAR, RAKING), SPENT_FAR, SPENT_FAR],
}
/** Ciclo da mão de lá na cobra ainda inteira: joga o cabelo na primeira parte e enrola um cacho no dedo na segunda. */
const FAR_CYCLE = PROUD_FAR.length + TWIRLING.length

// Gestos de uma vez só, contados do evento. weight diz quanto eles mandam no braço a cada instante.
export type Beat = Record<Side, Clip> & { weight: (t: number) => number }
/** Bote: recolhe as garras junto da cabeça, atira os braços com o tronco e fecha os dedos no aluno. */
const ATTACK: Beat = {
  near: clip(1.1, [
    [0, 290, 111, 21, -0.5, 1, -0.3, -54, -20, 0],
    [0.16, 304, 100, 16, -0.7, 1, -0.2, -46, -34, 0],
    [0.34, 250, 126, 45, -0.2, 1, -0.4, -40, -10, 0],
    [0.52, 251, 141, 48, -0.2, 1, -0.4, -51, 36, 0],
    [1.1, 257, 149, 30, -0.2, 1, -0.4, -55, 8, 0],
  ], [[0, 'claw'], [0.16, 'claw'], [0.32, 'splay'], [0.52, 'claw'], [0.7, 'hold'], [1.1, 'rest']], false),
  far: clip(1.1, [
    [0, 424, 124, 10, 0.9, 0.7, -0.3, 32, -10, 0],
    [0.2, 434, 101, -7, 0.9, 0.6, -0.3, 44, -30, 0],
    [0.42, 417, 111, 35, 0.9, 0.8, -0.1, 14, 14, 0],
    [1.1, 424, 138, 18, 0.9, 0.7, -0.3, 39, 0, 0],
  ], [[0, 'claw'], [0.2, 'splay'], [0.45, 'claw'], [1.1, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.22, 0.72, 1.1),
}
/** Arranhão cruzado: a mão de cá rasga de cima para baixo e a de lá cruza logo atrás, na diagonal contrária. */
const RAKE: Beat = {
  near: clip(1.5, [
    [0, 300, 110, 18, -0.6, 1, -0.3, -48, -20, 0],
    [0.18, 303, 88, 15, -0.7, 1, -0.2, -31, -36, 0],
    [0.38, 252, 119, 45, -0.2, 1, -0.4, -44, 0, 0],
    [0.52, 265, 164, 45, -0.3, 1, -0.4, -44, 34, 0],
    [1.5, 257, 149, 30, -0.2, 1, -0.4, -55, 8, 0],
  ], [[0, 'claw'], [0.18, 'splay'], [0.36, 'claw'], [0.6, 'claw'], [1.5, 'rest']], false),
  far: clip(1.5, [
    [0, 428, 112, 10, 0.9, 0.8, -0.3, 36, -20, 0],
    [0.3, 431, 93, 4, 0.9, 0.7, -0.3, 37, -34, 0],
    [0.52, 374, 106, 50, 1, -0.5, -0.3, 6, 4, 0],
    [0.68, 350, 116, 56, 1, -0.6, -0.3, 33, 20, 0],
    // Abre o braço para fora antes de baixar, para a volta não cruzar o tronco.
    [0.86, 398, 100, 52, 1, -0.2, -0.3, 17, -10, 0],
    [1.02, 446, 116, 24, 0.9, 0.9, -0.3, 40, -14, 0],
    [1.5, 434, 158, 20, 0.9, 0.7, -0.3, 78, 0, 0],
  ], [[0, 'claw'], [0.3, 'splay'], [0.5, 'claw'], [0.8, 'claw'], [1, 'splay'], [1.5, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.22, 1.1, 1.5),
}
/** Chicote de cabelo: a mão de lá agarra a mecha molhada e a atira por cima do ombro; a de cá abre caminho. */
const LASH: Beat = {
  near: clip(1.45, [
    [0, 290, 130, 20, -0.4, 1, -0.3, -76, -10, 0],
    [0.24, 300, 150, 10, -0.8, 0.8, -0.3, -88, 20, 0],
    [0.5, 252, 161, 28, -0.3, 1, -0.4, -52, -24, 0],
    [1.45, 257, 149, 30, -0.2, 1, -0.4, -55, 8, 0],
  ], [[0, 'open'], [0.24, 'hold'], [0.5, 'splay'], [1.45, 'rest']], false),
  far: clip(1.45, [
    [0, 416, 116, 24, 0.8, 1, -0.2, 95, 26, 0],
    [0.2, 447, 96, 17, 0.8, 0.9, -0.2, 96, -20, 0],
    [0.48, 378, 81, 60, 1, 0.8, 0, 64, 36, 0],
    [0.64, 375, 88, 58, 1, 0.8, 0, 27, -20, 0],
    // Também volta por fora.
    [0.88, 432, 100, 34, 1, 0.5, -0.3, 54, -20, 0],
    [1.04, 446, 120, 22, 0.9, 0.9, -0.3, 51, -10, 0],
    [1.45, 434, 158, 20, 0.9, 0.7, -0.3, 78, 0, 0],
  ], [[0, 'hold'], [0.46, 'wring'], [0.58, 'flick'], [0.8, 'open'], [1.45, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.22, 1.05, 1.45),
}
/** Golpe da pedra, na primeira metade da luta: o susto é curto; ela esfrega o flanco duas vezes e sacode a mão, ofendida. */
const STONED: Beat = {
  near: clip(1.8, [
    [0, 292, 140, 26, -0.6, 0.8, -0.3, -81, 0, 0],
    [0.24, 286, 136, 27, -0.5, 1, -0.3, -56, -24, 0],
    [0.55, 324, 177, 38, -1, 0, -0.2, 29, 12, -8],
    [0.75, 325, 182, 38, -1, 0, -0.2, 24, 4, -12],
    [0.95, 324, 175, 38, -1, 0, -0.2, 31, 14, -6],
    [1.15, 325, 181, 38, -1, 0, -0.2, 25, 4, -12],
    [1.4, 298, 150, 30, -0.7, 0.8, -0.3, 65, 24, 0],
    [1.55, 290, 144, 31, -0.6, 0.9, -0.3, 70, -26, 0],
    [1.8, 277, 143, 30, -0.4, 1, -0.3, 36, 0, 0],
  ], [[0, 'rest'], [0.22, 'splay'], [0.5, 'press'], [1.15, 'press'], [1.38, 'hold'], [1.52, 'flick'], [1.8, 'open']], false),
  far: clip(1.8, [
    [0, 416, 150, 16, 1, 0.5, -0.4, 33, 0, 0],
    [0.24, 430, 128, 14, 0.9, 0.8, -0.3, 42, -26, 0],
    [0.7, 426, 138, 16, 0.9, 0.8, -0.3, 65, 8, 0],
    [1.8, 412, 166, 16, 1, 0.3, -0.4, 14, 16, 0],
  ], [[0, 'rest'], [0.24, 'splay'], [0.6, 'claw'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0.08, 0.34, 1.35, 1.8),
}
/** Golpe da fisga: os braços se abrem no susto quando ela chega (0,16 s) e a mão de cá corre para o flanco. */
const HIT: Beat = {
  near: clip(1.7, [
    [0, 292, 140, 26, -0.6, 0.8, -0.3, -81, 0, 0],
    [0.2, 275, 127, 28, -0.5, 1, -0.3, -35, -34, 0],
    [0.5, 312, 160, 34, -1, 0.3, -0.2, 27, 4, -10],
    [0.7, 325, 176, 38, -1, 0, -0.2, 29, 14, -8],
    [1.2, 325, 177, 38, -1, 0, -0.2, 28, 10, -8],
    [1.7, 300, 160, 28, -0.8, 0.5, -0.3, -32, 6, 0],
  ], [[0, 'rest'], [0.2, 'splay'], [0.36, 'spasm'], [0.6, 'press'], [0.75, 'clutch'], [1.2, 'clutch'], [1.7, 'rest']], false),
  far: clip(1.7, [
    [0, 416, 150, 16, 1, 0.5, -0.4, 33, 0, 0],
    [0.22, 445, 113, 14, 0.8, 0.8, -0.3, 34, -34, 0],
    [0.6, 434, 130, 14, 0.8, 0.9, -0.3, 55, 12, 0],
    [1.7, 416, 158, 16, 1, 0.4, -0.4, -11, 6, 0],
  ], [[0, 'rest'], [0.22, 'splay'], [0.42, 'spasm'], [1, 'claw'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0.1, 0.24, 1.15, 1.7),
}
/** Revelação: ela rompe a água com os dois braços para o alto, os dedos abertos, e os desce em leque. */
const REVEAL: Beat = {
  near: clip(2.6, [
    [0, 296, 189, 24, -0.7, 0.6, -0.3, 69, 20, 0],
    [0.7, 290, 76, 17, -0.8, 0.8, -0.2, -21, -10, 0],
    [1.2, 273, 79, 25, -0.7, 0.9, -0.2, -10, -34, 0],
    [1.9, 252, 119, 33, -0.2, 1, -0.4, -22, 12, 0],
    [2.6, 253, 144, 25, -0.2, 1, -0.4, -48, 0, 0],
  ], [[0, 'fold'], [0.6, 'hold'], [1.1, 'splay'], [1.6, 'splay'], [2.2, 'fan'], [2.6, 'open']], false),
  far: clip(2.6, [
    [0, 410, 176, 16, 1, 0.4, -0.4, -18, 20, 0],
    [0.8, 427, 77, 12, 1, 0.5, -0.3, 46, -8, 0],
    [1.3, 448, 83, 20, 0.9, 0.8, -0.3, 29, -34, 0],
    [2, 448, 127, 23, 0.7, 1, -0.3, 40, 8, 0],
    [2.6, 420, 164, 16, 1, 0.4, -0.4, -9, 16, 0],
  ], [[0, 'fold'], [0.7, 'hold'], [1.2, 'splay'], [1.7, 'splay'], [2.3, 'rest'], [2.6, 'rest']], false),
  weight: (t) => 1 - ramp(t, 2.1, 2.6),
}
/** Volta à isca: os braços boiam enquanto o corpo afunda e só então descem à água. */
const HIDE: Beat = {
  near: clip(2.2, [
    [0, 271, 129, 24, -0.3, 1, -0.4, -59, -10, 0],
    [1, 262, 149, 30, -0.3, 1, -0.4, -64, -28, 0],
    [2.2, 298, 190, 18, -0.7, 0.5, -0.4, 52, 4, 0],
  ], [[0, 'open'], [1, 'fan'], [1.8, 'call'], [2.2, 'rest']], false),
  far: clip(2.2, [
    [0, 424, 140, 16, 0.9, 0.7, -0.4, 71, 0, 0],
    [1, 439, 147, 21, 0.7, 0.9, -0.4, 88, -26, 0],
    // O cotovelo passa por trás ao trocar de lado.
    [1.6, 424, 170, 14, 0.5, 0.4, -1, 58, 4, 0],
    [2.2, 399, 190, 16, 1, 0.1, -0.5, 27, 24, 0],
  ], [[0, 'open'], [1, 'fan'], [1.8, 'rest'], [2.2, 'press']], false),
  weight: (t) => 1 - ramp(t, 1.7, 2.2),
}
/** Perde uma faixa: cruza os antebraços na frente do rosto contra a onda e eles são empurrados para baixo. */
const WORSE: Beat = {
  near: clip(1.7, [
    [0, 296, 132, 26, -0.6, 0.9, -0.3, -28, 0, 0],
    [0.45, 320, 87, 52, -0.9, 0.9, 0.1, -68, -10, 0],
    [0.7, 323, 97, 48, -0.9, 0.9, 0.1, -64, 26, 0],
    [1.7, 288, 151, 25, -0.6, 0.9, -0.3, -67, 0, 0],
  ], [[0, 'rest'], [0.4, 'open'], [0.65, 'splay'], [0.9, 'spasm'], [1.7, 'rest']], false),
  far: clip(1.7, [
    [0, 414, 146, 20, 1, 0.6, -0.3, -7, 0, 0],
    [0.5, 400, 81, 55, 1, 0.8, 0.1, -32, -8, 0],
    [0.75, 398, 92, 54, 1, 0.8, 0.1, -30, 26, 0],
    [1.7, 418, 156, 18, 1, 0.5, -0.4, -6, 0, 0],
  ], [[0, 'rest'], [0.45, 'open'], [0.7, 'splay'], [0.95, 'spasm'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0.1, 0.42, 1, 1.7),
}
/** Curada pelo erro do aluno: as palmas viradas para cima erguem a água do mar em volta dela. */
const BETTER: Beat = {
  near: clip(1.8, [
    [0, 285, 161, 29, -0.6, 0.8, -0.4, 87, 0, 0],
    [0.8, 267, 119, 38, -0.4, 1, -0.3, 83, -24, 0],
    [1.8, 260, 141, 30, -0.2, 1, -0.4, 2, 0, 0],
  ], [[0, 'cup'], [0.8, 'fan'], [1.8, 'open']], false),
  far: clip(1.8, [
    [0, 418, 164, 22, 1, 0.5, -0.4, 84, 0, 0],
    [0.8, 440, 122, 32, 0.7, 1, -0.3, 86, -24, 0],
    [1.8, 424, 150, 18, 1, 0.6, -0.4, 33, 0, 0],
  ], [[0, 'cup'], [0.8, 'fan'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.4, 1.1, 1.8),
}

// Derrotada: deitada na rocha, o braço de cá dobrado à frente do rosto e o de lá largado ao longo do corpo, com a mão no
// quadril. Os dois já vêm no espaço do tronco em pé, que o tombo gira.
const FALLEN: Record<Side, Pose> = {
  near: { wrist: [341, 82, 14], pole: [-0.6, 0.1, 0.6], turn: 100, flex: 14, tilt: 0, grip: gripTrack([[0, 'limp'], [1, 'limp']])(0) },
  far: { wrist: [392, 208, 20], pole: [1, 0, 0.3], turn: 78, flex: 28, tilt: 0, grip: gripTrack([[0, 'limp'], [1, 'limp']])(0) },
}

export const read = (side: Side, { arm, grip, anatomic }: Clip, t: number): Pose => {
  const [x, y, z, px, py, pz, spin, flex, tilt] = arm(t)
  const [wrist, pole]: [V3, V3] = [[x, y, z], [px, py, pz]]
  return { wrist, pole, turn: anatomic ? spin : turnOnScreen(posture(side, wrist, pole), side, spin), flex, tilt, grip: grip(t) }
}
export const blend = (side: Side, a: Pose, b: Pose, u: number): Pose => {
  if (u <= 0) return a
  const [x, y, z] = mix3(a.wrist, b.wrist, u)
  // De uma pose a outra, a mão que passaria rente ao ombro faz a volta por fora: ali o cotovelo não teria para onde ir.
  const near = 1 - ramp(Math.hypot(x - (side === 'near' ? 332 : 389), y - 136, z), 20, 56)
  const round = (side === 'near' ? -1 : 1) * 52 * near * 4 * u * (1 - u)
  return {
    wrist: [x + round, y, z],
    pole: mix3(a.pole, b.pole, u),
    turn: lerp(a.turn, b.turn, u),
    flex: lerp(a.flex, b.flex, u),
    tilt: lerp(a.tilt, b.tilt, u),
    grip: mixGrip(a.grip, b.grip, u),
  }
}

/** Pose de um braço no instante t: o idle da faixa e, por cima, os gestos que estiverem correndo. */
export function gesture(side: Side, { s, lure, caress, marks, strike }: Mood, t: number): Pose {
  const idle = lure ? (caress ? CARESSING : BATH)[side] : IDLE[side][s]
  let pose = read(side, idle, t)
  const beats: [Beat, number, boolean][] = [
    [REVEAL, marks.reveal, !lure], [HIDE, marks.hide, lure], [WORSE, marks.worse, !lure], [BETTER, marks.better, !lure], [s < 2 ? STONED : HIT, marks.hit, !lure], [[ATTACK, RAKE, LASH][strike % 3], marks.attack, !lure],
  ]
  beats.forEach(([beat, from, on]) => {
    const u = t - from
    if (on && u >= 0 && u < beat.near.length) pose = blend(side, pose, read(side, beat[side], u), beat.weight(u))
  })
  return s === 4 ? blend(side, pose, FALLEN[side], fallen(t, marks, side === 'near' ? 0.05 : 0.18)) : pose
}
/** Quanto o corpo já tombou: parado até 0,18 s e depois acelerando até o chão, em 1,2 s; late atrasa o que vem mole. */
export const fallen = (t: number, { dead }: Marks, late = 0) => clamp((t - dead - 0.18 - late) / 1.02) ** 1.9
/** Tremor das mãos: esforço na fúria, fraqueza no fim, e nada na isca. */
export const shaking = ({ s, lure }: Mood) => (lure ? 0 : [0, 0, 0.8, 2, 0][s])
/** Mão de lá tamborilando no quadril, na isca e na cobra ainda inteira. */
export const drumming = ({ s, lure }: Mood, t: number) => (lure ? bathDrum(t) : s < 2 ? plateau(t % FAR_CYCLE, 1.5, 2, 4, 4.6) : 0)

/** O que segura cada mecha agora: as mãos da isca, o cacho enrolado no dedo ou o bote que chicoteia com o cabelo. */
export function holdOf(side: Side, { s, lure, caress, marks, strike }: Mood, t: number): Hold {
  if (lure) return caress && side === 'far' ? { along: 0.5, force: 0 } : bathHold(side, t)
  const whip = t - marks.attack
  if (side === 'far' && strike % 3 === 2 && whip >= 0 && whip < 1.1) return { along: 0.6, force: plateau(whip, 0.02, 0.14, 0.5, 0.62) }
  const u = (t % FAR_CYCLE) - PROUD_FAR.length
  return side === 'far' && s < 2 && u > 0 ? { along: lerp(0.42, 0.36, ramp(u, 3, 9)), force: 0.92 * plateau(u, 2, 2.6, 9.6, 9.9) } : { along: 0.5, force: 0 }
}
/** Há quanto tempo cada mão soltou a mecha pela última vez, em cada soltura do ciclo. */
export const released = (side: Side, { s, lure, caress }: Mood, t: number) =>
  lure ? (caress && side === 'far' ? [] : bathReleases(side, t)) : side === 'far' && s < 2 ? [(t - PROUD_FAR.length - 9.7 + 2 * FAR_CYCLE) % FAR_CYCLE] : []

const LOOK = [
  track([[0, 0], [3, -1.6], [4.8, 1.2], [7.4, -2.2], [10, 1.4], [13, 0]], 13),
  track([[0, 0], [3, -1.6], [4.8, 1.2], [7.4, -2.2], [10, 1.4], [13, 0]], 13),
  track([[0, 0], [1.4, 2.4], [4.4, 3], [6.1, -3.6], [9, 0]], 9),
  track([[0, 0], [4.6, -1], [6.4, -3], [8.2, 1], [11, 0]], 11),
]
/** Último instante em que a mão de lá soltou a cabeleira de trás de uma vez: no banho ou no gesto da cobra (PROUD_FAR). */
export const lastToss = ({ s, lure, caress }: Mood, t: number) => (lure ? (caress ? -FAR_CYCLE : bathToss(t)) : s < 2 ? Math.floor(t / FAR_CYCLE) * FAR_CYCLE + 8.1 : -FAR_CYCLE)
/** Ângulo da cabeça sobre o pescoço, somado à inclinação da faixa. */
export const headTurn = ({ s, lure, marks }: Mood, t: number) => {
  if (lure) return bathHead(t)
  if (s === 4) return 0
  const hit = t - marks.hit - 0.16
  const attack = t - marks.attack
  return LOOK[s](t)[0] + (hit > 0 && hit < 2 ? 9 * Math.exp(-3 * hit) * Math.cos(hit * 9) : 0) - (attack > 0 && attack < 1 ? 6 * plateau(attack, 0.1, 0.3, 0.5, 0.95) : 0)
}
