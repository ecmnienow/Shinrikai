import { clip, type Clip, type Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import { lerp, plateau, ramp, track } from '../nure/kin'

/*
 * Coreografia da ubume, no espaço do tronco em pé, com as trilhas de braço da Nure-onna (ArmKey). O braço de cá carrega o
 * bebê do começo ao fim, e é o peso dele que conta a história: aninhado no peito na isca e na morta, arrastado para baixo
 * quando vira pedra e, por fim, só a roupa vazia. O de lá pede, chama, segura as vísceras e volta ao bebê.
 */
/** from é a faixa de que ela veio, de onde a pose passa para a de agora. */
export type Act = { s: number; lure: boolean; n: number; marks: Marks; from: { s: number; lure: boolean } }

/*
 * Aninhado: a cabeça do bebê na dobra do cotovelo, o antebraço atravessado na frente do corpo dela e a mão, de palma para cima,
 * por baixo das pernas. Vale enquanto há bebê: na isca, na morta recém-revelada e na libertada.
 */
const CRADLE = clip(4.8, [
  [0, 370, 172, 44, -0.8, 0.7, -0.1, 84, 4, 0],
  [2.4, 369, 169.4, 45, -0.8, 0.7, -0.1, 86, 8, 0],
  [4.8, 370, 172, 44, -0.8, 0.7, -0.1, 84, 4, 0],
], [[0, 'cup'], [2.4, 'cup'], [4.8, 'cup']])
/** Morta, ela o aperta contra o peito e o afasta um pouco, como quem o oferece. */
const OFFER = clip(7.6, [
  [0, 370, 172, 42, -0.8, 0.7, -0.1, 84, 4, 0],
  [2, 366, 167, 52, -0.8, 0.8, -0.1, 86, -4, 0],
  [4.6, 366, 168, 53, -0.8, 0.8, -0.1, 86, -6, 0],
  [7.6, 370, 172, 42, -0.8, 0.7, -0.1, 84, 4, 0],
], [[0, 'cup'], [2, 'cup'], [4.6, 'cup'], [7.6, 'cup']])
/** A pedra pesa: o braço cede, ela o ergue num tranco e ele cede de novo. */
const BURDEN = clip(6.4, [
  [0, 274, 181, 20, -0.4, 1, -0.4, 84, 10, 0],
  [3.4, 277, 187, 18, -0.4, 1, -0.4, 82, 14, 0],
  [4, 272, 176, 22, -0.4, 1, -0.4, 86, 2, 0],
  [6.4, 274, 181, 20, -0.4, 1, -0.4, 84, 10, 0],
], [[0, 'cup'], [3.4, 'clutch'], [4, 'cup'], [6.4, 'cup']])
/** Só o pano: ela o aperta e o olha, sem entender. */
const EMPTY = clip(7, [
  [0, 278, 170, 28, -0.4, 1, -0.4, 70, 10, 0],
  [3, 281, 160, 32, -0.4, 1, -0.4, 78, 22, 0],
  [7, 278, 170, 28, -0.4, 1, -0.4, 70, 10, 0],
], [[0, 'hold'], [3, 'wring'], [5, 'hold'], [7, 'hold']])
/** Libertada: o mesmo colo, quase sem se mexer. */
const HUSH = clip(6, [
  [0, 370, 171, 44, -0.8, 0.7, -0.1, 84, 4, 0],
  [3, 369.6, 169.6, 45, -0.8, 0.7, -0.1, 85, 6, 0],
  [6, 370, 171, 44, -0.8, 0.7, -0.1, 84, 4, 0],
], [[0, 'cup'], [3, 'cup'], [6, 'cup']])

/** Moça na chuva: a mão pousada no bebê, a mecha molhada para trás da orelha e a palma aberta, pedindo. */
const ASKING = clip(16, [
  [0, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
  [1.6, 383, 160, 55, 1, 0.5, -0.4, 14, 20, 0],
  [3, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
  [4.6, 421, 124, 20, 1, 0.4, -0.3, 72, 8, 0],
  [5.6, 402, 94, 14, 1, 0.3, -0.4, 74, 22, 0],
  [6.8, 412, 104, -2, 1, 0.6, -0.1, 90, 30, 0],
  [8.8, 438, 140, 30, 0.7, 1, -0.3, 84, -10, 0],
  [10, 442, 134, 33, 0.7, 1, -0.3, 86, -20, 0],
  [12.4, 440, 137, 32, 0.7, 1, -0.3, 86, -14, 0],
  [14.4, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
  [16, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
], [[0, 'stroke'], [1.6, 'press'], [3, 'stroke'], [4.6, 'rest'], [5.4, 'comb'], [6.8, 'comb'], [8.6, 'open'], [10, 'plead'], [12.4, 'plead'], [14.2, 'rest'], [16, 'stroke']])
/** Mão de fantasma, pendida do pulso, que de vez em quando chama à japonesa, de palma para baixo. */
const HAUNT = clip(13, [
  [0, 432, 142, 28, 0.8, 1, -0.3, -76, 56, 0],
  [3, 434, 138, 29, 0.8, 1, -0.3, -78, 62, 4],
  [5, 440, 126, 33, 0.7, 1, -0.3, -48, -18, 0],
  [5.6, 438, 130, 34, 0.7, 1, -0.3, -56, 36, 0],
  [6.2, 440, 126, 33, 0.7, 1, -0.3, -48, -20, 0],
  [6.8, 438, 130, 34, 0.7, 1, -0.3, -56, 36, 0],
  [8.6, 430, 144, 28, 0.8, 1, -0.3, -74, 52, 0],
  [13, 432, 142, 28, 0.8, 1, -0.3, -76, 56, 0],
], [[0, 'limp'], [3, 'limp'], [4.8, 'call'], [5.5, 'fold'], [6.1, 'call'], [6.8, 'fold'], [8.6, 'limp'], [13, 'limp']])
/** Com os pontos do ventre arrebentando: a mão desce para o corte, volta suja e se crispa no ar. */
const TORN = clip(10, [
  [0, 396, 184, 36, 1, 0, -0.2, 37, 6, -8],
  [2.6, 396, 185, 36, 1, 0, -0.2, 36, 10, -8],
  [4.2, 432, 148, 34, 0.8, 0.9, -0.2, 88, 8, 0],
  [6, 434, 142, 34, 0.8, 0.9, -0.2, 92, 20, 0],
  [7, 438, 126, 28, 0.7, 1, -0.3, 12, -24, 0],
  [8.4, 398, 182, 36, 1, 0, -0.2, 34, 6, -8],
  [10, 396, 184, 36, 1, 0, -0.2, 37, 6, -8],
], [[0, 'press'], [2.6, 'clutch'], [4, 'rest'], [6, 'limp'], [6.9, 'splay'], [8.2, 'press'], [10, 'press']])
/** De 50% em diante ela não larga mais o ventre aberto: segura o que sai, escorrega e aperta de novo. */
const HOLDING = clip(5.2, [
  [0, 393, 186, 38, 1, 0, -0.2, 36, 8, -8],
  [2.6, 394, 190, 38, 1, 0, -0.2, 30, 16, -8],
  [3.1, 391, 183, 38, 1, 0, -0.2, 38, 4, -8],
  [5.2, 393, 186, 38, 1, 0, -0.2, 36, 8, -8],
], [[0, 'clutch'], [2.4, 'press'], [3, 'clutch'], [5.2, 'clutch']])
/** No fim das forças estende a mão ensanguentada para o aluno e ela cai. */
const LAST = clip(12, [
  [0, 393, 188, 38, 1, 0, -0.2, 34, 10, -8],
  [4, 393, 190, 38, 1, 0, -0.2, 32, 14, -8],
  [6, 424, 150, 38, 0.7, 0.9, -0.3, 70, -6, 0],
  [7.8, 434, 138, 40, 0.7, 1, -0.3, 84, -16, 0],
  [9, 428, 158, 34, 0.8, 0.9, -0.3, 60, 30, 0],
  [10.6, 394, 188, 38, 1, 0, -0.2, 34, 10, -8],
  [12, 393, 188, 38, 1, 0, -0.2, 34, 10, -8],
], [[0, 'clutch'], [4, 'clutch'], [5.8, 'rest'], [7.6, 'plead'], [9, 'limp'], [10.4, 'press'], [12, 'clutch']])
/** Libertada: a mão de lá pousa no bebê e o acaricia de leve. */
const EMBRACE = clip(6, [
  [0, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
  [3, 382.6, 160, 55, 1, 0.5, -0.4, 14, 20, 0],
  [6, 385, 163, 54, 1, 0.5, -0.4, 14, 14, 0],
], [[0, 'stroke'], [3, 'press'], [6, 'stroke']])

const IDLE: Record<Side, Clip[]> = {
  near: [OFFER, BURDEN, BURDEN, EMPTY, HUSH],
  far: [HAUNT, TORN, HOLDING, LAST, EMBRACE],
}

/** Revelação: encolhe-se sobre o ventre, sobe a cabeça e abre a mão de fantasma. */
const REVEAL: Beat = {
  near: clip(2.6, [
    [0, 262, 165, 20, -0.2, 1, -0.4, 84, 2, 0],
    [0.7, 284, 158, 30, -0.3, 1, -0.4, 86, 14, 0],
    [1.7, 256, 154, 32, -0.2, 1, -0.4, 86, -4, 0],
    [2.6, 262, 164, 22, -0.2, 1, -0.4, 84, 2, 0],
  ], [[0, 'cup'], [0.6, 'clutch'], [1.7, 'spill'], [2.6, 'cup']], false),
  far: clip(2.6, [
    [0, 420, 160, 26, 0.9, 0.7, -0.3, 40, 0, 0],
    [0.7, 393, 184, 38, 1, 0, -0.2, 36, 10, -8],
    [1.7, 444, 112, 22, 0.8, 0.9, -0.3, 30, -30, 0],
    [2.6, 432, 142, 28, 0.8, 1, -0.3, -76, 50, 0],
  ], [[0, 'rest'], [0.6, 'clutch'], [1.6, 'splay'], [2.6, 'limp']], false),
  weight: (t) => plateau(t, 0, 0.35, 2, 2.6),
}
/** Volta à isca: recolhe os dois braços sobre o bebê. */
const HIDE: Beat = {
  near: clip(2, [[0, 262, 164, 22, -0.2, 1, -0.4, 84, 2, 0], [1, 280, 158, 28, -0.3, 1, -0.4, 86, 10, 0], [2, 262, 165, 20, -0.2, 1, -0.4, 84, 2, 0]], [[0, 'cup'], [2, 'cup']], false),
  far: clip(2, [[0, 420, 156, 30, 0.9, 0.7, -0.3, 40, 0, 0], [1, 400, 178, 34, 1, 0.2, -0.3, 34, 10, 0], [2, 399, 186, 24, 1, 0.1, -0.5, 31, 22, 0]], [[0, 'rest'], [1, 'press'], [2, 'press']], false),
  weight: (t) => plateau(t, 0, 0.35, 1.4, 2),
}
/** Ataque: recolhe o bebê e o empurra para o aluno, com a mão de lá em garra; a pedra cai do outro lado (Ubume.tsx). */
const ATTACK: Beat = {
  near: clip(1.6, [
    [0, 282, 158, 24, -0.3, 1, -0.4, 86, 8, 0],
    [0.24, 286, 152, 22, -0.4, 1, -0.4, 86, 12, 0],
    [0.5, 251, 142, 36, -0.2, 1, -0.4, 90, -12, 0],
    [1, 251, 144, 36, -0.2, 1, -0.4, 90, -8, 0],
    [1.6, 262, 164, 22, -0.2, 1, -0.4, 84, 2, 0],
  ], [[0, 'cup'], [0.5, 'spill'], [1, 'spill'], [1.6, 'cup']], false),
  far: clip(1.6, [
    [0, 430, 126, 14, 0.9, 0.8, -0.3, 34, -14, 0],
    [0.24, 436, 104, -4, 0.9, 0.7, -0.3, 40, -32, 0],
    [0.5, 446, 116, 30, 0.7, 1, -0.3, 20, -20, 0],
    [1, 444, 120, 30, 0.7, 1, -0.3, 20, 10, 0],
    [1.6, 430, 146, 28, 0.8, 1, -0.3, 30, 20, 0],
  ], [[0, 'claw'], [0.24, 'splay'], [0.5, 'splay'], [0.9, 'claw'], [1.6, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.2, 1.1, 1.6),
}
/** Golpe: a água da concha bate no ventre; ela protege o bebê com o corpo e a mão voa para o corte. */
const HIT: Beat = {
  near: clip(1.7, [
    [0, 264, 164, 22, -0.2, 1, -0.4, 84, 2, 0],
    [0.4, 290, 156, 26, -0.5, 1, -0.4, 88, 18, 0],
    [1.1, 288, 160, 26, -0.5, 1, -0.4, 88, 14, 0],
    [1.7, 264, 164, 22, -0.2, 1, -0.4, 84, 2, 0],
  ], [[0, 'cup'], [0.4, 'clutch'], [1.1, 'clutch'], [1.7, 'cup']], false),
  far: clip(1.7, [
    [0, 426, 146, 20, 0.9, 0.7, -0.4, 33, 0, 0],
    [0.3, 446, 112, 16, 0.8, 0.8, -0.3, 34, -34, 0],
    [0.7, 396, 184, 38, 1, 0, -0.2, 34, 12, -8],
    [1.2, 396, 186, 38, 1, 0, -0.2, 32, 8, -8],
    [1.7, 418, 164, 30, 1, 0.4, -0.3, 30, 6, 0],
  ], [[0, 'rest'], [0.28, 'splay'], [0.44, 'spasm'], [0.8, 'clutch'], [1.2, 'clutch'], [1.7, 'rest']], false),
  weight: (t) => plateau(t, 0.12, 0.3, 1.15, 1.7),
}
/** Troca de faixa para pior: os pontos cedem e as duas mãos correm para o ventre. */
const WORSE: Beat = { near: HIT.near, far: HIT.far, weight: (t) => plateau(t, 0.1, 0.4, 1.1, 1.7) }
/** Curada pelo erro do aluno: o sangue sobe do rio e ela ergue a mão com ele. */
const BETTER: Beat = {
  near: clip(1.8, [[0, 262, 164, 22, -0.2, 1, -0.4, 84, 2, 0], [0.8, 256, 148, 34, -0.2, 1, -0.4, 88, -8, 0], [1.8, 262, 164, 22, -0.2, 1, -0.4, 84, 2, 0]], [[0, 'cup'], [0.8, 'spill'], [1.8, 'cup']], false),
  far: clip(1.8, [[0, 426, 160, 24, 0.9, 0.6, -0.4, 80, 0, 0], [0.8, 442, 120, 32, 0.7, 1, -0.3, 86, -24, 0], [1.8, 430, 146, 28, 0.8, 1, -0.3, 30, 20, 0]], [[0, 'cup'], [0.8, 'fan'], [1.8, 'rest']], false),
  weight: (t) => plateau(t, 0, 0.4, 1.1, 1.8),
}

/** Segundos da queda ao auge do clarão, em que a ferida e a morta dão lugar à libertada (Ubume.tsx troca o desenho junto). */
export const FLASH = 1.4
/** Há um bebê no colo dela, e não a pedra nem a roupa vazia. */
export const nursing = ({ s, lure, marks }: Act, t: number) => lure || s === 0 || (s === 4 && t - marks.dead >= FLASH)

/** Quanto ela já foi libertada: a passagem do último estágio à paz leva três segundos. */
export const freedAt = ({ s, marks }: Act, t: number) => (s === 4 ? ramp(t - marks.dead, 0.4, 3) : 0)

/** Quanto ela já passou da faixa anterior para a de agora. */
const settled = ({ marks: { worse, better, reveal, hide, dead } }: Act, t: number) => ramp(t - Math.max(worse, better, reveal, hide, dead), 0, 0.55)
const idleOf = (side: Side, { s, lure }: { s: number; lure: boolean }, t: number) => read(side, lure ? (side === 'near' ? CRADLE : ASKING) : IDLE[side][s], t)

/** Pose de um braço no instante t: o gesto da faixa e, por cima, os que estiverem correndo. */
export function gestureOf(side: Side, act: Act, t: number): Pose {
  const { s, lure, marks } = act
  let pose = idleOf(side, act, t)
  const passed = settled(act, t)
  if (s < 4 && passed < 1) pose = blend(side, idleOf(side, act.from, t), pose, passed)
  if (s === 4) pose = blend(side, read(side, IDLE[side][3], marks.dead > 0 ? marks.dead : t), pose, ramp(t - marks.dead, 0.2, FLASH))
  const beats: [Beat, number, boolean][] = [
    [REVEAL, marks.reveal, !lure], [HIDE, marks.hide, lure], [WORSE, marks.worse, !lure], [BETTER, marks.better, !lure], [HIT, marks.hit, s < 4], [ATTACK, marks.attack, s < 4],
  ]
  // Com o bebê no colo o braço que o segura não larga dele: quem reage é o de lá.
  if (side === 'near' && nursing(act, t)) return pose
  beats.forEach(([beat, from, on]) => {
    const u = t - from
    if (on && u >= 0 && u < beat.near.length) pose = blend(side, pose, read(side, beat[side], u), beat.weight(u))
  })
  // O pano vazio ela não solta, nem no golpe nem no ataque.
  return side === 'near' && s === 3 ? { ...pose, grip: EMPTY.grip(t) } : pose
}

/** Tremor de frio na isca; de esforço, sob a pedra; de fraqueza, no fim. */
export const trembling = ({ s, lure }: Act) => (lure ? 0.35 : [0.2, 0.6, 1.4, 2, 0][s])

// Cabeça: na isca ela alterna o bebê e o aluno; morta, quase não tira os olhos dele; no fim olha o cueiro vazio.
const LOOKS = [
  track([[0, 1], [4, 2], [5.4, -4], [8, -4], [9.6, 1], [13, 1]], 13),
  track([[0, -3], [2.6, -5], [4.4, 2], [7, 3], [8.6, -4], [10, -3]], 10),
  track([[0, -3], [3.4, -7], [4, 2], [6.4, -3]], 6.4),
  track([[0, -4], [4, -6], [7.8, 5], [9, -2], [12, -4]], 12),
  track([[0, -5], [3, -6], [6, -5]], 6),
]
const LURE_LOOK = track([[0, -6], [3, -7], [5, 1], [7, 2], [9, 0], [12.4, 1.5], [14.4, -5], [16, -6]], 16)
export const lookOf = (act: Act, t: number) => {
  const { marks } = act
  const hit = t - marks.hit - 0.3
  const attack = t - marks.attack
  const look = (at: { s: number; lure: boolean }) => (at.lure ? LURE_LOOK : LOOKS[at.s])(t)[0]
  return lerp(look(act.from), look(act), settled(act, t))
    + (hit > 0 && hit < 2 ? 8 * Math.exp(-3 * hit) * Math.cos(hit * 9) : 0)
    - (attack > 0 && attack < 1.4 ? 7 * plateau(attack, 0.2, 0.5, 0.9, 1.4) : 0)
}
