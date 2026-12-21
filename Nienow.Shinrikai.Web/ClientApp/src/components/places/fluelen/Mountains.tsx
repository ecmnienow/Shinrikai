import type { ReactNode } from 'react'
import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { PALETTE, PEAK, SNOW, SNOW_SHADE, WATER, type Season } from './layout'

/**
 * Montanhas, vale e margem de lá. No meio, o Gitschen (2513 m), pirâmide de calcário que sobe da água, com as cristas
 * para o Urirotstock à direita; à esquerda, os planos do vale do Reuss (o Bristen no fundo, o Bälmeten e o Hoch Fulen
 * azulados, os Eggberge, o contraforte de Bürglen) e, ao pé deles, a planície com Altdorf.
 *
 * O relevo não é desenhado a traço: cada maciço tem um campo de alturas (contrafortes que descem da crista, estratos
 * dobrados em degraus, ruído) iluminado por um sol só, no alto e à esquerda, e o que se pinta são as regiões desse campo
 * (sombra, sombra funda, luz, sombra projetada), recortadas por marching squares. A neve, o cascalho, o capim e a orla da
 * mata saem do mesmo campo, então assentam no relevo: a neve nos patamares e nos sulcos, a mata subindo pelos barrancos.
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
const frac = (v: number) => v - Math.floor(v)

// Ruído contínuo em duas dimensões (0 a 1), as oitavas somadas e a versão em cristas (1 no fio, 0 nos vales).
const smooth2 = (x: number, y: number, seed: number) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const u = ease(0, 1, x - i)
  const v = ease(0, 1, y - j)
  const k = seed + i + j * 1013
  return (noise(k) * (1 - u) + noise(k + 1) * u) * (1 - v) + (noise(k + 1013) * (1 - u) + noise(k + 1014) * u) * v
}
const fbm = (x: number, y: number, seed: number) => (smooth2(x, y, seed) + smooth2(x * 2, y * 2, seed + 97) / 2) / 1.5

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno aberto e macio: cada ponto vira o controle de uma quadrática entre os meios dos vizinhos.
const soft = (p: Pt[]) => `M${pt(p[0])}${p.slice(1, -1).map((q, i) => `Q${pt(q)} ${pt(mid(q, p[i + 2]))}`).join('')}L${pt(p[p.length - 1])}`
// Serra: a crista p fechada até a base y.
const range = (p: Pt[], y: number) => `${soft(p)}L${num(p[p.length - 1][0])} ${y}L${num(p[0][0])} ${y}Z`
const poly = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
// Altura da polilinha em x.
const lineAt = (l: Pt[], x: number) => {
  const k = l.findIndex(([px]) => px >= x)
  if (k <= 0) return l[k < 0 ? l.length - 1 : 0][1]
  const [[x0, y0], [x1, y1]] = [l[k - 1], l[k]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}
// Copas de longe, de pé em p: a redonda de raio r, o abeto de altura h e a metade dele voltada para o sol.
const dome = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 1.15)} 0 1 1 ${num(r * 2)} 0Z`
const cone = ([x, y]: Pt, h: number) => `M${num(x)} ${num(y - h)}l${num(h * 0.28)} ${num(h)}h${num(-h * 0.56)}Z`
const half = ([x, y]: Pt, h: number) => `M${num(x)} ${num(y - h)}v${num(h)}h${num(-h * 0.28)}Z`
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
const derive = (F: Field, f: (v: number, x: number, y: number, k: number) => number): Field => ({ ...F, v: F.v.map((v, k) => f(v, F.x0 + (k % F.nx) * F.g, F.y0 + Math.floor(k / F.nx) * F.g, k)) })
// Média com os quatro vizinhos: tira as ilhas de uma célula e arredonda a borda do que for recortado depois.
const blur = (F: Field) => derive(F, (v, _x, _y, k) => (4 * v + (F.v[k - 1] ?? v) + (F.v[k + 1] ?? v) + (F.v[k - F.nx] ?? v) + (F.v[k + F.nx] ?? v)) / 8)
const sample = ({ x0, y0, g, nx, ny, v }: Field, x: number, y: number) => {
  const fx = clamp((x - x0) / g, 0, nx - 1.001)
  const fy = clamp((y - y0) / g, 0, ny - 1.001)
  const i = Math.floor(fx)
  const j = Math.floor(fy)
  const k = j * nx + i
  return (v[k] * (1 - fx + i) + v[k + 1] * (fx - i)) * (1 - fy + j) + (v[k + nx] * (1 - fx + i) + v[k + nx + 1] * (fx - i)) * (fy - j)
}

/*
 * Região do campo acima de t (ou abaixo, com dir = -1), por marching squares: as células cheias viram faixas por linha e
 * as de borda, o polígono cortado onde o campo cruza t. Tudo num caminho só, no mesmo sentido, para não sobrar fresta
 * entre células vizinhas.
 */
const CORNERS: Pt[] = [[0, 0], [1, 0], [1, 1], [0, 1]]
function region({ x0, y0, g, nx, ny, v }: Field, t: number, dir = 1) {
  const out: string[] = []
  for (let j = 0; j < ny - 1; j++) {
    const y = y0 + j * g
    let run = -1
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i
      const c = i < nx - 1 ? [(v[k] - t) * dir, (v[k + 1] - t) * dir, (v[k + nx + 1] - t) * dir, (v[k + nx] - t) * dir] : [-1, -1, -1, -1]
      const full = c[0] >= 0 && c[1] >= 0 && c[2] >= 0 && c[3] >= 0
      if (full && run < 0) run = i
      if (full) continue
      if (run >= 0) out.push(`M${x0 + run * g} ${y}h${(i - run) * g}v${g}h${(run - i) * g}Z`)
      run = -1
      if (c[0] < 0 && c[1] < 0 && c[2] < 0 && c[3] < 0) continue
      const p: Pt[] = []
      c.forEach((a, n) => {
        const b = c[(n + 1) % 4]
        const [ax, ay] = CORNERS[n]
        const [bx, by] = CORNERS[(n + 1) % 4]
        if (a >= 0) p.push([x0 + (i + ax) * g, y + ay * g])
        if ((a >= 0) !== (b >= 0)) p.push([Math.round((x0 + (i + ax + ((bx - ax) * a) / (a - b)) * g) * 2) / 2, Math.round((y + (ay + ((by - ay) * a) / (a - b)) * g) * 2) / 2])
      })
      // Lasca de canto, menor que um vigésimo da célula: só pesa no caminho.
      if (Math.abs(p.reduce((sum, [px, py], n) => sum + px * p[(n + 1) % p.length][1] - py * p[(n + 1) % p.length][0], 0)) < g * g * 0.1) continue
      out.push(`M${p[0][0]} ${p[0][1]}l${p.slice(1).map(([px, py], n) => `${px - p[n][0]} ${py - p[n][1]}`).join(' ')}z`)
    }
  }
  return out.join('')
}

