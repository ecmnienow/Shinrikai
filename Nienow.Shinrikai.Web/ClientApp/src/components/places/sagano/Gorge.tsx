import type { ReactNode } from 'react'
import { add, at, blob, dist, noise, num, polar, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { conifer, limb, pad, type Pad } from '../kinkakuji/trees'
import { PALETTE, RIVER, SNOW, on, type Season } from './layout'

/**
 * Garganta do Hozu (Hozukyō), vista da margem, rio acima: ao fundo, no V entre as encostas, as serras do lado de Kameoka
 * em planos cada vez mais claros e azulados; diante delas a parede da curva do rio e os espigões que descem das duas
 * margens, um atrás do outro, até a água; e as duas paredes de perto, cada uma em dois planos (o de trás, que sobe até
 * a cumeada contra o céu, e o da frente, com as bocas dos túneis, a pedra escarpada e a estação).
 *
 * As encostas são de chert e ardósia do grupo Tanba, em estratos inclinados, cobertas de mata: talhões de sugi e hinoki,
 * pinheiros-vermelhos nas cristas, folhosas perenes (kashi), konara, yamazakura e os bordos que ladeiam a linha. Rente à
 * água a cheia lava a pedra e deixa a faixa clara sem mato.
 *
 * O sol vem do alto, atrás e à direita de quem olha: a parede da esquerda, que olha para ele, fica acesa; a da direita,
 * na sombra. Nas copas a luz pega o alto e a direita, e a sombra própria fica embaixo, à esquerda.
 *
 * Tudo aqui é espelhado no rio: nada anima. Cada estação troca as cores e acende por opacidade as camadas só dela.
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
  `M${Array.from({ length: 10 }, (_, k) => pt(add(c, polar(k % 2 ? r * 0.42 : r, rot - 90 + k * 36)))).join('L')}Z`
const pick = <T,>(list: T[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]
const polyD = (p: Pt[]) => `M${p.map(pt).join('L')}Z`
const lineD = (p: Pt[]) => `M${p.map(pt).join('L')}`
const curve = (c: Pt[]) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`

// Interpolação linear na polilinha ctrl, crescente na primeira coordenada (fora dela, prolonga a ponta).
const along = (ctrl: Pt[], v: number) => {
  const k = ctrl.findIndex(([a]) => a >= v)
  const j = k < 0 ? ctrl.length - 1 : Math.max(1, k)
  const [[a0, b0], [a1, b1]] = [ctrl[j - 1], ctrl[j]]
  return b0 + ((b1 - b0) * (v - a0)) / (a1 - a0)
}
// Linha d'água (o alto de RIVER): a garganta para meio px acima dela, porque o rio é pintado antes e ela vem por cima.
const SHORE = RIVER.slice(0, -2)
const riverY = (x: number) => along(SHORE, x)
const waterline = (x0: number, x1: number): Pt[] => {
  const [a, b] = [Math.min(x0, x1), Math.max(x0, x1)]
  const run: Pt[] = [[a, riverY(a) - 0.5], ...SHORE.filter(([x]) => x > a && x < b).map(([x, y]): Pt => [x, y - 0.5]), [b, riverY(b) - 0.5]]
  return x0 < x1 ? run : run.reverse()
}
// Ponto dentro do polígono (paridade dos cruzamentos de um raio para a direita).
const inside = (poly: Pt[], [x, y]: Pt) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [poly[i], poly[j]]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
const bounds = (poly: Pt[]) => {
  const [xs, ys] = [poly.map(([x]) => x), poly.map(([, y]) => y)]
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
/*
 * Polilinha ctrl reamostrada a cada step px, cada ponto empurrado na normal pelo fbm (até amp px): a borda irregular de
 * uma cumeada ou de uma pedra. Nas duas pontas o empurrão some, para elas casarem exatas com o que vem antes e depois.
 */
const rough = (ctrl: Pt[], amp: number, seed: number, step = 5): Pt[] => {
  const lens = ctrl.slice(1).map((b, i) => dist(ctrl[i], b))
  const total = lens.reduce((a, b) => a + b)
  const out: Pt[] = []
  let s = 0
  lens.forEach((len, i) => {
    const [a, b] = [ctrl[i], ctrl[i + 1]]
    const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
    for (let d = 0; d < len; d += step, s += step) {
      const k = (fbm(s / 40, seed) - 0.5) * 2 * amp * Math.min(1, s / 30, (total - s) / 30)
      out.push([a[0] + ((b[0] - a[0]) * d) / len + nx * k, a[1] + ((b[1] - a[1]) * d) / len + ny * k])
    }
  })
  return [...out, ctrl[ctrl.length - 1]]
}

// Ar entre cada plano e quem olha: a névoa da estação puxada para o azul das serras.
const HAZE = PALETTE.haze
const AIR = HAZE.map((h, s) => mix(h, PALETTE.far[s], 0.4))
const LIGHT = PALETTE.light
const PINE_LIGHT = ['#6C984C', '#58883E', '#688846', '#5C785C']
// Fundo escuro da mata entre as copas; no inverno, a neve do chão clareia o que aparece entre os troncos.
const FOREST_SHADOW = ['#2E4434', '#223C2C', '#3A3A2C', '#5A6262']
// Faixa que a cheia lava, rente à água: em cada x, a altura dela (maior perto, onde a água fica mais embaixo).
const floodH = (x: number) => Math.min(22, 4 + Math.max(0, riverY(x) - 458) * 0.5)

/*
 * Serras do lado de Kameoka, no V entre as encostas, da mais longe à mais perto: base, amplitude, escala e semente do
 * relevo. Sobem um pouco para os lados, onde já são os ombros das encostas da garganta.
 */
const RANGE_COLOR = [
  ['#D6CEDC', '#B0C6DC', '#DACAC6', '#DCE0E6'],
  ['#B8BACE', '#92ACC6', '#BAAEB4', '#C4CAD4'],
  ['#9AA6B6', '#7494AA', '#9E969C', '#AAB4C0'],
]
const RANGES = [[214, 30, 120, 11], [232, 28, 86, 23], [250, 26, 64, 37]].map(([y0, amp, scale, seed]) =>
  Array.from({ length: 156 }, (_, i): Pt => {
    const x = 180 + i * 6
    return [x, y0 - amp * fbm(x / scale, seed) - 18 * ((x - 640) / 460) ** 2]
  }))
const RANGE_TOP = RANGES.map((r) => Math.min(...r.map(([, y]) => y)))
const ridgeAt = (r: Pt[], x: number) => along(r, x)
/*
 * A curva do rio, o último plano da garganta: o morro onde o vale vira e some, com o pé na água mais distante. Coberto
 * de mata miúda, mais escuro que as serras e ainda bem tomado pelo ar.
 */
const bendTop = (x: number) => 262 + 30 * ((x - 690) / 330) ** 2 - 18 * fbm(x / 54, 47)
const BEND_LINE = Array.from({ length: 116 }, (_, i): Pt => [300 + i * 6, bendTop(300 + i * 6)])
const BEND = [...BEND_LINE, ...waterline(990, 300)]
const RANGE_D = RANGES.map((r, k) => {
  const low = (k < 2 ? Math.max(...RANGES[k + 1].map(([, y]) => y)) : Math.max(...BEND_LINE.map(([, y]) => y))) + 2
  return `M${r.map(pt).join('L')}L${num(r[r.length - 1][0])} ${num(low)}L${num(r[0][0])} ${num(low)}Z`
})
const extremes = (r: Pt[], sign: number) =>
  r.filter(([, y], i) => i > 4 && i < r.length - 5 && r.slice(i - 5, i + 6).every(([, v]) => sign * (y - v) <= 0))
// Dos cumes descem as cristas que pegam a luz (do lado direito, de onde vem o sol); dos colos, as ravinas na sombra.
const RANGE_SPURS = RANGES.map((r, k) => extremes(r, 1).map(([x, y], i) => [-1, 1].map((side) => {
  const dx = side * (20 + noise(i * 7 + k * 50 + side) * 22) * (0.6 + k * 0.25)
  const dy = (16 + noise(i * 5 + k * 50 + side) * 14) * (0.6 + k * 0.25)
  return `M${num(x + dx * 0.05)} ${num(y + 1.5)}Q${num(x + dx * 0.6)} ${num(y + dy * 0.2)} ${num(x + dx)} ${num(y + dy)}`
}).join('')).join(''))
const RANGE_GULLIES = RANGES.map((r, k) => extremes(r, -1).map(([x, y], i) => {
  const len = (12 + noise(i * 3 + k * 70) * 16) * (0.6 + k * 0.25)
  return `M${num(x)} ${num(y + 1.5)}q${num((noise(i + k * 70) - 0.5) * 6)} ${num(len * 0.5)} ${num((noise(i * 2 + k * 70) - 0.5) * 10)} ${num(len)}`
}).join(''))
// Orla de árvores miúdas nas cumeadas das duas serras mais perto: de longe, a mata só arrepia a silhueta.
const RANGE_FUZZ = RANGES.map((r, k) => k === 0 ? '' : samples(Math.round(930 / (4 - k))).map((u, i) => {
  const x = 180 + u * 930
  const y = ridgeAt(r, x) + 0.4
  const h = (0.5 + noise(i * 3.7 + k) * 1.2) * k
  return `M${num(x - h * 0.45)} ${num(y)}L${num(x)} ${num(y - h)}L${num(x + h * 0.45)} ${num(y)}Z`
}).join(''))
// A luz do céu contorna a cumeada de cada serra, mais forte nas de longe, cortada onde a serra desce num colo.
const RANGE_CREST = RANGES.map((r) => r.map(([x, y], i) => `${i && noise(i * 1.9 + x) > 0.25 ? 'L' : 'M'}${num(x)} ${num(y + 0.9)}`).join(''))
// Talhões de sugi plantados nas serras mais perto: manchas mais escuras riscadas de pé (serra, x0, x1, quanto descem).
const PLANTATIONS: [number, number, number, number][] = [[2, 470, 520, 16], [2, 760, 820, 18], [2, 900, 950, 14], [1, 560, 600, 10], [1, 830, 870, 10]]
const PLANTATION_D = PLANTATIONS.map(([k, x0, x1, depth]) => {
  const top = (x: number) => ridgeAt(RANGES[k], x) + 3
  const edge = samples(10).map((u): Pt => [x0 + (x1 - x0) * u, top(x0 + (x1 - x0) * u)])
  const low = samples(10).map((u): Pt => [x1 - (x1 - x0) * u, top(x1 - (x1 - x0) * u) + depth * (0.6 + 0.4 * Math.sin(u * Math.PI))])
  return `M${[...edge, ...low].map(pt).join('L')}Z`
})
// Salpicos nas serras mais perto: as yamazakura brancas da primavera e as manchas quentes do outono.
const RANGE_DOTS = [1, 2].map((k) => Array.from({ length: 50 * k }, (_, i) => {
  const x = 200 + noise(i * 2.9 + k * 300) * 890
  return dot([x, ridgeAt(RANGES[k], x) + 4 + noise(i * 4.3 + k * 300) * 12 * k])
}).join(''))
// Neve dos cumes no inverno: mais funda onde a serra é mais alta, com a borda de baixo recortada pelas ravinas.
const RANGE_SNOW = RANGES.map((r, k) => {
  const low = Math.max(...r.map(([, y]) => y))
  const edge = r.map(([x, y], i): Pt => [x, y + 1.5 + ((low - y) / (low - RANGE_TOP[k])) * (10 - k * 2) + (noise(i * 1.3 + k * 9) - 0.3) * 4])
  return `M${r.map(pt).join('L')}L${edge.reverse().map(pt).join('L')}Z`
})
// Faixas de névoa entre as serras (centro, raios e a serra que elas cobrem).
const KASUMI: [number, number, number, number, number][] = [
  [520, 232, 200, 8, 0], [820, 228, 220, 7, 0], [640, 250, 260, 9, 1], [430, 262, 160, 7, 1], [900, 258, 170, 8, 1], [700, 270, 240, 9, 2],
]
// Quanto a névoa pesa em cada estação: a kasumi da primavera, o ar limpo do verão, o kawagiri do outono, a do frio.
const HAZE_SHOWN = [0.85, 0.45, 0.8, 0.6]

// Cor das copas por espécie. O sugi bronzeia no inverno; as folhosas nuas, de longe, viram o cinza dos raminhos.
const LEAF = {
  sugi: ['#2E4A34', '#244230', '#2C4230', '#4A4632'],
  hinoki: ['#36523A', '#2C4C34', '#344C36', '#33483A'],
  pine: PALETTE.pine,
  kashi: ['#56743E', '#38602E', '#425E36', '#3C5438'],
  konara: ['#B6CC7A', '#4E7A38', '#C0903C', '#8C7E78'],
  maple: ['#A4CC58', '#4C8832', '#C8301C', '#887270'],
  maple2: ['#C2D872', '#5A9238', '#EC8A26', '#8A7C72'],
  sakura: ['#F2D2DA', '#4A7836', '#CC6A3C', '#8A7674'],
}
type Species = keyof typeof LEAF
const SPECIES = Object.keys(LEAF) as Species[]
const BARE: Species[] = ['konara', 'maple', 'maple2', 'sakura']
const CONES: Species[] = ['sugi', 'hinoki']
// Salpicos de outra cor nas folhosas: o verde-novo da primavera, o amarelo do outono que mistura com o vermelho.
const FLECK = ['#D8EAA0', '#6A9A48', '#F4C23C', '#A0928C']
const TWIG = '#5A4C48'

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
    const tip = sp === 'sugi' ? 2.3 : 1.7
    return `M${num(x - rx)} ${num(y)}Q${num(x - rx * 0.3)} ${num(y - ry)} ${num(x)} ${num(y - ry * tip)}Q${num(x + rx * 0.3)} ${num(y - ry)} ${num(x + rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.6)} ${num(x - rx)} ${num(y)}Z`
  }
  return sp === 'pine' ? oval([x, y - ry * 0.5], rx * 1.1, ry * 0.6) : oval([x, y], rx, ry)
}
// Luz no alto e à direita da copa: a mesma forma, menor e deslocada para o sol.
const lightOf = (l: Lump) => crownOf({ ...l, at: [l.at[0] + l.rx * 0.12, l.at[1] - l.ry * 0.32], rx: l.rx * 0.56, ry: l.ry * 0.6 })
// Neve: chapéu na bolota, e nos cedros a divisa branca que desce da ponta pelas duas encostas.
const snowOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (CONES.includes(sp)) {
    return `M${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x - rx * 0.25)} ${num(y - ry * 1.05)} ${num(x)} ${num(y - ry * 1.7)}Q${num(x + rx * 0.25)} ${num(y - ry * 1.05)} ${num(x + rx * 0.7)} ${num(y - ry * 0.3)}Q${num(x)} ${num(y - ry * 0.95)} ${num(x - rx * 0.7)} ${num(y - ry * 0.3)}Z`
  }
  return oval([x, y - ry * (sp === 'pine' ? 0.95 : 0.62)], rx * (sp === 'pine' ? 0.8 : 0.4 + noise(x * 3.1 + y) * 0.3), ry * 0.3)
}
/*
 * Sombra própria da copa, do lado oposto ao sol: na bolota, a lua crescente entre a borda (do alto da esquerda ao pé da
 * direita, passando por baixo) e uma curva que corta a copa na diagonal; no cedro, o flanco esquerdo da flecha.
 */
const selfOf = ({ at: [x, y], rx, ry, sp }: Lump) => {
  if (CONES.includes(sp)) {
    const tip = y - ry * (sp === 'sugi' ? 2.3 : 1.7)
    return `M${num(x)} ${num(tip)}Q${num(x - rx * 0.3)} ${num(y - ry)} ${num(x - rx)} ${num(y)}Q${num(x - rx * 0.3)} ${num(y + ry * 0.45)} ${num(x + rx * 0.2)} ${num(y + ry * 0.3)}Q${num(x - rx * 0.22)} ${num(y - ry * 0.5)} ${num(x)} ${num(tip)}Z`
  }
  const [cy, ax, ay] = sp === 'pine' ? [y - ry * 0.5, rx * 1.1, ry * 0.6] : [y, rx, ry]
  return `M${num(x - ax * 0.87)} ${num(cy - ay * 0.5)}A${num(ax)} ${num(ay)} 0 0 0 ${num(x + ax * 0.87)} ${num(cy + ay * 0.5)}Q${num(x - ax * 0.45)} ${num(cy + ay * 0.8)} ${num(x - ax * 0.87)} ${num(cy - ay * 0.5)}Z`
}
// Oco escuro onde a copa encosta na vizinha da esquerda, embaixo: o fundo da mata entre as árvores.
const hollowOf = ({ at: [x, y], rx, ry }: Lump) => oval([x - rx * 0.86, y + ry * 0.52], rx * 0.3, ry * 0.22)
// Raminhos nus do inverno: leque de traços subindo da base da bolota.
const twigsOf = ({ at: [x, y], rx, ry }: Lump) =>
  [-0.5, -0.15, 0.2, 0.5].map((k) => `M${num(x)} ${num(y + ry * 0.4)}l${num(k * rx * 1.1)} ${num(-ry * (1.35 - Math.abs(k)))}`).join('')
const stemOf = ({ at: [x, y], ry }: Lump) => `M${num(x)} ${num(y - ry * 0.4)}v${num(ry * 1.4)}`
const dotsIn = ({ at: [x, y], rx, ry }: Lump, n: number, k: number) =>
  Array.from({ length: k }, (_, j) => dot([x + (noise(n + j * 3.1) - 0.5) * rx * 1.4, y + (noise(n + j * 5.3) - 0.6) * ry * 1.2])).join('')

