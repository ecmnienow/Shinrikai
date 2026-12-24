import type { RefObject } from 'react'
import { add, polar, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm } from '../nure/arm'
import type { Side } from '../nure/clips'
import type { Pose } from '../nure/gestures'
import { drawSplitHand, palmOf, type HandPose } from '../nure/hand'
import { clamp, fix, lerp, plus, ramp, times, type Pen, type V3 } from '../nure/kin'
import { LIGHTS, limbOf } from '../nure/rig'
import { lagOf } from '../parts/sleeve'
import { FAN_AXIS, FAN_FROM, FAN_PIVOT, FAN_R, SLATS } from './Fan'
import { collarAt, gestureOf, openOf, trembling, wispOf } from './gestures'
import { drawOsode, type Cut } from './sleeve'
import { useAct, type Act, type Stage } from './stage'

/*
 * Rig dos braços da Tamamo-no-Mae: os ossos, o músculo e a mão em 3D são os da Nure-onna (nure/), dentro da manga da corte
 * (sleeve.ts), com o leque preso entre o polegar e os dedos.
 */

/** Polegar de um lado do leque e os dedos do outro. */
const aroundFan = (hand: HandPose) => {
  // Vaga do polegar na ordem de pintura de drawHand, que é a da profundidade.
  const depth = hand.fingers.map(({ joints: [, a, b, c] }) => a[2] + b[2] + c[2])
  const rank = depth.filter((z) => z < depth[4]).length
  return (slot: number, palm: number, tips: boolean) => {
    const thumb = rank + (rank >= palm ? 1 : 0)
    const front = thumb > palm ? thumb : thumb + 1
    return slot >= front || (tips && front > thumb)
  }
}
/** Mão que passa na frente da própria manga, dobrada junto do ombro; fora dali as sedas lhe cobrem o pulso. */
export const beforeSleeve = ([x, y]: Pt, [sx, sy]: V3, [ex, ey]: V3) => {
  const u = clamp(((x - sx) * (ex - sx) + (y - sy) * (ey - sy)) / ((ex - sx) ** 2 + (ey - sy) ** 2 || 1))
  return Math.hypot(x - lerp(sx, ex, u), y - lerp(sy, ey, u)) < 15
}

const flat = ([x, y]: V3): Pt => [x, y]
const HIDDEN = 'scale(0)'
/**
 * Leque: o pé entre o polegar e o indicador, o eixo entre o rumo da mão e o do polegar. open vai de 0, as varetas no feixe,
 * a 1; lag é o atraso do pulso, que joga os cordões. Aberto ou fechado basta um desenho; as doze lâminas só aparecem no meio.
 */
function drawFan(ink: Pen, hand: HandPose, open: number, [lx]: Pt, t: number) {
  const [along, thumb] = hand.axes
  const [ux, uy] = flat(plus(times(along, 0.66), times(thumb, 0.75)))
  const a = (Math.atan2(uy, ux) * 180) / Math.PI
  const reach = lerp(1, Math.hypot(ux, uy), 0.35)
  const pivot = flat(palmOf(hand, 10.4, 3.4, 2.6))
  const place = `translate(${fix(pivot[0])} ${fix(pivot[1])}) rotate(${fix(a)}) scale(${fix(reach)} 1) rotate(${-FAN_AXIS}) translate(${-FAN_PIVOT[0]} ${-FAN_PIVOT[1]})`
  ink.move('fan', place)
  const moving = open > 0.004 && open < 0.996
  ink.move('fan.open', open >= 0.996 ? '' : HIDDEN)
  SLATS.forEach(({ fold }, k) => ink.move(`fan.slat.${k}`, moving || (open < 0.5 && k === SLATS.length - 1) ? `rotate(${fix(fold * (1 - open))} ${FAN_PIVOT[0]} ${FAN_PIVOT[1]})` : HIDDEN))
  // O canto de onde pendem os cordões vai com a primeira lâmina.
  const [cx, cy] = polar(FAN_R, FAN_FROM + SLATS[0].fold * (1 - open) - FAN_AXIS)
  const [x, y] = add(pivot, polar(Math.hypot(cx * reach, cy), a + (Math.atan2(cy, cx * reach) * 180) / Math.PI))
  const [ox, oy] = add(FAN_PIVOT, polar(FAN_R, FAN_FROM))
  ink.move('fan.cords', `translate(${fix(x)} ${fix(y)}) rotate(${fix(clamp(-lx * 1.6, -26, 26) + 2.6 * Math.sin(t * 1.7))}) translate(${fix(-ox)} ${fix(-oy)})`)
}

/** Um braço no instante t: ossos, pele, manga e mão; devolve o que os outros traços precisam saber dele. */
function drawLimb(ink: Pen, side: Side, poseAt: (t: number) => Pose, t: number, { claw, open, ...rest }: Cut & { claw: number; open: number; calm?: number; shake?: number }) {
  const { bones, hand } = limbOf(side, poseAt, t, rest)
  const lag = lagOf(flat(bones.wrist), flat(poseAt(t - 0.2).wrist))
  drawArm(ink, side, bones, { light: LIGHTS[side], wrist: 0.86 + 0.18 * Math.abs(hand.axes[2][2]), scales: 0, fin: 0 })
  drawOsode(ink, side, side, bones, lag, t, rest)
  if (side === 'near') {
    drawSplitHand(ink, side, hand, LIGHTS[side], claw, aroundFan(hand))
    drawFan(ink, hand, open, lag, t)
  } else {
    const front = beforeSleeve(flat(palmOf(hand, 9)), bones.shoulder, bones.elbow)
    drawSplitHand(ink, side, hand, LIGHTS[side], claw, () => front)
  }
  // A mão só deita sombra no corpo quando encosta nele.
  const touch = side === 'far' ? 0.3 * (1 - ramp(hand.wrist[0], 380, 398)) : 0
  ;['hand', 'grip'].forEach((part) => ink.fade(`${side}.${part}.cast`, touch))
  return { bones, hand, lag }
}

// A 25% as unhas viram garras.
const CLAW = [0, 0, 0, 0.8, 0]
// Com o quimono caído a manga começa no meio do braço.
const FALLEN = 0.36
function draw(ink: Pen, act: Act, t: number) {
  const { s, bare } = act
  const cut = { from: bare ? FALLEN : 0, drop: 78, torn: s >= 2, shake: trembling(act), claw: CLAW[s], open: openOf(act, t) }
  drawLimb(ink, 'near', (at) => gestureOf('near', act, at), t, cut)
  const { hand } = drawLimb(ink, 'far', (at) => gestureOf('far', act, at), t, cut)
  // O fogo paira acima da palma aberta, sempre a prumo.
  const wisp = wispOf(act, t)
  const [x, y] = palmOf(hand, 9, 0, 3)
  ink.move('wisp', wisp > 0.02 ? `translate(${fix(x)} ${fix(y - 14.5 * wisp + 0.8 * Math.sin(t * 2.3))}) scale(${fix(0.62 * wisp)})` : HIDDEN)
  if (bare) ink.turn('collar', collarAt(act.loop(t)))
}

// Depois do clarão só resta a pedra.
const GONE = 1.7
export const useTamamo = (svg: RefObject<SVGSVGElement | null>, stage: Stage & { event: DragonEvent | null }) => useAct(svg, stage, GONE, draw)
