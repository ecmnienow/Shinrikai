import type { Pt } from '../../../battle/art'
import { TILE, tiles } from '../built'
import { at, Batch, fill, line, pick, poly, puff, rng, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, px, type P3, type Season } from '../layout'
import { weeds } from './church'
import { beam, box, hull, lathe, ring, shadow, spot, type Tone } from './solid'
import { masonry, ridgeCaps } from './trim'

/** Forno de pão da colônia: cúpula de barro sobre base de basalto, com o nicho da lenha, debaixo de um telheiro de esteios. */
const Z = 35
const K = px(Z)
const o = spot(-14.95, Z, 0.1)
/** Boca do cano, de onde a fumaça sai. */
export const FLUE = o.at(0.1, 3.3, -0.45)
const POST: Tone = ['#3E2F29', '#C3A27C']
const [HALF, EAVE, RIDGE, REACH] = [1.42, 1.98, 2.78, 1.36]

const base = (r: Rng): Ink[] => {
  const arch = (w: number, v: number): Pt[] => [
    o.at(-w, 0, v), ...Array.from({ length: 9 }, (_, i) => Math.PI * (1 - i / 8)).map((a) => o.at(Math.cos(a) * w, 0.3 + Math.sin(a) * w * 0.82, v)), o.at(w, 0, v),
  ]
  const [logs, rings] = [new Batch(), new Batch()]
  for (const [u, y] of [[-0.25, 0.08], [-0.07, 0.08], [0.11, 0.09], [0.27, 0.07], [-0.16, 0.23], [0.03, 0.24], [0.2, 0.22], [-0.04, 0.38]]) {
    logs.add(pick(r, ['#A5794F', '#8C6340', '#B98C5E']), poly(ring(o, [u, y, 0.8], 'v', r(0.075, 0.095), 10)))
    rings.add('#5A3C28', poly(ring(o, [u, y, 0.8], 'v', 0.045, 8)))
  }
  return [
    ...masonry(r, (s, t) => o.at(1, t * 0.86, 0.95 - 1.9 * s), 4, 7, 0.42), ...masonry(r, (s, t) => o.at(-1 + 2 * s, t * 0.86, 0.95), 4, 7),
    fill(poly(arch(0.5, 0.955)), '#6E6663'),
    stroke(
      [
        1, 2, 3, 4, 5, 6, 7,
      ].map((i) => Math.PI * (i / 8)).map((a) => line([o.at(Math.cos(a) * 0.4, 0.3 + Math.sin(a) * 0.33, 0.96), o.at(Math.cos(a) * 0.5, 0.3 + Math.sin(a) * 0.41, 0.96)])).join(''),
      '#2E2A2B', 0.8
    ),
    stroke(line(arch(0.5, 0.955)), '#CFC6B8', 0.9, 0.8),
    fill(poly(arch(0.4, 0.955)), '#17100F'), ...logs.fills(), ...rings.strokes(0.5, 0.8),
    fill(poly([...arch(0.4, 0.955).slice(0, 6), o.at(-0.1, 0.45, 0.955), o.at(-0.26, 0.3, 0.955), o.at(-0.3, 0, 0.955)]), '#0D0909', 0.5),
    ...box(o, [-1.08, 1.08, 0.86, 0.95, -1.02, 1.04], ['#57524F', '#D0C6B8'], 1.2),
    stroke(line([o.at(-1.08, 0.855, 1.045), o.at(1.08, 0.855, 1.045)]), '#1B1716', 1, 0.6),
  ]
}

