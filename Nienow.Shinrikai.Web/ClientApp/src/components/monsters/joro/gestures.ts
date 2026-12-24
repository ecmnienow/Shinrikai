import type { Pt } from '../../battle/art'
import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { read, type Beat, type Pose } from '../nure/gestures'
import type { GripName } from '../nure/hand'
import { clamp, cos, plateau, ramp, sin, track } from '../nure/kin'
import { layered, LURE_CYCLE, passing, type Act as Fight, type Beats, type Stage } from '../tamamo/stage'

/*
 * Coreografia da Jorōgumo em coordenadas da cena, com as trilhas de braço da Nure-onna (ArmKey). A mão de cá tem a seda: chama, de
 * palma para baixo, dedilha os fios que pendem das pontas e atira a rede. A de lá é a da moça (o grampo, o obi, a gola), que puxa um
 * fio da outra e, com a aranha à mostra, se arma em garra.
 */
/** move é o golpe do evento (Strikes.tsx): 0 a rede, 1 a ninhada e 2 o laço no chão. */
export type Act = Fight & { move: number }

/** Onde os ombros do rig, em (332, 136) e (389, 137), ficam no corpo dela. */
export const PLACE: Record<Side, Pt> = { near: [-2, 0], far: [2, 0] }
const arm = (side: Side) => (length: number, keys: ArmKey[], grips: [number, GripName][], loop = true) =>
  clip(length, keys.map(([t, x, y, ...rest]): ArmKey => [t, x - PLACE[side][0], y - PLACE[side][1], ...rest]), grips, loop)
const [near, far] = [arm('near'), arm('far')]

/*
 * Isca, no compasso do rosto (parts/Face.css): convida, chama duas vezes e brinca com a seda; em 17 s o susto, de 18 a 21 a vergonha,
 * com os dedos na boca, e em 22 a piscadela, de indicador nos lábios.
 */
