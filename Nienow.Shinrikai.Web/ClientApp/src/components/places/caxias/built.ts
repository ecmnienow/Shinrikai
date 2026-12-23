import type { Pt } from '../../battle/art'
import { Batch, disc, fill, lerp, line, pick, poly, puff, rng, smooth, stroke, tint, type Ink, type Rng } from './draw'
import { chimneyTop, CHURCH, FROST, g3, ground, housePoint, LAMP_H, p3, px, TOWER_X, type House, type P3, type Season } from './layout'
import { lambrequin, masonry, ridgeCaps, run, type Face, type Run } from './yard/trim'

/**
 * As construções da Réplica, de tábua gasta e telha: cada tábua e cada telha é uma peça, posta pela câmera. O sol vem da
 * esquerda, então a frente das casas e a da igrejinha ficam acesas e as empenas da direita, na sombra.
 */
const LIT = ['#8F7D6A', '#7F6E60', '#9B8873', '#74655A', '#A8947D']
const SHADE = ['#5B504D', '#524846', '#655955', '#4A4242', '#6D605A']
export const TILE = ['#935640', '#834B3B', '#A16448', '#774338', '#AD7655', '#6C4439', '#8A7259']
const STONE = ['#8B8582', '#75706F', '#9B948E', '#67625F', '#A8A099']
const TRIM = '#DCCDB0'
// Vidro: de dia escuro; no inverno, com o fogão aceso lá dentro.
const GLASS = ['#232A33', '#232A33', '#2B2A2E', '#C98B45']
type Url = (name: string) => string
export const face = (o: P3, u: P3, v: P3): Face => (s, t) => p3([o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t])
const span = (a: P3, b: P3): P3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
const corners = (m: Face, a: number, b: number, c: number, d: number) => [m(a, c), m(b, c), m(b, d), m(a, d)]
const quad = (...args: Parameters<typeof corners>) => poly(corners(...args))
// Altura da empena em s, com a parede ocupando wall da altura toda.
const gable = (wall: number) => (s: number) => wall + (1 - wall) * (1 - Math.abs(s - 0.5) * 2)

/** Tábuas em pé com mata-junta: o sarrafo aceso, a sombra dele, o nó e o prego. */
const boards = (r: Rng, m: Face, length: number, colors: string[], top: (s: number) => number = () => 1): Ink[] => {
  const [wood, gap, lath, grain, specks] = [new Batch(), new Batch(), new Batch(), new Batch(), new Batch()]
  const n = Math.round(length / 0.21)
  for (let i = 0; i < n; i++) {
    const [a, b, mid] = [i / n, (i + 1) / n, (i + 0.55) / n]
    const [h, bleach] = [top(mid), r()]
    const color = pick(r, colors)
    wood.add(color, poly([m(a, 0), m(a, top(a)), m(b, top(b)), m(b, 0)]))
    if (bleach < 0.45) wood.add(tint(color, colors[4], 0.6), poly([m(a, h * r(0.3, 0.5)), m(a, top(a)), m(b, top(b)), m(b, h * r(0.3, 0.5))]))
    gap.add('#2B2322', line([m(a, 0), m(a, top(a))]))
    lath.add(tint(colors[4], '#FFE6BE', 0.4), line([m(a + 0.17 / n, 0.01), m(a + 0.17 / n, top(a) - 0.01)]))
    for (let j = 0; j < 2; j++) grain.add('#33292A', line([m(a + r(0.35, 0.9) / n, h * r(0.05, 0.5)), m(a + r(0.35, 0.9) / n, h * r(0.55, 0.95))]))
    if (r() < 0.4) specks.add('#3A2A24', disc(m(mid, h * r(0.12, 0.9)), 0.8, 1.2))
    if (Math.abs(m(b, 0)[0] - m(a, 0)[0]) > 2.4) for (const t of [0.05, 0.52, 0.93]) specks.add('#241D1D', disc(m(mid, h * t), 0.42))
  }
  return [...wood.fills(), ...grain.strokes(0.4, 0.32), ...gap.strokes(0.9, 0.6), ...lath.strokes(0.8, 0.42), ...specks.fills(0.75)]
}
// Telhas em fiadas desencontradas. Na geada, as de baixo, onde o sol demora, ficam brancas.
export const tiles = (r: Rng, m: Face, rows: number, cols: number, colors: string[], s: Season): Ink[] => {
  const [clay, edge, glow, moss] = [new Batch(), new Batch(), new Batch(), new Batch()]
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const off = (i % 2) * 0.5 - 0.25
    const [a, b, t0, t1] = [Math.max(0, (j + off) / cols), Math.min(1, (j + 1 + off) / cols), i / rows, (i + 1) / rows + r(0, 0.012)]
    const color = pick(r, colors)
    const frost = s === 3 ? Math.max(0, (i / rows) * 0.62 + r(-0.3, 0.22)) : 0
    clay.add(frost > 0.12 ? tint(color, FROST[1], Math.round(frost * 5) / 5) : color, poly([m(a, t0), m(b, t0), m(b, t1), m(a, t1)]))
    edge.add('#3A1F1C', line([m(b, t0), m(b, t1), m(a, t1)]))
    if (r() < 0.4) glow.add('#F0B587', line([m(a, t0 + 0.006), m(b - 0.1 / cols, t0 + 0.006)]))
    if (s < 3 && i > rows * 0.45 && r() < 0.035) moss.add(pick(r, ['#7E8A4A', '#5F7040', '#A3A867']), puff(r, ...m((a + b) / 2, t1), 2.6, 1.3, 7, 0.3))
  }
  return [...clay.fills(), ...edge.strokes(0.6, 0.5), ...glow.strokes(0.7, 0.4), ...moss.fills(0.7)]
}
export const stones = (r: Rng, at: Pt[], size: number): Ink[] => {
  const b = new Batch()
  at.forEach(([x, y]) => b.add(pick(r, STONE), puff(r, x, y, size * r(0.9, 1.2), size * r(0.55, 0.72), 7, 0.12)))
  return b.fills()
}