const fieldOf = (lumps: Lump[]) => {
  const each = (list: Lump[], draw: (l: Lump, k: number) => string) => list.map(draw).join('')
  const bands = Array.from({ length: Math.max(0, ...lumps.map((l) => l.band)) + 1 }, (_, b) => lumps.filter((l) => l.band === b))
  const bare = lumps.filter((l) => BARE.includes(l.sp))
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
    // Mitsuba-tsutsuji, a azaleia roxa do sub-bosque de pinheiros e kashi em abril.
    azalea: each(lumps.filter((l, k) => (l.sp === 'pine' || l.sp === 'kashi') && noise(k * 3.3 + 2) < 0.2), (l, k) => dotsIn(l, k * 19 + 7, 2)),
    snow: each(lumps.filter((l, k) => noise(k * 7.7 + 9) < (BARE.includes(l.sp) ? 0.18 : 0.45)), snowOf),
  }
}
type FieldPaths = ReturnType<typeof fieldOf>

/*
 * Relevo das encostas: espigões e grotas que descem na linha de maior declive (ângulo deg, de quem desce), a cada period
 * px, torcidos pelo fbm para não saírem paralelos. A fase vai de 0 no fio do espigão a π no fundo da grota; o flanco que
 * olha para a direita, para o sol, fica aceso, e o fio dos espigões também pega um pouco.
 */
const corrugation = (deg: number, period: number, seed: number) => (x: number, y: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return (2 * Math.PI * (x * s - y * c)) / period + 4 * fbm((x * c + y * s) / 160 + 10, seed)
}
const exposure = (phase: number) => Math.sin(phase) * 0.6 + Math.cos(phase) * 0.35

type Plane = {
  poly: Pt[]
  // Altura da cumeada do plano em x (para os pinheiros do alto) e o raio das copas na altura y (maiores perto).
  crest: (x: number) => number
  size: (y: number) => number
  phase: (x: number, y: number) => number
  species: (x: number, y: number, n: number, depth: number) => Species
  avoid: Pt[][]
  // Planos da frente: copas que ficariam inteiras atrás deles não são geradas.
  hidden: Pt[][]
  seed: number
  rows: number
}
/*
 * Malha de copas de uma encosta: fileiras desencontradas de cima para baixo (as de baixo, mais perto, pintam por cima),
 * só dentro do plano, fora das pedras e acima da faixa de cheia. As fileiras vão em faixas de rows, para que a ordem de
 * pintura entre espécies só se perca dentro de uma faixa.
 */
const planeLumps = ({ poly, crest, size, phase, species, avoid, hidden, seed, rows }: Plane) => {
  const { x0, x1, y0, y1 } = bounds(poly)
  const lumps: Lump[] = []
  for (let y = y0 + 1, row = 0; y < y1; row++) {
    const r0 = size(y)
    const dx = r0 * 1.45
    for (let x = x0 + ((row % 2) * dx) / 2; x < x1; x += dx) {
      const n = seed + row * 131 + Math.round(x * 3)
      const p: Pt = [x + (noise(n * 1.7) - 0.5) * dx * 0.6, y + (noise(n * 2.3) - 0.5) * r0 * 0.4]
      const r = r0 * (0.75 + noise(n * 3.1) * 0.5)
      if (!inside(poly, p)) continue
      if (avoid.some((a) => inside(a, p))) continue
      if (hidden.some((a) => inside(a, [p[0], p[1] - r]))) continue
      if (p[1] + r * 0.5 > riverY(p[0]) - floodH(p[0])) continue
      lumps.push(...cluster(p, r, species(p[0], p[1], noise(n * 4.9), p[1] - crest(p[0])), Math.floor(row / rows), n, exposure(phase(p[0], p[1]))))
    }
    y += r0 * 0.6
  }
  return lumps
}
// Sombra nas grotas: traços macios na linha de maior declive onde o relevo afunda, sobre as copas.
const ravinesOf = ({ poly, phase, avoid }: Plane, deg: number, len: number) => {
  const { x0, x1, y0, y1 } = bounds(poly)
  const out: string[] = []
  for (let y = y0; y < y1; y += len * 0.4) {
    for (let x = x0; x < x1; x += 5) {
      const p: Pt = [x + (noise(x * 1.3 + y) - 0.5) * 4, y]
      if (Math.cos(phase(p[0], p[1])) > -0.82) continue
      if (!inside(poly, p)) continue
      if (avoid.some((a) => inside(a, p))) continue
      out.push(blob(p, len * 0.5, 2.4, Math.round(x * 7 + y), 0.3, deg))
    }
  }
  return out.join('')
}
// Espécie numa encosta da garganta: pinheiros-vermelhos no alto seco, bordos e yamazakura na cota da linha (railBand),
// talhões de sugi e hinoki, manchas de folhosas caducas e, no resto, kashi e hinoki.
const gorgeSpecies = (railBand: [number, number]) => (x: number, y: number, n: number, depth: number): Species => {
  if (depth < 22 && n < 0.6) return 'pine'
  if (y > railBand[0] && y < railBand[1] && n < 0.62) return pick<Species>(['maple', 'maple', 'maple2', 'sakura', 'konara'], n / 0.62)
  if (smooth2(x / 64, y / 44, 7) > 0.64) return n < 0.7 ? 'sugi' : 'hinoki'
  if (smooth2(x / 50, y / 40, 9) > 0.58) return pick<Species>(['konara', 'konara', 'maple', 'maple2', 'sakura', 'kashi'], n)
  return pick<Species>(['kashi', 'kashi', 'kashi', 'hinoki', 'pine', 'konara', 'sugi'], n)
}

/*
 * As quatro paredes de perto. Atrás, à esquerda e à direita, a cumeada contra o céu, do alto do canto até o V, e o
 * espigão que desce dela até a água; na frente, os planos das bocas dos túneis: à esquerda, o da ponte e do túnel de
 * Saga; à direita, o da estação e do túnel seguinte.
 */
const LB_SKY: Pt[] = [[-10, 22], [70, 34], [150, 60], [220, 98], [280, 146], [330, 194], [372, 230], [404, 258]]
const LB = [...rough([...LB_SKY, [420, 292], [426, 340], [412, 398], [384, 444], [352, riverY(352) - 0.5]], 12, 3), ...waterline(352, -10)]
const RB_SKY: Pt[] = [[890, 268], [916, 240], [952, 202], [1002, 156], [1062, 106], [1130, 62], [1210, 30], [1290, 12]]
const RB = [...rough([...[...RB_SKY].reverse(), [872, 302], [866, 350], [878, 400], [904, 440], [936, riverY(936) - 0.5]], 12, 5), ...waterline(936, 1290)]
const LF_CTRL: Pt[] = [[-10, 92], [50, 112], [110, 142], [165, 180], [210, 222], [242, 262], [258, 300], [262, 345], [252, 400], [238, 450], [224, riverY(224) - 0.5]]
const LF_RIDGE = rough(LF_CTRL, 8, 7)
const LF = [...LF_RIDGE, ...waterline(224, -10)]
const RF_CTRL: Pt[] = [[1290, 78], [1230, 100], [1170, 132], [1110, 172], [1066, 214], [1036, 256], [1020, 296], [1012, 340], [1016, 400], [1030, 450], [1044, riverY(1044) - 0.5]]
const RF_RIDGE = rough(RF_CTRL, 8, 9)
const RF = [...RF_RIDGE, ...waterline(1044, 1290)]
const LF_TOP = LF_CTRL.slice(0, 7)
const RF_TOP = RF_CTRL.slice(0, 7).reverse()

/*
 * Pedra exposta de cada plano. À esquerda, o corte de rocha em volta da boca do túnel, que desce como penhasco sob o
 * encontro da ponte até a água; à direita, o corte da boca do outro túnel e o penhasco sob a plataforma. Nas encostas, os
 * afloramentos, o paredão por onde cai a cascata e os deslizamentos de pedra solta.
 */
const LEFT_CUT = rough([[34, 310], [30, 266], [48, 226], [94, 208], [146, 210], [184, 228], [204, 262], [208, 310], [34, 310]], 7, 13)
const LEFT_CLIFF = [
  ...rough([[128, riverY(128) - 0.5], [104, 450], [84, 400], [72, 350], [78, 312], [140, 306], [204, 310]], 8, 15),
  ...LF_RIDGE.filter(([x, y]) => y > 312 && x > 204),
  ...waterline(224, 128),
]
const RIGHT_CUT = rough([[1198, 310], [1190, 266], [1200, 230], [1226, 208], [1260, 198], [1290, 194], [1290, 310], [1198, 310]], 6, 17)
const RIGHT_CLIFF = [
  ...rough([[1018, 312], [1100, 318], [1200, 314], [1290, 312], [1290, 404], [1240, 420], [1190, 400], [1140, 414], [1090, 396], [1040, 408]], 6, 19),
  ...[...RF_RIDGE].reverse().filter(([, y]) => y > 312 && y < 408),
]
// Contrafortes de pedra que descem do penhasco até a água entre a mata da beira.
const RIGHT_TOES = [
  [...rough([[1290, 400], [1240, 414], [1210, 440], [1196, 470], [1188, riverY(1188) - 0.5]], 6, 41), ...waterline(1188, 1290)],
  [...rough([[1060, riverY(1060) - 0.5], [1066, 452], [1084, 420], [1110, 416], [1120, 450], [1128, riverY(1128) - 0.5]], 5, 43), ...waterline(1128, 1060)],
]
const RIGHT_WALL: Pt[] = [[1032, 302], [1036, 268], [1198, 262], [1200, 302]]
const BANK_L: Pt[] = [[-10, 470], [30, 462], [70, 468], [100, 486], [116, riverY(116) - 0.5], ...waterline(116, -10)]
const FALL_ROCK = [...rough([[292, 476], [286, 400], [296, 352], [322, 340], [342, 380], [344, 430], [340, 474]], 5, 21), ...waterline(340, 292)]
const NOSE_ROCK = [...rough([[336, 470], [338, 444], [370, 420], [392, 430], [378, 454], [362, riverY(362) - 0.5]], 4, 23), ...waterline(362, 336)]
const LB_ROCKS = [FALL_ROCK, NOSE_ROCK, rough([[178, 122], [204, 104], [226, 118], [230, 146], [206, 158], [182, 148], [178, 122]], 4, 25)]
// Leque de um deslizamento, da cicatriz (top, meia largura w0) ao pé (foot, meia largura w1), de borda rasgada.
const fan = (top: Pt, foot: Pt, w0: number, w1: number, seed: number): Pt[] => {
  const side = (k: number) => samples(14).map((t): Pt => [
    top[0] + (foot[0] - top[0]) * t + k * (w0 + (w1 - w0) * t ** 0.8) * (0.7 + smooth(t * 6, seed + k) * 0.6),
    top[1] + (foot[1] - top[1]) * t,
  ])
  const [l, r] = [side(-1), side(1)]
  const lobes = samples(6).slice(1, -1).map((t, i): Pt => [l[14][0] + (r[14][0] - l[14][0]) * t, foot[1] + 2 + noise(seed + i * 3) * 6])
  return [...l, ...lobes, ...r.reverse()]
}
const LB_SCREE = fan([322, 196], [298, 284], 3, 18, 45)
const RB_ROCKS = [
  rough([[892, 306], [918, 296], [946, 312], [950, 344], [930, 360], [900, 352], [892, 306]], 4, 27),
  rough([[1122, 84], [1150, 74], [1172, 88], [1168, 116], [1140, 124], [1120, 108], [1122, 84]], 4, 29),
]
const RB_SCREE = fan([1018, 170], [996, 256], 3, 16, 47)
const BAMBOO_AREA: Pt[] = [[914, 392], [960, 380], [1004, 386], [1012, 430], [1020, 470], [940, 472]]
const LF_ROCKS = [LEFT_CUT, LEFT_CLIFF, rough([[18, 140], [44, 126], [70, 136], [72, 164], [44, 172], [20, 162], [18, 140]], 4, 31)]
const RF_ROCKS = [RIGHT_CUT, RIGHT_CLIFF, ...RIGHT_TOES, rough([[1204, 140], [1236, 126], [1262, 134], [1266, 166], [1232, 176], [1206, 164], [1204, 140]], 4, 33)]
// Corredor da cascata na encosta de trás à esquerda: a água cai de patamar em patamar pela grota até o rio.
const FALL: Pt[] = [[312, 336], [306, 352], [309, 374], [302, 392], [306, 414], [301, 436], [306, 456], [304, 475]]

const LEFT_RAIL: [number, number] = [190, 330]
const RIGHT_RAIL: [number, number] = [170, 300]
const PLANES = {
  lb: {
    poly: LB, crest: (x: number) => along(LB_SKY, x), size: (y: number) => 6 + clamp((y - 20) / 450) * 7, phase: corrugation(64, 70, 41),
    species: gorgeSpecies([220, 320]), avoid: [...LB_ROCKS, LB_SCREE], hidden: [LF], seed: 1000, rows: 4,
  },
  rb: {
    poly: RB, crest: (x: number) => along(RB_SKY, x), size: (y: number) => 6 + clamp((y - 10) / 460) * 7, phase: corrugation(116, 74, 43),
    species: gorgeSpecies([220, 320]), avoid: [...RB_ROCKS, RB_SCREE, BAMBOO_AREA], hidden: [RF], seed: 3000, rows: 4,
  },
  lf: {
    poly: LF, crest: (x: number) => along(LF_TOP, x), size: (y: number) => 9 + clamp((y - 90) / 230) * 10, phase: corrugation(58, 90, 45),
    species: gorgeSpecies(LEFT_RAIL), avoid: [...LF_ROCKS, BANK_L], hidden: [], seed: 5000, rows: 3,
  },
  rf: {
    poly: RF, crest: (x: number) => along(RF_TOP, x), size: (y: number) => 9 + clamp((y - 80) / 230) * 10, phase: corrugation(122, 90, 47),
    species: gorgeSpecies(RIGHT_RAIL), avoid: [...RF_ROCKS, RIGHT_WALL], hidden: [], seed: 7000, rows: 3,
  },
}
type Key = keyof typeof PLANES
const FIELDS = Object.fromEntries((Object.keys(PLANES) as Key[]).map((k) => [k, fieldOf(planeLumps(PLANES[k]))])) as Record<Key, FieldPaths>
const RAVINES = { lb: ravinesOf(PLANES.lb, 64, 14), rb: ravinesOf(PLANES.rb, 116, 14), lf: ravinesOf(PLANES.lf, 58, 20), rf: ravinesOf(PLANES.rf, 122, 20) }
/*
 * Cumeadas: a própria mata recortando o céu (ou o plano de trás), árvores de porte desencontrado (pinheiros e kashi no
 * alto seco, uma ou outra conífera espetando), mais altas onde a linha sobe numa corcova.
 */
const crestTrees = (line: Pt[], r0: number, seed: number) => fieldOf(line.filter((_, i) => i % 2 === 0).flatMap(([x, y], i) => {
  const r = (r0 + noise(i * 3.7 + seed) ** 2 * r0 * 1.3) * (0.8 + 0.4 * smooth(i / 6, seed))
  const sp = pick<Species>(['pine', 'pine', 'kashi', 'kashi', 'konara', 'sugi', 'hinoki', 'maple', 'sakura'], noise(i * 5.1 + seed))
  return cluster([x, y + r * (CONES.includes(sp) ? 0.45 : 0.3)], r, sp, 0, i + seed, 0.4)
}))
const LB_LINE = rough([...LB_SKY, [420, 292]], 12, 3).filter(([x]) => x > -10)
const RB_LINE = rough([...[...RB_SKY].reverse()], 12, 5)
const CRESTS = {
  lb: crestTrees(LB_LINE, 5, 1100),
  rb: crestTrees(RB_LINE, 5, 3100),
  lf: crestTrees(LF_RIDGE.filter(([, y]) => y < 236), 7, 5100),
  rf: crestTrees(RF_RIDGE.filter(([, y]) => y < 236), 7, 7100),
}
// Luz do céu contornando o alto das copas da cumeada contra o céu.
const rimOf = (line: Pt[]) => line.filter((_, i) => i % 2 === 0).map(([x, y], i) => {
  const r = 3 + noise(i * 2.1 + x) * 4
  return `M${num(x - r)} ${num(y + 1)}Q${num(x)} ${num(y - r * 0.8)} ${num(x + r)} ${num(y + 1)}`
}).join('')
const RIMS = { lb: rimOf(LB_LINE), rb: rimOf(RB_LINE) }
// Fio do espigão da frente sobre o plano de trás: aceso à esquerda, que olha para o sol; só a luz do céu à direita.
const RIDGE_RIMS = { lf: lineD(LF_RIDGE.filter(([, y]) => y < 300)), rf: lineD(RF_RIDGE.filter(([, y]) => y < 300)) }

/*
 * Espigões do fundo, um atrás do outro, alternando as margens: cada um desce do seu lado até o nariz na água, e o de
 * trás espia entre o da frente e a curva do rio. Do mais longe ao mais perto: crista e quanto o ar o apaga.
 */