const dome = (r: Rng, s: Season, clay: string): Ink[] => {
  const on = (a: number, b: number, k = 1): P3 => [Math.cos(a) * Math.cos(b) * 0.92 * k, 0.94 + Math.sin(b) * 0.84 * k, Math.sin(a) * Math.cos(b) * 0.88 * k]
  const skin = hull(Array.from({ length: 24 * 8 }, (_, i) => o.at(...on((i % 24) * 0.2618, (Math.floor(i / 24) / 7) * 1.57))))
  const [daub, crack] = [new Batch(), new Batch()]
  for (let i = 0; i < 90; i++) {
    const [a, b] = [r(0.5, 2.15), r(0.08, 1.15)]
    const [x, y] = o.at(...on(a, b))
    daub.add(pick(r, a > 1.6 ? ['#F2D3A4', '#E3B988', '#C99768'] : ['#A9744F', '#8C5C42', '#BF8A60']), puff(r, x, y, K * r(0.04, 0.12), K * r(0.02, 0.045), 7, 0.4))
  }
  // Trincas que o fogo abre no barro.
  for (const [a, b, n] of [[2.2, 0.5, 5], [0.95, 0.7, 6], [1.9, 1.1, 4], [0.6, 0.3, 4]]) crack.add(
    '#4A2C20', line(Array.from({ length: n }, (_, i) => o.at(...on(a + i * 0.07 + r(-0.05, 0.05), b + i * 0.11 + r(-0.04, 0.04)))))
  )
  const arc = (R: number, v: number, n = 11): Pt[] => [
    o.at(-R, 0.95, v), ...Array.from({ length: n }, (_, i) => Math.PI * (1 - i / (n - 1))).map((a) => o.at(Math.cos(a) * R, 1.04 + Math.sin(a) * R, v)), o.at(R, 0.95, v),
  ]
  const bricks = Array.from({ length: 9 }, (_, i) => {
    const [a, b] = [Math.PI * (1 - i / 9), Math.PI * (1 - (i + 0.9) / 9)]
    const face = [[a, 0.3], [a, 0.43], [b, 0.43], [b, 0.3]].map(([t, R]) => o.at(Math.cos(t) * R, 1.04 + Math.sin(t) * R, 1.02))
    return fill(poly(face), ['#B4694A', '#9C563F', '#C67B56', '#A86046'][i % 4])
  })
  return [
    fill(poly(skin), clay), ...daub.fills(0.3), ...crack.strokes(0.7, 0.75),
    // Sombra do telheiro no alto da cúpula.
    fill(poly(hull(Array.from({ length: 60 }, (_, i) => o.at(...on((i % 20) * 0.33, 1.02 + Math.floor(i / 20) * 0.27))))), '#2A1816', 0.4),
    fill(poly(hull([...arc(0.43, 0.6), ...arc(0.43, 1.02)])), '#6B4232'), fill(poly(arc(0.43, 1.02)), '#D9B48A'), ...bricks,
    stroke(line(arc(0.435, 1.02).slice(1, 8)), '#F2C9A0', 0.9),
    fill(poly(arc(0.3, 1.025)), '#140C0B'),
    ...(s > 1 ? [
      fill(puff(r, ...o.at(0.02, 1.03, 1.02), K * 0.2, K * 0.09, 8), '#C23E14'), fill(puff(r, ...o.at(0, 1.01, 1.02), K * 0.13, K * 0.05, 8), '#FFB13C'),
      fill(poly(arc(0.3, 1.025)), '#FF8A2E', 0.14),
    ] : lid()),
    fill(poly([...arc(0.3, 1.03).slice(3, 10), ...[0.26, 0.12, -0.04, -0.2].map((u, i) => o.at(u, 1.55 + (i % 2) * 0.09, 0.9))]), '#1B1212', 0.32),
  ]
}
/** Tampa de tábua, com a pega: fica na boca quando o forno está frio. */
const lid = (): Ink[] => {
  const face = Array.from({ length: 11 }, (_, i) => Math.PI * (1 - i / 10)).map((a) => o.at(Math.cos(a) * 0.31, 1.04 + Math.sin(a) * 0.31, 1.06))
  return [
    fill(poly([o.at(-0.31, 0.95, 1.06), ...face, o.at(0.31, 0.95, 1.06)]), '#8A6242'),
    stroke([-0.16, 0, 0.16].map((u) => line([o.at(u, 0.96, 1.06), o.at(u, 1.04 + Math.sqrt(0.096 - u * u), 1.06)])).join(''), '#3E281C', 0.8),
    stroke(line(face.slice(0, 7)), '#C79A6C', 1),
    stroke(line([o.at(-0.26, 1.08, 1.07), o.at(0.26, 1.08, 1.07)]), '#5B3C28', 2), stroke(line([o.at(-0.08, 1.2, 1.1), o.at(0.08, 1.2, 1.1)]), '#26282B', 1.6),
  ]
}