// O sol, no alto e à esquerda: quanto de luz pega a superfície de inclinações hx e hy (a altura cresce para quem olha).
const lit = (hx: number, hy: number) => (0.62 * hx + 0.48 * hy + 0.62) / Math.hypot(hx, hy, 1)

/* ------------------------------------------------------- Planos do fundo ------------------------------------------------------- */

/*
 * Serra de longe: a crista, e o relevo de costelas que descem dela (ruído em cristas esticado encosta abaixo), já
 * recortado em sombra, sombra funda e luz.
 */
type Plane = { ridge: Pt[]; base: number; d: string; shade: Field; dark: string; lit: string }
// De longe só se leem as faces grandes: três ou quatro nervuras desiguais, de duas águas, da crista ao pé.
function plane(ridge: Pt[], base: number, seed: number, scale: number, lean = 0.25): Plane {
  const h = (x: number, y: number) => {
    const u = frac((x + lean * y) / (scale * 2.6) + 0.6 * smooth2(x / (scale * 3), 0, seed) + noise(seed))
    return 0.4 * scale * (u < 0.36 ? u / 0.36 : (1 - u) / 0.64) * (0.4 + smooth2(x / (scale * 2), 0, seed + 9)) + 0.12 * y
  }
  const light = blur(field(ridge[0][0], Math.min(...ridge.map(([, y]) => y)) - 4, ridge[ridge.length - 1][0], base, 5, (x, y) => lit((h(x + 2, y) - h(x, y)) / 2, (h(x, y + 2) - h(x, y)) / 2)))
  return { ridge, base, d: range(ridge, base), shade: light, dark: region(light, 0.56, -1), lit: region(light, 0.76) }
}
// Faixa de prado ou de campo na encosta: entre d0 e d1 px abaixo da crista, de x0 a x1, com as divisas em fuga.
type Strip = [x0: number, x1: number, d0: number, d1: number, skew: number]
const strip = (ridge: Pt[], [x0, x1, d0, d1, skew]: Strip) => {
  const xs = Array.from({ length: 7 }, (_, i) => x0 + ((x1 - x0) * i) / 6)
  return poly([...xs.map((x): Pt => [x, lineAt(ridge, x) + d0]), ...xs.reverse().map((x): Pt => [x + skew, lineAt(ridge, x + skew) + d1])])
}
// O que cobre a serra onde f é positivo (neve, mata, prado).
const cover = (p: Plane, f: (x: number, y: number, v: number) => number) => region(derive(p.shade, (v, x, y) => f(x, y, v)), 0)
// Neve até depth px abaixo da crista, mais baixa na sombra e rasgada pelo ruído.
const snowOn = (p: Plane, depth: number, seed: number) => cover(p, (x, y, v) => (lineAt(p.ridge, x) + depth - y) / 18 + 2 * (fbm(x / 26, y / 14, seed) - 0.5) + (0.62 - v) * 1.5)

// O Bristen (3073 m), que fecha o vale lá no fundo, com o firn branco o ano todo, e os picos ao lado dele.
const BACK = plane([[250, 300], [300, 262], [340, 246], [372, 236], [404, 226], [430, 228], [452, 208], [470, 192], [478, 186], [490, 196], [508, 212], [530, 232], [556, 256], [580, 280], [610, 300]], 332, 3000, 46, 0.1)
// Bälmeten e Hoch Fulen, as cristas azuladas do vale do Reuss.
const LEFT = plane([[-20, 236], [30, 220], [76, 206], [120, 194], [150, 190], [186, 200], [226, 214], [262, 222], [300, 214], [336, 202], [362, 198], [392, 210], [424, 236], [460, 266], [496, 296], [530, 322], [560, 352]], 382, 2000, 74)
// Eggberge: o plano do meio, de mata e prados em patamares.
const MID = plane([[-20, 244], [40, 236], [100, 238], [170, 250], [240, 266], [310, 288], [380, 312], [440, 334], [500, 354], [540, 368]], 382, 2100, 56)
// Contraforte de Bürglen, o mais perto, que desce para Altdorf.
const NEAR = plane([[-20, 290], [40, 276], [96, 262], [150, 258], [206, 270], [262, 292], [320, 318], [380, 340], [430, 350]], 382, 2200, 44)
// Urirotstock (2928 m) e o Blüemlisalpfirn, atrás das cristas da direita.
const URI = plane([[1020, 176], [1060, 146], [1100, 122], [1136, 106], [1166, 96], [1192, 86], [1214, 80], [1232, 88], [1254, 98], [1276, 94], [1300, 102]], 200, 3100, 50, 0.1)

