import { useRef, type RefObject } from 'react'
import { angleOf, dist, noise, polar, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, type ArmBones } from '../nure/arm'
import type { Side } from '../nure/clips'
import type { Mood } from '../nure/gestures'
import { drawHand, palmOf, tipOf, type HandPose } from '../nure/hand'
import { clamp, fix, lerp, mixPt, pill, ramp, ring, type Pen, type V3 } from '../nure/kin'
import { LIGHTS, limbOf, useClock } from '../nure/rig'
import { drawHair } from '../nure/strands'
import { drawTorso } from '../nure/torso'
import { FLASH, freedAt, gestureOf, lookOf, nursing, trembling, type Act } from './gestures'
import { drawGuts, LOOP_AT } from './guts'
import { drawBodice, drawMotif, drawSkirt, drawSleeve } from './robe'

/*
 * Rig da ubume: o tronco, os braços, as mãos em 3D e o cabelo são os da Nure-onna (nure/), com a coreografia, a roupa, o
 * bebê, as feridas e o sangue dela.
 */
/** Linha d'água no espaço do tronco: nos joelhos com ela de pé, no ventre quando ela se ajoelha, libertada. */
const WATER = 290
const KNEEL = 70
const released = ({ s, marks }: Act, t: number) => s === 4 && t - marks.dead >= FLASH
const sunk = (act: Act, t: number) => KNEEL * freedAt(act, t)

/** Degrau em que a manga de lá se rasga e o antebraço fica em carne viva. */
export const TORN_AT = 5

/** Leva um desenho feito ao longo do eixo x para cima de um osso do braço, encurtado com ele. */
const along = (a: V3, b: V3, length: number) => {
  const [p, q]: Pt[] = [[a[0], a[1]], [b[0], b[1]]]
  const [x, y] = mixPt(p, q, 0.5)
  return `translate(${fix(x)} ${fix(y)}) rotate(${fix(angleOf(p, q))}) scale(${fix(Math.max(0.35, dist(p, q) / length))} 1)`
}

/**
 * O que ela carrega. O bebê fica deitado no antebraço de cá, virado para o peito dela: o desenho tem a cabeça à direita, então vai
 * espelhado, com a cabeça na dobra do cotovelo e mais alta que os pés.
 */
function carry(ink: Pen, { elbow, wrist }: ArmBones, hand: HandPose, act: Act, t: number) {
  // O pano vazio pende do punho, a prumo, em vez de deitar no antebraço.
  if (act.s === 3 || (act.s === 4 && !released(act, t))) {
    const [px, py] = palmOf(hand, 8.4, 0, 2)
    ink.move('baby', `translate(${fix(px)} ${fix(py)})`)
    return
  }
  const [w, e]: Pt[] = [[wrist[0], wrist[1]], [elbow[0], elbow[1]]]
  const [x, y] = mixPt(w, e, 0.5)
  if (nursing(act, t)) {
    const sway = 1.8 * Math.sin((t * 2 * Math.PI) / 4.8)
    ink.move('baby', `translate(${fix(x + 1)} ${fix(y - 14)}) rotate(${fix(13 + sway)}) scale(-1 1)`)
    return
  }
  // Seno do dobro do ângulo: a pedra não dá meia-volta quando o antebraço passa pela vertical.
  const lean = 14 * Math.sin((angleOf(w, e) * Math.PI) / 90) - 7
  const [dx, dy] = polar(12, lean - 90)
  ink.move('baby', `translate(${fix(x + dx)} ${fix(y + dy)}) rotate(${fix(lean)})`)
}

/** Pingos de sangue que se soltam de um ponto e caem até a água, um a cada wait segundos. */
function drip(from: Pt, t: number, wait: number, floor: number, seed: number) {
  const age = (t + seed * wait) % wait
  const [grow, fall] = [clamp(age / (wait * 0.5)), Math.max(0, age - wait * 0.5)]
  const y = from[1] + 210 * fall * fall
  if (y > floor) return ''
  const [r, stretch] = [0.5 + 0.7 * grow, 1 + fall * 2.4]
  return `M${fix(from[0])} ${fix(y - r * 1.8 * stretch)}Q${fix(from[0] + r * 1.15)} ${fix(y)} ${fix(from[0])} ${fix(y + r)}Q${fix(from[0] - r * 1.15)} ${fix(y)} ${fix(from[0])} ${fix(y - r * 1.8 * stretch)}Z`
}

/** Mãos sujas: as pontas dos dedos, a palma e o que escorre delas. */
function stainHand(ink: Pen, side: Side, hand: HandPose, act: Act, t: number, floor: number) {
  const wet = side === 'far' ? [0.35, 0.8, 1, 1, 0][act.s] : [0.2, 0.3, 0.5, 0.8, 0][act.s]
  const tips = [0, 1, 2, 3, 4].map((i) => tipOf(hand, i))
  ink.d(`${side}.blood`, wet > 0 ? hand.fingers.map(({ joints: [, b, c, d] }, i) => pill(mixPt([b[0], b[1]], [c[0], c[1]], 0.3 + 0.5 * noise(i + 3)), c, wet * 0.5, wet * 0.95) + pill(c, d, wet * 0.95, wet * 0.75)).join('') : '')
  ink.d(`${side}.blood.drip`, wet > 0.3 ? drip([tips[1][0], tips[1][1]], t, 2.2, floor, 0.2) + drip([tips[3][0], tips[3][1]], t, 3.1, floor, 0.6) : '')
}

