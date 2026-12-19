import { add, at, blob, dist, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { PALETTE, SNOW, SNOW_SHADE, W, on, type Season } from './layout'
import { conifer, limb, pad, pine, type Pad } from './trees'

/**
 * Fundo do Kinkaku-ji, atrás do pavilhão: as serras de Kitayama ao longe, em camadas cada vez mais claras e azuladas, com
 * a névoa da estação (kasumi); o monte Kinugasa, o "chapéu de seda", morro baixo e redondo coberto de mata mista; a mata
 * do morro atrás do pavilhão, com os pinheiros-vermelhos e os cedros altos que dão o verde-escuro contra o ouro; e a
 * margem norte do lago, com as pedras de contenção, o musgo, os arbustos podados e as samambaias.
 *
 * Tudo aqui fica dentro do grupo que o lago espelha: nada anima. Cada estação troca as cores e acende por opacidade as
 * camadas só dela: as cerejeiras floridas e a névoa rosada da primavera, o verde fundo do verão, os bordos e o ginkgo do
 * outono, os galhos nus e a neve do inverno. A luz vem do sul, das costas de quem olha: acende o alto e a frente das
 * copas, e as dobras do morro ficam na sombra.
 */

// Mistura duas cores #RRGGBB (t = 0 dá a, 1 dá b): a perspectiva aérea puxa cada plano para a cor da névoa.
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Ruído suave (interpolação cosseno entre os valores do noise a cada unidade): relevo contínuo, sem degraus.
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
// Oitavas somadas do ruído suave (cada uma com metade da amplitude e o dobro da frequência), normalizadas para 0..1.
const fbm = (x: number, seed: number, octaves = 4) =>
  Array.from({ length: octaves }, (_, k) => smooth(x * 2 ** k, seed + k * 97) / 2 ** k).reduce((a, b) => a + b) / (2 - 2 ** (1 - octaves))

// Elipse fechada só com dois arcos: a bolota das copas de longe, leve mesmo aos milhares.
const oval = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`
// Ponto (traço de comprimento quase nulo com ponta redonda): flores, folhas caídas, textura de musgo.
const dot = ([x, y]: Pt) => `M${num(x)} ${num(y)}h0.1`
// Folha lanceolada de a até a ponta b, com meia largura w: sasa, bambu, samambaia.
const leaf = (a: Pt, b: Pt, w: number) => {
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const len = dist(a, b)
  const [nx, ny] = [(-(b[1] - a[1]) / len) * w, ((b[0] - a[0]) / len) * w]
  return `M${pt(a)}Q${num(mx + nx)} ${num(my + ny)} ${pt(b)}Q${num(mx - nx)} ${num(my - ny)} ${pt(a)}Z`
}
// Folha de bordo: estrela de cinco pontas de raio r, girada rot graus.
const star = (c: Pt, r: number, rot: number) =>
  `M${Array.from({ length: 10 }, (_, k) => pt(add(c, polar(k % 2 ? r * 0.42 : r, rot - 90 + k * 36)))).join('L')}Z`
const pick = <T,>(list: T[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]

// Névoa de cada estação: kasumi rosada na primavera, azul no verão, dourada no outono, branca no inverno; e quanto ela pesa.
const HAZE = ['#F2DCE4', '#CCDEEE', '#F0D8AC', '#F0F2F6']
const HAZE_SHOWN = [0.8, 0.5, 0.65, 0.6]
/*
 * Perspectiva aérea: quanto mais longe, mais a cor de cada plano vai para a do ar entre ele e quem olha. O ar é a névoa
 * da estação puxada para o azul das serras: as copas de longe não só clareiam, perdem saturação e esfriam.
 */
const AIR = HAZE.map((h, s) => mix(h, PALETTE.far[s], 0.38))
// Serras de Kitayama, da mais longe à mais perto: cada uma mais escura, mais verde e menos tomada pela névoa.
const RANGE_COLOR = [
  ['#CDC6D8', '#A8BED6', '#C8BEC6', '#D4D9E0'],
  ['#ACB0C6', '#88A2BE', '#ACA4B0', '#B8C1CC'],
  ['#8A9AAC', '#68889C', '#90888E', '#9AA6B4'],
]

// Cor das copas por espécie. O sugi bronzeia no inverno; as folhosas nuas, de longe, viram o cinza-arroxeado dos raminhos.
const LEAF = {
  sugi: ['#2E4A34', '#244230', '#2C4230', '#40402E'],
  hinoki: ['#36523A', '#2C4C34', '#344C36', '#30463A'],
  pine: PALETTE.pine,
  shii: ['#52703C', '#3A5E30', '#445E36', '#3C5438'],
  oak: ['#B4C87A', '#4E7A38', '#BC8A3C', '#8C7E78'],
  maple: ['#A6CC58', '#4C8832', '#C8361E', '#887270'],
  sakura: ['#F2D4DC', '#4C7636', '#CC6A3C', '#8A7674'],
  // Cânfora (kusunoki), perene de folha nova amarelo-viva; keyaki, de copa em vassoura, ferrugem no outono.
  camphor: ['#C2CC5E', '#4E8036', '#5A7C3A', '#4C6A3A'],
  keyaki: ['#A4C46A', '#4A7A36', '#B4602E', '#8E7E76'],
}
type Species = keyof typeof LEAF
const SPECIES = Object.keys(LEAF) as Species[]
const BARE: Species[] = ['oak', 'maple', 'sakura', 'keyaki']
// Salpicos de outra cor nas folhosas: o verde-novo da primavera, o laranja do outono que mistura com o vermelho.
const FLECK = ['#D8EAA0', '#6A9A48', '#F2A634', '#A0928C']
const TWIG = '#5A4C48'

/*
 * Serras de Kitayama em três camadas (da mais longe à mais perto): base, amplitude e escala do relevo. Rumo ao norte, à
 * direita, sobem um pouco. Delas saem os cumes (de onde descem as cristas iluminadas) e os colos (de onde descem as
 * ravinas na sombra).
 */
const RANGES = [[240, 42, 140, 11], [260, 38, 100, 23], [280, 34, 70, 37]].map(([y0, amp, scale, seed]) =>
  Array.from({ length: 218 }, (_, i): Pt => [-10 + i * 6, y0 - amp * fbm((-10 + i * 6) / scale, seed) - ((-10 + i * 6) / W) * 12]))
// Cada plano só desce até onde o da frente já o cobre: área pintada à toa pesa em todo quadro (e de novo no reflexo).
const RANGE_D = RANGES.map((r, k) => {
  const low = k < 2 ? Math.max(...RANGES[k + 1].map(([, y]) => y)) + 2 : 336
  return `M${r.map(pt).join('L')}L${W + 10} ${num(low)}L-10 ${num(low)}Z`
})
const RANGE_TOP = RANGES.map((r) => Math.min(...r.map(([, y]) => y)))
const extremes = (r: Pt[], sign: number) =>
  r.filter(([, y], i) => i > 4 && i < r.length - 5 && r.slice(i - 5, i + 6).every(([, v]) => sign * (y - v) <= 0))
const RANGE_PEAKS = RANGES.map((r) => extremes(r, 1))
const RANGE_SADDLES = RANGES.map((r) => extremes(r, -1))
const RANGE_SPURS = RANGE_PEAKS.map((peaks, k) => peaks.map(([x, y], i) => [-1, 1].map((side) => {
  const dx = side * (22 + noise(i * 7 + k * 50 + side) * 26) * (0.6 + k * 0.25)
  const dy = (18 + noise(i * 5 + k * 50 + side) * 16) * (0.6 + k * 0.25)
  return `M${num(x + dx * 0.05)} ${num(y + 1.5)}Q${num(x + dx * 0.6)} ${num(y + dy * 0.2)} ${num(x + dx)} ${num(y + dy)}`
}).join('')).join(''))
const RANGE_GULLIES = RANGE_SADDLES.map((saddles, k) => saddles.map(([x, y], i) => {
  const len = (14 + noise(i * 3 + k * 70) * 18) * (0.6 + k * 0.25)
  return `M${num(x)} ${num(y + 1.5)}q${num((noise(i + k * 70) - 0.5) * 6)} ${num(len * 0.5)} ${num((noise(i * 2 + k * 70) - 0.5) * 10)} ${num(len)}`
}).join(''))
// Altura da cumeada da serra r em x (interpolada entre os pontos a cada 6 px).
const ridgeAt = (r: Pt[], x: number) => {
  const j = Math.max(0, Math.min(r.length - 2, Math.floor((x + 10) / 6)))
  return r[j][1] + (r[j + 1][1] - r[j][1]) * ((x + 10) / 6 - j)
}
// Orla de árvores miúdas nas cumeadas das duas serras mais perto: de longe, a mata só arrepia a silhueta.
const RANGE_FUZZ = RANGES.map((r, k) => k === 0 ? '' : samples(Math.round((W + 20) / (4 - k))).map((u, i) => {
  const x = -10 + u * (W + 20)
  const y = ridgeAt(r, x) + 0.4
  const h = (0.5 + noise(i * 3.7 + k) * 1.2) * k
  return `M${num(x - h * 0.45)} ${num(y)}L${num(x)} ${num(y - h)}L${num(x + h * 0.45)} ${num(y)}Z`
}).join(''))
/*
 * Plantações de Kitayama-sugi nas encostas das serras mais perto: talhões de cedros plantados em fileiras, que de longe
 * viram manchas mais escuras riscadas de pé (de onde saem as toras polidas das casas de chá). Cada talhão: serra, x
 * inicial e final, e quanto desce da cumeada.
 */
const PLANTATIONS: [number, number, number, number][] = [
  [2, 600, 680, 24], [2, 868, 948, 20], [2, 1012, 1074, 26], [2, 1176, 1246, 22], [2, -10, 36, 18],
  [1, 700, 760, 14], [1, 930, 990, 12], [1, 1110, 1160, 14],
]
const PLANTATION_D = PLANTATIONS.map(([k, x0, x1, depth]) => {
  const top = (x: number) => ridgeAt(RANGES[k], x) + 3
  const edge = samples(12).map((u): Pt => [x0 + (x1 - x0) * u, top(x0 + (x1 - x0) * u)])
  const low = samples(12).map((u): Pt => [x1 - (x1 - x0) * u, top(x1 - (x1 - x0) * u) + depth * (0.6 + 0.4 * Math.sin(u * Math.PI))])
  return `M${[...edge, ...low].map(pt).join('L')}Z`
})
const PLANTATION_TICKS = PLANTATIONS.map(([k, x0, x1, depth], p) => Array.from({ length: Math.round((x1 - x0) / (4 - k)) }, (_, i) => {
  const x = x0 + (i + 0.5) * (4 - k)
  return Array.from({ length: Math.round(depth / 3) }, (_, j) => {
    const y = ridgeAt(RANGES[k], x) + 5 + j * 3 + noise(p * 97 + i * 7 + j) * 1.2
    return j * 3 < depth * (0.6 + 0.4 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI)) - 2 ? `M${num(x)} ${num(y)}v${-k * 0.8}` : ''
  }).join('')
}).join(''))
// Salpicos nas serras mais perto: as yamazakura brancas da primavera e as manchas quentes do outono.
const RANGE_DOTS = [1, 2].map((k) => Array.from({ length: 90 * k }, (_, i) => {
  const x = -10 + noise(i * 2.9 + k * 300) * (W + 20)
  return dot([x, ridgeAt(RANGES[k], x) + 4 + noise(i * 4.3 + k * 300) * 16 * k])
}).join(''))
// Sombras de nuvem paradas nas encostas (centro, raios), mais marcadas no sol forte do verão.
const CLOUD_SHADOWS: [number, number, number, number][] = [[720, 266, 70, 9], [1010, 262, 90, 10], [1210, 272, 60, 7], [40, 276, 50, 6]]
const CLOUD_SHADOW_SHOWN = [0.1, 0.18, 0.1, 0]
// Neve dos cumes no inverno: mais funda onde a serra é mais alta, com a borda de baixo recortada pelas ravinas.
const RANGE_SNOW = RANGES.map((r, k) => {
  const low = Math.max(...r.map(([, y]) => y))
  const edge = r.map(([x, y], i): Pt => [x, y + 1.5 + ((low - y) / (low - RANGE_TOP[k])) * (9 - k * 2) + (noise(i * 1.3 + k * 9) - 0.3) * 4])
  return `M${r.map(pt).join('L')}L${edge.reverse().map(pt).join('L')}Z`
})
const RANGE_SNOW_STREAKS = RANGE_PEAKS.map((peaks, k) => peaks.map(([x, y], i) => [-1, 0, 1].map((side) => {
  const len = 6 + noise(i * 11 + side + k * 30) * 10
  return `M${num(x + side * 5)} ${num(y + 4)}q${num(side * 2)} ${num(len * 0.5)} ${num(side * 4 + (noise(i + side) - 0.5) * 3)} ${num(len)}`
}).join('')).join(''))
/*
 * Atrás de todas, a serra de Tamba, a mais distante: só a silhueta quase da cor do céu, que espia por cima da primeira
 * camada de Kitayama nos colos. É o plano que dá a medida do resto.
 */
const TAMBA = Array.from({ length: 218 }, (_, i): Pt => {
  const x = -10 + i * 6
  return [x, 232 - 52 * fbm(x / 190, 5) + 6 * Math.sin(x / 260)]
})
const TAMBA_D = `M${TAMBA.map(pt).join('L')}L${W + 10} ${num(Math.max(...RANGES[0].map(([, y]) => y)) + 2)}L-10 ${num(Math.max(...RANGES[0].map(([, y]) => y)) + 2)}Z`
// Neve só nos picos mais altos da Tamba, como um traço mais claro.
const TAMBA_SNOW = TAMBA.map(([x, y], i) => y < 198 ? `${i && TAMBA[i - 1][1] < 198 ? 'L' : 'M'}${num(x)} ${num(y + 1.2)}` : '').join('')
/*
 * A luz do céu contorna a cumeada de cada serra: um fio claro logo abaixo da silhueta, mais forte nas de longe (o ar
 * espalha mais luz entre elas e quem olha) e cortado onde a serra desce num colo.
 */
const RANGE_CREST = RANGES.map((r) => r.map(([x, y], i) => `${i && noise(i * 1.9 + x) > 0.25 ? 'L' : 'M'}${num(x)} ${num(y + 0.9)}`).join(''))
// Faixas de névoa entre as serras (centro, raios e a camada que elas cobrem).
const KASUMI: [number, number, number, number, number][] = [
  [180, 244, 260, 9, 0], [760, 234, 320, 8, 0], [1130, 238, 240, 10, 0],
  [420, 262, 280, 10, 1], [980, 254, 300, 9, 1], [60, 268, 180, 8, 1],
  [1210, 272, 220, 8, 2], [660, 280, 360, 12, 2], [880, 286, 260, 7, 2],
]

/*
 * Monte Kinugasa: domo baixo e redondo (o "chapéu de seda" que o imperador Uda quis ver branco no verão), cume em
 * (300, 170), com as ombreiras ondulando de leve. Seis ravinas descem do alto: nelas crescem os cedros e se junta a
 * névoa; entre elas, as cristas pegam a luz.
 */
const kinuTop = (x: number) => {
  const u = (x - 300) / 270
  return 170 + 70 * u * u + 30 * u ** 4 + (fbm(x / 34, 5) - 0.5) * 6
}
const KINU_D = `M${Array.from({ length: 135 }, (_, i): Pt => [-10 + i * 5, kinuTop(-10 + i * 5)]).map(pt).join('L')}L660 372L-10 372Z`
const KINU_RAVINES: Pt[][] = [
  [[132, 212], [120, 236], [118, 276], [96, 334]],
  [[206, 186], [192, 218], [200, 266], [176, 342]],
  [[270, 178], [280, 214], [256, 270], [252, 346]],
  [[346, 180], [340, 216], [372, 256], [370, 342]],
  [[424, 196], [442, 226], [446, 272], [472, 332]],
  [[506, 226], [512, 246], [536, 284], [548, 332]],
]
const RAVINE_PTS = KINU_RAVINES.flatMap((c) => samples(16).map((t) => at(c, t)))
/*
 * Relevo do Kinugasa: o x de cada grota na altura y (a curva amostrada e interpolada; acima do começo dela, o x do
 * começo) e, entre duas grotas, o espigão. relief dá -1 no fundo da grota e 1 no fio do espigão, e some perto do cume
 * arredondado, onde as grotas ainda não cavaram.
 */
const GULLY_PTS = KINU_RAVINES.map((c) => samples(24).map((t) => at(c, t)))
const gullyX = (g: Pt[], y: number) => {
  const j = g.findIndex(([, gy]) => gy >= y)
  if (j <= 0) return j === 0 ? g[0][0] : g[g.length - 1][0]
  const [[x0, y0], [x1, y1]] = [g[j - 1], g[j]]
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
}
const GULLY_GAP = 76
const gullyT = (x: number, y: number) => {
  const xs = GULLY_PTS.map((g) => gullyX(g, y))
  const j = xs.findIndex((gx) => gx > x)
  return j === 0 ? (x - xs[0]) / GULLY_GAP : j < 0 ? (x - xs[xs.length - 1]) / GULLY_GAP : (x - xs[j - 1]) / (xs[j] - xs[j - 1])
}
const relief = (x: number, y: number) => -Math.cos(2 * Math.PI * gullyT(x, y)) * clamp((y - 184) / 40)
/*
 * Luz na encosta: da grota da esquerda até o espigão o chão sobe para a direita e olha para oeste, de onde vem o sol;
 * do espigão até a grota seguinte olha para leste, na meia-sombra. Somado a um pouco do fundo escuro das grotas.
 */
const exposure = (x: number, y: number) => (Math.sin(2 * Math.PI * gullyT(x, y)) * 0.7 - Math.cos(2 * Math.PI * gullyT(x, y)) * 0.3) * clamp((y - 184) / 40)
// Uma curva entre duas grotas (ou além da última), a fração k do caminho de a até b, ponto a ponto.
const between = (a: Pt[], b: Pt[], k: number) => a.map(([x, y], i): Pt => [x + (b[i][0] - x) * k, y + (b[i][1] - y) * k])
const shifted = (c: Pt[], dx: number) => c.map(([x, y]): Pt => [x + dx, y])
const SPUR_LINES = [shifted(KINU_RAVINES[0], -GULLY_GAP / 2), ...KINU_RAVINES.slice(1).map((r, i) => between(KINU_RAVINES[i], r, 0.5)), shifted(KINU_RAVINES[5], GULLY_GAP / 2)]
// O vinco de cada grota, estreito no alto e abrindo para baixo, em duas camadas para a borda sair macia.
const GULLY_SHADE = [[0.5, 2.6], [1.2, 6]].map(([r0, r1]) => KINU_RAVINES.map((c, i) => limb(c, r0, r1 * (0.8 + noise(i + 30) * 0.4))).join(''))

// tone: quanto a copa está voltada para o sol (-1 a 1) pelo relevo do chão, onde ele existe.
type Lump = { at: Pt; rx: number; ry: number; sp: Species; band: number; core: boolean; tone?: number }

// Espécie de cada copa do Kinugasa: cedros e hinoki nas ravinas, pinheiros-vermelhos na cumeada, manchas de folhosas
// (konara, bordos, yamazakura) e de perenes (shii) misturadas pelo ruído.
const kinuSpecies = (x: number, y: number, n: number): Species => {
  if (Math.min(...RAVINE_PTS.map((p) => dist(p, [x, y]))) < 11) return n < 0.65 ? 'sugi' : 'hinoki'
  if (y - kinuTop(x) < 10 && n < 0.6) return 'pine'
  const f = smooth2(x / 50, y / 34, 3)
  if (f > 0.6) return pick<Species>(['oak', 'oak', 'maple', 'maple', 'sakura', 'keyaki', 'shii'], n)
  if (f > 0.42) return pick<Species>(['shii', 'shii', 'shii', 'camphor', 'pine'], n)
  return pick<Species>(['hinoki', 'shii', 'shii', 'sugi'], n)
}

/*
 * Malha de copas de uma mata vista de longe: fileiras desencontradas de árvores, de cima para baixo (as de baixo, mais
 * perto, pintam por cima), só abaixo do perfil top. Cada folhosa é um cacho de três a cinco bolotas em volta do centro
 * (core); cedros e pinheiros, uma copa só. As fileiras vão em faixas de três, para que a ordem de pintura entre
 * espécies só se perca dentro de uma faixa.
 */
const lumpField = (rows: number, y0: number, dy: number, dx: number, size: number, top: (x: number) => number, species: (x: number, y: number, n: number) => Species, seed: number) => {
  const cols = Math.ceil((W + 20) / dx)
  return Array.from({ length: rows * cols }, (_, i) => i).flatMap((i): Lump[] => {
    const row = Math.floor(i / cols)
    const n = seed + i
    const x = -10 + (i % cols) * dx + ((row % 2) * dx) / 2 + (noise(n * 1.7) - 0.5) * dx * 0.6
    const y = y0 + row * dy + (noise(n * 2.3) - 0.5) * dy * 0.5
    const r = size * (0.7 + noise(n * 3.1) * 0.6) * (1 + row * 0.015)
    if (y < top(x) + r * 0.25) return []
    return cluster(x, y, r, species(x, y, noise(n * 4.9)), Math.floor(row / 3), n)
  })
}
// Uma árvore de longe: cedros e pinheiros numa copa só; folhosas num cacho de três a cinco bolotas.
const cluster = (x: number, y: number, r: number, sp: Species, band: number, n: number): Lump[] => {
  if (sp === 'sugi' || sp === 'hinoki' || sp === 'pine') return [{ at: [x, y], rx: r * 0.62, ry: r * 0.5, sp, band, core: true }]
  const k = 3 + Math.floor(noise(n * 5.7) * 3)
  return Array.from({ length: k }, (_, j): Lump => {
    const a = (j / k) * 2 * Math.PI + noise(n + j) * 0.9
    const d = j === 0 ? 0 : r * (0.38 + noise(n + j * 2) * 0.14)
    const rx = r * (j === 0 ? 0.62 : 0.44 + noise(n + j * 3) * 0.16)
    return { at: [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.62 - (j === 0 ? r * 0.12 : 0)], rx, ry: rx * 0.8, sp, band, core: j === 0 }
  })
}

// Copa de longe: flecha para os cedros (mais aguda no sugi), tufo achatado no alto do tronco para os pinheiros, bolota
// para as folhosas.
const crownOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (sp === 'sugi' || sp === 'hinoki') {
    const tip = sp === 'sugi' ? 2.3 : 1.7
    return `M${num(x - rx)} ${num(y)}Q${num(x - rx * 0.3)} ${num(y - ry)} ${num(x)} ${num(y - ry * tip)}Q${num(x + rx * 0.3)} ${num(y - ry)} ${num(x + rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.6)} ${num(x - rx)} ${num(y)}Z`
  }
  return sp === 'pine' ? oval([x, y - ry * 0.5], rx * 1.1, ry * 0.6) : oval([x, y], rx, ry)
}
// Luz do sul no alto e na frente da copa: a mesma forma, menor e mais alta.
const lightOf = (l: Lump) => crownOf({ ...l, at: [l.at[0] - l.rx * 0.08, l.at[1] - l.ry * 0.32], rx: l.rx * 0.56, ry: l.ry * 0.6 })
// Neve: chapéu na bolota, e nos cedros a divisa branca que desce da ponta pelas duas encostas.
const snowOf = (l: Lump) => {
  const { at: [x, y], rx, ry, sp } = l
  if (sp === 'sugi' || sp === 'hinoki') {
    return `M${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x - rx * 0.25)} ${num(y - ry * 1.05)} ${num(x)} ${num(y - ry * 1.7)}Q${num(x + rx * 0.25)} ${num(y - ry * 1.05)} ${num(x + rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x)} ${num(y - ry * 0.95)} ${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Z`
  }
  return oval([x, y - ry * (sp === 'pine' ? 0.95 : 0.62)], rx * (sp === 'pine' ? 0.8 : 0.4 + noise(x * 3.1 + y) * 0.3), ry * 0.3)
}
/*
 * Sombra própria da copa. A luz vem do alto e da esquerda, atrás de quem olha: o lado de baixo e o da direita de cada
 * copa ficam na meia-sombra. Na bolota é a lua crescente entre a borda (do alto da direita ao pé da esquerda, passando
 * por baixo) e uma curva que corta a copa na diagonal; no cedro, o flanco direito da flecha.
 */
const selfOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (sp === 'sugi' || sp === 'hinoki') {
    const tip = y - ry * (sp === 'sugi' ? 2.3 : 1.7)
    return `M${num(x)} ${num(tip)}Q${num(x + rx * 0.3)} ${num(y - ry)} ${num(x + rx)} ${num(y)}Q${num(x + rx * 0.3)} ${num(y + ry * 0.45)} ${num(x - rx * 0.2)} ${num(y + ry * 0.3)}Q${num(x + rx * 0.22)} ${num(y - ry * 0.5)} ${num(x)} ${num(tip)}Z`
  }
  const pine = sp === 'pine'
  const [cy, ax, ay] = pine ? [y - ry * 0.5, rx * 1.1, ry * 0.6] : [y, rx, ry]
  return `M${num(x + ax * 0.87)} ${num(cy - ay * 0.5)}A${num(ax)} ${num(ay)} 0 0 1 ${num(x - ax * 0.87)} ${num(cy + ay * 0.5)}Q${num(x + ax * 0.45)} ${num(cy + ay * 0.8)} ${num(x + ax * 0.87)} ${num(cy - ay * 0.5)}Z`
}
// Oco escuro onde a copa encosta na vizinha da direita, embaixo: o fundo da mata aparecendo entre as árvores.
const hollowOf = ({ at: [x, y], rx, ry }: Lump) => oval([x + rx * 0.86, y + ry * 0.52], rx * 0.3, ry * 0.22)
// Raminhos nus do inverno: leque de traços subindo da base da bolota.
const twigsOf = ({ at: [x, y], rx, ry }: Lump) =>
  [-0.5, -0.15, 0.2, 0.5].map((k) => `M${num(x)} ${num(y + ry * 0.4)}l${num(k * rx * 1.1)} ${num(-ry * (1.35 - Math.abs(k)))}`).join('')
const stemOf = ({ at: [x, y], ry }: Lump) => `M${num(x)} ${num(y - ry * 0.4)}v${num(ry * 1.4)}`
// Pontos espalhados dentro da bolota (k pontos, a partir da semente n).
const dotsIn = ({ at: [x, y], rx, ry }: Lump, n: number, k: number) =>
  Array.from({ length: k }, (_, j) => dot([x + (noise(n + j * 3.1) - 0.5) * rx * 1.4, y + (noise(n + j * 5.3) - 0.6) * ry * 1.2])).join('')

const fieldOf = (lumps: Lump[]) => {
  const each = (list: Lump[], draw: (l: Lump, k: number) => string) => list.map(draw).join('')
  const bands = Array.from({ length: Math.max(...lumps.map((l) => l.band)) + 1 }, (_, b) => lumps.filter((l) => l.band === b))
  const bare = lumps.filter((l) => BARE.includes(l.sp))
  return {
    bands: bands.map((list) => ({
      // Sombra embaixo de cada árvore, que separa uma copa da outra.
      shade: each(list.filter((l) => l.core), ({ at: [x, y], rx, ry, sp }) => oval([x, y + ry * (sp === 'pine' ? 0.1 : 0.7)], rx * (sp === 'pine' ? 1.1 : 1.55), ry * 1.05)),
      species: SPECIES.map((sp) => list.filter((l) => l.sp === sp)).map((group) => ({ body: each(group, crownOf), light: each(group, lightOf) })),
      self: each(list, selfOf),
      // Copas do lado do relevo que olha para o sol, e as da encosta na sombra e do fundo das grotas.
      lit: each(list.filter((l) => (l.tone ?? 0) > 0.3), lightOf),
      dim: each(list.filter((l) => (l.tone ?? 0) < -0.25), crownOf),
      hollows: each(list.filter((l, k) => l.core && l.sp !== 'sugi' && l.sp !== 'hinoki' && k % 2 === 0), hollowOf),
    })),
    stems: each(lumps.filter((l) => l.sp === 'pine'), stemOf),
    twigs: each(bare, twigsOf),
    flecks: each(bare, (l, k) => dotsIn(l, k * 17 + 3, 2)),
    bloom: each(lumps.filter((l) => l.sp === 'sakura'), (l, k) => dotsIn(l, k * 13 + 5, 5)),
    // Mitsuba-tsutsuji, a azaleia roxa que floresce no sub-bosque de pinheiros e shii dos morros de Quioto em abril.
    azalea: each(lumps.filter((l, k) => (l.sp === 'pine' || l.sp === 'shii') && noise(k * 3.3 + 2) < 0.22), (l, k) => dotsIn(l, k * 19 + 7, 2)),
    snow: each(lumps.filter((l, k) => noise(k * 7.7 + 9) < (BARE.includes(l.sp) ? 0.15 : 0.38)), snowOf),
  }
}
type FieldPaths = ReturnType<typeof fieldOf>

/*
 * Cumeada do Kinugasa: a própria mata recortando o céu, árvores de passo e porte desencontrados (pinheiros e shii no
 * alto seco, uma ou outra conífera espetando, folhosas em cacho), mais altas onde o perfil sobe numa corcova. Pintada
 * antes da encosta, que é mais perto e cobre o pé de cada uma.
 */
const KINU_RIDGE = fieldOf(Array.from({ length: 64 }, (_, i) => {
  const x = 22 + i * 9 + (noise(i * 2.9 + 960) - 0.5) * 8
  const r = (6 + noise(i * 3.7 + 961) ** 2 * 9) * (1 + 0.5 * smooth2(x / 60, 3.3, 2))
  const sp = pick<Species>(['pine', 'pine', 'shii', 'shii', 'camphor', 'oak', 'sugi', 'hinoki', 'maple', 'sakura'], noise(i * 5.1 + 962))
  return cluster(x, kinuTop(x) + r * (sp === 'sugi' || sp === 'hinoki' ? 0.45 : 0.25), r, sp, 0, i + 963)
}).flat())
/*
 * Encosta do Kinugasa em curvas de nível: cada fileira de copas fica a uma distância d abaixo da cumeada, acompanha a
 * curva do domo e se dobra com o relevo (desce no espigão, sobe na grota, como a curva de nível num mapa). O alto,
 * mais longe de quem olha, tem copas menores e mais juntas.
 */
const KINU_LUMPS: Lump[] = []
for (let d = 3, row = 0; d < 190; row++) {
  const size = 6.2 + d * 0.03
  const dx = size * 1.55
  for (let x = -10 + ((row % 2) * dx) / 2; x < 660; x += dx) {
    const n = 1000 + row * 97 + Math.round(x * 3)
    const u = x + (noise(n * 1.7) - 0.5) * dx * 0.5
    const y = kinuTop(u) + d + relief(u, kinuTop(u) + d) * d * 0.1 + (noise(n * 2.3) - 0.5) * size * 0.3
    const tone = exposure(u, y)
    if (y < 352) KINU_LUMPS.push(...cluster(u, y, size * (0.75 + noise(n * 3.1) * 0.5), kinuSpecies(u, y, noise(n * 4.9)), Math.floor(row / 3), n).map((l) => ({ ...l, tone })))
  }
  d += size * 0.62
}
const KINU = fieldOf(KINU_LUMPS)
/*
 * Fileiras de cedros e pinheiros no fio de dois espigões, que os marcam de cima a baixo e recortam o céu nos ombros do
 * morro: pequenas no alto e maiores embaixo.
 */
const KINU_SPUR_TREES = fieldOf([1, 4, 6].flatMap((k) => samples(22).flatMap((t, i) => {
  const [x, y] = at(SPUR_LINES[k], 0.02 + t * 0.9)
  const r = 4 + t * 5 + noise(i * 3.1 + k * 40) * 2
  return cluster(x + (noise(i * 2.3 + k * 40) - 0.5) * 4, y - r * 0.2, r, noise(i * 5.7 + k * 40) < 0.6 ? 'sugi' : 'pine', 0, i + k * 40 + 2000)
})))
/*
 * Faixas de kasumi que atravessam a encosta do Kinugasa em duas alturas, como nos biombos: a névoa segue a curva do
 * morro e se rompe em trechos. Cada faixa é um feixe de traços largos e fracos, um sobre o outro, para a borda sair
 * macia sem filtro. depth é quanto ela fica abaixo da cumeada.
 */
const KINU_KASUMI = [[46, 7, 0], [92, 11, 1]].map(([depth, width, k]) => {
  const runs = Array.from({ length: 135 }, (_, i) => -10 + i * 5).map((x): Pt | null =>
    smooth(x / 70, 1980 + k) > 0.42 ? [x, kinuTop(x) + depth + (smooth(x / 45, 1982 + k) - 0.5) * 8] : null)
  const line = runs.map((p, i) => p ? `${runs[i - 1] ? 'L' : 'M'}${pt(p)}` : '').join('')
  return { line, width }
})
// Kasumi da manhã na primavera e no outono; no verão o ar seco quase não deixa; no inverno, a do frio.
const KINU_KASUMI_SHOWN = [0.9, 0.35, 0.75, 0.6]
/*
 * O céu atrás contorna o alto das copas da cumeada: um fio de luz na borda de cima de cada uma, que destaca o morro do
 * céu e diz que há ar entre ele e quem olha.
 */
const KINU_RIM = Array.from({ length: 64 }, (_, i) => {
  const x = 22 + i * 9 + (noise(i * 2.9 + 960) - 0.5) * 8
  const r = (6 + noise(i * 3.7 + 961) ** 2 * 9) * (1 + 0.5 * smooth2(x / 60, 3.3, 2))
  const y = kinuTop(x) + r * 0.1
  return `M${num(x - r * 0.5)} ${num(y + r * 0.1)}Q${num(x)} ${num(y - r * 0.45)} ${num(x + r * 0.5)} ${num(y + r * 0.1)}`
}).join('')
// Sombras de nuvem paradas no Kinugasa (centro, raios): manchas mais escuras com a borda macia.
const KINU_CLOUD_SHADE: [number, number, number, number][] = [[150, 240, 70, 26], [420, 214, 60, 22]]
// Sombra entre as copas do Kinugasa (o que aparece nas frestas), mais fria no inverno.
const KINU_SHADOW = ['#3C5240', '#2A4430', '#463E30', '#585E5E']

/*
 * Mata vista de longe, puxada para a cor do ar conforme a distância: haze vai da primeira faixa (a de cima, mais longe)
 * à última. Junto com a cor cai o contraste: a luz, a sombra própria e os ocos se apagam nos planos de trás. Depois os
 * troncos dos pinheiros, os salpicos de outra cor, as flores das yamazakura, os raminhos nus e a neve.
 */
function Field({ s, field, haze: [far, near], shadow }: { s: Season; field: FieldPaths; haze: [number, number]; shadow: string }) {
  const haze = (far + near) / 2
  const tint = (c: string, k = haze) => mix(c, AIR[s], k)
  const last = Math.max(1, field.bands.length - 1)
  return (
    <g>
      <path d={field.stems} fill="none" stroke={tint(PALETTE.bark[s])} strokeWidth={0.8} />
      {field.bands.map((band, b) => {
        const h = far + (near - far) * (b / last)
        return (
          <g key={b}>
            <path d={band.shade} fill={tint(shadow, h)} opacity={0.8 * (1 - h * 0.5)} />
            {SPECIES.map((sp, k) => (
              <g key={sp}>
                <path d={band.species[k].body} fill={tint(LEAF[sp][s], h)} />
                <path d={band.species[k].light} fill={tint(mix(LEAF[sp][s], PALETTE.light[s], 0.32), h)} opacity={0.7 * (1 - h * 0.7)} />
              </g>
            ))}
            <path d={band.self} fill={tint(shadow, h)} opacity={0.42 * (1 - h)} />
            <path d={band.dim} fill={tint(shadow, h)} opacity={0.4 * (1 - h * 0.5)} />
            <path d={band.lit} fill={tint(PALETTE.light[s], h)} opacity={0.22 * (1 - h * 0.5)} />
            <path d={band.hollows} fill={tint(shade(shadow, 0.7), h)} opacity={0.6 * (1 - h)} />
          </g>
        )
      })}
      <path d={field.flecks} fill="none" stroke={tint(FLECK[s])} strokeWidth={1.8} strokeLinecap="round" opacity={0.85 - on(s, 3) * 0.85} />
      <path d={field.bloom} fill="none" stroke={tint('#FFF2F6', haze * 0.6)} strokeWidth={2} strokeLinecap="round" opacity={on(s, 0)} />
      <path d={field.azalea} fill="none" stroke={tint('#B47CC8', haze * 0.6)} strokeWidth={1.8} strokeLinecap="round" opacity={on(s, 0) * 0.85} />
      <path d={field.twigs} fill="none" stroke={tint(TWIG)} strokeWidth={0.45} opacity={on(s, 3) * 0.8} />
      <path d={field.snow} fill={tint(SNOW, haze * 0.5)} opacity={on(s, 3) * 0.8} />
    </g>
  )
}

// Serras de Kitayama: cada camada com o degradê que clareia para a névoa do vale, as cristas das encostas pegando a luz
// e as ravinas na sombra, a orla de árvores miúdas nas duas mais perto, a neve dos cumes e as faixas de névoa entre elas.
function FarRanges({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={TAMBA_D} fill={mix(RANGE_COLOR[0][s], PALETTE.skyLow[s], 0.55)} />
      <path d={TAMBA_SNOW} fill="none" stroke={mix(SNOW, PALETTE.skyLow[s], 0.3)} strokeWidth={1.2} strokeLinecap="round" opacity={on(s, 3) * 0.7} />
      {RANGES.map((_, k) => (
        <g key={k}>
          <path d={RANGE_D[k]} fill={def.url(`kk-hills-range${k}`)} />
          <path d={RANGE_CREST[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], PALETTE.skyLow[s], 0.7)} strokeWidth={1.2 - k * 0.25} opacity={0.5 - k * 0.12} />
          <path d={RANGE_FUZZ[k]} fill={RANGE_COLOR[k][s]} />
          <path d={RANGE_SPURS[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], PALETTE.light[s], 0.45)} strokeWidth={0.8 + k * 0.4} strokeLinecap="round" opacity={0.3} />
          <path d={RANGE_GULLIES[k]} fill="none" stroke={shade(RANGE_COLOR[k][s], 0.84)} strokeWidth={0.8 + k * 0.4} strokeLinecap="round" opacity={0.3} />
          {PLANTATIONS.map(([layer], p) => layer === k && (
            <g key={p}>
              <path d={PLANTATION_D[p]} fill={shade(RANGE_COLOR[k][s], 0.9)} opacity={0.5} />
              <path d={PLANTATION_TICKS[p]} fill="none" stroke={shade(RANGE_COLOR[k][s], 0.78)} strokeWidth={0.7} opacity={0.6} />
            </g>
          ))}
          {k > 0 && (
            <g fill="none" strokeLinecap="round">
              <path d={RANGE_DOTS[k - 1]} stroke={mix('#FFF0F4', RANGE_COLOR[k][s], 0.4)} strokeWidth={1.4} opacity={on(s, 0) * 0.7} />
              <path d={RANGE_DOTS[k - 1]} stroke={mix('#D8763A', RANGE_COLOR[k][s], 0.45)} strokeWidth={1.6 + k * 0.4} opacity={on(s, 2) * 0.7} />
            </g>
          )}
          <path d={RANGE_SNOW[k]} fill={mix(SNOW, RANGE_COLOR[k][s], k * 0.15)} opacity={on(s, 3) * (0.95 - k * 0.15)} />
          <path d={RANGE_SNOW_STREAKS[k]} fill="none" stroke={mix(SNOW, RANGE_COLOR[k][s], 0.2)} strokeWidth={1.2} strokeLinecap="round" opacity={on(s, 3) * (0.8 - k * 0.2)} />
          {k > 0 && <path d={RANGE_DOTS[k - 1]} fill="none" stroke={mix(SNOW, RANGE_COLOR[k][s], 0.25)} strokeWidth={1 + k * 0.5} strokeLinecap="round" opacity={on(s, 3) * 0.8} />}
          {k === 2 && CLOUD_SHADOWS.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="#1A2A3A" opacity={CLOUD_SHADOW_SHOWN[s]} />)}
          {KASUMI.filter(([, , , , layer]) => layer === k).map(([cx, cy, rx, ry]) => (
            <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-kasumi')} opacity={HAZE_SHOWN[s]} />
          ))}
        </g>
      ))}
    </g>
  )
}

// Monte Kinugasa: a sombra entre as copas, a mata mista em bolotas, a sombra nas ravinas e a luz nas cristas, o flanco
// oeste mais escuro, a névoa que sobe das dobras e, no inverno, o pó de neve que branqueia o alto.
function Kinugasa({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={KINU_D} fill={mix(KINU_SHADOW[s], AIR[s], 0.4)} />
      <Field s={s} field={KINU_RIDGE} haze={[0.44, 0.44]} shadow={shade(KINU_SHADOW[s], 0.7)} />
      <Field s={s} field={KINU} haze={[0.46, 0.36]} shadow={shade(KINU_SHADOW[s], 0.7)} />
      <g clipPath={def.url('kk-hills-kinu')}>
        {GULLY_SHADE.map((d, k) => <path key={k} d={d} fill={mix(KINU_SHADOW[s], '#101C18', 0.55)} opacity={0.14} />)}
      </g>
      <Field s={s} field={KINU_SPUR_TREES} haze={[0.42, 0.34]} shadow={shade(KINU_SHADOW[s], 0.7)} />
      <g clipPath={def.url('kk-hills-kinu')}>
        <rect x="-10" y="160" width="680" height="200" fill={def.url('kk-hills-kinu-flank')} />
        <rect x="-10" y="160" width="680" height="200" fill={def.url('kk-hills-kinu-dust')} opacity={on(s, 3)} />
        {KINU_CLOUD_SHADE.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-cloud-shade')} opacity={CLOUD_SHADOW_SHOWN[s] * 3} />)}
        <rect x="-10" y="160" width="680" height="200" fill={def.url('kk-hills-kinu-glow')} />
        <g fill="none" stroke={HAZE[s]} strokeLinecap="round" strokeLinejoin="round" opacity={KINU_KASUMI_SHOWN[s]}>
          {KINU_KASUMI.flatMap(({ line, width }, k) => [1, 0.7, 0.45, 0.25].map((w) => <path key={`${k}-${w}`} d={line} strokeWidth={width * w * 2} opacity={0.13} />))}
        </g>
      </g>
      <path d={KINU_RIM} fill="none" stroke={mix(PALETTE.skyLow[s], AIR[s], 0.3)} strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
    </g>
  )
}

// Bancos de névoa no pé do Kinugasa e no vale entre ele e a mata do templo (centro, raios).
const VALLEY_BANKS: [number, number, number, number][] = [
  [120, 326, 220, 12], [420, 314, 260, 10], [700, 300, 200, 7], [930, 302, 300, 9], [1190, 308, 180, 8],
]

// Névoa do vale: a faixa da cor da estação que apaga o pé do morro e os bancos mais densos.
function ValleyMist({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={HAZE_SHOWN[s]}>
      <rect x="-10" y="284" width={W + 20} height="90" fill={def.url('kk-hills-mist')} opacity={0.75} />
      {VALLEY_BANKS.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-kasumi')} />)}
    </g>
  )
}

/*
 * Mata do morro atrás do pavilhão e ao longo da margem norte: sobe à direita do Kinugasa (copas em y 266 a 290) e desce
 * baixa à esquerda, ao pé dele. Logo atrás do pavilhão só perenes escuras (cedros, hinoki, pinheiros, shii), para o ouro
 * se destacar; dos lados, as manchas de folhosas.
 */
const woodTop = (x: number) => 296 - 34 * fbm(x / 64, 41) + 44 * clamp((400 - x) / 110)
const woodSpecies = (x: number, y: number, n: number): Species => {
  if (x > 570 && x < 900) return pick<Species>(['sugi', 'hinoki', 'pine', 'shii', 'shii'], n)
  if (smooth2(x / 70, y / 40, 9) > 0.6) return pick<Species>(['maple', 'maple', 'oak', 'sakura', 'keyaki'], n)
  return pick<Species>(['sugi', 'hinoki', 'shii', 'shii', 'shii', 'camphor', 'pine'], n)
}
/*
 * A mata do morro em dois planos. O de trás sobe até a cumeada em copas miúdas e cerradas, já tingidas pelo ar; o da
 * frente, mais baixo (nearTop), tem copas grandes e contrastadas e esconde o pé do outro. No vão entre os dois a mata
 * de trás mostra o escuro de baixo das copas e os troncos finos, e a névoa rasteira deita nele.
 */
const nearTop = (x: number) => Math.max(woodTop(x) + 28, 324 + 20 * (fbm(x / 90, 43) - 0.5))
// A mata de trás só tem copas até um pouco acima do alto da da frente: a borda de baixo das bolotas recorta o vão.
const WOOD_FAR = fieldOf(lumpField(11, 258, 9, 17, 11.5, woodTop, woodSpecies, 5000).filter(({ at: [x, y], ry }) => y + ry * 0.5 < nearTop(x) - 5))
const WOOD_NEAR = fieldOf(lumpField(6, 318, 14, 26, 18, nearTop, woodSpecies, 5600))
// Árvores que passam da cumeada da mata de trás, de porte desencontrado: a silhueta deixa de ser uma régua.
const WOOD_RIDGE = fieldOf(Array.from({ length: 110 }, (_, i) => {
  const x = -6 + i * 11.8 + (noise(i * 2.3 + 1960) - 0.5) * 8
  const r = 5 + noise(i * 3.1 + 1961) ** 2 * 7
  const sp = woodSpecies(x, 280, noise(i * 4.3 + 1962))
  return cluster(x, woodTop(x) + r * (sp === 'sugi' || sp === 'hinoki' ? 0.45 : 0.3), r, sp, 0, i + 1963)
}).flat())
const WOOD_D = `M-10 412L${Array.from({ length: 131 }, (_, i): Pt => [-10 + i * 10, woodTop(-10 + i * 10) + 6]).map(pt).join('L')}L${W + 10} 412Z`
const WOOD_SHADOW = ['#2C4232', '#203A2A', '#34362A', '#3E4646']
const NEAR_LINE = Array.from({ length: 131 }, (_, i): Pt => [-10 + i * 10, nearTop(-10 + i * 10)])
// O vão: o escuro de baixo das copas de trás, que a borda delas recorta por cima e as copas da frente cobrem embaixo.
const WOOD_GAP = `M${NEAR_LINE.map(([x, y]) => pt([x, Math.max(y - 30, woodTop(x) + 10)])).join('L')}L${[...NEAR_LINE].reverse().map(([x, y]) => pt([x, y + 8])).join('L')}Z`
/*
 * Troncos finos da mata de trás no vão, mais finos e mais juntos que os do sub-bosque da frente, em grupos com
 * clareiras entre eles; o alto some atrás das copas de trás, pintadas depois.
 */
const WOOD_STAND = [0.5, 0.9].map((w) => Array.from({ length: 260 }, (_, i) => i).filter((i) => smooth(i / 9, 1975) > 0.32 && (noise(i * 5.1 + 1976) < 0.5) === (w < 0.7)).map((i) => {
  const x = -8 + i * 5 + (noise(i * 3.3 + 1972) - 0.5) * 6
  const top = Math.max(nearTop(x) - 22, woodTop(x) + 12) + noise(i * 2.7 + 1973) * 6
  return `M${num(x)} ${num(top)}l${num((noise(i + 1974) - 0.5) * 1.6)} ${num(nearTop(x) + 6 - top)}`
}).join(''))
// Névoa rasteira no vão: fios largos e fracos, um sobre o outro, que seguem o alto das copas da frente e engrossam
// embaixo, para a borda sair macia sem filtro de desfoque.
const GAP_MIST = [16, 12, 8, 5, 2].map((up) => NEAR_LINE.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y - up + (smooth(x / 40, 1977 + up) - 0.5) * 4)}`).join(''))
// Manhã de névoa na primavera e no outono, a do frio no inverno; no verão quase some.
const GAP_MIST_SHOWN = [0.8, 0.35, 0.7, 0.75]
/*
 * Sombras de nuvem paradas na mata de trás (centro e raios): o sol do verão deixa a encosta manchada de claro e escuro,
 * o que separa as copas umas das outras ainda de longe.
 */