/** Janela de guilhotina: guarnição com pingadeira e peitoril, cortina de renda presa dos lados e folhas de veneziana. */
const pane = (m: Face, a: number, b: number, c: number, d: number, shutter: string, lace: string, s: Season): Ink[] => {
  const [w, h] = [b - a, d - c]
  const [mid, sash] = [(a + b) / 2, (c + d) / 2]
  const drape = (o: number, k: number) => poly([[0, 0], [0.47, 0], [0.4, 0.3], [0.2, 0.62], [0.13, 0.68], [0.22, 1], [0, 1]].map(([u, v]) => m(o + k * w * u, d - h * v)))
  const folds = [0.07, 0.15, 0.26, 0.37].map((k) => line([m(a + w * k, d), m(a + w * k * 0.4, d - h * 0.66)]) + line([m(b - w * k, d), m(b - w * k * 0.4, d - h * 0.66)])).join('')
  const scallops = Array.from({ length: 6 }, (_, i) => disc(m(a + (w * (i + 0.5)) / 6, d - h * 0.17), 1.5, 1.3)).join('')
  const leaf = (x0: number, x1: number): Ink[] => {
    const slats = Array.from({ length: 9 }, (_, i) => c + h * (0.06 + i * 0.11)).filter((t) => Math.abs(t - sash) > h * 0.05)
    const row = (t: number) => line([m(x0 + w * 0.09, t), m(x1 - w * 0.09, t)])
    return [
      fill(poly([m(x0 + w * 0.06, c - 0.05), m(x1 + w * 0.08, c - 0.05), m(x1 + w * 0.08, d), m(x0 + w * 0.06, d)]), '#1B1312', 0.35),
      fill(quad(m, x0, x1, c - 0.02, d + 0.02), shutter),
      stroke(slats.map((t) => row(t)).join(''), '#101A1A', 1, 0.6), stroke(slats.map((t) => row(t + h * 0.035)).join(''), tint(shutter, '#FFF0CC', 0.45), 0.7, 0.9),
      stroke(line([m(x0, c - 0.02), m(x0, d + 0.02), m(x1, d + 0.02)]), tint(shutter, '#FFF0CC', 0.5), 0.8),
    ]
  }
  return [
    ...leaf(a - w * 0.64, a - w * 0.09), ...leaf(b + w * 0.09, b + w * 0.64),
    fill(quad(m, a - w * 0.08, b + w * 0.08, c - 0.03, d + 0.03), TRIM), fill(quad(m, a, b, c, d), GLASS[s]), fill(drape(a, 1) + drape(b, -1), lace, 0.93),
    fill(quad(m, a, b, d - h * 0.17, d) + scallops, lace),
    stroke(folds, '#6E5A58', 0.5, 0.5), fill(Array.from({ length: 6 }, (_, i) => disc(m(a + (w * (i + 0.5)) / 6, d - h * 0.13), 0.5)).join(''), '#5A4A4C', 0.7),
    fill(poly([m(a + w * 0.52, c), m(a + w * 0.72, c), m(b, c + h * 0.62), m(b, c + h * 0.92)]), '#D5E6EE', s === 3 ? 0.08 : 0.2),
    fill(quad(m, a, b, d - h * 0.08, d) + quad(m, a, a + w * 0.06, c, d), '#120E12', 0.5),
    stroke(line([m(mid, c), m(mid, d)]) + line([m(a, sash), m(b, sash)]), TRIM, 1.2), stroke(line([m(a, sash - 0.012), m(b, sash - 0.012)]), '#5B4A40', 0.5, 0.7),
    fill(quad(m, a - w * 0.13, b + w * 0.13, d + 0.03, d + 0.055) + quad(m, a - w * 0.13, b + w * 0.13, c - 0.05, c - 0.02), '#F2E6CB'),
    stroke(line([m(a - w * 0.12, c - 0.06), m(b + w * 0.13, c - 0.06)]) + line([m(a - w * 0.1, d + 0.025), m(b + w * 0.1, d + 0.025)]), '#1B1312', 1, 0.45),
  ]
}