// Quanto a neve desce de cada crista, por estação.
const BACK_SNOW = [70, 40, 52, 200]
const LEFT_SNOW = [26, -40, -12, 200]
const URI_SNOW = [56, 30, 44, 200]
// Mata da base das cristas da esquerda (a orla sobe e desce) e os prados abertos nos dois planos de mata.
const LEFT_WOOD = cover(LEFT, (x, y) => (y - lineAt(LEFT.ridge, x) - 50 - 36 * smooth2(x / 45, 0, 2010)) / 10 + 2.4 * (fbm(x / 18, y / 10, 2020) - 0.5))
const MID_STRIPS: Strip[] = [[20, 130, 8, 20, 10], [150, 250, 12, 26, 12], [270, 350, 8, 20, 10], [60, 190, 30, 44, 14]]
const NEAR_STRIPS: Strip[] = [[-10, 80, 7, 20, 8], [96, 200, 16, 30, 10], [214, 300, 7, 19, 8], [10, 120, 30, 46, 12], [316, 400, 6, 16, 6]]
const MID_OPEN = MID_STRIPS.map((t) => strip(MID.ridge, t)).join('')
const NEAR_OPEN = NEAR_STRIPS.map((t) => strip(NEAR.ridge, t)).join('')
const open = (x: number, y: number) => NEAR_STRIPS.some(([x0, x1, d0, d1, skew]) => x > x0 - 2 && x < x1 + skew + 2 && y - lineAt(NEAR.ridge, x) > d0 - 2 && y - lineAt(NEAR.ridge, x) < d1 + 2)
// As copas do contraforte de Bürglen, que passam da crista e desmancham a silhueta lisa.
const NEAR_TREES = Array.from({ length: 560 }, (_, i): [Pt, number] => {
  const x = -10 + noise(i + 2230) * 450
  return [[x, lineAt(NEAR.ridge, x) + 1 + noise(i + 2231) ** 1.3 * 46], 1.6 + noise(i + 2232) * 1.7]
}).filter(([[x, y]]) => !open(x, y)).sort((a, b) => a[0][1] - b[0][1])
const NEAR_DARK = NEAR_TREES.map(([p, r]) => dome(p, r)).join('')
const NEAR_LIT = NEAR_TREES.filter(([[x, y]]) => sample(NEAR.shade, x, y) > 0.56).map(([[x, y], r]) => dome([x - r * 0.3, y - r * 0.5], r * 0.6)).join('')
const BURGLEN = Array.from({ length: 9 }, (_, i) => ({ p: [118 + noise(i + 2300) * 60, 291 + noise(i + 2301) * 10] as Pt, w: 3 + noise(i + 2302) * 2, h: 2.2 + noise(i + 2303) * 1.4 }))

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
  ['#8CBE52', '#9CC85C', '#7EB04C', '#D8D25E'],
  ['#6FA646', '#7FB04C', '#94B656', '#D2C272'],
  ['#9EAA52', '#AEA458', '#8C9A4A', '#8A6E4C'],
  ['#E6ECF2', '#EEF2F6', '#DDE4EC', '#E9EEF4'],
]
// O Reuss canalizado, da garganta de Erstfeld ao delta, com a mata ciliar; as sebes nas divisas dos campos.
const REUSS: Pt[] = [[-10, 316], [50, 320], [110, 326], [170, 332], [230, 338], [290, 344], [350, 350], [410, 356], [462, 362], [506, 368], [540, 374]]
const HEDGES = [
  ...[-2.2, 2.4].flatMap((dy, k) => Array.from({ length: 12 }, (_, i) => {
    const x = -8 + i * 46 + noise(i + k * 20 + 1600) * 14
    return soft(Array.from({ length: 5 }, (_, j): Pt => [x + j * (5 + noise(i + k * 20 + 1620) * 4), lineAt(REUSS, x + j * 7) + dy + (noise(i * 5 + j + k * 90 + 1640) - 0.5) * 1.4]))
  })),
  ...Array.from({ length: 10 }, (_, i) => {
    const y = ROWS[1 + (i % 4)]
    const x = noise(i + 1550) * 440
    return soft(Array.from({ length: 4 + Math.round(noise(i + 1551) * 5) }, (_, j): Pt => [x + j * 8, y + (noise(i * 40 + j + 1552) - 0.5) * 1.6]))
  }),
].join('')
// Altdorf: o miolo denso e as casas mais soltas em volta, com a igreja de São Martinho; sítios espalhados pela planície.
const TOWN = [
  ...Array.from({ length: 54 }, (_, i) => {
    const x = 200 + (noise(i + 1700) + noise(i + 1701) - 1) * 90
    return { p: [x, 312 + x * 0.035 + noise(i + 1702) * 13] as Pt, w: 3.2 + noise(i + 1703) * 3.2, h: 2.4 + noise(i + 1704) * 2 }
  }),
  ...([[30, 318], [72, 331], [112, 336], [304, 323], [336, 332], [382, 339], [424, 347]] as Pt[]).map((p) => ({ p, w: 5, h: 3 })),
].sort((a, b) => a.p[1] - b.p[1])

/* ------------------------------------------------------------ Gitschen ------------------------------------------------------------ */

// O contorno contra o céu, da planície à borda direita, antes dos dentes que os contrafortes põem nele.
const GITSCHEN: Pt[] = [
  [470, 340], [500, 312], [530, 284], [560, 252], [592, 222], [622, 194], [650, 168], [676, 144], [700, 118], [722, 96], [740, 80],
  PEAK, [776, 68], [790, 78], [804, 94], [820, 108], [842, 122], [868, 134], [900, 142], [936, 148], [972, 152], [1008, 158],
  [1040, 160], [1070, 150], [1100, 142], [1136, 136], [1168, 134], [1196, 140], [1220, 148], [1246, 140], [1270, 144], [1300, 152],
]
const crest = (x: number) => lineAt(GITSCHEN, x)
// A aresta que desce do cume e separa a face oeste, acesa, da norte; e a do segundo maciço.
const SPUR: Pt[] = [PEAK, ...Array.from({ length: 30 }, (_, i): Pt => [763 + i * 3.05 + (noise(Math.floor(i / 3) + 340) - 0.5) * 9 + (noise(i + 350) - 0.5) * 3, 80 + i * 10]), [852, 380]]
const RIGHT_SPUR: Pt[] = [[1168, 134], ...Array.from({ length: 23 }, (_, i): Pt => [1164 - i * 3.3 + (noise(Math.floor(i / 3) + 360) - 0.5) * 9, 144 + i * 10]), [1090, 380]]
// Linha das árvores: mais alta na encosta abrigada da esquerda, baixa sob o paredão do cume.
const TREELINE: Pt[] = [
  [470, 300], [540, 262], [600, 236], [650, 232], [700, 250], [740, 266], [780, 276], [820, 270], [860, 250], [900, 226], [960, 214],
  [1020, 210], [1080, 200], [1140, 196], [1200, 200], [1290, 206],
]
const X0 = 466

/*
 * Contrafortes: cada um nasce em (u, y0) e desce pela linha de maior declive (para a esquerda na face oeste, quase a
 * prumo na norte), alargando; o perfil é um telhado de duas águas, a da esquerda acesa e a da direita na sombra. Os
 * primeiros MAIN nascem na crista e vão até a água; os outros são pilares curtos no meio da parede.
 */
