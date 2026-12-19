import type { ReactNode } from 'react'
import { add, blob, capsule, dist, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { HALL, M, on, P, PALETTE, SNOW, SNOW_SHADE, WINGS, type Season } from './layout'

/**
 * Hondō, o salão principal do Kiyomizu-dera (1633), visto do Okunoin: a face sul, a do palco, foge para a esquerda e a
 * face leste para a direita, e como se olha de um pouco acima do piso também se vê o telhado por cima. O telhado é
 * yosemune-zukuri (quatro águas, cumeeira leste-oeste) de hiwadabuki, a casca de hinoki em camadas finíssimas que
 * engrossa o beiral e deixa as águas macias e côncavas (teri), com as pontas erguidas (sori). Debaixo dele, a leste, o
 * mokoshi: um telhado-saia mais baixo sobre o corredor aberto, com o guarda-corpo e a escada da entrada lateral. Na
 * frente, o raidō (o salão de fora, aberto, de pilares redondos, com as lanternas penduradas, os ema e a cortina) e as
 * duas alas (gakuya), cada uma com o próprio telhado de empena voltada para o sul; entre elas fica o palco, que é de
 * outra parte, como o piso das alas e toda a estrutura de pilares debaixo.
 *
 * Nada aqui anima. A estação muda só cores e opacidades: o tom da luz e da casca, a altura da sombra do beiral nas
 * paredes (sol alto no verão, baixo no inverno), o musgo, as pétalas e as folhas caídas, a neve grossa nas águas.
 */

const { w0: W0, w1: W1, n0: N0, n1: N1, eave: EAVE, ridge: RIDGE } = HALL

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
const up = (pts: Pt[], dy: number) => pts.map(([x, y]): Pt => [x, y - dy])
// Faixa entre a polilinha pts erguida a px e erguida b px.
const band = (pts: Pt[], a: number, b: number) => shape([...up(pts, a), ...up(pts, b).reverse()])
const length = (pts: Pt[]) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i], p), 0)
// Ponto na fração a (0 a 1) ao longo da polilinha.
const along = (pts: Pt[], a: number): Pt => {
  const f = clamp(a) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return mix(pts[i], pts[i + 1], f - i)
}
// Passos de step em step de a até b, inclusive.
const steps = (a: number, b: number, step: number) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step)

/*
 * Faces planas, na projeção do layout e em metros: nas voltadas para o sul (n fixo) u é w, e cresce para a esquerda da
 * tela; nas voltadas para o leste (w fixo) u é n, e cresce para a direita; no plano deitado (h fixo) as coordenadas são
 * (w, n). A segunda coordenada das duas primeiras é a altura h, para cima. Tudo o que se desenha numa face (vigas,
 * treliças, portas) é escrito nessas coordenadas e sai projetado; como a projeção é afim, as curvas também passam.
 */
type Face = (u: number, h: number) => Pt
const south = (n: number): Face => (w, h) => P(w, n, h)
const east = (w: number): Face => (n, h) => P(w, n, h)
const level = (h: number): Face => (w, n) => P(w, n, h)
const draw = (f: Face, cmds: (string | Pt)[]) => cmds.map((c) => (typeof c === 'string' ? c : pt(f(c[0], c[1])))).join(' ')
const quad = (f: Face, u0: number, u1: number, h0: number, h1: number) => draw(f, ['M', [u0, h0], 'L', [u1, h0], 'L', [u1, h1], 'L', [u0, h1], 'Z'])
const seg = (f: Face, u0: number, h0: number, u1: number, h1: number) => draw(f, ['M', [u0, h0], 'L', [u1, h1]])
const hline = (f: Face, u0: number, u1: number, h: number) => seg(f, u0, h, u1, h)
const vline = (f: Face, u: number, h0: number, h1: number) => seg(f, u, h0, u, h1)
const poly = (f: Face, pts: Pt[]) => shape(pts.map(([u, h]) => f(u, h)))
// Cabeça de prego coberta (kugikakushi), argola ou ferragem redonda: octógono de raio r (em metros).
const rosette = (f: Face, u: number, h: number, r: number) =>
  shape(Array.from({ length: 8 }, (_, i): Pt => f(u + r * Math.cos((i * Math.PI) / 4), h + r * Math.sin((i * Math.PI) / 4))))
// Ripas a cada ~step metros dentro do retângulo, nas duas direções.
const lattice = (f: Face, u0: number, u1: number, h0: number, h1: number, step: number) => {
  const cols = Math.max(1, Math.round((u1 - u0) / step))
  const rows = Math.max(1, Math.round((h1 - h0) / step))
  return each(cols - 1, (i) => vline(f, lerp(u0, u1, (i + 1) / cols), h0, h1)) + each(rows - 1, (i) => hline(f, u0, u1, lerp(h0, h1, (i + 1) / rows)))
}
// Vetor de um degradê que acompanha a altura de uma face: as linhas de mesma cor ficam paralelas à fuga dela.
const ramp = (f: Face, u: number, h0: number, h1: number) => {
  const [a, b, c] = [f(u, h0), f(u + 1, h0), f(u, h1)]
  const len = dist(a, b)
  const [ex, ey] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const along = (c[0] - a[0]) * ex + (c[1] - a[1]) * ey
  return { x1: num(a[0]), y1: num(a[1]), x2: num(c[0] - along * ex), y2: num(c[1] - along * ey) }
}

/*
 * Pilares redondos de keyaki numa face: o fuste, a faixa de luz do lado de onde vem o sol (sun = ±1 no sentido de u), a
 * de sombra do lado oposto, as rachas de secagem ao comprido (hiware) e a pedra de base (soseki) com o anel de bronze.
 */
function pillars(f: Face, us: number[], r: number, h0: number, h1: number, sun: number, seed: number) {
  return {
    body: us.map((u) => quad(f, u - r, u + r, h0, h1)).join(''),
    lit: us.map((u) => quad(f, u + sun * r * 0.3, u + sun * r * 0.72, h0, h1)).join(''),
    dark: us.map((u) => quad(f, u - sun * r, u - sun * r * 0.42, h0, h1)).join(''),
    cracks: us.map((u, i) => each(3, (k) => {
      const x = u + (noise(seed + i * 7 + k) - 0.5) * r * 1.3
      const a = lerp(h0, h1, noise(seed + i * 11 + k) * 0.6)
      return draw(f, ['M', [x, a], 'L', [x + (noise(seed + i + k * 3) - 0.5) * 0.05, a + (h1 - h0) * (0.15 + noise(seed + i * 13 + k) * 0.25)]])
    })).join(''),
    feet: us.map((u) => quad(f, u - r * 1.25, u + r * 1.25, h0, h0 + 0.12)).join(''),
    heads: us.map((u) => quad(f, u - r * 1.08, u + r * 1.08, h1 - 0.14, h1)).join(''),
  }
}
type Pillars = ReturnType<typeof pillars>

/*
 * Cantaria da base (kidan): fiadas de pedra talhada com as juntas desencontradas. Cada bloco é [u0, u1, h0, h1].
 */
type Block = [number, number, number, number]
function ashlar(u0: number, u1: number, h0: number, h1: number, rows: number, w: number, seed: number) {
  const out: Block[] = []
  for (let r = 0; r < rows; r++) {
    for (let u = u0 - (r % 2) * w * 0.5, i = 0; u < u1 - 0.05; i++) {
      const b = u + w * (0.75 + noise(seed + r * 31 + i) * 0.5)
      out.push([Math.max(u0, u), Math.min(u1, b), lerp(h0, h1, r / rows), lerp(h0, h1, (r + 1) / rows)])
      u = b
    }
  }
  return out
}
const blockFaces = (f: Face, bs: Block[], pick: (i: number) => boolean) => bs.map(([a, b, lo, hi], i) => (pick(i) ? quad(f, a, b, lo, hi) : '')).join('')
const blockJoints = (f: Face, bs: Block[]) => bs.map(([a, b, lo, hi]) => vline(f, a, lo, hi) + hline(f, a, b, hi)).join('')
// Poros e manchas de líquen espalhados na face das pedras.
const blockPits = (f: Face, bs: Block[], seed: number) => bs.map(([a, b, lo, hi], i) => each(2, (k) =>
  rosette(f, lerp(a + 0.05, b - 0.05, noise(seed + i * 7 + k)), lerp(lo + 0.04, hi - 0.04, noise(seed + i * 11 + k)), 0.02 + noise(seed + i + k) * 0.03))).join('')
// Musgo nas juntas deitadas, só em parte delas.
const blockMoss = (f: Face, bs: Block[], seed: number) => bs.map(([a, b, lo], i) => {
  if (noise(seed + i) >= 0.5) return ''
  return hline(f, lerp(a, b, noise(seed + i * 3) * 0.4), lerp(a, b, 0.6 + noise(seed + i * 5) * 0.4), lo + 0.03)
}).join('')

/*
 * Beirais. A borda de baixo de um beiral é uma polilinha na tela; edge() dá a espessura dele, de baixo para cima: as
 * pontas dos caibros em duas fiadas (jidaruki embaixo, hiendaruki em cima, desencontradas), a testeira (kayaoi) com o
 * friso (urago) e o corte do hiwadabuki (nokizuke), a casca empilhada em dezenas de camadas finas que dá ao beiral os
 * dois palmos de espessura. layers = [topo dos caibros, topo da testeira, topo da casca], em px.
 */
function edge(pts: Pt[], [r, f, t]: number[], step: number, half: number, seed: number) {
  const n = Math.max(2, Math.round(length(pts) / step))
  const ends = (lo: number, hi: number, shift: number) => each(n, (i) => {
    const [x, y] = along(pts, (i + shift) / n)
    return shape([[x - half, y - lo], [x + half, y - lo], [x + half, y - hi], [x - half, y - hi]])
  })
  return {
    shadow: band(pts, -0.6, r),
    ends: ends(0.25, r / 2 - 0.2, 0.5) + ends(r / 2 + 0.2, r - 0.2, 0),
    fascia: band(pts, r, f),
    fasciaLine: line(up(pts, r + 0.35)),
    bark: band(pts, f, t),
    layers: each(Math.floor((t - f) / 0.75), (k) => line(up(pts, f + 0.5 + k * 0.75).map(([x, y], i): Pt => [x, y + (noise(seed + k * 50 + i) - 0.5) * 0.35]))),
    // A casca de baixo avança um dedo além da de cima: o corte fica levemente inclinado e pega luz embaixo.
    bulge: band(pts, f, f + (t - f) * 0.35),
    lip: line(up(pts, t - 0.25)),
    top: up(pts, t),
  }
}
type Edge = ReturnType<typeof edge>

/*
 * Águas do telhado: o ponto (a, t) vai ao longo do beiral (a) e sobe até a cumeeira (t), côncavo, raso junto do beiral e
 * íngreme no alto, como o hiwadabuki de verdade.
 */
type Surface = (a: number, t: number) => Pt
const outline = (S: Surface, n = 48) => shape([
  ...samples(n).map((a) => S(a, 0)),
  ...samples(14).map((t) => S(1, t)),
  ...samples(n).map((a) => S(1 - a, 1)),
  ...samples(14).map((t) => S(0, 1 - t)),
])
const course = (S: Surface, t: number, a0 = 0, a1 = 1) => line(samples(36).map((a) => S(lerp(a0, a1, a), t)))
const hip = (S: Surface, a: number, t0 = 0, t1 = 1) => line(samples(18).map((t) => S(a, lerp(t0, t1, t))))
// Trecho da água entre a0..a1 e t0..t1, com a borda ondulada: remendos, sombras e manchas.
const onSurface = (S: Surface, a0: number, a1: number, t0: number, t1: number, seed: number, jag = 0.012) => shape([
  ...samples(10).map((k, i) => S(lerp(a0, a1, k), Math.max(0, t0 + (noise(seed + i) - 0.5) * jag))),
  ...samples(6).map((k, i) => S(a1 + (noise(seed + i + 20) - 0.5) * jag, lerp(t0, t1, k))),
  ...samples(10).map((k, i) => S(lerp(a1, a0, k), t1 + (noise(seed + i + 40) - 0.5) * jag)),
  ...samples(6).map((k, i) => S(a0 + (noise(seed + i + 60) - 0.5) * jag, lerp(t1, t0, k))),
])
/*
 * Fiadas da casca: de longe o hiwadabuki é quase liso, e o que se lê são as faixas finas das fiadas (a sombra de cada
 * uma e a ponta clara logo abaixo) e os veios que a chuva escorre no sentido da queda.
 */
function shingles(S: Surface, rows: number, veins: number, seed: number) {
  const ts = Array.from({ length: rows }, (_, k) => (k + 0.7) / rows)
  const vein = (i: number, len: number) => {
    const a = noise(seed + i * 3)
    const t = noise(seed + i * 5 + 1) * (1 - len)
    return line(samples(4).map((k) => S(a + (noise(seed + i * 7 + k * 9) - 0.5) * 0.002, t + k * len * (0.4 + noise(seed + i * 11) * 0.6))))
  }
  return {
    dark: ts.map((t) => course(S, t)).join(''),
    light: ts.map((t) => course(S, t - 0.3 / rows)).join(''),
    veinsDark: each(veins, (i) => vein(i, 0.16)),
    veinsLight: each(veins, (i) => vein(i + veins, 0.1)),
  }
}
type Shingles = ReturnType<typeof shingles>

/*
 * Neve. snowCap cobre uma água inteira e passa da borda num beiço macio e ondulado que pende sobre o corte da casca;
 * snowBand é a neve sobre uma borda estreita (corrimão, piso, cumeeira); lumps são os montes que o vento junta.
 */
const snowCap = (S: Surface, lip: number, seed: number, n = 72) => shape([
  ...samples(n).map((a, i): Pt => add(S(a, 0), [0, lip * (0.45 + 0.3 * Math.sin(a * 41 + seed) + 0.3 * noise(seed + i))])),
  ...samples(14).map((t) => add(S(1, t), [0.9 * (1 - t), -1.2])),
  ...samples(n).map((a) => add(S(1 - a, 1), [0, -1.6])),
  ...samples(14).map((t) => add(S(0, 1 - t), [-0.9 * t, -1.2])),
])
const snowBand = (pts: Pt[], lip: number, h: number, seed: number) => shape([
  ...pts.map(([x, y], i): Pt => [x, y + lip * (0.4 + 0.6 * noise(seed + i))]),
  ...pts.map(([x, y], i): Pt => [x, y - h * (0.7 + 0.5 * noise(seed + i + 40))]).reverse(),
])
const lumps = (S: Surface, n: number, r: number, seed: number) => each(n, (i) =>
  blob(S(noise(seed + i), noise(seed + i * 3) * 0.9), r * (1.4 + noise(seed + i * 5) * 2), r * (0.35 + noise(seed + i * 7) * 0.35), seed + i, 0.4, -9))
// Pingentes de gelo sob a borda, só em parte dela.
const icicles = (pts: Pt[], n: number, len: number, seed: number) => each(n, (i) => {
  if (noise(seed + i) < 0.45) return ''
  const [x, y] = along(pts, (i + noise(seed + i * 3)) / n)
  const h = len * (0.3 + noise(seed + i * 7) * 0.7)
  return `M${num(x - 0.5)} ${num(y)}L${num(x + 0.1)} ${num(y + h)}L${num(x + 0.5)} ${num(y)}Z`
})
// Tufos de musgo na casca, mais perto dos cantos e da borda, onde a água demora a secar.
const mossTufts = (S: Surface, n: number, seed: number, reach = 0.5) => each(n, (i) => {
  const side = noise(seed + i) < 0.5 ? noise(seed + i * 3) * 0.2 : 1 - noise(seed + i * 3) * 0.2
  const a = noise(seed + i * 11) < 0.45 ? noise(seed + i * 5) : side
  return blob(S(a, noise(seed + i * 7) ** 2 * reach), 1.2 + noise(seed + i * 9) * 3, 0.4 + noise(seed + i * 13) * 0.7, seed + i, 0.5, -9)
})
// Folhinha de bordo caída: estrela de cinco pontas, girada.
const leaf = ([x, y]: Pt, r: number, rot: number) =>
  shape(Array.from({ length: 10 }, (_, i): Pt => {
    const a = rot + (i * Math.PI) / 5
    const k = i % 2 ? 0.42 : 1
    return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.6]
  }))
// Folhas (ou pétalas) pousadas numa água, mais juntas embaixo, onde o vento as empurra.
const fallen = (S: Surface, n: number, seed: number, r = 0.9) => each(n, (i) => leaf(S(noise(seed + i), noise(seed + i * 3) ** 1.6 * 0.9), r * (0.7 + noise(seed + i * 5) * 0.6), noise(seed + i * 7) * 6))
const petals = (S: Surface, n: number, seed: number) => each(n, (i) => blob(S(noise(seed + i), noise(seed + i * 3) ** 1.4 * 0.85), 0.55 + noise(seed + i * 5) * 0.4, 0.3, seed + i, 0.2, noise(seed + i * 7) * 180))

// Cores próprias da parte, por estação (primavera, verão, outono, inverno).
const WOOD = PALETTE.wood
const WOOD_LIT = PALETTE.woodLight
const WOOD_DARK = PALETTE.woodDark
const BARK = PALETTE.roof
const BARK_LIT = PALETTE.roofLight
// Interior do raidō e dos vãos: quase preto, mais quente no outono.
const DARK = ['#1E1812', '#18140E', '#201409', '#1A1816']
// Tom das faces na sombra (a leste e sob os beirais): azulado no inverno, quente no outono.
const SHADE_TINT = PALETTE.shadow
// Quanto a face leste e o que fica debaixo do mokoshi escurecem.
const EAST_DIM = [0.62, 0.56, 0.6, 0.66]
// Até que altura (m) o sol entra por baixo do beiral e acende a parede sul: quase nada no verão, bem alto no inverno.
const SUN_REACH = [2.1, 1.1, 2.7, 3.5]
const CAST = [0.5, 0.62, 0.55, 0.3]
// Musgo na casca e nas pedras: verde vivo na primavera e no verão, seco no outono, sumido sob a neve.
const MOSS = PALETTE.moss
const MOSSY = [0.5, 0.45, 0.22, 0]
const MAPLE_LEAF = ['#C8321C', '#E0581E', '#F28A2A', '#A62818', '#E8B43A']
const PETAL = '#FBE4EA'
// Luz das lanternas e das velas lá dentro, e o bronze delas.
const GLOW = ['#FFC870', '#FFD080', '#FFB85A', '#FFCE8A']
const GLOW_A = [0.75, 0.6, 0.9, 1]
const BRONZE = ['#565040', '#4E4C3C', '#5A4A34', '#505252']
// Cobre da caixa da cumeeira, já todo em azinhavre.
const COPPER = ['#587468', '#4E6E60', '#5E6C58', '#5E7476']
// Cortina (manmaku): o pano cru, a barra roxa e os emblemas.
const CLOTH = ['#F2ECDD', '#F8F4E8', '#F6E2C2', '#E6E8EC']
const CLOTH_BAND = ['#5A3A72', '#52346C', '#62365E', '#4E3C6E']
const IRON = '#2A2622'
const GILT = ['#D8B25A', '#E2BC5E', '#E0A446', '#C8AE6C']

/*
 * Medidas, em metros. O beiral principal passa OVER das paredes, a 6 m do piso na borda de baixo; as camadas dele, em
 * px, somam pouco mais de um metro, de modo que a casca começa em EAVE_TOP. As pontas sobem LIFT (sori). A cumeeira
 * corre de RIDGE_W[0] (oeste) a RIDGE_W[1] (leste) em n = RIDGE_N.
 */
const OVER = 4
const EAVE_LAYERS = [5, 7.2, 14.6]
const EAVE_TOP = EAVE + EAVE_LAYERS[2] / M
const LIFT = 1
const BOW = 1.28
const RIDGE_W = [26, 10]
const RIDGE_N = (N0 + N1) / 2
const RIDGE_FOOT = RIDGE - 1
const sori = (a: number) => LIFT * Math.abs(2 * a - 1) ** 3.4
const E_W = [W1 + OVER, W0 - OVER]
const E_N = [N0 - OVER, N1 + OVER]
const EAVE_S = samples(88).map((a): Pt => P(lerp(E_W[0], E_W[1], a), E_N[0], EAVE + sori(a)))
const EAVE_E = samples(56).map((a): Pt => P(E_W[1], lerp(E_N[0], E_N[1], a), EAVE + sori(a)))
// Água sul (a de oeste para leste) e água leste (a de sul para norte): as duas partem do mesmo canto erguido.
const ROOF_S: Surface = (a, t) => P(lerp(lerp(E_W[0], E_W[1], a), lerp(RIDGE_W[0], RIDGE_W[1], a), t), lerp(E_N[0], RIDGE_N, t), lerp(EAVE_TOP + sori(a), RIDGE_FOOT, t ** BOW))
const ROOF_E: Surface = (a, t) => P(lerp(E_W[1], RIDGE_W[1], t), lerp(lerp(E_N[0], E_N[1], a), RIDGE_N, t), lerp(EAVE_TOP + sori(a), RIDGE_FOOT, t ** BOW))
// Altura do topo da casca na água sul, em n (pelo meio da fachada, onde o sori não chega): as alas entram nela.
const roofAt = (n: number) => lerp(EAVE_TOP, RIDGE_FOOT, clamp((n - E_N[0]) / (RIDGE_N - E_N[0])) ** BOW)

/*
 * Base de pedra (kidan) debaixo do corpo: duas fiadas de cantaria e a laje de cima (kazura-ishi), que passa um dedo das
 * de baixo. A face leste desce só até o terraço (h = -1, da encosta); a do sul, no canto, desce mais, porque ali o chão
 * já cai para debaixo do palco. Atrás do palco e das alas a base fica coberta pelo piso deles: vai só um fundo escuro.
 */
