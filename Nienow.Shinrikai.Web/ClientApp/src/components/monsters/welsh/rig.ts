import type { Limb } from '../parts/gait'
import { LIMBS } from '../parts/gait'
import { add, apply, bend, between, clamp, euler, lerp, mix, mul, qmul, RAD, size, slerp, smooth, sub, TAU, turn, type Frame, type Quat, type V3 } from '../parts/space'
import { HEAD, LEGS, SPINE, WINGS, WING_NAMES, type Wing } from './bones'
import { PHASE, type Foot, type Gait } from './gait'
import type { Act } from './motion'

/*
 * Para um instante, o quadro em 3D de cada osso: a malha (mesh.ts) segue esses quadros. O eixo é um só, da nuca à ponta da cauda; as
 * patas são resolvidas do pé para cima, e as asas, do ombro para fora.
 */
const { sin, cos, PI, hypot, abs, round } = Math

// ---- eixo do corpo, reamostrado por comprimento ----
export const LINKS = 96
export const AXIS: V3[] = (() => {
  const curve = SPINE.slice(0, -1).flatMap((b, i) => {
    const [a, c, d] = [SPINE[Math.max(0, i - 1)], SPINE[i + 1], SPINE[Math.min(SPINE.length - 1, i + 2)]]
    return Array.from({ length: 12 }, (_, s) => {
      const t = s / 12
      return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))
    })
  }).concat([SPINE[SPINE.length - 1]])
  const run = [0]
  for (let i = 1; i < curve.length; i++) run.push(run[i - 1] + hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]))
  return Array.from({ length: LINKS }, (_, k): V3 => {
    const at = (k / (LINKS - 1)) * run[run.length - 1]
    let i = 1
    while (i < run.length - 1 && run[i] < at) i++
    const t = (at - run[i - 1]) / (run[i] - run[i - 1])
    return [lerp(curve[i - 1][0], curve[i][0], t), lerp(curve[i - 1][1], curve[i][1], t), 0]
  })
})()
/** Posição no eixo (0 na nuca, 1 na ponta da cauda) do ponto de x dado. */
const along = (x: number) => AXIS.reduce((best, p, i) => (abs(p[0] - x) < abs(AXIS[best][0] - x) ? i : best), 0) / (LINKS - 1)
const [CHEST, RUMP, TAIL] = [1330, 1075, 960].map(along)
const ROOT = round(CHEST * (LINKS - 1))
const BONES = Object.fromEntries(LIMBS.map((limb) => {
  const { root, mid, end, x } = LEGS[limb]
  return [limb, { a: size(sub(mid, root)), b: size(sub(end, mid)), u: along(x) }]
})) as Record<Limb, { a: number; b: number; u: number }>
const PERCH = Object.fromEntries(WING_NAMES.map((name) => [name, along(WINGS[name].x)])) as Record<Wing, number>

/** Um osso preso ao pai na junta dada, com um giro a mais. */
const hang = (parent: Frame, joint: V3, q: Quat): Frame => ({ rest: joint, at: apply(parent, joint), q: qmul(parent.q, q) })
const halfway = (a: Frame, b: Frame, t: number, joint: V3): Frame => ({ rest: joint, at: mix(apply(a, joint), apply(b, joint), t), q: slerp(a.q, b.q, t) })

export interface LegFrames { foot: Frame; toes: Frame; shank: Frame | null; upper: Frame; lower: Frame; hip: Frame; shoulder: Frame; step: Foot }
interface WingFrames { base: Frame; arm: Frame; fore: Frame; fingers: Frame[] }
/** Batida de cada asa, já com o atraso dela. */
export type Beats = Record<Wing, Pick<Act, 'lift' | 'tilt' | 'fold' | 'air' | 'wilt'>>
export interface Pose { spine: Frame[]; skull: Frame; jaw: Frame; hinge: Frame; legs: Record<Limb, LegFrames>; wings: Record<Wing, WingFrames> }