/** Telheiro: o pano de lá só se vê por baixo; o de cá é de telha, com a cumeeira e as testeiras. */
const shed = (r: Rng, s: Season): Ink[] => {
  const slope = (u: number, t: number) => o.at((2 * u - 1) * HALF, RIDGE + (EAVE - RIDGE) * t, REACH * t)
  const end = (v: number, y: number) => o.at(HALF, y, v)
  return [
    ...tiles(r, slope, 11, 13, TILE, s), stroke(line([slope(0, 1), slope(1, 1)]), '#2B1B18', 1.8),
    stroke(line([slope(0, 1), slope(1, 1)].map(([x, y]): Pt => [x, y - 0.8])), '#D89368', 0.7, 0.6),
    stroke(line([end(REACH, EAVE - 0.02), end(0, RIDGE - 0.02), end(-REACH, EAVE - 0.02)]), '#3B2A25', 3.4),
    stroke(line([end(REACH, EAVE), end(0, RIDGE)]), '#B99A78', 1.6), stroke(line([end(0, RIDGE), end(-REACH, EAVE)]), '#7E6654', 1.4),
    ...ridgeCaps(r, (t) => ({ p: o.at((2 * t - 1) * (HALF + 0.03), RIDGE + 0.04, 0), k: K }), 9, s),
  ]
}
const post = (u: number, v: number, top: number): Ink[] => [
  ...beam(o.at(u, 0, v), o.at(u, top, v), K * 0.13, POST), stroke(line([o.at(u + 0.03, top * 0.3, v), o.at(u + 0.03, top * 0.62, v)]), '#241A18', 0.6, 0.7),
]

/** Lenha rachada empilhada entre estacas, com as pontas viradas para cá; diminui na primavera e enche para o frio. */
const woodpile = (r: Rng, s: Season): Ink[] => {
  const rows = [3, 4, 6, 6][s]
  const [u0, u1, v, d] = [1.95, 3.35, 0.5, 0.17]
  const top = 0.06 + rows * 0.15
  const [ends, wood, bark] = [new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < rows; i++) for (let j = 0; j < 8; j++) {
    const [u, y, z] = [u0 + 0.09 + j * d + (i % 2) * 0.05 + r(-0.02, 0.02), 0.1 + i * 0.15 + r(-0.012, 0.012), r(0.068, 0.09)]
    // Rachas: umas roliças, outras em cunha.
    const face = Math.floor(r(3))
    const cut = face ? ring(o, [u, y, v], 'v', z, 11) : [[-1, -0.7], [0.9, -0.8], [0.75, 0.55], [-0.2, 1]].map(([p, q]) => o.at(u + p * z, y + q * z, v))
    bark.add('#2F211B', poly(face ? ring(o, [u + 0.012, y - 0.012, v], 'v', z + 0.012, 11) : cut.map(([x, yy]): Pt => [x + 0.6, yy + 0.7])))
    ends.add(tint(pick(r, ['#D9AE78', '#C6955F', '#E3C08E', '#B5824F']), '#3A2620', Math.max(0, (j - 5) * 0.06)), poly(cut))
    wood.add('#7E5432', face ? poly(ring(o, [u - 0.008, y + 0.008, v], 'v', z * 0.5, 9)) : line([cut[0], cut[2]]))
    if (r() < 0.6) wood.add('#6A4428', line([o.at(u, y, v), o.at(u + z * r(-0.9, 0.9), y + z * 0.8, v)]))
  }
  return [
    ...shadow(o, [[u0, 0, v], [u1, 0, v], [u1, 0, -0.35], [u0, 0, -0.35]], [[u0, top, v], [u1, top, v], [u1, top, -0.35], [u0, top, -0.35]]),
    ...box(o, [u0, u1, 0, top - 0.03, -0.35, v - 0.02], ['#3A2A24', '#8E7058'], 0),
    stroke(Array.from({ length: rows }, (_, i) => line([o.at(u1, 0.17 + i * 0.15, v), o.at(u1, 0.17 + i * 0.15, -0.35)])).join(''), '#1C1413', 1, 0.7),
    stroke(Array.from({ length: rows }, (_, i) => line([o.at(u1, 0.12 + i * 0.15, v), o.at(u1, 0.12 + i * 0.15, -0.35)])).join(''), '#8A6E5A', 1, 0.7),
    ...bark.fills(), ...ends.fills(), ...wood.strokes(0.5, 0.65), ...beam(o.at(u0 - 0.03, 0, v), o.at(u0 - 0.03, top + 0.22, v), 2.6, POST),
    ...beam(o.at(u1 + 0.03, 0, v), o.at(u1 + 0.03, top + 0.18, v), 2.6, POST),
    ...(s === 3 ? [stroke(line([o.at(u0 + 0.05, top - 0.04, v), o.at(u0 + 0.5, top - 0.02, v), o.at(u1 - 0.1, top - 0.04, v)]), FROST[1], 0.8, 0.5)] : []),
  ]
}

