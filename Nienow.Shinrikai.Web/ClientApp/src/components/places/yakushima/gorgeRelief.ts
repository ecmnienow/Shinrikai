import { noise, type Pt } from '../../battle/art'

/**
 * Relevo pintado: a rocha é um campo de alturas (para quem olha) montado com sólidos e fendas desenhados à mão, iluminado
 * pelo céu e cortado em faixas de valor, cada uma um path. É o que dá volume contínuo sem filtro nem imagem.
 */
export interface Solid {
  poly: Pt[]
  /** Altura no centro e quanto ela muda por px à direita e para baixo (positivo para baixo = face virada para o céu). */
  h: number
  tilt: Pt
  /** Raio do canto arredondado. */
  round?: number
  /** Facetas: altura do ressalto e tamanho e giro do bloco. */
  crag?: number
  cell?: [number, number, number]
  /** 0 = parede fria e molhada, 1 = granito rosado. */
  warm?: number
  /** Quanto o escorrido e o musgo escuro manchem o rosado. */
  stain?: number
  tone?: number
  /** Escorrido: direção em graus e força. */
  grain?: [number, number]
  /** Semente do ruído; sem ela, a ordem na lista. */
  seed?: number
}
export type Crack = [line: Pt[], width: number, depth: number]
export interface Field { x0: number; y0: number; step: number; w: number; h: number; value: Float32Array; warm: Float32Array; mask: Float32Array }

// Ruído de tabela: o do art.ts pede um seno por amostra, e aqui são milhões.
const TABLE = Float32Array.from({ length: 4096 }, (_, i) => noise(i + 0.5))
const node = (i: number, j: number, seed: number) => TABLE[(i * 73 + j * 1013 + seed * 389) & 4095]
const ease = (t: number) => t * t * (3 - 2 * t)
const soft = (x: number, y: number, seed: number) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = ease(x - i)
  const v = ease(y - j)
  return (node(i, j, seed) * (1 - u) + node(i + 1, j, seed) * u) * (1 - v) + (node(i, j + 1, seed) * (1 - u) + node(i + 1, j + 1, seed) * u) * v
}
/** Ruído suave de média zero (-1 a 1), com oitavas. */
export const grit = (x: number, y: number, seed: number, octaves = 3) => {
  let sum = 0
  let total = 0
  for (let k = 0, amp = 1, f = 1; k < octaves; k++, amp *= 0.55, f *= 2) {
    sum += (soft(x * f, y * f, seed + k * 17) * 2 - 1) * amp
    total += amp
  }
  return sum / total
}
/** Calcula na primeira chamada e guarda: nada pesa no import. */
export const once = <T,>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
// Quadrado da distância ao segmento ab.
const toSegment = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  const u = x - ax - dx * t
  const v = y - ay - dy * t
  return u * u + v * v
}
const within = (poly: Pt[], x: number, y: number) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit
  }
  return hit
}
const toEdge = (poly: Pt[], x: number, y: number) => {
  let near = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) near = Math.min(near, toSegment(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]))
  return Math.sqrt(near)
}
/** Distância até a borda do polígono: positiva dentro, negativa fora. */
export const depthIn = (poly: Pt[], x: number, y: number) => (within(poly, x, y) ? toEdge(poly, x, y) : -toEdge(poly, x, y))
// Quanto o plano se dobra em (x, y) antes de medir: nenhuma aresta sai reta.
const bend = (x: number, y: number, coarse: number, fine: number) => grit(x / 11, y / 11, coarse, 2) * 3.2 + grit(x / 3, y / 3, fine, 1) * 0.9
/** Ponto do plano dobrado: serve a quem precisa da silhueta de um sólido sem montar o campo. */
export const bent = (x: number, y: number, seed: number): Pt => [x + bend(x, y, seed, seed + 3), y + bend(x, y, seed + 7, seed + 9)]
// Bloco (célula irregular) em que o ponto cai: [semente, dx, dy] em relação ao centro dele.
const block = (u: number, v: number, seed: number) => {
  const i = Math.floor(u)
  const j = Math.floor(v)
  let best = [0, 0, 0]
  let near = Infinity
  for (let a = i - 1; a <= i + 1; a++) {
    for (let b = j - 1; b <= j + 1; b++) {
      const dx = u - a - node(a, b, seed)
      const dy = v - b - node(a, b, seed + 5)
      const d = Math.max(Math.abs(dx), Math.abs(dy)) + Math.sqrt(dx * dx + dy * dy) * 0.4
      if (d < near) {
        near = d
        best = [(a * 73 + b * 1013) & 4095, dx, dy]
      }
    }
  }
  return best
}