const COY_NEAR = near(LURE_CYCLE, [
  [0, 262, 152, 26, -0.2, 1, -0.3, 82, -6, 0],
  [2.4, 257, 147, 32, -0.2, 1, -0.3, 86, -18, 0],
  [3.6, 262, 136, 30, -0.2, 1, -0.4, -40, -22, 0],
  [4.2, 259, 142, 32, -0.2, 1, -0.4, -52, 36, 0],
  [4.8, 262, 136, 30, -0.2, 1, -0.4, -40, -22, 0],
  [5.4, 259, 142, 32, -0.2, 1, -0.4, -52, 36, 0],
  [7.2, 272, 132, 26, -0.2, 1, -0.3, -16, 14, 0],
  [8.6, 277, 128, 28, -0.2, 1, -0.3, -10, 26, 4],
  [10, 270, 132, 26, -0.2, 1, -0.3, -20, 12, -4],
  [11.4, 276, 129, 28, -0.2, 1, -0.3, -10, 26, 4],
  [13.2, 266, 136, 24, -0.2, 1, -0.3, -24, 4, 0],
  [15, 272, 132, 26, -0.2, 1, -0.3, -18, 16, 0],
  [16.5, 268, 138, 26, -0.2, 1, -0.3, -24, 6, 0],
  [17, 266, 120, 18, -0.3, 1, -0.3, -20, -28, 0],
  [17.6, 270, 122, 22, -0.3, 1, -0.3, -20, -20, 0],
  [18.5, 330, 122, 48, -0.9, 1, -0.1, 52, 8, 0],
  [21, 332, 120, 48, -0.9, 1, -0.1, 54, 14, 0],
  [22, 336, 121, 48, -0.9, 1, -0.1, 44, 6, 0],
  [22.8, 335, 122, 48, -0.9, 1, -0.1, 42, 2, 0],
  [24, 262, 152, 26, -0.2, 1, -0.3, 82, -6, 0],
], [
  [0, 'open'], [2.4, 'plead'], [3.5, 'call'], [4.1, 'fold'], [4.7, 'call'], [5.3, 'fold'], [6.4, 'rest'], [7.4, 'twirl'], [8.4, 'rest'], [9.2, 'pinch'],
  [10, 'fan'], [10.8, 'twirl'], [11.6, 'rest'], [12.6, 'pinch'], [14.6, 'pinch'], [15.4, 'rest'], [16.5, 'rest'], [17, 'splay'], [17.6, 'spasm'], [18.4, 'touch'],
  [21, 'touch'], [21.9, 'point'], [22.8, 'point'], [23.6, 'rest'], [24, 'open'],
])
/** Vestida: a mão no obi, o grampo do penteado e um fio puxado da outra mão. */
const COY_FAR = far(LURE_CYCLE, [
  [0, 372, 188, 40, 1, 0.2, -0.4, 30, 12, 0],
  [3, 371, 186, 41, 1, 0.2, -0.4, 30, 16, 0],
  [4.8, 408, 148, 46, 1, 0.7, -0.3, 54, 0, 0],
  [6, 418, 82, 16, 1, 0.45, -0.3, 66, 18, 0],
  [6.6, 415, 80, 16, 1, 0.45, -0.3, 72, 28, 0],
  [7.2, 419, 83, 16, 1, 0.45, -0.3, 66, 14, 0],
  [8.8, 404, 142, 46, 1, 0.8, -0.3, 54, 4, 0],
  [10.6, 372, 180, 44, 1, 0.3, -0.4, 30, 8, 0],
  [12.4, 376, 148, 48, 1, 0.8, -0.3, 24, 0, 0],
  [14, 412, 140, 46, 1, 0.9, -0.3, 34, -10, 0],
  [14.7, 420, 134, 42, 1, 0.9, -0.3, 38, -20, 0],
  [16.5, 372, 186, 41, 1, 0.2, -0.4, 30, 12, 0],
  [17.2, 384, 164, 46, 1, 0.5, -0.3, 24, -16, 0],
  [18.6, 366, 158, 48, 1, 0.4, -0.2, 32, 12, -6],
  [21.4, 366, 156, 48, 1, 0.4, -0.2, 32, 16, -6],
  [22.8, 372, 184, 42, 1, 0.2, -0.4, 30, 8, 0],
  [24, 372, 188, 40, 1, 0.2, -0.4, 30, 12, 0],
], [
  [0, 'press'], [3, 'stroke'], [4.6, 'rest'], [5.8, 'pinch'], [7.2, 'pinch'], [8, 'rest'], [10.6, 'press'], [11.6, 'open'], [12.4, 'pinch'], [14.4, 'pinch'],
  [14.7, 'flick'], [15.4, 'rest'], [16.5, 'press'], [17.1, 'splay'], [18.4, 'press'], [21.4, 'press'], [22.4, 'rest'], [24, 'press'],
])
/** Tensão do fio que vai da ponta do indicador de cá à pinça de lá. */
const COY_PULL = track([[0, 0], [12.3, 0], [12.5, 1], [14.5, 1], [14.7, 0], [24, 0]], LURE_CYCLE)

/*
 * De gola aberta: a mão de lá puxa a aba cinco vezes, a cada 3 s, e ela balança com o seio; na sexta escorrega além da mão, que a
 * alcança e a aperta contra o peito. A aba gira em volta de HINGE, no ombro, e a mão segue o ponto dela que segura.
 */
const five = (keys: Pt[]) => Array.from({ length: 5 }, (_, i) => keys.map(([t, a]): Pt => [i * 3 + t, a])).flat()
const TUGS = five([[0.48, 0], [0.96, -3], [1.68, -3], [2.16, 0]])
const FLAP = track([[0, 0], ...TUGS, [15.48, 0], [15.84, -3], [16.56, -14], [17.52, -14], [17.88, -6], [18.72, 0], [24, 0]], LURE_CYCLE)
const GRASP = track([[0, 0], ...TUGS, [15.48, 0], [15.84, -3], [17.3, -3], [17.7, -9], [17.88, -6], [18.72, 0], [24, 0]], LURE_CYCLE)
const BOUNCE = track([[0, 0], ...five([[0.96, 0], [1.2, -4], [1.44, 2.6], [1.68, -1.3], [1.92, 0]]), [16.5, 0], [16.68, -6.6], [16.92, 4.6], [17.23, -2.3], [17.52, 0], [24, 0]], LURE_CYCLE)
export const flapAt = (t: number) => FLAP(t)[0] + BOUNCE(t)[0]
const HINGE: Pt = [385, 122]
const EDGE: Pt = [388, 150]
const TUGGING = far(LURE_CYCLE, [
  [0, 401, 161, 34, 1, 0.7, -0.4, 32, 8, 0],
  [15.8, 401, 161, 34, 1, 0.7, -0.4, 32, 8, 0],
  [16.8, 408, 154, 38, 1, 0.7, -0.4, 26, -16, 0],
  [17.7, 400, 161, 36, 1, 0.7, -0.4, 34, 14, 0],
  [18.8, 394, 160, 40, 1, 0.6, -0.4, 36, 16, 0],
  [21.6, 394, 159, 40, 1, 0.6, -0.4, 36, 18, 0],
  [23, 401, 161, 34, 1, 0.7, -0.4, 32, 8, 0],
  [24, 401, 161, 34, 1, 0.7, -0.4, 32, 8, 0],
], [[0, 'pinch'], [16, 'pinch'], [16.7, 'splay'], [17.4, 'open'], [17.7, 'pinch'], [18.6, 'clutch'], [21.6, 'press'], [22.8, 'pinch'], [24, 'pinch']])
const tugging = (t: number): Pose => {
  const pose = read('far', TUGGING, t)
  const a = GRASP(t)[0] + BOUNCE(t)[0]
  const [x, y] = [EDGE[0] - HINGE[0], EDGE[1] - HINGE[1]]
  const [px, py, pz] = pose.wrist
  return { ...pose, wrist: [px + x * cos(a) - y * sin(a) - x, py + x * sin(a) + y * cos(a) - y, pz] }
}