const WOOD_CLOUD_SHADE: [number, number, number, number][] = [[960, 296, 90, 22], [1180, 292, 70, 18], [110, 352, 60, 14], [470, 328, 80, 16]]
// Na mata da frente, as manchas ficam mais baixas e menores, e alternam com as clareiras de sol entre elas.
const NEAR_CLOUD_SHADE: [number, number, number, number][] = [[1040, 352, 70, 16], [230, 370, 60, 12], [520, 362, 50, 12]]
const NEAR_SUN: [number, number, number, number][] = [[1150, 344, 60, 12], [380, 360, 50, 10], [940, 340, 40, 9]]

// Mata do morro: o fundo escuro, a cumeada, o plano de trás, o vão com os troncos e a névoa, e o plano da frente.
function BackWood({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={WOOD_D} fill={mix(WOOD_SHADOW[s], AIR[s], 0.22)} />
      <path d={WOOD_GAP} fill={mix(shade(WOOD_SHADOW[s], 0.7), AIR[s], 0.16)} />
      {WOOD_STAND.map((d, k) => <path key={k} d={d} fill="none" stroke={mix(PALETTE.bark[s], AIR[s], 0.3 - k * 0.1)} strokeWidth={0.5 + k * 0.4} opacity={0.8} />)}
      <Field s={s} field={WOOD_RIDGE} haze={[0.3, 0.3]} shadow={shade(WOOD_SHADOW[s], 0.75)} />
      <Field s={s} field={WOOD_FAR} haze={[0.3, 0.2]} shadow={shade(WOOD_SHADOW[s], 0.7)} />
      <g clipPath={def.url('kk-hills-wood')}>
        {WOOD_CLOUD_SHADE.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-cloud-shade')} opacity={CLOUD_SHADOW_SHOWN[s] * 2.4} />)}
      </g>
      <g fill="none" stroke={HAZE[s]} strokeLinecap="round" strokeLinejoin="round" opacity={GAP_MIST_SHOWN[s]}>
        {GAP_MIST.map((d, k) => <path key={k} d={d} strokeWidth={4 + k * 2.4} opacity={0.12} />)}
      </g>
      <Field s={s} field={WOOD_NEAR} haze={[0.12, 0.03]} shadow={shade(WOOD_SHADOW[s], 0.62)} />
      <g clipPath={def.url('kk-hills-wood')}>
        {NEAR_CLOUD_SHADE.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-cloud-shade')} opacity={CLOUD_SHADOW_SHOWN[s] * 2} />)}
        {NEAR_SUN.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-hills-sun')} opacity={SUN_FLECKS_SHOWN[s]} />)}
      </g>
    </g>
  )
}

/*
 * Sub-bosque na sombra, sob a borda das copas: o recorte de baixo das copas (bolsas que descem), o chão escuro e os
 * troncos; os da frente pegam a luz do sul.
 */
const FLOOR_D = `M-10 440V392${Array.from({ length: 65 }, (_, i) =>
  `Q${num(i * 20)} ${num(398 + noise(i * 2.7 + 77) * 9)} ${num(10 + i * 20)} ${num(384 + noise(i * 1.9 + 78) * 10)}`).join('')}L${W + 10} 440Z`
const FLOOR_TRUNKS = Array.from({ length: 90 }, (_, i) => {
  const x = -6 + noise(i * 3.1 + 80) * (W + 12)
  const lean = (noise(i * 2.3 + 81) - 0.5) * 4
  return { d: `M${num(x)} ${num(384 + noise(i + 82) * 10)}L${num(x + lean)} 426`, w: Math.round(1 + noise(i * 1.7 + 83) ** 2 * 3), lit: noise(i * 4.1 + 84) < 0.3 }
})
/*
 * Troncos de trás do sub-bosque, mais encosta acima: mais finos, mais juntos e tingidos pelo ar, com o pé escondido na
 * névoa rasteira que separa os dois planos de troncos.
 */
const FLOOR_BACK = [0, 1].map((k) => Array.from({ length: 140 }, (_, i) => i).filter((i) => noise(i * 6.7 + 1990) < 0.5 === (k === 0)).map((i) => {
  const x = -8 + i * 9.2 + (noise(i * 3.9 + 1991) - 0.5) * 7
  return `M${num(x)} ${num(384 + noise(i * 1.3 + 1992) * 8)}l${num((noise(i + 1993) - 0.5) * 2)} ${num(22 + noise(i * 2.1 + 1994) * 6)}`
}).join(''))
const FLOOR_MIST = [410, 407, 404, 401].map((y, k) => `M-10 ${y}${Array.from({ length: 33 }, (_, i) => `L${num(i * 40 + 10)} ${num(y + (smooth(i / 3, 1995 + k) - 0.5) * 5)}`).join('')}`)
const FLOOR_MIST_SHOWN = [0.7, 0.3, 0.6, 0.65]
// Troncos juntos por luz (na sombra ou pegando sol) e espessura, num traço só cada grupo.
const FLOOR_STROKES = [false, true].map((lit) => [1, 2, 3, 4].map((w) => FLOOR_TRUNKS.filter((t) => t.lit === lit && t.w === w).map((t) => t.d).join('')))
// O lado esquerdo dos troncos grossos pega a luz que entra pela borda da mata.
const FLOOR_TRUNK_LIGHT = FLOOR_TRUNKS.filter((t) => t.w > 1).map((t) => t.d.replace(/^M([\d.-]+)/, (_, x) => `M${num(Number(x) - t.w * 0.3)}`).replace(/L([\d.-]+)/, (_, x) => `L${num(Number(x) - t.w * 0.3)}`)).join('')
// Moitas baixas do sub-bosque (aokiba, sasa alta) que tapam o pé dos troncos.
const FLOOR_BRUSH = Array.from({ length: 80 }, (_, i) => oval([-10 + i * 16.3 + noise(i + 85) * 8, 414 + noise(i * 1.3 + 86) * 6], 7 + noise(i * 2.9 + 87) * 6, 4 + noise(i * 3.3 + 88) * 2.5)).join('')
// Bagas vermelhas da aucuba (aoki) nas moitas de sombra, do inverno ao começo da primavera.
// Flores de sombra do chão da mata: a shaga (íris franjada, branco-lilás) em abril e a tsuwabuki amarela em novembro.
const SHAGA = Array.from({ length: 50 }, (_, i) => dot([-10 + noise(i * 4.7 + 122) * (W + 20), 412 + noise(i * 3.1 + 123) * 8])).join('')
const TSUWABUKI = Array.from({ length: 40 }, (_, i) => dot([-10 + noise(i * 6.1 + 124) * (W + 20), 410 + noise(i * 2.3 + 125) * 9])).join('')
const AOKI_BERRIES = Array.from({ length: 60 }, (_, i) => dot([-10 + noise(i * 5.3 + 120) * (W + 20), 410 + noise(i * 2.9 + 121) * 7])).join('')
const FLOOR_BRUSH_LIGHT = ['#4E6E3A', '#3C6230', '#4C5A32', '#8A9496']
// Manchas de sol (komorebi) que passam pelas frestas da copa e caem no chão e nos troncos; somem no céu cinza do inverno.
const SUN_FLECKS = Array.from({ length: 70 }, (_, i) => dot([-10 + noise(i * 3.7 + 89) * (W + 20), 392 + noise(i * 2.1 + 90) * 30])).join('')
const SUN_FLECKS_SHOWN = [0.5, 0.7, 0.5, 0]
// Folhas secas no chão da mata no outono, entre os troncos.
const FLOOR_LEAVES = Array.from({ length: 120 }, (_, i) => dot([-10 + noise(i * 2.3 + 99) * (W + 20), 410 + noise(i * 3.9 + 99) * 10])).join('')

/*
 * Yama-tsutsuji, a azaleia silvestre que floresce na orla da mata em maio: moitas soltas entre os troncos, de folha
 * miúda, cobertas de flores vermelho-salmão na primavera; no outono parte das folhas avermelha e no inverno ficam só as
 * de inverno, menores e verde-oliva.
 */
const YAMA_TSUTSUJI = [96, 262, 452, 586, 902, 1066, 1196].map((x, i) => {
  const lumps = Array.from({ length: 5 }, (_, k): Pt => [x + (k - 2) * 6 + (noise(i * 20 + k + 740) - 0.5) * 5, 412 - noise(i * 20 + k * 3 + 741) * 8])
  return {
    body: lumps.map((p, k) => blob(p, 5 + noise(i * 20 + k + 742) * 2, 3.6, i * 20 + k + 743, 0.4)).join(''),
    light: lumps.map(([lx, ly], k) => oval([lx - 1, ly - 1.6], 3, 1.4 + noise(i * 20 + k + 744) * 0.6)).join(''),
    flowers: lumps.flatMap(([lx, ly], k) => Array.from({ length: 6 }, (_, j) => dot([lx + (noise(i * 50 + k * 7 + j) - 0.5) * 10, ly + (noise(i * 50 + k * 7 + j * 3) - 0.6) * 6]))).join(''),
  }
})
const TSUTSUJI_LEAF = ['#7A9A48', '#4E7A34', '#8A6A34', '#5A6438']
const TSUTSUJI_FLECK = ['#EC6A4A', '#4E7A34', '#C8442A', '#5A6438']

function WoodFloor({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={FLOOR_D} fill={def.url('kk-hills-floor')} />
      {FLOOR_BACK.map((d, k) => <path key={k} d={d} fill="none" stroke={mix(shade(PALETTE.bark[s], 0.6), AIR[s], 0.35)} strokeWidth={0.6 + k * 0.5} opacity={0.85} />)}
      <g fill="none" stroke={HAZE[s]} strokeLinecap="round" opacity={FLOOR_MIST_SHOWN[s]}>
        {FLOOR_MIST.map((d, k) => <path key={k} d={d} strokeWidth={10 - k * 2} opacity={0.12} />)}
      </g>
      {FLOOR_STROKES.map((byWidth, k) => (
        <g key={k} fill="none" stroke={k ? mix(PALETTE.bark[s], PALETTE.light[s], 0.25) : shade(PALETTE.bark[s], 0.55)} opacity={k ? 0.75 : 0.9}>
          {byWidth.map((d, w) => <path key={w} d={d} strokeWidth={w + 1} />)}
        </g>
      ))}
      <path d={FLOOR_TRUNK_LIGHT} fill="none" stroke={mix(PALETTE.bark[s], PALETTE.light[s], 0.45)} strokeWidth={0.5} opacity={0.5 - on(s, 3) * 0.2} />
      <path d={FLOOR_BRUSH} fill={FLOOR_BRUSH_LIGHT[s]} opacity={0.85} />
      <path d={AOKI_BERRIES} fill="none" stroke="#C8201E" strokeWidth={1.8} strokeLinecap="round" opacity={[0.7, 0, 0, 0.95][s]} />
      <path d={SHAGA} fill="none" stroke="#E8E2F2" strokeWidth={2} strokeLinecap="round" opacity={on(s, 0) * 0.9} />
      <path d={TSUWABUKI} fill="none" stroke="#F2C830" strokeWidth={2.2} strokeLinecap="round" opacity={on(s, 2)} />
      <path d={FLOOR_LEAVES} fill="none" stroke="#B0662C" strokeWidth={1.8} strokeLinecap="round" opacity={on(s, 2) * 0.8} />
      <path d={YAMA_TSUTSUJI.map((t) => t.body).join('')} fill={TSUTSUJI_LEAF[s]} />
      <path d={YAMA_TSUTSUJI.map((t) => t.light).join('')} fill={mix(TSUTSUJI_LEAF[s], PALETTE.light[s], 0.35)} opacity={0.6} />
      <path d={YAMA_TSUTSUJI.map((t) => t.flowers).join('')} fill="none" stroke={TSUTSUJI_FLECK[s]} strokeWidth={2.2} strokeLinecap="round" opacity={[1, 0, 0.6, 0][s]} />
      <path d={SUN_FLECKS} fill="none" stroke={PALETTE.light[s]} strokeWidth={2.2} strokeLinecap="round" opacity={SUN_FLECKS_SHOWN[s]} />
    </g>
  )
}

// Patamares de um conifer() (com o mesmo ruído): altura de cada um e até onde vai para cada lado, para a sombra e a neve
// seguirem os ramos.
const tiersOf = ([x, y]: Pt, h: number, w: number, seed: number, steps: number) => Array.from({ length: steps }, (_, i) => {
  const t = (i + 1) / steps
  return { y: y - h + h * t, l: x - (w / 2) * t * (0.85 + noise(seed + i * 3 - 1) * 0.3), r: x + (w / 2) * t * (0.85 + noise(seed + i * 3 + 1) * 0.3) }
})

/*
 * Cedros (sugi, flecha estreita e aguda) e hinoki (mais largos, de ponta romba e ramos em leque caído) da fileira de
 * trás: x, base, altura, largura e espécie (0 sugi, 1 hinoki). Os de x 600 a 890 sobem atrás dos telhados até y≈200.
 */
const CONIFERS: [number, number, number, number, number][] = [
  [392, 404, 150, 30, 0], [418, 408, 172, 34, 0], [455, 404, 136, 42, 1], [492, 410, 182, 32, 0], [532, 408, 150, 44, 1],
  // Atrás do pavilião, entre os dois telhados, cedros e hinoki cheios e cerrados: o fundo verde-escuro do ouro; dois
  // sugi mais altos espetam atrás do telhado piramidal, fora do eixo da fênix.
  [664, 412, 190, 62, 1], [866, 412, 192, 62, 1], [612, 412, 200, 48, 0], [648, 414, 216, 52, 0], [684, 410, 186, 58, 1],
  [812, 414, 210, 52, 0], [846, 412, 202, 50, 0], [714, 414, 236, 40, 0], [790, 414, 224, 44, 1],
  [882, 410, 176, 46, 1], [925, 406, 150, 30, 0], [992, 402, 136, 30, 0], [1050, 404, 150, 34, 0], [1094, 402, 128, 42, 1],
  [1150, 400, 148, 32, 0], [1208, 404, 160, 34, 0], [1256, 400, 140, 42, 1], [24, 404, 96, 26, 0], [262, 408, 104, 34, 1],
]
/*
 * Fileira de sugi mais para trás, entre e atrás dos da frente: menores e tingidos pelo ar. O índice continua a contagem
 * dos de cima, para as sementes destes não mudarem.
 */
const CONIFERS_BACK: [number, number, number, number, number][] = [
  [598, 400, 122, 24, 0], [632, 402, 140, 26, 0], [700, 404, 150, 26, 0], [760, 404, 158, 24, 0], [830, 402, 142, 26, 0],
  [900, 400, 126, 24, 0], [440, 398, 110, 22, 0], [1020, 396, 112, 22, 0], [1180, 396, 118, 24, 0], [300, 398, 96, 22, 1],
]
const coniferTree = ([x, y, h, w, kind]: [number, number, number, number, number], i: number) => {
  const seed = i * 41 + 300
  const steps = kind ? 12 : 9
  const ch = h * 0.84
  const crown: Pt = [x, y - h * 0.16]
  const drop = ch / steps
  const tiers = tiersOf(crown, ch, w * 1.5, seed, steps)
  return {
    kind,
    trunk: limb([[x, y], [x, y - h * 0.3], [x, y - h * 0.6], [x, y - h * 0.86]], w * 0.07, w * 0.025),
    // Casca do sugi e do hinoki, que se solta em tiras compridas: riscos de pé no trecho de tronco sob a copa.
    fibers: [-0.5, 0, 0.45].map((k, j) => `M${num(x + k * w * 0.1)} ${y}l${num((noise(seed + j) - 0.5) * 0.8)} ${num(-h * (0.16 + noise(seed + j * 3) * 0.08))}`).join(''),
    body: conifer(crown, ch, w * 1.5, seed, steps),
    // Flanco da direita na meia-sombra: do eixo às pontas dos patamares desse lado, em dentes como os ramos.
    shade: `M${num(x + w * 0.04)} ${num(crown[1] - ch)}${tiers.map(({ y: ty, r }) => `L${num(r - (r - x) * 0.12)} ${num(ty)}L${num(x + (r - x) * 0.42)} ${num(ty - drop * 0.25)}`).join('')}L${num(x + w * 0.1)} ${num(crown[1])}Z`,
    light: conifer([x + w * 0.06, crown[1] - drop * 0.5], ch * 0.9, w * 0.72, seed + 1, steps),
    // Sombra embaixo de cada patamar, de ponta a ponta.
    under: tiers.slice(1).map(({ y: ty, l, r }) => `M${num(l + (x - l) * 0.15)} ${num(ty + drop * 0.15)}Q${num(x)} ${num(ty + drop * 0.6)} ${num(r - (r - x) * 0.15)} ${num(ty + drop * 0.15)}`).join(''),
    // Ramos: no sugi, tufos que apontam para fora; no hinoki, os leques que caem nas pontas.
    sprays: tiers.flatMap(({ y: ty, l, r }) => [l, r].map((e) => kind
      ? `M${num(e + (x - e) * 0.5)} ${num(ty - drop * 0.55)}q${num((e - x) * 0.25)} ${num(drop * 0.1)} ${num((e - x) * 0.5)} ${num(drop * 0.55)}`
      : `M${num(e + (x - e) * 0.45)} ${num(ty - drop * 0.4)}l${num((e - x) * 0.3)} ${num(drop * 0.2)}m${num((x - e) * 0.12)} ${num(-drop * 0.3)}l${num((e - x) * 0.22)} ${num(drop * 0.18)}`)).join(''),
    // Neve que assenta em cada patamar, da ponta do ramo subindo até perto do tronco, e o capuz da ponta.
    snow: tiers.slice(0, -1).flatMap(({ y: ty, l, r }) => [l, r].map((e) =>
      `M${num(e)} ${num(ty + 0.5)}Q${num((e + x) / 2)} ${num(ty - drop * 0.55)} ${num(x + (e - x) * 0.08)} ${num(ty - drop * 0.85)}Q${num((e * 0.4 + x * 0.6))} ${num(ty - drop * 0.2)} ${num(e)} ${num(ty + 0.5)}Z`)).join('') +
      `M${num(x - w * 0.09)} ${num(crown[1] - ch * 0.86)}Q${num(x)} ${num(crown[1] - ch - 1.5)} ${num(x + w * 0.09)} ${num(crown[1] - ch * 0.86)}Z`,
    /*
     * Andares em degraus: embaixo de cada andar a faixa de sombra que ele joga no de baixo, e em cima da ponta da
     * esquerda o fio de luz, do pé do ramo até a ponta.
     */
    tierShade: tiers.slice(1).map(({ y: ty, l, r }) => `M${num(l)} ${num(ty)}Q${num(x)} ${num(ty + drop * 0.75)} ${num(r)} ${num(ty)}Q${num(x)} ${num(ty + drop * 0.22)} ${num(l)} ${num(ty)}Z`).join(''),
    tierLit: tiers.map(({ y: ty, l }) => `M${num(x - (x - l) * 0.3)} ${num(ty - drop * 0.75)}Q${num(l + (x - l) * 0.25)} ${num(ty - drop * 0.45)} ${num(l + 0.4)} ${num(ty - 0.3)}`).join(''),
  }
}
const CONIFER_TREES = CONIFERS.map((spec, i) => coniferTree(spec, i))
const CONIFER_BACK_TREES = CONIFERS_BACK.map((spec, i) => coniferTree(spec, CONIFERS.length + i))
// Sugi e hinoki em cada estação (o sugi bronzeia no inverno), e a luz da frente da copa.
const CONIFER_COLOR = [LEAF.sugi, LEAF.hinoki]
const CONIFER_LIGHT = [['#4C6C48', '#3E6040', '#4A6040', '#5E5A40'], ['#56745A', '#46684A', '#506648', '#4C6050']]

// Duas fileiras: a de trás, menor e mais tingida pelo ar, e a da frente. Cedros e hinoki com volume: o tronco, a copa escura nas bordas e clara no meio, a sombra de cada patamar, os ramos
// e, no inverno, a neve nos patamares.
function Conifers({ s }: { s: Season }) {
  return (
    <g>
      <ConiferRow s={s} trees={CONIFER_BACK_TREES} haze={0.34} />
      <ConiferRow s={s} trees={CONIFER_TREES} haze={0.14} />
    </g>
  )
}

function ConiferRow({ s, trees, haze }: { s: Season; trees: typeof CONIFER_TREES; haze: number }) {
  const air = (c: string) => mix(c, AIR[s], haze)
  return (
    <g>
      {trees.map((t, i) => (
        <g key={i}>
          <path d={t.trunk} fill={air(shade(PALETTE.bark[s], 0.8))} />
          <path d={t.fibers} fill="none" stroke={mix('#8A5A40', PALETTE.light[s], 0.2)} strokeWidth={0.6} opacity={0.6} />
          <path d={t.body} fill={air(CONIFER_COLOR[t.kind][s])} />
          <path d={t.light} fill={air(CONIFER_LIGHT[t.kind][s])} opacity={0.8} />
          <path d={t.shade} fill={air(shade(CONIFER_COLOR[t.kind][s], 0.7))} opacity={0.45} />
          <path d={t.tierShade} fill={air(shade(CONIFER_COLOR[t.kind][s], 0.55))} opacity={0.55} />
          <path d={t.under} fill="none" stroke={air(shade(CONIFER_COLOR[t.kind][s], 0.6))} strokeWidth={1.6} opacity={0.6} />
          <path d={t.tierLit} fill="none" stroke={air(mix(CONIFER_LIGHT[t.kind][s], PALETTE.light[s], 0.45))} strokeWidth={1} strokeLinecap="round" opacity={0.6 - on(s, 3) * 0.25} />
          <path d={t.sprays} fill="none" stroke={air(mix(CONIFER_LIGHT[t.kind][s], PALETTE.light[s], 0.3))} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          <path d={t.snow} fill={mix(SNOW, AIR[s], haze * 0.5)} opacity={on(s, 3) * 0.95} />
        </g>
      ))}
    </g>
  )
}

/*
 * Pinheiro-vermelho (akamatsu) do mato: tronco alto e sinuoso, cinza embaixo e vermelho-alaranjado em cima, e a copa em
 * poucas almofadas irregulares só no alto, como um guarda-sol. lean inclina o tronco (-1 a 1); t0 é onde a copa começa.
 * Com out (-1 ou 1) a árvore cresceu na beira da clareira: o tronco torce mais e os andares de copa, menos e mais
 * desencontrados, vão todos para esse lado, atrás da luz.
 */
const redPine = ([x, y]: Pt, h: number, lean: number, seed: number, t0 = 0.6, out = 0) => {
  const twist = out ? 2.6 : 1
  const trunk: Pt[] = [
    [x, y],
    [x + lean * h * 0.2 + (noise(seed) - 0.5) * h * 0.12 * twist, y - h * 0.4],
    [x + lean * h * 0.45 - (noise(seed + 1) - 0.5) * h * 0.14 * twist, y - h * 0.72],
    [x + lean * h * 0.55, y - h * 0.9],
  ]
  const flip = seed % 2 ? 1 : -1
  const count = out ? 5 : 8
  const pads = Array.from({ length: count }, (_, k) => {
    const t = Math.min(1, t0 + (k * (1 - t0) * 1.015) / (count - 1))
    const from = at(trunk, t)
    const side = k === count - 1 ? 0 : out ? out * (0.3 + noise(seed + k * 5) * 0.8) : (k % 2 ? 1 : -1) * flip * (0.6 + noise(seed + k * 5) * 0.5)
    const reach = h * (0.12 + noise(seed + k * 3) * 0.12) * (1.2 - (t - 0.62) * 1.4)
    const rx = h * (0.065 + noise(seed + k * 7) * 0.05)
    return { from, at: [from[0] + side * reach, from[1] - h * 0.015 - noise(seed + k) * h * 0.035] as Pt, rx, ry: rx * 0.52, seed: seed * 13 + k }
  })
  return {
    trunk: limb(trunk, h * 0.024, h * 0.011),
    // Escamas da casca na parte de baixo, e o veio claro do lado que pega o sol.
    plates: samples(9).slice(0, 7).map((t, k) => {
      const [px, py] = at(trunk, t * 0.5)
      return `M${num(px - h * 0.014)} ${num(py)}l${num(h * 0.012)} ${num(-1 - noise(seed + k) * 2)}M${num(px + h * 0.004)} ${num(py - 3)}l${num(h * 0.01)} 1.4`
    }).join(''),
    sheen: `M${pt([trunk[0][0] - h * 0.006, trunk[0][1]])}C${trunk.slice(1).map(([px, py]) => pt([px - h * 0.006, py])).join(' ')}`,
    branches: pads.slice(0, -1).map(({ from, at: end }) => {
      const mid: Pt = [(from[0] + end[0]) / 2, Math.min(from[1], end[1]) - h * 0.03]
      return limb([from, mid, mid, end], h * 0.01, h * 0.004)
    }).join(''),
    pads,
  }
}
// Pinheiros-vermelhos: o grande à esquerda do pavilhão torce para fora e desce os andares de copa só pelo lado de fora
// do beiral (x < 600), sem tocar a silhueta; os outros sobem da mata dos lados.
const RED_PINES = ([
  [[584, 412], 262, -0.3, 0.42, -1], [[520, 410], 168, 0.18], [[966, 404], 150, -0.1], [[1124, 406], 146, 0.12],
  [[160, 410], 122, -0.08], [[334, 410], 136, 0.1], [[1232, 404], 132, -0.14],
] as [Pt, number, number, number?, number?][]).map(([base, h, lean, t0, out], i) => redPine(base, h, lean, i * 29 + 11, t0, out))
// Agulhas em tufos no alto de cada almofada, espetando para fora.
const needles = ({ at: [x, y], rx, ry, seed }: { at: Pt; rx: number; ry: number; seed: number }) =>
  Array.from({ length: 7 }, (_, k) => {
    const u = (k / 6 - 0.5) * 1.6
    const [px, py] = [x + u * rx * 0.8, y - ry * (1.2 - u * u * 0.5) + noise(seed + k) * ry * 0.4]
    return `M${num(px)} ${num(py)}l${num(u * 2.2 - 0.6)} ${num(-2 - noise(seed + k * 3) * 1.6)}M${num(px)} ${num(py)}l${num(u * 2.2 + 0.8)} ${num(-1.6 - noise(seed + k * 5) * 1.4)}`
  }).join('')
// Almofadas de agulhas de um pinheiro: a sombra embaixo, o corpo, a luz em cima, os tufos e a neve que assenta no alto.
const padPaths = (pads: Pad[]) => ({
  shadow: pads.map((q) => pad([q.at[0], q.at[1] + q.ry * 0.4], q.rx * 1.04, q.ry, q.seed)).join(''),
  body: pads.map((q) => pad(q.at, q.rx, q.ry, q.seed)).join(''),
  light: pads.map((q) => pad([q.at[0] - q.rx * 0.05, q.at[1] - q.ry * 0.45], q.rx * 0.66, q.ry * 0.55, q.seed + 3)).join(''),
  needles: pads.map(needles).join(''),
  // Brotos novos (midori) que se erguem como velas no alto das almofadas na primavera.
  top: pads[pads.length - 1].at,
  candles: pads.map(({ at: [x, y], rx, ry, seed }) => [-0.45, 0, 0.4].map((k, j) => `M${num(x + k * rx * 0.8)} ${num(y - ry * 1.2)}v${num(-1.2 - noise(seed + j * 9) * 1.6)}`).join('')).join(''),
  snow: pads.map((q) => pad([q.at[0], q.at[1] - q.ry * 1.0], q.rx * 0.9, q.ry * 0.44, q.seed + 5)).join(''),
  // Rebordo de cima de cada almofada pegando a luz do céu, e o vão escuro embaixo dela, onde o galho entra.
  rim: pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx * 0.85)} ${num(y - ry * 0.2)}Q${num(x - rx * 0.2)} ${num(y - ry * 1.25)} ${num(x + rx * 0.7)} ${num(y - ry * 0.55)}`).join(''),
  hollow: pads.map(({ at: [x, y], rx, ry }) => oval([x + rx * 0.1, y + ry * 0.75], rx * 0.5, ry * 0.22)).join(''),
})
type PadPaths = ReturnType<typeof padPaths>
const PINE_PADS = RED_PINES.map((p) => padPaths(p.pads))

// Copa de um pinheiro (pinheiro-vermelho ou negro, pela cor dark): as almofadas com sombra, luz, tufos e neve.
function Needles({ s, p, dark }: { s: Season; p: PadPaths; dark: number }) {
  const body = mix(PALETTE.pine[s], PALETTE.cedar[s], dark)
  return (
    <g>
      <path d={p.shadow} fill={shade(body, 0.6)} />
      <path d={p.body} fill={body} />
      <path d={p.light} fill={mix(body, PALETTE.pineLight[s], 0.55)} opacity={0.6} />
      <path d={p.hollow} fill={shade(body, 0.42)} opacity={0.7} />
      <path d={p.rim} fill="none" stroke={mix(body, PALETTE.light[s], 0.55)} strokeWidth={0.9} strokeLinecap="round" opacity={0.5 - on(s, 3) * 0.3} />
      <path d={p.needles} fill="none" stroke={mix(body, PALETTE.pineLight[s], 0.6)} strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
      <path d={p.candles} fill="none" stroke="#CCD898" strokeWidth={0.8} strokeLinecap="round" opacity={on(s, 0) * 0.75} />
      <path d={p.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
    </g>
  )
}

// Pinheiros-vermelhos: o tronco com o degradê de casca (cinza embaixo, vermelho em cima), as escamas e o veio de luz, os
// galhos e as almofadas de agulhas. Ficam na distância da mata de trás: um véu da cor do ar por cima, numa forma só
// (tronco, galhos e copa juntos, sem somar opacidade onde se cruzam).
function RedPines({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {RED_PINES.map((p, i) => (
        <g key={i}>
          <path d={p.trunk} fill={def.url('kk-hills-akamatsu')} />
          <path d={p.plates} fill="none" stroke={shade(PALETTE.bark[s], 0.6)} strokeWidth={0.7} opacity={0.7} />
          <path d={p.sheen} fill="none" stroke={mix('#E08A5A', PALETTE.light[s], 0.3)} strokeWidth={0.9} opacity={0.45} />
          <path d={p.branches} fill={mix(PALETTE.bark[s], '#A85A3A', 0.5)} />
          <Needles s={s} p={PINE_PADS[i]} dark={0.45} />
          <path d={p.trunk + p.branches + PINE_PADS[i].shadow + PINE_PADS[i].body} fill={AIR[s]} opacity={0.16} />
        </g>
      ))}
    </g>
  )
}

/*
 * Pinheiros-negros (kuromatsu) podados na beira d'água, debruçados sobre o lago. No inverno o tronco ganha o komomaki,
 * a cinta de palha amarrada em novembro para recolher as lagartas, que é queimada na primavera.
 */
const SHORE_PINES = ([[[398, 430], 70, -0.32], [[934, 432], 90, 0.42], [[1110, 430], 60, -0.26]] as [Pt, number, number][]).map(([base, h, lean], i) => {
  const tree = pine(base, h, lean, i * 7 + 3, 6)
  const [wx, wy] = at([base, base, base, base].map(([x, y], k): Pt => [x + lean * h * 0.12 * k, y - h * 0.1 * k]), 1)
  return {
    ...tree,
    pads: padPaths(tree.pads),
    // Placas da casca, mais escura e gretada que a do akamatsu.
    plates: samples(8).map((t, k) => `M${num(base[0] + lean * h * 0.35 * t - 1.2)} ${num(base[1] - h * 0.32 * t)}l${num(1.4 + noise(k + i * 9) * 1.2)} ${num(-1.2 - noise(k * 3 + i) * 1.2)}`).join(''),
    wrap: `M${num(wx - h * 0.034)} ${num(wy - 4)}h${num(h * 0.068)}v8h${num(-h * 0.068)}Z`,
    straw: Array.from({ length: 7 }, (_, k) => `M${num(wx - h * 0.03 + k * h * 0.01)} ${num(wy - 4)}v8`).join(''),
    ties: `M${num(wx - h * 0.036)} ${num(wy - 1.6)}h${num(h * 0.072)}M${num(wx - h * 0.036)} ${num(wy + 2)}h${num(h * 0.072)}`,
    foot: oval([base[0] + lean * 2, base[1] + 0.5], h * 0.09, 1.4),
    bounce: tree.pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx * 0.8)} ${num(y + ry * 0.5)}Q${num(x)} ${num(y + ry * 1.3)} ${num(x + rx * 0.8)} ${num(y + ry * 0.5)}`).join(''),
  }
})

