import type { Pt } from '../../../battle/art'
import { CHURCH_WINDOWS, churchAt, OCULUS, TOWER_WINDOWS, towerPoint } from '../built'
import { Batch, disc, fill, lerp, line, poly, rng, stroke, type Ink, type Rng } from '../draw'
import { CHURCH, FROST, g3, ground, p3, px, TOWER_X, type P3, type Season } from '../layout'
import { box, spot } from './solid'
import { lambrequin, pot, run } from './trim'

/** Acabamento da igrejinha e do campanário: lambrequim, porta de tábua com ferragem, degraus de basalto, peitoril e veneziana. */
const PAINT: [string, string] = ['#A8977C', '#EFE4CB']
const K = px(CHURCH[1])
const q = (u: number, y: number, v = 0) => p3(churchAt(u, y, v))
const rect = (u0: number, u1: number, y0: number, y1: number) => poly([q(u0, y0), q(u1, y0), q(u1, y1), q(u0, y1)])
const seg = (...pts: [number, number][]) => line(pts.map(([u, y]) => q(u, y)))
/** Capim que cresce no pé da parede e assenta a pedra no chão. */
export const weeds = (r: Rng, foot: (t: number) => Pt, n: number, k: number, s: Season): Ink[] => {
  const blades = new Batch()
  const inks = [['#5E963A', '#8CBB46', '#C3DC64'], ['#4D7F31', '#7CA63C', '#B3CB58'], ['#7C7A34', '#A89E46', '#D8C264'], ['#8C9068', '#C2C6A8', '#EEF3F2']][s]
  for (let i = 0; i < n; i++) {
    const [x, y] = foot(r())
    blades.add(
      inks[Math.floor(r(3))],
      `M${x.toFixed(1)} ${(y + 1).toFixed(1)}q${r(-0.6, 0.6).toFixed(1)} ${(-k * r(0.05, 0.1)).toFixed(1)} ${r(-1.8, 1.8).toFixed(1)} ${(-k * r(0.09, 0.24)).toFixed(1)}`
    )
  }
  return blades.strokes(0.9, 0.9)
}

/** Porta de duas folhas: tábuas, travessas, dobradiças de tira com cravos e argolas; o arco faz sombra no alto e à esquerda. */
const door = (r: Rng): Ink[] => {
  const top = (u: number) => 1.95 + Math.sqrt(Math.max(0, 0.6 - u * u)) * 0.98
  const [plank, nails] = [new Batch(), new Batch()]
  let seams = ''
  for (let i = -5; i < 5; i++) {
    const [a, b] = [i * 0.152, (i + 1) * 0.152]
    plank.add(['#5F4130', '#54392B', '#6C4C38'][Math.floor(r(3))], poly([q(a, 0.34), q(a, top(a)), q((a + b) / 2, top((a + b) / 2)), q(b, top(b)), q(b, 0.34)]))
    seams += seg([a, 0.34], [a, top(a)])
  }
  const strap = (side: number, y: number) => `${seg([side * 0.76, y], [side * 0.26, y])}${seg([side * 0.32, y + 0.05], [side * 0.22, y], [side * 0.32, y - 0.05])}`
  for (const side of [-1, 1]) for (const y of [0.75, 1.95]) for (const u of [0.68, 0.54, 0.4]) nails.add('#8C8A86', disc(q(side * u, y + 0.012), 0.55))
  const inner = Array.from({ length: 13 }, (_, i): [number, number] => [-0.78 + i * 0.13, top(-0.78 + i * 0.13)])
  return [
    ...plank.fills(), stroke(seams, '#241610', 0.7, 0.7),
    fill(rect(-0.7, -0.05, 1.18, 1.32) + rect(0.05, 0.7, 1.18, 1.32) + rect(-0.7, -0.05, 0.4, 0.52) + rect(0.05, 0.7, 0.4, 0.52), '#7A5740'),
    stroke(seg([-0.7, 1.32], [-0.05, 1.32]) + seg([0.05, 1.32], [0.7, 1.32]) + seg([-0.7, 0.52], [-0.05, 0.52]) + seg([0.05, 0.52], [0.7, 0.52]), '#B08A66', 0.7),
    stroke(seg([-0.7, 1.17], [-0.05, 1.17]) + seg([0.05, 1.17], [0.7, 1.17]), '#1E120D', 0.8, 0.7),
    stroke([-1, 1].map((side) => strap(side, 0.75) + strap(side, 1.95)).join(''), '#1D1A1B', 1.5), ...nails.fills(),
    fill(poly([...inner, ...inner.map(([u, y]): [number, number] => [u, y - 0.17]).reverse()].map(([u, y]) => q(u, y))) + rect(-0.78, -0.69, 0.34, 2), '#120B09', 0.5),
    stroke(seg([0, 0.34], [0, top(0)]), '#150D0A', 1.5), stroke(seg([-0.03, 0.34], [-0.03, top(0) - 0.15]), '#8A6448', 0.7),
    stroke(disc(q(-0.13, 1.06), 1.5) + disc(q(0.13, 1.06), 1.5), '#D9B25E', 0.8), fill(disc(q(-0.13, 1.13), 0.8) + disc(q(0.13, 1.13), 0.8), '#F3D58C'),
    // Guarnição do arco: as emendas, o fecho e a sombra na parede.
    stroke(
      [0.14, 0.33, 0.67, 0.86].map((k) => Math.PI * k).map((a) => seg([Math.cos(a) * 0.79, 1.98 + Math.sin(a) * 0.76], [Math.cos(a) * 0.95, 2 + Math.sin(a) * 0.95])).join(''),
      '#8E7D60', 0.7
    ),
    fill(poly([q(-0.09, 2.7), q(0.09, 2.7), q(0.13, 3.02), q(-0.13, 3.02)]), '#F4E9CE'), stroke(seg([0.13, 3.02], [0.09, 2.7]), '#8E7D60', 0.8),
    stroke(seg([0.98, 0.34], [0.98, 2.05]), '#1B1312', 1.2, 0.35),
  ]
}

