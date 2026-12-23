import { samples, type Pt } from '../../../../battle/art'
import { DORSAL_AXES, NECK_AXES, NECK_NODES, RING_FALLS, SACRAL_AXES, TAIL_AXES, TAIL_NODES, type Axis } from '../frame'
import type { Mark } from '../ink'
import { bone, type Bone } from './bone'
import { flat, gem, pin, stroke, tusk } from './sculpt'

/*
 * Coluna, do pescoço ao ferrão. Cada vértebra tem o corpo em carretel, o arco com os encaixes que montam na vizinha e a apófise
 * varrida para trás; no pescoço, a costela que desce rente à garganta, e na cauda, o arco de baixo.
 */
const line = (on: Axis, k: number, ps: Pt[]) => ps.map(([t, d]) => on(t, d * k))
/** Corpo e arco, na grossura k. */
const body = (on: Axis, k: number): Mark[] => [
  ...flat(line(on, k, [[0, -5.6], [0.14, -6.6], [0.34, -4.5], [0.5, -3.9], [0.66, -4.5], [0.86, -6.6], [1, -5.6], [1.05, 0], [1, 5.8], [0.86, 6.9], [0.66, 4.7], [0.5, 4], [0.34, 4.7], [0.14, 6.9], [0, 5.8], [-0.04, 0]]), { deep: 0.9 }),
  ['seam', stroke(line(on, k, [[0.15, -6], [0.2, 0], [0.15, 6.2]]), line(on, k, [[0.85, -6], [0.8, 0], [0.85, 6.2]]))], ['hair', stroke(line(on, k, [[0.28, 2.6], [0.72, 2.6]]))],
]
const arch = (on: Axis, k: number): Mark[] => [
  ...flat(line(on, k, [[0.2, -4], [0.06, -8.2], [-0.14, -8.8], [-0.22, -11.8], [-0.02, -13.4], [0.24, -12.4], [0.5, -11.6], [0.76, -12.4], [1, -14], [1.2, -12.8], [1.14, -9.8], [0.95, -8.2], [0.8, -4], [0.62, -6.4], [0.38, -6.4]])),
  ['deep', `M${line(on, k, [[0.4, -5.4], [0.6, -5.4], [0.55, -7.4], [0.45, -7.4]]).map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`],
]
/** Apófise do dorso, até a altura h, com a ponta em t = to. */
const process = (on: Axis, k: number, h: number, to: number): Mark[] => tusk([on(0.5, -9 * k), on(0.5 + (to - 0.5) * 0.3, -9 * k - (h - 9 * k) * 0.52), on(to, -h)], 4.6 * k, { rings: 0, taper: 0.62 })
const crystal = (on: Axis, k: number) => gem(line(on, k, [[0.3, 0], [0.42, -1.9], [0.6, -1.9], [0.72, 0], [0.6, 1.9], [0.42, 1.9]]))

// ——— Pescoço ———
const NECK_K = [1.12, 1.06, 0.98, 0.9, 0.84]
const cervical = (on: Axis, i: number): Bone[] => {
  const k = NECK_K[i]
  const [up, down] = [NECK_NODES[i].up, NECK_NODES[i].down]
  // Costelas do pescoço: a da frente, comprida, na curva da garganta; a de trás, curta, encostada no corpo.
  const rib = (at: number, reach: number, w: number) => tusk(line(on, 1, [[at, 5 * k], [at - 0.1, 5 * k + reach * 0.34], [at - 0.52, reach * 0.74], [at - 1.18, reach * 0.96]]), w * k, { rings: 0, taper: 0.55 })
  return [
    bone(`neck${i}`, process(on, k, up * 1.12, -0.62), { from: 18 + (i % 2) }),
    bone(`neck${i}`, [...rib(0.94, down * 0.6, 2), ...rib(0.62, down * 0.92, 2.7)], { from: 17 + (i % 3) }),
    bone(`neck${i}`, [...body(on, k), ...arch(on, k), ...crystal(on, k), ...pin(on(0.02, 0), 2.5 * k)], { surge: 3 + i * 0.8 }),
  ]
}

// ——— Dorso e sacro ———
/** Altura das apófises do dorso: crescem na cernelha e deitam na bacia. */
const HEIGHTS = [30, 30, 27, 25, 24, 23, 22, 21, 20]
const dorsal = DORSAL_AXES.map((on, i): Bone => bone('torso', [
  ...process(on, 1, HEIGHTS[i], 1.7), ...body(on, i ? 0.98 : 1.1), ...arch(on, 0.98), ...(i % 2 ? crystal(on, 0.98) : []),
], { opens: RING_FALLS[Math.max(0, i - 1)] })).reverse()
const sacral = SACRAL_AXES.map((on, i): Bone => {
  const k = 0.98 - i * 0.03
  return bone('rump', [...process(on, k, 21 - i, 1.4), ...tusk([on(0.4, 5 * k), on(0.66, 11 * k), on(1.2, 16 * k)], 3 * k, { rings: 0, taper: 0.6 }), ...body(on, k), ...arch(on, k), ...crystal(on, k)], { surge: i })
})

// ——— Cauda ———
const LAST = TAIL_AXES.length - 1
/** Degrau em que cada vértebra da cauda cai, da ponta para a raiz; as duas primeiras ficam. */
export const tailFrom = (k: number) => (k < 2 ? undefined : 13 + Math.floor((LAST - k) * 0.9))
const caudal = (on: Axis, i: number): Bone => {
  const { up, down } = TAIL_NODES[i]
  const k = Math.max(0.3, up / 27)
  const more = { from: tailFrom(i), surge: 3 + i }
  // Ferrão: a lâmina de dois fios e as duas farpas da raiz.
  if (i === LAST) return bone('tail9', [...[-1, 1].flatMap((s) => tusk([on(0.1, 0), on(0.3, 4.4 * s), on(0.02, 9.4 * s)], 2, { rings: 0 })), ...tusk(samples(3).map((t) => on(t, 0)), 5.4, { rings: 3, groove: true, taper: 0.72 })], more)
  return bone(`tail${i}`, [
    ...process(on, k, up * 1.06, 1.5), ...(i < 7 ? tusk([on(0.24, 5 * k), on(0.5, down * 0.5), on(1.2, down * 0.86)], 3 * k, { rings: 0, taper: 0.6 }) : []),
    ...body(on, k), ...(i < 7 ? arch(on, k) : []), ...crystal(on, k),
  ], more)
}

export const SPINE = { neck: NECK_AXES.flatMap(cervical), dorsal, sacral, tail: TAIL_AXES.map(caudal) }