const SPUR_SPECS: { ctrl: Pt[]; haze: number; right: boolean }[] = [
  { ctrl: [[990, 300], [900, 314], [800, 362], [736, 424], [704, 0]], haze: 0.6, right: true },
  { ctrl: [[300, 308], [420, 320], [512, 372], [566, 430], [592, 0]], haze: 0.52, right: false },
  { ctrl: [[990, 336], [910, 348], [848, 396], [806, 444], [790, 0]], haze: 0.44, right: true },
  { ctrl: [[300, 352], [404, 368], [464, 414], [494, 446], [508, 0]], haze: 0.36, right: false },
]
const SPURS = SPUR_SPECS.map(({ ctrl, haze, right }, k) => {
  const nose = ctrl[ctrl.length - 1][0]
  const line = rough([...ctrl.slice(0, -1), [nose, riverY(nose) - 0.5]], 7, 51 + k)
  const side = right ? 1000 : 290
  const poly = [...line, ...waterline(nose, side)]
  const phase = corrugation(right ? 120 : 60, 44, 61 + k)
  const plane: Plane = {
    poly, crest: (x: number) => along(right ? [...line].reverse() : line, x), size: (y: number) => 3.6 + clamp((y - 300) / 170) * 2.6 + k * 0.4,
    phase, species: gorgeSpecies([0, 0]), avoid: [], hidden: [LB, RB], seed: 9000 + k * 700, rows: 5,
  }
  return {
    haze, right, line, poly, d: polyD(poly), field: fieldOf(planeLumps(plane)), crest: crestTrees(line.slice(0, -8), 2.2 + k * 0.4, 9500 + k * 100),
    // Luz no fio de cima do espigão, que separa um plano do outro.
    rim: lineD(line.slice(2, -3)),
    // Pedras nuas no nariz do espigão, onde a correnteza bate.
    rocks: [0, 1, 2].map((j) => {
      const x = nose + (right ? 1 : -1) * (4 + j * 10 + noise(k * 9 + j) * 6)
      const y = riverY(x) - floodH(x) - 1 - noise(k * 5 + j) * 3
      return blob([x, y], 3 + noise(k * 7 + j) * 3, 2 + noise(k * 3 + j) * 1.5, k * 40 + j, 0.4)
    }).join(''),
  }
})
// A curva do rio: mata miúda e cerrada, o pé na água mais distante.
const BEND_PLANE: Plane = {
  poly: BEND, crest: bendTop, size: (y: number) => 2.8 + clamp((y - 280) / 190) * 1.2, phase: corrugation(90, 40, 71), species: gorgeSpecies([0, 0]),
  // Só o que aparece entre os espigões: o resto da parede fica atrás deles e das encostas.
  avoid: [], hidden: [LB, RB, ...SPURS.map((sp) => sp.poly)], seed: 12000, rows: 8,
}
const BEND_FIELD = fieldOf(planeLumps(BEND_PLANE))
const BEND_CREST = crestTrees(BEND_LINE, 1.6, 12500)

/*
 * Kawagiri, a névoa de rio de Kameoka que sobe da água nas manhãs frias e enche a garganta: faixas deitadas entre os
 * espigões, em fios largos e fracos, um sobre o outro, para a borda sair macia sem filtro (y, x0, x1, espessura).
 */
const KAWAGIRI: [number, number, number, number][] = [[446, 470, 820, 7], [432, 540, 900, 6], [410, 400, 760, 8], [392, 600, 960, 6], [372, 330, 640, 7], [456, 360, 940, 5]]
const KAWAGIRI_D = KAWAGIRI.map(([y, x0, x1], k) => samples(30).map((u, i) => {
  const x = x0 + (x1 - x0) * u
  return `${i ? 'L' : 'M'}${num(x)} ${num(y + (smooth(x / 50, 80 + k) - 0.5) * 8)}`
}).join(''))
const KAWAGIRI_SHOWN = [0.6, 0.15, 0.9, 0.55]

/*
 * Rocha da garganta. O chert do Tanba vem em camadas finas e duras, inclinadas (mergulham para a esquerda): de perto, as
 * linhas dos estratos escuras na fresta, o rebordo de cima de cada camada pegando a luz, as juntas quase de pé que
 * partem as camadas em blocos (uns de face clara, outros na sombra), os escorridos escuros da água que desce pela pedra,
 * o musgo nos rebordos, os liquens e, no inverno, a neve nos rebordos e os pingentes de gelo embaixo deles.
 */
const DIP: Pt = [Math.cos(-0.3), Math.sin(-0.3)]
const NORMAL: Pt = [-DIP[1], DIP[0]]
const crag = (poly: Pt[], bed: number, seed: number) => {
  const { x0, x1, y0, y1 } = bounds(poly)
  const c: Pt = [(x0 + x1) / 2, (y0 + y1) / 2]
  const reach = Math.hypot(x1 - x0, y1 - y0) / 2 + 4
  const toXY = (u: number, o: number): Pt => [c[0] + DIP[0] * u + NORMAL[0] * o, c[1] + DIP[1] * u + NORMAL[1] * o]
  const offsets = Array.from({ length: Math.ceil((2 * reach) / bed) + 1 }, (_, i) => -reach + i * bed + (noise(seed + i) - 0.5) * bed * 0.7)
  // Cada estrato ondula de leve ao longo dele: o deslocamento na normal em u.
  const wave = (i: number, u: number) => (smooth((u + reach) / 30, seed + i * 7) - 0.5) * bed * 0.6
  const bedLine = (i: number, u0: number, u1: number, lift = 0) => samples(Math.max(2, Math.round((u1 - u0) / 6))).map((t, j) => {
    const u = u0 + (u1 - u0) * t
    return `${j ? 'L' : 'M'}${pt(toXY(u, offsets[i] + wave(i, u) + lift))}`
  }).join('')
  // Trechos de cada estrato, de comprimento desencontrado (as camadas não são contínuas: somem e voltam).
  const runs = offsets.flatMap((_, i) => Array.from({ length: Math.ceil((2 * reach) / 20) }, (_, j) => -reach + j * 20 + noise(seed + i * 5 + j) * 8)
    .filter((u) => smooth(u / 22 + i * 3.1, seed + 3) > 0.42).map((u) => ({ i, u0: u, u1: u + 10 + noise(seed + i + u) * 22 })))
  const visible = runs.filter(({ i, u0, u1 }) => inside(poly, toXY((u0 + u1) / 2, offsets[i])))
  /*
   * Blocos entre dois estratos, cortados pelas juntas: paralelogramos de largura desencontrada, a junta inclinada; uns
   * de face voltada para o sol (claros), outros recuados na sombra, os mais na cor da pedra.
   */
  const blocks = offsets.slice(0, -1).flatMap((o, i) => {
    const out: { d: string; tone: number; joint: string; c: Pt }[] = []
    for (let u = -reach, k = 0; u < reach; k++) {
      const w = bed * (0.8 + noise(seed + i * 31 + k) ** 2 * 4)
      const tilt = (offsets[i + 1] - o) * (0.15 + noise(seed + i * 13 + k) * 0.3)
      const corners: Pt[] = [toXY(u, o + wave(i, u)), toXY(u + w, o + wave(i, u + w)), toXY(u + w - tilt, offsets[i + 1] + wave(i + 1, u + w)), toXY(u - tilt, offsets[i + 1] + wave(i + 1, u))]
      const mid: Pt = [(corners[0][0] + corners[2][0]) / 2, (corners[0][1] + corners[2][1]) / 2]
      if (inside(poly, mid)) out.push({ d: polyD(corners), tone: noise(seed + i * 17 + k * 5), joint: lineD([corners[0], corners[3]]), c: mid })
      u += w
    }
    return out
  })
  const pts = (k: number, m: number) => Array.from({ length: k }, (_, j): Pt => [x0 + noise(seed + j * 2.3 + m) * (x1 - x0), y0 + noise(seed + j * 3.7 + m) * (y1 - y0)]).filter((p) => inside(poly, p))
  const area = (x1 - x0) * (y1 - y0)
  // Manchas grandes: a pedra fresca e clara onde caiu um bloco há pouco; a escurecida pela água e pelo líquen preto.
  const patches = (k: number, m: number) => pts(k, m).map((p, j) => blob(p, bed * (1.6 + noise(seed + j + m) * 3.4), bed * (1 + noise(seed + j * 2 + m) * 1.8), seed + j * 7 + m, 0.55, -17)).join('')
  /*
   * Costelas: a pedra não é um plano, faz espigões de pé com o flanco da direita na luz, separados por chaminés escuras
   * por onde a água desce (e onde o mato pega). Cada uma cobre um trecho da altura.
   */
  const ribs = Array.from({ length: Math.ceil((x1 - x0) / (bed * 4)) }, (_, j) => {
    const x = x0 + (j + 0.2 + noise(seed + j * 3.3) * 0.6) * bed * 4
    const [t0, t1] = [noise(seed + j * 5.1) * 0.4, 0.55 + noise(seed + j * 6.7) * 0.45]
    return samples(10).map((t, i) => {
      const v = t0 + (t1 - t0) * t
      return `${i ? 'L' : 'M'}${pt([x + (smooth(v * 3, seed + j * 11) - 0.5) * bed * 2.4 - v * bed * 1.5, y0 + (y1 - y0) * v])}`
    }).join('')
  })
  // Plantas nos rebordos: moitas de kashi, bordos novos, pinheirinhos e capim que pegam onde a camada faz degrau.
  const plants = visible.filter((_, k) => noise(seed + k * 3.7) < 0.22).flatMap(({ i, u0, u1 }, k) => {
    const u = u0 + (u1 - u0) * noise(seed + k * 1.3)
    const r = bed * (0.7 + noise(seed + k * 2.9) * 0.9)
    const sp = pick<Species>(['kashi', 'kashi', 'maple', 'maple2', 'pine', 'konara', 'hinoki'], noise(seed + k * 5.9))
    return cluster(toXY(u, offsets[i] + wave(i, u) - r * 0.35), r, sp, 0, seed + k * 19, 0.3)
  })
  return {
    d: polyD(poly),
    fresh: patches(Math.round(area / 1400) + 1, 1),
    stained: patches(Math.round(area / 900) + 1, 2),
    chimneys: ribs.filter((_, j) => j % 2 === 0).join(''),
    ribLight: ribs.filter((_, j) => j % 2 === 1).join(''),
    lit: blocks.filter((b) => b.tone > 0.72).map((b) => b.d).join(''),
    dark: blocks.filter((b) => b.tone < 0.2).map((b) => b.d).join(''),
    joints: blocks.filter((_, k) => k % 3 !== 1).map((b) => b.joint).join(''),
    beds: visible.map(({ i, u0, u1 }) => bedLine(i, u0, u1)).join(''),
    // Sombra que o rebordo de cada camada joga logo abaixo dele, e o fio de luz no alto do rebordo.
    under: visible.map(({ i, u0, u1 }) => bedLine(i, u0 + 1, u1 - 1, bed * 0.24)).join(''),
    ledges: visible.map(({ i, u0, u1 }) => bedLine(i, u0 + 2, u1 - 2, -bed * 0.18)).join(''),
    stains: pts(Math.round(area / 500), 3).map(([x, y], j) => `M${num(x)} ${num(y)}q${num((noise(seed + j) - 0.5) * 3)} ${num(bed * 1.5)} ${num((noise(seed + j * 2) - 0.5) * 2)} ${num(bed * (2 + noise(seed + j * 3) * 4))}`).join(''),
    moss: visible.filter((_, k) => noise(seed + k * 1.7) < 0.35).map(({ i, u0 }) => bedLine(i, u0 + 2, u0 + 6 + noise(seed + u0) * 10, -bed * 0.1)).join(''),
    lichen: pts(Math.round(area / 220), 4).map(dot).join(''),
    snow: visible.filter((_, k) => noise(seed + k * 2.9) < 0.6).map(({ i, u0, u1 }) => bedLine(i, u0 + 1, u1 - 2, -bed * 0.26)).join(''),
    icicles: visible.filter((_, k) => noise(seed + k * 4.3) < 0.2).flatMap(({ i, u0 }) => [0, 1, 2].map((j) => {
      const [x, y] = toXY(u0 + 4 + j * 3, offsets[i] + wave(i, u0 + 4 + j * 3))
      const len = bed * (0.4 + noise(seed + u0 + j) * 0.9)
      return `M${num(x - 0.7)} ${num(y)}L${num(x)} ${num(y + len)}L${num(x + 0.7)} ${num(y)}Z`
    })).join(''),
    plants,
  }
}
const CRAGS = {
  lf: LF_ROCKS.map((p, k) => crag(p, 6, 200 + k * 50)),
  rf: RF_ROCKS.map((p, k) => crag(p, 6, 400 + k * 50)),
  lb: LB_ROCKS.map((p, k) => crag(p, 4, 600 + k * 50)),
  rb: RB_ROCKS.map((p, k) => crag(p, 4, 800 + k * 50)),
}
type CragPaths = ReturnType<typeof crag>
const CRAG_PLANTS = Object.fromEntries(Object.entries(CRAGS).map(([k, list]) => [k, fieldOf(list.flatMap((c) => c.plants))])) as Record<Key, FieldPaths>

/*
 * Deslizamentos: leque de pedra solta que desce de uma cicatriz de terra no alto da encosta, estreito em cima e aberto
 * embaixo, de borda rasgada; as pedras maiores rolam até o pé do leque, a chuva risca sulcos nele e duas árvores
 * tombadas atravessam a borda.
 */
const scree = (poly: Pt[], top: Pt, foot: Pt, seed: number) => {
  const { x0, x1, y0, y1 } = bounds(poly)
  const stones = Array.from({ length: 150 }, (_, j): Pt => [x0 + noise(seed + j * 1.9) * (x1 - x0), y0 + noise(seed + j * 2.7) ** 0.6 * (y1 - y0)]).filter((p) => inside(poly, p))
  const size = (y: number, j: number) => 0.5 + ((y - y0) / (y1 - y0)) * 1.6 + noise(seed + j) * 0.7
  return {
    d: polyD(poly),
    scar: blob(add(top, [0, 4]), 5, 6, seed, 0.5),
    stones: stones.map((p, j) => blob(p, size(p[1], j), size(p[1], j) * 0.7, seed + j, 0.4)).join(''),
    lit: stones.map(([x, y], j) => oval([x + 0.3, y - size(y, j) * 0.35], size(y, j) * 0.55, size(y, j) * 0.25)).join(''),
    shadows: stones.map(([x, y], j) => oval([x - 0.5, y + size(y, j) * 0.6], size(y, j) * 0.9, 0.5)).join(''),
    runnels: [-0.5, -0.15, 0.2, 0.45].map((k, j) => samples(8).map((t, i) => {
      const w = (bounds(poly).x1 - bounds(poly).x0) * 0.5 * t
      return `${i ? 'L' : 'M'}${pt([top[0] + (foot[0] - top[0]) * t + k * w + (noise(seed + j * 9 + i) - 0.5) * 2, top[1] + 8 + (foot[1] - top[1] - 10) * t])}`
    }).join('')).join(''),
    logs: [0.45, 0.75].map((t, j) => {
      const [x, y] = [top[0] + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t]
      const len = 8 + j * 6
      return limb([[x - len, y + 3], [x - len / 3, y + 1], [x + len / 3, y - 1], [x + len, y - 3 + j * 2]], 1, 0.6)
    }).join(''),
  }
}
const SCREES = [scree(LB_SCREE, [322, 196], [298, 284], 31), scree(RB_SCREE, [1018, 170], [996, 256], 37)]

/*
 * Redes contra a queda de pedras sobre as bocas dos túneis, como nos cortes de rocha das ferrovias japonesas: a malha
 * em losango de arame cinza, presa por chumbadores, com o cabo de cima esticado e as pedras retidas no pé.
 */
const NETS = [
  rough([[34, 246], [50, 216], [96, 204], [150, 208], [190, 228], [198, 244], [120, 234], [34, 246]], 2, 35),
  rough([[1196, 250], [1202, 226], [1228, 206], [1262, 198], [1288, 196], [1288, 238], [1240, 236], [1196, 250]], 2, 39),
]
const NET_MESH = NETS.map((poly) => {
  const { x0, x1, y0, y1 } = bounds(poly)
  const span = y1 - y0
  const lines = Array.from({ length: Math.ceil((x1 - x0 + span) / 4) + 1 }, (_, i) => x0 - span + i * 4)
  return lines.map((x) => `M${num(x)} ${num(y0)}l${num(span)} ${num(span)}M${num(x + span)} ${num(y0)}l${num(-span)} ${num(span)}`).join('')
})
const NET_ANCHORS = NETS.map((poly) => poly.filter((_, i) => i % 5 === 0).map(dot).join(''))
const NET_CABLE = NETS.map((poly) => lineD(poly.slice(0, Math.floor(poly.length * 0.55))))

/*
 * Marcas de perfuração no corte de rocha das bocas: meias-canas de pé, em fileiras, onde a pólvora abriu a pedra na
 * construção da linha (1899).
 */
const DRILL = [[40, 252, 66], [150, 230, 40], [1204, 258, 40], [1272, 210, 40]].map(([x, y, h], k) =>
  Array.from({ length: 6 }, (_, j) => `M${num(x + j * 4 + noise(k * 9 + j) * 2)} ${num(y + noise(k * 5 + j) * 4)}l${num(-h * 0.06)} ${num(h * (0.5 + noise(k * 3 + j) * 0.4))}`).join('')).join('')

/*
 * Muro de arrimo atrás da plataforma: pedras de cantaria (kenchi-ishi) assentadas em diagonal, em losango, como nos
 * muros das ferrovias de Quioto; a capa de concreto no alto, os drenos de barro com o escorrido embaixo e o musgo nas
 * juntas.
 */