const WINDOW_GLASS = [['#C98F52', '#4E7C96', '#5E8E74', '#A85A58'], ['#5E8E74', '#A85A58', '#C98F52', '#4E7C96']]
/** Janelas da nave: vidro de cor, moldura com frontão, peitoril e a sombra dela na parede. */
const naveWindows = (s: Season): Ink[] => CHURCH_WINDOWS.flatMap(([a, b, c, d], k) => {
  const u = [-2.3, 2.3][k]
  const cell = (i: number, j: number) => poly([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, t]) => lerp(lerp(a, b, p / 2), lerp(d, c, p / 2), t / 2)))
  return [
    ...[0, 1, 2, 3].map((n) => fill(cell(n % 2, Math.floor(n / 2)), WINDOW_GLASS[k][n], s === 3 ? 0.3 : 0.42)),
    fill(poly([lerp(a, b, 0.08), lerp(a, b, 0.3), lerp(d, c, 0.86), lerp(d, c, 0.62)]), '#E4F0F4', 0.2),
    fill(rect(u - 0.34, u + 0.34, 2.5, 2.6) + rect(u - 0.34, u - 0.29, 1.4, 2.6), '#120E12', 0.5),
    stroke(seg([u, 1.4], [u, 2.6]) + seg([u - 0.34, 2], [u + 0.34, 2]), '#EFE4CB', 1.1),
    fill(rect(u - 0.56, u + 0.56, 1.2, 1.3), '#F2E8D0'), fill(rect(u - 0.5, u + 0.58, 1.1, 1.2) + rect(u + 0.45, u + 0.52, 1.2, 2.7), '#1B1312', 0.36),
    fill(poly([q(u - 0.56, 2.72), q(u, 2.98), q(u + 0.56, 2.72)]), '#E2D5B6'), fill(poly([q(u - 0.32, 2.76), q(u, 2.91), q(u + 0.32, 2.76)]), '#A08F70'),
    stroke(seg([u - 0.58, 2.72], [u, 3], [u + 0.58, 2.72]), '#FBF3DE', 1.1), stroke(seg([u - 0.54, 2.68], [u + 0.54, 2.68]), '#1B1312', 0.9, 0.5),
  ]
})

