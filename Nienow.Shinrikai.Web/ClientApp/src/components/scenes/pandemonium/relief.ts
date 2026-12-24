import { num } from './layout'

/*
 * Rocha esculpida: um campo de alturas numa grade recebe a luz, com a sombra que ela projeta, e cada degrau de luz vira um
 * contorno fechado (marching squares). Empilhados do escuro ao claro, os contornos pintam o volume com poucos traços.
 */
export interface Grid { x: number; y: number; nx: number; ny: number; step: number }
export type Field = Float32Array
export type Spot = [x: number, y: number, z: number]

export function field({ x, y, nx, ny, step }: Grid, f: (x: number, y: number, i: number) => number): Field {
  const all = new Float32Array(nx * ny)
  for (let i = 0; i < all.length; i++) all[i] = f(x + (i % nx) * step, y + Math.floor(i / nx) * step, i)
  return all
}

/** Luz de um ponto em cada célula, que cai com a distância; soft é a penumbra da sombra, e 0 a dispensa. */
export function lit(grid: Grid, h: Field, spot: Spot, reach: number, soft = 6): Field {
  const { nx, ny, step } = grid
  const z = (c: number, r: number) => h[Math.min(ny - 1, Math.max(0, r)) * nx + Math.min(nx - 1, Math.max(0, c))]
  return field(grid, (x, y, i) => {
    const c = i % nx
    const r = Math.floor(i / nx)
    const dx = spot[0] - x
    const dy = spot[1] - y
    const dz = spot[2] - h[i]
    const sx = (z(c - 1, r) - z(c + 1, r)) / (2 * step)
    const sy = (z(c, r - 1) - z(c, r + 1)) / (2 * step)
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const facing = (sx * dx + sy * dy + dz) / (Math.sqrt(sx * sx + sy * sy + 1) * far)
    if (facing <= 0) return 0
    const flat = Math.sqrt(dx * dx + dy * dy)
    let open = 1
    for (let k = 1.5; soft && k < 20 && open > 0; k *= 1.35) {
      const u = (k * step) / flat
      open = Math.min(open, 1 - (z(Math.round(c + (dx * u) / step), Math.round(r + (dy * u) / step)) - h[i] - dz * u) / soft)
    }
    return (facing * Math.max(0, open)) / (1 + (far / reach) ** 2)
  })
}

/** Média em volta de cada célula. */
export function blur({ nx, ny }: Grid, h: Field, r: number): Field {
  const pass = (src: Field, along: boolean) => src.map((_, i) => {
    const at = along ? i % nx : Math.floor(i / nx)
    const last = (along ? nx : ny) - 1
    let sum = 0
    for (let k = -r; k <= r; k++) sum += src[i + (Math.min(last, Math.max(0, at + k)) - at) * (along ? 1 : nx)]
    return sum / (2 * r + 1)
  })
  return pass(pass(h, true), false)
}

// Lados de cada célula (0 cima, 1 direita, 2 baixo, 3 esquerda) por onde o contorno entra e sai, pelos cantos que passam do nível.
const TURNS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []]

/** Contorno de tudo o que passa do nível. A beira do campo vira fora, para todo contorno fechar. */
export function contour({ x, y, nx, ny, step }: Grid, f: Field, level: number): string {
  for (let c = 0; c < nx; c++) f[c] = f[(ny - 1) * nx + c] = -9
  for (let r = 0; r < ny; r++) f[r * nx] = f[(r + 1) * nx - 1] = -9
  const edge = (c: number, r: number, side: number) => (side === 0 ? [c, r, 0] : side === 1 ? [c + 1, r, 1] : side === 2 ? [c, r + 1, 0] : [c, r, 1])
  const key = ([c, r, down]: number[]) => (r * nx + c) * 2 + down
  const next = new Map<number, number[]>()
  for (let r = 0; r < ny - 1; r++) {
    for (let c = 0, i = r * nx; c < nx - 1; c++, i++) {
      const corners = +(f[i] > level) + 2 * +(f[i + 1] > level) + 4 * +(f[i + nx + 1] > level) + 8 * +(f[i + nx] > level)
      if (corners === 0 || corners === 15) continue
      const turns = TURNS[corners]
      for (let k = 0; k < turns.length; k += 2) next.set(key(edge(c, r, turns[k])), edge(c, r, turns[k + 1]))
    }
  }
  const place = ([c, r, down]: number[]) => {
    const a = f[r * nx + c]
    const u = (level - a) / (f[(r + down) * nx + c + 1 - down] - a)
    return [x + (c + u * (1 - down)) * step, y + (r + u * down) * step]
  }
  let d = ''
  for (const start of next.keys()) {
    const loop: number[][] = []
    for (let k = start, to = next.get(k); to; to = next.get(k)) {
      next.delete(k)
      loop.push(place(to))
      k = key(to)
    }
    if (loop.length < 7) continue
    // Só fica o ponto que desvia da reta entre o anterior e o seguinte.
    let last = loop[loop.length - 1]
    const kept = loop.filter((p, i) => {
      const q = loop[(i + 1) % loop.length]
      const [ax, ay] = [q[0] - last[0], q[1] - last[1]]
      const keep = Math.abs(ax * (p[1] - last[1]) - ay * (p[0] - last[0])) > 0.22 * Math.hypot(ax, ay)
      if (keep) last = p
      return keep
    })
    // Um laço vazio (MZ) faria o navegador ignorar o resto do traço.
    if (kept.length > 2) d += `M${kept.map((p) => `${num(p[0])} ${num(p[1])}`).join('L')}Z`
  }
  return d
}
