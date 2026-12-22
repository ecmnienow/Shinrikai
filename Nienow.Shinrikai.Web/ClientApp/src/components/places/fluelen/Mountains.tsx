import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { PALETTE, PEAK, SNOW, WATER, type Season } from './layout'

/**
 * Montanhas, vale e margem de lá. No meio, o Gitschen (2513 m), que sobe direto da água: mata escura em dois terços da
 * encosta, clareiras de pasto, e o terço de cima em calcário fendido; atrás do flanco direito dele, as cristas do
 * Isenthal. À esquerda, o vale do Reuss em planos (o contraforte de mata, a crista do Bälmeten, o Bristen no fundo), cada
 * um mais claro e mais azul que o da frente, e ao pé deles a planície com Altdorf.
 *
 * Cada maciço é um campo de alturas (costelas que descem em leque do cume e se bifurcam encosta abaixo, as copas da
 * mata, as fendas da rocha) iluminado por um sol só, no alto e à esquerda. O que se pinta são as curvas de nível da luz:
 * cinco tons por material (mata, pasto, relva alpina, rocha, neve), cada um recortado dentro da máscara do material, que
 * sai do mesmo campo. Assim a mata é massa com lado de luz e de sombra, e a neve assenta onde o relevo a segura.
 *
 * Nada anima: a camada da terra é congelada na troca de estação, e o lago espelha o grupo fl-mountains.
 */

const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
// Degrau macio de a até b (b pode ser menor que a: aí desce).
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Sorteio por nó da grade (0 a 1), em contas de inteiro: os campos pedem milhões deles, e o seno de noise pesa.
const hash = (n: number) => {
  let h = Math.imul(n ^ (n >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
// Ruído contínuo em duas dimensões (0 a 1) e duas oitavas dele somadas.
const smooth2 = (x: number, y: number, seed: number) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = ease(0, 1, x - i)
  const v = ease(0, 1, y - j)
  const k = seed + i + j * 1013
  return (hash(k) * (1 - u) + hash(k + 1) * u) * (1 - v) + (hash(k + 1013) * (1 - u) + hash(k + 1014) * u) * v
}
const fbm = (x: number, y: number, seed: number) => (smooth2(x, y, seed) + smooth2(x * 2, y * 2, seed + 97) / 2) / 1.5

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno aberto e macio: cada ponto vira o controle de uma quadrática entre os meios dos vizinhos.
const soft = (p: Pt[]) => `M${pt(p[0])}${p.slice(1, -1).map((q, i) => `Q${pt(q)} ${pt(mid(q, p[i + 2]))}`).join('')}L${pt(p[p.length - 1])}`
const poly = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
// Altura da polilinha em x.
const lineAt = (l: Pt[], x: number) => {
  const k = l.findIndex(([px]) => px >= x)
  if (k <= 0) return l[k < 0 ? l.length - 1 : 0][1]
  const [[x0, y0], [x1, y1]] = [l[k - 1], l[k]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}
// Casinha de longe, de pé em p: a parede, a face dela na sombra e o telhado em duas águas.
const wall = ([x, y]: Pt, w: number, h: number) => `M${num(x)} ${num(y)}h${num(w)}v${num(-h)}h${num(-w)}Z`
const side = ([x, y]: Pt, w: number, h: number) => wall([x + w * 0.62, y], w * 0.38, h)
const gable = ([x, y]: Pt, w: number, h: number, r = 0.7) => `M${num(x - 0.5)} ${num(y - h)}h${num(w + 1)}l${num(-w / 2 - 0.5)} ${num(-h * r)}Z`

/* ------------------------------------------------------------ Campos ------------------------------------------------------------ */

// Valores amostrados numa grade de passo g a partir de (x0, y0).
type Field = { x0: number; y0: number; g: number; nx: number; ny: number; v: Float32Array }
const field = (x0: number, y0: number, x1: number, y1: number, g: number, f: (x: number, y: number) => number): Field => {
  const nx = Math.ceil((x1 - x0) / g) + 1
  const ny = Math.ceil((y1 - y0) / g) + 1
  return { x0, y0, g, nx, ny, v: Float32Array.from({ length: nx * ny }, (_, k) => f(x0 + (k % nx) * g, y0 + Math.floor(k / nx) * g)) }
}
const derive = (F: Field, f: (v: number, k: number, x: number, y: number) => number): Field => ({ ...F, v: F.v.map((v, k) => f(v, k, F.x0 + (k % F.nx) * F.g, F.y0 + Math.floor(k / F.nx) * F.g)) })
const sample = ({ x0, y0, g, nx, ny, v }: Field, x: number, y: number) => {
  const fx = clamp((x - x0) / g, 0, nx - 1.001)
  const fy = clamp((y - y0) / g, 0, ny - 1.001)
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const k = j * nx + i
  return (v[k] * (1 - fx + i) + v[k + 1] * (fx - i)) * (1 - fy + j) + (v[k + nx] * (1 - fx + i) + v[k + nx + 1] * (fx - i)) * (fy - j)
}

/*
 * Região onde o campo é positivo, em contornos fechados (marching squares com os trechos encadeados): cada célula de
 * borda dá um trecho, do lado em que o contorno sai da região ao lado em que entra, e o lado de chegada de um é o de
 * partida do vizinho. Fora da grade o campo vale como negativo, então todo contorno fecha. Ilhas de menos de min pontos
 * ficam de fora: é o que impede a mata de virar pontilhado.
 */
const CORNERS: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]]
function contour({ x0, y0, g, nx, ny, v }: Field, min = 6) {
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1e6 : v[j * nx + i])
  const w = nx + 2
  const next = new Map<number, [number, number, number]>()
  for (let j = -1; j < ny; j++) {
    for (let i = -1; i < nx; i++) {
      const inside = at(i, j) >= 0
      if (at(i + 1, j) >= 0 === inside && at(i + 1, j + 1) >= 0 === inside && at(i, j + 1) >= 0 === inside) continue
      const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
      // Lados da célula no sentido horário (de cima, da direita, de baixo, da esquerda), com o número que têm na grade.
      const node = (j + 1) * w + i + 1
      const id = [2 * node, 2 * node + 3, 2 * (node + w), 2 * node + 1]
      for (let n = 0; n < 4; n++) {
        const [a, b] = [c[n], c[(n + 1) % 4]]
        if (a < 0 || b >= 0) continue
        let m = n
        while (c[(m + 3) % 4] >= 0) m = (m + 3) % 4
        const f = a / (a - b)
        const [[ax, ay], [bx, by]] = [CORNERS[n], CORNERS[(n + 1) % 4]]
        next.set(id[n], [id[(m + 3) % 4], Math.round((x0 + (i + ax + (bx - ax) * f) * g) * 2) / 2, Math.round((y0 + (j + ay + (by - ay) * f) * g) * 2) / 2])
      }
    }
  }
  const out: string[] = []
  for (const start of next.keys()) {
    const loop: Pt[] = []
    let e = start
    for (let hop = next.get(e); hop; hop = next.get(e)) {
      next.delete(e)
      e = hop[0]
      if (hop[1] !== loop[loop.length - 1]?.[0] || hop[2] !== loop[loop.length - 1]?.[1]) loop.push([hop[1], hop[2]])
    }
    if (loop.length < min) continue
    // Sai o ponto que está quase na reta entre o último que ficou e o seguinte: metade do caminho, sem mudar o desenho.
    const path = loop.slice(0, 1)
    loop.slice(1).forEach(([x, y], n) => {
      const [[ax, ay], [bx, by]] = [path[path.length - 1], loop[n + 2] ?? loop[0]]
      if (Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) > 0.35 * Math.hypot(bx - ax, by - ay)) path.push([x, y])
    })
    // Laço que a simplificação reduziu a menos de um triângulo não tem área (e "l" sem números é caminho inválido).
    if (path.length < 3) continue
    out.push(`M${path[0][0]} ${path[0][1]}l${path.slice(1).map(([x, y], n) => `${x - path[n][0]} ${y - path[n][1]}`).join(' ')}z`)
  }
  return out.join('')
}