const oculus = (): Ink[] => {
  const petals = Array.from({ length: 8 }, (_, i) => (i / 8) * 6.283)
  return [
    fill(petals.map((a, i) => (i % 2 ? disc([OCULUS[0] + Math.cos(a) * 5.4, OCULUS[1] + Math.sin(a) * 5.4], 2) : '')).join(''), '#C98F52', 0.6),
    fill(petals.map((a, i) => (i % 2 ? '' : disc([OCULUS[0] + Math.cos(a) * 5.4, OCULUS[1] + Math.sin(a) * 5.4], 1.8))).join(''), '#4E7C96', 0.7),
    stroke(petals.map((a) => line([OCULUS, [OCULUS[0] + Math.cos(a) * 8.4, OCULUS[1] + Math.sin(a) * 8.4]])).join(''), '#EFE4CB', 0.7),
    fill(disc(OCULUS, 1.7), '#EFE4CB'),
    stroke(`M${OCULUS[0] - 9} ${OCULUS[1] + 6.4}A11 11 0 0 1 ${OCULUS[0] + 6.4} ${OCULUS[1] - 9}`, '#FFF9E6', 1.1),
    stroke(`M${OCULUS[0] + 10.4} ${OCULUS[1] - 4}A11.200 11.200 0 0 1 ${OCULUS[0] - 5} ${OCULUS[1] + 10.4}`, '#1B1312', 1.1, 0.5),
  ]
}

export const churchDetails = (s: Season): Ink[] => {
  const r = rng(171)
  const o = spot(...CHURCH)
  const rake = (a: P3, b: P3, wall: [number, number]) => lambrequin(r, run(a, b), 25, 0.36, PAINT, wall)
  const stone: [string, string] = s === 3 ? ['#6E7478', '#D3DADA'] : ['#5F5A58', '#C2B9AC']
  return [
    // Escorrido da chuva abaixo dos peitoris e as cantoneiras.
    fill([-2.75, -2.3, -1.95, 1.9, 2.35, 2.7].map((u, i) => poly([q(u, 1.18), q(u + 0.13, 1.18), q(u + 0.09, 0.62 - (i % 3) * 0.1), q(u + 0.03, 0.56)])).join(''), '#2C211E', 0.24),
    stroke(seg([-3.63, 0.34], [-3.63, 3.25]) + seg([3.6, 0.34], [3.6, 3.25]), '#6A5648', 3),
    stroke(seg([-3.66, 0.34], [-3.66, 3.25]) + seg([3.57, 0.34], [3.57, 3.25]), '#D2BB96', 1.1),
    ...naveWindows(s), ...oculus(), ...door(r), ...rake(churchAt(-4.12, 2.86, -0.42), churchAt(-0.06, 6.52, -0.42), [0.12, 1]),
    ...rake(churchAt(0.06, 6.52, -0.42), churchAt(4.12, 2.86, -0.42), [0, 0.88]),
    fill(poly([q(-0.24, 6.42, -0.45), q(0, 6.7, -0.45), q(0.24, 6.42, -0.45), q(0, 6, -0.45)]), '#EFE4CB'), fill(disc(q(0, 6.36, -0.45), 1.6), '#5A4636'),
    stroke(seg([-0.03, 6.7], [-0.03, 8]) + seg([-0.42, 7.58], [0.42, 7.58]), '#8E7560', 0.9),
    fill([[0, 8.03], [-0.45, 7.55], [0.45, 7.55]].map(([u, y]) => disc(q(u, y), 1.7)).join(''), '#3B2A22'),
    // Degraus de basalto na porta.
    fill(poly([o.at(-1.5, 0, 0.2), o.at(1.5, 0, 0.2), o.at(2.3, 0, 0.9), o.at(1.6, 0, 1.45), o.at(-1.5, 0, 1.4)]), '#1B2A1C', 0.42),
    ...box(o, [-1.46, 1.46, 0, 0.12, 0, 1.3], stone, 1.2), ...box(o, [-1.26, 1.26, 0.12, 0.24, 0, 0.88], stone, 1.2),
    ...box(o, [-1.06, 1.06, 0.24, 0.35, 0, 0.46], stone, 1.2),
    stroke(
      [[-0.5, 0, 1.3], [0.62, 0, 1.3], [0.1, 0.12, 0.88], [-0.75, 0.12, 0.88], [0.4, 0.24, 0.46]].map(([u, y, v]) => line([o.at(u, y + 0.01, v), o.at(u, y + 0.11, v)])).join(''),
      '#2E2A2B', 0.8, 0.7
    ),
    ...weeds(r, (t) => q(-3.7 + t * 2.2, 0), 40, K, s), ...weeds(r, (t) => q(1.5 + t * 2.2, 0), 40, K, s), ...weeds(r, (t) => o.at(-1.5 + t * 3, 0, 1.3), 22, K * 0.6, s),
    ...pot(r, o.at(-1.72, 0, 0.5), K * 1.12, s), ...pot(r, o.at(1.74, 0, 0.5), K * 1.12, s),
    ...(s === 3 ? [stroke(line([o.at(-1.15, 0.125, 1.2), o.at(-0.4, 0.125, 1.2)]) + line([o.at(0.5, 0.245, 0.8), o.at(1.2, 0.245, 0.8)]), FROST[0], 1.2, 0.8)] : []),
  ]
}

