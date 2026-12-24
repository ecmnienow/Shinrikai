import { minus, mix3, plus, size, times, unit, type V3 } from '../nure/kin'
import { about, aim, apply, bend, euler, grow, lift, mul, rotate, shift, spin, type Mat } from './space'

/*
 * Esqueleto do dragão demoníaco, medido sobre o desenho em repouso. Cada osso gira na raiz (from) e carrega os filhos; r é
 * a meia largura da carne em volta dele e depth, quanto ela avança para nós no meio: é o que dá volume ao contorno. O z vem
 * da vista lateral: o tronco se inclina para a frente, com a cabeça bem adiante da bacia.
 */
type Spec = { from: V3; to: V3; r: number; depth: number }
const bone = (from: V3, to: V3, r: number, depth: number): Spec => ({ from: lift(...from), to: lift(...to), r, depth })
export const BONES = {
  pelvis: bone([292, 424, -30], [287, 376, -20], 60, 48),
  spine: bone([287, 376, -20], [272, 312, 0], 48, 48),
  chest: bone([272, 312, 0], [266, 252, 16], 60, 60),
  collar: bone([266, 252, 16], [284, 208, 24], 62, 50),
  neck1: bone([284, 208, 24], [308, 172, 42], 38, 34),
  neck2: bone([308, 172, 42], [334, 132, 58], 36, 32),
  skull: bone([334, 132, 58], [307, 72, 84], 24, 24),
  jaw: bone([322, 116, 64], [285, 97, 82], 10, 12),
  clavL: bone([246, 230, 18], [218, 250, 20], 26, 24),
  armL: bone([226, 250, 18], [226, 316, 14], 20, 20),
  foreL: bone([226, 316, 14], [168, 341, 44], 20, 18),
  handL: bone([168, 341, 44], [146, 348, 52], 18, 14),
  clavR: bone([318, 230, 18], [362, 246, 20], 34, 28),
  armR: bone([346, 250, 18], [368, 308, 14], 22, 20),
  foreR: bone([368, 308, 14], [418, 346, 46], 22, 20),
  handR: bone([418, 346, 46], [441, 353, 54], 18, 14),
  thighL: bone([246, 382, 0], [182, 448, 38], 44, 34),
  tibiaL: bone([182, 448, 38], [246, 486, -8], 30, 24),
  metaL: bone([246, 486, -8], [204, 540, 10], 20, 18),
  footL: bone([204, 540, 10], [140, 556, 30], 24, 16),
  toesL: bone([172, 540, 16], [122, 566, 34], 22, 14),
  thighR: bone([328, 384, 0], [372, 450, 44], 48, 38),
  tibiaR: bone([372, 450, 44], [396, 498, -4], 30, 24),
  metaR: bone([396, 498, -4], [408, 540, 12], 22, 18),
  footR: bone([408, 540, 12], [418, 562, 30], 40, 18),
}
export type Bone = keyof typeof BONES
export type Side = 'L' | 'R'
/**
 * Dedos de cada mão, do de baixo (o que faz o gancho) ao de cima, que é o da espora: a raiz, o nó e a ponta da garra; close é o giro que fecha.
 */
type Digit = { base: V3; knot: V3; tip: V3; axis: V3 }
/** Quanto a mão está adiante do plano em que os dedos foram medidos. */
const HAND_AHEAD = 14
const digit = (...[base, knot, tip, axis]: [V3, V3, V3, V3]): Digit => {
  const [b, k, t] = [base, knot, tip].map(([x, y, z]) => lift(x, y, z + HAND_AHEAD))
  return { base: b, knot: k, tip: t, axis: unit(axis) }
}
export const DIGITS: Record<Side, Digit[]> = {
  L: [
    digit([158, 358, 40], [161, 374, 46], [176, 365, 50], [0.2, -0.3, -1]),
    digit([143, 357, 42], [130, 371, 48], [152, 394, 50], [0.3, -0.35, -1]),
    digit([136, 343, 42], [115, 343, 46], [117.6, 376, 48], [0.25, -0.4, -1]),
    digit([145, 339, 42], [133, 330, 46], [127.8, 356.6, 52], [0.28, -0.4, -1]),
  ],
  R: [
    digit([428, 360, 42], [416, 378, 48], [398, 362, 52], [0.2, 0.3, 1]),
    digit([446, 358, 44], [456, 378, 50], [428, 397, 52], [0.3, 0.35, 1]),
    digit([457, 345, 42], [473, 345, 46], [468, 377, 48], [0.25, 0.4, 1]),
    digit([449, 341, 42], [460, 332, 46], [461.4, 357, 52], [0.28, 0.4, 1]),
  ],
}
export const DIGIT_R = 9

/** Mão: onde o pulso vai (no espaço do peito em repouso), para que lado o cotovelo dobra, o giro dela e quanto cada dedo fecha. */
export type Reach = { wrist: V3; pole: V3; turn: V3; curl: number[] }
export type Pose = {
  /** Deslocamento da bacia. */
  root: V3
  /** Giro do corpo inteiro sobre os pés plantados, em graus: positivo para a esquerda do quadro. */
  yaw: number
  turns: Partial<Record<Bone, V3>>
  /** Quanto a garganta está estufada em cada altura: 0,1 é um décimo mais larga. */
  swell: { neck1: number; neck2: number }
  /** Ar no peito, de -1 a 1. */
  breath: number
  hands: Record<Side, Reach>
  /** Quanto cada pé sai do lugar e quanto o calcanhar dele se ergue com o pé no chão. */
  feet: Record<Side, { move: V3; heel: number }>
}
export const WRIST: Record<Side, V3> = { L: BONES.handL.from, R: BONES.handR.from }
export const POLE: Record<Side, V3> = { L: [0.55, 0.75, -0.5], R: [-0.7, 0.75, -0.5] }

