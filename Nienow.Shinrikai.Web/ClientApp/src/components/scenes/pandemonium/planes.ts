import { noise, poly, soft, type Pt } from './layout'

/*
 * Fumaça e monte pintados por planos de luz: um campo de altura recebe luz como massa de verdade, e as curvas de nível dessa
 * luz viram poucos traços, do escuro ao claro. É o volume sem filtro, sem contorno e sem bolinha empilhada.
 */
export interface Grid { x: number; y: number; nx: number; ny: number; step: number }
export type Field = Float32Array
export const gridOf = (x: number, y: number, w: number, h: number, step: number): Grid => ({ x, y, step, nx: Math.ceil(w / step) + 1, ny: Math.ceil(h / step) + 1 })
export const field = ({ x, y, nx, ny, step }: Grid, f: (x: number, y: number, i: number) => number): Field => {
  const v = new Float32Array(nx * ny)
  for (let i = 0; i < v.length; i++) v[i] = f(x + (i % nx) * step, y + Math.floor(i / nx) * step, i)
  return v
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// O sorteio de cada nó é pedido centenas de vezes; guardado, com a direção que ele dá, o céu inteiro sai em um quarto do tempo.
const SLOTS = 65536
const [asked, drawn, east, south] = [new Float64Array(SLOTS).fill(NaN), new Float64Array(SLOTS), new Float64Array(SLOTS), new Float64Array(SLOTS)]
const node = (k: number) => {
  const i = (k * 2) & (SLOTS - 1)
  if (asked[i] !== k) {
    asked[i] = k
    drawn[i] = noise(k)
    east[i] = Math.cos(drawn[i] * 2 * Math.PI)
    south[i] = Math.sin(drawn[i] * 2 * Math.PI)
  }
  return i
}
const turn = (j: number, period: number) => ((j % period) + period) % period
const perlin = (x: number, y: number, seed: number, period = 1e6) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = x - ix
  const v = y - iy
  const top = ix * 57 + turn(iy, period) * 131 + seed * 1009
  const low = ix * 57 + turn(iy + 1, period) * 131 + seed * 1009
  const [a, b, c, d] = [node(top), node(top + 57), node(low), node(low + 57)]
  const across = u * u * (3 - 2 * u)
  const p = east[a] * u + south[a] * v
  const q = east[c] * u + south[c] * (v - 1)
  const upper = p + (east[b] * (u - 1) + south[b] * v - p) * across
  const lower = q + (east[d] * (u - 1) + south[d] * (v - 1) - q) * across
  return upper + (lower - upper) * v * v * (3 - 2 * v)
}
// Altura do rolo mais próximo: cada célula tem uma cúpula, e entre duas cúpulas fica um vinco.
const NEAR = [0, -1, 1]
const dome = (x: number, y: number, seed: number, period = 1e6) => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  let best = 1
  for (const i of NEAR) {
    for (const j of NEAR) {
      // Do centro para fora: a célula inteira já pode estar mais longe que a cúpula achada.
      const gapX = i === 0 ? 0 : i < 0 ? x - ix : 1 - x + ix
      const gapY = j === 0 ? 0 : j < 0 ? y - iy : 1 - y + iy
      if (gapX * gapX + gapY * gapY >= best) continue
      const k = (ix + i) * 57 + turn(iy + j, period) * 131 + seed * 1009
      const dx = ix + i + drawn[node(k)] - x
      const dy = iy + j + drawn[node(k + 0.5)] - y
      best = Math.min(best, dx * dx + dy * dy)
    }
  }
  return 1 - best
}
// Com period, o desenho se repete em y a cada period células.
const layers = (f: typeof perlin, gain: number) => (x: number, y: number, seed: number, octaves = 4, period = 1e5) => {
  let sum = 0
  for (let k = 0; k < octaves; k++) sum += f(x * 2 ** k, y * 2 ** k, seed + k * 7, period * 2 ** k) * gain ** k
  return sum
}
/** Ruído em camadas, de -1 a 1 mais ou menos. */
export const fbm = layers(perlin, 0.5)
/** Cristas vivas entre vales, de -1 a 1 mais ou menos. */
export const ridges = layers((x, y, seed, period) => 1 - Math.abs(perlin(x, y, seed, period)) * 3.4, 0.5)
/** Rolos de fumaça uns sobre os outros, como couve-flor. */
export const billow = layers(dome, 0.3)

/** Luz de cada ponto do relevo z; shade recebe a normal, a posição e o índice. */
export const light = (g: Grid, z: Field, shade: (nx: number, ny: number, nz: number, x: number, y: number, i: number) => number) => field(g, (x, y, i) => {
  const c = i % g.nx
  const dx = (z[c < g.nx - 1 ? i + 1 : i] - z[c > 0 ? i - 1 : i]) / (2 * g.step)
  const dy = ((z[i + g.nx] ?? z[i]) - (z[i - g.nx] ?? z[i])) / (2 * g.step)
  const len = Math.hypot(dx, dy, 1)
  return shade(-dx / len, -dy / len, 1 / len, x, y, i)
})

