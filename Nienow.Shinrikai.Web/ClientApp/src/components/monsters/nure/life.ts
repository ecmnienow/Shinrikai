import { noise, type Pt } from '../../battle/art'
import type { ArmBones } from './arm'
import { caressAt } from './bath'
import type { Side } from './clips'
import type { Mood } from './gestures'
import { tipOf, type HandPose } from './hand'
import { clamp, disc, fix, mixPt, p2, plateau, ramp, smooth, type Pen } from './kin'

/*
 * O que liga o corpo ao resto: a gota que escolhe para que lado do antebraço correr, o rastro das garras no ar, a sombra
 * da mão onde ela encosta, o cabelo que boia na poça e as cracas que abrem na volta de trás.
 */
export type Limb = { bones: ArmBones; hand: HandPose; speed: number }

/**
 * Gotas do antebraço: correm sempre para a ponta mais baixa, o pulso com o braço caído ou o cotovelo com a mão erguida, e
 * dali despencam. O lado é decidido quando a gota nasce, para ela não dar meia-volta no caminho.
 */
function rolling(past: (t: number) => Limb, now: Limb, t: number, floor: number, seed: number) {
  let [drops, glints] = ['', '']
  for (let j = 0; j < 3; j++) {
    const period = 2.6 + 0.9 * noise(seed + j)
    const born = Math.floor(t / period + j * 0.37) * period - j * 0.37 * period
    const age = (t - born) / period
    const { elbow, wrist } = past(born).bones
    const raised = wrist[1] < elbow[1]
    const run = clamp(age / 0.72) ** 1.7
    const { bones } = now
    const [from, to] = raised ? [bones.wrist, bones.elbow] : [bones.elbow, bones.wrist]
    const k = 0.1 + 0.9 * run
    // Rente à borda de baixo, que a gravidade procura.
    const thick = raised ? 1.6 + 2.6 * run : 4 - 1.8 * run
    let [x, y] = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + thick * 0.8]
    if (age > 0.72) {
      const left = past(born + 0.72 * period).bones
      const end = raised ? left.elbow : left.wrist
      const fall = (age - 0.72) * period
      ;[x, y] = [end[0], end[1] + 4 + 210 * fall * fall]
      if (y > floor) continue
    }
    drops += disc(x, y, 0.75)
    glints += disc(x - 0.22, y - 0.28, 0.26)
  }
  return { drops, glints }
}

/** Rastro das garras quando a mão corta o ar: a linha que cada ponta percorreu no último décimo de segundo. */
const slash = (past: (t: number) => Limb, t: number) =>
  [0, 1, 2, 3].map((i) => {
    const path = [0, 0.025, 0.05, 0.075, 0.1].map((back): Pt => {
      const tip = tipOf(past(t - back).hand, i)
      return [tip[0], tip[1]]
    })
    return `M${p2(path[0])}${smooth(path)}`
  }).join('')

// Onde cada mão pousa no corpo: o quadril e o rasgo do flanco (posição do pulso).
const TOUCHES: Record<Side, Pt> = { near: [326, 176], far: [398, 190] }

/** Fios que boiam na poça, no espaço do cenário: saem de onde as mechas entram na água e se abrem em leque. */
const FLOATS = Array.from({ length: 13 }, (_, i) => {
  const near = i < 5
  return {
    root: (near ? [318 + 3 * i, 257 + 0.8 * i] : [398 + 5.5 * (i - 5), 258 + 1.7 * noise(i)]) as Pt,
    dir: near ? 172 - 9 * i : 4 + 5.5 * (i - 6),
    len: near ? 26 + 22 * noise(i + 3) : 48 + 46 * noise(i + 9),
    width: 0.8 + 1.1 * noise(i + 21),
    seed: i * 2.7,
  }
})
function floating(t: number) {
  let [fill, sheen] = ['', '']
  FLOATS.forEach(({ root, dir, len, width, seed }) => {
    const line = Array.from({ length: 7 }, (_, k): Pt => {
      const u = k / 6
      const a = ((dir + 7 * Math.sin(t * 0.5 + seed)) * Math.PI) / 180
      const wave = 5.2 * u * Math.sin(t * 0.95 - 5 * u + seed)
      // A água está deitada: o que anda para o fundo encurta.
      return [root[0] + Math.cos(a) * len * u - Math.sin(a) * wave, root[1] + (Math.sin(a) * len * u + Math.cos(a) * wave) * 0.42]
    })
    const side = (k: 1 | -1) => line.map(([x, y], i): Pt => [x, y + k * width * (1 - i / 6) ** 0.7])
    const back = side(-1).reverse()
    fill += `M${p2(side(1)[0])}${smooth(side(1))}L${p2(back[0])}${smooth(back)}Z`
    sheen += `M${p2(mixPt(line[0], line[1], 0.5))}${smooth(line.slice(0, 5).map(([x, y]): Pt => [x, y - width * 0.4]))}`
  })
  return { fill, sheen }
}

