import { add, angleOf, at, blob, dist, frame, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { conifer, limb, pad } from '../kinkakuji/trees'
import { HILL_LINE, OTOWA, P, PALETTE, SNOW, SNOW_SHADE, VALLEY_LINE, lineAt, on, type Season } from './layout'

/**
 * As matas do Kiyomizu-dera, em duas camadas da cena.
 *
 * SlopeBack fica atrás do salão: o monte Otowa (Otowa-yama, um dos trinta e seis cumes de Higashiyama), que sobe atrás e
 * à direita do Hondō. É mata de templo, nunca cortada: shii e kashi sempre-verdes de copa redonda e lustrosa, canforeiras
 * (kusunoki), talhões de sugi e hinoki em flecha, pinheiros-vermelhos (akamatsu) nos espigões secos, e, espalhadas e em
 * manchas, as yamazakura e os bordos. Vem em planos: a cumeada contra o céu, miúda e azulada, e os de baixo cada vez
 * maiores e mais nítidos, até as árvores de porte inteiro atrás do terraço. Com ela vai o terraço a leste do salão, de
 * onde sai o caminho de lajes para o Okunoin: o muro de arrimo (ishigaki), a cerca baixa, as lanternas de pedra (tōrō),
 * o chōzubachi, as bandeiras (nobori) e os bancos de feltro vermelho da casa de chá.
 *
 * SlopeFront fica na frente do palco: o vale Kinunkei (o "vale da nuvem de brocado") e a encosta do lado de cá, vistos
 * de cima, por onde as copas dos iroha-momiji e das cerejeiras sobem até cobrir o pé dos pilares. As árvores crescem
 * para quem olha: copas médias no alto, grandes embaixo, com os galhos e os troncos escuros à vista entre elas. A
 * clareira da cascata Otowa e o corredor da escada ficam abertos.
 *
 * O sol vem do alto, de trás e da esquerda de quem olha: a luz pega o alto e a esquerda das copas, e a sombra própria
 * fica embaixo, à direita. Nada aqui anima: cada estação troca as cores e acende as camadas só dela.
 */

// Mistura duas cores #RRGGBB (t = 0 dá a, 1 dá b): a perspectiva aérea puxa cada plano para a cor do ar.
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
// Oitavas somadas do ruído suave, normalizadas para 0..1.
const fbm = (x: number, seed: number, octaves = 4) =>
  Array.from({ length: octaves }, (_, k) => smooth(x * 2 ** k, seed + k * 97) / 2 ** k).reduce((a, b) => a + b) / (2 - 2 ** (1 - octaves))

// Elipse fechada só com dois arcos: a bolota das copas de longe, leve mesmo aos milhares.
const oval = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`
// Ponto (traço quase nulo de ponta redonda): flores, folhas, liquens.
const dot = ([x, y]: Pt) => `M${num(x)} ${num(y)}h0.1`
// Folha lanceolada de a até a ponta b, com meia largura w.
const leaf = (a: Pt, b: Pt, w: number) => {
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const len = dist(a, b)
  const [nx, ny] = [(-(b[1] - a[1]) / len) * w, ((b[0] - a[0]) / len) * w]
  return `M${pt(a)}Q${num(mx + nx)} ${num(my + ny)} ${pt(b)}Q${num(mx - nx)} ${num(my - ny)} ${pt(a)}Z`
}
// Folha de bordo: estrela de cinco pontas de raio r, girada rot graus.
const star = (c: Pt, r: number, rot: number) =>
  `M${Array.from({ length: 10 }, (_, k) => pt(add(c, polar(k % 2 ? r * 0.4 : r, rot - 90 + k * 36)))).join('L')}Z`
const pick = <T,>(list: T[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]
const polyD = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
const lineD = (p: Pt[]) => `M${p.map(pt).join('L')}`
const curve = (c: Pt[]) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
// Ponto dentro do polígono (paridade dos cruzamentos de um raio para a direita).
const inside = (poly: Pt[], [x, y]: Pt) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [poly[i], poly[j]]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
/*
 * Polilinha ctrl reamostrada a cada step px, cada ponto empurrado na normal pelo fbm (até amp px): a borda irregular de
 * um barranco ou de uma mancha de chão. Nas duas pontas o empurrão some, para elas casarem com o que vem antes e depois.
 */
const rough = (ctrl: Pt[], amp: number, seed: number, step = 6): Pt[] => {
  const lens = ctrl.slice(1).map((b, i) => dist(ctrl[i], b))
  const total = lens.reduce((a, b) => a + b)
  const out: Pt[] = []
  let run = 0
  lens.forEach((len, i) => {
    const [a, b] = [ctrl[i], ctrl[i + 1]]
    const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
    for (let d = 0; d < len; d += step, run += step) {
      const k = (fbm(run / 40, seed) - 0.5) * 2 * amp * Math.min(1, run / 24, (total - run) / 24)
      out.push([a[0] + ((b[0] - a[0]) * d) / len + nx * k, a[1] + ((b[1] - a[1]) * d) / len + ny * k])
    }
  })
  return [...out, ctrl[ctrl.length - 1]]
}
// Tufo de folhagem: contorno fechado e irregular como o blob, com n pontos (as luzes e as copas miúdas pedem menos).
const tuft = ([cx, cy]: Pt, rx: number, ry: number, seed: number, n = 8, jag = 0.34) => {
  const p = Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * 2 * Math.PI
    const k = 1 - jag / 2 + jag * noise(seed + i * 1.7)
    return [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]
  })
  return `M${pt(lerp(p[n - 1], p[0], 0.5))}${p.map((q, i) => `Q${pt(q)} ${pt(lerp(q, p[(i + 1) % n], 0.5))}`).join('')}Z`
}
/*
 * Camada de folhagem do bordo (iroha-momiji): estendida na horizontal, o dorso em corcovas miúdas e a barra de baixo em
 * festões que caem para as pontas. tilt inclina a camada (o galho que sobe ou desce para a ponta).
 */
const layer = ([cx, cy]: Pt, rx: number, ry: number, seed: number, tilt = 0) => {
  const edge = (u: number, k: number): Pt => [cx + (u * 2 - 1) * rx, cy + (u - 0.5) * tilt * rx + k * ry * Math.sin(clamp(u) * Math.PI) ** 0.6]
  const top = samples(5).slice(1).map((u, i) => `Q${pt(edge(u - 0.1, -1.25 - noise(seed + i) * 0.5))} ${pt(edge(u, i === 4 ? 0 : -0.7 - noise(seed + i * 3) * 0.3))}`)
  const low = samples(3).slice(1).map((u, i) => `Q${pt(edge(1 - u + 0.17, 0.75 + noise(seed + i * 5) * 0.4))} ${pt(edge(1 - u, i === 2 ? 0 : 0.3))}`)
  return `M${pt(edge(0, 0))}${top.join('')}${low.join('')}Z`
}
// Lente de sombra debaixo de uma camada ou de um tufo: da ponta esquerda à direita, bojuda para baixo.
const lens = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}Q${num(x)} ${num(y + ry * 1.5)} ${num(x + rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.45)} ${num(x - rx)} ${num(y)}Z`

// À esquerda de HILL_LINE o monte continua descendo, por trás da crista do recinto.
const hillY = (x: number) => lineAt(HILL_LINE, x) + Math.max(0, 380 - x) * 0.45
const valleyY = (x: number) => lineAt(VALLEY_LINE, x)

// Ar entre cada plano e quem olha: a névoa da estação puxada para o azul das serras.
const AIR = PALETTE.haze.map((h, s) => mix(h, PALETTE.far[s], 0.45))
const LIGHT = PALETTE.light
// Fundo escuro da mata entre as copas; no inverno, a neve do chão clareia o que aparece entre os troncos.
const FOREST_SHADOW = ['#2A4032', '#1E3828', '#3A3026', '#566060']
const TWIG = '#5C4E4A'
// Casca: a das folhosas, a avermelhada e fibrosa do sugi e do hinoki, e a alaranjada do akamatsu, que descasca em placas.
const BARK = PALETTE.bark.map((c) => shade(c, 0.72))
const CEDAR_BARK = ['#6A4638', '#5E3E30', '#6C4430', '#5C4640']
const RED_BARK = ['#C06E42', '#B4643A', '#C8703A', '#A8684C']

/*
 * Mata de longe (os três planos de cima do monte e os arbustos): cada árvore é um cacho de bolotas, pintadas juntas por
 * espécie. O sugi bronzeia no inverno; as folhosas nuas, de longe, viram o cinza dos raminhos. A canforeira troca a
 * folha em abril e fica amarelo-avermelhada; o shii floresce creme em maio e doura a mata de Higashiyama.
 */
const LEAF = {
  sugi: ['#2C4A36', '#224232', '#2A4230', '#46462F'],
  hinoki: ['#365438', '#2C4C34', '#344C36', '#33483A'],
  pine: PALETTE.pine,
  kashi: ['#55783C', '#36602E', '#405E34', '#3A5438'],
  kusu: ['#94AC48', '#4A7A34', '#57743A', '#48603C'],
  konara: ['#B4CC78', '#4E7A38', '#C4943C', '#8C7E78'],
  maple: ['#A4CC58', '#4C8832', '#C8301C', '#887270'],
  maple2: ['#C2D872', '#5A9238', '#EC8A26', '#8A7C72'],
  gold: ['#C8DC7C', '#66983C', '#F0B62C', '#90827A'],
  sakura: ['#F4D2DC', '#4A7836', '#CC6A3C', '#8A7674'],
  azalea: ['#6E9A48', '#3E6A30', '#5A6E36', '#46583A'],
}
type Species = keyof typeof LEAF
const SPECIES = Object.keys(LEAF) as Species[]
const NAKED: Species[] = ['konara', 'maple', 'maple2', 'gold', 'sakura']
const CONES: Species[] = ['sugi', 'hinoki']
// Salpicos de outra cor nas folhosas: o verde-novo da primavera, o amarelo do outono que mistura com o vermelho.
const FLECK = ['#D8EAA0', '#6A9A48', '#F4C23C', '#A0928C']

// tone: quanto a copa está voltada para o sol (-1 a 1) pelo relevo do chão.
type Lump = { at: Pt; rx: number; ry: number; sp: Species; band: number; core: boolean; tone: number }

// Uma árvore de longe: cedros e pinheiros numa copa só; folhosas num cacho de três a cinco bolotas.
const cluster = ([x, y]: Pt, r: number, sp: Species, band: number, n: number, tone: number): Lump[] => {
  if (CONES.includes(sp) || sp === 'pine') return [{ at: [x, y], rx: r * 0.62, ry: r * 0.5, sp, band, core: true, tone }]
  // Longe demais para os lóbulos aparecerem (menos de 2 px cada): a copa vira uma bolota só.
  if (r < 3.4) return [{ at: [x, y], rx: r * 0.78, ry: r * 0.62, sp, band, core: true, tone }]
  const k = 3 + Math.floor(noise(n * 5.7) * 3)
  return Array.from({ length: k }, (_, j): Lump => {
    const a = (j / k) * 2 * Math.PI + noise(n + j) * 0.9
    const d = j === 0 ? 0 : r * (0.38 + noise(n + j * 2) * 0.14)
    const rx = r * (j === 0 ? 0.62 : 0.44 + noise(n + j * 3) * 0.16)
    return { at: [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.62 - (j === 0 ? r * 0.12 : 0)], rx, ry: rx * 0.8, sp, band, core: j === 0, tone }
  })
}
// Copa de longe: flecha para os cedros (mais aguda no sugi), tufo achatado para os pinheiros, bolota para as folhosas.
const crownOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (CONES.includes(sp)) {
    const tip = sp === 'sugi' ? 2.5 : 1.8
    return `M${num(x - rx)} ${num(y)}Q${num(x - rx * 0.3)} ${num(y - ry)} ${num(x)} ${num(y - ry * tip)}Q${num(x + rx * 0.3)} ${num(y - ry)} ${num(x + rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.6)} ${num(x - rx)} ${num(y)}Z`
  }
  return sp === 'pine' ? oval([x, y - ry * 0.5], rx * 1.1, ry * 0.6) : oval([x, y], rx, ry)
}
// Luz no alto e à esquerda da copa: a mesma forma, menor e deslocada para o sol.
const lightOf = (l: Lump) => crownOf({ ...l, at: [l.at[0] - l.rx * 0.14, l.at[1] - l.ry * 0.32], rx: l.rx * 0.56, ry: l.ry * 0.6 })
// Neve: chapéu na bolota, e nos cedros a divisa branca que desce da ponta pelas duas encostas.
const snowOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (CONES.includes(sp)) {
    return `M${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x - rx * 0.25)} ${num(y - ry * 1.05)} ${num(x)} ${num(y - ry * 1.8)}Q${num(x + rx * 0.25)} ${num(y - ry * 1.05)} ${num(x + rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x)} ${num(y - ry * 0.95)} ${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Z`
  }
  return oval([x, y - ry * (sp === 'pine' ? 0.95 : 0.62)], rx * (sp === 'pine' ? 0.8 : 0.4 + noise(x * 3.1 + y) * 0.3), ry * 0.3)
}
/*
 * Sombra própria da copa, do lado oposto ao sol: na bolota, a lua crescente entre a borda (do alto da direita ao pé da
 * esquerda, passando por baixo) e uma curva que corta a copa na diagonal; no cedro, o flanco direito da flecha.
 */
const selfOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (CONES.includes(sp)) {
    const tip = y - ry * (sp === 'sugi' ? 2.5 : 1.8)
    return `M${num(x)} ${num(tip)}Q${num(x + rx * 0.3)} ${num(y - ry)} ${num(x + rx)} ${num(y)}Q${num(x + rx * 0.3)} ${num(y + ry * 0.45)} ${num(x - rx * 0.2)} ${num(y + ry * 0.3)}Q${num(x + rx * 0.22)} ${num(y - ry * 0.5)} ${num(x)} ${num(tip)}Z`
  }
  const [cy, ax, ay] = sp === 'pine' ? [y - ry * 0.5, rx * 1.1, ry * 0.6] : [y, rx, ry]
  return `M${num(x + ax * 0.87)} ${num(cy - ay * 0.5)}A${num(ax)} ${num(ay)} 0 0 1 ${num(x - ax * 0.87)} ${num(cy + ay * 0.5)}Q${num(x + ax * 0.45)} ${num(cy + ay * 0.8)} ${num(x + ax * 0.87)} ${num(cy - ay * 0.5)}Z`
}
// Oco escuro onde a copa encosta na vizinha da direita, embaixo: o fundo da mata entre as árvores.
const hollowOf = ({ at: [x, y], rx, ry }: Lump) => oval([x + rx * 0.86, y + ry * 0.52], rx * 0.3, ry * 0.22)
// Raminhos nus do inverno: leque de traços subindo da base da bolota.
const twigsOf = ({ at: [x, y], rx, ry }: Lump) =>
  [-0.5, -0.15, 0.2, 0.5].map((k) => `M${num(x)} ${num(y + ry * 0.4)}l${num(k * rx * 1.1)} ${num(-ry * (1.35 - Math.abs(k)))}`).join('')
const stemOf = ({ at: [x, y], ry }: Lump) => `M${num(x)} ${num(y - ry * 0.4)}v${num(ry * 1.4)}`
const dotsIn = ({ at: [x, y], rx, ry }: Lump, n: number, k: number) =>
  Array.from({ length: k }, (_, j) => dot([x + (noise(n + j * 3.1) - 0.5) * rx * 1.4, y + (noise(n + j * 5.3) - 0.6) * ry * 1.2])).join('')

const fieldOf = (lumps: Lump[]) => {
  const each = (list: Lump[], draw: (l: Lump, k: number) => string) => list.map(draw).join('')
  const bands = Array.from({ length: Math.max(0, ...lumps.map((l) => l.band)) + 1 }, (_, b) => lumps.filter((l) => l.band === b))
  const bare = lumps.filter((l) => NAKED.includes(l.sp))
  return {
    bands: bands.map((list) => ({
      // Sombra embaixo de cada árvore, que separa uma copa da outra.
      shade: each(list.filter((l) => l.core), ({ at: [x, y], rx, ry, sp }) => oval([x, y + ry * (sp === 'pine' ? 0.1 : 0.7)], rx * (sp === 'pine' ? 1.1 : 1.55), ry * 1.05)),
      species: SPECIES.map((sp) => list.filter((l) => l.sp === sp)).map((group) => ({ body: each(group, crownOf), light: each(group, lightOf) })),
      self: each(list, selfOf),
      // Copas do lado do relevo que olha para o sol, e as da encosta na sombra e do fundo das grotas.
      lit: each(list.filter((l) => l.tone > 0.3), lightOf),
      dim: each(list.filter((l) => l.tone < -0.25), crownOf),
      hollows: each(list.filter((l, k) => l.core && !CONES.includes(l.sp) && k % 2 === 0), hollowOf),
    })),
    stems: each(lumps.filter((l) => l.sp === 'pine'), stemOf),
    twigs: each(bare, twigsOf),
    flecks: each(bare, (l, k) => dotsIn(l, k * 17 + 3, 2)),
    bloom: each(lumps.filter((l) => l.sp === 'sakura'), (l, k) => dotsIn(l, k * 13 + 5, 5)),
    // Flor do shii (creme, em maio) nas copas sempre-verdes, e a da azaleia (tsutsuji) nos arbustos.
    shii: each(lumps.filter((l, k) => l.sp === 'kashi' && noise(k * 3.3 + 2) < 0.3), (l, k) => dotsIn(l, k * 19 + 7, 3)),
    azalea: each(lumps.filter((l) => l.sp === 'azalea'), (l, k) => dotsIn(l, k * 23 + 9, 4)),
    snow: each(lumps.filter((l, k) => noise(k * 7.7 + 9) < (NAKED.includes(l.sp) ? 0.18 : 0.5)), snowOf),
  }
}
type FieldPaths = ReturnType<typeof fieldOf>

/*
 * Relevo da encosta: espigões e grotas que descem na linha de maior declive (ângulo deg, de quem desce), a cada period
 * px, torcidos pelo fbm para não saírem paralelos. A fase vai de 0 no fio do espigão a π no fundo da grota; o flanco que
 * olha para a esquerda, para o sol, fica aceso.
 */