const BASE_E = east(-2.4)
const BASE_S = south(N0 - 0.4)
const BASE_TOP = -0.45
const SLAB_TOP = -0.3
const BLOCKS_E = ashlar(N0 - 0.4, N1 + 3.6, -1.05, BASE_TOP, 2, 1.6, 11)
const BLOCKS_S = ashlar(-2.4, 3.4, -1.55, BASE_TOP, 3, 1.3, 17)
const BLOCKS_W = ashlar(W1 - 0.2, W1 + 2.4, -1.55, BASE_TOP, 3, 1.3, 19)
const SLABS_E = ashlar(N0 - 0.4, N1 + 3.6, BASE_TOP, SLAB_TOP, 1, 2.4, 23)
const SLABS_S = [...ashlar(-2.45, 3.4, BASE_TOP, SLAB_TOP, 1, 2.2, 29), ...ashlar(W1 - 0.2, W1 + 2.45, BASE_TOP, SLAB_TOP, 1, 2.2, 31)]
const BASE = {
  back: quad(south(N0), 3, W1 + 0.4, -1.6, 0.05),
  east: quad(BASE_E, N0 - 0.4, N1 + 3.6, -1.05, SLAB_TOP),
  south: quad(BASE_S, -2.4, 3.4, -1.55, SLAB_TOP) + quad(BASE_S, W1 - 0.2, W1 + 2.4, -1.55, SLAB_TOP),
  pale: blockFaces(BASE_E, BLOCKS_E, (i) => noise(i + 40) < 0.3) + blockFaces(BASE_S, [...BLOCKS_S, ...BLOCKS_W], (i) => noise(i + 41) < 0.3),
  deep: blockFaces(BASE_E, BLOCKS_E, (i) => noise(i + 40) > 0.75) + blockFaces(BASE_S, [...BLOCKS_S, ...BLOCKS_W], (i) => noise(i + 41) > 0.75),
  joints: blockJoints(BASE_E, BLOCKS_E) + blockJoints(BASE_S, [...BLOCKS_S, ...BLOCKS_W]),
  slabs: quad(BASE_E, N0 - 0.45, N1 + 3.6, BASE_TOP, SLAB_TOP) + SLABS_S.map(([a, b, lo, hi]) => quad(BASE_S, a, b, lo, hi)).join(''),
  slabJoints: SLABS_E.map(([a, , lo, hi]) => vline(BASE_E, a, lo, hi)).join('') + SLABS_S.map(([a, , lo, hi]) => vline(BASE_S, a, lo, hi)).join(''),
  slabLight: hline(BASE_E, N0 - 0.45, N1 + 3.6, SLAB_TOP - 0.03) + hline(BASE_S, -2.45, 3.4, SLAB_TOP - 0.03) + hline(BASE_S, W1 - 0.2, W1 + 2.45, SLAB_TOP - 0.03),
  slabShade: hline(BASE_E, N0 - 0.4, N1 + 3.6, BASE_TOP - 0.03) + hline(BASE_S, -2.4, 3.4, BASE_TOP - 0.03),
  pits: blockPits(BASE_E, BLOCKS_E, 43) + blockPits(BASE_S, BLOCKS_S, 47),
  moss: blockMoss(BASE_E, BLOCKS_E, 51) + blockMoss(BASE_S, BLOCKS_S, 53),
  // Faixa úmida ao pé, onde a chuva do beiral respinga, e a linha de contato com o terraço.
  damp: quad(BASE_E, N0 - 0.4, N1 + 3.6, -1.05, -0.85),
  foot: hline(BASE_E, N0 - 0.4, N1 + 3.6, -1.05),
  // Quina sudeste, onde as duas faces se encontram: a aresta gasta pega luz.
  corner: vline(BASE_E, N0 - 0.4, -1.5, SLAB_TOP),
  snow: snowBand(samples(40).map((t) => BASE_E(lerp(N0 - 0.45, N1 + 3.6, t), SLAB_TOP)), 0.4, 1.3, 55) + snowBand(samples(10).map((t) => BASE_S(lerp(-2.45, 3.4, t), SLAB_TOP)), 0.4, 1.3, 57),
}

function Base({ s }: { s: Season }) {
  const stone = PALETTE.stone[s]
  const dim = EAST_DIM[s]
  return (
    <g>
      <path d={BASE.back} fill={shade(DARK[s], 1.2)} />
      <path d={BASE.east} fill={shade(stone, dim)} />
      <path d={BASE.south} fill={stone} />
      <path d={BASE.pale} fill={PALETTE.light[s]} opacity={0.14} />
      <path d={BASE.deep} fill={PALETTE.stoneDark[s]} opacity={0.3} />
      <path d={BASE.damp} fill={PALETTE.stoneDark[s]} opacity={0.35} />
      <path d={BASE.joints} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth={0.35} opacity={0.8} />
      <path d={BASE.pits} fill={PALETTE.stoneDark[s]} opacity={0.5} />
      <path d={BASE.moss} fill="none" stroke={MOSS[s]} strokeWidth={0.8} strokeLinecap="round" opacity={MOSSY[s] + 0.2} />
      <path d={BASE.slabs} fill={shade(stone, 1.08)} />
      <path d={quad(BASE_E, N0 - 0.45, N1 + 3.6, BASE_TOP, SLAB_TOP)} fill={SHADE_TINT[s]} opacity={0.34} />
      <path d={BASE.slabJoints} stroke={PALETTE.stoneDark[s]} strokeWidth={0.3} opacity={0.7} />
      <path d={BASE.slabShade} stroke={PALETTE.stoneDark[s]} strokeWidth={0.55} opacity={0.75} />
      <path d={BASE.slabLight} stroke={shade(stone, 1.3)} strokeWidth={0.35} opacity={0.8} />
      <path d={BASE.corner} stroke={shade(stone, 1.35)} strokeWidth={0.4} opacity={0.7} />
      <path d={BASE.foot} stroke={shade(PALETTE.stoneDark[s], 0.6)} strokeWidth={1} opacity={0.55} />
      <path d={BASE.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Parede sul (n = 10), de pilar em pilar a cada 3 m. De baixo para cima: o nageshi do piso, o vão (até LINTEL), o
 * uchinori-nageshi, o kokabe de tábuas e o kashira-nuki; por cima dele os funahijiki e os kaerumata, de que o beiral
 * só deixa ver a metade. Os seis vãos do meio são o raidō, aberto de alto a baixo. Dos outros, uns têm as venezianas
 * de treliça (shitomido): a folha de baixo no lugar e a de cima ou fechada ou erguida para fora e presa por dois
 * ganchos de ferro; os que dão para as alas têm as portas de tábua (itakarado), abertas a leste e fechadas a oeste.
 */
const S10 = south(N0)
const BAYS_S = steps(W0, W1, 3)
const POST_R = 0.32
const SILL = 0.35
const LINTEL = 2.9
const NAGESHI_TOP = 3.2
const HEAD = [4, 4.35]
const WALL_TOP = 5.3
const FLAP = N0 - 1.3
type BayKind = 'raised' | 'shut' | 'open' | 'doors' | 'raido'
const BAY_KINDS: BayKind[] = ['raised', 'shut', 'open', 'raido', 'raido', 'raido', 'raido', 'raido', 'raido', 'doors', 'shut', 'raised']
const baysOf = (...kinds: BayKind[]) => BAY_KINDS.flatMap((k, i): Pt[] => (kinds.includes(k) ? [[BAYS_S[i] + POST_R + 0.06, BAYS_S[i + 1] - POST_R - 0.06]] : []))
const paths = (bays: Pt[], fn: (a: number, b: number, i: number) => string) => bays.map(([a, b], i) => fn(a, b, i)).join('')
const SHITOMI = baysOf('raised', 'shut')
const RAISED = baysOf('raised')
const SHUT = baysOf('shut')
const OPEN = baysOf('open')
const DOORS = baysOf('doors')
const WALL_BAYS = baysOf('raised', 'shut', 'open', 'doors')
const RAIDO = [BAYS_S[3], BAYS_S[9]]
// Funahijiki, o braço em forma de barco no alto do pilar, e kaerumata, a "perna de rã" entre dois pilares.
const funahijiki = (f: Face, u: number, h: number) => draw(f, ['M', [u - 0.8, h + 0.34], 'L', [u + 0.8, h + 0.34], 'L', [u + 0.8, h + 0.2], 'Q', [u + 0.6, h + 0.02], [u + 0.36, h], 'L', [u - 0.36, h], 'Q', [u - 0.6, h + 0.02], [u - 0.8, h + 0.2], 'Z'])
const kaerumata = (f: Face, u: number, h: number) => draw(f, [
  'M', [u - 0.62, h], 'Q', [u - 0.54, h + 0.3], [u - 0.12, h + 0.46], 'L', [u + 0.12, h + 0.46], 'Q', [u + 0.54, h + 0.3], [u + 0.62, h],
  'L', [u + 0.4, h], 'Q', [u + 0.34, h + 0.2], [u, h + 0.26], 'Q', [u - 0.34, h + 0.2], [u - 0.4, h], 'Z',
])
const SOUTH_WALL = {
  board: quad(S10, W0 - 0.3, W1 + 0.3, 0, WALL_TOP),
  // Tábuas do kokabe, ao alto, e os veios mais fundos de algumas.
  kokabe: paths(WALL_BAYS, (a, b) => each(Math.round((b - a) / 0.24), (i) => vline(S10, a + (i + 0.5) * 0.24, NAGESHI_TOP, HEAD[0]))),
  panels: paths(SHITOMI, (a, b) => quad(S10, a, b, SILL + 0.06, 1.6)) + paths(SHUT, (a, b) => quad(S10, a, b, 1.68, LINTEL)),
  lattice: paths(SHITOMI, (a, b) => lattice(S10, a, b, SILL + 0.06, 1.6, 0.2)) + paths(SHUT, (a, b) => lattice(S10, a, b, 1.68, LINTEL, 0.2)),
  // Travessa entre as duas folhas da veneziana e as dobradiças de ferro da de cima.
  rails: paths(SHITOMI, (a, b) => quad(S10, a - 0.06, b + 0.06, 1.6, 1.68)),
  hinges: paths(SHITOMI, (a, b) => [0.2, 0.8].map((k) => quad(S10, lerp(a, b, k) - 0.06, lerp(a, b, k) + 0.06, LINTEL - 0.16, LINTEL)).join('')),
  voids: paths(RAISED, (a, b) => quad(S10, a, b, 1.68, LINTEL)) + paths(OPEN, (a, b) => quad(S10, a, b, 0.1, LINTEL)),
  // Shōji meio corridos atrás da veneziana erguida, e a grade deles.
  shoji: paths(RAISED, (a, b) => quad(south(N0 + 0.2), a + 0.2, lerp(a, b, 0.6), 1.72, LINTEL - 0.04)),
  shojiGrid: paths(RAISED, (a, b) => lattice(south(N0 + 0.2), a + 0.2, lerp(a, b, 0.6), 1.72, LINTEL - 0.04, 0.3)),
  flaps: paths(RAISED, (a, b) => quad(level(LINTEL), a, b, FLAP, N0)),
  flapGrid: paths(RAISED, (a, b) => lattice(level(LINTEL), a, b, FLAP, N0, 0.2)),
  flapEdges: paths(RAISED, (a, b) => quad(south(FLAP), a, b, LINTEL - 0.09, LINTEL)),
  flapShadow: paths(RAISED, (a, b) => quad(S10, a - 0.3, b - 0.3, 1.9, LINTEL)),
  hooks: paths(RAISED, (a, b) => [a + 0.35, b - 0.35].map((u) => vline(south(FLAP + 0.1), u, LINTEL, 4.95) + rosette(south(FLAP + 0.1), u, LINTEL + 0.04, 0.07)).join('')),
  // Portas de tábua abertas para fora, cada folha de quina contra o próprio batente, com as três travessas.
  leaves: paths(OPEN, (a, b) => [a + 0.02, b - 0.02].map((w) => quad(east(w), N0 - 1.25, N0, 0.1, LINTEL - 0.05)).join('')),
  leafLines: paths(OPEN, (a, b) => [a + 0.02, b - 0.02].map((w) => each(4, (i) => vline(east(w), N0 - 1 + i * 0.25, 0.1, LINTEL - 0.05)) + [0.5, 1.5, 2.5].map((h) => hline(east(w), N0 - 1.25, N0, h)).join('')).join('')),
  doors: paths(DOORS, (a, b) => quad(S10, a, b, 0.1, LINTEL)),
  doorPlanks: paths(DOORS, (a, b) => each(Math.round((b - a) / 0.22) - 1, (i) => vline(S10, a + (i + 1) * 0.22, 0.1, LINTEL))),
  doorBattens: paths(DOORS, (a, b) => [0.45, 1.45, 2.45].map((h) => quad(S10, a, b, h, h + 0.14)).join('')),
  doorGap: paths(DOORS, (a, b) => vline(S10, (a + b) / 2, 0.1, LINTEL)),
  doorNails: paths(DOORS, (a, b) => [0.52, 1.52, 2.52].map((h) => each(8, (i) => rosette(S10, lerp(a + 0.15, b - 0.15, i / 7), h, 0.045))).join('') +
    [-0.14, 0.14].map((d) => rosette(S10, (a + b) / 2 + d, 1.25, 0.08)).join('')),
  sill: quad(S10, W0 - 0.3, W1 + 0.3, 0, SILL),
  nageshi: quad(S10, W0 - 0.3, RAIDO[0], LINTEL, NAGESHI_TOP) + quad(S10, RAIDO[1], W1 + 0.3, LINTEL, NAGESHI_TOP),
  head: quad(S10, W0 - 0.7, W1 + 0.7, HEAD[0], HEAD[1]),
  // Pontas do kashira-nuki que passam dos cantos (kibana), com o recorte de baixo.
  kibana: [W0 - 0.7, W1 + 0.7].map((u, i) => draw(S10, ['M', [u, HEAD[1]], 'L', [u + (i ? 0.5 : -0.5), HEAD[1]], 'Q', [u + (i ? 0.55 : -0.55), HEAD[0] + 0.12], [u + (i ? 0.2 : -0.2), HEAD[0] + 0.08], 'Q', [u + (i ? 0.1 : -0.1), HEAD[0]], [u, HEAD[0]], 'Z'])).join(''),
  light: [SILL, NAGESHI_TOP, HEAD[1]].map((h) => hline(S10, W0 - 0.3, W1 + 0.3, h - 0.03)).join(''),
  dark: [LINTEL, HEAD[0]].map((h) => hline(S10, W0 - 0.3, W1 + 0.3, h - 0.02)).join('') + hline(S10, W0 - 0.3, W1 + 0.3, 0.02),
  nails: BAYS_S.map((u) => [SILL - 0.17, LINTEL + 0.15].map((h) => rosette(S10, u, h, 0.075)).join('')).join('') +
    paths(WALL_BAYS, (a, b) => rosette(S10, (a + b) / 2, LINTEL + 0.15, 0.06)),
  above: quad(S10, W0 - 0.3, W1 + 0.3, HEAD[1], WALL_TOP),
  brackets: BAYS_S.map((u) => funahijiki(S10, u, HEAD[1])).join(''),
  frogs: BAYS_S.slice(1).map((u) => kaerumata(S10, u - 1.5, HEAD[1])).join(''),
  // Desgaste: a madeira mais clara e lavada embaixo, onde bate chuva e mão, e as manchas escuras de água sob as vigas.
  worn: paths(WALL_BAYS, (a, b, i) => blob(S10((a + b) / 2, 0.7), 11, 3.2, i + 60, 0.5, 9)),
  stains: BAYS_S.map((u, i) => draw(S10, ['M', [u - 0.5, HEAD[0]], 'L', [u + 0.5, HEAD[0]], 'L', [u + 0.1 + noise(i + 70) * 0.2, HEAD[0] - 0.5 - noise(i + 71) * 0.6], 'Z'])).join(''),
}
const POSTS_S = pillars(S10, BAYS_S, POST_R, 0, HEAD[0], 1, 80)

function SouthWall({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={SOUTH_WALL.board} fill={shade(wood, 0.92)} />
      <path d={SOUTH_WALL.kokabe} stroke={shade(wood, 0.62)} strokeWidth={0.3} opacity={0.8} />
      <path d={SOUTH_WALL.voids} fill={DARK[s]} />
      <path d={SOUTH_WALL.shoji} fill={shade(PALETTE.plaster[s], 0.62)} />
      <path d={SOUTH_WALL.shojiGrid} stroke={shade(wood, 0.5)} strokeWidth={0.3} />
      <path d={SOUTH_WALL.panels} fill={shade(wood, 0.6)} stroke={shade(wood, 1.15)} strokeWidth={0.5} />
      <path d={SOUTH_WALL.lattice} stroke={shade(WOOD_LIT[s], 0.92)} strokeWidth={0.42} />
      <path d={SOUTH_WALL.rails} fill={shade(wood, 1.1)} />
      <path d={SOUTH_WALL.hinges} fill={IRON} />
      <path d={SOUTH_WALL.doors} fill={shade(wood, 0.8)} />
      <path d={SOUTH_WALL.doorPlanks} stroke={shade(wood, 0.5)} strokeWidth={0.3} />
      <path d={SOUTH_WALL.doorBattens} fill={shade(wood, 1.02)} />
      <path d={SOUTH_WALL.doorGap} stroke={DARK[s]} strokeWidth={0.6} />
      <path d={SOUTH_WALL.doorNails} fill={IRON} />
      <path d={SOUTH_WALL.worn} fill={WOOD_LIT[s]} opacity={0.16} />
      <path d={SOUTH_WALL.sill + SOUTH_WALL.nageshi + SOUTH_WALL.head + SOUTH_WALL.kibana} fill={shade(wood, 1.1)} />
      <path d={SOUTH_WALL.above} fill={shade(wood, 0.45)} />
      <path d={SOUTH_WALL.frogs} fill={shade(wood, 0.86)} />
      <path d={SOUTH_WALL.brackets} fill={shade(wood, 1.02)} />
      <path d={SOUTH_WALL.stains} fill={WOOD_DARK[s]} opacity={0.22} />
      <path d={SOUTH_WALL.light} stroke={WOOD_LIT[s]} strokeWidth={0.4} opacity={0.75} />
      <path d={SOUTH_WALL.dark} stroke={WOOD_DARK[s]} strokeWidth={0.55} opacity={0.8} />
      <path d={SOUTH_WALL.nails} fill={BRONZE[s]} />
    </g>
  )
}

// Folhas de porta e venezianas erguidas: ficam à frente dos pilares, por isso vão depois deles.
function Shutters({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={SOUTH_WALL.flapShadow} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.5} />
      <path d={SOUTH_WALL.leaves} fill={shade(wood, 0.66)} />
      <path d={SOUTH_WALL.leafLines} stroke={shade(wood, 0.4)} strokeWidth={0.3} />
      <path d={SOUTH_WALL.flaps} fill={shade(wood, 0.8)} stroke={shade(wood, 1.25)} strokeWidth={0.45} />
      <path d={SOUTH_WALL.flapGrid} stroke={WOOD_LIT[s]} strokeWidth={0.4} opacity={0.9} />
      <path d={SOUTH_WALL.flapEdges} fill={shade(wood, 1.2)} />
      <path d={SOUTH_WALL.hooks} fill={IRON} stroke={IRON} strokeWidth={0.5} />
      <path d={paths(RAISED, (a, b) => snowBand(samples(8).map((t) => P(lerp(a, b, t), FLAP, LINTEL)), 0.4, 1.4, Math.round(a)))} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

function Posts({ p, s, dim = 1, lit = 0.55 }: { p: Pillars; s: Season; dim?: number; lit?: number }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={p.body} fill={shade(wood, dim)} />
      <path d={p.dark} fill={shade(WOOD_DARK[s], dim)} opacity={0.6} />
      <path d={p.lit} fill={shade(WOOD_LIT[s], dim)} opacity={lit} />
      <path d={p.cracks} stroke={shade(WOOD_DARK[s], dim)} strokeWidth={0.3} opacity={0.7} />
      <path d={p.heads} fill={shade(wood, dim * 0.8)} />
      <path d={p.feet} fill={shade(BRONZE[s], dim)} />
    </g>
  )
}

/*
 * Tsuri-dōrō, a lanterna de bronze pendurada: o chapéu (kasa) de pontas reviradas com a joia (hōju) no alto, a caixa do
 * lume (hibukuro) com as janelinhas acesas, o fundo e o pingente, e a corrente até o caibro. (u, h) é o centro da caixa
 * e k a escala, em metros.
 */
function lantern(f: Face, u: number, h: number, k: number, top: number) {
  const q = (du: number, dh: number): Pt => [u + du * k, h + dh * k]
  return {
    metal: draw(f, ['M', q(-0.44, 0.3), 'Q', q(-0.36, 0.3), q(-0.1, 0.5), 'L', q(0.1, 0.5), 'Q', q(0.36, 0.3), q(0.44, 0.3), 'L', q(0.4, 0.24), 'L', q(-0.4, 0.24), 'Z']) +
      draw(f, ['M', q(-0.25, 0.24), 'L', q(0.25, 0.24), 'L', q(0.25, -0.22), 'L', q(-0.25, -0.22), 'Z']) +
      draw(f, ['M', q(-0.32, -0.22), 'L', q(0.32, -0.22), 'L', q(0.2, -0.36), 'L', q(-0.2, -0.36), 'Z']) +
      draw(f, ['M', q(-0.06, 0.5), 'L', q(0.06, 0.5), 'L', q(0, 0.66), 'Z']) + draw(f, ['M', q(-0.05, -0.36), 'L', q(0.05, -0.36), 'L', q(0, -0.56), 'Z']),
    windows: draw(f, ['M', q(-0.19, 0.17), 'L', q(-0.03, 0.17), 'L', q(-0.03, -0.15), 'L', q(-0.19, -0.15), 'Z']) + draw(f, ['M', q(0.03, 0.17), 'L', q(0.19, 0.17), 'L', q(0.19, -0.15), 'L', q(0.03, -0.15), 'Z']),
    chain: draw(f, ['M', q(0, 0.66), 'L', [u, top]]),
    rim: draw(f, ['M', q(-0.44, 0.3), 'Q', q(-0.36, 0.3), q(-0.1, 0.5)]),
    at: f(u, h),
  }
}
type Lantern = ReturnType<typeof lantern>

function Lanterns({ items, s, r, dim = 1 }: { items: Lantern[]; s: Season; r: number; dim?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={items.map((l) => l.chain).join('')} stroke={IRON} strokeWidth={0.35} strokeDasharray="0.7 0.5" />
      {items.map(({ at: [x, y] }, k) => <circle key={k} cx={num(x)} cy={num(y)} r={r} fill={def.url('kz-hall-glow')} opacity={GLOW_A[s] * dim} />)}
      <path d={items.map((l) => l.metal).join('')} fill={shade(BRONZE[s], 0.62 * dim)} />
      <path d={items.map((l) => l.windows).join('')} fill={GLOW[s]} opacity={0.55 + GLOW_A[s] * 0.45} />
      <path d={items.map((l) => l.rim).join('')} fill="none" stroke={shade(BRONZE[s], 1.5)} strokeWidth={0.3} opacity={0.8} />
    </g>
  )
}

/*
 * Raidō, o salão de fora, visto pelos seis vãos abertos: como se olha de cima para baixo, aparecem o assoalho, a fila
 * de pilares de dentro (n = 13) e a parte baixa da parede do fundo (n = 16), a divisa com o naijin, de grades (kōshi)
 * por onde vaza a luz das velas do altar. Pendurados na viga de dentro, os ema grandes: quadros votivos de moldura
 * dourada, com o cavalo, o navio de Suminokura, as figuras e as dedicatórias; no chão, a caixa de ofertas (saisen-bako)
 * e, do alto, a corda do gongo (waniguchi).
 */
const R13 = south(N0 + 3)
const R16 = south(N0 + 6)
const INNER = steps(RAIDO[0], RAIDO[1], 3)
const INNER_BAYS = INNER.slice(1).map((u): Pt => [u - 3 + POST_R, u - POST_R])
const BACK_BAYS = steps(RAIDO[0] - 3, RAIDO[1], 3).map((u): Pt => [u + POST_R, u + 3 - POST_R])
const EMA_F = south(N0 + 2.9)
const emaFigure = (kind: number, u: number, h: number) => {
  // Cavalo (o ema de origem), de perfil.
  if (kind === 0) return poly(EMA_F, [[u - 0.58, h + 0.08], [u - 0.52, h - 0.28], [u - 0.44, h - 0.28], [u - 0.4, h], [u + 0.2, h], [u + 0.24, h - 0.28], [u + 0.32, h - 0.28], [u + 0.36, h + 0.08], [u + 0.62, h + 0.4], [u + 0.5, h + 0.46], [u + 0.3, h + 0.24], [u - 0.4, h + 0.24], [u - 0.66, h - 0.02]])
  // Navio de comércio, com a vela quadrada e o mastro.
  if (kind === 1) return poly(EMA_F, [[u - 0.74, h - 0.02], [u - 0.5, h - 0.26], [u + 0.5, h - 0.26], [u + 0.78, h + 0.04]]) + poly(EMA_F, [[u - 0.3, h + 0.02], [u + 0.36, h + 0.02], [u + 0.3, h + 0.44], [u - 0.26, h + 0.44]]) + quad(EMA_F, u - 0.02, u + 0.02, h - 0.2, h + 0.5)
  // Três figuras de pé.
  if (kind === 2) return [-0.5, 0, 0.5].map((d, i) => poly(EMA_F, [[u + d - 0.16, h - 0.28], [u + d + 0.16, h - 0.28], [u + d + 0.1, h + 0.2], [u + d + 0.06, h + 0.3 + i * 0.04], [u + d - 0.06, h + 0.3 + i * 0.04], [u + d - 0.1, h + 0.2]])).join('')
  // Dedicatória em colunas.
  return each(5, (c) => each(4, (r) => quad(EMA_F, u - 0.6 + c * 0.3 - 0.05, u - 0.6 + c * 0.3 + 0.05 + noise(c * 9 + r) * 0.06, h + 0.32 - r * 0.18, h + 0.42 - r * 0.18)))
}
const EMA = INNER_BAYS.map(([a, b]): Pt => [(a + b) / 2, 2.4])
const BOX = { w0: 16.5, w1: 19.5, n0: N0 + 1, n1: N0 + 1.9, h: 0.78 }
const RAIDO_ART = {
  opening: quad(S10, RAIDO[0], RAIDO[1], 0, HEAD[0]),
  back: quad(R16, RAIDO[0] - 4, RAIDO[1] + 4, 0, 5),
  grilles: paths(BACK_BAYS, (a, b) => quad(R16, a, b, 0.3, 2.8)),
  // Os três vãos do meio dão para o altar: ali a luz das velas é mais forte.
  altar: paths(BACK_BAYS.slice(2, 5), (a, b) => quad(R16, a, b, 0.3, 2.8)),
  grid: paths(BACK_BAYS, (a, b) => lattice(R16, a, b, 0.3, 2.8, 0.22)),
  backBeams: quad(R16, RAIDO[0] - 4, RAIDO[1] + 4, 2.8, 3.1) + quad(R16, RAIDO[0] - 4, RAIDO[1] + 4, 0, 0.3),
  backPosts: steps(RAIDO[0] - 3, RAIDO[1] + 3, 3).map((u) => quad(R16, u - 0.3, u + 0.3, 0, 5)).join(''),
  backNails: steps(RAIDO[0] - 3, RAIDO[1] + 3, 1.5).map((u) => rosette(R16, u, 2.95, 0.08)).join(''),
  floor: quad(level(0), RAIDO[0], RAIDO[1], N0, N0 + 6),
  boards: steps(N0 + 0.4, N0 + 5.6, 0.4).map((n) => seg(level(0), RAIDO[0], n, RAIDO[1], n)).join(''),
  // Brilho do assoalho encerado por séculos de pés: o reflexo de cada vão de grade.
  sheen: paths(BACK_BAYS.slice(1, 6), (a, b) => quad(level(0), a + 0.6, b + 0.2, N0 + 3.4, N0 + 5.9)),
  threshold: quad(level(0), RAIDO[0], RAIDO[1], N0 - 0.05, N0 + 0.25),
  lintel: quad(R13, RAIDO[0], RAIDO[1], 3.5, 3.9),
  frames: EMA.map(([u, h]) => poly(EMA_F, [[u - 1.1, h], [u + 1.1, h], [u + 1.1, h + 0.92], [u, h + 1.1], [u - 1.1, h + 0.92]])).join(''),
  pictures: EMA.map(([u, h]) => quad(EMA_F, u - 0.96, u + 0.96, h + 0.12, h + 0.84)).join(''),
  figures: EMA.map(([u, h], i) => emaFigure(i % 4, u, h + 0.46)).join(''),
  emaCords: EMA.map(([u, h]) => [-0.7, 0.7].map((d) => vline(EMA_F, u + d, h + 0.95, 3.5)).join('')).join(''),
  box: quad(south(BOX.n0), BOX.w0, BOX.w1, 0, BOX.h),
  boxSide: quad(east(BOX.w0), BOX.n0, BOX.n1, 0, BOX.h),
  boxTop: quad(level(BOX.h), BOX.w0, BOX.w1, BOX.n0, BOX.n1),
  boxSlats: steps(BOX.w0 + 0.25, BOX.w1 - 0.25, 0.25).map((w) => seg(level(BOX.h), w, BOX.n0 + 0.1, w, BOX.n1 - 0.1)).join(''),
  boxTrim: hline(south(BOX.n0), BOX.w0, BOX.w1, BOX.h - 0.03) + [0.08, BOX.h - 0.12].map((h) => hline(south(BOX.n0), BOX.w0 + 0.1, BOX.w1 - 0.1, h)).join(''),
  boxMark: [-0.45, 0.45].map((d) => each(4, (i) => quad(south(BOX.n0), 18 + d - 0.16 + (i % 2) * 0.17, 18 + d - 0.02 + (i % 2) * 0.17, 0.26 + Math.floor(i / 2) * 0.18, 0.38 + Math.floor(i / 2) * 0.18))).join(''),
  rope: vline(south(N0 + 0.7), 18, 1.1, HEAD[0]),
  ropeEnd: quad(south(N0 + 0.7), 17.9, 18.1, 0.75, 1.1),
  // Castiçais de ferro de cada lado da caixa, com as velas dos fiéis.
  stands: [15.6, 20.4].map((u) => quad(south(N0 + 1.3), u - 0.5, u + 0.5, 0.86, 0.94) + quad(south(N0 + 1.3), u - 0.04, u + 0.04, 0, 0.86) + quad(south(N0 + 1.3), u - 0.3, u + 0.3, 0, 0.06)).join(''),
  candles: [15.6, 20.4].map((u) => each(6, (i) => quad(south(N0 + 1.3), u - 0.42 + i * 0.16, u - 0.38 + i * 0.16, 0.94, 1.06 + noise(i + u) * 0.08))).join(''),
  flames: [15.6, 20.4].flatMap((u) => Array.from({ length: 6 }, (_, i): Pt => south(N0 + 1.3)(u - 0.4 + i * 0.16, 1.14 + noise(i + u) * 0.08))),
}
const POSTS_13 = pillars(R13, INNER, 0.3, 0, 4.6, 1, 90)
const SUN_IN = [1.1, 0.35, 1.7, 2.5]
const INNER_LANTERNS = INNER_BAYS.flatMap(([a, b]) => [0.28, 0.72].map((k) => lantern(south(N0 + 1.6), lerp(a, b, k), 2.72, 0.62, 4.6)))

function Raido({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  const reach = SUN_IN[s]
  return (
    <g clipPath={def.url('kz-hall-raido')}>
      <path d={RAIDO_ART.back} fill={def.url('kz-hall-dark')} />
      <path d={RAIDO_ART.grilles} fill={GLOW[s]} opacity={0.1 * GLOW_A[s]} />
      <path d={RAIDO_ART.altar} fill={def.url('kz-hall-altar')} opacity={GLOW_A[s]} />
      <path d={RAIDO_ART.grid} stroke={shade(DARK[s], 0.8)} strokeWidth={0.5} />
      <path d={RAIDO_ART.backPosts + RAIDO_ART.backBeams} fill={shade(wood, 0.3)} />
      <path d={RAIDO_ART.backNails} fill={GILT[s]} opacity={0.5} />
      <path d={RAIDO_ART.floor} fill={def.url('kz-hall-floor')} />
      <path d={RAIDO_ART.sheen} fill={GLOW[s]} opacity={0.09 * GLOW_A[s]} />
      <path d={RAIDO_ART.boards} stroke={shade(DARK[s], 0.7)} strokeWidth={0.3} opacity={0.7} />
      {/* O sol que entra por baixo do beiral acende a soleira e um pedaço do assoalho, com a sombra de cada pilar. */}
      <path d={quad(level(0), RAIDO[0], RAIDO[1], N0, N0 + reach)} fill={WOOD_LIT[s]} opacity={0.5 - on(s, 3) * 0.25} />
      <path d={INNER.map((u) => poly(level(0), [[u - POST_R, N0], [u + POST_R, N0], [u + POST_R - reach * 0.4, N0 + reach], [u - POST_R - reach * 0.4, N0 + reach]])).join('')} fill={DARK[s]} opacity={0.5 - on(s, 3) * 0.2} />
      <path d={RAIDO_ART.lintel} fill={shade(wood, 0.36)} />
      <Posts p={POSTS_13} s={s} dim={0.42} lit={0.3} />
      <path d={RAIDO_ART.emaCords} stroke={IRON} strokeWidth={0.3} />
      <path d={RAIDO_ART.frames} fill={shade(GILT[s], 0.55)} />
      <path d={RAIDO_ART.pictures} fill={shade(wood, 0.34)} />
      <path d={RAIDO_ART.figures} fill={shade(GILT[s], 0.8)} opacity={0.6} />
      <Lanterns items={INNER_LANTERNS} s={s} r={7} dim={0.8} />
      <path d={RAIDO_ART.stands} fill={IRON} />
      <path d={RAIDO_ART.candles} fill={PALETTE.plaster[s]} opacity={0.8} />
      {RAIDO_ART.flames.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.55} fill={GLOW[s]} />)}
      <path d={RAIDO_ART.boxSide} fill={shade(wood, 0.36)} />
      <path d={RAIDO_ART.box} fill={shade(wood, 0.78)} />
      <path d={RAIDO_ART.boxTop} fill={shade(wood, 0.55)} />
      <path d={RAIDO_ART.boxSlats} stroke={DARK[s]} strokeWidth={0.5} />
      <path d={RAIDO_ART.boxTrim} stroke={shade(wood, 0.4)} strokeWidth={0.35} />
      <path d={RAIDO_ART.boxMark} fill={GILT[s]} opacity={0.75} />
      <path d={RAIDO_ART.rope} stroke="#B8382A" strokeWidth={0.9} />
      <path d={RAIDO_ART.rope} stroke={CLOTH[s]} strokeWidth={0.9} strokeDasharray="1 1.4" />
      <path d={RAIDO_ART.ropeEnd} fill="#B8382A" />
      <path d={RAIDO_ART.threshold} fill={shade(wood, 1.05)} opacity={0.8} />
    </g>
  )
}

/*
 * Manmaku, a cortina de pano cru estendida de pilar a pilar na frente do raidō: a barra roxa em cima, os panos
 * costurados de dois em dois palmos, a barriga que cada vão faz embaixo, o emblema no meio de cada um e os cordões com
 * borla que a amarram aos pilares. No centro, por cima dela, a tabuleta (hengaku) de moldura escura e letras douradas.
 */
const CURTAIN_F = south(N0 - 0.08)
const CURTAIN = [3.98, 3.8, 3.12]
const CURTAIN_BAYS = INNER.slice(1).map((u): Pt => [u - 2.94, u - 0.06])
const TABLET_F = south(N0 - 0.14)
const glyph = (f: Face, u: number, h: number, k: number, seed: number) =>
  each(5, (i) => (i % 2 ? quad(f, u - k * (0.3 + noise(seed + i) * 0.2), u + k * (0.3 + noise(seed + i + 9) * 0.2), h + k * (i - 2) * 0.22, h + k * (i - 2) * 0.22 + k * 0.1)
    : quad(f, u + k * (noise(seed + i) - 0.5) * 0.6, u + k * (noise(seed + i) - 0.5) * 0.6 + k * 0.1, h - k * 0.45, h + k * 0.45)))
const CURTAIN_ART = {
  cloth: paths(CURTAIN_BAYS, (a, b) => draw(CURTAIN_F, ['M', [a, CURTAIN[0]], 'L', [b, CURTAIN[0]], 'L', [b, CURTAIN[2] + 0.14], 'Q', [(a + b) / 2, CURTAIN[2] - 0.16], [a, CURTAIN[2] + 0.14], 'Z'])),
  band: paths(CURTAIN_BAYS, (a, b) => quad(CURTAIN_F, a, b, CURTAIN[1], CURTAIN[0])),
  seams: paths(CURTAIN_BAYS, (a, b) => each(4, (i) => vline(CURTAIN_F, lerp(a, b, (i + 1) / 5), CURTAIN[2] + 0.04, CURTAIN[1]))),
  // Dobras: o pano cai em ondas, com a sombra de um lado de cada uma.
  folds: paths(CURTAIN_BAYS, (a, b, k) => each(9, (i) => {
    const u = lerp(a, b, (i + 0.3 + noise(k * 20 + i) * 0.5) / 9)
    return draw(CURTAIN_F, ['M', [u, CURTAIN[1]], 'Q', [u + 0.06, lerp(CURTAIN[1], CURTAIN[2], 0.5)], [u - 0.03, CURTAIN[2] + 0.05]])
  })),
  hem: paths(CURTAIN_BAYS, (a, b) => draw(CURTAIN_F, ['M', [b, CURTAIN[2] + 0.14], 'Q', [(a + b) / 2, CURTAIN[2] - 0.16], [a, CURTAIN[2] + 0.14]])),
  crests: paths(CURTAIN_BAYS, (a, b) => rosette(CURTAIN_F, (a + b) / 2, 3.45, 0.25)),
  crestCores: paths(CURTAIN_BAYS, (a, b) => rosette(CURTAIN_F, (a + b) / 2, 3.45, 0.1) + each(6, (i) => rosette(CURTAIN_F, (a + b) / 2 + 0.17 * Math.cos((i * Math.PI) / 3), 3.45 + 0.17 * Math.sin((i * Math.PI) / 3), 0.035))),
  cords: INNER.map((u) => draw(CURTAIN_F, ['M', [u - 0.2, CURTAIN[0] - 0.05], 'Q', [u, CURTAIN[0] - 0.3], [u + 0.2, CURTAIN[0] - 0.05], 'M', [u, CURTAIN[0] - 0.18], 'L', [u, 3.3]])).join(''),
  tassels: INNER.map((u) => quad(CURTAIN_F, u - 0.07, u + 0.07, 3.02, 3.3)).join(''),
  tablet: quad(TABLET_F, 16.9, 19.1, 4.02, 4.9),
  tabletFace: quad(TABLET_F, 17.05, 18.95, 4.14, 4.78),
  tabletText: [18.55, 18, 17.45].map((u, i) => glyph(TABLET_F, u, 4.46, 0.42, i * 31 + 130)).join(''),
  tabletTrim: hline(TABLET_F, 16.9, 19.1, 4.88) + vline(TABLET_F, 19.08, 4.02, 4.9),
}

function Curtain({ s }: { s: Season }) {
  return (
    <g>
      <path d={CURTAIN_ART.cloth} fill={CLOTH[s]} />
      <path d={CURTAIN_ART.band} fill={CLOTH_BAND[s]} />
      <path d={CURTAIN_ART.seams} stroke={shade(CLOTH[s], 0.78)} strokeWidth={0.35} />
      <path d={CURTAIN_ART.folds} fill="none" stroke={shade(CLOTH[s], 0.7)} strokeWidth={0.7} opacity={0.35} />
      <path d={CURTAIN_ART.crests} fill="none" stroke={CLOTH_BAND[s]} strokeWidth={0.8} />
      <path d={CURTAIN_ART.crestCores} fill={CLOTH_BAND[s]} />
      <path d={CURTAIN_ART.hem} fill="none" stroke={shade(CLOTH[s], 0.6)} strokeWidth={0.5} />
      <path d={CURTAIN_ART.cords} fill="none" stroke="#B8382A" strokeWidth={0.5} />
      <path d={CURTAIN_ART.tassels} fill="#B8382A" />
      <path d={CURTAIN_ART.tablet} fill={shade(WOOD_DARK[s], 0.8)} />
      <path d={CURTAIN_ART.tabletFace} fill={shade(WOOD_DARK[s], 1.5)} />
      <path d={CURTAIN_ART.tabletText} fill={GILT[s]} />
      <path d={CURTAIN_ART.tabletTrim} stroke={GILT[s]} strokeWidth={0.35} opacity={0.7} />
    </g>
  )
}

/*
 * Sombra do beiral na parede sul: tudo acima de SUN_REACH fica na sombra, com uma penumbra curta; atrás das alas a
 * parede fica debaixo do telhado delas. Por cima da sombra, as lanternas do beiral, penduradas à frente de cada vão do
 * raidō, que no escuro são o que mais brilha.
 */
const EAVE_LANTERNS = INNER_BAYS.map(([a, b]) => lantern(south(N0 - 2), (a + b) / 2, 3.2, 0.85, 5.6))
const WING_SHADE = WINGS.map(({ w0, w1 }) => quad(S10, w0, w1, 0, 4)).join('')

function SouthShade({ s }: { s: Season }) {
  const def = useDef()
  const reach = SUN_REACH[s]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kz-hall-eave-shade')} gradientUnits="userSpaceOnUse" {...ramp(S10, W0, WALL_TOP, reach - 0.5)}>
          <stop offset="0" stopColor={SHADE_TINT[s]} stopOpacity={1} />
          <stop offset=".5" stopColor={SHADE_TINT[s]} stopOpacity={0.86} />
          <stop offset={num(1 - 0.5 / (WALL_TOP - reach + 0.5))} stopColor={SHADE_TINT[s]} stopOpacity={0.7} />
          <stop offset="1" stopColor={SHADE_TINT[s]} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={quad(S10, W0 - 0.7, W1 + 0.7, reach - 0.5, WALL_TOP)} fill={def.url('kz-hall-eave-shade')} opacity={CAST[s] + 0.14} />
      <path d={WING_SHADE} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.6} />
      <Lanterns items={EAVE_LANTERNS} s={s} r={10} />
    </g>
  )
}