const WALL_STONES = (() => {
  const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [RIGHT_WALL[0], RIGHT_WALL[1], RIGHT_WALL[2], RIGHT_WALL[3]]
  const out: { d: string; lit: string; dark: string; tone: number }[] = []
  const s = 7
  for (let y = Math.min(by, cy) - s, row = 0; y < Math.max(ay, dy) + s; y += s / 2, row++) {
    for (let x = Math.min(ax, bx) - s + ((row % 2) * s) / 2; x < Math.max(cx, dx) + s; x += s) {
      const c: Pt = [x + (noise(x + y * 3) - 0.5) * 0.6, y]
      if (!inside(RIGHT_WALL, c)) continue
      const h = s / 2 - 0.5
      const q: Pt[] = [[c[0], c[1] - h], [c[0] + h, c[1]], [c[0], c[1] + h], [c[0] - h, c[1]]]
      out.push({ d: polyD(q), lit: lineD([q[3], q[0], q[1]]), dark: lineD([q[1], q[2], q[3]]), tone: noise(x * 1.7 + y * 2.3) })
    }
  }
  return out
})()
const WALL = {
  d: polyD(RIGHT_WALL),
  stones: [0, 1, 2].map((k) => WALL_STONES.filter((st) => Math.floor(st.tone * 3) === k).map((st) => st.d).join('')),
  lit: WALL_STONES.map((st) => st.lit).join(''),
  dark: WALL_STONES.map((st) => st.dark).join(''),
  coping: `M1035 268L1198 262L1198 265.5L1035 271.5Z`,
  drains: Array.from({ length: 6 }, (_, k) => oval([1056 + k * 26, 288 - k * 0.2], 1.6, 1.3)).join(''),
  drainStains: Array.from({ length: 6 }, (_, k) => `M${1056 + k * 26} 289.5q0.6 5 -0.2 ${num(9 + noise(k + 3) * 4)}`).join(''),
  moss: Array.from({ length: 40 }, (_, k) => dot([1040 + noise(k * 2.1 + 40) * 154, 272 + noise(k * 3.3 + 41) ** 0.6 * 28])).join(''),
  snow: `M1034 268.5L1198 262.5Q1150 260 1100 262Q1060 263 1034 268.5Z`,
}

/*
 * Faixa da cheia: a pedra que o rio cobre nas enchentes de verão e lava, clara e sem mato, com a linha molhada e escura
 * rente à água, as marcas de nível e as panelas (potholes) que a correnteza cava.
 */
const floodBand = (x0: number, x1: number) => {
  const top = samples(Math.max(2, Math.round((x1 - x0) / 6))).map((u, i): Pt => {
    const x = x0 + (x1 - x0) * u
    return [x, riverY(x) - floodH(x) + (smooth(x / 14, 90) - 0.5) * floodH(x) * 0.5 + (i % 2) * 0.4]
  })
  return `M${top.map(pt).join('L')}L${waterline(x1, x0).map(pt).join('L')}Z`
}
const FLOOD_LINES = [0.3, 0.55, 0.78].map((k, j) => samples(160).map((u, i) => {
  const x = -10 + u * 1300
  return `${i && smooth(x / 30, 92 + j) > 0.35 ? 'L' : 'M'}${num(x)} ${num(riverY(x) - floodH(x) * k - 0.5)}`
}).join(''))
const WET_LINE = samples(160).map((u, i) => {
  const x = -10 + u * 1300
  return `${i ? 'L' : 'M'}${num(x)} ${num(riverY(x) - 1.4 - noise(i * 1.7) * 0.8)}`
}).join('')
const POTHOLES = Array.from({ length: 34 }, (_, i) => {
  const x = -10 + noise(i * 3.1 + 93) * 1300
  const h = floodH(x)
  return oval([x, riverY(x) - h * (0.3 + noise(i * 2.3 + 94) * 0.5)], h * 0.14 + 0.6, h * 0.07 + 0.4)
}).join('')

/*
 * Pedras soltas na beira, acima da linha d'água, nas duas margens de perto: matacões arredondados de chert e granito,
 * claros, a face de cima clara, a de baixo molhada; cascalho miúdo entre eles.
 */
const BOULDER_SPECS = [
  ...Array.from({ length: 16 }, (_, i): [number, number] => [-6 + i * 8 + noise(i * 1.9 + 300) * 6, 5 + noise(i * 2.3 + 301) * 9]),
  ...Array.from({ length: 22 }, (_, i): [number, number] => [1040 + i * 11.5 + noise(i * 1.9 + 302) * 6, 4 + noise(i * 2.3 + 303) * 8]),
  ...Array.from({ length: 10 }, (_, i): [number, number] => [130 + i * 10 + noise(i * 1.9 + 304) * 6, 3 + noise(i * 2.3 + 305) * 5]),
]
const BOULDERS = BOULDER_SPECS.map(([x, r], i) => {
  const y = riverY(x) - r * 0.62 - 0.6
  return {
    body: blob([x, y], r, r * 0.6, i * 7 + 310, 0.3),
    lit: blob([x + r * 0.15, y - r * 0.25], r * 0.6, r * 0.28, i * 7 + 311, 0.35),
    wet: `M${num(x - r * 0.9)} ${num(y + r * 0.3)}Q${num(x)} ${num(y + r * 0.75)} ${num(x + r * 0.9)} ${num(y + r * 0.3)}`,
    snow: blob([x + r * 0.05, y - r * 0.42], r * 0.72, r * 0.22, i * 7 + 312, 0.3),
  }
})
const GRAVEL = Array.from({ length: 260 }, (_, i) => {
  const x = noise(i * 2.7 + 320) < 0.5 ? -10 + noise(i * 1.3 + 321) * 140 : 1036 + noise(i * 1.3 + 322) * 254
  return dot([x, riverY(x) - 1.5 - noise(i * 3.1 + 323) ** 1.5 * floodH(x) * 1.1])
}).join('')

/*
 * Margem baixa no canto de baixo à esquerda, ao pé do penhasco: cascalho e terra de aluvião, capim e as touceiras que
 * a cheia deixa, raízes expostas e madeira que o rio trouxe.
 */
const BANK_D = polyD(BANK_L)
const BANK_GRASS = Array.from({ length: 90 }, (_, i) => {
  const x = -8 + noise(i * 2.3 + 330) * 118
  const y = Math.min(riverY(x) - floodH(x) - 1, 466 + (x / 116) * 20 + noise(i * 3.7 + 331) * 30)
  const lean = (noise(i + 332) - 0.5) * 8
  return `M${num(x)} ${num(y)}q${num(lean * 0.4)} -4 ${num(lean)} ${num(-6 - noise(i * 5 + 333) * 5)}`
}).join('')
const DRIFT = [[24, 548, 30, -8], [70, 520, 22, 6]].map(([x, y, len, rot]) => limb([[x - len / 2, y], [x - len / 6, y - 1 + rot * 0.05], [x + len / 6, y - 2], [x + len / 2, y - 1 + rot * 0.1]], 1.6, 1.1)).join('')

/*
 * Folhosas de perto, uma a uma: o tronco se divide em dois ou três a cada nível, abrindo em leque; nas pontas ficam os
 * raminhos (o que se vê no inverno) e as bolotas da copa. São os bordos que fazem o "túnel de bordos" da linha (na beira
 * de cima das bocas dos túneis e sobre o muro da estação), os que pegam nas fendas do penhasco e as yamazakura.
 */
type Kind = 'maple' | 'cherry' | 'kashi'
const HABIT: Record<Kind, { spread: number; stem: number; depth: number; r: number; flat: number; fill: number }> = {
  maple: { spread: 78, stem: 0.24, depth: 4, r: 0.13, flat: 0.62, fill: 2 },
  cherry: { spread: 84, stem: 0.26, depth: 4, r: 0.12, flat: 0.62, fill: 2 },
  kashi: { spread: 58, stem: 0.22, depth: 4, r: 0.15, flat: 0.82, fill: 3 },
}
type Growth = { wood: string[]; twigs: string[]; tips: { at: Pt; d: number }[]; fill: number }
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
/*
 * Espécie, x e y do pé, altura, inclinação (graus; os das fendas pendem para fora, para a luz) e variante de cor (nos
 * bordos: carmim, escarlate, laranja).
 */
const TREE_SPECS: [Kind, number, number, number, number, number][] = [
  ['cherry', 66, 168, 56, 4, 0], ['cherry', 322, 254, 54, -6, 0], ['cherry', 972, 232, 52, 6, 0], ['kashi', 1250, 150, 58, -4, 0],
  ['maple', 26, 232, 64, 10, 0], ['maple', 164, 210, 50, -4, 2], ['maple', 204, 236, 54, 14, 1],
  ['maple', 1214, 214, 56, -10, 0], ['maple', 1058, 268, 70, 8, 1], ['maple', 1104, 266, 84, -2, 0], ['maple', 1160, 266, 72, 6, 2],
  ['maple', 60, 380, 44, 24, 1], ['maple', 214, 432, 40, 28, 0], ['maple', 1074, 430, 44, -26, 2], ['maple', 1240, 398, 42, -22, 1],
  ['kashi', 132, 466, 38, 10, 0],
]
const TREES = TREE_SPECS.map(([kind, x, y, h, lean, tone], i) => {
  const { spread, stem, depth, r, flat, fill } = HABIT[kind]
  const seed = i * 53 + 1700
  const out: Growth = { wood: [], twigs: [], tips: [], fill }
  const fork: Pt = add([x, y], polar(h * stem, -90 + lean))
  const trunk: Pt[] = [[x, y], add([x, y], polar(h * stem * 0.4, -90 + lean * 0.4)), add([x, y], polar(h * stem * 0.7, -90 + lean * 0.8)), fork]
  grow(out, fork, -90 + lean * 1.2 + (noise(seed + 1) - 0.5) * 12, h * (1 - stem) * 0.34, h * 0.026, depth, spread, seed)
  const lumps = out.tips.map(({ at: p, d }, k) => {
    const rx = h * r * (0.75 + noise(seed + k * 3) * 0.5) * (1 + d * 0.22)
    return { at: p, rx, ry: rx * flat, n: seed * 7 + k }
  })
  const low = (ly: number) => ly > fork[1] - h * 0.25
  return {
    kind,
    tone,
    trunk: limb(trunk, h * 0.04, h * 0.026),
    wood: out.wood.join(''),
    twigs: out.twigs.join(''),
    sheen: curve(trunk.map(([px, py]): Pt => [px + h * 0.012, py])),
    bark: kind === 'cherry'
      ? samples(9).slice(1).map((t) => {
        const [px, py] = at(trunk, t * 0.95)
        return `M${num(px - h * 0.03)} ${num(py)}h${num(h * 0.045)}`
      }).join('')
      : [-0.5, 0, 0.5].map((k) => curve(trunk.map(([px, py], j): Pt => [px + k * h * 0.022 * (1 - j * 0.12), py - (j === 0 ? 2 : 0)]))).join(''),
    back: lumps.filter((_, k) => k % 2 === 0).map(({ at: [lx, ly], rx, ry, n }) => blob([lx - rx * 0.5, ly - ry * 0.4], rx * 0.72, ry * 0.66, n + 11, 0.4)).join(''),
    shadow: lumps.map(({ at: [lx, ly], rx, ry, n }) => blob([lx - rx * 0.08, ly + ry * 0.35], rx * 1.05, ry, n, 0.35)).join(''),
    body: lumps.map(({ at: p, rx, ry, n }) => blob(p, rx * 0.95, ry * 0.92, n + 1, 0.4)).join(''),
    lower: lumps.filter(({ at: [, ly] }) => low(ly)).map(({ at: p, rx, ry, n }) => blob(p, rx * 0.9, ry * 0.86, n + 1, 0.4)).join(''),
    light: lumps.map(({ at: [lx, ly], rx, ry, n }) => blob([lx + rx * 0.12, ly - ry * 0.34], rx * 0.68, ry * 0.58, n + 2, 0.45)).join(''),
    glint: lumps.map(({ at: [lx, ly], rx, ry }) => oval([lx + rx * 0.22, ly - ry * 0.6], rx * 0.3, ry * 0.2)).join(''),
    hollows: lumps.filter((_, k) => k % 3 === 1).map(({ at: [lx, ly], rx, ry, n }) => blob([lx - rx * 0.5, ly + ry * 0.45], rx * 0.3, ry * 0.22, n + 6, 0.5)).join(''),
    speck: lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 6 }, (_, j) => dot([lx + (noise(n + j * 3.3) - 0.5) * rx * 1.5, ly + (noise(n + j * 5.1) - 0.6) * ry * 1.4])).join('')).join(''),
    speckDark: lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 4 }, (_, j) => dot([lx + (noise(n + j * 4.1 + 40) - 0.5) * rx * 1.5, ly + (noise(n + j * 2.7 + 40) - 0.3) * ry * 1.2])).join('')).join(''),
    stars: kind === 'maple' ? lumps.flatMap(({ at: [lx, ly], rx, n }) => [0, 1, 2, 3].map((j) => star(add([lx, ly], polar(rx * 0.95, noise(n + j * 6.1) * 360)), 0.9 + h * 0.008, noise(n + j) * 72))).join('') : '',
    bloom: kind === 'cherry' ? lumps.map(({ at: [lx, ly], rx, ry, n }) => Array.from({ length: 12 }, (_, j) => dot([lx + (noise(n + j * 2.9) - 0.5) * rx * 1.8, ly + (noise(n + j * 4.7) - 0.55) * ry * 1.7])).join('')).join('') : '',
    snow: lumps.map(({ at: [lx, ly], rx, ry, n }) => oval([lx, ly - ry * 0.74], rx * (0.5 + noise(n + 4) * 0.25), ry * 0.26)).join(''),
    // Luz do céu na borda de cima das bolotas do alto, e as bordas: a da direita acesa, a de baixo escura.
    rim: lumps.filter(({ at: [, ly] }) => ly < y - h * 0.6).map(({ at: [lx, ly], rx, ry }) =>
      `M${num(lx + rx * 0.78)} ${num(ly - ry * 0.4)}Q${num(lx + rx * 0.3)} ${num(ly - ry * 1.08)} ${num(lx - rx * 0.42)} ${num(ly - ry * 0.82)}`).join(''),
    edgeLit: lumps.map(({ at: [lx, ly], rx, ry }) => `M${num(lx + rx * 0.92)} ${num(ly + ry * 0.15)}Q${num(lx + rx * 0.88)} ${num(ly - ry * 0.7)} ${num(lx + rx * 0.1)} ${num(ly - ry * 0.9)}`).join(''),
    edgeDark: lumps.map(({ at: [lx, ly], rx, ry }) => `M${num(lx + rx * 0.7)} ${num(ly + ry * 0.55)}Q${num(lx - rx * 0.1)} ${num(ly + ry * 1.02)} ${num(lx - rx * 0.9)} ${num(ly + ry * 0.3)}`).join(''),
    trunkShade: limb([at(trunk, 0.6), at(trunk, 0.75), at(trunk, 0.88), fork], h * 0.034, h * 0.027),
  }
})
const TREE_COLOR: Record<Kind, string[][]> = {
  maple: [PALETTE.maple, ['#A6CC56', '#4E8C36', '#E2481C', '#6A5048'], ['#B8D262', '#548E3A', '#EE9A2A', '#6A5048']],
  cherry: [['#F2CCD6', '#487832', '#C86838', '#6A5650']],
  kashi: [['#56763C', '#36602E', '#3E5C34', '#3A5436']],
}
// Bolotas de baixo do bordo: verde-amarelado na primavera, laranja-ouro no outono, quando o alto já ficou carmim.
const MAPLE_LOWER = ['#D4E888', '#4A8030', '#F0A830', '#6A5048']
const CROWN_SHOWN: Record<Kind, number[]> = { maple: [0.92, 1, 1, 0], cherry: [0.9, 1, 0.75, 0], kashi: [1, 1, 1, 1] }

/*
 * Pinheiro-vermelho (akamatsu): tronco alto e sinuoso, cinza embaixo e vermelho-alaranjado em cima, e a copa em poucas
 * almofadas irregulares só no alto, como um guarda-sol. Os da cumeada recortam o céu; os do penhasco, presos numa fenda,
 * pendem para fora, para a luz do rio (lean de -1 a 1).
 */
