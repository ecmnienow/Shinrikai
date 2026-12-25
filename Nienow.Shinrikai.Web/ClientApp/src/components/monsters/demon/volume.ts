import type { Pt } from '../../battle/art'
import { clamp, lerp, mixPt, type V3 } from '../body/kin'
import { sampled } from './curve'
import type { Skin } from './skin'
import { lift, project, type Mat } from './space'

/*
 * Volume da cabeça e dos chifres: a que distância de nós está cada ponto do desenho. O lado que vemos é o de cá: a crista, no meio
 * do crânio, fica mais longe do que o olho e a bochecha, e é essa diferença que se vê num giro.
 */
/** z é a profundidade que o osso daria ao ponto. */
export type Relief = (x: number, y: number, z: number) => number
/**
 * Profundidade em pontos escolhidos do desenho: x, y e z. Entre vizinhos ela não sobe nem desce mais do que a distância entre
 * eles: mais íngreme que isso, a pele dobraria sobre si mesma quando a cabeça gira.
 */
const HEAD: V3[] = [
  // Focinho, da ponta à crista da testa e aos espinhos de trás.
  [298, 73, 97], [309, 64, 91], [312, 72, 95], [320, 76, 87], [326, 81, 84], [334, 88, 79], [350, 98, 73], [366, 107, 65], [375, 123, 60], [383, 138, 55],
  // Lábio de cima, olho e bochecha: o que está mais perto.
  [304, 77, 99], [312, 84, 99], [318, 93, 97], [321, 102, 94], [330, 96, 91], [337, 102, 89], [331, 107, 94], [343, 116, 89], [350, 109, 81], [358, 124, 78], [367, 138, 67],
  // Mandíbula, do queixo à dobradiça.
  [284, 95, 92], [291, 91, 94], [299, 97, 95], [309, 104, 95], [318, 113, 94], [287, 104, 87], [296, 112, 86], [306, 114, 90], [319, 122, 92],
  // Garganta, o veio do meio, papada e o começo do pescoço.
  [289, 122, 74], [288, 143, 64], [298, 134, 76], [306, 126, 83], [312, 143, 85], [323, 134, 91], [330, 150, 90], [322, 166, 86], [300, 165, 73], [290, 185, 62], [312, 185, 78], [331, 180, 82],
  [345, 135, 85], [350, 155, 78], [345, 180, 73], [365, 165, 61], [376, 185, 52], [300, 206, 66], [268, 206, 46], [330, 206, 68],
]
/** Alcance de cada medida e o de reserva, para o que cai longe de todas. */
const [NEAR, FAR] = [7, 34]
export const headRelief: Relief = (x, y) => {
  let [sum, all] = [0, 0]
  for (const [px, py, z] of HEAD) {
    const away = (x - px) ** 2 + (y - py) ** 2
    const w = Math.exp(-away / (2 * NEAR * NEAR)) + 1e-3 * Math.exp(-away / (2 * FAR * FAR))
    sum += w * z
    all += w
  }
  return sum / (all || 1)
}

/** Um trecho do chifre: por onde passa o eixo, a meia largura e a profundidade na beirada; no meio ele avança outro tanto. */
type Ring = [x: number, y: number, r: number, edge: number]
/** Chifres, da base à ponta: a borda do lado da luz e a oposta. */
export type Horn = [lit: Pt[], far: Pt[]]
export const HORN_L: Horn = [
  [[281.6, 156.7], [271.2, 144.2], [262.8, 133.9], [256.9, 120], [255.5, 108.9], [260, 97], [267, 86], [274, 77.4], [279, 73]],
  [[301.9, 148.6], [288.5, 139.1], [277.6, 128.8], [268.9, 116.3], [267.3, 105], [270, 93], [273, 85], [276.6, 78], [279, 73]],
]
export const HORN_R: Horn = [
  [[391, 160], [386, 148], [387.6, 131], [388.8, 114], [388, 97], [381.8, 79], [372.6, 62], [360.6, 49.6], [350, 41]],
  [[400.6, 165], [404, 152], [408, 136], [407.2, 118], [402.6, 100], [393, 79.6], [383, 65.4], [367, 50.8], [350, 41]],
]
/** Os dois nascem atrás da cabeça e trazem a ponta para a frente. */
const [ROOT, TIP] = [52, 80]
const ringed = ([lit, far]: Horn): Ring[] => lit.map((a, i) => [
  ...mixPt(a, far[i], 0.5),
  Math.max(0.5, Math.hypot(a[0] - far[i][0], a[1] - far[i][1]) / 2),
  lerp(ROOT, TIP, (i / (lit.length - 1)) ** 1.4),
])
/** O trecho do chifre mais perto de um ponto: a meia largura e a beirada ali, para que lado ele cresce e quanto o ponto se afasta do eixo. */
function around(rings: Ring[], [x, y]: Pt) {
  let best = { away: Infinity, r: 1, edge: 0, side: [1, 0] as Pt, across: 0 }
  for (let k = 0; k < rings.length - 1; k++) {
    const [a, b] = [rings[k], rings[k + 1]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(dx, dy)
    const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (long * long))
    const [ox, oy] = [x - a[0] - dx * u, y - a[1] - dy * u]
    const away = Math.hypot(ox, oy)
    const side: Pt = [-dy / long, dx / long]
    if (away < best.away) best = { away, r: lerp(a[2], b[2], u), edge: lerp(a[3], b[3], u), side, across: ox * side[0] + oy * side[1] }
  }
  return best
}
export const hornRelief = (horn: Horn): Relief => {
  const rings = ringed(horn)
  return (x, y) => {
    const { away, r, edge } = around(rings, [x, y])
    return edge + r * Math.max(0, 1 - (away / r) ** 2)
  }
}