/** Revelada (até a metade da vida): chama com os fios, tece a cama de gato com os dedos e mostra a aranhinha na palma. */
const PROUD_NEAR = near(16, [
  [0, 260, 150, 26, -0.2, 1, -0.4, -48, -6, 0],
  [1.4, 257, 134, 30, -0.2, 1, -0.4, -40, -24, 0],
  [2, 254, 140, 32, -0.2, 1, -0.4, -52, 36, 0],
  [2.6, 257, 134, 30, -0.2, 1, -0.4, -40, -24, 0],
  [3.2, 254, 140, 32, -0.2, 1, -0.4, -52, 36, 0],
  [5, 270, 132, 26, -0.2, 1, -0.3, -14, 16, 0],
  [6.2, 275, 128, 28, -0.2, 1, -0.3, -8, 28, 4],
  [7.4, 268, 132, 26, -0.2, 1, -0.3, -20, 12, -4],
  [8.6, 274, 129, 28, -0.2, 1, -0.3, -10, 26, 4],
  [10.4, 264, 134, 28, -0.2, 1, -0.3, -16, 6, 0],
  [12.4, 256, 144, 34, -0.2, 1, -0.4, 84, -14, 0],
  [14, 254, 140, 36, -0.2, 1, -0.4, 88, -22, 0],
  [16, 260, 150, 26, -0.2, 1, -0.4, -48, -6, 0],
], [
  [0, 'rest'], [1.3, 'call'], [1.9, 'fold'], [2.5, 'call'], [3.1, 'fold'], [4.4, 'rest'], [5.4, 'twirl'], [6.4, 'fan'], [7.2, 'twirl'], [8, 'rest'], [8.8, 'pinch'],
  [10.4, 'pinch'], [11.2, 'rest'], [12.4, 'open'], [14, 'plead'], [15, 'rest'], [16, 'rest'],
])
/** A de lá pousa no quadril, abre-se em garra e puxa o fio da outra. */
const PROUD_FAR = far(16, [
  [0, 401, 190, 20, 1, 0.1, -0.5, 31, 26, 0],
  [2.4, 401, 189, 20, 1, 0.1, -0.5, 31, 28, 0],
  [4, 438, 132, 24, 0.7, 1, -0.3, 24, -18, 0],
  [5, 434, 138, 28, 0.7, 1, -0.3, 30, 22, 0],
  [6, 438, 130, 26, 0.7, 1, -0.3, 22, -22, 0],
  [7.6, 398, 154, 48, 1, 0.8, -0.3, 34, 0, 0],
  [8.9, 376, 146, 48, 1, 0.8, -0.3, 24, 0, 0],
  [11.4, 420, 128, 44, 0.9, 0.9, -0.3, 40, -14, 0],
  [12, 430, 122, 36, 0.8, 1, -0.3, 40, -26, 0],
  [14.4, 401, 188, 20, 1, 0.1, -0.5, 31, 24, 0],
  [16, 401, 190, 20, 1, 0.1, -0.5, 31, 26, 0],
], [
  [0, 'press'], [2.4, 'press'], [3.8, 'splay'], [4.8, 'claw'], [5.8, 'splay'], [7, 'rest'], [8.2, 'open'], [8.9, 'pinch'], [11.6, 'pinch'], [12, 'flick'], [13, 'rest'], [14.6, 'press'], [16, 'press'],
])
const PROUD_PULL = track([[0, 0], [8.8, 0], [9, 1], [11.8, 1], [12, 0], [16, 0]], 16)