/** Pá de forno, de cabo comprido, encostada no esteio, e a vassoura de guanxuma que limpa a brasa. */
const tools = (): Ink[] => {
  const [foot, head] = [o.at(1.62, 0, 1.3), o.at(1.24, 1.9, 1.24)]
  const [bx, by] = o.at(-1.52, 0.02, 1.3)
  const blade = [[-0.13, 1.42], [0.13, 1.46], [0.14, 1.82], [0.05, 1.94], [-0.07, 1.93], [-0.14, 1.78]].map(([d, y]) => o.at(1.62 - 0.2 * y + d, y, 1.25))
  return [
    ...beam(foot, [head[0] + (foot[0] - head[0]) * 0.25, head[1] + (foot[1] - head[1]) * 0.25], 2, ['#5A4030', '#D9B98C']),
    fill(poly(blade.map(([x, y]): Pt => [x + 1.4, y + 1])), '#1B1312', 0.4), fill(poly(blade), '#D3B082'),
    stroke(line(blade.slice(3).concat([blade[0]])), '#F6E2BC', 0.9), stroke(line([o.at(1.33, 1.5, 1.25), o.at(1.27, 1.86, 1.25)]), '#9A7650', 0.6),
    ...beam([bx, by - K * 0.36], o.at(-1.3, 1.55, 1.24), 1.6, ['#5A4030', '#CDA877']),
    fill(poly([[bx - 2, by - K * 0.42], [bx + 2.4, by - K * 0.42], [bx + 4.6, by], [bx - 5, by]]), '#7C6A34'),
    stroke([-3.4, -1.6, 0.2, 2].map((d) => `M${at([bx + d * 0.5, by - K * 0.4])}L${at([bx + d * 1.3, by - 0.5])}`).join(''), '#C9B468', 0.8),
    stroke(line([[bx - 2, by - K * 0.38], [bx + 2.4, by - K * 0.38]]), '#8E2F2A', 1.2),
  ]
}

/** Cadeira de assento de palha trançada ao lado da lenha; nos dias de fornada, com a gamela de pão coberta pelo pano. */
const chair = (r: Rng, s: Season): Ink[] => {
  const c = spot(-10.72, 34.6, 0.42)
  const leg = (u: number, v: number, top: number) => beam(c.at(u, 0, v), c.at(u * 1.04, top, v < 0 ? v - (top > 0.5 ? 0.07 : 0) : v), 2, ['#4E3428', '#C79A6C'])
  const slat = (y: number) => beam(c.at(-0.2, y, -0.25), c.at(0.2, y, -0.25), 2.2, ['#5E4030', '#D3A878'])
  const rung = (y: number, v: number) => stroke(
    line([c.at(-0.2, y, v), c.at(0.2, y, v)]) + line([c.at(0.2, y + 0.05, -0.2), c.at(0.2, y + 0.05, 0.2)]) + line([c.at(-0.2, y + 0.05, -0.2), c.at(-0.2, y + 0.05, 0.2)]),
    '#8A6246', 1.1
  )
  const weave = Array.from({ length: 7 }, (_, i) => -0.19 + i * 0.063)
  const loaf = (u: number, y: number): Ink[] => {
    const [x, yy] = c.at(u, y, 0.02)
    return [
      fill(puff(r, x, yy, 3.6, 2.3, 9, 0.08), '#9A5A2A'), fill(puff(r, x - 0.6, yy - 0.6, 2.7, 1.4, 8, 0.08), '#D99A52'),
      stroke(`M${at([x - 1.6, yy - 0.2])}l1-1.500M${at([x, yy - 0.2])}l1-1.500`, '#F6D79A', 0.7),
    ]
  }
  return [
    ...shadow(c, [[-0.22, 0, 0.22], [0.22, 0, 0.22], [0.22, 0, -0.22], [-0.22, 0, -0.22]], [[-0.2, 0.9, -0.25], [0.2, 0.9, -0.25], [0.22, 0.45, 0.2]], 0.36),
    ...leg(-0.2, -0.2, 0.98), ...leg(0.2, -0.2, 0.98), ...slat(0.66), ...slat(0.79), ...slat(0.92), rung(0.2, -0.2), ...leg(-0.2, 0.2, 0.46), ...leg(0.2, 0.2, 0.46),
    rung(0.16, 0.2),
    ...box(c, [-0.23, 0.23, 0.42, 0.48, -0.23, 0.23], ['#8A6A34', '#EAD08C'], 0.8),
    stroke(weave.map((u) => line([c.at(u, 0.425, 0.232), c.at(u + 0.03, 0.475, 0.232)])).join(''), '#7A5A2A', 0.6),
    ...(s > 1 ? [
      ...loaf(-0.1, 0.62), ...loaf(0.1, 0.62), ...loaf(0, 0.68),
      fill(poly([c.at(-0.24, 0.6, 0.12), c.at(0.24, 0.6, 0.12), c.at(0.17, 0.48, 0.12), c.at(-0.17, 0.48, 0.12)]), '#8C6040'),
      stroke(line([c.at(-0.24, 0.6, 0.12), c.at(0.24, 0.6, 0.12)]), '#D9B080', 1.1),
      fill(poly([c.at(0.06, 0.61, 0.13), c.at(0.23, 0.62, 0.13), c.at(0.27, 0.36, 0.2), c.at(0.18, 0.33, 0.2), c.at(0.1, 0.4, 0.2)]), '#F4EFE4'),
      stroke(line([c.at(0.11, 0.42, 0.2), c.at(0.18, 0.36, 0.2), c.at(0.26, 0.38, 0.2)]), '#C4473E', 0.8),
    ] : []),
  ]
}

