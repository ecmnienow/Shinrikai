import { chain, clip, type ArmKey, type Clip, type Side } from '../body/clips'
import { GRIPS, gripTrack, mixGrip } from '../body/hand'
import { clamp, cos, lerp, plateau, ramp, track } from '../body/kin'

/*
 * O banho da isca. São dois ciclos de 18 s que se revezam, cada um com os braços, a cabeça, o rosto, a água e o cabelo no
 * mesmo relógio: no primeiro ela lava o cabelo e chama o aluno; no segundo brinca com a água, pede segredo, aponta o bebê
 * na rocha e oferece as mãos abertas. Os dois começam e acabam na mesma pose.
 */
const LAP = 18
/** Sobe entre os dois primeiros instantes, fica e desce entre os dois últimos. */
type Window = [number, number, number, number]
/** A mão segura a mecha de from a to (0 na raiz, 1 na ponta), deslizando durante slide. */
type Grab = { when: Window; from: number; to: number; slide: [number, number]; force: number }
type Bath = Record<Side, Clip> & {
  head: (t: number) => number[]
  water: Partial<Record<'full' | 'pour' | 'sift' | 'wet' | 'wring' | 'stir', Window>>
  /** Quando a mão sacode os dedos, e quando mergulha na poça. */
  fling: number
  dips: number[]
  grabs: Record<Side, Grab[]>
  releases: Record<Side, number[]>
  /** Quando a cabeleira de trás é solta de uma vez. */
  toss?: number
  closed: Window[]
  sly: Window
  plea?: Window
  comb?: Window
  drum?: Window
}

/*
 * Lavagem, mão de cá: remexe a água da poça, enche a concha, despeja no ombro, corre os dedos pela
 * mecha como um pente, sacode a água, volta à poça; na segunda metade segura a mecha, torce a água dela no punho e chama
 * o aluno duas vezes com a palma para baixo (temaneki, o gesto da hone-onna, aqui dedo a dedo).
 */
const WASH_NEAR = clip(18, [
  [0, 300, 197, 18, -0.7, 0.5, -0.4, 54, 0, 0],
  [0.8, 291, 196, 24, -0.7, 0.5, -0.4, 59, 8, 10],
  [1.5, 304, 200, 20, -0.7, 0.5, -0.4, 72, 14, -8],
  [2.2, 300, 194, 20, -0.7, 0.4, -0.5, 95, 12, 0],
  [3.2, 290, 162, 26, -0.6, 0.7, -0.4, 95, 6, 0],
  [4, 304, 122, 26, -0.7, 0.8, -0.2, 48, -14, 4],
  [4.6, 312, 107, 24, -0.8, 0.8, -0.1, 47, 34, 8],
  [5.4, 313, 106, 24, -0.8, 0.8, -0.1, 59, 58, 6],
  [6, 312, 110, 30, -0.9, 0.6, 0, 94, 18, -6],
  [6.6, 309, 124, 32, -0.9, 0.5, 0, 94, 22, -10],
  [7.6, 298, 161, 31, -0.9, 0.2, -0.3, 3, 26, -16],
  [8.1, 277, 171, 37, -0.8, 0.3, -0.4, -20, 12, 0],
  [8.35, 275, 163, 37, -0.8, 0.3, -0.4, -36, 40, 0],
  [8.6, 276, 171, 37, -0.8, 0.3, -0.4, -42, -24, 0],
  [9.4, 298, 192, 20, -0.7, 0.5, -0.4, 46, 0, 0],
  [10.2, 289, 185, 29, -0.8, 0.4, -0.3, 62, 4, 0],
  [11, 300, 131, 26, -0.5, 1, -0.1, 94, 26, 10],
  [11.6, 298, 133, 27, -0.5, 1, -0.1, 98, 22, 12],
  [12.1, 296, 139, 28, -0.6, 1, -0.1, 100, 20, 4],
  [12.8, 294, 149, 31, -0.8, 0.8, -0.1, 36, 10, 12],
  [13.3, 290, 149, 32, -0.7, 0.8, -0.2, 10, 0, 0],
  [14.2, 268, 109, 35, -0.4, 1, -0.3, -60, -20, 0],
  [14.75, 266, 114, 38, -0.4, 1, -0.3, -66, 34, 0],
  [15.3, 267, 107, 35, -0.4, 1, -0.3, -58, -22, 0],
  [15.85, 265, 112, 38, -0.4, 1, -0.3, -64, 36, 0],
  [16.4, 267, 111, 35, -0.4, 1, -0.3, -63, -10, 0],
  [17.3, 287, 163, 27, -0.6, 0.8, -0.4, -61, 16, 0],
  [18, 300, 197, 18, -0.7, 0.5, -0.4, 54, 0, 0],
], [
  [0, 'rest'], [0.8, 'open'], [1.6, 'rest'], [2.1, 'cup'], [4.4, 'cup'], [5, 'spill'], [5.6, 'open'], [6.1, 'comb'], [7.5, 'comb'],
  [8.05, 'hold'], [8.35, 'hold'], [8.55, 'flick'], [9, 'rest'], [10.3, 'open'], [11.1, 'hold'], [11.7, 'hold'], [12.1, 'wring'],
  [12.8, 'wring'], [13.3, 'open'], [14.2, 'call'], [14.7, 'fold'], [15.25, 'call'], [15.8, 'fold'], [16.4, 'call'], [17.2, 'rest'], [18, 'rest'],
])