const corrugation = (deg: number, period: number, seed: number) => (x: number, y: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return (2 * Math.PI * (x * s - y * c)) / period + 4 * fbm((x * c + y * s) / 160 + 10, seed)
}
const exposure = (phase: number) => -Math.sin(phase) * 0.6 + Math.cos(phase) * 0.35
const RELIEF = corrugation(108, 96, 41)

/*
 * Os planos do monte Otowa, do mais longe ao mais perto: quanto a cumeada de cada um fica abaixo de HILL_LINE (off), o
 * relevo dela (amp, scale), o raio das copas (r) e quanto o ar o apaga (haze). O quarto é só a linha onde começam as
 * árvores de porte inteiro de trás do terraço.
 */
const X0 = 250
const TIERS = [
  { off: 0, amp: 0, scale: 46, r: 5.4, haze: 0.5 },
  { off: 44, amp: 15, scale: 80, r: 7.8, haze: 0.36 },
  { off: 108, amp: 22, scale: 110, r: 11.5, haze: 0.2 },
  { off: 218, amp: 18, scale: 130, r: 0, haze: 0.06 },
]
const tierTop = (k: number) => (x: number) => hillY(x) + TIERS[k].off + TIERS[k].amp * (fbm(x / TIERS[k].scale, 11 + k * 7) - 0.5) * 2
const XS = Array.from({ length: 132 }, (_, i) => X0 + i * 8)
const TIER_LINE = TIERS.map((_, k) => XS.map((x): Pt => [x, tierTop(k)(x)]))
const TIER_D = TIER_LINE.slice(0, 3).map((line, k) => polyD([...line, ...[...TIER_LINE[k + 1]].reverse().map(([x, y]): Pt => [x, y + 30])]))
// O que o corpo do salão cobre com certeza (as paredes, do piso ao beiral): as copas inteiras atrás dele não são geradas.
const HALL_CORE: Pt[] = [[490, 340], [850, 398], [994, 345], [994, 280], [626, 218], [490, 272]]
// Espécie no monte: pinheiros-vermelhos no fio seco das cumeadas, talhões de sugi e hinoki, manchas de caducas (bordos,
// yamazakura, konara) e, no resto, o shii e o kashi sempre-verdes com as canforeiras.
const hillSpecies = (x: number, y: number, n: number, depth: number): Species => {
  if (depth < 12 && n < 0.4) return 'pine'
  if (smooth2(x / 84, y / 52, 7) > 0.63) return n < 0.68 ? 'sugi' : 'hinoki'
  if (smooth2(x / 66, y / 46, 9) > 0.6) return pick<Species>(['maple', 'maple2', 'sakura', 'konara', 'gold', 'maple', 'sakura', 'kashi'], n)
  return pick<Species>(['kashi', 'kashi', 'kusu', 'kashi', 'kusu', 'kashi', 'hinoki', 'pine', 'sakura', 'konara', 'sugi', 'maple'], n)
}
/*
 * Malha de copas de um plano: fileiras desencontradas que acompanham a cumeada, de cima para baixo (as de baixo, mais
 * perto, pintam por cima), até passar um pouco da cumeada do plano seguinte. As fileiras vão em faixas de três, para que
 * a ordem de pintura entre espécies só se perca dentro de uma faixa.
 */
const tierLumps = (k: number) => {
  const [top, low, r0] = [tierTop(k), tierTop(k + 1), TIERS[k].r]
  const lumps: Lump[] = []
  for (let row = 0, d = r0 * 0.7; d < 190; row++, d += r0 * 0.62) {
    const r1 = r0 * (1 + d / 320)
    for (let x = X0 + ((row % 2) * r1 * 1.45) / 2; x < 1296; x += r1 * 1.45) {
      const n = k * 5000 + row * 131 + Math.round(x * 3)
      const p: Pt = [x + (noise(n * 1.7) - 0.5) * r1 * 0.9, top(x) + d + (noise(n * 2.3) - 0.5) * r1 * 0.4]
      if (p[1] > low(x) + r1 * 1.6) continue
      if (inside(HALL_CORE, p)) continue
      lumps.push(...cluster(p, r1 * (0.75 + noise(n * 3.1) * 0.5), hillSpecies(p[0], p[1], noise(n * 4.9), d), Math.floor(row / 3), n, exposure(RELIEF(p[0], p[1]))))
    }
  }
  return lumps
}
const TIER_FIELD = [0, 1, 2].map((k) => fieldOf(tierLumps(k)))
/*
 * Cumeadas: a própria mata recortando o céu (ou o plano de trás), árvores de porte desencontrado (pinheiros e kashi no
 * alto seco, cedros espetando), mais altas onde a linha sobe numa corcova.
 */
const TIER_CREST = [0, 1, 2].map((k) => {
  const [top, r0] = [tierTop(k), TIERS[k].r]
  return fieldOf(Array.from({ length: Math.floor(1046 / (r0 * 1.15)) }, (_, i) => {
    const x = X0 + i * r0 * 1.15 + (noise(i * 2.3 + k) - 0.5) * r0
    const r = (r0 * 0.8 + noise(i * 3.7 + k * 9) ** 2 * r0 * 1.1) * (0.8 + 0.4 * smooth(i / 6, k + 3))
    const sp = pick<Species>(['pine', 'pine', 'kashi', 'kashi', 'kusu', 'konara', 'sugi', 'sugi', 'hinoki', 'maple', 'sakura'], noise(i * 5.1 + k * 31))
    return cluster([x, top(x) + r * (CONES.includes(sp) ? 0.5 : 0.34)], r, sp, 0, i + k * 700, 0.4)
  }).flat())
})
/*
 * Pontas de cedro contra o céu: os sugi velhos (hoko-sugi) passam das copas redondas em grupos, e é o serrilhado deles
 * que dá o contorno do monte.
 */
const SPIRES = Array.from({ length: 150 }, (_, i) => {
  const x = X0 + 4 + noise(i * 3.3 + 2) * 1020
  const h = 8 + noise(i * 5.1) * 12 + (x - X0) / 150
  return smooth(x / 46, 3) > 0.48 ? conifer([x, hillY(x) + 5 + noise(i * 1.3) * 3], h, h * 0.4, i, 6) : ''
}).join('')
// Luz do céu contornando o alto das copas da cumeada.
const CREST_RIM = TIER_LINE[0].flatMap(([x, y], i) => [0, 4].map((dx) => {
  const r = 3 + noise(i * 2.1 + dx) * 3.5
  return `M${num(x + dx - r)} ${num(y + 2)}Q${num(x + dx - r * 0.2)} ${num(y - r * 0.9)} ${num(x + dx + r)} ${num(y + 1)}`
})).join('')
// Névoa deitada no colo entre um plano e o seguinte: fios largos e fracos, um sobre o outro, para a borda sair macia.
const MIST = [1, 2, 3].map((k) => lineD(TIER_LINE[k].map(([x, y]): Pt => [x, y - 3 - TIERS[k].r * 0.4])))
const MIST_SHOWN = [0.8, 0.4, 0.7, 0.9]
// Sombra nas grotas: manchas macias na linha de maior declive onde o relevo afunda, sobre as copas.
const RAVINES = [0, 1, 2].map((k) => {
  const out: string[] = []
  for (let d = 8; d < 150; d += 9 + k * 3) {
    for (let x = X0; x < 1290; x += 6) {
      const p: Pt = [x + (noise(x * 1.3 + d) - 0.5) * 4, tierTop(k)(x) + d]
      if (Math.cos(RELIEF(p[0], p[1])) < -0.84 && p[1] < tierTop(k + 1)(x) + 16 && !inside(HALL_CORE, p)) out.push(blob(p, 9 + k * 4, 2.2 + k * 0.5, Math.round(x * 7 + d), 0.3, 108))
    }
  }
  return out.join('')
})
/*
 * Sombras de nuvem paradas na encosta (centro e raios): o sol do verão deixa o monte manchado de claro e escuro; na
 * primavera e no outono, mais leves; no céu fechado do inverno, nenhuma.
 */
const CLOUD_SHADE = ([[1150, 150, 110, 40], [900, 190, 90, 30], [640, 230, 100, 26], [1240, 290, 80, 34], [470, 290, 60, 16]] as const)
  .map(([x, y, rx, ry], i) => blob([x, y], rx, ry, i * 7 + 3, 0.4, -16)).join('')
const CLOUD_SHADE_SHOWN = [0.14, 0.24, 0.14, 0]

/*
 * Árvores de porte inteiro (as de trás do terraço, as do barranco e todas as do vale): cada uma com tronco, galhos,
 * ramos e a folhagem nas pontas. c é o centro da copa, r o raio dela, base o pé do tronco; hue escolhe a variante de cor
 * da espécie e band a fileira (as de trás pintam antes).
 */
type Kind = 'maple' | 'sakura' | 'kashi' | 'kusu' | 'sugi' | 'hinoki' | 'pine'
type Tree = { base: Pt; c: Pt; r: number; kind: Kind; hue: number; seed: number; band: number }
type Art = Record<'shade' | 'wood' | 'cedar' | 'red' | 'sheen' | 'bark' | 'moss' | 'limbs' | 'twigs' | 'frost' | 'body' | 'light' | 'rim' | 'under' | 'marks' | 'leaves' | 'snow' | 'clumps', string>
/*
 * Cor da copa por espécie, cada uma em variantes, cada variante por estação. Os bordos viram cada um a seu tempo e a
 * seu tom (vermelho, laranja, ouro, carmim, e os que ainda estão no amarelo-esverdeado); uns brotam vermelhos em abril.
 * As cerejeiras: somei-yoshino rosa-pálido, yamazakura quase branca (com a folha nova cor de bronze), e as de flor mais
 * funda. No inverno as caducas ficam só no cinza-arroxeado dos raminhos.
 */
const TINT: Record<Kind, string[][]> = {
  maple: [
    ['#9CCC4C', '#4E8A34', '#CC341C', TWIG],
    ['#B0D658', '#5A9438', '#E8582A', TWIG],
    ['#C2DE6A', '#68A040', '#F0A828', TWIG],
    ['#BAD860', '#44803A', '#A81E1E', TWIG],
    ['#A6D260', '#74AA44', '#DCC43A', TWIG],
    ['#8EC450', '#3E7A30', '#D8401E', TWIG],
  ],
  sakura: [
    ['#F8DCE4', '#4A7A34', '#C86C3A', TWIG],
    ['#FBEFF0', '#54803A', '#D88A3C', TWIG],
    ['#F0B8CA', '#447434', '#B8562E', TWIG],
  ],
  kashi: [['#4E7A3C', '#33602C', '#3E5C32', '#38523A'], ['#5E8840', '#3E6A30', '#4A6636', '#40583C']],
  kusu: [['#9EB44A', '#4C8036', '#5A7A3C', '#4A643E']],
  sugi: [['#2E4E38', '#244432', '#2C4430', '#44462F']],
  hinoki: [['#3A5A3C', '#2E5036', '#365038', '#354A3C']],
  pine: [['#44703E', '#325E30', '#3E6238', '#38543C']],
}
const KINDS = Object.keys(TINT) as Kind[]
const PAINTS = KINDS.flatMap((kind) => TINT[kind].map((_, hue) => ({ kind, hue })))
const BARE: Kind[] = ['maple', 'sakura']

/*
 * Folhosa: o tronco sobe até a forquilha, de onde os galhos abrem em leque até a borda da copa; cada galho solta ramos
 * para os dois lados e a folhagem pousa nas pontas. No bordo o galho sobe e depois se estende deitado, e a folhagem vem
 * em camadas horizontais; na cerejeira abre em taça, com tufos redondos; no kashi e na canforeira os tufos são maiores
 * e fecham a copa numa cúpula lustrosa.
 */
const broadleaf = ({ base, c: [cx, cy], r, kind, seed }: Tree): Art => {
  const maple = kind === 'maple'
  const dense = kind === 'kashi' || kind === 'kusu'
  const flat = maple ? 0.62 : 0.84
  const fork: Pt = [base[0] + (cx - base[0]) * 0.8, cy + r * 0.5]
  const trunk: Pt[] = [base, [base[0] + (noise(seed) - 0.5) * r * 0.3, base[1] + (fork[1] - base[1]) * 0.4], [fork[0] + (noise(seed + 1) - 0.5) * r * 0.3, fork[1] + (base[1] - fork[1]) * 0.35], fork]
  const count = (maple ? 5 : 6) + Math.floor(noise(seed + 2) * 3)
  const boughs = Array.from({ length: count }, (_, k): Pt[] => {
    const a = ((-196 + (212 * (k + 0.5 + (noise(seed + k * 3) - 0.5) * 0.7)) / count) * Math.PI) / 180
    const reach = 0.6 + noise(seed + k * 5) * 0.32
    const tip: Pt = [cx + Math.cos(a) * r * reach, cy + Math.sin(a) * r * flat * reach]
    const from = at(trunk, 0.7 + noise(seed + k * 7) * 0.3)
    return maple
      ? [from, [from[0] + (tip[0] - from[0]) * 0.15, from[1] + (tip[1] - from[1]) * 0.7], [from[0] + (tip[0] - from[0]) * 0.5, tip[1] - r * 0.04], tip]
      : [from, [from[0] + (tip[0] - from[0]) * 0.2, from[1] + (tip[1] - from[1]) * 0.35], [from[0] + (tip[0] - from[0]) * 0.6, from[1] + (tip[1] - from[1]) * 0.85], tip]
  })
  const branches = boughs.flatMap((b, k) => [0.42, 0.68, 0.88].slice(0, r > 44 ? 3 : 2).map((u, j): Pt[] => {
    const from = at(b, u)
    const { tx, ty, nx, ny } = frame(b, u)
    const side = (k + j) % 2 ? 1 : -1
    const len = r * (0.26 + noise(seed + k * 11 + j * 3) * 0.2)
    const tip: Pt = [from[0] + (tx * 0.55 + nx * side * 0.85) * len, from[1] + (ty * 0.55 + ny * side * 0.85) * len * flat - len * 0.12]
    return [from, [from[0] + tx * len * 0.35, from[1] + ty * len * 0.35], [tip[0] - nx * side * len * 0.25, tip[1] + len * 0.08], tip]
  }))
  const tips = [...boughs, ...branches].map((b) => b[3])
  // Além das pontas, a folhagem do miolo da copa; nas sempre-verdes, também a saia de baixo, que esconde a forquilha.
  const spots: Pt[] = [
    ...tips, [cx, cy - r * flat * 0.62], [cx - r * 0.3, cy - r * flat * 0.3], [cx + r * 0.32, cy - r * flat * 0.26],
    ...(dense ? ([[cx, cy], [cx - r * 0.5, cy + r * 0.1], [cx + r * 0.5, cy + r * 0.12]] as Pt[]) : []),
  ]
  const pads = spots.map(([x, y], i) => {
    const w = r * (maple ? 0.3 + noise(seed + i * 13) * 0.16 : dense ? 0.36 + noise(seed + i * 13) * 0.12 : 0.27 + noise(seed + i * 13) * 0.12)
    return { x, y: y - w * 0.1, w, h: w * (maple ? 0.4 : 0.84), n: seed * 7 + i * 3 }
  })
  const shape = (x: number, y: number, w: number, h: number, n: number) => maple ? layer([x, y], w, h, n, (noise(n) - 0.5) * 0.3) : tuft([x, y], w, h, n)
  const each = <T,>(list: T[], draw: (item: T, i: number) => string) => list.map(draw).join('')
  const lift = (c: Pt[], d: number) => curve(c.map(([x, y]): Pt => [x, y - d]))
  return {
    shade: tuft([cx + r * 0.08, cy + r * 0.34], r * 1.04, r * flat * 0.98, seed, 8),
    wood: limb(trunk, r * 0.075, r * 0.05) + each(boughs, (b) => limb(b, r * 0.038, r * 0.012)),
    cedar: '',
    red: '',
    // Veio de luz do lado do tronco que olha para o sol.
    sheen: curve(trunk.map(([x, y]): Pt => [x - r * 0.035, y])),
    // Estrias da casca ao longo do tronco e, no pé, o musgo que sobe do lado da sombra.
    bark: [0.25, 0.5, 0.75].map((t, k) => `M${pt(add(at(trunk, t * 0.8), [(k - 1) * r * 0.025, 0]))}L${pt(add(at(trunk, t * 0.8 + 0.16), [(k - 1) * r * 0.03, 0]))}`).join(''),
    moss: [0, 1, 2].map((k) => dot([base[0] + (noise(seed + k * 3) - 0.3) * r * 0.1, base[1] - r * (0.04 + k * 0.07)])).join(''),
    limbs: each(branches, curve),
    // Raminhos do inverno: leque de fios em cada ponta, abrindo para fora da forquilha, e dois no meio de cada ramo.
    twigs: each(tips, (p, i) => [-52, -26, 0, 26, 52].map((d, j) => `M${pt(p)}l${pt(polar(r * (0.1 + noise(seed + i * 5 + j) * 0.12), angleOf(fork, p) + d - 10))}`).join('')) +
      each(branches, (b, i) => [-1, 1].map((k) => `M${pt(at(b, 0.5))}l${pt(polar(r * 0.14, angleOf(b[0], b[3]) + k * (40 + noise(seed + i) * 20) - 14))}`).join('')),
    // Neve pousada no dorso dos galhos e dos ramos.
    frost: each(boughs, (b) => lift(b, r * 0.03)) + each(branches, (b) => lift(b, r * 0.016)),
    body: each(pads, ({ x, y, w, h, n }) => shape(x, y, w, h, n)),
    light: each(pads, ({ x, y, w, h, n }) => shape(x - w * 0.12, y - h * 0.34, w * 0.68, h * 0.58, n + 3)),
    // Fio de luz no dorso de cada camada, do lado do sol (só nas copas em que ele chega a ter um px).
    rim: r < 36 ? '' : each(pads, ({ x, y, w, h }) => `M${num(x - w * 0.7)} ${num(y - h * 0.55)}Q${num(x - w * 0.2)} ${num(y - h * 1.15)} ${num(x + w * 0.35)} ${num(y - h * 0.8)}`),
    under: each(pads, ({ x, y, w, h }) => maple ? lens([x, y + h * 0.1], w * 0.85, h * 0.8) : lens([x + w * 0.15, y + h * 0.3], w * 0.75, h * 0.5)),
    // Kashi e canforeira: o brilho da folha encerada, em arcos no alto de cada tufo; nas outras, folhas soltas que pegam luz.
    marks: each(pads, ({ x, y, w, h, n }) => dense
      ? [Math.round(noise(n * 2.1))].map((k) => `M${num(x - w * (0.6 - k * 0.5))} ${num(y - h * (0.3 + k * 0.2))}q${num(w * 0.2)} ${num(-h * 0.36)} ${num(w * 0.56)} ${num(-h * 0.3)}`).join('')
      : [0, 1, 2].map((k) => dot([x + (noise(n + k * 3.1) - 0.5) * w * 1.5, y - noise(n + k * 5.3) * h * 0.9])).join('')),
    /*
     * Só nas copas de perto: no bordo, as folhas em estrela que pendem da barra de cada camada; na cerejeira, os cachos
     * de flor (ou de folha) em bolinhas; nas sempre-verdes, os leques de folhas lanceoladas.
     */
    leaves: r < 50 ? '' : each(pads, ({ x, y, w, h, n }) => [0, 1, 2, 3].map((k) => {
      const p: Pt = [x + (noise(n + k * 7.7) - 0.5) * w * 2, y + h * (maple ? 0.2 + noise(n + k * 2.9) * 0.7 : (noise(n + k * 2.9) - 0.6) * 1.2)]
      if (maple) return star(p, r * 0.035 + 1.2, noise(n + k) * 72)
      if (dense) return [-34, 0, 34].map((d) => leaf(p, add(p, polar(r * 0.07 + 1.5, -110 + d + k * 30)), r * 0.014 + 0.5)).join('')
      return [0, 1, 2, 3].map((j) => oval(add(p, polar(r * 0.03, j * 90 + k * 31)), r * 0.022 + 0.6, r * 0.02 + 0.5)).join('')
    }).join('')),
    snow: each(pads.filter(({ n }) => noise(n * 1.3 + 9) < (dense ? 0.78 : 0.3)), ({ x, y, w, h, n }) => maple
      ? layer([x, y - h * 0.5], w * 0.62, h * 0.42, n + 5)
      : tuft([x - w * 0.05, y - h * 0.55], w * 0.62, h * 0.3, n + 5, 6)),
    // Caducas no inverno: só uns punhados de neve presos nas forquilhas das pontas.
    clumps: each(tips.filter((_, i) => noise(seed + i * 4.7) < 0.3), ([x, y], i) => oval([x, y - r * 0.02], r * (0.05 + noise(seed + i) * 0.04), r * 0.022)),
  }
}

