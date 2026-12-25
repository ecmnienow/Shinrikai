import type { Pt } from '../../battle/art'
import { cross, dot, lerp, minus, mix3, mixPt, plus, ramp, size, times, unit, type V3 } from '../body/kin'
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
export type Reach = { goal: V3; wrist: V3; pole: V3; turn: V3; curl: number[] }
export type Pose = {
  /** Deslocamento da bacia. */
  root: V3
  /** Giro do corpo inteiro sobre os pés plantados, em graus: positivo para a esquerda do quadro. */
  yaw: number
  /** Quanto o corpo já se virou de lado, de 0 a 1, e quanto as asas, que chegam depois. */
  side: number
  trail: number
  /** Quanto a asa de lá está recolhida contra o corpo, de 0 a 1. */
  furl: number
  /** Quanto ele baixou o focinho, de frente, para olhar adiante. */
  bow: number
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
export type Frame = Record<Bone, Mat> & { digits: Record<Side, [Mat, Mat][]>; yaw: number; side: number; bow: number; loose: number; stem: Mat; scruff: Mat; cap: Record<Side, Mat>; wing: Record<Side, Mat>; back: Record<Side, Mat>; flip: Record<Side, number> }
/** Por onde passa o eixo do giro: o meio da bacia. */
const PIVOT: V3 = [290, 0, -14]
export const turnBy = (yaw: number) => spin([0, 1, 0], -yaw)
const SPINE = ['spine', 'chest', 'collar', 'neck1', 'neck2', 'skull'] as const
const long = (b: Bone) => size(minus(BONES[b].to, BONES[b].from))

/** De que lado fica o cotovelo de cá com ele de lado. */
const NEAR_POLE: V3 = [0.9, 0.75, 0.15]
/** Leva o rumo a ao rumo b passando pela nossa frente, e não por dentro do corpo. */
function swept(a: V3, b: V3, u: number): V3 {
  const around = ([x, , z]: V3) => {
    const angle = Math.atan2(z, x)
    return angle < -Math.PI / 2 ? angle + 2 * Math.PI : angle
  }
  const [turn, tilt] = [lerp(around(a), around(b), u), lerp(Math.asin(a[1]), Math.asin(b[1]), u)]
  return [Math.cos(turn) * Math.cos(tilt), Math.sin(tilt), Math.sin(turn) * Math.cos(tilt)]
}
/** O lado das escamas do antebraço de cá, no desenho. */
const RIDGE = unit(cross(minus(BONES.foreR.to, BONES.foreR.from), [0, 0, 1]))
/** Vira o antebraço em volta do próprio eixo até as escamas ficarem para cima, como no desenho, para qualquer lado que ele aponte. */
function level(m: Mat, elbow: V3, v: V3, u: number): Mat {
  const across = (p: V3) => unit(minus(p, times(v, dot(p, v))))
  const [now, want] = [across(rotate(m, RIDGE)), across([0, -1, 0])]
  return about(spin(v, (Math.atan2(dot(cross(now, want), v), dot(now, want)) * u * 180) / Math.PI), elbow)
}
/** Vira a mão m em volta do pulso até o desenho dela ficar de frente para nós. */
function shown(m: Mat, wrist: V3, u: number): Mat {
  const [now, want]: V3[] = [unit(rotate(m, [0, 0, 1])), [0, 0, 1]]
  return mul(about(spin(unit(cross(now, want)), (Math.acos(Math.min(1, now[2])) * u * 180) / Math.PI), wrist), m)
}
export const mixed = (a: Mat, b: Mat, u: number): Mat => (u <= 0 ? a : u >= 1 ? b : a.map((v, i) => v + (b[i] - v) * u))
const bare = (m: Mat): Mat => m.map((v, i) => (i % 4 === 3 ? 0 : v))
/** Leva o ponto p do repouso para to, com o giro de m. */
const pinnedAt = (m: Mat, p: V3, to: V3) => mul(shift(to), mul(bare(m), shift(times(p, -1))))
const WING_ROOT: Record<Side, V3> = { L: lift(240, 190, -42), R: lift(400, 190, -42) }
/** De lado, quanto cada asa gira ao todo, em graus: a de cá recua para trás dele, e a de lá dá a volta por trás e aparece do avesso. */
const WING_TURN: Record<Side, number> = { L: 156, R: 14 }
/** Quanto a asa recolhida encolhe em volta do ombro, ao ir para trás do corpo e ao sair do outro lado, e para onde ela vai. */
const FURL = [0.72, 0.92]
const TUCK: Pt[] = [[64, 16], [150, -66]]
/** Quanto o tronco e a cabeça giram ao todo, com ele de lado; as pernas e a cauda, que já estão de lado no desenho, quase nada. */
export const TURNED = { legs: 26, torso: 79, head: 12 }
export function framed({ root, yaw, side, trail, furl, bow, turns, swell, breath, hands, feet }: Pose): Frame {
  const f = { digits: {}, yaw, side, bow, loose: ramp(side, 0, 0.4), cap: {}, wing: {}, back: {}, flip: {} } as Frame
  // As partes que o desenho só mostra de um lado seguem a junta delas, mas continuam com esse lado para nós.
  const { loose } = f
  const away = ramp(trail, 0, 0.4)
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
  f.scruff = mixed(f.collar, f.neck1, loose)
  for (const s of ['L', 'R'] as const) {
    const [x, y, z] = apply(f.collar, WING_ROOT[s])
    const net = lerp(TURNED.torso * trail, WING_TURN[s] * trail, s === 'L' ? 1 : away)
    f.wing[s] = mixed(f.collar, pinnedAt(mul(turnBy(net), mul(turnBy(-TURNED.torso * side), bare(f.collar))), WING_ROOT[s], [x, y, z * (1 - 0.7 * trail)]), side || trail ? 1 : 0)
    // Aberta e de quina ela seria uma lança ao lado do pescoço: recolhida, vai para trás do corpo.
    if (s === 'L' && furl) {
      const out = ramp(trail, 0.42, 0.62)
      // Ela só cresce perto do lugar: antes disso, a ponta de baixo penderia sozinha num vão do corpo ou sob a asa de cá.
      const held = furl * (2 - furl)
      const k = 1 - lerp(FURL[0], FURL[1], out) * held
      const [dx, dy] = mixPt(TUCK[0], TUCK[1], out)
      f.wing.L = mul(mul(shift([dx * held, dy * held, 0]), f.wing.L), about(grow([k, k, k]), WING_ROOT.L))
    }
    // Recolhida de todo, a de lá some: num ataque ou na queda a de cá pode não estar na frente dela.
    f.flip[s] = s === 'L' && furl > 0.97 ? 0 : Math.cos((net * Math.PI) / 180)
  }
  for (const s of ['L', 'R'] as const) {
    const [clav, arm, fore, hand] = [`clav${s}`, `arm${s}`, `fore${s}`, `hand${s}`] as Bone[]
    f[clav] = turned(f.collar, clav)
    const { goal: aimed, wrist, pole, turn, curl } = hands[s]
    const shoulder = apply(f[clav], BONES[arm].from)
    f.cap[s] = mixed(f[clav], pinnedAt(f.pelvis, BONES[arm].from, shoulder), loose)
    // A mão segue o peito só em parte: ela tem o peso dela.
    const [front, aside] = [mix3(apply(stand, wrist), apply(f.chest, wrist), 0.7), plus(aimed, minus(wrist, WRIST[s]))]
    const full = long(arm) + long(fore)
    const near = 0.86 * full
    const solve = (at: V3, toward: V3) => {
      const wish = minus(at, shoulder)
      const far = size(wish)
      // Perto do braço esticado ele cede aos poucos: no limite seco, o cotovelo daria um tranco.
      const goal = plus(shoulder, times(wish, far > near ? (near + (full - near) * (1 - Math.exp((near - far) / (full - near)))) / far : 1))
      const joint = bend(shoulder, goal, long(arm), long(fore), rotate(stand, toward))
      return [joint, unit(minus(goal, joint))]
    }
    let [elbow, axis] = solve(s === 'L' ? mix3(front, aside, ramp(side, 0, 1)) : front, pole)
    if (s === 'R' && side) {
      // O de cá troca de rumo: levado em linha reta, o pulso passaria rente ao ombro, e o antebraço daria a volta num estalo.
      const [joint, ahead] = solve(aside, NEAR_POLE)
      const u = ramp(side, 0.04, 0.96)
      elbow = plus(shoulder, times(unit(mix3(minus(elbow, shoulder), minus(joint, shoulder), u)), long(arm)))
      axis = swept(axis, ahead, u)
    }
    const tip = plus(elbow, times(axis, long(fore)))
    f[arm] = aim(f.cap[s], BONES[arm].from, BONES[fore].from, shoulder, elbow)
    f[fore] = aim(f[arm], BONES[fore].from, BONES[hand].from, elbow, tip)
    if (s === 'R' && side) f[fore] = mul(level(f[fore], elbow, axis, ramp(side, 0, 0.25)), f[fore])
    f[hand] = mul(f[fore], about(euler(turn), BONES[hand].from))
    // A de lá, de lado, penderia para trás: o desenho é chato, e as garras virariam tiras. Um resto do balanço fica.
    if (s === 'L' && side) f[hand] = shown(f[hand], tip, 0.85 * ramp(side, 0.05, 0.35))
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
  // As costas em que a membrana se prende vão com a asa: presas ao tronco, que gira mais, elas se rasgariam.
  f.back = { L: mixed(f.chest, f.wing.L, away), R: mixed(f.chest, f.wing.R, away) }
  for (const b of ['neck1', 'neck2'] as const) f[b] = mul(f[b], about(grow([1 + swell[b], 1, 1 + 1.6 * swell[b]]), mix3(BONES[b].from, BONES[b].to, 0.5)))
  f.spine = mul(f.spine, about(grow([1 - 0.014 * breath, 1, 1 - 0.05 * breath]), BONES.spine.from))
  return f
}