type Rib = { u: number; y0: number; slant: number; w: number; a: number; k: number; len: number }
const rib = (u: number, w: number, a: number, k: number, y0 = crest(u) - 8, slant = (u < PEAK[0] ? -0.95 + ((u - 470) / 290) * 1.1 : Math.max(0.1, 0.32 - (u - PEAK[0]) * 0.0016)) + (noise(k + 1600) - 0.5) * 0.3): Rib => ({ u, y0, slant, w, a, k, len: k < 10 ? 1e4 : 36 + noise(k + 1500) * (k < 60 ? 190 : 90) })
const RIBS = [
  rib(PEAK[0], 30, 9, 1, PEAK[1] - 8, 0.3),
  rib(640, 60, 12, 2),
  rib(905, 56, 13, 3),
  rib(1168, 70, 16, 4, 126, -0.33),
  rib(1262, 50, 10, 5),
  ...Array.from({ length: 9 }, (_, i) => rib(490 + i * 88 + noise(i + 400) * 70, 14 + noise(i + 401) * 44, 4 + noise(i + 402) * 8, i + 10)),
]
const MAIN = RIBS.length
RIBS.push(...Array.from({ length: 24 }, (_, i) => {
  const u = 540 + noise(i + 1400) * 750
  return rib(u, 6 + noise(i + 1401) ** 2 * 26, 2 + noise(i + 1402) * 5, i + 60, crest(u) + 14 + noise(i + 1403) * (lineAt(TREELINE, u) - crest(u)) * 0.8)
}))
// A água da direita, na sombra, é mais curta e íngreme que a da esquerda: uma face escura de borda nítida no fio.
const tent = (r: Rib, x: number, y: number, rock = 1) => {
  const d = y - r.y0
  const dx = x - r.u - r.slant * d
  const w = r.w * (0.4 + 0.6 * clamp(d / 110)) * (1.5 - 0.5 * rock)
  if (d < 0 || d > r.len || Math.abs(dx) > w + 5) return 0
  return clamp(1 - (dx < 0 ? -dx / w : dx / (w * (1 - 0.4 * rock)))) * clamp(d / 10) * clamp((r.len - d) / 14)
}
// 1 no fundo dos sulcos entre os contrafortes grandes, 0 no fio deles.
const valley = (x: number, y: number) => {
  let m = 0
  for (let i = 0; i < MAIN; i++) m = Math.max(m, tent(RIBS[i], x, y))
  return 1 - m
}

// O contorno de verdade: cada contraforte grande acaba numa torre na crista; o cume fica onde está.
const TOP = Float32Array.from({ length: 419 }, (_, i) => {
  const x = X0 + i * 2
  const tower = RIBS.slice(0, MAIN).reduce((m, r) => Math.max(m, (1.5 + r.a * 0.25) * clamp(1 - Math.abs(x - r.u) / (r.w * 0.3))), 0)
  return crest(x) - clamp(Math.abs(x - PEAK[0]) / 24) * (tower + 1.6 * smooth2(x / 5, 0, 33))
})
const top = (x: number) => {
  const f = clamp((x - X0) / 2, 0, 417.99)
  const i = Math.floor(f)
  return TOP[i] + (TOP[i + 1] - TOP[i]) * (f - i)
}
const BODY = `M${X0} ${WATER + 8}${Array.from(TOP, (y, i) => `L${X0 + i * 2} ${num(y)}`).join('')}L1302 ${WATER + 8}Z`

/*
 * Estratos do calcário: camadas que mergulham para a direita e dobram. q é a posição dentro da pilha de camadas.
 */
const strata = (x: number, y: number) => {
  const q = y - (x - PEAK[0]) * 0.14 - 16 * Math.sin(x / 95 + 0.6) - 7 * Math.sin(x / 41 + 2) + 9 * (smooth2(x / 50, y / 50, 71) - 0.5)
  return q + 12 * Math.sin(q / 47) + 8 * Math.sin(q / 31 + x / 200)
}
const rocky = (x: number, y: number) => ease(-10, 20, lineAt(TREELINE, x) - y)
// O campo de alturas só leva os contrafortes: os paredões são desenhados, para saírem de borda nítida.
const height = (x: number, y: number) => {
  const rock = rocky(x, y)
  let h = 6 * smooth2(x / 70, y / 60, 85) + 0.1 * y
  for (const r of RIBS) {
    h += r.a * tent(r, x, y, rock)
  }
  return h
}
// Altura em que a coluna x cruza a posição q da pilha de camadas (q cresce para baixo).
const layerY = (x: number, q: number) => {
  let [a, b] = [0, 420]
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2
    if (strata(x, m) < q) a = m
    else b = m
  }
  return a
}
/*
 * Cinturões de paredão: poucos, mais juntos perto do cume, cada um [q do lábio, altura]. A camada vem quebrada em
 * blocos, que sobem, descem, engrossam, afinam nas pontas ou somem, então nenhum atravessa a montanha inteira; à direita do cume, na face
 * norte, eles se juntam no paredão grande. Por coluna da grade (passo 4): [y do lábio, altura do paredão].
 */
const BELTS = [[98, 6], [122, 11], [170, 22], [234, 13]].map(([q, h], n) => Array.from({ length: 210 }, (_, i) => {
  const x = X0 + i * 4
  const c = x / 78 + 1.8 * smooth2(x / 150, n, 75)
  const block = Math.floor(c) * 13 + n * 101
  const y = layerY(x, q) + 12 * (noise(block) - 0.5)
  const north = ease(PEAK[0] - 6, PEAK[0] + 40, x) * ease(1040, 960, x)
  return [y, noise(block + 5) < 0.34 - 0.34 * north ? 0 : h * (0.5 + 0.8 * noise(block + 7) + 0.7 * north) * clamp(1.8 * Math.sin(Math.PI * frac(c)) + north) * rocky(x, y)]
}))
const band = (up: (t: number) => number, down: (t: number, k: number) => number) => BELTS.map((b, n) => poly([...b.map(([y, t], i): Pt => [X0 + i * 4, y - up(t)]), ...b.map(([y, t], i): Pt => [X0 + i * 4, y + down(t, i * 7 + n * 131)]).reverse()])).join('')
// O patamar que pega luz em cima do lábio, o paredão a prumo e a sombra da cornija no alto dele.
const LEDGES = band((t) => 2.4 * clamp(t / 4), () => 0)
const WALLS = band(() => 0, (t, k) => t && t + 3 * noise(k))
const UNDER = band(() => 0, (t) => Math.min(4, t * 0.3))
const steep = (x: number, y: number) => BELTS.some((b) => y > b[(x - X0) >> 2][0] && y - b[(x - X0) >> 2][0] < b[(x - X0) >> 2][1])
// Patamar logo acima de um paredão: é onde a erva e a neve se seguram.
const shelf = (x: number, y: number) => BELTS.some((b) => b[(x - X0) >> 2][1] > 0 && y <= b[(x - X0) >> 2][0] && b[(x - X0) >> 2][0] - y < 9)