/* ------------------------------------------------------------ Maciços ------------------------------------------------------------ */

const BASE = WATER + 8
// O sol, no alto e à esquerda: quanto de luz pega a superfície de inclinações hx e hy (a altura cresce para quem olha).
const sun = (hx: number, hy: number) => (0.62 * hx + 0.48 * hy + 0.62) / Math.hypot(hx, hy, 1)
// Limiares de luz dos tons: sombra, sombra funda, luz e luz cheia (o tom de base fica entre a sombra e a luz).
const LEVELS = [0.56, 0.4, -0.72, -0.86]

// Clareira de pasto: centro e raios.
type Glade = [x: number, y: number, rx: number, ry: number]
type Spec = {
  crest: Pt[]
  base?: number
  // De onde as costelas descem em leque, quantas cabem num radiano e o passo da grade.
  apex: Pt
  ribs: number
  g: number
  seed: number
  // Orla de cima da mata (acima dela é rocha), altura dos dentes da crista e tamanho das copas ao pé (0: longe demais).
  tree: Pt[]
  jag: number
  grain: number
  form?: (x: number, y: number) => number
  glades?: Glade[]
  // Até onde (em y) a neve desce, por estação.
  snow: number[]
}

function massif({ crest, base = BASE, apex, ribs, g, seed, tree, jag, grain, form, glades = [], snow }: Spec) {
  const [x0, x1] = [crest[0][0], crest[crest.length - 1][0]]
  const y0 = Math.min(...crest.map(([, y]) => y)) - jag - 4
  const edge = (x: number) => lineAt(tree, x) + 44 * (smooth2(x / 60, 0, seed + 1) - 0.5)
  // Contra o céu a rocha sai em dentes desiguais e a mata, em copas miúdas.
  const top = (x: number) => lineAt(crest, x) - jag * ease(0, 24, edge(x) - lineAt(crest, x)) * (smooth2(x / 13, 0, seed + 2) + 0.5 * smooth2(x / 4, 0, seed + 3) - 0.75) - 1.6 * smooth2(x / 3.5, 0, seed + 4) - 7 * (smooth2(x / 34, 0, seed + 18) - 0.5)
  const tops = Float32Array.from({ length: x1 - x0 + 1 }, (_, i) => top(x0 + i))
  const body = `M${x0} ${base}${Array.from(tops, (y, i) => (i % 2 ? '' : `L${x0 + i} ${num(y)}`)).join('')}L${x1} ${base}Z`

  /*
   * Costelas em coordenadas polares em volta do ápice: ruído em cristas ao longo do ângulo, esticado no raio; cada oitava
   * tem o dobro de costelas e só entra onde elas já têm largura para aparecer, então o relevo se bifurca encosta abaixo.
   * O ângulo vem torto pelo ruído, para nenhuma descer reta como prega de saia. ridges devolve a altura de cada oitava
   * (cheia no fio, zero no sulco).
   */
  const ridges = (x: number, y: number) => {
    const d = Math.hypot(x - apex[0], y - apex[1])
    const ln = Math.log(d)
    const th = Math.atan2(x - apex[0], y - apex[1]) + (1.3 / ribs) * (fbm(ln * 1.7, (x + y) / 170, seed + 15) - 0.5)
    return Array.from({ length: 5 }, (_, k) => {
      const f = ribs * 2.1 ** k
      if (d / f <= 2 * g) return 0
      const fold = 1 - Math.abs(2 * smooth2(th * f + k * 3, (ln * f) / 2.6, seed + k * 37 + 20) - 1)
      return (d / f) * clamp((d / f - 2 * g) / (2 * g)) * (0.3 + 1.4 * smooth2(th * f * 0.5 + 9, (ln * f) / 6, seed + k * 37 + 21)) * fold
    })
  }
  // Copas: bossas do tamanho de uma árvore ao pé da encosta, mais miúdas para cima, que é mais longe (dois ruídos de
  // tamanho fixo misturados: esticar um só pela altura inclina tudo em leque).
  const far = (y: number) => clamp((base - y) / (base - y0))
  const size = (y: number) => grain * (1 - 0.45 * far(y))
  const crown = (x: number, y: number) => far(y) * smooth2(x / (grain * 0.55), y / (grain * 0.44), seed + 7) + (1 - far(y)) * smooth2(x / grain, y / (grain * 0.8), seed + 13)
  // Rocha: positivo acima da orla da mata, que sobe pelos sulcos, recua nos contrafortes e se desfaz em manchas.
  const hill = (base - y0) / 5
  const grid = field(x0, y0, x1, base, g, () => 0)
  const [wide, thin] = [new Float32Array(grid.v.length), new Float32Array(grid.v.length)]
  const rock = derive(grid, (_v, k, x, y) => {
    const [a, b, c, d, e] = ridges(x, y)
    wide[k] = a + b
    thin[k] = c + d + e
    return (edge(x) - y) / 14 + (2.4 * (a + b)) / hill - 1.2 + 3.4 * (fbm(x / 26, y / 14, seed + 5) - 0.5) + 3 * (fbm(x / 7, y / 5, seed + 6) - 0.5)
  })
  /*
   * Altura: as costelas (na rocha as miúdas pesam mais, são as fendas), os morros largos que as desalinham, os estratos
   * do calcário (patamar curto que pega luz, paredão comprido na sombra, em blocos que somem e voltam) e as copas da mata.
   */
  const height = derive(rock, (r, k, x, y) => {
    const bare = ease(-0.6, 0.8, r)
    const q = (y - 0.14 * (x - apex[0]) + 12 * Math.sin(x / 70 + seed) + 14 * smooth2(x / 50, y / 50, seed + 30)) / (10 * g)
    const step = q - Math.floor(q)
    return (form?.(x, y) ?? 0) + 0.12 * y + 0.3 * hill * fbm(x / hill, y / hill, seed + 16) +
      0.5 * (wide[k] * (1 + 0.2 * bare) + thin[k] * (0.3 + 0.9 * bare)) +
      bare * 1.5 * g * clamp(3 * smooth2(x / 40, Math.floor(q) * 7.3, seed + 31) - 0.8) * (step < 0.25 ? step * 4 : (1 - step) / 0.75) +
      (grain ? (1 - bare) * 0.24 * size(y) * crown(x, y) : 0)
  })
  // light: a luz em cada ponto, com a sombra que o relevo projeta; steep: a inclinação.
  const steep = new Float32Array(height.v.length)
  const light = derive(height, (h, k, x, y) => {
    const hx = (k % height.nx < height.nx - 1 ? height.v[k + 1] - h : h - height.v[k - 1]) / g
    const hy = (k + height.nx < height.v.length ? height.v[k + height.nx] - h : h - height.v[k - height.nx]) / g
    steep[k] = Math.hypot(hx, hy - 0.12)
    let cast = 0
    for (let s = 4; s <= 36 && y - 0.61 * s > tops[Math.max(0, Math.round(x - 0.79 * s - x0))]; s += 4) {
      cast = Math.max(cast, sample(height, x - 0.79 * s, y - 0.61 * s) - 0.75 * s - h)
    }
    return sun(hx, hy) - 0.3 * clamp(cast / 4)
  })

  // Os quatro tons de sombra e de luz dentro de uma máscara (sem ela, no maciço todo); up empurra os de luz para cima.
  const tones = (mask?: Field, up = 0) => LEVELS.map((t) => contour(derive(light, (v, k) => Math.min(mask?.v[k] ?? 1, (t > 0 ? t - v : v + t - up) * 8))))
  const material = (mask: Field) => [contour(mask, 10), ...tones(mask)]

  const depth = (x: number, y: number) => clamp((y - edge(x)) / (base - edge(x)))
  const meadow = derive(rock, (r, _k, x, y) => {
    const near = glades.reduce((m, [gx, gy, rx, ry]) => Math.max(m, 1 - ((x - gx) / rx) ** 2 - ((y - gy) / ry) ** 2), -3)
    return near < -2 ? -1 : Math.min(-0.5 - r, near + 2.4 * (fbm(x / 11, y / 5, seed + 8) - 0.5) + 1.8 * (fbm(x / 4, y / 3, seed + 14) - 0.5))
  })
  // Relva alpina: a faixa entre a mata e a rocha, nos patamares.
  const alp = derive(rock, (r, k, x, y) => (r < -0.5 ? -1 : Math.min(r + 0.5, 1.6 - 0.5 * r + 4 * (fbm(x / 18, y / 8, seed + 9) - 0.5) - 1.6 * steep[k])))
  // Faias do pé da encosta: grupos soltos, mais juntos para a água; o segundo é o das que já passaram do dourado ao cobre.
  const beech = [11, 12].map((n) => derive(rock, (r, k, x, y) => (r > -1 ? -1 : Math.min(-1 - r, 4 * (fbm(x / 15, y / 8, seed + n) - 0.5) + 1.2 * depth(x, y) - 1.5 - 9 * clamp(meadow.v[k] + 0.3)))))
  const leaf = [
    contour(derive(light, (v, k) => Math.min(beech[0].v[k], (v - 0.7) * 8))),
    contour(derive(light, (v, k) => Math.min(beech[0].v[k] - 0.2, (v - 0.84) * 8))),
    contour(derive(light, (v, k) => Math.min(beech[1].v[k] - 0.45, (v - 0.66) * 8))),
  ]

  /*
   * O grão da mata, numa grade mais fina que a da luz: os vãos escuros entre as copas e o topo delas do lado do sol.
   * Só onde é mata, e o topo claro só onde a encosta pega luz.
   */
  let canopy: string[] = []
  if (grain) {
    const wood = field(x0, y0, x1, base, grain / 4, (x, y) => (y < tops[Math.round(x - x0)] ? -1 : Math.min(-0.3 - sample(rock, x, y), -0.3 - sample(meadow, x, y))))
    canopy = [
      contour(derive(wood, (v, _k, x, y) => (v < 0 ? v : Math.min(v, (0.36 - crown(x, y)) * 5))), 5),
      contour(derive(wood, (v, _k, x, y) => (v < 0 ? v : Math.min(v, (crown(x + 0.3 * size(y), y + 0.25 * size(y)) - 0.64) * 5, (sample(light, x, y) - 0.52) * 8))), 5),
    ]
  }

  const snows: string[][] = []
  // A neve fica no que está aberto, mais na sombra e nos sulcos, e não se segura nos paredões.
  const snowAt = (s: Season) => (snows[s] ??= material(derive(rock, (r, k, x, y) => {
    const open = 3 * Math.max(r, meadow.v[k], alp.v[k])
    return open < 0 || y > snow[s] + 80 ? -1 : Math.min(open, Math.min(1.2, (snow[s] - y) / 36) + 2.4 * (fbm(x / 26, y / 12, seed + 10) - 0.5) + 1.2 * (0.6 - light.v[k]) - 2.6 * clamp(steep[k] - 0.5))
  })))

  return { body, x0, x1, y0, base, forest: [body, ...tones(undefined, 0.08)], rock: material(rock), meadow: material(meadow), alp: material(alp), leaf, canopy, snowAt }
}
type Massif = ReturnType<typeof massif>

