import type { Pt } from '../../../battle/art'
import { Batch, dab, fill, line, poly, puff, rng, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { HORIZON, type Season } from '../layout'
import { chip } from './shapes'

/**
 * O tronco da araucária da moldura: um cilindro de casca em lascas, visto da altura dos olhos, e por isso os anéis arqueiam
 * para cima no alto e para baixo no pé. f é o ângulo em volta do tronco, de -90° (esquerda) a 90° (direita), em radianos.
 */
const CX = 34
const half = (y: number) => 46 + y / 90 + 15 * Math.max(0, (y - 585) / 140) ** 2
export const skin = (f: number, y: number): Pt => [CX + half(y) * Math.sin(f), y + (y - HORIZON) * 0.047 * Math.cos(f)]
// Sol da esquerda e da frente; na beirada direita, o rebote claro do gramado.
const sun = (f: number) => 0.68 * Math.cos(f) - 0.5 * Math.sin(f) + (f > 1.2 ? 0.12 : 0)
const GREY = ['#2A211E', '#3A2F2A', '#4C3F38', '#5F5047', '#746358', '#8B786A', '#A38F7E', '#BAA692', '#D0BEA8', '#E4D5C0']
const RUST = ['#2C1D18', '#422A20', '#5A3A2B', '#724A37', '#8A5C45', '#A27056', '#B88769', '#CB9F80', '#DCB799', '#EACFB4']
const tone = (list: string[], lit: number) => list[Math.max(0, Math.min(9, Math.round(lit * 9)))]
// Manchas largas da casca: onde clareou, onde escureceu e onde descamou há pouco (acima de 0.55).
const patch = (f: number, y: number) => 0.5 * Math.sin(y * 0.021 + f * 1.7) + 0.32 * Math.sin(y * 0.053 - f * 3.1 + 1) + 0.18 * Math.sin(y * 0.11 + f * 5)

/**
 * Lascas deitadas, em fiadas que ondulam. As fiadas ímpares cobrem as beiradas das pares, como telha: a borda de baixo se
 * solta, joga sombra e deixa ver a casca nova, mais ruiva.
 */
const flakes = (r: Rng): Ink[] => {
  const decks = [0, 1].map(() => Array.from({ length: 4 }, () => new Batch()))
  let row = 0
  for (let y = -18, h = 0; y < 742; y += h, row++) {
    h = r(5, 9)
    const [under, body, lip, grain] = decks[row % 2]
    const over = row % 2 ? 0.1 : 0.34
    for (let f = -1.05 - r(0.3), step = 0; f < 1.5; f += step) {
      step = r(9, 46) / half(y)
      const [mid, wave] = [f + step / 2, (u: number) => 4 * Math.sin(u * 2.2 + y * 0.03) + 1.6 * Math.sin(u * 7 + y * 0.2)]
      const [spot, b] = [patch(mid, y), Math.min(1.54, f + step + 0.02)]
      const [lit, fresh] = [sun(mid) + spot * 0.1 + r(-0.06, 0.06), spot > 0.5 + r(0.3)]
      const on = (u: number, v: number): Pt => {
        const g = f + (b - f) * u
        const [px, py] = skin(g, y + h * v + wave(g))
        return [px, py + r(-0.6, 0.6)]
      }
      const n = Math.max(3, Math.round(step * 7))
      const top = Array.from({ length: n + 1 }, (_, i) => on(i / n, i % n ? -over + r(0.12) : 0.2))
      const low = Array.from({ length: n + 1 }, (_, i) => on(1 - i / n, i % n ? 1 + over - r(0.34) : 0.74))
      under.add(tone(GREY, lit * 0.42), poly([...top, ...low].map(([p, q]): Pt => [p + 0.7, q + 1.5])))
      body.add(tone(fresh ? RUST : GREY, lit), poly([...top, ...low]))
      if (r() < 0.6) lip.add(tone(fresh ? RUST : GREY, lit + 0.16), line(top.slice(0, Math.ceil(n * r(0.5, 1)) + 1)))
      for (let k = 0; k < step * 4; k++) {
        const [u, v] = [r(0.08, 0.6), r(0.2, 0.8)]
        grain.add(tone(GREY, lit - 0.2), line([on(u, v), on(u + r(0.12, 0.3), v)]))
      }
    }
  }
  return decks.flatMap(([under, body, lip, grain]) => [...under.fills(), ...body.fills(), ...grain.strokes(0.7, 0.55), ...lip.strokes(0.9, 0.75)])
}
/** Rachas fundas, em pé, que sobem quebradas de anel em anel. */
const clefts = (r: Rng): Ink[] => {
  const paths = Array.from({ length: 13 }, () => {
    let [f, y] = [r(-0.7, 1.25), r(-20, 640)]
    return line(Array.from({ length: Math.round(r(4, 9)) }, () => skin(f += r(-0.07, 0.07), y += r(7, 13))))
  })
  return [stroke(paths.join(''), '#241A17', 1.7, 0.75), stroke(paths.join('').replace(/M(-?[\d.]+)/g, (_, x) => `M${(Number(x) + 1.5).toFixed(1)}`), '#D8C6AE', 0.7, 0.35)]
}

const RINGS = [22, 84, 131, 192, 238, 302, 351, 421, 468, 537, 586, 652, 704]
/** Coroas de galhos que caíram: a casca incha num anel enrugado, e um ou outro galho deixou um nó deitado, já fechado. */
const crowns = (r: Rng): Ink[] => RINGS.flatMap((y, k) => {
  const arc = (dy: number, f0 = -1.1, f1 = 1.5) => smooth(Array.from({ length: 12 }, (_, i): Pt => skin(f0 + ((f1 - f0) * i) / 11, y + dy + r(-1.4, 1.4))))
  // Rugas do anel: gomos estreitos, em pé, entre o vinco de cima e o de baixo.
  const swell = new Batch()
  for (let f = -1.1; f < 1.5; f += 0.1) {
    const [g, up, low] = [f + r(0.07, 0.1), r(-4.6, -3), r(3, 5)]
    swell.add(tone(GREY, sun(f) + r(-0.12, 0.12)), poly([skin(f, y + up + 1), skin((f + g) / 2, y + up), skin(g, y + up + 1), skin(g + 0.01, y),
      skin(g - 0.01, y + low - 1), skin((f + g) / 2, y + low), skin(f, y + low - 1)]))
  }
  return [
    ...swell.fills(), stroke(arc(5), '#221816', 1.1, 0.7), stroke(arc(0.2, -1.1, r(0.2, 1)), '#221816', 0.7, 0.4),
    stroke(arc(-4.6, r(-1.1, -0.4), r(0, 1.2)), '#221816', 0.8, 0.5),
    ...Array.from({ length: 4 }, (_, i) => -0.86 + i * 0.7 + (k % 3) * 0.2 + r(-0.16, 0.16)).filter((f) => f < 1.35 && r() < 0.66).flatMap((f) => {
      const [[x, b], z, lit] = [skin(f, y + r(-1.5, 1)), r(5.4, 8.6), sun(f)]
      const w = z * Math.cos(f) + 0.8
      return [
        fill(chip(r, x + 1, b + 2, w * 1.1, z * 0.52, 10, 0.14), tone(GREY, lit - 0.44), 0.85), fill(chip(r, x, b, w, z * 0.46, 10, 0.14), tone(GREY, lit + 0.06)),
        fill(chip(r, x - w * 0.12, b - z * 0.1, w * 0.7, z * 0.26, 9, 0.2), tone(GREY, lit + 0.24)),
        fill(chip(r, x + w * 0.1, b + z * 0.06, w * 0.34, z * 0.13, 7, 0.3), '#221816', 0.9),
      ]
    }),
  ]
})

// Musgo do lado da sombra: ângulo, altura, meia largura (px) e meia altura de cada manto, que engrossa para o pé.
const MOSS = [[1.2, 60, 9, 34], [1.15, 150, 12, 26], [1.24, 322, 9, 40], [1.02, 356, 17, 9], [1.2, 430, 10, 30], [1.12, 548, 14, 34], [0.86, 594, 24, 9],
  [1.06, 640, 22, 34], [0.66, 662, 24, 9], [0.84, 706, 40, 24]]
const MOSS_INKS = [['#22361B', '#3F5E2A', '#64873A', '#97B552', '#C6D86E'], ['#1E321A', '#385629', '#577A36', '#84A349', '#B2C864'],
  ['#2F331B', '#535A2A', '#7C7E38', '#A9A34A', '#D2C468'], ['#26352C', '#456049', '#6E8A6A', '#A3B8A0', '#EEF4F1']]
const moss = (r: Rng, s: Season): Ink[] => MOSS.flatMap(([f, y, rx, ry]) => {
  const [x, b] = skin(f, y)
  const tufts = Array.from({ length: Math.round(rx * ry * 0.17) + 14 }, () => {
    const [a, d] = [r(6.28), r() ** 0.7]
    return { u: Math.cos(a) * d * (1 + 0.3 * Math.sin(a * 5 + y)), v: Math.sin(a) * d, z: r(1.8, 3.8) * (1.3 - d * 0.8) }
  }).sort((p, q) => p.v - q.v)
  const [back, body, nap] = [[] as string[], new Batch(), new Batch()]
  for (const { u, v, z } of tufts) {
    const [px, py] = [Math.min(CX + half(y + v * ry) - z * 0.2, x + u * rx), b + v * ry]
    const lit = 0.62 - (px - CX) / half(y) * 0.3 - v * 0.12 + r(-0.2, 0.2)
    back.push(puff(r, px + 0.6, py + 1.5, z * 1.15, z, 7, 0.3))
    body.add(MOSS_INKS[s][lit > 0.5 ? 2 : 1], puff(r, px, py, z, z * 0.8, 7, 0.3))
    for (let k = 0; k < 3; k++) nap.add(MOSS_INKS[s][lit + r(-0.1, 0.2) > 0.55 ? 4 : 3], dab(px + r(-0.8, 0.5) * z, py - r(-0.2, 0.7) * z, r(1.4, 2.6), 0.9, r(-2, -1)))
  }
  return [fill(back.join(''), MOSS_INKS[s][0], 0.85), ...body.fills(), ...nap.fills(0.85)]
})

/** Líquen: crostas claras rentes à casca, de borda recortada, que se juntam em colônias. */
const COLONIES = [[-0.05, 112, 7], [-0.4, 262, 9], [0.42, 398, 7], [-0.25, 512, 10], [0.2, 618, 7]]
const lichens = (r: Rng): Ink[] => COLONIES.flatMap(([f0, y0, n]) => Array.from({ length: n }, (_, i) => {
  const [a, d] = [i * 2.4, Math.sqrt(i) * 6.4]
  const [f, y, z] = [f0 + (Math.cos(a) * d) / 46, y0 + Math.sin(a) * d * 1.3, r(2.4, 4.4) + (i ? 0 : 3)]
  const [[x, b], w, lit] = [skin(f, y), z * Math.cos(f), sun(f)]
  const [edge, core] = [tint('#7D8A76', '#E2E6D2', lit), tint('#5E6B58', '#B4BFA4', lit)]
  return [fill(puff(r, x + 0.5, b + 0.8, w, z * 0.86, 9, 0.5), '#2A211E', 0.45), fill(puff(r, x, b, w, z * 0.86, 9, 0.5), edge, 0.85),
    fill(puff(r, x + w * 0.12, b + z * 0.1, w * 0.58, z * 0.46, 7, 0.5), core, 0.8)]
}).flat())

export const trunk = (s: Season, url: (n: string) => string): Ink[] => {
  const r = rng(333)
  const side = (f: number) => Array.from({ length: 52 }, (_, i): Pt => { const [x, y] = skin(f, -14 + i * 14.8); return [x + r(-0.9, 0.9), y] })
  const shape = poly([...side(-1.57), ...side(1.57).reverse()])
  return [
    fill(shape, url('cx-near-bark')), ...flakes(r), ...clefts(r), ...crowns(r), fill(shape, url('cx-near-round')), ...lichens(r), ...moss(r, s),
  ]
}
