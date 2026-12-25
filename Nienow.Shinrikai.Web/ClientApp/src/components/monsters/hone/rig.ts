import type { RefObject } from 'react'
import { angleOf, dist, polar, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, type ArmBones } from '../body/arm'
import type { Side } from '../body/clips'
import { drawHand, drawSplitHand, palmOf, slim, tipOf, type HandPose } from '../body/hand'
import { clamp, fix, flat, lerp, p2, plateau, ramp, type Pen } from '../body/kin'
import { between, sinceLast } from '../body/pose'
import { limbOf, pinCycles, useClock } from '../body/rig'
import { pendulum } from '../body/sleeve'
import { brushesOf } from '../hair/brushes'
import { armBones, drawBones, handBones } from './bones'
import { drawFlesh } from './flesh'
import { fleshOf, gestureOf, LAP, LOOSE, slipOf, trembling, type Act } from './gestures'
import { HONE_HAIR } from './hair'
import { HEAD_TILT } from './look'
import { drawRot, HOLES } from './rot'
import { drawSleeve } from './sleeve'
import { inScene, toScene } from './space'

/*
 * Rig dos braços da Hone-onna: juntas, mãos e movimento são os comuns (body/), com a coreografia dela (gestures.ts), o
 * furisode (sleeve.ts), a carne que cai (flesh.ts) até o osso (bones.ts) e a lanterna de peônias, de que parte tudo o que a luz toca.
 */
/** De onde vem a luz nas mãos: a lanterna, à direita e um pouco acima delas. */
export const LANTERN_SIDE: Pt = [0.6, -0.8]
/** Vara de bambu como está desenhada: onde a mão a segura e a ponta, de onde pende a lanterna. */
export const GRIP: Pt = [433.4, 144]
export const TIP: Pt = [451, 112]
const REACH = dist(GRIP, TIP)
const TILT = angleOf(GRIP, TIP)

/** Leva um desenho feito com o pulso em (0, 0) e o antebraço vindo da direita (180°) para o pulso de agora. */
const onWrist = ({ elbow, wrist }: ArmBones) => `translate(${p2(wrist)}) rotate(${fix(angleOf(flat(elbow), flat(wrist)) - 180)})`

/** Ponta da vara, que atravessa a palma no rumo do polegar. */
const tipOfPole = (hand: HandPose): Pt => {
  const [x, y] = toScene('far', palmOf(hand, 8, 0, 2.2))
  const [dx, dy] = polar(REACH, angleOf([0, 0], flat(hand.axes[1])))
  return [x + dx, y + dy]
}
const GROUND = 297
/** Pingos de fogo-fátuo: cada um se solta do fundo da lanterna, onde ela estiver, e acende uma chama no chão em que cai. */
function drip(ink: Pen, act: Act, t: number) {
  for (let k = 0; ink.has(`drip.${k}`); k++) {
    const age = (t + k * 1.3) % 4
    const [x, top] = tipOfPole(limbOf('far', (at) => gestureOf('far', act, at), t - age, {}).hand)
    const y = top + 44
    const land = 0.4 + Math.sqrt((GROUND - y) / 210)
    const fall = 210 * Math.max(0, age - 0.4) ** 2
    ink.move(`drip.${k}`, `translate(${fix(x)} ${fix(y + fall)}) scale(${fix(Math.min(1, age / 0.4))} ${fix(Math.min(1, age / 0.4) * (1 + 0.004 * fall))})`)
    ink.fade(`drip.${k}`, Number(age < land))
    const burn = age - land
    ink.move(`pyre.${k}`, `translate(${fix(x)} ${GROUND + k}) scale(${fix(plateau(burn, 0, 0.12, 1.2, 2.3))} ${fix(plateau(burn, 0, 0.16, 1.4, 2.3) * (1 + 0.14 * Math.sin(t * 19 + k)))})`)
  }
}

