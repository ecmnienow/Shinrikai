import type { CSSProperties, ReactNode } from 'react'
import { angleOf, blob, noise, num, polar, pt, useDef, wrap, type Pt } from '../../battle/art'
import { H, PALETTE, W, on, type Season } from './layout'

/**
 * Céu do Kinkaku-ji, olhando para noroeste sobre o Kyōko-chi. O sol fica atrás de quem olha, à esquerda: não há disco à
 * vista e as nuvens recebem a luz de frente e pela esquerda (topos e lados esquerdos acesos, bases e lados direitos na
 * sombra). Só a faixa de cima importa (as serras cobrem de y≈230 para baixo), mas o retângulo vai até o fim.
 *
 * Cada estação tem o próprio céu, todos montados ao mesmo tempo e trocados pela opacidade:
 * - primavera: azul-pálido, o horizonte afogado na névoa (kasumi) em faixas, o véu de cirrostrato e nuvens macias, sem
 *   contorno; andorinhas cortando o céu;
 * - verão: azul fundo, cúmulos de bom tempo com as bases alinhadas e o cumulonimbo (nyūdō-gumo) que sobe atrás das serras,
 *   com a bigorna; milhafres em círculos nas térmicas;
 * - outono: azul limpo, o céu de escamas (uroko-gumo), cirros em fios, nuvens-carneiro, a lua pálida de dia, os raios
 *   anticrepusculares e o horizonte dourado; um V de gansos;
 * - inverno: teto baixo cinza-perolado em rolos, o sol difuso atrás dele, as faixas escuras de nuvem de neve sobre
 *   Kitayama e o Kinugasa com as cortinas de neve e os farrapos que correm embaixo; corvos.
 *
 * Nuvens de contorno firme (cúmulos, cumulonimbo, escamas) são caminhos; as macias (véus, carneiros, teto, neve) são
 * elipses com degradê radial que apaga para fora, o que esfuma a borda sem filtro de desfoque.
 */

// Meio do degradê, entre PALETTE.skyTop (no alto) e PALETTE.skyLow (rente às serras).
const MID = ['#B4CAE0', '#6CA2D8', '#80AAD6', '#BCC2CA']
// Azul mais fundo no alto à direita, a uns 90° do sol, onde o céu polariza; o teto de inverno não tem.
const DEEP = ['#88A8CC', '#2A62A6', '#3A6EB2', '#9AA4B2']
const DEEP_SHOWN = [0.4, 0.6, 0.55, 0]
// Claridade do lado da luz (embaixo à esquerda), mais quente na tarde de outono.
const GLOW_SHOWN = [0.45, 0.3, 0.6, 0.3]
// Névoa do horizonte por cima das nuvens distantes (perspectiva aérea): a primavera afoga tudo no kasumi.
const HAZE_SHOWN = [1, 0.75, 0.55, 0.85]

// Nuvens: a luz do topo, o meio-tom, a sombra das dobras e a base, por estação (no outono puxam para o creme da tarde, no
// inverno para o cinza).
const LIT = ['#FFFFFF', '#FFFFFF', '#FFF4E2', '#EEF0F4']
const MIDTONE = ['#ECEAF2', '#EDF3FA', '#F2E4DA', '#C4C8D0']
const SHADE = ['#C4C8D8', '#9CACC4', '#B8AAB4', '#8A909A']
const BASE = ['#A6ACC0', '#7A8CA8', '#9A8E9C', '#6A707A']

// Quanto cada camada aparece por estação (primavera, verão, outono, inverno).
const SHOWN = {
  kasumi: [1, 0.2, 0, 0],
  veil: [0.85, 0, 0.2, 0],
  soft: [1, 0, 0, 0],
  cumuli: [0.3, 1, 0.22, 0],
  tower: [0, 1, 0, 0],
  cirrus: [0.4, 0.3, 1, 0],
  scales: [0.12, 0, 1, 0],
  sheep: [0, 0, 1, 0],
  moon: [0, 0, 0.75, 0],
  rays: [0, 0, 1, 0],
  gold: [0.2, 0, 1, 0],
  deck: [0, 0, 0, 1],
  snow: [0, 0, 0, 1],
}
// As nuvens que derivam param fora da estação delas (a deriva é lenta: parar no meio do esmaecer não se nota).
const drift = (shown: number) => (shown ? 'kk-sky-drift' : 'kk-sky-drift kk-sky-still')

// Bolota (centro, raio) e elipse esfumada ou faixa (x, y, rx, ry ou x0, x1, y, altura).
type Puff = [number, number, number]
type Box = [number, number, number, number]
type Volume = { body: string; shade: string; lit: string; base: string }

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno fechado e macio pelos pontos: cada um vira o controle de uma quadrática entre os meios dos vizinhos.
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
// Polígono (asas das aves, com as penas em ponta); ky = -1 espelha para o outro lado do corpo.
const poly = (p: Pt[], ky = 1) => `M${p.map(([x, y]) => pt([x, y * ky])).join('L')}Z`
const pair = (p: Pt[]) => poly(p) + poly(p, -1)
// Lente achatada (base de nuvem, capuz): corda de largura w em y, barriga h para cima e um pouco para baixo. Todos os
// contornos de nuvem giram no sentido horário: com a regra nonzero, sentidos opostos abririam buracos onde se cruzam.
const lens = (x: number, y: number, w: number, h: number) =>
  `M${num(x + w / 2)} ${num(y)}Q${num(x)} ${num(y + h * 0.35)} ${num(x - w / 2)} ${num(y)}Q${num(x)} ${num(y - h)} ${num(x + w / 2)} ${num(y)}Z`
