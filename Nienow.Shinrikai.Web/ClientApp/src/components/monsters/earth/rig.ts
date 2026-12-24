import bones from './bones.json'
import { PHASE, type Foot, type Gait, type Limb } from './gait'
import type { Act } from './motion'
import { about, ACROSS, add, apply, bend, between, clamp, euler, lerp, matrixOf, mix, mul, project, qmul, RAD, size, slerp, smooth, sub, TAU, turn, type Affine, type Frame, type Plane, type V3 } from './space'

/*
 * Esqueleto do dragão da terra: dá, para um instante, a matriz de cada peça do desenho. Zero é a pose do desenho aprovado: de pé,
 * com peso nas quatro patas. As peças giram inteiras com o osso delas, sem esticar.
 */
export interface Piece extends Plane {
  /** tipo:membro:número; é por ela que a peça acha o osso. */
  key: string
  /** Onde cai ao longo da espinha (0 na nuca, 1 na ponta da cauda). */
  u: number
  /** De que osso é a placa: um ponto da espinha, ou a fileira (step, de baixo para cima) no ombro ou na coxa. */
  tag: { u?: number; limb?: Limb; step?: number } | null
}
type Side = 'N' | 'F'
const { sin, cos, min, floor, hypot, asin, atan2 } = Math
const spine = bones.spine as V3[]
const limbs = bones.limbs as unknown as Record<Limb, { axis: V3[]; toes: V3[][]; claws: V3[] }>
const wings = bones.wings as unknown as Record<Side, { arm: V3[]; count: number; bands: number }>
const last = spine.length - 1

/** Peito, na espinha: a partir dele o corpo é somado para os dois lados. */
const CHEST = 0.36
const GROUND = 640
const HINGE: V3 = [907, 296, 0]
const NAPE: V3 = [872, 262, 0]
/** Do pé da asa, na espinha, e o pulso, ao longo do braço dela. */
const WING = 0.41
const WRIST = 0.5

const on = (axis: V3[], s: number): V3 => {
  const f = clamp(s) * (axis.length - 1)
  const i = min(axis.length - 2, floor(f))
  return mix(axis[i], axis[i + 1], f - i)
}
const nearest = (axis: V3[], p: V3) => axis.reduce((best, q, i) => (size(sub(q, p)) < size(sub(axis[best], p)) ? i : best), 0) / (axis.length - 1)

/** Raiz, junta do meio e tornozelo de cada perna, e a que distância dele fica a bola do pé. */
const JOINTS = Object.fromEntries((Object.entries({
  foreN: [[585, 350, 88], [517, 512, 128], [541, 594, 126], 46],
  foreF: [[635, 350, -88], [601, 512, -128], [625, 594, -126], 46],
  hindN: [[320, 418, 60], [350, 506, 100], [284, 594, 102], 40],
  hindF: [[296, 418, -60], [288, 506, -100], [222, 594, -102], 40],
}) as [Limb, [V3, V3, V3, number]][]).map(([name, [root, mid, end, reach]]) => [name, {
  root, mid, end,
  ball: [end[0] + reach, GROUND, end[2]] as V3,
  a: size(sub(mid, root)),
  b: size(sub(end, mid)),
  sMid: nearest(limbs[name].axis, mid),
  sEnd: nearest(limbs[name].axis, end),
}])) as Record<Limb, { root: V3; mid: V3; end: V3; ball: V3; a: number; b: number; sMid: number; sEnd: number }>
const NAMES = Object.keys(JOINTS) as Limb[]
/** Quanto cada pata avança quando ele deita; a de lá, menos, para o alto da canela não sair de trás da barriga. */
const SPLAY: Record<Limb, number> = { foreN: 1, foreF: 0.3, hindN: -0.35, hindF: -0.35 }

/** Grossura da carne por baixo das peças, na espinha e na perna: aparece escura onde uma junta abre, em vez do cenário. */
const FLESH = {
  trunk: [[0.03, 22], [0.08, 28], [0.14, 36], [0.2, 44], [0.26, 54], [0.32, 68], [0.38, 86], [0.48, 88], [0.58, 92], [0.66, 90], [0.75, 64], [0.85, 32], [0.95, 20]],
  limb: [[0.42, 46], [0.55, 44], [0.68, 38], [0.8, 34], [0.9, 30], [0.98, 28]],
}
export type Core = [x: number, y: number, width: number][]
export interface Pose {
  matrices: Affine[]
  cores: Record<Limb | 'trunk', Core[]>
  feet: Record<Limb, Foot & { at: [number, number, number] }>
  skull: Affine
  jaw: Affine
}