const under = (crest: Pt[], d: number) => crest.map(([x, y]): Pt => [x, y + d])
const all = (y: number): Pt[] => [[-99, y], [1400, y]]

// O Bristen (3073 m), que fecha o vale lá no fundo, com o firn branco o ano todo.
const FAR = massif({
  crest: [[330, 270], [380, 236], [420, 216], [452, 201], [474, 190], [490, 197], [520, 216], [560, 240], [600, 264], [640, 292]],
  base: 340, apex: [474, -200], ribs: 11, g: 4, seed: 3000, tree: all(999), jag: 3, grain: 0, snow: [250, 214, 224, 900],
})
// Bälmeten e Hoch Fulen, a crista do vale do Reuss.
const RIDGE_CREST: Pt[] = [[-20, 214], [40, 204], [90, 190], [130, 180], [170, 188], [220, 194], [280, 198], [330, 210], [380, 236], [430, 268], [480, 300], [530, 330], [570, 362]]
const RIDGE = massif({ crest: RIDGE_CREST, base: 382, apex: [150, -500], ribs: 11, g: 4, seed: 2000, tree: under(RIDGE_CREST, 30), jag: 4, grain: 0, snow: [206, 0, 0, 900] })
// O contraforte de mata que desce para Altdorf, o plano mais perto do lado de cá do vale.
const SPUR = massif({
  crest: [[-20, 252], [40, 240], [96, 230], [150, 212], [200, 202], [240, 200], [280, 206], [320, 228], [352, 254], [384, 281], [424, 319], [460, 350], [490, 374]],
  base: 382, apex: [240, -250], ribs: 8, g: 3, seed: 2200, tree: all(-99), jag: 0, grain: 7, snow: [0, 0, 0, 900],
  glades: [[336, 322, 18, 5], [296, 296, 14, 4], [120, 288, 22, 6], [200, 266, 16, 5]],
})
// As cristas do Isenthal, atrás do flanco direito do Gitschen.
const EAST_CREST: Pt[] = [[960, 240], [1000, 200], [1040, 184], [1088, 186], [1130, 176], [1160, 168], [1200, 162], [1240, 156], [1280, 150], [1310, 146]]
const EAST = massif({
  crest: EAST_CREST, apex: [1250, -40], ribs: 3.6, g: 3, seed: 3100, tree: under(EAST_CREST, 12), jag: 5, grain: 6, snow: [186, 0, 0, 900],
  glades: [[1236, 344, 20, 6], [1166, 300, 16, 5], [1268, 296, 18, 6], [1244, 240, 14, 5]],
})
/*
 * Gitschen: o bloco do cume, de paredes quase a prumo, a encosta longa e côncava da esquerda até a planície e o flanco
 * direito, que desce até a água na boca do Isenthal. A aresta que desce do cume separa a face oeste, acesa, da norte.
 */