/*
 * Guarda-corpo (kōran) numa face, de u0 a u1: postes a cada ~step, o corrimão (hoko) um pouco mais largo e que passa
 * das pontas, a travessa do meio (hirageta), a de baixo (jifuku) e os pilaretes curtos entre as duas;
 * rails = [corrimão, meio, baixo], em metros.
 */
function railing(f: Face, u0: number, u1: number, [top, mid, low]: number[], step: number, seed: number) {
  const n = Math.max(1, Math.round((u1 - u0) / step))
  const posts = samples(n).map((t) => lerp(u0, u1, t))
  return {
    posts: posts.map((u) => quad(f, u - 0.07, u + 0.07, low - 0.3, top)).join(''),
    rails: [quad(f, u0 - 0.25, u1 + 0.25, top - 0.06, top + 0.07), quad(f, u0, u1, mid - 0.04, mid + 0.05), quad(f, u0, u1, low - 0.05, low + 0.06)].join(''),
    struts: posts.slice(1).map((u, i) => [0.25, 0.5, 0.75].map((k) => vline(f, lerp(posts[i], u, k), low + 0.06, mid - 0.04)).join('')).join(''),
    light: [hline(f, u0 - 0.25, u1 + 0.25, top + 0.05), hline(f, u0, u1, mid + 0.04), hline(f, u0, u1, low + 0.05)].join(''),
    shade: [hline(f, u0 - 0.25, u1 + 0.25, top - 0.07), hline(f, u0, u1, low - 0.06)].join(''),
    // Ponteiras de bronze nas pontas do corrimão.
    caps: [u0 - 0.25, u1 + 0.17].map((u) => quad(f, u, u + 0.08, top - 0.07, top + 0.08)).join(''),
    snow: snowBand(samples(Math.max(6, n * 3)).map((t) => f(lerp(u0 - 0.25, u1 + 0.25, t), top + 0.07)), 0.3, 1.3, seed),
  }
}
type Rail = ReturnType<typeof railing>

