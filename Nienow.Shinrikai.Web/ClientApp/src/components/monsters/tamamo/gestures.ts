import type { Pt } from '../../battle/art'
import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { read, type Beat, type Pose } from '../nure/gestures'
import type { Grip, GripName } from '../nure/hand'
import { cos, plateau, sin, track } from '../nure/kin'
import { layered, LURE_CYCLE, passing, running, type Act, type Beats, type Stage } from './stage'

/*
 * Coreografia da Tamamo-no-Mae em coordenadas da cena, com as trilhas de braço da Nure-onna (ArmKey). A mão de cá nunca larga o
 * hiōgi: abana, esconde o sorriso atrás dele, aponta com ele fechado e o abre como arma. A de lá é a da dama (o colo, o
 * cabelo, a gola) e a da raposa, que acende o fogo na palma.
 */
/** Onde os ombros do rig, em (332, 136) e (389, 137), ficam no corpo dela. */
export const PLACE: Record<Side, Pt> = { near: [-11, -1], far: [3.5, -0.5] }
const placed = (side: Side, keys: ArmKey[]) => keys.map(([t, x, y, ...rest]): ArmKey => [t, x - PLACE[side][0], y - PLACE[side][1], ...rest])
const far = (length: number, arm: ArmKey[], grips: [number, GripName][], loop = true) => clip(length, placed('far', arm), grips, loop)
// O pé do leque entre o polegar e o indicador, com os outros dedos em escada e o mínimo solto.
const HOLD: Grip = [[56, 74, 34, 2], [60, 76, 36, 0], [58, 66, 32, -3], [38, 46, 24, -10], [36, 28, 4, 6]]
const near = (length: number, arm: ArmKey[], loop = true): Clip => ({ ...clip(length, placed('near', arm), [[0, 'hold'], [length, 'hold']], loop), grip: () => HOLD })

/*
 * Isca, no compasso do rosto (parts/Face.css): abre o leque e se abana; em 17 s o susto, de 18 a 21 a vergonha atrás do leque, e
 * em 22 a piscadela por cima dele, antes de fechar as varetas na cintura.
 */
const COY_NEAR = near(LURE_CYCLE, [
  [0, 300, 192, 30, -1, 0.5, -0.3, 6, 0, 0],
  [1.2, 298, 190, 30, -1, 0.5, -0.3, 6, 0, 0],
  [2.4, 273, 135, 10, -0.2, 1, -0.3, 8, -8, 0],
  [5, 271, 131, 8, -0.2, 1, -0.3, 10, 0, 0],
  [8.4, 280, 144, 14, -0.2, 1, -0.3, 16, 4, 0],
  [11.6, 272, 128, 9, -0.2, 1, -0.3, 6, 0, 4],
  [15.4, 275, 134, 11, -0.2, 1, -0.3, 12, 0, 0],
  [16.4, 275, 134, 11, -0.2, 1, -0.3, 12, 0, 0],
  [16.9, 268, 128, 14, -0.3, 1, -0.3, -10, -20, 0],
  [17.5, 272, 130, 18, -0.3, 1, -0.3, -4, -14, 0],
  [18.3, 342, 145, 46, -0.6, 1, -0.2, 62, 4, 0],
  [19.6, 340, 147, 46, -0.6, 1, -0.2, 60, 0, 0],
  [21, 342, 144, 46, -0.6, 1, -0.2, 62, 4, 0],
  [22, 332, 158, 42, -0.6, 1, -0.2, 54, 0, 0],
  [22.9, 316, 172, 38, -0.7, 0.9, -0.2, 40, 0, 0],
  [24, 300, 192, 30, -1, 0.5, -0.3, 6, 0, 0],
])
const COY_OPEN = track([[0, 0], [1.7, 0], [2.3, 1], [22.6, 1], [23.4, 0], [24, 0]], LURE_CYCLE)
/** Quanto ela se abana: solta no jardim e miúdo com o leque no rosto. */
const COY_WAVE = track([[0, 0], [2.3, 0], [3.4, 1], [15.4, 1], [16.6, 0], [18.4, 0], [19, 0.3], [20.8, 0.3], [21.6, 0], [24, 0]], LURE_CYCLE)
/** Dama vestida: a mão no colo, o cabelo para trás da orelha e a manga do leque amparada enquanto ela se esconde. */
const COY_FAR = far(LURE_CYCLE, [
  [0, 368, 196, 36, 1, 0.2, -0.4, 30, 12, 0],
  [3.4, 367, 194, 37, 1, 0.2, -0.4, 30, 16, 0],
  [4.8, 402, 156, 48, 1, 0.6, -0.3, 50, 0, 0],
  [6, 401, 99, 26, 1, 0.7, -0.3, 74, 22, 0],
  [7.2, 405, 107, 22, 1, 0.8, -0.3, 82, 30, 0],
  [8.4, 420, 132, 40, 1, 0.9, -0.3, 64, 6, 0],
  [10.4, 372, 192, 40, 1, 0.2, -0.4, 30, 8, 0],
  [16.6, 368, 196, 36, 1, 0.2, -0.4, 30, 14, 0],
  [17.2, 378, 176, 44, 1, 0.4, -0.3, 24, -8, 0],
  [18.6, 378, 170, 46, 1, 0.5, -0.3, 26, 10, 0],
  [21.2, 378, 168, 46, 1, 0.5, -0.3, 26, 14, 0],
  [22.8, 370, 192, 38, 1, 0.2, -0.4, 30, 8, 0],
  [24, 368, 196, 36, 1, 0.2, -0.4, 30, 12, 0],
], [[0, 'press'], [3.4, 'stroke'], [4.8, 'rest'], [5.8, 'comb'], [7.4, 'comb'], [8.4, 'rest'], [10.6, 'press'], [16.6, 'stroke'], [17.1, 'splay'], [18.6, 'pinch'], [21.2, 'pinch'], [22.4, 'rest'], [24, 'press']])