/*
 * Sugi e hinoki: o tronco reto e a copa em flecha, de andares de ramos que pendem (a mesma silhueta serrilhada do
 * conifer, com a sombra debaixo de cada andar, o flanco aceso do lado do sol e o outro na sombra). O hinoki é mais
 * largo e de ponta menos aguda.
 */
const spire = ({ base: [bx, by], c: [cx, cy], r, kind, seed }: Tree): Art => {
  const [w, steps] = kind === 'sugi' ? [r * 0.46, 9] : [r * 0.6, 7]
  const [top, foot] = [cy - r * (kind === 'sugi' ? 1.7 : 1.3), cy + r * 0.85]
  const dh = (foot - top) / steps
  // As meias larguras de cada andar são as do conifer, para a sombra e a neve caírem exatas na silhueta.
  const tiers = Array.from({ length: steps }, (_, i) => {
    const half = (k: number) => w * ((i + 1) / steps) * (0.85 + noise(seed + i * 3 + k) * 0.3)
    return { y: top + dh * (i + 1), l: half(-1), rt: half(1), i }
  })
  const each = (draw: (t: (typeof tiers)[number]) => string) => tiers.map(draw).join('')
  return {
    shade: tuft([cx + r * 0.1, foot - r * 0.2], w * 1.5, r * 0.55, seed, 8),
    wood: '',
    cedar: `M${num(cx - r * 0.06)} ${num(foot - 2)}L${num(bx - r * 0.085)} ${num(by)}L${num(bx + r * 0.085)} ${num(by)}L${num(cx + r * 0.06)} ${num(foot - 2)}Z`,
    red: '',
    sheen: `M${num(cx - r * 0.04)} ${num(foot)}L${num(bx - r * 0.05)} ${num(by)}`,
    // A casca do cedro solta em tiras compridas, de alto a baixo.
    bark: `M${num(cx - r * 0.015)} ${num(foot)}L${num(bx - r * 0.02)} ${num(by)}M${num(cx + r * 0.03)} ${num(foot)}L${num(bx + r * 0.045)} ${num(by)}`,
    moss: dot([bx + r * 0.04, by - r * 0.05]),
    rim: '',
    limbs: '',
    twigs: '',
    frost: '',
    body: conifer([cx, foot], foot - top, w * 2, seed, steps),
    light: each(({ y, l }) => `M${num(cx - l * 0.12)} ${num(y - dh * 0.92)}L${num(cx - l * 0.95)} ${num(y - 0.6)}L${num(cx - l * 0.3)} ${num(y - dh * 0.2)}Z`),
    under: each(({ y, l, rt }) => `M${num(cx - l)} ${num(y)}L${num(cx + rt)} ${num(y)}L${num(cx + rt * 0.72)} ${num(y + dh * 0.3)}L${num(cx - l * 0.72)} ${num(y + dh * 0.3)}Z` +
      `M${num(cx + rt * 0.2)} ${num(y - dh * 0.85)}L${num(cx + rt * 0.97)} ${num(y - 0.5)}L${num(cx + rt * 0.45)} ${num(y - dh * 0.25)}Z`),
    // Ramos que pendem em arco na borda de cada andar.
    marks: each(({ y, l, rt, i }) => i < 2 ? '' : `M${num(cx - l * 0.85)} ${num(y - 1)}q${num(l * 0.3)} ${num(-dh * 0.3)} ${num(l * 0.6)} ${num(-dh * 0.36)}M${num(cx + rt * 0.2)} ${num(y - dh * 0.4)}q${num(rt * 0.3)} ${num(dh * 0.04)} ${num(rt * 0.6)} ${num(dh * 0.34)}`),
    leaves: '',
    clumps: '',
    // A divisa de neve em cada andar, da borda à linha do tronco.
    snow: each(({ y, l, rt, i }) => noise(seed + i * 9) > 0.82 ? '' :
      `M${num(cx - l * 0.92)} ${num(y - 1)}Q${num(cx - l * 0.4)} ${num(y - dh * 0.72)} ${num(cx)} ${num(y - dh * 0.98)}Q${num(cx + rt * 0.4)} ${num(y - dh * 0.72)} ${num(cx + rt * 0.92)} ${num(y - 1)}Q${num(cx)} ${num(y - dh * 0.5)} ${num(cx - l * 0.92)} ${num(y - 1)}Z`),
  }
}

/*
 * Pinheiro-vermelho (akamatsu): o tronco alaranjado, torto e limpo até o alto, e a copa em guarda-chuva de almofadas de
 * agulhas, uma no topo e as outras nas pontas dos galhos, mais baixas para os lados.
 */
const redPine = ({ base, c: [cx, cy], r, seed }: Tree): Art => {
  const lean = noise(seed) - 0.5
  const trunk: Pt[] = [base, [base[0] + lean * r * 0.9, base[1] + (cy - base[1]) * 0.4], [cx - lean * r * 0.7, cy + (base[1] - cy) * 0.35], [cx, cy - r * 0.3]]
  const pads = Array.from({ length: 6 }, (_, k) => {
    const side = k === 0 ? 0 : (k - 3) / 2.4 + (noise(seed + k * 3) - 0.5) * 0.3
    const w = r * (k === 0 ? 0.5 : 0.34 + noise(seed + k * 5) * 0.16)
    return { x: cx + side * r * 0.8, y: k === 0 ? cy - r * 0.5 : cy - r * 0.15 + Math.abs(side) * r * 0.3 + (noise(seed + k * 7) - 0.5) * r * 0.2, w, h: w * 0.42, n: seed * 5 + k }
  })
  const each = (draw: (p: (typeof pads)[number], k: number) => string, list = pads) => list.map(draw).join('')
  return {
    shade: tuft([cx + r * 0.08, cy + r * 0.2], r * 1.05, r * 0.55, seed, 8),
    wood: '',
    cedar: '',
    red: limb(trunk, r * 0.07, r * 0.035) + each(({ x, y }, k) => {
      const from = at(trunk, 0.6 + noise(seed + k * 9) * 0.32)
      return limb([from, [from[0] + (x - from[0]) * 0.3, from[1] - r * 0.05], [x - (x - from[0]) * 0.2, y + r * 0.12], [x, y]], r * 0.03, r * 0.012)
    }, pads.slice(1)),
    sheen: curve(trunk.map(([x, y]): Pt => [x - r * 0.03, y])),
    // As placas da casca do akamatsu, separadas por sulcos atravessados.
    bark: [0.12, 0.26, 0.4, 0.54, 0.68].map((t, k) => `M${pt(add(at(trunk, t), [-r * 0.05, 0]))}l${num(r * 0.09)} ${num((k % 2 ? 1 : -1) * r * 0.025)}`).join(''),
    moss: '',
    rim: each(({ x, y, w, h }) => `M${num(x - w * 0.75)} ${num(y - h * 0.5)}Q${num(x - w * 0.2)} ${num(y - h * 1.5)} ${num(x + w * 0.3)} ${num(y - h * 1.1)}`),
    limbs: '',
    twigs: '',
    frost: '',
    body: each(({ x, y, w, h, n }) => pad([x, y], w, h, n)),
    light: each(({ x, y, w, h, n }) => pad([x - w * 0.12, y - h * 0.3], w * 0.66, h * 0.6, n + 1)),
    under: each(({ x, y, w, h }) => lens([x, y + h * 0.15], w * 0.92, h * 0.6)),
    // Agulhas: tufos de traços curtos espetados no dorso da almofada.
    marks: each(({ x, y, w, h, n }) => [-0.6, -0.3, 0, 0.3, 0.6].map((u, j) => `M${num(x + u * w)} ${num(y - h * 0.5)}l${num((u + noise(n + j) - 0.5) * w * 0.2)} ${num(-h * (0.7 + noise(n + j * 3) * 0.5))}`).join('')),
    leaves: '',
    clumps: '',
    snow: each(({ x, y, w, h, n }) => noise(n * 1.7) > 0.8 ? '' : pad([x, y - h * 0.62], w * 0.72, h * 0.45, n + 2)),
  }
}
const ART: Record<Kind, (t: Tree) => Art> = { maple: broadleaf, sakura: broadleaf, kashi: broadleaf, kusu: broadleaf, sugi: spire, hinoki: spire, pine: redPine }
const ART_KEYS: (keyof Art)[] = ['shade', 'wood', 'cedar', 'red', 'sheen', 'bark', 'moss', 'limbs', 'twigs', 'frost']
const PAINT_KEYS: (keyof Art)[] = ['body', 'light', 'rim', 'under', 'marks', 'leaves', 'snow', 'clumps']

/*
 * Um arvoredo pronto para pintar: por fileira, a madeira de todas as árvores junta e a folhagem agrupada por cor (um
 * caminho por espécie e variante), para que centenas de árvores saiam em poucas dezenas de elementos. r é o raio médio
 * da fileira, que dá a espessura dos traços.
 */
const groveOf = (trees: Tree[]) => Array.from({ length: Math.max(-1, ...trees.map((t) => t.band)) + 1 }, (_, b) => {
  const list = trees.filter((t) => t.band === b).map((t) => ({ t, art: ART[t.kind](t) }))
  const join = (key: keyof Art, own = list) => own.map(({ art }) => art[key]).join('')
  return {
    r: list.reduce((sum, { t }) => sum + t.r, 0) / Math.max(1, list.length),
    ...(Object.fromEntries(ART_KEYS.map((key) => [key, join(key)])) as Record<keyof Art, string>),
    paints: PAINTS.map(({ kind, hue }) => {
      const own = list.filter(({ t }) => t.kind === kind && t.hue === hue)
      return Object.fromEntries(PAINT_KEYS.map((key) => [key, join(key, own)])) as Record<keyof Art, string>
    }),
    // Sombra que cada tronco deita na neve, para o lado oposto ao sol.
    cast: list.map(({ t: { base, r } }) => `M${pt(base)}l${num(r * 1.3)} ${num(-r * 0.3)}`).join(''),
  }
})
type GrovePaths = ReturnType<typeof groveOf>
const plant = (x: number, cy: number, r: number, kind: Kind, n: number, band: number): Tree =>
  ({ base: [x + (noise(n * 1.9) - 0.5) * r * 0.3, cy + r * 1.2], c: [x, cy], r, kind, hue: Math.floor(noise(n * 6.1) * TINT[kind].length), seed: n % 9973, band })

/*
 * Fileiras de árvores de porte inteiro: em cada fileira, de x0 a x1, o centro da copa na altura line(x, row) e o raio
 * size(x, y, row), uma ao lado da outra com as copas se tocando; keep recusa as que cairiam onde não devem.
 */
const rowsOf = (
  count: number, x0: number, x1: number, line: (x: number, row: number) => number, size: (x: number, y: number, row: number) => number,
  kind: (x: number, y: number, n: number) => Kind, keep: (c: Pt, r: number) => boolean, seed: number,
) => {
  const trees: Tree[] = []
  for (let row = 0; row < count; row++) {
    for (let x = x0 + noise(seed + row * 9.1) * 30; x < x1;) {
      const n = seed + row * 211 + Math.round(x)
      const y = line(x, row)
      const r = size(x, y, row) * (0.85 + noise(n * 1.3) * 0.3)
      const c: Pt = [x, y + (noise(n * 2.1) - 0.5) * r * 0.3]
      if (keep(c, r)) trees.push(plant(x, c[1], r, kind(x, c[1], noise(n * 4.9)), n, row))
      x += r * (1.05 + noise(n * 2.7) * 0.4)
    }
  }
  return trees
}

/*
 * Terraço a leste do salão, um metro abaixo do piso: chão de saibro com o caminho de lajes (ishidatami) no meio, que
 * segue para o Okunoin. T projeta um ponto dele. A boca da escada que desce à cascata (w -5 a -2, do n 8 para o sul)
 * fica aberta: nem chão, nem cerca, nem muro ali.
 */
const T = (w: number, n: number, h = -1) => P(w, n, h)
const TERRACE = polyD([T(3.2, 0), T(-2, 0), T(-2, 8), T(-5, 8), T(-5, 0), T(-8, 0), T(-8, 35), T(0.6, 35), T(0.6, 10.5), T(3.2, 10.5)])
const inTerrace = (w: number, n: number) => !(w > -5.2 && w < -1.8 && n < 8.3)
// Altura do muro de arrimo do lado leste: o barranco sobe para o norte e o muro encurta.
const wallDrop = (n: number) => 4.2 - 2 * (n / 34)
/*
 * Ramal do caminho que sai do terraço para leste e sobe, em degraus largos, contornando a cabeceira do vale até o
 * Okunoin: t de 0 (no terraço) a 1 (na borda da tela); side -1 é a beira de cá, +1 a de lá; lift, metros acima do piso.
 */
const spurAt = (t: number, side: number, lift = 0) => P(-8 - 27 * t, 21.5 - 1.5 * t + side * 1.6, -1 + 4.6 * Math.max(0, t) ** 1.3 + lift)
const SPUR_D = polyD([...samples(20).map((t) => spurAt(t, -1)), ...samples(20).reverse().map((t) => spurAt(t, 1))])
// Espelho dos degraus do ramal (a sombra de cada um) e o fio de luz na quina.
const SPUR_STEPS = samples(34).slice(2).map((t) => `M${pt(spurAt(t, -1))}L${pt(spurAt(t, 1))}`).join('')
const SPUR_NOSES = samples(34).slice(2).map((t) => `M${pt(spurAt(t + 0.006, -1))}L${pt(spurAt(t + 0.006, 1))}`).join('')

// Lajes do caminho: fiadas atravessadas, com as juntas desencontradas, em três tons de pedra; e as do mirante do canto.
const SLAB_LIST = [
  ...Array.from({ length: 21 }, (_, i) => {
    const cuts = [-6.5, -5.3 + noise(i * 3) * 0.5, -4.1 + noise(i * 5) * 0.5, -2.9 + noise(i * 7) * 0.5, -1.6]
    return cuts.slice(1).map((w1, j) => ({ w0: cuts[j], w1, n0: 8.5 + i * 1.25, tone: Math.floor(noise(i * 7 + j * 3) * 3) }))
  }).flat(),
  ...Array.from({ length: 6 }, (_, i) => [-7.3, -6.3 + noise(i * 9) * 0.3].map((w0, j) => ({ w0, w1: j ? -5.5 : -6.3 + noise(i * 9) * 0.3, n0: 0.7 + i * 1.25, tone: Math.floor(noise(i * 11 + j * 5) * 3) }))).flat(),
]
const SLABS = [0, 1, 2].map((tone) => SLAB_LIST.filter((slab) => slab.tone === tone).map(({ w0, w1, n0 }) =>
  polyD([T(w0 + 0.05, n0 + 0.05), T(w1 - 0.05, n0 + 0.05), T(w1 - 0.05, n0 + 1.2), T(w0 + 0.05, n0 + 1.2)])).join(''))
// Quina de cada laje que pega a luz (a borda sul, voltada para quem olha).
const SLAB_EDGES = SLAB_LIST.map(({ w0, w1, n0 }) => `M${pt(T(w0 + 0.1, n0 + 0.06))}L${pt(T(w1 - 0.1, n0 + 0.06))}`).join('')
// O que se espalha no chão do terraço: os grãos do saibro e, por estação, pétalas, folhas de bordo ou pegadas na neve.
const scatter = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i): Pt => [-7.8 + noise(i * 1.7 + seed) * 8.2, 0.3 + noise(i * 2.9 + seed + 1) * 34.4])
    .filter(([w, n]) => inTerrace(w, n)).map(([w, n]) => dot(T(w, n)))
