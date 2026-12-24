import { useRef, type RefObject } from 'react'
import { polar, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm } from '../nure/arm'
import type { Side } from '../nure/clips'
import { drawSplitHand, palmOf, tipOf, type HandPose } from '../nure/hand'
import { fix, lerp, mix3, mixPt, p2, plus, ramp, smooth, times, unit, type Pen } from '../nure/kin'
import { limbOf, useClock } from '../nure/rig'
import { REAL_ARMS } from './Arms'
import { POLE_TIP } from './Charms'
import { gestureOf, gustAt, lockAt, type Act } from './gestures'
import { drawSleeve, pendulum } from '../parts/sleeve'

/*
 * Rig da moça da estrada: os dois braços da Nure-onna (nure/) com a coreografia dela (gestures.ts), as mangas de furisode que
 * pendem deles e a lanterna na ponta da vara. O resto do corpo segue no Kitsune.css.
 */
// A lanterna acesa, à esquerda, e o luar, à direita.
const LIGHTS: Record<Side, Pt> = { near: [-0.8, -0.6], far: [0.5, -0.86] }
const DROP: Record<Side, number> = { near: 76, far: 70 }
/** Depois disto a fumaça já levou a moça (Kitsune.css, bake-gone). */
const GONE = 1.7

/** A vara atravessa a palma na diagonal, da base do indicador ao punho, e a lanterna pende da ponta com o próprio peso; k as desfaz do encolhimento do braço. */
function hangLantern(ink: Pen, hand: HandPose, [sway]: Pt, k: number) {
  const [x, y] = palmOf(hand, 8.6, 0.4, 2.6)
  const [along, across] = hand.axes
  const [dx, dy] = unit(plus(times(along, 0.76), times(across, 0.65)))
  const long = Math.hypot(dx, dy)
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  const [tx, ty] = polar(POLE_TIP * long * k, angle)
  ink.move('pole', `translate(${fix(x)} ${fix(y)}) rotate(${fix(angle)}) scale(${fix(long * k)} ${k})`)
  ink.move('lantern', `translate(${fix(x + tx)} ${fix(y + ty)}) rotate(${fix((-Math.atan2(sway, 42) * 180) / Math.PI)})`)
  // Erguida, ela clareia mais o rosto.
  ink.fade('lamp', lerp(1, 0.6, ramp(y, 104, 152)))
}

/** Mecha que a mão puxa da têmpora, por entre o polegar e o indicador, e deita atrás da orelha: apertada nos dedos e solta nas pontas. */
function drawLock(ink: Pen, hand: HandPose, held: number, t: number, real: boolean) {
  const root: Pt = [real ? 362.4 : 372.6, 66.8]
  const [px, py] = mix3(tipOf(hand, 0), tipOf(hand, 4), 0.5)
  // Uma reação no meio do gesto leva a mão embora: a mecha escapa dela em vez de se esticar pelo rosto.
  const kept = held * ramp(px - root[0], 0, 4) * (1 - ramp(Math.hypot(px - root[0], py - root[1]), 36, 48))
  ink.fade('lock', kept)
  if (kept === 0) return
  const [bx, by] = mixPt(root, [px, py], 0.5)
  const sway = 1.2 * Math.sin(t * 2.6)
  // Três madeixas que se juntam nos dedos e se separam nas pontas: [desvio, ponta x e y a partir dos dedos, meia largura].
  const strands = ([[-1.5, 0.4, 26, 1.5], [1.5, 8, 24, 1.4], [0, 4.4, 32, 1.9]] as const).map(([o, dx, dy, half]): [x: number, y: number, half: number][] => [
    [...root, 0.5], [bx + 3.4 + o, by - 2, half], [px + o * 0.4, py, half * 0.6], [px + 2 + o, py + 9, half * 1.15], [px + 1.4 + dx * 0.4 + sway * 0.5, py + dy * 0.66, half], [px + dx + sway, py + dy, 0.1],
  ])
  /** Linha que corre por uma madeixa, de -1 (borda na sombra) a 1 (borda na luz). */
  const run = (spine: [number, number, number][], k: number) => spine.map(([x, y, half], i): Pt => {
    const [[ax, ay], [cx, cy]] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]]
    const long = Math.hypot(cx - ax, cy - ay)
    return [x + ((cy - ay) / long) * half * k, y - ((cx - ax) / long) * half * k]
  })
  const line = (points: Pt[]) => `${p2(points[0])}${smooth(points)}`
  const bands = (from: number, to: number) => strands.map((spine) => `M${line(run(spine, from))}L${line(run(spine, to).reverse())}Z`).join('')
  ink.d('lock.shape', bands(-1, 1))
  ink.d('lock.shade', bands(-1, -0.25))
  ink.d('lock.glints', strands.map((spine) => `M${line(run(spine, 0.4))}`).join(''))
}