/** A pata do ataque, por cima da que a marcha deu. */
function lifted(foot: Foot, act: Act, limb: Limb): Foot {
  const paw = act.paws[limb]
  const x = foot.x + act.splay * (limb.startsWith('fore') ? 1 : 0.55)
  if (paw === undefined || paw.k === 0) return { ...foot, x }
  return { ...foot, x: lerp(x, paw.x, paw.k), y: lerp(foot.y, paw.y, paw.k), heel: lerp(foot.heel, paw.heel, paw.k), toes: lerp(foot.toes, paw.toes, paw.k), load: foot.load * (1 - paw.k * clamp(-paw.y / 30)), planted: foot.planted && paw.k < 0.5 }
}

/** air é a fase da respiração, em radianos. */
export function pose(t: number, gait: Gait, air: number, act: Act, beats: Beats): Pose {
  const walk = gait.speed
  const w = gait.walk * TAU
  const front = w - PHASE.foreN * TAU
  const { roar, coil, alive } = act
  const slow = (period: number, phase = 0) => alive * sin((t * TAU) / period + phase)
  const breath = (sin(air) * (1 - 0.8 * clamp(roar)) + 1.5 * clamp(roar)) * act.lungs
  // O corpo cede logo depois de cada pata pousar: o peito pelas da frente, a garupa pelas de trás.
  const give = (limb: Limb) => cos(2 * (w - PHASE[limb] * TAU) - 1.05)
  const heave = beats.wingN.air
  const chestY = walk * 6.5 * give('foreN') - 1.4 * breath + 2 * walk - 9 * heave + 5 * roar + act.chest[1]
  const rumpY = walk * 5.5 * give('hindN') + 2 * walk - 6 * heave + act.rump
  const roll = walk * -2.6 * cos(front - 0.9)
  const yaw = walk * 2.4 * sin(front)
  const lean = walk * 0.9 * sin(2 * front - 0.6) + 0.3 * breath + act.pitch
  const loin = (chestY - rumpY) / 255 / RAD

  // Pescoço: a base ergue, a ponta compensa, e a cabeça fica quase parada no ar enquanto o corpo balança.
  const low = -walk * 2.3 * give('foreN') + 1.6 * slow(7.7) - breath - 13 * roar - 6 * coil + 2.5 * heave + act.neck
  const high = walk * 2 * give('foreN') + 1.4 * slow(6.1, 1.3) + 17 * roar + 15 * coil + act.crest
  const gaze = (4.5 * slow(9.7, 0.8) + 2.2 * slow(5.9)) * (1 - 0.7 * act.fury) - yaw
  /** A onda desce pela cauda e cresce até a ponta; o sobe e desce puxa para cima, para não raspar no chão. */
  const whip = (u: number) => {
    const s = smooth(TAIL, 1, u)
    const k = s ** 1.25
    return [
      k * (walk * 9 * sin(w * 2 - 7.5 * s - 0.6) + 7 * slow(6.3, -4.2 * s) + 3.5 * slow(3.7, -6 * s) - 5 * alive - 3 * walk + 13 * roar * alive * sin(t * 3.1 - 5 * s) + act.tail),
      k * (walk * 22 * sin(w - 4 * s + 0.6) + 16 * slow(7.9, -3.2 * s)),
    ]
  }
  const twist = (u: number) => {
    const neck = smooth(CHEST * 0.92, CHEST * 0.45, u)
    const top = smooth(CHEST * 0.5, 0, u)
    const back = smooth(CHEST + 0.02, RUMP, u)
    const belly = smooth(CHEST, CHEST + 0.05, u) * (1 - smooth(RUMP - 0.02, RUMP + 0.03, u))
    const [up, side] = whip(u)
    return euler(roll * (1 - 1.7 * back) * (1 - 0.6 * top), yaw * (1 - 1.9 * back) + gaze * 0.5 * top + side, lean * (1 - back) + (low + act.droop) * neck + high * top + loin * belly * 1.5 + up)
  }
  const q = AXIS.map((_, i) => twist(i / (LINKS - 1)))
  const at: V3[] = new Array(LINKS)
  at[ROOT] = add(AXIS[ROOT], [3 * walk * sin(2 * w) + act.chest[0], chestY, walk * 7 * cos(front - 0.9)])
  for (let i = ROOT + 1; i < LINKS; i++) at[i] = add(at[i - 1], turn(slerp(q[i - 1], q[i], 0.5), sub(AXIS[i], AXIS[i - 1])))
  for (let i = ROOT - 1; i >= 0; i--) at[i] = add(at[i + 1], turn(slerp(q[i + 1], q[i], 0.5), sub(AXIS[i], AXIS[i + 1])))
  const swell = (u: number) => 0.02 * breath * smooth(CHEST * 0.25, CHEST, u) * (1 - smooth(RUMP - 0.06, RUMP + 0.02, u))
  const spine = AXIS.map((rest, i): Frame => ({ rest, at: at[i], q: q[i], grow: swell(i / (LINKS - 1)) }))
  const trunk = (u: number) => spine[round(clamp(u) * (LINKS - 1))]

  // No desenho a boca está escancarada: andando ela quase fecha, parada fica entreaberta, e no rugido volta ao desenho e passa dele.
  const shiver = clamp(roar) * (sin(t * 41) * 0.7 + sin(t * 57 + 1) * 0.5)
  const skull = hang(spine[1], HEAD.nape, euler(1.6 * slow(8.7, 2), gaze * 0.5, -(low + high) * 0.62 + 2 * slow(6.7, 1.1) + 1.2 * breath - 9 * roar + 8 * coil + shiver * 0.6 + 3 + act.head))
  const gape = lerp(-13 - 10 * walk + 2.2 * breath + 1.5 * slow(4.3, 0.4), 9, roar) - 9 * coil + shiver + act.jaw
  const jaw = hang(skull, HEAD.hinge, euler(0, 0, gape))
  const hinge = hang(skull, HEAD.hinge, euler(0, 0, gape * 0.5))

  const feet = gait.feet()
  const legs = Object.fromEntries(LIMBS.map((limb) => [limb, leg(limb, lifted(feet[limb], act, limb))])) as Record<Limb, LegFrames>
  function leg(limb: Limb, step: Foot): LegFrames {
    const bone = LEGS[limb]
    const { a, b, u } = BONES[limb]
    const fore = limb.startsWith('fore')
    const body = trunk(u)
    // Cada mancada larga o peso da de cá antes da hora.
    const limp = limb === 'hindN' ? act.limp * walk * 5 * Math.max(0, give('hindN')) : 0
    const foot: Frame = { rest: bone.ball, at: add(bone.ball, [step.x, step.y, 0]), q: euler(0, 0, step.heel) }
    const toes: Frame = { rest: bone.ball, at: foot.at, q: euler(0, 0, step.toes) }
    // A escápula corre sob a couraça: avança com a passada e sobe quando recebe o peso.
    const loose = add(apply(body, bone.root), [(step.x - bone.home * walk) * (limb === 'foreF' ? 0.08 : fore ? 0.2 : 0.07), (fore ? 8 : 4) * (1 - step.load) + limp, 0])
    // O metatarso das de trás tomba conforme o pé avança: jarrete à frente no fim do apoio, bem atrás no começo.
    const shank: Frame | null = bone.ankle ? { rest: bone.ankle, at: apply(foot, bone.ankle), q: euler(0, 0, -0.3 * step.x + 0.75 * step.heel + 16 * sin(PI * step.q)) } : null
    const end = apply(shank ?? foot, bone.end)
    const reach = size(sub(end, loose))
    const over = reach - (a + b) * 0.965
    const pull = over > 7 ? over : Math.max(0, over + 7) ** 2 / 28
    const root = add(loose, mul(sub(end, loose), pull / reach))
    const knee = bend(root, end, a, b, sub(bone.mid, mix(bone.root, bone.end, a / (a + b))))
    const upper: Frame = { rest: bone.root, at: root, q: qmul(between(turn(body.q, sub(bone.mid, bone.root)), sub(knee, root)), body.q) }
    const lower: Frame = { rest: bone.mid, at: knee, q: qmul(between(turn(upper.q, sub(bone.end, bone.mid)), sub(end, knee)), upper.q) }
    // O ombro segue parte do osso e parte do corpo; a carne assenta um instante depois do pouso.
    const jolt = step.planted ? 2.2 * Math.exp(-6 * step.since) * sin(24 * step.since) * step.load * walk : 0
    return {
      foot, toes, shank, upper, lower, step,
      hip: { rest: bone.root, at: apply(body, bone.root), q: body.q },
      shoulder: { rest: bone.root, at: root, q: qmul(euler(0, 0, jolt), slerp(body.q, upper.q, limb === 'foreF' ? 0.3 : fore ? 0.62 : 0.9)) },
    }
  }

  const wings = Object.fromEntries(WING_NAMES.map((name) => [name, wing(name)])) as Record<Wing, WingFrames>
  function wing(name: Wing): WingFrames {
    const bone = WINGS[name]
    const base = trunk(PERCH[name])
    const late = bone.late * TAU
    const echo = (n: number) => alive * sin((t * TAU) / 5.2 - n - late)
    const tread = (n: number) => walk * sin(2 * front - n - late)
    const beat = beats[name]
    // A do meio já parte de baixo: igual às outras, furaria o chão e descolaria do dorso.
    // Quando o tronco se inclina, ela desconta o que ele a girou.
    const [tilt, lift, fold] = name === 'wingM' ? [beat.tilt * 0.55, beat.lift * 0.2 - loin * 0.9 - Math.min(0, act.pitch) * 0.6, beat.fold * 0.4] : name === 'wingF' ? [beat.tilt * 0.8, beat.lift * 0.7, beat.fold] : [beat.tilt, beat.lift, beat.fold]
    // A asa aponta para trás: giro positivo ergue a ponta. A batida a tomba inteira em volta do corpo.
    const slump = beat.wilt * (name === 'wingM' ? 0.25 : 1)
    const arm = hang(base, bone.shoulder, qmul(euler(0, 0, lift - 14 * slump - 1.6 * walk + 0.5 * tread(1.5) + 0.55 * echo(0) + 4 * roar * (bone.side > 0 ? -1 : -0.6)), euler(bone.side * tilt, 0, 0)))
    const fore = hang(arm, bone.elbow, euler(0, 0, 0.8 * tread(2.4) + 0.8 * echo(0.5) + 0.4 * lift - 16 * fold - 46 * slump))
    const hand = hang(fore, bone.wrist, euler(0, 0, 0.8 * tread(3) + 0.8 * echo(0.9) + 14 * fold + 26 * slump))
    const fingers = bone.fingers.map((line, i) => {
      const root: V3 = [...line[0], bone.wrist[2]]
      // Fechar é cair em leque para junto do antebraço; no vento da batida as pontas ficam para trás.
      const fan = [-34, -24, -10, 12][i]
      const slack = [1, 0.8, 0.55, 0.6][i]
      return hang(i === 3 ? halfway(arm, fore, 0.35, root) : hand, root, euler(0, bone.side * -7 * beat.air * slack, fan * (fold + 0.45 * slump) + slack * (1.7 * echo(1.4 + 0.3 * i) + 1.4 * tread(3.6 + 0.3 * i) + 0.2 * shiver)))
    })
    return { base, arm, fore, fingers }
  }
  return { spine, skull, jaw, hinge, legs, wings }
}
