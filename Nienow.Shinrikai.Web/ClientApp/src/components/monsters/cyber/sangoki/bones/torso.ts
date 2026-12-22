import { add, angleOf, polar, pt, samples, type Pt } from '../../../../battle/art'
import { HIND_LIMB } from '../../../Dragon'
import { hullAt } from '../../../parts/Mech'
import { oval } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { arcPlate, blade, line, path, TURNS } from '../armor/kit'
import { spike } from '../armor/skull'
import { CORE } from '../armor/torso'
import { ribAt } from '../armor/under'
import { centrum, long, type Bone } from './bone'

// Tronco, no sistema do Dragon: o dorso sob a crista, a caixa das costelas em volta do reator, a quilha sob o ventre e a bacia.

const OPENS = 8
const bone = (from: number, c: Pt, marks: Mark[], more: Partial<Bone> = {}): Bone => ({ slot: 'torso', from, c, w: 5, axis: angleOf(c, add(c, [10, 0])), opens: OPENS, marks, ...more })

// ——— Dorso: uma vértebra sob cada espinho da crista (SPINES, no suit), e mais uma na cernelha ———
const BACK = [366, 385, 404, 424, 446, 468, 490, 510, 528]
const VERTEBRAE = BACK.map((x, i): Bone => {
  const [x0, x1] = [i ? (BACK[i - 1] + x) / 2 : x - 9.5, i < BACK.length - 1 ? (BACK[i + 1] + x) / 2 : x + 8]
  const on = (u: number, depth: number) => add(hullAt(x0 + (x1 - x0) * u, 0), [0, depth])
  return bone(20, on(0.5, 18), [
    ...spike(0, on(0.22, 12.4), on(0.74, 12.4), add(hullAt(x, 0), polar(i ? 19 : 9, -46 + i * 3)), 2).marks,
    // A apófise em que a costela se prende
    ...spike(0, on(0.62, 22), on(0.34, 22), on(0.58, 30), 0.6).marks,
    ...centrum(on, 11.4, 23.4, 1.3),
  ], { w: 7 })
})

// ——— Costelas ———
const RIBS = [372, 393, 414, 435, 456, 477, 498]
const RIB_FALLS = [20, 20, 18, 18, 16, 16, 14]
const ribLine = (x: number, side: number, h: number, by: Pt) => samples(9).map((u) => add(ribAt(x, h * (1 - 0.3 * u), 0.16 + 0.8 * u, side), by))
/** Costela na linha da lâmina de aço-canhão que a cobria, mais estreita; a cada duas, a medula acesa, como nela. */
const rib = (x: number, i: number, far: boolean): Bone => {
  const by: Pt = far ? [7, -4] : [0, 0]
  const [lead, trail] = [ribLine(x, -1, 3.1, by), ribLine(x, 1, 3.1, by)]
  const on = (k: number, u: number): Pt => [lead[k][0] + (trail[k][0] - lead[k][0]) * u, lead[k][1] + (trail[k][1] - lead[k][1]) * u]
  const slit = line([on(3, 0.6), on(5, 0.6), on(7, 0.58)])
  return bone(RIB_FALLS[i], on(5, 0.5), [
    ...blade(lead, trail, 0.42, true), ...(i % 2 ? [['navy', path([on(2, 0.6), on(3, 0.78), on(7, 0.78), on(8, 0.58), on(7, 0.42), on(3, 0.42)])], ['aura', slit], ['neon', slit]] as Mark[] : []),
    ['seam', line([on(2, 0.04), on(2, 0.96)]) + line([on(8, 0.04), on(8, 0.96)])], ['bolt', `${pt(on(1, 0.5))} .6 ${pt(on(8, 0.5))} .5`],
  ], { slot: far ? 'back' : 'torso', far, axis: 82 })
}