const GITSCHEN = massif({
  crest: [
    [384, 346], [400, 331], [440, 300], [480, 269], [520, 238], [560, 206], [592, 187], [632, 158], [656, 134], [688, 122], [712, 107],
    [728, 84], [744, 74], PEAK, [772, 72], [784, 79], [796, 92], [808, 100], [832, 108], [872, 115], [896, 131], [928, 144], [960, 156],
    [992, 170], [1024, 187], [1052, 204], [1080, 234], [1112, 256], [1138, 290], [1170, 316], [1194, 350], [1218, 378],
  ],
  apex: [772, 24], ribs: 4.2, g: 2.5, seed: 1000, jag: 6, grain: 8.5, snow: [150, 0, 0, 900],
  tree: [[384, 150], [520, 190], [600, 204], [660, 214], [720, 226], [780, 230], [840, 220], [900, 206], [960, 200], [1024, 204], [1100, 214], [1218, 224]],
  form: (x, y) => {
    const d = x - 772 - 0.2 * (y - 70)
    return d < 0 ? 0.2 * Math.max(d, -160) + 0.06 * Math.min(0, d + 160) : -0.36 * Math.min(d, 130) - 0.05 * Math.max(0, d - 130)
  },
  glades: [[640, 270, 30, 9], [726, 246, 18, 6], [690, 340, 26, 6], [600, 316, 14, 4], [850, 298, 20, 6], [968, 328, 24, 6], [1118, 300, 16, 5]],
})

