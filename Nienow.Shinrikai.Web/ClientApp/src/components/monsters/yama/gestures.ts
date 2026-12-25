import { STILL } from '../../battle/art'
import { caressAt, CARESSING, type Hold } from '../nure/bath'
import { at, chain, clip, type ArmKey, type Clip, type Side } from '../body/clips'
import { clamp, lerp, plateau, ramp, track } from '../body/kin'
import { between, blend, reacting, read, resting, type Band, type Beat, type Fight, type Pose } from '../body/pose'

/*
 * Coreografia da yamahime, no espaço do tronco comum, com as trilhas de braço de body/clips.ts (ArmKey). Ela
 * está sentada na pedra: a mão de cá descansa na coxa e a de lá se apoia na rocha, ao lado do quadril. A isca são dois
 * ciclos de 18 s que se revezam. No primeiro ela penteia a mecha da frente com o pente de buxo, cantando de olhos
 * fechados, enrola a de lá no dedo e a joga para trás, e prende o pente no cabelo. No segundo ela nota o aluno, sorri, ri
 * por trás da mão, chama duas vezes, oferece a mão, pede segredo com uma piscadela e tira o pente do cabelo. Sem censura,
 * no fim do segundo ciclo a mão de lá sobe da pedra e acaricia o seio (o mesmo trajeto da Nure-onna, em nure/bath.ts).
 */
export type Act = Fight<Band & { caress: boolean }>

const LAP = 18
/**
 * Mão de cá pousada na coxa. A de lá espalmada no alto da pedra, ao lado do quadril: o alvo passa do alcance, então o braço
 * fica esticado, e o pulso dobra para trás, com os dedos para a frente e para fora, descendo como o plano da pedra visto de cima.
 */
const THIGH: ArmKey = [0, 334, 214, 22, -0.7, 0.5, -0.4, 30, 8, 0]
const ROCK: ArmKey = [0, 413, 226, 0, 1, 0.1, -0.5, 20, -60, 0]
/** O pente encostado na raiz da mecha, ao lado do rosto, e o fim de cada passada, mais embaixo a cada vez. */
const ROOT: ArmKey = [0, 308, 109, 28, -0.8, 0.8, -0.1, 52, 32, 8]
const OUT = (time: number, y: number): ArmKey => [time, 300, y, 46, -0.9, 0.6, -0.1, 70, 10, 0]
/** No alto da cabeça, do lado de cá, onde o pente entra no cabelo e de onde sai: o dorso para o aluno e o pente entre a palma e a cabeça. */
const TEMPLE: ArmKey = [0, 329.5, 63.4, 30, -1, 0.4, 0.1, 100, 10, 0]

/*
 * Pente, mão de cá: sobe com o pente, dá três passadas pela mecha, cada uma mais longa, solta a ponta com um piparote,
 * olha o pente e o prende no alto da cabeça; depois alisa a mecha com a palma e volta à coxa.
 */
const KUSHI_NEAR = clip(LAP, [
  at(0, THIGH),
  [1.2, 312, 194, 30, -0.7, 0.6, -0.4, 40, 4, 0],
  at(2.6, ROOT),
  [3.2, 309, 107, 26, -0.8, 0.8, -0.1, 58, 40, 6],
  [4.8, 304, 150, 30, -0.9, 0.4, -0.2, 80, 24, -8],
  OUT(5.4, 128),
  [5.9, 308, 111, 30, -0.8, 0.8, -0.1, 58, 38, 6],
  [7.4, 302, 158, 31, -0.9, 0.3, -0.3, 82, 22, -10],
  OUT(7.9, 132),
  [8.4, 307, 113, 30, -0.8, 0.8, -0.1, 58, 38, 6],
  [10.2, 294, 184, 32, -0.8, 0.3, -0.4, 60, 20, -12],
  [10.6, 288, 180, 36, -0.8, 0.4, -0.4, 30, -10, 0],
  [11.4, 316, 150, 40, -0.8, 0.8, -0.2, 70, 30, 0],
  [12.2, 318, 140, 40, -0.8, 0.8, -0.2, 74, 26, 0],
  at(13.2, TEMPLE),
  [13.8, 331, 61.4, 28, -1, 0.4, 0.1, 98, 14, 0],
  [14.2, 315, 73, 30, -1, 0.4, 0, 80, 0, 0],
  [15, 314, 120, 30, -0.8, 0.8, -0.1, 80, 20, 0],
  [16.4, 312, 176, 30, -0.8, 0.4, -0.3, 50, 10, 0],
  at(LAP, THIGH),
], [
  [0, 'pinch'], [2.6, 'pinch'], [10.4, 'pinch'], [10.6, 'flick'], [11, 'pinch'], [13.8, 'pinch'], [14.2, 'open'], [14.8, 'stroke'],
  [16, 'stroke'], [16.8, 'rest'], [LAP, 'press'],
])