export const frontOf = (h: House) => {
  const a = housePoint(h, -h.L / 2, h.D / 2, 0)
  return face(a, span(a, housePoint(h, h.L / 2, h.D / 2, 0)), [0, h.wall, 0])
}
export const endOf = (h: House) => {
  const a = housePoint(h, h.L / 2, h.D / 2, 0)
  return face(a, span(a, housePoint(h, h.L / 2, -h.D / 2, 0)), [0, h.ridge, 0])
}
/** Vidraças de uma casa, para a luz de dentro à noite. */
export const housePanes = (h: House) => [...h.open.filter(([kind]) => kind === 'w').map(([, a, b]) => corners(frontOf(h), a, b, 0.4, 0.78)), corners(endOf(h), 0.4, 0.6, 0.5, 0.68)]

/** Ponto do telhado: u de 0 a 1 na cumeeira e t da cumeeira (0) ao beiral (1); o pano é íngreme em cima e deita no galeio. */
export const roofPoint = (h: House, u: number, t: number, side = 1): P3 => {
  const { L, D, wall, ridge, porch } = h
  const [vb, yb, ve, ye] = [D * 0.36, wall + (ridge - wall) * 0.26, D / 2 + (porch ? 1.9 : 0.75), wall - (porch ? 0.42 : 0.12)]
  const [x, k] = [(u - 0.5) * (L + 0.9), t < 0.66 ? t / 0.66 : (t - 0.66) / 0.34]
  return t < 0.66 ? housePoint(h, x, side * vb * k, ridge + (yb - ridge) * k) : housePoint(h, x, side * (vb + (ve - vb) * k), yb + (ye - yb) * k)
}