// Tons por estação, na ordem em que são pintados: base, sombra, sombra funda, luz, luz cheia.
const FOREST = [
  ['#2E5238', '#223E3A', '#193038', '#3F6A3C', '#5E8C44'],
  ['#264A36', '#1C3A38', '#152C38', '#335E38', '#4C7A3E'],
  ['#274440', '#1F3740', '#172A3A', '#345440', '#4C6840'],
  ['#2F424A', '#243642', '#1A2836', '#4C606C', '#8A9EB2'],
]
const ROCK = [
  ['#7E878C', '#58646F', '#3A4452', '#A6AAA6', '#C6C6BE'],
  ['#80888A', '#58646E', '#3A4450', '#A8ABA4', '#CAC8BC'],
  ['#7C8086', '#586270', '#3A4452', '#A29F98', '#C4BDAC'],
  ['#566070', '#3E4858', '#2C3442', '#74808E', '#94A0AE'],
]
const MEADOW = [
  ['#86B552', '#5E8E44', '#3E6A3C', '#A4CA62', '#BCDA78'],
  ['#6FA048', '#52843E', '#36603A', '#8AB656', '#A2C866'],
  ['#7E9048', '#5E7440', '#445A3A', '#96A452', '#AEB260'],
]
const SNOWS = ['#C3CFE0', '#8EA3C6', '#5F78A4', '#E2E9F2', '#F2F6FA']
// Faias: a folha nova na primavera; no outono o dourado, o dourado aceso e o cobre.
const LEAF = [['#5E8E44', '#86B052', '#4E8440'], [], ['#7A7A3A', '#AA8E3A', '#7A5A3A'], []]
// A cor do ar entre quem olha e a montanha: cada plano leva mais dela quanto mais longe está.
const AIR = ['#6A8EB8', '#5C86B8', '#5F82AE', '#7C90AC']
const PALE = ['#C8D8E8', '#BCD2E8', '#C4D4E4', '#D2DCE8']