// SHADE: a luz em cada ponto, com a sombra que os contrafortes projetam; HOLD: quanto a neve se segura ali.
const GRID = field(X0, 62, 1302, WATER + 6, 4, height)
const RAW: Field = { ...GRID, v: new Float32Array(GRID.v.length) }
const HOLD: Field = { ...GRID, v: new Float32Array(GRID.v.length) }
GRID.v.forEach((h, k) => {
  const x = X0 + (k % GRID.nx) * 4
  const y = 62 + Math.floor(k / GRID.nx) * 4
  let cast = 0
  for (let s = 3; s <= 36 && y - 0.61 * s > top(x - 0.79 * s); s += 3) {
    cast = Math.max(cast, sample(GRID, x - 0.79 * s, y - 0.61 * s) - 0.75 * s - h)
  }
  RAW.v[k] = lit(height(x + 1, y) - h, height(x, y + 1) - h) - 0.3 * clamp(cast / 4)
  // A neve fica nos patamares e nos sulcos, mais na sombra, e não se segura nos paredões.
  HOLD.v[k] = (shelf(x, y) ? 0.8 : 0) - (steep(x, y) ? 2 : 0) + 0.7 * valley(x, y) + 0.7 * (fbm(x / 30, y / 18, 88) - 0.5) + 0.6 * (0.6 - RAW.v[k])
})
const SHADE = blur(RAW)
const DARK = [0.52, 0.36].map((t) => region(SHADE, t, -1))
const LIT = [0.74, 0.84].map((t) => region(SHADE, t))

// Orla da mata: sobe pelos sulcos, onde a terra e a sombra seguram a árvore, e recua nos contrafortes.
const EDGE: Pt[] = Array.from({ length: 141 }, (_, i) => {
  const x = X0 + i * 6
  const y = lineAt(TREELINE, x)
  return [x, Math.max(top(x) + 10, y - 18 * (valley(x, y) - 0.55) - 18 * (smooth2(x / 70, 0, 301) - 0.5) + (noise(i + 320) - 0.5) * 6)]
})
const edge = (x: number) => lineAt(EDGE, x)
const depth = (x: number, y: number) => clamp((y - edge(x)) / (WATER - edge(x)))
// Capim acima da orla: nos patamares das cristas da direita e na encosta abrigada da esquerda, fora dos paredões.
const GRASS = region(field(X0, 100, 1302, 300, 4, (x, y) => 1 - (edge(x) - y) / (14 + 34 * ease(880, 1000, x) + 14 * ease(640, 540, x)) + 0.7 * (fbm(x / 24, y / 12, 61) - 0.5) + (shelf(x, y) ? 0.9 * ease(110, 160, y) : 0) - (steep(x, y) ? 0.8 : 0)), 0.5)
// Leques de cascalho ao pé dos sulcos, abertos sobre a orla da mata.
const SCREE = region(field(X0, 100, 1302, 300, 4, (x, y) => 1.2 * valley(x, y) - Math.abs(y - edge(x) + 16) / 20 - (steep(x, y) ? 0.5 : 0)), 0.3)

/*
 * Mata: abetos escuros no alto e nos contrafortes, faias em manchas que engrossam para a água e pelos sulcos, lariços na
 * orla de cima. O ruído contínuo decide a mancha e cada árvore só desvia um pouco dele, então as espécies se entremeiam
 * na borda sem virar confete.
 */
const BEECH = field(X0, 190, 1302, WATER + 4, 4, (x, y) => fbm(x / 60, y / 28, 91) + 0.6 * depth(x, y) + 0.2 * valley(x, y) - 0.55)
const LARCH = field(X0, 190, 1302, WATER + 4, 4, (x, y) => 1.4 * fbm(x / 45, y / 22, 95) - 2.5 * depth(x, y) - 0.35)
const BEECH_D = region(BEECH, 0.3)
const LARCH_D = region(LARCH, 0.3)
const FOREST_D = `${soft(EDGE)}L1302 ${WATER + 10}L${X0} ${WATER + 10}Z`
// Onde o paredão cai direto no lago, a estrada de Seedorf passa em galeria.
const GALLERIES = [[892, 958], [1148, 1236]]

// kind: 0 abeto, 1 e 2 faias (no outono, a dourada e a de cobre), 3 lariço; tone: 0 na sombra, 1 meia-luz, 2 ao sol.
type Tree = { p: Pt; h: number; kind: number; tone: number; band: number }
const species = (x: number, y: number, i: number) => {
  if (sample(BEECH, x, y) + (noise(i + 1004) - 0.5) * 0.5 > 0.3) return smooth2(x / 26, y / 14, 99) + (noise(i + 1005) - 0.5) * 0.4 > 0.5 ? 2 : 1
  return sample(LARCH, x, y) + (noise(i + 1006) - 0.5) * 0.3 > 0.3 ? 3 : 0
}
const TREES = Array.from({ length: 7200 }, (_, i): Tree => {
  const x = 468 + ((i % 240) + noise(i + 1000)) * (830 / 240)
  const e = edge(x)
  const row = (Math.floor(i / 240) + noise(i + 1001)) / 30
  const y = e - 4 + row * (WATER - e + 1)
  const h = (3.4 + 3.2 * clamp((y - 220) / 150) + noise(i + 1002) * 1.6) * (noise(i + 1003) > 0.92 ? 1.35 : 1)
  const v = sample(SHADE, x, y - h / 2) + (noise(i + 1007) - 0.5) * 0.06
  return { p: [x, y], h, kind: species(x, y, i), tone: v < 0.52 ? 0 : v > 0.74 ? 2 : 1, band: Math.min(3, Math.floor(row * 4)) }
}).filter(({ p: [x, y] }, i) => y > top(x) + 1 && (y > edge(x) || noise(i + 1008) < 0.35) && !GALLERIES.some(([a, b]) => x > a - 2 && x < b + 2 && y > WATER - 9))
const round = (t: Tree) => t.kind === 1 || t.kind === 2
const crown = (t: Tree) => (round(t) ? dome(t.p, t.h * 0.64) : cone(t.p, t.h))
const cap = (t: Tree) => (round(t) ? dome([t.p[0] - t.h * 0.14, t.p[1] - t.h * 0.24], t.h * 0.34) : half(t.p, t.h))
// Em quatro faixas de distância, da orla à água, para as de baixo cobrirem as de cima.
const BANDS = [0, 1, 2, 3].map((band) => ({
  crowns: [0, 1, 2, 3].map((kind) => [0, 1, 2].map((tone) => TREES.filter((t) => t.band === band && t.kind === kind && t.tone === tone).map(crown).join(''))),
  caps: [0, 1, 2, 3].map((kind) => TREES.filter((t) => t.band === band && t.kind === kind && t.tone > (round(t) ? 1 : 0)).map(cap).join('')),
}))
const LEAF = [
  [...PALETTE.forest.slice(0, 3), '#2E4038'],
  ['#86B84C', '#4C8638', '#D8A030', '#76665C'],
  ['#A4CC5C', '#5C9440', '#B8642C', '#847266'],
  ['#9CC65C', '#5E9440', '#E8A632', '#8A7860'],
]
const TONE = [0.7, 0.88, 1.04]

