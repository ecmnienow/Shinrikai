import type { Pt } from '../../../battle/art'
import { at, dab, disc, fill, stroke, tint, type Ink, type Rng } from '../draw'

/** Os cachos: bagas em volta de um cone com ombros, cada uma com a pruína do lado do sol e o reflexo na sombra. */
type Berry = { p: Pt; b: number; lit: number; kind: string }
// Degradês das bagas, da sombra ao sol, e a verde e a passa: brilho, pruína, corpo e beira.
export const BERRIES: Record<string, string[]> = {
  b0: ['#4A3F78', '#33265C', '#1B1036', '#2A1D4A'], b1: ['#7C70B4', '#51408C', '#28174C', '#3A2A66'], b2: ['#A79FD8', '#6C5AAE', '#351F66', '#4E3C86'],
  b3: ['#D2CCF2', '#8D7DCB', '#472C82', '#6552A4'], green: ['#EEF4BE', '#A9C25C', '#5C7A30', '#86A04A'], dry: ['#8E6A86', '#553050', '#2A1428', '#472C44'],
}
const berry = (url: (n: string) => string, { p, b, kind }: Berry) => fill(disc(p, b), url(`cx-vines-${kind}`))
const glint = (berries: Berry[]) => [
  fill(berries.map(({ p: [x, y], b, lit }) => (lit > 0.3 ? dab(x - b * 0.34, y - b * 0.42, b * 0.62, b * 0.2, -0.7) : '')).join(''), '#F6F4FF', 0.62),
  // Onde a pruína foi esfregada, a casca aparece escura e lisa.
  fill(berries.map(({ p: [x, y], b, lit }, i) => (i % 4 === 1 && lit > 0.35 ? dab(x + b * 0.12, y + b * 0.2, b * 1.1, b * 0.36, 0.5) : '')).join(''), '#2A1652', 0.4),
]
const level = (lit: number) => `b${Math.max(0, Math.min(3, Math.floor(lit * 4)))}`

export const bunch = (r: Rng, [x, y]: Pt, z: number, url: (n: string) => string, { shade = 0, lean = 0 } = {}): Ink[] => {
  const [tall, all] = [z * r(2.35, 2.7), [] as (Berry & { depth: number })[]]
  for (let row = 0; row < 11; row++) {
    const t = row / 10
    const reach = z * (0.2 + 0.78 * Math.sin(Math.min(1, t * 3.4 + 0.42) * 1.57) * (1 - t) ** 0.62)
    const n = Math.max(1, Math.round((reach / z) * 8.5))
    for (let i = 0; i < n; i++) {
      const g = ((i + (row % 2) * 0.5 + r(-0.2, 0.2)) / n) * 6.283
      const [u, depth] = [Math.sin(g), Math.cos(g)]
      const odd = r()
      const lit = 0.66 - u * 0.42 - t * 0.12 - shade + r(-0.1, 0.1)
      all.push({
        p: [x + u * reach + lean * t * z + r(-0.04, 0.04) * z, y + t * tall + z * 0.2 + depth * z * 0.06], b: z * r(0.19, 0.25) * (odd > 0.94 ? 0.7 : 1), depth, lit,
        kind: shade < 0.3 && odd > 0.965 ? 'green' : shade < 0.3 && odd > 0.93 ? 'dry' : level(lit),
      })
    }
  }
  const front = all.filter((v) => v.depth > 0.02).sort((a, b) => a.depth - b.depth)
  const stem = `M${at([x + z * 0.05, y - z * 0.75])}Q${at([x - z * 0.06, y - z * 0.2])} ${at([x, y + z * 0.5])}M${at([x, y + z * 0.12])}l${at([-z * 0.62, z * 0.2])}M${at([x, y + z * 0.16])}l${at([z * 0.6, z * 0.2])}`
  return [
    stroke(stem, '#4E5A24', z * 0.13), stroke(stem, '#A3AE58', z * 0.055),
    fill(all.map(({ p, b }) => disc([p[0] + z * 0.05, p[1] + z * 0.04], b * 1.12)).join(''), tint('#170B2A', '#0E1A18', shade)), ...front.map((v) => berry(url, v)),
    ...glint(front),
  ]
}
/** Uvas soltas num monte (cesto e caixas): shape leva dois sorteios ao ponto e à luz dele. */
export const heap = (r: Rng, count: number, b: number, shape: (u: number, v: number) => { p: Pt; lit: number }, url: (n: string) => string): Ink[] => {
  const berries = Array.from({ length: count }, (): Berry => {
    const { p, lit } = shape(r(), r())
    const odd = r()
    return { p, b: b * r(0.85, 1.12), lit, kind: odd > 0.97 ? 'green' : level(lit + r(-0.14, 0.14)) }
  }).sort((a, c) => a.p[1] - c.p[1])
  return [...berries.map((v) => berry(url, v)), ...glint(berries)]
}