function Tones({ d, c }: { d: string[]; c: string[] }) {
  return <>{d.map((p, i) => <path key={i} d={p} fill={c[i]} />)}</>
}

// Um maciço: a mata no corpo todo e, por cima, o que a máscara de cada material deixa; air é a distância.
function Range({ m, s, id, air, mist = 0.3 }: { m: Massif; s: Season; id: string; air: number; mist?: number }) {
  const def = useDef()
  const far = (c: string[]) => c.map((v) => mix(mix(v, AIR[s], air), PALE[s], air * air * 0.7))
  return (
    <>
      <clipPath id={def.id(id)}>
        <path d={m.body} />
      </clipPath>
      <g clipPath={def.url(id)}>
        <Tones d={m.forest} c={far(FOREST[s])} />
        {m.canopy.map((d, i) => <path key={i} d={d} fill={far(FOREST[s])[i ? 4 : 2]} opacity={i ? 0.4 : 0.5} />)}
        {LEAF[s].length > 0 && <Tones d={m.leaf} c={far(LEAF[s])} />}
        {s < 3 && <Tones d={m.meadow} c={far(MEADOW[s])} />}
        {s < 3 && <Tones d={m.alp} c={far(MEADOW[s].map((c, i) => mix(c, ROCK[s][i], 0.55)))} />}
        <Tones d={m.rock} c={far(ROCK[s])} />
        <Tones d={m.snowAt(s)} c={far(SNOWS)} />
        <rect x={m.x0} y={m.y0} width={m.x1 - m.x0} height={m.base - m.y0} fill={def.url('fl-mt-mist')} opacity={mist} />
      </g>
    </>
  )
}

/* ------------------------------------------------------------- Planície ------------------------------------------------------------- */