/* ------------------------------------------------------------ Margem de lá ------------------------------------------------------------ */

const SHORE = WATER - 3
// Isleten, no leque do Isitalerbach: as casas e a velha fábrica junto ao cais. Seedorf, no canto do delta.
const ISLETEN = Array.from({ length: 6 }, (_, i) => ({ p: [704 + i * 9 + noise(i + 6200) * 4, SHORE - noise(i + 6201) * 3] as Pt, w: 4 + noise(i + 6202) * 2, h: 3 + noise(i + 6203) * 1.4 }))
const SEEDORF = Array.from({ length: 6 }, (_, i) => ({ p: [540 + i * 11 + noise(i + 3700) * 4, SHORE + 1 - noise(i + 3701) * 4] as Pt, w: 4 + noise(i + 3702) * 2, h: 3 + noise(i + 3703) * 1.4 }))
  .filter(({ p: [x] }) => Math.abs(x - 560) > 7 && Math.abs(x - 586) > 9)
const houses = (list: { p: Pt; w: number; h: number }[], f: (p: Pt, w: number, h: number) => string) => list.map(({ p, w, h }) => f(p, w, h)).join('')

/* ------------------------------------------------------------- Estações ------------------------------------------------------------- */

// Altura (em y) até onde a neve desce no Gitschen; no verão sobram restos junto do cume.
const SNOWLINE = [186, 26, 112, 900]
function seasonal(s: Season) {
  const snow = derive(HOLD, (hold, _x, y) => clamp((SNOWLINE[s] - y) / 45, -3, 1) + hold - 0.3)
  return {
    snow: region(snow, 0),
    snowShade: region(derive(snow, (v, _x, _y, k) => Math.min(v, (0.56 - SHADE.v[k]) * 4)), 0),
    back: snowOn(BACK, BACK_SNOW[s], 3010),
    left: LEFT_SNOW[s] > -40 ? snowOn(LEFT, LEFT_SNOW[s], 2030) : '',
    uri: snowOn(URI, URI_SNOW[s], 3110),
  }
}
const SEASONAL: ReturnType<typeof seasonal>[] = []

// Um plano do fundo: a cor, o que o cobre (neve, mata), o relevo em sombra e luz e a névoa que sobe da base.
function Range({ p, id, fill, dark, light, mist, children }: { p: Plane; id: string; fill: string; dark: string; light: string; mist: [number, number]; children?: ReactNode }) {
  const def = useDef()
  return (
    <>
      <clipPath id={def.id(id)}>
        <path d={p.d} />
      </clipPath>
      <g clipPath={def.url(id)}>
        <path d={p.d} fill={fill} />
        {children}
        <path d={p.dark} fill={dark} opacity={0.28} />
        <path d={p.lit} fill={light} opacity={0.22} />
        <rect x={p.ridge[0][0]} y={p.base - mist[0]} width={p.ridge[p.ridge.length - 1][0] - p.ridge[0][0]} height={mist[0]} fill={def.url('fl-mt-mist')} opacity={mist[1]} />
      </g>
    </>
  )
}