/** Ferida (de 50% a 25%): as duas mãos em garra, a de cá retesando os fios como quem os vai arrebentar. */
const FURY_NEAR = near(9, [
  [0, 262, 142, 28, -0.2, 1, -0.4, -60, 6, 0],
  [1.2, 256, 122, 36, -0.2, 1, -0.4, -44, -28, 0],
  [1.7, 262, 148, 38, -0.2, 1, -0.4, -66, 30, 0],
  [3, 252, 148, 30, -0.2, 1, -0.4, -40, -4, 6],
  [4.6, 280, 112, 30, -0.4, 1, -0.2, -20, 20, 0],
  [6, 282, 108, 32, -0.4, 1, -0.2, -14, 32, 0],
  [6.4, 252, 146, 40, -0.3, 1, -0.4, -46, 28, 0],
  [7.4, 252, 154, 32, -0.2, 1, -0.4, -56, 12, 0],
  [9, 262, 142, 28, -0.2, 1, -0.4, -60, 6, 0],
], [[0, 'claw'], [1.1, 'splay'], [1.6, 'claw'], [3, 'open'], [4.4, 'whet'], [5.2, 'claw'], [6, 'whet'], [6.3, 'splay'], [7.2, 'hold'], [8.2, 'splay'], [9, 'claw']])
const FURY_FAR = far(8, [
  [0, 432, 132, 24, 0.8, 0.9, -0.3, 20, -10, 0],
  [1.8, 442, 112, 28, 0.7, 1, -0.3, 12, -26, 0],
  [2.5, 428, 128, 28, 0.7, 1, -0.3, 18, 22, 0],
  [4.6, 384, 172, 46, 1, 0.3, -0.3, 34, 10, -6],
  [5.8, 384, 174, 46, 1, 0.3, -0.3, 34, 14, -6],
  [8, 432, 132, 24, 0.8, 0.9, -0.3, 20, -10, 0],
], [[0, 'claw'], [1.7, 'splay'], [2.4, 'claw'], [3.6, 'rest'], [4.6, 'clutch'], [5.8, 'clutch'], [7, 'splay'], [8, 'claw']])

/** No fim das forças: a mão de cá pende, tenta chamar uma vez e cai; a de lá segura o flanco. */
const SPENT_NEAR = near(12, [
  [0, 284, 192, 20, -0.7, 0.8, -0.3, -20, 34, 0],
  [4.6, 285, 194, 20, -0.7, 0.8, -0.3, -22, 38, 0],
  [6.6, 264, 156, 32, -0.3, 1, -0.4, -30, -8, 0],
  [7.6, 263, 160, 32, -0.3, 1, -0.4, -40, 20, 0],
  [9.4, 284, 194, 20, -0.7, 0.8, -0.3, -20, 40, 0],
  [12, 284, 192, 20, -0.7, 0.8, -0.3, -20, 34, 0],
], [[0, 'limp'], [4.6, 'limp'], [6.4, 'plead'], [7.6, 'fold'], [8.8, 'limp'], [12, 'limp']])
const SPENT_FAR = far(7, [
  [0, 386, 184, 42, 1, 0, -0.2, 36, 8, -8],
  [3.4, 387, 187, 42, 1, 0, -0.2, 32, 14, -8],
  [4, 385, 182, 42, 1, 0, -0.2, 38, 4, -8],
  [7, 386, 184, 42, 1, 0, -0.2, 36, 8, -8],
], [[0, 'clutch'], [3.2, 'press'], [4, 'clutch'], [7, 'clutch']])

/*
 * Derrotada, o tronco tomba para a frente e os braços caem com o peso deles: aqui já no prumo do mundo, em volta do ombro (o rig desfaz o
 * giro do tronco). O de cá se estende no chão à frente da cabeça; o de lá passa por cima do corpo e larga a mão na terra.
 */