/** Casa de madeira de porão baixo de pedra, telhado íngreme com galeio no beiral e guarnição clara na empena. */
export const house = (h: House, s: Season, url: Url): Ink[] => {
  const { L, D, wall, ridge, porch } = h
  const r = rng(h.seed)
  const q = (u: number, v: number, y: number) => p3(housePoint(h, u, v, y))
  const foot = (u: number, v: number) => {
    const [x, , z] = housePoint(h, u, v, 0)
    return g3(x, z, -0.1)
  }
  const [front, end, m] = [frontOf(h), endOf(h), px(h.at[1])]
  const base = [foot(-L / 2, D / 2), foot(L / 2, D / 2)]
  const roof: Face = (u, t) => p3(roofPoint(h, u, t))
  const back = [roofPoint(h, 1, 0), roofPoint(h, 1, 0.66, -1), housePoint(h, L / 2 + 0.45, -D / 2 - 0.6, wall - 0.1)].map(p3)
  const rake = line([roof(1, 1), roof(1, 0.66), ...back])
  // O lado de baixo do beiral de trás, que se vê entre a empena e a testeira.
  const soffit = poly([...back, q(L / 2, -D / 2, wall), q(L / 2, 0, ridge)])
  const door = ([, a, b]: House['open'][number]): Ink[] => {
    const [w, x] = [b - a, (a + b) / 2]
    const leaf = (c: number, d: number) => quad(front, a + w * 0.09, x - w * 0.09, c, d)
    return [
      fill(quad(front, a - w * 0.1, b + w * 0.1, 0, 0.86), TRIM), fill(quad(front, a, b, 0, 0.83), '#1C1514'), fill(quad(front, a, x, 0, 0.72), '#4F6E60'),
      fill(leaf(0.08, 0.3) + leaf(0.36, 0.66), '#3B5549'),
      stroke([[0.08, 0.3], [0.36, 0.66]].map(([c, d]) => line([front(a + w * 0.09, c), front(a + w * 0.09, d), front(x - w * 0.09, d)])).join(''), '#16241F', 0.8),
      stroke(line([front(a + 0.004, 0), front(a + 0.004, 0.72), front(x, 0.72)]), '#9DBBA6', 0.8),
      fill(quad(front, a + w * 0.04, b - w * 0.04, 0.745, 0.82), s === 3 ? GLASS[3] : '#5C7280'),
      stroke([0.33, 0.66].map((k) => line([front(a + w * k, 0.74), front(a + w * k, 0.83)])).join('') + line([front(a, 0.735), front(b, 0.735)]), TRIM, 1.1),
      fill(disc(front(x - w * 0.09, 0.33), 0.9), '#E0B860'),
    ]
  }
  const veranda = (): Ink[] => {
    const v = D / 2 + 1.5
    const posts = [0, 1, 2, 3, 4].map((i) => -L / 2 + (i * L) / 4)
    const post = (off: number) => posts.map((u) => line([q(u + off, v, 0), q(u + off, v, wall - 0.45)])).join('')
    return [
      fill(quad(front, 0, 1, 0, 1), '#1D1614', 0.42), fill(poly([q(-L / 2, v, 0), q(L / 2, v, 0), q(L / 2, D / 2, 0), q(-L / 2, D / 2, 0)]), '#A88D6D'),
      stroke(Array.from({ length: Math.round(L * 5) + 1 }, (_, i) => line([q(-L / 2 + i / 5, v, 0.05), q(-L / 2 + i / 5, v, 0.85)])).join(''), '#B9A07E'),
      stroke(line([q(-L / 2, v, 0.88), q(L / 2, v, 0.88)]), '#D3BB95', 2), stroke(post(0), '#5E4A3C', 4.6), stroke(post(-0.03), '#B89A74', 2.4),
      stroke(post(-0.055), '#EBD6AE', 0.9),
    ]
  }
  const chimney = (): Ink[] => {
    const [[x, y], w] = [chimneyTop(h), m * 0.36]
    const [y1, brick] = [y + m * 1.7, new Batch()]
    const at = (j: number, i: number): Pt => [x - w + (j * w) / 2, y + (i * (y1 - y)) / 11]
    for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) {
      brick.add(pick(r, ['#8C4F3D', '#7A4336', '#9E6048', '#6A3B33']), poly([at(j, i), at(j + 0.9, i), at(j + 0.9, i + 0.85), at(j, i + 0.85)]))
    }
    return [
      fill(poly([[x - w, y], [x + w, y], [x + w, y1], [x - w, y1]]), '#C0A78F'), ...brick.fills(),
      fill(poly([[x + w * 0.3, y], [x + w, y], [x + w, y1], [x + w * 0.3, y1]]), '#2A1816', 0.35),
      fill(poly([[x - w * 1.3, y - 4], [x + w * 1.3, y - 4], [x + w * 1.3, y + 1], [x - w * 1.3, y + 1]]), '#A89A8C'),
    ]
  }
  return [
    fill(poly([foot(L / 2, D / 2), foot(L / 2 + 5, D / 2 - 1), foot(L / 2 + 5, -D / 2 - 2), foot(L / 2, -D / 2)]), '#17341F', 0.45),
    fill(poly([...base, q(L / 2, D / 2, 0.05), q(-L / 2, D / 2, 0.05)]) + poly([base[1], foot(L / 2, -D / 2), q(L / 2, -D / 2, 0.05), q(L / 2, D / 2, 0.05)]), '#4B4644'),
    ...stones(r, Array.from({ length: Math.round(L * 5) }, (_, i): Pt => {
      const [x, y] = lerp(base[0], base[1], i / (L * 5))
      return [x, y - r(0, 0.3) * m]
    }), m * 0.16),
    ...boards(r, front, L, LIT), ...boards(r, end, D, SHADE, gable(wall / ridge)), fill(quad(front, 0, 1, 0, 0.6), url('cx-damp')),
    ...h.open.flatMap((o) => (o[0] === 'w' ? pane(front, o[1], o[2], 0.4, 0.78, h.shutter, '#F1E2D8', s) : door(o))),
    ...pane(end, 0.4, 0.6, 0.5, 0.68, tint(h.shutter, '#1C2430', 0.4), '#A7A09E', s), fill(soffit, '#2A1F20'),
    stroke(line([q(L / 2, -D / 2, wall), q(L / 2, 0, ridge)]), '#110C0E', 1.6, 0.6),
    ...(porch ? veranda() : []), fill(quad(front, 0, 1, 0.74, 1), '#1B1312', 0.55), ...(h.chimney != null ? chimney() : []),
    fill(poly([roof(0, 0), roof(1, 0), roof(1, 0.66), roof(1, 1), roof(0, 1), roof(0, 0.66)]), '#6C4439'), ...tiles(r, roof, 21, Math.round(L * 4.2), TILE, s),
    fill(quad(roof, 0, 1, 0, 0.66), url('cx-roof'), 0.55),
    stroke(line([roof(0, 1), roof(1, 1)]), '#3A241F', 2.2), stroke(rake, '#3B2F31', 4.6), stroke(rake, '#CFD3D4', 2.6),
  ]
}

