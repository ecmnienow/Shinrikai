import { add, polar, pt, samples, type Pt } from '../../../../battle/art'
import { TAIL_LEN } from '../../../Dragon'
import type { Mark } from '../../nigoki/ink'
import { blade, line, path, TURNS } from '../armor/kit'
import { MANE_ROOTS, RINGS } from '../armor/neck'
import { spike } from '../armor/skull'
import { arched, barbBone, type Vertebra } from '../armor/tail'
import { joint } from '../armor/vertebra'
import { centrum, cord, long, type Bone } from './bone'

// ——— Pescoço: uma vértebra sob cada módulo da armadura ———
const [UP, DOWN] = [-0.62, 0.05]
/**
 * Vértebras cervicais. A espinha fica debaixo do soquete do espinho da crina, a costela segue a escama da garganta e a junta
 * está no mesmo cubo da carcaça e cai com a costela. Caem primeiro as costelas, depois as espinhas.
 */
export const NECK_BONES: Bone[] = RINGS.map((_, k) => RINGS.length - 1 - k).flatMap((i): Bone[] => {
  const { on } = RINGS[i]
  const piece = { slot: 'neck', link: i, axis: -30, opens: 10 }
  const gem = [on(0.42, 0.68), on(0, 0.73), on(-0.34, 0.82), on(-0.02, 0.81), on(0.42, 0.77)]
  return [
    { ...piece, from: 18 + (i % 2), c: MANE_ROOTS[i], w: 3, marks: spike(0, on(0.78, UP + 0.08), on(0.26, UP + 0.08), add(MANE_ROOTS[i], polar(20 - i, -36 + i * 2)), 1.8).marks },
    { ...piece, from: 20, c: on(0.5, -0.2), w: 6, marks: [
      // A apófise que desce até a junta da costela
      ['ink', path([on(0.3, -0.06), on(0.06, -0.06), on(-0.08, 0.4), on(0.06, 0.42)])], ['mid', path([on(0.25, -0.02), on(0.1, -0.02), on(-0.03, 0.38), on(0.04, 0.39)])], ...centrum(on, UP, DOWN, 0.07),
    ] },
    { ...piece, from: 16 + Math.floor((5 - i) / 2), c: on(0.2, 0.66), w: 3, marks: [
      ...blade([on(0.9, 0.5), on(0.62, 0.6), on(0.2, 0.65), on(-0.24, 0.71), on(-0.74, 0.88)], [on(0.98, 0.64), on(0.7, 0.78), on(0.24, 0.86), on(-0.2, 0.9), on(-0.7, 0.93)], 0.4, true),
      ['navy', path(gem)], ['azure', path([gem[0], gem[1], gem[2], on(0.02, 0.77), on(0.41, 0.72)])], ['seam', line([on(0.62, 0.6), on(0.68, 0.78)])], ['bolt', `${pt(on(0.82, 0.6))} .5`], ...joint(on(-0.02, 0.38), 2.9),
    ], surge: { turn: TURNS.neck + i, gem, r: 13 + i * 1.4 } },
  ]
})

// ——— Cauda: uma vértebra sob cada gomo, no sistema dele ———
const TAIL_LAST = TAIL_LEN.length - 1
/** Vértebra caudal: a espinha segue a barbatana (lean), e o arco de baixo, a concha do ventre. */
const caudal = (v: Vertebra, lean: number): Mark[] => {
  const on = arched(v)
  return [
    ...spike(0, on(0.32, -0.2), on(0.56, -0.2), add(on(0.72, -0.94), polar((5 + v.h0 * 0.86) * 0.72, lean)), 2).marks,
    ...spike(0, on(0.54, 0.18), on(0.34, 0.18), on(0.98, 0.94), 1.6).marks,
    ...centrum(on, -0.3, 0.27, 0.05), ...joint([0, 0], v.h0 * 0.2),
  ]
}
export const tailBone = (v: Vertebra, lean: number) => (v.k === TAIL_LAST ? [...long([0, 0], [v.len * 0.58, 0], [v.h0 * 0.34, v.h0 * 0.18, v.h0 * 0.26], 0.2), ...barbBone(v), ...joint([0, 0], v.h0 * 0.3)] : caudal(v, lean))
export const tailCord = (v: Vertebra): Pt[] => (v.k === TAIL_LAST ? [[v.len * 0.2, -1], [v.len * 0.4, -1], [v.len * 0.4, 1], [v.len * 0.2, 1]] : cord(arched(v), -0.3, 0.27))
/** Degrau em que cada vértebra cai, da ponta para a raiz. */
export const tailBoneFall = (k: number) => 12 + Math.floor((TAIL_LAST - k) / 2)

/** Engate do pescoço no tronco: o pivô esférico entre a última vértebra e a primeira do dorso. */
export const rootJoint = (thorax: Pt, neck: Pt): Mark[] => [
  ...long(add(thorax, [16, 0]), add(neck, [-22, 2]), [5.4, 3.6, 5.4], 0.3), ['ink', path(samples(8).map((u) => add(thorax, polar(8.6, u * 360))))], ...joint(thorax, 7),
]
