import type { RefObject } from 'react'
import type { Pt } from '../../battle/art'
import type { DragonEvent } from '../Dragon'
import { drawArm } from '../body/arm'
import type { Side } from '../body/clips'
import { drawHand, drawSplitHand, palmOf, slim, type HandPose } from '../body/hand'
import { fix, lerp, plateau, ramp, type Pen } from '../body/kin'
import { sinceLast } from '../body/pose'
import { LIGHTS, limbOf, useClock } from '../body/rig'
import type { Mood } from '../nure/gestures'
import { closed } from '../face/pen'
import { drawHair } from '../nure/strands'
import { drawTorso } from '../nure/torso'
import { caressOf, combOf, drumming, fallenAt, gestureOf, headOf, holdOf, joltOf, laughOf, lickOf, lureFaceOf, releasedOf, tossOf, trembling, type Act } from './gestures'
import { drawLegs } from './leg'
import { COMB_SPOT } from './look'
import { drawNeck } from './Neck'
import { drawTresses, onBody, seat } from './tresses'

/*
 * Rig da yamahime: os braços e as mãos em 3D são os comuns (body/), e o tronco e as mechas da frente, os da Nure-onna
 * (nure/), com a coreografia dela (gestures.ts), as pernas na água (leg.ts), a cabeleira que chega ao rio (tresses.ts), o pente e o rosto.
 */
/** Onde o cabelo de trás se deita: o alto da pedra, atrás dela. */
const ROCK_TOP = 236
const CLAW = [0.25, 0.4, 0.55, 0.3, 0]
/** Boca no espaço da cabeça, de onde sai a língua. */
const MOUTH: Pt = [350, 95.6]
const CENTERS: Record<Side, Pt> = { near: [345, 157], far: [379, 157] }

const COMB_SIZE = 0.95
const matrix = (m: number[]) => `matrix(${m.map(fix).join(' ')})`

/**
 * Pente de buxo na mão de cá (held 1) ou no cabelo (0), no espaço do tronco. A mão o segura por uma ponta da lombada, que
 * atravessa o punho, e o resto sai pelo lado do mínimo, de dentes para os dedos; no meio de uma troca ele vai de um lugar ao outro.
 * As mechas que cobrem os dentes dele no cabelo (comb.veil) ficam sempre no lugar dele lá.
 */
function placeComb(ink: Pen, hand: HandPose, head: number, held: number) {
  const [x, y] = palmOf(hand, 9, -7, 2.5)
  const [along, across] = hand.axes
  const inHand = [across[0], across[1], along[0], along[1]].map((v) => v * COMB_SIZE).concat([x, y])
  const [a, b, c, d, e, f] = COMB_SPOT
  const [o, ex, ey] = [onBody([e, f], head), onBody([e + a, f + b], head), onBody([e + c, f + d], head)]
  const inHair = [ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]]
  ink.move('comb.hand', matrix(inHair.map((v, i) => lerp(v, inHand[i], held))))
  ink.move('comb.veil', matrix(inHair))
}

/** A língua que lambe os dedos, no espaço da cabeça: sai entre os lábios, deita no de baixo e varre de lado. */
function lick(ink: Pen, out: number, t: number) {
  if (out <= 0.01) {
    ink.d('tongue', '')
    return
  }
  const [x, y] = MOUTH
  const sweep = Math.sin(t * 5.4)
  const [tx, ty] = [x - 0.8 - 2.8 * out, y + 1 + (1.2 + 0.7 * sweep) * out]
  ink.d('tongue', closed([[x + 1.7, y - 0.2], [x + 1, y + 1.5], [tx + 1.9, ty + 1.3], [tx + 0.2, ty + 1], [tx - 0.6, ty - 0.2], [tx + 0.4, ty - 1], [x - 1.6, y - 0.3]]))
}

/** Expressões que cruzam o rosto de base: na isca, as da coreografia; no combate, a gargalhada e o piscar. */
function face(ink: Pen, act: Act, t: number) {
  // A careta do golpe (.face-hurt) tem o queixo mais alto que o do riso, que sobraria por baixo dela.
  const laugh = ramp(laughOf(act, t), 0.4, 0.6) * (1 - plateau(t - act.marks.hit, 0.2, 0.25, 1.7, 1.9))
  if (act.lure) {
    const looks = lureFaceOf(act, t)
    // O bote também ri: o riso cobre o rosto da coreografia, e a piscadela e o lábio mordido, por cima dele, saem enquanto dura.
    looks.laugh = Math.max(looks.laugh, laugh)
    ;(['wink', 'bite', 'blink'] as const).forEach((key) => (looks[key] *= 1 - laugh))
    Object.entries(looks).forEach(([key, o]) => ink.fade(`face.${key}`, o))
    return
  }
  const blink = act.s === 4 ? 0 : plateau(t % 4.6, 2.1, 2.15, 2.2, 2.3)
  ;['sing', 'sultry', 'wink', 'bite'].forEach((key) => ink.fade(`face.${key}`, 0))
  ink.fade('face.blink', blink)
  // O riso sobe e desce devagar (os seios e a cabeça vão com ele), mas o rosto troca em poucos quadros.
  ink.fade('face.laugh', laugh)
}

