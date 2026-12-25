import type { Pt } from '../../battle/art'
import type { V3 } from '../body/kin'
import { lift } from './space'

/** Pontos igualmente espaçados numa curva suave pelos nós (na tela, com profundidade), já no espaço 3D: n trechos. */
export function sampled(nodes: V3[], n: number): V3[] {
  const dense: V3[] = []
  for (let i = 0; i < nodes.length - 1; i++) {
    const [a, b, c, e] = [nodes[Math.max(0, i - 1)], nodes[i], nodes[i + 1], nodes[Math.min(nodes.length - 1, i + 2)]]
    for (let k = 0; k < 16; k++) {
      const u = k / 16
      const at = (j: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u * u * u)
      dense.push([at(0), at(1), at(2)])
    }
  }
  dense.push(nodes[nodes.length - 1])
  const far = [0]
  for (let i = 1; i < dense.length; i++) far.push(far[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
  let i = 0
  return Array.from({ length: n + 1 }, (_, k) => {
    const goal = (k / n) * far[far.length - 1]
    while (i < dense.length - 2 && far[i + 1] < goal) i++
    const u = (goal - far[i]) / (far[i + 1] - far[i] || 1)
    const [a, b] = [dense[i], dense[i + 1]]
    return lift(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u)
  })
}

/** Um contorno em linha quebrada densa (as curvas viram pontos), para acompanhar uma superfície que se dobra. */
export function dense(xy: [number, number][], on: Uint8Array, from: number, to: number, step: number) {
  const n = to - from
  const at = (i: number) => xy[from + ((i + n) % n)]
  const smooth = (i: number) => !on[from + ((i + n) % n)]
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const out: [number, number][] = []
  const line = (a: [number, number], b: [number, number]) => {
    const parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < parts; k++) out.push([a[0] + ((b[0] - a[0]) * k) / parts, a[1] + ((b[1] - a[1]) * k) / parts])
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)]
    if (!smooth(i)) {
      line(p, smooth(i + 1) ? p : q)
      continue
    }
    const a = smooth(i - 1) ? mid(at(i - 1), p) : at(i - 1)
    const b = smooth(i + 1) ? mid(p, q) : q
    const parts = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < parts; k++) {
      const u = k / parts
      const [f, g, h] = [(1 - u) * (1 - u), 2 * u * (1 - u), u * u]
      out.push([f * a[0] + g * p[0] + h * b[0], f * a[1] + g * p[1] + h * b[1]])
    }
  }
  return out
}

/**
 * Recorta contornos (com os furos deles) pela borda em que side vale 0, ficando com o lado positivo. along ordena os
 * pontos da borda e follow dá os que há entre dois deles, para o corte acompanhar uma borda curva.
 */
export function carve(loops: Pt[][], side: (p: Pt) => number, along: (p: Pt) => number, follow: (a: number, b: number) => Pt[] = () => []): Pt[][] {
  const kept: Pt[][] = []
  // Cada trecho de dentro vai de uma entrada a uma saída; as duas ficam na borda.
  const runs: { points: Pt[]; from: number; to: number }[] = []
  for (const loop of loops) {
    const away = loop.map(side)
    const start = away.findIndex((d, i) => d < 0 && away[(i + 1) % loop.length] >= 0)
    if (start < 0) {
      if (away[0] >= 0) kept.push(loop)
      continue
    }
    let run: Pt[] = []
    for (let k = 0; k < loop.length; k++) {
      const [i, j] = [(start + k) % loop.length, (start + k + 1) % loop.length]
      const u = away[i] / (away[i] - away[j])
      const cut: Pt = [loop[i][0] + (loop[j][0] - loop[i][0]) * u, loop[i][1] + (loop[j][1] - loop[i][1]) * u]
      if (away[i] < 0 && away[j] >= 0) run = [cut, loop[j]]
      else if (away[i] >= 0 && away[j] < 0) runs.push({ points: [...run, cut], from: along(run[0]), to: along(cut) })
      else if (away[j] >= 0) run.push(loop[j])
    }
  }
  // Ao longo da borda, dentro e fora se alternam: as pontas vizinhas, duas a duas, fecham o corte.
  const ends = runs.flatMap((run) => [{ run, at: run.from, out: false }, { run, at: run.to, out: true }]).sort((a, b) => a.at - b.at)
  const mate = new Map(ends.map((e, i) => [e, ends[i ^ 1]]))
  const left = new Set(runs)
  while (left.size) {
    const first = [...left][0]
    const points: Pt[] = []
    let run = first
    while (left.delete(run)) {
      points.push(...run.points)
      const exit = ends.find((e) => e.run === run && e.out)!
      const next = mate.get(exit)
      if (!next || next.out) break
      points.push(...follow(exit.at, next.at))
      run = next.run
    }
    if (points.length > 2) kept.push(points)
  }
  return kept
}