/*
 * Lavagem, mão de lá: tamborila no quadril à flor d'água, sobe e acerta o pente no alto da cabeça, passa os dedos atrás da
 * orelha, puxa a mecha para fora e a alisa até a ponta, e encosta as costas dos dedos no queixo, no trecho do sorriso.
 */
const WASH_FAR = clip(18, [
  [0, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [4.6, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [5.6, 419, 128, 14, 1, 0.4, -0.3, 62, 10, 0],
  [6.6, 401, 75, 8, 1, 0.2, -0.5, 76, 2, 0],
  [7.1, 400, 74, 9, 1, 0.2, -0.5, 70, 12, 6],
  [7.6, 401, 76, 9, 1, 0.2, -0.5, 79, 4, -4],
  [8.1, 400, 74, 9, 1, 0.2, -0.5, 72, 12, 4],
  [9, 403, 96, 18, 1, 0.3, -0.3, 74, 26, 0],
  [9.8, 414, 106, 24, 0.9, 0.9, -0.1, 92, 22, 0],
  [10.4, 420, 114, 26, 0.7, 1, -0.1, 97, 30, 4],
  [11.7, 427, 134, 28, 0.8, 1, -0.2, 94, 34, -4],
  [12.8, 431, 159, 25, 1, 0.6, -0.4, 72, 20, -12],
  [13.3, 436, 158, 26, 1, 0.6, -0.4, 12, -22, 0],
  [14.4, 392, 122, 36, 1, 0.7, 0, 95, 18, 6],
  [15.9, 391, 121, 36, 1, 0.7, 0, 95, 24, 2],
  [16.6, 420, 138, 26, 1, 0.6, -0.2, 64, 8, 0],
  [17.3, 422, 166, 20, 1, 0.3, -0.4, 21, 12, 0],
  [18, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
], [
  [0, 'press'], [4.6, 'press'], [5.6, 'rest'], [6.4, 'open'], [6.9, 'pinch'], [8.2, 'pinch'], [8.9, 'touch'], [9.7, 'comb'], [10.4, 'pinch'],
  [12.7, 'pinch'], [13.2, 'flick'], [13.8, 'rest'], [14.5, 'touch'], [15.9, 'touch'], [16.8, 'fan'], [17.6, 'open'], [18, 'press'],
])

/*
 * Brincadeira, mão de cá: a ponta dos dedos traça dois círculos na água; ela ergue um punhado e o deixa correr entre os
 * dedos abertos, olhando; pede segredo com o indicador nos lábios; respinga água no aluno; aponta o bebê na rocha, insiste
 * e vira a palma para cima, oferecendo duas vezes.
 */
const CIRCLES: ArmKey[] = Array.from({ length: 9 }, (_, i): ArmKey => {
  const a = (i / 4) * 2 * Math.PI
  return [0.8 + i * 0.27, 291 + 8 * Math.cos(a), 183 + 1.6 * Math.sin(a), 22 + 7 * Math.sin(a), -0.7, 0.5, -0.4, 60 + 8 * Math.sin(a), 34, 6 * Math.cos(a)]
})
const PLAY_NEAR = clip(LAP, [
  [0, 300, 197, 18, -0.7, 0.5, -0.4, 54, 0, 0],
  ...CIRCLES,
  [3.5, 298, 194, 20, -0.7, 0.4, -0.5, 90, 12, 0],
  [4.4, 285, 142, 28, -0.6, 0.8, -0.3, 75, -4, 0],
  [5.2, 280, 132, 32, -0.6, 0.9, -0.3, 77, -14, 0],
  [6, 284, 129, 30, -0.6, 0.9, -0.3, 66, -20, 4],
  [6.75, 330.2, 115.6, 42, -0.9, 0.9, -0.1, 38, 4, 2],
  [7.3, 330.2, 114.6, 42, -0.9, 0.9, -0.1, 42, 8, 4],
  [7.9, 330.2, 115.6, 42, -0.9, 0.9, -0.1, 38, 4, 2],
  [8.5, 287, 158, 34, -0.8, 0.5, -0.4, -26, 38, 0],
  [8.75, 275, 168, 37, -0.8, 0.4, -0.4, -42, -26, 0],
  [9.6, 298, 193, 20, -0.7, 0.5, -0.4, 48, 0, 0],
  [10.4, 281, 181, 32, -0.7, 0.6, -0.4, 26, 0, 0],
  [11.2, 278, 156, 18, -0.4, -0.7, -0.4, 78, -4, 0],
  [11.65, 267, 168, 22, -0.4, -0.8, -0.4, 72, 8, 0],
  [12.1, 278, 157, 18, -0.4, -0.7, -0.4, 78, -6, 0],
  [12.6, 267, 168, 22, -0.4, -0.8, -0.4, 72, 8, 0],
  [13.4, 265, 149, 45, -0.4, 1, -0.4, 72, -2, 0],
  [14.2, 257, 140, 48, -0.4, 1, -0.4, 97, -16, 0],
  [14.9, 263, 147, 45, -0.4, 1, -0.4, 94, 4, 0],
  [15.5, 256, 139, 48, -0.4, 1, -0.4, 98, -18, 0],
  [16.3, 265, 151, 43, -0.5, 1, -0.4, 75, 4, 0],
  [17.2, 282, 186, 30, -0.6, 0.7, -0.4, 42, 10, 0],
  [18, 300, 197, 18, -0.7, 0.5, -0.4, 54, 0, 0],
], [
  [0, 'rest'], [0.7, 'touch'], [3, 'touch'], [3.4, 'cup'], [4.5, 'cup'], [5, 'spill'], [5.9, 'spill'], [6.5, 'point'], [7.95, 'point'],
  [8.35, 'hold'], [8.45, 'hold'], [8.65, 'flick'], [9.2, 'rest'], [10.3, 'rest'], [10.9, 'point'], [12.7, 'point'], [13.4, 'spill'],
  [14.2, 'open'], [14.9, 'plead'], [15.5, 'open'], [16.4, 'rest'], [18, 'rest'],
])

/*
 * Brincadeira, mão de lá: mexe a água ao lado do corpo, vai à nuca, ergue a mecha para longe do pescoço e a solta de uma
 * vez; no fim se abre de palma para cima, junto com a de cá.
 */
const PLAY_FAR = clip(LAP, [
  [0, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [0.9, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [2, 420, 184, 22, 1, 0.3, -0.4, -1, 16, 0],
  [3, 428, 190, 24, 1, 0.3, -0.4, -27, 8, 8],
  [4, 417, 191, 26, 1, 0.3, -0.4, -4, 18, -8],
  [5.2, 424, 156, 18, 1, 0.6, -0.3, 62, 4, 0],
  [6.3, 409, 104, 14, 1, 0.5, -0.3, 76, 24, 0],
  [7.3, 423, 92, 13, 1, 0.6, -0.3, 94, 30, 0],
  [8.5, 443, 78, 13, 1, 0.6, -0.3, 97, 18, 0],
  [8.85, 450, 88, 13, 0.9, 0.8, -0.3, 70, -26, 0],
  [10, 428, 138, 16, 1, 0.6, -0.4, 62, 4, 0],
  [12.2, 415, 168, 20, 1, 0.5, -0.4, 28, 16, 0],
  [13.4, 436, 153, 28, 0.7, 1, -0.3, 74, -4, 0],
  [14.2, 444, 147, 33, 0.7, 1, -0.3, 92, -16, 0],
  [14.9, 436, 154, 28, 0.7, 1, -0.3, 84, 2, 0],
  [15.5, 446, 146, 33, 0.7, 1, -0.3, 94, -18, 0],
  [16.4, 422, 164, 22, 1, 0.6, -0.4, 62, 8, 0],
  [17.3, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
  [18, 398, 190, 16, 1, 0.1, -0.5, 31, 26, 0],
], [
  [0, 'press'], [0.9, 'press'], [2, 'rest'], [3, 'open'], [4, 'rest'], [5.1, 'flick'], [6.1, 'comb'], [7.2, 'hold'], [8.5, 'hold'],
  [8.75, 'flick'], [9.8, 'rest'], [12.2, 'rest'], [13.3, 'spill'], [14.2, 'open'], [14.9, 'plead'], [15.5, 'open'], [16.4, 'rest'], [17.4, 'press'], [18, 'press'],
])

const WASHING: Bath = {
  near: WASH_NEAR,
  far: WASH_FAR,
  // Baixa enquanto lava o cabelo, pende para a mecha que a mão torce e se ergue para chamar e sorrir.
  head: track([[0, 7], [6.2, 7], [7.8, 3], [9.4, 0], [11, -3], [12.8, -5], [14, 1], [15.4, 3], [16.6, 0], [18, 7]], LAP),
  water: { full: [2.2, 2.8, 4.5, 5.5], pour: [4.45, 4.75, 5.3, 5.8], wet: [5.2, 5.8, 8, 11.5], wring: [11.9, 12.2, 12.8, 13.2], stir: [0.2, 0.6, 2, 2.6] },
  fling: 8.5,
  dips: [0, 9.4],
  grabs: {
    near: [
      { when: [6, 6.4, 7.5, 7.9], from: 0.34, to: 0.86, slide: [6.1, 7.6], force: 0.75 },
      { when: [10.9, 11.3, 12.95, 13.3], from: 0.62, to: 0.72, slide: [11.8, 12.8], force: 1 },
    ],
    far: [{ when: [10, 10.5, 12.7, 13.1], from: 0.3, to: 0.82, slide: [10.2, 12.8], force: 0.9 }],
  },
  releases: { near: [7.7, 13.1], far: [12.9] },
  closed: [[-0.12, 0, 7.5, 7.62], [10.2, 10.25, 10.33, 10.42]],
  sly: [14, 14.2, 16, 16.2],
  comb: [6.7, 6.9, 8.2, 8.5],
  drum: [1.2, 1.7, 3.6, 4.2],
}
const PLAYING: Bath = {
  near: PLAY_NEAR,
  far: PLAY_FAR,
  // Olha os círculos na água, ergue o rosto para o punhado que escorre, encara o aluno no segredo e se vira para o bebê.
  head: track([[0, 7], [2, 4], [3.6, 1], [5, -3], [6.6, 2], [7.8, 1], [9, -2], [10.6, -5], [12.6, -6], [13.8, 0], [15, 3], [16.4, 2], [18, 7]], LAP),
  water: { full: [3.6, 4, 4.8, 5.8], sift: [4.7, 5, 5.7, 6.2], wet: [5, 5.6, 6.4, 9.4], stir: [0.7, 1, 2.8, 3.3] },
  fling: 8.65,
  dips: [0, 3.2, 9.5],
  grabs: { near: [], far: [{ when: [6.4, 7, 8.5, 8.7], from: 0.26, to: 0.36, slide: [6.8, 8.4], force: 0.9 }] },
  releases: { near: [], far: [8.7] },
  toss: 8.7,
  // Só piscadas.
  closed: [[2.6, 2.65, 2.73, 2.82], [9.3, 9.35, 9.43, 9.52], [11.8, 11.85, 11.93, 12.02], [16.6, 16.65, 16.73, 16.82]],
  sly: [6.4, 6.6, 8.1, 8.3],
  plea: [13, 13.25, 16, 16.25],
}
const BATHS = [WASHING, PLAYING]
export const BATH: Record<Side, Clip> = { near: chain(WASH_NEAR, PLAY_NEAR), far: chain(WASH_FAR, PLAY_FAR) }

/*
 * Carícia, sem censura: a mão de lá deixa o banho para a de cá e fica no quadril; no fim de cada ciclo (o trecho do
 * sorriso) sobe, alisa duas vezes a curva de baixo do seio do mesmo lado e volta, deixando-o à mostra de novo. O seio
 * cede sob a mão em SMIL (NureOnna.tsx), no mesmo relógio, por caressAt.
 */
export const caressAt = (t: number) => {
  const u = ((t % LAP) + LAP) % LAP
  return { reach: plateau(u, 11.5, 13, 16, 17.5), press: u > 13 && u < 16 ? (1 - cos(240 * (u - 13))) / 2 : 0 }
}
const HIP = [398, 190, 16, 1, 0.1, -0.5, 214, 26, 0]
// O começo de cada passada, rente à prega de baixo, e o alto dela, que empurra o seio para cima e para dentro.
const STROKE = [[404, 177, 22, 1, 0.5, -0.4, 196, 14, 6], [400, 169, 25, 1, 0.5, -0.4, 190, 20, 0]]
const STROKING = gripTrack([[0, 'press'], [11.4, 'press'], [12.4, 'rest'], [13, 'stroke'], [16, 'stroke'], [16.8, 'rest'], [17.6, 'press']], LAP)
const CARESS: Clip = {
  length: LAP,
  arm: (t) => {
    const { reach, press } = caressAt(t)
    return HIP.map((v, i) => lerp(v, lerp(STROKE[0][i], STROKE[1][i], press), reach))
  },
  // No alto de cada passada as pontas afundam de leve na pele.
  grip: (t) => mixGrip(STROKING(t), GRIPS.clutch, 0.3 * caressAt(t).press),
}
export const CARESSING: Record<Side, Clip> = { near: BATH.near, far: CARESS }

/** Ciclo que corre no instante t, o que veio antes e o que vem depois dele, e o tempo dentro dele. */
function lapOf(t: number) {
  const n = Math.floor(t / LAP)
  const bath = (k: number) => BATHS[(((n + k) % 2) + 2) % 2]
  return { bath: bath(0), before: bath(-1), after: bath(1), u: t - n * LAP, start: n * LAP }
}
const level = (w: Window | undefined, u: number) => (w ? plateau(u, ...w) : 0)

/** A água nas mãos agora: quanto há de cada coisa (0 a 1), há quanto tempo os dedos estalaram e os últimos mergulhos. */
export function waterAt(t: number) {
  const { bath: { water, fling, dips }, u, start } = lapOf(t)
  return {
    full: level(water.full, u), pour: level(water.pour, u), sift: level(water.sift, u),
    wet: level(water.wet, u), wring: level(water.wring, u), stir: level(water.stir, u),
    fling: u - fling,
    dips: dips.filter((at) => u >= at).map((at) => start + at),
  }
}
export type Hold = { along: number; force: number }
export function bathHold(side: Side, t: number): Hold {
  const { bath, u } = lapOf(t)
  const grab = bath.grabs[side].find(({ when }) => u > when[0] && u < when[3])
  return grab ? { along: lerp(grab.from, grab.to, ramp(u, ...grab.slide)), force: grab.force * level(grab.when, u) } : { along: 0.5, force: 0 }
}
/** Há quanto tempo cada mão soltou a mecha, contando as solturas do ciclo passado, que ainda balançam. */
export function bathReleases(side: Side, t: number) {
  const { bath, before, u } = lapOf(t)
  return [...bath.releases[side].filter((at) => u >= at).map((at) => u - at), ...before.releases[side].map((at) => u + LAP - at)]
}
/** Último instante em que a cabeleira de trás foi solta. */
export function bathToss(t: number) {
  const { bath, before, u, start } = lapOf(t)
  return bath.toss !== undefined && u >= bath.toss ? start + bath.toss : before.toss !== undefined ? start - LAP + before.toss : -LAP
}
export const bathHead = (t: number) => {
  const { bath, u } = lapOf(t)
  return bath.head(u)[0]
}
/** Rostos por cima do calmo: olhos fechados, o sorriso de canto e o pedido aflito. */
export function lureFace(t: number) {
  const { bath, after, u } = lapOf(t)
  const shut = [...bath.closed.map((w) => level(w, u)), ...after.closed.map((w) => level(w, u - LAP))]
  return { wash: clamp(Math.max(...shut)), sly: level(bath.sly, u), plea: level(bath.plea, u) }
}
/** Onde a mão de lá encosta no pente, para ele se mexer com ela. */
export const combNudge = (t: number) => {
  const { bath, u } = lapOf(t)
  return bath.comb ? 3.2 * level(bath.comb, u) * Math.sin((u - bath.comb[0]) * 5.6) : 0
}
export const bathDrum = (t: number) => {
  const { bath, u } = lapOf(t)
  return level(bath.drum, u)
}