/** Cano de barro que atravessa o telheiro, com o chapéu que não deixa a chuva entrar. */
const flue = (): Ink[] => [
  ...lathe(o, [0.1, 1.65, -0.45], 'y', [[0, 0.13], [1.46, 0.11]], 14, [['#4E3028', '#C98A64']]),
  ...lathe(o, [0.1, 3.06, -0.45], 'y', [[0, 0.15], [0.09, 0.15]], 14, [['#5A382E', '#DDA07A']]), stroke(line(ring(o, [0.1, 3.12, -0.45], 'y', 0.1, 14)), '#1B1312', 1.2),
  ...lathe(o, [0.1, 3.26, -0.45], 'y', [[0, 0.24], [0.14, 0.02]], 14, [['#5A382E', '#D9956C']]),
  stroke([-0.09, 0.09].map((u) => line([o.at(0.1 + u, 3.14, -0.45), o.at(0.1 + u, 3.27, -0.45)])).join(''), '#3A2520', 0.9),
]

export const oven = (s: Season, clay: string): Ink[] => {
  const r = rng(411)
  const under = poly([o.at(-HALF, RIDGE, 0), o.at(HALF, RIDGE, 0), o.at(HALF, EAVE, -REACH), o.at(-HALF, EAVE, -REACH)])
  return [
    ...shadow(
      o, [[-1.3, 0, 1.2], [1.2, 0, 1.2], [1.2, 0, -1.1], [-1.3, 0, -1.1]],
      [[-HALF, EAVE, REACH], [HALF, EAVE, REACH], [HALF, RIDGE, 0], [HALF, EAVE, -REACH], [-HALF, EAVE, -REACH]]
    ),
    // Terra batida e cinza na frente da boca.
    fill(puff(r, ...o.at(0.1, 0, 1.55), K * 1.5, K * 0.19, 13, 0.3), s === 3 ? '#B9AF98' : '#A58A62', 0.75),
    fill(puff(r, ...o.at(-0.1, 0, 1.5), K * 0.6, K * 0.07, 9, 0.3), '#6E6660', 0.6),
    ...woodpile(r, s), ...post(-1.16, -1.1, EAVE + 0.05), ...post(1.16, -1.1, EAVE + 0.05), fill(under, '#2A1D1B'),
    stroke([-0.9, -0.3, 0.3, 0.9].map((u) => line([o.at(u, RIDGE - 0.05, 0), o.at(u, EAVE, -REACH)])).join(''), '#5A463A', 1.4),
    ...base(r), ...dome(r, s, clay), ...flue(), ...post(-1.24, 1.2, EAVE), ...post(1.24, 1.2, EAVE),
    ...beam(o.at(-1.36, EAVE, 1.2), o.at(1.36, EAVE, 1.2), K * 0.12, POST), ...shed(r, s), ...tools(), ...(s > 1 ? chair(r, s) : []),
    ...weeds(r, (t) => o.at(-1.1 + t * 0.7, 0, 1), 14, K, s), ...weeds(r, (t) => o.at(1.9 + t * 1.5, 0, 0.55), 26, K, s),
  ]
}