/*
 * De ombros nus: a mão de lá puxa a gola cinco vezes, a cada 3 s; na sexta o pano corre além dela, ela o alcança e o aperta
 * contra o peito. A gola gira em volta de HINGE e a mão segue o ponto dela que segura.
 */
const TUG = 3.4
const SLIP = 22
const tugs = Array.from({ length: 5 }, (_, i) => [[i * 3 + 0.48, 0], [i * 3 + 0.96, TUG], [i * 3 + 1.68, TUG], [i * 3 + 2.16, 0]]).flat()
const COLLAR = track([[0, 0], ...tugs, [15.48, 0], [15.84, TUG], [16.56, SLIP], [17.52, SLIP], [17.88, 17], [18.72, 0], [24, 0]], LURE_CYCLE)
const GRASP = track([[0, 0], ...tugs, [15.48, 0], [15.84, TUG], [17.3, TUG], [17.76, 18], [17.9, 17], [18.72, 0], [24, 0]], LURE_CYCLE)
export const collarAt = (t: number) => COLLAR(t)[0]
const HINGE: Pt = [340, 156]
const EDGE: Pt = [386, 151]
const TUGGING = far(LURE_CYCLE, [
  [0, 398, 162, 32, 1, 0.7, -0.4, 32, 8, 0],
  [15.8, 398, 162, 32, 1, 0.7, -0.4, 32, 8, 0],
  [16.8, 402, 156, 36, 1, 0.7, -0.4, 26, -14, 0],
  [17.7, 398, 162, 34, 1, 0.7, -0.4, 34, 14, 0],
  [18.8, 392, 160, 38, 1, 0.6, -0.4, 36, 16, 0],
  [21.6, 392, 159, 38, 1, 0.6, -0.4, 36, 18, 0],
  [23, 398, 162, 32, 1, 0.7, -0.4, 32, 8, 0],
  [24, 398, 162, 32, 1, 0.7, -0.4, 32, 8, 0],
], [[0, 'pinch'], [16, 'pinch'], [16.7, 'splay'], [17.4, 'open'], [17.7, 'pinch'], [18.6, 'clutch'], [21.6, 'press'], [22.8, 'pinch'], [24, 'pinch']])
const tugging = (t: number): Pose => {
  const pose = read('far', TUGGING, t)
  const a = GRASP(t)[0]
  const [x, y] = [EDGE[0] - HINGE[0], EDGE[1] - HINGE[1]]
  const [px, py, pz] = pose.wrist
  return { ...pose, wrist: [px + x * cos(a) - y * sin(a) - x, py + x * sin(a) + y * cos(a) - y, pz] }
}