/** Quadros da espinha: o giro acumulado em cada amostra e a posição, somando os trechos a partir do peito. */
function spineOf(root: V3, turns: (u: number) => Frame['q']) {
  const q = spine.map((_, i) => turns(i / last))
  const at = new Array<V3>(last + 1)
  const mid = Math.round(CHEST * last)
  at[mid] = root
  for (let i = mid + 1; i <= last; i++) at[i] = add(at[i - 1], turn(slerp(q[i - 1], q[i], 0.5), sub(spine[i], spine[i - 1])))
  for (let i = mid - 1; i >= 0; i--) at[i] = add(at[i + 1], turn(slerp(q[i + 1], q[i], 0.5), sub(spine[i], spine[i + 1])))
  return (u: number): Frame => {
    const f = clamp(u) * last
    const i = min(last - 1, floor(f))
    return { rest: mix(spine[i], spine[i + 1], f - i), at: mix(at[i], at[i + 1], f - i), q: slerp(q[i], q[i + 1], f - i) }
  }
}

/** t em segundos; air, a fase da respiração; act, o que a batalha soma à pose. */
export function pose(pieces: Piece[], t: number, gait: Gait, air: number, act: Act): Pose {
  const go = gait.speed
  const w = gait.walk * TAU
  const fore = w - PHASE.foreN * TAU
  const feet = gait.feet()
  const breath = sin(air)
  const slow = (period: number, shift = 0) => sin((t * TAU) / period + shift)

  // O peito cede logo depois de cada pata da frente pousar; a garupa, depois de cada pata de trás.
  const dip = (limb: Limb) => cos(2 * (w - PHASE[limb] * TAU) - 1)
  const chestY = go * (6 * dip('foreN') + 3) - 1.6 * breath + act.limp * 9 * feet.foreN.load * go + act.chest[1]
  const rumpY = go * (5 * dip('hindN') + 3) + act.rump
  const sway = go * 8 * cos(fore - 0.9)
  const roll = go * -1.7 * cos(fore - 0.9)
  const yaw = go * 2.1 * sin(fore)
  const pitch = go * 0.8 * sin(2 * fore - 0.6) + 0.35 * breath + act.pitch
  const middle = (chestY - rumpY) / 262 / RAD
  const calm = 1 - act.fury
  const neck = go * -2.6 * dip('foreN') + calm * 1.5 * slow(7.3) + 0.9 * breath + act.neck
  const look = calm * (3.4 * slow(9.1, 0.8) + 1.6 * slow(5.3)) - yaw * 0.8
  const tail = (u: number) => {
    const k = smooth(0.6, 1, u) * act.alive
    return [(go * 4.6 * sin(w * 2 - 5.2 * k - 1) + 2.6 * slow(5.7, -2.6 * k) - 2) * k + act.tail * smooth(0.6, 1, u), (go * 13 * sin(w - 2.6 * k + 0.6) + 7 * slow(6.4, -2.2 * k)) * k]
  }
  const body = spineOf(add(on(spine, CHEST), [act.chest[0], chestY, sway]), (u) => {
    const front = smooth(0.31, 0.02, u)
    const back = smooth(0.4, 0.56, u)
    const belly = smooth(0.38, 0.45, u) * (1 - smooth(0.52, 0.6, u))
    const base = smooth(0.35, 0.09, u)
    const [tz, ty] = tail(u)
    return euler(roll * (1 - 1.7 * back), yaw * (1 - 2 * back) + look * 0.45 * front + ty, pitch * (1 - back) + neck * front + act.droop * base + middle * belly * 1.5 + tz)
  })
  const trunk = (u: number): Frame => ({ ...body(u), grow: 0.017 * breath * act.lungs * smooth(0.08, 0.3, u) * (1 - smooth(0.46, 0.62, u)) })
  const skull = about(body(0), NAPE, euler(calm * 1.4 * slow(8.2, 2), look * 0.6, -0.75 * neck * act.alive + calm * 1.6 * slow(6.1, 1.1) + 1.2 * breath + act.head))
  const jaw = about(skull, HINGE, euler(0, 0, 1.6 + 1.6 * breath + act.jaw))
  const throat: Frame = { rest: HINGE, at: mix(apply(body(0.02), HINGE), apply(jaw, HINGE), 0.5), q: slerp(body(0.02).q, jaw.q, 0.4) }

  const legs = Object.fromEntries(NAMES.map((name) => {
    const j = JOINTS[name]
    const front = name.startsWith('fore')
    const f = { ...feet[name] }
    if (name === 'foreN' && act.hoof) {
      const { k, x, y, pitch, toes } = act.hoof
      Object.assign(f, { x: lerp(f.x, x, k), y: lerp(f.y, y, k), pitch: lerp(f.pitch, pitch, k), toes: y < -1 ? lerp(f.toes, toes, k) : f.toes, load: f.load * (1 - clamp(-y / 40) * k) })
    }
    const seat = body(front ? CHEST : 0.6)
    // Na tela o chão corre reto e por igual: a passada vai nessa direção e desconta a perspectiva, senão a pata patina.
    const stride = mul(ACROSS, (f.x + act.splay * SPLAY[name]) / project(j.ball)[2])
    // A escápula corre sob a couraça: avança com a passada e cai quando a perna perde o peso.
    const slide: V3 = [f.x * (front ? 0.17 : 0.05), (front ? 9 : 5) * (1 - f.load), 0]
    const hung = add(apply(seat, j.root), slide)
    const foot: Frame = { rest: j.ball, at: add(j.ball, add(stride, [0, f.y, 0])), q: euler(0, 0, f.pitch) }
    const end = apply(foot, j.end)
    // Perto de esticar toda, a perna puxa o ombro para baixo em vez de estalar o joelho.
    const d = size(sub(end, hung))
    const over = d - (j.a + j.b) * 0.965
    const root = add(hung, mul(sub(end, hung), (over > 7 ? over : over > -7 ? (over + 7) ** 2 / 28 : 0) / d))
    const mid = bend(root, end, j.a, j.b, sub(j.mid, mix(j.root, j.end, j.a / (j.a + j.b))))
    const upper: Frame = { rest: j.root, at: root, q: qmul(between(turn(seat.q, sub(j.mid, j.root)), sub(mid, root)), seat.q) }
    const lower: Frame = { rest: j.mid, at: mid, q: qmul(between(turn(upper.q, sub(j.end, j.mid)), sub(end, mid)), upper.q) }
    return [name, { j, f, seat, slide, foot, upper, lower }]
  })) as Record<Limb, { j: (typeof JOINTS)[Limb]; f: Foot; seat: Frame; slide: V3; foot: Frame; upper: Frame; lower: Frame }>

  /** Pele da perna em s: mistura os dois ossos em volta de cada junta, para dobrar como carne e não como dobradiça. */
  const skin = (name: Limb, s: number): Frame => {
    const { j, upper, lower, foot } = legs[name]
    const rest = on(limbs[name].axis, s)
    const knee = smooth(j.sMid - 0.2, j.sMid + 0.2, s)
    const heel = smooth(j.sEnd - 0.24, j.sEnd + 0.08, s)
    return { rest, at: mix(mix(apply(upper, rest), apply(lower, rest), knee), apply(foot, rest), heel), q: slerp(slerp(upper.q, lower.q, knee), foot.q, heel) }
  }
  const toe = (name: Limb, i: number): Frame => {
    // Os quatro dobram na mesma linha: com um eixo cada um, abririam vão entre si.
    const { foot, f } = legs[name]
    const { toes, claws } = limbs[name]
    const root: V3 = [toes.reduce((a, q) => a + q[1][0], 0) / 4, toes[i][1][1], toes[i][1][2]]
    const at = apply(foot, root)
    // Giro em que a garra encosta no chão: apoiado, o dedo fica nele enquanto o calcanhar sobe; no ar, não passa dele. Vale o do
    // dedo comprido para os quatro: o que aponta para quem olha giraria de estalo.
    const [dx, dy] = sub(claws[2], root)
    const touch = (asin(clamp((claws[2][1] - at[1]) / hypot(dx, dy), -1, 1)) - atan2(dy, dx)) / RAD
    return { rest: root, at, q: euler(0, 0, min(f.toes, touch)) }
  }
  /** Placas do ombro e da coxa: as de cima seguem o tronco, as de baixo, o osso; ao pousar, batem umas nas outras. */
  const pad = (limb: Limb, step: number, id: number): Frame => {
    const { j, f, upper, seat, slide } = legs[limb]
    const k = [1, 0.88, 0.6, 0.32][step]
    const step1 = f.planted ? 1.5 * Math.exp(-5 * f.since) * sin(26 * f.since + id) * f.load : 0
    return { rest: j.root, at: add(apply(seat, j.root), mul(slide, 0.4 + 0.6 * k)), q: qmul(euler(0, 0, step1 + act.knock * sin(id * 2.4)), slerp(seat.q, upper.q, k)) }
  }
  const arms = Object.fromEntries((['N', 'F'] as const).map((side) => {
    const { arm } = wings[side]
    const n = arm.length - 1
    const base = body(WING)
    const late = side === 'N' ? 0 : 1.1
    const q = arm.map((_, i) => {
      const s = i / n
      const swing = go * 3.1 * sin(2 * fore - 1.3 - 2.6 * s) + act.lungs * 1.7 * slow(5.1, -1.8 * s + late) + act.wing * (0.4 + s)
      return qmul(euler(0, go * 2.4 * sin(w - 2 * s + late) * s, swing * smooth(0, 0.35, s)), base.q)
    })
    const at = [apply(base, arm[0])]
    for (let i = 1; i <= n; i++) at.push(add(at[i - 1], turn(q[i], sub(arm[i], arm[i - 1]))))
    return [side, (s: number): Frame => {
      const f = clamp(s) * n
      const i = min(n - 1, floor(f))
      return { rest: mix(arm[i], arm[i + 1], f - i), at: mix(at[i], at[i + 1], f - i), q: slerp(q[i], q[i + 1], f - i) }
    }]
  })) as Record<Side, (s: number) => Frame>

  const frameOf = ({ key, u, tag }: Piece): Frame => {
    const [kind, a, b] = key.split(':')
    const k = Number(b)
    switch (kind) {
      case 'plate': return tag?.limb ? pad(tag.limb, tag.step!, Number(a)) : trunk(tag!.u!)
      case 'band': case 'hide': return trunk(u)
      case 'club': return body(1)
      case 'skin': return skin(a as Limb, 0.3 + (0.63 * (k + 0.5)) / 12)
      case 'foot': return legs[a as Limb].foot
      case 'toe': case 'claw': return toe(a as Limb, k)
      case 'ring': return arms[a as Side]((k + 0.4) / wings[a as Side].count)
      case 'hook': {
        const { bands, count } = wings[a as Side]
        return arms[a as Side]((bands + ((k + 0.5) / 6) * (count - bands)) / count)
      }
      case 'blade': case 'web': {
        const wrist = arms[a as Side](WRIST)
        return about(wrist, wrist.rest, euler(0, 0, go * 2.6 * sin(2 * fore - 3.4) + 1.4 * slow(4.3)))
      }
      case 'jaw': return jaw
      case 'throat': return throat
      default: return skull
    }
  }

  const seen = (p: V3, width: number): Core[number] => {
    const [x, y, k] = project(p)
    return [x, y, width * k]
  }
  const cores = {
    trunk: [FLESH.trunk.map(([u, width]) => seen(add(body(u).at, [0, 26 * smooth(0.32, 0.42, u) * (1 - smooth(0.52, 0.62, u)) - 14 * smooth(0.58, 0.66, u), 0]), width))],
    ...Object.fromEntries(NAMES.map((name) => {
      const k = name.startsWith('fore') ? 1 : 0.82
      const heel = apply(legs[name].foot, on(limbs[name].axis, 0.97))
      return [name, [FLESH.limb.map(([s, width]) => seen(skin(name, s).at, width * k)), ...limbs[name].toes.map((axis, i) => {
        const f = toe(name, i)
        return [seen(heel, 25 * k), seen(f.at, 17 * k), seen(apply(f, axis[2]), 13 * k)]
      })]]
    })),
  } as Pose['cores']

  const matrices = pieces.map((p) => matrixOf(p, frameOf(p)))
  const of = (key: string) => matrices[pieces.findIndex((p) => p.key === key)]
  return {
    matrices,
    cores,
    feet: Object.fromEntries(NAMES.map((name) => [name, { ...legs[name].f, at: project([legs[name].foot.at[0] - 6, GROUND, legs[name].foot.at[2]]) }])) as Pose['feet'],
    skull: of('skull'),
    jaw: of('jaw'),
  }
}
