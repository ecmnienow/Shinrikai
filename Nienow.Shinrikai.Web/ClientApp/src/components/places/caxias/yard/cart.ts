import type { Pt } from '../../../battle/art'
import { Batch, disc, fill, line, pick, poly, puff, rng, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, px, type Season } from '../layout'
import { weeds } from './church'
import { beam, box, lathe, ring, shadow, spot, type Tone } from './solid'

/** Carreta de bois de duas rodas, desatrelada, com o cabeçalho na forquilha e a canga na ponta. A carga é a da estação. */
const [X, Z] = [1.62, 30.4]
const K = px(Z)
const o = spot(X, Z, -0.55)
const OAK: Tone = ['#4A3830', '#C9A57A']
const [BED, SIDE, R, TRACK] = [0.86, 0.6, 0.63, 0.72]
const seg = (...pts: [number, number, number][]) => line(pts.map((p) => o.at(...p)))

/** Roda raiada: cambas, doze raios, cubo torneado e o aro de ferro. */
const wheel = (r: Rng, v: number, near: boolean): Ink[] => {
  const [face, dim] = [v + 0.09, near ? 0 : 0.45]
  const on = (a: number, k: number, d = face): Pt => o.at(0.05 + Math.sin(a) * k, R + Math.cos(a) * k, d)
  const arc = (a: number, b: number, k: number, d = face) => Array.from({ length: 7 }, (_, i) => on(a + ((b - a) * i) / 6, k, d))
  const rim = (k0: number, k1: number, d: number) => [0, 1, 2, 3, 4, 5].map((i) => i * 1.0472).map((a) => poly([...arc(a, a + 1.06, k1, d), ...arc(a + 1.06, a, k0, d)])).join('')
  const spokes = Array.from({ length: 12 }, (_, i) => i * 0.5236 + 0.2)
  const mud = Array.from({ length: 16 }, () => puff(r, ...on(3.14 + r(-1.2, 1.2), r(0.53, 0.63)), K * 0.035, K * 0.03, 6, 0.4)).join('')
  return [
    fill(rim(R - 0.12, R, v), '#2A2020'), fill(rim(R - 0.035, R, v + 0.03) + rim(R - 0.035, R, v + 0.06), '#37302F'),
    stroke(spokes.map((a) => line([on(a, 0.08, v + 0.05), on(a, R - 0.1, v + 0.05)])).join(''), '#3A2A23', K * 0.062),
    ...spokes.map((a) => stroke(line([on(a, 0.08), on(a, R - 0.1)]), tint('#B08C66', '#2A1E1C', dim + Math.max(0, Math.sin(a)) * 0.24), K * 0.036)),
    ...[0, 1, 2, 3, 4, 5].map((i) => {
      const [a, b] = [i * 1.0472, (i + 0.985) * 1.0472]
      return fill(poly([...arc(a, b, R - 0.02), ...arc(b, a, R - 0.12)]), tint(['#A98560', '#93714F', '#B8946C'][i % 3], '#2A1E1C', dim + (i < 3 ? 0.16 : 0)))
    }),
    stroke(poly(ring(o, [0.05, R, face], 'v', R - 0.12)), '#2B1F1B', 0.7, 0.8), stroke(poly(ring(o, [0.05, R, face], 'v', R - 0.008, 30)), '#3E4043', K * 0.032),
    stroke(line(arc(-1.9, 0.5, R - 0.004)), '#C9CED0', 0.8, near ? 0.9 : 0.4), fill(mud, '#7E4E36', 0.75),
    ...lathe(o, [0.05, R, v - 0.02], 'v', [[0, 0.12], [0.1, 0.13], [0.17, 0.1], [0.24, 0.085]], 14, [OAK]),
    fill(poly(ring(o, [0.05, R, v + 0.222], 'v', 0.085, 12)), '#B8946C'), fill(poly(ring(o, [0.05, R, v + 0.226], 'v', 0.045, 10)), '#2B2A2C'),
    stroke(poly(ring(o, [0.05, R, v + 0.13], 'v', 0.122, 14)), '#4A4C50', 1),
  ]
}

