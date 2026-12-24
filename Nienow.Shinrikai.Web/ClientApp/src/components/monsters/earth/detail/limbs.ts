import { noise } from '../../../battle/art'
import type { Pt, Stroke } from '../../../scenes/cavern/brush'
import type { Detail } from '.'
import { bow, crack, dim, each, etch, fill, lichen, mix, moved, nicks, paint, piece, pits, reach, ribbon, rough, soil, swell } from './growth'

/** Contorno de um membro: a cada altura, a borda esquerda e a direita. */
type Limb = [y: number, left: number, right: number][]
interface Tile { at: Pt; wide: number; k: number; light: number; pick: number }

/** Escamas em telha: cada fileira abraça o membro em arco. shine diz, de 0 a 1, quanto a luz pega em cada ponto. */
function tilesOf(limb: Limb, size: number, shine: (x: number, y: number) => number) {
  const tiles: Tile[] = []
  const last = limb.length - 1
  for (let y = limb[0][0], row = 0; y < limb[last][0]; y += size * 0.62, row++) {
    const i = limb.findIndex((_, n) => n === last - 1 || y < limb[n + 1][0])
    const t = (y - limb[i][0]) / (limb[i + 1][0] - limb[i][0])
    const [left, right] = [1, 2].map((side) => limb[i][side] + (limb[i + 1][side] - limb[i][side]) * t)
    const half = (right - left) / 2
    for (let u = -1 + (row % 2) * (size / half) * 0.5, n = 0; u < 1; n++) {
      const k = noise(row * 53 + n * 7)
      // Na beira do cilindro a escama aparece de lado, mais estreita.
      const wide = size * (0.75 + 0.5 * k) * (1 - 0.45 * u * u)
      const at: Pt = [left + (1 + u) * half, y + size * 0.9 * (1 - u * u) + (k - 0.5) * size * 0.3]
      tiles.push({ at, wide, k, light: shine(...at), pick: noise(row * 31 + n * 13) })
      u += (wide / half) * 0.96
    }
  }
  return tiles
}
/** A escama por dentro: aba de baixo acesa onde a luz pega, e o vão escuro sob ela. */
function scales(limb: Limb, size: number, shine: (x: number, y: number) => number): Stroke {
  let tiles: Tile[] | undefined
  const lips = (color: string, width: number, drop: number, keep: (tile: Tile) => boolean) => etch(color, () => (tiles ??= tilesOf(limb, size, shine)).filter(keep).map(({ at: [x, y], wide, k }) =>
    ribbon(([[0, -0.08], [0.2, 0.1], [0.4 + 0.3 * k, 0.2], [0.85, 0.08], [1, -0.05]] as Pt[]).map(([u, v]): Pt => [x + wide * u, y + size * (v + drop)]), swell(size * width * (0.6 + 0.8 * k)), 0.9)))
  return paint(
    lips('#0a0d0bb0', 0.34, 0.17, () => true),
    lips('#5b604a66', 0.14, -0.04, ({ light, pick }) => light < 0.45 && pick < 0.6),
    lips('#a8a37c80', 0.2, -0.05, ({ light, pick }) => light >= 0.25 && pick < light + 0.25),
    lips('#ddd6b05c', 0.13, -0.1, ({ light, pick }) => light >= 0.6 && pick < light * 0.55),
  )
}
/** Foco de luz numa perna: cheio em at, some a rx e ry dali. */
const spot = (at: Pt, rx: number, ry: number) => (x: number, y: number) => Math.max(0, 1 - ((x - at[0]) / rx) ** 2 - ((y - at[1]) / ry) ** 2)

