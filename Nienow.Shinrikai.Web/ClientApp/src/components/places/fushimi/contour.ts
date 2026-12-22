import { pt, type Pt } from '../../battle/art'

/*
 * Curvas de nível de um campo (marching squares): do relevo contínuo de uma camada de nuvens sai, para cada limiar, o
 * contorno fechado de tudo o que passa dele. Lados da célula: 0 cima, 1 direita, 2 baixo, 3 esquerda; cada caso diz de que
 * lado a curva entra e por qual sai, com o lado de dentro sempre à direita.
 */
const CASES: [number, number][][] = [
  [], [[3, 2]], [[2, 1]], [[3, 1]], [[1, 0]], [[3, 2], [1, 0]], [[2, 0]], [[3, 0]],
  [[0, 3]], [[0, 2]], [[0, 3], [2, 1]], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], [],
]
export type Relief = { x0: number; y0: number; step: number; cols: number; rows: number; at: (i: number, j: number) => number }

/** Amostra f(x, y) numa grade; a beirada fica abaixo de qualquer limiar, para toda curva fechar. */
export const relief = (x0: number, y0: number, x1: number, y1: number, step: number, f: (x: number, y: number) => number): Relief => {
  const [cols, rows] = [Math.ceil((x1 - x0) / step) + 1, Math.ceil((y1 - y0) / step) + 1]
  const v = Array.from({ length: cols * rows }, (_, k) => f(x0 + (k % cols) * step, y0 + Math.floor(k / cols) * step))
  return { x0, y0, step, cols, rows, at: (i, j) => (i <= 0 || j <= 0 || i >= cols - 1 || j >= rows - 1 ? -9 : v[j * cols + i]) }
}

/** Anéis fechados do nível, com o lado de dentro à direita de quem anda. */
export function rings({ x0, y0, step, cols, rows, at }: Relief, level: number, least = 5) {
  const next = new Map<number, number>()
  const spot = new Map<number, Pt>()
  // Lado comum a duas células tem uma chave só: par para os deitados, ímpar para os de pé.
  const edge = (i: number, j: number, side: number) => {
    const [a, b, up] = [side === 1 ? i + 1 : i, side === 2 ? j + 1 : j, side % 2]
    const key = (b * cols + a) * 2 + up
    const [p, q] = [at(a, b), up ? at(a, b + 1) : at(a + 1, b)]
    const t = Math.min(0.96, Math.max(0.04, (level - Math.max(p, level - 0.4)) / (Math.max(q, level - 0.4) - Math.max(p, level - 0.4))))
    spot.set(key, up ? [x0 + a * step, y0 + (b + t) * step] : [x0 + (a + t) * step, y0 + b * step])
    return key
  }
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const bits = (at(i, j) > level ? 8 : 0) + (at(i + 1, j) > level ? 4 : 0) + (at(i + 1, j + 1) > level ? 2 : 0) + (at(i, j + 1) > level ? 1 : 0)
      for (const [from, to] of CASES[bits]) next.set(edge(i, j, from), edge(i, j, to))
    }
  }
  const found: Pt[][] = []
  while (next.size > 0) {
    const ring: Pt[] = []
    for (let key = next.keys().next().value; key != null && next.has(key);) {
      ring.push(spot.get(key)!)
      const to = next.get(key)
      next.delete(key)
      key = to
    }
    if (ring.length >= least) found.push(ring)
  }
  return found
}
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const contour = (field: Relief, level: number, least = 5) => rings(field, level, least).map((ring) =>
  `M${pt(mid(ring[ring.length - 1], ring[0]))}${ring.map((p, k) => `Q${pt(p)} ${pt(mid(p, ring[(k + 1) % ring.length]))}`).join('')}Z`).join('')

/** Trechos do contorno que olham para a luz: linhas abertas, uma por trecho seguido. */
export const litEdge = (field: Relief, level: number, light: Pt, facing = 0.12) => rings(field, level, 9).map((ring) => {
  const n = ring.length
  const lit = ring.map((p, k) => {
    // Normal para fora, medida sobre alguns pontos para não tremer em cada bossa.
    const [a, b] = [ring[(k + n - 2) % n], ring[(k + 2) % n]]
    const [nx, ny, lx, ly] = [b[1] - a[1], a[0] - b[0], light[0] - p[0], light[1] - p[1]]
    return (nx * lx + ny * ly) / ((Math.hypot(nx, ny) || 1) * (Math.hypot(lx, ly) || 1)) > facing
  })
  const start = Math.max(0, lit.indexOf(false))
  let open = false
  return Array.from({ length: n }, (_, k) => {
    const i = (start + k) % n
    if (!lit[i]) {
      open = false
      return ''
    }
    const step = open ? `Q${pt(ring[i])} ${pt(mid(ring[i], ring[(i + 1) % n]))}` : `M${pt(ring[i])}`
    open = true
    return step
  }).join('')
}).join('')
