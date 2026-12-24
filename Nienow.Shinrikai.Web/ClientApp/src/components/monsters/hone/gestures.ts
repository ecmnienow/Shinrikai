import { clip, type ArmKey, type Clip, type Side } from '../nure/clips'
import { blend, read, type Beat, type Marks, type Pose } from '../nure/gestures'
import { gripTrack, type Grip, type GripName } from '../nure/hand'
import { clamp, lerp, mix3, plateau, ramp, type V3 } from '../nure/kin'
import { toRig } from './space'

/*
 * Coreografia dos braços da Hone-onna, medida na cena (as trilhas são as ArmKey da Nure-onna). near é o braço que se estende
 * para o aluno e far, o da lanterna de peônias, que nunca a larga. A isca corre nos 18 s do rosto e da gola: mãos na frente do
 * quadril, a gola puxada do ombro, os dedos nos lábios, o chamado de mão (temaneki) duas vezes e a gola de volta, com a lanterna
 * erguida para mostrar e baixada na hora da vergonha.
 */
/** flare é o ataque da lanterna, o outro é o abraço; sutra é o golpe das letras, o outro é o clarão do Kaion Nyorai. */
export type Act = { s: number; lure: boolean; bared: boolean; marks: Marks; flare: boolean; sutra: boolean; from: { s: number; lure: boolean; bared: boolean } }
export const LAP = 18

const gesture = (side: Side, length: number, keys: ArmKey[], grips: [number, GripName][] = [[0, 'hold'], [length, 'hold']], loop = true): Clip =>
  clip(length, keys.map(([t, x, y, z, ...rest]): ArmKey => [t, ...toRig(side, [x, y, z]), ...rest]), grips, loop)
const at = (time: number, [, ...rest]: ArmKey): ArmKey => [time, ...rest] as ArmKey

/** Quanto a gola escorregou do ombro da lanterna: nada até a mão chegar a ela, tudo depois de puxá-la, e de volta no fim. */
const smooth = (u: number) => (1 - Math.cos(Math.PI * clamp(u))) / 2
export const slipAt = (t: number) => smooth((t - 4.2) / 1) - smooth((t - 15.2) / 1.2)

const HIP: ArmKey = [0, 387, 158, 22, -1, 0.3, -0.3, 6, 14, -6]
const COLLAR: ArmKey = [0, 384, 109, 30, -0.4, 1, -0.2, 10, 10, 10]
const PULLED: ArmKey = [0, 387, 131, 30, -0.6, 1, -0.2, 0, 12, 4]
const LIPS: ArmKey = [0, 355, 91.6, 36, -1, 0.7, 0, 40, 6, 20]
const BECKON: ArmKey = [0, 306, 103, 30, -0.2, 1, -0.3, -46, -18, 0]
const FOLDED: ArmKey = [0, 307, 107, 32, -0.2, 1, -0.3, -52, 40, 0]
const COY = gesture('near', LAP, [
  at(0, HIP), at(2.9, HIP),
  [3.5, 384, 136, 34, -0.8, 0.7, -0.3, 0, 0, 10],
  at(4.2, COLLAR), at(5.2, PULLED), at(6.7, PULLED),
  [7.2, 368, 122, 40, -0.9, 0.8, -0.1, 20, 0, 0],
  at(7.8, LIPS), [8.8, 355.6, 90.8, 36, -1, 0.7, 0, 44, 9, 22], at(9.8, LIPS),
  [10.4, 326, 112, 38, -0.6, 1, -0.2, -10, 0, 0],
  at(11, BECKON), at(11.7, FOLDED), at(12.5, BECKON), at(13.2, FOLDED), at(14, BECKON),
  [14.6, 346, 122, 40, -0.6, 1, -0.2, -10, 0, 0],
  at(15.2, PULLED), at(16.4, COLLAR),
  [16.9, 386, 134, 32, -0.8, 0.7, -0.3, 0, 4, 0],
  at(17.4, HIP), at(LAP, HIP),
], [
  [0, 'rest'], [3.1, 'rest'], [3.7, 'open'], [4.15, 'pinch'], [6.7, 'pinch'], [7.1, 'rest'], [7.8, 'touch'], [9.8, 'touch'], [10.4, 'rest'],
  [11, 'call'], [11.7, 'fold'], [12.5, 'call'], [13.2, 'fold'], [14, 'call'], [14.6, 'rest'], [15.15, 'pinch'], [16.4, 'pinch'], [16.8, 'rest'], [LAP, 'rest'],
])
/** Quanto a mão está presa à gola: a pinça vai com o pano. */
const pinching = (t: number) => plateau(t % LAP, 3.9, 4.2, 6.6, 6.9) + plateau(t % LAP, 14.9, 15.2, 16.4, 16.7)