const GRAVEL = [0, 1].map((k) => scatter(240, 3 + k * 40).join(''))
const TERRACE_LITTER = [0, 1].map((k) => scatter(170, 90 + k * 40).join(''))
const FOOTPRINTS = Array.from({ length: 70 }, (_, i) => dot(T(-4 + (i % 2 ? 0.25 : -0.25) + (noise(i * 3.1) - 0.5) * 2, 9 + i * 0.36))).join('')

/*
 * Pano de muro de arrimo (ishigaki) de pedra bruta: face(u, v) projeta o ponto a u metros ao longo do muro e v metros
 * abaixo do alto; drop(u) é a altura dele ali. Fiadas de altura desigual, pedras de largura desigual com os cantos fora
 * de esquadro, em três tons; a fiada de cima é o capeamento. Musgo nas juntas de baixo, escorridos, e neve nos rebordos.
 */
const wallOf = (face: (u: number, v: number) => Pt, len: number, drop: (u: number) => number, seed: number) => {
  const stones: { u: number; v: number; wd: number; hgt: number; n: number }[] = []
  for (let row = 0, v = 0.22; v < 4.4; row++) {
    const hgt = 0.42 + noise(seed + row * 3) * 0.26
    for (let u = -noise(seed + row * 7) * 0.8; u < len;) {
      const wd = 0.6 + noise(seed + row * 31 + u * 5) * 0.8
      if (v + hgt * 0.5 < drop(u + wd / 2)) stones.push({ u: Math.max(0, u), v, wd: Math.min(len, u + wd) - Math.max(0, u), hgt, n: seed + row * 31 + Math.round(u * 9) })
      u += wd
    }
    v += hgt
  }
  const pick3 = (k: number) => stones.filter(({ n }) => Math.floor(noise(n * 1.3) * 3) === k)
  return {
    d: polyD([face(0, 0), face(len, 0), ...samples(8).reverse().map((t) => face(len * t, drop(len * t)))]),
    tones: [0, 1, 2].map((k) => pick3(k).map(({ u, v, wd, hgt, n }) => polyD([
      face(u + 0.04 + noise(n) * 0.06, v + 0.04), face(u + wd - 0.04, v + 0.03 + noise(n + 1) * 0.06),
      face(u + wd - 0.04 - noise(n + 2) * 0.06, v + hgt - 0.04), face(u + 0.05, v + hgt - 0.04 - noise(n + 3) * 0.05),
    ])).join('')),
    coping: lineD([face(0, 0.11), face(len, 0.11)]),
    moss: stones.filter(({ v, n }) => v > 1.1 && noise(n * 2.3) < 0.45).map(({ u, v, wd, hgt, n }) => dot(face(u + wd * noise(n * 5.1), v + hgt))).join(''),
    stains: stones.filter(({ n }) => noise(n * 4.1) < 0.1).map(({ u, v, wd }) => `M${pt(face(u + wd * 0.5, v))}L${pt(face(u + wd * 0.5, v + 1.3))}`).join(''),
    snow: stones.filter(({ n }) => noise(n * 3.7) < 0.4).map(({ u, v, wd }) => lineD([face(u + 0.1, v + 0.03), face(u + wd - 0.1, v + 0.03)])).join(''),
    // Hera-do-japão (tsuta) que desce do capeamento em cordões de folhas: verde, escarlate no outono, só o cipó no inverno.
    ivy: Array.from({ length: Math.ceil(len / 1.3) }, (_, i) => noise(seed + i * 7.3) > 0.5 ? '' : Array.from({ length: 3 + Math.floor(noise(seed + i * 2.9) * 7) }, (_, k) =>
      dot(face(Math.min(len, i * 1.3 + noise(seed + i) + (noise(seed + i * 5 + k) - 0.5) * 0.4), Math.min(drop(i * 1.3), 0.15 + k * 0.24)))).join('')).join(''),
    // Pingentes de gelo debaixo do capeamento, onde a neve derrete e escorre.
    icicles: Array.from({ length: Math.ceil(len * 1.4) }, (_, i) => {
      const u = Math.min(len - 0.1, (i + noise(seed + i * 3.3)) / 1.4)
      return noise(seed + i * 6.1) > 0.4 ? '' : polyD([face(u, 0.2), face(u + 0.1, 0.2), face(u + 0.05, 0.42 + noise(seed + i * 8.7) * 0.4)])
    }).join(''),
  }
}
// Os panos, na ordem de pintura: o do leste, os dois do sul (de cada lado da boca da escada) e o do aterro do ramal.
const WALLS = [
  wallOf((u, v) => P(-8, u, -1 - v), 35, wallDrop, 100),
  wallOf((u, v) => P(-8 + u, 0, -1 - v), 3, () => 4.2, 300),
  wallOf((u, v) => P(-2 + u, 0, -1 - v), 5.2, () => 4.2, 500),
]
const SPUR_WALL = wallOf((u, v) => spurAt(u / 27, -1, -v), 27, (u) => 2.6 + u / 27, 700)

// Cerca baixa (komayose) ao longo de uma linha no chão: mourões a cada metro e meio, duas travessas e o corrimão.
const fenceOf = (line: (u: number) => Pt, len: number) => {
  const posts = samples(Math.round(len / 1.5)).map((t) => line(t * len))
  const rail = (h: number) => lineD(posts.map(([x, y]): Pt => [x, y - h]))
  return { posts: posts.map(([x, y]) => `M${num(x)} ${num(y)}v-12.5`).join(''), rails: rail(4.6) + rail(8.6), top: rail(11.6) }
}
const joinFences = (list: ReturnType<typeof fenceOf>[]) => ({ posts: list.map((f) => f.posts).join(''), rails: list.map((f) => f.rails).join(''), top: list.map((f) => f.top).join('') })
// A do terraço abre onde sai o ramal; a do ramal tem a beira de lá (pintada antes do piso dele) e a de cá.
const FENCE = joinFences([fenceOf((u) => T(-7.7, 23.4 + u), 11.2), fenceOf((u) => T(-7.7, 0.3 + u), 19.4), fenceOf((u) => T(-7.7 + u, 0.3), 2.5), fenceOf((u) => T(-1.8 + u, 0.3), 4.8)])
const SPUR_FENCE = [1, -1].map((side) => fenceOf((u) => spurAt(u / 27, side * 0.9), 27))

/*
 * Lanterna de pedra (tōrō) do tipo Kasuga, no eixo x com o pé em y e k px por metro: a base (kiso), o fuste (sao) com
 * o anel, a mesa (chūdai), a caixa do fogo (hibukuro) com a janela, o chapéu (kasa) de cantos virados (warabite) e a
 * joia (hōju). O lado direito fica na sombra.
 */
const toro = ([x, y]: Pt, k: number, seed: number) => {
  // Trapézio no eixo: largura w embaixo (na altura h0) e top em cima (h1), em metros; from e to recortam a largura.
  const q = (w: number, h0: number, h1: number, top = w, from = -1, to = 1) =>
    `M${num(x + (from * w * k) / 2)} ${num(y - h0 * k)}L${num(x + (to * w * k) / 2)} ${num(y - h0 * k)}L${num(x + (to * top * k) / 2)} ${num(y - h1 * k)}L${num(x + (from * top * k) / 2)} ${num(y - h1 * k)}Z`
  const parts: [number, number, number, number?][] = [[0.9, 0, 0.14], [0.72, 0.14, 0.3, 0.44], [0.28, 0.3, 1.04], [0.38, 0.62, 0.7], [0.46, 1.04, 1.16, 0.76], [0.76, 1.16, 1.24], [0.5, 1.24, 1.64]]
  const xy = (dx: number, h: number) => `${num(x + dx * k)} ${num(y - h * k)}`
  return {
    stone: parts.map(([w, h0, h1, top]) => q(w, h0, h1, top)).join('') +
      `M${xy(-0.68, 1.6)}Q${xy(-0.6, 1.7)} ${xy(-0.36, 1.76)}L${xy(-0.1, 1.98)}L${xy(0.1, 1.98)}L${xy(0.36, 1.76)}Q${xy(0.6, 1.7)} ${xy(0.68, 1.6)}L${xy(0.5, 1.63)}L${xy(-0.5, 1.63)}Z` +
      `M${xy(-0.1, 1.98)}Q${xy(-0.16, 2.1)} ${xy(0, 2.24)}Q${xy(0.16, 2.1)} ${xy(0.1, 1.98)}Z`,
    shade: parts.map(([w, h0, h1, top]) => q(w, h0, h1, top, 0.2, 1)).join('') + `M${xy(0.04, 1.98)}L${xy(0.1, 1.98)}L${xy(0.36, 1.76)}Q${xy(0.6, 1.7)} ${xy(0.68, 1.6)}L${xy(0.5, 1.63)}L${xy(0.1, 1.63)}Z`,
    window: q(0.2, 1.31, 1.56),
    // Musgo e líquen na base e no chapéu das mais velhas.
    moss: [0, 1, 2, 3].map((j) => dot([x + (noise(seed + j * 3) - 0.5) * 0.8 * k, y - (j % 2 ? 1.7 : 0.1 + noise(seed + j) * 0.2) * k])).join(''),
    snow: `M${xy(-0.62, 1.68)}Q${xy(-0.32, 1.84)} ${xy(-0.1, 2.04)}Q${xy(0, 2.3)} ${xy(0.1, 2.04)}Q${xy(0.32, 1.84)} ${xy(0.62, 1.68)}Q${xy(0, 1.82)} ${xy(-0.62, 1.68)}Z` + q(0.7, 1.24, 1.29) + q(0.86, 0.14, 0.18),
    cast: `M${num(x)} ${num(y)}l${num(k * 1.3)} ${num(-k * 0.28)}`,
  }
}
const TORO_SPOTS: [number, number, number][] = [[-7, 33, 12], [-0.9, 31, 12], [-7, 29.6, 12], [-7, 24.2, 12], [-7, 18.6, 12], [-0.9, 13, 12], [-7, 11.4, 12], [-6.9, 1.5, 15]]
const TOROS = TORO_SPOTS.map(([w, n, k], i) => toro(T(w, n), k, i * 17 + 5))

/*
 * Bandeiras votivas (nobori): o mastro de bambu, a travessa no alto e o pano comprido e estreito preso por alças, com
 * os dizeres em coluna (aqui, só os borrões dos caracteres). Vermelhas de letra branca e brancas de letra vermelha.
 */
const NOBORI = [16.2, 15, 13.8, 9.8, 8.6, 7.4, 6.2, 5].map((n, i) => {
  const [x, y] = T(-7.25, n)
  const sway = (noise(i * 3.3) - 0.5) * 1.6
  return {
    pole: `M${num(x)} ${num(y)}V${num(y - 43)}M${num(x + 1)} ${num(y - 41.6)}H${num(x - 7.8)}`,
    flag: polyD([[x - 0.7, y - 40.6], [x - 7.4, y - 41.4], [x - 7.7 + sway, y - 26], [x - 7.2 - sway, y - 10.6], [x - 0.7, y - 10]]),
    marks: [0, 1, 2, 3, 4].map((j) => {
      const cy = y - 37 + j * 5.4
      return `M${num(x - 5.9)} ${num(cy)}h3.6M${num(x - 4.1)} ${num(cy - 1.7)}v3.6M${num(x - 5.7)} ${num(cy + 1.9)}l3.2 -0.5`
    }).join(''),
    loops: [0, 1, 2, 3, 4, 5].map((j) => `M${num(x - 0.7)} ${num(y - 38 + j * 5.4)}h1.2`).join(''),
    cast: `M${num(x)} ${num(y)}l26 -5.6`,
  }
})
const joinNobori = (key: keyof (typeof NOBORI)[number], k: number) => NOBORI.filter((_, i) => i % 2 === k).map((b) => b[key]).join('')

// Caixa na projeção do salão: as três faces que quem olha vê (o tampo, a face sul e a face leste).
const box = (w0: number, w1: number, n0: number, n1: number, h0: number, h1: number) => ({
  top: polyD([P(w0, n0, h1), P(w1, n0, h1), P(w1, n1, h1), P(w0, n1, h1)]),
  south: polyD([P(w0, n0, h0), P(w1, n0, h0), P(w1, n0, h1), P(w0, n0, h1)]),
  east: polyD([P(w0, n0, h0), P(w0, n1, h0), P(w0, n1, h1), P(w0, n0, h1)]),
})
/*
 * Chōzuya, o bebedouro onde se lavam as mãos e a boca: a bacia de pedra (chōzubachi) cheia até a borda, a bica de bambu
 * (kakei), as conchas (hishaku) pousadas na travessa e o telhadinho de duas águas em quatro esteios.
 */
const BASIN = {
  stone: box(-6.9, -5.7, 26.3, 27.3, -1, -0.4),
  water: polyD([P(-6.78, 26.42, -0.42), P(-5.82, 26.42, -0.42), P(-5.82, 27.18, -0.42), P(-6.78, 27.18, -0.42)]),
  spout: `M${pt(T(-6.3, 27.25))}L${pt(P(-6.3, 27.25, 0.05))}L${pt(P(-6.3, 26.85, -0.12))}`,
  ladles: [0, 1, 2].map((j) => `M${pt(P(-6.7 + j * 0.34, 26.36, -0.36))}L${pt(P(-6.62 + j * 0.34, 27.05, -0.36))}`).join(''),
  cups: [0, 1, 2].map((j) => dot(P(-6.62 + j * 0.34, 27.05, -0.36))).join(''),
  posts: ([[-7.3, 25.9], [-5.3, 25.9], [-5.3, 27.7], [-7.3, 27.7]] as Pt[]).map(([w, n]) => `M${pt(T(w, n))}L${pt(P(w, n, 1.25))}`).join(''),
  roofSouth: polyD([P(-7.6, 25.6, 1.2), P(-5, 25.6, 1.2), P(-5.2, 26.8, 1.95), P(-7.4, 26.8, 1.95)]),
  roofEast: polyD([P(-7.6, 25.6, 1.2), P(-7.6, 28, 1.2), P(-7.4, 26.8, 1.95)]),
  ridge: lineD([P(-7.45, 26.8, 2), P(-5.15, 26.8, 2)]),
  // Fiadas de casca no pano do telhado.
  courses: [0.25, 0.5, 0.75].map((t) => lineD([lerp(P(-7.6, 25.6, 1.2), P(-7.4, 26.8, 1.95), t), lerp(P(-5, 25.6, 1.2), P(-5.2, 26.8, 1.95), t)])).join(''),
}
/*
 * Os bancos da casa de chá (shōgi) forrados de feltro vermelho (hi-mōsen) junto à parede do salão, e o guarda-sol
 * vermelho de papel (nodate-gasa) entre eles.
 */
const BENCHES = [[18, 20.6], [22.2, 24.8], [26.4, 29]].map(([n0, n1]) => ({
  felt: box(-2.1, -1.1, n0, n1, -0.66, -0.52),
  legs: [n0 + 0.2, n1 - 0.2].flatMap((n) => [-2.05, -1.15].map((w) => `M${pt(P(w, n, -0.66))}L${pt(T(w, n))}`)).join(''),
  cast: `M${pt(T(-2.1, n0 + 0.2))}L${pt(T(-2.1, n1))}`,
}))
const joinBench = (face: 'top' | 'south' | 'east') => BENCHES.map((b) => b.felt[face]).join('')
const PARASOL_AT = T(-1.6, 21.4)
const PARASOL = (([x, y]: Pt) => ({
  pole: `M${num(x)} ${num(y)}V${num(y - 31)}`,
  canopy: `M${num(x - 18)} ${num(y - 25)}Q${num(x - 11)} ${num(y - 35)} ${num(x)} ${num(y - 37)}Q${num(x + 11)} ${num(y - 35)} ${num(x + 18)} ${num(y - 25)}Q${num(x)} ${num(y - 19.5)} ${num(x - 18)} ${num(y - 25)}Z`,
  under: `M${num(x - 18)} ${num(y - 25)}Q${num(x)} ${num(y - 19.5)} ${num(x + 18)} ${num(y - 25)}Q${num(x)} ${num(y - 27.5)} ${num(x - 18)} ${num(y - 25)}Z`,
  ribs: [-0.8, -0.45, -0.15, 0.15, 0.45, 0.8].map((u) => `M${num(x)} ${num(y - 37)}Q${num(x + u * 10)} ${num(y - 33)} ${num(x + u * 18)} ${num(y - 24.4 + (1 - Math.abs(u)) * 3.4)}`).join(''),
  snow: `M${num(x - 13)} ${num(y - 31.5)}Q${num(x - 7)} ${num(y - 36.5)} ${num(x)} ${num(y - 38)}Q${num(x + 7)} ${num(y - 36.5)} ${num(x + 13)} ${num(y - 31.5)}Q${num(x)} ${num(y - 34.5)} ${num(x - 13)} ${num(y - 31.5)}Z`,
}))(PARASOL_AT)
// Tabuleta (tatefuda) ao lado da boca da escada: dois esteios, a tábua caiada com os dizeres e o telhadinho.
const SIGN = (([x, y]: Pt) => ({
  posts: `M${num(x - 4)} ${num(y)}v-17M${num(x + 4)} ${num(y + 0.8)}v-17`,
  board: polyD([[x - 5.4, y - 14.6], [x + 5.4, y - 13.8], [x + 5.4, y - 6.4], [x - 5.4, y - 7.2]]),
  roof: polyD([[x - 7, y - 16], [x, y - 19.4], [x + 7, y - 15], [x + 7, y - 13.8], [x - 7, y - 14.8]]),
  text: [-3.6, -1.2, 1.2, 3.6].map((dx) => `M${num(x + dx)} ${num(y - 13.2 + dx * 0.07)}v5`).join(''),
}))(T(-5.9, 9.4))

/*
 * As árvores de porte inteiro de trás: as do pé do monte, atrás do terraço e do ramal (até a linha deles, que as corta
 * por baixo), e as do barranco, que crescem do fundo da cabeceira do vale e cobrem o pé dos muros.
 */
const backKind = (x: number, y: number, n: number): Kind => smooth2(x / 90, y / 60, 13) > 0.6
  ? pick<Kind>(['sugi', 'sugi', 'hinoki'], n)
  : pick<Kind>(['kashi', 'kashi', 'kusu', 'kashi', 'sugi', 'hinoki', 'pine', 'pine', 'maple', 'maple', 'sakura', 'sakura', 'kusu'], n)