/** Nó do dedo: a pele grossa e gasta se dobra em rugas atravessadas, de cima para baixo do dedo (turn é o rumo dele). */
const knuckle = (at: Pt, long: number, high: number, turn = 0.25): Stroke => (pen) => {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const spotAt = (u: number, v: number): Pt => [at[0] + u * long * cos - v * high * sin, at[1] + u * long * sin + v * high * cos]
  const pads = [-0.6, 0.02, 0.62].map((u, i) => Array.from({ length: 9 }, (_, n): Pt => {
    const r = 0.75 + 0.4 * noise(at[0] + i * 9 + n)
    return spotAt(u + Math.cos(n * 0.7) * 0.2 * r, Math.sin(n * 0.7) * 0.8 * r)
  }))
  const folds = (drop: number) => [-0.88, -0.3, 0.36, 0.92].map((u, i) => {
    const reach = 0.35 + 0.8 * noise(at[1] + i)
    return ribbon(moved(rough(bow(spotAt(u - 0.12, -reach), spotAt(u + 0.16, 0), spotAt(u - 0.1, reach * 0.9), 5), 0.5, 2), drop, drop * 0.5), swell(1.2 * (0.6 + 0.6 * noise(at[0] + i))), 0.9)
  })
  fill(pen, '#ddd5ae30', ...pads)
  fill(pen, '#e6dfbe38', ...pads.map((pad) => pad.map((p) => mix(p, pad[6], 0.45))))
  fill(pen, '#e6dfbe60', ...folds(0.9))
  fill(pen, '#232a20a8', ...folds(0))
}
/** Lama seca subindo da sola, falhada, com respingos miúdos acima dela. */
const mud = (points: Pt[], high: number): Stroke => (pen) => {
  const splashes = Array.from({ length: points.length * 6 }, (_, i): Pt[] => {
    const [x, y] = mix(points[0], points[points.length - 1], noise(points[0][0] + i))
    const [r, lift] = [0.25 + 0.7 * noise(i * 3 + points[0][1]) ** 3, high * (0.8 + 1.3 * noise(i * 7))]
    return Array.from({ length: 6 }, (_, n) => reach([x, y - lift], n * 1.05, r * (0.7 + 0.6 * noise(i + n))))
  })
  dim(0.55, soil(points, [0, -high * 0.7], '#2f2a1d'))(pen)
  fill(pen, '#2f2a1da0', ...splashes)
}

/** Garra: raiz, cotovelo e ponta do eixo, e meia largura na raiz. Nervuras ao comprido, um anel de crescimento na raiz, terra e a ponta gasta. */
const nail = (root: Pt, bend: Pt, tip: Pt, half: number, force = 1): Detail => {
  const axis = bow(root, bend, tip, 14)
  const spotAt = (i: number, side: number): Pt => {
    const [a, b] = [axis[Math.max(0, i - 1)], axis[Math.min(14, i + 1)]]
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const w = side * half * (1 - (i / 14) ** 1.5)
    return [axis[i][0] - ((b[1] - a[1]) / long) * w, axis[i][1] + ((b[0] - a[0]) / long) * w]
  }
  const ridges = [-0.62, -0.18, 0.34].map((side, i) => {
    const from = 5 + Math.floor(3 * noise(root[0] + i))
    return ribbon(axis.slice(from, 13 - Math.floor(5 * noise(root[1] + i))).map((_, n) => spotAt(n + from, side)), swell(0.8 + 0.6 * noise(i + root[0])), 1)
  })
  const collar = ribbon(bow(spotAt(2, -1), spotAt(4, -0.3), spotAt(3, 0.35), 6), swell(1), 1)
  const crusts = Array.from({ length: 22 }, (_, i) => {
    const center = mix(spotAt(0, -1 + (2 * i) / 21), spotAt(2, -1 + (2 * i) / 21), 0.75 * noise(i + root[1]) ** 2)
    return Array.from({ length: 6 }, (_, n) => reach(center, n * 1.05, half * 0.13 * (0.4 + noise(i * 3 + n))))
  })
  return piece([
    dim(force, (pen) => {
      fill(pen, '#f0e6da48', ...[...ridges, collar].map((line) => moved(line, 0.5, 0.5)))
      fill(pen, '#2a1f1b90', ...ridges, collar)
      fill(pen, '#2e2519b8', ...crusts)
      fill(pen, '#6b5a4090', ...crusts.filter((_, i) => i % 4 === 0).map((crust) => crust.map((p) => mix(p, crust[0], 0.45))))
      // A ponta raspa na pedra e perde o verniz.
      fill(pen, '#e8ddce80', [spotAt(11, -0.5), spotAt(12, 0.1), spotAt(13, 0.4), tip, spotAt(13, -0.6)])
    }),
  ])
}

const FORE: Limb = [[522, 418, 536], [545, 422, 534], [565, 431, 536], [580, 441, 538], [600, 451, 532], [622, 460, 520]]
const HIND: Limb = [[500, 246, 392], [530, 246, 388], [560, 234, 372], [580, 226, 352], [600, 226, 330], [622, 234, 320]]
const FAR_FORE: Limb = [[508, 578, 700], [545, 590, 690], [575, 605, 690], [600, 618, 700]]
const FAR_HIND: Limb = [[500, 300, 420], [540, 300, 400], [575, 300, 392], [610, 300, 396]]
const [fore, hind] = [scales(FORE, 7.5, spot([500, 582], 30, 52)), scales(HIND, 7, spot([238, 566], 16, 60))]
const [farFore, farHind] = [scales(FAR_FORE, 7, () => 0.1), scales(FAR_HIND, 6.5, () => 0.1)]
const forearm = piece([
  fore,
  // Cicatriz antiga na canela: as escamas não voltaram a crescer ali.
  dim(0.8, crack(2.2, [[519, 552], [511, 561], [513, 571], [505, 580]], 1)),
])
const shank = piece([hind])