// Planície do Reuss: da margem até o pé das cristas da esquerda, atrás do porto.
const PLAIN = 'M-10 300L60 296L160 300L260 312L360 330L440 344L500 352L540 366L560 374L-10 380Z'
// Campos: fileiras cada vez mais altas para cá, com as divisas fugindo para um ponto atrás das montanhas.
const VANISH: Pt = [330, 120]
const ROWS = Array.from({ length: 7 }, (_, r) => 298 + 82 * (r / 6) ** 1.5)
const ray = (x: number, y: number) => VANISH[0] + ((x - VANISH[0]) * (y - VANISH[1])) / (380 - VANISH[1])
const FIELDS = ROWS.slice(0, -1).flatMap((y0, r) => {
  const y1 = ROWS[r + 1]
  const parcels: { d: string; c: number }[] = []
  for (let x = -160 + noise(r + 1500) * 60, k = 0; x < 760; k++) {
    const w = 46 + noise(r * 40 + k + 1501) * 80
    parcels.push({ d: poly([[ray(x, y0), y0], [ray(x + w, y0), y0], [ray(x + w, y1), y1], [ray(x, y1), y1]]), c: Math.floor(noise(r * 40 + k + 1502) ** 1.6 * 4) })
    x += w
  }
  return parcels
})
// A cor da maioria dos campos primeiro; a última é a da lavoura que destoa (colza, trigo, terra arada).
const FIELD_COLORS = [
  ['#6E9E4A', '#7CAA50', '#628E44', '#B4B45A'],
  ['#58883E', '#669444', '#4E7C3C', '#A8A25E'],
  ['#74864A', '#828A4C', '#667A44', '#7A6448'],
  ['#CBD6E4', '#D6DEEA', '#C0CCDC', '#D0DAE6'],
]
// O Reuss canalizado, da garganta de Erstfeld ao delta, com a mata ciliar; os renques de árvores nas divisas dos campos.
const REUSS: Pt[] = [[-10, 316], [50, 320], [110, 326], [170, 332], [230, 338], [290, 344], [350, 350], [410, 356], [462, 362], [506, 368], [540, 374]]
const HEDGES = [
  ...[-2.2, 2.4].flatMap((dy, k) => Array.from({ length: 12 }, (_, i) => {
    const x = -8 + i * 46 + noise(i + k * 20 + 1600) * 14
    return soft(Array.from({ length: 5 }, (_, j): Pt => [x + j * (5 + noise(i + k * 20 + 1620) * 4), lineAt(REUSS, x + j * 7) + dy + (noise(i * 5 + j + k * 90 + 1640) - 0.5) * 1.4]))
  })),
  ...Array.from({ length: 14 }, (_, i) => {
    const y = ROWS[1 + (i % 5)]
    const x = noise(i + 1550) * 480
    return soft(Array.from({ length: 5 + Math.round(noise(i + 1551) * 7) }, (_, j): Pt => [x + j * 8, y + (noise(i * 40 + j + 1552) - 0.5) * 1.6]))
  }),
].join('')
// Altdorf: o miolo junto à igreja de São Martinho, meio escondido nas árvores.
const TOWN = Array.from({ length: 26 }, (_, i) => {
  const x = 236 + (noise(i + 1700) + noise(i + 1701) - 1) * 54
  return { p: [x, 316 + x * 0.035 + noise(i + 1702) * 8] as Pt, w: 3.2 + noise(i + 1703) * 2.6, h: 2.2 + noise(i + 1704) * 1.6 }
}).sort((a, b) => a.p[1] - b.p[1])
const TOWN_TREES = Array.from({ length: 30 }, (_, i) => blob([170 + noise(i + 1720) * 150, 322 + noise(i + 1721) * 16], 4 + noise(i + 1722) * 5, 2 + noise(i + 1723) * 1.6, i + 1724, 0.4)).join('')

/* ------------------------------------------------------------ Margem de lá ------------------------------------------------------------ */

const SHORE = WATER - 3
// Onde o paredão cai direto no lago, a estrada de Seedorf passa em galeria.
const GALLERIES = [[892, 958], [1068, 1126]]
// Isleten, no leque do Isitalerbach: as casas e a velha fábrica junto ao cais. Seedorf, no canto do delta.
const ISLETEN = Array.from({ length: 6 }, (_, i) => ({ p: [704 + i * 9 + noise(i + 6200) * 4, SHORE - noise(i + 6201) * 3] as Pt, w: 4 + noise(i + 6202) * 2, h: 3 + noise(i + 6203) * 1.4 }))
const SEEDORF = Array.from({ length: 6 }, (_, i) => ({ p: [540 + i * 11 + noise(i + 3700) * 4, SHORE + 1 - noise(i + 3701) * 4] as Pt, w: 4 + noise(i + 3702) * 2, h: 3 + noise(i + 3703) * 1.4 }))
  .filter(({ p: [x] }) => Math.abs(x - 560) > 7 && Math.abs(x - 586) > 9)
const houses = (list: { p: Pt; w: number; h: number }[], f: (p: Pt, w: number, h: number) => string) => list.map(({ p, w, h }) => f(p, w, h)).join('')