function Railing({ r, s, dim }: { r: Rail; s: Season; dim: number }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={r.struts} stroke={shade(wood, 0.8 * dim)} strokeWidth={0.5} />
      <path d={r.posts} fill={shade(wood, 0.95 * dim)} />
      <path d={r.rails} fill={shade(wood, 1.12 * dim)} />
      <path d={r.light} stroke={shade(WOOD_LIT[s], dim)} strokeWidth={0.3} opacity={0.85} />
      <path d={r.shade} stroke={shade(WOOD_DARK[s], dim)} strokeWidth={0.35} />
      <path d={r.caps} fill={shade(BRONZE[s], dim * 1.2)} />
      <path d={r.snow} fill={dim < 1 ? SNOW_SHADE : SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Parede leste (w = 0), inteira na sombra do mokoshi, que só deixa ver os dois metros de baixo: as venezianas com a
 * folha de baixo no lugar e o escuro do salão por cima, uma janela de barras (renji-mado), a entrada lateral de folhas
 * abertas, por onde se vê a luz de dentro, e mais adiante uma porta de tábuas fechada.
 */
const E0 = east(W0)
const BAYS_E = steps(N0, N1, 3)
const E_KINDS = ['s', 's', 'b', 'o', 's', 's', 'd', 's']
const eastBays = (kind: string) => E_KINDS.flatMap((k, i): Pt[] => (k === kind ? [[BAYS_E[i] + 0.36, BAYS_E[i + 1] - 0.36]] : []))
const E_SHUT = eastBays('s')
const E_OPEN = eastBays('o')
const E_BARS = eastBays('b')
const E_DOORS = eastBays('d')
const E_TOP = 3.7
const EAST_WALL = {
  board: quad(E0, N0, N1 + 0.4, 0, E_TOP),
  planks: steps(N0 + 0.3, N1, 0.3).map((n) => vline(E0, n, SILL, E_TOP)).join(''),
  panels: paths(E_SHUT, (a, b) => quad(E0, a, b, SILL + 0.06, 1.5)),
  lattice: paths(E_SHUT, (a, b) => lattice(E0, a, b, SILL + 0.06, 1.5, 0.2)),
  rails: paths(E_SHUT, (a, b) => quad(E0, a - 0.06, b + 0.06, 1.5, 1.58)),
  voids: paths(E_SHUT, (a, b) => quad(E0, a, b, 1.58, 3.2)) + paths(E_OPEN, (a, b) => quad(E0, a, b, 0.08, 3.2)) + paths(E_BARS, (a, b) => quad(E0, a + 0.3, b - 0.3, 1.05, 2.6)),
  bars: paths(E_BARS, (a, b) => each(11, (i) => vline(E0, lerp(a + 0.3, b - 0.3, (i + 0.5) / 11), 1.05, 2.6))),
  barFrame: paths(E_BARS, (a, b) => quad(E0, a + 0.2, b - 0.2, 0.95, 1.05) + quad(E0, a + 0.2, b - 0.2, 2.6, 2.7)),
  doors: paths(E_DOORS, (a, b) => quad(E0, a, b, 0.08, 3.2)),
  doorPlanks: paths(E_DOORS, (a, b) => each(9, (i) => vline(E0, lerp(a, b, (i + 1) / 10), 0.08, 3.2))),
  doorBattens: paths(E_DOORS, (a, b) => [0.45, 1.45].map((h) => quad(E0, a, b, h, h + 0.14)).join('')),
  doorNails: paths(E_DOORS, (a, b) => [0.52, 1.52].map((h) => each(7, (i) => rosette(E0, lerp(a + 0.15, b - 0.15, i / 6), h, 0.05))).join('')),
  doorGap: paths(E_DOORS, (a, b) => vline(E0, (a + b) / 2, 0.08, 3.2)),
  // Folhas da entrada, abertas para o corredor, cada uma contra o próprio batente.
  leaves: paths(E_OPEN, (a, b) => [a, b].map((n) => quad(south(n), W0 - 1.2, W0, 0.08, 3.1)).join('')),
  leafLines: paths(E_OPEN, (a, b) => [a, b].map((n) => each(4, (i) => vline(south(n), W0 - 0.24 * (i + 1), 0.08, 3.1)) + [0.5, 1.5].map((h) => hline(south(n), W0 - 1.2, W0, h)).join('')).join('')),
  // Lá dentro: o assoalho que brilha, um biombo baixo e os dourados do altar ao fundo.
  inside: paths(E_OPEN, (a, b) => quad(level(0.02), W0, W0 + 2.2, a, b)),
  screen: paths(E_OPEN, (a, b) => quad(east(W0 + 2.2), a + 0.3, b - 0.2, 0, 1.3)),
  gilt: paths(E_OPEN, (a, b) => each(5, (i) => rosette(east(W0 + 2.2), lerp(a + 0.5, b - 0.4, i / 4), 0.65 + (i % 2) * 0.3, 0.07))),
  sill: quad(E0, N0, N1 + 0.4, 0, SILL),
  step: paths(E_OPEN, (a, b) => quad(E0, a, b, 0, 0.1)),
  light: hline(E0, N0, N1 + 0.4, SILL - 0.03),
  dark: hline(E0, N0, N1 + 0.4, 0.02),
  nails: BAYS_E.map((n) => rosette(E0, n, SILL - 0.17, 0.075)).join(''),
  // Tabuleta de avisos (kōsatsu) pregada sob a janela de barras, com o telhadinho.
  notice: paths(E_BARS, (a, b) => quad(E0, a + 0.5, b - 0.5, 0.42, 0.9)),
  noticeRoof: paths(E_BARS, (a, b) => draw(E0, ['M', [a + 0.4, 0.9], 'L', [b - 0.4, 0.9], 'L', [(a + b) / 2, 1], 'Z'])),
  noticeText: paths(E_BARS, (a, b) => each(7, (i) => vline(E0, lerp(a + 0.6, b - 0.6, i / 6), 0.5 + noise(i + 140) * 0.1, 0.84))),
}
const POSTS_E = pillars(E0, BAYS_E, 0.3, 0, E_TOP, -1, 100)
const [DOOR_A, DOOR_B] = E_OPEN[0]

function EastWall({ s }: { s: Season }) {
  const def = useDef()
  const wood = shade(WOOD[s], EAST_DIM[s] * 0.8)
  return (
    <g>
      <path d={EAST_WALL.board} fill={wood} />
      <path d={EAST_WALL.planks} stroke={shade(wood, 0.6)} strokeWidth={0.3} opacity={0.7} />
      <path d={EAST_WALL.voids} fill={DARK[s]} />
      <path d={EAST_WALL.inside} fill={def.url('kz-hall-floor')} />
      <path d={EAST_WALL.screen} fill={shade(GILT[s], 0.42)} />
      <path d={EAST_WALL.gilt} fill={GILT[s]} opacity={0.7} />
      <ellipse cx={num(E0((DOOR_A + DOOR_B) / 2, 1.3)[0])} cy={num(E0((DOOR_A + DOOR_B) / 2, 1.3)[1])} rx={12} ry={17} fill={def.url('kz-hall-glow')} opacity={GLOW_A[s] * 0.8} />
      <path d={EAST_WALL.panels} fill={shade(wood, 0.72)} stroke={shade(wood, 1.3)} strokeWidth={0.45} />
      <path d={EAST_WALL.lattice} stroke={shade(wood, 1.5)} strokeWidth={0.4} />
      <path d={EAST_WALL.rails + EAST_WALL.barFrame + EAST_WALL.sill + EAST_WALL.step} fill={shade(wood, 1.2)} />
      <path d={EAST_WALL.bars} stroke={shade(wood, 1.4)} strokeWidth={0.7} />
      <path d={EAST_WALL.doors} fill={shade(wood, 0.9)} />
      <path d={EAST_WALL.doorPlanks} stroke={shade(wood, 0.5)} strokeWidth={0.3} />
      <path d={EAST_WALL.doorBattens} fill={shade(wood, 1.2)} />
      <path d={EAST_WALL.doorGap} stroke={DARK[s]} strokeWidth={0.6} />
      <path d={EAST_WALL.doorNails} fill={IRON} />
      <path d={EAST_WALL.notice} fill={shade(WOOD_LIT[s], 0.8)} />
      <path d={EAST_WALL.noticeRoof} fill={shade(wood, 0.6)} />
      <path d={EAST_WALL.noticeText} stroke={IRON} strokeWidth={0.4} strokeDasharray="0.6 0.3" />
      <path d={EAST_WALL.light} stroke={shade(WOOD_LIT[s], 0.8)} strokeWidth={0.4} opacity={0.7} />
      <path d={EAST_WALL.dark} stroke={WOOD_DARK[s]} strokeWidth={0.5} />
      <path d={EAST_WALL.nails} fill={shade(BRONZE[s], 0.9)} />
      <Posts p={POSTS_E} s={s} dim={EAST_DIM[s]} lit={0.35} />
      <path d={EAST_WALL.leaves} fill={shade(WOOD[s], 0.7)} />
      <path d={EAST_WALL.leafLines} stroke={shade(WOOD[s], 0.42)} strokeWidth={0.3} />
    </g>
  )
}

/*
 * Corredor (engawa) do lado leste, debaixo do mokoshi: o assoalho de tábuas atravessadas (kirime-en) sobre os
 * pilaretes (tsuka) apoiados na laje, os pilares de fora que seguram o mokoshi, o guarda-corpo entre eles e, em frente
 * à entrada lateral, a escada de madeira que desce ao terraço, com os balaústres de ponteira em cebola (giboshi) e a
 * pedra de pisar ao pé. Nos pilares, as tabuletas de madeira; sob o mokoshi, as lanternas.
 */
const WALK = { w: -2.2, n0: N0 - 0.25, n1: N1 + 0.7 }
const WALK_E = east(WALK.w)
const WALK_POSTS = east(-2)
const RAIL_E = east(-2.1)
const RAIL_H = [1, 0.66, 0.36]
const STAIR = { n0: 19.5, n1: 21.5, run: 0.42, rise: 0.2, count: 5 }
const STAIR_FOOT = WALK.w - STAIR.run * STAIR.count
const giboshi = (f: Face, u: number, h: number) => draw(f, ['M', [u - 0.1, h], 'L', [u + 0.1, h], 'L', [u + 0.07, h + 0.06], 'Q', [u + 0.16, h + 0.18], [u, h + 0.34], 'Q', [u - 0.16, h + 0.18], [u - 0.07, h + 0.06], 'Z'])
const WALKWAY = {
  floor: quad(level(0), WALK.w, W0, WALK.n0, WALK.n1),
  boards: steps(WALK.n0 + 0.3, WALK.n1 - 0.3, 0.3).map((n) => seg(level(0), WALK.w, n, W0, n)).join(''),
  // Junto da parede o assoalho fica mais escuro; na beira de fora pega a claridade do céu.
  inner: quad(level(0), -1, W0, WALK.n0, WALK.n1),
  outer: quad(level(0), WALK.w, -1.7, WALK.n0, WALK.n1),
  edge: quad(WALK_E, WALK.n0, WALK.n1, -0.18, 0) + quad(south(WALK.n0), WALK.w, W0, -0.18, 0),
  edgeLight: hline(WALK_E, WALK.n0, WALK.n1, -0.02) + hline(south(WALK.n0), WALK.w, W0, -0.02),
  gap: quad(WALK_E, WALK.n0, WALK.n1, SLAB_TOP, -0.18) + quad(south(WALK.n0), WALK.w, W0, SLAB_TOP, -0.18),
  tsuka: steps(N0, N1, 1.5).map((n) => quad(WALK_E, n - 0.09, n + 0.09, SLAB_TOP, -0.18)).join(''),
  ends: steps(WALK.n0 + 0.15, WALK.n1, 0.3).map((n) => vline(WALK_E, n, -0.16, -0.02)).join(''),
  snow: snowBand(samples(50).map((t) => WALK_E(lerp(WALK.n0, WALK.n1, t), 0)), 0.5, 1.2, 150),
}
const POSTS_W = pillars(WALK_POSTS, BAYS_E, 0.2, 0, 3.6, -1, 110)
const RAILS_E = [
  railing(south(WALK.n0 + 0.1), -2.1, -0.4, RAIL_H, 1.7, 151),
  railing(RAIL_E, WALK.n0 + 0.1, 19, RAIL_H, 1.5, 152),
  railing(RAIL_E, 22, WALK.n1, RAIL_H, 1.5, 153),
]
const STAIRS = {
  treads: each(STAIR.count - 1, (i) => quad(level(-STAIR.rise * (i + 1)), WALK.w - STAIR.run * (i + 1), WALK.w - STAIR.run * i, STAIR.n0, STAIR.n1)),
  risers: each(STAIR.count, (i) => quad(east(WALK.w - STAIR.run * i), STAIR.n0, STAIR.n1, -STAIR.rise * (i + 1), -STAIR.rise * i)),
  noses: each(STAIR.count, (i) => hline(east(WALK.w - STAIR.run * i), STAIR.n0, STAIR.n1, -STAIR.rise * i - 0.02)),
  // Banzo (sasara-geta) do lado sul, com o dente de cada degrau.
  stringer: poly(south(STAIR.n0), [[WALK.w, 0.06], [STAIR_FOOT - 0.1, -0.96], [STAIR_FOOT - 0.1, -1.04], [WALK.w, -0.32]]),
  newels: [STAIR.n0 - 0.12, STAIR.n1 + 0.12].map((n) => quad(east(WALK.w - 0.05), n - 0.09, n + 0.09, 0, 1.2) + quad(east(STAIR_FOOT - 0.1), n - 0.09, n + 0.09, -1, 0.2)).join(''),
  finials: [STAIR.n0 - 0.12, STAIR.n1 + 0.12].map((n) => giboshi(east(WALK.w - 0.05), n, 1.2) + giboshi(east(STAIR_FOOT - 0.1), n, 0.2)).join(''),
  rails: [STAIR.n0 - 0.12, STAIR.n1 + 0.12].map((n) => [1.02, 0.6].map((h) => line([P(WALK.w - 0.05, n, h), P(STAIR_FOOT - 0.1, n, h - 1)])).join('')).join(''),
  balusters: [STAIR.n0 - 0.12, STAIR.n1 + 0.12].map((n) => each(3, (i) => {
    const w = lerp(WALK.w - 0.05, STAIR_FOOT - 0.1, (i + 1) / 4)
    return line([P(w, n, 1.02 - (i + 1) / 4), P(w, n, -0.2 - (i + 1) / 4)])
  })).join(''),
  stone: quad(level(-1), STAIR_FOOT - 1.1, STAIR_FOOT, STAIR.n0 - 0.3, STAIR.n1 + 0.3),
  stoneEdge: quad(east(STAIR_FOOT - 1.1), STAIR.n0 - 0.3, STAIR.n1 + 0.3, -1.1, -1) + quad(south(STAIR.n0 - 0.3), STAIR_FOOT - 1.1, STAIR_FOOT, -1.1, -1),
  snow: each(STAIR.count - 1, (i) => quad(level(-STAIR.rise * (i + 1) + 0.06), WALK.w - STAIR.run * (i + 1) - 0.05, WALK.w - STAIR.run * i - 0.1, STAIR.n0 + 0.05, STAIR.n1 - 0.05)),
  // Trilha pisada no meio da neve dos degraus.
  path: each(STAIR.count - 1, (i) => quad(level(-STAIR.rise * (i + 1) + 0.06), WALK.w - STAIR.run * (i + 1), WALK.w - STAIR.run * i - 0.15, 20.2, 20.9)),
}
const SIGN_F = east(-2.23)
const SIGNS = [16, 25, 31]
const SIGN_ART = {
  boards: SIGNS.map((n) => quad(SIGN_F, n - 0.17, n + 0.17, 1.25, 2.55)).join(''),
  roofs: SIGNS.map((n) => draw(SIGN_F, ['M', [n - 0.24, 2.55], 'L', [n + 0.24, 2.55], 'L', [n, 2.7], 'Z'])).join(''),
  text: SIGNS.map((n, k) => each(8, (i) => quad(SIGN_F, n - 0.09 + noise(k * 9 + i) * 0.04, n + 0.06 + noise(k * 9 + i + 3) * 0.05, 2.38 - i * 0.14, 2.45 - i * 0.14))).join(''),
  seals: SIGNS.map((n) => quad(SIGN_F, n - 0.06, n + 0.06, 1.3, 1.42)).join(''),
}
const WALK_LANTERNS = [14.5, 17.5, 23.5, 26.5, 29.5, 32.5].map((n) => lantern(east(-1), n, 2.25, 0.62, 3.6))

function Walkway({ s }: { s: Season }) {
  const dim = EAST_DIM[s]
  const wood = shade(WOOD[s], dim)
  return (
    <g>
      <path d={PROPS.contact} fill={SHADE_TINT[s]} opacity={0.22} />
      <path d={WALKWAY.gap} fill={shade(DARK[s], 0.9)} />
      <path d={WALKWAY.tsuka} fill={shade(wood, 0.6)} />
      <path d={WALKWAY.floor} fill={shade(wood, 1.05)} />
      <path d={WALKWAY.inner} fill={SHADE_TINT[s]} opacity={0.45} />
      <path d={WALKWAY.outer} fill={PALETTE.light[s]} opacity={0.12} />
      <path d={WALKWAY.boards} stroke={shade(wood, 0.55)} strokeWidth={0.3} opacity={0.7} />
      <path d={WALKWAY.edge} fill={shade(wood, 0.86)} />
      <path d={WALKWAY.ends} stroke={shade(wood, 0.5)} strokeWidth={0.3} />
      <path d={WALKWAY.edgeLight} stroke={shade(WOOD_LIT[s], dim * 1.1)} strokeWidth={0.4} />
      <path d={WALKWAY.snow} fill={SNOW_SHADE} opacity={on(s, 3)} />
      <Lanterns items={WALK_LANTERNS} s={s} r={8} dim={0.85} />
      <Props s={s} />
      <Corner s={s} />
      <Posts p={POSTS_W} s={s} dim={dim * 1.1} lit={0.4} />
      <path d={SIGN_ART.boards} fill={shade(WOOD_LIT[s], dim * 1.25)} />
      <path d={SIGN_ART.roofs} fill={shade(wood, 0.55)} />
      <path d={SIGN_ART.text} fill={IRON} opacity={0.85} />
      <path d={SIGN_ART.seals} fill="#B8382A" opacity={0.8} />
      {RAILS_E.map((r, k) => <Railing key={k} r={r} s={s} dim={k ? dim * 1.1 : 1} />)}
      {/* Escada da entrada lateral. */}
      <path d={STAIRS.stone} fill={shade(PALETTE.stone[s], 0.95)} />
      <path d={STAIRS.stoneEdge} fill={shade(PALETTE.stoneDark[s], 0.9)} />
      <path d={STAIRS.stringer} fill={shade(WOOD[s], 0.9)} />
      <path d={STAIRS.risers} fill={shade(wood, 0.7)} />
      <path d={STAIRS.treads} fill={shade(wood, 1.3)} />
      <path d={STAIRS.noses} stroke={shade(WOOD_LIT[s], dim * 1.2)} strokeWidth={0.4} />
      <path d={STAIRS.balusters} stroke={shade(wood, 0.9)} strokeWidth={0.6} />
      <path d={STAIRS.rails} fill="none" stroke={shade(wood, 1.25)} strokeWidth={1} strokeLinecap="round" />
      <path d={STAIRS.newels} fill={shade(wood, 1.1)} />
      <path d={STAIRS.finials} fill={shade(BRONZE[s], 1.1)} />
      <g opacity={on(s, 3)}>
        <path d={STAIRS.snow} fill={SNOW_SHADE} />
        <path d={STAIRS.path} fill={shade(wood, 1.2)} opacity={0.7} />
      </g>
    </g>
  )
}

// Espessura de um beiral (de edge), pintada; dim < 1 escurece as faces voltadas para leste.
function EaveEdge({ e, s, dim }: { e: Edge; s: Season; dim: number }) {
  const def = useDef()
  const wood = WOOD[s]
  const bark = BARK[s]
  return (
    <g>
      <path d={e.shadow} fill={shade(WOOD_DARK[s], 0.7 * dim)} />
      <path d={e.ends} fill={shade(WOOD_LIT[s], 0.95 * dim)} />
      <path d={e.fascia} fill={shade(wood, 0.85 * dim)} />
      <path d={e.fasciaLine} fill="none" stroke={shade(WOOD_LIT[s], dim)} strokeWidth={0.3} />
      <path d={e.bark} fill={dim < 1 ? shade(bark, 1.15 * dim) : def.url('kz-hall-cut')} />
      <path d={e.bulge} fill={shade(BARK_LIT[s], dim)} opacity={0.35} />
      <path d={e.layers} fill="none" stroke={shade(bark, 0.62 * dim)} strokeWidth={0.25} opacity={0.85} />
      <path d={e.lip} fill="none" stroke={shade(BARK_LIT[s], 1.25 * dim)} strokeWidth={0.4} />
    </g>
  )
}

// Fiadas e veios de uma água (de shingles).
function ShingleLines({ g, s, dim }: { g: Shingles; s: Season; dim: number }) {
  const bark = BARK[s]
  return (
    <g fill="none">
      <path d={g.light} stroke={shade(BARK_LIT[s], 1.1 * dim)} strokeWidth={0.3} opacity={0.3} />
      <path d={g.dark} stroke={shade(bark, 0.6 * dim)} strokeWidth={0.35} opacity={0.5} />
      <path d={g.veinsDark} stroke={shade(bark, 0.55 * dim)} strokeWidth={0.35} opacity={0.2} />
      <path d={g.veinsLight} stroke={shade(BARK_LIT[s], 1.2 * dim)} strokeWidth={0.35} opacity={0.14} />
    </g>
  )
}

/*
 * Mokoshi do lado leste: o telhado-saia de hiwadabuki sobre o corredor, encostado na parede do corpo logo abaixo do
 * beiral grande, que o deixa quase todo na sombra. A ponta sul é cortada reta, com a casca à vista no corte e a tábua
 * de arremate por baixo, e sobe um pouco; para o norte ele segue e dobra o canto, fora de vista.
 */
const MOK = { w: -3, n0: N0 - 1.4, n1: N1 + 3.6, eave: 3.6, wall: 5.05 }
const MOK_LAYERS = [2.4, 3.6, 6.6]
const mokSori = (a: number) => 0.35 * (1 - a) ** 8
const MOK_EAVE = samples(48).map((a): Pt => P(MOK.w, lerp(MOK.n0, MOK.n1, a), MOK.eave + mokSori(a)))
const MOK_ROOF: Surface = (a, t) => P(lerp(MOK.w, W0, t), lerp(MOK.n0, MOK.n1, a), lerp(MOK.eave + MOK_LAYERS[2] / M + mokSori(a), MOK.wall, t ** 1.12))
const MOK_EDGE = edge(MOK_EAVE, MOK_LAYERS, 2, 0.45, 120)
const MOK_SHINGLES = shingles(MOK_ROOF, 7, 70, 121)
const MOK_END = samples(8).map((t) => MOK_ROOF(0, t))
const MOK_ART = {
  cut: band(MOK_END, -MOK_LAYERS[2], 0),
  cutLayers: each(7, (k) => line(up(MOK_END, -0.8 - k * 0.8))),
  board: band(MOK_END, -MOK_LAYERS[2] - 2.6, -MOK_LAYERS[2]),
  // Viga (keta) sobre os pilares de fora e as pontas dos caibros que saem dela, no pouco que o beiral deixa ver.
  beam: quad(WALK_POSTS, N0 - 0.6, N1 + 0.6, 3.25, 3.6),
  // Sombra do beiral grande na metade de cima da água.
  cast: onSurface(MOK_ROOF, 0, 1, 0.5, 1, 122, 0.02),
  castSoft: onSurface(MOK_ROOF, 0, 1, 0.28, 0.5, 123, 0.03),
  ridge: line(samples(30).map((a) => MOK_ROOF(a, 1))),
}

function Mokoshi({ s }: { s: Season }) {
  const def = useDef()
  const dim = EAST_DIM[s]
  return (
    <g>
      <path d={MOK_ART.beam} fill={shade(WOOD[s], dim * 0.7)} />
      <EaveEdge e={MOK_EDGE} s={s} dim={dim} />
      <path d={outline(MOK_ROOF)} fill={def.url('kz-hall-roof-e')} />
      <ShingleLines g={MOK_SHINGLES} s={s} dim={dim} />
      <g clipPath={def.url('kz-hall-mok')}>
        <path d={mossTufts(MOK_ROOF, 40, 124, 0.9)} fill={MOSS[s]} opacity={MOSSY[s]} />
        <path d={mossTufts(MOK_ROOF, 22, 125, 0.7)} fill={shade(MOSS[s], 1.3)} opacity={MOSSY[s] * 0.6} />
        <path d={fallen(MOK_ROOF, 34, 126)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        <path d={fallen(MOK_ROOF, 16, 127)} fill={MAPLE_LEAF[4]} opacity={on(s, 2)} />
        <path d={petals(MOK_ROOF, 50, 128)} fill={PETAL} opacity={on(s, 0) * 0.85} />
      </g>
      <path d={MOK_ART.cast} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.75} />
      <path d={MOK_ART.castSoft} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.3} />
      {/* Corte da ponta sul, voltado para o sol. */}
      <path d={MOK_ART.board} fill={shade(WOOD[s], 1.05)} />
      <path d={MOK_ART.cut} fill={def.url('kz-hall-cut')} />
      <path d={MOK_ART.cutLayers} fill="none" stroke={shade(BARK[s], 0.62)} strokeWidth={0.25} />
      <path d={line(MOK_END)} fill="none" stroke={shade(BARK_LIT[s], 1.3)} strokeWidth={0.4} />
      <g opacity={on(s, 3)}>
        <path d={snowCap(MOK_ROOF, 2.6, 129, 60)} fill={SNOW_SHADE} />
        <path d={lumps(MOK_ROOF, 14, 1.6, 131)} fill={SNOW} opacity={0.7} />
        <path d={icicles(up(MOK_EAVE, 3.6), 44, 4, 133)} fill={SNOW} opacity={0.85} />
        <path d={band(MOK_END, -1.5, 2.2)} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Ponta oeste: do mokoshi do outro lado só se vê o corte da ponta sul, o pilar de canto do corredor e o guarda-corpo,
 * além do canto da fachada; o resto fica atrás do corpo.
 */
const WEST_F = south(MOK.n0)
const WEST = {
  beyond: quad(south(N0 + 0.4), W1, W1 + 3, 0, 4.6),
  floor: quad(level(0), W1, W1 + 2.2, WALK.n0, N0 + 3),
  edge: quad(south(WALK.n0), W1, W1 + 2.2, -0.18, 0),
  gap: quad(south(WALK.n0), W1, W1 + 2.2, SLAB_TOP, -0.18),
  post: pillars(south(N0), [W1 + 2], 0.2, 0, 3.6, 1, 160),
  beam: quad(south(N0), W1, W1 + 2.6, 3.25, 3.6),
  cut: poly(WEST_F, [[W1, MOK.wall], [W1 + 3, MOK.eave + MOK_LAYERS[2] / M], [W1 + 3, MOK.eave + 0.25], [W1, MOK.wall - 0.5]]),
  cutLayers: each(6, (k) => seg(WEST_F, W1, MOK.wall - 0.07 - k * 0.07, W1 + 3, MOK.eave + MOK_LAYERS[2] / M - 0.07 - k * 0.07)),
  board: poly(WEST_F, [[W1, MOK.wall - 0.5], [W1 + 3, MOK.eave + 0.25], [W1 + 3, MOK.eave], [W1, MOK.wall - 0.75]]),
  top: seg(WEST_F, W1, MOK.wall, W1 + 3, MOK.eave + MOK_LAYERS[2] / M),
  snow: band([WEST_F(W1 + 3.1, MOK.eave + 0.5), WEST_F(W1, MOK.wall)], -1, 2.6),
}
const RAIL_W = railing(south(WALK.n0 + 0.1), W1 + 0.4, W1 + 2.1, RAIL_H, 1.7, 161)

function WestEnd({ s }: { s: Season }) {
  const def = useDef()
  const wood = WOOD[s]
  return (
    <g>
      <path d={WEST.beyond} fill={shade(wood, 0.36)} />
      <path d={WEST.gap} fill={DARK[s]} />
      <path d={WEST.floor} fill={shade(wood, 0.8)} />
      <path d={WEST.edge} fill={shade(wood, 1.15)} />
      <path d={WEST.beam} fill={shade(wood, 0.7)} />
      <Posts p={WEST.post} s={s} />
      <Railing r={RAIL_W} s={s} dim={1} />
      <path d={WEST.board} fill={shade(wood, 1.05)} />
      <path d={WEST.cut} fill={def.url('kz-hall-cut')} />
      <path d={WEST.cutLayers} stroke={shade(BARK[s], 0.62)} strokeWidth={0.25} />
      <path d={WEST.top} stroke={shade(BARK_LIT[s], 1.3)} strokeWidth={0.4} />
      <path d={WEST.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Alas (gakuya), os dois alpendres que avançam do raidō de cada lado do palco: abertas, de pilares redondos, com a
 * travessa (nuki), os kaerumata e a viga (keta) em cima (o guarda-corpo em volta é da parte do palco). O telhado é
 * de hiwadabuki com a cumeeira norte-sul, que entra na água sul do telhado grande, e a empena voltada para o sul: as
 * tábuas de empena (hafu) com a ferragem nas pontas e no alto, o gegyo em nabo (kabura-gegyo) com as barbatanas (hire)
 * e a roseta de seis pétalas (rokuyō), e no tímpano recuado a viga arqueada (kōryō), o pendural (taiheizuka) e as
 * tábuas ao alto. De cada telhado só se vê a água leste; a oeste fica de costas, atrás da empena.
 */
const WING = { over: 1, eave: 3.7, ridge: 7.8, plate: 3.45 }
const WING_LAYERS = [2.6, 3.8, 8.4]
const WING_TOP = WING.eave + WING_LAYERS[2] / M
// Onde a cumeeira da ala encontra a água sul do telhado grande.
const WING_MEET = steps(E_N[0], E_N[0] + 4, 0.1).find((n) => roofAt(n) >= WING.ridge) ?? E_N[0] + 2
const wingSori = (a: number) => 0.3 * (1 - clamp(a)) ** 6
const wingH = (t: number, lift: number) => lerp(WING_TOP + lift, WING.ridge, t ** 1.12)

function wing({ w0, w1, n0, n1 }: (typeof WINGS)[number], k: number) {
  const mid = (w0 + w1) / 2
  const g = n0 - WING.over
  const lift = (n: number) => wingSori((n - g) / (n1 - g))
  const slope = (na: number, nb: number): Surface => (a, t) => P(lerp(w0 - WING.over, mid, t), lerp(na, nb, a), wingH(t, lift(lerp(na, nb, a))))
  const front = slope(g, E_N[0] + 0.4)
  const back = slope(E_N[0], n1)
  const eave = samples(28).map((a): Pt => P(w0 - WING.over, lerp(g, n1, a), WING.eave + wingSori(a)))
  const rakes = [w0 - WING.over, w1 + WING.over].map((w) => samples(14).map((t): Pt => P(lerp(w, mid, t), g, wingH(t, lift(g)))))
  const G = south(g)
  const T = south(n0)
  const apex = WING.ridge - 0.92
  const peak = WING.ridge - 1.05
  const valley = steps(E_N[0], WING_MEET, 0.1).map((n): Pt => P(mid - ((WING.ridge - roofAt(n)) / (WING.ridge - WING_TOP)) * (mid - w0 + WING.over), n, roofAt(n)))
  const ridge = [P(mid, g - 0.05, WING.ridge), P(mid, WING_MEET, WING.ridge)]
  return {
    k, front, back, ridge,
    // Corpo: pilares da frente (ao sol), do meio e os da parede, vigas e travessas.
    posts: pillars(T, [w0, mid, w1], 0.27, 0, WING.plate, 1, 170 + k),
    midPosts: pillars(south((n0 + n1) / 2), [w0, w1], 0.27, 0, WING.plate, 1, 172 + k),
    keta: quad(T, w0 - 0.55, w1 + 0.55, WING.plate, WING.eave + 0.1),
    nuki: quad(T, w0, w1, 2.86, 3.02),
    frogs: [w0 + 1.5, w1 - 1.5].map((u) => kaerumata(T, u, 3.02)).join(''),
    sideBeams: [w0, w1].map((w) => quad(east(w), n0, n1, WING.plate, WING.eave + 0.1) + quad(east(w), n0, n1, 2.86, 3.02)).join(''),
    beamLight: hline(T, w0 - 0.55, w1 + 0.55, WING.eave + 0.07) + hline(T, w0, w1, 3),
    beamDark: hline(T, w0 - 0.55, w1 + 0.55, WING.plate) + hline(T, w0, w1, 2.86),
    nails: [w0, mid, w1].map((u) => rosette(T, u, WING.plate + 0.17, 0.07)).join(''),
    // Esteiras de bambu (misu) enroladas debaixo da travessa, presas por dois cordões de borla.
    blinds: [[w0 + 0.4, mid - 0.4], [mid + 0.4, w1 - 0.4]].map(([a, b]) => quad(T, a, b, 2.64, 2.86)).join(''),
    blindLines: [[w0 + 0.4, mid - 0.4], [mid + 0.4, w1 - 0.4]].map(([a, b]) => [2.7, 2.76, 2.82].map((h) => hline(T, a, b, h)).join('')).join(''),
    blindTies: [[w0 + 0.4, mid - 0.4], [mid + 0.4, w1 - 0.4]].map(([a, b]) => [0.25, 0.75].map((t) => quad(T, lerp(a, b, t) - 0.04, lerp(a, b, t) + 0.04, 2.4, 2.88)).join('')).join(''),
    // Sombra das hafu e do beiral no alto dos pilares da frente.
    shade: quad(T, w0 - 0.55, w1 + 0.55, WING.plate - 1.3, WING.eave + 0.1),
    // Tabuleta da ala, pendurada no meio da viga da frente.
    tablet: quad(south(n0 - 0.06), mid - 0.75, mid + 0.75, WING.plate - 0.08, WING.plate + 0.5),
    tabletFace: quad(south(n0 - 0.06), mid - 0.65, mid + 0.65, WING.plate, WING.plate + 0.42),
    tabletText: [0.3, -0.3].map((d, i) => glyph(south(n0 - 0.06), mid + d, WING.plate + 0.21, 0.32, 173 + k * 7 + i)).join(''),
    // Telhado: a borda leste, as duas tábuas de empena e o corte da casca por cima delas.
    edge: edge(eave, WING_LAYERS, 2, 0.45, 178 + k),
    eave,
    shingles: [shingles(front, 12, 50, 180 + k), shingles(back, 12, 40, 182 + k)],
    cut: rakes.map((r) => band(r, -5, 0)).join(''),
    cutLayers: rakes.map((r) => each(6, (i) => line(up(r, -0.7 - i * 0.75)))).join(''),
    cutTop: rakes.map(line).join(''),
    hafu: rakes.map((r) => band(r, -11, -5)).join(''),
    hafuRib: rakes.map((r) => line(up(r, -8))).join(''),
    hafuEdge: rakes.map((r) => line(up(r, -10.7))).join(''),
    hafuShade: rakes.map((r) => band(r, -17, -11)).join(''),
    // Ferragens de bronze nas pontas das hafu e no encontro delas (ogami).
    fittings: rakes.map((r) => band(r.slice(0, 3), -11, -5)).join('') + poly(G, [[mid - 0.5, apex + 0.42], [mid + 0.5, apex + 0.42], [mid + 0.36, apex - 0.02], [mid - 0.36, apex - 0.02]]),
    studs: rakes.map((r) => [0.3, 0.5, 0.7].map((t) => blob(add(along(r, t), [0, 8]), 0.7, 0.7, 1, 0)).join('')).join(''),
    gegyo: draw(G, ['M', [mid - 0.24, apex], 'L', [mid + 0.24, apex], 'Q', [mid + 0.56, apex - 0.5], [mid + 0.16, apex - 0.95], 'Q', [mid + 0.1, apex - 1.12], [mid, apex - 1.22], 'Q', [mid - 0.1, apex - 1.12], [mid - 0.16, apex - 0.95], 'Q', [mid - 0.56, apex - 0.5], [mid - 0.24, apex], 'Z']),
    fins: [1, -1].map((d) => draw(G, ['M', [mid + d * 0.3, apex - 0.12], 'Q', [mid + d * 0.95, apex - 0.42], [mid + d * 0.8, apex - 0.8], 'Q', [mid + d * 0.62, apex - 0.52], [mid + d * 0.36, apex - 0.58], 'Z'])).join(''),
    rokuyo: rosette(G, mid, apex - 0.45, 0.14),
    rokuyoCore: rosette(G, mid, apex - 0.45, 0.06),
    // Tímpano (tsuma), um metro para dentro da empena.
    gable: poly(T, [[w0 - 0.3, WING.eave + 0.05], [w1 + 0.3, WING.eave + 0.05], [mid, peak]]),
    gableBoards: steps(w0, w1, 0.3).map((u) => vline(T, u, WING.eave + 0.1, lerp(peak, WING.eave, Math.abs(u - mid) / (mid - w0 + 0.3)))).join(''),
    koryo: draw(T, ['M', [w0 - 0.3, WING.eave + 0.05], 'L', [w1 + 0.3, WING.eave + 0.05], 'L', [w1 + 0.3, WING.eave + 0.4], 'Q', [mid, WING.eave + 0.62], [w0 - 0.3, WING.eave + 0.4], 'Z']) +
      quad(T, mid - 1.5, mid + 1.5, 5.25, 5.5),
    kingPost: quad(T, mid - 0.17, mid + 0.17, WING.eave + 0.5, peak - 0.3) + [-1.2, 1.2].map((d) => quad(T, mid + d - 0.12, mid + d + 0.12, WING.eave + 0.5, 5.25)).join(''),
    gableFrogs: kaerumata(T, mid, 5.5) + [-0.6, 0.6].map((d) => kaerumata(T, mid + d * 1, WING.eave + 0.52)).join(''),
    // Cumeeira de casca, roliça, com a tábua de arremate (oni-ita) na ponta da empena, e o trecho que sobe a água grande.
    gusset: shape([ridge[0], ridge[1], ...[...valley].reverse()]),
    valley: line(valley),
    oni: poly(G, [[mid - 0.34, WING.ridge - 0.25], [mid + 0.34, WING.ridge - 0.25], [mid + 0.26, WING.ridge + 0.3], [mid, WING.ridge + 0.62], [mid - 0.26, WING.ridge + 0.3]]),
    oniMark: rosette(G, mid, WING.ridge + 0.08, 0.1),
    snowRakes: rakes.map((r, i) => snowBand(r, 0.4, 2.6, 184 + k * 2 + i)).join(''),
  }
}
type Wing = ReturnType<typeof wing>
const WING_ART = WINGS.map(wing)

function WingBody({ g, s }: { g: Wing; s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={g.sideBeams} fill={shade(wood, 0.5)} />
      <Posts p={g.midPosts} s={s} dim={0.7} lit={0.35} />
      <Posts p={g.posts} s={s} />
      <path d={g.nuki + g.keta} fill={shade(wood, 1.08)} />
      <path d={g.frogs} fill={shade(wood, 0.8)} />
      <path d={g.beamLight} stroke={WOOD_LIT[s]} strokeWidth={0.4} opacity={0.8} />
      <path d={g.beamDark} stroke={WOOD_DARK[s]} strokeWidth={0.5} opacity={0.8} />
      <path d={g.nails} fill={BRONZE[s]} />
      <path d={g.blinds} fill="#B8A468" />
      <path d={g.blindLines} stroke="#8A7644" strokeWidth={0.25} />
      <path d={g.blindTies} fill="#B8382A" />
      <path d={g.shade} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.75} />
      <path d={g.tablet} fill={shade(WOOD_DARK[s], 0.8)} />
      <path d={g.tabletFace} fill={shade(WOOD_DARK[s], 1.5)} />
      <path d={g.tabletText} fill={GILT[s]} opacity={0.9} />
    </g>
  )
}

// Trecho de trás da água leste da ala, que passa por baixo do beiral grande até a parede.
function WingBack({ g, s }: { g: Wing; s: Season }) {
  const def = useDef()
  const dim = EAST_DIM[s]
  return (
    <g>
      <EaveEdge e={g.edge} s={s} dim={dim} />
      <path d={outline(g.back, 16)} fill={def.url('kz-hall-roof-e')} />
      <ShingleLines g={g.shingles[1]} s={s} dim={dim} />
      <path d={outline(g.back, 16)} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.7} />
      <path d={snowCap(g.back, 2, 186 + g.k, 20)} fill={SNOW_SHADE} opacity={on(s, 3)} />
    </g>
  )
}

function WingRoof({ g, s }: { g: Wing; s: Season }) {
  const def = useDef()
  const dim = EAST_DIM[s]
  const wood = WOOD[s]
  const bark = BARK[s]
  return (
    <g>
      <path d={outline(g.front, 20)} fill={def.url('kz-hall-roof-e')} />
      <path d={g.gusset} fill={shade(bark, 0.74)} />
      <ShingleLines g={g.shingles[0]} s={s} dim={dim} />
      <g clipPath={def.url(`kz-hall-wing-${g.k}`)}>
        <path d={mossTufts(g.front, 16, 188 + g.k, 0.7)} fill={MOSS[s]} opacity={MOSSY[s]} />
        <path d={fallen(g.front, 12, 190 + g.k)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        <path d={fallen(g.front, 6, 192 + g.k)} fill={MAPLE_LEAF[4]} opacity={on(s, 2)} />
        <path d={petals(g.front, 18, 194 + g.k)} fill={PETAL} opacity={on(s, 0) * 0.85} />
      </g>
      <path d={g.valley} fill="none" stroke={shade(bark, 0.45)} strokeWidth={0.9} />
      {/* Tímpano na sombra das hafu. */}
      <path d={g.gable} fill={def.url('kz-hall-gable')} />
      <path d={g.gableBoards} stroke={shade(wood, 0.45)} strokeWidth={0.3} />
      <path d={g.koryo + g.kingPost} fill={shade(wood, 0.98)} />
      <path d={g.gableFrogs} fill={shade(wood, 0.8)} />
      <path d={g.hafuShade} fill={SHADE_TINT[s]} opacity={0.55} />
      {/* Empena: a casca cortada, as hafu, as ferragens e o gegyo. */}
      <path d={g.cut} fill={def.url('kz-hall-cut')} />
      <path d={g.cutLayers} fill="none" stroke={shade(bark, 0.62)} strokeWidth={0.25} />
      <path d={g.hafu} fill={shade(wood, 1.12)} />
      <path d={g.hafuRib} fill="none" stroke={shade(wood, 0.7)} strokeWidth={0.5} />
      <path d={g.hafuEdge} fill="none" stroke={WOOD_DARK[s]} strokeWidth={0.5} />
      <path d={g.fittings} fill={shade(BRONZE[s], 1.05)} />
      <path d={g.studs} fill={shade(BRONZE[s], 1.6)} />
      <path d={g.fins} fill={shade(wood, 0.95)} />
      <path d={g.gegyo} fill={shade(wood, 1.2)} stroke={WOOD_DARK[s]} strokeWidth={0.35} />
      <path d={g.rokuyo} fill={shade(BRONZE[s], 1.3)} />
      <path d={g.rokuyoCore} fill={WOOD_DARK[s]} />
      <path d={g.cutTop} fill="none" stroke={shade(BARK_LIT[s], 1.3)} strokeWidth={0.45} />
      {/* Cumeeira roliça de casca e a tábua da ponta. */}
      <path d={line(g.ridge)} fill="none" stroke={shade(bark, 0.6)} strokeWidth={3.4} strokeLinecap="round" />
      <path d={line(g.ridge)} fill="none" stroke={shade(BARK_LIT[s], 1.05)} strokeWidth={1.1} strokeLinecap="round" transform="translate(-0.6 -0.9)" />
      <path d={g.oni} fill={shade(wood, 0.9)} stroke={WOOD_DARK[s]} strokeWidth={0.35} />
      <path d={g.oniMark} fill={shade(BRONZE[s], 1.3)} />
      <g opacity={on(s, 3)}>
        <path d={snowCap(g.front, 2.4, 196 + g.k, 24)} fill={SNOW_SHADE} />
        <path d={lumps(g.front, 5, 1.5, 198 + g.k)} fill={SNOW} opacity={0.7} />
        <path d={g.snowRakes} fill={def.url('kz-hall-snow')} />
        <path d={line(g.ridge)} fill="none" stroke={SNOW} strokeWidth={3.6} strokeLinecap="round" transform="translate(0 -1.6)" />
        <path d={icicles(up(g.eave.slice(0, 14), 3.8), 14, 3.4, 199 + g.k)} fill={SNOW} opacity={0.85} />
      </g>
    </g>
  )
}

/*
 * Telhado grande. As duas bordas com as fiadas de caibros e o corte grosso da casca; a água sul, ao sol, e a leste, na
 * sombra, com as fiadas, os veios, os remendos de casca mais nova, o musgo, e o que a estação deixa cair por cima;
 * as três espigas à vista (a do canto sudeste e as duas de contorno), roliças, de casca.
 */
const EDGE_S = edge(EAVE_S, EAVE_LAYERS, 3.1, 0.75, 200)
const EDGE_E = edge(EAVE_E, EAVE_LAYERS, 2.3, 0.6, 201)
const SHINGLES_S = shingles(ROOF_S, 42, 300, 202)
const SHINGLES_E = shingles(ROOF_E, 38, 170, 203)
const HIPS = hip(ROOF_S, 1) + hip(ROOF_S, 0) + hip(ROOF_E, 1)
// Remendos: a casca trocada há menos tempo é mais clara e avermelhada; a mais velha, cinzenta.
const PATCHES_NEW = onSurface(ROOF_S, 0.12, 0.3, 0.08, 0.3, 204) + onSurface(ROOF_S, 0.62, 0.74, 0.5, 0.72, 205) + onSurface(ROOF_E, 0.5, 0.72, 0.1, 0.34, 206)
const PATCHES_OLD = onSurface(ROOF_S, 0.4, 0.58, 0.22, 0.5, 207) + onSurface(ROOF_S, 0.8, 0.95, 0.1, 0.3, 208) + onSurface(ROOF_E, 0.15, 0.4, 0.3, 0.6, 209) + onSurface(ROOF_S, 0.2, 0.36, 0.6, 0.9, 210)
// Bojo do beiral: a casca engrossa na borda e a água arredonda ali antes de subir.
const SWELL_S = shape([...samples(60).map((a) => ROOF_S(a, 0)), ...samples(60).map((a) => ROOF_S(1 - a, 0.035))])
const SWELL_E = shape([...samples(40).map((a) => ROOF_E(a, 0)), ...samples(40).map((a) => ROOF_E(1 - a, 0.04))])
// Marcas escuras de escorrimento abaixo da cumeeira e ao longo das espigas.
const RUNOFF = each(46, (i) => {
  const a = (i + noise(i + 211)) / 46
  return line([ROOF_S(a, 1), ROOF_S(a + (noise(i + 212) - 0.5) * 0.004, 0.84 - noise(i + 213) * 0.14)])
})

function GreatRoof({ s }: { s: Season }) {
  const def = useDef()
  const bark = BARK[s]
  const dim = EAST_DIM[s]
  return (
    <g>
      <EaveEdge e={EDGE_E} s={s} dim={dim} />
      <EaveEdge e={EDGE_S} s={s} dim={1} />
      <path d={outline(ROOF_E)} fill={def.url('kz-hall-roof-e')} />
      <ShingleLines g={SHINGLES_E} s={s} dim={dim} />
      <path d={outline(ROOF_S, 88)} fill={def.url('kz-hall-roof-s')} />
      <ShingleLines g={SHINGLES_S} s={s} dim={1} />
      <path d={PATCHES_NEW} fill={shade(BARK_LIT[s], 1.12)} opacity={0.07} />
      <path d={PATCHES_OLD} fill={shade(bark, 0.7)} opacity={0.07} />
      <path d={RUNOFF} fill="none" stroke={shade(bark, 0.5)} strokeWidth={1.1} opacity={0.22} />
      <path d={SWELL_S} fill={BARK_LIT[s]} opacity={0.3} />
      {/* Degrau do nokizuke: a borda engrossada acaba num ressalto fino, uns dois palmos acima do beiral. */}
      <path d={course(ROOF_S, 0.036) + course(ROOF_E, 0.042)} fill="none" stroke={shade(bark, 0.5)} strokeWidth={0.5} opacity={0.6} />
      <path d={SWELL_E} fill={BARK_LIT[s]} opacity={0.14} />
      <g clipPath={def.url('kz-hall-clip-s')}>
        <path d={mossTufts(ROOF_S, 70, 214, 0.35)} fill={MOSS[s]} opacity={MOSSY[s] * 0.8} />
        <path d={mossTufts(ROOF_S, 36, 215, 0.25)} fill={shade(MOSS[s], 1.3)} opacity={MOSSY[s] * 0.5} />
        <path d={fallen(ROOF_S, 150, 216, 1.1)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        <path d={fallen(ROOF_S, 70, 217, 1)} fill={MAPLE_LEAF[4]} opacity={on(s, 2) * 0.9} />
        <path d={fallen(ROOF_S, 50, 218, 0.9)} fill={MAPLE_LEAF[1]} opacity={on(s, 2) * 0.9} />
        <path d={petals(ROOF_S, 260, 219)} fill={PETAL} opacity={on(s, 0) * 0.8} />
      </g>
      <g clipPath={def.url('kz-hall-clip-e')}>
        <path d={mossTufts(ROOF_E, 80, 220, 0.6)} fill={MOSS[s]} opacity={MOSSY[s]} />
        <path d={mossTufts(ROOF_E, 40, 221, 0.45)} fill={shade(MOSS[s], 1.3)} opacity={MOSSY[s] * 0.6} />
        <path d={fallen(ROOF_E, 90, 222, 1.1)} fill={MAPLE_LEAF[s]} opacity={on(s, 2)} />
        <path d={fallen(ROOF_E, 40, 223, 1)} fill={MAPLE_LEAF[4]} opacity={on(s, 2) * 0.9} />
        <path d={petals(ROOF_E, 130, 224)} fill={PETAL} opacity={on(s, 0) * 0.7} />
      </g>
      {/* O céu no alto das águas, mais íngreme, e o sol rasante na parte de baixo da água sul. */}
      <path d={outline(ROOF_S, 88)} fill={def.url('kz-hall-sky')} />
      <path d={outline(ROOF_S, 88)} fill={def.url('kz-hall-sun')} />
      <path d={course(ROOF_S, 0.012)} fill="none" stroke={PALETTE.light[s]} strokeWidth={1.3} opacity={0.3} />
      {/* Espigas: o rolo escuro de casca com o lombo claro. */}
      <path d={HIPS} fill="none" stroke={shade(bark, 0.58)} strokeWidth={4.6} strokeLinecap="round" />
      <path d={HIPS} fill="none" stroke={shade(BARK_LIT[s], 1.02)} strokeWidth={1.5} strokeLinecap="round" transform="translate(-0.8 -1.1)" />
      <path d={hip(ROOF_S, 1)} fill="none" stroke={SHADE_TINT[s]} strokeWidth={3} opacity={0.3} transform="translate(2.6 0.6)" />
      <g opacity={on(s, 3)}>
        <path d={snowCap(ROOF_E, 3.4, 225)} fill={SNOW_SHADE} />
        <path d={snowCap(ROOF_S, 4.4, 226, 110)} fill={def.url('kz-hall-snow')} />
        <path d={lumps(ROOF_S, 34, 2.6, 227) + lumps(ROOF_E, 16, 2.2, 228)} fill={SNOW_SHADE} opacity={0.45} />
        <path d={line(samples(88).map((a) => add(ROOF_S(a, 0), [0, 3.6])))} fill="none" stroke={SNOW_SHADE} strokeWidth={0.9} />
        <path d={HIPS} fill="none" stroke={SNOW} strokeWidth={4.4} strokeLinecap="round" transform="translate(0 -1.8)" />
        <path d={icicles(up(EAVE_S, 6.4), 150, 7, 229) + icicles(up(EAVE_E, 6.4), 70, 5, 230)} fill={SNOW} opacity={0.85} />
      </g>
    </g>
  )
}

/*
 * Cumeeira (ōmune): uma caixa comprida de madeira forrada de cobre (hakomune), já toda em azinhavre, sobre uma soleira
 * mais larga, com a tampa (kasagi) que passa dos lados, as emendas das chapas, os rebites e os emblemas redondos; em
 * cada ponta a tábua do ogro (oni-ita) com as barbatanas (hire) e o chifre (toribusuma) curvado para cima.
 */
const BOX_W = [RIDGE_W[0] + 0.5, RIDGE_W[1] - 0.5]
const BOX_N = [RIDGE_N - 0.5, RIDGE_N + 0.5]
const BOX_H = [RIDGE_FOOT - 0.15, RIDGE + 0.25]
const BOX_S = south(BOX_N[0])
const BOX_E = east(BOX_W[1])
const oniIta = (w: number) => {
  const f = east(w)
  const [lo, hi] = BOX_H
  return {
    board: poly(f, [[RIDGE_N - 1.05, lo - 0.35], [RIDGE_N + 1.05, lo - 0.35], [RIDGE_N + 0.85, hi - 0.1], [RIDGE_N + 0.5, hi + 0.4], [RIDGE_N, hi + 0.55], [RIDGE_N - 0.5, hi + 0.4], [RIDGE_N - 0.85, hi - 0.1]]),
    fins: [1, -1].map((d) => draw(f, ['M', [RIDGE_N + d * 0.95, lo - 0.35], 'Q', [RIDGE_N + d * 1.7, lo - 0.3], [RIDGE_N + d * 1.75, lo + 0.35], 'Q', [RIDGE_N + d * 1.35, lo + 0.05], [RIDGE_N + d * 0.92, lo + 0.25], 'Z'])).join(''),
    horn: capsule(f(RIDGE_N, hi + 0.45), add(f(RIDGE_N, hi + 1.25), [w < 15 ? 4 : -4, 0]), 1.5, 0.6),
    face: rosette(f, RIDGE_N, (lo + hi) / 2 + 0.1, 0.42),
    eyes: [-0.17, 0.17].map((d) => rosette(f, RIDGE_N + d, (lo + hi) / 2 + 0.2, 0.07)).join(''),
    rim: draw(f, ['M', [RIDGE_N - 0.85, hi - 0.1], 'L', [RIDGE_N - 0.5, hi + 0.4], 'L', [RIDGE_N, hi + 0.55], 'L', [RIDGE_N + 0.5, hi + 0.4], 'L', [RIDGE_N + 0.85, hi - 0.1]]),
  }
}
const ONI = [oniIta(BOX_W[0] + 0.3), oniIta(BOX_W[1] - 0.3)]
const CRESTS = samples(4).map((t) => lerp(BOX_W[0] - 2, BOX_W[1] + 2, t))
const RIDGE_ART = {
  sole: quad(south(BOX_N[0] - 0.25), BOX_W[0] + 0.2, BOX_W[1] - 0.2, BOX_H[0] - 0.1, BOX_H[0] + 0.3) + quad(east(BOX_W[1] - 0.2), BOX_N[0] - 0.25, BOX_N[1] + 0.25, BOX_H[0] - 0.1, BOX_H[0] + 0.3),
  soleTop: quad(level(BOX_H[0] + 0.3), BOX_W[0] + 0.2, BOX_W[1] - 0.2, BOX_N[0] - 0.25, BOX_N[0]),
  south: quad(BOX_S, BOX_W[0], BOX_W[1], BOX_H[0] + 0.3, BOX_H[1]),
  east: quad(BOX_E, BOX_N[0], BOX_N[1], BOX_H[0] + 0.3, BOX_H[1]),
  top: quad(level(BOX_H[1]), BOX_W[0] + 0.15, BOX_W[1] - 0.15, BOX_N[0] - 0.15, BOX_N[1] + 0.15),
  lid: quad(south(BOX_N[0] - 0.15), BOX_W[0] + 0.15, BOX_W[1] - 0.15, BOX_H[1] - 0.18, BOX_H[1]) + quad(east(BOX_W[1] - 0.15), BOX_N[0] - 0.15, BOX_N[1] + 0.15, BOX_H[1] - 0.18, BOX_H[1]),
  lidLight: hline(south(BOX_N[0] - 0.15), BOX_W[0] + 0.15, BOX_W[1] - 0.15, BOX_H[1] - 0.01),
  lidShade: hline(BOX_S, BOX_W[0], BOX_W[1], BOX_H[1] - 0.2),
  seams: steps(BOX_W[1] + 1.2, BOX_W[0] - 1, 1.2).map((w) => vline(BOX_S, w, BOX_H[0] + 0.3, BOX_H[1] - 0.18)).join(''),
  rivets: steps(BOX_W[1] + 0.3, BOX_W[0] - 0.3, 0.3).map((w) => rosette(BOX_S, w, BOX_H[0] + 0.42, 0.035)).join(''),
  crests: CRESTS.map((w) => rosette(BOX_S, w, (BOX_H[0] + BOX_H[1]) / 2 + 0.08, 0.34)).join(''),
  crestCores: CRESTS.map((w) => rosette(BOX_S, w, (BOX_H[0] + BOX_H[1]) / 2 + 0.08, 0.14) + each(8, (i) => rosette(BOX_S, w + 0.24 * Math.cos((i * Math.PI) / 4), (BOX_H[0] + BOX_H[1]) / 2 + 0.08 + 0.24 * Math.sin((i * Math.PI) / 4), 0.04))).join(''),
  // Escorridos de azinhavre e de fuligem debaixo de cada emenda.
  streaks: steps(BOX_W[1] + 0.6, BOX_W[0] - 0.6, 0.6).map((w, i) => quad(BOX_S, w - 0.05, w + 0.05 + noise(i + 240) * 0.1, BOX_H[0] + 0.3, BOX_H[0] + 0.5 + noise(i + 241) * 0.6)).join(''),
  foot: line(samples(30).map((a) => ROOF_S(a, 1))),
  snow: snowBand(samples(40).map((t) => P(lerp(BOX_W[0] + 0.1, BOX_W[1] - 0.1, t), BOX_N[0] - 0.15, BOX_H[1])), 1, 3.4, 242),
  snowSole: snowBand(samples(40).map((t) => P(lerp(BOX_W[0] + 0.2, BOX_W[1] - 0.2, t), BOX_N[0] - 0.25, BOX_H[0] + 0.3)), 0.6, 1.6, 243),
}
// Pombos pousados na cumeeira (menos no inverno, quando sobra um corvo): o corpo, a cabeça e a cauda.
const bird = ([x, y]: Pt, k: number, flip: number) =>
  `M${num(x - 2.4 * k * flip)} ${num(y - 0.6 * k)}Q${num(x - 0.6 * k * flip)} ${num(y - 2.6 * k)} ${num(x + 1.2 * k * flip)} ${num(y - 2.2 * k)}Q${num(x + 1.5 * k * flip)} ${num(y - 3.5 * k)} ${num(x + 2.3 * k * flip)} ${num(y - 2.8 * k)}` +
  `L${num(x + 3 * k * flip)} ${num(y - 2.5 * k)}L${num(x + 2.2 * k * flip)} ${num(y - 2.2 * k)}Q${num(x + 1.8 * k * flip)} ${num(y)} ${num(x)} ${num(y)}L${num(x - 3.4 * k * flip)} ${num(y + 0.3 * k)}Z`
const PIGEONS = [0.12, 0.17, 0.44, 0.71, 0.75, 0.8].map((t, i) => bird(P(lerp(BOX_W[0], BOX_W[1], t), RIDGE_N - 0.2, BOX_H[1]), 0.8 + noise(i + 250) * 0.25, noise(i + 251) < 0.5 ? 1 : -1)).join('')
const CROW = bird(P(lerp(BOX_W[0], BOX_W[1], 0.86), RIDGE_N - 0.2, BOX_H[1] + 0.25), 1.25, -1)

function Ridge({ s }: { s: Season }) {
  const def = useDef()
  const copper = COPPER[s]
  return (
    <g>
      {/* Tábua do ogro da ponta oeste, de que só se vê o contorno por trás da caixa. */}
      <path d={ONI[0].board + ONI[0].fins} fill={shade(copper, 0.5)} />
      <path d={ONI[0].horn} fill={shade(copper, 0.55)} />
      <path d={RIDGE_ART.foot} fill="none" stroke={shade(BARK[s], 0.45)} strokeWidth={2.4} />
      <path d={RIDGE_ART.sole} fill={shade(copper, 0.62)} />
      <path d={RIDGE_ART.soleTop} fill={shade(copper, 1.1)} />
      <path d={RIDGE_ART.east} fill={shade(copper, 0.5)} />
      <path d={RIDGE_ART.south} fill={def.url('kz-hall-copper')} />
      <path d={RIDGE_ART.streaks} fill={shade(copper, 0.55)} opacity={0.4} />
      <path d={RIDGE_ART.seams} stroke={shade(copper, 0.5)} strokeWidth={0.4} />
      <path d={RIDGE_ART.rivets} fill={shade(copper, 0.55)} />
      <path d={RIDGE_ART.crests} fill={shade(copper, 0.7)} stroke={shade(copper, 1.35)} strokeWidth={0.35} />
      <path d={RIDGE_ART.crestCores} fill={shade(copper, 1.35)} />
      <path d={RIDGE_ART.top} fill={shade(copper, 1.3)} />
      <path d={RIDGE_ART.lid} fill={shade(copper, 0.82)} />
      <path d={RIDGE_ART.lidLight} stroke={shade(copper, 1.6)} strokeWidth={0.4} />
      <path d={RIDGE_ART.lidShade} stroke={shade(copper, 0.4)} strokeWidth={0.5} />
      {/* Tábua do ogro da ponta leste, de frente para quem olha. */}
      <path d={ONI[1].fins} fill={shade(copper, 0.6)} />
      <path d={ONI[1].horn} fill={shade(copper, 0.9)} />
      <path d={ONI[1].board} fill={shade(copper, 0.72)} stroke={shade(copper, 0.4)} strokeWidth={0.4} />
      <path d={ONI[1].face} fill={shade(copper, 0.5)} />
      <path d={ONI[1].eyes} fill={shade(copper, 1.5)} />
      <path d={ONI[1].rim} fill="none" stroke={shade(copper, 1.4)} strokeWidth={0.4} />
      <path d={PIGEONS} fill={['#8A8E9A', '#7C808C', '#8A8478', '#70747E'][s]} opacity={1 - on(s, 3)} />
      <path d={CROW} fill="#1E1E24" opacity={on(s, 3)} />
      <g opacity={on(s, 3)}>
        <path d={RIDGE_ART.snowSole} fill={SNOW_SHADE} />
        <path d={RIDGE_ART.snow} fill={SNOW} />
        <path d={band([-0.85, 0, 0.85].map((d) => east(BOX_W[1] - 0.3)(RIDGE_N + d, BOX_H[1] + (d ? -0.1 : 0.55))), -0.5, 1.8)} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Incensário grande (jōkōro) na entrada do raidō, logo atrás da soleira (mais à frente o piso do palco, que é de outra
 * parte e vem por cima, cobriria o pé dele): a bacia de bronze de três pés de leão sobre a base de pedra,
 * com as duas asas, a borda grossa, a cinza clara e os maços de incenso fincados nela. Desenhado em px a partir do pé.
 */
const CENSER_AT = P((RAIDO[0] + RAIDO[1]) / 2 + 1.5, N0 + 0.5, 0)
const censerPt = (x: number, y: number) => pt(add(CENSER_AT, [x, y]))
const CENSER = {
  stone: `M${censerPt(-10, -1)}L${censerPt(-7, 1.6)}L${censerPt(7, 2.8)}L${censerPt(10.5, 0.6)}L${censerPt(10.5, -2)}L${censerPt(7, -4)}L${censerPt(-7, -5)}L${censerPt(-10, -3.4)}Z`,
  stoneTop: `M${censerPt(-10, -3.4)}L${censerPt(-7, -0.8)}L${censerPt(7, 0.4)}L${censerPt(10.5, -2)}L${censerPt(7, -4)}L${censerPt(-7, -5)}Z`,
  legs: [-5.5, 0.4, 5.6].map((x) => `M${censerPt(x - 1.3, -8)}Q${censerPt(x - 1.8, -4)} ${censerPt(x - 1.1, -1.6)}L${censerPt(x + 1.3, -1.4)}Q${censerPt(x + 1.6, -4)} ${censerPt(x + 1.2, -8)}Z`).join(''),
  bowl: `M${censerPt(-8.6, -15.4)}Q${censerPt(-9.4, -9.4)} ${censerPt(-5, -6.6)}Q${censerPt(0, -5)} ${censerPt(5.4, -6.2)}Q${censerPt(9.6, -9)} ${censerPt(8.8, -14.6)}Z`,
  rim: `M${censerPt(-9.4, -15.6)}Q${censerPt(0, -12.4)} ${censerPt(9.6, -14.8)}L${censerPt(9.6, -16.4)}Q${censerPt(0, -19.2)} ${censerPt(-9.4, -17.2)}Z`,
  ash: `M${censerPt(-8, -16.4)}Q${censerPt(0, -14)} ${censerPt(8.2, -15.6)}Q${censerPt(0, -18)} ${censerPt(-8, -16.4)}Z`,
  ears: [-1, 1].map((d) => `M${censerPt(d * 8.8, -15)}Q${censerPt(d * 12.4, -16.4)} ${censerPt(d * 11.6, -11.6)}Q${censerPt(d * 10.8, -9.6)} ${censerPt(d * 8.6, -10.4)}L${censerPt(d * 8.8, -11.6)}Q${censerPt(d * 10.6, -11.6)} ${censerPt(d * 10.6, -13.6)}L${censerPt(d * 8.9, -13.8)}Z`).join(''),
  bandLines: [-12.6, -10.2].map((y) => `M${censerPt(-8.6, y)}Q${censerPt(0, y + 3)} ${censerPt(8.6, y + 0.8)}`).join(''),
  emblem: blob(add(CENSER_AT, [0.4, -9.2]), 1.9, 1.7, 3, 0),
  shine: `M${censerPt(-7.2, -13.6)}Q${censerPt(-7.6, -9.6)} ${censerPt(-4.6, -7.6)}`,
  sticks: each(11, (i) => `M${censerPt(-5 + i * 1, -15.8 + Math.abs(i - 5) * 0.14)}l${num((noise(i + 260) - 0.5) * 1.6)} ${num(-3.2 - noise(i + 261) * 2)}`),
  tips: Array.from({ length: 11 }, (_, i): Pt => add(CENSER_AT, [-5 + i + (noise(i + 260) - 0.5) * 1.6, -19 + Math.abs(i - 5) * 0.14 - noise(i + 261) * 2])),
  shadow: `M${censerPt(-8, 1)}L${censerPt(8, 2.6)}L${censerPt(20, -2.4)}L${censerPt(8, -3)}Z`,
  snow: `M${censerPt(-9.6, -17)}Q${censerPt(0, -21.4)} ${censerPt(9.8, -16.2)}Q${censerPt(0, -17.6)} ${censerPt(-9.6, -17)}Z`,
}

function Censer({ s }: { s: Season }) {
  const stone = PALETTE.stone[s]
  const bronze = BRONZE[s]
  return (
    <g>
      <path d={CENSER.shadow} fill={SHADE_TINT[s]} opacity={CAST[s] * 0.6} />
      <path d={CENSER.stone} fill={shade(stone, 0.72)} />
      <path d={CENSER.stoneTop} fill={shade(stone, 1.1)} />
      <path d={CENSER.legs} fill={shade(bronze, 0.6)} />
      <path d={CENSER.bowl} fill={shade(bronze, 0.92)} />
      <path d={CENSER.bandLines} fill="none" stroke={shade(bronze, 0.5)} strokeWidth={0.45} />
      <path d={CENSER.emblem} fill={shade(bronze, 1.5)} opacity={0.8} />
      <path d={CENSER.ears} fill={shade(bronze, 0.75)} />
      <path d={CENSER.rim} fill={shade(bronze, 1.25)} />
      <path d={CENSER.ash} fill={shade(PALETTE.plaster[s], 0.82)} />
      <path d={CENSER.shine} fill="none" stroke={shade(bronze, 1.9)} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      <path d={CENSER.sticks} fill="none" stroke="#5A7A4A" strokeWidth={0.35} />
      {CENSER.tips.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.4} fill="#FF8A3A" opacity={0.9} />)}
      <path d={CENSER.snow} fill={SNOW} opacity={on(s, 3) * 0.8} />
    </g>
  )
}

/*
 * Luz da estação por cima de tudo: o contorno claro do sol nas arestas voltadas para o sudoeste (a cumeeira, a espiga
 * do oeste, o canto da fachada), o calor da tarde de outono nas faces do sul e o frio que a neve devolve às do leste.
 */
const RIM = hip(ROOF_S, 0) + line([P(BOX_W[0], BOX_N[0] - 0.15, BOX_H[1]), P(BOX_W[1], BOX_N[0] - 0.15, BOX_H[1])]) + line(EDGE_S.top.slice(0, 30))
const RIM_A = [0.4, 0.6, 0.7, 0.2]
const WARM = [0.05, 0, 0.16, 0]
const SOUTH_FACES = outline(ROOF_S, 30) + band(EAVE_S, 0, EAVE_LAYERS[2])
const EAST_FACES = quad(E0, N0, N1 + 0.4, -1, E_TOP) + outline(ROOF_E, 30) + outline(MOK_ROOF, 20) + band(EAVE_E, 0, EAVE_LAYERS[2])

function SeasonLight({ s }: { s: Season }) {
  return (
    <g pointerEvents="none">
      <path d={SOUTH_FACES} fill={PALETTE.light[s]} opacity={WARM[s]} />
      <path d={EAST_FACES} fill={SNOW_SHADE} opacity={on(s, 3) * 0.12} />
      <path d={EAST_FACES} fill={SHADE_TINT[s]} opacity={0.12} />
      <path d={RIM} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.9} strokeLinecap="round" opacity={RIM_A[s]} />
    </g>
  )
}

/*
 * O que os fiéis deixam na fachada: os senjafuda, tirinhas de papel com o nome do peregrino coladas no alto dos pilares
 * (as mais velhas já amareladas), e as kifu-fuda, as fileiras de tabuinhas com o nome de quem doou, penduradas no
 * kokabe dos vãos fechados.
 */
const FUDA_F = south(N0 - POST_R - 0.01)
const SLIP_AT = BAYS_S.flatMap((u, i) => Array.from({ length: 5 }, (_, k): Pt => [u - 0.22 + noise(i * 17 + k + 301) * 0.3, 1.5 + noise(i * 19 + k + 302) * 1.3]))
const SLIPS = [0, 1, 2].map((tone) => SLIP_AT.map(([a, h], i) => (i % 3 === tone ? quad(FUDA_F, a, a + 0.1, h, h + 0.26) : '')).join(''))
const SLIP_INK = SLIP_AT.map(([a, h]) => vline(FUDA_F, a + 0.05, h + 0.04, h + 0.22)).join('')
const PLAQUE_F = south(N0 - 0.05)
const PLAQUE_AT = baysOf('shut', 'doors', 'open').flatMap(([a, b]) => [0, 1].flatMap((r) => Array.from({ length: Math.floor((b - a) / 0.24) }, (_, i): Pt => [a + i * 0.24 + 0.03, 3.27 + r * 0.36])))
const PLAQUES = {
  boards: PLAQUE_AT.map(([u, h]) => quad(PLAQUE_F, u, u + 0.18, h, h + 0.3)).join(''),
  ink: PLAQUE_AT.map(([u, h], i) => vline(PLAQUE_F, u + 0.09, h + 0.04 + noise(i + 303) * 0.06, h + 0.26)).join(''),
  rails: baysOf('shut', 'doors', 'open').map(([a, b]) => [3.58, 3.94].map((h) => hline(PLAQUE_F, a, b, h)).join('')).join(''),
}
const SLIP_TONES = ['#EDE6D2', '#D8C8A0', '#F4F0E6']

function Votives({ s }: { s: Season }) {
  return (
    <g>
      <path d={PLAQUES.rails} stroke={WOOD_DARK[s]} strokeWidth={0.4} />
      <path d={PLAQUES.boards} fill={shade(WOOD_LIT[s], 1.08)} />
      <path d={PLAQUES.ink} stroke={IRON} strokeWidth={0.4} strokeDasharray="0.5 0.25" />
      {SLIPS.map((d, k) => <path key={k} d={d} fill={SLIP_TONES[k]} opacity={0.9} />)}
      <path d={SLIP_INK} stroke={IRON} strokeWidth={0.3} strokeDasharray="0.4 0.2" opacity={0.8} />
    </g>
  )
}

/*
 * Na entrada do raidō, do lado leste, o cavalete com os cajados de ferro (shakujō) e as geta de ferro que a tradição
 * diz terem sido de Benkei, que os visitantes tentam erguer; do lado oeste, o balcão dos amuletos (juyosho), com a
 * cortininha (noren) por cima e as fileiras de omamori coloridos no tampo.
 */
const RELIC_F = south(N0 + 0.6)
const RELICS = {
  rack: quad(RELIC_F, 9.95, 10.07, 0, 1.3) + quad(RELIC_F, 11.55, 11.67, 0, 1.3) + quad(RELIC_F, 9.9, 11.72, 1.18, 1.3) + quad(RELIC_F, 9.85, 11.77, 0, 0.12),
  staffs: quad(RELIC_F, 10.42, 10.54, 0.12, 2.6) + quad(RELIC_F, 10.86, 10.93, 0.12, 1.85),
  heads: rosette(RELIC_F, 10.48, 2.82, 0.22) + rosette(RELIC_F, 10.9, 1.98, 0.13),
  rings: [-0.2, 0.2].map((d) => rosette(RELIC_F, 10.48 + d, 2.62, 0.07)).join('') + rosette(RELIC_F, 10.48, 3.08, 0.05),
  geta: quad(RELIC_F, 11.08, 11.48, 0.3, 0.38) + [11.14, 11.36].map((u) => quad(RELIC_F, u, u + 0.07, 0.12, 0.3)).join(''),
  label: quad(RELIC_F, 10.12, 10.34, 0.5, 1.1),
  labelInk: [10.19, 10.27].map((u) => vline(RELIC_F, u, 0.56, 1.04)).join(''),
}
const COUNTER = { w0: 23.6, w1: 26.4, n: N0 + 0.9, h: 0.95 }
const COUNTER_F = south(COUNTER.n)
const CHARM_TONES = ['#B8382A', '#F0EAD8', '#5A3A72', '#D8B25A']
const COUNTER_ART = {
  front: quad(COUNTER_F, COUNTER.w0, COUNTER.w1, 0, COUNTER.h),
  panels: each(4, (i) => quad(COUNTER_F, COUNTER.w0 + 0.1 + i * 0.68, COUNTER.w0 + 0.66 + i * 0.68, 0.1, COUNTER.h - 0.12)),
  side: quad(east(COUNTER.w0), COUNTER.n, COUNTER.n + 0.7, 0, COUNTER.h),
  top: quad(level(COUNTER.h), COUNTER.w0 - 0.05, COUNTER.w1 + 0.05, COUNTER.n - 0.05, COUNTER.n + 0.7),
  charms: CHARM_TONES.map((_, c) => each(28, (i) => (i % 4 === c ? quad(level(COUNTER.h + 0.02), COUNTER.w0 + 0.12 + (i % 14) * 0.19, COUNTER.w0 + 0.24 + (i % 14) * 0.19, COUNTER.n + 0.08 + Math.floor(i / 14) * 0.3, COUNTER.n + 0.28 + Math.floor(i / 14) * 0.3) : ''))),
  noren: draw(COUNTER_F, ['M', [COUNTER.w0, 2.5], 'L', [COUNTER.w1, 2.5], 'L', [COUNTER.w1, 2.04], 'Q', [(COUNTER.w0 + COUNTER.w1) / 2, 1.98], [COUNTER.w0, 2.04], 'Z']),
  slits: each(3, (i) => vline(COUNTER_F, COUNTER.w0 + (i + 1) * 0.7, 2.03, 2.4)),
  marks: each(4, (i) => rosette(COUNTER_F, COUNTER.w0 + 0.35 + i * 0.7, 2.26, 0.1)),
  rod: quad(COUNTER_F, COUNTER.w0 - 0.15, COUNTER.w1 + 0.15, 2.5, 2.56),
  rodPosts: [COUNTER.w0 - 0.1, COUNTER.w1 + 0.1].map((u) => quad(COUNTER_F, u - 0.04, u + 0.04, COUNTER.h, 2.5)).join(''),
}

function Relics({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={RELICS.rack} fill={shade(wood, 0.78)} />
      <path d={RELICS.staffs + RELICS.geta} fill="#3A3836" />
      <path d={RELICS.heads} fill="none" stroke="#3A3836" strokeWidth={0.8} />
      <path d={RELICS.rings} fill="none" stroke="#56524E" strokeWidth={0.4} />
      <path d={RELICS.label} fill={shade(PALETTE.plaster[s], 0.8)} />
      <path d={RELICS.labelInk} stroke={IRON} strokeWidth={0.3} strokeDasharray="0.5 0.3" />
      <path d={COUNTER_ART.rodPosts} fill={shade(wood, 0.6)} />
      <path d={COUNTER_ART.side} fill={shade(wood, 0.4)} />
      <path d={COUNTER_ART.front} fill={shade(wood, 0.82)} />
      <path d={COUNTER_ART.panels} fill="none" stroke={shade(wood, 0.5)} strokeWidth={0.4} />
      <path d={COUNTER_ART.top} fill={shade(wood, 0.6)} />
      {COUNTER_ART.charms.map((d, c) => <path key={c} d={d} fill={shade(CHARM_TONES[c], 0.8)} />)}
      <path d={COUNTER_ART.noren} fill={shade(CLOTH[s], 0.74)} />
      <path d={COUNTER_ART.slits} stroke={DARK[s]} strokeWidth={0.5} />
      <path d={COUNTER_ART.marks} fill={shade(CLOTH_BAND[s], 0.9)} />
      <path d={COUNTER_ART.rod} fill={shade(wood, 0.7)} />
    </g>
  )
}

// Ninhos de andorinha de barro colados sob o beiral, na primavera e no verão; no verão já com os filhotes de bico aberto.
const NESTS = [1, 4, 8, 11].map((i): Pt => S10(BAYS_S[i] + 0.55, HEAD[1] + 0.2))

function Nests({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0) + on(s, 1)}>
      <path d={NESTS.map((p, k) => blob(p, 2.1, 1.5, k + 340, 0.3)).join('')} fill="#6E5E4A" />
      <path d={NESTS.map(([x, y]) => `M${num(x - 1.8)} ${num(y - 0.6)}h3.6`).join('')} stroke="#3E342A" strokeWidth={0.5} />
      <g opacity={on(s, 1)}>
        {NESTS.flatMap(([x, y], k) => [-0.8, 0.7].map((d) => <circle key={`${k}${d}`} cx={num(x + d)} cy={num(y - 1.1)} r={0.5} fill="#E8B43A" />))}
      </g>
    </g>
  )
}

/*
 * Cortina de cinco cores (goshiki-maku) entre os dois pilares da escada lateral: verde, amarelo, vermelho, branco e
 * roxo, as cores das cinco sabedorias, em panos estreitos com a barra em onda.
 */
const GOSHIKI = ['#3E7A52', '#D8B23E', '#B8382A', '#ECE6D6', '#5A3A72']
const BANNER_F = east(-2.04)
const BANNER = GOSHIKI.map((_, c) => each(10, (i) => {
  if (i % 5 !== c) return ''
  const [a, b] = [19.1 + i * 0.28, 19.38 + i * 0.28]
  return draw(BANNER_F, ['M', [a, 3.12], 'L', [b, 3.12], 'L', [b, 2.52 + (i % 2) * 0.05], 'Q', [(a + b) / 2, 2.42], [a, 2.52 + ((i + 1) % 2) * 0.05], 'Z'])
}))
const BANNER_FOLDS = each(10, (i) => vline(BANNER_F, 19.24 + i * 0.28, 2.5, 3.1))

function Banner({ s }: { s: Season }) {
  return (
    <g>
      {BANNER.map((d, c) => <path key={c} d={d} fill={shade(GOSHIKI[c], EAST_DIM[s] + 0.22)} />)}
      <path d={BANNER_FOLDS} stroke={SHADE_TINT[s]} strokeWidth={0.5} opacity={0.3} />
    </g>
  )
}

/*
 * Bancos compridos (shōgi) no meio de cada ala, onde os visitantes descansam à sombra: o tampo de tábua, a testa e os
 * três pés, com a sombra no piso.
 */
const BENCHES = WINGS.map(({ w0, n0 }) => {
  const f = south(n0 + 2.6)
  return {
    shadow: quad(level(0.01), w0 + 0.8, w0 + 4.6, n0 + 2.7, n0 + 3.6),
    legs: [w0 + 1.4, w0 + 3, w0 + 4.6].map((u) => quad(f, u - 0.07, u + 0.07, 0, 0.32)).join(''),
    front: quad(f, w0 + 1.2, w0 + 4.8, 0.32, 0.44),
    end: quad(east(w0 + 1.2), n0 + 2.6, n0 + 3.2, 0.32, 0.44),
    top: quad(level(0.44), w0 + 1.2, w0 + 4.8, n0 + 2.6, n0 + 3.2),
    boards: [n0 + 2.8, n0 + 3].map((n) => seg(level(0.44), w0 + 1.2, n, w0 + 4.8, n)).join(''),
  }
})

function Benches({ s }: { s: Season }) {
  const wood = WOOD[s]
  return (
    <g>
      <path d={BENCHES.map((b) => b.shadow).join('')} fill={SHADE_TINT[s]} opacity={0.4} />
      <path d={BENCHES.map((b) => b.legs + b.end).join('')} fill={shade(wood, 0.6)} />
      <path d={BENCHES.map((b) => b.front).join('')} fill={shade(wood, 0.95)} />
      <path d={BENCHES.map((b) => b.top).join('')} fill={shade(wood, 0.8)} />
      <path d={BENCHES.map((b) => b.boards).join('')} stroke={shade(wood, 0.5)} strokeWidth={0.3} />
    </g>
  )
}

/*
 * Ferragens dos cantos: a ponta da viga de canto (sumigi) calçada de bronze e, pendurado nela, o sino de vento
 * (fūtaku) com a língua e a palheta que o vento empurra; nas pontas da cumeeira, os para-raios e o cabo que desce
 * pela espiga.
 */
const bell = ([x, y]: Pt, k: number) => ({
  chain: `M${num(x)} ${num(y)}v${num(2.2 * k)}`,
  body: `M${num(x - 1.2 * k)} ${num(y + 5.6 * k)}Q${num(x - 1.3 * k)} ${num(y + 2.6 * k)} ${num(x)} ${num(y + 2.2 * k)}Q${num(x + 1.3 * k)} ${num(y + 2.6 * k)} ${num(x + 1.2 * k)} ${num(y + 5.6 * k)}Z`,
  vane: `M${num(x)} ${num(y + 5.6 * k)}v${num(1.8 * k)}m${num(-0.9 * k)} 0h${num(1.8 * k)}l${num(-0.9 * k)} ${num(2.2 * k)}Z`,
})
const BELLS = [
  bell(add(EAVE_S[88], [-1, 1]), 1.1), bell(add(EAVE_S[0], [1.5, 1]), 1.1), bell(add(EAVE_E[56], [-1.5, 1]), 0.9),
  ...WINGS.flatMap(({ w0, w1, n0 }) => [w0 - WING.over, w1 + WING.over].map((w) => bell(P(w, n0 - WING.over, WING.eave + 0.3), 0.8))),
]
const SUMIGI = band(EAVE_S.slice(-2), -0.4, 5) + band(EAVE_S.slice(0, 2), -0.4, 5) + band(EAVE_E.slice(-2), -0.4, 5)
const RODS = [BOX_W[0] + 0.3, BOX_W[1] - 0.3].map((w) => P(w, RIDGE_N, BOX_H[1] + 1.2))

function Fittings({ s }: { s: Season }) {
  const bronze = BRONZE[s]
  return (
    <g>
      <path d={SUMIGI} fill={shade(bronze, 0.8)} />
      <path d={BELLS.map((b) => b.chain).join('')} stroke={IRON} strokeWidth={0.4} />
      <path d={BELLS.map((b) => b.body).join('')} fill={shade(bronze, 0.9)} />
      <path d={BELLS.map((b) => b.vane).join('')} fill={shade(bronze, 0.7)} stroke={shade(bronze, 0.7)} strokeWidth={0.3} />
      <path d={RODS.map(([x, y]) => `M${num(x)} ${num(y)}v-13`).join('')} stroke="#6A6E74" strokeWidth={0.5} />
      {RODS.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y - 13)} r={0.8} fill={GILT[s]} />)}
      <path d={hip(ROOF_S, 1, 0.02, 0.98)} fill="none" stroke="#3A3C40" strokeWidth={0.35} opacity={0.5} transform="translate(3.2 0.4)" />
    </g>
  )
}