/** Pipa deitada: aduelas, arcos de ferro e o tampo voltado para a frente da carreta. */
const barrel = (u: number): Ink[] => {
  const [y, l] = [BED + 0.47, 0.52]
  const at = (t: number) => 0.335 + 0.085 * (1 - (t / l) ** 2)
  const staves: Tone[] = [['#3E2821', '#C08A58'], ['#36231D', '#A97648'], ['#452D24', '#CF9C68'], ['#3A2620', '#B48050']]
  const head = ring(o, [u - l + 0.02, y, 0], 'u', 0.3, 24)
  const plank = [-0.2, -0.1, 0, 0.1, 0.2].map((v) => seg([u - l + 0.01, y - Math.sqrt(0.09 - v * v), v], [u - l + 0.01, y + Math.sqrt(0.09 - v * v), v])).join('')
  return [
    ...lathe(o, [u, y, 0], 'u', [-l, -0.36, -0.18, 0, 0.18, 0.36, l].map((t): Pt => [t, at(t)]), 26, staves),
    ...[-l + 0.02, -0.3, 0.24, l - 0.07].flatMap((t) => lathe(o, [u, y, 0], 'u', [[t, at(t) + 0.008], [t + 0.055, at(t + 0.055) + 0.008]], 26, [['#26282C', '#A3ABB0']], true)),
    fill(poly(ring(o, [u - l, y, 0], 'u', 0.34, 24)), '#5A3B2C'), fill(poly(head), '#D3A470'), stroke(plank, '#7A5236', 0.7),
    fill(poly(head.filter((_, i) => i > 1 && i < 12)), '#5A3420', 0.2),
    fill(poly(ring(o, [u - l - 0.01, y - 0.2, 0.03], 'u', 0.035, 8)), '#6E3A28'), fill(disc(o.at(u, y + 0.42, 0.02), 1.6, 1), '#4A2E22'),
  ]
}
const chocks = [-1.02, -0.16, 0.12, 1].flatMap((u) => box(o, [u - 0.05, u + 0.05, BED, BED + 0.11, -0.5, 0.5], OAK, 0.6))

/** Caixa de ripas cheia de uva Isabel, com folha por cima. */
const crate = (r: Rng, u: number, y: number, v: number): Ink[] => {
  const [w, h, d] = [0.7, 0.3, 0.54]
  const [berry, shine, leaf] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < 46; i++) {
    const [p, q] = [r(0.03, 0.97), r(0.05, 0.95)]
    const [x, yy] = o.at(u + p * w, y + h + 0.02 + 0.13 * Math.sin(p * 3.14) * r(0.4, 1), v + q * d)
    berry.add(pick(r, ['#3A2160', '#50327E', '#6B4C9C', '#2A1746']), disc([x, yy], K * 0.034))
    shine.add('#C9BDF0', disc([x - 0.4, yy - 0.5], 0.45))
  }
  for (let i = 0; i < 4; i++) leaf.add(pick(r, ['#5F9633', '#93BB43']), puff(r, ...o.at(u + r(0.1, 0.6), y + h + 0.13, v + r(0.1, 0.4)), K * 0.06, K * 0.035, 6, 0.4))
  const slats = [0.33, 0.66].map((k) => seg([u, y + h * k, v], [u, y + h * k, v + d], [u + w, y + h * k, v + d])).join('')
  return [
    ...box(o, [u, u + w, y, y + h, v, v + d], ['#6A4C36', '#DDB684'], 0.9), stroke(slats, '#2E1F1A', 1.3, 0.8), stroke(slats, '#E8C898', 0.5, 0.5),
    stroke(
      seg([u + 0.04, y, v + d], [u + 0.04, y + h, v + d]) + seg([u + w - 0.04, y, v + d], [u + w - 0.04, y + h, v + d]) + seg([u, y, v + d - 0.04], [u, y + h, v + d - 0.04]),
      '#C49A6C', 1.5
    ),
    fill(poly([o.at(u + 0.03, y + h, v + 0.03), o.at(u + w - 0.03, y + h, v + 0.03), o.at(u + w - 0.03, y + h, v + d - 0.03), o.at(u + 0.03, y + h, v + d - 0.03)]), '#24133A'),
    ...berry.fills(), ...shine.fills(0.8), ...leaf.fills(),
  ]
}

