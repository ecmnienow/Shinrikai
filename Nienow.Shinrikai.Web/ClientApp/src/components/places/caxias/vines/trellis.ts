import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, lerp, line, pick, poly, puff, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, g3, px, type Season } from '../layout'
import { ROWS, top, VINES, X0, X1, Z0, Z1 } from './canopy'

/** A armação da latada: postes de basalto rachado e de madeira, o arame com esticador e o rabicho preso à pedra. */
type Url = (n: string) => string
/** Leva as cores de um desenho para a do ar ou a da sombra, conforme a distância. */
export const fade = (inks: Ink[], color: string, k: number): Ink[] =>
  inks.map((ink) => ({ ...ink, fill: ink.fill.startsWith('#') ? tint(ink.fill, color, k) : ink.fill, stroke: ink.stroke && tint(ink.stroke, color, k) }))
export const tufts = (r: Rng, [x, y]: Pt, w: number, z: number, inks: string[], n = 12): Ink[] => {
  const blades = new Batch()
  for (let i = 0; i < n; i++) {
    const [u, h] = [r(-1, 1), z * r(0.5, 1.2)]
    blades.add(pick(r, inks), `M${at([x + u * w, y + z * 0.12])}q${at([u * z * 0.1, -h * 0.6])} ${at([u * z * 0.4 + r(-0.2, 0.2) * z, -h])}`)
  }
  return blades.strokes(Math.max(0.7, z * 0.09))
}
const GRASS = [['#3F7430', '#79AC45', '#A9D05A'], ['#2C5A29', '#5B8E38', '#9ABE4C'], ['#5E6430', '#8E8A3E', '#C2B258'], ['#6E7E4C', '#A3AC74', '#E4ECEA']]

/** Poste: um pé, um topo e, entre eles, os lados tortos de quem foi rachado a ponteiro ou deixado redondo. */
const shaft = (r: Rng, x: number, z: number, fat: number, jag: number) => {
  const [p, q, w] = [g3(x, z), top(x, z, 0.1), px(z) * fat]
  const sides = [-1, 1].map(() => Array.from({ length: 12 }, () => 1 + r(-jag, jag)))
  /** Ponto do poste: u de lado a lado (-1 a 1) e t do chão ao topo. */
  const on = (u: number, t: number): Pt => {
    const [a, b] = lerp(p, q, t)
    return [a + u * w * (1.04 - t * 0.16) * sides[u < 0 ? 0 : 1][Math.min(11, Math.floor(t * 11.99))], b]
  }
  const band = (u0: number, u1: number, t0 = 0, t1 = 1) => {
    const ts = Array.from({ length: 12 }, (_, i) => t0 + ((t1 - t0) * i) / 11)
    return [...ts.map((t) => on(u0, t)), ...ts.reverse().map((t) => on(u1, t))]
  }
  return { p, q, w, on, band }
}
const cast = ([x, y]: Pt, w: number, s: Season): Ink[] =>
  [
    fill(poly([[x - w, y], [x + w * 9, y - w * 3.4], [x + w * 10.6, y - w * 2.6], [x + w, y + w * 0.5]]), '#14301C', s === 3 ? 0.22 : 0.3),
    fill(disc([x + w * 0.5, y + w * 0.05], w * 1.9, w * 0.42), '#10261A', 0.5),
  ]
/** Volta de arame no alto, com a ponta torcida. */
const collar = (on: (u: number, t: number) => Pt, w: number, t: number): Ink[] => {
  const turns = [0, 0.012, 0.03].map((d) => `M${at(on(-1.02, t + d))}q${at([w, w * 0.34])} ${at([w * 2, 0])}`).join('')
  const [x, y] = on(-0.2, t)
  return [
    stroke(turns, '#26272A', w * 0.16), stroke(turns, '#B9BEC0', w * 0.06),
    stroke(`M${at([x, y + w * 0.2])}l${at([w * 0.2, w * 0.5])}l${at([-w * 0.2, w * 0.3])}l${at([w * 0.24, w * 0.34])}`, '#5C6164', w * 0.12),
  ]
}
const frostCap = (on: (u: number, t: number) => Pt): Ink[] => [fill(poly([on(-1, 1.004), on(1, 1.004), on(0.96, 0.992), on(-0.96, 0.99)]), FROST[1], 0.55)]

