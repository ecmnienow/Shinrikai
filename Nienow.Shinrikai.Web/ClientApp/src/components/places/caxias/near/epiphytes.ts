import type { Pt } from '../../../battle/art'
import { at, Batch, disc, fill, line, pick, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, type Season } from '../layout'
import { bez, lance, ribbon, sunny, type Bow } from './shapes'

/** O que vive na casca da araucária: bromélias, barba-de-pau e uma orquídea. */
type Tones = [string, string, string, string]
type Strap = { a: number; l: number; w: number; tones: Tones; bend: number }

/** Folha de bromélia: fita em calha que sai da roseta, arqueia e pende na ponta; a calha é a metade escura. */
const strap = ([x, y]: Pt, { a, l, w, tones: [deep, mid, light, hot], bend }: Strap): Ink[] => {
  const [c, k] = [Math.cos(a), Math.sin(a)]
  const bow: Bow = [[x + c * 3, y + k * 2], [x + c * l * 0.62, y + k * l * 0.78], [x + c * l, y + k * l * 0.7 + l * bend]]
  const breadth = (t: number) => w * (0.82 + 0.3 * t) * (1 - t ** 3) + 0.1
  const lit = sunny(a)
  return [
    fill(ribbon(bow, (t) => breadth(t) + 0.8), deep), fill(ribbon(bow, breadth, lit === 1 ? -1 : 1), mid), fill(ribbon(bow, breadth, lit), light),
    stroke(smooth([0.08, 0.3, 0.55, 0.78].map((t): Pt => {
      const [[px, py], q] = [bez(bow, t), breadth(t) * 0.55 * lit]
      return [px - k * q, py + c * q]
    })), hot, w * 0.24, 0.75),
  ]
}
const VRIESEA: Tones[] = [['#143021', '#2F6638', '#5E9A46', '#CBE58A'], ['#112A20', '#285A36', '#4F8C42', '#BCDB7C'], ['#22301E', '#4C6434', '#87964A', '#E0D68A'],
  ['#1E3428', '#456650', '#7F9E7C', '#E6F0E2']]
const COIL: Tones[] = [['#3A1420', '#9C2A3E', '#DB5A5E', '#FFC2AE'], ['#1C2E1C', '#4A6A34', '#7E9C48', '#D6DE92'], ['#2A2E1C', '#5C6634', '#949050', '#E2D69A'],
  ['#26342C', '#54705A', '#8CA286', '#EAF2E8']]