const RAD = Math.PI / 180
const LIGHT = [0.5, -0.68, 0.54]
// Direções do céu aberto (peso, dx, dy): mais luz do alto à direita.
const SKY = [[0.1, -0.7, -0.7], [0.2, -0.25, -0.97], [0.3, 0.3, -0.95], [0.25, 0.72, -0.7], [0.15, 1, -0.1]]
const REACH = [1.5, 3, 6, 11, 19]
// Lado da telha que lista os sólidos por perto, e moldura do campo de alturas: o alcance da busca por céu.
const TILE = 12
const PAD = 20
const mean = (v: number[]) => v.reduce((a, b) => a + b) / v.length

export function relief([x0, y0, x1, y1]: number[], solids: Solid[], cracks: Crack[], seed: number, warp = 1): Field {
  const w = x1 - x0 + 1
  const h = y1 - y0 + 1
  const W = w + PAD * 2
  const height = new Float32Array(W * (h + PAD * 2)).fill(-40)
  const [tone, value, warm, mask, cut] = Array.from({ length: 5 }, () => new Float32Array(w * h))
  value.fill(-9)
  const parts = solids.map(({ poly, h: base, tilt, round = 2, crag = 0, cell = [12, 12, 0],
    warm: pink = 0, stain = 0.4, tone: albedo = 0.5, grain = [90, 0.2], seed: own }, k) => {
    const [xs, ys] = [poly.map((p) => p[0]), poly.map((p) => p[1])]
    return {
      poly, base, tx: tilt[0], ty: tilt[1], round, crag, pink, stain, albedo, wash: grain[1], own: own ?? k,
      left: Math.min(...xs) - 2, top: Math.min(...ys) - 2, right: Math.max(...xs) + 2, bottom: Math.max(...ys) + 2, cx: mean(xs), cy: mean(ys),
      cw: cell[0], ch: cell[1], c: Math.cos(cell[2] * RAD), s: Math.sin(cell[2] * RAD), gc: Math.cos(grain[0] * RAD), gs: Math.sin(grain[0] * RAD),
    }
  })
  const tiles = Array.from({ length: Math.ceil(h / TILE) }, (_, j) => Array.from({ length: Math.ceil(w / TILE) }, (_, i) => {
    const [x, y, slack] = [x0 + i * TILE, y0 + j * TILE, warp * 4.1]
    return parts.filter((p) => p.left < x + TILE + slack && p.right > x - slack && p.top < y + TILE + slack && p.bottom > y - slack).reverse()
  }))
  for (let j = 0, q = 0; j < h; j++) {
    const row = tiles[Math.floor(j / TILE)]
    for (let i = 0; i < w; i++, q++) {
      const near = row[Math.floor(i / TILE)]
      mask[q] = -3
      if (!near.length) continue
      const px = x0 + i
      const py = y0 + j
      const x = px + bend(px, py, seed, seed + 3) * warp
      const y = py + bend(px, py, seed + 7, seed + 9) * warp
      let p: (typeof parts)[number] | undefined
      for (let n = 0; n < near.length && !p; n++) {
        const c = near[n]
        if (x > c.left && x < c.right && y > c.top && y < c.bottom && within(c.poly, x, y)) p = c
      }
      if (!p) {
        for (const n of near) if (x > n.left && x < n.right && y > n.top && y < n.bottom) mask[q] = Math.max(mask[q], -toEdge(n.poly, x, y))
        continue
      }
      const curl = 1 - Math.min(1, toEdge(p.poly, x, y) / p.round)
      let z = p.base + (x - p.cx) * p.tx + (y - p.cy) * p.ty - p.round * curl * curl
      let shine = p.albedo
      if (p.crag) {
        const [id, u, v] = block((x * p.c + y * p.s) / p.cw, (y * p.c - x * p.s) / p.ch, seed + p.own)
        const r2 = TABLE[(id + 7) & 4095]
        z += p.crag * (TABLE[id] + u * (r2 - 0.5) * 2.4 + v * (TABLE[(id + 19) & 4095] - 0.35) * 2.4)
        shine *= 0.88 + r2 * 0.24
      }
      const streak = grit((y * p.gc - x * p.gs) / 2.6, (x * p.gc + y * p.gs) / 34, seed + p.own * 3)
      height[(j + PAD) * W + i + PAD] = z + streak * p.wash * 1.8 + grit(px / 8, py / 8, seed + 21, 2) * 0.42 + grit(px / 1.7, py / 1.7, seed + 23,
        1) * 0.11
      tone[q] = shine * (1 + streak * p.wash * 1.5 + grit(px / 16, py / 16, seed + 31, 2) * 0.24 + grit(px / 4, py / 4, seed + 37, 2) * 0.1)
      warm[q] = p.pink && p.pink + (streak * 0.9 + grit(px / 13, py / 13, seed + 41, 2) * 0.7) * p.stain
      mask[q] = 3
      value[q] = 0
    }
  }
  const row = (y: number) => Math.max(0, Math.min(h - 1, Math.round(y - y0)))
  const column = (x: number) => Math.max(0, Math.min(w - 1, Math.round(x - x0)))
  for (const [line, width, depth] of cracks) {
    for (let e = 1; e < line.length; e++) {
      const [[ax, ay], [bx, by]] = [line[e - 1], line[e]]
      const pad = width * 2 + 3
      for (let j = row(Math.min(ay, by) - pad); j <= row(Math.max(ay, by) + pad); j++) {
        for (let i = column(Math.min(ax, bx) - pad); i <= column(Math.max(ax, bx) + pad); i++) {
          // O desvio do ruído nunca passa de 2,2 px: longe disso a fenda não chega.
          if (toSegment(x0 + i, y0 + j, ax, ay, bx, by) > (pad + 1) ** 2) continue
          const [px, py] = [x0 + i, y0 + j]
          const d = toSegment(px + grit(px / 7, py / 7, seed + 51, 2) * 2.2, py + grit(px / 7, py / 7, seed + 53, 2) * 2.2, ax, ay, bx, by)
          // max, e não soma: nas emendas dos trechos a fenda não aprofunda em dobro.
          cut[j * w + i] = Math.max(cut[j * w + i], depth * Math.exp(-d / (width * width)))
        }
      }
    }
  }
  for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) height[(j + PAD) * W + i + PAD] -= cut[q]
  const rays = Int32Array.from(SKY.flatMap(([, dx, dy]) => REACH.map((r) => Math.round(dy * r) * W + Math.round(dx * r))))
  const slope = (d: number) => Math.max(-3, Math.min(3, d / 2))
  for (let j = 0, q = 0; j < h; j++) {
    for (let i = 0; i < w; i++, q++) {
      if (value[q] < 0) continue
      const at = (j + PAD) * W + i + PAD
      const z = height[at]
      const gx = slope(height[at + 1] - height[at - 1])
      const gy = slope(height[at + W] - height[at - W])
      const lit = Math.max(0, (-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / Math.sqrt(gx * gx + gy * gy + 1))
      // Quanto de céu cada ponto vê: é o que escurece os tetos, as fendas e os vãos entre blocos.
      let open = 0
      for (let k = 0, n = 0; k < SKY.length; k++) {
        let wall = 0
        for (let r = 0; r < REACH.length; r++, n++) {
          const rise = (height[at + rays[n]] - z) / REACH[r]
          if (rise > wall) wall = rise
        }
        open += SKY[k][0] / (1 + wall * wall * 3.4 + wall * 0.7)
      }
      const wet = (1 - Math.min(1, warm[q])) * 0.8 * Math.max(0, lit - 0.6)
      value[q] = open * (tone[q] * (0.1 + 1.25 * lit) + wet)
    }
  }
  // Duas casas para fora da silhueta: quem corta a faixa é a máscara, e nenhuma borda acesa ganha contorno escuro.
  for (let pass = 0; pass < 2; pass++) {
    const from = value.slice()
    for (let q = w + 1; q < w * h - w - 1; q++) {
      if (from[q] > -1 || mask[q] < -2.5) continue
      let count = 0
      let light = 0
      let pink = 0
      for (let k = 0; k < 4; k++) {
        const n = q + (k < 2 ? k * 2 - 1 : (k * 2 - 5) * w)
        if (from[n] < -1) continue
        count++
        light += from[n]
        pink += warm[n]
      }
      if (!count) continue
      value[q] = light / count
      warm[q] = pink / count
    }
  }
  return { x0, y0, step: 1, w, h, value, warm, mask }
}

