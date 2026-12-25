import { noise } from '../../battle/art'

/**
 * Gerador de copas de mata perene, todo procedural. As copas são pintadas numa grade, do fundo para a frente: cada uma é um
 * domo de pratos de folhagem voltados para cima, com luz do alto e da direita, barriga escura e um vão de sombra em volta.
 * O que vai para o svg são as curvas de nível dessa luz, um tom por nível: a mata fica massa contínua, sem milhares de nós.
 */

/** Matiz da copa. shoot é o broto acobreado, glade o verde-claro das clareiras; cherry e turning só acendem na estação deles. */
export const TINTS = ['blue', 'olive', 'shoot', 'glade', 'cherry', 'turning'] as const
export type Tint = (typeof TINTS)[number]
/** Porte da copa: domo largo, copa alta, topo chato e arbusto. */
export type Habit = 'dome' | 'tall' | 'flat' | 'shrub'
/**
 * Copa de centro (x, y) e raio r. tone, de -1 a 1, é quanto o relevo a volta para a luz; bond, de 0 a 1, quanto ela se funde
 * com as de trás numa massa só, sem o vão de sombra.
 */
export type Crown = { x: number; y: number; r: number; tone: number; tint?: Tint; habit?: Habit; bond?: number }
/**
 * Caminhos em meios px (desenhar sob scale(.5)): a silhueta, um grupo por nível de luz (levels, 0 a 1) e, por matiz, um por
 * nível de STEPS. Os matizes só são traçados quando pedidos: a cerejeira e a folha que vira custam só na estação delas.
 */
export type Grove = { levels: number[]; mass: string[]; tones: string[][]; tint: (name: Tint) => string[][] }

// O matiz comum é um véu só, onde há luz; os que mudam de cor com a estação têm os níveis de uma copa verde.
const [VEIL, WHOLE] = [[0.24], [0.15, 0.28, 0.42, 0.57]]
const STEPS: Record<Tint, number[]> = { blue: VEIL, olive: VEIL, shoot: VEIL, glade: VEIL, cherry: WHOLE, turning: WHOLE }

/*
 * Folhagem miúda: ruído em grumos numa telha de SIDE x SIDE que se repete. Pronta de uma vez, porque a grade a lê milhões
 * de vezes.
 */
const SIDE = 256
const lumps = (cell: number, seed: number) => {
  const n = SIDE / cell
  const knots = Array.from({ length: n * n }, (_, k) => noise(seed + (k % n) + Math.floor(k / n) * 71.7))
  const ease = Array.from({ length: cell }, (_, k) => (k / cell) ** 2 * (3 - (2 * k) / cell))
  return (x: number, y: number) => {
    const [i, j, u, v] = [Math.floor(x / cell), Math.floor(y / cell), ease[x % cell], ease[y % cell]]
    const [i1, j1] = [(i + 1) % n, (j + 1) % n]
    return (knots[j * n + i] * (1 - u) + knots[j * n + i1] * u) * (1 - v) + (knots[j1 * n + i] * (1 - u) + knots[j1 * n + i1] * u) * v
  }
}
const [coarse, fine] = [lumps(16, 3), lumps(8, 977)]
const GRAIN = new Float32Array(SIDE * SIDE).map((_, k) => coarse(k % SIDE, Math.floor(k / SIDE)) * 0.62 + fine(k % SIDE, Math.floor(k / SIDE)) * 0.38)
const grain = (x: number, y: number) => GRAIN[(Math.floor(y) & (SIDE - 1)) * SIDE + (Math.floor(x) & (SIDE - 1))]

// Meia largura e altura do domo, em raios.
const HABITS: Record<Habit, [number, number]> = { dome: [1, 0.9], tall: [0.8, 1.2], flat: [1.2, 0.6], shrub: [0.8, 0.6] }