/** Palanque de basalto: a face do sol, a da sombra, a quina com as meias-canas dos furos de rachar e o líquen. */
export const stonePost = (r: Rng, x: number, z: number, s: Season, url: Url): Ink[] => {
  const { p, w, on, band } = shaft(r, x, z, 0.1, 0.09)
  const edge = Array.from({ length: 12 }, (_, i) => on(0.2 + r(-0.12, 0.12), i / 11))
  const [pecks, lichen, chips] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < 40; i++) {
    const [u, t] = [r(-0.92, 0.95), r(0.02, 0.97)]
    const [a, b] = on(u, t)
    pecks.add(u > 0.2 ? pick(r, ['#2F2E30', '#7A7772']) : pick(r, ['#8C877E', '#EDE8DA', '#9D978B']), line([[a, b], [a + w * r(-0.12, 0.12), b + w * r(0.14, 0.5)]]))
  }
  const spot = r(0.3, 0.7)
  for (let i = 0; i < 26; i++) {
    const [u, t, k] = [r(-0.92, 0.6), i < 15 ? spot + r(-0.07, 0.07) : r(0.05, 0.92), w * r(0.05, 0.15)]
    lichen.add(i % 5 === 0 ? '#C08A34' : i % 5 === 1 ? '#78865C' : '#D3D8C4', puff(r, ...on(u, t), k, k * 1.3, 7, 0.5))
  }
  const holes = [0.08, 0.31, 0.52, 0.74].map((t) => [on(0.24, t + r(-0.03, 0.03)), on(0.24, t + r(0.03, 0.06))])
  for (let i = 0; i < 6; i++) {
    const [t, u] = [r(0.08, 0.9), i % 2 ? 0.96 : -0.98]
    chips.add(i % 2 ? '#2C2B2E' : '#F1ECDF', poly([on(u, t), on(u * 0.62, t + 0.018), on(u * 0.7, t + 0.04), on(u, t + 0.06)]))
  }
  return [
    ...cast(p, w, s), fill(poly(band(-1, 1)), '#4C4A4B'), fill(poly([...Array.from({ length: 12 }, (_, i) => on(-1, i / 11)), ...[...edge].reverse()]), '#B7B1A4'),
    fill(poly(band(-1, -0.62)), '#D8D2C3', 0.8), fill(poly(band(0.74, 1)), '#6A6765', 0.7), ...pecks.strokes(Math.max(0.5, w * 0.09), 0.85),
    stroke(holes.map(line).join(''), '#3C3A3D', w * 0.2),
    stroke(holes.map(([a, b]) => line([[a[0] + w * 0.08, a[1]], [b[0] + w * 0.08, b[1]]])).join(''), '#8B8781', w * 0.07),
    ...chips.fills(0.8), ...lichen.fills(0.85), ...(s < 3 ? [fill(poly(band(-1, 1, 0.5, 1)), url('cx-vines-gloom'))] : []), ...collar(on, w, 0.93),
    ...(s === 3 ? frostCap(on) : []), ...tufts(r, p, w * 1.7, w * 1.2, GRASS[s]),
  ]
}
/** Moirão de madeira: cinza do tempo, com fendas longas, nós, casca no pé e os anéis no topo cortado. */
export const woodPost = (r: Rng, x: number, z: number, s: Season, url: Url): Ink[] => {
  const { p, q, w, on, band } = shaft(r, x, z, 0.09, 0.035)
  const cracks = Array.from({ length: 11 }, () => {
    const [u, t, l] = [r(-0.85, 0.85), r(0.02, 0.8), r(0.07, 0.26)]
    const pts = [0, 0.3, 0.7, 1].map((k) => on(u + r(-0.06, 0.06), t + l * k))
    return { pts, wide: r(0.06, 0.16) }
  })
  const slit = ({ pts, wide }: (typeof cracks)[0]) => smooth([
    pts[0], [pts[1][0] - wide * w, pts[1][1]], [pts[2][0] - wide * w * 0.8, pts[2][1]], pts[3], [pts[2][0] + wide * w, pts[2][1]], [pts[1][0] + wide * w, pts[1][1]],
  ], true)
  const knots = [on(-0.3, 0.34), on(0.36, 0.63)]
  const bark = Array.from({ length: 7 }, (_, i) => puff(r, ...on(-0.8 + i * 0.27, r(0.02, 0.09)), w * 0.24, w * r(0.7, 1.3), 7, 0.35)).join('')
  return [
    ...cast(p, w, s), fill(poly(band(-1, 1)), '#8A7A69'), fill(poly(band(-0.96, -0.36)), '#C6B69D'), fill(poly(band(-0.9, -0.66)), '#E3D7C0', 0.7),
    fill(poly(band(0.34, 1)), '#54483F'), fill(poly(band(0.84, 1)), '#75685B', 0.8),
    fill(bark, '#3E3029'), stroke(cracks.map(({ pts }) => smooth(pts.map(([a, b]) => [a + w * 0.12, b]))).join(''), '#EADFC9', w * 0.07, 0.5),
    fill(cracks.map(slit).join(''), '#2E241F'),
    ...knots.flatMap((k) => [
      fill(disc(k, w * 0.26, w * 0.4), '#5E4C3E'), stroke(disc(k, w * 0.38, w * 0.56), '#A59179', w * 0.07, 0.8), fill(disc(k, w * 0.1, w * 0.18), '#231A15'),
    ]),
    fill(puff(r, ...on(-0.5, 0.5), w * 0.3, w * 0.5, 8, 0.4) + puff(r, ...on(-0.62, 0.74), w * 0.22, w * 0.34, 7, 0.4), '#B9C2A2', 0.8),
    ...(s < 3 ? [fill(poly(band(-1, 1, 0.5, 1)), url('cx-vines-gloom'))] : []), fill(disc(q, w * 0.86, w * 0.26), '#D6C3A2'),
    stroke(disc(q, w * 0.56, w * 0.17) + disc(q, w * 0.28, w * 0.09), '#8C7355', w * 0.05), ...collar(on, w, 0.9), ...(s === 3 ? frostCap(on) : []),
    ...tufts(r, p, w * 1.7, w * 1.2, GRASS[s]),
  ]
}