/** Saco de estopa amarrado na boca, com a barriga acesa do lado do sol. */
const sack = (r: Rng, u: number, y: number, v: number, lean = 0): Ink[] => {
  const [[x, foot], w, h] = [o.at(u, y, v), K * 0.25, K * 0.62]
  const p = (a: number, b: number): Pt => [x + a * w + lean * b * w, foot - b * h]
  return [
    fill(
      smooth([p(-0.86, 0), p(-1, 0.32), p(-0.8, 0.68), p(-0.24, 0.84), p(-0.42, 1), p(0.05, 0.95), p(0.44, 1.02), p(0.22, 0.84), p(0.8, 0.66), p(1, 0.3), p(0.86, 0)], true),
      '#8A6D4A'
    ),
    fill(smooth([p(-0.8, 0.04), p(-0.93, 0.34), p(-0.72, 0.66), p(-0.2, 0.8), p(0.16, 0.6), p(0.22, 0.24), p(0.02, 0.03)], true), '#C9A878'),
    fill(smooth([p(-0.72, 0.14), p(-0.82, 0.38), p(-0.6, 0.62), p(-0.3, 0.6), p(-0.3, 0.3)], true), '#E6CC9E', 0.8),
    fill(smooth([p(0.5, 0.02), p(0.62, 0.36), p(0.4, 0.74), p(0.8, 0.62), p(0.97, 0.3), p(0.84, 0.01)], true), '#4A3528', 0.5),
    stroke([[-0.16, 0.8, -0.44, 0.5], [0, 0.8, -0.02, 0.46], [0.14, 0.8, 0.4, 0.52]].map(([a, b, c, d]) => line([p(a, b), p(c, d)])).join(''), '#6A4E34', 0.8, 0.8),
    stroke(line([p(-0.24, 0.85), p(0.22, 0.85)]), '#7A3A2A', 1.7),
    fill(Array.from({ length: 12 }, () => disc(p(r(-0.8, 0.8), r(0.05, 0.65)), 0.35)).join(''), '#6A4E34', 0.6),
  ]
}

/** Toras de lenha atravessadas no comprimento, com a geada no lombo das de cima. */
const logs = (r: Rng): Ink[] => [5, 5, 4, 3].flatMap((n, row) => Array.from({ length: n }, (_, i) => {
  const [v, y, z, u] = [(i - (n - 1) / 2) * 0.215, BED + 0.1 + row * 0.185, r(0.092, 0.108), r(-0.06, 0.06)]
  return [
    ...lathe(o, [u, y, v], 'u', [[-0.98, z], [0.98, z * 0.94]], 12, [['#2E211C', '#8E7058'], ['#382822', '#A2836A']]),
    fill(poly(ring(o, [u - 0.98, y, v], 'u', z, 12)), pick(r, ['#DDB27C', '#CB9A64', '#E6C594'])),
    stroke(poly(ring(o, [u - 0.985, y, v], 'u', z * 0.62, 10)) + poly(ring(o, [u - 0.985, y, v], 'u', z * 0.28, 8)), '#8A5C38', 0.5, 0.8),
    ...(row > 1 ? [stroke(seg([u - 0.8, y + z, v], [u - 0.1, y + z, v]) + seg([u + 0.1, y + z, v], [u + 0.75, y + z, v]), FROST[1], 0.7, 0.5)] : []),
  ]
}).flat())

const load = (r: Rng, s: Season): Ink[] => {
  if (s === 0) return [
    ...sack(r, 0.85, BED, -0.2, -0.1), ...sack(r, 0.3, BED, -0.25, 0.1), ...sack(r, -0.3, BED, -0.2), ...sack(r, 0.62, BED, 0.25, 0.06),
    ...sack(r, 0.02, BED, 0.28, -0.12), ...sack(r, -0.72, BED, 0.2, 0.08),
  ]
  if (s === 1) return [
    ...[0.42, -0.34, -1.1].flatMap((u) => [...crate(r, u, BED, -0.57), ...crate(r, u, BED, 0.02)]), ...crate(r, 0.1, BED + 0.42, -0.3),
    ...crate(r, -0.7, BED + 0.42, -0.26),
  ]
  if (s === 2) return [...chocks, ...barrel(0.6), ...barrel(-0.5)]
  return logs(r)
}

/** Fueiros e tábuas do lado: o de lá vai antes da carga, o de cá depois. */
const rail = (v: number): Ink[] => [
  ...box(o, [-1.2, 1.2, BED + 0.02, BED + 0.14, v - 0.015, v + 0.015], OAK), ...box(o, [-1.2, 1.2, BED + 0.24, BED + 0.33, v - 0.015, v + 0.015], OAK),
  ...[-1.1, -0.42, 0.42, 1.1].flatMap((u) => beam(o.at(u, BED - 0.14, v + 0.03), o.at(u, BED + 0.52, v + 0.03), K * 0.06, OAK)),
  fill([-1.1, -0.42, 0.42, 1.1].flatMap((u) => [0.08, 0.28].map((y) => disc(o.at(u, BED + y, v + 0.05), 0.6))).join(''), '#1D1A1B'),
]