const [CW, CWALL, CRIDGE] = [3.7, 3.4, 6.6]
/** Ponto da igrejinha: u do eixo da porta para a direita, y do chão e v para o fundo. */
export const churchAt = (u: number, y: number, v = 0): P3 => [CHURCH[0] + u, ground(...CHURCH) + y, CHURCH[1] + v]
const churchPoint = (...args: Parameters<typeof churchAt>) => p3(churchAt(...args))
export const CHURCH_WINDOWS = [-2.3, 2.3].map((u) => [churchPoint(u - 0.34, 1.4), churchPoint(u + 0.34, 1.4), churchPoint(u + 0.34, 2.6), churchPoint(u - 0.34, 2.6)])
export const OCULUS = churchPoint(0, 4.6)
export const CHURCH_DOOR = churchPoint(0, 1.2)

/** Igrejinha de tábua, de frente, com a cruz na cumeeira. */
export const church = (s: Season, url: Url): Ink[] => {
  const r = rng(17)
  const q = churchPoint
  const base = ground(...CHURCH)
  const front = face([CHURCH[0] - CW, base, CHURCH[1]], [2 * CW, 0, 0], [0, CRIDGE, 0])
  const eaves = [q(-CW - 0.5, CWALL - 0.45, -0.4), q(0, CRIDGE + 0.12, -0.4), q(CW + 0.5, CWALL - 0.45, -0.4)]
  const rake = (a: P3, b: P3) => ridgeCaps(r, run(a, b), 24, s)
  const arch = (u: number, y: number) => smooth([q(-u, 0.3), q(-u, y), q(-u * 0.7, y + u * 0.7), q(0, y + u), q(u * 0.7, y + u * 0.7), q(u, y), q(u, 0.3)])
  const frames = [-2.3, 2.3].map((u) => poly([q(u - 0.45, 1.3), q(u + 0.45, 1.3), q(u + 0.45, 2.7), q(u - 0.45, 2.7)])).join('')
  const bars = [-2.3, 2.3].map((u) => line([q(u, 1.4), q(u, 2.6)]) + line([q(u - 0.34, 2), q(u + 0.34, 2)])).join('')
  return [
    fill(poly([q(CW, 0), q(CW + 7, -0.1, 1), q(CW + 7, 0, 7), q(CW, 0, 6)]), '#17341F', 0.4),
    ...boards(r, face([CHURCH[0] + CW, base, CHURCH[1]], [0, 0, 9], [0, CWALL - 0.3, 0]), 5, SHADE), ...masonry(r, face(churchAt(CW, 0), [0, 0, 9], [0, 0.34, 0]), 2, 6),
    ...boards(r, front, 2 * CW, LIT, gable(CWALL / CRIDGE)),
    fill(quad(front, 0, 1, 0, 0.4), url('cx-damp')), ...masonry(r, face(churchAt(-CW, 0), [2 * CW, 0, 0], [0, 0.34, 0]), 2, 19),
    fill(poly([q(-CW, CWALL), q(0, CRIDGE), q(CW, CWALL), q(CW, CWALL - 0.5), q(0, CRIDGE - 0.55), q(-CW, CWALL - 0.5)]), '#1B1312', 0.4),
    fill(poly([...eaves, q(CW, CWALL - 0.1), q(0, CRIDGE - 0.1), q(-CW, CWALL - 0.1)]), '#3B2720'), stroke(line(eaves), '#3B2720', 6),
    ...rake(churchAt(-CW - 0.5, CWALL - 0.45, -0.4), churchAt(0, CRIDGE + 0.12, -0.4)), ...rake(churchAt(0, CRIDGE + 0.12, -0.4), churchAt(CW + 0.5, CWALL - 0.45, -0.4)),
    fill(arch(0.95, 2), TRIM), fill(arch(0.78, 1.95), '#4B3226'),
    fill(frames + disc(OCULUS, 11), TRIM), fill(CHURCH_WINDOWS.map(poly).join('') + disc(OCULUS, 8.5), s === 3 ? GLASS[3] : '#29333D'),
    stroke(bars + line([q(-0.33, 4.6), q(0.33, 4.6)]) + line([q(0, 4.27), q(0, 4.93)]), TRIM),
    stroke(line([q(0, 6.6), q(0, 8)]) + line([q(-0.42, 7.55), q(0.42, 7.55)]), '#3B2A22', 2.8),
  ]
}