/** Cracas e conchinhas do dorso da volta de trás, que fica parada (x, y, raio). */
export const BARNACLES: [number, number, number][] = [[500, 244, 2.6], [507, 250, 2], [472, 242, 2.2], [464, 248, 1.6], [430, 243, 2.4], [438, 249, 1.8], [516, 246, 1.5], [480, 247, 1.3]]
/** Os cirros da craca: um leque de plumas que sai, varre a água da chuva e se recolhe, cada uma no seu tempo. */
const cirri = (t: number) => BARNACLES.map(([x, y, r], i) => {
  const open = plateau((t * 0.55 + noise(i + 70) * 3) % 3, 0.2, 0.7, 1.5, 1.9)
  if (open < 0.05) return ''
  return Array.from({ length: 6 }, (_, k) => {
    const a = ((-150 + 24 * k + 12 * Math.sin(t * 2.6 + i)) * Math.PI) / 180
    const len = r * 2.1 * open
    const tip: Pt = [x + Math.cos(a) * len, y - r * 0.3 + Math.sin(a) * len]
    return `M${fix(x)} ${fix(y - r * 0.2)}Q${fix(x + Math.cos(a) * len * 0.5)} ${fix(y - r * 0.4 + Math.sin(a) * len * 0.9)} ${fix(tip[0] + 0.8 * open)} ${fix(tip[1] + 0.4 * open)}`
  }).join('')
}).join('')

export function drawLife(ink: Pen, { s, lure, caress }: Mood, t: number, limbs: Partial<Record<Side, Limb>>, past: Record<Side, (t: number) => Limb>) {
  for (const side of ['near', 'far'] as const) {
    const limb = limbs[side]
    if (!limb) continue
    const { hand, speed } = limb
    if (s < 4) {
      const { drops, glints } = rolling(past[side], limb, t, lure ? 192 : 296, side === 'near' ? 11 : 17)
      ink.d(`${side}.rolls`, drops)
      ink.d(`${side}.rolls.glints`, glints)
    }
    // Só vale desenhar o rastro quando a mão passa depressa.
    const cutting = lure || s === 4 ? 0 : ramp(speed, 130, 330)
    ink.d(`${side}.slash`, cutting > 0 ? slash(past[side], t) : '')
    ink.fade(`${side}.slash`, 0.65 * cutting)
    const [tx, ty] = TOUCHES[side]
    // No seio a sombra assenta com a mão e aperta quanto mais ela empurra.
    const { reach, press } = caress && side === 'far' ? caressAt(t) : { reach: 0, press: 0 }
    ink.fade(`${side}.hand.cast`, Math.max(0.3 * (1 - ramp(Math.hypot(hand.wrist[0] - tx, hand.wrist[1] - ty), 5, 17)), reach * (0.12 + 0.18 * press)))
  }
  if (ink.has('pool.hair') && lure) {
    const { fill, sheen } = floating(t)
    ink.d('pool.hair', fill)
    ink.d('pool.hair.sheen', sheen)
  }
  if (ink.has('barnacle.cirri')) ink.d('barnacle.cirri', cirri(t))
}