// Pinheiros-negros da margem: a sombra de contato, o tronco, as placas da casca, os galhos, as almofadas com a luz do
// lago embaixo e o komomaki do inverno.
function ShorePines({ s }: { s: Season }) {
  return (
    <g>
      {SHORE_PINES.map((p, i) => (
        <g key={i}>
          <path d={p.foot} fill="#10160C" opacity={s === 3 ? 0.3 : 0.5} />
          <path d={p.trunk} fill={shade(PALETTE.bark[s], 0.85)} />
          <path d={p.plates} fill="none" stroke={shade(PALETTE.bark[s], 0.5)} strokeWidth={0.8} />
          <path d={p.branches} fill={shade(PALETTE.bark[s], 0.85)} />
          <g opacity={on(s, 3)}>
            <path d={p.wrap} fill="#C8A868" />
            <path d={p.straw} fill="none" stroke="#9A7E48" strokeWidth={0.5} />
            <path d={p.ties} fill="none" stroke="#5A4630" strokeWidth={0.9} />
          </g>
          <Needles s={s} p={p.pads} dark={0.1} />
          <path d={p.bounce} fill="none" stroke={mix(PALETTE.waterLow[s], PALETTE.light[s], 0.45)} strokeWidth={1.2} strokeLinecap="round" opacity={BOUNCE[s]} />
        </g>
      ))}
    </g>
  )
}