const TW = 1.25
export const towerPoint = (u: number, y: number, v = 0) => p3([TOWER_X + u, ground(TOWER_X, CHURCH[1]) + y, CHURCH[1] + v])
/** Eixo do sino, onde ele balança. */
export const BELL = towerPoint(0, 8.05)
export const TOWER_WINDOWS = [2, 4].map((y) => [towerPoint(-0.26, y + 0.1), towerPoint(0.26, y + 0.1), towerPoint(0.26, y + 0.8), towerPoint(-0.26, y + 0.8)])
/** Sino de bronze, em volta do eixo (0, 0). */
export const BELL_INKS: Ink[] = [
  fill('M-10.5 27C-9 24-7.500 20-6.500 13C-5.500 5-3 2 0 2C3 2 5.500 5 6.500 13C7.500 20 9 24 10.500 27Q0 30-10.500 27Z', '#B98A3E'),
  fill('M-8 26C-6.500 22-5 14-4 8C-3.500 5-2 4-1 4C-2.500 10-3 20-3.500 27Z', '#F3D58C', 0.9), stroke('M-10 25.500Q0 28 10 25.500', '#7A5522', 1.2),
  fill(disc([0, 29], 2), '#4A3416'), stroke('M0 0V3', '#3A2A22', 2),
]