// Trechos [de, para] de cada caso dos quadrados marchantes, com o lado de dentro sempre à direita; lados 0 a 3: cima, direita, baixo, esquerda.
const CASES = [[], [3, 2], [2, 1], [3, 1], [1, 0], [3, 2, 1, 0], [2, 0], [3, 0], [0, 3], [0, 2], [0, 3, 2, 1], [0, 1], [1, 3], [1, 2], [2, 3], []]

interface Cut { min?: number; hard?: boolean; map?: (p: Pt) => Pt }
/**
 * Contornos fechados do que passa de cada nível no campo v, um traço por nível (levels em ordem crescente). Laços de menos de min
 * pontos ficam de fora, hard deixa as quinas, map leva da grade à tela.
 */
export function contours({ x, y, nx, ny, step }: Grid, v: Field, levels: number[], { min = 6, hard = false, map }: Cut = {}) {
  // Uma moldura de fora em volta da grade fecha os laços que chegam à borda.
  const w = nx + 2
  const p = new Float32Array(w * (ny + 2)).fill(-1e6)
  for (let j = 0; j < ny; j++) p.set(v.subarray(j * nx, (j + 1) * nx), (j + 1) * w + 1)
  // Uma passada só separa, para cada nível, as poucas células que ele corta.
  const cells: number[][] = levels.map(() => [])
  for (let c = 0; c < p.length - w - 1; c++) {
    const high = Math.max(p[c], p[c + 1], p[c + w], p[c + w + 1])
    if (high <= levels[0]) continue
    const low = Math.min(p[c], p[c + 1], p[c + w], p[c + w + 1])
    for (let k = 0; k < levels.length && levels[k] < high; k++) {
      if (levels[k] >= low) cells[k].push(c)
    }
  }
  // Cada lado cortado aponta para o seguinte; o número dele é o do canto, vezes dois, mais um nos verticais.
  const next = new Int32Array(p.length * 2).fill(-1)
  return levels.map((level, n) => {
    const starts: number[] = []
    for (const c of cells[n]) {
      const turns = CASES[(p[c] > level ? 8 : 0) + (p[c + 1] > level ? 4 : 0) + (p[c + w + 1] > level ? 2 : 0) + (p[c + w] > level ? 1 : 0)]
      const sides = [2 * c, 2 * c + 3, 2 * (c + w), 2 * c + 1]
      for (let k = 0; k < turns.length; k += 2) {
        next[sides[turns[k]]] = sides[turns[k + 1]]
        starts.push(sides[turns[k]])
      }
    }
    const place = (side: number): Pt => {
      const c = side >> 1
      const upright = side & 1
      const t = (level - p[c]) / (p[c + (upright ? w : 1)] - p[c])
      return [x + ((c % w) - 1 + (upright ? 0 : t)) * step, y + (Math.floor(c / w) - 1 + (upright ? t : 0)) * step]
    }
    let d = ''
    for (const start of starts) {
      const points: Pt[] = []
      for (let side = start, to = next[side]; to >= 0; to = next[side]) {
        points.push(map ? map(place(side)) : place(side))
        next[side] = -1
        side = to
      }
      // Na curva macia, um ponto sim e outro não dá a mesma linha com metade do texto.
      if (points.length >= min) d += hard ? poly(points) : soft(points.length > 12 ? points.filter((_, i) => i % 2 === 0) : points)
    }
    return d
  })
}

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
export const mix = (a: string, b: string, t: number) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`
/** Cor no ponto t (0 a 1) de uma escala de cores igualmente espaçadas. */
export const tone = (scale: string[], t: number) => {
  const k = Math.min(scale.length - 2, Math.floor(t * (scale.length - 1)))
  return mix(scale[k], scale[k + 1], t * (scale.length - 1) - k)
}

export interface Plane { d: string; fill: string }
/**
 * Massa solta, sem recorte: o meio-tom da escala por baixo, a sombra e a luz por cima. Empilhar tudo do escuro ao claro deixaria um
 * fio escuro na borda, onde todos os planos se encontram.
 */
export const loose = (g: Grid, mass: Field, lit: Field, scale: string[], [base, ...levels]: number[], cut?: Cut): Plane[] => {
  const inside = (sign: number) => mass.map((h, i) => (h < 0 ? h - 1 : Math.min(sign * lit[i], h * 9 + Math.min(0, sign))))
  const darks = levels.filter((k) => k < base)
  const lights = levels.filter((k) => k > base)
  const d = [...contours(g, mass, [0], cut), ...contours(g, inside(-1), darks.map((k) => -k), cut), ...contours(g, inside(1), lights, cut)]
  return [base, ...darks, ...lights].map((k, i) => ({ d: d[i], fill: tone(scale, k) }))
}

/** Planos de luz de 0 a 1 em n degraus, do escuro ao claro; onde a luz é negativa não há nada. */
export const planes = (g: Grid, lit: Field, scale: string[], n: number, cut?: Cut): Plane[] =>
  contours(g, lit, Array.from({ length: n }, (_, k) => k / n), cut).map((d, k) => ({ d, fill: tone(scale, k / (n - 1)) }))