function draw(ink: Pen, act: Act, mood: Mood, t: number, turn: number) {
  const { s, lure, marks } = act
  const grips: Partial<Record<Side, Pt>> = {}
  const shrugs: Record<Side, Pt> = { near: [0, 0], far: [0, 0] }
  const hands: Partial<Record<Side, HandPose>> = {}
  // A mão de cá fica em duas camadas em volta do pente enquanto o segura e meio segundo antes e depois, junto dele no cabelo.
  const split = [-0.5, 0, 0.5].some((dt) => combOf(act, t + dt) > 0)
  for (const side of ['near', 'far'] as const) {
    const { bones, hand, shift } = limbOf(side, (at) => gestureOf(side, act, at), t, {
      calm: 1 - fallenAt(act, t),
      shake: trembling(act),
      drum: side === 'far' ? drumming(act, t) : 0,
    })
    shrugs[side] = shift
    const [gx, gy] = palmOf(hand, 8.4, 0, 3.4)
    grips[side] = [gx, gy]
    drawArm(ink, side, bones, { light: LIGHTS[side], wrist: slim(hand) })
    hands[side] = hand
    // Na frente do pente ficam os dedos acima da palma e, quando ela dá as costas ao aluno, ela também. Sem ele a mão vai toda na
    // frente, por cima das mechas que cobrem os dentes dele no cabelo.
    if (side === 'near') drawSplitHand(ink, side, hand, LIGHTS.near, lure ? 0 : CLAW[s], (slot, palm, tips) => !split || tips || slot >= palm + Number(hand.axes[2][2] > 0))
    else drawHand(ink, 'far.hand', hand, LIGHTS.far, lure ? 0 : CLAW[s])
  }
  // Fora dos trancos, a cabeleira anda menos de um décimo de unidade por quadro: vai em quadros alternados.
  const busy = turn === 0 || sinceLast(marks, t) < 3
  const { frame } = drawHair(ink, mood, t, grips, busy || turn % 2 === 0, seat)
  // Os trancos de uma vez entram no giro do tronco e na raiz da cabeleira juntos.
  const sway = frame.sway + joltOf(act, t)
  ink.turn('torso', sway)
  ink.turn('head', frame.head)
  // O pente troca de camada ao chegar ao cabelo, e as mechas fecham sobre os dentes enquanto ele entra.
  const held = combOf(act, t)
  placeComb(ink, hands.near!, frame.head, held)
  ink.fade('comb.hand', held > 0 ? 1 : 0)
  ink.fade('comb.hair', held > 0 ? 0 : 1)
  ink.fade('comb.veil', 1 - ramp(held, 0, 0.3))
  // O tronco respira como o de uma moça viva também no combate e, calada, devagar.
  const warp = drawTorso(ink, { ...mood, s: s === 4 ? 0 : s, lure }, t, frame, shrugs)
  drawNeck(ink, warp)
  // Os seios vão com a respiração e com os ombros (o mesmo campo do tronco), pulam no riso e cedem sob a mão da carícia.
  const laugh = laughOf(act, t)
  const press = caressOf(act, t).press
  for (const side of ['near', 'far'] as const) {
    const c = CENTERS[side]
    const [x, y] = warp(c)
    const bounce = laugh * 0.9 * Math.abs(Math.sin(t * 15))
    const [dx, dy] = side === 'far' ? [-0.8 * press, -1.6 * press] : [0, 0]
    ink.move(`bust.${side}`, `translate(${fix(x - c[0] + dx)} ${fix(y - c[1] - bounce + dy)})`)
  }
  ink.fade('bust.squeeze', press)
  face(ink, act, t)
  lick(ink, lickOf(act, t), t)
  drawLegs(ink, act, t)
  if (busy || turn % 2 === 1) drawTresses(ink, act, t, { ...frame, sway })
}

export const useYamahime = (svg: RefObject<SVGSVGElement | null>, { s, lure, caress, event }: { s: number; lure: boolean; caress: boolean; event: DragonEvent | null }) => {
  useClock(svg, { s, lure, caress: lure && caress }, { event }, (act) => {
    // O cabelo da Nure-onna anda como o de uma moça de pé (stand): sem a serpente, sem o tombo; quem segura as mechas é a
    // coreografia dela.
    const mood: Mood = {
      s: Math.min(s, 3), lure: false, caress: false, marks: act.marks, strike: act.strike,
      stand: {
        floor: () => ROCK_TOP,
        head: (t) => headOf(act, t) + 1.6 * laughOf(act, t) * Math.sin(t * 15),
        hold: (side, t) => holdOf(side, act, t),
        released: (side, t) => releasedOf(side, act, t),
        toss: (t) => tossOf(act, t),
      },
    }
    return (ink, t, turn) => draw(ink, act, mood, t, turn)
  })
}