/** Uma faixa por nível: os contornos fechados de f >= nível dentro de mask >= 0 (marching squares), já como atributo d compacto. */
export function bands({ x0, y0, step, w, h }: Pick<Field, 'x0' | 'y0' | 'step' | 'w' | 'h'>, f: Float32Array, levels: number[],
  mask: Float32Array, least = 4, slack = 0.42) {
  const [W, H] = [w + 2, h + 2]
  // Moldura de fora: todo contorno fecha dentro da grade.
  const v = new Float32Array(W * H).fill(-9)
  const m = new Float32Array(W * H).fill(-9)
  for (let j = 0; j < h; j++) {
    v.set(f.subarray(j * w, (j + 1) * w), (j + 1) * W + 1)
    m.set(mask.subarray(j * w, (j + 1) * w), (j + 1) * W + 1)
  }
  // Células que cada nível corta, achadas numa passada só: os níveis entre o menor e o maior canto.
  const cells: number[][] = levels.map(() => [])
  for (let j = 0; j < H - 1; j++) {
    for (let q = j * W; q < j * W + W - 1; q++) {
      if (m[q] < 0 && m[q + 1] < 0 && m[q + W] < 0 && m[q + W + 1] < 0) continue
      let low = Infinity
      let high = -Infinity
      for (let k = 0; k < 4; k++) {
        const n = q + (k & 1) + (k > 1 ? W : 0)
        if (m[n] < 0) low = -Infinity
        else {
          if (v[n] < low) low = v[n]
          if (v[n] > high) high = v[n]
        }
      }
      for (let k = 0; k < levels.length && levels[k] <= high; k++) if (levels[k] > low) cells[k].push(q)
    }
  }
  // Lados: 2q = o que sai do nó q para a direita, 2q + 1 = o que desce dele. next liga cada saída da região à entrada seguinte.
  const next = new Int32Array(W * H * 2).fill(-1)
  // Canto k da célula q (0 a 3, em volta dela) e o lado que vai dele ao seguinte.
  const turn = [0, 1, W + 1, W]
  const side = [0, 3, 2 * W, 1]
  return levels.map((level, l) => {
    const at = (n: number) => Math.min((v[n] - level) * 25, m[n])
    const starts: number[] = []
    for (const q of cells[l]) {
      let ring = 0
      for (let k = 0; k < 4; k++) if (v[q + turn[k]] >= level && m[q + turn[k]] >= 0) ring |= 1 << k
      for (let k = 0; k < 4; k++) {
        if (!((ring >> k) & 1) || (ring >> ((k + 1) & 3)) & 1) continue
        let n = k + 1
        while ((ring >> (n & 3)) & 1 || !((ring >> ((n + 1) & 3)) & 1)) n++
        next[2 * q + side[k]] = 2 * q + side[n & 3]
        starts.push(2 * q + side[k])
      }
    }
    let d = ''
    for (const start of starts) {
      if (next[start] < 0) continue
      const loop: number[] = []
      let area = 0
      for (let id = start; next[id] >= 0; ) {
        const q = id >> 1
        const down = id & 1
        const here = at(q)
        const t = here / (here - at(q + (down ? W : 1)))
        const x = (q % W) - 1 + (down ? 0 : t)
        const y = Math.floor(q / W) - 1 + (down ? t : 0)
        const n = loop.length
        if (n) area += (loop[n - 2] - loop[0]) * (y - loop[1]) - (x - loop[0]) * (loop[n - 1] - loop[1])
        loop.push(x, y)
        const to = next[id]
        next[id] = -1
        id = to
      }
      if (Math.abs(area) * step * step > least * 2) d += outline(loop, x0, y0, step, slack / step)
    }
    return d
  })
}