/*
 * Tempo na casca: os líquens em pintas claras, o brilho prateado que a casca velha ganha na parte mais deitada, a faixa
 * que não seca debaixo da cumeeira, e o beiço desfiado, com lascas de casca que pendem da borda. No inverno fica tudo
 * debaixo da neve.
 */
const LICHEN = [ROOF_S, ROOF_E].map((S, k) => each(90, (i) => blob(S(noise(i + 320 + k * 99), noise(i * 3 + 321 + k * 99) ** 0.8), 0.6 + noise(i * 5 + 322) * 1.2, 0.3 + noise(i * 7 + 323) * 0.4, i + k, 0.5, -9)))
const SILVER = [0.1, 0.16, 0.1, 0]
const SHEEN_S = onSurface(ROOF_S, 0.02, 0.98, 0.04, 0.24, 324, 0.02)
const DAMP = onSurface(ROOF_S, 0, 1, 0.9, 1, 325, 0.02) + onSurface(ROOF_E, 0, 1, 0.84, 1, 326, 0.03)
const fray = (pts: Pt[], n: number, seed: number) => each(n, (i) => {
  const [x, y] = along(pts, noise(i + seed))
  return `M${num(x)} ${num(y)}l${num((noise(i + seed + 1) - 0.5) * 0.8)} ${num(0.8 + noise(i + seed + 2) * 1.6)}`
})
const FRAY = fray(EDGE_S.top, 170, 327) + fray(EDGE_E.top, 80, 330) + fray(MOK_EDGE.top, 60, 333)