/**
 * Sombra macia que as copas deitam no que está embaixo delas: um campo que cai de cada copa para fora, para baixo e para a
 * esquerda, desfiado pela folhagem, em curvas de nível para empilhar com pouca opacidade.
 */
export function cast(crowns: Crown[], [x0, y0, x1, y1]: [number, number, number, number], g: number, levels: number[]) {
  const nx = Math.ceil((x1 - x0) / g) + 1
  const ny = Math.ceil((y1 - y0) / g) + 1
  const dark = new Float32Array(nx * ny)
  crowns.forEach(({ x, y, r }) => {
    const reach = r * 1.7
    const [cx, cy] = [x - r * 0.35, y + r * 0.45]
    for (let j = Math.max(1, Math.ceil((cy - reach - y0) / g)); j <= Math.min(ny - 2, (cy + reach - y0) / g); j++) {
      for (let i = Math.max(1, Math.ceil((cx - reach - x0) / g)); i <= Math.min(nx - 2, (cx + reach - x0) / g); i++) {
        const [px, py] = [x0 + i * g, y0 + j * g]
        const fade = 1 - Math.hypot(px - cx, py - cy) / reach + (grain(px * 2.4, py * 2.4) - 0.5) * 0.5
        dark[j * nx + i] = Math.max(dark[j * nx + i], fade)
      }
    }
  })
  return contour(dark, levels, { nx, ny, x0, y0, g, from: new Int32Array(ny).fill(1), to: new Int32Array(ny).fill(nx - 2) }, 1.9)
}

/**
 * Pinta as copas (na ordem dada, do fundo para a frente) na janela [x0, y0, x1, y1], em grade de passo g px, e devolve as
 * curvas dos níveis de luz pedidos. slack é a folga da simplificação, em meios px: o peso cresce com os níveis e com o
 * inverso de g e de slack.
 */