/**
 * A mão da vara em (x, y, z): o antebraço gira com a altura e com o afastamento, para a vara subir sempre inclinada para fora; a
 * prumo, a lanterna penderia em cima da mão. lean a deita mais.
 */
const lantern = (t: number, x = 427, y = 142, z = 22, lean = 0): ArmKey => {
  const turn = 54 + (142 - y) * 0.55
  return [t, x, y, z, 0.1 + (142 - y) * 0.01, 1, -0.5, Math.max(turn, Math.min(78, turn + x - 427)), 0, -lean]
}
/** A lanterna acompanha: clareia o ombro que se descobre, baixa com a vergonha e se ergue, de um lado para o outro, no chamado. */
const LIGHTING = gesture('far', LAP, [
  lantern(0), lantern(1.6, 428, 140, 22), lantern(3.4),
  lantern(4.6, 430, 127, 26), lantern(6.6, 431, 125, 26),
  lantern(8, 425, 156, 24), lantern(9.8, 425, 157, 24),
  lantern(11, 433, 119, 28), lantern(11.9, 439, 121, 24),
  lantern(12.8, 430, 118, 30), lantern(13.7, 438, 121, 25),
  lantern(15.2, 428, 138, 23), lantern(16.6), lantern(LAP),
])
/** Punho em volta da vara de bambu. */
const POLE: Grip = [[62, 66, 34, 1], [66, 70, 36, 0], [69, 72, 38, 0], [72, 74, 40, -1], [48, 16, 20, 14]]

/** Até 50%: a mão de osso tateia o ar como a de um cego, chama com os dedos e agarra o que achou, puxando para o peito. */
const GROPE = gesture('near', 13, [
  [0, 288, 119, 24, -0.2, 1, -0.4, -40, -8, 0],
  [1.4, 283, 107, 28, -0.2, 1, -0.4, -30, -22, 8],
  [2.6, 289, 129, 30, -0.2, 1, -0.4, -52, 16, -6],
  [3.8, 284, 112, 26, -0.2, 1, -0.4, -36, -16, 6],
  [5, 288, 117, 30, -0.2, 1, -0.4, 50, -6, 0],
  [6.6, 286, 114, 32, -0.2, 1, -0.4, 74, -10, 0],
  [8.2, 292, 110, 30, -0.2, 1, -0.4, -24, -24, 0],
  [8.7, 281, 118, 34, -0.2, 1, -0.4, -30, 10, 0],
  [9.6, 304, 118, 36, -0.4, 1, -0.4, -14, 20, 0],
  [10.6, 311, 120, 34, -0.5, 1, -0.4, 0, 26, 0],
  [11.8, 296, 122, 28, -0.3, 1, -0.4, -30, 0, 0],
  [13, 288, 119, 24, -0.2, 1, -0.4, -40, -8, 0],
], [
  [0, 'open'], [1.2, 'splay'], [2.6, 'claw'], [3.7, 'splay'], [4.8, 'open'], [5.4, 'clutch'], [5.9, 'open'], [6.4, 'clutch'], [7, 'open'],
  [8.1, 'splay'], [8.7, 'hold'], [10.6, 'hold'], [11.4, 'claw'], [13, 'open'],
])
/** Procura o aluno com a luz: ergue a lanterna, varre de um lado ao outro e a baixa. */
const SEEK = gesture('far', 11, [
  lantern(0), lantern(2, 433, 121, 26), lantern(3.6, 440, 124, 20),
  lantern(5.4, 428, 119, 32), lantern(7, 434, 122, 26), lantern(9, 426, 144, 22), lantern(11),
])
/** De 50% a 25%: dá três botes curtos, cada um mais longe, e recolhe a garra junto ao rosto. */
const SNATCH = gesture('near', 10, [
  [0, 300, 112, 28, -0.3, 1, -0.4, -40, -14, 0],
  [0.9, 308, 100, 26, -0.4, 1, -0.3, -30, -30, 0],
  [1.2, 285, 117, 36, -0.2, 1, -0.4, -40, 14, 0],
  [2.1, 306, 98, 28, -0.4, 1, -0.3, -26, -32, 6],
  [2.4, 282, 113, 38, -0.2, 1, -0.4, -34, 10, 0],
  [3.3, 304, 102, 28, -0.4, 1, -0.3, -30, -30, -6],
  [3.6, 280, 120, 36, -0.2, 1, -0.4, -46, 18, 0],
  [5, 290, 128, 30, -0.2, 1, -0.4, 40, -4, 0],
  [6.6, 288, 121, 32, -0.2, 1, -0.4, 70, -14, 0],
  [8, 340, 90, 42, -0.9, 0.8, 0, 20, 0, 10],
  [10, 300, 112, 28, -0.3, 1, -0.4, -40, -14, 0],
], [
  [0, 'claw'], [0.9, 'splay'], [1.2, 'hold'], [2, 'splay'], [2.4, 'hold'], [3.2, 'splay'], [3.6, 'hold'], [4.8, 'splay'], [5.8, 'claw'], [6.6, 'splay'],
  [7.8, 'whet'], [9, 'claw'], [10, 'claw'],
])
/** No fim: o braço cai de fraco, chacoalha pendurado e se ergue outra vez para o aluno, sem fechar a mão. */
const DROOP = gesture('near', 12, [
  [0, 302, 144, 22, -0.4, 1, -0.4, -30, 20, 0],
  [2, 303, 146, 22, -0.4, 1, -0.4, -34, 26, 0],
  [4.4, 286, 116, 30, -0.2, 1, -0.4, -34, 14, 0],
  [6.4, 283, 112, 32, -0.2, 1, -0.4, 10, -12, 0],
  [7.6, 284, 115, 32, -0.2, 1, -0.4, 30, 4, 0],
  [8.2, 302, 148, 24, -0.4, 1, -0.4, -30, 34, 0],
  [8.5, 303, 142, 24, -0.4, 1, -0.4, -30, 14, 0],
  [8.9, 302, 146, 22, -0.4, 1, -0.4, -30, 26, 0],
  [12, 302, 144, 22, -0.4, 1, -0.4, -30, 20, 0],
], [[0, 'limp'], [3, 'limp'], [4.6, 'rest'], [6.2, 'open'], [7.6, 'plead'], [8.1, 'limp'], [12, 'limp']])
const FAINT = gesture('far', 9, [
  lantern(0, 424, 155, 22), lantern(3, 424, 157, 22), lantern(5, 428, 139, 24),
  lantern(6.4, 428, 141, 24), lantern(7.4, 424, 157, 22), lantern(9, 424, 155, 22),
])
const IDLE: Record<Side, Clip[]> = { near: [GROPE, GROPE, SNATCH, DROOP, DROOP], far: [SEEK, SEEK, SEEK, FAINT, FAINT] }

