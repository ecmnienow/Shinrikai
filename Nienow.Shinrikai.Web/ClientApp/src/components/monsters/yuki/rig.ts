import type { RefObject } from 'react'
import { angleOf, noise, polar, type Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm, type ArmBones } from '../body/arm'
import type { Side } from '../body/clips'
import { drawHand, palmOf, slim, tipOf, type HandPose } from '../body/hand'
import { clamp, disc, fix, flat, lerp, mixPt, p2, plateau, ramp, type Pen, type V3 } from '../body/kin'
import { between } from '../body/pose'
import { limbOf, useClock } from '../body/rig'
import { drawSleeve, pendulum, type Sway } from '../body/sleeve'
import { brushesOf } from '../hair/brushes'
import { fallenAt, gestureOf, palmSnow, pleaOf, SHATTER, trembling, type Act } from './gestures'
import { YUKI_HAIR } from './hair'
import { SLEEVE_SPOTS } from './look'
import { drawSkirt, sleeveSway } from './robe'

/*
 * Rig da mulher das neves: os dois braços comuns (body/) com a coreografia dela (gestures.ts), as mangas, o bebê que eles
 * carregam, o que se parte dele, o degelo que pinga deles, a saia da isca e o cabelo. O resto do corpo segue no YukiOnna.css e no SMIL.
 */
// A lua fica no alto, à esquerda.
const LIGHTS: Record<Side, Pt> = { near: [-0.7, -0.72], far: [-0.5, -0.86] }
/** Unhas de gelo, que crescem com a raiva e se gastam. */
const NAILS = [0.35, 0.4, 0.35, 0.2, 0]
/** Giro e descida do tronco na derrota, em volta de PIVOT (YukiOnna.css, .yuki-upper), e o chão no espaço dele. */
const TOPPLE = { turn: -80, drop: 70 }
const PIVOT: Pt = [362, 188]
/** Inclinação da cabeça em cada faixa. */
export const HEAD_TILT = [0, 0, -4, -12, -8]
const GROUND = 298
/** Na volta à isca, quando a lufada cobre o colo inteiro. */
const GATHERED = 0.5

/** Gira um ponto do tronco em volta de PIVOT, para o prumo do mundo voltar a ser o y. */
const upright = ([x, y, z]: V3, deg: number): V3 => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return [PIVOT[0] + (x - PIVOT[0]) * c - (y - PIVOT[1]) * s, PIVOT[1] + (x - PIVOT[0]) * s + (y - PIVOT[1]) * c, z]
}

const limb = (side: Side, act: Act, t: number) => limbOf(side, (at) => gestureOf(side, act, at), t, { calm: 1 - fallenAt(act, t), shake: trembling(act) })

/** O bebê se apoia na mão de cá, sob a cabeça, e no antebraço de lá, sob as pernas, sempre com a cabeça um pouco mais alta. */
function babyAt(near: HandPose, far: ArmBones) {
  const [x, y] = palmOf(near, 8, 0, 2)
  const turn = clamp(angleOf([x, y], mixPt(flat(far.elbow), flat(far.wrist), 0.86)), -6, 22)
  return { at: [x, y - 1] as Pt, turn }
}

// Pedaços do bebê de gelo: de onde se partem, no desenho dele, até onde ficam no chão, e o giro da queda.
export const CHUNKS: { at: Pt; rest: Pt; turn: number; d: string }[] = [
  { at: [246, 132], rest: [238, 297], turn: 140, d: 'M-5 -3L4 -5L6 2L-2 4Z' },
  { at: [262, 140], rest: [272, 299], turn: -90, d: 'M-7 -2L2 -6L7 0L0 5Z' },
  { at: [276, 134], rest: [324, 296], turn: 200, d: 'M-4 -4L5 -3L3 4L-5 2Z' },
  { at: [256, 152], rest: [214, 299], turn: -160, d: 'M-3 -3L4 -2L2 3L-4 2Z' },
  { at: [272, 150], rest: [290, 299], turn: 70, d: 'M-6 -1L1 -4L5 1L-1 4Z' },
]
/** Os cacos caem de onde os braços seguravam o bebê, quicam uma vez e ficam na neve. */
function dropChunks(ink: Pen, act: Act, t: number) {
  const since = t - act.marks.reveal - SHATTER
  if (since > 1.4) {
    CHUNKS.forEach(({ rest: [x, y] }, k) => { ink.move(`chunk.${k}`, `translate(${x} ${y})`); ink.fade(`chunk.${k}`, 1) })
    return
  }
  const { at: [bx, by], turn } = babyAt(limb('near', act, act.marks.reveal + SHATTER).hand, limb('far', act, act.marks.reveal + SHATTER).bones)
  CHUNKS.forEach(({ at: [x, y], rest, turn: spin }, k) => {
    const u = clamp((since - k * 0.03) / 0.62)
    const [dx, dy] = polar(Math.hypot(x - 252, y - 150), angleOf([252, 150], [x, y]) + turn)
    const [sx, sy] = [bx + dx, by + dy]
    const hop = 7 * Math.max(0, Math.sin((Math.PI * clamp((since - k * 0.03 - 0.62) / 0.3))))
    ink.move(`chunk.${k}`, `translate(${fix(lerp(sx, rest[0], u))} ${fix(lerp(sy, rest[1], u * u * 1.12 - 0.12 * u) - hop)}) rotate(${fix(lerp(turn - spin, 0, u))})`)
    ink.fade(`chunk.${k}`, Number(since > 0))
  })
}

