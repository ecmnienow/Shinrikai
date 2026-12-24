import { type Pt } from '../../battle/art'
import type { ArmBones } from '../nure/arm'
import type { Side } from '../nure/clips'
import type { HandPose } from '../nure/hand'
import { cross, fix, inFrame, mix3, p2, pill, plus, sin, times, unit, type Disc, type Pen, type V3 } from '../nure/kin'

/*
 * Ossos do braço da Hone-onna sobre as juntas do rig: o úmero, o rádio e a ulna, o carpo, os metacarpos e as falanges, cada
 * um pintado na sua profundidade.
 */
// Osso longo em cortes [posição, raio]: a base larga em taça, a haste fina e a cabeça de novo cheia; a última falange
// alarga pouco e acaba em ponta.
type Cut = [number, number]
const LONG: Cut[] = [[0, 0.72], [0.05, 0.94], [0.15, 0.78], [0.32, 0.54], [0.55, 0.47], [0.75, 0.54], [0.88, 0.7], [0.95, 0.76], [1, 0.62]]
const LAST: Cut[] = [[0, 0.7], [0.07, 0.94], [0.2, 0.66], [0.42, 0.4], [0.66, 0.42], [0.8, 0.4], [1, 0.12]]
/** Raio de cada osso, do metacarpo à ponta. */
const THICK = [1.12, 1.08, 0.9, 0.74]

// Carpo no plano da palma (x para os dedos, y para o polegar), cada osso pelos cantos e a altura dele: escafoide, semilunar,
// piramidal, trapézio, trapezoide, capitato, hamato e o pisiforme, que salta na palma. A fileira é um arco, com o meio no dorso.
const CARPALS: [Pt[], number][] = [
  [[[-0.7, 0.9], [0.4, 0.5], [1.5, 1.2], [1.7, 2.3], [0.6, 2.7], [-0.5, 2]], -0.2],
  [[[-1, -0.7], [-0.6, 0.4], [0.5, 0.2], [1, -0.4], [0.3, -1]], -0.5],
  [[[-0.5, -1.5], [0.5, -1.3], [1.3, -1.8], [0.9, -2.6], [-0.1, -2.5]], -0.2],
  [[[1.8, 2.4], [2.4, 1.9], [3.3, 2.3], [3.2, 3.2], [2.2, 3.4]], 0.3],
  [[[2.2, 1.3], [3.7, 1], [4, 1.8], [2.8, 2]], -0.3],
  [[[1.1, -0.4], [1.3, 0.6], [2.2, 0.9], [4, 0.7], [4.1, -0.5], [2.2, -0.8]], -0.5],
  [[[1.6, -1.4], [2.4, -1], [3.9, -0.9], [3.8, -2.6], [2.4, -2.5]], -0.2],
  [[[0.3, -2.3], [0.9, -1.9], [1, -2.7], [0.5, -2.8]], 1.3],
]
// Onde cada metacarpo se encaixa no carpo.
const ROOTS: V3[] = [[4, 1.7, -0.3], [4.3, 0.2, -0.5], [4.1, -1.2, -0.4], [3.8, -2.3, -0.1]]

export type Bone = { z: number; body: string; face: string; gleam: string; groove: string }
const chain = (discs: Disc[]) => discs.slice(1).map(([c, r], i) => pill(discs[i][0], c, discs[i][1], r)).join('')
/** Os mesmos volumes encolhidos e puxados para a luz: o que fica de fora deles é a sombra própria do osso. */
const lifted = (discs: Disc[], [lx, ly]: Pt) => chain(discs.map(([c, r]) => [plus(c, [lx * r * 0.3, ly * r * 0.3, 0]), r * 0.64]))
const ridge = (discs: Disc[], [lx, ly]: Pt) => `M${discs.map(([[x, y], r]) => p2([x + lx * r * 0.45, y + ly * r * 0.45])).join('L')}`

/** Contorno de um osso comprido num traço só, com as pontas redondas: k encolhe a largura, e shift o desloca inteiro. */
function outline(spine: Disc[], k: number, [sx, sy]: Pt) {
  const [[x0, y0]] = spine[0]
  const [[x1, y1]] = spine[spine.length - 1]
  const long = Math.hypot(x1 - x0, y1 - y0) || 1
  const [nx, ny] = [(y1 - y0) / long, (x0 - x1) / long]
  const edge = (way: 1 | -1) => spine.map(([[x, y], r]) => p2([x + sx * r + nx * r * k * way, y + sy * r + ny * r * k * way]))
  const cap = (r: number) => `A${fix(r * k)} ${fix(r * k)} 0 0 1 `
  const [right, left] = [edge(1), edge(-1).reverse()]
  return `M${right.join('L')}${cap(spine[spine.length - 1][1])}${left.join('L')}${cap(spine[0][1])}${right[0]}Z`
}