/** Ossos e dedos já posados: cada matriz leva um ponto do repouso ao lugar dele agora. */
export type Frame = Record<Bone, Mat> & { digits: Record<Side, [Mat, Mat][]>; yaw: number; stem: Mat }
/** Por onde passa o eixo do giro: o meio da bacia. */
const PIVOT: V3 = [290, 0, -14]
export const turnBy = (yaw: number) => spin([0, 1, 0], -yaw)
const SPINE = ['spine', 'chest', 'collar', 'neck1', 'neck2', 'skull'] as const
const long = (b: Bone) => size(minus(BONES[b].to, BONES[b].from))

export function framed({ root, yaw, turns, swell, breath, hands, feet }: Pose): Frame {
  const f = { digits: {}, yaw } as Frame
  const stand = about(turnBy(yaw), PIVOT)
  const turned = (parent: Mat, b: Bone) => {
    const t = turns[b]
    return t ? mul(parent, about(euler(t), BONES[b].from)) : parent
  }
  f.pelvis = mul(shift(root), turned(stand, 'pelvis'))
  SPINE.reduce((parent, b) => (f[b] = turned(parent, b)), f.pelvis)
  f.jaw = turned(f.skull, 'jaw')
  // stem é o pescoço sem o inchaço: o que é duro e nasce dele não estica junto.
  f.stem = f.neck1
  for (const s of ['L', 'R'] as const) {
    const [clav, arm, fore, hand] = [`clav${s}`, `arm${s}`, `fore${s}`, `hand${s}`] as Bone[]
    f[clav] = turned(f.collar, clav)
    const { wrist, pole, turn, curl } = hands[s]
    const shoulder = apply(f[clav], BONES[arm].from)
    // A mão segue o peito só em parte: ela tem o peso dela.
    const wish = minus(mix3(apply(stand, wrist), apply(f.chest, wrist), 0.7), shoulder)
    // Perto do braço esticado ele cede aos poucos: no limite seco, o cotovelo daria um tranco.
    const full = long(arm) + long(fore)
    const near = 0.86 * full
    const far = size(wish)
    const goal = plus(shoulder, times(wish, far > near ? (near + (full - near) * (1 - Math.exp((near - far) / (full - near)))) / far : 1))
    const elbow = bend(shoulder, goal, long(arm), long(fore), rotate(stand, pole))
    const tip = plus(elbow, times(unit(minus(goal, elbow)), long(fore)))
    f[arm] = aim(f[clav], BONES[arm].from, BONES[fore].from, shoulder, elbow)
    f[fore] = aim(f[arm], BONES[fore].from, BONES[hand].from, elbow, tip)
    f[hand] = mul(f[fore], about(euler(turn), BONES[hand].from))
    f.digits[s] = DIGITS[s].map(({ base, knot, axis }, i) => {
      const first = mul(f[hand], about(spin(axis, curl[i]), base))
      return [first, mul(first, about(spin(axis, curl[i] * 0.8), knot))]
    })
    const [thigh, tibia, meta, foot] = [`thigh${s}`, `tibia${s}`, `meta${s}`, `foot${s}`] as Bone[]
    const { move, heel } = feet[s]
    const hip = apply(f.pelvis, BONES[thigh].from)
    const dip = minus(hip, apply(stand, BONES[thigh].from))
    // O jarrete acompanha um pouco a bacia; o pé fica plantado.
    const hock = plus(BONES[meta].from, plus(times(dip, 0.22), plus(times(move, 0.85), [0, -heel, heel * 0.3])))
    // O pé não sai do lugar: o joelho aponta para o meio do caminho entre ele e a bacia.
    const knee = bend(hip, hock, long(thigh), long(tibia), rotate(turnBy(yaw / 2), minus(BONES[tibia].from, mix3(BONES[thigh].from, BONES[meta].from, 0.5))))
    f[thigh] = aim(f.pelvis, BONES[thigh].from, BONES[tibia].from, hip, knee)
    f[tibia] = aim(f[thigh], BONES[tibia].from, BONES[meta].from, knee, hock)
    f[meta] = aim(shift(move), BONES[meta].from, BONES[foot].from, hock, plus(BONES[foot].from, move))
    f[foot] = shift(move)
  }
  // No ar, os dedos do pé pendem; no chão, a troca de peso os finca.
  f.toesL = mul(f.footL, about(spin([0, 0, 1], 0.55 * feet.L.move[1] + 0.25 * feet.L.heel), BONES.toesL.from))
  // O ar abre o peito para os lados e para a frente, sem mexer em quem pende dele.
  f.chest = mul(f.chest, about(grow([1 + 0.022 * breath, 1 + 0.008 * breath, 1 + 0.09 * breath]), BONES.chest.from))
  for (const b of ['neck1', 'neck2'] as const) f[b] = mul(f[b], about(grow([1 + swell[b], 1, 1 + 1.6 * swell[b]]), mix3(BONES[b].from, BONES[b].to, 0.5)))
  f.spine = mul(f.spine, about(grow([1 - 0.014 * breath, 1, 1 - 0.05 * breath]), BONES.spine.from))
  return f
}
