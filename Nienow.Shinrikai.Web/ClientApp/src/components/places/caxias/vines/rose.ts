import type { Pt } from '../../../battle/art'
import { at, Batch, dab, disc, fill, line, pick, puff, smooth, stroke, tint, type Ink, type Rng } from '../draw'
import { FROST, g3, px, type Season } from '../layout'

/** A roseira na ponta da fileira: adoece antes da videira e avisa o vinhateiro. Em flor na primavera e no verão. */
const LEAVES = [
  ['#25502A', '#3F7A36', '#6CA54A', '#A8CE6C'], ['#1C4224', '#2F6430', '#548A3E', '#8CB65A'], ['#4A3A1E', '#7A5A28', '#A87C34', '#C4502E'], ['', '', '', ''],
]
const PETALS = ['#5E0F1E', '#96182C', '#C52C3E', '#E4566A', '#F6A0A8']

/** Rosa de frente ou de três quartos: pétalas de fora abertas e as de dentro enroladas, do escuro ao sol. */
const rose = (r: Rng, [x, y]: Pt, z: number, tilt: number): Ink[] => {
  const petal = (a: number, d: number, k: number) => puff(r, x + Math.cos(a) * d * z, y + Math.sin(a) * d * z * tilt, z * k, z * k * 0.86 * tilt, 6, 0.16)
  const ring = (n: number, d: number, k: number, from: number, inks: [string, string]) => {
    const petals = new Batch()
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * 6.283
      petals.add(Math.cos(a) * 0.8 + Math.sin(a) < 0.1 ? inks[1] : inks[0], petal(a, d, k))
    }
    return petals.fills()
  }
  const curl = (d: number, a: number) => `M${at([x + Math.cos(a) * d * z, y + Math.sin(a) * d * z * tilt])}a${at([d * z, d * z * tilt])} 0 0 1 ${at([(Math.cos(a + 2.2) - Math.cos(a)) * d * z, (Math.sin(a + 2.2) - Math.sin(a)) * d * z * tilt])}`
  return [
    fill(disc([x + z * 0.14, y + z * 0.18], z * 1.12, z * 1.05 * tilt), '#1C1218', 0.45), ...ring(5, 0.62, 0.62, 0.3, [PETALS[1], PETALS[3]]),
    fill(disc([x, y], z * 0.66, z * 0.6 * tilt), PETALS[0], 0.6),
    ...ring(5, 0.36, 0.42, 1, [PETALS[2], PETALS[4]]), fill(disc([x + z * 0.03, y + z * 0.02], z * 0.36, z * 0.34 * tilt), PETALS[1]),
    stroke(curl(0.3, 0.4) + curl(0.2, 2.6) + curl(0.11, 4.6), PETALS[0], z * 0.08), stroke(curl(0.28, 3.3) + curl(0.52, 3.6) + curl(0.8, 3.5), '#FBC9CC', z * 0.06, 0.85),
  ]
}
export const roseBush = (r: Rng, x: number, z: number, tall: number, s: Season): Ink[] => {
  const [k, base] = [px(z), g3(x, z)]
  const h = tall * k * (s === 3 ? 0.68 : 1)
  const canes = Array.from({ length: 8 }, (_, i) => {
    const [u, reach] = [(i - 3.5) / 3.5, r(0.72, 1)]
    const pts: Pt[] = [0, 0.3, 0.62, 1].map((t) => [
      base[0] + (u * h * 0.42 * t ** 1.5 + r(-0.02, 0.02) * h), base[1] - h * reach * (1.25 * t - 0.25 * t * t) * (1 - 0.24 * u * u),
    ])
    return { pts, tip: pts[3] }
  })
  const thorns = canes.flatMap(({ pts }) => pts.slice(0, 3).flatMap(([a, b], i) => [0.25, 0.6].map((t) => {
    const [c, d] = [a + (pts[i + 1][0] - a) * t, b + (pts[i + 1][1] - b) * t]
    return `M${at([c, d])}l${at([(t > 0.4 ? 1 : -1) * h * 0.03, -h * 0.012])}`
  }))).join('')
  const wood = [
    fill(disc([base[0] + h * 0.24, base[1]], h * 0.5, h * 0.07), '#14301C', 0.4), fill(puff(r, ...base, h * 0.24, h * 0.045, 10, 0.3), '#6B4B31', 0.8),
    stroke(canes.map(({ pts }) => smooth(pts)).join(''), '#3C2A1E', h * 0.024),
    stroke(canes.map(({ pts }) => smooth(pts.map(([a, b]) => [a - h * 0.006, b]))).join(''), s === 3 ? '#8A6A4E' : '#6E8A44', h * 0.011),
    stroke(thorns, s === 3 ? '#9A6A4E' : '#8A5A3E', h * 0.009),
  ]
  const hips = (n: number) => canes.slice(0, n).flatMap(({ tip: [a, b] }) => [
    fill(disc([a, b], h * 0.018, h * 0.023), '#A8301E'), fill(disc([a - h * 0.006, b - h * 0.007], h * 0.006), '#F0A070'),
    stroke(line([[a - h * 0.01, b - h * 0.028], [a, b - h * 0.036], [a + h * 0.01, b - h * 0.028]]), '#4E3A22', h * 0.01),
  ])
  if (s === 3) return [
    ...wood, ...hips(5),
    stroke(canes.flatMap(({ pts: [, , a, b] }) => [0, 0.08, 0.16, 0.24, 0.32].map((t) => `M${at([b[0] + (a[0] - b[0]) * t - h * 0.008, b[1] + (a[1] - b[1]) * t])}h.1`)).join(''), FROST[0], h * 0.014, 0.9),
  ]
  const leaves = new Batch()
  LEAVES[s].forEach((ink) => leaves.add(ink, ''))
  // Folha composta: cinco folíolos numa haste curta.
  for (let i = 0; i < [190, 190, 54][s]; i++) {
    const { pts } = pick(r, canes)
    const t = r(0.3, 1) * 3
    const [a, b] = [pts[Math.min(2, Math.floor(t))], pts[Math.min(3, Math.floor(t) + 1)]]
    const [u, v] = [a[0] + (b[0] - a[0]) * (t % 1) + r(-0.15, 0.15) * h, a[1] + (b[1] - a[1]) * (t % 1) + r(-0.08, 0.1) * h]
    const lit = 0.5 - ((u - base[0]) / h) * 0.7 + ((base[1] - v) / h - 0.5) * 0.6 + r(-0.25, 0.25)
    const [ink, g, q] = [LEAVES[s][Math.max(0, Math.min(3, Math.floor(lit * 4)))], r(-0.7, 3.8), h * 0.042]
    const [c, e] = [Math.cos(g), Math.sin(g)]
    for (const [d, w] of [[1.5, 0], [0.9, 0.7], [0.9, -0.7], [0.1, 0.7], [0.1, -0.7]]) leaves.add(ink, dab(u + (c * d - e * w) * q, v + (e * d + c * w) * q, q * 1.35, q * 0.72, g + w * 0.9))
  }
  const heads = canes.flatMap(({ tip: [a, b], pts }, i): [Pt, number, number][] => [
    [[a, b], h * 0.066, 0.92], ...(i % 2 && tall > 0.9 ? [[[pts[2][0] + r(-0.12, 0.12) * h, pts[2][1] + h * 0.02], h * 0.06, 0.8] as [Pt, number, number]] : []),
  ])
  const buds = canes.filter((_, i) => i % 3 === 0).flatMap(({ tip: [a, b] }) => [
    stroke(`M${at([a + h * 0.02, b + h * 0.14])}q${at([h * 0.07, -h * 0.05])} ${at([h * 0.08, -h * 0.15])}`, '#5C8A3C', h * 0.012),
    fill(dab(a + h * 0.1, b - h * 0.03, h * 0.075, h * 0.034, -1.5), PETALS[2]), fill(dab(a + h * 0.1, b - h * 0.008, h * 0.04, h * 0.03, -1.5), '#5C8A3C'),
  ])
  const litter = fill(Array.from({ length: 16 }, () => dab(base[0] + r(-0.42, 0.5) * h, base[1] + r(-0.03, 0.06) * h, h * 0.045, h * 0.016, r(-0.4, 0.4))).join(''), tint(PETALS[3], '#FFFFFF', 0.15), 0.9)
  return [
    ...wood, ...leaves.fills(),
    ...(s === 2 ? [...hips(6), ...rose(r, [canes[2].tip[0], canes[2].tip[1] - h * 0.02], h * 0.075, 0.9)] : [litter, ...buds, ...heads.flatMap(([p, q, tilt]) => rose(r, p, q * r(0.9, 1.1), tilt))]),
  ]
}