const redPine = ([x, y]: Pt, h: number, lean: number, seed: number) => {
  const trunk: Pt[] = [
    [x, y],
    [x + lean * h * 0.2 + (noise(seed) - 0.5) * h * 0.14, y - h * 0.4],
    [x + lean * h * 0.45 - (noise(seed + 1) - 0.5) * h * 0.16, y - h * 0.72],
    [x + lean * h * 0.55, y - h * 0.9],
  ]
  const flip = seed % 2 ? 1 : -1
  const pads = Array.from({ length: 7 }, (_, k): Pad => {
    const t = Math.min(1, 0.58 + (k * 0.42 * 1.015) / 6)
    const from = at(trunk, t)
    const side = k === 6 ? 0 : (k % 2 ? 1 : -1) * flip * (0.6 + noise(seed + k * 5) * 0.5)
    const reach = h * (0.12 + noise(seed + k * 3) * 0.12) * (1.2 - (t - 0.62) * 1.4)
    const rx = h * (0.07 + noise(seed + k * 7) * 0.05)
    return { from, at: [from[0] + side * reach, from[1] - h * 0.015 - noise(seed + k) * h * 0.035], rx, ry: rx * 0.52, seed: seed * 13 + k }
  })
  return {
    trunk: limb(trunk, h * 0.026, h * 0.012),
    sheen: `M${pt([trunk[0][0] + h * 0.007, trunk[0][1]])}C${trunk.slice(1).map(([px, py]) => pt([px + h * 0.007, py])).join(' ')}`,
    branches: pads.slice(0, -1).map(({ from, at: end }) => {
      const mid: Pt = [(from[0] + end[0]) / 2, Math.min(from[1], end[1]) - h * 0.03]
      return limb([from, mid, mid, end], h * 0.01, h * 0.004)
    }).join(''),
    shadow: pads.map((q) => pad([q.at[0], q.at[1] + q.ry * 0.4], q.rx * 1.04, q.ry, q.seed)).join(''),
    body: pads.map((q) => pad(q.at, q.rx, q.ry, q.seed)).join(''),
    light: pads.map((q) => pad([q.at[0] + q.rx * 0.08, q.at[1] - q.ry * 0.45], q.rx * 0.66, q.ry * 0.55, q.seed + 3)).join(''),
    rim: pads.map(({ at: [px, py], rx, ry }) => `M${num(px + rx * 0.85)} ${num(py - ry * 0.2)}Q${num(px + rx * 0.2)} ${num(py - ry * 1.25)} ${num(px - rx * 0.7)} ${num(py - ry * 0.55)}`).join(''),
    needles: pads.map(({ at: [px, py], rx, ry, seed: n }) => Array.from({ length: 6 }, (_, k) => {
      const u = (k / 5 - 0.5) * 1.6
      return `M${num(px + u * rx * 0.8)} ${num(py - ry * (1.1 - u * u * 0.4))}l${num(u * 2 + 0.6)} ${num(-1.6 - noise(n + k) * 1.4)}`
    }).join('')).join(''),
    snow: pads.map((q) => pad([q.at[0], q.at[1] - q.ry * 1.0], q.rx * 0.9, q.ry * 0.44, q.seed + 5)).join(''),
  }
}
// Pinheiros da cumeada (o pé um pouco atrás da linha, escondido) e os do penhasco, que pendem sobre o rio.
const PINES = ([
  [[142, along(LB_SKY, 142) + 10], 74, 0.12], [[258, along(LB_SKY, 258) + 9], 58, -0.1], [[1160, along(RB_SKY, 1160) + 10], 80, -0.08],
  [[1046, along(RB_SKY, 1046) + 9], 56, 0.14], [[94, along(LF_TOP, 94) + 9], 54, 0.1], [[1226, along(RF_TOP, 1226) + 9], 60, -0.06],
  [[244, 356], 42, 0.55], [[1020, 384], 38, -0.6], [[380, 424], 30, 0.4],
] as [Pt, number, number][]).map(([base, h, lean], i) => redPine(base, h, lean, i * 29 + 11))

/*
 * Bambuzal (madake) no pé da encosta da direita, rente à água: colmos finos e retos, um pouco arqueados, com os nós; no
 * alto as folhas em leque caído, amareladas na primavera (o "outono do bambu"), e a neve que verga as pontas no inverno.
 */
const CULMS = Array.from({ length: 34 }, (_, i) => {
  const x = 918 + i * 2.9 + (noise(i * 3.3 + 900) - 0.5) * 3
  const base = riverY(x) - floodH(x) - 1 - noise(i + 905) * 3
  const h = 46 + noise(i * 2.1 + 901) * 36 + (x - 918) * 0.15
  const bow = (noise(i + 902) - 0.6) * 12
  return { c: [[x, base], [x + bow * 0.1, base - h * 0.4], [x + bow * 0.5, base - h * 0.75], [x + bow, base - h]] as Pt[], r: 0.6 + noise(i + 903) * 0.5, n: i * 37 + 904 }
})
const BAMBOO_SPRAYS = CULMS.flatMap(({ c, n }) => [0.55, 0.7, 0.85, 1].map((t, k) => {
  const from = at(c, t)
  const side = (k + n) % 2 ? 1 : -1
  return { from, end: add(from, [side * (4 + noise(n + k) * 5), 1 + noise(n + k * 3) * 3]), side, n: n * 11 + k }
}))
const BAMBOO_LEAVES = BAMBOO_SPRAYS.flatMap(({ from, end, side, n }) => Array.from({ length: 5 }, (_, j) => {
  const a = add(from, [(end[0] - from[0]) * (0.3 + j * 0.16), (end[1] - from[1]) * (0.3 + j * 0.16)])
  return { d: leaf(a, add(a, polar(3.6 + noise(n + j) * 2.4, 90 - side * (20 + noise(n + j * 3) * 50))), 0.7), front: noise(n + j * 7) < 0.45 }
}))
const BAMBOO = {
  culms: CULMS.map(({ c, r }) => limb(c, r, r * 0.5)).join(''),
  sheen: CULMS.map(({ c, r }) => curve(c.map(([x, y]): Pt => [x + r * 0.35, y]))).join(''),
  nodes: CULMS.flatMap(({ c, r }) => samples(9).slice(1, 9).map((t) => {
    const [x, y] = at(c, t)
    return `M${num(x - r * 1.2)} ${num(y)}h${num(r * 2.4)}`
  })).join(''),
  twigs: BAMBOO_SPRAYS.map(({ from, end }) => `M${pt(from)}Q${pt([(from[0] + end[0]) / 2, from[1]])} ${pt(end)}`).join(''),
  back: BAMBOO_LEAVES.filter((l) => !l.front).map((l) => l.d).join(''),
  front: BAMBOO_LEAVES.filter((l) => l.front).map((l) => l.d).join(''),
  // Massa de folhas de trás, que fecha o bambuzal entre os colmos.
  mass: CULMS.filter((_, i) => i % 3 === 0).map(({ c, n }) => blob(at(c, 0.85), 7 + noise(n) * 4, 9 + noise(n + 1) * 5, n, 0.4)).join(''),
  snow: BAMBOO_SPRAYS.filter((_, k) => k % 2 === 0).map(({ from, end, n }) => blob([(from[0] + end[0]) / 2, Math.min(from[1], end[1])], 2.6 + noise(n) * 1.6, 0.9, n, 0.4)).join(''),
}
const BAMBOO_CULM = ['#8AA454', '#6E9040', '#7E9444', '#72884E']
const BAMBOO_LEAF = ['#BEBA62', '#5A8C3A', '#6A8E3E', '#5A7C46']

/*
 * Glicínias silvestres (yama-fuji) que sobem nas árvores da beira do penhasco e pendem sobre o rio: os cipós torcidos,
 * as folhas compostas e, no começo de maio, os cachos roxo-claros pendentes, mais claros na ponta. No outono as folhas
 * amarelam; no inverno ficam só os cipós.
 */
const FUJI_AT: [number, number, number][] = [[232, 330, 5], [248, 372, 4], [226, 424, 4], [1020, 346, 5], [1026, 404, 4], [394, 404, 3], [902, 426, 3], [30, 258, 4], [1196, 246, 3]]
const FUJI = FUJI_AT.map(([x, y, k], i) => {
  // Os cipós saem espalhados do galho hospedeiro e pendem em cortina, cada um balançando um pouco para um lado.
  const vines = Array.from({ length: k }, (_, j): Pt[] => {
    const [sx, sy]: Pt = [x + (j - (k - 1) / 2) * 5 + (noise(i * 30 + j) - 0.5) * 3, y + noise(i * 31 + j) * 3]
    const len = 12 + noise(i * 30 + j * 3) * 14
    const sway = (noise(i * 32 + j) - 0.5) * 9
    return [[sx, sy], [sx - sway * 0.5, sy + len * 0.3], [sx + sway, sy + len * 0.65], [sx + sway * 0.4, sy + len]]
  })
  // Folha composta: a ráquis pende do cipó e os folíolos saem aos pares, menores para a ponta.
  const pinnate = (c: Pt[], t: number, side: number, seed: number) => {
    const base = at(c, t)
    const tip = add(base, polar(5 + noise(seed) * 2, 90 - side * (40 + noise(seed + 1) * 25)))
    return [0.25, 0.5, 0.75, 1].map((u, n) => {
      const p: Pt = [base[0] + (tip[0] - base[0]) * u, base[1] + (tip[1] - base[1]) * u]
      const len = 2.2 - n * 0.35
      return n === 3 ? leaf(p, add(p, polar(len, 90 - side * 20)), 0.9) : leaf(p, add(p, polar(len, 90 - side * 80)), 0.8) + leaf(p, add(p, polar(len, 90 + side * 10)), 0.8)
    }).join('')
  }
  return {
    vines: vines.map(curve).join(''),
    leaves: vines.flatMap((c, j) => samples(5).slice(1).map((t, n) => pinnate(c, t * 0.9, n % 2 ? 1 : -1, i * 40 + j * 5 + n))).join(''),
    // Cacho pendente: flores em espiral, largas em cima e cada vez menores para a ponta, com uma curva leve.
    racemes: vines.flatMap((c, j) => {
      const [tx, ty] = at(c, 0.92)
      const len = 8 + noise(i * 50 + j) * 8
      return samples(9).map((u, n) => oval([tx + Math.sin(n * 2.1) * 1.1 * (1 - u) + u * u * 1.2, ty + len * u], 1.3 * (1 - u * 0.7), 0.9 * (1 - u * 0.5)))
    }).join(''),
    // Os botões da ponta do cacho, ainda fechados, ficam mais claros.
    tips: vines.map((c, j) => {
      const [tx, ty] = at(c, 0.92)
      return dot([tx + 0.2, ty + 6 + noise(i * 50 + j) * 7])
    }).join(''),
    florets: vines.flatMap((c, j) => {
      const [tx, ty] = at(c, 0.92)
      const len = 8 + noise(i * 50 + j) * 8
      return [0.2, 0.4, 0.6].map((u) => dot([tx + (noise(i * 60 + j + u * 10) - 0.5) * 2.4 * (1 - u), ty + len * u]))
    }).join(''),
  }
})
const FUJI_LEAF = ['#9ABE5C', '#4E7E36', '#C8B048', '#000000']

/*
 * Kuzu: a trepadeira que cobre a orla da mata junto ao rio como um lençol, moldando as copas por baixo em montes
 * arredondados e pendendo em cortinas; folhas de três folíolos grandes, a face clara virada para o sol do verão. No
 * outono amarelam e no inverno sobra o emaranhado pardo dos cipós secos.
 */
const KUZU_AT: [number, number, number, number][] = [[352, 412, 40, 30], [884, 396, 44, 34], [1176, 432, 34, 26], [150, 398, 26, 22]]
const KUZU = KUZU_AT.map(([x, y, w, h], i) => {
  const top = samples(16).map((t): Pt => [x - w / 2 + w * t, y - h * Math.sin(t * Math.PI) ** 0.6 * (0.75 + smooth(t * 4, i * 7 + 1) * 0.4)])
  // A barra pende em línguas onde o lençol escorre pelas copas de baixo.
  const hem = samples(16).map((t, k): Pt => [x + w / 2 - w * t, y + smooth(t * 5, i * 7 + 2) * 4 + (k % 4 === 2 ? 3 + noise(i * 9 + k) * 6 : 0)])
  const mounds = top.filter((_, k) => k % 3 === 1).map(([mx, my], k) => blob([mx, my + 5], 5 + noise(i * 20 + k) * 3, 4, i * 20 + k, 0.4))
  const leaves = Array.from({ length: 70 }, (_, k): Pt => {
    const tx = x - w / 2 + w * noise(i * 70 + k)
    const ty = along(top, tx)
    return [tx, ty + 1 + noise(i * 70 + k * 3) * (y - ty + 2)]
  })
  const trefoil = ([lx, ly]: Pt, r: number, k: number) => {
    const a = noise(i * 90 + k) * 40 - 20
    return [a - 60, a, a + 60].map((d) => leaf([lx, ly], add([lx, ly], polar(r, d - 90)), r * 0.7)).join('')
  }
  return {
    d: polyD([...top, ...hem]),
    mounds: mounds.join(''),
    leaves: leaves.map((p, k) => trefoil(p, 1.7 + noise(i * 80 + k) * 0.9, k)).join(''),
    lit: leaves.filter((_, k) => noise(i * 60 + k) > 0.55).map(([lx, ly]) => oval([lx + 0.5, ly - 0.9], 1, 0.5)).join(''),
    curtains: [0.2, 0.45, 0.7, 0.9].map((t, k) => {
      const cx = x - w / 2 + w * t
      const cy = along(hem.slice().reverse(), cx)
      const len = 6 + noise(i * 40 + k) * 10
      return curve([[cx, cy - 2], [cx - 1, cy + len * 0.4], [cx + 1.5, cy + len * 0.7], [cx + 0.5, cy + len]])
    }).join(''),
    tangle: Array.from({ length: 14 }, (_, k) => {
      const tx = x - w / 2 + w * noise(i * 50 + k)
      const ty = along(top, tx)
      const len = 6 + noise(i * 50 + k * 2) * 10
      const dir = (noise(i * 50 + k * 3) - 0.5) * 120 + 90
      return curve([[tx, ty + 2], add([tx, ty + 2], polar(len * 0.4, dir - 30)), add([tx, ty + 2], polar(len * 0.7, dir + 25)), add([tx, ty + 2], polar(len, dir))])
    }).join(''),
  }
})
const KUZU_COLOR = ['#7EAE4C', '#4E7C34', '#B0A048', '#6E5E4A']
const KUZU_LIGHT = ['#B4D878', '#8EBA58', '#DCC870', '#8E7E66']

/*
 * Yamabuki (kerria) na beira: moitas de varas finas e verdes que se arqueiam até quase tocar o chão, cobertas de flores
 * amarelo-ouro na primavera; no outono as folhas amarelam, no inverno as varas nuas continuam verdes.
 */
const YAMABUKI = ([[18, 474], [62, 478], [96, 496], [948, 462], [1000, 470]] as Pt[]).map(([x, y], i) => {
  const canes = Array.from({ length: 9 }, (_, k): Pt[] => {
    const side = k % 2 ? 1 : -1
    const h = 10 + noise(i * 30 + k) * 8
    const reach = side * (5 + noise(i * 30 + k * 3) * 10)
    return [[x + side * k * 0.4, y], [x + reach * 0.2, y - h * 1.2], [x + reach * 0.8, y - h * 1.1], [x + reach * 1.15, y - h * 0.35]]
  })
  const along2 = (count: number, seed: number, t0: number) =>
    canes.flatMap((c, k) => Array.from({ length: count }, (_, j) => dot(at(c, t0 + (1 - t0) * noise(seed + k * 11 + j))))).join('')
  return { canes: canes.map(curve).join(''), leaves: along2(5, i * 70, 0.3), flowers: along2(4, i * 70 + 5, 0.4), snow: along2(1, i * 70 + 9, 0.35) }
})
const YAMABUKI_CANE = ['#6A9A3A', '#4E7E30', '#7A8A3A', '#5E8A3A']
const YAMABUKI_LEAF = ['#8ABE50', '#4E8A36', '#D8B840', '#5E8A3A']

// Cascata da encosta de trás: o fio d'água de patamar em patamar, a espuma onde bate e o poço ao pé.
const FALL_D = lineD(FALL)
// A queda engrossa ao descer, à medida que o fio d'água se espalha pela rocha.
const FALL_RIBBON = polyD([...FALL.map(([x, y], i): Pt => [x - 0.8 - i * 0.35, y]), ...FALL.map(([x, y], i): Pt => [x + 0.8 + i * 0.35, y]).reverse()])
const FALL_STREAKS = [-1, 1].map((k) => lineD(FALL.slice(2).map(([x, y], i): Pt => [x + k * (0.6 + i * 0.25), y]))).join('')
// Espuma só onde a água bate num degrau da rocha e no poço do pé.
const FALL_SPLASH = [FALL[3], FALL[5], FALL[7]].map(([x, y], i) => blob([x, y], 2 + i * 1.4, 0.9 + i * 0.5, i + 950, 0.5)).join('')
const FALL_MIST = blob([306, 470], 13, 5, 957, 0.4)
const FALL_GLINT = FALL.slice(0, -1).map(([x, y], i) => `M${num(x + 0.6)} ${num(y + 2)}l${num((FALL[i + 1][0] - x) * 0.6)} ${num((FALL[i + 1][1] - y) * 0.6)}`).join('')

/*
 * Garça-real (aosagi) de pé numa pedra da margem esquerda, de olho no rio, e a kamoshika (o antílope-serrano) parada
 * num patamar do penhasco sob a estação, como se vê na garganta. Paradas como tudo aqui: os pés na origem.
 */
const HERON = {
  body: 'M-5 -7C-3 -10 3 -10 5 -6C6 -4 5 -3 3 -3L-3 -4C-5 -4.5 -6 -6 -5 -7Z',
  wing: 'M-3 -8C0 -9.6 4 -8.6 5 -6C3 -5 0 -5 -3 -6Z',
  neck: 'M4 -7.5C6.4 -9.5 3.2 -11 4.4 -13.2',
  head: oval([4.8, -13.6], 1.3, 1),
  beak: 'M5.8 -13.9L9 -13.2L5.8 -13.3Z',
  plume: 'M4.2 -14.2L1.2 -14.9',
  legs: 'M0 -3.4L-0.6 0M1.6 -3.4L1.8 0',
}
const SEROW = {
  body: 'M-6 -9C-6 -11.5 -2 -12 2 -11.5C5 -11 6.5 -10 6.5 -8C6.5 -6.5 5 -6 4 -6.2L-4.5 -6.2C-6 -6.5 -6.5 -7.5 -6 -9Z',
  mane: 'M4.5 -11.2C6 -12.4 7 -13 8 -13L8.6 -11.6C7.6 -11 6.6 -10.4 6 -9.4Z',
  head: 'M7.6 -13.6C8.6 -14.2 10.4 -13.8 11 -12.6C11.2 -12 10.8 -11.6 10.2 -11.6L8.4 -11.4C7.8 -11.8 7.4 -12.8 7.6 -13.6Z',
  horns: 'M8.4 -14L8.2 -15.6M9 -14.1L9 -15.7',
  legs: 'M-4.6 -6.4L-4.8 0M-2.8 -6.3L-2.4 0M3 -6.3L3.2 0M4.6 -6.3L5 0',
}
const HERON_AT: Pt = [168, riverY(168) - 5]
const SEROW_AT: Pt = [1150, 376]

