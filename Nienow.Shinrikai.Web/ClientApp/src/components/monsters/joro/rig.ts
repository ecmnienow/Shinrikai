import type { RefObject } from 'react'
import { noise, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, type ArmBones } from '../nure/arm'
import type { Side } from '../nure/clips'
import { drawSplitHand, palmOf, tipOf, type HandPose } from '../nure/hand'
import { clamp, fix, lerp, mix3, mixPt, p2, pill, ramp, smooth, track, type Pen, type V3 } from '../nure/kin'
import { LIGHTS, limbOf } from '../nure/rig'
import { lagOf } from '../parts/sleeve'
import { beforeSleeve } from '../tamamo/rig'
import { drawOsode } from '../tamamo/sleeve'
import { useAct, type Stage } from '../tamamo/stage'
import { fallenOf, flapAt, gestureOf, PLACE, pullOf, trembling, type Act } from './gestures'

/*
 * Rig dos braços da Jorōgumo: os ossos, o músculo e a mão em 3D são os da Nure-onna (nure/), dentro do furisode (tamamo/sleeve.ts), com
 * a seda que pende dos dedos e a aranha que sobe deles pelo antebraço.
 */
const HIDDEN = 'scale(0)'
/** Quanto a garra passa da ponta do dedo e quanto do antebraço a quitina já tomou, por faixa. */
const CLAW = [0, 0.45, 0.75, 1.1, 0.9]
const TAKEN = [0, 0.16, 0.6, 0.96, 0.96]
/** Alcance de cada demão do escurecimento, da mais curta à que chega mais longe. */
export const COATS = [0.4, 0.62, 0.82, 1]
/** Onde nasce cada escudo, do meio do antebraço para o cotovelo: no pulso, sozinho, ele parecia um relógio. */
const PLATES = [0.24, 0.42, 0.6, 0.78]

const flat = ([x, y]: V3): Pt => [x, y]
/**
 * A aranha que sobe do pulso: side.coat.k (o escuro), side.creep (as veias que vão na frente dele), e do lado de fora do antebraço
 * side.plates, escudos soltos que diminuem para cima, com side.flecks (o amarelo da pata) e side.setae.
 */
function drawChitin(ink: Pen, side: Side, { elbow, wrist }: ArmBones, { axes }: HandPose, taken: number) {
  const at = (u: number) => flat(mix3(wrist, elbow, u))
  const girth = (u: number) => lerp(2.9, 5, ramp(u, 0, 0.7))
  COATS.forEach((reach, k) => ink.d(`${side}.coat.${k}`, taken > 0.05 ? pill(wrist, at(taken * reach), 3, girth(taken * reach)) : ''))
  const [w, e] = [flat(wrist), flat(elbow)]
  const long = Math.hypot(e[0] - w[0], e[1] - w[1]) || 1
  const [ux, uy] = [(e[0] - w[0]) / long, (e[1] - w[1]) / long]
  /** Ponto a u do pulso e a v raios do eixo. */
  const beside = (u: number, v: number): Pt => { const [x, y] = at(u); return [x - uy * v * girth(u), y + ux * v * girth(u)] }
  ink.d(`${side}.creep`, [-0.7, -0.25, 0.2, 0.65].map((v, i) => {
    const reach = taken * (1.1 + 0.4 * noise(i + 5)) + 0.04
    return `M${p2(beside(taken * 0.5, v))}${smooth([beside(taken * 0.5, v), beside(lerp(taken * 0.5, reach, 0.4), v + 0.22), beside(lerp(taken * 0.5, reach, 0.7), v - 0.18), beside(reach, v + 0.12)])}`
  }).join(''))
  // Lado do dorso e do mínimo, onde a casca nasce; de um giro a outro ela desliza pelo braço em vez de trocar de borda.
  const outward = (v: V3) => -v[0] * -uy - v[1] * ux
  const edge = clamp(0.7 * outward(axes[1]) + 0.9 * outward(axes[2]), -1, 1)
  const [plates, flecks, setae]: string[][] = [[], [], []]
  PLATES.filter((u) => u < taken - 0.1).forEach((u, i) => {
    const size = 1 - 0.06 * i
    const [c, r, tip] = [edge * (0.42 + 0.12 * noise(i + 60)), 0.62 * size, u + 0.19 * size]
    plates.push(`M${p2(beside(u, c - r))}Q${p2(beside(u - 0.035, c))} ${p2(beside(u, c + r))}Q${p2(beside(u + 0.11 * size, c + r))} ${p2(beside(tip, c + 0.1))}Q${p2(beside(u + 0.11 * size, c - r))} ${p2(beside(u, c - r))}Z`)
    if (i > 0) flecks.push(`M${p2(beside(u + 0.035, c - r * 0.55))}Q${p2(beside(u + 0.015, c))} ${p2(beside(u + 0.04, c + r * 0.35))}`)
    for (let k = 0; k < 4; k++) {
      const out = k === 3 ? -1 : 1
      const lean = (edge < 0 ? -1 : 1) * out
      const root = beside(u + 0.03 + k * 0.035, lean * 0.94)
      const len = size * (2 + 2.6 * noise(i * 7 + k)) * (out > 0 ? Math.abs(edge) : 0.6)
      setae.push(`M${p2(root)}q${fix(-ux * len * 0.2 - uy * lean * len * 0.6)} ${fix(-uy * len * 0.2 + ux * lean * len * 0.6)} ${fix(-ux * len * 0.7 - uy * lean * len * 0.8)} ${fix(-uy * len * 0.7 + ux * lean * len * 0.8)}`)
    }
  })
  ink.d(`${side}.plates`, plates.join(''))
  ink.d(`${side}.flecks`, flecks.join(''))
  ink.d(`${side}.setae`, setae.join(''))
}
/** A ponta dos dedos escurece para a garra, em duas demãos. */
const drawTips = (ink: Pen, side: Side, { fingers }: HandPose) => [0.5, 1.2].forEach((reach, k) =>
  ink.d(`${side}.tips.${k}`, fingers.map(({ joints: [, a, b, c], girth }) => (reach > 1 ? pill(mix3(b, a, reach - 1), b, girth[1] * 0.9, girth[2]) + pill(b, c, girth[2], girth[3]) : pill(mix3(c, b, reach), c, girth[2], girth[3]))).join('')))

