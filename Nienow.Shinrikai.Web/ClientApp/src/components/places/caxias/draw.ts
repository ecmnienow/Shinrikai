import type { Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'

/** Traço das partes de Caxias: caminhos em listas, com um sorteio próprio por parte, que sai sempre igual. */
export type Rng = (a?: number, b?: number) => number
export const rng = (seed: number): Rng => {
  let s = seed
  return (a = 1, b) => {
    s = (s * 16807) % 2147483647
    const u = s / 2147483647
    return b == null ? u * a : a + u * (b - a)
  }
}
export const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.floor(r(list.length))]

export type Ink = { d: string; fill: string; opacity?: number; stroke?: string; strokeWidth?: number }
export const fill = (d: string, color: string, opacity?: number): Ink => ({ d, fill: color, opacity })
export const stroke = (d: string, color: string, width = 1, opacity?: number): Ink => ({ d, fill: 'none', stroke: color, strokeWidth: Math.round(width * 100) / 100, opacity })

/** Junta os caminhos da mesma cor num só, na ordem em que as cores aparecem. */
export class Batch {
  private readonly paths = new Map<string, string>()
  add(color: string, d: string) {
    this.paths.set(color, (this.paths.get(color) ?? '') + d)
  }
  fills = (opacity?: number) => [...this.paths].map(([color, d]) => fill(d, color, opacity))
  strokes = (width: number, opacity?: number) => [...this.paths].map(([color, d]) => stroke(d, color, width, opacity))
}

const n = (v: number) => String(Math.round(v * 10) / 10)
export const at = ([x, y]: Pt) => `${n(x)} ${n(y)}`
// Passos relativos: numa cena de milhares de peças, poupam metade do texto.
export const line = (pts: Pt[]) => `M${at(pts[0])}l${pts.slice(1).map(([x, y], i) => at([x - pts[i][0], y - pts[i][1]])).join(' ')}`
export const poly = (pts: Pt[]) => `${line(pts)}Z`
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const tint = (a: string, b: string, t: number) => mix(a, b, Math.max(0, Math.min(1, t)))
/** Curva suave pelos pontos (Catmull-Rom). */
export const smooth = (p: Pt[], close = false) => {
  const q = (i: number) => (close ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))])
  const segs = Array.from({ length: p.length - (close ? 0 : 1) }, (_, i) => {
    const [z, a, b, c] = [q(i - 1), q(i), q(i + 1), q(i + 2)]
    return `C${at([a[0] + (b[0] - z[0]) / 6, a[1] + (b[1] - z[1]) / 6])} ${at([b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6])} ${at(b)}`
  })
  return `M${at(p[0])}${segs.join('')}${close ? 'Z' : ''}`
}
export const disc = ([x, y]: Pt, rx: number, ry = rx) => `M${at([x - rx, y])}a${at([rx, ry])} 0 1 0 ${n(2 * rx)} 0a${at([rx, ry])} 0 1 0 ${n(-2 * rx)} 0Z`
/** Folhinha de duas curvas, no ângulo a. */
export const dab = (x: number, y: number, l: number, w: number, a: number) => {
  const [ex, ey] = [Math.cos(a) * l, Math.sin(a) * l]
  const [kx, ky] = [(-ey / l) * w, (ex / l) * w]
  return `M${at([x - ex / 2, y - ey / 2])}q${at([ex / 2 + kx, ey / 2 + ky])} ${at([ex, ey])}q${at([-ex / 2 - kx, -ey / 2 - ky])} ${at([-ex, -ey])}Z`
}
/** Massa de contorno em festões. */
export const puff = (r: Rng, x: number, y: number, rx: number, ry: number, count = 11, jag = 0.16) => {
  const a0 = r(6.28)
  const on = (a: number, k: number): Pt => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
  let from = on(a0, 0.94)
  return `M${at(from)}${Array.from({ length: count }, (_, i) => {
    const b = a0 + ((i + 1) / count) * 6.283
    const [bulge, to] = [on(a0 + ((i + 0.5) / count) * 6.283, (1 - jag * r()) * (1.12 + r(0.16))), on(b, 0.94)]
    const d = `q${at([bulge[0] - from[0], bulge[1] - from[1]])} ${at([to[0] - from[0], to[1] - from[1]])}`
    from = to
    return d
  }).join('')}Z`
}