export function grove(crowns: Crown[], [x0, y0, x1, y1]: [number, number, number, number], g: number, levels: number[], slack = 1.9): Grove {
  const nx = Math.ceil((x1 - x0) / g) + 1
  const ny = Math.ceil((y1 - y0) / g) + 1
  const light = new Float32Array(nx * ny)
  const cover = new Float32Array(nx * ny)
  const hue = new Uint8Array(nx * ny)
  const [from, to] = [new Int32Array(ny).fill(nx), new Int32Array(ny)]
  /*
   * Os dois laços de pintura vão em contas soltas, sem lista nem função por célula: são milhões. A beirada da grade nunca é
   * pintada: é ela que fecha os contornos.
   */
  const span = (c: number, r: number, o: number, n: number) => [
    Math.max(1, Math.ceil((c - r * 1.3 - o) / g)),
    Math.min(n - 2, Math.floor((c + r * 1.3 - o) / g)),
  ]
  // Sombra que a copa deita em volta.
  const shadow = (cx: number, cy: number, a: number, b: number, dark: number) => {
    const [i0, i1] = span(cx, a, x0, nx)
    const [j0, j1] = span(cy, b, y0, ny)
    for (let j = j0; j <= j1; j++) {
      const v = (y0 + j * g - cy) / b
      for (let i = i0; i <= i1; i++) {
        const u = (x0 + i * g - cx) / a
        const s = 2 - 1.7 * (u * u + v * v)
        if (s > 0) light[j * nx + i] *= 1 - dark * Math.min(1, s)
      }
    }
  }
  // Elipse de borda folhuda: soft é a dureza da borda e base a luz no meio. O resto vale para a copa toda: rough é o recorte das
  // folhas, sink a queda da luz para baixo (nos pufes, com o arredondado) e ox, oy e f o lugar e a escala da folhagem na telha.
  type Leafage = { rough: number; sink: number; puff: boolean; ox: number; oy: number; f: number; id: number }
  const lump = (cx: number, cy: number, a: number, b: number, soft: number, base: number, { rough, sink, puff, ox, oy, f, id }: Leafage) => {
    const [i0, i1] = span(cx, a, x0, nx)
    const [j0, j1] = span(cy, b, y0, ny)
    for (let j = j0; j <= j1; j++) {
      const v = (y0 + j * g - cy) / b
      const ty = (y0 + j * g) * f + oy
      from[j] = Math.min(from[j], i0)
      to[j] = Math.max(to[j], i1)
      const fall = base - sink * v - (puff ? 0.2 * v * v : 0)
      for (let i = i0; i <= i1; i++) {
        const u = (x0 + i * g - cx) / a
        const tx = (x0 + i * g) * f + ox
        const s = (1 - u * u - v * v + (grain(tx, ty) - 0.5) * rough) * soft + 0.5
        if (s <= 0) continue
        const l = puff ? Math.min(1, Math.max(0.04, fall + 0.08 * u + (grain(tx, ty) - grain(tx + 5, ty - 9)) * 0.4)) : fall
        const k = j * nx + i
        light[k] += (l - light[k]) * Math.min(1, s)
        cover[k] = Math.max(cover[k], Math.min(1, s))
        if (s > 0.5) hue[k] = id
      }
    }
  }
  crowns.forEach(({ x, y, r, tone, tint, habit = 'dome', bond = 0 }, n) => {
    const [w, h] = HABITS[habit].map((k) => k * r)
    const seed = n * 13.7
    // Na clareira os arbustos se fecham num tapete claro, sem vão escuro entre eles.
    const carpet = tint === 'glade'
    const id = tint ? TINTS.indexOf(tint) + 1 : 0
    const [ox, oy] = [noise(seed) * SIDE, noise(seed + 1) * SIDE]
    // Pufe de folhagem: cresce com a copa, entre uns 2 e 4 px; a árvore dominante tem mais pufes, não pufes maiores.
    const puff = Math.min(4.3, Math.max(1.9, r * 0.24))
    const f = 15 / puff
    shadow(x - r * 0.12, y + h * 0.12, w * 1.2, h * 1.15, carpet ? 0.3 : 0.85 - 0.6 * bond)
    const belly = { rough: 0.8, sink: carpet ? 0 : 0.06, puff: false, ox: 0, oy: 0, f, id }
    lump(x, y + h * 0.06, w * 0.94, h * 0.9, h / g / 2, carpet ? 0.42 : 0.11 + 0.09 * tone + 0.1 * bond * (1 + tone), belly)
    // Na árvore grande cada pufe tem mais sombra própria, para o topo não virar uma mancha lisa.
    const leafage = { rough: 0.7, sink: 0.3 + 0.22 * Math.min(1, Math.max(0, (r - 15) / 14)), puff: true, ox, oy, f, id }
    // Fileiras de pufes do cocuruto (t = 0) à saia (t = 1), que alargam como o domo; as de baixo são ralas e deixam ver o escuro.
    const rows = Math.max(2, Math.round((h * 1.55) / puff / 1.05))
    for (let j = 0; j < rows; j++) {
      const t = (j + 0.3) / rows
      const half = w * Math.sqrt(1 - (1 - t) ** 2) * (t > 0.8 ? 0.94 : 1)
      const count = Math.max(1, Math.round((half * 2) / puff / 1.75))
      for (let i = 0; i < count; i++) {
        const m = seed + j * 5.3 + i * 1.9
        if (noise(m + 2.1) < (t - 0.3) * 0.5) continue
        const side = count > 1 ? (i / (count - 1)) * 2 - 1 : (noise(m) - 0.5) * 0.6
        const size = puff * (0.72 + noise(m + 0.3) * 0.6)
        const cx = x + side * Math.max(0, half - puff * 0.7) + (noise(m + 0.9) - 0.5) * puff * 0.9
        const cy = y - h * (0.88 - 1.36 * t) + side * side * h * 0.2 + (noise(m + 1.2) - 0.5) * puff * 1.3
        const base = 0.62 - (0.46 - 0.16 * bond) * t + 0.15 * side + 0.34 * tone + (noise(m + 1.5) - 0.5) * (0.12 + (0.02 * r) / puff)
        lump(cx, cy, size * 1.4, size * 0.7, size / g / 1.7, base, leafage)
      }
    }
  })
  const lines = (v: Float32Array, steps: number[]) => contour(v, steps, { nx, ny, x0, y0, g, from, to }, slack)
  // Furo pequeno na silhueta fica fechado: na crista ele abriria um buraco de céu no meio da copa.
  const mass = contour(cover, [0.5], { nx, ny, x0, y0, g, from, to }, slack, 160)[0]
  const made: Partial<Record<Tint, string[][]>> = {}
  const tint = (name: Tint) => {
    if (made[name]) return made[name]
    // cover já deu a silhueta: serve de rascunho para a luz só das copas deste matiz.
    const id = TINTS.indexOf(name) + 1
    for (let k = 0; k < cover.length; k++) cover[k] = hue[k] === id ? light[k] : 0
    return (made[name] = lines(cover, STEPS[name]))
  }
  return { levels, mass, tones: lines(light, levels), tint }
}

