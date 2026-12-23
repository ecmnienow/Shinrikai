import { add, angleOf, dist, polar, samples, type Pt } from '../../../battle/art'
import { go } from '../../parts/Mech'
import { lerp } from '../../parts/Skeleton'
import type { On } from '../sangoki/armor/vertebra'

/*
 * Medidas da pose do Nigōki: sentado sobre as patas de trás, de peito erguido e asa armada. As camadas de baixo
 * (under, bones, systems) saem daqui, para terem a silhueta da armadura.
 */
export const REACTOR: Pt = [283, 211.5]
export const HIP: Pt = [182.5, 281]

// ——— Pescoço e cauda ———
/** Junta da cadeia: o ponto no eixo e a largura dali até o dorso (up) e até o ventre (down). */
type Node = { at: Pt; up: number; down: number }
const node = (x: number, y: number, up: number, down: number): Node => ({ at: [x, y], up, down })
/** Da cernelha à nuca: a última é a da cabeça. */
export const NECK_NODES = [node(326, 186, 38, 44), node(322, 166, 40, 40), node(314, 147, 35, 36), node(307, 128, 30, 33), node(304, 107, 28, 29), node(312, 87, 26, 24)]
/** Da garupa ao ferrão. */
export const TAIL_NODES = [node(106, 326, 24, 24), node(84, 342, 23, 29), node(71, 360, 23, 28), node(76, 383, 26, 28), node(92, 398, 25, 19), node(107, 402, 24, 15), node(127, 402, 21, 14), node(152, 399, 13, 9.6), node(179, 395.4, 9, 5.8), node(204, 392.6, 5.6, 3), node(243, 398, 0.6, 0.6)]
/**
 * Ponto de cada vértebra: u de uma junta (0) à seguinte (1), com a gola em arco (bow), e v do dorso (-1) ao ventre (1); back
 * é o lado do dorso.
 */
const chain = (nodes: Node[], back: 1 | -1, bow: number) => {
  const normals = nodes.map((_, i) => {
    const [a, b] = [nodes[Math.max(0, i - 1)].at, nodes[Math.min(nodes.length - 1, i + 1)].at]
    return polar(1, angleOf(a, b) - 90 * back)
  })
  return nodes.slice(0, -1).map((a, i): On => (s, v) => {
    const b = nodes[i + 1]
    const u = s - bow * (1 - v * v)
    const w = v < 0 ? a.up + (b.up - a.up) * u : a.down + (b.down - a.down) * u
    const [nx, ny] = lerp(normals[i], normals[i + 1], u)
    return add(lerp(a.at, b.at, u), [-nx * w * v, -ny * w * v])
  })
}
/** Eixos retos do esqueleto, um por vértebra: t de uma junta (0) à seguinte (1) e d em unidades, do dorso (negativo) ao ventre. */
export type Axis = (t: number, d: number) => Pt
const axes = (ps: Pt[], back: 1 | -1) => ps.slice(0, -1).map((a, i): Axis => (t, d) => go(lerp(a, ps[i + 1], t), angleOf(a, ps[i + 1]), 0, d * back))
export const NECK_AXES = axes(NECK_NODES.map((n) => n.at), 1)
/** Dorso, da cernelha à bacia. */
const DORSAL_NODES: Pt[] = [[325, 184], [302, 172], [283, 176.6], [266, 186.6], [251, 200], [237, 216], [224, 233], [210, 249], [194, 262], [175, 272.6]]
export const DORSAL_AXES = axes(DORSAL_NODES, -1)
export const SACRAL_AXES = axes([[175, 272.6], [154, 285], [132, 303], [106, 326]], -1)
/** Esterno, da garganta ao ventre; aqui o lado de dentro do corpo é o positivo. */
export const STERNAL_AXES = axes([[362, 190], [377, 199], [388, 214], [391.4, 231], [383, 247], [365, 258], [344, 266], [322, 274], [300, 281.6], [280, 289]], 1)
export const TAIL_AXES = axes(TAIL_NODES.map((n) => n.at), -1)
export const NECK_ON = chain(NECK_NODES, 1, 0.3)
export const TAIL_ON = chain(TAIL_NODES, -1, 0.24)

// ——— Tronco ———
const BACK: Pt[] = [[292, 157], [272, 163], [255, 173], [240, 187], [226, 204], [213, 221], [199, 238], [183, 251], [165, 262]]
const BELLY: Pt[] = [[389, 220], [385, 241], [368, 256], [345, 266], [319, 274], [296, 283], [270, 294], [246, 301], [222, 306]]
const along = (ps: Pt[], u: number) => {
  const i = Math.min(ps.length - 2, Math.max(0, Math.floor(u * (ps.length - 1))))
  return lerp(ps[i], ps[i + 1], u * (ps.length - 1) - i)
}
/** Ponto do tronco: u do pescoço (0) à garupa (1), v do dorso (0) ao ventre (1); as costelas fazem barriga para trás. */
export const body: On = (u, v) => add(lerp(along(BACK, u), along(BELLY, u), v), polar(7 * Math.sin(Math.PI * v) * (1 - u), 160))

/**
 * Degrau em que cai cada anel da carcaça do tronco, do peito à garupa: abre pela cintura, e o peito cai inteiro no degrau em que os
 * ossos do ombro aparecem por cima dele. O osso da beira de cada um, no dorso e no esterno, só entra com ele: furaria a carcaça fechada.
 */