/** Água do degelo: a gota cresce no ponto de onde pinga e cai a prumo, sem seguir o braço. */
function drip(from: (t: number) => Pt, t: number, wait: number) {
  const age = t % wait
  const free = age - wait * 0.5
  const [x, y] = from(free < 0 ? t : t - free)
  const fall = y + (free < 0 ? 0 : 230 * free * free)
  if (fall > GROUND) return ''
  const r = 0.5 + 1.1 * clamp(age / (wait * 0.5))
  return `M${fix(x)} ${fix(fall - r * 2)}Q${fix(x + r * 1.2)} ${fix(fall)} ${fix(x)} ${fix(fall + r)}Q${fix(x - r * 1.2)} ${fix(fall)} ${fix(x)} ${fix(fall - r * 2)}Z`
}

/** Neve na palma: um montinho de cocuruto torto, no plano dela, que o sopro consome, e os flocos que ele leva. */
function drawPalmSnow(ink: Pen, act: Act, hand: HandPose, t: number) {
  const { heap, blown } = palmSnow(act, t)
  const left = heap * (1 - ramp(blown, 0, 0.8))
  const at = (x: number, z: number) => p2(palmOf(hand, 8.4 + x * (0.5 + 0.5 * left), 0.4, 1.9 + z * left))
  ink.d('snow.heap', left < 0.03 ? '' : `M${at(-5.4, 0)}C${at(-5.6, 2.6)} ${at(-4, 3.2)} ${at(-2.9, 3.4)}C${at(-2.4, 5.6)} ${at(0.6, 6.2)} ${at(1.7, 4.2)}C${at(3.4, 4.4)} ${at(5.4, 2.8)} ${at(5.2, 0)}Q${at(0, -1.8)} ${at(-5.4, 0)}Z`)
  ink.d('snow.shade', left < 0.03 ? '' : `M${at(-5.2, 0.2)}Q${at(0.6, 2)} ${at(5, 0.4)}Q${at(5.2, -0.4)} ${at(4, -0.6)}Q${at(0, -1.7)} ${at(-5.2, 0.2)}Z`)
  ink.d('snow.flakes', heap === 0 || blown < 0 ? '' : Array.from({ length: 18 }, (_, k) => {
    const age = blown - k * 0.05
    const u = age / 2
    if (u <= 0 || u >= 1) return ''
    const [x, y] = palmOf(hand, 5.6 + 5 * noise(k + 3), 0, 3.4 + 2 * noise(k + 40))
    return disc(x - 95 * u ** 0.7 - 20 * noise(k + 80) * u, y - 22 * (noise(k + 100) - 0.35) * u + 9 * Math.sin(age * 5 + k) * u, (0.6 + 0.8 * noise(k + 60)) * (1 - u ** 3))
  }).join(''))
}

/** Rachaduras presas aos ossos: a do antebraço ao longo dele e a da mão no plano da palma. */
function placeCracks(ink: Pen, { elbow, wrist }: ArmBones, { axes: [along, across] }: HandPose) {
  const [e, w] = [flat(elbow), flat(wrist)]
  ink.move('ice.fore', `translate(${p2(w)}) rotate(${fix(angleOf(e, w))}) scale(${fix(Math.max(0.4, Math.hypot(w[0] - e[0], w[1] - e[1]) / 38.5))} 1)`)
  ink.move('ice.hand', `matrix(${[along[0], along[1], across[0], across[1], w[0], w[1]].map(fix).join(' ')})`)
}

/** Força do vento em cada faixa: brisa na isca, ventania quando ela se revela, cedendo com a vida; o golpe dela é uma rajada a mais. */
const windOf = (act: Act, t: number) => between(act, t, 1.2, ({ s, lure }) => (lure ? 1 : [1.45, 1.25, 1, 0.7, 0][s])) + 0.6 * plateau(t - act.marks.attack, 0.2, 0.5, 0.9, 2)
/** A manga vai com o vento e, por cima dele, atrasada em relação ao pulso; deitada, o vento não a alcança. */
const sleeveIn = (gale: Sway, [lx, ly]: Pt, free: number): Sway => (u, v) => {
  const [x, y] = gale(u, v)
  const k = v ** 1.5
  return [(x + 0.7 * lx * k) * free, (y + 0.3 * ly * k) * free]
}