export function Mountains({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const k = (SEASONAL[s] ??= seasonal(s))
  const [far, farLit, haze, light] = [PALETTE.far[s], PALETTE.farLit[s], PALETTE.haze[s], PALETTE.light[s]]
  const farShade = shade(far, 0.72)
  // Sobre a neve a sombra é azul e leve; cinza escuro vira mancha de sujeira.
  const snowDark = winter ? '#8FA4C8' : farShade
  const wood = winter ? '#8894A6' : mix(PALETTE.forest[s], far, 0.5)
  const rockShade = mix(PALETTE.rockShade[s], '#243250', 0.4)
  const faceShade = winter ? '#44609A' : rockShade
  const rock = winter ? shade(PALETTE.rockShade[s], 0.9) : PALETTE.rock[s]
  const roof = winter ? SNOW : PALETTE.roof[s]
  const tree = winter ? '#7E8892' : mix(PALETTE.forest[s], far, 0.2)
  return (
    <g id={def.id('fl-mountains')}>
      <defs>
        <linearGradient id={def.id('fl-mt-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={haze} stopOpacity="0" />
          <stop offset="1" stopColor={haze} />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={farLit} />
          <stop offset="0.5" stopColor={far} />
          <stop offset="1" stopColor={mix(far, haze, 0.5)} />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-rock')} x1="0" y1={PEAK[1]} x2="0" y2={WATER} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={winter ? PALETTE.rock[s] : PALETTE.rockLit[s]} />
          <stop offset="0.45" stopColor={rock} />
          <stop offset="1" stopColor={shade(rock, 0.82)} />
        </linearGradient>
        {/* A face oeste acesa clareia para a aresta; a norte escurece a partir dela e vai abrindo para as cristas. */}
        <linearGradient id={def.id('fl-mt-sun')} x1="500" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light} stopOpacity="0.1" />
          <stop offset="1" stopColor={light} stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-north')} x1="770" y1="0" x2="1100" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={faceShade} stopOpacity="0.78" />
          <stop offset="0.4" stopColor={faceShade} stopOpacity="0.62" />
          <stop offset="1" stopColor={faceShade} stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-east')} x1="1140" y1="0" x2="1290" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={faceShade} stopOpacity="0.5" />
          <stop offset="1" stopColor={faceShade} stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-forest')} x1="0" y1="200" x2="0" y2={WATER} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={mix(PALETTE.forest[s], haze, winter ? 0.3 : 0.1)} />
          <stop offset="1" stopColor={shade(PALETTE.forest[s], 0.78)} />
        </linearGradient>
        <linearGradient id={def.id('fl-mt-air')} x1="0" y1={PEAK[1]} x2="0" y2={WATER + 8} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={haze} stopOpacity="0" />
          <stop offset="0.6" stopColor={haze} stopOpacity="0.08" />
          <stop offset="1" stopColor={haze} stopOpacity={winter ? 0.18 : 0.38} />
        </linearGradient>
        <radialGradient id={def.id('fl-mt-fog')}>
          <stop offset="0" stopColor={haze} stopOpacity="0.8" />
          <stop offset="1" stopColor={haze} stopOpacity="0" />
        </radialGradient>
        <clipPath id={def.id('fl-mt-body')}>
          <path d={BODY} />
        </clipPath>
        {/* A sombra do relevo serve à rocha e à mata, cada uma com a sua cor. */}
        {DARK.map((d, i) => <path key={i} id={def.id(`fl-mt-dark${i}`)} d={d} />)}
        <clipPath id={def.id('fl-mt-wood')}>
          <path d={FOREST_D} />
        </clipPath>
        <clipPath id={def.id('fl-mt-plain')}>
          <path d={PLAIN} />
        </clipPath>
      </defs>

      {/* Vale do Reuss, do fundo para cá: cada plano mais escuro e mais nítido, com a névoa deitada no pé do anterior. */}
      <Range p={BACK} id="fl-mt-back" fill={mix(farLit, haze, 0.45)} dark={far} light="#FFFFFF" mist={[70, 0.9]}>
        <path d={k.back} fill={SNOW} opacity={0.9} />
      </Range>
      <Range p={LEFT} id="fl-mt-left" fill={def.url('fl-mt-far')} dark={snowDark} light={mix(farLit, light, 0.5)} mist={[90, 0.75]}>
        <path d={k.left} fill={SNOW} opacity={0.92} />
        <path d={LEFT_WOOD} fill={wood} opacity={0.7} />
      </Range>
      <ellipse cx="470" cy="336" rx="130" ry="34" fill={def.url('fl-mt-fog')} />
      <Range p={MID} id="fl-mt-mid" fill={winter ? '#8E9AAC' : mix(PALETTE.forest[s], far, 0.56)} dark={winter ? snowDark : mix(farShade, '#1A2638', 0.4)} light={light} mist={[70, 0.7]}>
        <path d={MID_OPEN} fill={winter ? '#E2E8F0' : mix(PALETTE.pasture[s], far, 0.4)} />
      </Range>
      <Range p={NEAR} id="fl-mt-near" fill={winter ? '#808C9A' : mix(PALETTE.forest[s], far, 0.3)} dark={winter ? snowDark : '#1A2638'} light={light} mist={[50, 0.6]}>
        <path d={NEAR_OPEN} fill={winter ? '#E8EDF3' : mix(PALETTE.pasture[s], far, 0.22)} />
      </Range>
      <path d={NEAR_DARK} fill={tree} />
      <path d={NEAR_LIT} fill={winter ? '#DDE4EC' : mix(shade(PALETTE.forest[s], 1.5), far, 0.2)} />
      {/* Bürglen, na encosta: as casas e a torre da igreja. */}
      <path d={houses(BURGLEN, wall)} fill="#EEE6D6" />
      <path d={houses(BURGLEN, side)} fill="#B8B4B0" />
      <path d={houses(BURGLEN, gable)} fill={roof} />
      <path d="M149 294v-9l1.3 -4l1.3 4v9Z" fill="#F2EEE4" />
      <ellipse cx="250" cy="316" rx="300" ry="20" fill={def.url('fl-mt-fog')} opacity={0.7} />

      {/* Urirotstock, atrás das cristas da direita. */}
      <Range p={URI} id="fl-mt-uri" fill={def.url('fl-mt-far')} dark={snowDark} light="#FFFFFF" mist={[50, 0.8]}>
        <path d={k.uri} fill={SNOW} opacity={0.94} />
      </Range>

      {/* Gitschen: a rocha, as duas faces, e o que assenta no relevo. */}
      <path d={BODY} fill={def.url('fl-mt-rock')} />
      <g clipPath={def.url('fl-mt-body')}>
        <path d={LEDGES} fill={mix(PALETTE.rockLit[s], light, 0.6)} opacity={0.8} />
        {!winter && <path d={SCREE} fill={mix(PALETTE.rockLit[s], PALETTE.rock[s], 0.35)} opacity={0.8} />}
        {!winter && <path d={GRASS} fill={PALETTE.pasture[s]} opacity={0.82} />}
        <path d={k.snow} fill={SNOW} />
        <path d={k.snowShade} fill={SNOW_SHADE} />
        {/* A sombra das cornijas e as duas faces vêm por cima da neve: na norte ela é azul, não branca. */}
        <path d={`${soft(SPUR)}L852 400L440 400L440 0L${pt(PEAK)}Z`} fill={def.url('fl-mt-sun')} />
        <path d={`${soft(SPUR)}L1302 400L1302 0L${pt(PEAK)}Z`} fill={def.url('fl-mt-north')} />
        <path d={`${soft(RIGHT_SPUR)}L1302 400L1302 0L1168 0Z`} fill={def.url('fl-mt-east')} />
        {LIT.map((d, i) => <path key={i} d={d} fill={mix(PALETTE.rockLit[s], light, 0.7)} opacity={0.45} />)}
        <path d={WALLS} fill={winter ? '#46506A' : rockShade} opacity={winter ? 0.6 : 0.5} />
        <path d={UNDER} fill={winter ? '#34435E' : rockShade} opacity={0.6} />
        {/* O fio da crista do lado do sol. */}
        <path d={`M${Array.from(TOP.subarray(0, 148), (y, i) => `${X0 + i * 2} ${num(y)}`).join('L')}`} stroke={winter ? '#FFFFFF' : light} strokeWidth={2} fill="none" opacity={0.6} />

        {/* Mata: o chão escuro, as manchas de faias e de lariços, e a sombra do relevo por cima de tudo. */}
        <use href={`#${def.id('fl-mt-dark0')}`} fill={faceShade} opacity={winter ? 0.2 : 0.3} />
        <g clipPath={def.url('fl-mt-wood')}>
          {/* No inverno o chão é um só, de neve, e quem separa abeto de faia nua são as próprias árvores. */}
          <path d={FOREST_D} fill={winter ? '#C2CCDA' : def.url('fl-mt-forest')} />
          {!winter && <path d={BEECH_D} fill={shade(mix(LEAF[1][s], LEAF[2][s], 0.5), 0.84)} />}
          {!winter && <path d={LARCH_D} fill={shade(LEAF[3][s], 0.84)} />}
          {DARK.map((_, i) => <use key={i} href={`#${def.id(`fl-mt-dark${i}`)}`} fill={winter ? '#44609A' : '#0A1418'} opacity={0.3} />)}
        </g>
      </g>
      {BANDS.map((b, i) => (
        <g key={i}>
          {b.crowns.map((tones, kind) => tones.map((d, tone) => <path key={`${kind}${tone}`} d={d} fill={shade(LEAF[kind][s], TONE[tone])} opacity={winter && kind ? 0.62 : 1} />))}
          {b.caps.map((d, kind) => <path key={kind} d={d} fill={winter && !kind ? '#E2EAF3' : shade(LEAF[kind][s], 1.22)} opacity={winter ? 0.45 : 0.8} />)}
        </g>
      ))}

      <path d={BODY} fill={def.url('fl-mt-air')} />

      {/* Margem de lá: as galerias da estrada sob os paredões, Isleten e a linha clara da rocha rente à água. */}
      {GALLERIES.map(([a, b], i) => (
        <g key={i}>
          <path d={`M${a} ${SHORE + 1}v-5h${b - a}v5Z`} fill="#D2CEC4" />
          <path d={Array.from({ length: Math.floor((b - a) / 6) }, (_, n) => `M${a + 1.5 + n * 6} ${SHORE + 1}v-2.6a1.5 1.5 0 0 1 3 0v2.6Z`).join('')} fill="#343A44" />
          <path d={`M${a - 1} ${SHORE - 4.4}H${b + 1}`} stroke={winter ? SNOW : '#EDEAE2'} strokeWidth={1} />
        </g>
      ))}
      <path d={blob([728, SHORE + 1], 38, 4.5, 6000, 0.3)} fill={PALETTE.pasture[s]} />
      <path d={houses(ISLETEN, wall) + wall([752, SHORE], 15, 4.4)} fill="#EFE8D8" />
      <path d={houses(ISLETEN, side) + side([752, SHORE], 15, 4.4)} fill="#B4B0AC" />
      <path d={houses(ISLETEN, gable) + gable([752, SHORE], 15, 4.4, 0.4)} fill={roof} />
      <path d={`M764 ${SHORE - 4}v-9h1.6v9Z`} fill="#A89888" />
      <path d={`M${X0 + 130} ${WATER - 1.6}H1302`} stroke={mix(PALETTE.rockLit[s], haze, 0.3)} strokeWidth={1.4} strokeDasharray="38 9 14 22 60 6" opacity={0.7} />

      {/* Planície do Reuss e Altdorf. */}
      <path d={PLAIN} fill={PALETTE.meadow[s]} />
      <g clipPath={def.url('fl-mt-plain')}>
        {FIELD_COLORS[s].map((c, i) => <path key={i} d={FIELDS.filter((f) => f.c === i).map((f) => f.d).join('')} fill={c} />)}
        <path d={soft(REUSS)} stroke={winter ? '#8AA0AE' : PALETTE.lake[s]} strokeWidth={2.4} fill="none" />
        <path d={soft(REUSS)} stroke={PALETTE.lakeLight[s]} strokeWidth={0.8} fill="none" opacity={0.7} transform="translate(0 -0.6)" />
        <path d={HEDGES} stroke={winter ? '#8A8690' : shade(PALETTE.forest[s], 0.95)} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        <path d={HEDGES} stroke={winter ? '#C8CCD6' : [PALETTE.beechLit[0], PALETTE.beech[1], PALETTE.beech[2]][s]} strokeWidth={1.1} strokeLinecap="round" fill="none" transform="translate(-0.5 -0.8)" />
        <path d={houses(TOWN, wall)} fill={winter ? '#E8E4DC' : '#F0E8D8'} />
        <path d={houses(TOWN, side)} fill="#B4B0AC" />
        <path d={houses(TOWN, gable)} fill={roof} />
        {/* São Martinho: a nave e a torre alta de agulha. */}
        <path d="M240 327h17v-6h-17Z" fill="#F6F2E8" />
        <path d="M239 321h19l-3 -4h-13Z" fill={winter ? SNOW : '#6A4A40'} />
        <path d="M257 327v-17h3.6v17Z" fill="#F6F2E8" />
        <path d="M259.4 327v-17h1.2v17Z" fill="#B4B0AC" />
        <path d="M256.6 310l2.2 -9l2.2 9Z" fill="#3E4A3E" />
        <rect x="-10" y="290" width="580" height="92" fill={def.url('fl-mt-mist')} opacity={0.3} transform="matrix(1 0 0 -1 0 672)" />
      </g>

      {/* Seedorf: as casas, a igreja do convento e o castelo A Pro, a torre branca de empenas em degrau. */}
      <path d={blob([572, SHORE + 2], 40, 5, 6010, 0.3)} fill={PALETTE.pasture[s]} />
      <path d={houses(SEEDORF, wall)} fill="#EFE8D8" />
      <path d={houses(SEEDORF, side)} fill="#B4B0AC" />
      <path d={houses(SEEDORF, gable)} fill={roof} />
      <path d={`M556 ${SHORE + 1}v-10h1v-1.4h1v-1.4h1v-1.4h2v1.4h1v1.4h1v1.4h1v10Z`} fill="#F6F2EA" />
      <path d={`M561.6 ${SHORE + 1}v-10h2.4v10Z`} fill="#B4B0AC" />
      <path d={`M584 ${SHORE}h12v-5h-12Z`} fill="#F6F2EA" />
      <path d={`M583 ${SHORE - 5}h14l-2 -3h-10Z`} fill={winter ? SNOW : '#6A4A40'} />
      <path d={`M580 ${SHORE}v-12h3.4v12Z`} fill="#F6F2EA" />
      <path d={`M580 ${SHORE - 12}q1.7 -4.6 3.4 0Z`} fill="#4E5A52" />
    </g>
  )
}