/** Vriésea na axila de um anel: folhas largas com o tanque no meio; a espada de brácteas abre no verão e seca no outono. */
export const vriesea = (r: Rng, p: Pt, s: Season): Ink[] => {
  const leaf = (a: number, l: number, w: number, bend: number, dim = 0) => strap(p, { a, l, w, bend, tones: VRIESEA[s].map((c) => tint(c, '#12261C', dim)) as Tones })
  const [x, y] = p
  const spike: Bow = [[x + 2, y - 8], [x + 10, y - 40], [x + 27, y - 66]]
  const bracts = Array.from({ length: 13 }, (_, i) => ({ q: bez(spike, 0.3 + i * 0.056), side: i % 2 ? 1 : -1, l: 14 - i * 0.62 }))
  const [ink, lit] = s === 1 ? ['#C92A2E', '#FFB43C'] : ['#6B4226', '#B98A54']
  return [
    ...[-2.7, -2.15, -1.62, -1.1, -0.62].flatMap((a) => leaf(a + r(-0.08, 0.08), r(40, 47), 4.6, 0.1, 0.4)),
    ...(s === 1 || s === 2 ? [
      stroke(`M${at(spike[0])}Q${at(spike[1])} ${at(spike[2])}`, '#3E2A1C', 2.6), stroke(`M${at(spike[0])}Q${at(spike[1])} ${at(spike[2])}`, lit, 0.9),
      ...bracts.flatMap(({ q: [bx, by], side, l }) => {
        const a = -1.02 + side * 0.62
        return [fill(lance(bx, by, l, 5.6, a), '#4A1618'), fill(lance(bx, by, l - 1, 4.4, a, 1), ink), fill(lance(bx, by, l - 1, 4.4, a, -1), tint(ink, lit, 0.55)),
          ...(s === 1 ? [stroke(line([[bx + Math.cos(a) * l * 0.7, by + Math.sin(a) * l * 0.7], [bx + Math.cos(a) * l, by + Math.sin(a) * l]]), '#FFE27A', 1.7)] : [])]
      }),
    ] : []),
    ...[-2.95, -0.28, -2.4, -0.82, -1.86, -1.36].flatMap((a, i) => leaf(a + r(-0.06, 0.06), 45 - (i > 3 ? 12 : 0) + r(-3, 3), 5.4, i < 2 ? 0.34 : 0.22, 0.12)),
    fill(disc([x, y - 4], 7, 3.4), '#0E1C16'), fill(disc([x - 1, y - 4.4], 4.6, 1.8), s === 3 ? '#DCE9F0' : '#7FB6C8', 0.8),
    ...[0.15, 3.0, 0.62, 2.5, 1.2, 1.85].flatMap((a, i) => leaf(a + r(-0.06, 0.06), (i < 2 ? 38 : 25) + r(-2, 3), 5.6, i < 2 ? 0.44 : 0.3)),
    stroke([-2.4, -0.82, 0.15, 3.0].map((a) => line([[x + Math.cos(a) * 14, y + Math.sin(a) * 12], [x + Math.cos(a) * 24, y + Math.sin(a) * 20]])).join(''),
      s === 3 ? FROST[0] : '#F2FFC8', 1, 0.55),
  ]
}
/** Éqmea miúda, de folhas em garra: na primavera o miolo fica vermelho, com as flores lilases no centro. */
export const aechmea = (r: Rng, p: Pt, z: number, s: Season): Ink[] => {
  const [x, y] = p
  const ring = (angles: number[], l: number, tones: Tones, bend: number) =>
    angles.flatMap((a) => strap(p, { a: a + r(-0.1, 0.1), l: l * z * r(0.9, 1.1), w: z * 0.13, tones, bend }))
  const [out, heart] = [VRIESEA[s], COIL[s]]
  return [
    ...ring([-2.9, -2.4, -1.9, -1.4, -0.9, -0.4], 1.05, out.map((c) => tint(c, '#12261C', 0.3)) as Tones, 0.5), ...ring([-2.65, -0.62, 0.02, 3.1], 1.1, out, 0.62),
    ...ring([-2.2, -1.65, -1.1], 0.74, heart, 0.2),
    fill(disc([x, y - z * 0.12], z * 0.24, z * 0.14), '#1A1014'),
    ...(s === 0 ? [fill([-0.14, 0, 0.13].map((u) => lance(x + u * z, y - z * 0.06, z * 0.42, z * 0.1, -1.57 + u * 3)).join(''), '#8E5AC2'),
      fill([-0.14, 0, 0.13].map((u) => disc([x + u * z * 1.8, y - z * 0.44], z * 0.06)).join(''), '#F2DBFF')] : []),
    ...ring([0.5, 2.7, 1.05, 2.1, 1.57], 0.72, s === 0 ? heart : out, 0.5),
  ]
}

const USNEA = [['#5E7360', '#93A78A', '#CBD8B6'], ['#546A56', '#869C7E', '#BFCFAA'], ['#6A7458', '#A3A880', '#D8D6AC'], ['#647870', '#9AACA2', '#CDD9D0']]
/** Barba-de-pau: fios que nascem juntos, se emaranham e pendem com o peso, os da frente mais claros. */
export const usnea = (r: Rng, [x, y]: Pt, l: number, n: number, s: Season): Ink[] => {
  const [cords, hair] = [new Batch(), new Batch()]
  for (let i = 0; i < n; i++) {
    const [ink, reach, spread] = [USNEA[s][Math.min(2, Math.floor((i / n) * 3))], l * r(0.42, 1), r(-1, 1)]
    const strand = [0, 0.3, 0.62, 1].map((t): Pt => [x + spread * (2.5 + 5 * Math.sin(t * 2.4)) + r(-1.4, 1.4) * t, y + reach * t])
    cords.add(ink, smooth(strand))
    for (let k = 0; k < 7; k++) {
      const [a, t] = [strand[k % 3 + 1], r(-0.24, 0.1) * reach]
      hair.add(ink, `M${at([a[0], a[1] + t])}q${at([r(-3, 3), 2.5])} ${at([r(-4, 4), r(4, 8)])}`)
    }
  }
  return [...cords.strokes(1.1), ...hair.strokes(0.65, 0.85), fill(disc([x, y - 0.6], 3.2, 1.2), USNEA[s][0])]
}