function longBone(from: V3, to: V3, back: V3, side: V3, r: number, light: Pt, cuts: Cut[]): Bone {
  // Um pouco mais curto que a distância entre as juntas (a cartilagem), e a haste arqueada para o dorso.
  const at = (u: number, w = 0, h = 0) => plus(mix3(from, to, 0.04 + 0.92 * u), plus(times(side, w * r), times(back, h * r)))
  // De frente, a base e, menos na ponta do dedo, os côndilos da cabeça são mais largos que de lado.
  const wide = Math.hypot(side[0], side[1])
  const spine = cuts.map(([u, k]): Disc => [at(u, 0, 0.22 * Math.sin(Math.PI * u)), r * (k + wide * (u < 0.1 ? 0.16 : u > 0.85 && cuts === LONG ? 0.12 : 0))])
  const h = back[2] > 0 ? 0.4 : -0.4
  const [shine, end] = [spine[2], spine[spine.length - 3]].map(([[x, y], w]) => p2([x + light[0] * w * 0.45, y + light[1] * w * 0.45]))
  return {
    z: (from[2] + to[2]) / 2,
    body: outline(spine, 1, [0, 0]),
    face: outline(spine, 0.64, [light[0] * 0.3, light[1] * 0.3]),
    gleam: `M${shine}L${end}`,
    groove: `M${p2(at(0.1, -0.55, h))}Q${p2(at(0.17, 0, h))} ${p2(at(0.1, 0.55, h))}${cuts === LONG ? `M${p2(at(0.99, 0, h))}L${p2(at(0.88, 0, h))}` : ''}`,
  }
}

/** Contorno convexo de poucos pontos. */
function convex(points: Pt[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (row: Pt[]) => {
    const edge: Pt[] = []
    for (const p of row) {
      while (edge.length > 1) {
        const [a, b] = [edge[edge.length - 2], edge[edge.length - 1]]
        if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0])) break
        edge.pop()
      }
      edge.push(p)
    }
    return edge.slice(0, -1)
  }
  return `M${[...half(sorted), ...half(sorted.reverse())].map(p2).join('L')}Z`
}
function carpal([corners, z]: (typeof CARPALS)[number], { wrist, axes }: HandPose, [lx, ly]: Pt): Bone {
  const points = [-0.7, 0.7].flatMap((h) => corners.map(([x, y]) => inFrame(wrist, [x, y, z + h], axes)))
  const [cx, cy, cz] = times(points.reduce<V3>((sum, p) => plus(sum, p), [0, 0, 0]), 1 / points.length)
  const scaled = (k: number, shift: number) => convex(points.map(([x, y]): Pt => [cx + (x - cx) * k + lx * shift, cy + (y - cy) * k + ly * shift]))
  return { z: cz, body: scaled(1.24, 0), face: scaled(0.88, 0.2), gleam: '', groove: '' }
}

/** Os ossos da mão, dos mais fundos aos mais próximos: root são o carpo e os metacarpos, e rays, as falanges. */
export function handBones(hand: HandPose, light: Pt): Record<'root' | 'rays', Bone[]> {
  const { fingers, wrist, axes } = hand
  const rays: Bone[] = []
  const root = CARPALS.map((c) => carpal(c, hand, light))
  fingers.forEach(({ joints, backs, side, girth }, i) => {
    const thumb = i === 4
    // O dedo da mão de carne começa no nó: o metacarpo, do carpo até ele, entra antes. O do polegar já vem nele.
    const points = thumb ? joints : [inFrame(wrist, ROOTS[i], axes), ...joints]
    const tops = thumb ? backs : [times(axes[2], -1), ...backs]
    const thick = thumb ? 1.16 : girth[0] / 1.5
    tops.forEach((back, k) => {
      const bone = longBone(points[k], points[k + 1], back, side, THICK[thumb && k > 0 ? k + 1 : k] * thick, light, k === tops.length - 1 ? LAST : LONG)
      ;(k === 0 ? root : rays).push(bone)
    })
  })
  const deep = (a: Bone, b: Bone) => a.z - b.z
  return { root: root.sort(deep), rays: rays.sort(deep) }
}
export const HAND_BONES = { root: 13, rays: 14 }

/** Um corpo de discos: contorno, face clara e a crista de luz da haste; os nós das pontas (knobs) entram sem crista. */
function body(shaft: Disc[], knobs: Disc[][], light: Pt, groove = ''): Bone {
  return {
    z: shaft.reduce((sum, [c]) => sum + c[2], 0) / shaft.length,
    body: chain(shaft) + knobs.map(chain).join(''),
    face: lifted(shaft, light) + knobs.map((k) => lifted(k, light)).join(''),
    gleam: ridge(shaft.slice(1, -1), light),
    groove,
  }
}

/**
 * Úmero, ulna e rádio. O eixo da dobradiça do cotovelo (hinge, para o lado do polegar com a palma para a frente) segura a cabeça
 * do rádio e a ulna; embaixo, quem as leva é a mão: quando ela se vira, o rádio cruza por cima da ulna.
 */