/** Enrola a ponta da mecha de lá no indicador, em duas voltas. */
const TWIRL: ArmKey[] = Array.from({ length: 9 }, (_, i): ArmKey => {
  const a = (i / 4) * 2 * Math.PI
  return [12.7 + i * 0.3, 428 + 3.2 * Math.cos(a), 138 + 2.8 * Math.sin(a), 28 + 2 * Math.sin(a), 0.8, 1, -0.2, 88 + 10 * Math.sin(a), 24 + 10 * Math.cos(a), 5 * Math.sin(a)]
})
/*
 * Pente, mão de lá: tamborila na pedra, sobe e segura o alto da cabeça enquanto a de cá penteia, passa os dedos atrás da
 * orelha, desce pela mecha de lá, enrola a ponta no dedo e a joga para trás do ombro.
 */
const KUSHI_FAR = clip(LAP, [
  at(0, ROCK),
  at(2.4, ROCK),
  [3.4, 395, 79, 2, 1, 0.2, -0.5, 96, -26, 0],
  [6.2, 394, 78, 1, 1, 0.2, -0.5, 92, -22, 0],
  [9.6, 395, 80, 2, 1, 0.2, -0.5, 98, -26, 0],
  [10, 403, 96, 18, 1, 0.3, -0.3, 74, 26, 0],
  [10.5, 414, 106, 24, 0.9, 0.9, -0.1, 92, 22, 0],
  [11.3, 420, 114, 26, 0.7, 1, -0.1, 97, 30, 4],
  [12.4, 427, 134, 28, 0.8, 1, -0.2, 94, 34, -4],
  ...TWIRL,
  [15.4, 440, 128, 30, 0.7, 1, -0.2, 70, 10, 0],
  [15.7, 446, 116, 26, 0.7, 1, -0.2, 54, -24, 0],
  [16.6, 420, 170, 20, 1, 0.4, -0.4, 30, 10, 0],
  at(LAP, ROCK),
], [
  [0, 'press'], [2.4, 'press'], [3.3, 'comb'], [9.6, 'comb'], [10, 'touch'], [10.5, 'comb'], [11.3, 'pinch'], [12.5, 'pinch'], [12.7, 'twirl'],
  [15.2, 'twirl'], [15.5, 'pinch'], [15.7, 'flick'], [16.6, 'rest'], [17.6, 'press'], [LAP, 'press'],
])

/** Chamado à japonesa, de palma para baixo, os dedos caindo e subindo; e a palma para cima, oferecendo. */
const beckon = (from: number): ArmKey[] => [
  [from, 268, 109, 35, -0.4, 1, -0.3, -60, -20, 0],
  [from + 0.5, 266, 114, 38, -0.4, 1, -0.3, -66, 34, 0],
  [from + 1, 267, 107, 35, -0.4, 1, -0.3, -58, -22, 0],
  [from + 1.5, 265, 112, 38, -0.4, 1, -0.3, -64, 36, 0],
  [from + 2, 267, 111, 35, -0.4, 1, -0.3, -63, -10, 0],
]
const BECKON: [number, 'call' | 'fold'][] = [[0, 'call'], [0.5, 'fold'], [1, 'call'], [1.5, 'fold'], [2, 'call']]
const beckoning = (from: number) => BECKON.map(([time, grip]): [number, 'call' | 'fold'] => [from + time, grip])
/** A mão na boca, rindo: os dedos juntos cobrem os lábios e a mão treme com o riso. */
const giggle = (from: number, to: number): ArmKey[] => Array.from({ length: Math.round((to - from) / 0.6) + 1 }, (_, i): ArmKey => {
  const time = Math.min(to, from + i * 0.6)
  return [time, 330.4 + (i % 2), 109.4 + 1.6 * (i % 2), 44, -0.9, 0.9, -0.1, 40, 8 + 4 * (i % 2), 2]
})

/*
 * Sorriso, mão de cá: repara no aluno com os dedos no queixo, ri por trás da mão, chama duas vezes, estende a palma para ele,
 * leva o indicador aos lábios e, no fim, busca o pente no cabelo.
 */
const EMI_NEAR = clip(LAP, [
  at(0, THIGH),
  at(1.4, THIGH),
  [2.4, 331, 119.4, 40, -0.9, 0.8, -0.1, 30, 10, 0],
  [3.4, 332, 118.4, 40, -0.9, 0.8, -0.1, 34, 14, 0],
  ...giggle(4, 6.4),
  [6.9, 300, 150, 40, -0.6, 0.9, -0.3, 10, 0, 0],
  ...beckon(7.4),
  [10.2, 257, 140, 48, -0.4, 1, -0.4, 97, -16, 0],
  [10.9, 263, 147, 45, -0.4, 1, -0.4, 94, 4, 0],
  [11.5, 256, 139, 48, -0.4, 1, -0.4, 98, -18, 0],
  [12.4, 325.2, 115.1, 42, -0.9, 0.9, -0.1, 38, 4, 2],
  [13.6, 325.2, 114.1, 42, -0.9, 0.9, -0.1, 42, 8, 4],
  at(14.6, THIGH),
  at(15.6, THIGH),
  at(16.4, TEMPLE),
  [17, 317, 73, 30, -1, 0.4, 0, 76, 14, 0],
  [17.45, 306, 110, 32, -0.8, 0.7, -0.2, 70, 18, 0],
  at(LAP, THIGH),
], [
  [0, 'press'], [1.4, 'press'], [2.3, 'touch'], [3.5, 'touch'], [3.9, 'stroke'], [6.4, 'stroke'], [6.9, 'open'], ...beckoning(7.4),
  [10.1, 'open'], [10.9, 'plead'], [11.5, 'open'], [12.2, 'point'], [13.8, 'point'], [14.4, 'press'], [15.6, 'press'], [16.2, 'open'],
  [16.6, 'pinch'], [LAP, 'pinch'],
])