/*
 * Folhosas com volume, uma a uma: o tronco se divide em dois ou três a cada nível, abrindo em leque; nas pontas dos
 * galhos ficam os raminhos finos (o que se vê no inverno) e as bolotas da copa, que assim se apoiam nos galhos. Por
 * espécie: abertura do leque (graus), fração do tronco antes da primeira forquilha, níveis de galhos, raio das bolotas
 * (fração da altura) e achatamento delas.
 */
type Kind = 'maple' | 'kashi' | 'cherry' | 'ginkgo' | 'oak'
const HABIT: Record<Kind, { spread: number; stem: number; depth: number; r: number; flat: number; fill: number }> = {
  maple: { spread: 74, stem: 0.26, depth: 4, r: 0.12, flat: 0.62, fill: 2 },
  kashi: { spread: 58, stem: 0.22, depth: 4, r: 0.15, flat: 0.82, fill: 3 },
  cherry: { spread: 88, stem: 0.24, depth: 4, r: 0.12, flat: 0.6, fill: 2 },
  ginkgo: { spread: 26, stem: 0.24, depth: 4, r: 0.068, flat: 1.2, fill: 3 },
  oak: { spread: 62, stem: 0.3, depth: 4, r: 0.13, flat: 0.76, fill: 3 },
}
type Growth = { wood: string[]; twigs: string[]; tips: { at: Pt; d: number }[]; fill: number }
// Galho que cresce de from na direção deg (-90 é para cima) e se divide até a profundidade d; nos últimos níveis (fill)
// deixa os pontos onde a copa se apoia, para ela encher até perto do tronco.
const grow = (out: Growth, from: Pt, deg: number, len: number, r: number, d: number, spread: number, n: number) => {
  const to = add(from, polar(len, deg))
  const bend = add(from, polar(len * 0.55, deg + (noise(n) - 0.5) * 30))
  if (d < out.fill) out.tips.push({ at: to, d })
  if (d === 0) {
    out.twigs.push(`M${pt(from)}Q${pt(bend)} ${pt(to)}`, ...[-1, 1].map((k) => `M${pt(bend)}l${pt(polar(len * 0.5, deg + k * 38))}`))
    return
  }
  out.wood.push(limb([from, bend, bend, to], r, r * 0.68))
  const forks = noise(n + 3) < 0.35 ? 3 : 2
  for (let i = 0; i < forks; i++) {
    const turn = spread * (i / (forks - 1) - 0.5) + (noise(n + i * 7) - 0.5) * 18
    grow(out, to, deg + turn, len * (0.66 + noise(n + i) * 0.16), r * 0.64, d - 1, spread * 0.9, n * 3 + i + 1)
  }
}
const curve = (c: Pt[]) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`

// Flor de cerejeira de longe: cinco pétalas redondas em volta do centro c.
const blossom = (c: Pt, r: number, rot: number) => Array.from({ length: 5 }, (_, j) => oval(add(c, polar(r * 0.62, rot + j * 72)), r * 0.5, r * 0.5)).join('')
const blossoms = ([x, y]: Pt, k: number, seed: number) => {
  const flowers = Array.from({ length: k }, (_, j): Pt => [x + (j - (k - 1) / 2) * 2.6 + (noise(seed + j) - 0.5) * 1.6, y + 1.5 + noise(seed + j * 3) * 3.5])
  return {
    stalks: flowers.map((p) => `M${num(x)} ${num(y - 1)}L${pt(p)}`).join(''),
    shade: oval([x + 0.6, y + 5.2], k * 1.5 + 1, 1.8),
    petals: flowers.map((p, j) => blossom(p, 1.5, noise(seed + j * 5) * 72)).join(''),
    eyes: flowers.map(dot).join(''),
  }
}
// Folhosas da fileira do meio e da beira: espécie, x, base, altura e variante de cor (bordos: carmim, escarlate, laranja).
const LEAFY_MAIN: [Kind, number, number, number, number][] = [
  ['kashi', 392, 414, 96, 0], ['kashi', 604, 418, 84, 0], ['kashi', 878, 416, 96, 0], ['kashi', 1084, 414, 90, 0],
  ['oak', 1124, 414, 116, 0], ['ginkgo', 1040, 414, 154, 0], ['maple', 1000, 418, 100, 2], ['maple', 236, 412, 80, 1],
  ['maple', 444, 420, 94, 1], ['cherry', 494, 424, 104, 0], ['cherry', 560, 426, 88, 0], ['maple', 906, 422, 82, 0],
  ['maple', 1166, 420, 90, 0], ['kashi', 64, 412, 88, 0],
]
/*
 * Árvores da orla da mata, uns passos atrás das folhosas da margem: konara, bordos, kashi e uma cerejeira novos, de
 * tronco fino e copa pequena, com o pé no chão da mata. Fazem o degrau entre a mata e as árvores grandes da frente, e
 * levam um véu da cor do ar.
 */
const EDGE: [Kind, number, number, number, number][] = [
  ['oak', 300, 410, 52, 0], ['maple', 140, 409, 46, 2], ['kashi', 18, 410, 50, 0], ['oak', 1200, 408, 56, 0],
  ['maple', 1262, 409, 44, 1], ['cherry', 352, 411, 46, 0], ['kashi', 958, 410, 54, 0], ['oak', 536, 412, 48, 0],
]
const LEAFY = [...LEAFY_MAIN, ...EDGE]
const EDGE_AIR = 0.18
// Buracos de um cacho para o vizinho (um a cada três pares), com a cor do que fica atrás e o galho que os atravessa.
const holesOf = (lumps: { at: Pt; rx: number; ry: number; n: number }[], x: number, y: number, h: number) => {
  const list = lumps.slice(1).filter((_, k) => k % 3 === 0).map(({ at: [ax, ay], rx, n }, k) => {
    const [bx, by] = lumps[k * 3].at
    const c: Pt = [(ax + bx) / 2 + (noise(n + 21) - 0.5) * rx * 0.3, (ay + by) / 2 + rx * 0.1]
    return { c, r: rx * (0.22 + noise(n + 22) * 0.12), n, sky: c[1] < woodTop(c[0]) - 4 }
  }).filter(({ c: [cx, cy] }) => cy < y - h * 0.3 && Math.abs(cx - x) < h * 0.7)
  const shape = (sky: boolean) => list.filter((o) => o.sky === sky).map(({ c, r, n }) => blob(c, r * 1.3, r, n + 23, 0.45)).join('')
  return {
    sky: shape(true),
    wood: shape(false),
    branch: list.map(({ c: [cx, cy], r, n }) => `M${num(cx - r * 1.6)} ${num(cy + r * (0.6 + noise(n + 24) * 0.5))}Q${num(cx)} ${num(cy - r * 0.2)} ${num(cx + r * 1.5)} ${num(cy - r * (0.4 + noise(n + 25) * 0.6))}`).join(''),
  }
}

const LEAFY_TREES = LEAFY.map(([kind, x, y, h, tone], i) => {
  const { spread, stem, depth, r, flat, fill } = HABIT[kind]
  const seed = i * 53 + 700
  const out: Growth = { wood: [], twigs: [], tips: [], fill }
  const fork: Pt = [x + (noise(seed) - 0.5) * h * 0.08, y - h * stem]
  const trunk: Pt[] = [[x, y], [x, y - h * stem * 0.4], [fork[0], y - h * stem * 0.7], fork]
  grow(out, fork, -90 + (noise(seed + 1) - 0.5) * 12, h * (1 - stem) * 0.34, h * 0.026, depth, spread, seed)
  const lumps = out.tips.map(({ at: p, d }, k) => {
    const rx = h * r * (0.75 + noise(seed + k * 3) * 0.5) * (1 + d * 0.22)
    return { at: p, rx, ry: rx * flat, n: seed * 7 + k }
  })
  return {
    kind,
    tone,
    base: y,
    // Na beira d'água (pé em y 416 ou mais) o lago devolve luz para o lado de baixo da copa.
    wet: y >= 416,
    trunk: limb(trunk, h * 0.04, h * 0.026),
    // Sombra de contato: o escuro rente ao pé, onde nem a luz rebatida chega, e o pé do tronco escurecendo até o chão.
    foot: oval([x + h * 0.015, y + 0.4], h * 0.08, 1.3),
    rootShade: limb([[x, y + 0.5], [x, y - h * stem * 0.08], [x, y - h * stem * 0.16], [x, y - h * stem * 0.26]], h * 0.044, h * 0.034),
    bounce: lumps.filter(({ at: [, ly] }) => ly > (fork[1] + y - h) / 2).map(({ at: [lx, ly], rx, ry }) =>
      `M${num(lx - rx * 0.72)} ${num(ly + ry * 0.4)}Q${num(lx)} ${num(ly + ry * 1.12)} ${num(lx + rx * 0.72)} ${num(ly + ry * 0.4)}`).join(''),
    // Sombra no chão, o colar de musgo no pé do tronco e os liquens claros na casca.
    ground: oval([x + h * 0.04, y + 1], h * 0.34, 2.6),
    moss: blob([x, y - h * 0.03], h * 0.05, h * 0.035, seed + 9, 0.5),
    lichen: [0.1, 0.2, 0.3, 0.45].map((t, k) => dot([x + (noise(seed + k * 5) - 0.5) * h * 0.05, y - h * stem * t])).join(''),
    // Bolotas de baixo da copa, que ficam na sombra da de cima (e nos bordos, no outono, ainda mais amarelas).
    lower: lumps.filter(({ at: [, ly] }) => ly > (fork[1] + y - h) / 2 + h * 0.06).map(({ at: p, rx, ry, n }) => blob(p, rx * 0.9, ry * 0.86, n + 1, 0.4)).join(''),
    sheen: curve(trunk.map(([px, py]): Pt => [px - h * 0.012, py])),
    // Casca: as lenticelas em faixas da cerejeira, as gretas de pé das outras.
    bark: kind === 'cherry'
      ? samples(9).slice(1).map((t) => {
        const [px, py] = at(trunk, t * 0.95)
        return `M${num(px - h * 0.03)} ${num(py)}h${num(h * 0.045)}`
      }).join('')
      : [-0.5, 0, 0.5].map((k) => curve(trunk.map(([px, py], j): Pt => [px + k * h * 0.022 * (1 - j * 0.12), py - (j === 0 ? 2 : 0)]))).join(''),
    wood: out.wood.join(''),
    twigs: out.twigs.join(''),
    shadow: lumps.map(({ at: [lx, ly], rx, ry, n }) => blob([lx + rx * 0.08, ly + ry * 0.35], rx * 1.05, ry, n, 0.35)).join(''),
    body: lumps.map(({ at: p, rx, ry, n }) => blob(p, rx * 0.95, ry * 0.92, n + 1, 0.4)).join(''),
    // Cada cacho de folhas: o corpo na meia-sombra, o alto na luz e o brilho na ponta de cima.
    light: lumps.map(({ at: [lx, ly], rx, ry, n }) => blob([lx - rx * 0.1, ly - ry * 0.34], rx * 0.68, ry * 0.58, n + 2, 0.45)).join(''),
    glint: lumps.map(({ at: [lx, ly], rx, ry }) => oval([lx - rx * 0.2, ly - ry * 0.6], rx * 0.3, ry * 0.2)).join(''),
    // Textura miúda das folhas, e na cerejeira os cachos de flores.
    speck: lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 6 }, (_, j) => dot([lx + (noise(n + j * 3.3) - 0.5) * rx * 1.5, ly + (noise(n + j * 5.1) - 0.6) * ry * 1.4])).join('')).join(''),
    speckDark: lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 4 }, (_, j) => dot([lx + (noise(n + j * 4.1 + 40) - 0.5) * rx * 1.5, ly + (noise(n + j * 2.7 + 40) - 0.3) * ry * 1.2])).join('')).join(''),
    // Nos bordos, folhas de cinco pontas soltas na borda da copa.
    stars: kind === 'maple' ? lumps.flatMap(({ at: [lx, ly], rx, n }) => [0, 1, 2, 3].map((j) => star(add([lx, ly], polar(rx * 0.95, noise(n + j * 6.1) * 360)), 1.4 + h * 0.012, noise(n + j) * 72))).join('') : '',
    bloom: kind === 'cherry' ? lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 12 }, (_, j) => dot([lx + (noise(n + j * 2.9) - 0.5) * rx * 1.8, ly + (noise(n + j * 4.7) - 0.55) * ry * 1.7])).join('')).join('') : '',
    snow: lumps.map(({ at: [lx, ly], rx, ry, n }) => oval([lx, ly - ry * 0.74], rx * (0.5 + noise(n + 4) * 0.25), ry * 0.26)).join(''),
    // Luz do céu que contorna o alto das bolotas de cima, a que separa a copa do fundo escuro da mata.
    rim: lumps.filter(({ at: [, ly] }) => ly < y - h * 0.6).map(({ at: [lx, ly], rx, ry }) =>
      `M${num(lx - rx * 0.78)} ${num(ly - ry * 0.4)}Q${num(lx - rx * 0.3)} ${num(ly - ry * 1.08)} ${num(lx + rx * 0.42)} ${num(ly - ry * 0.82)}`).join(''),
    // Ocos fundos entre os cachos, onde a luz não entra e aparece o escuro de dentro da copa.
    hollows: lumps.filter((_, k) => k % 3 === 1).map(({ at: [lx, ly], rx, ry, n }) => blob([lx + rx * 0.5, ly + ry * 0.45], rx * 0.3, ry * 0.22, n + 6, 0.5)).join(''),
    // Massas de trás, menores, para cima e para a direita de cada cacho: aparecem escuras entre os da frente.
    back: lumps.filter((_, k) => k % 2 === 0).map(({ at: [lx, ly], rx, ry, n }) => blob([lx + rx * 0.5, ly - ry * 0.4], rx * 0.72, ry * 0.66, n + 11, 0.4)).join(''),
    /*
     * Buracos na copa, entre dois cachos vizinhos: o que está atrás (o céu, se o buraco fica acima da mata, ou o escuro
     * da mata) aparece por eles, e um galho atravessa cada um.
     */
    holes: holesOf(lumps, x, y, h),
    // Tufos da frente: a borda da esquerda pega o sol, e a de baixo cai na sombra do próprio cacho.
    edgeLit: lumps.map(({ at: [lx, ly], rx, ry }) => `M${num(lx - rx * 0.92)} ${num(ly + ry * 0.15)}Q${num(lx - rx * 0.88)} ${num(ly - ry * 0.7)} ${num(lx - rx * 0.1)} ${num(ly - ry * 0.9)}`).join(''),
    edgeDark: lumps.map(({ at: [lx, ly], rx, ry }) => `M${num(lx - rx * 0.7)} ${num(ly + ry * 0.55)}Q${num(lx + rx * 0.1)} ${num(ly + ry * 1.02)} ${num(lx + rx * 0.9)} ${num(ly + ry * 0.3)}`).join(''),
    // A copa faz sombra no próprio tronco: o alto dele, logo abaixo da forquilha, fica escuro e clareia para baixo.
    trunkShade: [0.55, 0.78].map((t0) => limb([at(trunk, t0), at(trunk, (t0 + 1) / 2 - 0.08), at(trunk, (t0 + 1) / 2 + 0.08), fork], h * 0.034, h * 0.027)).join(''),
    // Sombra salpicada que a copa joga no barranco: manchas sob as bolotas, com frestas de sol entre elas.
    cast: lumps.filter((_, k) => k % 2 === 0).map(({ at: [lx], rx, n }) => oval([lx + h * 0.1, y + 1.5 + noise(n + 7) * 3], rx * 0.8, 1.6 + noise(n + 8))).join(''),
    sunspots: lumps.filter((_, k) => k % 4 === 3).map(({ at: [lx], n }) => oval([lx + h * 0.12, y + 2 + noise(n + 9) * 2], 2 + noise(n + 10) * 2, 0.8)).join(''),
    // Cerejeira: cachos pendentes de três a cinco flores de cinco pétalas nas pontas dos galhos, cada um com a sombra
    // rosada embaixo, os pedicelos finos e o miolo mais escuro.
    clusters: kind === 'cherry' ? out.tips.map(({ at: [tx, ty] }, k) => blossoms([tx, ty + 2], 3 + (k % 3), seed + k * 11)) : [],
  }
})
const CHERRY_CLUSTERS = LEAFY_TREES.map((t) => ({
  stalks: t.clusters.map((c) => c.stalks).join(''),
  shade: t.clusters.map((c) => c.shade).join(''),
  petals: t.clusters.map((c) => c.petals).join(''),
  eyes: t.clusters.map((c) => c.eyes).join(''),
}))
// Quanto a copa escurece o chão: forte no verão, fraco na primavera rala, quase nada no inverno nu.
const CAST_SHOWN = [0.18, 0.32, 0.22, 0.06]
// Cores das copas por espécie e variante; quanto da copa aparece em cada estação (as folhosas ficam nuas no inverno, e a
// cerejeira florida deixa ver os galhos).
const LEAFY_COLOR: Record<Kind, string[][]> = {
  maple: [PALETTE.maple, ['#A4CC56', '#4E8C36', '#E2561E', '#6A5048'], ['#B4D060', '#548E3A', '#EC9A2C', '#6A5048']],
  kashi: [['#5A7C40', '#36602E', '#3E5C34', '#3A5436']],
  cherry: [PALETTE.cherry],
  ginkgo: [PALETTE.ginkgo],
  oak: [['#B4CA78', '#4E7A38', '#B8863A', '#7A6A60']],
}
// Luz que o lago rebate para baixo das copas da beira: forte no sol do verão, nula sob o céu fechado do inverno.
const BOUNCE = [0.25, 0.35, 0.28, 0.08]
// Bolotas de baixo do bordo: verde-amarelado na primavera, laranja-ouro no outono, quando o alto já ficou carmim.
const MAPLE_LOWER = ['#D4E888', '#4A8030', '#F0A830', '#6A5048']
const CROWN_SHOWN: Record<Kind, number[]> = { maple: [0.9, 1, 1, 0], kashi: [1, 1, 1, 1], cherry: [0.88, 1, 0.7, 0], ginkgo: [0.95, 1, 1, 0], oak: [0.95, 1, 1, 0] }

/*
 * Copa em camadas: as massas de trás escuras, a sombra, o corpo e os cachos de baixo; os buracos com o fundo e um galho;
 * a luz, os tufos com a borda da esquerda acesa e a de baixo escura. A copa ainda sombreia o alto do tronco e os galhos.
 */
// Folhosas: no inverno a neve sobre os galhos nus e o véu cinza dos raminhos; nas outras estações a copa com sombra,
// luz e textura, as flores da cerejeira na primavera e, no kashi, a neve que assenta na copa perene.
function Leafy({ s, from, to }: { s: Season; from: number; to: number }) {
  return (
    <g>
      {LEAFY_TREES.slice(from, to).map((t, k) => ({ t, i: from + k })).sort((a, b) => a.t.base - b.t.base).map(({ t, i }) => {
        const color = LEAFY_COLOR[t.kind][t.tone][s]
        const bare = t.kind !== 'kashi'
        const edge = i >= LEAFY_MAIN.length
        return (
          <g key={i}>
            <path d={t.ground} fill={s === 3 ? '#6A5A48' : '#1A2216'} opacity={[0.22, 0.32, 0.22, 0.45][s]} />
            <path d={t.foot} fill="#10160C" opacity={s === 3 ? 0.35 : 0.55} />
            <path d={t.cast} fill="#14200F" opacity={CAST_SHOWN[s] * (bare ? CROWN_SHOWN[t.kind][s] : 1)} />
            <path d={t.sunspots} fill={PALETTE.light[s]} opacity={0.35 - on(s, 3) * 0.35} />
            <path d={t.wood} fill={SNOW} transform="translate(0 -1.2)" opacity={bare ? on(s, 3) * 0.9 : 0} />
            <path d={t.trunk} fill={PALETTE.bark[s]} />
            <path d={t.lichen} fill="none" stroke="#C4C8AE" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
            <path d={t.moss} fill={PALETTE.moss[s]} opacity={1 - on(s, 3) * 0.7} />
            <path d={t.sheen} fill="none" stroke={mix(PALETTE.bark[s], PALETTE.light[s], 0.35)} strokeWidth={1} opacity={0.5} />
            <path d={t.bark} fill="none" stroke={shade(PALETTE.bark[s], 0.65)} strokeWidth={0.5} opacity={0.8} />
            <path d={t.rootShade} fill="#1A140E" opacity={0.3} />
            <path d={t.wood} fill={PALETTE.bark[s]} />
            <g opacity={bare ? CROWN_SHOWN[t.kind][s] : 1}>
              <path d={t.trunkShade} fill="#14100C" opacity={0.22} />
              <path d={t.wood} fill="#14100C" opacity={0.25} />
            </g>
            <path d={t.twigs} fill="none" stroke={shade(PALETTE.bark[s], 1.1)} strokeWidth={0.5} />
            <path d={t.body} fill="#8A7A76" opacity={bare ? on(s, 3) * 0.22 : 0} />
            <g opacity={CROWN_SHOWN[t.kind][s]}>
              <path d={t.back} fill={shade(color, 0.52)} />
              <path d={t.shadow} fill={shade(color, 0.62)} />
              <path d={t.body} fill={shade(color, 0.86)} />
              <path d={t.lower} fill={t.kind === 'maple' ? mix(shade(color, 0.86), MAPLE_LOWER[s], 0.5) : shade(color, 0.76)} />
              <path d={t.hollows} fill={shade(color, 0.48)} opacity={0.7} />
              <path d={t.holes.sky} fill={PALETTE.skyLow[s]} />
              <path d={t.holes.wood} fill={mix(WOOD_SHADOW[s], AIR[s], 0.2)} />
              <path d={t.holes.branch} fill="none" stroke={shade(PALETTE.bark[s], 0.8)} strokeWidth={0.7} strokeLinecap="round" />
              <path d={t.light} fill={color} />
              <path d={t.glint} fill={mix(color, PALETTE.light[s], 0.35)} opacity={0.8} />
              <path d={t.speckDark} fill="none" stroke={t.kind === 'maple' && s === 0 ? '#B8402E' : shade(color, 0.7)} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
              <path d={t.speck} fill="none" stroke={mix(color, PALETTE.light[s], 0.42)} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
              <path d={t.stars} fill={mix(color, PALETTE.light[s], 0.15)} />
              <path d={t.edgeDark} fill="none" stroke={shade(color, 0.55)} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
              <path d={t.edgeLit} fill="none" stroke={mix(color, PALETTE.light[s], 0.5)} strokeWidth={0.9} strokeLinecap="round" opacity={0.55 - on(s, 3) * 0.3} />
              {t.wet && !edge && <path d={t.bounce} fill="none" stroke={mix(PALETTE.waterLow[s], PALETTE.light[s], 0.45)} strokeWidth={1.3} strokeLinecap="round" opacity={BOUNCE[s]} />}
              <path d={t.rim} fill="none" stroke={mix(color, PALETTE.light[s], 0.6)} strokeWidth={1.1} strokeLinecap="round" opacity={0.55 - on(s, 3) * 0.3} />
              <path d={t.bloom} fill="none" stroke="#FFF4F6" strokeWidth={2.4} strokeLinecap="round" opacity={on(s, 0)} />
              <path d={t.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
              {edge && <path d={t.shadow + t.body} fill={AIR[s]} opacity={EDGE_AIR} />}
            </g>
            {edge && <path d={t.trunk + t.wood} fill={AIR[s]} opacity={EDGE_AIR} />}
            <g opacity={on(s, 0)}>
              <path d={CHERRY_CLUSTERS[i].shade} fill="#C88EA0" opacity={0.45} />
              <path d={CHERRY_CLUSTERS[i].stalks} fill="none" stroke="#8A5A50" strokeWidth={0.3} opacity={0.6} />
              <path d={CHERRY_CLUSTERS[i].petals} fill="#FFF0F4" />
              <path d={CHERRY_CLUSTERS[i].eyes} fill="none" stroke="#D86A8A" strokeWidth={0.9} strokeLinecap="round" />
            </g>
          </g>
        )
      })}
    </g>
  )
}

/*
 * Bambuzal (mōsō) à direita: colmos altos e finos, um pouco arqueados, com os nós; no alto, os raminhos com as folhas em
 * leque caído. Na primavera as folhas amarelam (o "outono do bambu", quando os brotos crescem) e os takenoko apontam
 * do chão; no inverno a neve pesa nas folhagens.
 */
const CULMS = Array.from({ length: 17 }, (_, i) => {
  const x = 1182 + i * 6 + (noise(i * 3.3 + 900) - 0.5) * 7
  const h = 140 + noise(i * 2.1 + 901) * 52
  const bow = (noise(i + 902) - 0.35) * 18
  return { c: [[x, 424], [x + bow * 0.1, 424 - h * 0.4], [x + bow * 0.5, 424 - h * 0.75], [x + bow, 424 - h]] as Pt[], r: 1.1 + noise(i + 903) * 1.3, n: i * 37 + 904 }
})
const SPRAYS = CULMS.flatMap(({ c, n }) => [0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t, k) => {
  const from = at(c, t)
  const side = (k + n) % 2 ? 1 : -1
  const end = add(from, [side * (8 + noise(n + k) * 10), 2 + noise(n + k * 3) * 6])
  return { from, end, side, n: n * 11 + k }
}))
const BAMBOO_LEAVES = SPRAYS.flatMap(({ from, end, side, n }) => Array.from({ length: 6 }, (_, j) => {
  const a = add(from, [(end[0] - from[0]) * (0.3 + j * 0.14), (end[1] - from[1]) * (0.3 + j * 0.14)])
  const tip = add(a, polar(7 + noise(n + j) * 5, 90 - side * (20 + noise(n + j * 3) * 50)))
  return { d: leaf(a, tip, 1.3), front: noise(n + j * 7) < 0.45 }
}))
const BAMBOO = {
  culms: CULMS.map(({ c, r }) => limb(c, r, r * 0.45)).join(''),
  sheen: CULMS.map(({ c, r }) => curve(c.map(([x, y]): Pt => [x - r * 0.4, y]))).join(''),
  nodes: CULMS.flatMap(({ c, r }) => samples(13).slice(1, 13).map((t) => {
    const [x, y] = at(c, t)
    return `M${num(x - r * 1.15)} ${num(y)}h${num(r * 2.3)}`
  })).join(''),
  // Anel de pó branco logo abaixo de cada nó, que os colmos novos do mōsō têm.
  bloom: CULMS.filter((_, i) => i % 3 === 0).flatMap(({ c, r }) => samples(13).slice(1, 9).map((t) => {
    const [x, y] = at(c, t)
    return `M${num(x - r * 0.9)} ${num(y + 2)}h${num(r * 1.8)}`
  })).join(''),
  twigs: SPRAYS.map(({ from, end }) => `M${pt(from)}Q${pt([(from[0] + end[0]) / 2, from[1]])} ${pt(end)}`).join(''),
  back: BAMBOO_LEAVES.filter((l) => !l.front).map((l) => l.d).join(''),
  front: BAMBOO_LEAVES.filter((l) => l.front).map((l) => l.d).join(''),
  snow: SPRAYS.filter((_, k) => k % 2 === 0).map(({ from, end, n }) => blob([(from[0] + end[0]) / 2, Math.min(from[1], end[1]) + 1], 5 + noise(n) * 3, 1.8, n, 0.4)).join(''),
  // Brotos (takenoko): cones de bainhas pardas e pintadas saindo do chão.
  // Bainhas secas que ficam presas nos nós de baixo dos colmos, pardas e enroladas na ponta.
  husks: CULMS.filter((_, i) => i % 2 === 1).map(({ c, r }, i) => {
    const [x, y] = at(c, 0.08 + noise(i + 720) * 0.1)
    return `M${num(x - r)} ${num(y)}L${num(x - r * 1.3)} ${num(y - 7)}q${num(r * 0.6)} -1.4 ${num(r * 0.4)} 1.6L${num(x + r)} ${num(y)}Z`
  }).join(''),
  // Folhas velhas que o bambu derruba na primavera, quando a folhagem se renova: um tapete amarelo-palha.
  fallen: Array.from({ length: 50 }, (_, i) => {
    const p: Pt = [1180 + noise(i * 2.1 + 730) * 104, 420 + noise(i * 3.7 + 731) * 9]
    return leaf(p, add(p, polar(3 + noise(i + 732) * 2, noise(i * 5 + 733) * 360)), 0.6)
  }).join(''),
  shoots: [[1196, 426, 9], [1224, 427, 12], [1252, 425, 8]].map(([x, y, h]) => `M${x - h * 0.3} ${y}Q${x - h * 0.2} ${y - h * 0.6} ${x} ${y - h}Q${x + h * 0.25} ${y - h * 0.55} ${x + h * 0.3} ${y}Z`).join(''),
  sheaths: [[1196, 426, 9], [1224, 427, 12], [1252, 425, 8]].map(([x, y, h]) => `M${num(x - h * 0.26)} ${num(y - h * 0.3)}Q${x} ${num(y - h * 0.2)} ${num(x + h * 0.26)} ${num(y - h * 0.34)}M${num(x - h * 0.16)} ${num(y - h * 0.62)}Q${x} ${num(y - h * 0.55)} ${num(x + h * 0.16)} ${num(y - h * 0.66)}`).join(''),
}
const BAMBOO_CULM = ['#88A252', '#6E9040', '#7E9444', '#72884E']
const BAMBOO_LEAF = ['#C2BC62', '#5A8C3A', '#6A8E3E', '#5A7C46']

// Bambuzal: folhas de trás, colmos com o brilho e os nós, raminhos, folhas da frente, a neve e os brotos da primavera.
function Bamboo({ s }: { s: Season }) {
  return (
    <g>
      <path d={BAMBOO.back} fill={shade(BAMBOO_LEAF[s], 0.72)} />
      <path d={BAMBOO.fallen} fill="#D8C070" opacity={[0.9, 0.3, 0.4, 0][s]} />
      <path d={BAMBOO.culms} fill={BAMBOO_CULM[s]} />
      <path d={BAMBOO.husks} fill="#A08458" />
      <path d={BAMBOO.sheen} fill="none" stroke={mix(BAMBOO_CULM[s], PALETTE.light[s], 0.5)} strokeWidth={0.6} opacity={0.6} />
      <path d={BAMBOO.nodes} fill="none" stroke={mix(BAMBOO_CULM[s], '#E8E4C8', 0.45)} strokeWidth={0.7} />
      <path d={BAMBOO.bloom} fill="none" stroke="#E8ECE0" strokeWidth={1.4} opacity={0.5} />
      <path d={BAMBOO.twigs} fill="none" stroke={shade(BAMBOO_CULM[s], 0.8)} strokeWidth={0.5} />
      <path d={BAMBOO.front} fill={BAMBOO_LEAF[s]} />
      <path d={BAMBOO.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
      <g opacity={on(s, 0)}>
        <path d={BAMBOO.shoots} fill="#7A5A3A" />
        <path d={BAMBOO.sheaths} fill="none" stroke="#4A3626" strokeWidth={0.6} />
      </g>
    </g>
  )
}

/*
 * Margem norte: o barranco baixo de terra e musgo que desce até a água em y 432 (atrás do pavilhão, x 640 a 872, só
 * aparece entre as estacas do Sōsei). No chão, as folhas caídas de cada estação: pétalas sob as cerejeiras na
 * primavera, folhas de bordo e de ginkgo no outono, e a neve no inverno.
 */
const bankTop = (x: number) => 414 + 8 * fbm(x / 50, 61)
const BANK_LINE = Array.from({ length: 131 }, (_, i): Pt => [-10 + i * 10, bankTop(-10 + i * 10)])
const BANK_D = `M${BANK_LINE.map(pt).join('L')}L${W + 10} 435${Array.from({ length: 66 }, (_, i) => `L${num(W + 10 - i * 20)} ${num(432.5 + noise(i * 1.7 + 60) * 2)}`).join('')}L-10 435Z`
// Musgo: pontos claros e escuros espalhados pelo barranco, mais densos no alto.
const MOSS_DOTS = Array.from({ length: 1400 }, (_, i): Pt => {
  const x = -10 + noise(i * 1.31 + 70) * (W + 20)
  return [x, bankTop(x) + 1 + noise(i * 2.17 + 71) ** 1.5 * (432 - bankTop(x))]
})
const MOSS_LIGHT = MOSS_DOTS.filter((_, i) => i % 3 === 0).map(dot).join('')
const MOSS_DARK = MOSS_DOTS.filter((_, i) => i % 3 === 1).map(dot).join('')
// Raízes expostas que descem pelo barranco até a água, e a linha molhada rente ao lago.
const ROOTS = Array.from({ length: 26 }, (_, i) => {
  const x = noise(i * 3.9 + 72) * W
  const y = bankTop(x) + 2
  return `M${num(x)} ${num(y)}q${num((noise(i + 73) - 0.5) * 8)} ${num((432 - y) * 0.5)} ${num((noise(i * 2 + 74) - 0.5) * 14)} ${num(432 - y)}`
}).join('')
// Face de terra do barranco onde o musgo não pega: as camadas de argila e cascalho em linhas onduladas, os sulcos
// que a chuva cava descendo para a água, e os seixos arredondados na linha d'água, com a luz no alto.
const STRATA = [0.45, 0.62, 0.8].map((k, j) => `M-10 ${num(bankTop(-10) + (432 - bankTop(-10)) * k)}${Array.from({ length: 65 }, (_, i) => {
  const x = -10 + i * 20
  return `L${num(x)} ${num(bankTop(x) + (432 - bankTop(x)) * k + (noise(i * 1.9 + j * 40 + 160) - 0.5) * 1.6)}`
}).join('')}`)
const RILLS = Array.from({ length: 40 }, (_, i) => {
  const x = noise(i * 2.7 + 170) * W
  const y = bankTop(x) + 3 + noise(i + 171) * 4
  return `M${num(x)} ${num(y)}q${num((noise(i * 3 + 172) - 0.5) * 3)} ${num((432 - y) * 0.5)} ${num((noise(i * 5 + 173) - 0.5) * 4)} ${num(432 - y - 0.5)}`
}).join('')
const PEBBLES = Array.from({ length: 110 }, (_, i): [Pt, number] => [[-10 + noise(i * 3.3 + 180) * (W + 20), 429.5 + noise(i * 1.7 + 181) * 3], 0.9 + noise(i * 2.3 + 182) * 1.6])
const PEBBLE_D = PEBBLES.map(([p, r]) => oval(p, r * 1.4, r * 0.8)).join('')
const PEBBLE_LIT = PEBBLES.map(([[x, y], r]) => oval([x - r * 0.3, y - r * 0.35], r * 0.7, r * 0.3)).join('')
// Pinhas caídas sob os pinheiros: o corpo pardo e as escamas abertas em riscos.
const CONES = [398, 520, 334, 934, 966, 1110, 1124, 160].flatMap((x, k) => Array.from({ length: 4 }, (_, j): Pt => [x + (noise(k * 9 + j + 190) - 0.5) * 50, bankTop(x) + 2 + noise(k * 9 + j * 3 + 191) * 6]))
const CONE_D = CONES.map((p) => oval(p, 1.7, 1.1)).join('')
const CONE_SCALES = CONES.map(([x, y]) => `M${num(x - 1.2)} ${num(y - 0.3)}h2.4M${num(x - 1)} ${num(y + 0.4)}h2`).join('')
// Neve do chão: cobre o alto do barranco, com a borda de baixo irregular e a sombra azulada embaixo dela.
const BANK_SNOW_EDGE = BANK_LINE.map(([x, y], i): Pt => [x, y + 5 + noise(i * 2.3 + 75) * 8])
const BANK_SNOW = `M${BANK_LINE.map(([x, y]) => pt([x, y - 1.2])).join('L')}L${[...BANK_SNOW_EDGE].reverse().map(pt).join('L')}Z`
// Manchas de musgo de duas espécies (o haigoke rasteiro, claro, e o sugigoke, mais escuro) ao longo do barranco.
const MOSS_PATCHES = [0, 1].map((k) => Array.from({ length: 22 }, (_, i) => {
  const x = -10 + noise(i * 4.3 + k * 50 + 76) * (W + 20)
  return blob([x, bankTop(x) + 3 + noise(i * 2.2 + k * 50) * 5], 8 + noise(i * 3.1 + k * 50) * 12, 1.8 + noise(i * 1.7 + k * 50) * 1.6, i * 7 + k * 300, 0.4)
}).join(''))
const BANK_SNOW_SHADE = `M${BANK_SNOW_EDGE.map(pt).join('L')}`
// Folhas caídas em volta de x (espalhadas em w px), no alto do barranco.
const litter = (x: number, w: number, k: number, seed: number) => Array.from({ length: k }, (_, j) => {
  const px = x + (noise(seed + j * 1.3) - 0.5) * w
  return dot([px, bankTop(px) + 1 + noise(seed + j * 2.9) * 9])
}).join('')
const PETALS = litter(494, 120, 50, 80) + litter(560, 90, 40, 81)
const FALLEN_RED = litter(444, 90, 40, 82) + litter(906, 80, 34, 83) + litter(1166, 90, 36, 84) + litter(236, 70, 26, 85)
const FALLEN_GOLD = litter(1040, 120, 60, 86) + litter(1000, 80, 30, 87) + litter(1124, 90, 30, 88)
// Agulhas secas sob os pinheiros-negros, o ano todo.
const NEEDLE_LITTER = [398, 934, 1110].map((x, k) => Array.from({ length: 30 }, (_, j) => {
  const px = x + (noise(k * 50 + j * 1.9) - 0.5) * 60
  return `M${num(px)} ${num(bankTop(px) + 1 + noise(k * 50 + j * 3.1) * 10)}l${num((noise(k * 50 + j) - 0.5) * 5)} ${num((noise(k * 50 + j * 7) - 0.5) * 2)}`
}).join('')).join('')
// Tufos de sugigoke, o musgo em estrelinhas dos jardins de Quioto, no alto do barranco.
const STAR_MOSS = Array.from({ length: 150 }, (_, i) => {
  const x = -10 + noise(i * 2.71 + 91) * (W + 20)
  const y = bankTop(x) + 1.5 + noise(i * 1.33 + 92) * 6
  return [0, 60, 120].map((a) => `M${pt(add([x, y], polar(1.6, a)))}L${pt(add([x, y], polar(1.6, a + 180)))}`).join('')
}).join('')
/*
 * Gelo fino que prende na beira do lago nas manhãs de inverno: uma faixa clara e translúcida rente às pedras, com as
 * rachaduras.
 */
const SHORE_ICE = `M-10 431${Array.from({ length: 33 }, (_, i) => `L${num(i * 40 + 10)} ${num(431 + noise(i * 2.2 + 93) * 1.5)}`).join('')}L${W + 10} 431V${438}${Array.from({ length: 33 }, (_, i) => `L${num(W - i * 40)} ${num(435.5 + noise(i * 3.4 + 94) * 3)}`).join('')}L-10 437Z`
const ICE_CRACKS = Array.from({ length: 40 }, (_, i) => `M${num(noise(i * 1.7 + 95) * W)} ${num(432.5 + noise(i + 96) * 2)}l${num((noise(i * 2 + 97) - 0.5) * 10)} ${num(1 + noise(i * 3 + 98) * 2.5)}`).join('')

// Barranco: terra e musgo com a textura, as raízes, as folhas caídas da estação e a neve.
function Bank({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={BANK_D} fill={def.url('kk-hills-bank')} />
      <path d={MOSS_PATCHES[0]} fill={mix(PALETTE.moss[s], '#B8C860', 0.25)} opacity={0.8} />
      <path d={MOSS_PATCHES[1]} fill={shade(PALETTE.moss[s], 0.78)} opacity={0.8} />
      <path d={MOSS_DARK} fill="none" stroke={shade(PALETTE.moss[s], 0.7)} strokeWidth={2} strokeLinecap="round" opacity={0.7} />
      <path d={MOSS_LIGHT} fill="none" stroke={mix(PALETTE.moss[s], PALETTE.light[s], 0.3)} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
      <path d={STRATA.join('')} fill="none" stroke="#2E2820" strokeWidth={0.6} opacity={0.35} />
      <path d={STRATA[1]} fill="none" stroke={mix('#8A7458', PALETTE.light[s], 0.3)} strokeWidth={0.5} transform="translate(0 -0.8)" opacity={0.3} />
      <path d={RILLS} fill="none" stroke="#28221A" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
      <path d={ROOTS} fill="none" stroke={shade(PALETTE.bark[s], 0.7)} strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
      <path d={PEBBLE_D} fill={mix(PALETTE.rock[s], '#6A6050', 0.4)} />
      <path d={PEBBLE_LIT} fill={mix(PALETTE.rock[s], PALETTE.light[s], 0.45)} opacity={0.7} />
      <path d={CONE_D} fill="#7A5434" />
      <path d={CONE_SCALES} fill="none" stroke="#4A3220" strokeWidth={0.4} />
      <path d={STAR_MOSS} fill="none" stroke={mix(PALETTE.moss[s], PALETTE.light[s], 0.2)} strokeWidth={0.6} opacity={[0.7, 0.9, 0.6, 0][s]} />
      <path d={NEEDLE_LITTER} fill="none" stroke="#8A6A44" strokeWidth={0.6} opacity={0.7} />
      <path d={PETALS} fill="none" stroke="#F8DCE4" strokeWidth={1.8} strokeLinecap="round" opacity={on(s, 0)} />
      <path d={FALLEN_RED} fill="none" stroke="#C83A20" strokeWidth={2} strokeLinecap="round" opacity={on(s, 2)} />
      <path d={FALLEN_GOLD} fill="none" stroke="#EEBE30" strokeWidth={2} strokeLinecap="round" opacity={on(s, 2)} />
      <g opacity={on(s, 3)}>
        <path d={BANK_SNOW} fill={SNOW} />
        <path d={BANK_SNOW_SHADE} fill="none" stroke={SNOW_SHADE} strokeWidth={1.6} opacity={0.8} />
        <path d={SHORE_ICE} fill="#DCE6EE" opacity={0.55} />
        <path d={ICE_CRACKS} fill="none" stroke="#A8B8C6" strokeWidth={0.5} />
      </g>
    </g>
  )
}

/*
 * Samambaias ao pé das pedras e das árvores: base, tamanho, abertura e se é perene (urajiro, verde até sob a neve) ou
 * caduca (amarela no outono, seca e rente no inverno). Na primavera, os brotos enrolados (zenmai) apontam no meio.
 */
const FERNS: [number, number, number, number][] = [
  [352, 426, 16, 1], [428, 428, 14, 0], [540, 429, 15, 1], [598, 431, 12, 0], [900, 430, 14, 1], [988, 428, 16, 0],
  [1036, 427, 13, 1], [1100, 428, 15, 0], [1186, 428, 14, 1], [80, 426, 14, 0], [172, 427, 15, 1], [262, 426, 13, 0],
]
const FRONDS = FERNS.map(([x, y, size], i) => {
  const rachis = Array.from({ length: 5 }, (_, k): Pt[] => {
    const deg = -150 + k * 30 + (noise(i * 5 + k) - 0.5) * 14
    const droop = deg < -90 ? -26 : 26
    const base: Pt = [x, y]
    return [base, add(base, polar(size * 0.5, deg)), add(base, polar(size * 0.9, deg + droop * 0.6)), add(base, polar(size, deg + droop * 1.6))]
  })
  return {
    stems: rachis.map(curve).join(''),
    pinnae: rachis.map((c) => samples(9).slice(1).map((t) => {
      const [px, py] = at(c, t)
      const len = size * 0.24 * (1 - t * 0.75)
      const { nx, ny, tx, ty } = frame(c, Math.min(0.99, t))
      return [-1, 1].map((k) => `M${num(px)} ${num(py)}l${num(nx * k * len + tx * len * 0.4)} ${num(ny * k * len + ty * len * 0.4)}`).join('')
    }).join('')).join(''),
    curl: `M${x + 1} ${y}q-0.6 ${num(-size * 0.4)} 2 ${num(-size * 0.5)}a1.6 1.6 0 1 1 -0.6 2.4`,
    snow: oval([x, y - size * 0.55], size * 0.6, size * 0.16),
  }
})
const FERN_GREEN = ['#7EA848', '#4E8236', '#B49A48', '#7A6A50']
const FERN_EVER = ['#5E8C3E', '#447634', '#557638', '#4E6E40']

function Ferns({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      {FRONDS.map((f, i) => {
        const color = (FERNS[i][3] ? FERN_EVER : FERN_GREEN)[s]
        return (
          <g key={i} stroke={color} opacity={FERNS[i][3] || s < 3 ? 1 : 0.45}>
            <path d={f.stems} strokeWidth={0.7} />
            <path d={f.pinnae} strokeWidth={0.9} />
            <path d={f.curl} stroke="#9AB860" strokeWidth={0.9} opacity={on(s, 0)} />
            <path d={f.snow} fill={SNOW} stroke="none" opacity={on(s, 3) * 0.9} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Sasa (kumazasa) no chão da mata: tufos de folhas largas e pontudas. No inverno a borda das folhas seca e fica branca
 * (o kumadori que dá o nome), e a neve assenta por cima.
 */
const SASA_AT: Pt[] = [[340, 424], [372, 422], [462, 425], [612, 427], [870, 426], [1000, 424], [1074, 424], [1128, 423], [1236, 424], [40, 422], [150, 424], [286, 423]]
const SASA = SASA_AT.flatMap(([x, y], i) => Array.from({ length: 11 }, (_, j) => {
  const a: Pt = [x + (noise(i * 13 + j) - 0.5) * 18, y - noise(i * 7 + j * 3) * 8]
  return leaf(a, add(a, polar(7 + noise(i + j * 5) * 5, -165 + noise(i * 3 + j) * 150)), 1.9)
})).join('')
const SASA_SNOW = SASA_AT.map(([x, y], i) => oval([x, y - 6], 8 + noise(i + 140) * 4, 2.2)).join('')
const SASA_COLOR = ['#6E9A42', '#4A7A32', '#5A7A38', '#557038']

function Sasa({ s }: { s: Season }) {
  return (
    <g>
      <path d={SASA} fill={SASA_COLOR[s]} />
      <path d={SASA_SNOW} fill={SNOW} opacity={on(s, 3) * 0.9} />
      <path d={SASA} fill="none" stroke="#F2EEDC" strokeWidth={0.5} opacity={on(s, 3) * 0.9} />
      <path d={SASA} fill="none" stroke={mix(SASA_COLOR[s], PALETTE.light[s], 0.4)} strokeWidth={0.3} opacity={1 - on(s, 3)} />
    </g>
  )
}

/*
 * Yamabuki (kerria) na beira: moitas de varas finas e verdes que se arqueiam até quase tocar o chão. Na primavera se
 * cobrem de flores amarelo-ouro; no outono as folhas amarelam; no inverno as varas nuas continuam verdes, com neve.
 */
const YAMABUKI = ([[334, 425], [1032, 426], [148, 424]] as Pt[]).map(([x, y], i) => {
  const canes = Array.from({ length: 11 }, (_, k): Pt[] => {
    const side = k % 2 ? 1 : -1
    const h = 14 + noise(i * 30 + k) * 10
    const reach = side * (6 + noise(i * 30 + k * 3) * 14)
    return [[x + side * k * 0.4, y], [x + reach * 0.2, y - h * 1.2], [x + reach * 0.8, y - h * 1.1], [x + reach * 1.15, y - h * 0.35]]
  })
  const along = (count: number, seed: number, t0: number) =>
    canes.flatMap((c, k) => Array.from({ length: count }, (_, j) => dot(at(c, t0 + (1 - t0) * noise(seed + k * 11 + j))))).join('')
  return { canes: canes.map(curve).join(''), leaves: along(5, i * 70, 0.3), flowers: along(4, i * 70 + 5, 0.4), snow: along(1, i * 70 + 9, 0.35) }
})
const YAMABUKI_CANE = ['#6A9A3A', '#4E7E30', '#7A8A3A', '#5E8A3A']
const YAMABUKI_LEAF = ['#8ABE50', '#4E8A36', '#D8B840', '#5E8A3A']

function Yamabuki({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      {YAMABUKI.map((b, i) => (
        <g key={i}>
          <path d={b.canes} stroke={YAMABUKI_CANE[s]} strokeWidth={0.6} />
          <path d={b.leaves} stroke={YAMABUKI_LEAF[s]} strokeWidth={2.2} opacity={1 - on(s, 3)} />
          <path d={b.flowers} stroke="#F4C41E" strokeWidth={2.6} opacity={on(s, 0)} />
          <path d={b.snow} stroke={SNOW} strokeWidth={2.4} opacity={on(s, 3)} />
        </g>
      ))}
    </g>
  )
}

/*
 * Hortênsias (ajisai) na sombra da beira: a moita de folhas largas e as cabeças de flor, azul-violeta ou rosa na época
 * das chuvas; no outono as cabeças ficam cor de antiguidade e no inverno secam pardas na haste, com neve por cima. Na
 * primavera só as folhas novas.
 */
const AJISAI = ([[458, 427, 14], [1092, 427, 16], [256, 426, 13]] as [number, number, number][]).map(([x, y, r], i) => {
  const heads = Array.from({ length: 6 }, (_, k): Pt => [x + (noise(i * 40 + k * 3) - 0.5) * r * 1.6, y - r * (0.6 + noise(i * 40 + k * 5) * 0.5)])
  return {
    leaves: Array.from({ length: 14 }, (_, k) => blob(add([x, y - r * 0.4], polar(r * (0.45 + noise(i * 40 + k) * 0.5), -180 + k * 13.8)), 3.6, 2.3, i * 40 + k, 0.3)).join(''),
    heads: heads.map((p, k) => blob(p, 3.4, 2.9, i * 40 + k + 20, 0.25)).join(''),
    florets: heads.flatMap(([hx, hy], k) => Array.from({ length: 5 }, (_, j) => dot([hx + (noise(i * 90 + k * 7 + j) - 0.5) * 5, hy + (noise(i * 90 + k * 7 + j * 3) - 0.6) * 4]))).join(''),
    snow: heads.map(([hx, hy], k) => blob([hx, hy - 2.2], 2.8, 1.2, i * 40 + k + 30, 0.3)).join(''),
  }
})
const AJISAI_SUMMER = ['#6A7ECC', '#8A6EC0', '#D88AB0']
const AJISAI_HEAD = ['#B8D088', '#6A7ECC', '#A88A80', '#8A7460']
const AJISAI_LEAF = ['#8CB858', '#4A7E36', '#7A7A3A', '#5A5A3A']

function Ajisai({ s }: { s: Season }) {
  return (
    <g>
      {AJISAI.map((b, i) => {
        const head = s === 1 ? AJISAI_SUMMER[i] : AJISAI_HEAD[s]
        return (
          <g key={i}>
            <path d={b.leaves} fill={AJISAI_LEAF[s]} opacity={[0.75, 1, 0.9, 0.2][s]} />
            <path d={b.leaves} fill="none" stroke={shade(AJISAI_LEAF[s], 0.7)} strokeWidth={0.4} opacity={1 - on(s, 3)} />
            <g opacity={[0, 1, 0.9, 0.8][s]}>
              <path d={b.heads} fill={head} />
              <path d={b.florets} fill="none" stroke={mix(head, '#FFFFFF', 0.4)} strokeWidth={1.2} strokeLinecap="round" />
            </g>
            <path d={b.snow} fill={SNOW} opacity={on(s, 3)} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Nanten (o "que vira a desgraça") junto às pedras: varas retas com os leques de folíolos no alto, flores brancas em
 * cacho no verão, bagas vermelhas do outono ao inverno e as folhas que avermelham no frio; a neve sobre o vermelho é a
 * imagem do inverno nos jardins de Quioto.
 */
const NANTEN = ([[922, 428, 22], [1182, 427, 20], [54, 425, 18]] as [number, number, number][]).map(([x, y, h], i) => {
  const tops = Array.from({ length: 5 }, (_, k): Pt => [x + (k - 2) * 3 + (noise(i * 20 + k) - 0.5) * 3, y - h * (0.7 + noise(i * 20 + k * 3) * 0.3)])
  const cluster = (seed: number) => tops.filter((_, k) => k % 2 === 0).flatMap(([tx, ty], k) =>
    Array.from({ length: 8 }, (_, j) => dot([tx + (noise(seed + k * 9 + j) - 0.5) * 5, ty + 2 + noise(seed + k * 9 + j * 2) * 5]))).join('')
  return {
    canes: tops.map(([tx, ty], k) => `M${num(x + (k - 2) * 2.2)} ${y}L${num(tx)} ${num(ty)}`).join(''),
    leaves: tops.flatMap(([tx, ty], k) => Array.from({ length: 9 }, (_, j) => {
      const a: Pt = [tx, ty + j * 1.3]
      return leaf(a, add(a, polar(5 + noise(i * 40 + k * 9 + j) * 2, -170 + j * 20 + (noise(i * 40 + k + j * 3) - 0.5) * 14)), 1.1)
    })).join(''),
    berries: cluster(i * 60),
    flowers: cluster(i * 60 + 30),
    snow: tops.map(([tx, ty], k) => oval([tx, ty - 1.5], 3.2, 1.2 + noise(i * 20 + k * 7) * 0.6)).join(''),
  }
})
const NANTEN_LEAF = ['#7A9A48', '#4E7E36', '#B0502C', '#A8322A']

function Nanten({ s }: { s: Season }) {
  return (
    <g>
      {NANTEN.map((b, i) => (
        <g key={i}>
          <path d={b.canes} fill="none" stroke={shade(PALETTE.bark[s], 1.2)} strokeWidth={0.6} />
          <path d={b.leaves} fill={NANTEN_LEAF[s]} />
          <path d={b.flowers} fill="none" stroke="#F6F2E2" strokeWidth={1.4} strokeLinecap="round" opacity={on(s, 1)} />
          <path d={b.berries} fill="none" stroke="#D8281E" strokeWidth={1.8} strokeLinecap="round" opacity={[0, 0, 0.9, 1][s]} />
          <path d={b.snow} fill={SNOW} opacity={on(s, 3)} />
        </g>
      ))}
    </g>
  )
}

/*
 * Camélia (yabutsubaki): arvoreta de folha escura e lustrosa na margem, com os reflexos de luz nas folhas. Floresce
 * vermelha de miolo amarelo do inverno à primavera, e as flores caem inteiras: no chão, e na neve, as manchas vermelhas.
 */
const TSUBAKI_AT: Pt = [1134, 427]
const TSUBAKI_LUMPS = Array.from({ length: 8 }, (_, k): Pt => add([TSUBAKI_AT[0], TSUBAKI_AT[1] - 30], polar(k ? 9 + noise(k + 600) * 4 : 0, k * 45 + noise(k + 601) * 20)))
const TSUBAKI = {
  trunk: limb([TSUBAKI_AT, [TSUBAKI_AT[0] - 1, TSUBAKI_AT[1] - 8], [TSUBAKI_AT[0] + 1, TSUBAKI_AT[1] - 14], [TSUBAKI_AT[0], TSUBAKI_AT[1] - 22]], 1.6, 1),
  shadow: TSUBAKI_LUMPS.map(([x, y], k) => blob([x, y + 3], 8, 6.4, k + 610, 0.3)).join(''),
  body: TSUBAKI_LUMPS.map((p, k) => blob(p, 7.6, 6, k + 620, 0.3)).join(''),
  glints: TSUBAKI_LUMPS.flatMap(([x, y], k) => [0, 1, 2].map((j) => `M${num(x + (noise(k * 9 + j + 630) - 0.5) * 10)} ${num(y - 2 - noise(k * 9 + j + 640) * 4)}l1.6 -0.8`)).join(''),
  flowers: TSUBAKI_LUMPS.flatMap(([x, y], k) => [0, 1].map((j) => dot([x + (noise(k * 5 + j + 650) - 0.5) * 11, y + (noise(k * 5 + j + 660) - 0.5) * 8]))).join(''),
  hearts: TSUBAKI_LUMPS.map(([x, y], k) => dot([x + (noise(k * 5 + 650) - 0.5) * 11, y + (noise(k * 5 + 660) - 0.5) * 8])).join(''),
  fallen: litter(TSUBAKI_AT[0], 40, 9, 670),
  snow: TSUBAKI_LUMPS.filter(([, y]) => y < TSUBAKI_AT[1] - 30).map(([x, y], k) => blob([x, y - 4.5], 6, 2, k + 680, 0.3)).join(''),
}
const TSUBAKI_SHOWN = [0.8, 0, 0, 1]

function Tsubaki({ s }: { s: Season }) {
  return (
    <g>
      <path d={TSUBAKI.trunk} fill={shade(PALETTE.bark[s], 1.2)} />
      <path d={TSUBAKI.shadow} fill="#1E3220" />
      <path d={TSUBAKI.body} fill={['#3A5A32', '#2E4E2A', '#34502E', '#2E4A2E'][s]} />
      <path d={TSUBAKI.glints} fill="none" stroke={mix('#A8C098', PALETTE.light[s], 0.4)} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
      <g fill="none" strokeLinecap="round" opacity={TSUBAKI_SHOWN[s]}>
        <path d={TSUBAKI.flowers} stroke="#C8182A" strokeWidth={3} />
        <path d={TSUBAKI.hearts} stroke="#F2D040" strokeWidth={1} />
        <path d={TSUBAKI.fallen} stroke="#B81828" strokeWidth={2.6} />
      </g>
      <path d={TSUBAKI.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Susuki (capim-dos-pampas japonês) nas pontas do barranco: touceiras de folhas finas arqueadas; no outono sobem as
 * plumas prateadas que pegam a luz, e no inverno ficam secas, cor de palha.
 */
const SUSUKI = ([[372, 429], [956, 430], [1242, 428], [196, 427]] as Pt[]).map(([x, y], i) => {
  const plumes = Array.from({ length: 6 }, (_, k) => {
    const top: Pt = [x + (k - 2.5) * 3 + (noise(i * 50 + k * 7) - 0.5) * 3, y - 22 - noise(i * 50 + k * 3) * 8]
    return { stalk: `M${num(x + (k - 2.5))} ${y}Q${num(x + (k - 2.5) * 1.5)} ${num(y - 12)} ${pt(top)}`, plume: leaf(top, add(top, polar(7 + noise(i * 50 + k) * 3, -70 - (k - 2.5) * 12)), 1.7) }
  })
  return {
    blades: Array.from({ length: 16 }, (_, k) => {
      const lean = (k / 15 - 0.5) * 2
      const h = 14 + noise(i * 50 + k) * 10
      return `M${num(x + lean * 2)} ${y}Q${num(x + lean * h * 0.4)} ${num(y - h)} ${num(x + lean * h * 0.9)} ${num(y - h * 0.55)}`
    }).join(''),
    stalks: plumes.map((p) => p.stalk).join(''),
    plumes: plumes.map((p) => p.plume).join(''),
  }
})
const SUSUKI_BLADE = ['#8AB458', '#5A8E3C', '#C0A050', '#C8B890']
const SUSUKI_PLUME = [0, 0, 1, 0.8]

function Susuki({ s }: { s: Season }) {
  return (
    <g>
      {SUSUKI.map((b, i) => (
        <g key={i}>
          <path d={b.blades} fill="none" stroke={SUSUKI_BLADE[s]} strokeWidth={0.7} strokeLinecap="round" />
          <g opacity={SUSUKI_PLUME[s]}>
            <path d={b.stalks} fill="none" stroke={shade(SUSUKI_BLADE[s], 0.9)} strokeWidth={0.5} />
            <path d={b.plumes} fill={s === 3 ? '#D8CCB0' : '#ECDCC4'} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Hagi (lespedeza), a flor do fim do verão: touceira de varas finas e arqueadas como chafariz, folhinhas trifoliadas e,
 * em agosto e setembro, os cachos de florzinhas magenta nas pontas pendentes. Depois das folhas, no inverno, as varas são
 * cortadas rente e só ficam os tocos.
 */
const HAGI = ([[352, 428, 26], [1102, 429, 24], [70, 426, 22]] as [number, number, number][]).map(([x, y, h], i) => {
  const wands = Array.from({ length: 13 }, (_, k): Pt[] => {
    const u = k / 12 - 0.5
    const reach = u * h * (1.6 + noise(i * 40 + k) * 0.6)
    const top = h * (0.75 + noise(i * 40 + k * 3) * 0.35) * (1 - Math.abs(u) * 0.5)
    return [[x + u * 3, y], [x + reach * 0.25, y - top * 1.15], [x + reach * 0.85, y - top * 0.95], [x + reach * 1.1, y - top * 0.35]]
  })
  const along = (count: number, t0: number, seed: number) => wands.flatMap((c, k) => Array.from({ length: count }, (_, j) => at(c, t0 + (1 - t0) * noise(seed + k * 7 + j))))
  return {
    wands: wands.map(curve).join(''),
    leaves: along(6, 0.2, i * 90).map((p, j) => [-1, 0, 1].map((k) => oval(add(p, polar(1.2, -90 + k * 60 + j * 13)), 0.9, 0.6)).join('')).join(''),
    flowers: along(5, 0.55, i * 90 + 50).map(dot).join(''),
    stubs: Array.from({ length: 9 }, (_, k) => `M${num(x + (k - 4) * 1.6)} ${y}l${num((k - 4) * 0.4)} ${num(-2.5 - noise(i * 40 + k) * 2)}`).join(''),
  }
})
const HAGI_LEAF = ['#8ABA5A', '#5E9440', '#B8A048', '#000000']

function Hagi({ s }: { s: Season }) {
  return (
    <g>
      {HAGI.map((b, i) => (
        <g key={i}>
          <g opacity={1 - on(s, 3)}>
            <path d={b.wands} fill="none" stroke={s === 2 ? '#8A6A40' : '#6A7A3A'} strokeWidth={0.5} />
            <path d={b.leaves} fill={HAGI_LEAF[s]} />
            <path d={b.flowers} fill="none" stroke="#C8508A" strokeWidth={1.7} strokeLinecap="round" opacity={[0, 0.95, 0.5, 0][s]} />
          </g>
          <path d={b.stubs} fill="none" stroke="#8A7A5A" strokeWidth={0.6} opacity={on(s, 3)} />
        </g>
      ))}
    </g>
  )
}

/*
 * Dōdan-tsutsuji (enkianthus): arbusto ereto de galhos em verticilo, com as folhas em roseta só nas pontas. Na
 * primavera pendem os sininhos brancos; no verão é verde-claro; no outono fica o vermelho mais vivo do jardim; no inverno,
 * a rede fina de galhos nus, com a neve nas forquilhas.
 */
const DODAN = ([[540, 429, 22], [1000, 430, 20], [176, 426, 18]] as [number, number, number][]).map(([x, y, h], i) => {
  const tips: Pt[] = []
  const branches = Array.from({ length: 5 }, (_, k) => {
    const fork: Pt = [x + (k - 2) * 2.4, y - h * (0.35 + noise(i * 30 + k) * 0.15)]
    const ends = [-1, 0, 1].map((j): Pt => [fork[0] + j * (3 + noise(i * 30 + k * 3 + j) * 3) + (k - 2) * 1.6, fork[1] - h * (0.4 + noise(i * 30 + k + j * 7) * 0.25)])
    tips.push(...ends)
    return `M${num(x + (k - 2))} ${y}L${pt(fork)}${ends.map((e) => `M${pt(fork)}L${pt(e)}`).join('')}`
  })
  return {
    branches: branches.join(''),
    rosettes: tips.map((p, k) => [0, 1, 2, 3, 4].map((j) => leaf(p, add(p, polar(3.2, -90 + (j - 2) * 42 + noise(i * 50 + k) * 20)), 0.9)).join('')).join(''),
    bells: tips.filter((_, k) => k % 2 === 0).map(([tx, ty], k) => [-1, 1].map((j) => `M${num(tx + j * 1.4)} ${num(ty + 1)}v${num(0.6 + noise(i * 60 + k + j) * 0.6)}`).join('')).join(''),
    snow: tips.filter((_, k) => k % 2 === 0).map(([tx, ty]) => oval([tx, ty + 3], 2, 0.6)).join(''),
  }
})
const DODAN_LEAF = ['#A8D070', '#6AA048', '#E02A18', '#000000']

function Dodan({ s }: { s: Season }) {
  return (
    <g>
      {DODAN.map((b, i) => (
        <g key={i}>
          <path d={b.branches} fill="none" stroke={mix(PALETTE.bark[s], '#8A6A5A', 0.4)} strokeWidth={0.55} />
          <path d={b.rosettes} fill={DODAN_LEAF[s]} opacity={1 - on(s, 3)} />
          <path d={b.rosettes} fill={PALETTE.light[s]} transform="translate(-0.4 -0.5)" opacity={(1 - on(s, 3)) * 0.18} />
          <path d={b.bells} fill="none" stroke="#FFF8EC" strokeWidth={1.2} strokeLinecap="round" opacity={on(s, 0)} />
          <path d={b.snow} fill={SNOW} opacity={on(s, 3) * 0.9} />
        </g>
      ))}
    </g>
  )
}

/*
 * Higanbana (lírio-aranha vermelho), que brota de repente na beira no equinócio de outono: hastes nuas com a coroa de
 * pétalas recurvadas e os estames longos. As folhas, fitas verde-escuras de nervura prateada, só saem depois das flores
 * e atravessam o inverno até a primavera; no verão não se vê nada.
 */
const HIGANBANA = ([[214, 428], [430, 430], [1018, 431], [1158, 430], [118, 427]] as Pt[]).map(([x, y], i) => {
  const heads = Array.from({ length: 5 }, (_, k): Pt => [x + (k - 2) * 3.4 + (noise(i * 20 + k) - 0.5) * 2, y - 13 - noise(i * 20 + k * 3) * 6])
  return {
    stalks: heads.map(([hx, hy], k) => `M${num(x + (k - 2) * 1.2)} ${y}Q${num(hx)} ${num((y + hy) / 2)} ${num(hx)} ${num(hy)}`).join(''),
    petals: heads.map(([hx, hy], k) => Array.from({ length: 6 }, (_, j) => {
      const a = -90 + (j - 2.5) * 34 + noise(i * 30 + k + j) * 10
      return `M${num(hx)} ${num(hy)}q${pt(polar(2.6, a - 20))} ${pt(polar(3.6, a))}`
    }).join('')).join(''),
    stamens: heads.map(([hx, hy]) => [-50, -20, 10, 40].map((a) => `M${num(hx)} ${num(hy)}l${pt(polar(5.2, -90 + a))}`).join('')).join(''),
    leaves: Array.from({ length: 9 }, (_, k) => {
      const a: Pt = [x + (k - 4) * 1.4, y]
      return leaf(a, add(a, polar(8 + noise(i * 30 + k) * 3, -90 + (k - 4) * 15)), 0.9)
    }).join(''),
  }
})

function Higanbana({ s }: { s: Season }) {
  return (
    <g>
      {HIGANBANA.map((b, i) => (
        <g key={i}>
          <g opacity={[0.9, 0, 0, 1][s]}>
            <path d={b.leaves} fill="#2E5A2A" />
            <path d={b.leaves} fill="none" stroke="#A8C0A0" strokeWidth={0.25} opacity={0.7} />
          </g>
          <g fill="none" strokeLinecap="round" opacity={on(s, 2)}>
            <path d={b.stalks} stroke="#5A8A3A" strokeWidth={0.6} />
            <path d={b.stamens} stroke="#E8342A" strokeWidth={0.35} />
            <path d={b.petals} stroke="#D61E1A" strokeWidth={1.1} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Arbustos podados em bolota (karikomi): x, base, raios e espécie (0 azaleia tsutsuji, magenta na primavera; 1
 * dodan-tsutsuji, de sininhos brancos na primavera e vermelho vivo no outono, nua no inverno; 2 buxo, sempre verde).
 * A neve assenta no alto como um chapéu.
 */
const KARIKOMI: [number, number, number, number, number][] = [
  [384, 425, 26, 15, 0], [436, 427, 20, 12, 2], [470, 425, 24, 14, 1], [522, 428, 30, 16, 0], [578, 429, 18, 10, 2],
  [616, 430, 16, 9, 1], [886, 428, 22, 13, 0], [960, 427, 30, 16, 1], [1016, 425, 22, 13, 2], [1062, 427, 32, 17, 0],
  [1146, 426, 26, 15, 1], [1210, 428, 30, 16, 0], [1268, 426, 22, 13, 2], [24, 423, 26, 14, 0], [120, 424, 30, 15, 2],
  [210, 425, 24, 13, 1], [300, 424, 28, 15, 0],
]
const SHRUBS = KARIKOMI.map(([x, y, rx, ry, kind], i) => {
  const n = i * 23 + 500
  const inside = (k: number, m: number) => Array.from({ length: k }, (_, j): Pt => {
    const a = noise(n + j * 1.7 + m) * 2 * Math.PI
    const d = Math.sqrt(noise(n + j * 2.9 + m))
    return [x + Math.cos(a) * d * rx * 0.9, y - ry * 0.8 + Math.sin(a) * d * ry * 0.85]
  })
  return {
    kind,
    shadow: blob([x, y - ry * 0.3], rx * 0.98, ry * 0.55, n + 1, 0.2),
    body: blob([x, y - ry * 0.8], rx, ry, n, 0.14),
    light: blob([x - rx * 0.1, y - ry * 1.2], rx * 0.62, ry * 0.4, n + 2, 0.25),
    // Folhagem miúda tosada: pontos claros no alto, escuros embaixo.
    leafLight: inside(26, 0.3).filter(([, py]) => py < y - ry * 0.7).map(dot).join(''),
    leafDark: inside(26, 0.7).filter(([, py]) => py > y - ry * 0.9).map(dot).join(''),
    bloom: inside(kind === 2 ? 0 : 34, 0.5).map(dot).join(''),
    // Folhas de bordo que o vento prendeu no alto do arbusto no outono.
    litter: inside(7, 0.9).filter(([, py]) => py < y - ry * 1.1).map(dot).join(''),
    twigs: Array.from({ length: 9 }, (_, j) => `M${num(x + (j / 8 - 0.5) * rx * 1.4)} ${num(y)}l${num((j / 8 - 0.5) * rx * 0.4)} ${num(-ry * (1.2 + noise(n + j) * 0.5))}`).join(''),
    snow: blob([x, y - ry * 1.45], rx * 0.8, ry * 0.32, n + 3, 0.2),
  }
})
const SHRUB_COLOR = [['#5E7E3C', '#3E6A30', '#6A5A30', '#4A5A3C'], ['#8AB858', '#4C7C34', '#D2361E', '#8A766C'], ['#5A7A3A', '#3E6430', '#4E6432', '#46583A']]
const SHRUB_BLOOM = ['#E8589A', '#FFF6EA', '#FFFFFF']

function Karikomi({ s }: { s: Season }) {
  return (
    <g>
      {SHRUBS.map((b, i) => {
        const color = SHRUB_COLOR[b.kind][s]
        const bare = b.kind === 1 && s === 3
        return (
          <g key={i}>
            <path d={b.shadow} fill={shade(color, 0.6)} />
            <path d={b.body} fill={color} opacity={bare ? 0.35 : 1} />
            <path d={b.twigs} fill="none" stroke={TWIG} strokeWidth={0.5} opacity={b.kind === 1 ? on(s, 3) : 0} />
            <path d={b.light} fill={mix(color, PALETTE.light[s], 0.35)} opacity={bare ? 0 : 0.7} />
            <path d={b.leafDark} fill="none" stroke={shade(color, 0.7)} strokeWidth={1.4} strokeLinecap="round" opacity={bare ? 0 : 0.7} />
            <path d={b.leafLight} fill="none" stroke={mix(color, PALETTE.light[s], 0.5)} strokeWidth={1.2} strokeLinecap="round" opacity={bare ? 0 : 0.8} />
            <path d={b.bloom} fill="none" stroke={SHRUB_BLOOM[b.kind]} strokeWidth={b.kind ? 1.4 : 2.2} strokeLinecap="round" opacity={on(s, 0)} />
            <path d={b.litter} fill="none" stroke="#D2441E" strokeWidth={1.8} strokeLinecap="round" opacity={on(s, 2)} />
            <path d={b.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Pedras de contenção (gogan-ishi) na linha d'água, encostadas umas nas outras, de três tons (cinza, pardo e azulado):
 * a face de cima clara, a de baixo na sombra e molhada rente ao lago, as rachaduras, o musgo que cobre o alto de
 * metade delas, os liquens e, no inverno, o chapéu de neve.
 */
// Pedras de destaque entre as de contenção: as de pé (tate-ishi) junto do Sōsei e à direita, e as chatas (hira-ishi).
const FEATURED: [number, number, number, number][] = [[562, 435, 20, 30], [904, 436, 44, 12], [1178, 435, 18, 26], [330, 435, 38, 14]]
const STONE_SPECS = [...Array.from({ length: 70 }, (_, i): [number, number, number, number] => {
  const w = (i % 6 === 2 ? 24 : 11) + noise(i * 2.3 + 400) * 12
  return [-6 + i * 19 + (noise(i * 1.9 + 402) - 0.5) * 8, 433 + noise(i * 4.1 + 403) * 3, w, w * (0.45 + noise(i * 3.7 + 401) * 0.25)]
}), ...FEATURED]
const STONES = STONE_SPECS.map(([x, y, w, h], i) => {
  const n = i * 17 + 404
  return {
    tone: i % 3,
    body: blob([x, y - h * 0.45], w / 2, h * 0.55, n, 0.28),
    shadow: blob([x + w * 0.04, y - h * 0.12], w * 0.47, h * 0.3, n + 1, 0.3),
    lit: blob([x - w * 0.06, y - h * 0.62], w * 0.36, h * 0.3, n + 2, 0.35),
    crack: `M${num(x + (noise(n + 5) - 0.5) * w * 0.5)} ${num(y - h * 0.88)}q${num(w * 0.06)} ${num(h * 0.3)} ${num(w * 0.02)} ${num(h * 0.62)}`,
    wet: `M${num(x - w * 0.46)} ${num(y - 0.6)}Q${num(x)} ${num(y + 1.6)} ${num(x + w * 0.46)} ${num(y - 0.6)}`,
    moss: noise(n + 6) < 0.55 ? blob([x - w * 0.05, y - h * 0.88], w * 0.34, h * 0.17, n + 3, 0.5) : '',
    lichen: [0, 1, 2].map((k) => dot([x + (noise(n + k * 7) - 0.5) * w * 0.6, y - h * (0.35 + noise(n + k * 3) * 0.3)])).join(''),
    snow: blob([x, y - h * 0.94], w * 0.42, h * 0.2, n + 4, 0.3),
    // Escorridos escuros que a chuva deixa na face das pedras grandes.
    stains: w > 22 ? [0.2, 0.45, 0.7].map((k) => `M${num(x - w * 0.4 + k * w * 0.8)} ${num(y - h * 0.7)}q${num((noise(n + k * 9) - 0.5) * 2)} ${num(h * 0.25)} 0 ${num(h * 0.55)}`).join('') : '',
  }
})
// Brilho da água que lambe a beira entre as pedras.
const BANK_LIP = Array.from({ length: 64 }, (_, i) => `M${num(i * 20 + noise(i + 150) * 8)} ${num(432.6 + noise(i * 2 + 151))}h${num(3 + noise(i * 3 + 152) * 6)}`).join('')
const STONE_GROUPS = [0, 1, 2].map((tone) => {
  const list = STONES.filter((st) => st.tone === tone)
  return { body: list.map((st) => st.body).join(''), shadow: list.map((st) => st.shadow).join(''), lit: list.map((st) => st.lit).join('') }
})
const STONE_TINT = ['#8A8A82', '#8A7A66', '#6E7884']

function Stones({ s }: { s: Season }) {
  const join = (key: 'crack' | 'wet' | 'moss' | 'lichen' | 'snow' | 'stains') => STONES.map((st) => st[key]).join('')
  return (
    <g>
      {STONE_GROUPS.map((g, k) => {
        const rock = mix(PALETTE.rock[s], STONE_TINT[k], 0.45)
        return (
          <g key={k}>
            <path d={g.body} fill={rock} />
            <path d={g.shadow} fill={shade(rock, 0.62)} />
            <path d={g.lit} fill={mix(rock, PALETTE.light[s], 0.4)} opacity={0.8} />
          </g>
        )
      })}
      <path d={join('crack')} fill="none" stroke={shade(PALETTE.rock[s], 0.5)} strokeWidth={0.6} opacity={0.7} />
      <path d={join('stains')} fill="none" stroke={shade(PALETTE.rock[s], 0.6)} strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
      <path d={join('wet')} fill="none" stroke="#2A2C28" strokeWidth={1.6} opacity={0.55} />
      <path d={BANK_LIP} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} strokeLinecap="round" opacity={0.5 - on(s, 3) * 0.5} />
      <path d={join('moss')} fill={PALETTE.moss[s]} opacity={1 - on(s, 3) * 0.6} />
      <path d={join('lichen')} fill="none" stroke="#C8CCB0" strokeWidth={1.6} strokeLinecap="round" opacity={0.6} />
      <path d={join('snow')} fill={SNOW} opacity={on(s, 3) * 0.95} />
    </g>
  )
}

/*
 * Encosta do Ōkitayama, o morro a nordeste do templo, subindo à direita atrás da mata: um plano entre as serras e a
 * mata do templo, mais apagado pela névoa que ela.
 */
const midTop = (x: number) => 238 + 34 * clamp((900 - x) / 90) + 14 * (fbm(x / 50, 71) - 0.5)
const midSpecies = (_: number, y: number, n: number): Species => pick<Species>(y < 250 ? ['pine', 'shii', 'camphor', 'oak', 'maple'] : ['sugi', 'hinoki', 'shii', 'keyaki', 'sakura'], n)
const MID = fieldOf(lumpField(6, 232, 10, 18, 10.5, midTop, midSpecies, 9000))
const MID_D = `M800 312L${Array.from({ length: 50 }, (_, i): Pt => [800 + i * 10, midTop(800 + i * 10) + 4]).map(pt).join('L')}L${W + 10} 312Z`

function MidHill({ s }: { s: Season }) {
  return (
    <g>
      <path d={MID_D} fill={mix(shade(WOOD_SHADOW[s], 1.1), AIR[s], 0.34)} />
      <Field s={s} field={MID} haze={[0.36, 0.3]} shadow={shade(WOOD_SHADOW[s], 0.8)} />
    </g>
  )
}

/*
 * Pinheiro-vermelho morto pela murcha (matsukui-mushi), praga que secou muitos akamatsu dos morros de Quioto: o tronco
 * cinza e liso, já sem casca no alto, espetado acima da mata, com os tocos dos galhos quebrados.
 */
const SNAG_TRUNK: Pt[] = [[1150, 396], [1153, 330], [1145, 280], [1151, 232]]
const SNAG_STUBS = [0.58, 0.7, 0.8, 0.9].map((t, k) => {
  const p = at(SNAG_TRUNK, t)
  const side = k % 2 ? 1 : -1
  return { d: limb([p, add(p, [side * 4, -2]), add(p, [side * 8, -3]), add(p, [side * (10 + k), -2 - k])], 0.9, 0.35), tip: add(p, [side * (10 + k), -2 - k]) }
})
const SNAG = {
  trunk: limb(SNAG_TRUNK, 3, 1.1),
  stubs: SNAG_STUBS.map((st) => st.d).join(''),
  sheen: curve(SNAG_TRUNK.map(([x, y]): Pt => [x - 0.9, y])),
  cracks: [0.62, 0.74, 0.86].map((t) => {
    const [x, y] = at(SNAG_TRUNK, t)
    return `M${num(x + 0.4)} ${num(y)}v-6`
  }).join(''),
  // Hera (tsuta) subindo pelo tronco morto: o caule sinuoso e as folhas, verdes no verão, vermelhas no outono.
  ivy: `M${samples(10).map((t, k) => pt(add(at(SNAG_TRUNK, 0.6 + t * 0.34), [k % 2 ? 1.4 : -1.4, 0]))).join('L')}`,
  ivyLeaves: samples(15).map((t, k) => {
    const [x, y] = at(SNAG_TRUNK, 0.66 + t * 0.26)
    return blob([x + (k % 2 ? 2.4 : -2.4), y], 1.8, 1.4, k + 700, 0.4)
  }).join(''),
}
const IVY = ['#6A9A3A', '#3E7030', '#C8301E', '#6A5048']
// Orelhas-de-pau (sarunokoshikake) em degraus no tronco morto: a prateleira semicircular, a borda clara que cresce e o
// baixo pardo-ferrugem.
const BRACKETS = [[0.22, 1, 6], [0.3, -1, 4.6], [0.4, 1, 3.8]].map(([t, side, r]) => {
  const [x, y] = at(SNAG_TRUNK, t)
  const x0 = x + side * 2.2
  return {
    top: `M${num(x0)} ${num(y)}Q${num(x0 + side * r * 0.9)} ${num(y - r * 0.55)} ${num(x0 + side * r)} ${num(y + r * 0.1)}L${num(x0)} ${num(y + r * 0.25)}Z`,
    edge: `M${num(x0 + side * r * 0.3)} ${num(y - r * 0.28)}Q${num(x0 + side * r * 0.95)} ${num(y - r * 0.4)} ${num(x0 + side * r)} ${num(y + r * 0.1)}`,
    under: `M${num(x0)} ${num(y + r * 0.25)}L${num(x0 + side * r)} ${num(y + r * 0.1)}`,
  }
})

/*
 * Aves pousadas, paradas como tudo no fundo: a garça-real (aosagi) de pé no alto do pinheiro-negro da beira, o ano todo;
 * o milhafre (tobi) na ponta do pinheiro morto; e no inverno os corvos nos tocos dele. Desenhadas com os pés na
 * origem, voltadas para a esquerda.
 */
const HERON = {
  body: 'M-5 -7C-3 -10 3 -10 5 -6C6 -4 5 -3 3 -3L-3 -4C-5 -4.5 -6 -6 -5 -7Z',
  wing: 'M-3 -8C0 -9.6 4 -8.6 5 -6C3 -5 0 -5 -3 -6Z',
  neck: 'M-4 -8C-6.4 -10 -3 -11 -4.2 -13.2',
  head: oval([-4.6, -13.6], 1.3, 1),
  beak: 'M-5.6 -13.9L-8.8 -13.2L-5.6 -13.3Z',
  plume: 'M-4 -14.2L-1 -14.9',
  legs: 'M0 -3.4L-0.6 0M1.6 -3.4L1.8 0',
}
const KITE = {
  body: 'M0 -10C2 -10 2.6 -8 2.2 -6C3 -4 2.4 -1 1 0H-1C-2 -2 -2.6 -5 -1.6 -7C-1.6 -9 -1 -10 0 -10Z',
  tail: 'M-0.8 0L-1.4 3.2L0 2.4L1.4 3.2L0.8 0Z',
  head: oval([0, -9], 1.4, 1.2),
  beak: 'M-1.2 -9.2L-2.4 -8.6L-1.2 -8.4Z',
}
const CROW = {
  body: 'M0 -7C2 -7 3 -5.6 2.6 -4C3.6 -3 3.4 -1 2 0H-1C-3 -1 -3.6 -3 -2 -4.4C-2.4 -6 -1.4 -7 0 -7Z',
  beak: 'M-1.6 -6.2L-3.8 -5.6L-1.6 -5.2Z',
}
const HERON_AT = SHORE_PINES[1].pads.top
const CROWS_AT = [SNAG_STUBS[1].tip, SNAG_STUBS[2].tip]

// Pinheiro morto com as aves: o tronco descascado, o brilho e as rachaduras, os tocos, o milhafre e os corvos.
function Snag({ s }: { s: Season }) {
  return (
    <g>
      <path d={SNAG.trunk} fill="#9C988E" />
      <path d={SNAG.sheen} fill="none" stroke={mix('#D8D4C8', PALETTE.light[s], 0.3)} strokeWidth={0.8} opacity={0.7} />
      <path d={SNAG.cracks} fill="none" stroke="#6A665E" strokeWidth={0.4} />
      <path d={SNAG.stubs} fill="#8A867C" />
      <path d={BRACKETS.map((b) => b.top).join('')} fill="#8A6A48" />
      <path d={BRACKETS.map((b) => b.under).join('')} fill="none" stroke="#5A3A24" strokeWidth={0.9} />
      <path d={BRACKETS.map((b) => b.edge).join('')} fill="none" stroke="#E8DCC0" strokeWidth={0.7} strokeLinecap="round" />
      <path d={SNAG.ivy} fill="none" stroke="#5A4A3A" strokeWidth={0.5} />
      <path d={SNAG.ivyLeaves} fill={IVY[s]} opacity={1 - on(s, 3)} />
      <path d={SNAG.trunk} fill={SNOW} transform="translate(0.6 -0.8)" opacity={on(s, 3) * 0.6} />
      <g transform={`translate(${SNAG_TRUNK[3][0]} ${SNAG_TRUNK[3][1] + 1}) scale(0.9)`} opacity={1 - on(s, 3)}>
        <path d={KITE.tail} fill="#5A4234" />
        <path d={KITE.body} fill="#6A5040" />
        <path d={KITE.head} fill="#8A705A" />
        <path d={KITE.beak} fill="#2A2420" />
      </g>
      {CROWS_AT.map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) scale(${k ? -0.8 : 0.8} 0.8)`} opacity={on(s, 3)}>
          <path d={CROW.body} fill="#1A1A1E" />
          <path d={CROW.beak} fill="#2A2A2E" />
        </g>
      ))}
    </g>
  )
}