// A aranhinha sobe e desce pelo fio do dedo médio, em 13 s.
const CLIMB = track([[0, 8], [1, 8], [3.1, 37], [4.7, 37], [6.5, 58], [8.1, 58], [10.1, 18], [11.7, 18], [13, 8]], 13)
const LINKS: Pt[] = [[3, 2], [2, 1], [1, 0], [0, 4], [1, 4], [3, 1], [2, 0]]
/**
 * Seda: os fios que pendem das pontas dos dedos, cada trecho mais atrasado que o de cima (handAt é a mão num instante passado), a cama de
 * gato entre os dedos, a aranhinha e o fio puxado pela outra mão.
 */
function drawSilk(ink: Pen, handAt: (dt: number) => HandPose, far: HandPose, t: number, pull: number) {
  const past = [0, 0.14, 0.32, 0.5].map((dt) => handAt(dt))
  const tip = (hand: HandPose, i: number) => flat(tipOf(hand, i))
  // Dedilhado: a corda vibra quando a ponta do dedo se mexe.
  const strand = (i: number, v: number): Pt => {
    const f = v * 3
    const k = Math.min(2, Math.floor(f))
    const top = tip(past[0], i)
    const x = lerp(tip(past[k], i)[0], tip(past[k + 1], i)[0], f - k)
    const speed = Math.hypot(top[0] - tip(past[1], i)[0], top[1] - tip(past[1], i)[1])
    return [x + (i - 1.5) * 4 * v + (1.4 * Math.sin(t * 1.1 + i) + Math.min(1.6, speed * 0.16) * Math.sin(t * 38 + i * 2)) * Math.sin(Math.PI * Math.min(1, v * 1.4)), top[1] + v * (84 + i * 8)]
  }
  for (let i = 0; i < 4; i++) {
    const points = [0, 0.18, 0.4, 0.68, 1].map((v) => strand(i, v))
    ink.d(`thread.${i}`, `M${p2(points[0])}${smooth(points)}`)
  }
  ink.d('cradle', LINKS.map(([a, b]) => {
    const [p, q] = [tip(past[0], a), tip(past[0], b)]
    return `M${p2(p)}Q${p2([(p[0] + q[0]) / 2 + 2.4, (p[1] + q[1]) / 2 + 1])} ${p2(q)}`
  }).join(''))
  const drop = CLIMB(t)[0]
  const [x, y] = strand(1, drop / 92)
  ink.move('helper', `translate(${fix(x)} ${fix(y)}) rotate(${fix(7 * Math.sin(t * 3.7))})`)

  const [from, thumb, index] = [tip(past[0], 0), tip(far, 4), tip(far, 0)]
  const to = mixPt(thumb, index, 0.5)
  const [ox, oy] = [PLACE.far[0] - PLACE.near[0], PLACE.far[1] - PLACE.near[1]]
  const end: Pt = [to[0] + ox, to[1] + oy]
  ink.d('pulled', pull > 0.02 ? `M${p2(from)}Q${p2([(from[0] + end[0]) / 2, (from[1] + end[1]) / 2 + 9 * (1 - ramp(Math.hypot(end[0] - from[0], end[1] - from[1]), 30, 130))])} ${p2(end)}` : '')
  ink.fade('pulled', pull)
  // Junto do rosto ou do peito a seda se recolhe.
  const out = 1 - ramp(past[0].wrist[0], 288, 308)
  ;[...[0, 1, 2, 3].map((i) => `thread.${i}`), 'cradle', 'helper'].forEach((key) => ink.fade(key, out))
}

