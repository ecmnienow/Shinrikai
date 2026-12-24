import { noise } from './layout'
import { ramp, tone, type Field, type Grid } from './planes'

/*
 * Contornos e luz do chão. São dezenas de traços sobre grades de dezenas de milhares de pontos, calculados ao abrir a cena:
 * a grade é varrida uma vez só para todos os níveis, sem criar objeto por ponto.
 */
// Lados da casa (0 cima, 1 direita, 2 baixo, 3 esquerda) por onde o contorno entra e sai, pelos cantos que passam do nível.
const TURNS = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []]

/** Contorno de tudo o que passa de cada nível, dados em ordem crescente; laço miúdo fica de fora. */
export function outlines({ x, y, nx, ny, step }: Grid, f: Field, levels: number[]): string[] {
  const wide = nx + 2
  const v = new Float32Array(wide * (ny + 2)).fill(-1e6)
  for (let r = 0; r < ny; r++) v.set(f.subarray(r * nx, (r + 1) * nx), (r + 1) * wide + 1)
  const hits: number[][] = levels.map(() => [])
  for (let r = 0; r <= ny; r++) {
    for (let i = r * wide; i <= r * wide + nx; i++) {
      const high = Math.max(v[i], v[i + 1], v[i + wide], v[i + wide + 1])
      if (high <= levels[0]) continue
      const low = Math.min(v[i], v[i + 1], v[i + wide], v[i + wide + 1])
      for (let k = 0; k < levels.length && levels[k] < high; k++) {
        if (levels[k] >= low) hits[k].push(i)
      }
    }
  }
  // De cada lado cruzado para o seguinte, com 1 a mais para o zero valer "nenhum".
  const next = new Int32Array(v.length * 2)
  const sides = [0, 3, wide * 2, 1]
  const xs: number[] = []
  const ys: number[] = []
  return levels.map((level, k) => {
    const starts: number[] = []
    for (const i of hits[k]) {
      const turns = TURNS[+(v[i] > level) + 2 * +(v[i + 1] > level) + 4 * +(v[i + wide + 1] > level) + 8 * +(v[i + wide] > level)]
      for (let t = 0; t < turns.length; t += 2) {
        next[i * 2 + sides[turns[t]]] = i * 2 + sides[turns[t + 1]] + 1
        starts.push(i * 2 + sides[turns[t]])
      }
    }
    let d = ''
    for (const start of starts) {
      let n = 0
      for (let key = start; next[key]; n++) {
        const to = next[key] - 1
        next[key] = 0
        const i = to >> 1
        const down = to & 1
        const u = (level - v[i]) / (v[down ? i + wide : i + 1] - v[i])
        xs[n] = x + ((i % wide) - 1 + (down ? 0 : u)) * step
        ys[n] = y + (((i / wide) | 0) - 1 + (down ? u : 0)) * step
        key = to
      }
      if (n < 8) continue
      // Só fica o ponto que desvia da reta entre o anterior guardado e o seguinte.
      let px = xs[n - 1]
      let py = ys[n - 1]
      let loop = ''
      for (let i = 0; i < n; i++) {
        const j = i + 1 < n ? i + 1 : 0
        const ax = xs[j] - px
        const ay = ys[j] - py
        const off = ax * (ys[i] - py) - ay * (xs[i] - px)
        if (off * off <= 0.09 * (ax * ax + ay * ay)) continue
        px = xs[i]
        py = ys[i]
        loop += `${loop ? 'L' : 'M'}${Math.round(px * 10) / 10} ${Math.round(py * 10) / 10}`
      }
      if (loop) d += `${loop}Z`
    }
    return d
  })
}
/** Planos de luz de 0 a 1 em n degraus, do escuro ao claro; onde a luz é negativa não há nada. */
export const bands = (grid: Grid, light: Field, scale: string[], n: number) =>
  outlines(grid, light, Array.from({ length: n }, (_, k) => k / n)).map((d, k) => ({ d, fill: tone(scale, k / (n - 1)) }))

/** Ruído macio na grade toda, de -0,5 a 0,5, em manchas de sx por sy: o sorteio é só das quinas, e o resto sai por interpolação. */
export function swell({ x, y, nx, ny, step }: Grid, sx: number, sy: number, seed: number): Field {
  const out = new Float32Array(nx * ny)
  const left = Math.floor(x / sx)
  const line = (r: number) => Float32Array.from({ length: Math.ceil((nx * step) / sx) + 3 }, (_, c) => noise(seed * 97 + c * 7.7 + r * 131.3) - 0.5)
  let row = -1e6
  let [above, below] = [line(0), line(1)]
  for (let j = 0; j < ny; j++) {
    const v = (y + j * step) / sy
    if (Math.floor(v) !== row) {
      row = Math.floor(v)
      ;[above, below] = [line(row), line(row + 1)]
    }
    const down = ramp(v - row, 0, 1)
    for (let i = 0; i < nx; i++) {
      const u = (x + i * step) / sx - left
      const c = u | 0
      const t = (u - c) * (u - c) * (3 - 2 * (u - c))
      out[j * nx + i] = (above[c] * (1 - t) + above[c + 1] * t) * (1 - down) + (below[c] * (1 - t) + below[c + 1] * t) * down
    }
  }
  return out
}

/** Luz de cada ponto pelo declive do relevo; shade recebe a normal (para a direita, para baixo e para quem olha) e o índice. */
export function slopes({ nx, ny, step }: Grid, z: Field, shade: (nx: number, ny: number, nz: number, i: number) => number): Field {
  const out = new Float32Array(z.length)
  for (let i = 0; i < z.length; i++) {
    const c = i % nx
    const dx = (z[c < nx - 1 ? i + 1 : i] - z[c ? i - 1 : i]) / (2 * step)
    const dy = (z[i < nx * (ny - 1) ? i + nx : i] - z[i >= nx ? i - nx : i]) / (2 * step)
    const len = 1 / Math.sqrt(dx * dx + dy * dy + 1)
    out[i] = shade(-dx * len, -dy * len, len, i)
  }
  return out
}