// Garça-real no alto do pinheiro: corpo cinza, asa mais escura, pescoço branco em S, a crista preta e o bico amarelo.
function Heron() {
  return (
    <g transform={`translate(${num(HERON_AT[0])} ${num(HERON_AT[1] - 1)}) scale(0.85)`}>
      <path d={HERON.legs} fill="none" stroke="#8A7A4A" strokeWidth={0.6} />
      <path d={HERON.body} fill="#8C949C" />
      <path d={HERON.wing} fill="#6A727C" />
      <path d={HERON.neck} fill="none" stroke="#E4E6E8" strokeWidth={1.6} strokeLinecap="round" />
      <path d={HERON.head} fill="#E8EAEC" />
      <path d={HERON.plume} fill="none" stroke="#1E1E22" strokeWidth={0.6} strokeLinecap="round" />
      <path d={HERON.beak} fill="#D8B040" />
    </g>
  )
}

// Morros e mata atrás do pavilhão, de trás para a frente.
export function Hills({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {RANGES.map((_, k) => (
          <linearGradient key={k} id={def.id(`kk-hills-range${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={num(RANGE_TOP[k])} x2="0" y2={[272, 290, 310][k]}>
            <stop offset="0" stopColor={RANGE_COLOR[k][s]} />
            <stop offset=".45" stopColor={RANGE_COLOR[k][s]} />
            <stop offset="1" stopColor={mix(RANGE_COLOR[k][s], HAZE[s], 0.75)} />
          </linearGradient>
        ))}
        <radialGradient id={def.id('kk-hills-kasumi')}>
          <stop offset="0" stopColor={HAZE[s]} stopOpacity={0.9} />
          <stop offset=".6" stopColor={HAZE[s]} stopOpacity={0.45} />
          <stop offset="1" stopColor={HAZE[s]} stopOpacity={0} />
        </radialGradient>
        <clipPath id={def.id('kk-hills-kinu')}>
          <path d={KINU_D} />
        </clipPath>
        <clipPath id={def.id('kk-hills-wood')}>
          <path d={WOOD_D} />
        </clipPath>
        <linearGradient id={def.id('kk-hills-kinu-flank')} gradientUnits="userSpaceOnUse" x1="-10" y1="0" x2="300" y2="0">
          <stop offset="0" stopColor="#14201C" stopOpacity={0.3} />
          <stop offset="1" stopColor="#14201C" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kk-hills-kinu-dust')} gradientUnits="userSpaceOnUse" x1="0" y1="165" x2="0" y2="330">
          <stop offset="0" stopColor={SNOW} stopOpacity={0.3} />
          <stop offset="1" stopColor={SNOW} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kk-hills-sun')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kk-hills-cloud-shade')}>
          <stop offset="0" stopColor="#14201C" stopOpacity={0.6} />
          <stop offset="1" stopColor="#14201C" stopOpacity={0} />
        </radialGradient>
        {/* Luz da estação no alto do Kinugasa: o sol baixo da tarde de outono doura o cume; o céu de inverno o deixa chapado. */}
        <linearGradient id={def.id('kk-hills-kinu-glow')} gradientUnits="userSpaceOnUse" x1="0" y1="165" x2="0" y2="300">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={[0.12, 0.08, 0.22, 0.05][s]} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kk-hills-mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={HAZE[s]} stopOpacity={0} />
          <stop offset=".55" stopColor={HAZE[s]} stopOpacity={0.85} />
          <stop offset="1" stopColor={HAZE[s]} stopOpacity={0} />
        </linearGradient>
        {/* Chão do sub-bosque: escuro sob as copas, mais claro rente ao chão (no inverno, a neve entre os troncos). */}
        <linearGradient id={def.id('kk-hills-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0E1A14" />
          <stop offset=".6" stopColor="#16221A" />
          <stop offset="1" stopColor={['#2A3A22', '#1E2E1C', '#3A3424', '#9CA2AA'][s]} />
        </linearGradient>
        <linearGradient id={def.id('kk-hills-bank')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.moss[s]} />
          <stop offset=".5" stopColor={shade(PALETTE.moss[s], 0.7)} />
          <stop offset="1" stopColor="#3A3226" />
        </linearGradient>
        {/* Casca do akamatsu: cinza-pardo e gretada embaixo, vermelho-alaranjado e lisa no alto. */}
        <linearGradient id={def.id('kk-hills-akamatsu')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={PALETTE.bark[s]} />
          <stop offset=".45" stopColor={mix(PALETTE.bark[s], '#9A4E30', 0.5)} />
          <stop offset="1" stopColor={mix('#C2643C', PALETTE.light[s], 0.15)} />
        </linearGradient>
      </defs>
      <FarRanges s={s} />
      <Kinugasa s={s} />
      <MidHill s={s} />
      <ValleyMist s={s} />
      <Conifers s={s} />
      <RedPines s={s} />
      <Snag s={s} />
      <BackWood s={s} />
      <WoodFloor s={s} />
      <Leafy s={s} from={LEAFY_MAIN.length} to={LEAFY.length} />
      <Leafy s={s} from={0} to={8} />
      <Bamboo s={s} />
      <Bank s={s} />
      <Leafy s={s} from={8} to={LEAFY_MAIN.length} />
      <ShorePines s={s} />
      <Heron />
      <Sasa s={s} />
      <Ferns s={s} />
      <Susuki s={s} />
      <Hagi s={s} />
      <Higanbana s={s} />
      <Yamabuki s={s} />
      <Ajisai s={s} />
      <Nanten s={s} />
      <Tsubaki s={s} />
      <Karikomi s={s} />
      <Dodan s={s} />
      <Stones s={s} />
    </g>
  )
}