/** Campanário de tábua, separado: saia de telha, sineira aberta (o sino é da camada da vida) e o chapéu de quatro águas. */
export const tower = (s: Season, url: Url): Ink[] => {
  const r = rng(18)
  const q = towerPoint
  const base = ground(TOWER_X, CHURCH[1])
  const front = face([TOWER_X - TW, base, CHURCH[1]], [2 * TW, 0, 0], [0, 6.5, 0])
  const slope = (y0: number, y1: number, a: number, b: number): Face => (u, t) => q((2 * u - 1) * (a + (b - a) * t), y0 + (y1 - y0) * t, -0.5 * t)
  const posts = (off: number) => [-TW + 0.1, TW - 0.1].map((u) => line([q(u + off, 6.4), q(u + off, 8.4)])).join('')
  return [
    fill(poly([q(TW, 0), q(TW + 6, 0, 1), q(TW + 6, 0, 3.4), q(TW, 0, 2.4)]), '#17341F', 0.4),
    ...boards(r, front, 2.5, LIT), fill(quad(front, 0, 1, 0, 0.5), url('cx-damp')), fill(quad(front, 0.8, 1, 0, 1), '#2A201E', 0.22),
    ...masonry(r, face([TOWER_X - TW, base, CHURCH[1]], [2 * TW, 0, 0], [0, 0.42, 0]), 2, 7),
    fill([2, 4].map((y) => poly([q(-0.36, y), q(0.36, y), q(0.36, y + 0.9), q(-0.36, y + 0.9)])).join(''), TRIM), fill(TOWER_WINDOWS.map(poly).join(''), '#22272D'),
    fill(poly([q(-TW, 7.7), q(TW, 7.7), q(TW, 8.4), q(-TW, 8.4)]), '#2A2220', 0.75), stroke(posts(0), '#5D4A3D', 4), stroke(posts(-0.04), '#C5A983'),
    stroke(line([q(-TW, 7), q(TW, 7)]), '#C5A983', 2), stroke(line([q(-TW, 8.06), q(TW, 8.06)]), '#4A382E', 4.4), stroke(line([q(-TW, 8.1), q(TW, 8.1)]), '#A98A66', 1.4),
    ...tiles(r, slope(6.7, 6.05, TW, TW + 0.55), 4, 11, TILE, s), ...tiles(r, slope(11.6, 8.3, 0.02, TW + 0.5), 13, 11, TILE, s),
    fill(poly([q(0.02, 11.6), q(TW + 0.5, 8.3, -0.5), q(0.5, 8.3, -0.5)]), '#3A1A18', 0.28),
    stroke(line([q(-TW - 0.5, 8.28, -0.5), q(TW + 0.5, 8.28, -0.5)]), '#D9C7A4', 2),
    stroke(line([q(0, 11.5), q(0, 13.2)]) + line([q(-0.42, 12.6), q(0.42, 12.6)]), '#2F2521', 2.6),
  ]
}