// Gestos de uma vez só, contados do evento.
const once = (side: Side, length: number, keys: ArmKey[], grips?: [number, GripName][]) => gesture(side, length, keys, grips, false)
/** O abraço: abre os dois braços e os fecha no aluno; é daqui que sai o braço fantasma. */
const EMBRACE: Beat = {
  near: once('near', 1.4, [
    [0, 300, 112, 26, -0.3, 1, -0.4, -40, -10, 0],
    [0.2, 306, 90, 14, -0.5, 1, -0.3, 0, -34, 0],
    [0.42, 282, 108, 40, -0.2, 1, -0.4, 10, -8, 0],
    [0.8, 300, 122, 52, -0.4, 1, -0.2, 20, 30, 0],
    [1.4, 290, 118, 28, -0.2, 1, -0.4, -36, 0, 0],
  ], [[0, 'open'], [0.2, 'splay'], [0.42, 'splay'], [0.7, 'hold'], [1, 'claw'], [1.4, 'open']]),
  far: once('far', 1.4, [
    lantern(0), lantern(0.24, 444, 120, 10), lantern(0.6, 428, 122, 42), lantern(1.4),
  ]),
  weight: (t) => plateau(t, 0, 0.18, 0.95, 1.4),
}
/** O clarão: ergue a lanterna para trás e a lança na direção do aluno, com a outra mão diante do rosto. */
const FLARE: Beat = {
  near: once('near', 1.4, [
    [0, 306, 112, 28, -0.4, 1, -0.3, -30, 0, 0], [0.3, 332, 88, 40, -0.9, 0.8, 0, 10, 10, 0], [0.75, 326, 94, 40, -0.8, 0.8, 0, 0, 0, 0], [1.4, 294, 118, 26, -0.2, 1, -0.4, -36, 0, 0],
  ], [[0, 'claw'], [0.3, 'splay'], [0.8, 'claw'], [1.4, 'open']]),
  far: once('far', 1.4, [
    lantern(0), lantern(0.24, 440, 96, 2), lantern(0.46, 418, 106, 50), lantern(0.7, 416, 122, 48), lantern(1.4),
  ]),
  weight: (t) => plateau(t, 0, 0.16, 0.9, 1.4),
}
/** O sutra a acerta de frente: joga o antebraço diante do rosto e recua. */
const SUTRA: Beat = {
  near: once('near', 1.6, [
    [0, 310, 112, 30, -0.4, 1, -0.3, -30, 0, 0], [0.2, 352, 80, 46, -1, 0.7, 0.1, 0, -10, 0], [0.7, 354, 86, 46, -1, 0.7, 0.1, 6, 20, 0], [1.6, 298, 120, 28, -0.3, 1, -0.4, -36, 6, 0],
  ], [[0, 'claw'], [0.18, 'splay'], [0.4, 'spasm'], [0.9, 'claw'], [1.6, 'rest']]),
  far: once('far', 1.6, [lantern(0), lantern(0.22, 436, 132, 8, 10), lantern(0.6, 430, 146, 18), lantern(1.6)]),
  weight: (t) => plateau(t, 0.06, 0.24, 1, 1.6),
}
/** O clarão do Kaion Nyorai: os braços se abrem no susto e ela se encolhe, com a mão espalmada contra a luz. */
const KAION: Beat = {
  near: once('near', 1.7, [
    [0, 300, 116, 26, -0.3, 1, -0.4, -36, 0, 0], [0.18, 288, 96, 20, -0.3, 1, -0.4, -20, -34, 0], [0.5, 330, 100, 46, -0.9, 0.8, 0, -40, -28, 0], [1, 332, 104, 46, -0.9, 0.8, 0, -36, -16, 0], [1.7, 296, 122, 26, -0.3, 1, -0.4, -36, 6, 0],
  ], [[0, 'claw'], [0.16, 'splay'], [0.36, 'spasm'], [0.55, 'splay'], [1.1, 'claw'], [1.7, 'rest']]),
  far: once('far', 1.7, [lantern(0), lantern(0.2, 442, 116, 4), lantern(0.55, 424, 158, 20), lantern(1.1, 425, 156, 20), lantern(1.7)]),
  weight: (t) => plateau(t, 0.04, 0.2, 1.1, 1.7),
}
/** Revelação: a mão sobe ao rosto e arrasta a pele para baixo; a lanterna se ergue enquanto a chama azula. */
const REVEAL: Beat = {
  near: once('near', 2.4, [
    [0, 366, 130, 34, -0.9, 0.7, -0.2, 6, 0, 0], [0.5, 360, 80, 44, -1, 0.8, 0.1, 30, 4, 10], [1.2, 357, 98, 46, -1, 0.8, 0.1, 24, 20, 10], [1.7, 312, 104, 38, -0.5, 1, -0.3, -20, -20, 0], [2.4, 288, 119, 24, -0.2, 1, -0.4, -40, -8, 0],
  ], [[0, 'rest'], [0.5, 'comb'], [1.2, 'claw'], [1.8, 'splay'], [2.4, 'open']]),
  far: once('far', 2.4, [lantern(0), lantern(0.9, 434, 112, 26), lantern(1.6, 436, 110, 26), lantern(2.4)]),
  weight: (t) => plateau(t, 0, 0.35, 1.9, 2.4),
}
/** Volta à isca: esconde o rosto atrás da manga enquanto a pele volta, e só então descansa a mão. */
const HIDE: Beat = {
  near: once('near', 2.2, [
    [0, 306, 112, 30, -0.4, 1, -0.3, -20, 0, 0], [0.6, 354, 84, 44, -1, 0.8, 0.1, 20, 10, 10], [1.4, 355, 90, 44, -1, 0.8, 0.1, 24, 14, 10], at(2.2, HIP),
  ], [[0, 'claw'], [0.6, 'open'], [1.4, 'rest'], [2.2, 'rest']]),
  far: once('far', 2.2, [lantern(0), lantern(1, 425, 156, 24), lantern(2.2)]),
  weight: (t) => plateau(t, 0, 0.3, 1.6, 2.2),
}
/** Perde uma faixa: a ofuda gruda e queima; ela sacode os dois braços e a carne se solta. */
const WORSE: Beat = {
  near: once('near', 1.6, [
    [0, 306, 118, 28, -0.4, 1, -0.3, -30, 0, 0], [0.35, 296, 92, 22, -0.4, 1, -0.4, -10, -34, 0], [0.6, 302, 128, 34, -0.3, 1, -0.4, -40, 30, 0], [0.85, 294, 106, 28, -0.3, 1, -0.4, -20, -24, 0], [1.6, 296, 122, 26, -0.3, 1, -0.4, -36, 0, 0],
  ], [[0, 'claw'], [0.35, 'splay'], [0.6, 'spasm'], [0.85, 'splay'], [1.6, 'rest']]),
  far: once('far', 1.6, [lantern(0), lantern(0.35, 440, 114, 8), lantern(0.7, 428, 148, 26), lantern(1.6)]),
  weight: (t) => plateau(t, 0.08, 0.32, 1, 1.6),
}
/** Curada: as palmas para cima recebem as almas que giram em volta dela. */
const BETTER: Beat = {
  near: once('near', 1.7, [
    [0, 306, 126, 30, -0.4, 1, -0.4, 70, 0, 0], [0.8, 292, 102, 34, -0.3, 1, -0.4, 84, -22, 0], [1.7, 292, 118, 26, -0.2, 1, -0.4, -20, 0, 0],
  ], [[0, 'cup'], [0.8, 'fan'], [1.7, 'open']]),
  far: once('far', 1.7, [lantern(0), lantern(0.8, 436, 110, 26), lantern(1.7)]),
  weight: (t) => plateau(t, 0, 0.4, 1.1, 1.7),
}

