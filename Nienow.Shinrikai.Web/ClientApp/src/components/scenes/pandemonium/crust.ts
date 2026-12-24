import { noise, type Pt } from './layout'
import type { Field, Grid } from './planes'

/*
 * Chão em perspectiva partido em placas que se encaixam: Voronoi sobre uma grade sorteada (a = coluna, b = fileira), com
 * fileiras mais altas e largas perto de quem vê. Serve à crosta do lago e às pedras da laje.
 */
interface Floor { y0: number; y1: number; h: [far: number, near: number]; w: [far: number, near: number]; seed: number; jitter: number; warp: number; merge: number; squash?: number; hidden?: (x: number, y: number) => boolean }
/**
 * Em cada ponto da grade: a placa (id), a fileira (0 ao fundo, 1 à frente), o lugar dentro da placa (a, b) e a distância até
 * a junta, em placas (edge) e em pontos da tela (gap), onde a junta que corre para o fundo conta squash da largura dela. dice sorteia
 * um número de 0 a 1 para cada placa, across é a placa do outro lado da junta mais próxima, sites o meio de cada uma na tela.
 */
export interface Plates { id: Field; across: Field; row: Field; a: Field; b: Field; edge: Field; gap: Field; sites: Pt[]; dice: (salt: number) => Field }

const AXIS = 330
export function plates(grid: Grid, { y0, y1, h, w, seed, jitter, warp, merge, squash = 0.36, hidden }: Floor): Plates {
  const q = (y1 - y0 - h[0]) / (y1 - y0 - h[1])
  const rows = Math.log(h[1] / h[0]) / Math.log(q) + 1
  const widthAt = (y: number) => w[0] + ((w[1] - w[0]) * (y - y0)) / (y1 - y0)
  const sites: Pt[] = []
  // Os centros em volta de cada casa, guardados em sequência: a, b e a placa.
  const nearby = new Map<number, number[]>()
  const ids = new Map<number, number>()
  const around = (i: number, r: number) => {
    const key = i * 1000 + r
    const known = nearby.get(key)
    if (known) return known
    const found: number[] = []
    for (let row = r - 2; row <= r + 2; row++) {
      for (let col = i - 2; col <= i + 2; col++) {
        const k = seed + col * 7.3 + row * 131.7
        const site = [col + (row & 1) / 2 + (noise(k) - 0.5) * jitter, row + (noise(k + 50) - 0.5) * jitter]
        if (noise(k + 90) < merge || (site[0] - i) ** 2 + (site[1] - r) ** 2 > 4.6) continue
        if (!ids.has(k)) {
          const y = y0 + (h[0] * (q ** site[1] - 1)) / (q - 1)
          ids.set(k, sites.push([AXIS + site[0] * widthAt(y), y]) - 1)
        }
        found.push(site[0], site[1], ids.get(k) ?? 0)
      }
    }
    nearby.set(key, found)
    return found
  }
  const size = grid.nx * grid.ny
  const [id, across, row, ina, inb, edge, gap] = Array.from({ length: 7 }, () => new Float32Array(size))
  for (let r = 0; r < grid.ny; r++) {
    const y = grid.y + r * grid.step
    const width = widthAt(y)
    const b0 = Math.log(1 + (Math.max(0, y - y0) * (q - 1)) / h[0]) / Math.log(q)
    const [wide, high] = [(width * squash) ** -2, (h[0] * q ** b0) ** -2]
    for (let c = 0; c < grid.nx; c++) {
      const i = r * grid.nx + c
      if (hidden?.(grid.x + c * grid.step, y)) {
        gap[i] = edge[i] = 99
        continue
      }
      const a0 = (grid.x + c * grid.step - AXIS) / width
      // As juntas tremem: o desvio é o mesmo dos dois lados delas.
      const a = a0 + warp * (Math.sin(a0 * 5.9 + b0 * 4.3 + seed) + 0.7 * Math.sin(b0 * 14.3 - a0 * 13.7))
      const b = b0 + warp * (Math.sin(a0 * 4.7 - b0 * 5.3 + seed) + 0.7 * Math.sin(a0 * 14.9 + b0 * 12.1))
      const near = around(Math.round(a), Math.round(b))
      let own = 0
      let best = 1e9
      for (let n = 0; n < near.length; n += 3) {
        const d = (near[n] - a) * (near[n] - a) + (near[n + 1] - b) * (near[n + 1] - b)
        if (d < best) {
          best = d
          own = n
        }
      }
      let e = 81
      let g = 9999
      for (let n = 0; n < near.length; n += 3) {
        if (n === own) continue
        const past = ((near[n] - a) * (near[n] - a) + (near[n + 1] - b) * (near[n + 1] - b) - best) / 2
        // Vizinho longe demais para fazer junta aqui.
        if (past > 2) continue
        const dx = near[n] - near[own]
        const dy = near[n + 1] - near[own + 1]
        const d = (past * past) / (dx * dx * wide + dy * dy * high)
        e = Math.min(e, (past * past) / (dx * dx + dy * dy))
        if (d < g) {
          g = d
          across[i] = near[n + 2]
        }
      }
      id[i] = near[own + 2]
      row[i] = b0 / rows
      ina[i] = a - near[own]
      inb[i] = b - near[own + 1]
      edge[i] = Math.sqrt(e)
      gap[i] = Math.sqrt(g)
    }
  }
  return { id, across, row, a: ina, b: inb, edge, gap, sites, dice: (salt) => Float32Array.from({ length: ids.size }, (_, n) => noise(seed + n * 3.1 + salt * 1000)) }
}