/** Pernas, pés e garras: as de cá com tudo, as de lá quase só na sombra. */
export const LIMBS: Record<string, Detail> = {
  ...each('skin:foreN', 2, 11, forearm),
  ...each('skin:hindN', 0, 11, shank),
  ...each('skin:foreF', 2, 11, piece([dim(0.6, farFore)])),
  ...each('skin:hindF', 0, 11, piece([dim(0.55, farHind)])),
  'foot:foreN': piece([mud([[470, 652], [488, 662], [504, 663]], 8)]),
  'toe:foreN:0': piece([knuckle([506, 612], 12, 6, 0.05), nicks([[488, 622], [492, 634], [490, 646]], 2), mud([[482, 654], [494, 662], [508, 663], [520, 655]], 10)]),
  'toe:foreN:1': piece([knuckle([551, 612], 13, 5, 0.3), pits([546, 636], 8, 8, 10), mud([[540, 648], [552, 657], [565, 662], [579, 656]], 10)]),
  'toe:foreN:2': piece([knuckle([598, 608], 15, 6, 0.3), lichen([578, 595], 7, 3, '#7f8561'), pits([606, 634], 9, 8, 11), mud([[590, 645], [608, 654], [622, 657], [637, 649]], 10)]),
  'toe:foreN:3': piece([knuckle([633, 604], 14, 4.5, 0.25), knuckle([664, 625], 6, 6, 0.8), mud([[652, 648], [663, 647], [677, 639]], 8)]),
  'toe:hindN:0': piece([knuckle([257, 608], 11, 5, 0.05), mud([[236, 640], [246, 649], [258, 650], [268, 640]], 9)]),
  'toe:hindN:1': piece([knuckle([293, 606], 9, 5, 0.3), mud([[286, 638], [297, 647], [308, 648], [316, 640]], 9)]),
  'toe:hindN:2': piece([dim(0.4, knuckle([340, 614], 12, 8, 0.35)), mud([[324, 634], [345, 645], [360, 644], [368, 634]], 9)]),
  'toe:hindN:3': piece([dim(0.35, knuckle([381, 608], 11, 6, 0.4)), mud([[374, 635], [392, 638], [406, 630]], 8)]),
  'toe:foreF:1': piece([dim(0.22, knuckle([735, 602], 14, 7, 0.35)), mud([[722, 621], [748, 634], [768, 634], [774, 622]], 8)]),
  'toe:foreF:2': piece([dim(0.22, knuckle([774, 598], 11, 6, 0.4)), mud([[784, 630], [798, 628], [806, 616]], 6)]),
  'toe:hindF:1': piece([dim(0.22, knuckle([352, 594], 10, 5, 0.3)), mud([[338, 628], [356, 632], [372, 626]], 6)]),
  'toe:hindF:2': piece([dim(0.22, knuckle([382, 594], 10, 5, 0.35)), mud([[380, 624], [396, 624], [408, 616]], 6)]),
  'claw:foreN:0': nail([502, 627], [503, 648], [501, 667], 13),
  'claw:foreN:1': nail([566, 629], [588, 632], [585, 664], 11),
  'claw:foreN:2': nail([627, 626], [660, 624], [657, 658], 11),
  'claw:foreN:3': nail([668, 617], [704, 614], [702, 647], 10),
  'claw:hindN:0': nail([250, 620], [250, 640], [248, 656], 11),
  'claw:hindN:1': nail([304, 622], [320, 625], [317, 654], 9.5),
  'claw:hindN:2': nail([358, 620], [382, 618], [381, 649], 9, 0.6),
  'claw:hindN:3': nail([398, 612], [428, 611], [426, 640], 9, 0.55),
  'claw:foreF:0': nail([700, 609], [718, 612], [712, 642], 10, 0.7),
  'claw:foreF:1': nail([764, 608], [793, 608], [789, 637], 9, 0.5),
  'claw:foreF:2': nail([796, 600], [830, 602], [827, 628], 9, 0.5),
  'claw:foreF:3': nail([782, 591], [806, 588], [808, 620], 7, 0.5),
  'claw:hindF:2': nail([398, 594], [428, 594], [424, 622], 8, 0.45),
  'claw:hindF:3': nail([394, 590], [420, 590], [420, 616], 8, 0.45),
}