const FALLEN: Record<Side, Clip> = {
  near: near(1, [[0, 254, 146, 10, -0.1, 0.7, 0.4, -56, 10, 0], [1, 254, 146, 10, -0.1, 0.7, 0.4, -56, 10, 0]], [[0, 'limp'], [1, 'limp']]),
  far: far(1, [[0, 404, 200, 26, -1, 0, 0.5, 20, -52, 0], [1, 404, 200, 26, -1, 0, 0.5, 20, -52, 0]], [[0, 'limp'], [1, 'limp']]),
}
const IDLE: Record<Side, Clip[]> = { near: [PROUD_NEAR, PROUD_NEAR, FURY_NEAR, SPENT_NEAR, FALLEN.near], far: [PROUD_FAR, PROUD_FAR, FURY_FAR, SPENT_FAR, FALLEN.far] }

const flung = (t: number) => plateau(t, 0, 0.24, 1.05, 1.6)
/** Ataque: a mão recua junto do rosto e se atira aberta; em CAST segundos a ponta dos dedos está em (226, 144), de onde sai a rede. */
const CASTING: Beat = {
  near: near(1.6, [
    [0, 284, 134, 24, -0.3, 1, -0.3, -30, -10, 0],
    [0.16, 296, 120, 20, -0.5, 1, -0.2, -20, -34, 0],
    [0.34, 252, 147, 26, -0.2, 1, -0.4, -48, -6, 0],
    [0.7, 252, 149, 26, -0.2, 1, -0.4, -52, 4, 0],
    [1, 262, 142, 28, -0.2, 1, -0.4, -40, 16, 0],
    [1.6, 260, 146, 28, -0.2, 1, -0.4, -44, 0, 0],
  ], [[0, 'fold'], [0.16, 'hold'], [0.32, 'splay'], [0.7, 'open'], [1, 'hold'], [1.6, 'rest']], false),
  far: far(1.6, [
    [0, 424, 144, 24, 0.9, 0.7, -0.3, 34, -10, 0],
    [0.26, 438, 112, 8, 0.9, 0.7, -0.3, 40, -30, 0],
    [0.5, 430, 124, 34, 0.8, 0.9, -0.2, 18, 12, 0],
    [1, 430, 130, 32, 0.8, 0.9, -0.2, 24, 0, 0],
    [1.6, 424, 146, 26, 0.9, 0.8, -0.3, 34, 0, 0],
  ], [[0, 'claw'], [0.26, 'splay'], [0.5, 'claw'], [1, 'claw'], [1.6, 'rest']], false),
  weight: flung,
}
/** O laço: baixa a mão aos fios do chão e os puxa num tranco, na hora em que ele se fecha. */
const SNARING: Beat = {
  ...CASTING,
  near: near(1.6, [
    [0, 272, 144, 26, -0.3, 1, -0.3, -40, 0, 0],
    [0.24, 262, 184, 30, -0.4, 0.9, -0.4, -60, 24, 0],
    [0.44, 260, 188, 30, -0.4, 0.9, -0.4, -60, 30, 0],
    [0.68, 276, 128, 34, -0.3, 1, -0.3, -20, 24, 0],
    [1.05, 278, 126, 34, -0.3, 1, -0.3, -18, 28, 0],
    [1.6, 262, 146, 28, -0.2, 1, -0.4, -44, 0, 0],
  ], [[0, 'open'], [0.24, 'splay'], [0.42, 'pinch'], [0.66, 'wring'], [1.05, 'wring'], [1.6, 'rest']], false),
}
/** Golpe: as mãos se abrem no susto e cobrem o peito e o flanco. */
const HIT: Beat = {
  near: near(1.7, [
    [0, 280, 142, 28, -0.4, 1, -0.3, -30, 0, 0],
    [0.34, 272, 118, 30, -0.4, 1, -0.3, -24, -34, 0],
    [0.8, 318, 148, 50, -1, 0.6, -0.1, 34, 12, -6],
    [1.15, 318, 150, 50, -1, 0.6, -0.1, 32, 8, -6],
    [1.7, 284, 148, 30, -0.4, 1, -0.3, -20, 0, 0],
  ], [[0, 'rest'], [0.32, 'splay'], [0.48, 'spasm'], [0.8, 'press'], [1.15, 'clutch'], [1.7, 'rest']], false),
  far: far(1.7, [
    [0, 416, 150, 22, 1, 0.5, -0.4, 33, 0, 0],
    [0.36, 440, 122, 26, 0.8, 0.8, -0.3, 34, -34, 0],
    [0.84, 386, 170, 46, 1, 0.4, -0.3, 32, 12, -6],
    [1.2, 386, 172, 46, 1, 0.4, -0.3, 32, 8, -6],
    [1.7, 398, 178, 36, 1, 0.3, -0.3, 30, 6, 0],
  ], [[0, 'rest'], [0.32, 'splay'], [0.5, 'spasm'], [0.86, 'press'], [1.2, 'clutch'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0.02, 0.38, 1.1, 1.7),
}
/** Curada pelo erro do aluno: ergue as mãos e a seda sobe com elas. */
const BETTER: Beat = {
  near: near(1.9, [[0, 272, 158, 28, -0.3, 1, -0.3, 60, 0, 0], [0.8, 262, 116, 26, -0.3, 1, -0.3, 40, -22, 0], [1.9, 260, 146, 26, -0.2, 1, -0.4, -30, 0, 0]], [[0, 'cup'], [0.8, 'fan'], [1.9, 'rest']], false),
  far: far(1.9, [[0, 420, 166, 24, 0.9, 0.6, -0.4, 80, 0, 0], [0.8, 442, 116, 30, 0.7, 1, -0.3, 86, -24, 0], [1.9, 428, 146, 26, 0.8, 1, -0.3, 60, 0, 0]], [[0, 'cup'], [0.8, 'fan'], [1.9, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.4, 1.2, 1.9),
}
/** Revelação: encolhe-se enquanto o corpo de aranha a ergue e se abre em garra com a teia. */
const REVEAL: Beat = {
  near: near(2.8, [
    [0, 306, 170, 40, -0.7, 0.9, -0.2, 30, 10, 0],
    [0.7, 314, 164, 46, -0.8, 0.9, -0.2, 34, 16, 0],
    [1.4, 262, 108, 26, -0.4, 1, -0.3, -20, -34, 0],
    [2.1, 256, 124, 32, -0.2, 1, -0.4, -44, 10, 0],
    [2.8, 260, 148, 26, -0.2, 1, -0.4, -48, 0, 0],
  ], [[0, 'fold'], [0.7, 'clutch'], [1.3, 'splay'], [1.8, 'claw'], [2.8, 'rest']], false),
  far: far(2.8, [
    [0, 382, 178, 42, 1, 0.4, -0.3, 30, 0, 0],
    [0.7, 378, 170, 46, 1, 0.5, -0.3, 34, 10, 0],
    [1.4, 450, 106, 22, 0.8, 0.9, -0.3, 40, -34, 0],
    [2.1, 446, 122, 26, 0.7, 1, -0.3, 30, 10, 0],
    [2.8, 424, 154, 26, 0.8, 0.9, -0.3, 34, 0, 0],
  ], [[0, 'fold'], [0.7, 'clutch'], [1.3, 'splay'], [1.8, 'claw'], [2.8, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.35, 2.2, 2.8),
}
const beatsOf = ({ move }: Act): Beats => ({ reveal: REVEAL, better: BETTER, worse: HIT, hit: HIT, attack: move === 2 ? SNARING : CASTING })

const idle = (side: Side, { s, lure, bare }: Stage, act: Act, t: number): Pose => {
  if (!lure) return read(side, IDLE[side][s], t)
  const at = act.loop(t)
  if (side === 'far' && bare) return tugging(at)
  return read(side, side === 'near' ? COY_NEAR : COY_FAR, at)
}
/** Pose de um braço no instante t. */
export const gestureOf = (side: Side, act: Act, t: number) => layered(side, act, t, (stage) => idle(side, stage, act, t), beatsOf(act))
/** Tensão do fio puxado de uma mão à outra; ataque e golpe o arrebentam. */
export const pullOf = (act: Act, t: number) => ramp(t - Math.max(act.marks.attack, act.marks.hit), 1.7, 2.3)
  * passing(act, t, ({ s, lure, bare }) => (lure ? (bare ? 0 : COY_PULL(act.loop(t))[0]) : s < 2 ? PROUD_PULL(t)[0] : 0))
/** Quanto o corpo já tombou: parado no primeiro quarto e depois acelerando até o chão, em 1,2 s. */
export const fallenOf = ({ s, marks }: Act, t: number) => (s === 4 ? clamp((t - marks.dead - 0.3) / 0.9) ** 1.9 : 0)
/** Tremor: esforço na fúria e fraqueza no fim. */
export const trembling = ({ s, lure }: Stage) => (lure ? 0 : [0, 0.2, 0.8, 1.8, 0][s])