/** A vara atravessa a palma, e da ponta dela a lanterna pende a prumo, atrasada pelo próprio peso (lag). */
function hangLantern(ink: Pen, { marks: { attack }, s, lure, flare }: Act, t: number, hand: HandPose, lag: number) {
  const [gx, gy] = toScene('far', palmOf(hand, 8, 0, 2.2))
  const angle = angleOf([0, 0], flat(hand.axes[1]))
  const [x, y] = tipOfPole(hand)
  ink.move('pole', `translate(${fix(gx)} ${fix(gy)}) rotate(${fix(angle - TILT)}) translate(${-GRIP[0]} ${-GRIP[1]})`)
  const wind = (lure ? 1 : [0.9, 0.8, 0.6, 0.4, 0][s]) * (3.4 * Math.sin(t * 1.16) + 1.2 * Math.sin(t * 2.3 + 1))
  const fling = flare ? 24 * plateau(t - attack, 0.4, 0.55, 0.6, 1.1) : 0
  ink.move('hang', `translate(${fix(x - TIP[0])} ${fix(y - TIP[1])})`)
  ink.move('swing', `rotate(${fix(clamp(-1.9 * lag, -46, 46) + wind + fling)} ${TIP[0]} ${TIP[1]})`)
  // A luz no chão e no quimono anda só de lado; o que pinga da lanterna, também.
  ink.move('glow', `translate(${fix(x - TIP[0])} 0)`)
  // O fio da alma vai do peito aberto à chama.
  ink.d('thread', `M386 114C400 120 412 108 ${fix(lerp(386, x, 0.6))} ${fix(lerp(114, y + 20, 0.4))}S${fix(x - 8)} ${fix(y + 26)} ${fix(x)} ${fix(y + 20)}`)
}

function draw(ink: Pen, act: Act, t: number, turn: number) {
  const { s, lure, marks } = act
  // Soltos da manga, os ossos são os do monte (Heap, em HoneOnna.tsx), que partem de onde estes estavam; os 0,04 s de sobra cobrem o
  // quadro em que a peça ainda está aparecendo.
  const loose = s === 4 && t - marks.dead > LOOSE + 0.04
  // De osso são 30 peças em cada braço: fora dos golpes, os dois se revezam nos quadros, cada um inteiro, para nada se soltar nele.
  const calm = turn > 0 && ink.has('near.bone.upper.0.body') && sinceLast(marks, t) > 3
  for (const side of ['near', 'far'] as const) {
    if (calm && turn % 2 === Number(side === 'far')) continue
    const poseAt = (at: number) => gestureOf(side, act, at)
    const { bones, hand } = limbOf(side, poseAt, t, { shake: trembling(act), calm: s === 4 ? 0 : 1 })
    const scene = inScene(side, bones)
    const past = (at: number) => flat(toScene(side, poseAt(at).wrist))
    // Erguido o antebraço, a manga larga escorrega para o cotovelo.
    const cover = lerp(0.44, 0.06, ramp(scene.elbow[1] - scene.wrist[1], 4, 30))
    const [lx, ly] = pendulum(past, t, 0.8, 2.2)
    drawSleeve(ink, `${side}.sleeve`, side, scene, t, { cover, slip: side === 'far' ? slipOf(act, t) : 0, sway: [0.75 * lx, 0.35 * ly] })
    if (side === 'far') {
      const bare = ramp(slipOf(act, t), 0, 0.12)
      ink.fade('far.bared', bare)
      ink.fade('far.joint', 1 - bare)
    }
    const flesh = loose ? 0 : Math.min(2, fleshOf(side, act, t))
    if (ink.has(`${side}.front`)) {
      drawArm(ink, side, bones, { light: LANTERN_SIDE, wrist: slim(hand), wet: false })
      if (side === 'far') drawSplitHand(ink, 'far', hand, LANTERN_SIDE, 0, (slot, palm, tips) => tips || slot > palm)
      else drawHand(ink, 'near.hand', hand, LANTERN_SIDE, 0)
    }
    if (ink.has(`${side}.bone.upper.0.body`)) {
      const holes = HOLES[Math.min(s, 3) - 2]
      const { upper, fore } = armBones(side, bones, hand, LANTERN_SIDE)
      drawBones(ink, `${side}.bone.upper`, [upper])
      drawBones(ink, `${side}.bone.fore`, fore)
      drawFlesh(ink, `${side}.flesh`, bones, hand, flesh, holes !== undefined || (side === 'far' && act.bared))
      const { root, rays } = handBones(hand, LANTERN_SIDE)
      if (side === 'far') {
        drawBones(ink, 'far.bone.root', root)
        drawBones(ink, 'far.bone.rays', rays)
      } else drawBones(ink, 'near.bone.hand', [...root, ...rays].sort((a, b) => a.z - b.z))
      if (holes) {
        const dir = angleOf(flat(scene.shoulder), flat(scene.elbow))
        ink.move(`${side}.rip`, `translate(${p2(scene.elbow)}) rotate(${fix(dir)}) scale(1 ${side === 'near' ? -1 : 1})`)
        drawRot(ink, `${side}.rot`, holes, flat(scene.elbow), dir, side === 'near' ? -1 : 1, lx, t)
      }
      ink.fade(`${side}.bones`, Number(!loose))
    }
    if (side === 'near') {
      ink.move('near.wrist', onWrist(scene))
      ink.fade('near.wrist', Number(!loose))
      ink.fade('near.hand.cast', lure ? 0.3 * (1 - plateau(t % LAP, 9.8, 10.2, 14.6, 15.1)) : 0)
      ink.move('juzu.tassel', `rotate(${fix(angleOf(flat(scene.elbow), flat(scene.wrist)) - 180 + clamp(2 * lx, -40, 40))} -4.4 3.6)`)
      // O braço fantasma do abraço sai do pulso, se estica até o aluno e volta.
      const stretch = act.flare ? 0 : 46 * plateau(t - marks.attack, 0.22, 0.5, 0.75, 1.1)
      ink.move('grasp.arm', `scale(${fix(stretch / 40)} 1)`)
      ink.move('grasp.hand', `translate(${fix(-stretch)} 0)`)
      for (let i = 0; i < 4; i++) ink.move(`fire.${i}`, `translate(${p2(toScene('near', tipOf(hand, i)))}) scale(1 -1)`)
      continue
    }
    hangLantern(ink, act, t, hand, pendulum(past, t, 0.75, 1.5)[0])
  }
  for (const key of ['hang', 'pole']) ink.fade(key, Number(!loose))
  drip(ink, act, t)
}