const BACK_GROVE = groveOf(rowsOf(5, 962, 1310, (x, row) => tierTop(3)(x) + 12 + row * 27, (_x, _y, row) => 23 + row * 2, backKind, ([x, y]) => y < (x < 1088 ? 350 : 386), 20000))
// Pé dos muros na tela: o do leste até onde o ramal sai, e dali o do aterro do ramal.
const wallFootY = (x: number) => Math.max(
  x < 1090 ? P(-8, (x - 873.2) / 6.2, -1 - wallDrop((x - 873.2) / 6.2))[1] : 0,
  x > 1006 ? spurAt((x - 1006) / 272, -1, -2.6 - (x - 1006) / 272)[1] : 0,
)
const ravineKind = (_x: number, _y: number, n: number) => pick<Kind>(['maple', 'maple', 'sakura', 'maple', 'kashi', 'maple', 'sakura', 'kusu', 'maple', 'hinoki'], n)
const RAVINE_GROVE = groveOf(rowsOf(4, 900, 1310, (x, row) => wallFootY(x) + 14 + row * 26, (_x, _y, row) => 24 + row * 2, ravineKind, ([x, y], r) => y < valleyY(x) + 24 && x - r * 0.7 > 896, 40000))
// Chão do barranco, do pé dos muros para baixo: a terra da mata, que as copas do vale cobrem.
const RAVINE_D = polyD([P(3.4, 0, -5.3), P(-8, 0, -5.3), ...Array.from({ length: 42 }, (_, i): Pt => [880 + i * 10, wallFootY(880 + i * 10) - 5]), [1290, 640], [750, 640]])
const FLOOR = ['#4A5632', '#2C4226', '#5A3A24', '#CDD6E2']
/*
 * O barranco debaixo do muro do sul, por onde desce a escada: três arrimos baixos de pedra solta (dan), samambaias nas
 * juntas e a azaleia baixa na beira de lá; nada alto, que a escada passa por cima.
 */
const BANK_DAN = [512, 540, 570].map((y, k) => Array.from({ length: 26 }, (_, i) => {
  const x = 772 + i * 5.2 + noise(i * 3 + k * 20) * 2
  return oval([x, y + (x - 772) * 0.12 + noise(i * 7 + k) * 2], 2.2 + noise(i * 5 + k * 9) * 1.4, 1.5 + noise(i + k) * 0.8)
}).join(''))
const BANK_FERNS = Array.from({ length: 22 }, (_, i) => {
  const [x, y] = [776 + noise(i * 3.7) * 124, 500 + noise(i * 5.3) * 100]
  return [-70, -35, 0, 35, 70].map((d) => `M${num(x)} ${num(y)}q${pt(polar(4, -90 + d * 0.6))} ${pt(polar(7 + noise(i + d) * 3, -90 + d))}`).join('')
}).join('')
const BANK_SHRUBS = fieldOf(Array.from({ length: 16 }, (_, i) => {
  const y = 462 + i * 9.4
  return cluster([890 + noise(i * 2.3) * 14 + (y - 462) * 0.06, y], 6 + noise(i * 4.1) * 4, i % 3 ? 'azalea' : 'kashi', 0, i + 900, 0.2)
}).flat())

// O monte só aparece acima da crista do recinto: à esquerda do salão, o que fica abaixo dela é da parte Precinct.
const HILL_CLIP = polyD([[240, 0], [1300, 0], [1300, 720], [470, 720], [470, 364], [380, 356], [250, 344], [240, 344]])
// Árvores velhas que passam da mata no plano do meio: já de porte inteiro, mas miúdas, fazem a ponte entre as bolotas
// de longe e as de trás do terraço.
const MID_GROVE = groveOf(rowsOf(3, 480, 1310, (x, row) => tierTop(3)(x) - 52 + row * 17, () => 14, backKind, ([x, y]) => !inside(HALL_CORE, [x, y]) && noise(x * 1.3 + y * 0.7) < 0.42, 15000))
/*
 * Afloramentos de chert na encosta (iwakura), onde a mata não pega: a pedra em estratos inclinados, a face de cima
 * acesa e a de baixo na sombra, com as juntas, o musgo nos rebordos e a neve no inverno (centro, raios e o plano).
 */
const CRAGS = ([[1168, 150, 20, 11, 1], [1236, 214, 24, 13, 2], [1092, 232, 18, 10, 2], [934, 150, 14, 7, 1], [1262, 110, 13, 7, 0], [700, 214, 12, 6, 1]] as const).map(([x, y, rx, ry, tier], i) => ({
  tier,
  d: blob([x, y], rx, ry, i * 11 + 3, 0.5, -14),
  top: blob([x - rx * 0.15, y - ry * 0.4], rx * 0.7, ry * 0.45, i * 11 + 5, 0.5, -14),
  beds: [-0.4, -0.05, 0.3, 0.6].map((v, k) => `M${num(x - rx * 0.8)} ${num(y + v * ry + 2)}L${num(x + rx * 0.8)} ${num(y + v * ry - 2 - noise(i + k) * 2)}`).join(''),
  joints: [-0.5, 0, 0.45].map((u, k) => `M${num(x + u * rx)} ${num(y - ry * 0.6)}l${num(2 + noise(i * 3 + k) * 2)} ${num(ry * 1.1)}`).join(''),
  moss: Array.from({ length: 6 }, (_, k) => dot([x + (noise(i * 7 + k) - 0.5) * rx * 1.5, y + ry * (0.3 + noise(i * 9 + k) * 0.5)])).join(''),
  snow: blob([x - rx * 0.1, y - ry * 0.6], rx * 0.75, ry * 0.32, i * 11 + 7, 0.4, -14),
}))
/*
 * Um hokora na beira de lá do ramal: o torii vermelhão (os dois esteios, o nuki, o kasagi de pontas erguidas), os três
 * degraus de pedra, o santuariozinho de madeira com a porta de treliça e o telhado de duas águas, e as duas bandeiras.
 */
const HOKORA = (([x, y]: Pt) => ({
  posts: `M${num(x - 7)} ${num(y)}L${num(x - 6)} ${num(y - 17)}M${num(x + 7)} ${num(y + 1)}L${num(x + 6)} ${num(y - 16)}M${num(x - 8)} ${num(y - 13)}L${num(x + 8)} ${num(y - 12)}`,
  kasagi: `M${num(x - 11)} ${num(y - 19.4)}Q${num(x)} ${num(y - 16.6)} ${num(x + 11)} ${num(y - 18.4)}L${num(x + 10.4)} ${num(y - 15.8)}Q${num(x)} ${num(y - 14.6)} ${num(x - 10.4)} ${num(y - 16.8)}Z`,
  steps: [0, 1, 2].map((k) => `M${num(x - 4 + k)} ${num(y - 2 - k * 2)}h${num(14 - k * 2)}`).join(''),
  body: polyD([[x - 2, y - 8], [x + 10, y - 7.4], [x + 10, y - 15.4], [x - 2, y - 16]]),
  door: polyD([[x + 1.6, y - 8.2], [x + 6.4, y - 8], [x + 6.4, y - 13.6], [x + 1.6, y - 13.8]]),
  roof: polyD([[x - 5, y - 16.6], [x + 4, y - 22.6], [x + 13, y - 16], [x + 13, y - 14.4], [x - 5, y - 15]]),
  flags: [-13, 16].map((dx) => polyD([[x + dx, y - 20], [x + dx + 3.4, y - 19.6], [x + dx + 3.4, y - 7], [x + dx, y - 7.4]])).join(''),
  poles: [-13, 16].map((dx) => `M${num(x + dx)} ${num(y + 1)}v-22.4`).join(''),
}))(spurAt(0.56, 1.9))
// Os torii miúdos que os fiéis doam, em fila pela trilha que sobe do hokora mata adentro, cada vez menores.
const TORII_ROW = (([x, y]: Pt) => Array.from({ length: 6 }, (_, i) => {
  const [tx, ty, a] = [x + 24 + i * 6.5, y - 5 - i * 5.4, 4.6 - i * 0.5]
  return { posts: `M${num(tx - a)} ${num(ty)}v${num(-a * 2.2)}M${num(tx + a)} ${num(ty)}v${num(-a * 2.2)}`, lintel: `M${num(tx - a * 1.5)} ${num(ty - a * 2.3)}h${num(a * 3)}M${num(tx - a * 1.1)} ${num(ty - a * 1.7)}h${num(a * 2.2)}` }
}))(spurAt(0.56, 1.9))
/*
 * A casa de chá (chaya) debaixo do ramal, no barranco: as paredes de tábua, o noren índigo na porta, o telhado de duas
 * águas com as fiadas de telha, a lanterna de papel vermelha (chōchin) na quina e o banco de feltro na frente. As copas
 * do barranco passam na frente dela. Q projeta os pontos dela, 1,3 m abaixo das cotas do terraço: o chão do barranco.
 */
const Q = (w: number, n: number, h: number) => P(w, n, h - 1.3)
const CHAYA = {
  // Sombra do beiral na parede e a tabuleta (kanban) pendurada ao lado da porta.
  eave: polyD([Q(-24, 10, -1), Q(-16, 10, -1), Q(-16, 10, -1.5), Q(-24, 10, -1.5)]),
  kanban: polyD([Q(-22.6, 10, -1.7), Q(-22, 10, -1.7), Q(-22, 10, -3), Q(-22.6, 10, -3)]),
  walls: box(-24, -16, 10, 14, -4.8, -2.3),
  boards: Array.from({ length: 9 }, (_, i) => lineD([Q(-16.6 - i * 0.84, 10, -3.5), Q(-16.6 - i * 0.84, 10, -1.1)])).join(''),
  door: polyD([Q(-21.6, 10, -3.5), Q(-19.4, 10, -3.5), Q(-19.4, 10, -1.5), Q(-21.6, 10, -1.5)]),
  noren: [0, 1, 2].map((k) => polyD([Q(-19.45 - k * 0.72, 10, -1.5), Q(-20.1 - k * 0.72, 10, -1.5), Q(-20.1 - k * 0.72, 10, -2.3), Q(-19.45 - k * 0.72, 10, -2.3)])).join(''),
  window: polyD([Q(-18.6, 10, -2.9), Q(-17, 10, -2.9), Q(-17, 10, -1.8), Q(-18.6, 10, -1.8)]),
  lattice: [0.25, 0.5, 0.75].map((t) => lineD([lerp(Q(-18.6, 10, -2.9), Q(-17, 10, -2.9), t), lerp(Q(-18.6, 10, -1.8), Q(-17, 10, -1.8), t)])).join(''),
  roofSouth: polyD([Q(-24.7, 9.3, -1.2), Q(-15.3, 9.3, -1.2), Q(-15.3, 12, 0.9), Q(-24.7, 12, 0.9)]),
  roofEast: polyD([Q(-24.7, 9.3, -1.2), Q(-24.7, 14.7, -1.2), Q(-24.7, 12, 0.9)]),
  tiles: Array.from({ length: 15 }, (_, i) => lineD([Q(-15.6 - i * 0.62, 9.3, -1.2), Q(-15.6 - i * 0.62, 12, 0.9)])).join(''),
  ridge: lineD([Q(-24.8, 12, 1), Q(-15.2, 12, 1)]),
  lamp: oval(Q(-23.6, 9.6, -1.9), 2.4, 3.2),
  bench: box(-19, -16.6, 8.2, 9, -4.4, -4.25),
}

// Estelas de pedra (sekihi) com a inscrição em coluna, de pé nas suas bases junto à parede do salão.
const STELES = [15.4, 16.9, 9.2].map((n, i) => {
  const [x, y] = T(-0.9, n)
  const h = 19 + i * 5
  return {
    stone: `M${num(x - 3)} ${num(y)}L${num(x - 2.6)} ${num(y - h)}Q${num(x)} ${num(y - h - 3.4)} ${num(x + 2.6)} ${num(y - h)}L${num(x + 3)} ${num(y)}ZM${num(x - 4.6)} ${num(y + 1.2)}h9.2v-2.4h-9.2Z`,
    shade: `M${num(x + 1)} ${num(y)}L${num(x + 1)} ${num(y - h - 1.4)}Q${num(x + 2)} ${num(y - h - 1)} ${num(x + 2.6)} ${num(y - h)}L${num(x + 3)} ${num(y)}Z`,
    text: `M${num(x - 0.6)} ${num(y - h + 2)}v${num(h - 6)}`,
    snow: `M${num(x - 2.7)} ${num(y - h)}Q${num(x)} ${num(y - h - 4.6)} ${num(x + 2.7)} ${num(y - h)}Q${num(x)} ${num(y - h - 1.6)} ${num(x - 2.7)} ${num(y - h)}Z`,
  }
})
const joinSteles = (key: keyof (typeof STELES)[number]) => STELES.map((stele) => stele[key]).join('')
/*
 * Emakake, o cavalete das tabuinhas votivas (ema) junto à parede do salão: dois esteios, as travessas, o telhadinho e
 * as fileiras de tabuinhas penduradas pelos cordões vermelhos.
 */
const EMA = {
  frame: `M${pt(T(-0.7, 26.2))}L${pt(P(-0.7, 26.2, 0.9))}M${pt(T(-0.7, 28.6))}L${pt(P(-0.7, 28.6, 0.9))}` + [0.1, 0.75].map((h) => lineD([P(-0.7, 26.2, h - 1 + 0.9), P(-0.7, 28.6, h - 1 + 0.9)])).join(''),
  roof: polyD([P(-1.1, 26, 0.9), P(-1.1, 28.8, 0.9), P(-0.7, 28.8, 1.2), P(-0.7, 26, 1.2)]),
  plaques: [0, 1, 2].map((row) => Array.from({ length: 9 }, (_, i) => dot(P(-0.74, 26.4 + i * 0.26 + (row % 2) * 0.1, 0.5 - row * 0.3))).join('')),
  cords: Array.from({ length: 9 }, (_, i) => `M${pt(P(-0.74, 26.4 + i * 0.26, 0.64))}v-1.4`).join(''),
}
/*
 * Jōkōro, o incensário de bronze diante da porta do salão: a base de pedra, o bojo de três pés com as alças, a cinza
 * clara na boca e as varetas de incenso espetadas nela.
 */
const CENSER = (([x, y]: Pt) => ({
  base: polyD([[x - 7, y], [x + 7, y + 1], [x + 7, y - 2], [x - 7, y - 3]]),
  bowl: `M${num(x - 5.4)} ${num(y - 9)}Q${num(x - 6.4)} ${num(y - 4)} ${num(x - 3)} ${num(y - 3.4)}L${num(x + 3)} ${num(y - 3)}Q${num(x + 6.4)} ${num(y - 3.6)} ${num(x + 5.4)} ${num(y - 8.6)}Z`,
  handles: `M${num(x - 5.4)} ${num(y - 8.6)}q-2.6 -1 -1.8 -3.4M${num(x + 5.4)} ${num(y - 8.2)}q2.6 -1 1.8 -3.4`,
  ash: `M${num(x - 5.4)} ${num(y - 9)}Q${num(x)} ${num(y - 10.6)} ${num(x + 5.4)} ${num(y - 8.6)}Q${num(x)} ${num(y - 7.4)} ${num(x - 5.4)} ${num(y - 9)}Z`,
  sticks: [-2.4, -0.8, 0.6, 2.2].map((dx, i) => `M${num(x + dx)} ${num(y - 9)}l${num((i - 1.5) * 0.4)} -5`).join(''),
}))(T(-3.4, 11.4))
// Guias de pedra de um lado e do outro do caminho de lajes, e a canaleta de escoamento rente à cerca.
const SLAB_CURBS = [-6.62, -1.48].map((w) => lineD([T(w, 8.5), T(w, 34.8)])).join('')
const GUTTER = lineD([T(-7.45, 0.6), T(-7.45, 34.8)])

/*
 * O vale Kinunkei e a encosta do lado de cá. O chão vai de VALLEY_LINE ao pé da tela, menos a clareira da cascata e o
 * corredor da escada, que entram nele como um recorte de borda irregular.
 */
const FRONT_D = polyD([
  ...Array.from({ length: 79 }, (_, i): Pt => [-10 + i * 10, valleyY(-10 + i * 10) + 5]),
  ...rough([[770, valleyY(770) + 5], [772, OTOWA.y0 + 4], [OTOWA.x0 + 2, OTOWA.y0 + 4], [OTOWA.x0 - 2, OTOWA.y1], [OTOWA.x1 + 2, OTOWA.y1 + 2], [OTOWA.x1 + 4, valleyY(904) + 5]], 3, 63),
  ...Array.from({ length: 39 }, (_, i): Pt => [910 + i * 10, valleyY(910 + i * 10) + 5]),
  [1290, 730], [-10, 730],
])
// Dentro do chão do vale: abaixo da linha, fora da clareira e do corredor.
const inFront = ([x, y]: Pt) => y > valleyY(x) + 8 && !(x > OTOWA.x0 - 4 && x < OTOWA.x1 + 6 && y < OTOWA.y1 + 4)
/*
 * O caminho de baixo, que sai da cascata para oeste e desce o vale: terra batida com degraus de tora, a beira de pedra
 * do lado do barranco e o guarda-corpo de madeira do lado da descida. Fica mais largo para quem olha.
 */