/** Revelada (até a metade da vida): aponta o aluno com o leque fechado, leva-o ao queixo e o abre e fecha num floreio. */
const PROUD_NEAR = near(15, [
  [0, 284, 152, 24, -0.2, 1, -0.3, 8, 0, 0],
  [1.5, 262, 148, 34, -0.2, 1, -0.4, -30, -4, -24],
  [2.1, 260, 150, 36, -0.2, 1, -0.4, -34, 14, -30],
  [2.6, 262, 146, 34, -0.2, 1, -0.4, -30, -8, -24],
  [3.2, 260, 150, 36, -0.2, 1, -0.4, -34, 14, -30],
  [5, 322, 150, 42, -0.6, 1, -0.2, 58, 6, 0],
  [7.6, 324, 148, 42, -0.6, 1, -0.2, 60, 10, 4],
  [9.2, 278, 140, 20, -0.2, 1, -0.3, -6, -14, 0],
  [10.4, 272, 130, 10, -0.2, 1, -0.3, 14, 8, 0],
  [11.8, 280, 142, 22, -0.2, 1, -0.3, 4, -4, 0],
  [15, 284, 152, 24, -0.2, 1, -0.3, 8, 0, 0],
])
const PROUD_OPEN = track([[0, 0], [8.8, 0], [9.3, 1], [11.4, 1], [11.8, 0], [15, 0]], 15)
/** A de lá acende o fogo na palma, o ergue, fecha a mão nele e chama os outros à japonesa, de palma para baixo. */
const PROUD_FAR = far(17, [
  [0, 368, 196, 36, 1, 0.2, -0.4, 30, 12, 0],
  [3, 369, 195, 36, 1, 0.2, -0.4, 30, 14, 0],
  [4.8, 428, 150, 44, 0.6, 1, -0.4, 66, -34, 0],
  [6.6, 435, 139, 44, 0.6, 1, -0.4, 60, -42, 0],
  [8.4, 434, 143, 43, 0.6, 1, -0.4, 62, -38, 0],
  [9.4, 434, 132, 26, 0.7, 1, -0.3, 40, 0, 0],
  [10.2, 438, 122, 30, 0.7, 1, -0.3, -46, -18, 0],
  [10.8, 436, 127, 31, 0.7, 1, -0.3, -54, 34, 0],
  [11.4, 438, 122, 30, 0.7, 1, -0.3, -46, -18, 0],
  [12, 436, 127, 31, 0.7, 1, -0.3, -54, 34, 0],
  [14.4, 370, 194, 36, 1, 0.2, -0.4, 30, 8, 0],
  [17, 368, 196, 36, 1, 0.2, -0.4, 30, 12, 0],
], [[0, 'press'], [3, 'stroke'], [4.6, 'rest'], [5.2, 'open'], [8.2, 'open'], [8.8, 'hold'], [9.6, 'rest'], [10.1, 'call'], [10.7, 'fold'], [11.3, 'call'], [11.9, 'fold'], [13, 'rest'], [14.6, 'press'], [17, 'press']])
const PROUD_WISP = track([[0, 0], [4.9, 0], [5.8, 1], [8.5, 1.1], [8.9, 0], [17, 0]], 17)