/*
 * Sugi e hinoki altos dos planos da frente, nos cantos de cima: o verde-escuro que emoldura a garganta e dá a medida
 * dela. x, pé, altura, largura e espécie (0 sugi, flecha estreita e aguda; 1 hinoki, mais largo, de ponta romba).
 */
const CONIFER_SPECS: [number, number, number, number, number][] = [
  [-2, 214, 186, 38, 0], [30, 204, 150, 30, 1], [60, 198, 118, 26, 0],
  [1290, 196, 196, 40, 0], [1258, 192, 164, 34, 0], [1226, 186, 130, 30, 1], [1192, 176, 104, 26, 0],
]
// Patamares de um conifer() (com o mesmo ruído): altura de cada um e até onde vai para cada lado.
const tiersOf = ([x, y]: Pt, h: number, w: number, seed: number, steps: number) => Array.from({ length: steps }, (_, i) => {
  const t = (i + 1) / steps
  return { y: y - h + h * t, l: x - (w / 2) * t * (0.85 + noise(seed + i * 3 - 1) * 0.3), r: x + (w / 2) * t * (0.85 + noise(seed + i * 3 + 1) * 0.3) }
})
const CONIFERS = CONIFER_SPECS.map(([x, y, h, w, kind], i) => {
  const seed = i * 41 + 300
  const steps = kind ? 12 : 10
  const ch = h * 0.84
  const crown: Pt = [x, y - h * 0.16]
  const drop = ch / steps
  const tiers = tiersOf(crown, ch, w * 1.5, seed, steps)
  return {
    kind,
    trunk: limb([[x, y], [x, y - h * 0.3], [x, y - h * 0.6], [x, y - h * 0.86]], w * 0.07, w * 0.025),
    // Casca que se solta em tiras compridas: riscos de pé no trecho de tronco sob a copa.
    fibers: [-0.45, 0, 0.5].map((k, j) => `M${num(x + k * w * 0.1)} ${y}l${num((noise(seed + j) - 0.5) * 0.8)} ${num(-h * (0.16 + noise(seed + j * 3) * 0.08))}`).join(''),
    body: conifer(crown, ch, w * 1.5, seed, steps),
    // Flanco da esquerda na meia-sombra (o sol vem da direita): do eixo às pontas dos patamares desse lado.
    shade: `M${num(x - w * 0.04)} ${num(crown[1] - ch)}${tiers.map(({ y: ty, l }) => `L${num(l + (x - l) * 0.12)} ${num(ty)}L${num(x - (x - l) * 0.42)} ${num(ty - drop * 0.25)}`).join('')}L${num(x - w * 0.1)} ${num(crown[1])}Z`,
    light: conifer([x + w * 0.06, crown[1] - drop * 0.5], ch * 0.9, w * 0.72, seed + 1, steps),
    tierShade: tiers.slice(1).map(({ y: ty, l, r }) => `M${num(l)} ${num(ty)}Q${num(x)} ${num(ty + drop * 0.75)} ${num(r)} ${num(ty)}Q${num(x)} ${num(ty + drop * 0.22)} ${num(l)} ${num(ty)}Z`).join(''),
    tierLit: tiers.map(({ y: ty, r }) => `M${num(x + (r - x) * 0.3)} ${num(ty - drop * 0.75)}Q${num(r - (r - x) * 0.25)} ${num(ty - drop * 0.45)} ${num(r - 0.4)} ${num(ty - 0.3)}`).join(''),
    // Ramos: no sugi, tufos que apontam para fora; no hinoki, os leques que caem nas pontas.
    sprays: tiers.flatMap(({ y: ty, l, r }) => [l, r].map((e) => kind
      ? `M${num(e + (x - e) * 0.5)} ${num(ty - drop * 0.55)}q${num((e - x) * 0.25)} ${num(drop * 0.1)} ${num((e - x) * 0.5)} ${num(drop * 0.55)}`
      : `M${num(e + (x - e) * 0.45)} ${num(ty - drop * 0.4)}l${num((e - x) * 0.3)} ${num(drop * 0.2)}m${num((x - e) * 0.12)} ${num(-drop * 0.3)}l${num((e - x) * 0.22)} ${num(drop * 0.18)}`)).join(''),
    snow: tiers.slice(0, -1).flatMap(({ y: ty, l, r }) => [l, r].map((e) =>
      `M${num(e)} ${num(ty + 0.5)}Q${num((e + x) / 2)} ${num(ty - drop * 0.55)} ${num(x + (e - x) * 0.08)} ${num(ty - drop * 0.85)}Q${num(e * 0.4 + x * 0.6)} ${num(ty - drop * 0.2)} ${num(e)} ${num(ty + 0.5)}Z`)).join('') +
      `M${num(x - w * 0.09)} ${num(crown[1] - ch * 0.86)}Q${num(x)} ${num(crown[1] - ch - 1.5)} ${num(x + w * 0.09)} ${num(crown[1] - ch * 0.86)}Z`,
  }
})
const CONIFER_COLOR = [LEAF.sugi, LEAF.hinoki]
const CONIFER_LIGHT = [['#4C6C48', '#3E6040', '#4A6040', '#5E5A40'], ['#56745A', '#46684A', '#506648', '#4C6050']]

/*
 * Hera (tsuta) subindo pelos cortes de rocha das bocas e pelo penhasco: os caules que serpenteiam para cima e as folhas
 * de três lobos, verdes no verão e carmim no outono, quando o corte fica vermelho; no inverno, só a rede dos caules.
 */
const IVY_AT: Pt[] = [[44, 306], [160, 300], [190, 306], [86, 346], [150, 350], [1210, 306], [1276, 304], [1050, 334], [1170, 340]]
const IVY_STEMS = IVY_AT.flatMap(([x, y], i) => Array.from({ length: 3 }, (_, j): Pt[] => {
  const h = 26 + noise(i * 9 + j) * 34
  const side = (noise(i * 9 + j * 3) - 0.5) * 30
  return [[x + (j - 1) * 4, y], [x + side * 0.3 + (noise(i + j * 5) - 0.5) * 16, y - h * 0.35], [x + side * 0.7 - (noise(i * 2 + j) - 0.5) * 16, y - h * 0.7], [x + side, y - h]]
}))
const IVY = {
  stems: IVY_STEMS.map(curve).join(''),
  leaves: IVY_STEMS.flatMap((c, k) => samples(9).slice(1).map((t, j) => {
    const p = add(at(c, t), [(j % 2 ? 2 : -2) * (1 - t * 0.4), 0])
    return blob(p, 1.6 + noise(k * 11 + j) * 0.9, 1.3, k * 31 + j, 0.5)
  })).join(''),
}
const IVY_COLOR = ['#7AA444', '#3E7030', '#C8281C', '#000000']

/*
 * Pinheiro-vermelho morto pela murcha (matsukui-mushi) na cumeada da direita: o tronco cinza e liso, já sem casca no
 * alto, espetado acima da mata, com os tocos dos galhos; o milhafre (tobi) pousado na ponta, e no inverno os corvos.
 */
const SNAG_BASE: Pt = [1094, along(RB_SKY, 1094) + 12]
const SNAG_TRUNK: Pt[] = [SNAG_BASE, add(SNAG_BASE, [2, -26]), add(SNAG_BASE, [-3, -48]), add(SNAG_BASE, [1, -70])]
const SNAG_STUBS = [0.5, 0.64, 0.78, 0.9].map((t, k) => {
  const p = at(SNAG_TRUNK, t)
  const side = k % 2 ? 1 : -1
  const tip = add(p, [side * (7 + k), -2 - k])
  return { d: limb([p, add(p, [side * 3, -1.5]), add(p, [side * 6, -2.5]), tip], 0.8, 0.3), tip }
})
const SNAG = {
  trunk: limb(SNAG_TRUNK, 2.4, 0.9),
  stubs: SNAG_STUBS.map((st) => st.d).join(''),
  sheen: curve(SNAG_TRUNK.map(([x, y]): Pt => [x + 0.7, y])),
  cracks: [0.55, 0.7, 0.84].map((t) => {
    const [x, y] = at(SNAG_TRUNK, t)
    return `M${num(x - 0.3)} ${num(y)}v-5`
  }).join(''),
}
const KITE = {
  body: 'M0 -10C2 -10 2.6 -8 2.2 -6C3 -4 2.4 -1 1 0H-1C-2 -2 -2.6 -5 -1.6 -7C-1.6 -9 -1 -10 0 -10Z',
  tail: 'M-0.8 0L-1.4 3.2L0 2.4L1.4 3.2L0.8 0Z',
  head: oval([0, -9], 1.4, 1.2),
  beak: 'M1.2 -9.2L2.4 -8.6L1.2 -8.4Z',
}
const CROW = {
  body: 'M0 -7C2 -7 3 -5.6 2.6 -4C3.6 -3 3.4 -1 2 0H-1C-3 -1 -3.6 -3 -2 -4.4C-2.4 -6 -1.4 -7 0 -7Z',
  beak: 'M-1.6 -6.2L-3.8 -5.6L-1.6 -5.2Z',
}

/*
 * Sombras de nuvem paradas nas encostas (centro e raios): o sol do verão deixa a garganta manchada de claro e escuro;
 * na primavera e no outono, mais leves; no céu fechado do inverno, nenhuma.
 */
const CLOUD_SHADE: [number, number, number, number][] = [[230, 150, 90, 34], [1010, 180, 80, 30], [120, 60, 70, 24], [1180, 90, 90, 30], [840, 330, 60, 18], [470, 352, 50, 14]]
const CLOUD_SHADE_SHOWN = [0.35, 0.6, 0.35, 0]

/*
 * Samambaias e susuki na beira baixa e nos patamares rente à água. As samambaias (x, pé, tamanho, perene ou não) secam
 * pardas no inverno; o susuki solta as plumas prateadas no outono e fica cor de palha no inverno.
 */
const FERNS: [number, number, number, number][] = [[14, 486, 12, 1], [48, 494, 14, 0], [86, 508, 11, 1], [118, 472, 10, 0], [1068, 466, 10, 1], [1150, 476, 11, 0], [326, 462, 8, 1]]
const FRONDS = FERNS.map(([x, y, size], i) => {
  const rachis = Array.from({ length: 5 }, (_, k): Pt[] => {
    const deg = -150 + k * 30 + (noise(i * 5 + k) - 0.5) * 14
    const droop = deg < -90 ? -26 : 26
    return [[x, y], add([x, y], polar(size * 0.5, deg)), add([x, y], polar(size * 0.9, deg + droop * 0.6)), add([x, y], polar(size, deg + droop * 1.6))]
  })
  return {
    stems: rachis.map(curve).join(''),
    pinnae: rachis.map((c) => samples(8).slice(1).map((t) => {
      const [px, py] = at(c, t)
      const len = size * 0.24 * (1 - t * 0.75)
      return `M${num(px - len)} ${num(py + len * 0.3)}L${num(px)} ${num(py)}L${num(px + len)} ${num(py + len * 0.3)}`
    }).join('')).join(''),
  }
})
const FERN_GREEN = ['#7EA848', '#4E8236', '#B49A48', '#7A6A50']
const FERN_EVER = ['#5E8C3E', '#447634', '#557638', '#4E6E40']
const SUSUKI = ([[30, 470], [104, 490], [1100, 470], [1238, 480], [262, 470]] as Pt[]).map(([x, y], i) => {
  const plumes = Array.from({ length: 5 }, (_, k) => {
    const top: Pt = [x + (k - 2) * 3 + (noise(i * 50 + k * 7) - 0.5) * 3, y - 18 - noise(i * 50 + k * 3) * 7]
    return { stalk: `M${num(x + (k - 2))} ${y}Q${num(x + (k - 2) * 1.5)} ${num(y - 10)} ${pt(top)}`, plume: leaf(top, add(top, polar(6 + noise(i * 50 + k) * 3, -110 + (k - 2) * 12)), 1.5) }
  })
  return {
    blades: Array.from({ length: 14 }, (_, k) => {
      const lean = (k / 13 - 0.5) * 2
      const h = 12 + noise(i * 50 + k) * 8
      return `M${num(x + lean * 2)} ${y}Q${num(x + lean * h * 0.4)} ${num(y - h)} ${num(x + lean * h * 0.9)} ${num(y - h * 0.55)}`
    }).join(''),
    stalks: plumes.map((p) => p.stalk).join(''),
    plumes: plumes.map((p) => p.plume).join(''),
  }
})
const SUSUKI_BLADE = ['#8AB458', '#5A8E3C', '#C0A050', '#C8B890']

/*
 * O que cai na faixa da cheia e nos rebordos de pedra: as pétalas das yamazakura na primavera e as folhas de bordo,
 * vermelhas e laranja, no outono.
 */
const LITTER = Array.from({ length: 260 }, (_, i) => {
  const x = -10 + noise(i * 1.7 + 960) * 1300
  return dot([x, riverY(x) - floodH(x) * (0.3 + noise(i * 2.9 + 961) * 0.8)])
})
const LITTER_RED = LITTER.filter((_, i) => i % 2 === 0).join('')
const LITTER_GOLD = LITTER.filter((_, i) => i % 2 === 1).join('')