/** Rabicho: do alto do poste à pedra enterrada fora da latada, com o esticador no meio do arame. */
export const stays = (r: Rng): Ink[] => [18.2, 15.4, 12.6].flatMap((z) => {
  const [k, a, b] = [px(z), top(X0, z, -0.06), g3(X0 - 1.25, z - 0.15, 0.06)]
  const mid = lerp(a, b, 0.62)
  const g = Math.atan2(b[1] - a[1], b[0] - a[0])
  const rock = ([x, y]: Pt, m: number) => puff(r, x, y, k * 0.13 * m, k * 0.075 * m, 7, 0.24)
  return [
    fill(disc([b[0] + k * 0.12, b[1] + k * 0.05], k * 0.24, k * 0.055), '#14301C', 0.4), fill(rock(b, 1), '#55534F'),
    fill(rock([b[0] - k * 0.03, b[1] - k * 0.02], 0.72), '#B2AC9F'),
    stroke(line([a, b]), '#3A4040', Math.max(0.9, k * 0.013)), stroke(line([[a[0] - 0.4, a[1]], [b[0] - 0.4, b[1]]]), '#D6DCDC', 0.45, 0.9),
    fill(dab(...mid, k * 0.24, k * 0.05, g), '#2C2F31'), fill(dab(mid[0] - 0.6, mid[1] - 0.6, k * 0.16, k * 0.02, g), '#C9CED0'),
    stroke(disc(lerp(a, b, 0.95), k * 0.03), '#6A5A4C', 1),
  ]
})

/** Arames por cima dos postes: os grossos nas fileiras e os finos entre elas, mais claros ao longe. */
export const wires = (s: Season): Ink[] => {
  const ink = s === 3 ? '#8C979A' : '#66706A'
  const cross = (x: number) => line([top(x, Z0), top(x, Z1)])
  const along = (z: number, sag = 0) => `M${at(top(X0, z))}Q${at(top((X0 + X1) / 2, z, -sag))} ${at(top(X1, z))}`
  const fine = Array.from({ length: 24 }, (_, i) => Z1 - i * 0.5).filter((z) => z > Z0)
  const [x, y] = top(X0 + 0.55, Z0)
  return [
    stroke(fine.map((z) => along(z, 0.03)).join(''), ink, 0.6, 0.55), stroke([X0, ...VINES].map(cross).join(''), ink, 0.8, 0.75),
    stroke(ROWS.map((z) => along(z)).join(''), ink, 1.2, 0.85),
    stroke(along(Z0), '#3E4546', 2), stroke(along(Z0), '#C6CED0', 0.7),
    // Esticador de catraca na ponta do arame da frente.
    fill(poly([[x - 9, y - 4], [x + 9, y - 4], [x + 9, y + 4], [x - 9, y + 4]]), '#3A3D3F'), fill(disc([x - 1, y], 4.4), '#8A8F91'),
    fill(disc([x - 2, y - 1], 2), '#D5DADB'), stroke(`M${x - 1} ${y}l8 -8`, '#6A6F71', 2),
  ]
}
