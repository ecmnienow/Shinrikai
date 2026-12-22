import { noise, pt, samples, type Pt } from '../../battle/art'
import { poly, seg } from '../fluelen/draw'
import { GATE, p3 } from './layout'

/** Desenho em metros do portão e dos vizinhos dele: a origem é o eixo do Rōmon no piso do terraço, no plano da fachada. */
export type Face = (x: number, y: number) => Pt
export const R = (x: number, y: number, z = GATE.z): Pt => p3([GATE.x + x, GATE.y + y, z])
export const boxOn = (f: Face, x0: number, x1: number, y0: number, y1: number) => poly([f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)])
export const box = (x0: number, x1: number, y0: number, y1: number) => boxOn(R, x0, x1, y0, y1)
export const line = (x0: number, y0: number, x1: number, y1: number) => seg(R(x0, y0), R(x1, y1))
export const many = <T,>(list: T[], draw: (item: T, k: number) => string) => list.map(draw).join('')
export const range = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, k) => from + k * step)
export const both = (xs: number[]) => xs.flatMap((x) => [-x, x])
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const trace = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
/** Peça de ornamento com origem em (x, y), na escala k e espelhada quando flip é -1. */
export const local = (x: number, y: number, k = 1, flip = 1, z = GATE.z): Face => (u, v) => R(x + u * k * flip, y + v * k, z)
export const draw = (f: Face, ...cmds: (string | Pt)[]) => cmds.map((c) => (typeof c === 'string' ? c : pt(f(c[0], c[1])))).join(' ')
export const lower = (pts: Pt[], dy: number) => pts.map(([x, y]): Pt => [x, y + dy])
/** Faixa entre a polilinha descida de a px e descida de b px. */
export const strip = (pts: Pt[], a: number, b: number) => poly([...lower(pts, a), ...lower(pts, b).reverse()])
/** Neve pousada numa borda: base assentada e topo fofo, com h px de altura média. */
export const drift = (pts: Pt[], h: number, seed: number) => poly([
  ...pts.map(([x, y], i): Pt => [x, y + 0.5 + noise(seed + i) * 0.9]),
  ...pts.map(([x, y], i): Pt => [x, y - h * (0.7 + 0.5 * noise(seed + i + 40))]).reverse(),
])
export const along = (a: Pt, b: Pt, n: number) => samples(n).map((t): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)])
/** Florão de n pétalas (crisântemo dos metais), de raio r px. */
export const flower = ([x, y]: Pt, r: number, n = 8) => poly(samples(n * 2).slice(0, -1).map((t, i): Pt => {
  const k = i % 2 ? r * 0.74 : r
  return [x + k * Math.cos(t * 2 * Math.PI), y + k * Math.sin(t * 2 * Math.PI)]
}))

// Pilares do térreo e do andar de cima, em metros a partir do eixo.
export const POSTS = both([4.6, 1.75])
export const UPPER = both([4.15, 1.55])
// Vãos dos lados, onde sentam os zuijin.
export const ALCOVE = 3.18
// Sombra de tudo o que o portão projeta sobre si.
export const SHADOW = '#2A1420'