/*
 * Sorriso, mão de lá: tamborila na pedra enquanto ela ri, junta-se à de cá para oferecer as duas palmas, ajeita a mecha
 * atrás da orelha e encosta as costas dos dedos no queixo. Sem censura, a carícia toma o lugar dos dois últimos gestos.
 */
const EMI_FAR = clip(LAP, [
  at(0, ROCK),
  at(9.6, ROCK),
  [10.2, 444, 147, 33, 0.7, 1, -0.3, 92, -16, 0],
  [10.9, 436, 154, 28, 0.7, 1, -0.3, 84, 2, 0],
  [11.5, 446, 146, 33, 0.7, 1, -0.3, 94, -18, 0],
  [12.6, 403, 96, 18, 1, 0.3, -0.3, 74, 26, 0],
  [13.6, 401, 92, 16, 1, 0.3, -0.3, 72, 24, 0],
  [14.4, 388, 119, 36, 1, 0.7, 0, 95, 18, 6],
  [15.9, 387, 118, 36, 1, 0.7, 0, 95, 24, 2],
  [16.8, 420, 170, 20, 1, 0.4, -0.4, 30, 10, 0],
  at(LAP, ROCK),
], [
  [0, 'press'], [9.6, 'press'], [10.1, 'open'], [10.9, 'plead'], [11.5, 'open'], [12.4, 'touch'], [13.6, 'touch'], [14.4, 'touch'],
  [15.9, 'touch'], [16.8, 'rest'], [17.6, 'press'], [LAP, 'press'],
])

const LURE: Record<Side, Clip> = { near: chain(KUSHI_NEAR, EMI_NEAR), far: chain(KUSHI_FAR, EMI_FAR) }
/** Ciclo da isca no instante t (0 o do pente, 1 o do sorriso) e o tempo dentro dele. */
export const lapOf = (t: number) => {
  const n = Math.floor(t / LAP)
  return { cycle: ((n % 2) + 2) % 2, u: t - n * LAP, start: n * LAP }
}

/*
 * Combate. Desperta (≤87,5%), ela rege o cabelo com a mão de cá: abre os dedos e as mechas sobem, fecha e elas agarram,
 * e ainda chama o aluno; a de lá abana a cabeleira em leque. Na gargalhada (≤75%) a mão vai à boca e depois aponta.
 */
const REST: ArmKey = [0, 288, 150, 40, -0.5, 0.9, -0.3, -30, 0, 0]
const CONDUCT_NEAR = clip(10, [
  at(0, REST),
  [1.6, 268, 118, 40, -0.4, 1, -0.3, -50, -10, 0],
  [2.6, 262, 128, 46, -0.4, 1, -0.3, -40, 30, 0],
  [3.8, 276, 140, 40, -0.4, 1, -0.3, -20, 10, 0],
  ...beckon(5),
  [8.4, 280, 146, 40, -0.5, 0.9, -0.3, -30, 0, 0],
  at(10, REST),
], [[0, 'rest'], [1.5, 'splay'], [2.5, 'claw'], [3.8, 'rest'], ...beckoning(5), [8.4, 'rest'], [10, 'rest']])
const CONDUCT_FAR = clip(11, [
  at(0, ROCK),
  at(2.4, ROCK),
  [3.6, 432, 112, 26, 0.7, 1, -0.3, 40, -20, 0],
  [4.8, 446, 104, 24, 0.7, 1, -0.3, 30, -26, 0],
  [6, 430, 128, 20, 0.8, 0.9, -0.3, 15, -10, 0],
  [7.6, 420, 170, 20, 1, 0.4, -0.4, 30, 10, 0],
  at(8.8, ROCK),
  at(11, ROCK),
], [[0, 'press'], [2.4, 'press'], [3.5, 'fan'], [4.7, 'splay'], [5.9, 'claw'], [7.6, 'rest'], [8.8, 'press'], [11, 'press']])
const CACKLE_NEAR = clip(8, [
  at(0, REST),
  ...giggle(1.2, 3.6),
  [4.4, 258, 124, 44, -0.4, 1, -0.3, -20, 0, 0],
  [5.4, 256, 122, 46, -0.4, 1, -0.3, -24, 4, 0],
  [6.4, 268, 109, 35, -0.4, 1, -0.3, -60, -20, 0],
  [7, 266, 114, 38, -0.4, 1, -0.3, -66, 34, 0],
  at(8, REST),
], [[0, 'rest'], [1.1, 'stroke'], [3.6, 'stroke'], [4.3, 'point'], [5.5, 'point'], [6.3, 'call'], [7, 'fold'], [8, 'rest']])
/** Riso da gargalhada, no ciclo de CACKLE_NEAR. */
const CACKLE: [number, number, number, number] = [1.1, 1.4, 3.6, 4]