function drawSide(ink: Pen, side: Side, act: Act, t: number) {
  const poseAt = (at: number) => gestureOf(side, act, at)
  const past = (at: number): Pt => [poseAt(at).wrist[0], poseAt(at).wrist[1]]
  const { bones, hand } = limbOf(side, poseAt, t, {})
  // Pele seca: as gotas do braço da Nure-onna ficam de fora.
  drawArm({ ...ink, d: (key, d) => { if (!/beads|glints/.test(key)) ink.d(key, d) } }, side, bones, { light: LIGHTS[side], wrist: 0.86 + 0.18 * Math.abs(hand.axes[2][2]), scales: 0, fin: 0 })
  // A manga escorrega para o cotovelo conforme o antebraço sobe, e o vento a empurra mais um pouco.
  const gust = act.lure ? gustAt(act.cycle(t)) : 0
  const cover = lerp(side === 'near' ? 0.28 : 0.46, 0.72, ramp(bones.wrist[1] - bones.elbow[1], -20, 26)) - 0.05 * gust
  const [lx, ly] = pendulum(past, t, 0.8, 2.4)
  drawSleeve(ink, `${side}.sleeve`, bones, t, { inner: side === 'near' ? 1 : -1, cover, drop: DROP[side], sway: [0.7 * lx + 13 * gust, 0.3 * ly - 5 * gust] })
  // Os dedos que fecham na vara, ou que prendem a mecha, passam na frente dela.
  drawSplitHand(ink, side, hand, LIGHTS[side], 0, (slot, palm, tips) => tips || slot > palm)
  if (side === 'near') {
    hangLantern(ink, hand, pendulum(past, t, 0.95, 1.4), act.real ? 1 / REAL_ARMS : 1)
    return
  }
  drawLock(ink, hand, act.lure ? lockAt(act.cycle(t)) : 0, t, act.real)
  // Acima da cintura o braço passa na frente do corpo; a troca acontece com ele aberto para fora, longe do laço e do seio.
  ink.fade('far.front', Number(bones.wrist[1] < 178))
}

export function useNogitsune(svg: RefObject<SVGSVGElement | null>, { s, lure, real, event }: { s: number; lure: boolean; real: boolean; event: DragonEvent | null }) {
  const ahead = useRef(0)
  useClock(svg, { s, lure, event }, (marks) => {
    // As animações do CSS contam de quando a moça montou, e não de quando o svg abriu.
    const tilt = svg.current?.querySelector('.nogitsune-head')?.getAnimations().find((a) => (a as CSSAnimation).animationName === 'nogitsune-tilt')
    const act: Act = { lure, real, marks, cycle: (t) => t + ahead.current }
    return (ink, t) => {
      if (!lure && t - marks.reveal > GONE) return
      if (tilt && tilt.currentTime !== null) ahead.current = Number(tilt.currentTime) / 1000 - t
      drawSide(ink, 'near', act, t)
      drawSide(ink, 'far', act, t)
    }
  })
}