// Quanto da manga cobre o antebraço e quanto a bolsa pende: no quimono de viva e na mortalha.
const SLEEVES = { lure: { cover: 0.5, drop: 31 }, shroud: { cover: 0.42, drop: 25 } }
function draw(ink: Pen, act: Act, mood: Mood, t: number, turn: number) {
  const { s, lure, n, marks } = act
  const free = freedAt(act, t)
  const down = sunk(act, t)
  const floor = WATER - down
  const shrugs: Record<Side, Pt> = { near: [0, 0], far: [0, 0] }
  for (const side of ['near', 'far'] as const) {
    const pose = (at: number) => gestureOf(side, act, at)
    const { bones, hand, shift } = limbOf(side, pose, t, { shake: trembling(act) * (1 - free) })
    shrugs[side] = shift
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: 0.86 + 0.18 * Math.abs(hand.axes[2][2]), scales: 0, fin: 0 })
    drawHand(ink, `${side}.hand`, hand, LIGHTS[side], lure || s === 4 ? 0 : [0, 0.15, 0.3, 0.4][s])
    // O pano molhado chega depois do pulso.
    const past = pose(t - 0.2).wrist
    const lag: Pt = [clamp(0.6 * (past[0] - hand.wrist[0]), -16, 16), clamp(0.35 * (past[1] - hand.wrist[1]), -8, 8)]
    drawSleeve(ink, side, bones, lag, t, { ...SLEEVES[lure ? 'lure' : 'shroud'], motif: lure, torn: side === 'far' && !lure && !released(act, t) && n >= TORN_AT })
    ink.move(`${side}.fore`, along(bones.elbow, bones.wrist, 38.5))
    if (!lure) stainHand(ink, side, hand, act, t, floor)
    if (side === 'near') carry(ink, bones, hand, act, t)
    // A mão só deita sombra no corpo quando encosta nele.
    ink.fade(`${side}.hand.cast`, side === 'far' ? 0.3 * (1 - ramp(Math.hypot(hand.wrist[0] - 394, hand.wrist[1] - 186), 5, 17)) : 0)
  }
  const since = t - Math.max(marks.attack, marks.hit, marks.reveal, marks.hide, marks.worse, marks.better, marks.dead)
  const { frame } = drawHair(ink, mood, t, {}, turn === 0 || since < 3 || turn % 2 === 0)
  ink.turn('body', 0, down)
  ink.turn('torso', frame.sway)
  ink.turn('head', frame.head)
  // Os pés estão firmes no leito: a saia e o que sai do ventre não balançam com o tronco.
  ink.turn('skirt', -frame.sway)
  const warp = drawTorso(ink, mood, t, frame, shrugs)
  // Vestida como viva na isca e quando é libertada; como defunta, no combate.
  drawBodice(ink, warp, lure ? 'far' : released(act, t) ? 'freed' : 'near')
  if (lure) drawMotif(ink, warp)
  drawSkirt(ink, t, lure ? 0 : lerp(0.55, 1, s / 3) * (1 - free))
  if (lure || n < LOOP_AT[0]) return
  const jolt = (from: number, k: number) => k * ring(t - from - 0.2, 1.1, 1.6)
  drawGuts(ink, t, clamp(lerp(0.55, 1.05, (n - LOOP_AT[0]) / 7)) * (marks.worse > 0 ? 0.6 + 0.4 * ramp(t - marks.worse, 0.3, 1.4) : 1), -frame.sway + jolt(marks.hit, 12) + jolt(marks.attack, -14) + jolt(marks.worse, 8), floor)
}

/** n são os doze avos de vida perdidos: o degrau das feridas dentro de cada faixa. */
export const useUbume = (svg: RefObject<SVGSVGElement | null>, { s, lure, n, event }: { s: number; lure: boolean; n: number; event: DragonEvent | null }) => {
  const stage = useRef({ now: { s, lure }, from: { s, lure } })
  useClock(svg, { s, lure, event }, (marks) => {
    const { now } = stage.current
    if (now.s !== s || now.lure !== lure) stage.current = { now: { s, lure }, from: now }
    const act: Act = { s, lure, n, marks, from: stage.current.from }
    const mood: Mood = {
      s: s === 4 ? 0 : s, lure: false, caress: false, marks, strike: 0,
      stand: { floor: (t) => WATER - 12 - sunk(act, t), head: (t) => lookOf(act, t) },
    }
    return (ink, t, turn) => draw(ink, act, mood, t, turn)
  })
}