/* Em fúria (≤50%) as duas mãos viram garra, como as da Nure-onna no mesmo tronco. */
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

/* No fim das forças (≤25%) ela lambe o sangue dos dedos, olha a mão vazia e a deixa cair na coxa; a de lá a sustenta na pedra. */
const LICK_NEAR = clip(10, [
  [0, 300, 176, 38, -0.8, 0.4, -0.3, 30, 10, 0],
  [1.6, 317.6, 118, 42, -0.9, 0.8, -0.1, 70, 20, 0],
  [3.6, 318.6, 119, 42, -0.9, 0.8, -0.1, 74, 22, 0],
  [4.6, 300, 150, 40, -0.6, 0.9, -0.3, 60, 0, 0],
  [6.2, 292, 152, 40, -0.6, 0.9, -0.3, 64, 10, 0],
  [7.6, 312, 200, 30, -0.7, 0.5, -0.4, 40, 10, 0],
  [10, 300, 176, 38, -0.8, 0.4, -0.3, 30, 10, 0],
], [[0, 'rest'], [1.5, 'touch'], [3.6, 'touch'], [4.6, 'open'], [6.2, 'plead'], [7.6, 'limp'], [9, 'rest'], [10, 'rest']])
const LEAN_FAR = clip(6, [at(0, ROCK), [3, 413.6, 227, 0, 1, 0.1, -0.5, 16, -56, 0], at(6, ROCK)], [[0, 'press'], [3, 'clutch'], [6, 'press']])
/** Lambida no ciclo de LICK_NEAR: a língua sai enquanto os dedos estão na boca. */
const LICK: [number, number, number, number] = [1.6, 1.9, 3.5, 3.9]

const IDLE: Record<Side, Clip[]> = {
  near: [CONDUCT_NEAR, CACKLE_NEAR, FURY_NEAR, LICK_NEAR],
  far: [CONDUCT_FAR, CONDUCT_FAR, FURY_FAR, LEAN_FAR],
}