/** Orquídea da mata de araucária: pseudobulbos com uma folha só, raízes na casca e, no inverno, flores escarlates. */
export const orchid = (r: Rng, [x, y]: Pt, s: Season): Ink[] => {
  const stems = [[-13, 2, -2.2], [-7, 0, -1.8], [-1, 1, -1.5], [5, 0, -1.2], [11, 2, -0.8]]
  const flowers: [number, number, number][] = s === 3 ? [[-15, -17, 9.5], [3, -23, 10.5], [17, -10, 8.5]] : []
  return [
    stroke(Array.from({ length: 13 }, (_, i) => `M${at([x - 15 + i * 2.4, y + 3])}q${at([r(-5, 5), r(5, 9)])} ${at([r(-9, 9), r(11, 22)])}`).join(''), '#3A302A', 1.8, 0.5),
    stroke(Array.from({ length: 13 }, (_, i) => `M${at([x - 15 + i * 2.4, y + 2])}q${at([r(-5, 5), r(5, 9)])} ${at([r(-9, 9), r(11, 20)])}`).join(''), '#A9A690', 0.8, 0.85),
    ...stems.flatMap(([u, v, a]) => {
      const [bx, by] = [x + u + Math.cos(a) * 9, y + v + Math.sin(a) * 9]
      return [
        fill(lance(x + u, y + v + 2, 13, 5.4, a), '#1E3A20'), fill(lance(x + u, y + v + 2, 12, 4.2, a, -1), '#A8BE5E'),
        fill(lance(x + u, y + v + 2, 12, 4, a, 1), '#5E8A3E'),
        fill(lance(bx, by, 19, 7, a), '#16321F'), fill(lance(bx, by, 18, 5.8, a, -1), s === 3 ? '#8FB07A' : '#7FB24E'), fill(lance(bx, by, 18, 5.6, a, 1), '#3B6E36'),
        stroke(line([[bx, by], [bx + Math.cos(a) * 16, by + Math.sin(a) * 16]]), '#D8EC9A', 0.7, 0.7),
      ]
    }),
    ...flowers.flatMap(([u, v, z]) => {
      const [fx, fy] = [x + u, y + v]
      // Sépalas atrás, as duas pétalas largas na frente e o labelo amarelo, riscado de vermelho.
      const petal = (a: number, l: number, w: number, ink: string[]) => [fill(lance(fx, fy, l * z, w * z, a), '#7A1410'),
        fill(lance(fx, fy, l * z * 0.95, w * z * 0.84, a, -1), ink[1]), fill(lance(fx, fy, l * z * 0.95, w * z * 0.84, a, 1), ink[0])]
      return [
        stroke(`M${at([x + u * 0.4, y - 2])}Q${at([x + u * 0.7, y + v * 0.4])} ${at([fx, fy])}`, '#5C7A3A', 1.4),
        ...[-1.57, 0.7, 2.44].flatMap((a) => petal(a, 1, 0.52, ['#C2281C', '#EE5A34'])), ...[-0.2, 3.34].flatMap((a) => petal(a, 1.12, 1.05, ['#DA3620', '#FF7A48'])),
        fill(lance(fx, fy - 1, z * 0.62, z * 0.52, 1.57), '#B8321A'), fill(lance(fx, fy - 1, z * 0.52, z * 0.36, 1.57), '#FFC43C'),
        stroke([-0.8, 0, 0.8].map((k) => line([[fx + k, fy + 1], [fx + k * 1.4, fy + z * 0.32]])).join(''), '#B8321A', 0.6), fill(disc([fx, fy - 1.2], 1.4), '#FFF0C8'),
      ]
    }),
    ...(s === 3 ? [] : [stroke(line([[x - 4, y - 9], pick(r, [[x - 6, y - 16], [x - 3, y - 17]] as Pt[])]), '#A08A5A', 0.9)]),
  ]
}