export const cart = (s: Season): Ink[] => {
  const r = rng(503)
  const top = [1.45, 1.6, 1.75, 1.6][s]
  return [
    ...shadow(
      o, [[-1.1, 0, 0.85], [1.1, 0, 0.85], [1.1, 0, -0.75], [-1.1, 0, -0.75]], [[-1.2, top, 0.5], [1.2, top, 0.5], [1.2, top, -0.5], [-1.2, top, -0.5], [1.2, BED, 0.75]],
      0.4
    ),
    ...shadow(o, [[-2.6, 0, 0.12], [-1, 0, 0.12], [-1, 0, -0.1], [-2.6, 0, -0.1]], [[-2.8, 0.7, 0.5], [-2.8, 0.7, -0.5]], 0.26),
    // Marca das rodas na grama.
    stroke(
      seg([0.1, 0, TRACK + 0.05], [1.5, 0, TRACK + 0.05], [3.6, 0, TRACK + 0.2]) + seg([0.1, 0, -TRACK], [1.5, 0, -TRACK], [3.6, 0, -TRACK + 0.15]),
      s === 3 ? '#8E8A62' : '#6E5A34', K * 0.08, 0.35
    ),
    ...wheel(r, -TRACK - 0.09, false), ...beam(o.at(0.05, R, -TRACK), o.at(0.05, R, TRACK), K * 0.11, OAK),
    ...box(o, [-1.25, 1.22, BED - 0.13, BED - 0.03, -0.42, -0.3], OAK, 0), ...box(o, [-1.25, 1.22, BED - 0.13, BED - 0.03, 0.3, 0.42], OAK),
    ...box(o, [-1.25, 1.25, BED - 0.04, BED, -SIDE, SIDE], OAK, 1),
    stroke([-0.36, -0.12, 0.12, 0.36].map((v) => seg([-1.25, BED - 0.03, v], [-1.25, BED, v])).join(''), '#2B1F1B', 0.7),
    ...rail(-SIDE), ...load(r, s), ...rail(SIDE), ...box(o, [-1.24, -1.2, BED, BED + 0.2, -SIDE, SIDE], OAK, 0),
    stroke(seg([-1.245, BED + 0.1, -SIDE], [-1.245, BED + 0.1, SIDE]), '#4A3428', 0.8, 0.8),
    stroke(seg([-1.245, BED + 0.2, -SIDE], [-1.245, BED + 0.2, SIDE]), '#F2DDB4', 0.9),
    ...wheel(r, TRACK, true),
    // Cabeçalho na forquilha, com a canga atravessada na ponta.
    ...beam(o.at(-2.3, 0, 0.2), o.at(-2.44, 0.72, 0.02), K * 0.07, OAK), ...beam(o.at(-2.58, 0, -0.18), o.at(-2.42, 0.72, 0), K * 0.06, OAK),
    ...box(o, [-2.85, -1.05, 0.7, 0.81, -0.055, 0.055], OAK, 1),
    fill(
      smooth(
        [
          [-0.66, 0.9], [-0.36, 1.02], [-0.1, 0.92], [0.1, 0.92], [0.36, 1.02], [0.66, 0.9], [0.62, 0.82], [0.36, 0.88], [0, 0.79], [-0.36, 0.88], [-0.62, 0.82],
        ].map(([v, y]) => o.at(-2.73, y, v)),
        true
      ),
      '#A67E56'
    ),
    stroke(smooth([[-0.66, 0.9], [-0.36, 1.02], [-0.1, 0.92], [0.1, 0.92], [0.36, 1.02], [0.66, 0.9]].map(([v, y]) => o.at(-2.74, y, v))), '#EFD3A2', 1),
    stroke(seg([-2.76, 0.95, 0.04], [-2.72, 0.68, 0.04]) + seg([-2.76, 0.95, -0.04], [-2.72, 0.68, -0.04]), '#3A2A22', 1.2),
    ...weeds(r, (t) => o.at(-0.2 + t * 0.5, 0, TRACK + 0.1), 16, K, s), ...weeds(r, (t) => o.at(-2.75 + t * 0.4, 0, 0.1), 10, K * 0.8, s),
  ]
}