const LIMP = gripTrack([[0, 'limp'], [1, 'limp']])(0)
const pose = (side: Side, wrist: V3, pole: V3, turn: number, flex: number, grip = LIMP): Pose => ({ wrist: toRig(side, wrist), pole, turn, flex, tilt: 0, grip })
/** Morta, os braços pendem: dali os ossos se soltam da manga (DROP, em Arms.tsx). */
const HANGING: Record<Side, Pose> = { near: pose('near', [340, 178, 12], [-1, 0, -0.4], -10, 14), far: pose('far', [420, 168, 18], [0, 1, -0.5], 40, 0, POLE) }
/** Segundos da morte até os ossos se soltarem do corpo que desaba. */
export const LOOSE = 0.75

const idleOf = (side: Side, { s, lure }: { s: number; lure: boolean }, t: number) => read(side, lure ? (side === 'near' ? COY : LIGHTING) : IDLE[side][s], t)
export function gestureOf(side: Side, act: Act, t: number): Pose {
  const { lure, marks, flare, sutra } = act
  const passed = ramp(t - Math.max(marks.reveal, marks.hide, marks.worse, marks.better, marks.dead), 0, 0.6)
  let now = idleOf(side, act, t)
  if (lure && side === 'near') {
    // O pulso que põe a pinça na gola.
    const p = slipAt(t % LAP)
    now = { ...now, wrist: mix3(now.wrist, toRig('near', [lerp(388.6, 387.9, p), lerp(110.5, 127, p), 30]), pinching(t)) }
  }
  if (passed < 1) now = blend(side, idleOf(side, act.from, t), now, passed)
  const beats: [Beat, number, boolean][] = [
    [REVEAL, marks.reveal, !lure], [HIDE, marks.hide, lure], [WORSE, marks.worse, !lure], [BETTER, marks.better, !lure],
    [sutra ? SUTRA : KAION, marks.hit, !lure], [flare ? FLARE : EMBRACE, marks.attack, !lure],
  ]
  beats.forEach(([beat, from, on]) => {
    const u = t - from
    if (on && u >= 0 && u < beat[side].length) now = blend(side, now, read(side, beat[side], u), beat.weight(u))
  })
  now = blend(side, now, HANGING[side], ramp(t - marks.dead, 0.1, LOOSE + 0.1) * Number(act.s === 4))
  return side === 'far' ? { ...now, grip: POLE } : now
}
export const trembling = ({ s, lure }: Act) => (lure ? 0 : [0, 0.3, 0.9, 1.8, 0][s])

/** Até onde a carne ainda cobre cada braço, por faixa: 0 no ombro, 1 no cotovelo, 2 no pulso; 3 é o braço inteiro, com a mão. */
const FLESH: Record<Side, number[]> = { near: [1.74, 1.34, 0.86, 0.3, 0.3], far: [3, 1.8, 1.14, 0.5, 0.5] }
export function fleshOf(side: Side, { s, lure, marks, from }: Act, t: number) {
  const of = (act: { s: number; lure: boolean }) => (act.lure ? 3 : FLESH[side][act.s])
  return lerp(of(from), of({ s, lure }), ramp(t - Math.max(marks.reveal, marks.worse, marks.better, marks.dead), 0.3, 1.5))
}
/** Quanto a manga da lanterna desceu do ombro: com a gola, na isca; e, sem censura, caída desde que ela se revela. */
export function slipOf({ lure, bared, marks, from }: Act, t: number) {
  const of = (act: { lure: boolean; bared: boolean }) => (act.lure ? slipAt(t % LAP) : Number(act.bared))
  return lerp(of(from), of({ lure, bared }), ramp(t - Math.max(marks.reveal, marks.hide), 0, 0.4))
}