// Altura da abertura do furisode e sedas que aparecem nela: a barra vermelha, o juban branco e o forro.
const FURISODE = { from: 0, gape: 26, layers: 3, cover: 0.52 }
/** Comprimento da manga de pé e murcha no chão, com ela caída. */
const DROP: Record<Side, Pt> = { near: [80, 13], far: [78, 34] }
// Ombro do rig, em volta de que a teia bordada foi desenhada.
const HOOK: Record<Side, Pt> = { near: [332, 136], far: [389, 137] }
const TUMBLE = -100
function draw(ink: Pen, act: Act, t: number, torn: boolean) {
  const { s, bare } = act
  const fall = fallenOf(act, t)
  // Sem censura (torn) o tronco se solta e cai um pouco à frente da cintura; censurada, tomba presa à aranha.
  ink.move('torso', fall ? `translate(${fix(torn ? -38 * fall : 0)} ${fix(torn ? 2 * fall : 0)}) rotate(${fix(TUMBLE * fall)} 362 192)` : '')
  // A luz do tronco gira com ele e a das mangas não: acesas na queda, elas desencontram e viram manchas no peito.
  ink.fade('shine', s === 4 ? 1 - ramp(t - act.marks.dead, 0, 0.4) : 1)
  const hands = {} as Record<Side, HandPose>
  const limb = (side: Side, at: number) => limbOf(side, (time) => gestureOf(side, act, time), at, { calm: 1 - fall, shake: trembling(act) })
  for (const side of ['near', 'far'] as const) {
    const { bones, hand } = limb(side, t)
    hands[side] = hand
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: 0.86 + 0.18 * Math.abs(hand.axes[2][2]), scales: 0, fin: 0 })
    // A teia bordada no ombro acompanha o braço.
    const lean = (Math.atan2(bones.elbow[1] - bones.shoulder[1], Math.abs(bones.elbow[0] - bones.shoulder[0])) * 180) / Math.PI
    const [hx, hy] = HOOK[side]
    ink.move(`${side}.web`, `translate(${fix(bones.shoulder[0] - hx)} ${fix(bones.shoulder[1] - hy)}) rotate(${fix((side === 'near' ? 42 - lean : lean - 60) * 0.7)} ${hx} ${hy})`)
    drawOsode(ink, side, side, bones, lagOf(flat(bones.wrist), flat(gestureOf(side, act, t - 0.2).wrist)), t, { ...FURISODE, cover: lerp(FURISODE.cover, 0.3, fall), drop: lerp(...DROP[side], fall), torn: s >= 2 })
    const front = side === 'near' || beforeSleeve(flat(palmOf(hand, 9)), bones.shoulder, bones.elbow)
    drawSplitHand(ink, side, hand, LIGHTS[side], act.lure ? 0 : CLAW[s], () => front)
    ;['hand', 'grip'].forEach((part) => ink.fade(`${side}.${part}.cast`, side === 'far' ? 0.3 * (1 - ramp(hand.wrist[0], 384, 402)) : 0))
    if (!act.lure) {
      drawChitin(ink, side, bones, hand, TAKEN[s])
      drawTips(ink, side, hand)
    }
    // Com o tronco tombado, os braços e o pano continuam a cair para o chão do mundo.
    const [x, y] = bones.shoulder
    ink.move(`${side}.frame`, fall ? `rotate(${fix(-TUMBLE * fall)} ${fix(x)} ${fix(y)})` : '')
  }
  if (s < 4) drawSilk(ink, (dt) => (dt ? limb('near', t - dt).hand : hands.near), hands.far, t, pullOf(act, t))
  if (bare) ink.turn('flap', flapAt(act.loop(t)))
  ink.move('helper.out', s < 3 ? '' : HIDDEN)
}

export const useJorogumo = (svg: RefObject<SVGSVGElement | null>, stage: Stage & { event: DragonEvent | null; move: number; torn: boolean }) => {
  const { move, torn, ...rest } = stage
  useAct(svg, rest, 1.4, (ink, act, t) => draw(ink, { ...act, move }, t, torn))
}