function Weathering({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={1 - on(s, 3)}>
      <path d={SHEEN_S} fill={PALETTE.light[s]} opacity={SILVER[s]} />
      <path d={DAMP} fill={shade(BARK[s], 0.45)} opacity={0.22} />
      <path d={LICHEN[0]} fill="#C8C8B8" opacity={0.2} clipPath={def.url('kz-hall-clip-s')} />
      <path d={LICHEN[1]} fill="#A8AC9C" opacity={0.16} clipPath={def.url('kz-hall-clip-e')} />
      <path d={FRAY} fill="none" stroke={shade(BARK[s], 0.8)} strokeWidth={0.35} opacity={0.7} />
      <path d={SPROUTS} fill="none" stroke={shade(MOSS[s], 0.9)} strokeWidth={0.4} strokeLinecap="round" />
    </g>
  )
}

/*
 * O que a estação junta no corredor e na escada: as folhas de bordo que o vento empurra para debaixo do mokoshi no
 * outono e as pétalas na primavera, mais juntas na beira de fora.
 */
const WALK_LITTER: Surface = (a, t) => P(lerp(WALK.w + 0.1, -0.2, t), lerp(WALK.n0, WALK.n1, a), 0.02)
const STAIR_LITTER: Surface = (a, t) => P(lerp(STAIR_FOOT - 1, WALK.w, t), lerp(STAIR.n0, STAIR.n1, a), t - 1)
const FLAP_LITTER = paths(RAISED, (a, b, k) => each(5, (i) => leaf(P(lerp(a, b, noise(i + k * 9 + 344)), lerp(FLAP, N0, noise(i + k * 9 + 345)), LINTEL), 0.8, noise(i + 346) * 6)))