const TRAIL: Pt[] = [[380, 736], [440, 704], [500, 684], [560, 668], [620, 660], [690, 664]]
const trailY = (x: number) => lineAt(TRAIL, x)
const trailW = (x: number) => 14 + (690 - x) * 0.06
const TRAIL_XS = Array.from({ length: 27 }, (_, i) => 380 + i * 12)
const TRAIL_D = polyD([...TRAIL_XS.map((x): Pt => [x, trailY(x)]), ...[...TRAIL_XS].reverse().map((x): Pt => [x, trailY(x) + trailW(x)])])
const TRAIL_STEPS = TRAIL_XS.filter((_, i) => i % 2 === 1).map((x) => `M${num(x + 3)} ${num(trailY(x) + 1)}L${num(x - 4)} ${num(trailY(x) + trailW(x) - 1)}`).join('')
const TRAIL_CURB = Array.from({ length: 62 }, (_, i) => {
  const x = 384 + i * 5 + noise(i * 3.1) * 2
  return oval([x, trailY(x) - 0.5], 2.4 + noise(i * 5.7) * 1.6, 1.4 + noise(i * 2.3) * 0.8)
}).join('')
const TRAIL_GRIT = [0, 1].map((k) => Array.from({ length: 110 }, (_, i) => {
  const x = 384 + noise(i * 1.9 + k * 50) * 300
  return dot([x, trailY(x) + 2 + noise(i * 3.7 + k * 50) * (trailW(x) - 4)])
}).join(''))
// Guarda-corpo do lado da descida: mourões roliços com chapéu, duas travessas e o corrimão, mais altos para quem olha.
const TRAIL_POSTS = TRAIL_XS.filter((_, i) => i % 2 === 0).map((x): [Pt, number] => [[x, trailY(x) + trailW(x) + 1], 13 + (690 - x) * 0.035])
const TRAIL_RAIL = {
  posts: TRAIL_POSTS.map(([[x, y], h]) => `M${num(x)} ${num(y + 2)}v${num(-h - 2)}`).join(''),
  caps: TRAIL_POSTS.map(([[x, y], h]) => `M${num(x - 2)} ${num(y - h)}h4`).join(''),
  rails: [0.36, 0.68].map((k) => lineD(TRAIL_POSTS.map(([[x, y], h]): Pt => [x, y - h * k]))).join(''),
  top: lineD(TRAIL_POSTS.map(([[x, y], h]): Pt => [x, y - h * 0.94])),
}
const TRAIL_TOROS = [toro([650, trailY(650) - 1], 13, 71), toro([470, trailY(470) - 2], 17, 73)]

const FRONT_DEPTH = [8, 24, 44, 68, 98, 134, 178, 232, 296]
// Raio da copa no vale: cresce para o pé da tela e com a distância abaixo da linha, que é quanto a árvore está mais perto.
const frontSize = (_x: number, y: number, row: number) => 24 + 24 * clamp((y - 450) / 270) + 46 * clamp(FRONT_DEPTH[row] / 260)
// As cerejeiras vêm em manchas (as nuvens da primavera); no resto, bordos com uma ou outra sempre-verde e, mais abaixo
// da linha, os cedros, cuja ponta passaria demais dela.
const frontKind = (x: number, y: number, n: number): Kind => {
  if (smooth2(x / 130, y / 70, 5) > 0.6) return pick<Kind>(['sakura', 'sakura', 'sakura', 'maple', 'sakura', 'maple'], n)
  const kind = pick<Kind>(['maple', 'maple', 'maple', 'maple', 'sakura', 'maple', 'maple', 'kashi', 'maple', 'sugi', 'maple', 'kusu', 'maple', 'hinoki', 'maple', 'sakura', 'maple', 'pine'], n)
  return y - valleyY(x) < 40 && (kind === 'sugi' || kind === 'hinoki' || kind === 'pine') ? 'maple' : kind
}
// Eixo da escada na tela, que desce em diagonal do terraço à clareira.
const stairX = (y: number) => 872 - (y - 410) * 0.42
// Fora da clareira (as copas só passam um pouco da borda dela), do caminho de baixo e do eixo da escada: as copas
// encostam nela pelos dois lados e cobrem o pé do muro e da base do palco.
const frontKeep = ([x, y]: Pt, r: number) => {
  if (x + r * 0.8 > OTOWA.x0 + 12 && x - r * 0.8 < OTOWA.x1 - 8 && y + r * 0.7 > OTOWA.y0 + 10 && y - r * 0.7 < OTOWA.y1 - 14) return false
  if (y - r < 604 && Math.abs(x - stairX(y)) < 26 + r * 0.45) return false
  return !(x > 370 && x < 700 && y + r * 1.25 > trailY(x) - 4 && y - r * 0.55 < trailY(x) + trailW(x) + 14)
}
const FRONT_TREES = rowsOf(9, -40, 1320, (x, row) => valleyY(x) + FRONT_DEPTH[row], frontSize, frontKind, frontKeep, 60000)
const FRONT_GROVE = groveOf(FRONT_TREES)

/*
 * Sub-bosque baixo, em bolotas como a mata de longe: a orla ao longo da linha do vale, a beira da clareira e do corredor
 * (só isto cresce ali) e a do caminho. Azaleias (tsutsuji), aoki e kashi novos; as azaleias florescem com as cerejeiras.
 */
const shrubAt = ([x, y]: Pt, i: number, r = 5) =>
  cluster([x, y], r + noise(i * 4.1) * r * 0.8, pick<Species>(['azalea', 'kashi', 'azalea', 'kusu', 'azalea', 'hinoki', 'maple'], noise(i * 6.7)), 0, i, 0.2)
const FRONT_SHRUBS = fieldOf([
  ...Array.from({ length: 150 }, (_, i): Pt => [i * 8.6, valleyY(i * 8.6) + 3 + noise(i * 2.9) * 7]).filter(([x]) => x < 762 || x > 906).flatMap((p, i) => shrubAt(p, i + 100)),
  ...Array.from({ length: 13 }, (_, i): Pt => [OTOWA.x0 + 4 + i * 7, OTOWA.y0 - 2 + noise(i * 3.3) * 5]).flatMap((p, i) => shrubAt(p, i + 300, 6)),
  ...Array.from({ length: 15 }, (_, i): Pt => [OTOWA.x0 - 3 + noise(i * 5.1) * 6, OTOWA.y0 + 6 + i * 8]).flatMap((p, i) => shrubAt(p, i + 400, 6)),
  ...Array.from({ length: 28 }, (_, i): Pt => [OTOWA.x1 + 3 + noise(i * 4.3) * 7 - Math.max(0, 16 - i) * 0.5, 470 + i * 8.4]).flatMap((p, i) => shrubAt(p, i + 500, 6)),
  ...Array.from({ length: 27 }, (_, i): Pt => [OTOWA.x0 + 6 + i * 8, OTOWA.y1 + 3 + noise(i * 2.1) * 5]).flatMap((p, i) => shrubAt(p, i + 600, 7)),
  ...Array.from({ length: 34 }, (_, i): Pt => [392 + i * 8.6, trailY(392 + i * 8.6) - 4 - noise(i * 3.9) * 4]).flatMap((p, i) => shrubAt(p, i + 700, 5.5)),
])

// Pontos espalhados no chão do vale (fora da clareira), para as manchas, as pedras, as moitas e o que cai das árvores.
const strew = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i): Pt => [noise(i * 1.7 + seed) * 1280, 440 + noise(i * 2.9 + seed + 1) ** 0.8 * 280]).filter(inFront)
// Manchas do chão: o musgo (sugigoke) que forra a sombra, a terra nua e escura debaixo das copas, e as raízes à flor dela.
const MOSS = strew(90, 11).map((p, i) => blob(p, 16 + noise(i * 3.1) * 30, 4 + noise(i * 5.3) * 8, i + 40, 0.4, -8 + noise(i) * 16)).join('')
const SOIL = strew(60, 31).map((p, i) => blob(p, 14 + noise(i * 2.7) * 26, 4 + noise(i * 4.9) * 7, i + 90, 0.4, -8 + noise(i + 5) * 16)).join('')
const ROOTS = FRONT_TREES.filter((t) => BARE.includes(t.kind)).map(({ base: [x, y], r, seed }) =>
  [-1, 1].map((k) => `M${num(x)} ${num(y - r * 0.08)}q${num(k * r * 0.12)} ${num(r * 0.07)} ${num(k * r * (0.26 + noise(seed + k) * 0.14))} ${num(r * 0.08)}`).join('')).join('')
// Pedras do barranco, meio enterradas: o corpo, a face de cima que pega luz e, no inverno, o capuz de neve.
const ROCKS = strew(46, 51).map(([x, y], i) => {
  const [rx, ry] = [5 + noise(i * 3.3) * 9 + (y - 440) * 0.02, 3 + noise(i * 5.9) * 4 + (y - 440) * 0.01]
  return { body: blob([x, y], rx, ry, i + 7, 0.4), top: blob([x - rx * 0.12, y - ry * 0.35], rx * 0.68, ry * 0.5, i + 8, 0.4), snow: blob([x, y - ry * 0.55], rx * 0.8, ry * 0.42, i + 9, 0.3) }
})
const joinRocks = (key: 'body' | 'top' | 'snow') => ROCKS.map((rock) => rock[key]).join('')
/*
 * Kumazasa, o bambuzinho rasteiro que forra o chão da mata: moitas de folhas largas em leque, que no inverno ficam com a
 * borda branca (daí o nome) e furam a neve.
 */
const SASA = strew(120, 71).map(([x, y], i) => {
  const size = 5 + (y - 440) * 0.022
  return Array.from({ length: 6 }, (_, k) => leaf([x, y], add([x, y], polar(size * (0.8 + noise(i * 7 + k) * 0.6), -160 + k * 28 + noise(i + k * 3) * 12)), size * 0.16)).join('')
})
const SASA_D = [0, 1].map((k) => SASA.filter((_, i) => i % 2 === k).join(''))
// Samambaias (shida) nas beiras úmidas: leque de frondes arqueadas.
const FRONT_FERNS = strew(70, 91).map(([x, y], i) => {
  const size = 6 + (y - 440) * 0.025
  return [-75, -40, -8, 24, 58].map((d) => `M${num(x)} ${num(y)}q${pt(polar(size * 0.6, -90 + d * 0.5))} ${pt(polar(size * (1 + noise(i * 3 + d) * 0.3), -90 + d))}`).join('')
}).join('')
// O que cai no chão: as pétalas das cerejeiras na primavera e o tapete de folhas de bordo no outono, em três tons.
const FRONT_LITTER = [0, 1, 2].map((k) => strew(520, 111 + k * 30).map(dot).join(''))
// Relevo da neve no chão: os montes mais claros e as covas azuladas entre eles.
const DRIFTS = strew(70, 211).map((p, i) => blob(p, 22 + noise(i * 2.3) * 40, 4 + noise(i * 3.9) * 7, i + 300, 0.35, -6 + noise(i * 1.1) * 12)).join('')
const HOLLOWS = strew(60, 251).map((p, i) => blob(p, 18 + noise(i * 2.9) * 30, 3 + noise(i * 4.3) * 5, i + 400, 0.35, -6 + noise(i * 1.7) * 12)).join('')
// Folhas e pétalas que pousam nas copas de perto e ficam presas nelas, vistas de cima.
const CANOPY_LITTER = FRONT_TREES.filter((t) => t.r > 58).flatMap(({ c: [x, y], r, seed }) =>
  Array.from({ length: 9 }, (_, k) => dot([x + (noise(seed + k * 3.1) - 0.5) * r * 1.5, y - noise(seed + k * 5.7) * r * 0.5]))).join('')

/*
 * Roku-jizō na beira do caminho: seis jizō de pedra em fila sobre a base comum, cada um com a touca e o babador
 * vermelhos que os fiéis trocam; no inverno a neve faz outra touca por cima.
 */
const JIZO = Array.from({ length: 6 }, (_, i) => {
  const x = 538 + i * 9.5
  const y = trailY(x) - 4
  const h = 11 + noise(i * 3.1) * 2
  return {
    stone: `M${num(x - 3)} ${num(y)}Q${num(x - 3.6)} ${num(y - h * 0.55)} ${num(x - 2)} ${num(y - h * 0.68)}L${num(x + 2)} ${num(y - h * 0.68)}Q${num(x + 3.6)} ${num(y - h * 0.55)} ${num(x + 3)} ${num(y)}Z${oval([x, y - h * 0.82], 2.5, 2.6)}`,
    shade: `M${num(x + 1)} ${num(y)}L${num(x + 1)} ${num(y - h * 0.68)}L${num(x + 2)} ${num(y - h * 0.68)}Q${num(x + 3.6)} ${num(y - h * 0.55)} ${num(x + 3)} ${num(y)}Z`,
    bib: `M${num(x - 2.4)} ${num(y - h * 0.66)}Q${num(x)} ${num(y - h * 0.3)} ${num(x + 2.4)} ${num(y - h * 0.66)}Z`,
    cap: `M${num(x - 2.7)} ${num(y - h * 0.86)}Q${num(x)} ${num(y - h * 1.22)} ${num(x + 2.7)} ${num(y - h * 0.86)}Z`,
    snow: `M${num(x - 2.6)} ${num(y - h * 0.98)}Q${num(x)} ${num(y - h * 1.36)} ${num(x + 2.6)} ${num(y - h * 0.98)}Q${num(x)} ${num(y - h * 1.08)} ${num(x - 2.6)} ${num(y - h * 0.98)}Z`,
    face: `M${num(x - 1)} ${num(y - h * 0.8)}h0.1M${num(x + 1)} ${num(y - h * 0.8)}h0.1`,
  }
})
const joinJizo = (key: keyof (typeof JIZO)[number]) => JIZO.map((jizo) => jizo[key]).join('')
const JIZO_BASE = polyD([[532, trailY(532) - 4.5], [592, trailY(592) - 4.5], [592, trailY(592) - 1], [532, trailY(532) - 1]])
// Marco de pedra (michishirube) na saída da clareira, com a tabuleta de madeira que aponta o caminho.
const WAYMARK = (([x, y]: Pt) => ({
  stone: `M${num(x - 2.2)} ${num(y)}L${num(x - 1.8)} ${num(y - 15)}L${num(x)} ${num(y - 17)}L${num(x + 1.8)} ${num(y - 15)}L${num(x + 2.2)} ${num(y)}Z`,
  board: polyD([[x - 12, y - 13], [x - 2, y - 13.6], [x - 2, y - 9.6], [x - 12, y - 9], [x - 14.4, y - 11]]),
  text: `M${num(x - 11)} ${num(y - 11.1)}h8`,
}))([668, trailY(668) - 2])
/*
 * Madeira morta no chão da mata: tocos de cedro cortado, com os anéis à vista, e troncos caídos forrados de musgo, com
 * as orelhas-de-pau (saru-no-koshikake) do lado da sombra.
 */
const STUMPS = strew(24, 301).map(([x, y], i) => {
  const r = 4 + (y - 440) * 0.018 + noise(i * 3.7) * 2
  return {
    side: `M${num(x - r)} ${num(y)}v${num(r * 0.9)}q${num(r)} ${num(r * 0.5)} ${num(r * 2)} 0v${num(-r * 0.9)}Z`,
    top: oval([x, y], r, r * 0.42),
    rings: oval([x, y], r * 0.62, r * 0.26) + oval([x, y], r * 0.28, r * 0.12),
  }
})
const joinStumps = (key: keyof (typeof STUMPS)[number]) => STUMPS.map((stump) => stump[key]).join('')
const LOGS = strew(16, 331).map(([x, y], i) => {
  const len = 22 + noise(i * 2.9) * 26 + (y - 440) * 0.06
  const end: Pt = [x + len, y + len * (noise(i * 4.7) - 0.5) * 0.5]
  const w = 2.2 + (y - 440) * 0.012
  return {
    wood: limb([[x, y], lerp([x, y], end, 0.33), lerp([x, y], end, 0.66), end], w, w * 0.7),
    moss: lineD([add(lerp([x, y], end, 0.1), [0, -w * 0.7]), add(lerp([x, y], end, 0.8), [0, -w * 0.55])]),
    fungi: [0.3, 0.42, 0.6].map((t) => oval(add(lerp([x, y], end, t), [0, w * 0.5]), w * 0.5, w * 0.24)).join(''),
    cut: oval([x, y], w * 0.5, w),
  }
})
const joinLogs = (key: keyof (typeof LOGS)[number]) => LOGS.map((log) => log[key]).join('')
// Manchas de sol e de sombra de nuvem paradas sobre o mar de copas (centro e raios); no céu fechado do inverno, nenhuma.
const SUN_PATCH = ([[210, 520, 150, 34], [520, 600, 120, 28], [1090, 560, 130, 40], [330, 650, 110, 26]] as const).map(([x, y, rx, ry], i) => blob([x, y], rx, ry, i * 5 + 1, 0.4, -10)).join('')
const SHADE_PATCH = ([[60, 610, 120, 36], [1010, 660, 140, 34], [420, 520, 90, 22], [1220, 480, 80, 30]] as const).map(([x, y, rx, ry], i) => blob([x, y], rx, ry, i * 5 + 2, 0.4, -10)).join('')

// Mata de bolotas (um plano do monte, uma cumeada, os arbustos): a sombra, as copas por espécie com a luz e a sombra
// própria, e as camadas de cada estação. haze vai do alto (longe) ao pé (perto) do plano; size engrossa os salpicos.
function Field({ s, field, haze: [far, near], sun = 1, size = 1 }: { s: Season; field: FieldPaths; haze: [number, number]; sun?: number; size?: number }) {
  const haze = (far + near) / 2
  const tint = (c: string, k = haze) => mix(c, AIR[s], k)
  const shadow = shade(FOREST_SHADOW[s], 0.72)
  const dotW = (2.1 - haze * 2) * size
  const last = Math.max(1, field.bands.length - 1)
  return (
    <g>
      <path d={field.stems} fill="none" stroke={tint(RED_BARK[s])} strokeWidth={0.8 * size} />
      {field.bands.map((band, b) => {
        const h = far + (near - far) * (b / last)
        return (
          <g key={b}>
            <path d={band.shade} fill={tint(shadow, h)} opacity={0.8 * (1 - h * 0.5)} />
            {SPECIES.map((sp, k) => band.species[k].body && (
              <g key={sp}>
                <path d={band.species[k].body} fill={tint(LEAF[sp][s], h)} />
                <path d={band.species[k].light} fill={tint(mix(LEAF[sp][s], LIGHT[s], 0.3 * sun), h)} opacity={0.7 * (1 - h * 0.7)} />
              </g>
            ))}
            <path d={band.self} fill={tint(shadow, h)} opacity={0.4 * (1 - h)} />
            <path d={band.dim} fill={tint(shadow, h)} opacity={0.4 * (1 - h * 0.5)} />
            <path d={band.lit} fill={tint(LIGHT[s], h)} opacity={0.24 * sun * (1 - h * 0.5)} />
            <path d={band.hollows} fill={tint(shade(shadow, 0.7), h)} opacity={0.6 * (1 - h)} />
          </g>
        )
      })}
      {/* As camadas de uma estação só entram nela: são os caminhos mais longos da mata. */}
      {s !== 3 && <path d={field.flecks} fill="none" stroke={tint(FLECK[s])} strokeWidth={dotW * 0.9} strokeLinecap="round" opacity={0.85} />}
      {s === 0 && <path d={field.bloom} fill="none" stroke={tint('#FFF2F6', haze * 0.6)} strokeWidth={dotW} strokeLinecap="round" />}
      {s === 0 && <path d={field.shii} fill="none" stroke={tint('#E8DE9E', haze * 0.6)} strokeWidth={dotW * 0.8} strokeLinecap="round" opacity={0.8} />}
      {s === 0 && <path d={field.azalea} fill="none" stroke={tint('#E2609E', haze * 0.6)} strokeWidth={dotW * 0.9} strokeLinecap="round" opacity={0.9} />}
      {/* No verão, o que floresce no sub-bosque é a hortênsia (ajisai), azul-arroxeada. */}
      {s === 1 && <path d={field.azalea} fill="none" stroke={tint('#8E9EE2', haze * 0.6)} strokeWidth={dotW * 0.8} strokeLinecap="round" opacity={0.7} />}
      {s === 3 && <path d={field.twigs} fill="none" stroke={tint(TWIG)} strokeWidth={0.45 * size} opacity={0.8} />}
      {s === 3 && <path d={field.snow} fill={tint(SNOW, haze * 0.5)} opacity={0.92 - haze * 0.8} />}
      {/* E no inverno, as bagas vermelhas do nanten e do senryō, que furam a neve. */}
      {s === 3 && <path d={field.azalea} fill="none" stroke={tint('#D23A2E', haze * 0.6)} strokeWidth={dotW * 0.6} strokeLinecap="round" opacity={0.9} />}
    </g>
  )
}