// Décimos de px em texto, sem o zero da esquerda; os passos curtos, quase todos, saem da tabela.
const tenths = (n: number) => `${n / 10}`.replace(/^(-?)0\./, '$1.')
const SHORT = Array.from({ length: 401 }, (_, k) => tenths(k - 200))
const short = (n: number) => SHORT[n + 200] ?? tenths(n)
/** Contorno fechado (x, y, x, y...) em coordenadas relativas de uma casa, sem os pontos quase alinhados. */
function outline(loop: number[], x0: number, y0: number, step: number, slack: number) {
  const px = (k: number) => Math.round((x0 + loop[k] * step) * 10)
  const py = (k: number) => Math.round((y0 + loop[k + 1] * step) * 10)
  let x = px(0)
  let y = py(0)
  let d = `M${x / 10} ${y / 10}l`
  let kept = 1
  for (let k = 2, from = 0; k < loop.length; k += 2) {
    const to = k + 2 < loop.length ? k + 2 : 0
    let off = k - from > 14
    for (let m = from + 2; m <= k && !off; m += 2) off = toSegment(loop[m], loop[m + 1], loop[from], loop[from + 1], loop[to], loop[to + 1]) > slack * slack
    if (!off) continue
    from = k
    const dx = px(k) - x
    const dy = py(k) - y
    d += (kept > 1 && dx >= 0 ? ' ' : '') + short(dx) + (dy >= 0 ? ' ' : '') + short(dy)
    x += dx
    y += dy
    kept++
  }
  return kept < 3 ? '' : `${d}z`
}