function draw(ink: Pen, act: Act, t: number) {
  const { s, lure } = act
  const fallen = fallenAt(act, t)
  const lean = TOPPLE.turn * fallen
  ink.turn('upper', lean, TOPPLE.drop * fallen)
  ink.turn('plea', pleaOf(act, t))
  ink.move('hang', `rotate(${fix(-lean)} ${PIVOT[0]} ${PIVOT[1]})`)
  const limbs = { near: limb('near', act, t), far: limb('far', act, t) }
  const wind = windOf(act, t)
  // A manga de inverno, curta e fechada, se solta na comprida enquanto ela se revela, e o contrário na volta.
  const wrapped = lure ? ramp(t - act.marks.hide, 0, 0.6) : 1 - ramp(t - act.marks.reveal, 0.3, 1.1)
  for (const side of ['near', 'far'] as const) {
    const { bones, hand } = limbs[side]
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: slim(hand), wet: false })
    drawHand(ink, `${side}.hand`, hand, LIGHTS[side], lure ? 0 : NAILS[s])
    const standing: ArmBones = { ...bones, shoulder: upright(bones.shoulder, lean), elbow: upright(bones.elbow, lean), wrist: upright(bones.wrist, lean) }
    const rise = bones.wrist[1] - bones.elbow[1]
    // Na isca a manga vai quase ao punho; no combate ela escorrega para o cotovelo conforme o antebraço sobe.
    const cover = lerp(lerp(lerp(side === 'near' ? 0.34 : 0.46, 0.7, ramp(rise, -20, 26)), 0.84, wrapped), 0.66, fallen)
    const lag = pendulum((at) => flat(gestureOf(side, act, at).wrist as V3), t, 0.8, 2.4)
    const drop = lerp(lerp(side === 'near' ? 72 : 64, 44, wrapped), side === 'near' ? 10 : 34, fallen)
    // Deitada, o pano que sobra se junta na neve em vez de afundar nela.
    drawSleeve(ink, `${side}.sleeve`, standing, t, { inner: side === 'near' ? 1 : -1, cover, drop, spots: SLEEVE_SPOTS[side], sway: sleeveIn(sleeveSway(t, wind, drop + 18, side === 'near' ? 0 : 0.2), lag, 1 - fallen) })
  }
  // A saia da isca ainda se desfaz por um instante depois da revelação (YukiOnna.css, yuki-shed).
  if (lure || t - act.marks.reveal < 2) drawSkirt(ink, t, wind)
  const { near, far } = limbs
  // Depois de se partir, o gelo some onde estava, e não nas mãos que se abrem.
  const held = lure ? t : Math.min(t, act.marks.reveal + SHATTER)
  const { at: [bx, by], turn } = held === t ? babyAt(near.hand, far.bones) : babyAt(limb('near', act, held).hand, limb('far', act, held).bones)
  ink.move('baby', `translate(${fix(bx)} ${fix(by)}) rotate(${fix(turn)}) translate(-252 -150)`)
  // De volta à isca, ele aparece inteiro de uma vez, por baixo da lufada (YukiOnna.css, yuki-flurry).
  ink.fade('baby', Number(!lure || t - act.marks.hide > GATHERED))
  if (lure) return
  dropChunks(ink, act, t)
  drawPalmSnow(ink, act, near.hand, t)
  placeCracks(ink, near.bones, near.hand)
  const [px, py] = palmOf(near.hand, 8)
  ink.move('gust', `translate(${fix(px - 246)} ${fix(py - 144)})`)
  // Uma gota da barra da manga e, no fim, outra da mão.
  ink.d('drip.sleeve', s > 0 && s < 4 ? drip((at) => { const [x, y] = limb('near', act, at).bones.elbow; return [x + 2, y + 76] }, t, 2.4) : '')
  ink.d('drip.hand', s === 3 ? drip((at) => flat(tipOf(limb('near', act, at).hand, 2)), t + 1, 1.9) : '')
}

export const useYuki = (svg: RefObject<SVGSVGElement | null>, { event, ...now }: { s: number; lure: boolean; event: DragonEvent | null }) =>
  useClock(svg, now, { event, end: 2.2 }, (act) => {
    const comb = brushesOf(svg.current!, YUKI_HAIR)
    return (ink, t) => {
      draw(ink, act, t)
      const fallen = fallenAt(act, t)
      const lean = between(act, t, 0.4, ({ s }) => HEAD_TILT[s]) + TOPPLE.turn * fallen + pleaOf(act, t)
      comb({ time: t, wind: windOf(act, t), lean: (lean * Math.PI) / 180, fallen })
    }
  })
