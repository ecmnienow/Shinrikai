import { add, angleOf, dist, ik, polar, wrap, type Pt } from '../../battle/art'
import { framesOf, wave } from '../YukiOnna'
import { mix } from './look'

/**
 * Ossatura das oito patas: as quatro primeiras do lado de cá, as outras do lado de lá, com os pés mais altos pela
 * distância. Cada pata é uma cadeia rígida de fêmur, patela, tíbia, metatarso e tarso; o quadro diz só os ângulos, e o
 * joelho sai da cinemática inversa, para o pé ficar plantado onde pisa.
 */
export const ROOTS: Pt[] = [[340, 246], [354, 248], [374, 248], [390, 246], [346, 236], [358, 238], [374, 238], [388, 236]]
export const FEET: Pt[] = [[170, 300], [244, 302], [474, 302], [600, 300], [204, 292], [282, 294], [440, 294], [560, 292]]
/** De onde sai a coxa de cada pata de cá, na borda do esterno; ela sobe daí até a raiz, por trás da barra da saia. */
export const HIPS: Pt[] = [[353, 261], [361, 264.5], [373, 264.5], [383, 261]]
/** 1 para as patas que vão para a esquerda e -1 para as da direita. */
export const OUT = FEET.map((f, k) => (f[0] < ROOTS[k][0] ? 1 : -1))
/** O desenho de cada peça tem o dorso para cima (y negativo): nas patas da esquerda ele é espelhado. */
export const FLIP = OUT.map((out) => -out)
export const FEMUR = FEET.map((f, k) => dist(ROOTS[k], f) * 0.85)
export const SHANK = FEET.map((f, k) => dist(ROOTS[k], f) * 0.8)

// Patela, tíbia, metatarso e tarso: parte do vão do joelho ao pé e quanto cada um se desvia dele (o arco da perna).
const PARTS = [0.11, 0.31, 0.44, 0.16]
const CURL = [-24, -9, 5, 15]
// O pé no ar fecha as duas últimas juntas.
const FOLD = [0, 0, 1, 2.3]
const tipOf = (lens: number[], flex: number) => lens.reduce<Pt>((p, len, j) => add(p, polar(len, CURL[j] + FOLD[j] * flex)), [0, 0])
const SPAN = dist([0, 0], tipOf(PARTS, 0))
export const LENS = SHANK.map((shank) => PARTS.map((part) => (part / SPAN) * shank))

/** Ângulos no sistema da peça de antes: fêmur, patela, tíbia, metatarso e tarso. */
export type Angles = number[]
const solve = (k: number, foot: Pt, flex: number): Angles => {
  const tip = tipOf(LENS[k], flex)
  const knee = ik(ROOTS[k], foot, FEMUR[k], dist([0, 0], tip), OUT[k])
  const femur = FLIP[k] * angleOf(ROOTS[k], knee)
  const chord = FLIP[k] * angleOf(knee, foot) - angleOf([0, 0], tip)
  return [femur, wrap(chord + CURL[0] - femur), CURL[1] - CURL[0], CURL[2] - CURL[1] + flex, CURL[3] - CURL[2] + 1.3 * flex]
}

/** Doze quadros da pose parada: cada pata levanta o pé na sua vez, como quem tamborila na teia. */
export const gait = (k: number, amp: number) => framesOf(amp, (i) => {
  const lift = Math.max(0, wave(i, 1, k * 0.29)) ** 2
  return solve(k, [FEET[k][0] - OUT[k] * amp * 5 * lift, FEET[k][1] - amp * 10 * lift], amp * 9 * lift)
})

/** Patas partidas em cada faixa; derrotada, todas. */
export const BROKEN = [[], [], [5], [5, 2], [0, 1, 2, 3, 4, 5, 6, 7]]
/** Onde a tíbia se parte, do joelho dela (0) à junta do metatarso (1). */
export const BREAK = 0.52
export const KNEE = ROOTS.map((root, k) => ik(root, FEET[k], FEMUR[k], SHANK[k], OUT[k]))

/** O toco pende do joelho e oscila; amp 0 o deixa parado. */
export const dangle = (k: number, amp: number) => framesOf(amp, (i): Angles => {
  const femur = FLIP[k] * angleOf(ROOTS[k], KNEE[k]) + amp * 1.6 * wave(i, 1, k * 0.2)
  return [femur, wrap(FLIP[k] * (90 - OUT[k] * 30) - femur) - 8 + amp * 7 * wave(i, 1, k * 0.2 + 0.3), 16]
})

/**
 * Derrotada, as patas se encolhem sobre o corpo, como as de toda aranha morta: sem a pressão da hemolinfa, só o músculo
 * que fecha ainda puxa. short encurta o fêmur, que aponta para quem olha.
 */
const CURLED: [femur: number, shank: number, short: number][] = [
  [-134, 38, 0.36], [-106, 62, 0.42], [-76, 116, 0.46], [-47, 140, 0.33], [-146, 26, 0.38], [-118, 50, 0.46], [-64, 128, 0.48], [-34, 152, 0.36],
]
export const SHORT = CURLED.map(([, , short]) => short)
export const curled = (k: number): Angles => {
  const [femur, shank] = [FLIP[k] * CURLED[k][0], FLIP[k] * CURLED[k][1]]
  return [femur, wrap(shank - femur) - 12, 24]
}

/**
 * O pedaço que caiu: do ponto da quebra até a garra, deitado no chão em volta do próprio pé. tilt é quanto ele estava
 * erguido em relação a deitado, de onde tomba.
 */
export const fallen = (k: number) => {
  const [, tibia, meta, tarsus] = LENS[k]
  const bend = [CURL[2] - CURL[1] - 5, CURL[3] - CURL[2] - 14]
  const tip = [[tibia * (1 - BREAK), 0], [meta, bend[0]], [tarsus, bend[0] + bend[1]]].reduce<Pt>((p, [len, deg]) => add(p, polar(len, deg)), [0, 0])
  const lay = -angleOf([0, 0], tip)
  const length = dist([0, 0], tip)
  const foot = add(FEET[k], [0, -1.2])
  const world = mix(KNEE[k], FEET[k], 1 - length / SHANK[k])
  return { start: add(foot, [OUT[k] * length, 0]), foot, turns: [OUT[k] > 0 ? lay - 180 : lay, ...bend], tilt: wrap(angleOf(FEET[k], world) - (OUT[k] > 0 ? 0 : 180)) }
}