/** Em fúria (de 50% a 25%): o leque fechado corta o ar como lâmina, e a outra mão atiça o fogo em garra. */
const FURY_NEAR = near(9, [
  [0, 280, 140, 22, -0.3, 1, -0.3, 4, 0, 0],
  [1.1, 290, 112, 18, -0.5, 1, -0.2, 18, -20, 8],
  [1.5, 264, 158, 38, -0.2, 1, -0.4, -34, 24, -26],
  [2.4, 268, 154, 34, -0.2, 1, -0.4, -26, 6, -16],
  [4, 330, 132, 44, -0.7, 1, -0.1, 58, 0, 0],
  [5.4, 332, 130, 44, -0.7, 1, -0.1, 60, 6, 0],
  [5.8, 262, 140, 34, -0.2, 1, -0.4, -20, -16, -20],
  [7, 270, 148, 28, -0.2, 1, -0.4, -10, 6, -8],
  [9, 280, 140, 22, -0.3, 1, -0.3, 4, 0, 0],
])
const FURY_OPEN = track([[0, 0], [5.5, 0], [5.8, 1], [7, 1], [7.4, 0], [9, 0]], 9)
const FURY_FAR = far(8.2, [
  [0, 432, 132, 24, 0.8, 0.9, -0.3, 40, -10, 0],
  [1.6, 440, 114, 28, 0.7, 1, -0.3, 60, -24, 0],
  [2.4, 428, 126, 30, 0.7, 1, -0.3, 50, 18, 0],
  [4.2, 380, 166, 46, 1, 0.4, -0.3, 30, 8, 0],
  [5.6, 381, 164, 46, 1, 0.4, -0.3, 30, 14, 0],
  [6.8, 426, 142, 26, 0.9, 0.8, -0.3, 46, -6, 0],
  [8.2, 432, 132, 24, 0.8, 0.9, -0.3, 40, -10, 0],
], [[0, 'claw'], [1.5, 'splay'], [2.3, 'claw'], [3.4, 'rest'], [4.2, 'clutch'], [5.6, 'clutch'], [6.8, 'splay'], [8.2, 'claw']])
const FURY_WISP = track([[0, 0.9], [1.6, 1.4], [2.4, 1], [3.2, 0], [6.8, 0], [7.6, 0.9], [8.2, 0.9]], 8.2)

/** No fim das forças (≤25%): o leque pesa na ponta do braço, ela o ergue, ele abre pela metade e cai de novo. */
const SPENT_NEAR = near(12, [
  [0, 298, 204, 22, -0.8, 0.5, -0.3, 0, 16, -14],
  [4.4, 299, 207, 22, -0.8, 0.5, -0.3, 0, 20, -18],
  [6.4, 284, 162, 28, -0.4, 1, -0.3, 6, -4, 0],
  [7.4, 286, 158, 30, -0.4, 1, -0.3, 10, 4, 0],
  [8.4, 292, 184, 26, -0.6, 0.8, -0.3, 2, 24, -10],
  [9.4, 298, 206, 22, -0.8, 0.5, -0.3, 0, 22, -18],
  [12, 298, 204, 22, -0.8, 0.5, -0.3, 0, 16, -14],
])
const SPENT_OPEN = track([[0, 0], [6.2, 0], [7.2, 0.55], [8, 0.4], [8.8, 0], [12, 0]], 12)
/** A de lá aperta a ferida do peito e se afasta só para olhar o que tem nos dedos. */
const SPENT_FAR = far(11, [
  [0, 370, 172, 44, 1, 0.3, -0.3, 34, 10, -6],
  [4.8, 370, 174, 44, 1, 0.3, -0.3, 34, 14, -6],
  [6.2, 356, 156, 54, 1, 0.5, -0.2, 88, 10, 0],
  [7.8, 357, 159, 54, 1, 0.5, -0.2, 92, 24, 0],
  [9.4, 371, 172, 44, 1, 0.3, -0.3, 34, 8, -6],
  [11, 370, 172, 44, 1, 0.3, -0.3, 34, 10, -6],
], [[0, 'clutch'], [4.8, 'clutch'], [6, 'rest'], [7, 'limp'], [8.4, 'rest'], [9.4, 'press'], [11, 'clutch']])
/** Derrotada, no segundo e meio em que some: os braços descem e o leque pende. */
const GONE: Record<Side, Clip> = {
  near: near(2, [[0, 304, 212, 14, -0.8, 0.5, -0.3, 0, 30, -20], [2, 304, 214, 14, -0.8, 0.5, -0.3, 0, 32, -20]]),
  far: far(2, [[0, 408, 212, 14, 0.9, 0.3, -0.4, 14, 30, 0], [2, 408, 214, 14, 0.9, 0.3, -0.4, 14, 32, 0]], [[0, 'limp'], [2, 'limp']]),
}
const IDLE: Record<Side, Clip[]> = { near: [PROUD_NEAR, PROUD_NEAR, FURY_NEAR, SPENT_NEAR, GONE.near], far: [PROUD_FAR, PROUD_FAR, FURY_FAR, SPENT_FAR, GONE.far] }