// Céu e névoa: as quatro serras com o degradê que clareia para a névoa do vale, cristas, ravinas e neve.
function FarRanges({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {RANGES.map((_, k) => (
        <g key={k}>
          <path d={RANGE_D[k]} fill={def.url(`sg-gorge-range${k}`)} />
          <path d={RANGE_CREST[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], PALETTE.skyLow[s], 0.7)} strokeWidth={1.2 - k * 0.25} opacity={0.5 - k * 0.12} />
          <path d={RANGE_FUZZ[k]} fill={RANGE_COLOR[k][s]} />
          <path d={RANGE_SPURS[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], LIGHT[s], 0.45)} strokeWidth={0.8 + k * 0.4} strokeLinecap="round" opacity={0.16} />
          <path d={RANGE_GULLIES[k]} fill="none" stroke={shade(RANGE_COLOR[k][s], 0.84)} strokeWidth={0.8 + k * 0.4} strokeLinecap="round" opacity={0.16} />
          {PLANTATIONS.map(([layer], p) => layer === k && <path key={p} d={PLANTATION_D[p]} fill={shade(RANGE_COLOR[k][s], 0.9)} opacity={0.5} />)}
          {k > 0 && (
            <g fill="none" strokeLinecap="round">
              <path d={RANGE_DOTS[k - 1]} stroke={mix('#FFF0F4', RANGE_COLOR[k][s], 0.4)} strokeWidth={1.4} opacity={on(s, 0) * 0.7} />
              <path d={RANGE_DOTS[k - 1]} stroke={mix('#D8763A', RANGE_COLOR[k][s], 0.45)} strokeWidth={1.6 + k * 0.4} opacity={on(s, 2) * 0.7} />
              <path d={RANGE_DOTS[k - 1]} stroke={mix(SNOW, RANGE_COLOR[k][s], 0.25)} strokeWidth={1 + k * 0.5} opacity={on(s, 3) * 0.8} />
            </g>
          )}
          <path d={RANGE_SNOW[k]} fill={mix(SNOW, RANGE_COLOR[k][s], k * 0.15)} opacity={on(s, 3) * (0.95 - k * 0.15)} />
          {KASUMI.filter(([, , , , layer]) => layer === k).map(([cx, cy, rx, ry]) => (
            <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('sg-gorge-kasumi')} opacity={HAZE_SHOWN[s]} />
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * Mata vista de longe, puxada para a cor do ar conforme a distância: haze vai da primeira faixa (a de cima) à última.
 * Junto com a cor cai o contraste: a luz, a sombra própria e os ocos se apagam nos planos de trás. sun é quanto o plano
 * recebe do sol (a parede da direita fica na sombra).
 */
function Field({ s, field, haze: [far, near], shadow, sun = 1 }: { s: Season; field: FieldPaths; haze: [number, number]; shadow: string; sun?: number }) {
  const haze = (far + near) / 2
  const tint = (c: string, k = haze) => mix(c, AIR[s], k)
  // Flores e salpicos encolhem com a distância, como as copas.
  const dotW = 2.1 - haze * 2
  const last = Math.max(1, field.bands.length - 1)
  return (
    <g>
      <path d={field.stems} fill="none" stroke={tint(PALETTE.bark[s])} strokeWidth={0.8} />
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
            <path d={band.self} fill={tint(shadow, h)} opacity={(0.38 + (1 - sun) * 0.2) * (1 - h)} />
            <path d={band.dim} fill={tint(shadow, h)} opacity={0.4 * (1 - h * 0.5)} />
            <path d={band.lit} fill={tint(LIGHT[s], h)} opacity={0.24 * sun * (1 - h * 0.5)} />
            <path d={band.hollows} fill={tint(shade(shadow, 0.7), h)} opacity={0.6 * (1 - h)} />
          </g>
        )
      })}
      {/* As camadas de uma estação só entram nela: são os caminhos mais longos da garganta. */}
      {s !== 3 && <path d={field.flecks} fill="none" stroke={tint(FLECK[s])} strokeWidth={dotW * 0.9} strokeLinecap="round" opacity={0.85} />}
      {s === 0 && <path d={field.bloom} fill="none" stroke={tint('#FFF2F6', haze * 0.6)} strokeWidth={dotW} strokeLinecap="round" />}
      {s === 0 && <path d={field.azalea} fill="none" stroke={tint('#B47CC8', haze * 0.6)} strokeWidth={dotW * 0.9} strokeLinecap="round" opacity={0.85} />}
      {s === 3 && <path d={field.twigs} fill="none" stroke={tint(TWIG)} strokeWidth={0.45} opacity={0.8} />}
      {s === 3 && <path d={field.snow} fill={tint(SNOW, haze * 0.5)} opacity={0.9 - haze * 0.8} />}
    </g>
  )
}

/*
 * Pedra exposta de um plano, recortada pelo contorno das pedras: as manchas de pedra fresca e escurecida, as costelas e
 * chaminés, os blocos, os estratos com a sombra embaixo e o fio de luz em cima, as juntas, os escorridos, o musgo e os
 * liquens, a neve e o gelo; e por cima as moitas que pegam nos rebordos.
 */
function Crags({ s, crags, id, haze, lit, bed, plants }: { s: Season; crags: CragPaths[]; id: string; haze: number; lit: number; bed: number; plants: FieldPaths }) {
  const def = useDef()
  const join = (key: Exclude<keyof CragPaths, 'plants'>) => crags.map((c) => c[key]).join('')
  const tint = (c: string, k = haze) => mix(c, AIR[s], k)
  const rock = mix(mix(PALETTE.rock[s], PALETTE.rockDark[s], 0.3 - lit * 0.25), PALETTE.rockLight[s], lit * 0.12)
  const dark = PALETTE.rockDark[s]
  return (
    <g>
      <clipPath id={def.id(id)}>
        <path d={join('d')} />
      </clipPath>
      <path d={join('d')} fill={tint(rock)} />
      <g clipPath={def.url(id)}>
        <path d={join('stained')} fill={tint(dark)} opacity={0.4} />
        <path d={join('fresh')} fill={tint(mix(PALETTE.rockLight[s], '#C8BCA8', 0.25))} opacity={0.3 + lit * 0.2} />
        <path d={join('chimneys')} fill="none" stroke={tint(shade(dark, 0.8))} strokeWidth={bed * 1.8} strokeLinecap="round" opacity={0.3} />
        <path d={join('ribLight')} fill="none" stroke={tint(mix(PALETTE.rockLight[s], LIGHT[s], 0.4))} strokeWidth={bed} strokeLinecap="round" opacity={0.14 + lit * 0.14} />
        <path d={join('lit')} fill={tint(mix(PALETTE.rockLight[s], LIGHT[s], 0.25 * lit))} opacity={0.25 + lit * 0.3} />
        <path d={join('dark')} fill={tint(dark)} opacity={0.4} />
        <path d={join('stains')} fill="none" stroke={tint(shade(dark, 0.8))} strokeWidth={bed * 0.3} strokeLinecap="round" opacity={0.35} />
        <path d={join('under')} fill="none" stroke={tint(shade(dark, 0.7))} strokeWidth={bed * 0.36} strokeLinecap="round" opacity={0.35} />
        <path d={join('beds')} fill="none" stroke={tint(shade(dark, 0.6))} strokeWidth={bed * 0.13} strokeLinecap="round" opacity={0.85} />
        <path d={join('ledges')} fill="none" stroke={tint(mix(PALETTE.rockLight[s], LIGHT[s], 0.4))} strokeWidth={bed * 0.1} strokeLinecap="round" opacity={0.3 + lit * 0.35} />
        <path d={join('joints')} fill="none" stroke={tint(shade(dark, 0.75))} strokeWidth={bed * 0.08} opacity={0.5} />
        <path d={join('lichen')} fill="none" stroke={tint('#CED2BC')} strokeWidth={bed * 0.2} strokeLinecap="round" opacity={0.45} />
        <path d={join('moss')} fill="none" stroke={tint(PALETTE.moss[s])} strokeWidth={bed * 0.32} strokeLinecap="round" opacity={0.75 - on(s, 3) * 0.4} />
        <path d={join('snow')} fill="none" stroke={tint(SNOW, haze * 0.5)} strokeWidth={bed * 0.3} strokeLinecap="round" opacity={on(s, 3) * 0.95} />
        <path d={join('icicles')} fill={tint('#E6F0F8', haze * 0.5)} opacity={on(s, 3) * 0.85} />
        {/* A pedra da parede de sombra fica mais fria e escura; a da parede acesa, quente no alto. */}
        <path d={join('d')} fill={def.url(lit > 0.5 ? 'sg-gorge-rock-sun' : 'sg-gorge-rock-shade')} />
      </g>
      <Field s={s} field={plants} haze={[haze, haze]} shadow={shade(FOREST_SHADOW[s], 0.7)} sun={lit} />
    </g>
  )
}

// Um plano de encosta: o fundo escuro da mata, a pedra (children), as copas da cumeada e da encosta e a sombra das grotas.
function Slope({ s, d, field, crest, ravines, haze, sun, children }: { s: Season; d: string; field: FieldPaths; crest?: FieldPaths; ravines: string; haze: [number, number]; sun: number; children?: ReactNode }) {
  const shadow = FOREST_SHADOW[s]
  return (
    <g>
      <path d={d} fill={mix(shadow, AIR[s], haze[1] + 0.05)} />
      {children}
      {crest && <Field s={s} field={crest} haze={[haze[0], haze[0]]} shadow={shade(shadow, 0.75)} sun={sun} />}
      <Field s={s} field={field} haze={haze} shadow={shade(shadow, 0.72)} sun={sun} />
      <path d={ravines} fill={mix(shade(shadow, 0.5), AIR[s], haze[1])} opacity={0.18} />
    </g>
  )
}

// Fundo da garganta: a curva do rio e os espigões, cada um com a luz no fio e o kawagiri deitado entre eles.
function Spurs({ s }: { s: Season }) {
  const def = useDef()
  const shadow = FOREST_SHADOW[s]
  return (
    <g>
      <path d={polyD(BEND)} fill={mix(shadow, AIR[s], 0.74)} />
      <Field s={s} field={BEND_CREST} haze={[0.74, 0.74]} shadow={shade(shadow, 0.8)} sun={0.8} />
      <Field s={s} field={BEND_FIELD} haze={[0.74, 0.66]} shadow={shade(shadow, 0.8)} sun={0.8} />
      <path d={lineD(BEND_LINE)} fill="none" stroke={mix(PALETTE.skyLow[s], AIR[s], 0.3)} strokeWidth={0.9} opacity={0.5} />
      {SPURS.map((sp, k) => (
        <g key={k}>
          <path d={sp.d} fill={mix(shadow, AIR[s], sp.haze + 0.06)} />
          <Field s={s} field={sp.crest} haze={[sp.haze, sp.haze]} shadow={shade(shadow, 0.75)} />
          <Field s={s} field={sp.field} haze={[sp.haze, sp.haze - 0.06]} shadow={shade(shadow, 0.75)} sun={sp.right ? 0.6 : 0.95} />
          <path d={sp.rim} fill="none" stroke={mix(LIGHT[s], AIR[s], 0.3)} strokeWidth={1} strokeLinecap="round" opacity={(sp.right ? 0.25 : 0.4) - on(s, 3) * 0.1} />
          <path d={floodBand(sp.right ? sp.line[sp.line.length - 1][0] : 290, sp.right ? 1000 : sp.line[sp.line.length - 1][0])} fill={mix(PALETTE.rockLight[s], AIR[s], sp.haze)} />
          <path d={sp.rocks} fill={mix(PALETTE.rockLight[s], AIR[s], sp.haze * 0.8)} />
          <g fill="none" stroke={HAZE[s]} strokeLinecap="round" opacity={KAWAGIRI_SHOWN[s]}>
            {[1, 0.8, 0.6, 0.42, 0.26, 0.12].map((w) => <path key={w} d={KAWAGIRI_D[k]} strokeWidth={KAWAGIRI[k][3] * w * 2.6} opacity={0.08} />)}
          </g>
          <ellipse cx={(KAWAGIRI[k][1] + KAWAGIRI[k][2]) / 2} cy={KAWAGIRI[k][0]} rx={(KAWAGIRI[k][2] - KAWAGIRI[k][1]) / 2} ry={KAWAGIRI[k][3] * 1.6} fill={def.url('sg-gorge-kasumi')} opacity={KAWAGIRI_SHOWN[s] * 0.7} />
        </g>
      ))}
    </g>
  )
}

// Deslizamento: o leque de pedra solta, a cicatriz de terra, as pedras com luz e sombra, os sulcos e os troncos.
function Scree({ s, sc, haze }: { s: Season; sc: (typeof SCREES)[number]; haze: number }) {
  const tint = (c: string) => mix(c, AIR[s], haze)
  return (
    <g>
      <path d={sc.d} fill={tint(mix(PALETTE.rock[s], '#9A8A74', 0.35))} />
      <path d={sc.runnels} fill="none" stroke={tint(mix(PALETTE.rockLight[s], LIGHT[s], 0.3))} strokeWidth={1.2} strokeLinecap="round" opacity={0.5} />
      <path d={sc.scar} fill={tint('#5A4636')} />
      <path d={sc.shadows} fill={tint(PALETTE.rockDark[s])} opacity={0.6} />
      <path d={sc.stones} fill={tint(PALETTE.rockLight[s])} />
      <path d={sc.lit} fill={tint(mix(PALETTE.rockLight[s], LIGHT[s], 0.5))} opacity={0.7} />
      <path d={sc.logs} fill={tint('#7A6452')} />
      <path d={sc.d} fill={SNOW} opacity={on(s, 3) * 0.75} />
    </g>
  )
}

// Folhosas de perto: tronco e galhos, a copa em camadas (massas de trás, sombra, corpo, cachos de baixo, luz), as
// flores da yamazakura, as folhas soltas dos bordos e, no inverno, os galhos nus com neve.
function Trees({ s }: { s: Season }) {
  return (
    <g>
      {TREES.map((t, i) => {
        const color = TREE_COLOR[t.kind][t.tone][s]
        const bare = t.kind !== 'kashi'
        return (
          <g key={i}>
            <path d={t.wood} fill={SNOW} transform="translate(0 -1)" opacity={bare ? on(s, 3) * 0.9 : 0} />
            <path d={t.trunk} fill={PALETTE.bark[s]} />
            <path d={t.sheen} fill="none" stroke={mix(PALETTE.bark[s], LIGHT[s], 0.35)} strokeWidth={0.9} opacity={0.5} />
            <path d={t.bark} fill="none" stroke={shade(PALETTE.bark[s], 0.65)} strokeWidth={0.5} opacity={0.8} />
            <path d={t.wood} fill={PALETTE.bark[s]} />
            <g opacity={bare ? CROWN_SHOWN[t.kind][s] : 1}>
              <path d={t.trunkShade} fill="#14100C" opacity={0.22} />
              <path d={t.wood} fill="#14100C" opacity={0.25} />
            </g>
            <path d={t.twigs} fill="none" stroke={shade(PALETTE.bark[s], 1.1)} strokeWidth={0.5} />
            <path d={t.body} fill="#8A7A76" opacity={bare ? on(s, 3) * 0.2 : 0} />
            <g opacity={CROWN_SHOWN[t.kind][s]}>
              <path d={t.back} fill={shade(color, 0.52)} />
              <path d={t.shadow} fill={shade(color, 0.62)} />
              <path d={t.body} fill={shade(color, 0.86)} />
              <path d={t.lower} fill={t.kind === 'maple' ? mix(shade(color, 0.86), MAPLE_LOWER[s], 0.5) : shade(color, 0.76)} />
              <path d={t.hollows} fill={shade(color, 0.48)} opacity={0.7} />
              <path d={t.light} fill={color} />
              <path d={t.glint} fill={mix(color, LIGHT[s], 0.35)} opacity={0.8} />
              <path d={t.speckDark} fill="none" stroke={shade(color, 0.7)} strokeWidth={1.3} strokeLinecap="round" opacity={0.55} />
              <path d={t.speck} fill="none" stroke={mix(color, LIGHT[s], 0.42)} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
              <path d={t.stars} fill={mix(color, LIGHT[s], 0.15)} />
              <path d={t.edgeDark} fill="none" stroke={shade(color, 0.55)} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
              <path d={t.edgeLit} fill="none" stroke={mix(color, LIGHT[s], 0.5)} strokeWidth={0.8} strokeLinecap="round" opacity={0.3 - on(s, 3) * 0.2} />
              <path d={t.rim} fill="none" stroke={mix(color, LIGHT[s], 0.6)} strokeWidth={1} strokeLinecap="round" opacity={0.35 - on(s, 3) * 0.2} />
              <path d={t.bloom} fill="none" stroke="#FFF4F6" strokeWidth={2.4} strokeLinecap="round" opacity={on(s, 0)} />
              <path d={t.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

// Pinheiros-vermelhos: o tronco com o degradê da casca, o veio de luz, os galhos e as almofadas de agulhas.
function Pines({ s }: { s: Season }) {
  const def = useDef()
  const body = mix(PALETTE.pine[s], PALETTE.cedar[s], 0.4)
  return (
    <g>
      {PINES.map((p, i) => (
        <g key={i}>
          <path d={p.trunk} fill={def.url('sg-gorge-akamatsu')} />
          <path d={p.sheen} fill="none" stroke={mix('#E08A5A', LIGHT[s], 0.3)} strokeWidth={0.8} opacity={0.5} />
          <path d={p.branches} fill={mix(PALETTE.bark[s], '#A85A3A', 0.5)} />
          <path d={p.shadow} fill={shade(body, 0.6)} />
          <path d={p.body} fill={body} />
          <path d={p.light} fill={mix(body, PINE_LIGHT[s], 0.55)} opacity={0.6} />
          <path d={p.rim} fill="none" stroke={mix(body, LIGHT[s], 0.55)} strokeWidth={0.9} strokeLinecap="round" opacity={0.5 - on(s, 3) * 0.3} />
          <path d={p.needles} fill="none" stroke={mix(body, PINE_LIGHT[s], 0.6)} strokeWidth={0.6} strokeLinecap="round" opacity={0.45} />
          <path d={p.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
        </g>
      ))}
    </g>
  )
}

function Bamboo({ s }: { s: Season }) {
  return (
    <g>
      <path d={BAMBOO.mass} fill={shade(BAMBOO_LEAF[s], 0.6)} />
      <path d={BAMBOO.back} fill={shade(BAMBOO_LEAF[s], 0.75)} />
      <path d={BAMBOO.culms} fill={BAMBOO_CULM[s]} />
      <path d={BAMBOO.sheen} fill="none" stroke={mix(BAMBOO_CULM[s], LIGHT[s], 0.5)} strokeWidth={0.35} opacity={0.6} />
      <path d={BAMBOO.nodes} fill="none" stroke={mix(BAMBOO_CULM[s], '#E8E4C8', 0.45)} strokeWidth={0.5} />
      <path d={BAMBOO.twigs} fill="none" stroke={shade(BAMBOO_CULM[s], 0.8)} strokeWidth={0.35} />
      <path d={BAMBOO.front} fill={BAMBOO_LEAF[s]} />
      <path d={BAMBOO.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
    </g>
  )
}

// Beira da água: a faixa da cheia, a linha molhada, as panelas, o cascalho e os matacões.
function Waterside({ s }: { s: Season }) {
  return (
    <g>
      <path d={floodBand(-10, 352)} fill={mix(PALETTE.rockLight[s], '#C8BEA8', 0.25)} />
      <path d={floodBand(936, 1290)} fill={mix(PALETTE.rockLight[s], PALETTE.rock[s], 0.45)} />
      <path d={POTHOLES} fill={PALETTE.rockDark[s]} opacity={0.4} />
      <path d={FLOOD_LINES.join('')} fill="none" stroke={PALETTE.rock[s]} strokeWidth={0.6} opacity={0.6} />
      <path d={WET_LINE} fill="none" stroke={PALETTE.rockDark[s]} strokeWidth={2.4} opacity={0.55} />
      <path d={GRAVEL} fill="none" stroke={PALETTE.rock[s]} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      <path d={BOULDERS.map((b) => b.body).join('')} fill={PALETTE.rockLight[s]} />
      <path d={BOULDERS.map((b) => b.lit).join('')} fill={mix(PALETTE.rockLight[s], LIGHT[s], 0.5)} opacity={0.7} />
      <path d={BOULDERS.map((b) => b.wet).join('')} fill="none" stroke={PALETTE.rockDark[s]} strokeWidth={1.4} opacity={0.6} />
      <path d={BOULDERS.map((b) => b.snow).join('')} fill={SNOW} opacity={on(s, 3) * 0.95} />
    </g>
  )
}

// Margem do canto esquerdo: aluvião, capim, madeira trazida pela cheia, neve.
function Bank({ s }: { s: Season }) {
  return (
    <g>
      <path d={BANK_D} fill={mix(PALETTE.rock[s], '#8A7A62', 0.4)} />
      <path d={BANK_GRASS} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.8} strokeLinecap="round" />
      <path d={DRIFT} fill="#8A7A66" />
      <path d={BANK_D} fill={SNOW} opacity={on(s, 3) * 0.8} />
    </g>
  )
}

function Fuji({ s }: { s: Season }) {
  return (
    <g>
      <path d={FUJI.map((f) => f.vines).join('')} fill="none" stroke="#5A4A3A" strokeWidth={0.45} />
      <path d={FUJI.map((f) => f.leaves).join('')} fill={FUJI_LEAF[s]} opacity={1 - on(s, 3)} />
      <g opacity={on(s, 0)}>
        <path d={FUJI.map((f) => f.racemes).join('')} fill="#A890D2" />
        <path d={FUJI.map((f) => f.florets).join('')} fill="none" stroke="#7E62B4" strokeWidth={1.1} strokeLinecap="round" />
        <path d={FUJI.map((f) => f.tips).join('')} fill="none" stroke="#E2D8F2" strokeWidth={1.4} strokeLinecap="round" />
      </g>
    </g>
  )
}

// Kuzu: o lençol sobre a orla, os montes, as folhas de três folíolos, as cortinas pendentes e, no inverno, os cipós secos.
function Kuzu({ s }: { s: Season }) {
  const color = mix(KUZU_COLOR[s], AIR[s], 0.22)
  const leafy = 1 - on(s, 3)
  return (
    <g>
      <path d={KUZU.map((k) => k.d).join('')} fill={shade(color, 0.7)} opacity={0.35 + leafy * 0.65} />
      <g opacity={leafy}>
        <path d={KUZU.map((k) => k.mounds).join('')} fill={color} />
        <path d={KUZU.map((k) => k.leaves).join('')} fill={mix(color, mix(KUZU_LIGHT[s], AIR[s], 0.2), 0.4)} />
        <path d={KUZU.map((k) => k.lit).join('')} fill={mix(KUZU_LIGHT[s], AIR[s], 0.2)} opacity={0.8} />
        <path d={KUZU.map((k) => k.curtains).join('')} fill="none" stroke={shade(color, 0.85)} strokeWidth={1.2} strokeLinecap="round" />
      </g>
      <path d={KUZU.map((k) => k.tangle).join('')} fill="none" stroke={KUZU_COLOR[3]} strokeWidth={0.5} opacity={on(s, 3) + on(s, 2) * 0.3} />
      <path d={KUZU.map((k) => k.mounds).join('')} fill={SNOW} opacity={on(s, 3) * 0.6} transform="translate(0 -2)" />
    </g>
  )
}

function Yamabuki({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      {YAMABUKI.map((b, i) => (
        <g key={i}>
          <path d={b.canes} stroke={YAMABUKI_CANE[s]} strokeWidth={0.6} />
          <path d={b.leaves} stroke={YAMABUKI_LEAF[s]} strokeWidth={2} opacity={1 - on(s, 3)} />
          <path d={b.flowers} stroke="#F4C41E" strokeWidth={2.4} opacity={on(s, 0)} />
          <path d={b.snow} stroke={SNOW} strokeWidth={2.2} opacity={on(s, 3)} />
        </g>
      ))}
    </g>
  )
}

// Muro de arrimo atrás da plataforma, com a capa, os drenos e o musgo.
function RetainingWall({ s }: { s: Season }) {
  const def = useDef()
  const stone = mix(PALETTE.rock[s], '#8A8478', 0.3)
  return (
    <g>
      <clipPath id={def.id('sg-gorge-wall')}>
        <path d={WALL.d} />
      </clipPath>
      <path d={WALL.d} fill={shade(stone, 0.6)} />
      <g clipPath={def.url('sg-gorge-wall')}>
        {WALL.stones.map((d, k) => <path key={k} d={d} fill={shade(stone, 0.9 + k * 0.08)} />)}
        <path d={WALL.lit} fill="none" stroke={mix(stone, LIGHT[s], 0.4)} strokeWidth={0.5} opacity={0.6} />
        <path d={WALL.dark} fill="none" stroke={shade(stone, 0.5)} strokeWidth={0.5} opacity={0.7} />
      </g>
      <path d={WALL.moss} fill="none" stroke={PALETTE.moss[s]} strokeWidth={1.4} strokeLinecap="round" opacity={0.6 - on(s, 3) * 0.3} />
      <path d={WALL.drainStains} fill="none" stroke="#3A3630" strokeWidth={1.4} strokeLinecap="round" opacity={0.4} />
      <path d={WALL.drains} fill="#2A2622" />
      <path d={WALL.coping} fill={mix('#B4B2AA', LIGHT[s], 0.2)} />
      <path d={WALL.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

// Sugi e hinoki dos cantos: o tronco, a copa escura nas bordas e clara no meio, a sombra de cada patamar e a neve.
function Conifers({ s }: { s: Season }) {
  return (
    <g>
      {CONIFERS.map((t, i) => (
        <g key={i}>
          <path d={t.trunk} fill={shade(PALETTE.bark[s], 0.8)} />
          <path d={t.fibers} fill="none" stroke={mix('#8A5A40', LIGHT[s], 0.2)} strokeWidth={0.6} opacity={0.6} />
          <path d={t.body} fill={CONIFER_COLOR[t.kind][s]} />
          <path d={t.light} fill={CONIFER_LIGHT[t.kind][s]} opacity={0.8} />
          <path d={t.shade} fill={shade(CONIFER_COLOR[t.kind][s], 0.7)} opacity={0.5} />
          <path d={t.tierShade} fill={shade(CONIFER_COLOR[t.kind][s], 0.55)} opacity={0.55} />
          <path d={t.tierLit} fill="none" stroke={mix(CONIFER_LIGHT[t.kind][s], LIGHT[s], 0.45)} strokeWidth={1} strokeLinecap="round" opacity={0.6 - on(s, 3) * 0.25} />
          <path d={t.sprays} fill="none" stroke={mix(CONIFER_LIGHT[t.kind][s], LIGHT[s], 0.3)} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          <path d={t.snow} fill={SNOW} opacity={on(s, 3) * 0.95} />
        </g>
      ))}
    </g>
  )
}

function Ivy({ s }: { s: Season }) {
  return (
    <g>
      <path d={IVY.stems} fill="none" stroke="#4A3C30" strokeWidth={0.6} opacity={0.8} />
      <path d={IVY.leaves} fill={IVY_COLOR[s]} opacity={1 - on(s, 3)} />
      <path d={IVY.leaves} fill={LIGHT[s]} transform="translate(0.5 -0.5)" opacity={(1 - on(s, 3)) * 0.18} />
    </g>
  )
}

// Pinheiro morto da cumeada, com o milhafre na ponta (fora do inverno) e os corvos nos tocos (no inverno).
function Snag({ s }: { s: Season }) {
  const tint = (c: string) => mix(c, AIR[s], 0.2)
  const top = SNAG_TRUNK[3]
  return (
    <g>
      <path d={SNAG.trunk} fill={tint('#9C988E')} />
      <path d={SNAG.sheen} fill="none" stroke={tint(mix('#D8D4C8', LIGHT[s], 0.3))} strokeWidth={0.7} opacity={0.7} />
      <path d={SNAG.cracks} fill="none" stroke={tint('#6A665E')} strokeWidth={0.4} />
      <path d={SNAG.stubs} fill={tint('#8A867C')} />
      <path d={SNAG.trunk} fill={SNOW} transform="translate(-0.5 -0.6)" opacity={on(s, 3) * 0.5} />
      <g transform={`translate(${num(top[0])} ${num(top[1] + 1)}) scale(0.8)`} opacity={1 - on(s, 3)}>
        <path d={KITE.tail} fill="#5A4234" />
        <path d={KITE.body} fill="#6A5040" />
        <path d={KITE.head} fill="#8A705A" />
        <path d={KITE.beak} fill="#2A2420" />
      </g>
      {[SNAG_STUBS[1].tip, SNAG_STUBS[2].tip].map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) scale(${k ? -0.7 : 0.7} 0.7)`} opacity={on(s, 3)}>
          <path d={CROW.body} fill="#1A1A1E" />
          <path d={CROW.beak} fill="#2A2A2E" />
        </g>
      ))}
    </g>
  )
}

// Beira baixa: samambaias, susuki e o que cai na faixa da cheia em cada estação.
function Undergrowth({ s }: { s: Season }) {
  return (
    <g>
      <g fill="none" strokeLinecap="round">
        {FRONDS.map((f, i) => (
          <g key={i} stroke={(FERNS[i][3] ? FERN_EVER : FERN_GREEN)[s]} opacity={FERNS[i][3] || s < 3 ? 1 : 0.5}>
            <path d={f.stems} strokeWidth={0.6} />
            <path d={f.pinnae} strokeWidth={0.8} />
          </g>
        ))}
      </g>
      {SUSUKI.map((b, i) => (
        <g key={i}>
          <path d={b.blades} fill="none" stroke={SUSUKI_BLADE[s]} strokeWidth={0.7} strokeLinecap="round" />
          <g opacity={[0, 0, 1, 0.8][s]}>
            <path d={b.stalks} fill="none" stroke={shade(SUSUKI_BLADE[s], 0.9)} strokeWidth={0.5} />
            <path d={b.plumes} fill={s === 3 ? '#D8CCB0' : '#ECDCC4'} />
          </g>
        </g>
      ))}
      <g fill="none" strokeLinecap="round">
        <path d={LITTER_RED} stroke="#F4D6DE" strokeWidth={1.6} opacity={on(s, 0) * 0.9} />
        <path d={LITTER_RED} stroke="#C83A20" strokeWidth={1.8} opacity={on(s, 2)} />
        <path d={LITTER_GOLD} stroke="#E8A030" strokeWidth={1.8} opacity={on(s, 2)} />
      </g>
    </g>
  )
}

// Garganta do Hozu: o fundo, as quatro paredes de trás para a frente, a pedra, a beira e as árvores de perto.
export function Gorge({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {RANGES.map((_, k) => (
          <linearGradient key={k} id={def.id(`sg-gorge-range${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={num(RANGE_TOP[k])} x2="0" y2={[262, 280, 296][k]}>
            <stop offset="0" stopColor={RANGE_COLOR[k][s]} />
            <stop offset=".45" stopColor={RANGE_COLOR[k][s]} />
            <stop offset="1" stopColor={mix(RANGE_COLOR[k][s], HAZE[s], 0.75)} />
          </linearGradient>
        ))}
        <radialGradient id={def.id('sg-gorge-kasumi')}>
          <stop offset="0" stopColor={HAZE[s]} stopOpacity={0.9} />
          <stop offset=".6" stopColor={HAZE[s]} stopOpacity={0.45} />
          <stop offset="1" stopColor={HAZE[s]} stopOpacity={0} />
        </radialGradient>
        {/* O sol da direita, que doura a parede da esquerda e mais ainda o alto dela. */}
        <linearGradient id={def.id('sg-gorge-sun')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="300">
          <stop offset="0" stopColor={LIGHT[s]} stopOpacity={0} />
          <stop offset="1" stopColor={LIGHT[s]} stopOpacity={[0.14, 0.12, 0.22, 0.06][s]} />
        </linearGradient>
        {/* A parede da direita, de costas para o sol: a sombra fria, mais funda embaixo e junto da borda. */}
        <linearGradient id={def.id('sg-gorge-shade')} gradientUnits="userSpaceOnUse" x1="880" y1="60" x2="1290" y2="520">
          <stop offset="0" stopColor="#102030" stopOpacity={0.08} />
          <stop offset="1" stopColor="#102030" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id={def.id('sg-gorge-rock-sun')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={LIGHT[s]} stopOpacity={0.22} />
          <stop offset="1" stopColor="#1A1C1E" stopOpacity={0.2} />
        </linearGradient>
        <linearGradient id={def.id('sg-gorge-rock-shade')} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24384A" stopOpacity={0.1} />
          <stop offset="1" stopColor="#101820" stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id={def.id('sg-gorge-cloud')}>
          <stop offset="0" stopColor="#14201C" stopOpacity={0.5} />
          <stop offset="1" stopColor="#14201C" stopOpacity={0} />
        </radialGradient>
        {/* Casca do akamatsu: cinza-pardo e gretada embaixo, vermelho-alaranjado e lisa no alto. */}
        <linearGradient id={def.id('sg-gorge-akamatsu')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={PALETTE.bark[s]} />
          <stop offset=".45" stopColor={mix(PALETTE.bark[s], '#9A4E30', 0.5)} />
          <stop offset="1" stopColor={mix('#C2643C', LIGHT[s], 0.15)} />
        </linearGradient>
      </defs>
      <FarRanges s={s} />
      <Spurs s={s} />
      <Slope s={s} d={polyD(RB)} field={FIELDS.rb} crest={CRESTS.rb} ravines={RAVINES.rb} haze={[0.38, 0.22]} sun={0.5}>
        <Crags s={s} crags={CRAGS.rb} id="sg-gorge-rb-rock" haze={0.24} lit={0.2} bed={4} plants={CRAG_PLANTS.rb} />
        <Scree s={s} sc={SCREES[1]} haze={0.24} />
      </Slope>
      <path d={RIMS.rb} fill="none" stroke={mix(PALETTE.skyLow[s], AIR[s], 0.3)} strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
      <Snag s={s} />
      <Slope s={s} d={polyD(LB)} field={FIELDS.lb} crest={CRESTS.lb} ravines={RAVINES.lb} haze={[0.34, 0.2]} sun={1}>
        <Crags s={s} crags={CRAGS.lb} id="sg-gorge-lb-rock" haze={0.2} lit={0.8} bed={4} plants={CRAG_PLANTS.lb} />
        <Scree s={s} sc={SCREES[0]} haze={0.2} />
      </Slope>
      <path d={RIMS.lb} fill="none" stroke={mix(PALETTE.skyLow[s], AIR[s], 0.3)} strokeWidth={0.9} strokeLinecap="round" opacity={0.45} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={FALL_D} stroke={mix(PALETTE.rockDark[s], AIR[s], 0.15)} strokeWidth={8} opacity={0.55} />
        <path d={FALL_RIBBON} fill={mix(on(s, 3) ? '#C8DCEA' : '#D4E4E2', AIR[s], 0.15)} stroke="none" />
        <path d={FALL_STREAKS} stroke={mix(on(s, 3) ? '#EEF6FC' : '#FFFFFF', AIR[s], 0.1)} strokeWidth={0.7} />
        <path d={FALL_GLINT} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.8} />
      </g>
      <path d={FALL_SPLASH} fill={mix('#F4F8F6', AIR[s], 0.15)} opacity={0.65} />
      <path d={FALL_MIST} fill="#FFFFFF" opacity={0.35 - on(s, 3) * 0.2} />
      <Bamboo s={s} />
      <Slope s={s} d={polyD(RF)} field={FIELDS.rf} crest={CRESTS.rf} ravines={RAVINES.rf} haze={[0.12, 0.04]} sun={0.45}>
        <Crags s={s} crags={CRAGS.rf} id="sg-gorge-rf-rock" haze={0.04} lit={0.25} bed={6} plants={CRAG_PLANTS.rf} />
      </Slope>
      <Slope s={s} d={polyD(LF)} field={FIELDS.lf} crest={CRESTS.lf} ravines={RAVINES.lf} haze={[0.1, 0.03]} sun={1}>
        <Crags s={s} crags={CRAGS.lf} id="sg-gorge-lf-rock" haze={0.03} lit={0.85} bed={6} plants={CRAG_PLANTS.lf} />
      </Slope>
      <path d={RIDGE_RIMS.lf} fill="none" stroke={mix(LIGHT[s], AIR[s], 0.2)} strokeWidth={1.2} strokeLinecap="round" opacity={0.45 - on(s, 3) * 0.2} />
      <path d={RIDGE_RIMS.rf} fill="none" stroke={mix(PALETTE.skyLow[s], AIR[s], 0.3)} strokeWidth={1} strokeLinecap="round" opacity={0.25} />
      {CLOUD_SHADE.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('sg-gorge-cloud')} opacity={CLOUD_SHADE_SHOWN[s]} />)}
      <path d={polyD(LB) + polyD(LF)} fill={def.url('sg-gorge-sun')} />
      <path d={polyD(RB) + polyD(RF)} fill={def.url('sg-gorge-shade')} />
      <g fill="none" stroke={mix('#9AA0A4', LIGHT[s], 0.2)} strokeWidth={0.35} opacity={0.55}>
        {NET_MESH.map((d, k) => (
          <g key={k}>
            <clipPath id={def.id(`sg-gorge-net${k}`)}>
              <path d={polyD(NETS[k])} />
            </clipPath>
            <path d={d} clipPath={def.url(`sg-gorge-net${k}`)} />
          </g>
        ))}
      </g>
      <path d={NET_CABLE.join('')} fill="none" stroke="#7A8084" strokeWidth={0.9} />
      <path d={NET_ANCHORS.join('')} fill="none" stroke="#4A4E50" strokeWidth={1.8} strokeLinecap="round" />
      <path d={DRILL} fill="none" stroke={PALETTE.rockDark[s]} strokeWidth={0.7} opacity={0.45} />
      <Ivy s={s} />
      <RetainingWall s={s} />
      <Waterside s={s} />
      <Bank s={s} />
      <Undergrowth s={s} />
      <Conifers s={s} />
      <Pines s={s} />
      <Trees s={s} />
      <Kuzu s={s} />
      <Fuji s={s} />
      <Yamabuki s={s} />
      <g transform={`translate(${num(HERON_AT[0])} ${num(HERON_AT[1])}) scale(0.9)`}>
        <path d={HERON.legs} fill="none" stroke="#8A7A4A" strokeWidth={0.6} />
        <path d={HERON.body} fill="#8C949C" />
        <path d={HERON.wing} fill="#6A727C" />
        <path d={HERON.neck} fill="none" stroke="#E4E6E8" strokeWidth={1.6} strokeLinecap="round" />
        <path d={HERON.head} fill="#E8EAEC" />
        <path d={HERON.plume} fill="none" stroke="#1E1E22" strokeWidth={0.6} strokeLinecap="round" />
        <path d={HERON.beak} fill="#D8B040" />
      </g>
      <g transform={`translate(${SEROW_AT[0]} ${SEROW_AT[1]}) scale(-1 1)`}>
        <path d={SEROW.legs} fill="none" stroke="#3A3430" strokeWidth={1.1} strokeLinecap="round" />
        <path d={SEROW.body} fill={['#5A524A', '#4E463E', '#5E5248', '#6A625A'][s]} />
        <path d={SEROW.mane} fill="#D8D2C6" />
        <path d={SEROW.head} fill="#3E3832" />
        <path d={SEROW.horns} fill="none" stroke="#1E1A16" strokeWidth={0.7} strokeLinecap="round" />
      </g>
    </g>
  )
}