/**
 * O que cai no monte (data-fall, com o lugar e o giro de cada peça) parte de onde estava no corpo. A queda é CSS, que só começaria a
 * contar no quadro seguinte, atrasado pelo render da derrota: presa ao relógio do svg, a peça aparece no quadro em que a mão some.
 */
function shed(root: SVGSVGElement, act: Act) {
  const { dead } = act.marks
  const begin = Number(document.timeline.currentTime) - (root.getCurrentTime() - dead) * 1000
  root.getAnimations({ subtree: true }).forEach((anim) => {
    if (/^hone-(fall|crumble)/.test((anim as CSSAnimation).animationName)) anim.startTime = begin
  })
  const t = dead + LOOSE
  root.querySelectorAll<SVGElement>('[data-fall]').forEach((el) => {
    const [side, x, y, turn] = el.dataset.fall!.split(' ')
    const { bones, hand } = limbOf(side as Side, (at) => gestureOf(side as Side, act, at), t, {})
    const [wx, wy] = toScene(side as Side, bones.wrist)
    const dir = angleOf(flat(hand.wrist), flat(tipOf(hand, 1)))
    el.style.setProperty('--from', `${fix(wx - Number(x))}px ${fix(wy - Number(y))}px`)
    el.style.setProperty('--turn', `${fix(((dir - Number(turn) + 540) % 360) - 180)}deg`)
  })
}

/** Sopro que levanta o cabelo solto, mais fraco a cada faixa. */
const BREATH = [1, 0.95, 0.85, 0.6, 0]
export const useHone = (svg: RefObject<SVGSVGElement | null>, { s, lure, bared, event }: { s: number; lure: boolean; bared: boolean; event: DragonEvent | null }) => {
  const even = (event?.id ?? 0) % 2 === 0
  useClock(svg, { s, lure, bared }, { event }, (fight) => {
    const act: Act = { ...fight, flare: !even, sutra: even }
    // O rosto, a cabeça e o rubor da isca, que têm de bater com a mão na gola.
    if (lure) pinCycles(svg.current!, LAP)
    if (s === 4) shed(svg.current!, act)
    const comb = brushesOf(svg.current!, HONE_HAIR)
    return (ink, t, turn) => {
      if (ink.has('near.sleeve.bag')) draw(ink, act, t, turn)
      // No balanço lento, o cabelo se repinta um quadro sim, outro não.
      if (turn % 2 && sinceLast(act.marks, t) > 2) return
      const [wind, tilt] = [BREATH, HEAD_TILT].map((bands) => between(act, t, 0.6, (band) => bands[band.s]))
      comb({ time: t, wind: wind + 0.6 * plateau(t - act.marks.attack, 0.2, 0.5, 0.9, 2), lean: (tilt * Math.PI) / 180, fallen: 0 })
    }
  })
}