export function armBones(side: Side, { shoulder, elbow, wrist, axis, out }: ArmBones, { axes: [, thumb] }: HandPose, light: Pt): { upper: Bone; fore: Bone[] } {
  const [u, f] = [unit(plus(elbow, times(shoulder, -1))), unit(plus(wrist, times(elbow, -1)))]
  const hinge = times(unit(cross(axis, out)), side === 'near' ? 1 : -1)
  const on = (base: V3, along: V3, a: number, across: V3, c: number, back = 0): V3 => plus(plus(base, times(along, a)), plus(times(across, c), times(out, back)))
  const arm = (t: number, c = 0, back = 0) => on(mix3(shoulder, elbow, t), u, 0, hinge, c, back)
  const upper = body(
    ([[0.05, 2.5], [0.13, 2.25], [0.24, 1.8], [0.42, 1.55], [0.6, 1.5], [0.76, 1.65], [0.87, 2], [0.95, 2.3]] as Cut[]).map(([t, r]) => [arm(t, 0.5 * sin(t * 180)), r]),
    [
      // A cabeça redonda, voltada para o tronco, e o tubérculo do lado de fora.
      [[arm(0.02, -1.2), 3.3], [arm(0.05, -0.4), 2.9]], [[arm(0.03, 2), 1.9], [arm(0.13, 1), 1.7]],
      // Os epicôndilos, de um lado e do outro, e a roldana entre eles.
      [[arm(0.84, -1), 1.3], [arm(0.94, -3.7), 1.25]], [[arm(0.86, 1), 1.2], [arm(0.95, 3.2), 1.05]], [[arm(1, -1.7), 1.75], [arm(1, 1.8), 1.65]],
    ],
    light,
    `M${p2(arm(0.08, -3))}Q${p2(arm(0.13, -0.8))} ${p2(arm(0.1, 1.2))}M${p2(arm(0.9, -1.5, 1))}Q${p2(arm(0.86, 0, 1.4))} ${p2(arm(0.9, 1.4, 1))}M${p2(arm(1, -0.2))}L${p2(arm(0.96, -0.2))}`,
  )
  const shaft = (top: V3, foot: V3, bow: number, cuts: Cut[]) => cuts.map(([t, r]): Disc => [plus(mix3(top, foot, t), times(hinge, bow * sin(t * 180))), r])
  const low = (back: number, y: number): V3 => plus(plus(wrist, times(f, -back)), times(thumb, y))
  const ulnaTop = on(elbow, f, 2, hinge, -1.4, 0.4)
  const ulna = body(
    [...shaft(ulnaTop, low(2.4, -1.6), -0.5, [[0, 1.75], [0.1, 1.35], [0.24, 1.08], [0.5, 0.95], [0.76, 0.86], [0.92, 0.86], [1, 1.08]])],
    // O olécrano, o gancho que salta atrás do cotovelo, o bico da frente e o estiloide.
    [[[on(elbow, f, -2.1, hinge, -1, 2.1), 1.55], [on(elbow, f, 0.6, hinge, -1.2, 1.7), 1.7], [ulnaTop, 1.6]], [[on(elbow, f, 2.4, hinge, -1.2, -1.4), 0.8], [ulnaTop, 1.4]], [[low(1.2, -2.3), 0.44], [low(2.4, -1.8), 0.9]]],
    light,
    `M${p2(on(elbow, f, 0.2, hinge, -2.4, 1))}Q${p2(on(elbow, f, 1.4, hinge, -1.2, -0.6))} ${p2(on(elbow, f, 0.6, hinge, 0, 0.6))}`,
  )
  const radius = body(
    [...shaft(on(elbow, f, 2.6, hinge, 1.9), low(2.2, 0.9), 1, [[0, 1.4], [0.05, 1.42], [0.1, 0.92], [0.18, 1.2], [0.28, 1], [0.5, 0.98], [0.74, 1.06], [0.9, 1.4], [1, 1.62]])],
    [[[low(0.8, 2.3), 0.52], [low(2.6, 1.5), 1.2]]],
    light,
    `M${p2(on(elbow, f, 3.6, hinge, 0.7))}Q${p2(on(elbow, f, 4.2, hinge, 1.9))} ${p2(on(elbow, f, 3.6, hinge, 3.1))}M${p2(low(3.4, 0.2))}L${p2(low(6, 0.5))}`,
  )
  return { upper, fore: [ulna, radius].sort((a, b) => a.z - b.z) }
}

export const drawBones = (ink: Pen, key: string, bones: Bone[]) => bones.forEach(({ body: shape, face, gleam, groove }, i) => {
  ink.d(`${key}.${i}.body`, shape)
  ink.d(`${key}.${i}.face`, face)
  ink.d(`${key}.${i}.gleam`, gleam)
  ink.d(`${key}.${i}.groove`, groove)
})