/** A espinha do chifre, da base à ponta, em trechos iguais. */
export const spineOf = (horn: Horn) => sampled(ringed(horn).map(([x, y, , edge]): V3 => [x, y, edge]), 24)
/** Leva o chifre, desenhado em volta da espinha from, para a espinha to: ele se dobra sem perder a grossura; wide a multiplica. */
export function curled(skin: Skin, from: V3[], to: V3[], wide = 1) {
  const [rest, posed] = [from, to].map((line) => line.map(project))
  const last = rest.length - 2
  for (let i = 0; i < skin.rest.length; i += 3) {
    const [x, y] = project([skin.rest[i], skin.rest[i + 1], skin.rest[i + 2]])
    let best = { away: Infinity, k: 0, u: 0, ahead: 0, aside: 0 }
    for (let k = 0; k <= last; k++) {
      const [[ax, ay], [bx, by]] = [rest[k], rest[k + 1]]
      const long = Math.hypot(bx - ax, by - ay)
      const [tx, ty] = [(bx - ax) / long, (by - ay) / long]
      const run = (x - ax) * tx + (y - ay) * ty
      const u = clamp(run / long)
      const [ahead, aside] = [run - u * long, (y - ay) * tx - (x - ax) * ty]
      const away = Math.hypot(ahead, aside)
      if (away < best.away) best = { away, k, u, ahead, aside }
    }
    const { k, u, ahead } = best
    const aside = best.aside * wide
    const [[ax, ay], [bx, by]] = [posed[k], posed[k + 1]]
    const long = Math.hypot(bx - ax, by - ay) || 1
    const [tx, ty] = [(bx - ax) / long, (by - ay) / long]
    skin.p.set(lift(lerp(ax, bx, u) + tx * ahead - ty * aside, lerp(ay, by, u) + ty * ahead + tx * aside, lerp(to[k][2], to[k + 1][2], u)), i)
  }
  return skin
}

/**
 * Brilho de um chifre: preso à luz, e não ao osso. Quando o chifre gira, ele escorrega pela curva. Guarda, de cada ponto, o lugar
 * no desenho e onde ele fica em volta do eixo: para que lado cresce (side, da luz para o de lá), a meia largura e o ângulo.
 */
export type Sheen = { spots: { at: Pt; side: Pt; r: number; angle: number }[]; relief: Relief }
export function sheened(points: Pt[], horn: Horn): Sheen {
  const rings = ringed(horn)
  const spots = points.map((at) => {
    const { r, side, across } = around(rings, at)
    return { at, side, r, angle: Math.asin(clamp(across / r, -0.95, 0.95)) }
  })
  return { spots, relief: hornRelief(horn) }
}
/** Quanto do giro o brilho desfaz, e até que ângulo ele ainda é visto. */
const [SLIDE, LAST] = [0.8, 1.25]
/** Giro de um osso para os lados, em radianos: negativo para a esquerda do quadro. */
export const twist = (m: Mat) => Math.atan2(m[2], m[0])
export function slide({ spots, relief }: Sheen, { rest }: Skin, m: Mat) {
  const turn = SLIDE * twist(m)
  spots.forEach(({ at, side, r, angle }, i) => {
    const shift = r * (Math.sin(clamp(angle - turn, -LAST, LAST)) - Math.sin(angle))
    const [x, y] = [at[0] + side[0] * shift, at[1] + side[1] * shift]
    rest.set(lift(x, y, relief(x, y, 0)), i * 3)
  })
}