// Elipse em dois arcos, para as bolotas miúdas (o contorno irregular do blob não se veria e pesaria no desenho).
const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x + rx)} ${num(y)}Z`
// Bolota deslocada (dx, dy em raios) e escalada por k.
const bubble = ([x, y, r]: Puff, k: number, dx: number, dy: number, seed: number) =>
  r * k < 12 ? oval(x + dx * r, y + dy * r, r * k, r * k * 0.88) : blob([x + dx * r, y + dy * r], r * k, r * k * 0.88, seed, 0.18)
// Elipses esfumadas a partir das bolotas: deslocadas (dx, dy) e esticadas (kx, ky), tudo em raios.
const soft = (ps: Puff[], dx: number, dy: number, kx: number, ky: number): Box[] => ps.map(([x, y, r]) => [x + dx * r, y + dy * r, r * kx, r * ky])

// Faixa comprida de x0 a x1 em torno de y, com altura h no meio, afinando nas pontas; rag deixa as bordas rasgadas.
const strip = ([x0, x1, y, h]: Box, seed: number, rag = 0.5, n = 12) => {
  const edge = (k: number) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n
    return [x0 + (x1 - x0) * u, y + k * (h / 2) * Math.sin(u * Math.PI) ** 0.5 * (1 - rag / 2 + noise(seed + i * 2 + k) * rag)]
  })
  return smooth([...edge(-1), ...edge(1).reverse()])
}
// Bolotas ao longo de uma faixa (x0, x1, y, altura), uma a cada step px, para as nuvens compridas e macias.
const along = ([x0, x1, y, h]: Box, step: number, seed: number): Puff[] => Array.from({ length: Math.round((x1 - x0) / step) }, (_, k): Puff => {
  const u = (k + 0.5) / Math.round((x1 - x0) / step)
  const swell = Math.sin(u * Math.PI) ** 0.6
  return [x0 + (x1 - x0) * u + (noise(seed + k) - 0.5) * step * 0.6, y + (noise(seed + k * 3) - 0.5) * h * 0.4, h * (0.35 + swell * 0.4) * (0.8 + noise(seed + k * 7) * 0.4)]
})

/*
 * Volume de uma nuvem de bolotas, com a luz de frente e da esquerda: o corpo, a sombra embaixo à direita de cada bolota,
 * a luz em cima à esquerda e, se a base for chata (flat: centro, base e largura), a lente que a apara e a escurece.
 */
const volume = (ps: Puff[], seed: number, flat?: [number, number, number]): Volume => ({
  body: ps.map((p, k) => bubble(p, 1, 0, 0, seed + k)).join('') + (flat ? lens(flat[0], flat[1], flat[2] * 0.66, ps[0][2] * 0.7) : ''),
  shade: ps.map((p, k) => bubble(p, 0.6, 0.32, 0.3, seed + k + 300)).join(''),
  lit: ps.map((p, k) => bubble(p, 0.68, -0.18, -0.24, seed + k + 600)).join(''),
  base: flat ? lens(flat[0], flat[1], flat[2] * 0.56, ps[0][2] * 0.6) : '',
})

/*
 * Cúmulo de base chata em (x, base), largura w e altura h: colunas de bolotas, mais altas no meio, onde o ruído ergue
 * torres; a bolota de baixo de cada coluna encosta na base.
 */
const heap = (x: number, base: number, w: number, h: number, seed: number) => {
  const cols = Math.max(3, Math.round((w / h) * 1.8))
  const step = w / cols
  return Array.from({ length: cols }, (_, i) => {
    const u = ((i + 0.5) / cols) * 2 - 1
    const r = step * (0.6 + noise(seed + i * 3) * 0.22)
    const top = Math.max(r * 1.6, h * (1 - u * u) ** 0.6 * (0.6 + noise(seed + i) * 0.5))
    const rows = Math.max(1, Math.round((top - r * 2) / (r * 0.8)) + 1)
    return Array.from({ length: rows }, (_, k): Puff => {
      const rr = r * (1 - k * 0.07)
      return [x + (u * w) / 2 + (noise(seed + i * 7 + k) - 0.5) * step * 0.5, base - rr - k * r * 0.8, rr]
    })
  }).flat()
}
// Couve-flor das torres: bolotas menores no arco de cima de cada uma, que recortam o contorno.
const florets = ([x, y, r]: Puff, seed: number, n = 6): Puff[] => Array.from({ length: n }, (_, k): Puff => {
  const [dx, dy] = polar(r * 0.8, -165 + (150 * k) / (n - 1) + (noise(seed + k) - 0.5) * 18)
  return [x + dx, y + dy, r * (0.3 + noise(seed + k * 3) * 0.14)]
})

/*
 * Cúmulos de bom tempo (x, base, largura, altura): as bases alinham no nível de condensação, que em perspectiva desce
 * para o horizonte; perto (no alto da tela) são grandes e altos, longe ficam miúdos e achatados. Os três primeiros, os de
 * perto, derivam; os outros ficam (longe, o movimento nem se notaria).
 */
const CUMULUS_BOXES: Box[] = [
  [250, 132, 170, 56], [960, 134, 140, 44], [1170, 104, 210, 64],
  [96, 198, 116, 36], [846, 190, 124, 40], [1076, 178, 140, 46], [690, 208, 70, 20],
  [56, 248, 74, 16], [168, 256, 56, 12], [628, 244, 84, 20], [716, 252, 52, 12], [1004, 246, 92, 22], [1150, 238, 76, 18],
  [1246, 254, 62, 14],
]
const CUMULI = CUMULUS_BOXES.map(([x, base, w, h], i) => volume(heap(x, base, w, h, i * 37 + 11), i * 53 + 7, [x, base, w]))
// Fiapos (fractus) que se soltam das bases dos cúmulos de perto.
const FRACTUS = [[200, 140, 30, 5], [300, 138, 22, 4], [720, 122, 26, 4], [1110, 112, 34, 6], [1230, 110, 20, 4]]
  .map(([x, y, w, h], i) => strip([x - w / 2, x + w / 2, y, h], i * 23 + 701, 0.8, 6)).join('')

/*
 * Cumulonimbo (nyūdō-gumo) da tarde de verão, crescendo atrás das serras, à esquerda do pavilhão. As torres (centro,
 * raio), de baixo para cima: a massa larga da base, as torres que sobem inclinadas para a direita com o vento e o topo que
 * se abre na bigorna.
 */
const TOWER_CORE: Puff[] = [
  [412, 246, 26], [446, 240, 36], [500, 236, 42], [556, 234, 44], [608, 240, 38], [648, 250, 28],
  [426, 214, 24], [466, 204, 34], [516, 192, 42], [568, 196, 40], [614, 208, 32],
  [486, 160, 32], [532, 148, 40], [580, 156, 34], [618, 172, 24],
  [504, 116, 28], [546, 104, 34], [588, 118, 26],
  [478, 108, 22], [636, 110, 20], [520, 92, 24], [560, 90, 28], [600, 96, 22],
  [458, 96, 20], [496, 82, 26], [540, 74, 30], [588, 76, 28], [632, 86, 24], [668, 96, 18],
]
const TOWER = volume([...TOWER_CORE, ...TOWER_CORE.flatMap((p, i) => florets(p, i * 13 + 400))], 1000, [530, 277, 250])
/*
 * Bigorna (kanatoko-gumo): o topo esbarra na tropopausa e se espalha num teto chato, quase todo para leste, puxado pelo
 * vento do alto. É uma cunha: grossa sobre a torre, que sobe alargando até encostar nela, e afinando até a ponta de
 * jusante, que se desfaz em fios de gelo. A borda de baixo sobe em rampa até a ponta, rasgada em dentes pelas fibras.
 */
const anvilBase = (x: number) => 44 + (960 - x) * 0.17
const ANVIL = smooth([
  [446, 70], [442, 46], [450, 35], [474, 30], [510, 27], [580, 25], [660, 26], [740, 28], [820, 31], [890, 35], [950, 40],
  ...Array.from({ length: 27 }, (_, k): Pt => [962 - k * 12, anvilBase(962 - k * 12) + (noise(k + 880) - 0.5) * 5 + (k % 2) * 3]),
  [600, 102], [540, 104], [490, 98], [452, 86],
])
// Relevo macio no teto, sobre a torre, onde as bolhas ainda empurram de baixo.
const ANVIL_RELIEF: Box[] = [[520, 36, 44, 9], [600, 32, 50, 8], [680, 31, 40, 6], [466, 48, 18, 12]]
// Topo que fura a bigorna (a corrente de ar ainda sobe) e o capuz liso (pileus) que se forma por cima dele.
const OVERSHOOT = volume([[552, 24, 13], [538, 30, 9], [567, 29, 9], [549, 16, 7]], 1100)
const PILEUS = lens(550, 8, 48, 4)
// Onde a torre encosta no teto: véus claros que apagam o alto das bolhas dentro da bigorna.
const ANVIL_ROOT: Box[] = [[500, 48, 50, 14], [570, 44, 60, 14], [640, 50, 46, 12], [462, 60, 22, 14]]
// Borda de baixo na sombra: a faixa escura ao longo da rampa, que afina para a ponta, e fibras esfumadas e deitadas nela.
const ANVIL_SHADOW = smooth(Array.from({ length: 23 }, (_, k): Pt => {
  const x = k < 12 ? 630 + k * 30 : 960 - (k - 11) * 30
  return [x, anvilBase(x) - (k < 12 ? 2 + ((960 - x) / 320) * 16 : 0)]
}))
const ANVIL_UNDER = Array.from({ length: 20 }, (_, k): Box => {
  const x = 650 + k * 15 + noise(k + 890) * 8
  return [x, anvilBase(x) - 3 - noise(k + 891) * 4, 16 + noise(k + 892) * 18 - k * 0.5, 3 + noise(k + 893) * 2.5]
})
// Ponta de jusante desfiando: véus esfumados que vão sumindo para a direita.
const ANVIL_FRAY: Box[] = [[952, 42, 40, 5], [996, 45, 36, 4], [1036, 47, 28, 3]]
// Fios de gelo pelo corpo, seguindo a cunha, e a pluma que escapa da ponta, desfiando em cirros.
const ANVIL_FIBERS = Array.from({ length: 26 }, (_, k) => {
  const x = 470 + noise(k + 800) * 440
  const y = 32 + noise(k + 801) * (anvilBase(Math.max(x, 650)) - 38)
  const len = 36 + noise(k + 802) * 90
  return `M${num(x)} ${num(y)}q${num(len * 0.5)} ${num(-1 - noise(k + 803) * 3)} ${num(len)} ${num(1 + noise(k + 804) * 3)}`
})
const PLUME = Array.from({ length: 9 }, (_, k) => {
  const y = 38 + k * 1.2 + noise(k + 820) * 3
  const len = 40 + noise(k + 821) * 70
  return `M${num(920 + noise(k + 822) * 30)} ${num(y)}q${num(len * 0.5)} ${num(-2 - noise(k + 823) * 4)} ${num(len)} ${num(1 + noise(k + 824) * 5)}`
}).join('')
// Véus de gelo que caem da barriga e o vento de cima deixa para trás (para oeste), curvando.
const ANVIL_FALL = Array.from({ length: 22 }, (_, k) => {
  const x = 670 + noise(k + 870) * 250
  const len = 8 + noise(k + 871) * 16
  return `M${num(x)} ${num(anvilBase(x))}q${num(-2)} ${num(len * 0.6)} ${num(-len * 0.5)} ${num(len)}`
}).join('')
// Mamas (mammatus): bolsas esfumadas e escuras penduradas na barriga, desencontradas.
const MAMMA: Puff[] = Array.from({ length: 10 }, (_, k): Puff => {
  const x = 672 + k * 17 + noise(k + 840) * 8
  return [x, anvilBase(x) + 1 + (k % 2) * 4 + noise(k + 841) * 2, 4 + noise(k + 842) * 3]
})
// Base chata e escura com a cortina de chuva, quase toda escondida pelos morros, e os riscos da chuva nela.
const SHAFT = 'M468 276C500 280 580 280 624 276L612 342C570 346 500 346 450 342Z'
const SHAFT_STREAKS = Array.from({ length: 22 }, (_, k) => {
  const x = 470 + noise(k + 860) * 140
  return `M${num(x)} ${num(280 + noise(k + 861) * 8)}l${num(-6 - noise(k + 862) * 4)} ${num(40 + noise(k + 863) * 20)}`
}).join('')
// Cúmulo-congesto à direita do pavilhão, que ainda sobe: torre estreita em couve-flor.
const CONGESTUS_CORE = heap(944, 252, 112, 118, 940)
const CONGESTUS = volume([...CONGESTUS_CORE, ...CONGESTUS_CORE.filter(([, y]) => y < 200).flatMap((p, i) => florets(p, i * 7 + 950, 4))], 1200, [944, 252, 112])

/*
 * Primavera. Kasumi: a névoa da primavera em faixas compridas (x0, x1, y, altura), deitadas sobre o horizonte como nas
 * pinturas, mais grossas embaixo; cada faixa tem a borda de cima clareada pela luz. As três de cima derivam.
 */
const KASUMI: Box[] = [
  [120, 640, 208, 14], [700, 1180, 196, 12], [980, 1360, 224, 18],
  [-60, 380, 236, 20], [560, 1060, 246, 22],
  [-120, 520, 268, 34], [300, 1000, 282, 28], [820, 1420, 262, 36],
]
const KASUMI_BANDS = KASUMI.map((b, i) => strip(b, i * 17 + 3, 0.4))
const KASUMI_LIGHT = KASUMI.map(([x0, x1, y, h], i) => strip([x0 + 50, x1 - 50, y - h * 0.2, h * 0.35], i * 19 + 5, 0.6)).join('')
// Véu de cirrostrato: lençol fino no alto, mais denso à esquerda e rasgado à direita, com as fibras de gelo esfumadas.
const VEIL = smooth([[-40, -10], [300, -16], [620, 0], [900, 16], [1320, 8], [1320, 60], [1100, 84], [880, 70], [640, 92], [400, 80], [180, 104], [-40, 92]])
const VEIL_WISPS = Array.from({ length: 30 }, (_, k): Box => {
  const len = 90 + noise(k + 1302) * 220
  return [-40 + noise(k + 1300) * 1240 + len / 2, 6 + noise(k + 1301) * 92, len / 2, 3 + noise(k + 1303) * 6]
})
/*
 * Nuvens macias da primavera (x0, x1, y, espessura): estratocúmulos ralos e baixos, sem contorno, de bolotas esfumadas:
 * a sombra rala embaixo, o corpo e o miolo mais claro em cima.
 */
const SOFT: Box[] = [[404, 636, 150, 24], [756, 1026, 116, 30], [96, 306, 92, 26], [1006, 1196, 168, 20], [614, 786, 66, 18], [300, 460, 196, 14]]
const SOFT_PUFFS = SOFT.flatMap((b, i) => along(b, 16, i * 31 + 1200))

/*
 * Outono. Céu de escamas (uroko-gumo, também iwashi-gumo, "nuvem de sardinhas"): cirrocúmulos numa camada alta, em
 * perspectiva (miúdos, achatados e apertados perto do horizonte), em fileiras que o vento ondula e quebra. Só existem
 * dentro das manchas (centro, raios), cujas bordas o ruído rasga; lá dentro os flocos têm tamanhos variados, encostam e
 * se fundem aos pares, e onde a mancha rareia encolhem até sumir. Por baixo de cada mancha, um véu esfumado do mesmo gelo.
 */
const SCALE_PATCHES: Box[] = [[640, 62, 400, 64], [290, 108, 220, 40], [1010, 112, 210, 40], [150, 34, 170, 36], [900, 20, 190, 26]]
// Ruído de valor suave (células de size px): manchas e falhas de borda macia, sem o padrão regular do seno.
const smoothNoise = (x: number, y: number, size: number, seed: number) => {
  const [gx, gy] = [x / size, y / size]
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)]
  const [fx, fy] = [(gx - ix) ** 2 * (3 - 2 * (gx - ix)), (gy - iy) ** 2 * (3 - 2 * (gy - iy))]
  const at = (i: number, j: number) => noise(seed + (ix + i) * 57 + (iy + j) * 131)
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
}
const scaleField = () => {
  const out: Box[] = []
  for (let j = 0; j < 40; j++) {
    const d = 1 + j * 0.05
    const row = 344 - 330 / d
    if (row > 172) break
    const size = 12 / d
    for (let x = -20 + (j % 2) * size + noise(j * 31) * size; x < W + 20; ) {
      const y = row + (Math.sin(x * 0.03 + j * 1.9) * 5 + Math.sin(x * 0.008 - j * 0.7) * 6 + (noise(j * 53 + x) - 0.5) * 9) / d
      const near = Math.max(...SCALE_PATCHES.map(([cx, cy, rx, ry]) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2))
      const k = (near + (smoothNoise(x, y, 80, 1400) - 0.5) * 0.9) * (0.3 + smoothNoise(x, y * 2, 26, 1500) * 1.1)
      const r = size * (0.5 + noise(j * 7 + x * 1.3) * 0.7) * Math.min(1, k * 1.8)
      if (k > 0.16 && r > size * 0.3) {
        out.push([x, y, r, (r * 0.85) / d])
        if (noise(j * 11 + x * 0.7) > 0.6) out.push([x + r * 0.7, y + ((noise(j * 13 + x) - 0.5) * r) / d, r * 0.65, (r * 0.6) / d])
      }
      x += Math.max(size * 1.1, r * 2.2) * (0.8 + noise(j * 17 + x) * 0.4)
    }
  }
  return out
}
const SCALES = scaleField()

/*
 * Cirros (suji-gumo, "nuvem de fios"): x, y da cauda, comprimento, ângulo e para que lado vira o gancho da cabeça
 * (uncinus). A espinha de cada um enverga; as nove fibras saem de pontos diferentes da cauda, abertas em leque, ondulam
 * de leve e se juntam na cabeça, onde viram o gancho. O traço apaga da cabeça para a cauda (degradê no próprio traço), um
 * véu esfumado acompanha a espinha, e das cabeças cai o rastro de gelo que o vento de baixo, mais fraco, deixa para trás.
 */
const CIRRI: [number, number, number, number, number][] = [
  [290, 44, 250, -7, 1], [620, 18, 320, -4, 1], [960, 48, 230, -11, -1], [90, 70, 190, -13, 1],
  [800, 92, 170, -3, 1], [460, 96, 150, -9, -1], [1120, 20, 200, -6, 1],
]
const CIRRUS = CIRRI.map(([x, y, len, ang, curl], i) => {
  const [tx, ty] = polar(1, ang)
  const [nx, ny] = [-ty, tx]
  const bow = (noise(i * 37 + 5) - 0.5) * len * 0.24
  // Ponto da espinha em u (0 na cauda, 1 na cabeça), afastado off px para o lado.
  const at = (u: number, off: number): Pt => {
    const o = off + bow * Math.sin(u * Math.PI)
    return [x + tx * len * u + nx * o, y + ty * len * u + ny * o]
  }
  const fibers = Array.from({ length: 9 }, (_, k) => {
    const spread = (k - 4 + (noise(i * 41 + k) - 0.5)) * 2.4
    const wave = (noise(i * 47 + k) - 0.5) * 8
    const u0 = noise(i * 43 + k) * 0.5
    const [a, b, c, e] = [u0, (2 * u0 + 1) / 3, (u0 + 2) / 3, 1].map((u) => at(u, spread * (1.15 - u) + wave * Math.sin(u * 7 + k)))
    const hook: Pt = [e[0] + tx * 6 - nx * curl * (4 + noise(i * 49 + k) * 3), e[1] + ty * 6 - ny * curl * (4 + noise(i * 49 + k) * 3)]
    return {
      fiber: `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(e)}Q${pt([e[0] + tx * 7, e[1] + ty * 7])} ${pt(hook)}`,
      trail: `M${pt(e)}q${num(-tx * 6 + nx * 9)} ${num(-ty * 6 + ny * 9)} ${num(-tx * 18 + nx * 15)} ${num(-ty * 18 + ny * 15)}`,
    }
  })
  return {
    wide: fibers.filter((_, k) => k % 2 === 0).map(({ fiber }) => fiber).join(''),
    thin: fibers.filter((_, k) => k % 2).map(({ fiber }) => fiber).join(''),
    trails: fibers.filter((_, k) => k % 3 === 0).map(({ trail }) => trail).join(''),
    wisps: [0.4, 0.68, 0.9].map((u, k): Box => [...at(u, 0), len * (0.24 - k * 0.05), 3 + k * 1.2]),
    ang,
  }
})

/*
 * Altocúmulos (hitsuji-gumo, "nuvem de carneiros"): flocos redondos maiores e mais baixos que as escamas, numa mancha
 * sobre o ombro direito do Kinugasa, deitados na direção do vento, em fileiras soltas, com falhas, que encolhem para o
 * horizonte.
 */
const sheepPuffs = () => {
  const out: Puff[] = []
  for (let y = 146; y < 212; y += (330 - y) * 0.075) {
    const size = (330 - y) * 0.05
    for (let x = 380 + noise(y) * size * 2; x < 780; x += size * (1.6 + noise(x + y) * 2.2)) {
      const k = 1 - ((x - 575) / 195) ** 2 - ((y - 176) / 36) ** 2 + (noise(x * 0.7 + y) - 0.5) * 0.5
      if (k < 0.05 || noise(x * 1.3 + y) < 0.2) continue
      const r = size * Math.min(1, 0.4 + k) * (0.6 + noise(x + y * 3) * 0.7)
      const cy = y + (noise(x * 0.9 + y) - 0.5) * size * 1.4
      out.push([x, cy, r])
    }
  }
  return out
}
const SHEEP = sheepPuffs()

// Lua de dia: o quarto pálido à esquerda, o lado aceso voltado para o sol (atrás de quem olha, embaixo à esquerda), com os
// mares mal se vendo através do azul.
const MOON: Pt = [372, 62]
const MOON_R = 9
const MOON_LIT = `M0 ${-MOON_R}A${MOON_R} ${MOON_R} 0 0 0 0 ${MOON_R}A${MOON_R * 0.15} ${MOON_R} 0 0 0 0 ${-MOON_R}Z`
const MOON_MARIA: Puff[] = [[-3.4, -3, 2.2], [-5.4, 1.6, 1.7], [-2.2, 4, 1.4], [-6.4, -1.4, 1.1], [-1.2, 0.6, 1]]
/*
 * Raios anticrepusculares: na tarde de outono, as sombras das nuvens atrás de quem olha cruzam o céu inteiro e parecem
 * convergir no ponto oposto ao sol, à frente e à direita, abaixo do horizonte; fatias alternadas de sombra azulada e de luz.
 */
const ANTISUN: Pt = [1080, 470]
const RAYS = Array.from({ length: 9 }, (_, k) => {
  const a = 196 + k * 7.4 + noise(k + 1400) * 3
  const w = 1.4 + noise(k + 1401) * 2.2
  return `M${pt(ANTISUN)}L${pt([ANTISUN[0] + Math.cos(((a - w) * Math.PI) / 180) * 1500, ANTISUN[1] + Math.sin(((a - w) * Math.PI) / 180) * 1500])}L${pt([ANTISUN[0] + Math.cos(((a + w) * Math.PI) / 180) * 1500, ANTISUN[1] + Math.sin(((a + w) * Math.PI) / 180) * 1500])}Z`
})

/*
 * Inverno. Teto de estratocúmulos em rolos: grandes no alto (perto) e finos rente às serras (longe), cada um com a
 * barriga escura embaixo e a franja clara em cima, onde a claridade passa entre eles.
 */
const rollField = () => {
  const body: Box[] = []
  const belly: Box[] = []
  const rim: Box[] = []
  for (let j = 0; j < 14; j++) {
    const d = 1 + j * 0.24
    const y = 352 - 370 / d
    const len = 320 / d
    const h = 50 / d
    for (let x = -len * 0.4 + noise(j * 3.3) * len * 0.5; x < W + len * 0.4; x += len * (0.7 + noise(j * 31 + x) * 0.35)) {
      const l = len * (0.75 + noise(j * 17 + x) * 0.5)
      const ry = h * (0.4 + noise(j * 19 + x) * 0.2)
      const cy = y + (noise(j * 23 + x) - 0.5) * h * 0.6
      body.push([x, cy, l * 0.55, ry * 1.5])
      belly.push([x + l * 0.04, cy + ry * 0.7, l * 0.42, ry * 0.8])
      if (noise(j * 29 + x) < 0.55) rim.push([x - l * 0.08, cy - ry * 0.85, l * 0.3, ry * 0.45])
    }
  }
  return { body, belly, rim }
}
const ROLLS = rollField()
// Rasgo no teto, perto do sol escondido, deixando ver um azul desbotado, e a borda clara dos rolos em volta dele.
const GAP: Box[] = [[452, 54, 56, 11], [492, 58, 34, 8], [420, 58, 30, 7]]
const GAP_RIM: Box[] = [[456, 44, 52, 5], [470, 66, 46, 4]]
/*
 * Faixas de nuvem de neve (yuki-gumo), mais escuras e baixas que o teto, de barriga rasgada: sobre as serras de Kitayama,
 * à direita do pavilhão, e sobre o Kinugasa, onde a neve cai no cume. Delas descem as cortinas de neve, levemente
 * inclinadas pelo vento de noroeste, com as estrias da neve caindo.
 */
const SNOW_BANDS: Box[] = [[600, 1000, 176, 30], [880, 1340, 156, 40], [60, 520, 114, 30], [380, 760, 146, 16]]
const SNOW_PUFFS = SNOW_BANDS.flatMap((b, i) => along(b, 26, i * 71 + 1600))
const SNOW_CORES = SNOW_BANDS.map(([x0, x1, y, h], i) => strip([x0 + 40, x1 - 40, y, h * 0.55], i * 61 + 1700, 0.9, 16)).join('')
const CURTAINS = SNOW_BANDS.slice(0, 3).flatMap(([x0, x1, y, h], i) => Array.from({ length: 3 }, (_, k) => {
  const w = (x1 - x0) * (0.14 + noise(i * 5 + k) * 0.12)
  const x = x0 + (x1 - x0) * (0.16 + k * 0.28) + (noise(i * 7 + k) - 0.5) * 40
  return { x, w, top: y + h * 0.2 }
}))
// Cada cortina são véus altos e esfumados, o de baixo deslocado com o vento, mais ralos à medida que a neve desce.
const CURTAIN_VEILS = CURTAINS.flatMap(({ x, w, top }): Box[] => [[x + w / 2 + 6, top + 50, w * 0.55, 62], [x + w / 2 + 18, top + 120, w * 0.5, 56]])
const CURTAIN_STREAKS = CURTAINS.flatMap(({ x, w, top }, i) => Array.from({ length: 22 }, (_, k) => {
  const u = noise(i * 53 + k)
  const y0 = top + 4 + noise(i * 59 + k) * 30
  return `M${num(x + u * w)} ${num(y0)}l${num(6 + u * 6)} ${num(40 + noise(i * 61 + k) * 50)}`
})).join('')
// Farrapos baixos (fractus) que correm por baixo das faixas de neve, escuros contra o teto claro.
const SCUD: Box[] = [[700, 820, 206, 10], [960, 1100, 194, 12], [1160, 1260, 200, 9], [180, 300, 146, 8], [420, 520, 176, 8]]
const SCUD_PUFFS = SCUD.flatMap((b, i) => along(b, 14, i * 37 + 1800))

/*
 * As nuvens baixas, para o lago desenhar o reflexo delas a partir delas mesmas. Montes (cúmulos, a torre e o congesto)
 * vão como [x, base, largura, altura]; faixas (macias, kasumi, neve, farrapos) como [x0, x1, y, altura]; flocos e rolos
 * como elipses [x, y, rx, ry]. Cada grupo leva o quanto aparece em cada estação.
 */
export const LOW_CLOUDS = {
  heaps: [
    ...CUMULUS_BOXES.map((box) => ({ box, shown: SHOWN.cumuli })),
    { box: [530, 277, 250, 240] as Box, shown: SHOWN.tower },
    { box: [944, 252, 112, 118] as Box, shown: SHOWN.tower },
  ],
  bands: [
    ...SOFT.map((box) => ({ box, shown: SHOWN.soft })),
    ...KASUMI.map((box) => ({ box, shown: SHOWN.kasumi })),
    ...[...SNOW_BANDS, ...SCUD].map((box) => ({ box, shown: SHOWN.snow })),
  ],
  puffs: [
    { items: SHEEP.map(([x, y, r]): Box => [x, y, r, r * 0.7]), shown: SHOWN.sheep },
    { items: ROLLS.body, shown: SHOWN.deck },
  ],
}

/*
 * Aves, desenhadas com a cabeça para a direita (x positivo) e vistas de baixo; as asas são simétricas em torno do corpo,
 * então a batida é só encolher a altura delas (a asa que sobe ou desce encurta em perspectiva).
 *
 * Andorinha-das-chaminés (tsubame): asas em foice, cauda funda em forquilha com as duas penas longas, garganta ferrugem e
 * ventre claro.
 */
const SWALLOW = {
  body: 'M7 0C6.4 -1.2 4.6 -1.7 2 -1.6C-1 -1.5 -3.6 -1.1 -5.4 -0.6L-13 -3.4L-7.6 0L-13 3.4L-5.4 0.6C-3.6 1.1 -1 1.5 2 1.6C4.6 1.7 6.4 1.2 7 0Z',
  wings: pair([[2.6, -1], [1.2, -5], [-1.6, -9], [-6, -12.8], [-9.4, -13.8], [-6, -10.2], [-3.6, -6], [-2, -1.4]]),
  belly: 'M3.4 -1.1C0.6 -1.1 -2.4 -0.8 -4.2 -0.4L-4.2 0.4C-2.4 0.8 0.6 1.1 3.4 1.1Z',
  throat: 'M7 0C6.4 -1 5.2 -1.3 3.8 -1.3C3.3 -0.5 3.3 0.5 3.8 1.3C5.2 1.3 6.4 1 7 0Z',
}
/*
 * Voo em laço: cada ave fecha uma volta de oito pontos em torno do centro (centro, raios, segundos, tamanho), em laço torto
 * ou em oito; o CSS percorre os pontos (--p0 a --p7) virando o corpo para o rumo de cada trecho (--a0 a --a8,
 * desenrolados para nunca girar pelo lado errado).
 */
const loops = (list: [Pt, Pt, number, number][], seed: number) => list.map(([[cx, cy], [rx, ry], dur, size], i) => {
  const p = Array.from({ length: 8 }, (_, k): Pt => {
    const a = (k / 8) * 2 * Math.PI
    const wob = 0.7 + noise(seed + i * 19 + k) * 0.5
    return [cx + Math.cos(a) * rx * wob, cy + (Math.sin(a) * 0.7 + Math.sin(2 * a) * 0.5 * (i % 2 ? 1 : -1)) * ry * wob]
  })
  const heading = p.map((_, k) => angleOf(p[(k + 7) % 8], p[(k + 1) % 8]))
  const turns = heading.reduce<number[]>((acc, h, k) => [...acc, k ? acc[k - 1] + wrap(h - heading[k - 1]) : h], [])
  const style = Object.fromEntries([
    ...p.map((q, k) => [`--p${k}`, `${num(q[0])}px ${num(q[1])}px`]),
    ...turns.map((a, k) => [`--a${k}`, `${num(a)}deg`]),
    ['--a8', `${num(turns[7] + wrap(heading[0] - heading[7]))}deg`],
    ['animationDuration', `${dur}s`],
    ['animationDelay', `${-noise(seed + i + 77) * dur}s`],
  ]) as CSSProperties
  return { style, size }
})
// Andorinhas caçando insetos no alto, em voltas curtas e rápidas.
const SWALLOW_LOOPS = loops([
  [[480, 112], [160, 44], 7.5, 0.95],
  [[660, 64], [120, 36], 6.2, 0.8],
  [[870, 122], [130, 40], 8.4, 0.9],
  [[350, 70], [100, 30], 5.8, 0.7],
], 0)
/*
 * Andorinhão-do-pacífico (amatsubame), que chega no verão e caça muito mais alto que a andorinha: asas estreitas e longas
 * em foice, cauda curta em forquilha e a garganta clara. Voltas largas no alto, por cima da bigorna.
 */
const SWIFT = {
  body: 'M6 0C5.4 -1 3.6 -1.4 1 -1.4C-2 -1.4 -4 -1 -5 -0.6L-8.6 -2.2L-6.6 0L-8.6 2.2L-5 0.6C-4 1 -2 1.4 1 1.4C3.6 1.4 5.4 1 6 0Z',
  wings: pair([[2, -1], [1.4, -5], [-0.6, -10], [-4, -15], [-7.6, -18], [-5.4, -13.6], [-3, -8], [-1.6, -1.2]]),
  throat: 'M6 0C5.6 -0.8 4.8 -1.1 3.8 -1.1C3.4 -0.4 3.4 0.4 3.8 1.1C4.8 1.1 5.6 0.8 6 0Z',
}
/*
 * Garça-real (aosagi), que pesca no Kyōko-chi e cruza o céu devagar de uma margem a outra: pescoço recolhido em S, bico
 * em adaga para a frente, pernas esticadas para trás da cauda, asas largas e arqueadas com as rêmiges escuras.
 */
const HERON = {
  body: 'M6 0C5 -2 1 -2.8 -3 -2.6C-6 -2.4 -8 -1.4 -9 0C-8 1.4 -6 2.4 -3 2.6C1 2.8 5 2 6 0Z',
  neck: 'M4 -1.8C7 -3.2 9 -2.8 10 -1.2C10.8 -0.2 12.4 0.2 16.4 0.5L11.8 1.2C10.4 1.7 8 2.1 4 1.7Z',
  legs: 'M-8 -0.7L-19 -1M-8 0.7L-19 1',
  wings: pair([[4, -2], [5, -8], [3, -14], [-1, -20], [-5, -24], [-8, -23], [-9, -19], [-8.6, -12], [-7, -6], [-5, -2]]),
  flight: pair([[-1, -20], [-5, -24], [-8, -23], [-9, -19], [-8.6, -12], [-7, -6], [-6, -8], [-6.4, -14], [-4.6, -18.6]]),
}
const SWIFT_LOOPS = loops([
  [[620, 28], [190, 22], 9.5, 0.6],
  [[700, 20], [150, 16], 8, 0.5],
  [[540, 40], [120, 20], 10.5, 0.55],
], 500)

// Milhafre-preto (tobi): asas longas com a mão de penas abertas em dedos e a janela clara na base das primárias, as
// coberteiras mais claras, a cauda comprida em forquilha rasa, barrada, e a cabeça mais clara.
const KITE = {
  body: 'M10 0C9.2 -1.8 6.6 -2.8 3 -2.9C-2 -3 -6.6 -2.4 -9.4 -1.6L-9.4 1.6C-6.6 2.4 -2 3 3 2.9C6.6 2.8 9.2 1.8 10 0Z',
  head: 'M10 0C9.6 -1.2 8.4 -1.8 7 -1.9C6.6 -0.6 6.6 0.6 7 1.9C8.4 1.8 9.6 1.2 10 0Z',
  tail: 'M-8.6 -1.6L-21 -4.6L-19.2 0L-21 4.6L-8.6 1.6Z',
  bars: 'M-12 -2.3V2.3M-15 -3V3M-18 -3.8V3.8',
  wings: pair([
    [5, -2.4], [5.8, -6], [5, -10.4], [3, -14.6], [0.4, -18.6], [-2.6, -22.4], [-4.2, -25.2], [-5.4, -23.4], [-6.6, -25],
    [-7.6, -22.6], [-9, -24], [-9.6, -21.4], [-11.2, -22.2], [-10.6, -18.8], [-9.8, -14.8], [-8.4, -10.8], [-6.6, -7],
    [-4.8, -3.6], [-3.2, -2.4],
  ]),
  windows: pair([[-0.6, -16.4], [-3.2, -20], [-6.8, -20.4], [-8.4, -18], [-6.8, -15.2], [-3.4, -14.6]]),
  coverts: pair([[4.6, -4], [3.6, -9], [1.6, -13], [-2, -11.6], [-3.6, -6.6], [-3.4, -3]]),
}
// Térmicas sobre o pavilhão e sobre o Kinugasa: cada milhafre na sua, em sentidos e ritmos diferentes.
const KITES = [
  { at: [770, 86] as Pt, r: 62, dur: 24, size: 1.2, phase: 0, cw: false },
  { at: [890, 52] as Pt, r: 40, dur: 19, size: 0.85, phase: 0.4, cw: true },
  { at: [330, 104] as Pt, r: 48, dur: 28, size: 0.7, phase: 0.7, cw: false },
]

// Ganso-de-testa-branca (magan), o kari dos poemas de outono: pescoço comprido esticado, a testa branca na base do bico,
// asas longas e largas e as barras escuras da barriga.
const GOOSE = {
  body: 'M4.6 0C3.6 -2.2 -1.6 -3 -6 -2.4C-8.4 -2 -10 -1 -10.6 0C-10 1 -8.4 2 -6 2.4C-1.6 3 3.6 2.2 4.6 0Z',
  neck: 'M3.4 -1C6.4 -0.9 8.6 -0.8 10 -1C11.2 -1.1 12.4 -0.7 13.2 0C12.4 0.7 11.2 1.1 10 1C8.6 0.8 6.4 0.9 3.4 1Z',
  blaze: 'M12 -0.7C12.6 -0.5 13 -0.2 13.2 0C13 0.2 12.6 0.5 12 0.7Z',
  bars: 'M-0.6 -1.8V1.8M-2.8 -2V2M-4.6 -1.6V1.6',
  wings: pair([[2.8, -2], [2.2, -6.4], [0.6, -10.6], [-1.4, -14.4], [-3, -16.2], [-3.8, -14.6], [-4.4, -10.8], [-4.8, -6.6], [-4.6, -2.2]]),
}
/*
 * Dois bandos, nas duas formas que os poemas contam ("sao ni nari, kagi ni nari", ora vara, ora gancho): o de perto em V
 * torto, um braço mais longo que o outro, e um mais longe e mais baixo em fila inclinada, que ondula. O líder vai na
 * frente, e cada ganso bate as asas um pouco depois do da frente.
 */
const SKEINS = [
  {
    birds: [
      [0, 0] as Pt,
      ...[1, 2, 3, 4].map((k): Pt => [-17 * k + noise(k + 900) * 4, -7 * k + noise(k + 901) * 2]),
      ...[1, 2, 3, 4, 5, 6].map((k): Pt => [-16 * k + noise(k + 910) * 4, 6.4 * k + noise(k + 911) * 2]),
    ],
    from: [1440, 58] as Pt, to: [-300, 112] as Pt, dur: 54, delay: 24, size: 0.8,
  },
  {
    birds: Array.from({ length: 8 }, (_, k): Pt => [-15 * k + noise(k + 920) * 3, 4.6 * k + Math.sin(k * 0.9) * 2.4]),
    from: [1400, 128] as Pt, to: [-200, 146] as Pt, dur: 76, delay: 22, size: 0.45,
  },
]

// Corvo-de-bico-grosso (hashibuto-garasu): bico pesado, asas largas de dedos abertos e a cauda em leque arredondado.
const CROW = {
  body: 'M7.6 0C7 -1.5 5.2 -2.4 3 -2.6C-0.4 -2.8 -4 -2.3 -6 -1.7L-6 1.7C-4 2.3 -0.4 2.8 3 2.6C5.2 2.4 7 1.5 7.6 0Z',
  head: 'M6.6 -1.6C8.4 -1.9 10 -1.3 11.4 -0.5L12.8 0.1L11.2 0.6C9.8 1.4 8.2 1.8 6.6 1.6Z',
  tail: 'M-5.4 -1.6C-8 -2.4 -10.8 -3.8 -12.8 -3.4C-14 -1.8 -14 1.8 -12.8 3.4C-10.8 3.8 -8 2.4 -5.4 1.6Z',
  wings: pair([
    [4, -2.2], [4.6, -6], [3.6, -10.2], [1.8, -13.4], [0, -15.8], [-0.9, -14.4], [-1.8, -16], [-2.7, -14.6], [-3.7, -15.8],
    [-4.2, -13.8], [-5.4, -14.4], [-5.2, -11], [-5.6, -7], [-5.2, -3.2], [-4.2, -1.8],
  ]),
}
// Três atravessam devagar, voltando para o pernoite nas matas do Kinugasa (e um no sentido contrário); um rodeia alto.
const CROW_CROSSINGS = [
  { from: [1380, 112] as Pt, to: [-90, 150] as Pt, dur: 26, delay: 8, size: 0.85 },
  { from: [1400, 86] as Pt, to: [-70, 124] as Pt, dur: 31, delay: 19, size: 0.7 },
  { from: [-80, 70] as Pt, to: [1380, 98] as Pt, dur: 36, delay: 5, size: 0.6 },
]
// O bando que se junta antes do pernoite, rodando miúdo sobre o cume do Kinugasa, cada um na sua volta.
const ROOST = Array.from({ length: 7 }, (_, k) => ({
  at: [300 + (noise(k + 950) - 0.5) * 40, 128 + (noise(k + 951) - 0.5) * 16] as Pt,
  r: 16 + noise(k + 952) * 34,
  dur: 9 + noise(k + 953) * 6,
  phase: noise(k + 954),
  cw: k % 3 === 0,
  size: 0.28 + noise(k + 955) * 0.12,
}))

// Degradês radiais das bolotas esfumadas, por nome: cheio no meio, apagando para fora.
const SOFT_FILLS = (s: Season): [string, string][] => [
  ['lit', LIT[s]], ['shade', SHADE[s]], ['deck', '#A0A8B4'], ['belly', '#78808C'], ['rim', '#E4E8EC'], ['gap', '#B2C4D6'], ['snow', '#646A76'],
  ['curtain', '#7C828E'],
]

function SkyDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('kk-sky-dome')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="340">
        <stop offset="0" stopColor={PALETTE.skyTop[s]} />
        <stop offset=".45" stopColor={MID[s]} />
        <stop offset=".8" stopColor={PALETTE.skyLow[s]} />
        <stop offset="1" stopColor={PALETTE.haze[s]} />
      </linearGradient>
      <radialGradient id={def.id('kk-sky-deep')} gradientUnits="userSpaceOnUse" cx="1180" cy="-60" r="760">
        <stop offset="0" stopColor={DEEP[s]} stopOpacity={DEEP_SHOWN[s]} />
        <stop offset="1" stopColor={DEEP[s]} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kk-sky-glow')} gradientUnits="userSpaceOnUse" cx="40" cy="330" r="820">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={GLOW_SHOWN[s]} />
        <stop offset=".5" stopColor={PALETTE.light[s]} stopOpacity={GLOW_SHOWN[s] * 0.35} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kk-sky-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="370">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".55" stopColor={PALETTE.haze[s]} stopOpacity={0.5} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-gold')} gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="360">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0} />
        <stop offset=".6" stopColor={PALETTE.light[s]} stopOpacity={0.35} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0.65} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-kosa')} gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="340">
        <stop offset="0" stopColor="#E6D6B0" stopOpacity={0} />
        <stop offset="1" stopColor="#E6D6B0" stopOpacity={0.3} />
      </linearGradient>
      {/* Nuvens: corpo aceso em cima e sombreado embaixo, luz que apaga para a base, base escura e bigorna. */}
      <linearGradient id={def.id('kk-sky-cloud')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-lit')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".6" stopColor={LIT[s]} stopOpacity={0.7} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.15} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-base')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BASE[s]} stopOpacity={0} />
        <stop offset="1" stopColor={BASE[s]} stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-anvil')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".35" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-shaft')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BASE[s]} stopOpacity={0.6} />
        <stop offset="1" stopColor={BASE[s]} stopOpacity={0} />
      </linearGradient>
      {/* Fibras de cirro: apagam da cabeça (direita) para a cauda. */}
      <linearGradient id={def.id('kk-sky-fiber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0} />
        <stop offset=".55" stopColor={LIT[s]} stopOpacity={0.5} />
        <stop offset="1" stopColor={LIT[s]} />
      </linearGradient>
      {SOFT_FILLS(s).map(([name, color]) => (
        <radialGradient key={name} id={def.id(`kk-sky-soft-${name}`)}>
          <stop offset="0" stopColor={color} />
          <stop offset=".5" stopColor={color} stopOpacity={0.75} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      ))}
      {/* Primavera: as faixas de kasumi, mais densas no meio, e o véu, que rareia para a direita. */}
      <linearGradient id={def.id('kk-sky-kasumi')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".5" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0.4} />
      </linearGradient>
      <linearGradient id={def.id('kk-sky-veil')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0.5} />
        <stop offset=".6" stopColor={LIT[s]} stopOpacity={0.25} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.06} />
      </linearGradient>
      {/* Outono: os raios anticrepusculares, que somem para o alto. */}
      <linearGradient id={def.id('kk-sky-ray')} gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="0" y2="0">
        <stop offset="0" stopColor="#5A6A9C" stopOpacity={0.12} />
        <stop offset="1" stopColor="#5A6A9C" stopOpacity={0.02} />
      </linearGradient>
      {/* Inverno: o sol atrás do teto, com o miolo, e o corpo das faixas de neve. */}
      <radialGradient id={def.id('kk-sky-sun')} gradientUnits="userSpaceOnUse" cx="190" cy="24" r="440">
        <stop offset="0" stopColor="#FFF9EC" stopOpacity={0.75} />
        <stop offset=".35" stopColor="#F8F4EC" stopOpacity={0.3} />
        <stop offset="1" stopColor="#F4F2EE" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kk-sky-sun-core')} gradientUnits="userSpaceOnUse" cx="200" cy="30" r="96">
        <stop offset="0" stopColor="#FFFDF4" stopOpacity={0.6} />
        <stop offset="1" stopColor="#FFFDF4" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kk-sky-snowband')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#959BA6" />
        <stop offset=".6" stopColor="#787E8A" />
        <stop offset="1" stopColor="#5E646E" />
      </linearGradient>
      <radialGradient id={def.id('kk-sky-moon')} cx=".3" cy=".6" r=".8">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#E2E8F2" />
      </radialGradient>
    </defs>
  )
}

// Abóbada: o degradê da estação, o azul fundo no alto à direita e a claridade do lado da luz.
function Dome() {
  const def = useDef()
  return (
    <g>
      <rect width={W} height={H} fill={def.url('kk-sky-dome')} />
      <rect width={W} height={H} fill={def.url('kk-sky-deep')} />
      <rect width={W} height={H} fill={def.url('kk-sky-glow')} />
    </g>
  )
}

// Pinta um volume: corpo em degradê, sombras das dobras, luz no alto e, se tiver, a base escura.
function Mass({ v, s }: { v: Volume; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={v.body} fill={def.url('kk-sky-cloud')} />
      <path d={v.shade} fill={SHADE[s]} opacity={0.42} />
      <path d={v.lit} fill={def.url('kk-sky-lit')} />
      {v.base && <path d={v.base} fill={def.url('kk-sky-base')} />}
    </g>
  )
}

// Bolotas de borda esfumada: cada elipse com o degradê radial dela (o degradê vale para a caixa de cada uma).
function Puffs({ items, fill, opacity }: { items: Box[]; fill: string; opacity?: number }) {
  const def = useDef()
  return (
    <g fill={def.url(`kk-sky-soft-${fill}`)} opacity={opacity}>
      {items.map(([x, y, rx, ry], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} />)}
    </g>
  )
}

// Lua pálida do dia de outono, atrás das escamas.
function Moon({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g transform={`translate(${pt(MOON)}) rotate(-35)`} opacity={SHOWN.moon[s]}>
      <path d={MOON_LIT} fill={def.url('kk-sky-moon')} />
      <path d={MOON_MARIA.map(([x, y, r]) => oval(x, y, r, r * 0.8)).join('')} fill="#B4BED0" opacity={0.45} />
      <path d={`M0 ${-MOON_R}A${MOON_R * 0.15} ${MOON_R} 0 0 1 0 ${MOON_R}`} fill="none" stroke={PALETTE.skyTop[s]} strokeWidth={1.2} opacity={0.4} />
    </g>
  )
}

// Raios anticrepusculares da tarde de outono, convergindo para a frente e para baixo.
function Rays({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.rays[s]}>
      <path d={RAYS.filter((_, k) => k % 2).join('')} fill={def.url('kk-sky-ray')} />
      <path d={RAYS.filter((_, k) => k % 2 === 0).join('')} fill={PALETTE.light[s]} opacity={0.08} />
    </g>
  )
}

/*
 * Teto de inverno: os rolos de estratocúmulo (corpo, barriga escura, franja clara), o sol difuso atrás deles, mais forte
 * à esquerda, que clareia os rolos em volta, e o rasgo com o azul desbotado.
 */
function Deck({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.deck[s]}>
      <Puffs items={ROLLS.body} fill="deck" opacity={0.8} />
      <Puffs items={ROLLS.belly} fill="belly" opacity={0.5} />
      <Puffs items={ROLLS.rim} fill="rim" opacity={0.7} />
      <rect width={W} height={360} fill={def.url('kk-sky-sun')} />
      <rect width={W} height={360} fill={def.url('kk-sky-sun-core')} />
      <Puffs items={GAP} fill="gap" />
      <Puffs items={GAP_RIM} fill="rim" />
    </g>
  )
}

// Faixas de neve: as cortinas e as estrias, o miolo denso e as bolotas escuras da faixa, e os farrapos que correm embaixo.
function SnowBands({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.snow[s]}>
      <Puffs items={CURTAIN_VEILS} fill="curtain" opacity={0.55} />
      <path d={CURTAIN_STREAKS} fill="none" stroke="#E6EAF0" strokeWidth={0.6} opacity={0.12} />
      <path d={SNOW_CORES} fill={def.url('kk-sky-snowband')} opacity={0.6} />
      <Puffs items={soft(SNOW_PUFFS, 0, 0.1, 1.9, 0.9)} fill="snow" opacity={0.75} />
      <Puffs items={soft(SNOW_PUFFS, -0.2, -0.45, 1.2, 0.4)} fill="rim" opacity={0.35} />
      <g className={drift(SHOWN.snow[s])} style={{ '--drift': '-26px', '--dur': '38s' } as CSSProperties}>
        <Puffs items={soft(SCUD_PUFFS, 0, 0, 1.8, 0.8)} fill="snow" opacity={0.6} />
      </g>
    </g>
  )
}

// Véu de cirrostrato da primavera, com as fibras de gelo esfumadas.
function Veil({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.veil[s]}>
      <path d={VEIL} fill={def.url('kk-sky-veil')} />
      <Puffs items={VEIL_WISPS} fill="lit" opacity={0.4} />
    </g>
  )
}

// Nuvens macias da primavera: sombra rala embaixo, corpo e miolo claro, sem contorno.
function Soft({ s }: { s: Season }) {
  return (
    <g opacity={SHOWN.soft[s]}>
      <Puffs items={soft(SOFT_PUFFS, 0.15, 0.4, 1.9, 0.85)} fill="shade" opacity={0.35} />
      <Puffs items={soft(SOFT_PUFFS, 0, 0, 1.7, 0.8)} fill="lit" opacity={0.75} />
      <Puffs items={soft(SOFT_PUFFS, -0.15, -0.2, 1, 0.45)} fill="lit" />
    </g>
  )
}

// Cirros em fios: o véu esfumado da espinha, as fibras grossas e esfumadas, as finas e nítidas, e os rastros de gelo que caem das cabeças.
function Cirrus({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.cirrus[s]} fill="none" strokeLinecap="round">
      <g className={drift(SHOWN.cirrus[s])} style={{ '--drift': '34px', '--dur': '46s' } as CSSProperties}>
        {CIRRUS.map(({ wide, thin, trails, wisps, ang }, k) => (
          <g key={k} stroke={def.url('kk-sky-fiber')}>
            <g fill={def.url('kk-sky-soft-lit')} stroke="none" opacity={0.35}>
              {wisps.map(([x, y, rx, ry], w) => <ellipse key={w} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} transform={`rotate(${ang} ${num(x)} ${num(y)})`} />)}
            </g>
            <path d={wide} strokeWidth={4} opacity={0.3} />
            <path d={thin} strokeWidth={1.1} opacity={0.45} />
            <path d={trails} stroke={LIT[s]} strokeWidth={1.8} opacity={0.22} />
          </g>
        ))}
      </g>
    </g>
  )
}

// Céu de escamas do outono: o véu esfumado das manchas, o corpo macio dos flocos, a sombra embaixo e a luz em cima.
function Scales({ s }: { s: Season }) {
  return (
    <g opacity={SHOWN.scales[s]}>
      <Puffs items={SCALE_PATCHES.map(([x, y, rx, ry]) => [x, y, rx * 0.95, ry * 0.85])} fill="lit" opacity={0.2} />
      <Puffs items={SCALES.map(([x, y, rx, ry]) => [x, y, rx * 1.3, ry * 1.25])} fill="lit" opacity={0.85} />
      <Puffs items={SCALES.filter(([, , rx]) => rx > 3).map(([x, y, rx, ry]) => [x + rx * 0.1, y + ry * 0.5, rx, ry * 0.7])} fill="shade" opacity={0.4} />
      <Puffs items={SCALES.filter(([, , rx]) => rx > 4).map(([x, y, rx, ry]) => [x - rx * 0.15, y - ry * 0.3, rx * 0.6, ry * 0.45])} fill="lit" />
    </g>
  )
}

/*
 * Cumulonimbo do verão: a cortina de chuva por baixo, a bigorna com o relevo do topo, a barriga na sombra, os fios de
 * gelo, a ponta desfiada, a pluma e as mamas; na frente dela a torre, o topo que a fura com o capuz e, à direita, o
 * cúmulo-congesto.
 */
function Thunderhead({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.tower[s]}>
      <path d={SHAFT} fill={def.url('kk-sky-shaft')} />
      <path d={SHAFT_STREAKS} fill="none" stroke={BASE[s]} strokeWidth={0.8} opacity={0.35} />
      <path d={ANVIL} fill={def.url('kk-sky-anvil')} />
      <Puffs items={ANVIL_RELIEF} fill="lit" opacity={0.9} />
      <Puffs items={ANVIL_FRAY} fill="lit" opacity={0.8} />
      <path d={ANVIL_SHADOW} fill={SHADE[s]} opacity={0.55} />
      <Puffs items={ANVIL_UNDER} fill="shade" opacity={0.7} />
      <g fill="none" strokeLinecap="round">
        <path d={ANVIL_FIBERS.filter((_, k) => k % 2).join('')} stroke={LIT[s]} strokeWidth={1.6} opacity={0.5} />
        <path d={ANVIL_FIBERS.filter((_, k) => k % 2 === 0).join('')} stroke={SHADE[s]} strokeWidth={1} opacity={0.3} />
        <path d={PLUME} stroke={LIT[s]} strokeWidth={2} opacity={0.35} />
        <path d={ANVIL_FALL} stroke={SHADE[s]} strokeWidth={2.2} opacity={0.3} />
      </g>
      <Puffs items={soft(MAMMA, 0, 0.2, 2.2, 1.3)} fill="shade" opacity={0.45} />
      <Mass v={TOWER} s={s} />
      <Puffs items={ANVIL_ROOT} fill="lit" opacity={0.85} />
      <Mass v={OVERSHOOT} s={s} />
      <path d={PILEUS} fill={LIT[s]} opacity={0.65} />
      <Mass v={CONGESTUS} s={s} />
    </g>
  )
}

// Cúmulos de bom tempo: os de longe parados, os de perto derivando para leste, com os fiapos soltos das bases.
function Cumuli({ s }: { s: Season }) {
  return (
    <g opacity={SHOWN.cumuli[s]}>
      {CUMULI.slice(3).map((v, k) => <Mass key={k} v={v} s={s} />)}
      <g className={drift(SHOWN.cumuli[s])} style={{ '--drift': '30px', '--dur': '60s' } as CSSProperties}>
        {CUMULI.slice(0, 3).map((v, k) => <Mass key={k} v={v} s={s} />)}
        <path d={FRACTUS} fill={MIDTONE[s]} opacity={0.6} />
      </g>
    </g>
  )
}

// Nuvens-carneiro do outono: a sombra embaixo de cada floco, o corpo e a luz da tarde em cima.
function Sheep({ s }: { s: Season }) {
  return (
    <g opacity={SHOWN.sheep[s]}>
      <Puffs items={soft(SHEEP, 0.12, 0.4, 2.1, 0.75)} fill="shade" opacity={0.5} />
      <Puffs items={soft(SHEEP, 0, 0, 2, 0.8)} fill="lit" opacity={0.6} />
      <Puffs items={soft(SHEEP, -0.18, -0.25, 1.2, 0.42)} fill="lit" opacity={0.75} />
    </g>
  )
}

// Kasumi da primavera: as faixas e a borda clara de cada uma; as três de cima derivam devagar.
function Kasumi({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={SHOWN.kasumi[s]}>
      {KASUMI_BANDS.slice(3).map((d, k) => <path key={k} d={d} fill={def.url('kk-sky-kasumi')} />)}
      <g className={drift(SHOWN.kasumi[s])} style={{ '--drift': '-40px', '--dur': '52s' } as CSSProperties}>
        {KASUMI_BANDS.slice(0, 3).map((d, k) => <path key={k} d={d} fill={def.url('kk-sky-kasumi')} />)}
      </g>
      <path d={KASUMI_LIGHT} fill={LIT[s]} opacity={0.3} />
    </g>
  )
}

// Perspectiva aérea: a névoa da estação engole as nuvens perto do horizonte; no outono a tarde doura essa faixa, e na
// primavera a poeira amarela (kōsa) que o vento traz do continente a deixa leitosa.
function Horizon({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <rect y={140} width={W} height={H - 140} fill={def.url('kk-sky-haze')} opacity={HAZE_SHOWN[s]} />
      <rect y={140} width={W} height={H - 140} fill={def.url('kk-sky-gold')} opacity={SHOWN.gold[s]} />
      <rect y={100} width={W} height={H - 100} fill={def.url('kk-sky-kosa')} opacity={on(s, 0)} />
    </g>
  )
}

/*
 * Voo em círculo num plano horizontal visto de baixo e de lado: o vaivém de x e o de y, defasados de um quarto, fazem a
 * volta; o corpo gira com o rumo; o grupo de fora achata tudo (flat) como a perspectiva achata o círculo.
 */
function Orbit({ at, r, dur, phase, cw, flat, children }: { at: Pt; r: number; dur: number; phase: number; cw: boolean; flat: number; children: ReactNode }) {
  const lag = -phase * dur
  return (
    <g transform={`translate(${pt(at)}) scale(1 ${flat})`}>
      <g className="kk-sky-orbit-x" style={{ '--r': `${r}px`, animationDuration: `${dur / 2}s`, animationDelay: `${lag}s` } as CSSProperties}>
        <g className="kk-sky-orbit-y" style={{ animationDuration: `${dur / 2}s`, animationDelay: `${lag - dur * (cw ? 0.75 : 0.25)}s` }}>
          <g className="kk-sky-turn" style={{ '--turn0': cw ? '-90deg' : '90deg', '--turn1': cw ? '270deg' : '-270deg', animationDuration: `${dur}s`, animationDelay: `${lag}s` } as CSSProperties}>
            {children}
          </g>
        </g>
      </g>
    </g>
  )
}

// Travessia em linha reta, de fora a fora do quadro; o atraso negativo já abre a cena com as aves no meio do caminho.
function Cross({ from, to, dur, delay, children }: { from: Pt; to: Pt; dur: number; delay: number; children: ReactNode }) {
  const style = { '--from': `${from[0]}px ${from[1]}px`, '--to': `${to[0]}px ${to[1]}px`, animationDuration: `${dur}s`, animationDelay: `${-delay}s` }
  return (
    <g className="kk-sky-cross" style={style as CSSProperties}>
      <g transform={to[0] < from[0] ? 'scale(-1 1)' : undefined}>{children}</g>
    </g>
  )
}

// Andorinhas da primavera, em voltas rápidas, batendo as asas aos arrancos entre os planeios.
function Swallows({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0)}>
      {SWALLOW_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="kk-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <path className="kk-sky-swallow" d={SWALLOW.wings} fill="#1C2030" style={{ animationDelay: `${-k * 0.37}s` }} />
            <path d={SWALLOW.body} fill="#232838" />
            <path d={SWALLOW.belly} fill="#E6DCCC" />
            <path d={SWALLOW.throat} fill="#8A3C26" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Milhafres do verão planando nas térmicas, sem bater as asas; só a cauda torce para governar.
function Kites({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {KITES.map(({ size, ...orbit }, k) => (
        <Orbit key={k} flat={0.6} {...orbit}>
          <g transform={`scale(${size})`}>
            <path d={KITE.wings} fill="#3E3028" />
            <path d={KITE.coverts} fill="#56443A" />
            <path d={KITE.windows} fill="#8C7C6C" opacity={0.8} />
            <g className="kk-sky-tail" style={{ animationDelay: `${-k * 1.3}s` }}>
              <path d={KITE.tail} fill="#4A3A2E" />
              <path d={KITE.bars} fill="none" stroke="#2E241E" strokeWidth={0.5} />
            </g>
            <path d={KITE.body} fill="#4E3E30" />
            <path d={KITE.head} fill="#8A7A66" />
          </g>
        </Orbit>
      ))}
    </g>
  )
}

// Andorinhões do verão, voltas largas bem no alto, batendo as asas em rajadas curtas.
function Swifts({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {SWIFT_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="kk-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <path className="kk-sky-swallow" d={SWIFT.wings} fill="#2A2622" style={{ animationDuration: '0.9s', animationDelay: `${-k * 0.29}s` }} />
            <path d={SWIFT.body} fill="#2E2A26" />
            <path d={SWIFT.throat} fill="#D8D2C8" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Garça-real da primavera e do verão, atravessando sobre o lago com batidas lentas e fundas.
function Heron({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 1)}>
      <Cross from={[-60, 150]} to={[1360, 118]} dur={46} delay={30}>
        <g transform="scale(0.9)">
          <g className="kk-sky-flap" style={{ '--flap': 0.35, animationDuration: '0.75s' } as CSSProperties}>
            <path d={HERON.wings} fill="#7C8088" />
            <path d={HERON.flight} fill="#3C3E44" />
          </g>
          <path d={HERON.legs} fill="none" stroke="#4A4A4E" strokeWidth={0.8} strokeLinecap="round" />
          <path d={HERON.body} fill="#8C9098" />
          <path d={HERON.neck} fill="#A2A6AC" />
        </g>
      </Cross>
    </g>
  )
}

// Gansos do outono, os dois bandos atravessando para sudoeste.
function Geese({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 2)}>
      {SKEINS.map(({ birds, size, ...cross }, j) => (
        <Cross key={j} {...cross}>
          <g transform={`scale(${size})`}>
            {birds.map(([x, y], k) => (
              <g key={k} transform={`translate(${pt([x, y])})`}>
                <path className="kk-sky-flap" d={GOOSE.wings} fill="#4A4440" style={{ animationDuration: '0.46s', animationDelay: `${num(-Math.hypot(x, y) * 0.005 - j * 0.2)}s` }} />
                <path d={GOOSE.body} fill="#3C3734" />
                <path d={GOOSE.bars} fill="none" stroke="#24201E" strokeWidth={0.7} />
                <path d={GOOSE.neck} fill="#36312E" />
                <path d={GOOSE.blaze} fill="#EDE6DA" />
              </g>
            ))}
          </g>
        </Cross>
      ))}
    </g>
  )
}

// Um corvo: asas que batem devagar e fundo, corpo, cauda em leque e o bico pesado.
function Crow({ beat, delay }: { beat: number; delay: number }) {
  return (
    <g>
      <path className="kk-sky-flap" d={CROW.wings} fill="#18181C" style={{ '--flap': 0.4, animationDuration: `${beat}s`, animationDelay: `${-delay}s` } as CSSProperties} />
      <path d={CROW.tail} fill="#1C1C22" />
      <path d={CROW.body} fill="#141418" />
      <path d={CROW.head} fill="#101014" />
    </g>
  )
}

// Corvos do inverno: os que atravessam, o que rodeia alto e o bando que se junta sobre o Kinugasa.
function Crows({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      {CROW_CROSSINGS.map(({ size, ...cross }, k) => (
        <Cross key={k} {...cross}>
          <g transform={`scale(${size})`}>
            <Crow beat={0.36 + k * 0.05} delay={k * 0.2} />
          </g>
        </Cross>
      ))}
      <Orbit at={[440, 126]} r={38} dur={16} phase={0.2} cw flat={0.55}>
        <g transform="scale(0.6)">
          <Crow beat={0.42} delay={0} />
        </g>
      </Orbit>
      {ROOST.map(({ size, ...orbit }, k) => (
        <Orbit key={k} flat={0.45} {...orbit}>
          <g transform={`scale(${num(size)})`}>
            <Crow beat={0.3 + k * 0.02} delay={k * 0.13} />
          </g>
        </Orbit>
      ))}
    </g>
  )
}

/*
 * Céu inteiro, do fundo para a frente: abóbada, teto de inverno, véus e cirros altos, lua e escamas, os raios, o
 * cumulonimbo e as faixas de neve atrás das serras, as nuvens de meia altura, o kasumi baixo, a névoa do horizonte por
 * cima de tudo isso e, na frente, as aves da estação.
 */
export function Sky({ s }: { s: Season }) {
  return (
    <g>
      <SkyDefs s={s} />
      <Dome />
      <Deck s={s} />
      <Veil s={s} />
      <Moon s={s} />
      <Cirrus s={s} />
      <Scales s={s} />
      <Rays s={s} />
      <Thunderhead s={s} />
      <SnowBands s={s} />
      <Soft s={s} />
      <Cumuli s={s} />
      <Sheep s={s} />
      <Kasumi s={s} />
      <Horizon s={s} />
      <g className="place-day">
        <Swallows s={s} />
        <Heron s={s} />
        <Swifts s={s} />
        <Kites s={s} />
        <Geese s={s} />
        <Crows s={s} />
      </g>
    </g>
  )
}