export function Mountains({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const air = mix(AIR[s], PALE[s], 0.5)
  const roof = winter ? SNOW : mix(PALETTE.roof[s], air, 0.25)
  const plaster = mix('#E6DFD0', air, 0.2)
  const shadow = mix('#8E8C8C', air, 0.3)
  const wood = mix(FOREST[s][1], air, 0.22)
  return (
    <g id={def.id('fl-mountains')}>
      <defs>
        <linearGradient id={def.id('fl-mt-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stopColor={air} stopOpacity="0" />
          <stop offset="1" stopColor={air} />
        </linearGradient>
        <radialGradient id={def.id('fl-mt-fog')}>
          <stop offset="0" stopColor={air} stopOpacity="0.55" />
          <stop offset="1" stopColor={air} stopOpacity="0" />
        </radialGradient>
        <clipPath id={def.id('fl-mt-plain')}>
          <path d={PLAIN} />
        </clipPath>
      </defs>

      {/* Vale do Reuss, do fundo para cá: cada plano mais escuro e mais nítido, com o ar deitado no pé do anterior. */}
      <Range m={FAR} s={s} id="fl-mt-far" air={0.8} mist={0.5} />
      <Range m={RIDGE} s={s} id="fl-mt-ridge" air={0.62} mist={0.5} />
      <ellipse cx="450" cy="330" rx="120" ry="30" fill={def.url('fl-mt-fog')} />
      <Range m={SPUR} s={s} id="fl-mt-spur" air={0.42} mist={0.4} />

      <Range m={EAST} s={s} id="fl-mt-east" air={0.3} mist={0.34} />
      <Range m={GITSCHEN} s={s} id="fl-mt-gitschen" air={0.1} mist={0.2} />

      {/* Margem de lá: as galerias da estrada sob os paredões, Isleten e a linha clara da rocha rente à água. */}
      {GALLERIES.map(([a, b], i) => (
        <g key={i}>
          <path d={`M${a} ${SHORE + 1}v-4h${b - a}v4Z`} fill={mix('#C2C0BA', air, 0.2)} />
          <path d={Array.from({ length: Math.floor((b - a) / 6) }, (_, n) => `M${a + 1.5 + n * 6} ${SHORE + 1}v-2.2a1.5 1.5 0 0 1 3 0v2.2Z`).join('')} fill="#2A323C" />
        </g>
      ))}
      <path d={blob([728, SHORE + 1], 38, 4.5, 6000, 0.3)} fill={winter ? SNOWS[0] : MEADOW[s][0]} />
      <path d={houses(ISLETEN, wall) + wall([752, SHORE], 15, 4.4)} fill={plaster} />
      <path d={houses(ISLETEN, side) + side([752, SHORE], 15, 4.4)} fill={shadow} />
      <path d={houses(ISLETEN, gable) + gable([752, SHORE], 15, 4.4, 0.4)} fill={roof} />
      <path d={`M764 ${SHORE - 4}v-9h1.6v9Z`} fill="#8A7C70" />
      <path d={`M${GITSCHEN.x0 + 190} ${WATER - 1.4}H1302`} stroke={mix(ROCK[s][3], air, 0.3)} strokeWidth={1.2} strokeDasharray="38 9 14 22 60 6" opacity={0.55} />

      {/* Planície do Reuss e Altdorf. */}
      <path d={PLAIN} fill={mix(FIELD_COLORS[s][0], air, 0.2)} />
      <g clipPath={def.url('fl-mt-plain')}>
        {FIELD_COLORS[s].map((c, i) => <path key={i} d={FIELDS.filter((f) => f.c === i).map((f) => f.d).join('')} fill={mix(c, air, 0.2)} />)}
        <path d={soft(REUSS)} stroke={winter ? '#7E94A6' : PALETTE.lakeDeep[s]} strokeWidth={2.2} fill="none" />
        <path d={HEDGES} stroke={wood} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        <path d={HEDGES} stroke={mix(FOREST[s][3], air, 0.22)} strokeWidth={1.2} strokeLinecap="round" fill="none" transform="translate(-0.6 -1)" />
        <path d={TOWN_TREES} fill={wood} />
        <path d={houses(TOWN, wall)} fill={plaster} />
        <path d={houses(TOWN, side)} fill={shadow} />
        <path d={houses(TOWN, gable)} fill={roof} />
        {/* São Martinho: a nave e a torre alta de agulha. */}
        <path d="M240 327h17v-6h-17Z" fill={plaster} />
        <path d="M239 321h19l-3 -4h-13Z" fill={winter ? SNOW : '#5E463E'} />
        <path d="M257 327v-17h3.6v17Z" fill={plaster} />
        <path d="M259.4 327v-17h1.2v17Z" fill={shadow} />
        <path d="M256.6 310l2.2 -9l2.2 9Z" fill="#35423A" />
        <rect x="-10" y="290" width="580" height="92" fill={def.url('fl-mt-mist')} opacity={0.3} transform="matrix(1 0 0 -1 0 672)" />
      </g>

      {/* Seedorf: as casas, a igreja do convento e o castelo A Pro, a torre branca de empenas em degrau. */}
      <path d={blob([572, SHORE + 2], 40, 5, 6010, 0.3)} fill={winter ? SNOWS[0] : MEADOW[s][0]} />
      <path d={houses(SEEDORF, wall)} fill={plaster} />
      <path d={houses(SEEDORF, side)} fill={shadow} />
      <path d={houses(SEEDORF, gable)} fill={roof} />
      <path d={`M556 ${SHORE + 1}v-10h1v-1.4h1v-1.4h1v-1.4h2v1.4h1v1.4h1v1.4h1v10Z`} fill="#EEEAE2" />
      <path d={`M561.6 ${SHORE + 1}v-10h2.4v10Z`} fill={shadow} />
      <path d={`M584 ${SHORE}h12v-5h-12Z`} fill="#EEEAE2" />
      <path d={`M583 ${SHORE - 5}h14l-2 -3h-10Z`} fill={winter ? SNOW : '#5E463E'} />
      <path d={`M580 ${SHORE}v-12h3.4v12Z`} fill="#EEEAE2" />
      <path d={`M580 ${SHORE - 12}q1.7 -4.6 3.4 0Z`} fill="#4E5A52" />
    </g>
  )
}