/*
 * Arvoredo de porte inteiro, fileira por fileira: a sombra que a fileira deita na de trás, a madeira (troncos, galhos e,
 * no inverno, os raminhos e a neve pousada neles), e a folhagem de cada cor: o corpo, a luz no alto, a sombra debaixo
 * de cada camada, as folhas soltas e os cachos. No inverno as caducas ficam só no véu dos raminhos, com a neve presa.
 */
function Grove({ s, grove, haze = 0 }: { s: Season; grove: GrovePaths; haze?: number }) {
  const tint = (c: string) => mix(c, AIR[s], haze)
  const shadow = tint(shade(FOREST_SHADOW[s], 0.62))
  const bark = tint(BARK[s])
  return (
    <g>
      {grove.map((band, b) => (
        <g key={b}>
          <path d={band.shade} fill={shadow} opacity={s === 3 ? 0.14 : 0.5} />
          {s === 3 && <path d={band.cast} fill="none" stroke={tint(SNOW_SHADE)} strokeWidth={band.r * 0.09} strokeLinecap="round" opacity={0.55} />}
          <path d={band.wood} fill={bark} />
          <path d={band.cedar} fill={tint(CEDAR_BARK[s])} />
          <path d={band.red} fill={tint(RED_BARK[s])} />
          <path d={band.sheen} fill="none" stroke={tint(mix(BARK[s], LIGHT[s], 0.5))} strokeWidth={band.r * 0.018} strokeLinecap="round" opacity={0.4} />
          <path d={band.bark} fill="none" stroke={tint(shade(BARK[s], 0.6))} strokeWidth={0.4 + band.r * 0.008} strokeLinecap="round" opacity={0.7} />
          <path d={band.moss} fill="none" stroke={tint(s === 3 ? SNOW : PALETTE.moss[s])} strokeWidth={band.r * 0.06} strokeLinecap="round" opacity={0.7} />
          <path d={band.limbs} fill="none" stroke={bark} strokeWidth={band.r * 0.022} strokeLinecap="round" />
          {s === 3 && <path d={band.twigs} fill="none" stroke={tint(TWIG)} strokeWidth={0.5 + band.r * 0.005} strokeLinecap="round" opacity={0.85} />}
          {s === 3 && <path d={band.frost} fill="none" stroke={tint(SNOW)} strokeWidth={0.6 + band.r * 0.026} strokeLinecap="round" opacity={0.95} />}
          {PAINTS.map(({ kind, hue }, k) => {
            const paint = band.paints[k]
            if (!paint.body) return null
            const color = tint(TINT[kind][hue][s])
            // Caduca no inverno: sem copa, para deixar ver através; ficam os galhos e raminhos com a neve pousada neles.
            if (s === 3 && BARE.includes(kind)) {
              return (
                <g key={k}>
                  <path d={paint.body} fill={color} opacity={0.05} />
                  <path d={paint.clumps} fill={tint(SNOW)} opacity={0.9} />
                </g>
              )
            }
            const blossom = s === 0 && kind === 'sakura'
            const variant = tint(TINT[kind][(hue + 2) % TINT[kind].length][s])
            return (
              <g key={k}>
                <path d={paint.body} fill={shade(color, blossom ? 0.92 : 0.84)} />
                <path d={paint.light} fill={mix(color, blossom ? '#FFFFFF' : LIGHT[s], blossom ? 0.5 : 0.17)} />
                <path d={paint.rim} fill="none" stroke={mix(color, blossom ? '#FFFFFF' : LIGHT[s], 0.55)} strokeWidth={0.6 + band.r * 0.008} strokeLinecap="round" opacity={0.55} />
                <path d={paint.under} fill={blossom ? tint('#B07A8C') : shadow} opacity={blossom ? 0.3 : 0.34} />
                <path
                  d={paint.marks} fill="none" strokeLinecap="round" strokeWidth={1 + band.r * 0.022} opacity={kind === 'kashi' || kind === 'kusu' ? 0.4 : 0.75}
                  stroke={blossom ? '#FFFFFF' : s === 0 && kind === 'kashi' ? tint('#E6DC9C') : mix(kind === 'maple' ? variant : color, LIGHT[s], 0.4)}
                />
                <path d={paint.leaves} fill={blossom ? '#FFF8FA' : mix(kind === 'maple' ? variant : color, LIGHT[s], 0.28)} opacity={0.9} />
                {s === 3 && <path d={paint.snow} fill={tint(SNOW)} opacity={0.94} />}
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
}

// Pano de muro: o fundo escuro das juntas, as pedras nos três tons, o capeamento, os escorridos, o musgo e a neve.
function Wall({ s, wall, lit }: { s: Season; wall: ReturnType<typeof wallOf>; lit: number }) {
  const stone = mix(PALETTE.stone[s], PALETTE.stoneDark[s], 0.35 - lit * 0.3)
  return (
    <g>
      <path d={wall.d} fill={shade(PALETTE.stoneDark[s], 0.62)} />
      {wall.tones.map((d, k) => <path key={k} d={d} fill={shade(stone, 0.86 + k * 0.1)} />)}
      <path d={wall.stains} fill="none" stroke={shade(PALETTE.stoneDark[s], 0.7)} strokeWidth={1.6} strokeLinecap="round" opacity={0.3} />
      <path d={wall.moss} fill="none" stroke={PALETTE.moss[s]} strokeWidth={2.4} strokeLinecap="round" opacity={0.75 - on(s, 3) * 0.4} />
      <path d={wall.ivy} fill="none" stroke={['#6EA046', '#3C7430', '#C2382A', '#6A5A50'][s]} strokeWidth={s === 3 ? 0.9 : 2.3} strokeLinecap="round" opacity={0.85} />
      <path d={wall.icicles} fill="#E6F0F8" opacity={on(s, 3) * 0.9} />
      <path d={wall.coping} fill="none" stroke={mix(PALETTE.stone[s], LIGHT[s], 0.4)} strokeWidth={2.4} />
      <path d={wall.snow} fill="none" stroke={SNOW} strokeWidth={1.5} strokeLinecap="round" opacity={on(s, 3) * 0.9} />
      <path d={wall.coping} fill="none" stroke={SNOW} strokeWidth={2.6} transform="translate(0 -1.2)" opacity={on(s, 3)} />
    </g>
  )
}

// Cerca de madeira envelhecida: mourões, travessas, o corrimão com o fio de luz e a neve pousada nele.
function Fence({ s, fence }: { s: Season; fence: ReturnType<typeof fenceOf> }) {
  return (
    <g fill="none">
      <path d={fence.rails} stroke={PALETTE.woodDark[s]} strokeWidth={1} />
      <path d={fence.posts} stroke={PALETTE.wood[s]} strokeWidth={1.8} />
      <path d={fence.top} stroke={PALETTE.wood[s]} strokeWidth={1.8} />
      <path d={fence.top} stroke={PALETTE.woodLight[s]} strokeWidth={0.6} transform="translate(0 -0.6)" opacity={0.8} />
      <path d={fence.top} stroke={SNOW} strokeWidth={1.5} strokeLinecap="round" transform="translate(0 -1.3)" opacity={on(s, 3)} />
    </g>
  )
}

// Lanternas de pedra: o corpo, o lado da sombra, a janela (o papel aceso no fim de tarde do outono), o musgo e a neve.
function Toros({ s, list }: { s: Season; list: ReturnType<typeof toro>[] }) {
  const join = (key: keyof ReturnType<typeof toro>) => list.map((t) => t[key]).join('')
  return (
    <g>
      <path d={join('cast')} fill="none" stroke={PALETTE.shadow[s]} strokeWidth={5} strokeLinecap="round" opacity={[0.2, 0.28, 0.24, 0.08][s]} />
      <path d={join('stone')} fill={mix(PALETTE.stone[s], LIGHT[s], 0.12)} />
      <path d={join('shade')} fill={PALETTE.stoneDark[s]} opacity={0.6} />
      <path d={join('window')} fill={['#3A3630', '#34322C', '#F2C46A', '#3C3C40'][s]} />
      <path d={join('moss')} fill="none" stroke={PALETTE.moss[s]} strokeWidth={2} strokeLinecap="round" opacity={0.8 - on(s, 3) * 0.6} />
      <path d={join('snow')} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Terraço: o chão de saibro e as lajes, o que caiu nele na estação, as sombras, e de trás para a frente os bancos e o
 * guarda-sol, o chōzuya, a tabuleta, as lanternas, as bandeiras, a cerca e, por fim, os muros que o seguram.
 */
function Terrace({ s }: { s: Season }) {
  const def = useDef()
  const gravel = ['#C8BEA8', '#C6BCA2', '#CCB894', '#C2C4C4'][s]
  const felt = ['#D23A2E', '#CC3428', '#D63A24', '#C43C34'][s]
  const cast = PALETTE.shadow[s]
  return (
    <g>
      <path d={TERRACE} fill={gravel} />
      <path d={TERRACE} fill={def.url('kz-slope-terrace')} />
      <path d={GRAVEL[0]} fill="none" stroke={shade(gravel, 0.8)} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
      <path d={GRAVEL[1]} fill="none" stroke={mix(gravel, '#FFFFFF', 0.4)} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
      {SLABS.map((d, k) => <path key={k} d={d} fill={shade(mix(PALETTE.stone[s], LIGHT[s], 0.2), 0.9 + k * 0.08)} stroke={PALETTE.stoneDark[s]} strokeWidth={0.4} />)}
      <path d={SLAB_EDGES} fill="none" stroke={mix(PALETTE.stone[s], LIGHT[s], 0.7)} strokeWidth={0.5} opacity={0.6} />
      <path d={SLAB_CURBS} fill="none" stroke={PALETTE.stone[s]} strokeWidth={1.3} />
      <path d={GUTTER} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth={1} opacity={0.6} />
      {/* Neve no chão, pisada no caminho de lajes, por onde a pedra molhada aparece. */}
      <path d={TERRACE} fill={SNOW} opacity={on(s, 3) * 0.92} />
      <path d={SLABS.join('')} fill={PALETTE.stoneDark[s]} opacity={on(s, 3) * 0.3} />
      <path d={FOOTPRINTS} fill="none" stroke={SNOW_SHADE} strokeWidth={1.6} strokeLinecap="round" opacity={on(s, 3)} />
      {(s === 0 || s === 2) && TERRACE_LITTER.map((d, k) => (
        <path key={k} d={d} fill="none" stroke={[['#F8D0DC', '#FFFFFF'], [], ['#C8301C', '#F0A828']][s][k]} strokeWidth={s ? 1.5 : 1.2} strokeLinecap="round" opacity={0.85} />
      ))}
      <g fill="none" stroke={cast} strokeLinecap="round" opacity={[0.2, 0.3, 0.26, 0.08][s]}>
        <path d={BENCHES.map((b) => b.cast).join('')} strokeWidth={7} />
        <path d={NOBORI.map((b) => b.cast).join('')} strokeWidth={1.4} />
        <ellipse cx={num(PARASOL_AT[0] + 14)} cy={num(PARASOL_AT[1] - 3)} rx="15" ry="4" fill={cast} stroke="none" />
      </g>
      <path d={BENCHES.map((b) => b.legs).join('')} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={1.3} />
      <path d={joinBench('south')} fill={shade(felt, 0.7)} />
      <path d={joinBench('east')} fill={shade(felt, 0.82)} />
      <path d={joinBench('top')} fill={felt} />
      <path d={joinBench('top')} fill={SNOW} opacity={on(s, 3) * 0.85} />
      <path d={PARASOL.pole} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={1.4} />
      <path d={PARASOL.under} fill={shade(felt, 0.55)} />
      <path d={PARASOL.canopy} fill={felt} />
      <path d={PARASOL.ribs} fill="none" stroke={shade(felt, 0.7)} strokeWidth={0.5} />
      <path d={PARASOL.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
      <path d={SIGN.posts} fill="none" stroke={PALETTE.wood[s]} strokeWidth={1.4} />
      <path d={SIGN.board} fill={PALETTE.plaster[s]} stroke={PALETTE.woodDark[s]} strokeWidth={0.5} />
      <path d={SIGN.text} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.7} strokeDasharray="1.2 0.6" />
      <path d={SIGN.roof} fill={PALETTE.roof[s]} />
      <path d={SIGN.roof} fill={SNOW} transform="translate(0 -1)" opacity={on(s, 3) * 0.9} />
      <path d={BASIN.posts} fill="none" stroke={PALETTE.wood[s]} strokeWidth={1.5} />
      <path d={BASIN.stone.south} fill={PALETTE.stone[s]} />
      <path d={BASIN.stone.east} fill={mix(PALETTE.stone[s], LIGHT[s], 0.25)} />
      <path d={BASIN.stone.top} fill={mix(PALETTE.stone[s], LIGHT[s], 0.4)} />
      <path d={BASIN.water} fill={s === 3 ? '#DCE8F0' : PALETTE.water[s]} />
      <path d={BASIN.spout} fill="none" stroke={['#A8B45C', '#8EA44C', '#B8A65A', '#9A9C6C'][s]} strokeWidth={1.3} strokeLinejoin="round" />
      <path d={BASIN.ladles} fill="none" stroke={PALETTE.woodLight[s]} strokeWidth={0.7} />
      <path d={BASIN.cups} fill="none" stroke={PALETTE.woodLight[s]} strokeWidth={2} strokeLinecap="round" />
      <path d={BASIN.roofEast} fill={shade(PALETTE.wood[s], 0.9)} />
      <path d={BASIN.roofSouth} fill={PALETTE.roofLight[s]} />
      <path d={BASIN.courses} fill="none" stroke={PALETTE.roof[s]} strokeWidth={0.5} />
      <path d={BASIN.roofSouth} fill={SNOW} opacity={on(s, 3) * 0.92} />
      <path d={BASIN.ridge} fill="none" stroke={s === 3 ? SNOW : PALETTE.roof[s]} strokeWidth={1.6} strokeLinecap="round" />
      <path d={CENSER.base} fill={PALETTE.stone[s]} />
      <path d={CENSER.bowl} fill={['#5E6A5A', '#56625A', '#6A6248', '#5C6468'][s]} />
      <path d={CENSER.handles} fill="none" stroke={['#5E6A5A', '#56625A', '#6A6248', '#5C6468'][s]} strokeWidth={1.1} />
      <path d={CENSER.ash} fill={s === 3 ? SNOW : '#D8D4C8'} />
      <path d={CENSER.sticks} fill="none" stroke="#7A4A3A" strokeWidth={0.5} />
      <path d={EMA.frame} fill="none" stroke={PALETTE.wood[s]} strokeWidth={1.2} />
      {EMA.plaques.map((d, k) => <path key={k} d={d} fill="none" stroke={shade(PALETTE.woodLight[s], 1.1 + k * 0.08)} strokeWidth={2.6} strokeLinecap="square" />)}
      <path d={EMA.cords} fill="none" stroke={PALETTE.vermilion[s]} strokeWidth={0.5} />
      <path d={EMA.roof} fill={s === 3 ? SNOW : PALETTE.roof[s]} />
      <path d={joinSteles('stone')} fill={mix(PALETTE.stone[s], PALETTE.stoneDark[s], 0.3)} />
      <path d={joinSteles('shade')} fill={PALETTE.stoneDark[s]} opacity={0.6} />
      <path d={joinSteles('text')} fill="none" stroke={shade(PALETTE.stoneDark[s], 0.6)} strokeWidth={0.8} strokeDasharray="1.6 0.8" />
      <path d={joinSteles('snow')} fill={SNOW} opacity={on(s, 3)} />
      <Toros s={s} list={TOROS} />
      {[0, 1].map((k) => (
        <g key={k}>
          <path d={joinNobori('pole', k)} fill="none" stroke={['#B8B078', '#A8A468', '#BCA868', '#A8A488'][s]} strokeWidth={1} />
          <path d={joinNobori('flag', k)} fill={k ? PALETTE.plaster[s] : PALETTE.vermilion[s]} />
          <path d={joinNobori('marks', k)} fill="none" stroke={k ? PALETTE.vermilionDark[s] : '#FFF6EA'} strokeWidth={0.7} opacity={0.9} />
          <path d={joinNobori('loops', k)} fill="none" stroke={k ? PALETTE.vermilion[s] : '#FFF6EA'} strokeWidth={0.8} />
        </g>
      ))}
      <Fence s={s} fence={FENCE} />
      <Wall s={s} wall={WALLS[0]} lit={0.7} />
      <Wall s={s} wall={WALLS[1]} lit={1} />
      <Wall s={s} wall={WALLS[2]} lit={1} />
    </g>
  )
}

/**
 * Atrás do salão: os três planos do monte Otowa com a névoa nos colos, as árvores de porte inteiro do pé do monte, o
 * terraço, o ramal do caminho e o barranco com as árvores que sobem do fundo.
 */
export function SlopeBack({ s }: { s: Season }) {
  const def = useDef()
  const shadow = FOREST_SHADOW[s]
  const stone = mix(PALETTE.stone[s], LIGHT[s], 0.2)
  return (
    <g>
      <defs>
        {/* O sol da esquerda: o alto e a esquerda do monte mais acesos, o pé e a direita na sombra. */}
        <linearGradient id={def.id('kz-slope-sun')} gradientUnits="userSpaceOnUse" x1="560" y1="120" x2="1200" y2="460">
          <stop offset="0" stopColor={LIGHT[s]} stopOpacity={[0.14, 0.12, 0.22, 0.08][s]} />
          <stop offset=".5" stopColor={LIGHT[s]} stopOpacity={0} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={0.24} />
        </linearGradient>
        <linearGradient id={def.id('kz-slope-terrace')} gradientUnits="userSpaceOnUse" x1="800" y1="440" x2="1080" y2="350">
          <stop offset="0" stopColor={LIGHT[s]} stopOpacity={0.22} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id={def.id('kz-slope-ravine')} gradientUnits="userSpaceOnUse" x1="0" y1="400" x2="0" y2="620">
          <stop offset="0" stopColor={PALETTE.shadow[s]} stopOpacity={0.45} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={0.1} />
        </linearGradient>
        <clipPath id={def.id('kz-slope-hill')}>
          <path d={HILL_CLIP} />
        </clipPath>
      </defs>
      <g clipPath={def.url('kz-slope-hill')}>
      {[0, 1, 2].map((k) => {
        const haze = TIERS[k].haze
        const tint = (c: string) => mix(c, AIR[s], haze)
        const crags = (key: Exclude<keyof (typeof CRAGS)[number], 'tier'>) => CRAGS.filter((crag) => crag.tier === k).map((crag) => crag[key]).join('')
        return (
          <g key={k}>
            <path d={TIER_D[k]} fill={mix(shadow, AIR[s], haze + 0.06)} />
            {k === 0 && <path d={SPIRES} fill={mix(LEAF.sugi[s], AIR[s], haze)} />}
            {k === 0 && s === 3 && <path d={SPIRES} fill="none" stroke={mix(SNOW, AIR[s], 0.3)} strokeWidth={0.5} strokeDasharray="2 3" opacity={0.8} />}
            <Field s={s} field={TIER_CREST[k]} haze={[haze, haze]} />
            <Field s={s} field={TIER_FIELD[k]} haze={[haze, (haze + TIERS[k + 1].haze) / 2]} size={0.8 + k * 0.25} />
            <path d={RAVINES[k]} fill={mix(shade(shadow, 0.5), AIR[s], haze)} opacity={0.2} />
            <path d={crags('d')} fill={tint(PALETTE.stoneDark[s])} />
            <path d={crags('top')} fill={tint(mix(PALETTE.stone[s], PALETTE.stoneDark[s], 0.4))} />
            <path d={crags('beds')} fill="none" stroke={tint(shade(PALETTE.stoneDark[s], 0.7))} strokeWidth={0.6} opacity={0.7} />
            <path d={crags('joints')} fill="none" stroke={tint(shade(PALETTE.stoneDark[s], 0.7))} strokeWidth={0.4} opacity={0.6} />
            <path d={crags('moss')} fill="none" stroke={tint(PALETTE.moss[s])} strokeWidth={2.2} strokeLinecap="round" opacity={0.7 - on(s, 3) * 0.5} />
            <path d={crags('snow')} fill={tint(SNOW)} opacity={on(s, 3) * 0.9} />
            {k === 2 && <Grove s={s} grove={MID_GROVE} haze={0.14} />}
            {[30, 18, 9].map((w) => <path key={w} d={MIST[k]} fill="none" stroke={AIR[s]} strokeWidth={w * (0.6 + k * 0.3)} strokeLinecap="round" opacity={0.1 * MIST_SHOWN[s]} />)}
          </g>
        )
      })}
      <path d={CREST_RIM} fill="none" stroke={mix(LIGHT[s], AIR[s], 0.3)} strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
      <path d={CLOUD_SHADE} fill="#102030" opacity={CLOUD_SHADE_SHOWN[s]} />
      <path d={polyD([...TIER_LINE[3], [1300, 640], [X0, 640]])} fill={mix(shadow, AIR[s], 0.1)} />
      <path d={polyD([...TIER_LINE[0], [1300, 640], [X0, 640]])} fill={def.url('kz-slope-sun')} />
      </g>
      <Grove s={s} grove={BACK_GROVE} haze={0.05} />
      <path d={TORII_ROW.map((t) => t.posts).join('')} fill="none" stroke={PALETTE.vermilion[s]} strokeWidth={1} />
      <path d={TORII_ROW.map((t) => t.lintel).join('')} fill="none" stroke={PALETTE.vermilionDark[s]} strokeWidth={1.1} />
      <path d={TORII_ROW.map((t) => t.lintel).join('')} fill="none" stroke={SNOW} strokeWidth={0.8} transform="translate(0 -1)" opacity={on(s, 3)} />
      <path d={HOKORA.steps} fill="none" stroke={PALETTE.stone[s]} strokeWidth={1.6} />
      <path d={HOKORA.body} fill={PALETTE.wood[s]} />
      <path d={HOKORA.door} fill={PALETTE.woodDark[s]} stroke={PALETTE.woodLight[s]} strokeWidth={0.4} />
      <path d={HOKORA.roof} fill={PALETTE.roof[s]} stroke={PALETTE.roofLight[s]} strokeWidth={0.5} />
      <path d={HOKORA.roof} fill={SNOW} transform="translate(0 -1)" opacity={on(s, 3) * 0.92} />
      <path d={HOKORA.poles} fill="none" stroke={PALETTE.woodLight[s]} strokeWidth={0.8} />
      <path d={HOKORA.flags} fill={PALETTE.vermilion[s]} />
      <path d={HOKORA.posts} fill="none" stroke={PALETTE.vermilion[s]} strokeWidth={1.7} strokeLinecap="round" />
      <path d={HOKORA.kasagi} fill={PALETTE.vermilionDark[s]} />
      <path d={HOKORA.kasagi} fill={SNOW} transform="translate(0 -1.6)" opacity={on(s, 3) * 0.9} />
      <Terrace s={s} />
      {/* O ramal para o Okunoin: o muro do aterro, a cerca de lá, o piso em degraus e a cerca de cá. */}
      <Wall s={s} wall={SPUR_WALL} lit={1} />
      <Fence s={s} fence={SPUR_FENCE[0]} />
      <path d={SPUR_D} fill={stone} />
      <path d={SPUR_STEPS} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth={1} opacity={0.7} />
      <path d={SPUR_NOSES} fill="none" stroke={mix(stone, LIGHT[s], 0.6)} strokeWidth={0.6} opacity={0.8} />
      <path d={SPUR_D} fill={SNOW} opacity={on(s, 3) * 0.85} />
      <Fence s={s} fence={SPUR_FENCE[1]} />
      <path d={RAVINE_D} fill={FLOOR[s]} />
      <path d={RAVINE_D} fill={def.url('kz-slope-ravine')} />
      {BANK_DAN.map((d, k) => <path key={k} d={d} fill={shade(PALETTE.stone[s], 0.8 + k * 0.08)} stroke={PALETTE.stoneDark[s]} strokeWidth={0.4} />)}
      <path d={BANK_DAN.join('')} fill={SNOW} transform="translate(0 -1.4)" opacity={on(s, 3) * 0.8} />
      <path d={BANK_FERNS} fill="none" stroke={['#7EA848', '#4E8236', '#A89A48', '#6E7A54'][s]} strokeWidth={1} strokeLinecap="round" opacity={0.85} />
      <Field s={s} field={BANK_SHRUBS} haze={[0, 0]} size={1.2} />
      <path d={CHAYA.walls.east} fill={PALETTE.woodLight[s]} />
      <path d={CHAYA.walls.south} fill={PALETTE.wood[s]} />
      <path d={CHAYA.boards} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.5} opacity={0.6} />
      <path d={CHAYA.eave} fill={PALETTE.shadow[s]} opacity={0.4} />
      <path d={CHAYA.kanban} fill={PALETTE.woodLight[s]} stroke={PALETTE.woodDark[s]} strokeWidth={0.4} />
      <path d={CHAYA.door} fill={PALETTE.woodDark[s]} />
      <path d={CHAYA.window} fill={['#E8DCC0', '#E4DCC4', '#F4D08A', '#F2DCA6'][s]} />
      <path d={CHAYA.lattice} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.6} />
      <path d={CHAYA.noren} fill="#2E4470" stroke="#E8E4DA" strokeWidth={0.3} />
      <path d={CHAYA.bench.south} fill={PALETTE.woodDark[s]} />
      <path d={CHAYA.bench.top} fill={s === 3 ? SNOW : PALETTE.vermilion[s]} />
      <path d={CHAYA.roofEast} fill={shade(PALETTE.cityRoof[s], 0.7)} />
      <path d={CHAYA.roofSouth} fill={shade(PALETTE.cityRoof[s], 0.86)} />
      <path d={CHAYA.tiles} fill="none" stroke={shade(PALETTE.cityRoof[s], 0.6)} strokeWidth={0.6} />
      <path d={CHAYA.roofSouth} fill={SNOW} opacity={on(s, 3) * 0.93} />
      <path d={CHAYA.ridge} fill="none" stroke={s === 3 ? SNOW : shade(PALETTE.cityRoof[s], 0.55)} strokeWidth={2} strokeLinecap="round" />
      <path d={CHAYA.lamp} fill={PALETTE.vermilion[s]} stroke={PALETTE.vermilionDark[s]} strokeWidth={0.5} />
      <Grove s={s} grove={RAVINE_GROVE} />
    </g>
  )
}

/**
 * Na frente do palco: o chão do vale com o musgo, as pedras, o kumazasa e o que cai das árvores, o caminho de baixo com
 * o guarda-corpo, a orla de arbustos e as copas dos bordos e das cerejeiras, das médias do alto às grandes de perto.
 */
export function SlopeFront({ s }: { s: Season }) {
  const def = useDef()
  const earth = ['#7A6A52', '#6E6048', '#7C6444', '#C8D0DA'][s]
  const sasa = ['#6E9A44', '#4E8236', '#647E3A', '#5E7A4C'][s]
  return (
    <g>
      <defs>
        {/* O chão debaixo das copas: mais fundo no alto, onde a mata fecha, e abrindo para quem olha. */}
        <linearGradient id={def.id('kz-slope-floor')} gradientUnits="userSpaceOnUse" x1="0" y1="440" x2="0" y2="720">
          <stop offset="0" stopColor={PALETTE.shadow[s]} stopOpacity={s === 3 ? 0.22 : 0.5} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={0.05} />
        </linearGradient>
        {/* O primeiro plano na contraluz: a beira de baixo da cena escurece e emoldura o salão. */}
        <linearGradient id={def.id('kz-slope-near')} gradientUnits="userSpaceOnUse" x1="0" y1="600" x2="0" y2="720">
          <stop offset="0" stopColor={PALETTE.shadow[s]} stopOpacity={0} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={s === 3 ? 0.12 : 0.3} />
        </linearGradient>
      </defs>
      <path d={FRONT_D} fill={FLOOR[s]} />
      <path d={SOIL} fill={shade(FLOOR[s], s === 3 ? 0.94 : 0.7)} opacity={0.7} />
      <path d={MOSS} fill={s === 3 ? SNOW : PALETTE.moss[s]} opacity={s === 3 ? 0.7 : 0.55} />
      {s === 3 && <path d={DRIFTS} fill={SNOW} opacity={0.85} />}
      {s === 3 && <path d={HOLLOWS} fill={SNOW_SHADE} opacity={0.6} />}
      <path d={FRONT_D} fill={def.url('kz-slope-floor')} />
      <path d={ROOTS} fill="none" stroke={BARK[s]} strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
      <path d={joinRocks('body')} fill={PALETTE.stoneDark[s]} />
      <path d={joinRocks('top')} fill={mix(PALETTE.stone[s], PALETTE.moss[s], s === 3 ? 0 : 0.35)} />
      <path d={joinRocks('snow')} fill={SNOW} opacity={on(s, 3) * 0.95} />
      <path d={joinStumps('side')} fill={shade(CEDAR_BARK[s], 0.8)} />
      <path d={joinStumps('top')} fill={s === 3 ? SNOW : PALETTE.woodLight[s]} />
      <path d={joinStumps('rings')} fill="none" stroke={PALETTE.wood[s]} strokeWidth={0.5} opacity={on(s, 0, 1, 2) * 0.8} />
      <path d={joinLogs('wood')} fill={BARK[s]} />
      <path d={joinLogs('cut')} fill={PALETTE.woodLight[s]} />
      <path d={joinLogs('fungi')} fill={['#D8C8A8', '#CCBC9A', '#D4B88C', '#C8C4BC'][s]} />
      <path d={joinLogs('moss')} fill="none" stroke={s === 3 ? SNOW : PALETTE.moss[s]} strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
      {(s === 0 || s === 2) && FRONT_LITTER.map((d, k) => (
        <path key={k} d={d} fill="none" stroke={[['#F6CCD8', '#FFFFFF', '#F0B4C8'], [], ['#C8301C', '#F0A828', '#E8582A']][s][k]} strokeWidth={s ? 2.6 : 1.8} strokeLinecap="round" opacity={0.8} />
      ))}
      <path d={FRONT_FERNS} fill="none" stroke={['#7EA848', '#4E8236', '#A89A48', '#6E7A54'][s]} strokeWidth={1.1} strokeLinecap="round" opacity={0.85} />
      {SASA_D.map((d, k) => <path key={k} d={d} fill={shade(sasa, 0.85 + k * 0.25)} stroke={s === 3 ? '#E8ECD8' : 'none'} strokeWidth={0.5} />)}
      {/* O caminho de baixo. */}
      <path d={TRAIL_D} fill={earth} />
      <path d={TRAIL_GRIT[0]} fill="none" stroke={shade(earth, 0.78)} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <path d={TRAIL_GRIT[1]} fill="none" stroke={mix(earth, '#FFFFFF', 0.35)} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
      <path d={TRAIL_STEPS} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={2.6} strokeLinecap="round" />
      <path d={TRAIL_STEPS} fill="none" stroke={s === 3 ? SNOW : PALETTE.woodLight[s]} strokeWidth={0.9} strokeLinecap="round" transform="translate(-0.6 -0.9)" />
      <path d={TRAIL_CURB} fill={PALETTE.stone[s]} stroke={PALETTE.stoneDark[s]} strokeWidth={0.4} />
      <path d={TRAIL_CURB} fill={s === 3 ? SNOW : PALETTE.moss[s]} transform="translate(0 -1)" opacity={s === 3 ? 0.9 : 0.4} />
      <Toros s={s} list={TRAIL_TOROS} />
      <Field s={s} field={FRONT_SHRUBS} haze={[0, 0]} size={1.3} />
      <path d={JIZO_BASE} fill={PALETTE.stoneDark[s]} />
      <path d={joinJizo('stone')} fill={mix(PALETTE.stone[s], LIGHT[s], 0.15)} />
      <path d={joinJizo('shade')} fill={PALETTE.stoneDark[s]} opacity={0.5} />
      <path d={joinJizo('bib')} fill={PALETTE.vermilion[s]} />
      <path d={joinJizo('cap')} fill={PALETTE.vermilion[s]} />
      <path d={joinJizo('face')} fill="none" stroke={PALETTE.stoneDark[s]} strokeWidth={0.6} strokeLinecap="round" />
      <path d={joinJizo('snow')} fill={SNOW} opacity={on(s, 3)} />
      <path d={WAYMARK.stone} fill={PALETTE.stone[s]} stroke={PALETTE.stoneDark[s]} strokeWidth={0.4} />
      <path d={WAYMARK.board} fill={PALETTE.woodLight[s]} stroke={PALETTE.woodDark[s]} strokeWidth={0.5} />
      <path d={WAYMARK.text} fill="none" stroke={PALETTE.woodDark[s]} strokeWidth={0.9} strokeDasharray="1.4 0.7" />
      <g fill="none">
        <path d={TRAIL_RAIL.rails} stroke={PALETTE.woodDark[s]} strokeWidth={1.6} />
        <path d={TRAIL_RAIL.posts} stroke={PALETTE.wood[s]} strokeWidth={3.4} />
        <path d={TRAIL_RAIL.posts} stroke={PALETTE.woodLight[s]} strokeWidth={0.8} transform="translate(-1 0)" opacity={0.7} />
        <path d={TRAIL_RAIL.caps} stroke={PALETTE.woodDark[s]} strokeWidth={2} />
        <path d={TRAIL_RAIL.top} stroke={PALETTE.wood[s]} strokeWidth={2.8} strokeLinejoin="round" />
        <path d={TRAIL_RAIL.top} stroke={PALETTE.woodLight[s]} strokeWidth={0.8} transform="translate(0 -1)" opacity={0.8} />
        <path d={TRAIL_RAIL.top} stroke={SNOW} strokeWidth={2.2} strokeLinecap="round" transform="translate(0 -2)" opacity={on(s, 3)} />
        <path d={TRAIL_RAIL.caps} stroke={SNOW} strokeWidth={1.6} strokeLinecap="round" transform="translate(0 -1.6)" opacity={on(s, 3)} />
      </g>
      <Grove s={s} grove={FRONT_GROVE} />
      {(s === 0 || s === 2) && <path d={CANOPY_LITTER} fill="none" stroke={s ? '#F4C23C' : '#FFFFFF'} strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />}
      <path d={SUN_PATCH} fill={LIGHT[s]} opacity={[0.05, 0.07, 0.09, 0][s]} />
      <path d={SHADE_PATCH} fill="#102030" opacity={[0.06, 0.1, 0.06, 0][s]} />
      <path d={FRONT_D} fill={def.url('kz-slope-near')} />
    </g>
  )
}