/** Coreto de oito lados, com lambrequim, telhado de zinco de junta em pé e embasamento de basalto. */
export const bandstand = ([x, z]: Pt, s: Season): Ink[] => {
  const r = rng(29)
  const w = (a: number, k: number, y: number): P3 => [x + Math.cos(a) * k, ground(x, z) + y, z + Math.sin(a) * k]
  const q = (...args: Parameters<typeof w>) => p3(w(...args))
  // Meia-volta: a da frente começa em pi, a de trás em 0. A entrada, com a escada, fica no lado virado para a igrejinha.
  const half = (n: number, k: number, y: number, from = Math.PI, to = from + Math.PI) => Array.from({ length: n }, (_, i) => q(from + (i / (n - 1)) * (to - from), k, y))
  const rails = (y: number) => line(half(10, 2.5, y, Math.PI, 5.1)) + line(half(4, 2.5, y, 5.89, 6.283))
  const [eave, top] = [half(5, 3.1, 3.3), q(0, 0, 4.9)]
  const tin = s === 3 ? ['#F2F6F7', '#DDE6EA', '#B9C6CE', '#97A5AE'] : ['#E6ECEC', '#CFD8DB', '#A7B2B9', '#87939C']
  const posts = Array.from({ length: 8 }, (_, i) => (i / 8) * 6.283 + 0.39)
  const column = (back: boolean, off = 0) => {
    const at = (a: number, y: number): Pt => [q(a, 2.5, y)[0] + off, q(a, 2.5, y)[1]]
    return posts.filter((a) => Math.sin(a) > 0 === back).map((a) => line([at(a, 0.7), at(a, 3.3)])).join('')
  }
  const railing = (y: number, from: number, to: number, n: number) => half(n, 2.5, 0.75, from, to).map((p, i) => line([p, half(n, 2.5, y, from, to)[i]])).join('')
  const brim: Run = (t) => {
    const i = Math.min(3, Math.floor(t * 4))
    return run(w(Math.PI * (1 + i / 4), 3.1, 3.3), w(Math.PI * (1 + (i + 1) / 4), 3.1, 3.3))(t * 4 - i)
  }
  const seams = [0, 1, 2, 3].flatMap((i) => [0.2, 0.4, 0.6, 0.8].map((k) => line([top, lerp(eave[i], eave[i + 1], k)]))).join('')
  return [
    fill(poly([...eave, ...half(5, 3.1, 3.3, 0)]), '#4A4E52'), stroke(posts.map((a) => line([q(a, 0.2, 3.3), q(a, 2.7, 3.3)])).join(''), '#7E8286', 1),
    stroke(column(true), '#7D7B7A', 2.6), stroke(railing(1.5, 0, Math.PI, 44), '#8E9090', 0.8), stroke(line(half(12, 2.5, 1.55, 0)), '#A9AAA6', 1.6),
    ...masonry(r, (u, t) => q(Math.PI * (1 + u), 2.7, t * 0.7), 3, 24),
    ...[4, 6].map((i) => fill(poly([...half(9, 2.7, 0).slice(i), ...half(9, 2.7, 0.7).slice(i).reverse()]), '#1B1A22', 0.18)),
    stroke(line(half(14, 2.76, 0.72)), '#6A5A4A', 3), stroke(line(half(14, 2.76, 0.75)), '#D8C4A2', 1.3),
    stroke(railing(1.55, Math.PI, 5.08, 28) + railing(1.55, 5.94, 6.24, 6), '#E9E3D4'), stroke(rails(1.05), '#CFC9BA', 1), stroke(rails(1.6), '#FFFAF0', 2),
    stroke(column(false), '#CFC8B8', 3.2), stroke(column(false, -0.5), '#FBF6EA', 1.7),
    ...[0, 1, 2, 3].map((i) => fill(poly([eave[i], eave[i + 1], top]), tin[i])), stroke(seams, '#5E6A72', 0.6, 0.6),
    stroke(eave.map((p) => line([top, p])).join(''), '#6F7B83', 1.4), stroke(line([top, eave[1]]) + line([top, eave[2]]), '#FFFFFF', 0.7, 0.8),
    ...lambrequin(r, brim, 40, 0.27, ['#B9BDBB', '#FAF6EA'], [1, 0]), stroke(line([0, 0.25, 0.5, 0.75, 1].map((t) => brim(t).p)), '#8C979D', 1.8),
    stroke(line([top, q(0, 0, 5.6)]), '#5C666D', 2), fill(disc(q(0, 0, 5.15), 2.6, 2.1), '#8E9AA1'), fill(disc(q(0, 0, 5.62), 1.7), '#C9D2D6'),
  ]
}

export const lampTop = ([x, z]: Pt) => g3(x, z, LAMP_H)
/** Lampião de ferro com globo leitoso. */
export const lamp = (p: Pt): Ink[] => {
  const [[x, y], [, y0], k] = [lampTop(p), g3(...p), px(p[1])]
  return [
    fill(disc([x, y0], k * 0.2, k * 0.05), '#14231B', 0.5), stroke(line([[x, y0], [x, y]]), '#23292B', k * 0.07),
    stroke(line([[x - k * 0.02, y0], [x - k * 0.02, y]]), '#6E7A7C', k * 0.018),
    fill(poly([[x - k * 0.1, y0], [x - k * 0.05, y0 - k * 0.4], [x + k * 0.05, y0 - k * 0.4], [x + k * 0.1, y0]]), '#23292B'),
    fill(disc([x, y - k * 0.12], k * 0.17), '#E9E6DA'), fill(disc([x - k * 0.05, y - k * 0.17], k * 0.08), '#FFFFFF', 0.9),
    stroke(line([[x - k * 0.12, y + k * 0.03], [x + k * 0.12, y + k * 0.03]]), '#23292B', k * 0.05),
  ]
}
