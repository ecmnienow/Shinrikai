import { add, blob, dist, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { cloud, conifer, limb, pad } from '../kinkakuji/trees'
import { AXIS_N, AXIS_W, FAR_M, M, PAGODA, PALETTE, PRECINCT_LINE, SNOW, SNOW_SHADE, VALLEY_LINE, lineAt, on, type Season } from './layout'

/**
 * Recinto do Kiyomizu-dera a oeste do Hondō, em plano médio-distante: a crista arborizada por onde sobe o caminho dos
 * peregrinos, do Niōmon até o Todoroki-mon. Acima das copas, o Sanjū-no-tō (o pagode de três andares, de vermelhão, com
 * os três telhados de telha hongawara e o sōrin de bronze), e em volta dele só telhados e empenas: a ponta do Niōmon, o
 * campanário (shōrō) e o Saimon à esquerda; o Kyōdō, o Kaisandō, o Asakura-dō e o Todoroki-mon entre ele e o salão.
 * Embaixo, a mata desce em camadas até o vale: cedros, pinheiros-vermelhos, canforeiras, carvalhos, cerejeiras e
 * bordos, com o muro de arrimo do terraço, o caminho de guarda-corpo vermelho e as lanternas de pedra nas clareiras.
 *
 * Nada anima. A estação troca as cores e acende por opacidade o que é só dela: as nuvens de cerejeira na primavera, o
 * verde fundo do verão, os bordos em brasa do outono, os galhos nus e a neve nos telhados e nas copas do inverno. A luz
 * vem do sul, de trás e da esquerda de quem olha: as faces sul ficam acesas e as leste, na meia-sombra.
 */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
const shape = (pts: Pt[]) => `${line(pts)}Z`
const down = (pts: Pt[], dy: number) => pts.map(([x, y]): Pt => [x, y + dy])
// Faixa entre a polilinha pts descida a px e descida b px.
const band = (pts: Pt[], a: number, b: number) => shape([...down(pts, a), ...down(pts, b).reverse()])
const span = (pts: Pt[]) => pts.slice(1).reduce((sum, p, i) => sum + dist(pts[i], p), 0)
// Ponto na fração a (0 a 1) ao longo da polilinha.
const along = (pts: Pt[], a: number): Pt => {
  const f = clamp(a) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return [lerp(pts[i][0], pts[i + 1][0], f - i), lerp(pts[i][1], pts[i + 1][1], f - i)]
}
// Mistura duas cores #RRGGBB (t = 0 dá a, 1 dá b): a perspectiva aérea puxa cada plano para a cor da bruma.
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
// Elipse fechada só com dois arcos: leve mesmo aos milhares.
const oval = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`
// Ponto (traço de comprimento quase nulo com ponta redonda): flores, folhas, cabeças de prego, pontas de telha.
const dot = ([x, y]: Pt) => `M${num(x)} ${num(y)}h0.1`
const pick = <T,>(list: T[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]
// Ruído suave em x e em (x, y): interpolação cosseno do noise, para manchas contínuas de mata.
const smooth = (x: number, seed: number) => {
  const i = Math.floor(x)
  const f = (1 - Math.cos((x - i) * Math.PI)) / 2
  return noise(seed * 131 + i) * (1 - f) + noise(seed * 131 + i + 1) * f
}
const smooth2 = (x: number, y: number, seed: number) => {
  const j = Math.floor(y)
  const f = (1 - Math.cos((y - j) * Math.PI)) / 2
  return smooth(x, seed + j * 1013) * (1 - f) + smooth(x, seed + (j + 1) * 1013) * f
}

/*
 * Projeção dos prédios: a mesma do salão (paralela, oeste fugindo para a esquerda e norte para a direita, ambos subindo
 * um pouco), na escala k px/m, com o centro da planta, no chão, em (x, y). Cada prédio mostra duas faces: a sul e a
 * leste. Um lado (Side) leva (u, d, h) à tela: u corre ao longo da face, sempre crescendo para a direita de quem olha;
 * d é a distância do centro para fora; h, a altura. Assim a mesma receita de parede, beiral e água de telhado serve aos
 * quatro lados.
 */
type Proj = (w: number, n: number, h: number) => Pt
const proj = (x: number, y: number, k = FAR_M): Proj => (w, n, h) => [
  x + (k / M) * (w * AXIS_W[0] + n * AXIS_N[0]),
  y + (k / M) * (w * AXIS_W[1] + n * AXIS_N[1]) - h * k,
]
type Side = (u: number, d: number, h: number) => Pt
const southOf = (Q: Proj): Side => (u, d, h) => Q(-u, -d, h)
const eastOf = (Q: Proj): Side => (u, d, h) => Q(-d, u, h)
// Face plana de um lado, à distância d do centro.
type Face = (u: number, h: number) => Pt
const face = (S: Side, d: number): Face => (u, h) => S(u, d, h)
const quad = (f: Face, u0: number, u1: number, h0: number, h1: number) => shape([f(u0, h0), f(u1, h0), f(u1, h1), f(u0, h1)])
const hline = (f: Face, u0: number, u1: number, h: number) => line([f(u0, h), f(u1, h)])
const vline = (f: Face, u: number, h0: number, h1: number) => line([f(u, h0), f(u, h1)])
// Kaerumata ("perna de rã"): o suporte recortado entre duas vigas, de meia largura w, com o pé em (u, h).
const frog = (f: Face, u: number, h: number, w: number) =>
  `M${pt(f(u - w, h))}Q${pt(f(u - w * 0.75, h + w * 0.8))} ${pt(f(u, h + w * 0.85))}Q${pt(f(u + w * 0.75, h + w * 0.8))} ${pt(f(u + w, h))}` +
  `Q${pt(f(u + w * 0.4, h + w * 0.2))} ${pt(f(u, h + w * 0.45))}Q${pt(f(u - w * 0.4, h + w * 0.2))} ${pt(f(u - w, h))}Z`

/*
 * Água de telhado: do beiral (meio comprimento a0, à distância d0 do centro, na altura h0) até a linha de cima (a1, d1,
 * h1). O perfil é côncavo (bow > 1): raso junto do beiral e íngreme no alto. As pontas do beiral sobem lift m (o sori,
 * concentrado perto dos cantos) e a subida some para cima. Com a1 < a0 a água é um trapézio entre duas espigas (telhado
 * de quatro águas, ou a saia do irimoya); com a1 = a0, um pano inteiro até a cumeeira (kirizuma).
 */
type Slope = { S: Side; a0: number; a1: number; d0: number; d1: number; h0: number; h1: number; lift: number; bow: number }
const half = (r: Slope, t: number) => lerp(r.a0, r.a1, t)
// Ponto da água: v de -1 (ponta esquerda) a 1 (direita) ao longo da fiada t (0 no beiral, 1 no alto).
const onSlope = (r: Slope, v: number, t: number): Pt =>
  r.S(v * half(r, t), lerp(r.d0, r.d1, t), lerp(r.h0, r.h1, t ** r.bow) + r.lift * Math.abs(v) ** 3.5 * (1 - t) ** 2)
const rowOf = (r: Slope, t: number, n = 24) => samples(n).map((a) => onSlope(r, 2 * a - 1, t))
const hipOf = (r: Slope, v: number, n = 12) => samples(n).map((t) => onSlope(r, v, t))
const outlineOf = (r: Slope) => shape([...rowOf(r, 0, 40), ...hipOf(r, 1), ...rowOf(r, 1).reverse(), ...hipOf(r, -1).reverse()])
/*
 * Fiadas de telha canal-e-capa (hongawara): as capas redondas (marugawara) sobem retas do beiral, a cada step m, e
 * morrem na espiga ou na linha de cima. shift desloca meia telha, para o sulco escuro entre duas capas.
 */
const rolls = (r: Slope, step: number, shift = 0) => each(Math.floor((2 * r.a0) / step), (i) => {
  const u = -r.a0 + (i + 0.5 + shift) * step
  const top = r.a0 === r.a1 ? 1 : Math.min(1, (r.a0 - Math.abs(u)) / (r.a0 - r.a1))
  return top < 0.05 || Math.abs(u) > r.a0 ? '' : line(samples(8).map((t) => onSlope(r, u / half(r, t * top), t * top)))
})
const ROLL = 0.44

// Neve sobre uma borda estreita (cumeeira, corrimão, topo de muro): beiço ondulado embaixo, monte macio em cima.
const snowBand = (pts: Pt[], lip: number, h: number, seed: number) => shape([
  ...pts.map(([x, y], i): Pt => [x, y + lip * (0.4 + 0.6 * noise(seed + i))]),
  ...pts.map(([x, y], i): Pt => [x, y - h * (0.7 + 0.5 * noise(seed + i + 40))]).reverse(),
])
// Neve sobre uma água inteira: passa do beiral num beiço macio e arredonda nas espigas.
const snowCap = (r: Slope, lip: number, seed: number) => shape([
  ...samples(48).map((a, i): Pt => add(onSlope(r, 2 * a - 1, 0), [0, lip * (0.5 + 0.3 * Math.sin(a * 29 + seed) + 0.3 * noise(seed + i))])),
  ...hipOf(r, 1).map((p): Pt => add(p, [0.4, -0.6])),
  ...rowOf(r, 1).reverse().map((p): Pt => add(p, [0, -0.9])),
  ...hipOf(r, -1).reverse().map((p): Pt => add(p, [-0.4, -0.6])),
])
// Pingentes de gelo sob a borda, só em parte dela.
const icicles = (pts: Pt[], n: number, len: number, seed: number) => each(n, (i) => {
  if (noise(seed + i) < 0.5) return ''
  const [x, y] = along(pts, (i + noise(seed + i * 3)) / n)
  return `M${num(x - 0.35)} ${num(y)}L${num(x + 0.1)} ${num(y + len * (0.3 + noise(seed + i * 7) * 0.7))}L${num(x + 0.35)} ${num(y)}Z`
})

/*
 * Pele de uma água: o contorno, as capas e os sulcos da telha (ou, no hiwadabuki, só as fiadas finas da casca de
 * hinoki), o musgo que pega perto do beiral e dos cantos, as folhas e pétalas caídas, e a neve com as fiadas ainda
 * marcadas por baixo.
 */
function skinOf(r: Slope, k: number, tile: boolean, seed: number) {
  const rows = Math.max(3, Math.round((Math.hypot(r.d0 - r.d1, r.h1 - r.h0) * k) / (tile ? 2.4 : 1.3)))
  return {
    outline: outlineOf(r),
    rolls: tile ? rolls(r, ROLL) : '',
    grooves: tile ? rolls(r, ROLL, 0.5) : '',
    courses: each(rows - 1, (j) => line(rowOf(r, (j + 1) / rows))),
    moss: each(tile ? 6 : 14, (i) => {
      const v = (noise(seed + i) < 0.5 ? -1 : 1) * (1 - noise(seed + i * 3) ** 2 * 0.8)
      return blob(onSlope(r, v, noise(seed + i * 7) ** 2 * 0.5), (0.25 + noise(seed + i * 9) * 0.45) * k, 0.09 * k, seed + i, 0.5)
    }),
    litter: each(12, (i) => dot(onSlope(r, noise(seed + i * 5) * 1.9 - 0.95, noise(seed + i * 11) * 0.85))),
    snow: snowCap(r, 0.22 * k, seed),
    snowRows: each(3, (j) => line(rowOf(r, 0.25 + j * 0.25).slice(3, -3))),
  }
}
type Skin = ReturnType<typeof skinOf>

/*
 * Espessura do beiral, da borda da cobertura para baixo: o corte da cobertura (na telha, as pontas redondas das capas,
 * nokimarugawara; no hinoki, a casca em camadas, bem mais grossa), a testeira (kayaoi) e as pontas dos caibros em duas
 * fiadas desencontradas (jidaruki embaixo, hiendaruki em cima), com o topo pintado de ocre.
 */
function edgeOf(r: Slope, k: number, tile: boolean, seed: number) {
  const pts = rowOf(r, 0, 40)
  const [c, f, e] = [(tile ? 0.2 : 0.44) * k, (tile ? 0.34 : 0.58) * k, (tile ? 0.76 : 0.96) * k]
  const n = Math.max(4, Math.round(span(pts) / (0.3 * k)))
  const ends = (lo: number, hi: number, shift: number) => each(n, (i) => {
    const [x, y] = along(pts, (i + shift) / n)
    return `M${num(x - 0.05 * k)} ${num(y + lo)}h${num(0.1 * k)}v${num(hi - lo)}h${num(-0.1 * k)}Z`
  })
  return {
    under: band(pts, f, e),
    ends: ends(f + 0.03 * k, lerp(f, e, 0.44), 0.5) + ends(lerp(f, e, 0.56), e - 0.03 * k, 0),
    fascia: band(pts, c, f),
    cut: band(pts, 0, c),
    layers: tile ? '' : each(3, (j) => line(down(pts, (c * (j + 0.8)) / 3.6))),
    caps: tile ? each(Math.floor((2 * r.a0) / ROLL), (i) => dot(add(along(pts, (i + 0.5) / Math.floor((2 * r.a0) / ROLL)), [0, c * 0.5]))) : '',
    lip: line(pts),
    low: line(down(pts, e)),
    ice: icicles(down(pts, c), Math.round(n * 0.7), 0.5 * k, seed),
  }
}
type Edge = ReturnType<typeof edgeOf>

/*
 * Parede de pilares e vãos (hashira-ma) numa face de meia largura a, do piso h0 ao frechal h1. De baixo para cima: a
 * viga de soleira (jinageshi), o vão, a viga de cima das portas (uchinori-nageshi), o pano de reboco (kokabe) e a
 * amarração de cabeça (kashiranuki). Cada vão é uma porta de tábuas de duas folhas (itakarado) com as travessas e as
 * ferragens, uma janela de ripas verticais (renjimado) sobre o pano branco, um pano cego de reboco ou uma passagem.
 */
type Bay = 'door' | 'window' | 'panel' | 'open'
function wallOf(f: Face, a: number, h0: number, h1: number, bays: Bay[], post = 0.36) {
  const xs = samples(bays.length).map((t) => lerp(-a, a, t))
  const inner = bays.map((_, i): [number, number] => [xs[i] + post / 2, xs[i + 1] - post / 2])
  const [sill, head, tie] = [h0 + 0.28, lerp(h0, h1, 0.76), h1 - 0.3]
  const bar = lerp(sill, head, 0.34)
  const only = (kind: Bay, fn: (u0: number, u1: number) => string) => inner.map(([u0, u1], i) => (bays[i] === kind ? fn(u0, u1) : '')).join('')
  return {
    back: quad(f, -a, a, h0, h1),
    plaster: only('panel', (u0, u1) => quad(f, u0, u1, sill, head)) + only('window', (u0, u1) => quad(f, u0, u1, sill, bar)) +
      inner.map(([u0, u1]) => quad(f, u0, u1, head + 0.24, tie)).join(''),
    doors: only('door', (u0, u1) => quad(f, u0, u1, sill, head)),
    doorLines: only('door', (u0, u1) => vline(f, (u0 + u1) / 2, sill, head) + [0.16, 0.5, 0.84].map((t) => hline(f, u0, u1, lerp(sill, head, t))).join('') +
      each(5, (i) => vline(f, lerp(u0, u1, (i + 0.5) / 5), sill, head))),
    fittings: only('door', (u0, u1) => [0.16, 0.5, 0.84].map((t) => [0.1, 0.4, 0.6, 0.9].map((q) => dot(f(lerp(u0, u1, q), lerp(sill, head, t)))).join('')).join('')),
    windows: only('window', (u0, u1) => quad(f, u0 + 0.08, u1 - 0.08, bar + 0.1, head - 0.08)),
    slats: only('window', (u0, u1) => each(Math.round((u1 - u0) / 0.2), (i) => vline(f, lerp(u0 + 0.12, u1 - 0.12, i / Math.round((u1 - u0) / 0.2 - 1)), bar + 0.1, head - 0.08)) +
      hline(f, u0, u1, bar + 0.05)),
    openings: only('open', (u0, u1) => quad(f, u0, u1, h0, head)),
    posts: xs.map((u) => quad(f, u - post / 2, u + post / 2, h0, h1)).join(''),
    postEdges: xs.map((u) => vline(f, u + post / 2, h0, h1)).join(''),
    beams: quad(f, -a, a, h0, sill) + quad(f, -a, a, head, head + 0.24) + quad(f, -a, a, tie, h1),
    beamLines: hline(f, -a, a, sill) + hline(f, -a, a, head + 0.24) + hline(f, -a, a, h1),
    // Cabeças de prego cobertas (kugikakushi) onde as vigas cruzam os pilares.
    nails: xs.map((u) => dot(f(u, head + 0.12)) + dot(f(u, sill - 0.14))).join(''),
    // Pintura (saishiki) da amarração de cabeça: tacos alternados de verde e de azul sobre o vermelhão.
    motifs: [0, 1].map((odd) => each(Math.floor(a / 0.3), (i) => quad(f, -a + (2 * i + odd) * 0.3 + 0.05, -a + (2 * i + odd) * 0.3 + 0.25, tie + 0.07, tie + 0.23))),
  }
}
type WallG = ReturnType<typeof wallOf>
// Vãos de uma face de n vãos: porta (ou passagem, num portão) no do meio, janelas e panos cegos alternados nos outros.
const baysOf = (n: number, open = false): Bay[] => Array.from({ length: n }, (_, i) => (i === (n - 1) / 2 ? (open ? 'open' : 'door') : i % 2 ? 'panel' : 'window'))

/*
 * Conjuntos de mísulas (tokyō) sob o beiral, numa face de meia largura a à distância d: sobre cada pilar, steps braços
 * (hijiki) cada vez mais compridos e mais para fora (mitesaki, três passos), com os dados (masu) de ponta branca; entre
 * os pilares, o suporte do meio (nakazonae, um kaerumata); por cima, a viga corrida (gangyō) onde assentam os caibros;
 * e os caibros de cauda (odaruki) que saem inclinados de cada conjunto.
 */
function tokyoOf(S: Side, a: number, d: number, h: number, bays: number, steps = 3) {
  const xs = samples(bays).map((t) => lerp(-a, a, t))
  const row = (j: number) => face(S, d + 0.1 + j * 0.24)
  const reach = (j: number) => 0.24 + j * 0.3
  return {
    soffit: quad(face(S, d + 0.04), -a - 0.2, a + 0.2, h, h + steps * 0.3 + 0.5),
    arms: xs.map((u) => each(steps, (j) => quad(row(j), u - reach(j), u + reach(j), h + 0.1 + j * 0.3, h + 0.26 + j * 0.3))).join(''),
    blocks: xs.map((u) => each(steps, (j) => [-1, 0, 1].map((e) => quad(row(j), u + e * reach(j) - 0.09, u + e * reach(j) + 0.09, h + j * 0.3, h + 0.11 + j * 0.3)).join(''))).join(''),
    accents: xs.map((u) => each(steps, (j) => quad(row(j), u - 0.07, u + 0.07, h + 0.12 + j * 0.3, h + 0.25 + j * 0.3))).join(''),
    frogs: xs.slice(1).map((u, i) => frog(row(0), (u + xs[i]) / 2, h + 0.08, 0.42)).join(''),
    beam: quad(row(steps), -a - 0.45, a + 0.45, h + steps * 0.3 + 0.02, h + steps * 0.3 + 0.2),
    tails: xs.map((u) => line([face(S, d + 0.3)(u, h + steps * 0.3 - 0.1), face(S, d + 0.24 * steps + 0.7)(u, h + steps * 0.3 - 0.42)])).join(''),
  }
}
type Tokyo = ReturnType<typeof tokyoOf>

/*
 * Guarda-corpo (kōran) da varanda, numa face: os três corrimãos (jifuku rente ao piso, hirageta no meio e hokogi no
 * alto, que passa dos cantos e ergue as pontas, o hane-kōran) e os pilaretes (tsuka), os de canto mais grossos.
 */
const kouranOf = (f: Face, a: number, h: number) => ({
  rails: hline(f, -a - 0.3, a + 0.3, h + 0.2) + hline(f, -a - 0.3, a + 0.3, h + 0.5),
  top: line([f(-a - 0.6, h + 0.98), f(-a - 0.3, h + 0.82), f(a + 0.3, h + 0.82), f(a + 0.6, h + 0.98)]),
  posts: each(Math.round((2 * a) / 0.62) + 1, (i) => vline(f, lerp(-a, a, i / Math.round((2 * a) / 0.62)), h, h + 0.5)),
  corners: vline(f, -a, h, h + 0.86) + vline(f, a, h, h + 0.86),
  snow: snowBand(samples(16).map((t) => f(lerp(-a - 0.3, a + 0.3, t), h + 0.9)), 0.3, 0.9, a * 31 + h),
})
type Kouran = ReturnType<typeof kouranOf>

// Cores próprias da parte, por estação (primavera, verão, outono, inverno).
// Telha hongawara defumada (ibushi): cinza-prata escuro, que a luz baixa do outono esquenta.
const TILE = ['#555A64', '#4A525E', '#5C5550', '#5A606A']
const TILE_LIGHT = ['#959BA6', '#929CAC', '#A8978A', '#9CA4B0']
const VERM = PALETTE.vermilion
const VERM_DARK = PALETTE.vermilionDark
const VERM_LIGHT = ['#EE6C46', '#EA6238', '#F67A3A', '#D8745E']
// Pigmentos da pintura: rokushō (verde das ripas e dos kaerumata), gunjō (azul), ōdo (ocre das pontas dos caibros) e
// gofun (branco das pontas das mísulas).
const ROKUSHO = ['#3F8E6E', '#368464', '#4A8A5C', '#4A8474']
const GUNJO = ['#3E66AC', '#3660A8', '#4A629A', '#4C6CA6']
const ODO = ['#E6BA4E', '#E8C050', '#F0B040', '#D8B868']
const GOFUN = ['#F6F0E4', '#FAF8EE', '#F8E6CC', '#EEF0F4']
// Bronze do sōrin e dos sinos de vento, com o azinhavre; e o brilho dele ao sol.
const BRONZE = ['#56685E', '#4A6258', '#5E6450', '#5C6A72']
const BRONZE_LIGHT = ['#A2B8A6', '#A8C2AE', '#C8B888', '#B4C2CC']
// Quanto escurecem as faces voltadas para o leste, na meia-sombra.
const DIM = [0.72, 0.66, 0.7, 0.78]
// Musgo nas coberturas: vivo na primavera e no verão, seco no outono, sumido sob a neve.
const MOSSY = [0.5, 0.45, 0.22, 0]
// O que cai nos telhados: pétalas de cerejeira na primavera, folhas de bordo no outono.
const LITTER = ['#FBE4EA', '#000000', '#D8421E', '#000000']

function SkinView({ g, s, lit, tile }: { g: Skin; s: Season; lit: boolean; tile: boolean }) {
  const def = useDef()
  const k = lit ? 1 : DIM[s]
  const base = tile ? TILE[s] : PALETTE.roof[s]
  return (
    <g>
      <path d={g.outline} fill={def.url(`kz-precinct-${tile ? 'tile' : 'bark'}-${lit ? 'lit' : 'dim'}`)} />
      <path d={g.grooves} fill="none" stroke={shade(base, 0.5 * k)} strokeWidth={0.5} />
      <path d={g.rolls} fill="none" stroke={shade(tile ? TILE_LIGHT[s] : PALETTE.roofLight[s], k)} strokeWidth={0.4} opacity={0.75} />
      <path d={g.courses} fill="none" stroke={shade(base, 0.6 * k)} strokeWidth={0.3} opacity={tile ? 0.3 : 0.55} />
      <path d={g.moss} fill={PALETTE.moss[s]} opacity={MOSSY[s] * (tile ? 0.45 : 1)} />
      <path d={g.litter} fill="none" stroke={LITTER[s]} strokeWidth={0.7} strokeLinecap="round" opacity={on(s, 0, 2) * 0.8} />
      <g opacity={on(s, 3)}>
        <path d={g.snow} fill={def.url('kz-precinct-snow')} opacity={lit ? 1 : 0.94} />
        <path d={g.snowRows} fill="none" stroke={SNOW_SHADE} strokeWidth={0.4} opacity={lit ? 0.45 : 0.8} />
      </g>
    </g>
  )
}

function EdgeView({ g, s, lit, tile, paint }: { g: Edge; s: Season; lit: boolean; tile: boolean; paint: boolean }) {
  const k = lit ? 1 : DIM[s]
  return (
    <g>
      <path d={g.under} fill={shade(paint ? VERM_DARK[s] : PALETTE.woodDark[s], k * 0.9)} />
      <path d={g.ends} fill={paint ? ODO[s] : PALETTE.woodLight[s]} opacity={lit ? 0.95 : 0.7} />
      <path d={g.fascia} fill={shade(paint ? VERM[s] : PALETTE.wood[s], k * 1.05)} />
      <path d={g.cut} fill={shade(tile ? TILE[s] : PALETTE.roofLight[s], k * (tile ? 0.72 : 0.9))} />
      <path d={g.layers} fill="none" stroke={shade(PALETTE.roof[s], k * 0.7)} strokeWidth={0.25} />
      <path d={g.caps} fill="none" stroke={shade(TILE_LIGHT[s], k)} strokeWidth={0.9} strokeLinecap="round" />
      <path d={g.lip} fill="none" stroke={shade(tile ? TILE_LIGHT[s] : PALETTE.roofLight[s], k * 1.1)} strokeWidth={0.3} />
      <path d={g.low} fill="none" stroke={shade(PALETTE.shadow[s], 0.8)} strokeWidth={0.3} opacity={0.6} />
      <path d={g.ice} fill={SNOW} opacity={on(s, 3) * 0.85} />
    </g>
  )
}

function WallView({ g, s, lit, paint }: { g: WallG; s: Season; lit: boolean; paint: boolean }) {
  const def = useDef()
  const k = lit ? 1 : DIM[s]
  const [body, deep, pale] = paint ? [VERM[s], VERM_DARK[s], VERM_LIGHT[s]] : [PALETTE.wood[s], PALETTE.woodDark[s], PALETTE.woodLight[s]]
  return (
    <g>
      <path d={g.back} fill={shade(deep, k)} />
      <path d={g.plaster} fill={shade(PALETTE.plaster[s], k)} />
      <path d={g.doors} fill={shade(body, k * 0.84)} />
      <path d={g.doorLines} fill="none" stroke={shade(deep, k * 0.8)} strokeWidth={0.25} />
      <path d={g.windows} fill={shade(paint ? ROKUSHO[s] : deep, k * 0.45)} />
      <path d={g.slats} fill="none" stroke={shade(paint ? ROKUSHO[s] : pale, k)} strokeWidth={0.3} />
      <path d={g.openings} fill={shade(PALETTE.shadow[s], 0.7)} />
      <path d={g.posts + g.beams} fill={def.url(`kz-precinct-${paint ? 'verm' : 'wood'}-${lit ? 'lit' : 'dim'}`)} />
      <path d={g.beamLines} fill="none" stroke={shade(pale, k)} strokeWidth={0.25} opacity={0.75} />
      <path d={g.postEdges} fill="none" stroke={shade(deep, k * 0.75)} strokeWidth={0.25} />
      {paint && g.motifs.map((d, i) => <path key={i} d={d} fill={shade(i ? GUNJO[s] : ROKUSHO[s], k)} />)}
      <path d={g.fittings + g.nails} fill="none" stroke={ODO[s]} strokeWidth={0.5} strokeLinecap="round" opacity={lit ? 1 : 0.7} />
    </g>
  )
}

function TokyoView({ g, s, lit }: { g: Tokyo; s: Season; lit: boolean }) {
  const k = lit ? 1 : DIM[s]
  return (
    <g>
      <path d={g.soffit} fill={shade(VERM_DARK[s], k * 0.62)} />
      <path d={g.frogs} fill={shade(ROKUSHO[s], k)} />
      <path d={g.tails} fill="none" stroke={shade(VERM[s], k * 0.9)} strokeWidth={0.7} />
      <path d={g.arms + g.beam} fill={shade(VERM_LIGHT[s], k * 0.95)} />
      <path d={g.accents} fill={shade(GUNJO[s], k)} />
      <path d={g.blocks} fill={shade(GOFUN[s], k)} />
    </g>
  )
}

function KouranView({ g, s, lit, paint }: { g: Kouran; s: Season; lit: boolean; paint: boolean }) {
  const k = lit ? 1 : DIM[s]
  const [body, pale] = paint ? [VERM[s], VERM_LIGHT[s]] : [PALETTE.wood[s], PALETTE.woodLight[s]]
  return (
    <g fill="none">
      <path d={g.posts} stroke={shade(body, k * 0.9)} strokeWidth={0.4} />
      <path d={g.rails} stroke={shade(pale, k)} strokeWidth={0.45} />
      <path d={g.corners} stroke={shade(body, k)} strokeWidth={0.8} />
      <path d={g.top} stroke={shade(pale, k * 1.05)} strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" />
      <path d={g.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Sanjū-no-tō, o pagode de três andares (31 m, um dos mais altos do Japão), todo em vermelhão. Cada andar tem três vãos
 * por face (porta de tábuas no meio, janelas de ripas verdes sobre o pano branco nos lados), a varanda com o guarda-corpo
 * e, sob o beiral, os conjuntos de mísulas em três passos. Os telhados são de quatro águas, de telha hongawara, com o
 * beiral fundo e as pontas bem erguidas; nas espigas, as telhas de ogro (onigawara) e, pendurado em cada canto, um sino
 * de vento (fūtaku). a: meia largura do corpo; floor e top: piso e frechal; e: meia largura do beiral; lip e crown: a
 * altura da borda e do alto do telhado; inner: meia largura do alto, onde assenta o andar de cima (ou o roban).
 *
 * Armadilha: de cima, numa projeção paralela, o beiral esconderia as mísulas inteiras. A borda fica por isso meio metro
 * acima do que os caibros pediriam, o bastante para a faixa das mísulas aparecer sob ela.
 */
const PQ = proj(PAGODA.x, PAGODA.base)
// As duas faces à vista: a sul (acesa) e a leste. As águas de trás não aparecem: a projeção olha de cima e do sudeste.
const SHOWN = [southOf(PQ), eastOf(PQ)]
const square = (a: number, h: number) => shape([PQ(a, -a, h), PQ(-a, -a, h), PQ(-a, a, h), PQ(a, a, h)])
const TIERS = [
  { a: 3.2, floor: 1.3, top: 5, e: 6.3, lip: 7.2, crown: 9.3, inner: 3.1, lift: 1, bow: 1.25 },
  { a: 2.8, floor: 9.5, top: 12.4, e: 5.8, lip: 14.6, crown: 16.6, inner: 2.7, lift: 1, bow: 1.25 },
  { a: 2.4, floor: 16.8, top: 19.5, e: 5.4, lip: 21.7, crown: 24.4, inner: 0.45, lift: 1.15, bow: 1.5 },
].map((t, j) => {
  const slopes = SHOWN.map((S): Slope => ({ S, a0: t.e, a1: t.inner, d0: t.e, d1: t.inner, h0: t.lip, h1: t.crown, lift: t.lift, bow: t.bow }))
  const deck = t.a + 0.95
  // Espigas à vista: sudoeste (o perfil da esquerda), sudeste (entre as duas águas) e nordeste.
  const hips = [hipOf(slopes[0], -1), hipOf(slopes[0], 1), hipOf(slopes[1], 1)]
  return {
    skins: slopes.map((r, i) => skinOf(r, FAR_M, true, 100 + j * 10 + i)),
    edges: slopes.map((r, i) => edgeOf(r, FAR_M, true, 130 + j * 10 + i)),
    walls: SHOWN.map((S) => wallOf(face(S, t.a), t.a, t.floor, t.top, ['window', 'door', 'window'])),
    tokyo: SHOWN.map((S) => tokyoOf(S, t.a, t.a, t.top, 3)),
    shadow: SHOWN.map((S) => quad(face(S, t.a + 0.02), -t.a, t.a, t.top - 1.7, t.top)).join(''),
    // Sol na face sul, mais forte embaixo, onde a sombra do beiral não chega.
    sun: quad(face(SHOWN[0], t.a + 0.03), -t.a, t.a, t.floor, t.top - 1.2),
    plaque: j ? '' : quad(face(SHOWN[0], t.a + 0.35), -0.5, 0.5, t.top - 0.95, t.top - 0.2),
    plaqueText: j ? '' : each(3, (i) => dot(face(SHOWN[0], t.a + 0.36)(0, t.top - 0.78 + i * 0.2))),
    floor: square(deck, t.floor),
    rims: SHOWN.map((S) => quad(face(S, deck), -deck, deck, t.floor - 0.24, t.floor)),
    // Debaixo da varanda: no térreo, os pilaretes (ensoku) sobre o pódio; nos de cima, a cinta de mísulas (koshigumi).
    koshi: SHOWN.map((S) => j
      ? quad(face(S, t.a + 0.45), -t.a - 0.45, t.a + 0.45, t.floor - 0.85, t.floor - 0.24)
      : each(9, (i) => quad(face(S, deck - 0.2), lerp(-deck + 0.2, deck - 0.2, i / 8) - 0.1, lerp(-deck + 0.2, deck - 0.2, i / 8) + 0.1, 0.75, t.floor - 0.24))),
    koshiBlocks: j ? SHOWN.map((S) => each(7, (i) => dot(face(S, t.a + 0.5)(lerp(-t.a - 0.3, t.a + 0.3, i / 6), t.floor - 0.5)))).join('') : '',
    rails: SHOWN.map((S) => kouranOf(face(S, deck - 0.1), deck - 0.1, t.floor)),
    hips: hips.map(line).join(''),
    // O trecho de baixo de cada espiga é dobrado (sumimune sobre o chigomune), mais grosso.
    hipsLow: hips.map((p) => line(p.slice(0, 6))).join(''),
    oni: hips.map((p, i) => blob(add(p[1], [0, -0.9]), 1, 1.4, j * 7 + i, 0.3)).join(''),
    bells: hips.map(([[x, y]]) => `M${num(x)} ${num(y + 4.4)}v1.3M${num(x - 0.7)} ${num(y + 7.2)}L${num(x - 0.35)} ${num(y + 5.7)}h0.7L${num(x + 0.7)} ${num(y + 7.2)}Z`).join(''),
    hipSnow: hips.map((p, i) => snowBand(p.slice(0, 11), 0.2, 1.1, j * 17 + i)).join(''),
    tips: hips.map((p) => p[0]),
  }
})

// Pódio de pedra (kidan) com a pedra de capa (kazura-ishi), as juntas e os três degraus da frente.
const KIDAN = 4.9
const PODIUM = {
  top: square(KIDAN, 0.75),
  faces: SHOWN.map((S) => quad(face(S, KIDAN), -KIDAN, KIDAN, -0.4, 0.75)),
  joints: SHOWN.map((S) => each(9, (i) => vline(face(S, KIDAN), lerp(-KIDAN, KIDAN, (i + 0.5) / 9), -0.4, 0.58)) + hline(face(S, KIDAN), -KIDAN, KIDAN, 0.58)).join(''),
  steps: each(3, (i) => quad(face(SHOWN[0], KIDAN + 0.32 * (3 - i)), -1.1, 1.1, -0.4, 0.25 * (i + 1) - 0.1)),
  stepLines: each(3, (i) => hline(face(SHOWN[0], KIDAN + 0.32 * (3 - i)), -1.1, 1.1, 0.25 * (i + 1) - 0.1)),
}

/*
 * Sōrin, o remate de bronze, de baixo para cima: o roban (a "bacia do orvalho", uma caixa), o fukubachi (a tigela
 * emborcada), o ukebana (as pétalas de lótus), o mastro (satsu) com os nove anéis (kurin), cada um com os sininhos, o
 * suien (a "fumaça de água", as quatro lâminas rendadas em forma de chama, que protegem do fogo), o ryūsha e a joia
 * (hōju). Do alto descem as correntes até os cantos do terceiro telhado.
 */
const X = PAGODA.x
const sy = (h: number) => PAGODA.base - h * FAR_M
const RINGS = Array.from({ length: 9 }, (_, i) => ({ y: sy(26.15 + i * 0.335), rx: lerp(4, 2.5, i / 8) }))
// Lâmina do suien de frente (k = 1) ou de quina (mais estreita).
const flame = (k: number) => {
  const side = (e: number) => samples(14).map((t): Pt => [X + e * k * FAR_M * (0.6 * Math.sin(Math.PI * t) ** 0.7 * (1 - 0.3 * t) + 0.05 * Math.sin(t * 15)), sy(29.2 + 1.2 * t)])
  return shape([...side(-1), ...side(1).reverse()])
}
const SORIN = {
  roban: SHOWN.map((S) => quad(face(S, 0.5), -0.5, 0.5, 24.3, 25)),
  robanTop: square(0.5, 25),
  bowl: `M${num(X - 2.8)} ${num(sy(25))}Q${num(X - 2.8)} ${num(sy(25.5))} ${X} ${num(sy(25.52))}Q${num(X + 2.8)} ${num(sy(25.5))} ${num(X + 2.8)} ${num(sy(25))}Q${X} ${num(sy(24.88))} ${num(X - 2.8)} ${num(sy(25))}Z`,
  lotus: shape([[X - 1.3, sy(25.48)], [X - 3.3, sy(25.84)], [X + 3.3, sy(25.84)], [X + 1.3, sy(25.48)]]) + oval([X, sy(25.84)], 3.3, 0.8),
  petals: each(7, (i) => line([[X + (i - 3) * 0.4, sy(25.5)], [X + (i - 3) * 1, sy(25.86)]])),
  pole: shape([[X - 0.45, sy(25.8)], [X + 0.45, sy(25.8)], [X + 0.3, sy(30.4)], [X - 0.3, sy(30.4)]]),
  rings: RINGS.map(({ y, rx }) => oval([X, y], rx, rx * 0.27)).join(''),
  ringLights: RINGS.map(({ y, rx }) => `M${num(X - rx)} ${num(y)}A${num(rx)} ${num(rx * 0.27)} 0 0 0 ${num(X + rx * 0.3)} ${num(y + rx * 0.26)}`).join(''),
  spokes: RINGS.map(({ y, rx }) => `M${num(X - rx)} ${num(y)}h${num(2 * rx)}`).join(''),
  ringBells: RINGS.map(({ y, rx }) => dot([X - rx, y + 0.9]) + dot([X + rx, y + 0.9])).join(''),
  suien: flame(1),
  suienSide: flame(0.38),
  // O rendado das lâminas: volutas de nuvem vazadas.
  swirls: each(6, (i) => {
    const [e, y] = [i % 2 ? 1 : -1, sy(29.45 + Math.floor(i / 2) * 0.28)]
    return `M${num(X + e * 0.5)} ${num(y)}q${num(e * 1.6)} -0.4 ${num(e * 1.3)} -1.3q${num(-e * 0.9)} -0.2 ${num(-e * 0.7)} 0.5`
  }),
  jewel: oval([X, sy(30.48)], 1, 0.6) + `M${X} ${num(sy(31))}Q${num(X + 1.8)} ${num(sy(30.72))} ${X} ${num(sy(30.54))}Q${num(X - 1.8)} ${num(sy(30.72))} ${X} ${num(sy(31))}Z`,
  chains: TIERS[2].tips.map(([x, y]) => `M${X} ${num(sy(29.1))}Q${num((X + x) / 2)} ${num((sy(29.1) + y) / 2 + 6)} ${num(x)} ${num(y)}`).join(''),
  snow: RINGS.map(({ y, rx }) => `M${num(X - rx)} ${num(y - 0.2)}A${num(rx)} ${num(rx * 0.27)} 0 0 1 ${num(X + rx)} ${num(y - 0.2)}`).join(''),
}

function Sorin({ s }: { s: Season }) {
  const def = useDef()
  const [bronze, light] = [BRONZE[s], BRONZE_LIGHT[s]]
  return (
    <g>
      <path d={SORIN.chains} fill="none" stroke={shade(bronze, 0.8)} strokeWidth={0.3} strokeDasharray="0.7 0.45" />
      <path d={SORIN.roban[0]} fill={bronze} />
      <path d={SORIN.roban[1]} fill={shade(bronze, DIM[s])} />
      <path d={SORIN.robanTop} fill={shade(light, 0.85)} />
      <path d={SORIN.bowl} fill={def.url('kz-precinct-bronze')} />
      <path d={SORIN.lotus} fill={def.url('kz-precinct-bronze')} />
      <path d={SORIN.petals} fill="none" stroke={shade(bronze, 0.6)} strokeWidth={0.25} />
      <path d={SORIN.pole} fill={shade(bronze, 0.75)} />
      <path d={SORIN.suienSide} fill={shade(bronze, 0.7)} />
      <path d={SORIN.suien} fill={def.url('kz-precinct-bronze')} opacity={0.92} />
      <path d={SORIN.swirls} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.35} strokeLinecap="round" opacity={0.75} />
      <path d={SORIN.spokes} fill="none" stroke={shade(bronze, 0.7)} strokeWidth={0.3} />
      <path d={SORIN.rings} fill="none" stroke={bronze} strokeWidth={0.9} />
      <path d={SORIN.ringLights} fill="none" stroke={light} strokeWidth={0.35} strokeLinecap="round" />
      <path d={SORIN.ringBells} fill="none" stroke={shade(bronze, 0.6)} strokeWidth={0.6} strokeLinecap="round" />
      <path d={SORIN.jewel} fill={def.url('kz-precinct-bronze')} />
      <path d={dot([X - 0.5, sy(30.8)])} fill="none" stroke={ODO[s]} strokeWidth={0.6} strokeLinecap="round" />
      <path d={SORIN.snow} fill="none" stroke={SNOW} strokeWidth={0.5} opacity={on(s, 3) * 0.9} />
    </g>
  )
}

function Pagoda({ s }: { s: Season }) {
  const def = useDef()
  const [stone, tile] = [PALETTE.stone[s], TILE[s]]
  return (
    <g>
      <path d={PODIUM.faces[0] + PODIUM.steps} fill={stone} />
      <path d={PODIUM.faces[1]} fill={shade(stone, DIM[s])} />
      <path d={PODIUM.top} fill={shade(stone, 1.12)} />
      <path d={PODIUM.joints + PODIUM.stepLines} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth={0.3} opacity={0.7} />
      {TIERS.map((t, j) => (
        <g key={j}>
          <path d={t.koshi[0]} fill={shade(VERM[s], 0.8)} />
          <path d={t.koshi[1]} fill={shade(VERM[s], 0.8 * DIM[s])} />
          <path d={t.koshiBlocks} fill="none" stroke={GOFUN[s]} strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
          <path d={t.floor} fill={shade(VERM_DARK[s], 1.15)} />
          {t.walls.map((g, i) => <WallView key={i} g={g} s={s} lit={i === 0} paint />)}
          {t.tokyo.map((g, i) => <TokyoView key={i} g={g} s={s} lit={i === 0} />)}
          <path d={t.sun} fill={def.url('kz-precinct-sun')} />
          <path d={t.shadow} fill={def.url('kz-precinct-eave')} />
          {/* Placa (hengaku) sobre a porta do térreo, de fundo azul com a moldura e os caracteres dourados. */}
          <path d={t.plaque} fill={GUNJO[s]} stroke={ODO[s]} strokeWidth={0.3} />
          <path d={t.plaqueText} fill="none" stroke={ODO[s]} strokeWidth={0.4} strokeLinecap="round" />
          <path d={t.rims[0]} fill={VERM_LIGHT[s]} />
          <path d={t.rims[1]} fill={shade(VERM[s], DIM[s])} />
          {t.rails.map((g, i) => <KouranView key={i} g={g} s={s} lit={i === 0} paint />)}
          {t.edges.map((g, i) => <EdgeView key={i} g={g} s={s} lit={i === 0} tile paint />)}
          {t.skins.map((g, i) => <SkinView key={i} g={g} s={s} lit={i === 0} tile />)}
          {/* Espigas: a fiada de telhas empilhadas, o fio de luz por cima, as onigawara e os sinos de vento nos cantos. */}
          <g fill="none" strokeLinecap="round">
            <path d={t.hips} stroke={shade(tile, 0.55)} strokeWidth={1.5} />
            <path d={t.hipsLow} stroke={shade(tile, 0.62)} strokeWidth={2.3} />
            <path d={t.hips} stroke={TILE_LIGHT[s]} strokeWidth={0.4} transform="translate(-0.2 -0.6)" />
          </g>
          <path d={t.oni} fill={shade(tile, 0.72)} />
          <path d={t.bells} fill={BRONZE[s]} stroke={shade(BRONZE[s], 0.7)} strokeWidth={0.3} />
          <path d={t.hipSnow} fill={SNOW} opacity={on(s, 3)} />
        </g>
      ))}
      <Sorin s={s} />
    </g>
  )
}

/*
 * Os outros prédios, todos da mesma receita: corpo de pilares e vãos sobre a base de pedra, e o telhado de duas águas
 * (kirizuma, hip = 0) ou irimoya (a saia de quatro águas até hip m para dentro e, por cima, a empena). len e dep são o
 * meio comprimento (ao longo da cumeeira) e a meia profundidade do corpo; wall, a altura do frechal; over, o balanço do
 * beiral; rise, a altura do telhado. A cumeeira corre de leste a oeste, com a empena à vista no leste; com turn ela
 * corre de norte a sul (os portões, voltados para oeste) e a empena à vista é a do sul. tile: telha hongawara, senão
 * casca de hinoki (hiwadabuki); paint: vermelhão, senão madeira nua.
 */
type HallSpec = {
  at: Pt; k: number; turn?: boolean; len: number; dep: number; wall: number; over: number; rise: number; hip: number; lift: number
  tile: boolean; paint: boolean; bays: number; ends: number; gate?: boolean; porch?: number; seed: number
}
function hallOf(c: HallSpec) {
  const Q = proj(c.at[0], c.at[1], c.k)
  // L: o lado comprido à vista (paralelo à cumeeira); E: o lado da empena.
  const [L, E] = c.turn ? [eastOf(Q), southOf(Q)] : [southOf(Q), eastOf(Q)]
  const [la, da, lip] = [c.len + c.over, c.dep + c.over, c.wall + 0.75]
  const [mid, top] = [lip + (c.hip ? c.rise * 0.38 : 0), lip + c.rise]
  // Meia base e plano da empena (onde correm as tábuas de beira, o hafu); a parede dela fica recuada.
  const [gb, gd] = [da - c.hip, la - c.hip]
  const main: Slope = { S: L, a0: gd, a1: gd, d0: gb, d1: 0, h0: mid, h1: top, lift: c.hip ? 0 : c.lift, bow: 1.3 }
  const skirts: Slope[] = c.hip ? [
    { S: L, a0: la, a1: gd, d0: da, d1: gb, h0: lip, h1: mid, lift: c.lift, bow: 1.15 },
    { S: E, a0: da, a1: gb, d0: la, d1: gd, h0: lip, h1: mid, lift: c.lift, bow: 1.15 },
  ] : []
  const peak = (u: number) => lerp(mid, top, (1 - Math.abs(u) / gb) ** 1.3)
  const gable = (d: number) => samples(20).map((t): Pt => E((2 * t - 1) * gb, d, peak((2 * t - 1) * gb)))
  const G = face(E, c.hip ? gd - 0.3 : c.len)
  const foot = c.hip ? mid : c.wall
  const ridge = rowOf(main, 1, 12)
  /*
   * As águas à vista, cada uma com o lado para onde olha (true: o comprido): o pano de cima, as saias do irimoya e, nos
   * salões que têm, o kōhai, o telhadinho que avança sobre a escada da frente.
   */
  const roofs: [Slope, boolean][] = [[main, true], ...skirts.map((r, i): [Slope, boolean] => [r, i === 0])]
  if (c.porch) roofs.push([{ S: L, a0: c.porch, a1: c.porch, d0: da + 1.9, d1: da - 0.5, h0: lip - 0.55, h1: lip + 0.5, lift: 0.3, bow: 1 }, true])
  return {
    c,
    base: quad(face(L, c.dep + 0.5), -c.len - 0.5, c.len + 0.5, -0.8, 0) + quad(face(E, c.len + 0.5), -c.dep - 0.5, c.dep + 0.5, -0.8, 0),
    walls: [wallOf(face(L, c.dep), c.len, 0, c.wall, baysOf(c.bays, c.gate && !c.turn)), wallOf(face(E, c.len), c.dep, 0, c.wall, baysOf(c.ends, c.gate && c.turn))],
    shadow: quad(face(L, c.dep + 0.02), -c.len, c.len, c.wall - 1.9, c.wall) + quad(face(E, c.len + 0.02), -c.dep, c.dep, c.wall - 1.9, c.wall),
    gableWall: shape([G(-gb, foot), ...samples(20).map((t) => G((2 * t - 1) * gb, peak((2 * t - 1) * gb))), G(gb, foot)]),
    /*
     * Dentro da empena: no irimoya, a grade cruzada (kitsune-gōshi); no kirizuma, a estrutura à mostra, com a viga
     * arqueada (kōryō), o pendural (taiheizuka) e as terças.
     */
    lattice: c.hip
      ? each(Math.round((2 * gb) / 0.36), (i) => vline(G, -gb + (i + 0.5) * 0.36, mid, peak(-gb + (i + 0.5) * 0.36) - 0.15)) +
        [0.3, 0.6].map((f) => hline(G, -gb * (1 - f ** (1 / 1.3)), gb * (1 - f ** (1 / 1.3)), lerp(mid, top, f))).join('')
      : hline(G, -c.dep, c.dep, c.wall + 0.75) + hline(G, -c.dep, c.dep, c.wall + 0.95) + vline(G, 0, c.wall + 1.9, top - 0.5) +
        [-0.5, 0.5].map((v) => vline(G, v * c.dep, c.wall + 0.95, peak(v * c.dep) - 0.4)).join(''),
    frog: frog(G, 0, c.hip ? mid + 0.15 : c.wall + 1, c.hip ? 0.55 : 0.85),
    gableShade: shape(gable(gd)),
    hafu: line(gable(gd)),
    // Gegyo, o pendente entalhado sob o encontro das tábuas de beira.
    gegyo: blob(E(0, gd, top - 0.55), 0.26 * c.k, 0.4 * c.k, c.seed, 0.25),
    skins: roofs.map(([r, long], i) => ({ long, g: skinOf(r, c.k, c.tile, c.seed + i * 7) })),
    edges: roofs.filter(([r]) => r !== main || !c.hip).map(([r, long], i) => ({ long, g: edgeOf(r, c.k, c.tile, c.seed + 40 + i) })),
    // Pilares do kōhai, sobre as pedras, e a viga arqueada (kōryō) que os liga ao corpo.
    porch: c.porch ? [-1, 1].map((e) => quad(face(L, da + 1.2), e * c.porch! * 0.85 - 0.16, e * c.porch! * 0.85 + 0.16, -0.3, lip - 0.75)).join('') +
      quad(face(L, da + 1.2), -c.porch * 0.85, c.porch * 0.85, lip - 1.25, lip - 0.95) : '',
    // Varanda (en) em volta dos salões, com o guarda-corpo; os portões não têm.
    deck: c.gate ? '' : quad(face(L, c.dep + 1), -c.len - 1, c.len + 1, -0.3, 0.05) + quad(face(E, c.len + 1), -c.dep - 1, c.dep + 1, -0.3, 0.05),
    rails: c.gate ? [] : [kouranOf(face(L, c.dep + 0.95), c.len + 0.95, 0), kouranOf(face(E, c.len + 0.95), c.dep + 0.95, 0)],
    hips: [hipOf(main, -1), hipOf(main, 1), ...skirts.flatMap((r) => [hipOf(r, -1), hipOf(r, 1)])].map(line).join(''),
    // Cumeeira (ōmune): as fiadas de telha chata empilhadas, com as onigawara nas pontas.
    ridge: band(ridge, -0.55 * c.k, 0),
    ridgeLines: line(down(ridge, -0.55 * c.k)) + line(down(ridge, -0.28 * c.k)),
    oni: [ridge[0], ridge[12]].map((p, i) => blob(add(p, [0, -0.5 * c.k]), 0.24 * c.k, 0.52 * c.k, c.seed + i, 0.3)).join(''),
    // Toribusuma, o chifre de telha que sai por cima de cada onigawara.
    horns: [ridge[0], ridge[12]].map(([x, y], i) => `M${num(x)} ${num(y - 0.9 * c.k)}q${num((i ? 0.5 : -0.5) * c.k)} ${num(-0.5 * c.k)} ${num((i ? 0.75 : -0.75) * c.k)} ${num(-0.1 * c.k)}`).join(''),
    ridgeSnow: snowBand(down(ridge, -0.55 * c.k), 0.4, 1.3, c.seed),
  }
}
type HallG = ReturnType<typeof hallOf>

function Hall({ g, s }: { g: HallG; s: Season }) {
  const def = useDef()
  const { c } = g
  // O lado comprido olha para o sul (aceso), a não ser nos prédios virados, em que a acesa é a empena.
  const lit = !c.turn
  const [body, deep, pale] = c.paint ? [VERM[s], VERM_DARK[s], VERM_LIGHT[s]] : [PALETTE.wood[s], PALETTE.woodDark[s], PALETTE.woodLight[s]]
  const roof = c.tile ? TILE[s] : PALETTE.roof[s]
  const kE = lit ? DIM[s] : 1
  return (
    <g>
      <path d={g.base} fill={def.url('kz-precinct-stone')} />
      <WallView g={g.walls[0]} s={s} lit={lit} paint={c.paint} />
      <WallView g={g.walls[1]} s={s} lit={!lit} paint={c.paint} />
      <path d={g.shadow} fill={def.url('kz-precinct-eave')} />
      <path d={g.deck} fill={shade(pale, 0.85)} />
      {g.rails.map((r, i) => <KouranView key={i} g={r} s={s} lit={(i === 0) === lit} paint={c.paint} />)}
      <path d={g.gableWall} fill={shade(c.paint ? PALETTE.plaster[s] : body, kE * (c.hip ? 0.6 : 0.95))} />
      <path d={g.lattice} fill="none" stroke={shade(c.hip ? pale : body, kE)} strokeWidth={c.hip ? 0.3 : 0.9} />
      <path d={g.frog} fill={shade(c.paint ? ROKUSHO[s] : pale, kE)} />
      <path d={g.gableShade} fill={PALETTE.shadow[s]} opacity={0.32} />
      <path d={g.porch} fill={shade(body, lit ? 1 : DIM[s])} />
      {g.edges.map((e, i) => <EdgeView key={i} g={e.g} s={s} lit={e.long === lit} tile={c.tile} paint={c.paint} />)}
      {g.skins.map((k, i) => <SkinView key={i} g={k.g} s={s} lit={k.long === lit} tile={c.tile} />)}
      {/* Tábuas de beira da empena (hafu), com o fio claro de cima, e o gegyo. */}
      <g fill="none" strokeLinejoin="round">
        <path d={g.hafu} stroke={shade(deep, kE)} strokeWidth={0.5 * c.k} />
        <path d={g.hafu} stroke={shade(body, kE * 1.05)} strokeWidth={0.3 * c.k} />
        <path d={g.hafu} stroke={c.tile ? shade(TILE_LIGHT[s], kE) : PALETTE.roofLight[s]} strokeWidth={0.4} transform={`translate(0 ${num(-0.25 * c.k)})`} />
        <path d={g.hips} stroke={shade(roof, 0.55)} strokeWidth={c.tile ? 1.5 : 1.1} strokeLinecap="round" />
        <path d={g.hips} stroke={c.tile ? TILE_LIGHT[s] : PALETTE.roofLight[s]} strokeWidth={0.35} transform="translate(-0.2 -0.5)" />
      </g>
      <path d={g.gegyo} fill={shade(c.paint ? GOFUN[s] : pale, kE)} />
      <path d={g.ridge} fill={shade(c.tile ? roof : PALETTE.stoneDark[s], 0.8)} />
      <path d={g.ridgeLines} fill="none" stroke={c.tile ? TILE_LIGHT[s] : PALETTE.stone[s]} strokeWidth={0.35} />
      <path d={g.oni} fill={shade(c.tile ? roof : PALETTE.stoneDark[s], 0.65)} />
      <path d={g.horns} fill="none" stroke={shade(c.tile ? roof : PALETTE.stoneDark[s], 0.65)} strokeWidth={0.14 * c.k} strokeLinecap="round" />
      <g opacity={on(s, 3)}>
        <path d={g.hips} fill="none" stroke={SNOW} strokeWidth={1.1} strokeLinecap="round" transform="translate(0 -0.7)" />
        <path d={g.ridgeSnow} fill={SNOW} />
      </g>
    </g>
  )
}

/*
 * Niōmon, o portão dos reis guardiões, lá embaixo na entrada (só a ponta do telhado de hinoki do andar de cima); o
 * shōrō, o campanário de telha; o Saimon, o portão oeste, de hinoki, com a empena sul de frente para quem olha e os
 * kaerumata pintados; o Kyōdō, o salão dos sutras, de telha; o Kaisandō (Tamura-dō), o salão do fundador, de hinoki; o
 * Asakura-dō, de madeira nua, logo atrás da ponta do Hondō; e o Todoroki-mon, o portão de madeira por onde se entra no
 * salão.
 */
const NIOMON = hallOf({ at: [14, 404], k: 6, turn: true, len: 5.2, dep: 3.4, wall: 9, over: 2.2, rise: 3.6, hip: 1.7, lift: 0.9, tile: false, paint: true, bays: 3, ends: 3, gate: true, seed: 211 })
const SHORO = hallOf({ at: [92, 362], k: 6, len: 2.3, dep: 1.9, wall: 4.6, over: 1.4, rise: 2, hip: 0, lift: 0.5, tile: true, paint: true, bays: 1, ends: 1, gate: true, seed: 223 })
const SAIMON = hallOf({ at: [150, 370], k: 6, turn: true, len: 4.2, dep: 2.8, wall: 5.2, over: 1.8, rise: 3, hip: 0, lift: 0.7, tile: false, paint: true, bays: 3, ends: 3, gate: true, seed: 229 })
const KYODO = hallOf({ at: [304, 374], k: 5.6, len: 5, dep: 4, wall: 4.6, over: 1.9, rise: 3.6, hip: 1.8, lift: 0.8, tile: true, paint: true, bays: 5, ends: 3, porch: 2.2, seed: 233 })
const KAISANDO = hallOf({ at: [352, 380], k: 6, len: 3.6, dep: 3.6, wall: 4.2, over: 1.7, rise: 3.2, hip: 1.5, lift: 0.7, tile: false, paint: true, bays: 3, ends: 3, porch: 1.8, seed: 239 })
const ASAKURA = hallOf({ at: [406, 374], k: 6.6, len: 4.5, dep: 3.2, wall: 4.4, over: 1.8, rise: 3.3, hip: 1.6, lift: 0.7, tile: false, paint: false, bays: 5, ends: 3, seed: 241 })
const TODOROKI = hallOf({ at: [388, 398], k: 7, len: 3.6, dep: 2, wall: 4.6, over: 1.5, rise: 2.4, hip: 0, lift: 0.5, tile: true, paint: false, bays: 3, ends: 2, gate: true, seed: 251 })

/*
 * A mata. Cada árvore é uma copa de raio r centrada em at: os cedros (sugi) são flechas escuras; os pinheiros-vermelhos
 * (akamatsu), almofadas de agulhas no alto do tronco nu e avermelhado; as canforeiras (kusunoki) e os carvalhos perenes
 * (kashi), copas redondas e cheias; as cerejeiras e os bordos (em três tons no outono: vermelho, laranja e ouro) perdem
 * a folha no inverno e mostram a galharia.
 */
const LEAF = {
  sugi: PALETTE.cedar,
  pine: PALETTE.pine,
  camphor: ['#B6C860', '#4E8238', '#5C7E3C', '#4E6C3C'],
  oak: PALETTE.broadleaf,
  sakura: PALETTE.sakura,
  maple: PALETTE.maple,
  ember: PALETTE.mapleLight,
  gold: PALETTE.mapleGold,
}
type Species = keyof typeof LEAF
const SPECIES = Object.keys(LEAF) as Species[]
const BARE: Species[] = ['sakura', 'maple', 'ember', 'gold']
type Tree = { at: Pt; r: number; sp: Species; seed: number }
// Sombra entre as copas, casca do pinheiro-vermelho, raminhos nus e os salpicos de flor e de folha de cada estação.
const UNDER = [0.34, 0.44, 0.38, 0.2]
const PINE_BARK = ['#9A5E46', '#8E543C', '#A45E3A', '#8A5E50']
const TWIG = ['#5E4A44', '#4C3E36', '#4E382C', '#4E4446']
const BLOSSOM = ['#FFFFFF', '#7CAE54', '#F2A640', '#000000']
const SPARK = ['#E6F4A8', '#8CC060', '#FFD45C', '#000000']
const GLINT = [0.22, 0.2, 0.3, 0.12]
// Quanto a luz clareia o alto das copas: pouco no verão, para o verde ficar fundo.
const LIT = [0.42, 0.2, 0.3, 0.4]
// Chão da mata visto entre os troncos: terra e musgo, folhas secas no outono, neve no inverno.
const GROUND = ['#34482E', '#203A26', '#4A3622', '#C2CCDA']

/*
 * Espécie de cada árvore: os cedros em talhões estreitos, os pinheiros na crista, e o resto em manchas pelo ruído, umas
 * de cerejeira, outras de bordo, com as perenes de permeio. a escolhe dentro da mancha, b decide os cedros e pinheiros.
 */
const speciesAt = (x: number, y: number, a: number, b: number, crest: boolean): Species => {
  if (smooth2(x / 44, y / 60, 9) > 0.64 && b < 0.7 && Math.abs(x - PAGODA.x) > 56) return 'sugi'
  if (crest && b > 0.84 && Math.abs(x - PAGODA.x) > 56) return 'pine'
  const patch = smooth2(x / 70, y / 46, 3)
  if (patch > 0.57) return pick<Species>(['sakura', 'sakura', 'sakura', 'maple', 'camphor', 'oak', 'sakura'], a)
  if (patch < 0.43) return pick<Species>(['maple', 'ember', 'gold', 'maple', 'ember', 'oak', 'sakura'], a)
  return pick<Species>(['oak', 'camphor', 'sakura', 'maple', 'oak', 'gold', 'pine'], a)
}

// Almofadas do pinheiro-vermelho: cinco, desencontradas, no alto; k encolhe (a luz e a neve só no topo de cada uma).
const pinePads = ({ at: [x, y], r, seed }: Tree, k: number) => each(5, (i) =>
  pad([x + (i - 2) * r * 0.42 + (noise(seed + i) - 0.5) * r * 0.3, y - r * ((i % 2) * 0.45 + noise(seed + i * 3) * 0.25) - (1 - k) * r * 0.3], r * 0.6 * k, r * 0.34 * k, seed + i))
const crown = (t: Tree) => {
  const { at: [x, y], r, sp, seed } = t
  if (sp === 'sugi') return conifer([x, y + r * 1.4], r * 3.4, r * 1.5, seed, 8)
  return sp === 'pine' ? pinePads(t, 1) : cloud([x, y], r, r * 0.75, seed, 6)
}
// Luz no alto e à esquerda de cada copa (o sol vem do sul, de trás e da esquerda de quem olha).
const crownLight = (t: Tree) => {
  const { at: [x, y], r, sp, seed } = t
  if (sp === 'sugi') return conifer([x - r * 0.2, y + r * 1.2], r * 3.05, r * 0.7, seed + 3, 8)
  if (sp === 'pine') return pinePads(t, 0.6)
  return each(3, (i) => blob([x - r * (0.5 - noise(seed + i * 5) * 0.8), y - r * (0.15 + noise(seed + i * 7) * 0.4)], r * (0.32 + noise(seed + i) * 0.16), r * (0.2 + noise(seed + i * 3) * 0.1), seed + i * 9, 0.4))
}
// Sombra própria, embaixo e à direita.
const crownDark = ({ at: [x, y], r, sp, seed }: Tree) => {
  if (sp === 'sugi') return conifer([x + r * 0.3, y + r * 1.4], r * 2.9, r * 0.6, seed + 5, 8)
  return sp === 'pine' ? '' : each(2, (i) => blob([x + r * (0.15 + noise(seed + i * 11) * 0.45), y + r * (0.2 + noise(seed + i * 13) * 0.25)], r * 0.4, r * 0.26, seed + i * 17, 0.4))
}
const isRound = ({ sp }: Tree) => sp !== 'sugi' && sp !== 'pine'
const crownGlint = ({ at: [x, y], r, seed }: Tree) => each(3, (i) => oval([x - r * (0.55 - noise(seed + i * 19) * 0.6), y - r * (0.4 + noise(seed + i * 23) * 0.25)], r * 0.15, r * 0.09))
// Tufos de folhagem: arquinhos que quebram a copa em maços.
const crownTufts = ({ at: [x, y], r, seed }: Tree) => each(7, (i) => {
  const w = r * (0.14 + noise(seed + i * 29) * 0.12)
  return `M${num(x + (noise(seed + i * 31) - 0.5) * 1.5 * r - w)} ${num(y + (noise(seed + i * 37) - 0.4) * r)}q${num(w)} ${num(-w * 0.9)} ${num(2 * w)} 0`
})
// Salpicos soltos na copa e em volta dela: flores, folhas novas, folhas que viraram antes das outras.
const crownSpecks = ({ at: [x, y], r, seed }: Tree) => each(12, (i) => dot([x + (noise(seed + i * 41) - 0.5) * 2.1 * r, y + (noise(seed + i * 43) - 0.55) * 1.5 * r]))
const trunkOf = ({ at: [x, y], r, seed }: Tree, top: number) =>
  limb([[x, y + r * 1.9], [x + (noise(seed + 7) - 0.5) * r * 0.5, y + r * 1.2], [x - (noise(seed + 8) - 0.5) * r * 0.5, y + r * 0.6], [x, y + r * top]], r * 0.11, r * 0.05)
// Galharia das árvores de folha caduca: o tronco, sete galhos em leque e dois raminhos em cada um.
const boughs = ({ at: [x, y], r, seed }: Tree) => `M${num(x)} ${num(y + r * 1.6)}L${num(x)} ${num(y + r * 0.6)}` + each(7, (i) => {
  const a = ((-90 + (i - 3) * 27 + (noise(seed + i * 47) - 0.5) * 16) * Math.PI) / 180
  const [tx, ty] = [x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.78]
  const [mx, my] = [x + Math.cos(a) * r * 0.35, y + r * 0.15 + Math.sin(a) * r * 0.2]
  const twig = (da: number) => `M${num((mx + tx) / 2)} ${num((my + ty) / 2)}l${num(Math.cos(a + da) * r * 0.36)} ${num(Math.sin(a + da) * r * 0.36)}`
  return `M${num(x)} ${num(y + r * 0.6)}Q${num(mx)} ${num(my)} ${num(tx)} ${num(ty)}${twig(-0.7)}${twig(0.7)}`
})
// Neve pousada: nos degraus de ramos do cedro, no topo das almofadas do pinheiro, nos ombros das copas redondas.
const crownSnow = (t: Tree) => {
  const { at: [x, y], r, sp, seed } = t
  if (sp === 'sugi') return each(5, (i) => oval([x + (i % 2 ? 1 : -1) * r * 0.05 * (i + 1), y - r * 2 + (r * 3.4 * (i + 1)) / 6.5], r * 0.08 * (i + 1) + 0.5, 0.8))
  if (sp === 'pine') return pinePads(t, 0.5)
  return each(3, (i) => blob([x + (i - 1) * r * 0.52 + (noise(seed + i * 53) - 0.5) * r * 0.2, y - r * (0.42 + (i === 1 ? 0.2 : 0))], r * 0.36, r * 0.13, seed + i, 0.4))
}

function groveOf(trees: Tree[]) {
  const join = (fn: (t: Tree) => string, keep: (t: Tree) => boolean = () => true) => trees.filter(keep).map(fn).join('')
  const per = (fn: (t: Tree) => string) => Object.fromEntries(SPECIES.map((sp) => [sp, join(fn, (t) => t.sp === sp)])) as Record<Species, string>
  const bare = (t: Tree) => BARE.includes(t.sp)
  return {
    under: join(({ at: [x, y], r }) => oval([x + r * 0.1, y + r * 0.55], r * 1.1, r * 0.72)),
    trunks: join((t) => trunkOf(t, 0.2), (t) => isRound(t) && noise(t.seed + 9) < 0.4),
    pineTrunks: join((t) => trunkOf(t, -0.5), (t) => t.sp === 'pine'),
    body: per(crown),
    light: per(crownLight),
    dark: join(crownDark, (t) => !bare(t)),
    darkBare: join(crownDark, bare),
    glint: join(crownGlint, isRound),
    tufts: join(crownTufts, isRound),
    blossom: join(crownSpecks, (t) => t.sp === 'sakura'),
    sparks: join(crownSpecks, (t) => bare(t) && t.sp !== 'sakura'),
    boughs: join(boughs, bare),
    snow: join(crownSnow, (t) => !bare(t)),
  }
}
type Grove = ReturnType<typeof groveOf>

/*
 * Fileiras da mata principal, de cima (a crista, mais longe) para baixo (o vale, mais perto e maior): as copas da
 * primeira fileira encostam o topo em PRECINCT_LINE e cada fileira desce ~11 px. Pintadas em faixas de duas fileiras,
 * para a ordem entre espécies só se perder dentro de uma faixa. O que a mata do lado de cá do vale (SlopeFront) cobre
 * de qualquer jeito não é gerado.
 */
const ROWS = Array.from({ length: 20 }, (_, j) => {
  const out: Tree[] = []
  for (let x = -12 + noise(j * 17) * 9, i = 0; x < 536; i++) {
    const seed = j * 211 + i * 13
    const r = (10 + j * 0.65) * (0.8 + noise(seed) * 0.5)
    const y = lineAt(PRECINCT_LINE, x) + r * 0.9 + j * 12.5 + (noise(seed + 1) - 0.5) * 7 + (smooth(x / 40, 5) - 0.5) * (j ? 9 : 4)
    // Clareira na frente do caminho de meia encosta: as duas fileiras logo abaixo dele ficam ralas.
    const cleared = x > 16 && x < 372 && noise(seed + 5) < (j === 6 ? 0.7 : j === 7 ? 0.35 : 0)
    if (y - r < lineAt(VALLEY_LINE, x) + 16 && !cleared) out.push({ at: [x, y], r, sp: speciesAt(x, y, noise(seed + 2), noise(seed + 3), j < 2), seed })
    x += r * (1.25 + noise(seed + 4) * 0.5)
  }
  return out
})
const BANDS = Array.from({ length: 10 }, (_, b) => groveOf([...ROWS[2 * b], ...ROWS[2 * b + 1]]))
// Franja de trás: as copas da crista por trás dos prédios, menores e já tomadas pela bruma.
const BACK = groveOf(Array.from({ length: 62 }, (_, i): Tree => {
  const x = -8 + i * 8.8 + noise(i * 3.1 + 600) * 5
  const y = lineAt(PRECINCT_LINE, x) + 1 + noise(i * 5.3 + 600) * 9
  return { at: [x, y], r: 6 + noise(i * 7.7 + 600) * 3.5, sp: speciesAt(x, y - 40, noise(i * 1.7 + 600), noise(i * 2.3 + 600), true), seed: 600 + i * 13 }
}))
// Árvores entre os prédios: escondem o pé dos de trás e dão a distância entre eles e o pagode.
const mid = (list: [number, number, number, Species][], seed: number) => groveOf(list.map(([x, y, r, sp], i): Tree => ({ at: [x, y], r, sp, seed: seed + i * 13 })))
const MID_FAR = mid([
  [44, 346, 9, 'gold'], [62, 350, 10, 'camphor'], [78, 344, 8, 'sakura'], [118, 346, 9, 'oak'], [128, 352, 9, 'maple'], [178, 348, 9, 'sakura'],
  [192, 342, 8, 'oak'], [262, 344, 9, 'maple'], [278, 350, 10, 'sakura'], [292, 356, 9, 'ember'], [330, 356, 9, 'oak'], [366, 356, 9, 'sakura'],
], 700)
const MID_NEAR = mid([
  [170, 356, 10, 'maple'], [286, 354, 9, 'sakura'], [318, 362, 10, 'gold'], [336, 366, 9, 'sakura'], [372, 368, 10, 'maple'], [396, 372, 10, 'oak'],
], 800)

// depth: 0 na crista (longe, na bruma), 1 no vale (perto, mais escuro e saturado); negativo para o que fica atrás dela.
function GroveView({ g, s, depth }: { g: Grove; s: Season; depth: number }) {
  const air = (c: string) => mix(shade(c, 1 - 0.14 * Math.max(0, depth)), PALETTE.haze[s], 0.26 * (1 - depth))
  const thin = (sp: Species, a: number) => (s === 3 && BARE.includes(sp) ? a : 1)
  return (
    <g>
      <path d={g.under} fill={PALETTE.shadow[s]} opacity={UNDER[s]} />
      <path d={g.trunks} fill={air(PALETTE.bark[s])} />
      <path d={g.pineTrunks} fill={air(PINE_BARK[s])} />
      {SPECIES.map((sp) => <path key={sp} d={g.body[sp]} fill={air(LEAF[sp][s])} opacity={thin(sp, 0.34)} />)}
      <path d={g.dark} fill={PALETTE.shadow[s]} opacity={0.24} />
      <path d={g.darkBare} fill={PALETTE.shadow[s]} opacity={s === 3 ? 0.06 : 0.2} />
      {SPECIES.map((sp) => <path key={sp} d={g.light[sp]} fill={air(mix(LEAF[sp][s], PALETTE.light[s], LIT[s]))} opacity={thin(sp, 0.25) * 0.9} />)}
      <path d={g.glint} fill={PALETTE.light[s]} opacity={GLINT[s]} />
      <path d={g.tufts} fill="none" stroke={PALETTE.shadow[s]} strokeWidth={0.5} strokeLinecap="round" opacity={s === 3 ? 0.12 : 0.3} />
      <g fill="none" strokeLinecap="round">
        <path d={g.blossom} stroke={BLOSSOM[s]} strokeWidth={1.2} opacity={[0.85, 0.35, 0.7, 0][s]} />
        <path d={g.sparks} stroke={SPARK[s]} strokeWidth={1.1} opacity={[0.6, 0.3, 0.75, 0][s]} />
        <path d={g.boughs} stroke={air(TWIG[s])} strokeWidth={0.6} opacity={[0.16, 0, 0.2, 0.95][s]} />
        <path d={g.boughs} stroke={SNOW} strokeWidth={0.45} opacity={on(s, 3) * 0.9} transform="translate(-0.2 -0.6)" />
      </g>
      <path d={g.snow} fill={SNOW} opacity={on(s, 3) * 0.92} />
    </g>
  )
}

/*
 * Muro de arrimo de pedra bruta (ishigaki, nozura-zumi) ao longo da polilinha top, com h px de altura: fiadas de pedras
 * de larguras desiguais, o fio de luz no alto de cada uma e o musgo nas juntas.
 */
function ishigaki(top: Pt[], h: number, seed: number) {
  const [rows, len] = [Math.round(h / 3.3), span(top)]
  const [blocks, lights, moss]: string[][] = [[], [], []]
  for (let j = 0; j < rows; j++) {
    for (let d = -noise(seed + j) * 5, i = 0; d < len; i++) {
      const w = 4 + noise(seed + j * 31 + i) * 5
      const [[ax, ay], [bx, by]] = [along(top, d / len), along(top, (d + w) / len)]
      const [y0, y1] = [(j * h) / rows, ((j + 1) * h) / rows]
      blocks.push(shape([[ax + 0.3, ay + y0 + 0.3], [bx - 0.3, by + y0 + 0.3], [bx - 0.45, by + y1 - 0.2], [ax + 0.45, ay + y1 - 0.2]]))
      lights.push(line([[ax + 0.6, ay + y0 + 0.5], [bx - 0.6, by + y0 + 0.5]]))
      if (noise(seed + j * 17 + i * 3) < 0.28) moss.push(blob([(ax + bx) / 2, ay + y1 - 0.3], w * 0.36, 0.7, seed + i + j, 0.5))
      d += w
    }
  }
  return { back: band(top, 0, h), blocks: blocks.join(''), lights: lights.join(''), moss: moss.join(''), cap: line(top) }
}
// Guarda-corpo de vermelhão (tamagaki) ao longo de pts: pilaretes, dois corrimãos e, a cada quatro, um pilar com o giboshi.
const fenceOf = (pts: Pt[], h: number, step: number) => {
  const n = Math.round(span(pts) / step)
  const post = (i: number, up: number) => `M${pt(along(pts, i / n))}v${num(-up)}`
  return {
    posts: each(n + 1, (i) => post(i, h)),
    mains: each(Math.floor(n / 4) + 1, (i) => post(i * 4, h + 1.3)),
    knobs: each(Math.floor(n / 4) + 1, (i) => dot(add(along(pts, (i * 4) / n), [0, -h - 1.5]))),
    rails: line(down(pts, -h * 0.92)) + line(down(pts, -h * 0.45)),
    snow: snowBand(down(pts, -h), 0.3, 0.8, n),
  }
}
type Fence = ReturnType<typeof fenceOf>
/*
 * Lanterna de pedra (ishi-dōrō, do tipo kasuga) de altura h com o pé em (x, y): a base (kiso), o fuste (sao), a mesa
 * (chūdai), a caixa do fogo (hibukuro) com a janela, o chapéu (kasa) de pontas erguidas e a joia (hōju).
 */
const lanternOf = ([x, y]: Pt, h: number) => {
  const half: Pt[] = [[0.17, 0], [0.17, 0.07], [0.06, 0.1], [0.05, 0.46], [0.14, 0.5], [0.15, 0.56], [0.095, 0.57], [0.095, 0.74], [0.27, 0.78], [0.25, 0.8], [0.06, 0.89], [0.05, 0.94], [0, 1]]
  const q = (dx: number, f: number): Pt => [x + dx * h, y - f * h]
  return {
    stone: shape([...half.map(([dx, f]) => q(dx, f)), ...half.map(([dx, f]) => q(-dx, f)).reverse()]),
    shade: shape([q(0, 0), q(0.17, 0), ...half.slice(1).map(([dx, f]) => q(dx, f))]),
    window: shape([q(-0.045, 0.6), q(0.045, 0.6), q(0.045, 0.71), q(-0.045, 0.71)]),
    snow: shape([q(-0.27, 0.78), q(0.27, 0.78), q(0.07, 0.92), q(-0.07, 0.92)]) + oval(q(0, 0.52), 0.14 * h, 0.5),
  }
}
type Lantern = ReturnType<typeof lanternOf>

// Terraço do pagode e dos salões: três trechos do muro de arrimo que aparecem entre as copas, com o guarda-corpo em cima.
const lineBelow = (x0: number, x1: number, dy: number, wave = 0) =>
  samples(Math.round((x1 - x0) / 8)).map((t): Pt => [lerp(x0, x1, t), lineAt(PRECINCT_LINE, lerp(x0, x1, t)) + dy + wave * Math.sin(t * 7)])
const TERRACES = [[112, 206, 13, 14], [244, 302, 14, 15], [316, 374, 13, 13]].map(([x0, x1, dy, h], i) => {
  const top = lineBelow(x0, x1, dy)
  return { wall: ishigaki(top, h, 300 + i * 9), fence: fenceOf(top, 4.6, 3.4), snow: snowBand(top, 0.5, 1.1, 310 + i) }
})
/*
 * O caminho que desce da crista para o vale, a meia encosta: o chão de saibro, a mureta de pedra que o segura, o
 * guarda-corpo vermelho do lado do vale e, na ponta leste, a escada de pedra com o corrimão.
 */
const PATH = lineBelow(22, 322, 82, 3)
const [PATH_X, PATH_Y] = PATH[PATH.length - 1]
const WAY = {
  ground: band(PATH, 0, 3.4),
  wall: ishigaki(down(PATH, 3.4), 7, 330),
  fence: fenceOf(down(PATH, 1.2), 5, 3.6),
  treads: each(10, (i) => shape([[PATH_X + i * 4.2, PATH_Y + i * 3], [PATH_X + i * 4.2 + 5, PATH_Y + i * 3], [PATH_X + i * 4.2 + 5, PATH_Y + i * 3 + 9], [PATH_X + i * 4.2, PATH_Y + i * 3 + 9]])),
  risers: each(10, (i) => `M${num(PATH_X + i * 4.2)} ${num(PATH_Y + i * 3 + 0.3)}h5`),
  rail: fenceOf(Array.from({ length: 11 }, (_, i): Pt => [PATH_X + 2 + i * 4.2, PATH_Y + i * 3 + 1.5]), 5, 4.2),
}
const LANTERNS = [[136, 13, 12], [188, 13, 12], [262, 14, 12], [344, 13, 12], [58, 82, 14], [128, 82, 14], [212, 82, 14], [292, 82, 14]]
  .map(([x, dy, h]) => lanternOf([x, lineAt(PRECINCT_LINE, x) + dy], h))
// Copas na frente das pontas de cada trecho do muro, para ele sumir na mata em vez de acabar num corte.
const ENDS = groveOf([112, 206, 244, 302, 316, 374].flatMap((x, i) => [-5, 6].map((dx, k): Tree => ({
  at: [x + dx, lineAt(PRECINCT_LINE, x) + 23 + k * 5], r: 9 + noise(i * 3 + k + 860) * 3, sp: pick<Species>(['sakura', 'maple', 'oak', 'camphor', 'ember'], noise(i * 7 + k * 5 + 860)), seed: 860 + i * 26 + k * 13,
}))))

// Escada de pedra (ishidan) que desce do terraço do pagode, no vão entre dois trechos do muro, com os corrimãos.
const STEPS_Y = lineAt(PRECINCT_LINE, 225) + 12
const tread = (i: number): Pt[] => [[209, STEPS_Y + i * 1.9 - 2.5], [241, STEPS_Y + i * 1.9 + 2.5]]
const ISHIDAN = {
  slab: shape([...tread(0), ...tread(9).reverse()]),
  treads: each(9, (i) => line(tread(i + 0.5))),
  rails: [0, 1].map((e) => line([add(tread(0)[e], [0, -3.6]), add(tread(9)[e], [0, -3.6])]) + each(4, (i) => `M${pt(tread(i * 3)[e])}v-4.2`)).join(''),
}

/*
 * Casa de chá (chaya) à beira do caminho, como as que servem os peregrinos desde o período Edo: o alpendre de madeira
 * aberto para o vale, o noren índigo com o brasão, os bancos (shōgi) forrados de feltro vermelho e os guarda-sóis
 * vermelhos (nodate-gasa); e, ao longo do caminho, as bandeiras de oferenda (nobori).
 */
const CHAYA_AT: Pt = [176, lineAt(PRECINCT_LINE, 176) + 81]
const CHAYA = hallOf({ at: CHAYA_AT, k: 6, len: 3.2, dep: 1.6, wall: 2.6, over: 1, rise: 1.5, hip: 0, lift: 0.25, tile: true, paint: false, bays: 3, ends: 1, gate: true, seed: 263 })
const CHAYA_FRONT = face(southOf(proj(CHAYA_AT[0], CHAYA_AT[1])), 1.7)
const NOREN = {
  cloth: quad(CHAYA_FRONT, -3, 3, 1.7, 2.5),
  slits: each(5, (i) => vline(CHAYA_FRONT, -2 + i, 1.7, 2.3)),
  crest: each(6, (i) => dot(CHAYA_FRONT(-2.5 + i, 2.12))),
}
const parasolOf = ([x, y]: Pt, r: number) => ({
  pole: `M${num(x)} ${num(y)}v${num(-r * 1.9)}`,
  canopy: `M${num(x - r)} ${num(y - r * 1.35)}Q${num(x)} ${num(y - r * 2.5)} ${num(x + r)} ${num(y - r * 1.35)}${each(4, () => `q${num(-r / 4)} ${num(-r * 0.16)} ${num(-r / 2)} 0`)}Z`,
  ribs: each(5, (i) => `M${num(x)} ${num(y - r * 1.92)}L${num(x - r + (i * r) / 2)} ${num(y - r * 1.35)}`),
  snow: `M${num(x - r * 0.8)} ${num(y - r * 1.5)}Q${num(x)} ${num(y - r * 2.6)} ${num(x + r * 0.8)} ${num(y - r * 1.5)}Q${num(x)} ${num(y - r * 2)} ${num(x - r * 0.8)} ${num(y - r * 1.5)}Z`,
})
const PARASOLS = [[150, 80.5, 5], [203, 81, 5.5]].map(([x, dy, r]) => parasolOf([x, lineAt(PRECINCT_LINE, x) + dy], r))
const BENCHES = [143, 156, 196, 209].map((x) => {
  const y = lineAt(PRECINCT_LINE, x) + 82
  return { felt: `M${x} ${num(y)}h8l1 1.4h-8Z`, legs: `M${x + 1} ${num(y + 1.4)}v1.6M${x + 8} ${num(y + 1.4)}v1.6` }
})
const NOBORI = [40, 84, 106, 236, 262, 300].map((x, i) => {
  const y = lineAt(PRECINCT_LINE, x) + 81
  return { pole: `M${x} ${num(y)}v-17M${x} ${num(y - 16)}h3`, flag: `M${num(x + 0.4)} ${num(y - 15.6)}h2.6v${11 + (i % 2)}h-2.6Z`, marks: each(4, (k) => dot([x + 1.7, y - 13.5 + k * 2.2])) }
})
// Fila de Jizō de pedra com os babadores vermelhos (yodarekake), à beira do caminho.
const JIZO = Array.from({ length: 6 }, (_, i) => {
  const [x, y] = [247 + i * 4.4, lineAt(PRECINCT_LINE, 247 + i * 4.4) + 81.5]
  return { body: `M${num(x - 1.3)} ${num(y)}v-3.2q1.3 -1.6 2.6 0v3.2Z${oval([x, y - 5], 1.05, 1.1)}`, bib: `M${num(x - 1)} ${num(y - 3.7)}h2l-1 1.8Z`, snow: oval([x, y - 6], 1, 0.5) }
})

/*
 * Cerejeira-chorona (shidare-zakura): o tronco torto e os ramos finos que sobem, arqueiam e caem em cortina até perto do
 * chão, cobertos de flor na primavera.
 */
const weepingOf = ([x, y]: Pt, h: number, seed: number) => {
  const strands = Array.from({ length: 18 }, (_, i): Pt[] => {
    const [sx, sy0] = [x + (noise(seed + i) - 0.5) * h * 0.24, y - h * (0.72 + noise(seed + i * 3) * 0.2)]
    const dx = (i / 17 - 0.5) * h * 1.15 + (noise(seed + i * 5) - 0.5) * h * 0.12
    return [[sx, sy0], [sx + dx * 0.75, sy0 - h * 0.2], [sx + dx, y - h * (0.08 + noise(seed + i * 7) * 0.3)]]
  })
  const point = ([a, b, c]: Pt[], t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]]
  return {
    trunk: limb([[x, y], [x - h * 0.06, y - h * 0.3], [x + h * 0.07, y - h * 0.55], [x, y - h * 0.8]], h * 0.05, h * 0.02),
    strands: strands.map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join(''),
    buds: strands.map((q, i) => each(6, (k) => dot(add(point(q, 0.4 + k * 0.12), [(noise(seed + i * 11 + k) - 0.5) * 1.6, (noise(seed + i * 13 + k) - 0.5) * 1.2])))).join(''),
  }
}
type Weeping = ReturnType<typeof weepingOf>
const WEEPING = [[108, 12, 22, 870], [309, 15, 24, 880], [228, 81, 20, 890]].map(([x, dy, h, seed]) => weepingOf([x, lineAt(PRECINCT_LINE, x) + dy], h, seed))
const WEEP_WIDTH = [1.5, 1.3, 1.1, 0]

/*
 * Touceira de bambu (mōsō) no canto oeste, entre o terraço e o caminho: os colmos altos e pendidos com os nós, e os
 * leques de folhas no terço de cima.
 */
const BAMBOO = Array.from({ length: 24 }, (_, i) => {
  const x = 1 + i * 2.2 + noise(i * 3.3 + 900) * 2
  const base = lineAt(PRECINCT_LINE, x) + 70 + noise(i * 5.1 + 900) * 8
  const [h, lean] = [36 + noise(i * 7.7 + 900) * 14, (noise(i * 9.1 + 900) - 0.35) * 10]
  const up = (t: number): Pt => [x + lean * t * t, base - h * t]
  return {
    culm: line(samples(6).map(up)),
    nodes: each(7, (k) => `M${pt(add(up((k + 1) / 8), [-0.6, 0]))}h1.2`),
    leaves: each(18, (k) => {
      const dx = (noise(i * 37 + k) - 0.5) * 10
      return `M${pt(up(0.5 + noise(i * 31 + k) * 0.5))}q${num(dx * 0.5)} ${num(-0.6)} ${num(dx)} ${num(1 + noise(i * 41 + k) * 3.5)}`
    }),
  }
})
const BAMBOO_GREEN = ['#96BC5E', '#5E9640', '#8EA44C', '#7E9466']
// Bruma parada presa entre as faixas da mata: a faixa depois da qual entra, o centro (x, y abaixo da crista) e os raios.
const MIST = [[1, 90, 34, 120, 9], [1, 400, 40, 110, 8], [4, 220, 100, 160, 11], [4, 470, 112, 90, 9], [6, 120, 134, 130, 10], [7, 380, 162, 150, 12]]
const MIST_SHOWN = [0.5, 0.2, 0.4, 0.6]
// Sol nas paredes do pagode: forte na luz baixa do outono, quase nenhum sob o céu de neve.
const SUN = [0.16, 0.2, 0.3, 0.06]
// Pétalas (primavera) e folhas (outono) caídas no saibro do caminho.
const PATH_LITTER = each(60, (i) => dot(add(along(PATH, noise(i * 3 + 950)), [0, 0.5 + noise(i * 7 + 950) * 2.6])))

/*
 * Peregrinos parados ao longe (os que andam são do palco): o quimono ou o casaco em trapézio, a faixa (obi), a cabeça e
 * o cabelo preto; parte deles leva a sombrinha de papel (wagasa), aberta sob a neve e sob o sol do verão.
 */
const pilgrimOf = ([x, y]: Pt, seed: number) => {
  const [h, lean] = [8.5 + noise(seed) * 2, (noise(seed + 1) - 0.5) * 0.8]
  return {
    robe: `M${num(x - 1.5)} ${num(y)}L${num(x - 1.1 + lean)} ${num(y - h * 0.78)}h2.2L${num(x + 1.5)} ${num(y)}Z`,
    sash: `M${num(x - 1.25 + lean * 0.5)} ${num(y - h * 0.45)}h2.5`,
    head: oval([x + lean, y - h * 0.88], 1, 1.1),
    hair: `M${num(x + lean - 1)} ${num(y - h * 0.9)}a1 1.1 0 0 1 2 0Z`,
    shaft: noise(seed + 2) < 0.5 ? `M${num(x + lean + 1.2)} ${num(y - h * 0.5)}v${num(-h * 0.75)}` : '',
    umbrella: noise(seed + 2) < 0.5 ? `M${num(x + lean - 2.6)} ${num(y - h * 1.2)}q3.8 -3 7.6 0Z` : '',
  }
}
const crowd = (spots: number[][], seed: number) => spots.map(([x, dy], i) => pilgrimOf([x, lineAt(PRECINCT_LINE, x) + dy], seed + i * 7))
// No terraço, atrás do guarda-corpo e na escada; e no caminho, perto da casa de chá e dos Jizō.
const VISITORS = [
  crowd([[148, 12.5], [154, 12.8], [232, 24], [334, 12.8]], 960),
  crowd([[68, 83], [74, 83.4], [186, 84.5], [282, 84]], 1040),
]
const ROBES = ['#3E4A7A', '#B8425A', '#E8E0D0', '#5A7A5A']
const SKIN = '#E8C8A8'
const UMBRELLA = [0, 0.9, 0, 1]
type Pilgrim = ReturnType<typeof pilgrimOf>

function Visitors({ g, s }: { g: Pilgrim[]; s: Season }) {
  return (
    <g>
      {ROBES.map((c, k) => <path key={k} d={g.filter((_, i) => i % 4 === k).map((p) => p.robe).join('')} fill={mix(c, PALETTE.haze[s], 0.15)} />)}
      <path d={g.map((p) => p.sash).join('')} fill="none" stroke={ODO[s]} strokeWidth={0.7} />
      <path d={g.map((p) => p.head).join('')} fill={SKIN} />
      <path d={g.map((p) => p.hair).join('')} fill="#2A2422" />
      <g opacity={UMBRELLA[s]}>
        <path d={g.map((p) => p.shaft).join('')} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.3} />
        <path d={g.map((p) => p.umbrella).join('')} fill={s === 3 ? VERM[s] : GOFUN[s]} />
        <path d={g.map((p) => p.umbrella).join('')} fill={SNOW} opacity={on(s, 3) * 0.8} transform="translate(0 -0.5)" />
      </g>
    </g>
  )
}

/*
 * No terraço: o chōzuya, o alpendre da bacia de pedra onde se lavam as mãos, com as conchas de bambu (hishaku) na
 * borda; o par de komainu, os leões-cães de pedra, de guarda no alto da escada; e as azaleias (satsuki) aparadas em
 * almofadas ao pé do guarda-corpo e na beira do caminho, floridas na primavera.
 */
const CHOZU_AT: Pt = [288, lineAt(PRECINCT_LINE, 288) + 13.5]
const CHOZUYA = hallOf({ at: CHOZU_AT, k: 6, len: 1.6, dep: 1.1, wall: 2.3, over: 0.8, rise: 1.2, hip: 0, lift: 0.25, tile: false, paint: false, bays: 1, ends: 1, gate: true, seed: 271 })
const CHOZU_FRONT = face(southOf(proj(CHOZU_AT[0], CHOZU_AT[1])), 0.5)
const BASIN = {
  stone: quad(CHOZU_FRONT, -1, 1, 0, 0.8),
  water: hline(CHOZU_FRONT, -0.85, 0.85, 0.78),
  ladles: each(4, (i) => line([CHOZU_FRONT(-0.7 + i * 0.45, 0.85), CHOZU_FRONT(-0.5 + i * 0.45, 1.05)])),
}
const komainuOf = ([x, y]: Pt, e: number) => ({
  plinth: `M${num(x - 2)} ${num(y)}h4v-3.4h-4Z`,
  // Sentado, o peito para fora e a cabeça virada para a escada; a juba em caracóis e o rabo erguido.
  body: `M${num(x - 1.5 * e)} ${num(y - 3.4)}q${num(-0.3 * e)} -2.6 ${num(0.9 * e)} -3.4q${num(1.5 * e)} -0.2 ${num(1.6 * e)} 1.2l${num(0.5 * e)} 2.2Z` +
    oval([x + 0.9 * e, y - 7.3], 1.3, 1.2) + `M${num(x - 1.4 * e)} ${num(y - 4)}q${num(-1.4 * e)} -1.6 ${num(-0.4 * e)} -3.2`,
  mane: each(4, (i) => dot([x + (0.2 + i * 0.3) * e, y - 6.6 + i * 0.5])),
  snow: oval([x + 0.9 * e, y - 8.3], 1.1, 0.5) + `M${num(x - 2)} ${num(y - 3.4)}h4v-0.6h-4Z`,
})
const KOMAINU = [komainuOf([204, STEPS_Y - 1.5], 1), komainuOf([246, STEPS_Y + 4.5], -1)]
const AZALEAS = [[122, 12], [164, 12], [198, 12], [252, 13], [296, 14], [326, 13], [362, 13], [46, 83], [112, 83], [224, 84], [304, 84]].map(([x, dy], i) => {
  const [y, r] = [lineAt(PRECINCT_LINE, x) + dy, 3.4 + noise(i * 3 + 990) * 1.6]
  return {
    mound: blob([x, y - r * 0.4], r, r * 0.55, 990 + i, 0.25),
    light: blob([x - r * 0.25, y - r * 0.6], r * 0.6, r * 0.25, 995 + i, 0.3),
    flowers: each(9, (k) => dot([x + (noise(i * 17 + k + 990) - 0.5) * 1.7 * r, y - r * (0.15 + noise(i * 19 + k + 990) * 0.7)])),
    snow: blob([x, y - r * 0.72], r * 0.8, r * 0.26, 999 + i, 0.3),
  }
})
/*
 * Torre de pedra de treze andares (jūsanjū-sekitō) na ponta do caminho, antes da escada: a base, o corpo com o nicho e
 * os treze chapéus cada vez menores, de beiral erguido, com o remate em cima.
 */
const SEKITO_AT: Pt = [314, lineAt(PRECINCT_LINE, 314) + 82]
const SEKITO = {
  body: `M${SEKITO_AT[0] - 3} ${num(SEKITO_AT[1])}h6v-1.6h-1.2v-3.4h-3.6v3.4h-1.2Z` + each(13, (i) => {
    const [w, y] = [3.4 - i * 0.16, SEKITO_AT[1] - 5 - i * 1.5]
    return `M${num(SEKITO_AT[0] - w)} ${num(y - 0.2)}l0.4 0.5h${num(2 * w - 0.8)}l0.4 -0.5l${num(-w * 0.6)} -0.9h${num(-w * 0.8)}Z`
  }) + `M${num(SEKITO_AT[0] - 0.25)} ${num(SEKITO_AT[1] - 25)}h0.5v-3.6h-0.5Z`,
  niche: oval(add(SEKITO_AT, [0, -3.2]), 0.8, 1),
  snow: each(13, (i) => `M${num(SEKITO_AT[0] - 3 + i * 0.14)} ${num(SEKITO_AT[1] - 5.9 - i * 1.5)}h${num(6 - i * 0.28)}`),
}
const SATSUKI = ['#5E8C46', '#3E7236', '#5A6E38', '#4C6646']
// Gralhas pousadas no guarda-corpo e na cumeeira do Kyōdō: o corpo, a cabeça e o bico.
const CROWS = [[128, 7.4], [283, 8.2], [352, 7.6], [301, -21], [309, -22.4]].map(([x, dy], i) => {
  const [y, e] = [lineAt(PRECINCT_LINE, x) + dy, i % 2 ? 1 : -1]
  return `${oval([x, y], 1.5, 0.9)}${oval([x + 1.2 * e, y - 0.9], 0.7, 0.6)}M${num(x + 1.7 * e)} ${num(y - 0.9)}l${num(1 * e)} 0.3l${num(-1 * e)} 0.2ZM${num(x - 1.2 * e)} ${num(y)}l${num(-1.8 * e)} 0.9l${num(1.4 * e)} -0.2Z`
}).join('')
// Sombras de nuvem paradas sobre as copas (centro x, y abaixo da crista, raios), mais marcadas no sol forte do verão.
const CLOUD_SHADOWS = [[80, 60, 70, 16], [300, 96, 90, 20], [450, 70, 60, 16], [180, 130, 80, 14]]
const CLOUD_SHADOW_SHOWN = [0.07, 0.16, 0.1, 0]

function WeepingView({ g, s }: { g: Weeping; s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={g.trunk} fill={PALETTE.bark[s]} />
      <path d={g.strands} stroke={TWIG[s]} strokeWidth={0.4} />
      <path d={g.strands} stroke={PALETTE.sakura[s]} strokeWidth={WEEP_WIDTH[s]} opacity={0.75} />
      <path d={g.buds} stroke={s ? PALETTE.sakuraLight[s] : '#FFFFFF'} strokeWidth={1.1} opacity={on(s, 0, 1, 2) * 0.9} />
      <path d={g.strands} stroke={SNOW} strokeWidth={0.5} opacity={on(s, 3)} transform="translate(0 -0.5)" />
    </g>
  )
}

// Chão da mata por baixo de tudo, da crista até passar do limite de baixo da zona.
const FLOOR = `${line(lineBelow(-10, 530, 9))}L530 562L-10 562Z`

function Stonework({ wall, s }: { wall: ReturnType<typeof ishigaki>; s: Season }) {
  const stone = PALETTE.stone[s]
  return (
    <g>
      <path d={wall.back} fill={shade(PALETTE.stoneDark[s], 0.7)} />
      <path d={wall.blocks} fill={shade(stone, 0.9)} />
      <path d={wall.lights} fill="none" stroke={shade(stone, 1.22)} strokeWidth={0.4} />
      <path d={wall.moss} fill={s === 3 ? SNOW : PALETTE.moss[s]} opacity={0.7} />
      <path d={wall.cap} fill="none" stroke={shade(stone, 1.15)} strokeWidth={1.1} />
    </g>
  )
}

function FenceView({ g, s }: { g: Fence; s: Season }) {
  return (
    <g fill="none">
      <path d={g.posts} stroke={VERM[s]} strokeWidth={0.6} />
      <path d={g.rails} stroke={VERM_LIGHT[s]} strokeWidth={0.7} />
      <path d={g.mains} stroke={shade(VERM[s], 0.9)} strokeWidth={1.1} />
      <path d={g.knobs} stroke={shade(BRONZE[s], 0.8)} strokeWidth={1.4} strokeLinecap="round" />
      <path d={g.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

function LanternView({ g, s }: { g: Lantern; s: Season }) {
  return (
    <g>
      <path d={g.stone} fill={shade(PALETTE.stone[s], 1.08)} />
      <path d={g.shade} fill={PALETTE.stoneDark[s]} opacity={0.55} />
      <path d={g.window} fill={PALETTE.shadow[s]} opacity={0.8} />
      <path d={g.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

function Defs({ s }: { s: Season }) {
  const def = useDef()
  const vertical = (id: string, stops: [number, string, number?][]) => (
    <linearGradient key={id} id={def.id(id)} x1="0" y1="0" x2="0" y2="1">
      {stops.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
    </linearGradient>
  )
  // Cada material em duas versões: a face acesa (sul) e a da meia-sombra (leste).
  const pair = (id: string, top: string, low: string) => [
    vertical(`${id}-lit`, [[0, top], [0.55, mix(top, low, 0.6)], [1, low]]),
    vertical(`${id}-dim`, [[0, shade(top, DIM[s] * 0.9)], [1, shade(low, DIM[s] * 0.85)]]),
  ]
  const [shadow, stone] = [PALETTE.shadow[s], PALETTE.stone[s]]
  return (
    <defs>
      {pair('kz-precinct-tile', shade(TILE[s], 0.85), mix(TILE[s], TILE_LIGHT[s], 0.5))}
      {pair('kz-precinct-bark', shade(PALETTE.roof[s], 0.9), mix(PALETTE.roof[s], PALETTE.roofLight[s], 0.7))}
      {pair('kz-precinct-verm', shade(VERM_DARK[s], 1.15), mix(VERM[s], VERM_LIGHT[s], 0.5))}
      {pair('kz-precinct-wood', PALETTE.woodDark[s], mix(PALETTE.wood[s], PALETTE.woodLight[s], 0.5))}
      {vertical('kz-precinct-snow', [[0, SNOW], [0.65, SNOW], [1, SNOW_SHADE]])}
      {vertical('kz-precinct-eave', [[0, shadow, 0.62], [1, shadow, 0]])}
      {vertical('kz-precinct-stone', [[0, shade(stone, 1.05)], [1, shade(stone, 0.7)]])}
      {vertical('kz-precinct-floor', [[0, mix(GROUND[s], PALETTE.haze[s], 0.25)], [1, shade(GROUND[s], 0.8)]])}
      {vertical('kz-precinct-depth', [[0, shadow, 0], [0.5, shadow, 0.04], [1, shadow, 0.3]])}
      {vertical('kz-precinct-sun', [[0, PALETTE.light[s], 0], [1, PALETTE.light[s], SUN[s]]])}
      <radialGradient id={def.id('kz-precinct-mist')}>
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0.85} />
        <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={0.35} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kz-precinct-bronze')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={BRONZE_LIGHT[s]} />
        <stop offset=".4" stopColor={BRONZE[s]} />
        <stop offset="1" stopColor={shade(BRONZE[s], 0.6)} />
      </linearGradient>
    </defs>
  )
}

export function Precinct({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Defs s={s} />
      <path d={FLOOR} fill={def.url('kz-precinct-floor')} />
      <GroveView g={BACK} s={s} depth={-0.7} />
      {[NIOMON, SHORO, KYODO, ASAKURA].map((g, k) => <Hall key={k} g={g} s={s} />)}
      <GroveView g={MID_FAR} s={s} depth={-0.3} />
      <Hall g={SAIMON} s={s} />
      <Pagoda s={s} />
      <Hall g={KAISANDO} s={s} />
      <GroveView g={MID_NEAR} s={s} depth={-0.15} />
      <Hall g={TODOROKI} s={s} />
      {BANDS.map((g, b) => (
        <g key={b}>
          <GroveView g={g} s={s} depth={b / 9} />
          {/* Depois da primeira faixa, o muro do terraço; depois da quarta, o caminho a meia encosta. */}
          {b === 0 && (
            <g>
              <Hall g={CHOZUYA} s={s} />
              <path d={BASIN.stone} fill={def.url('kz-precinct-stone')} />
              <path d={BASIN.water} fill="none" stroke={PALETTE.water[s]} strokeWidth={0.7} />
              <path d={BASIN.ladles} fill="none" stroke={PALETTE.woodLight[s]} strokeWidth={0.35} />
              <Visitors g={VISITORS[0]} s={s} />
              <path d={AZALEAS.slice(0, 7).map((a) => a.mound).join('')} fill={SATSUKI[s]} />
              <path d={AZALEAS.slice(0, 7).map((a) => a.light).join('')} fill={shade(SATSUKI[s], 1.3)} />
              <path d={AZALEAS.slice(0, 7).map((a) => a.flowers).join('')} fill="none" stroke="#E8508A" strokeWidth={0.8} strokeLinecap="round" opacity={on(s, 0)} />
              <path d={AZALEAS.slice(0, 7).map((a) => a.snow).join('')} fill={SNOW} opacity={on(s, 3)} />
              {TERRACES.map((t, k) => (
                <g key={k}>
                  <Stonework wall={t.wall} s={s} />
                  <FenceView g={t.fence} s={s} />
                  <path d={t.snow} fill={SNOW} opacity={on(s, 3)} />
                </g>
              ))}
              <path d={ISHIDAN.slab} fill={def.url('kz-precinct-stone')} />
              <path d={ISHIDAN.treads} fill="none" stroke={s === 3 ? SNOW : shade(PALETTE.stone[s], 1.3)} strokeWidth={0.6} />
              <path d={ISHIDAN.rails} fill="none" stroke={VERM[s]} strokeWidth={0.7} />
              {KOMAINU.map((g, k) => (
                <g key={k}>
                  <path d={g.plinth} fill={def.url('kz-precinct-stone')} />
                  <path d={g.body} fill={shade(PALETTE.stone[s], 0.95)} stroke={PALETTE.stoneDark[s]} strokeWidth={0.3} />
                  <path d={g.mane} fill="none" stroke={shade(PALETTE.stone[s], 1.25)} strokeWidth={0.6} strokeLinecap="round" />
                  <path d={g.snow} fill={SNOW} opacity={on(s, 3)} />
                </g>
              ))}
              <path d={CROWS} fill="#26242A" />
              {LANTERNS.slice(0, 4).map((g, k) => <LanternView key={k} g={g} s={s} />)}
              {WEEPING.slice(0, 2).map((g, k) => <WeepingView key={k} g={g} s={s} />)}
              <GroveView g={ENDS} s={s} depth={0.1} />
            </g>
          )}
          {b === 2 && (
            <g>
              {/* Bambus: os colmos, os nós, as folhas em duas luzes e a neve que as verga. */}
              <g fill="none" strokeLinecap="round">
                <path d={BAMBOO.map((c) => c.culm).join('')} stroke={shade(BAMBOO_GREEN[s], 0.8)} strokeWidth={0.9} />
                <path d={BAMBOO.map((c) => c.nodes).join('')} stroke={shade(BAMBOO_GREEN[s], 1.3)} strokeWidth={0.35} />
                <path d={BAMBOO.filter((_, i) => i % 2).map((c) => c.leaves).join('')} stroke={shade(BAMBOO_GREEN[s], 0.82)} strokeWidth={1.1} />
                <path d={BAMBOO.filter((_, i) => i % 2 === 0).map((c) => c.leaves).join('')} stroke={BAMBOO_GREEN[s]} strokeWidth={1} />
                <path d={BAMBOO.filter((_, i) => i % 3 === 0).map((c) => c.leaves).join('')} stroke={SNOW} strokeWidth={0.8} opacity={on(s, 3)} transform="translate(0 -0.6)" />
              </g>
              <Hall g={CHAYA} s={s} />
              <path d={NOREN.cloth} fill={shade(GUNJO[s], 0.7)} />
              <path d={NOREN.slits} fill="none" stroke={shade(GUNJO[s], 0.4)} strokeWidth={0.3} />
              <path d={NOREN.crest} fill="none" stroke={GOFUN[s]} strokeWidth={0.7} strokeLinecap="round" />
              <path d={WAY.ground} fill={s === 3 ? SNOW : mix(PALETTE.stone[s], PALETTE.light[s], 0.45)} />
              <path d={PATH_LITTER} fill="none" stroke={LITTER[s]} strokeWidth={0.7} strokeLinecap="round" opacity={on(s, 0, 2) * 0.85} />
              {/* Bancos de feltro vermelho, guarda-sóis, a fila de Jizō e as bandeiras. */}
              <path d={BENCHES.map((c) => c.legs).join('')} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.5} />
              <path d={BENCHES.map((c) => c.felt).join('')} fill={VERM[s]} />
              <path d={JIZO.map((c) => c.body).join('')} fill={PALETTE.stone[s]} />
              <path d={JIZO.map((c) => c.bib).join('')} fill={VERM_LIGHT[s]} />
              <path d={JIZO.map((c) => c.snow).join('')} fill={SNOW} opacity={on(s, 3)} />
              <path d={NOBORI.map((c) => c.pole).join('')} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.4} />
              {[GOFUN[s], VERM[s], GUNJO[s]].map((c, k) => <path key={k} d={NOBORI.filter((_, i) => i % 3 === k).map((n) => n.flag).join('')} fill={c} />)}
              <path d={NOBORI.map((c) => c.marks).join('')} fill="none" stroke={PALETTE.shadow[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
              {PARASOLS.map((p, k) => (
                <g key={k}>
                  <path d={p.pole} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.5} />
                  <path d={p.canopy} fill={VERM_LIGHT[s]} />
                  <path d={p.ribs} fill="none" stroke={VERM_DARK[s]} strokeWidth={0.3} />
                  <path d={p.snow} fill={SNOW} opacity={on(s, 3)} />
                </g>
              ))}
              <WeepingView g={WEEPING[2]} s={s} />
              <path d={AZALEAS.slice(7).map((a) => a.mound).join('')} fill={SATSUKI[s]} />
              <path d={AZALEAS.slice(7).map((a) => a.light).join('')} fill={shade(SATSUKI[s], 1.3)} />
              <path d={AZALEAS.slice(7).map((a) => a.flowers).join('')} fill="none" stroke="#E8508A" strokeWidth={0.8} strokeLinecap="round" opacity={on(s, 0)} />
              <path d={AZALEAS.slice(7).map((a) => a.snow).join('')} fill={SNOW} opacity={on(s, 3)} />
              <Visitors g={VISITORS[1]} s={s} />
              <path d={SEKITO.body} fill={def.url('kz-precinct-stone')} stroke={PALETTE.stoneDark[s]} strokeWidth={0.2} />
              <path d={SEKITO.niche} fill={PALETTE.stoneDark[s]} />
              <path d={SEKITO.snow} fill="none" stroke={SNOW} strokeWidth={0.6} strokeLinecap="round" opacity={on(s, 3)} />
              <path d={WAY.treads} fill={shade(PALETTE.stone[s], 0.95)} />
              <path d={WAY.risers} fill="none" stroke={s === 3 ? SNOW : shade(PALETTE.stone[s], 1.3)} strokeWidth={0.6} />
              <Stonework wall={WAY.wall} s={s} />
              {LANTERNS.slice(4).map((g, k) => <LanternView key={k} g={g} s={s} />)}
              <FenceView g={WAY.fence} s={s} />
              <FenceView g={WAY.rail} s={s} />
            </g>
          )}
          {MIST.filter(([after]) => after === b).map(([, x, dy, rx, ry], k) => (
            <ellipse key={k} cx={x} cy={lineAt(PRECINCT_LINE, x) + dy} rx={rx} ry={ry} fill={def.url('kz-precinct-mist')} opacity={MIST_SHOWN[s]} />
          ))}
        </g>
      ))}
      {CLOUD_SHADOWS.map(([x, dy, rx, ry], k) => <ellipse key={k} cx={x} cy={lineAt(PRECINCT_LINE, x) + dy} rx={rx} ry={ry} fill={PALETTE.shadow[s]} opacity={CLOUD_SHADOW_SHOWN[s]} />)}
      <path d={FLOOR} fill={def.url('kz-precinct-depth')} />
    </g>
  )
}