export const towerDetails = (s: Season): Ink[] => {
  const r = rng(181)
  const [t, y0] = [towerPoint, ground(TOWER_X, CHURCH[1])]
  const eave = (y: number, w: number): [P3, P3] => [[TOWER_X - w, y0 + y, CHURCH[1] - 0.5], [TOWER_X + w, y0 + y, CHURCH[1] - 0.5]]
  const slats = TOWER_WINDOWS.flatMap(([a, b, c, d]) => Array.from({ length: 7 }, (_, i) => [lerp(a, d, (i + 0.5) / 7), lerp(b, c, (i + 0.5) / 7)]))
  const rail = Array.from({ length: 11 }, (_, i) => -1.08 + i * 0.216)
  return [
    stroke(line([t(-1.19, 0.42), t(-1.19, 6)]) + line([t(1.19, 0.42), t(1.19, 6)]), '#6A5648', 3),
    stroke(line([t(-1.22, 0.42), t(-1.22, 6)]) + line([t(1.16, 0.42), t(1.16, 6)]), '#D2BB96', 1.1),
    fill(
      [
        2, 4,
      ].map((y) => poly([t(-0.44, y - 0.2), t(0.5, y - 0.2), t(0.46, y - 0.02), t(-0.4, y - 0.02)]) + poly([t(0.36, y), t(0.43, y), t(0.43, y + 0.9), t(0.36, y + 0.9)])).join(''),
      '#1B1312', 0.36
    ),
    stroke(slats.map(([a, b]) => line([[a[0], a[1] + 1], [b[0], b[1] + 1]])).join(''), '#0E1012', 1),
    stroke(slats.map(([a, b]) => line([a, b])).join(''), '#A79C86', 1.1),
    fill(
      [
        2, 4,
      ].map((y) => poly([t(-0.46, y - 0.07), t(0.46, y - 0.07), t(0.46, y + 0.02), t(-0.46, y + 0.02)]) + poly([t(-0.46, y + 0.9), t(0, y + 1.12), t(0.46, y + 0.9)])).join(''),
      '#F2E8D0'
    ),
    fill([-0.9, -0.3, 0.42, 0.8].map((u, i) => poly([t(u, 6), t(u + 0.12, 6), t(u + 0.07, 4.9 - (i % 2) * 0.7), t(u + 0.03, 4.8)])).join(''), '#2C211E', 0.25),
    fill(poly([t(-1.25, 5.55), t(1.25, 5.55), t(1.25, 6.1), t(-1.25, 6.1)]), '#1B1312', 0.4),
    ...lambrequin(r, run(...eave(6.03, 1.78)), 17, 0.3, PAINT, [0.14, 0.82]),
    // Guarda-corpo da sineira e a corda do sino, que desce pelo assoalho.
    stroke(line([t(0.3, 8), t(0.33, 7.3), t(0.27, 6.72)]), '#D9C6A0', 1.1), stroke(rail.map((u) => line([t(u, 6.76), t(u, 7)])).join(''), '#D2BB96', 1.2),
    stroke(line([t(-1.22, 6.72), t(1.22, 6.72)]), '#6A5648', 1.6),
    fill([-1, 1].map((k) => poly([t(k * 1.1, 7.35), t(k * 1.1, 7.75), t(k * 0.72, 7.75)])).join(''), '#6A5648'),
    fill([-0.34, 0.34].map((u) => poly([t(u - 0.05, 7.95), t(u + 0.05, 7.95), t(u + 0.05, 8.17), t(u - 0.05, 8.17)])).join(''), '#26282B'),
    ...lambrequin(r, run(...eave(8.27, 1.72)), 17, 0.3, PAINT, [1, 0]),
    stroke(line([t(-0.03, 11.6), t(-0.03, 13.2)]) + line([t(-0.42, 12.63), t(0.42, 12.63)]), '#8A7868', 0.9),
    fill(disc(t(0, 11.62), 2.6) + disc(t(0, 13.22), 1.6), '#3B3230'),
    ...weeds(r, (k) => g3(TOWER_X - 1.3 + k * 2.6, CHURCH[1]), 34, K, s),
  ]
}
