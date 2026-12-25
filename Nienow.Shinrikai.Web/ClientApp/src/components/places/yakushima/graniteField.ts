import { type Pt } from '../../battle/art'

/**
 * Campos do granito: ruído, grade amostrada, coordenadas que acompanham a descida da rocha e as curvas de nível que viram
 * os tons pintados. Nada aqui conhece a cena.
 */
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
/** Degrau macio de a até b (b pode ser menor que a: aí desce). */
export const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Sorteio em contas de inteiro: os campos pedem milhões deles, e o seno de noise() pesa.
export const hash = (n: number) => {
  let h = Math.imul(n ^ (n >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Ruído contínuo (0 a 1) em duas dimensões. Sem desestruturar: é a função mais chamada, e cada lista criada aqui custa. */
export const grain2 = (x: number, y: number, seed: number) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = (x - i) * (x - i) * (3 - 2 * (x - i))
  const v = (y - j) * (y - j) * (3 - 2 * (y - j))
  const k = seed * 7919 + i + j * 1013
  return (hash(k) * (1 - u) + hash(k + 1) * u) * (1 - v) + (hash(k + 1013) * (1 - u) + hash(k + 1014) * u) * v
}
/** Duas oitavas do mesmo ruído, centradas em zero (-0,5 a 0,5). */
export const wave = (x: number, y: number, seed: number) => (grain2(x, y, seed) + grain2(x * 2.1, y * 2.1, seed + 31) / 2) / 1.5 - 0.5

export type Field = { x0: number; y0: number; g: number; nx: number; ny: number; v: Float32Array }
export const derive = (F: Field, f: (v: number, k: number, x: number, y: number) => number): Field => {
  const v = new Float32Array(F.nx * F.ny)
  for (let j = 0, k = 0; j < F.ny; j++) {
    const y = F.y0 + j * F.g
    for (let i = 0; i < F.nx; i++, k++) v[k] = f(F.v[k], k, F.x0 + i * F.g, y)
  }
  return { ...F, v }
}
export const field = (x0: number, y0: number, x1: number, y1: number, g: number, f: (x: number, y: number) => number): Field => {
  const [nx, ny] = [Math.ceil((x1 - x0) / g) + 1, Math.ceil((y1 - y0) / g) + 1]
  return derive({ x0, y0, g, nx, ny, v: new Float32Array(nx * ny) }, (_v, _k, x, y) => f(x, y))
}
export const at = ({ x0, y0, g, nx, ny, v }: Field, x: number, y: number) => {
  const fx = clamp((x - x0) / g, 0, nx - 1.001)
  const fy = clamp((y - y0) / g, 0, ny - 1.001)
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const k = j * nx + i
  return (v[k] * (1 - fx + i) + v[k + 1] * (fx - i)) * (1 - fy + j) + (v[k + nx] * (1 - fx + i) + v[k + nx + 1] * (fx - i)) * (fy - j)
}
export const sample = (F: Field, [x, y]: Pt) => at(F, x, y)

/**
 * Coordenadas da descida: across é constante ao longo de uma linha de fluxo e along conta os px percorridos nela. Cada
 * fileira da grade lê a de cima no ponto de onde a linha vem, então o leque das fendas sai do próprio ângulo dir.
 */
export const stream = (F: Field, dir: (x: number, y: number) => number) => {
  const [across, along] = [new Float32Array(F.v.length), new Float32Array(F.v.length)]
  for (let i = 0; i < F.nx; i++) across[i] = (F.x0 + i * F.g) * Math.sin((dir(F.x0 + i * F.g, F.y0) * Math.PI) / 180)
  for (let j = 1; j < F.ny; j++) {
    for (let i = 0; i < F.nx; i++) {
      const a = (dir(F.x0 + i * F.g, F.y0 + j * F.g) * Math.PI) / 180
      const from = i - 1 / Math.tan(a)
      const n = clamp(Math.floor(from), 0, F.nx - 2)
      const up = (j - 1) * F.nx + n
      // Fora da grade, prolonga a reta dos dois vizinhos: preso na borda, o campo viraria listra.
      const lerp = (v: Float32Array) => v[up] + (v[up + 1] - v[up]) * (from - n)
      across[j * F.nx + i] = lerp(across)
      along[j * F.nx + i] = lerp(along) + F.g / Math.sin(a)
    }
  }
  return [across, along].map((v): Field => ({ ...F, v }))
}

/** Distância com sinal até a borda do polígono: positiva dentro. */
export const depthIn = (poly: Pt[], x: number, y: number) => {
  let best = Infinity
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i]
    const [bx, by] = poly[j]
    const dx = bx - ax
    const dy = by - ay
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
    best = Math.min(best, (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2)
    if (ay > y !== by > y && x < (dx * (y - ay)) / dy + ax) hit = !hit
  }
  return (hit ? 1 : -1) * Math.sqrt(best)
}

/** Caminho relativo em décimos de px, só inteiros (desenhar sob scale(.1)): leve de montar e de ler. */
export const trail = (p: Pt[], close = true) => {
  let px = Math.round(p[0][0] * 10)
  let py = Math.round(p[0][1] * 10)
  let d = `M${px} ${py}l`
  for (let k = 1; k < p.length; k++) {
    const x = Math.round(p[k][0] * 10)
    const y = Math.round(p[k][1] * 10)
    d += `${k > 1 && x >= px ? ' ' : ''}${x - px}${y >= py ? ' ' : ''}${y - py}`
    px = x
    py = y
  }
  return close ? `${d}z` : d
}

/*
 * Rascunho de loops, reaproveitado entre chamadas. Cada lado da grade tem um número; next guarda, no lado em que um trecho
 * começa, aquele em que termina (e volta a zero quando o contorno passa por ele), e px e py, o ponto.
 */
let next = new Int32Array(0)
let px = new Float32Array(0)
let py = new Float32Array(0)
let a = new Float32Array(0)
/**
 * Região onde a máscara mask passa de t (ou, com light, onde a luz passa de t dentro dela), em contornos fechados: marching squares com os trechos
 * encadeados. A grade ganha uma volta de valores negativos, então todo contorno fecha. Ficam de fora os laços de menos de
 * min pontos, e saem os pontos a menos de slack px da reta entre os vizinhos.
 */
export function loops({ x0, y0, g, nx, ny, v }: Field, light?: Field, t = 0, min = 8, slack = 0.3) {
  const w = nx + 2
  const size = w * (ny + 2)
  if (a.length < size) {
    a = new Float32Array(size)
    next = new Int32Array(2 * size)
    px = new Float32Array(2 * size)
    py = new Float32Array(2 * size)
  }
  a.fill(-1e3, 0, size)
  for (let j = 0, k = 0; j < ny; j++) {
    for (let i = 0, n = (j + 1) * w + 1; i < nx; i++, k++, n++) a[n] = light && v[k] > 0 ? Math.min(v[k] / 6, (light.v[k] - t) * 3) : v[k] - (light ? 0 : t)
  }
  const starts: number[] = []
  const c = [0, 0, 0, 0]
  const id = [0, 0, 0, 0]
  for (let n = 0; n < w * (ny + 1); n++) {
    const on = a[n] >= 0
    if ((a[n + 1] >= 0 === on && a[n + w + 1] >= 0 === on && a[n + w] >= 0 === on) || n % w === w - 1) continue
    // Cantos e lados da célula no sentido horário: o lado de saída é o de entrada da vizinha.
    c[0] = a[n]
    c[1] = a[n + 1]
    c[2] = a[n + w + 1]
    c[3] = a[n + w]
    id[0] = 2 * n
    id[1] = 2 * n + 3
    id[2] = 2 * (n + w)
    id[3] = 2 * n + 1
    const x = x0 + ((n % w) - 1) * g
    const y = y0 + (Math.floor(n / w) - 1) * g
    for (let k = 0; k < 4; k++) {
      const p = c[k]
      const q = c[(k + 1) % 4]
      if (p < 0 || q >= 0) continue
      let m = k
      while (c[(m + 3) % 4] >= 0) m = (m + 3) % 4
      const s = clamp(p / (p - q), 0.02, 0.98) * g
      next[id[k]] = id[(m + 3) % 4]
      px[id[k]] = x + (k === 0 ? s : k === 1 ? g : k === 2 ? g - s : 0)
      py[id[k]] = y + (k === 0 ? 0 : k === 1 ? s : k === 2 ? g : g - s)
      starts.push(id[k])
    }
  }
  const out: Pt[][] = []
  for (const start of starts) {
    const loop: Pt[] = []
    for (let e = start; next[e]; ) {
      loop.push([px[e], py[e]])
      const hop = next[e]
      next[e] = 0
      e = hop
    }
    if (loop.length < min) continue
    const path = thin(loop, slack)
    if (path.length > 3) out.push(path)
  }
  return out
}
// Douglas-Peucker iterativo: guarda só o ponto que se afasta mais de slack da corda.
const thin = (p: Pt[], slack: number) => {
  const keep = new Uint8Array(p.length)
  const last = p.length - 1
  keep[0] = keep[last] = 1
  const stack: [number, number][] = [[0, last >> 1], [last >> 1, last]]
  keep[last >> 1] = 1
  for (let top = stack.pop(); top; top = stack.pop()) {
    const [a, b] = top
    const [dx, dy] = [p[b][0] - p[a][0], p[b][1] - p[a][1]]
    const len = Math.hypot(dx, dy) || 1
    let [far, at] = [slack, -1]
    for (let k = a + 1; k < b; k++) {
      const off = Math.abs(dx * (p[k][1] - p[a][1]) - dy * (p[k][0] - p[a][0])) / len
      if (off > far) [far, at] = [off, k]
    }
    if (at < 0) continue
    keep[at] = 1
    stack.push([a, at], [at, b])
  }
  return p.filter((_, k) => keep[k])
}