/** Ataque: recolhe o leque junto do rosto e o varre aberto para o aluno; dele saem o vento, o fogo e o miasma (Spirits.tsx). */
const ATTACK: Beat = {
  near: near(1.6, [
    [0, 306, 134, 28, -0.4, 1, -0.3, 40, 0, 0],
    [0.2, 314, 128, 34, -0.6, 1, -0.2, 46, -10, 6],
    [0.44, 272, 142, 38, -0.2, 1, -0.4, -10, -10, -10],
    [0.66, 264, 152, 38, -0.2, 1, -0.4, -30, 16, -22],
    [1, 266, 150, 38, -0.2, 1, -0.4, -26, 4, -16],
    [1.6, 284, 150, 26, -0.2, 1, -0.3, 4, 0, 0],
  ], false),
  far: far(1.6, [
    [0, 424, 150, 26, 0.9, 0.7, -0.3, 40, -10, 0],
    [0.3, 438, 118, 14, 0.9, 0.8, -0.3, 40, -30, 0],
    [0.52, 446, 118, 32, 0.7, 1, -0.3, 10, -18, 0],
    [1, 444, 124, 32, 0.7, 1, -0.3, 14, 6, 0],
    [1.6, 430, 142, 24, 0.8, 0.9, -0.3, 30, 0, 0],
  ], [[0, 'claw'], [0.3, 'splay'], [0.52, 'open'], [1, 'claw'], [1.6, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.32, 1.05, 1.6),
}
/** Golpe: o leque aberto e a manga erguida aparam os ofuda; a outra mão se abre no susto e corre ao peito. */
const HIT: Beat = {
  near: near(1.7, [
    [0, 292, 140, 28, -0.4, 1, -0.3, 10, 0, 0],
    [0.36, 318, 136, 52, -1, 0.8, -0.1, 42, -10, 0],
    [0.62, 326, 142, 50, -1, 0.8, -0.1, 48, 12, 0],
    [0.9, 324, 146, 48, -1, 0.8, -0.1, 44, 4, 0],
    [1.7, 286, 150, 28, -0.3, 1, -0.3, 8, 0, 0],
  ], false),
  far: far(1.7, [
    [0, 416, 150, 18, 1, 0.5, -0.4, 33, 0, 0],
    [0.36, 440, 122, 26, 0.8, 0.8, -0.3, 34, -34, 0],
    [0.84, 384, 158, 48, 1, 0.4, -0.3, 30, 12, -6],
    [1.2, 384, 160, 48, 1, 0.4, -0.3, 30, 8, -6],
    [1.7, 390, 172, 42, 1, 0.3, -0.3, 30, 6, 0],
  ], [[0, 'rest'], [0.32, 'splay'], [0.5, 'spasm'], [0.86, 'press'], [1.2, 'clutch'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0.02, 0.38, 1.1, 1.7),
}
/** Curada pelo erro do aluno: o leque sobe aberto e a palma ergue o fogo com ele. */
const BETTER: Beat = {
  near: near(1.9, [[0, 288, 158, 26, -0.3, 1, -0.3, 10, 0, 0], [0.8, 274, 122, 22, -0.3, 1, -0.3, 12, -14, 0], [1.9, 284, 150, 24, -0.2, 1, -0.3, 8, 0, 0]], false),
  far: far(1.9, [[0, 420, 166, 24, 0.9, 0.6, -0.4, 80, 0, 0], [0.8, 442, 116, 30, 0.7, 1, -0.3, 86, -24, 0], [1.9, 428, 146, 26, 0.8, 1, -0.3, 60, 0, 0]], [[0, 'cup'], [0.8, 'fan'], [1.9, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.4, 1.2, 1.9),
}
/** Revelação: cruza as mangas na frente do rosto e as abre com o clarão, as caudas e as chamas. */
const REVEAL: Beat = {
  near: near(2.6, [
    [0, 312, 164, 40, -0.6, 0.9, -0.2, 40, 0, 0],
    [0.5, 334, 116, 52, -0.8, 1, 0, 50, 4, 0],
    [1.1, 262, 118, 26, -0.3, 1, -0.3, 0, -16, 0],
    [2, 268, 128, 26, -0.2, 1, -0.3, 0, 0, 0],
    [2.6, 284, 150, 24, -0.2, 1, -0.3, 8, 0, 0],
  ], false),
  far: far(2.6, [
    [0, 382, 172, 42, 1, 0.4, -0.3, 30, 0, 0],
    [0.5, 372, 118, 52, 1, 0.8, 0, 10, 4, 0],
    [1.1, 450, 110, 22, 0.8, 0.9, -0.3, 40, -26, 0],
    [2, 446, 120, 26, 0.7, 1, -0.3, 70, -10, 0],
    [2.6, 426, 150, 26, 0.8, 0.9, -0.3, 60, 0, 0],
  ], [[0, 'rest'], [0.5, 'hold'], [1, 'splay'], [1.6, 'fan'], [2.6, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.3, 2.1, 2.6),
}
const BEATS: Beats = { reveal: REVEAL, better: BETTER, worse: HIT, hit: HIT, attack: ATTACK }
/** O leque que cada gesto abre: quando começa e acaba de abrir e de fechar. */
const UNFOLD: Record<keyof Beats, [number, number, number, number]> = { reveal: [0.7, 1.1, 2.1, 2.5], better: [0.2, 0.6, 1.4, 1.8], worse: [0.06, 0.32, 1, 1.4], hit: [0.06, 0.32, 1, 1.4], attack: [0.12, 0.36, 1.05, 1.45] }

const idle = (side: Side, { s, lure, bare }: Stage, act: Act, t: number): Pose => {
  if (!lure) return read(side, IDLE[side][s], t)
  const at = act.loop(t)
  if (side === 'far') return bare ? tugging(at) : read('far', COY_FAR, at)
  const pose = read('near', COY_NEAR, at)
  const wave = COY_WAVE(at)[0] * Math.sin((t * 2 * Math.PI) / 1.7)
  return { ...pose, flex: pose.flex + 17 * wave, turn: pose.turn + 6 * wave, tilt: pose.tilt + 5 * wave }
}
/** Pose de um braço no instante t. */
export const gestureOf = (side: Side, act: Act, t: number) => layered(side, act, t, (stage) => idle(side, stage, act, t), BEATS)
/** Abertura do leque: 0 com as varetas no feixe e 1 aberto. */
export const openOf = (act: Act, t: number) => Math.max(
  passing(act, t, ({ s, lure }) => (lure ? COY_OPEN(act.loop(t)) : [PROUD_OPEN, PROUD_OPEN, FURY_OPEN, SPENT_OPEN, () => [0]][s](t))[0]),
  ...running(act, BEATS, t).map((name) => plateau(t - act.marks[name], ...UNFOLD[name])),
)
/** Tamanho do fogo na palma de lá. */
export const wispOf = (act: Act, t: number) => (act.s === 4 ? 0 : passing(act, t, ({ s, lure }) => (lure || s > 2 ? 0 : (s === 2 ? FURY_WISP : PROUD_WISP)(t)[0])))
/** Tremor: esforço na fúria e fraqueza no fim. */
export const trembling = ({ s, lure }: Stage) => (lure ? 0 : [0, 0, 0.6, 1.8, 0][s])