// ——— Peito e quilha ———
const KEEL = [506, 484, 462, 440, 418, 396, 374]
const keel = (x: number, i: number): Bone => {
  const edge = (v: number, sag: number) => samples(4).map((u) => hullAt(x + 1 + 19.4 * u, v + sag * Math.sin(Math.PI * u)))
  const gem = [hullAt(x + 4.4, 0.948), hullAt(x + 10, 0.936), hullAt(x + 17, 0.948), hullAt(x + 10, 0.96)]
  return bone(16 + Math.floor(i / 2), hullAt(x + 10, 0.92), [
    ...blade(edge(0.918, 0.01), edge(0.985, -0.008), 0.42, true), ['navy', path(gem)], ['azure', path(gem.map((p) => add(p, [(hullAt(x + 10, 0.93)[0] - p[0]) * 0.3, 0])))], ['bolt', `${pt(hullAt(x + 2.6, 0.948))} .5`],
  ], i < 6 ? { surge: { turn: TURNS.belly + 5 - i, gem, r: 15 } } : {})
}
const BREAST: Bone[] = [
  // Fúrcula: o V do cristal do peito, agora de osso
  bone(19, [352, 206], spike(0, [358, 194], [345, 194], [352, 222], 0).marks, { axis: 90 }),
  bone(20, [357, 226], long([353, 218], [372, 240], [3.5, 2.3, 3.5]), { axis: 50 }),
]

// ——— Bacia: o ílio sob a chapa da garupa, o ísquio e o púbis em volta do reator do quadril ———
const HIP = HIND_LIMB.rest[0]
const PELVIS: Bone[] = [
  bone(20, [486, 220], long([490, 206], [480, 236], [4.6, 2.9, 2.6, 3.8]), { axis: 100 }),
  bone(20, [522, 216], long([508, 204], [534, 228], [5, 3.1, 2.8, 4.2]), { axis: 42 }),
  bone(20, [512, 180], [
    ...blade([[478, 174], [490, 167], [506, 165], [522, 170], [536, 183], [541, 197]], [[480.4, 180.6], [490.8, 174.4], [506, 172.7], [519.6, 177.6], [531.2, 189], [536.8, 200.4]], 0.42, true),
    ['navy', 'M498 167.6L508 167.2L520.6 171.6L531 182L530 183.4L519.8 173.8L507.4 169.4L498.2 169.8Z'], ['aura', 'M500 168.8L508 168.4L520 172.8L530 182.4'], ['neon', 'M500 168.8L508 168.4L520 172.8L530 182.4'], ['seam', 'M492 166.8L493 172.4M524 171.6L521 176.6'], ['bolt', '484 175.4 .8 535.6 195.6 .8'],
  ], { w: 9 }),
  bone(20, HIP, [['ink', oval(HIP, 11.8)], ...[0, 1, 2, 3].flatMap((k) => arcPlate(HIP, 8, 10.8, k * 90 + 6, k * 90 + 84))], { w: 11 }),
]

// ——— Reator: a carcaça por baixo do berço, com os braços que a prendem ao dorso e à quilha ———
const at = (deg: number, r: number) => add(CORE, polar(r, deg))
export const CORE_FRAME: Bone[] = [
  bone(20, at(-90, 24), [
    ...long(at(-112, 18), hullAt(424, 0.24), [2.9, 1.9, 2.7], 0.3), ...long(at(-62, 18), hullAt(446, 0.24), [2.9, 1.9, 2.7], 0.3),
    ...long(at(112, 18), hullAt(424, 0.93), [2.9, 1.9, 2.7], 0.3), ...long(at(64, 18), hullAt(446, 0.93), [2.9, 1.9, 2.7], 0.3),
  ]),
  bone(20, CORE, [
    ['ink', oval(CORE, 20.4)], ...[0, 1, 2, 3, 4, 5].flatMap((k) => arcPlate(CORE, 15, 19, k * 60 + 4, k * 60 + 56)),
    ['azure', [0, 1, 2, 3, 4, 5].map((k) => oval(at(k * 60, 17), 1.3)).join('')],
  ], { w: 17 }),
]

export const FAR_CAGE: Bone[] = RIBS.map((x, i) => rib(x, i, true))
export const CAGE: Bone[] = [...PELVIS.slice(0, 2), ...KEEL.map(keel), ...BREAST, ...RIBS.map((x, i) => rib(x, i, false)).reverse(), ...VERTEBRAE.slice().reverse(), ...PELVIS.slice(2)]