function Litter({ s }: { s: Season }) {
  return (
    <g>
      <g opacity={on(s, 2)}>
        <path d={fallen(WALK_LITTER, 46, 347) + fallen(STAIR_LITTER, 9, 348)} fill={MAPLE_LEAF[2]} />
        <path d={fallen(WALK_LITTER, 22, 349) + FLAP_LITTER} fill={MAPLE_LEAF[0]} />
        <path d={fallen(WALK_LITTER, 16, 350)} fill={MAPLE_LEAF[4]} />
      </g>
      <path d={petals(WALK_LITTER, 70, 351) + petals(STAIR_LITTER, 14, 352)} fill={PETAL} opacity={on(s, 0) * 0.8} />
    </g>
  )
}

/*
 * Neve a mais: a que pousa nas coisas pequenas (o chapéu das lanternas, a tabuleta, as pontas do kashira-nuki) e as
 * ondas que o vento risca nas águas.
 */
const SNOW_SMALL = EAVE_LANTERNS.map((l, k) => blob(add(l.at, [0, -5.2]), 4, 1.2, k + 363, 0.3)).join('') +
  snowBand(samples(5).map((t) => TABLET_F(lerp(16.9, 19.1, t), 4.9)), 0.3, 1.1, 364) +
  [W0 - 0.95, W1 + 0.95].map((u, i) => snowBand(samples(3).map((t) => S10(u + (t - 0.5) * 0.6, HEAD[1])), 0.3, 1, 365 + i)).join('')

function SnowDepth({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      <path d={SNOW_RIPPLES[0]} fill="none" stroke={SNOW_SHADE} strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
      <path d={SNOW_RIPPLES[1]} fill="none" stroke={SNOW} strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />
      <path d={SNOW_SMALL} fill={SNOW} />
    </g>
  )
}

/*
 * Miudezas do corredor leste: as vigas curvas (ebi-kōryō) que amarram cada pilar de fora à parede, com o funahijiki no
 * alto do pilar; o banco encostado na parede; a prateleira dos baldes de incêndio (tensui-oke), cada um com a marca
 * vermelha; a vassoura de bambu esquecida num canto; e os chinelos deixados na pedra ao pé da escada.
 */
const SHELF_F = east(-0.16)
const BUCKETS = steps(25.9, 27.1, 0.3)
const PROPS = {
  ties: BAYS_E.map((n) => draw(south(n), ['M', [-2, 2.95], 'Q', [-1, 3.5], [W0, 3.3], 'L', [W0, 3.05], 'Q', [-1, 3.22], [-2, 2.7], 'Z'])).join(''),
  hijiki: BAYS_E.map((n) => funahijiki(WALK_POSTS, n, 2.92)).join(''),
  bench: quad(level(0.42), -0.75, -0.2, 10.6, 12.5),
  benchFront: quad(east(-0.75), 10.6, 12.5, 0.32, 0.42) + [10.7, 11.55, 12.4].map((n) => quad(east(-0.75), n - 0.05, n + 0.05, 0, 0.32)).join(''),
  shelf: quad(SHELF_F, 25.7, 27.3, 0.68, 0.75) + [25.75, 27.25].map((n) => quad(SHELF_F, n - 0.03, n + 0.03, 0.3, 0.68)).join(''),
  buckets: BUCKETS.map((n) => poly(SHELF_F, [[n - 0.1, 0.75], [n + 0.1, 0.75], [n + 0.13, 1.04], [n - 0.13, 1.04]])).join(''),
  hoops: BUCKETS.map((n) => hline(SHELF_F, n - 0.11, n + 0.11, 0.82) + hline(SHELF_F, n - 0.125, n + 0.125, 0.98)).join(''),
  handles: BUCKETS.map((n) => draw(SHELF_F, ['M', [n - 0.12, 1.04], 'Q', [n, 1.26], [n + 0.12, 1.04]])).join(''),
  marks: BUCKETS.map((n) => rosette(SHELF_F, n, 0.9, 0.04)).join(''),
  broom: line([P(-0.25, 28.35, 0.3), P(-0.08, 28.5, 1.55)]),
  bristles: shape([P(-0.25, 28.35, 0.36), P(-0.42, 28.2, 0.02), P(-0.12, 28.42, 0.02)]),
  sandals: [19.9, 20.5, 21.1].map((n) => [0, 0.14].map((d) => quad(level(-0.98), STAIR_FOOT - 0.5, STAIR_FOOT - 0.26, n + d, n + d + 0.1)).join('')).join(''),
  // Sombra de contato no terraço, ao longo da base e debaixo da escada.
  contact: quad(level(-1), -3.6, -2.4, N0 - 0.4, N1 + 3.6) + quad(level(-1), STAIR_FOOT, -2.4, STAIR.n0 - 0.2, STAIR.n1 + 0.5),
}