// Número precedido de espaço, se não for negativo. Os miúdos, quase todos, saem de uma tabela.
const TEXT = Array.from({ length: 257 }, (_, k) => (k < 128 ? `${k - 128}` : ` ${k - 128}`))
const sep = (n: number) => TEXT[n + 128] ?? (n < 0 ? `${n}` : ` ${n}`)

// A grade: tamanho, origem e passo, e a primeira e a última coluna pintadas em cada linha.
type Window = { nx: number; ny: number; x0: number; y0: number; g: number; from: Int32Array; to: Int32Array }
// Lados por onde cada contorno já passou, um bit por lado da célula, e, acima deles, o caminho em que ele foi parar (contado de
// 1). Serve a todas as chamadas: cada nível limpa os seus.
let seen = new Int32Array(0)

/*
 * Regiões onde o campo v passa de cada nível de steps, em contornos fechados (marching squares, andando de célula em célula
 * pelo lado em que o contorno entra). Cada laço começa por um m relativo ao começo do anterior, em meios px inteiros: um
 * terço do peso de coordenadas absolutas. Ilhas de menos de uns 2 px² ficam de fora, e furos de menos de pit px². Também aqui tudo em números soltos: são
 * centenas de milhares de pontos.
 */
function contour(v: Float32Array, steps: number[], { nx, ny, x0, y0, g, from, to }: Window, slack: number, pit = 0) {
  if (seen.length < v.length) seen = new Int32Array(v.length)
  // As células que cada nível corta, numa varredura só, e em cada linha só entre a primeira e a última que as copas tocaram.
  const cells = steps.map((): number[] => [])
  for (let j = 0; j < ny - 1; j++) {
    const last = j * nx + Math.max(to[j], to[j + 1])
    for (let k = j * nx + Math.min(from[j], from[j + 1]) - 1; k <= last; k++) {
      const high = Math.max(v[k], v[k + 1], v[k + nx], v[k + nx + 1])
      if (high < steps[0]) continue
      const low = Math.min(v[k], v[k + 1], v[k + nx], v[k + nx + 1])
      for (let s = 0; steps[s] <= high; s++) if (low < steps[s]) cells[s].push(k)
    }
  }
  // Cantos da célula no sentido horário e a vizinha de cada lado (de cima, da direita, de baixo, da esquerda).
  const [corner, beside] = [[0, 1, nx + 1, nx], [-nx, 1, nx, -1]]
  const [px, py]: number[][] = [[], []]
  return steps.map((t, s) => {
    const out = ['']
    // O começo do último laço de cada caminho.
    const [fromX, fromY] = [[0], [0]]
    // Traça o laço que sai pelo lado n0 da célula k0, só com os pontos necessários: um ponto fica quando a área varrida desde o
    // último guardado (swept) passa da folga. Medir só o desvio de cada ponto deixaria um arco suave virar corda.
    const trace = (k0: number, n0: number) => {
      // k0 é a primeira célula do laço: se o canto de cima dela já está na região, o laço é um furo, e tem de ir no mesmo caminho
      // da massa que o contém (o primeiro contorno à esquerda), senão seria pintado cheio. Caminhos de até uns 16 mil
      // caracteres, fora os furos: um só, enorme, custa caro para o navegador rasterizar.
      const hole = v[k0] >= t
      let c = out.length - 1
      if (hole) {
        let left = k0 - 1
        while (left > 0 && !(seen[left] >> 4)) left--
        c = Math.max(0, (seen[left] >> 4) - 1)
      } else if (out[c].length > 16000) {
        c = out.push('') - 1
        fromX.push(0)
        fromY.push(0)
      }
      let [k, n, i, j] = [k0, n0, k0 % nx, Math.floor(k0 / nx)]
      let [size, kept, lastX, lastY, area, swept] = [0, 1, 0, 0, 0, 0]
      for (;;) {
        const a = v[k + corner[n]] - t
        const b = v[k + corner[(n + 1) & 3]] - t
        const f = a / (a - b)
        const x = Math.round((x0 + (i + (n === 0 ? f : n === 1 ? 1 : n === 2 ? 1 - f : 0)) * g) * 2) | 0
        const y = Math.round((y0 + (j + (n === 0 ? 0 : n === 1 ? f : n === 2 ? 1 : 1 - f)) * g) * 2) | 0
        if (size > 1) {
          const dx = x - px[kept - 1]
          const dy = y - py[kept - 1]
          swept += dx * (lastY - py[kept - 1]) - dy * (lastX - px[kept - 1])
          if (swept * swept > (1.95 * slack) ** 2 * (dx * dx + dy * dy)) {
            px[kept] = lastX
            py[kept++] = lastY
            swept = 0
          }
        }
        if (size > 0 && k === k0 && n === n0) break
        if (size++ === 0) {
          px[0] = x
          py[0] = y
        }
        lastX = x
        lastY = y
        seen[k] = (seen[k] & 15) | (1 << n) | ((c + 1) << 4)
        let side = (n + 3) & 3
        while (v[k + corner[side]] >= t) side = (side + 3) & 3
        k += beside[side]
        i += side === 1 ? 1 : side === 3 ? -1 : 0
        j += side === 2 ? 1 : side === 0 ? -1 : 0
        n = (side + 2) & 3
      }
      for (let e = 0, m = kept - 1; e < kept; m = e++) area += px[m] * py[e] - py[m] * px[e]
      if (size < 3 || Math.abs(area) < 22 || (hole && Math.abs(area) < 8 * pit)) return
      // Cada ponto vira o controle de uma quadrática entre os meios dos vizinhos: folhagem arredondada, sem facetas.
      let ax = (px[kept - 1] + px[0] + 1) >> 1
      let ay = (py[kept - 1] + py[0] + 1) >> 1
      let d = `m${ax - fromX[c]}${sep(ay - fromY[c])}q${px[0] - ax}`
      fromX[c] = ax
      fromY[c] = ay
      for (let e = 0; e < kept; e++) {
        const after = e + 1 < kept ? e + 1 : 0
        const bx = (px[e] + px[after] + 1) >> 1
        const by = (py[e] + py[after] + 1) >> 1
        d += (e ? sep(px[e] - ax) : '') + sep(py[e] - ay) + sep(bx - ax) + sep(by - ay)
        ax = bx
        ay = by
      }
      out[c] += `${d}z`
    }
    for (const k of cells[s]) {
      for (let n = 0; n < 4; n++) if (v[k + corner[n]] >= t && v[k + corner[(n + 1) & 3]] < t && !(seen[k] & (1 << n))) trace(k, n)
    }
    for (const k of cells[s]) seen[k] = 0
    return out.filter(Boolean)
  })
}