/** Revelação: ela joga os braços para cima numa gargalhada enquanto o cabelo sai da água, e os desce em leque. */
const REVEAL: Beat = {
  near: clip(2.6, [
    at(0, THIGH),
    [0.7, 290, 76, 17, -0.8, 0.8, -0.2, -21, -10, 0],
    [1.2, 273, 79, 25, -0.7, 0.9, -0.2, -10, -34, 0],
    [1.9, 262, 119, 33, -0.2, 1, -0.4, -22, 12, 0],
    at(2.6, REST),
  ], [[0, 'press'], [0.6, 'hold'], [1.1, 'splay'], [1.6, 'splay'], [2.2, 'fan'], [2.6, 'rest']], false),
  far: clip(2.6, [
    at(0, ROCK),
    [0.8, 427, 77, 12, 1, 0.5, -0.3, 46, -8, 0],
    [1.3, 448, 83, 20, 0.9, 0.8, -0.3, 29, -34, 0],
    [2, 448, 127, 23, 0.7, 1, -0.3, 40, 8, 0],
    at(2.6, ROCK),
  ], [[0, 'press'], [0.7, 'hold'], [1.2, 'splay'], [1.7, 'splay'], [2.3, 'rest'], [2.6, 'press']], false),
  weight: (t) => plateau(t, 0, 0.3, 2.1, 2.6),
}
/** Instante da revelação em que o pente fica preso no cabelo. */
const TUCKED = 0.45
/** Revelada com o pente na mão, ela o prende no alto da cabeça antes de erguer os braços; a mão sobe por fora do rosto. */
const TUCK: Beat = {
  ...REVEAL,
  near: clip(2.6, [
    at(0, THIGH),
    [0.25, 302, 98, 30, -1, 0.4, 0.1, 90, 10, 0],
    at(TUCKED, TEMPLE),
    [0.6, 318, 74, 30, -1, 0.4, 0, 60, 0, 0],
    [1, 290, 76, 17, -0.8, 0.8, -0.2, -21, -10, 0],
    [1.4, 273, 79, 25, -0.7, 0.9, -0.2, -10, -34, 0],
    [1.9, 262, 119, 33, -0.2, 1, -0.4, -22, 12, 0],
    at(2.6, REST),
  ], [[0, 'pinch'], [TUCKED, 'pinch'], [0.6, 'open'], [0.9, 'hold'], [1.3, 'splay'], [1.6, 'splay'], [2.2, 'fan'], [2.6, 'rest']], false),
}
/** Volta à isca: as mãos descem com o cabelo, que deita de novo na água, e voltam à coxa e à pedra. */
const HIDE: Beat = {
  near: clip(2.2, [at(0, REST), [1, 270, 150, 30, -0.3, 1, -0.4, -64, -28, 0], at(2.2, THIGH)], [[0, 'open'], [1, 'fan'], [1.8, 'rest'], [2.2, 'press']], false),
  far: clip(2.2, [[0, 430, 128, 20, 0.8, 0.9, -0.3, 40, 0, 0], [1.2, 439, 147, 21, 0.7, 0.9, -0.4, 88, -26, 0], at(2.2, ROCK)], [[0, 'open'], [1, 'fan'], [1.8, 'rest'], [2.2, 'press']], false),
  weight: (t) => plateau(t, 0, 0.3, 1.7, 2.2),
}
/** Instante da volta em que a mão tira o pente do cabelo. */
const FETCHED = 0.9
/** Volta à isca quando vai precisar do pente: a mão sobe por fora do rosto, tira o pente do alto da cabeça e desce com ele. */
const FETCH: Beat = {
  ...HIDE,
  near: clip(2.2, [
    at(0, REST),
    [0.5, 302, 98, 30, -1, 0.4, 0.1, 90, 10, 0],
    at(FETCHED, TEMPLE),
    [1.3, 318, 76, 30, -1, 0.4, 0, 70, 6, 0],
    [2.2, 314, 120, 30, -0.8, 0.8, -0.1, 80, 20, 0],
  ], [[0, 'open'], [0.6, 'open'], [FETCHED, 'pinch'], [2.2, 'pinch']], false),
}
/** O ramo de sakaki bate nela (0,3 s): as mãos se erguem para proteger o rosto e o cabelo recua. */
const HIT: Beat = {
  near: clip(1.7, [
    [0, 292, 140, 26, -0.6, 0.8, -0.3, -81, 0, 0],
    [0.34, 320, 90, 50, -0.9, 0.9, 0.1, -68, -10, 0],
    [0.6, 323, 97, 48, -0.9, 0.9, 0.1, -64, 26, 0],
    at(1.7, REST),
  ], [[0, 'rest'], [0.3, 'open'], [0.5, 'spasm'], [1, 'open'], [1.7, 'rest']], false),
  far: clip(1.7, [
    [0, 416, 150, 16, 1, 0.5, -0.4, 33, 0, 0],
    [0.36, 445, 113, 14, 0.8, 0.8, -0.3, 34, -34, 0],
    [0.7, 434, 130, 14, 0.8, 0.9, -0.3, 55, 12, 0],
    at(1.7, ROCK),
  ], [[0, 'rest'], [0.36, 'splay'], [0.56, 'spasm'], [1.1, 'claw'], [1.7, 'press']], false),
  weight: (t) => plateau(t, 0.2, 0.36, 1.2, 1.7),
}
/** Na isca, um erro do aluno só a faz rir mais: a mão volta à boca. */
const TITTER: Beat = {
  near: clip(1.8, [[0, 312, 160, 34, -0.8, 0.6, -0.3, 40, 0, 0], ...giggle(0.3, 1.5), [1.8, 312, 170, 34, -0.8, 0.6, -0.3, 40, 0, 0]], [[0, 'rest'], [0.3, 'stroke'], [1.5, 'stroke'], [1.8, 'rest']], false),
  far: clip(1.8, [at(0, ROCK), at(1.8, ROCK)], [[0, 'press'], [1.8, 'press']], false),
  weight: (t) => plateau(t, 0, 0.3, 1.4, 1.8),
}
/** Bote: puxa a mão de cá junto do rosto e a atira para o aluno, e as mechas vão com ela. */
const ATTACK: Beat = {
  near: clip(1.4, [
    [0, 290, 111, 21, -0.5, 1, -0.3, -54, -20, 0],
    [0.16, 304, 100, 16, -0.7, 1, -0.2, -46, -34, 0],
    [0.34, 250, 126, 45, -0.2, 1, -0.4, -40, -10, 0],
    [0.52, 251, 141, 48, -0.2, 1, -0.4, -51, 36, 0],
    [1.4, 257, 149, 30, -0.2, 1, -0.4, -55, 8, 0],
  ], [[0, 'claw'], [0.16, 'claw'], [0.32, 'splay'], [0.52, 'claw'], [0.8, 'hold'], [1.4, 'rest']], false),
  far: clip(1.4, [
    [0, 424, 124, 10, 0.9, 0.7, -0.3, 32, -10, 0],
    [0.2, 434, 101, -7, 0.9, 0.6, -0.3, 44, -30, 0],
    [0.42, 417, 111, 35, 0.9, 0.8, -0.1, 14, 14, 0],
    [1.4, 424, 138, 18, 0.9, 0.7, -0.3, 39, 0, 0],
  ], [[0, 'claw'], [0.2, 'splay'], [0.45, 'claw'], [1.4, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.22, 0.95, 1.4),
}
/** Perde uma faixa: cruza os antebraços na frente do rosto contra a rajada de folhas. */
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
/** Curada pelo erro do aluno: ergue as palmas e as pontas do cabelo brilham do que beberam. */
const BETTER: Beat = {
  near: clip(1.8, [[0, 285, 161, 29, -0.6, 0.8, -0.4, 87, 0, 0], [0.8, 267, 119, 38, -0.4, 1, -0.3, 83, -24, 0], [1.8, 260, 141, 30, -0.2, 1, -0.4, 2, 0, 0]], [[0, 'cup'], [0.8, 'fan'], [1.8, 'open']], false),
  far: clip(1.8, [[0, 418, 164, 22, 1, 0.5, -0.4, 84, 0, 0], [0.8, 440, 122, 32, 0.7, 1, -0.3, 86, -24, 0], [1.8, 424, 150, 18, 1, 0.6, -0.4, 33, 0, 0]], [[0, 'cup'], [0.8, 'fan'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.4, 1.1, 1.8),
}

// Derrotada ela se cala: a mão de cá cai no colo, de palma para cima, e a de lá amolece na pedra.
const limp = (side: Side, key: ArmKey) => read(side, clip(1, [key, at(1, key)], [[0, 'limp'], [1, 'limp']], false), 0)
const FALLEN: Record<Side, Pose> = { near: limp('near', [0, 338, 224, 8, -0.6, 0.3, -0.6, 90, 20, 0]), far: limp('far', [0, 413, 226, 0, 1, 0.1, -0.5, 20, -50, 0]) }
/** Quanto ela já se calou: a cabeça pende e as mãos caem devagar, em 2,4 s. */
export const fallenAt = ({ s, marks }: Act, t: number) => (s === 4 ? clamp((t - marks.dead - 0.3) / 2.4) ** 1.4 : 0)

const band = (s: number) => Math.min(3, s)
const idleOf = (side: Side, { s, lure }: Band, t: number) => read(side, lure ? LURE[side] : IDLE[side][band(s)], t)
/** Segundos para passar de uma faixa a outra. */
const OVER = 0.55

/** Carícia da isca sem censura, no ciclo do sorriso: quanto a mão de lá alcança o seio e quanto aperta. */
export const caressOf = (act: Act, t: number) => (act.lure && act.caress && lapOf(t).cycle === 1 ? caressAt(t) : { reach: 0, press: 0 })

/** Pose de um braço no instante t: o gesto da faixa e, por cima, os que estiverem correndo. */
export function gestureOf(side: Side, act: Act, t: number): Pose {
  const { s, lure, marks } = act
  const rest = resting(side, act, t, OVER, (band) => idleOf(side, band, t))
  const reach = side === 'far' ? caressOf(act, t).reach : 0
  const pose = reacting(side, reach > 0 ? blend(side, rest, read(side, CARESSING.far, t), reach) : rest, t, [
    [lureComb(marks.hide, marks.reveal) > 0 ? TUCK : REVEAL, marks.reveal, !lure], [fetches(marks.hide) ? FETCH : HIDE, marks.hide, lure], [WORSE, marks.worse, !lure], [BETTER, marks.better, !lure],
    [HIT, marks.hit, s < 4], [lure ? TITTER : ATTACK, marks.attack, s < 4],
  ])
  return s === 4 ? blend(side, pose, FALLEN[side], fallenAt(act, t)) : pose
}

/** Tremor: nenhum na isca, de fúria a 50% e de fraqueza no fim. */
export const trembling = ({ s, lure }: Act) => (lure ? 0 : [0.3, 0.3, 0.9, 1.8, 0][s])
/** Dedos tamborilando na pedra: enquanto ela ri na isca, e de impaciência quando o cabelo ainda caça. */
export const drumming = (act: Act, t: number) => {
  const { cycle, u } = lapOf(t)
  return act.lure ? (cycle === 1 ? plateau(u, 3.6, 4, 7, 7.6) : plateau(u, 0.4, 0.8, 2, 2.3)) : act.s === 0 ? plateau(t % 11, 0.4, 0.8, 2, 2.3) : 0
}

/** Quanto ela ri agora (0 a 1): por trás da mão na isca, na revelação, na gargalhada da faixa e no bote. */
export function laughOf({ s, lure, marks }: Act, t: number) {
  const { cycle, u } = lapOf(t)
  const attack = t - marks.attack
  const idle = lure ? (cycle === 1 ? plateau(u, 3.9, 4.2, 6.2, 6.7) : 0) : s === 1 ? plateau(t % 8, ...CACKLE) : 0
  const burst = s < 4 ? plateau(attack, 0.05, 0.25, lure ? 1.4 : 1, lure ? 1.8 : 1.4) : 0
  return Math.max(idle, burst, lure ? 0 : plateau(t - marks.reveal, 0.3, 0.7, 2.2, 2.8))
}
/** A língua que lambe os dedos, na última faixa. */
export const lickOf = ({ s, lure }: Act, t: number) => (!lure && s === 3 ? plateau(t % 10, ...LICK) : 0)

/** Rostos por cima do calmo da isca, na ordem das camadas de yama/Head.tsx, de baixo para cima. */
const LOOKS_UP = ['sing', 'sultry', 'laugh', 'wink', 'bite'] as const
type Look = (typeof LOOKS_UP)[number]
/** Sequência de rostos de cada ciclo, [início, rosto]; null é o calmo. Sem carícia, a piscadela volta ao olhar insinuante. */
const lureLooks = (caress: boolean): [number, Look | null][][] => [
  [[0, null], [2.9, 'sing'], [10.1, null], [15.9, 'sultry'], [17.7, null]],
  [[0, null], [1.9, 'sultry'], [3.95, 'laugh'], [6.6, null], [7.1, 'sultry'], [12.25, 'wink'], [13.55, caress ? 'bite' : 'sultry'], [16.4, null]],
]
/** Uma troca de rosto dura dois ou três quadros. */
const SNAP = 0.08
/**
 * Rostos da isca: cantando de olhos fechados, insinuante, rindo, com uma piscadela e mordendo o lábio, mais a piscada. A troca
 * passa direto de um rosto inteiro ao outro, com o de baixo opaco sob o de cima: esmaecer devagar, ou passando pelo calmo,
 * deixava os olhos de um aparecendo sob os do outro.
 */
export function lureFaceOf(act: Act, t: number) {
  const { cycle, u } = lapOf(t)
  const looks = lureLooks(act.caress)[cycle]
  let i = looks.length - 1
  while (looks[i][0] > u) i--
  const [start, now] = looks[i]
  const was = looks[i - 1]?.[1] ?? null
  const k = ramp(u, start, start + SNAP)
  const over = (a: Look, b: Look | null) => b === null || LOOKS_UP.indexOf(a) > LOOKS_UP.indexOf(b)
  const face: Record<Look | 'blink', number> = { sing: 0, sultry: 0, laugh: 0, wink: 0, bite: 0, blink: 0 }
  if (was) face[was] = over(was, now) ? 1 - k : 1
  if (now) face[now] = over(now, was) ? k : 1
  const w = (a: number) => plateau(u, a, a + 0.05, a + 0.1, a + 0.2)
  face.blink = cycle === 0 ? Math.max(w(1.1), w(12.9)) : Math.max(w(0.6), w(6.75), w(16.9))
  return face
}

// Cabeça: na isca ela baixa o rosto para a mecha que penteia, inclina para receber o pente e se ergue para o aluno; no
// sorriso joga a cabeça para trás no riso.
const LURE_HEAD = [
  track([[0, -2], [2.6, -5], [4.8, -6], [7.4, -6], [10.2, -7], [11.4, -3], [12.8, -6], [14.2, -2], [16, 1], [18, -2]]),
  track([[0, -2], [1.6, -1], [2.4, 2], [3.6, 3], [4.2, 6], [5, 8], [5.8, 6], [6.4, 7], [7.2, 2], [9.6, 1], [10.4, -1], [12, -3], [12.4, 0], [14, -1], [15.6, 1], [16.4, -3], [18, -2]]),
]
const LOOKS = [
  track([[0, 0], [3, -1.6], [4.8, 1.2], [7.4, -2.2], [10, 1.4], [13, 0]], 13),
  track([[0, 0], [1.2, 4], [2.4, 7], [3.6, 5], [4.4, -2], [6, 0], [8, 0]], 8),
  track([[0, 0], [1.4, 2.4], [4.4, 3], [6.1, -3.6], [9, 0]], 9),
  track([[0, -4], [1.6, -1], [3.6, -2], [4.6, -6], [7.6, -9], [10, -4]], 10),
]
export function headOf(act: Act, t: number) {
  const { marks } = act
  const look = (stage: Band) => {
    if (stage.lure) {
      const { cycle, u } = lapOf(t)
      return LURE_HEAD[cycle](u)[0]
    }
    return LOOKS[band(stage.s)](t)[0]
  }
  const hit = t - marks.hit - 0.32
  const attack = t - marks.attack
  return lerp(between(act, t, OVER, look), -6, fallenAt(act, t))
    + (hit > 0 && hit < 2 ? 9 * Math.exp(-3 * hit) * Math.cos(hit * 9) : 0)
    + (attack > 0 && attack < 1.4 ? 7 * plateau(attack, 0.05, 0.25, 0.9, 1.4) : 0)
}

/** A mão segura a mecha de from a to (0 na raiz, 1 na ponta) durante a janela, deslizando em slide. */
type Grab = { when: [number, number, number, number]; from: number; to: number; slide: [number, number]; force: number }
const GRABS: Record<Side, Grab[]>[] = [
  {
    near: [
      { when: [3, 3.4, 4.8, 5.2], from: 0.18, to: 0.56, slide: [3.4, 4.8], force: 0.65 },
      { when: [5.9, 6.1, 7.4, 7.8], from: 0.2, to: 0.62, slide: [6.1, 7.4], force: 0.65 },
      { when: [8.3, 8.5, 10.2, 10.6], from: 0.24, to: 0.96, slide: [8.5, 10.2], force: 0.75 },
    ],
    far: [{ when: [10.4, 10.9, 15.4, 15.7], from: 0.3, to: 0.84, slide: [10.6, 12.6], force: 0.9 }],
  },
  { near: [], far: [{ when: [12.6, 13, 14, 14.3], from: 0.22, to: 0.26, slide: [12.6, 14], force: 0.6 }] },
]
const RELEASES: Record<Side, number[]>[] = [{ near: [5.2, 7.8, 10.6], far: [15.7] }, { near: [], far: [14.3] }]
/** Quem segura cada mecha agora; só na isca, e a mão da carícia não mexe no cabelo. */
export function holdOf(side: Side, act: Act, t: number): Hold {
  const { cycle, u } = lapOf(t)
  if (!act.lure || (side === 'far' && cycle === 1 && act.caress)) return { along: 0.5, force: 0 }
  const grab = GRABS[cycle][side].find(({ when }) => u > when[0] && u < when[3])
  return grab ? { along: lerp(grab.from, grab.to, ramp(u, ...grab.slide)), force: grab.force * plateau(u, ...grab.when) } : { along: 0.5, force: 0 }
}
/** Há quanto tempo cada mão soltou a mecha, contando as do ciclo anterior, que ainda balançam. */
export function releasedOf(side: Side, act: Act, t: number) {
  if (!act.lure) return []
  const { cycle, u } = lapOf(t)
  const mine = RELEASES[cycle][side].filter((when) => u >= when).map((when) => u - when)
  return [...mine, ...RELEASES[1 - cycle][side].map((when) => u + LAP - when)]
}
/** A mecha de lá jogada para trás do ombro leva a cabeleira junto. */
export const tossOf = (act: Act, t: number) => {
  const { cycle, start } = lapOf(t)
  return act.lure ? (cycle === 0 ? start + 15.7 : start - LAP + 15.7) : -LAP
}
/*
 * Pente. Na isca a mão de cá o prende no alto da cabeça no fim do pente (PUT) e o tira de lá no fim do sorriso (TAKE), e nos
 * HANDOFF s de cada troca ele passa da mão ao lugar dele no cabelo, ou o contrário. Revelada com ele na mão, ela o prende antes de
 * erguer os braços (TUCK); de volta à isca ele fica no cabelo até o próximo TAKE, a menos que ela ainda vá pentear (faltam mais de
 * 4 s para o PUT) ou que o TAKE caia na descida, que o encobre: aí a mão o busca na própria descida (FETCH).
 */
const PUT = 13.9
const TAKE = LAP + 16.7
const HELD = 2 * LAP + PUT - TAKE
const HANDOFF = 0.4
/** Primeiro instante a partir de t na fase dada do par de ciclos. */
const next = (phase: number, t: number) => t + ((((phase - t) % (2 * LAP)) + 2 * LAP) % (2 * LAP))
function fetches(hide: number) {
  const at = hide + FETCHED
  return next(TAKE, hide) < hide + HIDE.near.length || (next(PUT, at) < next(TAKE, at) && next(PUT, at) - hide > 4)
}
function lureComb(hide: number, t: number) {
  const at = hide + FETCHED
  const put = next(PUT, at)
  if (fetches(hide) && t < put) return Math.min(ramp(t, at, at + HANDOFF), 1 - ramp(t, put - HANDOFF, put))
  const since = (((t - TAKE) % (2 * LAP)) + 2 * LAP) % (2 * LAP)
  return since < HELD && t - since >= hide ? Math.min(ramp(since, 0, HANDOFF), 1 - ramp(since, HELD - HANDOFF, HELD)) : 0
}
/** Quanto o pente está na mão de cá: 1 nela, 0 preso no cabelo. */
export const combOf = ({ lure, marks }: Act, t: number) =>
  lure ? lureComb(marks.hide, t) : lureComb(marks.hide, marks.reveal) * (1 - ramp(t - marks.reveal, TUCKED - 0.12, TUCKED))

// Trancos de uma vez do tronco, em graus em volta da cintura: [fração, graus]. Vão no giro do rig, não em CSS, para a raiz
// da cabeleira longa (tresses.ts) acompanhar a nuca.
type Keys = [number, number][]
// O ramo de sakaki a acerta: recua, passa do ponto e assenta.
const FLINCH: Keys = [[0, 0], [0.16, 4], [0.38, -1.4], [0.62, 0.6], [1, 0]]
// No bote ela se inclina para o aluno, rindo; na isca o bote é só o riso, um balanço curto para trás.
const LEAN: Keys = [[0, 0], [0.22, 1.6], [0.44, -3.6], [0.78, -2.4], [1, 0]]
const GIGGLE: Keys = [[0, 0], [0.3, 1.8], [0.55, 0.4], [0.75, 1.2], [1, 0]]
// Revelada, ela se endireita de uma vez; escondida de novo, encolhe os ombros e volta a pentear.
const RISE_UP: Keys = [[0, -3], [0.4, 2.4], [1, 0]]
const SETTLE: Keys = [[0, 0], [0.45, 2], [1, 0]]
const keyed = (keys: Keys, since: number, dur: number) => {
  const u = since / dur
  if (!(u >= 0 && u < 1)) return 0
  const i = keys.findIndex(([k]) => k > u)
  const [[a, from], [b, to]] = [keys[i - 1], keys[i]]
  return lerp(from, to, ramp(u, a, b))
}

export function joltOf({ s, lure, marks }: Act, t: number) {
  if (STILL || s === 4) return 0
  const calm = t - marks.reveal > 2.6 && t - marks.hide > 2.2
  return (
    (calm ? keyed(FLINCH, t - marks.hit - 0.24, 1.5) : 0) +
    keyed(lure ? GIGGLE : LEAN, t - marks.attack, lure ? 1.2 : 1.3) +
    (lure ? keyed(SETTLE, t - marks.hide, 1.8) : keyed(RISE_UP, t - marks.reveal, 1.6))
  )
}