export const RING_FALLS = [12, 12, 12, 12, 11, 10, 10, 9]

// ——— Patas, da raiz ao nó dos dedos ———
export type LimbName = 'near' | 'far' | 'haunch' | 'farHind'
export const LIMBS: Record<LimbName, Pt[]> = {
  near: [[290, 218], [278, 291], [300, 364], [313, 394]],
  far: [[360, 232], [364, 289], [391, 358], [405, 386]],
  haunch: [HIP, [208, 293], [165, 351], [133, 383]],
  farHind: [[214, 292], [243, 330], [204, 366], [226, 383]],
}
/** Degrau em que cada garra blindada cai e a de osso aparece, junto com o pé; o de trás de cá (shank) não tem garra blindada: a cauda o cobre. */
export const CLAW_FALLS = { clawN0: 15, clawN1: 15, clawN2: 15, clawN3: 15, clawF0: 9, clawF1: 9, clawF2: 9, clawF3: 9, clawH: 8, hook: 8, shank: 13 }
/**
 * Mão de lá: a de cá na escala dela e com a profundidade espelhada, porque é a outra mão do bicho, e não uma cópia. O polegar (0), que
 * na de cá fica no fundo, vem para a frente; dos outros três, o que pisa mais perto de quem olha passa para trás.
 */
const ACROSS: Pt[] = [[17, 7], [0, -7], [0, -3], [0, 4]]
export const FAR_HAND = 0.9
export const toFar = (digit?: number) => ([x, y]: Pt): Pt => {
  // Os dedos saem do mesmo carpo e se afastam até a raiz da garra.
  const apart = Math.min(1, Math.max(0, (y - 374) / 20))
  const [dx, dy] = digit == null ? [0, 0] : ACROSS[digit]
  const [near, far] = [LIMBS.near[3], LIMBS.far[3]]
  return [far[0] + (x - near[0]) * FAR_HAND + dx * apart, far[1] + (y - near[1]) * FAR_HAND + dy * apart]
}
/** Degrau em que a cauda perde a carcaça que escondia o pé de trás de cá: a luva e as garras dele entram aí. */
export const FOOT_SHOWS = 8
const NEAR_TOES: Pt[][] = [[[304, 388], [290, 391], [277, 401]], [[310, 390], [308, 402]], [[316, 388], [326, 391], [333, 398]], [[320, 384], [338, 386], [351, 395]]]
/** Dedos, do nó da pata à raiz de cada garra; nas mãos, o polegar primeiro. */
export const TOES: Record<'near' | 'far' | 'shank' | 'farHind', Pt[][]> = {
  near: NEAR_TOES,
  far: NEAR_TOES.map((ps, digit) => ps.map(toFar(digit))),
  shank: [[[142, 381.6], [156, 386.4], [169, 388.6]], [[137, 385.6], [149, 392], [159.6, 394.6]], [[131, 388], [138.6, 396], [147.4, 399]]],
  farHind: [[[222, 380], [232, 382], [242, 384]], [[218, 384], [228, 388]]],
}
/** Meia largura da pata em cada junta, para trás e para a frente dela. */
export const GIRTH: Record<LimbName, [number, number][]> = {
  near: [[19, 17], [27, 14], [18, 9], [11, 8]],
  far: [[19, 16], [23, 13], [16, 9], [11, 7]],
  haunch: [[34, 30], [22, 20], [14, 15], [8, 7]],
  farHind: [[24, 22], [15, 9], [8, 6], [7, 5]],
}

// ——— Asa ———
export const WING = {
  shoulder: [250, 188] as Pt, elbow: [161, 148] as Pt, wrist: [160, 53] as Pt, spur: [159, 229] as Pt, spurRoot: [187, 188] as Pt,
  /** Dedos, do punho à ponta. */
  fingers: [
    [[158, 36], [132, 33], [98, 30], [64, 40]],
    [[150, 44], [104, 60], [66, 87], [41, 114], [31, 132]],
    [[155, 57], [124, 89], [80, 141], [50, 193], [35, 248], [35, 297]],
    [[161, 62], [144, 116], [127, 169], [112, 217], [108, 247]],
  ] as Pt[][],
}

const pointAt = (ps: Pt[], t: number): Pt => {
  const lens = ps.slice(1).map((p, i) => dist(ps[i], p))
  let left = t * lens.reduce((sum, l) => sum + l, 0)
  const i = lens.findIndex((l) => {
    if (left <= l) return true
    left -= l
    return false
  })
  return i < 0 ? ps[ps.length - 1] : lerp(ps[i], ps[i + 1], left / lens[i])
}
/** Trecho de uma linha quebrada, de t0 a t1 do comprimento dela, em n passos. */
export const stretch = (ps: Pt[], t0: number, t1: number, n = 6) => samples(n).map((s) => pointAt(ps, t0 + (t1 - t0) * s))
/** Faixa de meia largura w (do começo ao fim) em volta de uma linha. */
export const ribbon = (ps: Pt[], w: (u: number) => number, a = -1, b = 1) => {
  const side = (k: number) => ps.map((p, i) => go(p, angleOf(ps[Math.max(0, i - 1)], ps[Math.min(ps.length - 1, i + 1)]), 0, k * w(i / (ps.length - 1))))
  return [side(a), side(b)] as const
}