function Props({ s }: { s: Season }) {
  const dim = EAST_DIM[s]
  const wood = shade(WOOD[s], dim)
  return (
    <g>
      <path d={PROPS.ties} fill={shade(wood, 0.75)} />
      <path d={PROPS.hijiki} fill={shade(wood, 0.95)} />
      <path d={PROPS.benchFront} fill={shade(wood, 0.7)} />
      <path d={PROPS.bench} fill={shade(wood, 1.15)} />
      <path d={PROPS.shelf} fill={shade(wood, 1.1)} />
      <path d={PROPS.buckets} fill={shade(WOOD_LIT[s], dim * 1.15)} />
      <path d={PROPS.hoops} stroke={IRON} strokeWidth={0.35} />
      <path d={PROPS.handles} fill="none" stroke={IRON} strokeWidth={0.3} />
      <path d={PROPS.marks} fill="#B8382A" />
      <path d={PROPS.broom} stroke={shade(WOOD_LIT[s], dim * 1.2)} strokeWidth={0.5} />
      <path d={PROPS.bristles} fill="#8A7A4E" />
    </g>
  )
}

// Sombra do mokoshi na parede leste e no corredor: mais funda no alto, junto do telhado, e aberta embaixo.
function EastShade({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kz-hall-east-shade')} gradientUnits="userSpaceOnUse" {...ramp(E0, N0, E_TOP, 0)}>
          <stop offset="0" stopColor={SHADE_TINT[s]} stopOpacity={0.8} />
          <stop offset=".55" stopColor={SHADE_TINT[s]} stopOpacity={0.4} />
          <stop offset="1" stopColor={SHADE_TINT[s]} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={quad(E0, N0, N1 + 0.4, 0, E_TOP)} fill={def.url('kz-hall-east-shade')} opacity={CAST[s] + 0.1} />
      <path d={PROPS.sandals} fill={IRON} opacity={0.8} />
    </g>
  )
}

/*
 * Fundo do raidō: o estrado de tatami diante das grades do naijin, com as esteiras verdes de debrum escuro, e os
 * estandartes de brocado (ban) pendurados na viga de dentro, um em cada pilar, de três caudas.
 */
const TATAMI = { w0: 11, w1: 25, n0: N0 + 4.3, n1: N0 + 6, h: 0.18 }
const INNER_ART = {
  riser: quad(south(TATAMI.n0), TATAMI.w0, TATAMI.w1, 0, TATAMI.h),
  mats: quad(level(TATAMI.h), TATAMI.w0, TATAMI.w1, TATAMI.n0, TATAMI.n1),
  borders: steps(TATAMI.w0, TATAMI.w1, 1.75).map((w) => seg(level(TATAMI.h), w, TATAMI.n0, w, TATAMI.n1)).join('') + seg(level(TATAMI.h), TATAMI.w0, TATAMI.n0 + 0.03, TATAMI.w1, TATAMI.n0 + 0.03),
  banners: INNER.slice(1, -1).map((u) => quad(R13, u - 0.5, u - 0.34, 1.9, 3.5) + each(3, (i) => quad(R13, u - 0.5 + i * 0.06, u - 0.46 + i * 0.06, 1.3 - (i % 2) * 0.12, 1.9))).join(''),
  bannerBands: INNER.slice(1, -1).map((u) => [2.3, 2.8, 3.3].map((h) => quad(R13, u - 0.5, u - 0.34, h, h + 0.1)).join('')).join(''),
  bannerHeads: INNER.slice(1, -1).map((u) => draw(R13, ['M', [u - 0.55, 3.5], 'L', [u - 0.29, 3.5], 'L', [u - 0.42, 3.72], 'Z'])).join(''),
}

function InnerRaido({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g clipPath={def.url('kz-hall-raido')}>
      <path d={INNER_ART.riser} fill={shade(WOOD[s], 0.5)} />
      <path d={INNER_ART.mats} fill={shade(PALETTE.grass[1], 0.42)} />
      <path d={INNER_ART.borders} stroke={DARK[s]} strokeWidth={0.6} />
      <path d={VOTIVES.cords} stroke={IRON} strokeWidth={0.25} />
      <path d={VOTIVES.caps} fill={shade(BRONZE[s], 0.6)} />
      <path d={VOTIVES.lights} fill={GLOW[s]} opacity={0.5 + GLOW_A[s] * 0.4} />
      <path d={INNER_ART.banners} fill="#7A2A22" />
      <path d={INNER_ART.bannerBands + INNER_ART.bannerHeads} fill={shade(GILT[s], 0.75)} />
    </g>
  )
}

/*
 * Mato do beiral: nas bordas da casca velha, onde junta terra e musgo, nascem tufos de capim e de samambaia (shinobu),
 * verdes na primavera e no verão e secos no outono. E, só no verão, as esteiras de bambu (sudare) baixadas nos vãos de
 * veneziana erguida, contra o sol.
 */
const sprouts = (S: Surface, n: number, seed: number) => each(n, (i) => {
  const [x, y] = S(noise(seed + i), 0.004 + noise(seed + i * 3) * 0.05)
  const h = 1.2 + noise(seed + i * 5) * 1.6
  return [-1, 0, 1].map((d) => `M${num(x)} ${num(y)}q${num(d * 0.5)} ${num(-h * 0.6)} ${num(d * (0.8 + noise(seed + i + d) * 0.8))} ${num(-h)}`).join('')
})
const SPROUTS = sprouts(ROOF_S, 46, 370) + sprouts(ROOF_E, 40, 371) + sprouts(MOK_ROOF, 26, 372)
const SUDARE_F = south(N0 - 0.1)
const SUDARE = {
  mats: paths(RAISED, (a, b) => quad(SUDARE_F, a + 0.05, b - 0.05, 1.75, LINTEL)),
  reeds: paths(RAISED, (a, b) => steps(1.8, LINTEL - 0.05, 0.075).map((h) => hline(SUDARE_F, a + 0.05, b - 0.05, h)).join('')),
  tapes: paths(RAISED, (a, b) => [0.15, 0.5, 0.85].map((k) => quad(SUDARE_F, lerp(a, b, k) - 0.05, lerp(a, b, k) + 0.05, 1.75, LINTEL)).join('')),
  tassels: paths(RAISED, (a, b) => [0.15, 0.85].map((k) => quad(SUDARE_F, lerp(a, b, k) - 0.03, lerp(a, b, k) + 0.03, 1.5, 1.75)).join('')),
}

function Summer({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      <path d={SUDARE.mats} fill="#B8A468" />
      <path d={SUDARE.reeds} stroke="#8A7644" strokeWidth={0.25} />
      <path d={SUDARE.tapes} fill="#3E4A6A" />
      <path d={SUDARE.tassels} fill="#B8382A" />
    </g>
  )
}

/*
 * Vida miúda do corredor: o cavalete dos ema pequenos (ema-kake), três fileiras de tabuinhas de cinco lados presas por
 * cordão vermelho, debaixo de um telhadinho; e a gata tricolor do templo, enrolada no assoalho, que só some no inverno.
 */
const RACK_F = east(-1.85)
const RACK_AT = [0.9, 1.3, 1.7].flatMap((h) => steps(13.55, 15.45, 0.19).map((n): Pt => [n, h]))
const RACK = {
  frame: [13.3, 15.6].map((n) => quad(RACK_F, n, n + 0.1, 0, 1.9)).join('') + [0.9, 1.3, 1.7].map((h) => quad(RACK_F, 13.3, 15.7, h, h + 0.05)).join(''),
  roof: poly(RACK_F, [[13.1, 1.9], [15.9, 1.9], [15.72, 2.1], [13.28, 2.1]]),
  plaques: RACK_AT.map(([n, h], i) => poly(RACK_F, [[n - 0.075, h - 0.3 - noise(i + 380) * 0.04], [n + 0.075, h - 0.3 - noise(i + 380) * 0.04], [n + 0.075, h - 0.12], [n, h - 0.05], [n - 0.075, h - 0.12]])).join(''),
  cords: RACK_AT.map(([n, h]) => rosette(RACK_F, n, h - 0.02, 0.025)).join(''),
  ink: RACK_AT.map(([n, h], i) => (noise(i + 381) < 0.6 ? vline(RACK_F, n, h - 0.26, h - 0.14) : '')).join(''),
}
const CAT_AT = P(-1.15, 29.4, 0.03)
const CAT = {
  body: blob(CAT_AT, 3.4, 1.7, 382, 0.12),
  head: blob(add(CAT_AT, [2.7, -1.1]), 1.3, 1.1, 383, 0.1) + `M${pt(add(CAT_AT, [2, -1.9]))}l0.4 -1.1l0.6 0.9ZM${pt(add(CAT_AT, [3, -2]))}l0.6 -1l0.3 1.1Z`,
  patches: blob(add(CAT_AT, [-1.2, -0.5]), 1.5, 0.9, 384, 0.4) + blob(add(CAT_AT, [3, -1.5]), 0.6, 0.5, 385, 0.3),
  dark: blob(add(CAT_AT, [0.8, -0.3]), 1, 0.7, 386, 0.4) + blob(add(CAT_AT, [2.3, -1.5]), 0.5, 0.4, 387, 0.3),
  tail: `M${pt(add(CAT_AT, [-3, 0.2]))}q-1.6 1.4 1.6 1.6q2 0 3.4 -0.6`,
}

function Corner({ s }: { s: Season }) {
  const dim = EAST_DIM[s]
  const wood = shade(WOOD[s], dim)
  return (
    <g>
      <path d={RACK.frame} fill={shade(wood, 0.9)} />
      <path d={RACK.plaques} fill={shade(WOOD_LIT[s], dim * 1.3)} />
      <path d={RACK.ink} stroke={IRON} strokeWidth={0.3} opacity={0.7} />
      <path d={RACK.cords} fill="#B8382A" />
      <path d={RACK.roof} fill={shade(wood, 0.6)} />
      <g opacity={1 - on(s, 3)}>
        <path d={CAT.tail} fill="none" stroke={shade('#E8E2D6', dim)} strokeWidth={0.8} strokeLinecap="round" />
        <path d={CAT.body + CAT.head} fill={shade('#E8E2D6', dim)} />
        <path d={CAT.patches} fill={shade('#C8843A', dim)} />
        <path d={CAT.dark} fill="#2E2A28" />
      </g>
    </g>
  )
}

// Ondas que o vento risca na neve das águas, e a fileira de lanterninhas votivas acesas no fundo do raidō.
const SNOW_RIPPLES = [ROOF_S, ROOF_E].map((S, k) => each(46 - k * 20, (i) => {
  const [a, t] = [0.04 + noise(i + 390 + k * 60) * 0.9, 0.1 + noise(i * 3 + 391 + k * 60) * 0.75]
  return line(samples(5).map((u) => S(a + u * 0.03, t + Math.sin(u * 5 + i) * 0.006)))
}))
const VOTIVE_F = south(N0 + 4.6)
const VOTIVE_AT = steps(11.5, 24.5, 1).map((u, i): Pt => [u, 2.3 + (i % 2) * 0.12])
const VOTIVES = {
  cords: VOTIVE_AT.map(([u, h]) => vline(VOTIVE_F, u, h + 0.12, 3)).join(''),
  caps: VOTIVE_AT.map(([u, h]) => poly(VOTIVE_F, [[u - 0.13, h + 0.1], [u + 0.13, h + 0.1], [u, h + 0.2]]) + quad(VOTIVE_F, u - 0.1, u + 0.1, h - 0.14, h - 0.1)).join(''),
  lights: VOTIVE_AT.map(([u, h]) => quad(VOTIVE_F, u - 0.08, u + 0.08, h - 0.1, h + 0.1)).join(''),
}

/*
 * O que só uma estação traz. Primavera: o hanamidō, o altarzinho de teto coberto de flores armado na entrada do raidō
 * para o aniversário do Buda (hana-matsuri), com a bacia e a imagem do menino. Outono: os vasos de crisântemo (kiku)
 * enfileirados no banco do corredor. Inverno: o par de kadomatsu do ano-novo ao pé da escada, os três bambus cortados
 * em bisel no meio dos ramos de pinheiro, com a saia de palha.
 */
const HANAMI_F = south(N0 + 0.5)
const HANAMI_W = 13.5
const BLOOM_TONES = ['#F4A6B8', '#F6E27A', '#FFFFFF', '#D8483A']
const HANAMIDO = {
  stand: quad(HANAMI_F, HANAMI_W - 0.55, HANAMI_W + 0.55, 0, 0.5) + [-0.45, 0.45].map((d) => quad(HANAMI_F, HANAMI_W + d - 0.03, HANAMI_W + d + 0.03, 0.5, 1.15)).join(''),
  roof: poly(HANAMI_F, [[HANAMI_W - 0.65, 1.15], [HANAMI_W + 0.65, 1.15], [HANAMI_W + 0.3, 1.5], [HANAMI_W - 0.3, 1.5]]),
  basin: quad(HANAMI_F, HANAMI_W - 0.25, HANAMI_W + 0.25, 0.5, 0.62),
  figure: quad(HANAMI_F, HANAMI_W - 0.05, HANAMI_W + 0.05, 0.62, 0.9) + rosette(HANAMI_F, HANAMI_W, 0.95, 0.06),
  blooms: BLOOM_TONES.map((_, c) => each(36, (i) => (i % 4 === c ? rosette(HANAMI_F, HANAMI_W - 0.6 + noise(i + 400) * 1.2, 1.17 + noise(i + 401) * 0.3, 0.055) : ''))),
}
const KIKU_F = east(-0.5)
const KIKU_AT = [10.9, 11.3, 11.7, 12.1]
const KIKU = {
  pots: KIKU_AT.map((n) => poly(KIKU_F, [[n - 0.09, 0.44], [n + 0.09, 0.44], [n + 0.12, 0.64], [n - 0.12, 0.64]])).join(''),
  stems: KIKU_AT.map((n) => [-0.07, 0, 0.07].map((d) => seg(KIKU_F, n, 0.64, n + d, 0.98 + Math.abs(d))).join('')).join(''),
  flowers: [0, 1].map((c) => KIKU_AT.map((n, i) => (i % 2 === c ? [-0.07, 0, 0.07].map((d) => rosette(KIKU_F, n + d, 1.02 + Math.abs(d), 0.07)).join('') : '')).join('')),
}
const KADO_F = east(STAIR_FOOT - 0.35)
const KADO_AT = [STAIR.n0 - 0.6, STAIR.n1 + 0.6]
const KADOMATSU = {
  straw: KADO_AT.map((n) => poly(KADO_F, [[n - 0.22, -1], [n + 0.22, -1], [n + 0.18, -0.55], [n - 0.18, -0.55]])).join(''),
  ropes: KADO_AT.map((n) => [-0.85, -0.7].map((h) => hline(KADO_F, n - 0.2, n + 0.2, h)).join('')).join(''),
  pine: KADO_AT.map((n, k) => blob(KADO_F(n, -0.35), 4.2, 2.6, k + 402, 0.5)).join(''),
  bamboo: KADO_AT.map((n) => [[-0.1, 0.25], [0, 0.6], [0.1, 0.05]].map(([d, h]) => poly(KADO_F, [[n + d - 0.045, -0.55], [n + d + 0.045, -0.55], [n + d + 0.045, h - 0.12], [n + d - 0.045, h]])).join('')).join(''),
  cuts: KADO_AT.map((n) => [[-0.1, 0.25], [0, 0.6], [0.1, 0.05]].map(([d, h]) => seg(KADO_F, n + d - 0.045, h, n + d + 0.045, h - 0.12)).join('')).join(''),
  snow: KADO_AT.map((n, k) => blob(KADO_F(n, -0.2), 3.4, 1, k + 404, 0.4)).join(''),
}

function Seasonal({ s }: { s: Season }) {
  return (
    <g>
      <g opacity={on(s, 0)}>
        <path d={HANAMIDO.stand} fill={shade(WOOD_LIT[s], 0.9)} />
        <path d={HANAMIDO.basin} fill={shade(BRONZE[s], 1.3)} />
        <path d={HANAMIDO.figure} fill={GILT[s]} />
        <path d={HANAMIDO.roof} fill="#6E9A4E" />
        {HANAMIDO.blooms.map((d, c) => <path key={c} d={d} fill={BLOOM_TONES[c]} />)}
      </g>
      <g opacity={on(s, 2)}>
        <path d={KIKU.pots} fill="#7A4A32" />
        <path d={KIKU.stems} stroke="#4E6A38" strokeWidth={0.4} />
        <path d={KIKU.flowers[0]} fill="#E8C23A" />
        <path d={KIKU.flowers[1]} fill="#E8E0EC" />
      </g>
      <g opacity={on(s, 3)}>
        <path d={KADOMATSU.pine} fill={PALETTE.pine[s]} />
        <path d={KADOMATSU.bamboo} fill="#7CA05A" />
        <path d={KADOMATSU.cuts} stroke="#E4E6C0" strokeWidth={0.6} />
        <path d={KADOMATSU.straw} fill="#C8B27A" />
        <path d={KADOMATSU.ropes} stroke="#7A6A42" strokeWidth={0.4} />
        <path d={KADOMATSU.snow} fill={SNOW} />
      </g>
    </g>
  )
}

function Defs({ s }: { s: Season }) {
  const def = useDef()
  const bark = BARK[s]
  const lit = BARK_LIT[s]
  const wood = WOOD[s]
  const vertical = (id: string, stops: [number, string, number?][]) => (
    <linearGradient id={def.id(id)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
    </linearGradient>
  )
  const clip = (id: string, d: string): ReactNode => <clipPath id={def.id(id)}><path d={d} /></clipPath>
  return (
    <defs>
      {vertical('kz-hall-roof-s', [[0, shade(bark, 0.98)], [0.45, shade(lit, 0.82)], [0.85, shade(lit, 0.94)], [1, shade(lit, 1.04)]])}
      {vertical('kz-hall-roof-e', [[0, shade(bark, 0.58)], [0.6, shade(bark, 0.74)], [1, shade(bark, 0.86)]])}
      {vertical('kz-hall-cut', [[0, shade(lit, 0.9)], [0.6, shade(bark, 1.12)], [1, shade(lit, 1.02)]])}
      {vertical('kz-hall-dark', [[0, shade(DARK[s], 0.7)], [0.6, DARK[s]], [1, shade(DARK[s], 1.7)]])}
      {vertical('kz-hall-floor', [[0, shade(wood, 0.3)], [1, shade(wood, 0.58)]])}
      {vertical('kz-hall-altar', [[0, GLOW[s], 0.04], [0.5, GLOW[s], 0.22], [1, GLOW[s], 0.42]])}
      {vertical('kz-hall-gable', [[0, shade(wood, 0.42)], [0.6, shade(wood, 0.6)], [1, shade(wood, 0.8)]])}
      {vertical('kz-hall-copper', [[0, shade(COPPER[s], 1.12)], [0.5, COPPER[s]], [1, shade(COPPER[s], 0.72)]])}
      {vertical('kz-hall-snow', [[0, SNOW], [0.75, SNOW], [1, SNOW_SHADE]])}
      {vertical('kz-hall-sky', [[0, PALETTE.skyTop[s], 0.26], [0.45, PALETTE.skyTop[s], 0.08], [1, PALETTE.skyTop[s], 0]])}
      {vertical('kz-hall-sun', [[0, PALETTE.light[s], 0], [0.6, PALETTE.light[s], 0.04], [1, PALETTE.light[s], 0.2]])}
      <radialGradient id={def.id('kz-hall-glow')}>
        <stop offset="0" stopColor={GLOW[s]} stopOpacity={0.75} />
        <stop offset=".4" stopColor={GLOW[s]} stopOpacity={0.28} />
        <stop offset="1" stopColor={GLOW[s]} stopOpacity={0} />
      </radialGradient>
      {clip('kz-hall-raido', RAIDO_ART.opening)}
      {clip('kz-hall-mok', outline(MOK_ROOF))}
      {clip('kz-hall-clip-s', outline(ROOF_S, 88))}
      {clip('kz-hall-clip-e', outline(ROOF_E))}
      {WING_ART.map((g) => <clipPath key={g.k} id={def.id(`kz-hall-wing-${g.k}`)}><path d={outline(g.front, 20)} /></clipPath>)}
    </defs>
  )
}

export function Hall({ s }: { s: Season }) {
  return (
    <g>
      <Defs s={s} />
      <Base s={s} />
      <SouthWall s={s} />
      <Raido s={s} />
      <InnerRaido s={s} />
      <Relics s={s} />
      <Posts p={POSTS_S} s={s} />
      <Votives s={s} />
      <Shutters s={s} />
      <Curtain s={s} />
      <Summer s={s} />
      <SouthShade s={s} />
      <Nests s={s} />
      <EastWall s={s} />
      <EastShade s={s} />
      <Walkway s={s} />
      <Banner s={s} />
      <Litter s={s} />
      <Mokoshi s={s} />
      <WestEnd s={s} />
      <Benches s={s} />
      {WING_ART.map((g) => <WingBody key={g.k} g={g} s={s} />)}
      {WING_ART.map((g) => <WingBack key={g.k} g={g} s={s} />)}
      <GreatRoof s={s} />
      <Weathering s={s} />
      <Ridge s={s} />
      <SnowDepth s={s} />
      <Fittings s={s} />
      {WING_ART.map((g) => <WingRoof key={g.k} g={g} s={s} />)}
      <Censer s={s} />
      <Seasonal s={s} />
      <SeasonLight s={s} />
    </g>
  )
}
