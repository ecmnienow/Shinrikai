import type { CSSProperties, ReactNode } from 'react'
import { add, angleOf, at, blob, frame, noise, num, polar, pt, useDef, wrap, type Pt } from '../../battle/art'
import { H, HILL_LINE, HORIZON, lineAt, PALETTE, W, type Season } from './layout'

/**
 * Céu do Kiyomizu-dera, visto do Okunoin olhando para noroeste, por cima do salão, para a bacia de Quioto e as montanhas
 * do oeste (Atago, Arashiyama, Nishiyama). O retângulo cobre a tela inteira, mas o céu só aparece no alto e à esquerda:
 * acima do pé das montanhas (HORIZON) em x < ~700, por cima do telhado do salão (que sobe até y ~ 100 em x 500..1000) e
 * numa cunha estreita acima da mata do monte Otowa (HILL_LINE) à direita. O pagode (x ~ 226) fura o céu até y ~ 150.
 * Por isso quase tudo fica em x 0..760, y 0..260, com um resto no alto à direita.
 *
 * A luz: na primavera e no verão o sol está alto, atrás e à esquerda de quem olha (fora do quadro, no canto de cima à
 * esquerda), e as nuvens recebem a luz pela esquerda e por cima. No outono a cena é de fim de tarde e a vista dá para o
 * poente: o disco fica baixo, à esquerda do pagode, e as nuvens ficam em contraluz, com a barriga acesa. No inverno o sol
 * é só um disco pálido atrás do teto, na fresta.
 *
 * A cena é congelada na troca de estação, então só a estação da vez é montada:
 * - primavera: céu lavado (hana-gumori), o véu de cirrostrato com o halo (higasa), cúmulos macios e as faixas rosadas de
 *   kasumi sobre a bacia; andorinhas, garças-brancas subindo do Kamo, os pombos do templo;
 * - verão: azul fundo e o nyūdōgumo crescendo sobre as montanhas do oeste, com o capuz; ao longe uma bigorna com a cortina
 *   do aguaceiro (yūdachi) e o relâmpago; andorinhas, andorinhões (amatsubame) no alto, garças, pombos;
 * - outono: o sol baixo com a auréola e os raios, barras de estrato em contraluz, o céu de escamas (uroko-gumo), cirros,
 *   o rastro velho de um avião e um novo passando; os corvos voltando ao monte, a garça-real;
 * - inverno: teto de rolos cinzentos, a fresta clara com o disco e a escada de luz, as faixas de nuvem de neve com as
 *   cortinas caindo sobre o Atago; as gaivotas (yurikamome) do Kamo subindo em coluna para voltar ao lago Biwa, patos,
 *   corvos.
 * Os milhafres (tobi) rodam sobre Higashiyama o ano inteiro.
 *
 * Nuvens de contorno firme (cúmulos) são caminhos; as macias (véus, escamas, teto, neve, bruma) são elipses com degradê
 * radial que apaga para fora, o que esfuma a borda sem filtro de desfoque.
 */

// Horizonte de verdade, um pouco abaixo do pé das montanhas: as camadas de nuvem convergem para ele em perspectiva.
const HZ = HORIZON + 8
// Meio do degradê, entre PALETTE.skyTop (no alto) e PALETTE.skyLow (rente às montanhas).
const MID = ['#C2D0E6', '#6A9CD6', '#A4B2D2', '#B4BAC6']
// Azul mais fundo no alto à direita, longe do sol, por cima do monte; o teto de inverno não tem.
const DEEP = ['#7CA0CE', '#1F58A4', '#3C62A8', '#8E98A8']
const DEEP_SHOWN = [0.4, 0.75, 0.6, 0]
// Onde o sol está em cada estação (nas duas primeiras, fora do quadro), a cor e o alcance da claridade em volta dele.
const SUN: Pt[] = [[-60, -100], [-120, -220], [104, 176], [300, 94]]
const GLOW = ['#FFF6EA', '#FFFFF4', '#FFD08A', '#FBF6EC']
const GLOW_R = [640, 600, 480, 210]
const GLOW_SHOWN = [0.8, 0.6, 0.95, 0.75]
// Claridade da bacia, onde o céu desce até as montanhas, e a névoa por cima das nuvens baixas (perspectiva aérea).
const BASIN_SHOWN = [0.95, 0.5, 0.85, 0.7]
const HAZE_SHOWN = [1, 0.5, 0.8, 0.7]
// Arrebol do poente (akane): a faixa rosa-alaranjada rente às montanhas, só no outono.
const BLUSH = '#F09A6C'

// Nuvens: a luz, o meio-tom, a sombra das dobras e a base, por estação (leitosas na primavera, brancas no verão, creme e
// malva em contraluz no outono, cinza no inverno).
const LIT = ['#FFF8F4', '#FFFFFF', '#FFE6B4', '#E4E8EE']
const MIDTONE = ['#F2E6EC', '#E6EEF8', '#F2BC92', '#B8BEC8']
const SHADE = ['#CEC2D4', '#8EA4C6', '#9C7A92', '#808894']
const BASE = ['#B2AAC0', '#6880A6', '#7A6484', '#5E6672']

// Bolota (centro, raio) e elipse esfumada ou faixa (x, y, rx, ry ou x0, x1, y, altura).
type Puff = [number, number, number]
type Box = [number, number, number, number]
type Volume = { body: string; shade: string; lit: string; glint: string; base: string }

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno fechado e macio pelos pontos: cada um vira o controle de uma quadrática entre os meios dos vizinhos.
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
// Polígono (asas das aves, com as penas em ponta); ky = -1 espelha para o outro lado do corpo.
const poly = (p: Pt[], ky = 1) => `M${p.map(([x, y]) => pt([x, y * ky])).join('L')}Z`
const pair = (p: Pt[]) => poly(p) + poly(p, -1)
// Riscos soltos espelhados nos dois lados do corpo (barras das penas, dedos da asa).
const ticks = (p: [Pt, Pt][]) => [1, -1].map((ky) => p.map(([a, b]) => `M${pt([a[0], a[1] * ky])}L${pt([b[0], b[1] * ky])}`).join('')).join('')
// Lente achatada (base de nuvem, capuz): corda de largura w em y, barriga h para cima. Todos os contornos de nuvem giram
// no mesmo sentido: com a regra nonzero, sentidos opostos abririam buracos onde se cruzam.
const lens = (x: number, y: number, w: number, h: number) =>
  `M${num(x + w / 2)} ${num(y)}Q${num(x)} ${num(y + h * 0.35)} ${num(x - w / 2)} ${num(y)}Q${num(x)} ${num(y - h)} ${num(x + w / 2)} ${num(y)}Z`
// Elipse em dois arcos, para as bolotas miúdas (o contorno irregular do blob não se veria e pesaria no desenho).
const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x + rx)} ${num(y)}Z`
// Bolota deslocada (dx, dy em raios) e escalada por k.
const bubble = ([x, y, r]: Puff, k: number, dx: number, dy: number, seed: number) =>
  r * k < 11 ? oval(x + dx * r, y + dy * r, r * k, r * k * 0.88) : blob([x + dx * r, y + dy * r], r * k, r * k * 0.88, seed, 0.18)
// Elipses esfumadas a partir das bolotas: deslocadas (dx, dy) e esticadas (kx, ky), tudo em raios.
const soft = (ps: Puff[], dx: number, dy: number, kx: number, ky: number): Box[] => ps.map(([x, y, r]) => [x + dx * r, y + dy * r, r * kx, r * ky])
// Fatia de luz que sai de from no ângulo a, com meia abertura w graus.
const wedge = (from: Pt, a: number, w: number, len: number) => `M${pt(from)}L${pt(add(from, polar(len, a - w)))}L${pt(add(from, polar(len, a + w)))}Z`

// Faixa comprida de x0 a x1 em torno de y, com altura h no meio, afinando nas pontas; rag deixa as bordas rasgadas.
const strip = ([x0, x1, y, h]: Box, seed: number, rag = 0.5, n = 12) => {
  const edge = (k: number) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n
    return [x0 + (x1 - x0) * u, y + k * (h / 2) * Math.sin(u * Math.PI) ** 0.5 * (1 - rag / 2 + noise(seed + i * 2 + k) * rag)]
  })
  return smooth([...edge(-1), ...edge(1).reverse()])
}
// Bolotas ao longo de uma faixa (x0, x1, y, altura), uma a cada step px, para as nuvens compridas e macias.
const along = ([x0, x1, y, h]: Box, step: number, seed: number): Puff[] => {
  const n = Math.max(1, Math.round((x1 - x0) / step))
  return Array.from({ length: n }, (_, k): Puff => {
    const u = (k + 0.5) / n
    return [x0 + (x1 - x0) * u + (noise(seed + k) - 0.5) * step * 0.6, y + (noise(seed + k * 3) - 0.5) * h * 0.4, h * (0.35 + Math.sin(u * Math.PI) ** 0.6 * 0.4) * (0.8 + noise(seed + k * 7) * 0.4)]
  })
}
// Ruído de valor suave (células de size px): manchas e falhas de borda macia, sem o padrão regular do seno.
const smoothNoise = (x: number, y: number, size: number, seed: number) => {
  const [gx, gy] = [x / size, y / size]
  const [ix, iy] = [Math.floor(gx), Math.floor(gy)]
  const [fx, fy] = [(gx - ix) ** 2 * (3 - 2 * (gx - ix)), (gy - iy) ** 2 * (3 - 2 * (gy - iy))]
  const cell = (i: number, j: number) => noise(seed + (ix + i) * 57 + (iy + j) * 131)
  return (cell(0, 0) * (1 - fx) + cell(1, 0) * fx) * (1 - fy) + (cell(0, 1) * (1 - fx) + cell(1, 1) * fx) * fy
}

/*
 * Volume de uma nuvem de bolotas com a luz pela esquerda e por cima: o corpo, a sombra embaixo à direita de cada bolota,
 * a luz em cima à esquerda, o brilho miúdo das cristas e, se a base for chata (flat: centro, base e largura), a lente que
 * a apara e a escurece.
 */
const volume = (ps: Puff[], seed: number, flat?: [number, number, number]): Volume => ({
  body: ps.map((p, k) => bubble(p, 1, 0, 0, seed + k)).join('') + (flat ? lens(flat[0], flat[1], flat[2] * 0.66, ps[0][2] * 0.7) : ''),
  shade: ps.map((p, k) => bubble(p, 0.62, 0.3, 0.32, seed + k + 300)).join(''),
  lit: ps.map((p, k) => bubble(p, 0.66, -0.2, -0.24, seed + k + 600)).join(''),
  glint: ps.map((p, k) => bubble(p, 0.3, -0.44, -0.42, seed + k + 900)).join(''),
  base: flat ? lens(flat[0], flat[1], flat[2] * 0.56, ps[0][2] * 0.6) : '',
})
/*
 * Cúmulo de base chata em (x, base), largura w e altura h: colunas de bolotas, mais altas no meio, onde o ruído ergue
 * torres; a bolota de baixo de cada coluna encosta na base, e as de cima vão sendo levadas pelo vento (lean, em raios por
 * andar), que no alto sopra do oeste, da esquerda para a direita.
 */
const heap = (x: number, base: number, w: number, h: number, seed: number, lean = 0.12) => {
  const cols = Math.max(3, Math.round((w / h) * 1.8))
  const step = w / cols
  return Array.from({ length: cols }, (_, i) => {
    const u = ((i + 0.5) / cols) * 2 - 1
    const r = step * (0.6 + noise(seed + i * 3) * 0.22)
    const top = Math.max(r * 1.6, h * (1 - u * u) ** 0.6 * (0.6 + noise(seed + i) * 0.5))
    const rows = Math.max(1, Math.round((top - r * 2) / (r * 0.8)) + 1)
    return Array.from({ length: rows }, (_, k): Puff => [x + (u * w) / 2 + (noise(seed + i * 7 + k) - 0.5) * step * 0.5 + k * r * lean, base - r * (1 - k * 0.07) - k * r * 0.8, r * (1 - k * 0.07)])
  }).flat()
}
// Andares de uma torre (x0, x1, y, raio): bolotas lado a lado em cada andar, tortas pelo ruído e mais altas no meio dele.
const tiers = (list: Box[], seed: number) => list.flatMap(([x0, x1, y, r], j) => {
  const n = Math.max(1, Math.round((x1 - x0) / (r * 1.15)))
  return Array.from({ length: n }, (_, k): Puff => {
    const u = (k + 0.5) / n
    return [x0 + (x1 - x0) * u + (noise(seed + j * 13 + k) - 0.5) * r * 0.5, y + (noise(seed + j * 17 + k) - 0.5) * r * 0.5 - Math.sin(u * Math.PI) * r * 0.35, r * (0.84 + noise(seed + j * 19 + k) * 0.34)]
  })
})
// Couve-flor das torres: bolotas menores no arco de cima de cada uma, que recortam o contorno.
const florets = ([x, y, r]: Puff, seed: number, n = 6): Puff[] => Array.from({ length: n }, (_, k): Puff => {
  const [dx, dy] = polar(r * 0.82, -172 + (160 * k) / (n - 1) + (noise(seed + k) - 0.5) * 18)
  return [x + dx, y + dy, r * (0.28 + noise(seed + k * 3) * 0.16)]
})
// Fiapos de bruma agarrados à crista da mata do Otowa (yamagiri), à direita: n elipses deitadas ao longo de HILL_LINE,
// até lift px acima dela; a mata, que é pintada depois, cobre o que ficar abaixo.
const ridgeMist = (seed: number, n: number, lift: number): Box[] => Array.from({ length: n }, (_, k) => {
  const x = 540 + noise(seed + k) * 760
  return [x, lineAt(HILL_LINE, x) - lift * (noise(seed + k * 3) - 0.25), 26 + noise(seed + k * 5) * 62, 4 + noise(seed + k * 7) * 7]
})

/*
 * Primavera. Véu de cirrostrato: o lençol leitoso do "céu nublado das flores" (hana-gumori), mais denso do lado do sol, à
 * esquerda, com as fibras de gelo esfumadas, deitadas e um pouco tortas pelo vento do alto; perto do horizonte encurtam.
 */
const VEIL = smooth([[-40, -24], [300, -26], [700, -18], [1320, -24], [1320, 70], [1080, 96], [860, 84], [640, 122], [430, 140], [220, 168], [-40, 186]])
const VEIL_FIBERS = Array.from({ length: 56 }, (_, k): Box => {
  const y = 4 + noise(k + 1300) * 170
  const near = 1 - y / HZ
  return [-40 + noise(k + 1301) * 900 * (1 + near * 0.5), y, (50 + noise(k + 1302) * 180) * near, (2.5 + noise(k + 1303) * 5) * near]
})
/*
 * Halo do sol (higasa, "guarda-sol"): o anel de 22° que os cristais do véu acendem em volta do sol, vermelho por dentro e
 * azulado por fora; com o sol fora do quadro, só um arco dele cruza o canto de cima à esquerda. Aviso de chuva para o dia
 * seguinte, que derruba as flores.
 */
const HALO_R = 310
const HALO_RINGS: [number, string, number, number][] = [[-5, '#F2B8A0', 5, 0.26], [0, '#FFF8E8', 7, 0.34], [7, '#D6E4F6', 9, 0.2], [18, '#FFFFFF', 26, 0.08]]
/*
 * Cúmulos macios de bom tempo (x, base, largura, altura): as bases alinham no nível de condensação, que em perspectiva
 * desce para o horizonte; perto (no alto da tela) grandes, longe miúdos e achatados sobre a bacia. Os três primeiros
 * derivam. O último espia por cima do monte, à direita.
 */
const SPRING_BOXES: Box[] = [
  [380, 112, 220, 58], [70, 86, 180, 46], [680, 58, 200, 44],
  [520, 172, 110, 24], [130, 178, 96, 20], [330, 200, 76, 13], [36, 214, 60, 9], [450, 216, 52, 8], [1180, 24, 170, 34],
]
const SPRING_HEAPS = SPRING_BOXES.map(([x, base, w, h], i) => heap(x, base, w, h, i * 41 + 1411))
const SPRING_CUMULI = SPRING_HEAPS.map((ps, i) => volume(ps, i * 59 + 1417, [SPRING_BOXES[i][0], SPRING_BOXES[i][1], SPRING_BOXES[i][2]]))
// A bruma derrete o contorno de cada um: um halo esfumado em volta e por baixo, que funde a base no céu lavado.
const SPRING_BLUR = SPRING_HEAPS.map((ps) => soft(ps.filter((_, k) => k % 2 === 0), 0, 0.3, 1.9, 1.3))
// Estratos altos e ralos em mechas (as nuvens "de algodão desfiado" de abril), entre os cúmulos.
const WISPS: Box[] = [[200, 470, 34, 16], [520, 760, 26, 14], [-20, 180, 138, 12], [250, 420, 150, 10], [560, 700, 128, 9], [820, 1010, 40, 12]]
const WISP_PUFFS = WISPS.flatMap((b, i) => along(b, 9 + b[3] * 0.4, i * 31 + 1500))
const WISP_TAILS = WISPS.flatMap(([, x1, y, h], i) => Array.from({ length: 6 }, (_, k): Box => {
  const len = h * (1.6 + noise(i * 17 + k + 1550) * 2.4)
  return [x1 + len * (0.1 + k * 0.42), y - k * h * 0.07 + (noise(i * 19 + k + 1560) - 0.5) * h * 0.5, len, h * (0.2 - k * 0.026)]
}))
/*
 * Kasumi: a névoa da primavera em faixas compridas e deitadas sobre a bacia e ao pé das montanhas, como nas pinturas
 * yamato-e, rosada pela flor e pela poeira amarela do continente (kōsa); mais grossas embaixo, com a borda de cima acesa.
 * As três de cima derivam.
 */
const KASUMI: Box[] = [
  [60, 440, 176, 12], [300, 700, 190, 11], [-60, 260, 198, 13],
  [120, 560, 212, 16], [-80, 330, 226, 18], [380, 780, 230, 16], [-80, 800, 250, 34],
]
const KASUMI_BANDS = KASUMI.map((b, i) => strip(b, i * 17 + 1603, 0.4))
const KASUMI_LIGHT = KASUMI.map(([x0, x1, y, h], i) => strip([x0 + 40, x1 - 60, y - h * 0.22, h * 0.32], i * 19 + 1605, 0.6)).join('')
const KASUMI_ROSE: Box[] = [[150, 240, 260, 22], [470, 232, 240, 18], [330, 208, 200, 12], [40, 222, 150, 12]]
const SPRING_MIST = ridgeMist(1700, 16, 22)

/*
 * Verão. Nyūdōgumo ("nuvem do monge de cabeça raspada"): o cúmulo congesto das tardes de agosto, que sobe por trás das
 * montanhas do oeste entre o pagode e o salão e se debruça para a direita com o vento do alto. Andares (x0, x1, y, raio),
 * de baixo (a base fica escondida atrás das montanhas e da névoa) para cima, mais os torreões dos ombros.
 */
const NYUDO_CORE = tiers([
  [150, 560, 246, 40], [170, 540, 210, 42], [200, 520, 172, 41], [236, 500, 136, 38], [270, 474, 102, 34], [300, 452, 70, 29],
  [326, 430, 44, 23], [350, 412, 24, 17],
  [468, 560, 150, 25], [486, 548, 122, 20], [500, 534, 100, 14],
  [150, 236, 182, 24], [166, 226, 158, 17],
], 2400)
// Segunda torre, mais nova, entrando pela esquerda do quadro; e a fileira de cúmulos menores atrás da crista, ao longe.
const NYUDO_LEFT_CORE = tiers([[-50, 130, 244, 32], [-40, 112, 214, 31], [-30, 92, 186, 27], [-20, 76, 160, 23], [-8, 60, 138, 18], [6, 46, 120, 13]], 2500)
const crown = (core: Puff[], seed: number, below: number) => volume([...core, ...core.filter(([, y]) => y < below).flatMap((p, i) => florets(p, i * 13 + seed))], seed)
const NYUDO = crown(NYUDO_CORE, 2400, 160)
const NYUDO_LEFT = crown(NYUDO_LEFT_CORE, 2500, 200)
// O capuz (pileus, kasa-gumo) é um arco liso por cima do topo que ainda empurra, atrás da torre (que o fura no meio).
const PILEUS = 'M318 22Q382 -30 446 22Q382 -8 318 22Z'
// Sombra larga no flanco direito de cada torre, longe da luz, e a sombra que o ombro de cima deita no de baixo.
const NYUDO_FLANKS: Box[] = [[470, 196, 70, 66], [444, 128, 44, 46], [416, 70, 26, 30], [528, 136, 26, 30], [96, 204, 34, 44], [60, 150, 20, 26], [330, 232, 150, 22]]
// O topo que ainda cresce incha devagar (CSS), preso pelo pé.
const NYUDO_TOP = crown(tiers([[340, 420, 30, 20], [356, 408, 12, 14]], 2440), 2440, 100)
/*
 * Bigorna ao longe (kanatoko-gumo): um cumulonimbo já maduro sobre Tanba, para lá das montanhas, miúdo e afogado na
 * névoa; o topo esbarra na tropopausa e escorre para os lados em fibras de gelo. Dele pende a cortina do aguaceiro da
 * tarde (yūdachi), torta pelo vento, e lá dentro pisca o relâmpago.
 */
const ANVIL_CORE = tiers([[26, 118, 232, 13], [36, 108, 216, 13], [44, 100, 200, 12], [50, 96, 186, 11]], 2600)
const ANVIL = volume(ANVIL_CORE, 2600)
const ANVIL_TOP = strip([-10, 168, 172, 15], 2611, 0.5, 16)
const ANVIL_FIBERS = Array.from({ length: 14 }, (_, k): Box => [-10 + noise(k + 2620) * 180, 166 + noise(k + 2621) * 10, 16 + noise(k + 2622) * 26, 1.6 + noise(k + 2623) * 2])
const SHOWER = Array.from({ length: 30 }, (_, k) => {
  const x = 34 + noise(k + 2630) * 74
  const len = 14 + noise(k + 2631) * 22
  return `M${num(x)} ${num(236 + noise(k + 2632) * 6)}q${num(-1)} ${num(len * 0.5)} ${num(-len * 0.3)} ${num(len)}`
}).join('')
const SHOWER_VEIL: Box[] = [[72, 250, 40, 16], [58, 258, 30, 10]]
/*
 * Cúmulos de bom tempo (x, base, largura, altura) que o vento traz por cima da bacia: os três primeiros, de perto, derivam;
 * os miúdos alinham as bases rente às montanhas; o último espia por cima do monte.
 */
const SUMMER_BOXES: Box[] = [
  [640, 70, 190, 52], [40, 62, 170, 46], [800, 44, 120, 30],
  [130, 150, 84, 22], [600, 128, 90, 22], [250, 226, 60, 12], [420, 232, 70, 13], [540, 226, 48, 10], [1190, 26, 150, 36],
]
const SUMMER_CUMULI = SUMMER_BOXES.map(([x, base, w, h], i) => volume(heap(x, base, w, h, i * 37 + 2711), i * 53 + 2717, [x, base, w]))
// Fiapos (fractus) que se soltam das bases dos cúmulos de perto.
const FRACTUS = ([[580, 76, 28, 4], [706, 75, 22, 3], [-10, 68, 30, 5], [100, 67, 22, 4], [760, 49, 20, 3], [848, 48, 16, 3]] as Box[])
  .map(([x, y, w, h], i) => strip([x - w / 2, x + w / 2, y, h], i * 23 + 2801, 0.8, 6)).join('')

/*
 * Outono. Céu de escamas (uroko-gumo, "nuvem de sardinhas"): cirrocúmulos numa camada alta, em fileiras que convergem para
 * o horizonte (miúdos, achatados e apertados sobre a bacia) e que o vento ondula. Só existem dentro das manchas (centro,
 * raios), de bordas rasgadas pelo ruído; lá dentro os flocos variam, encostam e, onde a mancha rareia, encolhem até sumir.
 */
const SCALE_PATCHES: Box[] = [[420, 66, 330, 66], [130, 136, 200, 34], [600, 150, 200, 28], [1090, 8, 230, 30], [330, 200, 260, 16]]
const scaleField = () => {
  const out: Box[] = []
  for (let j = 0; j < 40; j++) {
    const d = 1 + j * 0.1
    const row = HZ - 262 / d
    if (d > 4) break
    const size = 12.5 / d
    for (let x = -20 + noise(j * 29 + 3000) * size * 2; x < W; ) {
      const y = row + (Math.sin(x * 0.024 + j * 1.7) * 5 + Math.sin(x * 0.007 - j * 0.5) * 7 + (noise(j * 41 + x) - 0.5) * 8) / d
      const near = Math.max(...SCALE_PATCHES.map(([cx, cy, rx, ry]) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2))
      const k = (near + (smoothNoise(x, y, 90, 3100) - 0.5) * 0.9) * (0.35 + smoothNoise(x, y * 2.2, 28, 3200) * 1.05)
      const r = size * (0.5 + noise(j * 7 + x * 1.3) * 0.65) * Math.min(1, k * 1.8)
      if (k > 0.15 && r > size * 0.28) {
        out.push([x, y, r, (r * 0.85) / d])
        if (noise(j * 11 + x * 0.7) > 0.62) out.push([x - r * 0.7, y + ((noise(j * 13 + x) - 0.5) * r) / d, r * 0.62, (r * 0.58) / d])
      }
      x += Math.max(size * 1.4, r * 2.3) * (0.8 + noise(j * 17 + x) * 0.4)
    }
  }
  return out
}
const SCALES = scaleField()
// Em contraluz cada floco acende do lado do sol (embaixo, à esquerda) e escurece do lado oposto: deslocamento de cada
// um na direção do sol, em raios.
const sunward = ([x, y, rx, ry]: Box, k: number, kx: number, ky: number): Box => {
  const d = Math.hypot(x - SUN[2][0], y - SUN[2][1]) || 1
  return [x - ((x - SUN[2][0]) / d) * rx * k, y - ((y - SUN[2][1]) / d) * ry * k, rx * kx, ry * ky]
}
// Os flocos mais perto do sol pegam fogo (ouro); os de longe ficam creme, com a sombra malva.
const SCALES_NEAR = SCALES.filter(([x, y]) => Math.hypot(x - SUN[2][0], y - SUN[2][1]) < 250)

/*
 * Cirros em rabo de galo (kenun): cabeça (o tufo onde os cristais nascem), comprimento, rumo e quanto a cauda cai. As
 * fibras nascem juntas na cabeça, a oeste, e a cauda de cristais que caem fica para trás e para baixo, abrindo em leque,
 * porque o vento lá embaixo é mais fraco; cada fibra para num ponto diferente.
 */
const CIRRI: [Pt, number, number, number][] = [
  [[40, 30], 300, -4, 16], [[330, 14], 330, -2, 12], [[600, 40], 260, -6, 14], [[180, 78], 200, -5, 18], [[820, 12], 240, -3, 10],
  [[480, 96], 170, -4, 15], [[1040, 6], 200, -2, 8],
]
const CIRRUS = CIRRI.map(([head, len, ang, sag], i) => {
  const spine: Pt[] = [head, add(head, polar(len * 0.3, ang - 12)), add(head, polar(len * 0.7, ang + sag * 0.3)), add(head, polar(len, ang + sag))]
  const fibers = Array.from({ length: 12 }, (_, k) => {
    const reach = 0.5 + noise(i * 41 + k + 3300) * 0.5
    const p = [0, 1 / 3, 2 / 3, 1].map((u): Pt => {
      const [x, y] = at(spine, u * reach)
      const { nx, ny } = frame(spine, u * reach)
      const off = (k - 5.5) * (0.5 + u * reach * 2.6) + Math.sin(u * 5 + k * 1.7) * 2.4
      return [x + nx * off, y + ny * off]
    })
    const hook = add(p[0], polar(5 + noise(i * 43 + k + 3310) * 5, ang - 130 - noise(i * 47 + k + 3320) * 50))
    return `M${pt(hook)}Q${pt(add(p[0], polar(4, ang - 180)))} ${pt(p[0])}C${pt(p[1])} ${pt(p[2])} ${pt(p[3])}`
  })
  return {
    wide: fibers.filter((_, k) => k % 2 === 0).join(''),
    thin: fibers.filter((_, k) => k % 2).join(''),
    wisps: [0.08, 0.35, 0.62].map((u, k): Box => [...at(spine, u), len * (0.12 + k * 0.07), 3.4 + k * 2.2]),
    ang: ang + sag * 0.4,
  }
})
/*
 * Barras de estrato em contraluz (x0, x1, y, altura), baixas sobre as montanhas, cruzando o disco do sol: corpo malva
 * escuro, a borda de baixo acesa em ouro pelo sol que já está abaixo delas, e a de cima com um fio de luz.
 */
const BARS: Box[] = [[-60, 250, 164, 9], [-20, 380, 190, 7], [150, 520, 208, 9], [-60, 190, 214, 8], [300, 640, 228, 8], [420, 700, 180, 6]]
const BAR_PATHS = BARS.map((b, i) => strip(b, i * 23 + 3403, 0.7, 16))
const BAR_GLOW = BARS.map(([x0, x1, y, h], i) => strip([x0 + 14, x1 - 20, y + h * 0.42, h * 0.3], i * 29 + 3411, 0.8, 14)).join('')
const BAR_RIM = BARS.map(([x0, x1, y, h], i) => strip([x0 + 30, x1 - 30, y - h * 0.44, h * 0.14], i * 31 + 3421, 0.8, 14)).join('')
/*
 * Raios do poente: fatias de luz que saem do disco por entre as barras e abrem em leque para o alto e para a direita, com
 * as sombras azuladas das nuvens entre elas. Cada raio vai em três larguras empilhadas, a mais estreita no meio, para a
 * borda sair macia sem desfoque.
 */
const RAY_SPREAD = [1, 0.6, 0.28]
const RAYS = Array.from({ length: 15 }, (_, k) => ({ a: -168 + k * 11.5 + noise(k + 3500) * 5, w: 1.4 + noise(k + 3501) * 2.6 }))
const rayPaths = (pick: (k: number) => boolean) => RAY_SPREAD.map((f) => RAYS.filter((_, k) => pick(k)).map(({ a, w }) => wedge(SUN[2], a, w * f, 900)).join(''))
const SHADE_RAYS = rayPaths((k) => k % 2 === 1)
const LIGHT_RAYS = rayPaths((k) => k % 4 === 0)
const LATE_RAYS = rayPaths((k) => k % 4 === 2)
/*
 * Rastro velho de avião (hikōki-gumo): a faixa que um jato deixou há meia hora, já larga e desfeita em nós pelo vento,
 * rosada pelo poente; os nós pendem em gotas (os vórtices das asas) a espaços quase regulares.
 */
const TRAIL: [Pt, Pt] = [[150, 52], [760, 20]]
const TRAIL_KNOTS = Array.from({ length: 30 }, (_, k): Box => {
  const u = k / 29
  return [TRAIL[0][0] + (TRAIL[1][0] - TRAIL[0][0]) * u, TRAIL[0][1] + (TRAIL[1][1] - TRAIL[0][1]) * u + Math.sin(k * 1.9) * 2 + (noise(k + 3600) - 0.5) * 3, 13 + noise(k + 3601) * 8, 3 + Math.abs(Math.sin(k * 0.95)) * 4.5]
})
const TRAIL_DROPS = TRAIL_KNOTS.filter((_, k) => k % 3 === 1).map(([x, y, rx, ry]): Box => [x + 2, y + ry * 1.1, rx * 0.5, ry * 0.9])
// Altocúmulos lenticulares empilhados a sotavento do Atago (kasa-gumo do outono): lentes lisas, imóveis, uma sobre a outra.
const LENSES = ([[250, 128, 120, 9], [262, 119, 86, 7], [246, 111, 54, 5], [590, 108, 90, 7], [600, 100, 56, 5]] as Box[]).map(([x, y, w, h]) => lens(x, y, w, h))
const AUTUMN_MIST = ridgeMist(3700, 9, 14)

/*
 * Inverno. Teto de estratocúmulos visto de baixo: rolos compridos e rasgados em fileiras que convergem para o horizonte,
 * grossos no alto (perto) e finos rente às montanhas (longe). De baixo se vê a barriga deles, escura, e entre um e outro a
 * claridade que passa; a borda de trás de cada rolo é a mais clara. Os de longe vão primeiro: a barriga dos de perto
 * pende por cima deles. Das barrigas maiores pendem as bolsas mais escuras, carregadas de neve. Em volta da fresta os
 * rolos rareiam.
 */
const GAP_AT: Pt = SUN[3]
const rollField = () => {
  const rolls: string[] = []
  const sacks: Box[] = []
  const rims: Box[] = []
  for (let j = 21; j >= 0; j--) {
    const d = 1 + j * 0.2
    const y = HZ + 6 - 290 / d
    const len = 340 / d
    const h = 44 / d
    for (let x = -len * 0.6 + noise(j * 3.7 + 4000) * len * 0.4; x < W + len * 0.4; x += len * (0.5 + noise(j * 37 + x) * 0.4)) {
      const l = len * (0.7 + noise(j * 17 + x) * 0.6)
      const cy = y + (noise(j * 23 + x) - 0.5) * h * 0.5
      if (((x + l / 2 - GAP_AT[0]) / 96) ** 2 + ((cy - GAP_AT[1]) / 20) ** 2 < 1) continue
      const t = h * (0.8 + noise(j * 19 + x) * 0.5)
      rolls.push(strip([x, x + l, cy, t], j * 97 + Math.round(x), 0.55, 10))
      if (noise(j * 29 + x) < 0.55) rims.push([x + l * 0.45, cy - t * 0.38, l * 0.28, t * 0.14])
      if (j < 9 && noise(j * 31 + x) < 0.5) sacks.push([x + l * (0.3 + noise(j * 41 + x) * 0.4), cy + t * 0.3, l * 0.16, t * 0.3])
    }
  }
  return { rolls, sacks, rims }
}
const ROLLS = rollField()
/*
 * A fresta: um rasgo comprido no teto, do lado do sol, por onde se vê o azul desbotado do alto e o disco pálido atrás de
 * um resto de véu; os rolos em volta têm a borda acesa, e os farrapos que passam na frente dela ficam escuros.
 */
const GAP: Box[] = [[GAP_AT[0], GAP_AT[1], 92, 15], [GAP_AT[0] + 52, GAP_AT[1] - 6, 50, 9], [GAP_AT[0] - 58, GAP_AT[1] + 5, 44, 8]]
const GAP_RIM: Box[] = [[GAP_AT[0] + 6, GAP_AT[1] - 17, 88, 6], [GAP_AT[0] - 12, GAP_AT[1] + 17, 76, 5], [GAP_AT[0] + 96, GAP_AT[1] - 4, 20, 8], [GAP_AT[0] - 100, GAP_AT[1] + 6, 18, 6]]
const GAP_SHREDS = ([[GAP_AT[0] - 40, GAP_AT[0] + 24, GAP_AT[1] + 4, 5], [GAP_AT[0] + 30, GAP_AT[0] + 84, GAP_AT[1] - 5, 4]] as Box[]).map((b, i) => strip(b, i * 13 + 4050, 0.9, 10)).join('')
// Escada de anjo (tenshi no hashigo): os feixes pálidos que descem da fresta e abrem até a cidade.
const LADDER = RAY_SPREAD.map((f) => Array.from({ length: 7 }, (_, k) => wedge([GAP_AT[0] - 46 + k * 15, GAP_AT[1] + 6], 62 + k * 9 + noise(k + 4100) * 4, (1.2 + noise(k + 4101) * 1.6) * f, 210)).join(''))
/*
 * Faixas de nuvem de neve (yuki-gumo), mais escuras e baixas que o teto, de barriga rasgada, que o vento do mar do Japão
 * empurra por cima do Atago e de Kitayama. Delas descem as cortinas de neve (o Kitayama-shigure do inverno), tortas para a
 * direita pelo vento, que vão rareando até as montanhas.
 */
const SNOW_BANDS: Box[] = [[-60, 330, 172, 30], [240, 620, 156, 26], [60, 460, 130, 22], [420, 760, 122, 20]]
const SNOW_PUFFS = SNOW_BANDS.flatMap((b, i) => along(b, 22, i * 71 + 4200))
const SNOW_CORES = SNOW_BANDS.map(([x0, x1, y, h], i) => strip([x0 + 40, x1 - 40, y, h * 0.55], i * 61 + 4300, 0.9, 16)).join('')
const CURTAINS = SNOW_BANDS.slice(0, 3).flatMap(([x0, x1, y, h], i) => Array.from({ length: 3 }, (_, k) => {
  const w = (x1 - x0) * (0.14 + noise(i * 5 + k + 4400) * 0.12)
  return { x: x0 + (x1 - x0) * (0.12 + k * 0.3) + (noise(i * 7 + k + 4410) - 0.5) * 40, w, top: y + h * 0.2, drop: HZ - y }
}))
const CURTAIN_VEILS = CURTAINS.flatMap(({ x, w, top, drop }): Box[] => [[x + w / 2 + 6, top + drop * 0.3, w * 0.55, drop * 0.34], [x + w / 2 + 18, top + drop * 0.7, w * 0.5, drop * 0.3]])
const CURTAIN_STREAKS = CURTAINS.map(({ x, w, top, drop }, i) => Array.from({ length: 26 }, (_, k) => {
  const len = drop * (0.4 + noise(i * 61 + k + 4510) * 0.6)
  return `M${num(x + noise(i * 53 + k + 4500) * w)} ${num(top + 4 + noise(i * 59 + k + 4520) * 20)}q${num(2)} ${num(len * 0.5)} ${num(len * 0.2)} ${num(len)}`
}).join(''))
// Farrapos baixos (fractus) que correm por baixo das faixas de neve, escuros contra o teto claro.
const SCUD: Box[] = [[100, 230, 200, 9], [340, 480, 190, 9], [520, 640, 150, 8], [0, 90, 150, 8], [250, 340, 222, 7], [600, 720, 110, 8]]
const SCUD_PUFFS = SCUD.flatMap((b, i) => along(b, 13, i * 37 + 4600))
const WINTER_MIST = ridgeMist(4700, 22, 30)

/*
 * Aves, desenhadas com a cabeça para a direita (x positivo) e vistas de baixo; as asas são simétricas em torno do corpo,
 * então a batida é só encolher a altura delas (a asa que sobe ou desce encurta em perspectiva) e uma ave que voa para a
 * esquerda é a mesma, girada.
 *
 * Milhafre-preto (tobi), que roda o dia inteiro sobre Higashiyama e o Kamo: asas longas e retas com a mão de seis dedos
 * abertos, a janela clara na base das primárias, a mancha escura do punho, a faixa das coberteiras, as secundárias
 * barradas; cabeça clara com a máscara escura atrás do olho, cera amarela; cauda comprida em forquilha rasa, barrada, que
 * abre e torce para governar; os pés amarelos recolhidos debaixo dela.
 */
const KITE = {
  wings: pair([
    [4.4, -2.8], [6.8, -7], [7.4, -12.2], [6.4, -17.4], [4.4, -22.2], [2.4, -26.6], [0.4, -30.4], [-1.2, -27.6], [-2.8, -30.8], [-4.2, -27.8],
    [-5.6, -30.2], [-6.6, -27.2], [-8, -28.6], [-8.6, -25.8], [-10, -26.2], [-10.2, -22.4], [-10.8, -17], [-10.2, -11.6], [-8.8, -6.4],
    [-6.6, -3.2], [-4, -2.4],
  ]),
  coverts: pair([[5, -3.4], [6.6, -9.6], [6.2, -15.6], [4, -21], [1.6, -19.6], [2.4, -13.6], [2, -7.4], [0.8, -3.2]]),
  carpal: pair([[6.8, -11], [7, -15], [5.2, -18.6], [3.6, -17.2], [4.4, -13.6], [4.6, -10.6]]),
  windows: pair([[0, -20.6], [-2.6, -24.8], [-6.4, -24.6], [-8.6, -21.6], [-6.2, -18.6], [-2.4, -18]]),
  trailing: pair([[-10.2, -22.4], [-10.8, -17], [-10.2, -11.6], [-8.8, -6.4], [-6.6, -3.2], [-5.8, -3.6], [-7.8, -6.8], [-9.2, -11.8], [-9.6, -17], [-9.2, -22]]),
  barring: ticks([[[-1.6, -5], [-8.6, -6.6]], [[-1, -8.4], [-9.6, -10]], [[-0.6, -11.8], [-10, -13.4]], [[0, -15.2], [-10.2, -16.8]]]),
  fingers: ticks([[[0.4, -30.4], [-0.4, -26.4]], [[-2.8, -30.8], [-3.2, -26.6]], [[-5.6, -30.2], [-5.8, -26.4]], [[-8, -28.6], [-7.8, -25.4]], [[-10, -26.2], [-9.4, -23.6]]]),
  body: 'M10.8 0C10 -2 7 -3.2 3 -3.3C-2 -3.4 -6.8 -2.8 -9.6 -2L-9.6 2C-6.8 2.8 -2 3.4 3 3.3C7 3.2 10 2 10.8 0Z',
  streaks: 'M5.4 -1.3L-1 -1.7M4.4 0L-3 0M5.4 1.3L-1 1.7M1 -2.4L-5.4 -2.2M1 2.4L-5.4 2.2M-3 -1.1L-8 -1.2M-3 1.1L-8 1.2',
  head: 'M10.8 0C10.4 -1.4 9.2 -2 7.4 -2.1C7 -0.7 7 0.7 7.4 2.1C9.2 2 10.4 1.4 10.8 0Z',
  mask: 'M9.6 -1.5L7.8 -1.9M9.6 1.5L7.8 1.9',
  cere: 'M10.6 -0.5L11.6 -0.4L11.6 0.5L10.6 0.5Z',
  beak: 'M11.5 -0.5L12.8 0.1L11.5 0.5Z',
  tail: 'M-8.8 -2L-23.6 -6.2L-21.2 0L-23.6 6.2L-8.8 2Z',
  bars: 'M-12 -2.9V2.9M-14.6 -3.6V3.6M-17.2 -4.3V4.3M-19.8 -5V5M-22 -5.6V-1.6M-22 1.6V5.6',
  feet: 'M-9.4 -0.9H-12M-9.4 0.9H-12',
}
/*
 * Térmicas: a encosta do monte e os telhados da cidade aquecem e os milhafres rodam no ar que sobe, sem bater as asas,
 * cada um no seu sentido e ritmo; o de perto, sobre o salão, é o maior; o de cima do Otowa, à direita, e o da cidade, miúdos.
 */
const KITES = [
  { at: [610, 54] as Pt, r: 66, dur: 27, size: 0.95, phase: 0, cw: false },
  { at: [120, 92] as Pt, r: 44, dur: 22, size: 0.62, phase: 0.35, cw: true },
  { at: [1124, 20] as Pt, r: 30, dur: 18, size: 0.46, phase: 0.6, cw: false },
  { at: [400, 190] as Pt, r: 20, dur: 15, size: 0.28, phase: 0.15, cw: true },
]

// Andorinha-das-chaminés (tsubame), que faz ninho nos beirais das lojas da subida do templo: asas em foice, cauda funda em
// forquilha com as duas penas longas e os espelhos brancos, garganta ferrugem com a coleira escura, ventre creme.
const SWALLOW = {
  body: 'M7.6 0C6.8 -1.4 4.8 -1.9 2.2 -1.8C-1 -1.7 -3.8 -1.2 -5.6 -0.7L-15 -4L-8.4 0L-15 4L-5.6 0.7C-3.8 1.2 -1 1.7 2.2 1.8C4.8 1.9 6.8 1.4 7.6 0Z',
  wings: pair([[3, -1.2], [1.8, -5.6], [-0.8, -10], [-5.2, -14], [-10.6, -15.6], [-7, -11], [-4.2, -6.6], [-2.2, -1.5]]),
  lining: pair([[2.4, -1.4], [1.2, -5.2], [-1, -8.6], [-2.6, -7.4], [-2, -4.4], [-1.6, -1.6]]),
  belly: 'M3.8 -1.3C0.8 -1.3 -2.4 -0.9 -4.6 -0.4L-4.6 0.4C-2.4 0.9 0.8 1.3 3.8 1.3Z',
  collar: 'M4 -1.5C3.6 -0.5 3.6 0.5 4 1.5',
  throat: 'M7.6 0C7 -1.2 5.8 -1.5 4.2 -1.5C3.7 -0.5 3.7 0.5 4.2 1.5C5.8 1.5 7 1.2 7.6 0Z',
  mirrors: 'M-8 -1.5L-10.4 -2.4M-8 1.5L-10.4 2.4',
}
/*
 * Andorinhão-de-uropígio-branco (amatsubame), que no verão caça alto por cima dos montes e nunca pousa: asas compridas e
 * estreitas em foice de punho curto, corpo de charuto, cauda em forquilha rasa, a faixa branca do uropígio e a garganta
 * pálida, o ventre escamado.
 */
const SWIFT = {
  body: 'M6.4 0C5.8 -1.5 3.8 -1.9 1.4 -1.9C-2 -1.9 -5 -1.3 -6.8 -0.8L-11.6 -2.6L-9 0L-11.6 2.6L-6.8 0.8C-5 1.3 -2 1.9 1.4 1.9C3.8 1.9 5.8 1.5 6.4 0Z',
  wings: pair([[2.6, -1.2], [2.4, -4.6], [0.6, -9.6], [-3, -14.6], [-8, -18.6], [-12.6, -20], [-8.6, -15.6], [-5.2, -10.4], [-3, -5], [-2.2, -1.4]]),
  rump: 'M-5 -1.2L-6.8 -0.8L-6.8 0.8L-5 1.2Z',
  throat: 'M6.4 0C6 -1 5 -1.3 3.8 -1.3C3.5 -0.4 3.5 0.4 3.8 1.3C5 1.3 6 1 6.4 0Z',
  scales: 'M2 -1.2V1.2M0 -1.4V1.4M-2 -1.3V1.3M-3.8 -1.1V1.1',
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
// Andorinhas caçando insetos por cima das copas do recinto e do vão entre o pagode e o salão, em voltas curtas e rápidas.
const SWALLOW_LOOPS = loops([
  [[360, 150], [150, 40], 7.2, 0.9],
  [[150, 120], [110, 36], 6.4, 0.75],
  [[470, 70], [170, 30], 8.6, 1],
  [[620, 96], [100, 24], 5.6, 0.7],
  [[90, 200], [80, 18], 6.8, 0.5],
], 5000)
// Andorinhões do verão, mais alto e em bando solto, em voltas largas e mais velozes.
const SWIFT_LOOPS = loops([
  [[420, 40], [230, 24], 6.2, 0.6],
  [[640, 30], [160, 16], 5.4, 0.5],
  [[220, 64], [150, 26], 7, 0.56],
  [[760, 56], [110, 18], 5.8, 0.46],
  [[520, 20], [190, 12], 6.6, 0.4],
  [[1150, 14], [90, 8], 5, 0.4],
], 5100)

/*
 * Garça em voo: pescoço recolhido em S (a saliência do papo), bico em adaga, pernas esticadas para trás da cauda, asas
 * largas e arqueadas de pontas redondas. A pequena garça-branca (kosagi) do Kamo é toda branca, de bico e pernas pretos e
 * pés amarelos; a garça-real (aosagi) é cinza, com as rêmiges pretas, a borda clara no ombro e o bico amarelo.
 */
const HERON = {
  wings: pair([[4, -2.2], [5.6, -8], [5.2, -14.4], [3, -20.4], [-0.4, -25.4], [-4.4, -28], [-8, -27.4], [-10.2, -24.2], [-10.8, -18], [-10, -12], [-8.4, -6.2], [-6.2, -2.4]]),
  flight: pair([[-0.4, -25.4], [-4.4, -28], [-8, -27.4], [-10.2, -24.2], [-10.8, -18], [-10, -12], [-8.4, -6.2], [-7.2, -7.6], [-8.4, -12.8], [-8.8, -18], [-7.6, -22.8], [-4.2, -23.6]]),
  shoulder: pair([[4.2, -2.6], [5.6, -8], [5.2, -12.4], [4, -11.2], [4.2, -7.4], [3, -3]]),
  quills: ticks([[[-5.4, -4], [-7.6, -4.6]], [[-5.8, -8], [-9, -8.8]], [[-6, -12], [-10, -12.8]], [[-5.6, -16], [-10.6, -17]], [[-4.6, -20], [-10.4, -22]], [[-3, -23.4], [-8.6, -26.6]]]),
  body: 'M5.2 0C4.2 -2.5 0 -3.1 -4 -2.9C-7.2 -2.7 -9.4 -1.5 -10.4 0C-9.4 1.5 -7.2 2.7 -4 2.9C0 3.1 4.2 2.5 5.2 0Z',
  neck: 'M3.8 -2.1C6.8 -3.8 9.6 -3.6 10.8 -1.7C11.6 -0.6 12.2 -0.4 13 -0.4L13 1.1C11.4 1.9 8.4 2.4 3.8 2Z',
  crop: 'M4.6 -2.2C6.8 -3.2 8.8 -3 9.8 -1.8',
  bill: 'M12.8 -0.5L18.4 0.2L12.8 1.2Z',
  legs: 'M-9.4 -0.8L-22.4 -1.3M-9.4 0.8L-22.4 1.3',
  feet: 'M-22.4 -1.3L-24.6 -1.9M-22.4 1.3L-24.6 1.9',
}
// Cores da garça-branca e da garça-real: asa, rêmiges, ombro, corpo, pescoço, bico, pernas e pés.
const EGRET_INK = { wing: '#F4F2EC', flight: '#DCDCDA', shoulder: '#FFFFFF', body: '#FBFAF6', neck: '#FFFFFF', bill: '#2A2826', legs: '#34302C', feet: '#D8B83C' }
const HERON_INK = { wing: '#7E828A', flight: '#34363C', shoulder: '#C8CACE', body: '#8E929A', neck: '#B4B6BA', bill: '#C8A848', legs: '#5A564E', feet: '#5A564E' }
// Garças-brancas subindo do Kamo para os lagos de Higashiyama, em fila solta (primavera e verão): de onde, para onde, s,
// atraso e tamanho; e a garça-real, sozinha e mais alta (verão ao inverno).
const EGRET_CROSSINGS = [
  { from: [-70, 196] as Pt, to: [900, -50] as Pt, dur: 46, delay: 15, size: 0.62 },
  { from: [-110, 214] as Pt, to: [860, -32] as Pt, dur: 46, delay: 15, size: 0.56 },
  { from: [-160, 220] as Pt, to: [810, -26] as Pt, dur: 46, delay: 15, size: 0.52 },
]
const HERON_CROSSING = { from: [820, -40] as Pt, to: [-80, 150] as Pt, dur: 54, delay: 22, size: 0.8 }

// Corvo-de-bico-grosso (hashibuto-garasu): bico pesado e arqueado, testa alta, asas largas de cinco dedos abertos, a
// cauda em leque arredondado; todo preto, com um lustro azulado nas coberteiras.
const CROW = {
  wings: pair([
    [4.2, -2.3], [5, -6.4], [4.2, -10.8], [2.4, -14], [0.4, -16.6], [-0.8, -15], [-1.8, -16.8], [-2.8, -15.2], [-3.8, -16.6], [-4.6, -14.4],
    [-5.8, -15.2], [-5.6, -11.6], [-6, -7.4], [-5.6, -3.5], [-4.6, -2],
  ]),
  gloss: pair([[4.2, -3], [4.6, -7], [3.6, -11], [1.8, -12.6], [1.4, -8], [1, -3]]),
  tail: 'M-5.6 -1.8C-8.2 -2.7 -11 -4.2 -13.2 -3.8C-14.6 -2 -14.6 2 -13.2 3.8C-11 4.2 -8.2 2.7 -5.6 1.8Z',
  vanes: 'M-7 -0.9L-13.6 -2.2M-7 0L-14.2 0M-7 0.9L-13.6 2.2',
  body: 'M8 0C7.4 -1.7 5.6 -2.6 3.2 -2.8C-0.4 -3 -4.2 -2.5 -6.2 -1.9L-6.2 1.9C-4.2 2.5 -0.4 3 3.2 2.8C5.6 2.6 7.4 1.7 8 0Z',
  head: 'M6.8 -1.8C8.6 -2.1 10.4 -1.5 11.8 -0.7L13.6 0.1L11.6 0.8C10.2 1.6 8.4 2 6.8 1.8Z',
}
/*
 * Os corvos de Quioto passam o dia na cidade e ao pôr do sol voltam em fila solta para dormir na mata de Higashiyama: no
 * outono atravessam o quadro da esquerda (a cidade) para a direita e somem atrás do monte, uns sozinhos, uns aos pares. No
 * inverno são poucos e vão mais baixo.
 */
const CROW_CROSSINGS = [
  Array.from({ length: 9 }, (_, k) => ({
    from: [-60 - noise(k + 5400) * 80, 110 + noise(k + 5401) * 110] as Pt, to: [1060 + noise(k + 5402) * 160, 84 - noise(k + 5403) * 40] as Pt,
    dur: 30 + noise(k + 5404) * 16, delay: k * 4.3 + noise(k + 5405) * 3, size: 0.4 + noise(k + 5406) * 0.4,
  })),
  [
    { from: [-80, 150] as Pt, to: [1100, 70] as Pt, dur: 30, delay: 9, size: 0.7 },
    { from: [-70, 176] as Pt, to: [1080, 96] as Pt, dur: 34, delay: 21, size: 0.6 },
    { from: [760, -30] as Pt, to: [-80, 186] as Pt, dur: 44, delay: 30, size: 0.42 },
  ],
]

/*
 * Gaivota-de-cabeça-preta (yurikamome), a "ave da capital" (miyako-dori) dos poemas: passa o inverno no rio Kamo e ao fim
 * da tarde sobe em espiral numa coluna (kamome-bashira) até pegar altura para cruzar Higashiyama e dormir no lago Biwa.
 * Asas compridas e pontudas dobradas no punho, brancas por baixo com as primárias escuras e a ponta preta, a cunha branca
 * na borda da frente; cauda curta e reta; no inverno a cabeça é branca com a pinta escura atrás do olho; bico e pés
 * vermelhos.
 */
const GULL = {
  wings: pair([[3, -1.7], [4.8, -6.2], [4.4, -11.4], [2, -16.6], [-1.8, -21.6], [-5.6, -25.4], [-5.8, -22], [-5.2, -16.8], [-5.6, -11.2], [-5.4, -6], [-4.6, -1.9]]),
  dusky: pair([[0.4, -17.6], [-2.6, -21.2], [-5.4, -23.6], [-5.6, -20], [-5.2, -16.8], [-2.4, -15.6]]),
  tips: pair([[-3.4, -23.4], [-5.6, -25.4], [-5.8, -22], [-5.2, -20.4]]),
  wedge: pair([[2.6, -15.6], [0.2, -19.4], [-2.6, -22.6], [-1.4, -19.6], [0.6, -16.4], [2, -13.4]]),
  body: 'M7 0C6.4 -1.8 4.2 -2.5 1.4 -2.5C-2.4 -2.5 -5.4 -1.9 -7 -1.2L-11.4 -2.4L-11.4 2.4L-7 1.2C-5.4 1.9 -2.4 2.5 1.4 2.5C4.2 2.5 6.4 1.8 7 0Z',
  spot: 'M5.2 -1.5L4.6 -1.9M5.2 1.5L4.6 1.9',
  bill: 'M6.8 -0.5L9.4 0L6.8 0.5Z',
  feet: 'M-7.6 -0.7H-10M-7.6 0.7H-10',
}
// A coluna: cada gaivota num círculo de raio e altura próprios em volta do mesmo eixo, todas rodando para o mesmo lado, as
// de cima já miúdas; e as que já pegaram altura e saem em fila para o leste, por cima do monte.
const GULL_COLUMN = Array.from({ length: 13 }, (_, k) => ({
  at: [372 + (noise(k + 5500) - 0.5) * 24 + k * 3, 206 - k * 13.5] as Pt,
  r: 20 + noise(k + 5501) * 26 + k * 1.2, dur: 11 + noise(k + 5502) * 6, size: 0.62 - k * 0.026, phase: noise(k + 5503), cw: true,
}))
const GULL_CROSSINGS = Array.from({ length: 6 }, (_, k) => ({
  from: [430 + k * 6, 40 - k * 3] as Pt, to: [1340, -20 - k * 4] as Pt, dur: 26, delay: 4 + k * 1.1 + noise(k + 5510) * 0.6, size: 0.34 - k * 0.01,
}))

/*
 * Pombo (dobato) dos templos: corpo roliço, cabeça pequena, asas largas na base e pontudas, claras por baixo com a borda
 * de trás escura, cauda em leque com a faixa escura na ponta. O bando do recinto levanta dos telhados e roda junto por
 * cima do salão, virando todo de uma vez.
 */
const PIGEON = {
  wings: pair([[3, -2], [4, -5.8], [3.2, -9.8], [1, -13], [-2.2, -15.4], [-3.8, -13.4], [-4.8, -9.8], [-5.2, -5.6], [-4.6, -2]]),
  edge: pair([[-2.2, -15.4], [-3.8, -13.4], [-4.8, -9.8], [-5.2, -5.6], [-4.6, -2], [-3.8, -2.2], [-4.2, -5.8], [-3.8, -9.6], [-2.8, -12.8]]),
  tail: 'M-5 -1.7L-10.6 -3.4C-11.4 -1.2 -11.4 1.2 -10.6 3.4L-5 1.7Z',
  band: 'M-9.2 -3L-10.6 -3.4C-11.4 -1.2 -11.4 1.2 -10.6 3.4L-9.2 3C-9.8 1 -9.8 -1 -9.2 -3Z',
  body: 'M6.4 0C6 -1.3 5 -1.8 3.8 -1.9C1.6 -3 -2.4 -2.9 -5.2 -1.8L-5.2 1.8C-2.4 2.9 1.6 3 3.8 1.9C5 1.8 6 1.3 6.4 0Z',
  head: 'M6.4 0C6 -1.3 5 -1.8 3.8 -1.9C3.5 -0.6 3.5 0.6 3.8 1.9C5 1.8 6 1.3 6.4 0Z',
  bill: 'M6.2 -0.4L7.6 0L6.2 0.4Z',
}
// Bando: posição de cada pombo em volta do centro (a formação é solta, mais comprida que larga) e a cor de cada um (a
// maioria cinza-azulada, alguns malhados e um branco, como em todo bando de templo).
const PIGEONS = Array.from({ length: 15 }, (_, k) => ({
  at: [(noise(k + 5600) - 0.5) * 120 + Math.cos(k * 2.4) * 14, (noise(k + 5601) - 0.5) * 44] as Pt,
  size: 0.44 + noise(k + 5602) * 0.16,
  ink: k === 6 ? ['#F2F0EA', '#FFFFFF', '#D8D6D0'] : k % 5 === 2 ? ['#8A7468', '#C6B4A6', '#5A4A42'] : ['#7C8490', '#C2C8D0', '#4A505C'],
}))
const PIGEON_LOOPS = loops([[[640, 62], [150, 34], 15, 1]], 5650)

/*
 * Pato-real (magamo), que inverna no Kamo e nos lagos dos templos: corpo pesado, pescoço comprido esticado, asas pontudas
 * postas bem atrás, batidas curtas e muito rápidas; por baixo a asa é clara com a borda escura, o peito castanho, a
 * cabeça verde-escura com o colar branco, o bico amarelo.
 */
const DUCK = {
  wings: pair([[0.6, -2.3], [1.2, -6.2], [0, -10.4], [-2.4, -14], [-4.8, -15.6], [-5, -12], [-5.2, -7.2], [-4.8, -2.5]]),
  edge: pair([[-2.4, -14], [-4.8, -15.6], [-5, -12], [-5.2, -7.2], [-4.8, -2.5], [-4, -2.7], [-4.2, -7.2], [-3.8, -11.4]]),
  body: 'M5 0C4.4 -2.3 0 -3.1 -5 -2.7C-8 -2.4 -10 -1.3 -11.4 0C-10 1.3 -8 2.4 -5 2.7C0 3.1 4.4 2.3 5 0Z',
  breast: 'M5 0C4.6 -1.9 2.8 -2.6 0.6 -2.8C0 -1 0 1 0.6 2.8C2.8 2.6 4.6 1.9 5 0Z',
  neck: 'M4 -1C7 -0.9 9.6 -0.8 11 -0.8L11 0.8C9.6 0.8 7 0.9 4 1Z',
  collar: 'M10.6 -0.9V0.9',
  head: 'M11 -0.9C12.4 -1.5 14 -1.2 14.8 0C14 1.2 12.4 1.5 11 0.9Z',
  bill: 'M14.6 -0.6L17.4 -0.4L17.4 0.4L14.6 0.6Z',
}
// Um bando em cunha torta cruzando alto e depressa, da cidade para o leste.
const DUCKS = [[0, 0] as Pt, ...[1, 2, 3].map((k): Pt => [-15 * k + noise(k + 5700) * 3, -6 * k]), ...[1, 2, 3, 4, 5].map((k): Pt => [-14 * k + noise(k + 5710) * 3, 6.4 * k])]

/*
 * Avião de carreira a caminho de Itami, muito alto, aceso pelo sol que para ele ainda não se pôs: fuselagem, asas em
 * flecha, os dois motores, o estabilizador; atrás, os dois rastros novos, finos e nítidos, que se juntam e apagam.
 */
const PLANE = {
  fuselage: 'M9 0C8 -1 6 -1.1 -7 -0.9L-9.4 0L-7 0.9C6 1.1 8 1 9 0Z',
  wings: pair([[2.4, -0.9], [-3.6, -9.6], [-5, -9.6], [-2.4, -0.9]]),
  stabilizer: pair([[-6.6, -0.7], [-8.8, -3.6], [-9.6, -3.6], [-8.4, -0.7]]),
  engines: 'M0.6 -3.6H-2M0.6 3.6H-2',
  trails: 'M-9 -3.2L-150 -1.4L-150 -0.2L-9 -4ZM-9 3.2L-150 1.4L-150 0.2L-9 4Z',
}

// Degradês radiais das bolotas esfumadas, por nome: cheio no meio, apagando para fora.
const SOFT_FILLS = (s: Season): [string, string][] => [
  ['lit', LIT[s]], ['mid', MIDTONE[s]], ['shade', SHADE[s]], ['haze', PALETTE.haze[s]], ['rose', '#F6C4CC'], ['gold', '#FFD27A'], ['flash', '#FFF6D0'],
  ['belly', '#767E8A'], ['rim', '#E6EAF0'], ['gap', '#B4C6DA'], ['snow', '#5E6470'], ['curtain', '#626874'],
]

function SkyDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('kz-sky-dome')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={HZ}>
        <stop offset="0" stopColor={PALETTE.skyTop[s]} />
        <stop offset=".42" stopColor={MID[s]} />
        <stop offset=".8" stopColor={PALETTE.skyLow[s]} />
        <stop offset="1" stopColor={PALETTE.haze[s]} />
      </linearGradient>
      <radialGradient id={def.id('kz-sky-deep')} gradientUnits="userSpaceOnUse" cx="1200" cy="-90" r="820">
        <stop offset="0" stopColor={DEEP[s]} stopOpacity={DEEP_SHOWN[s]} />
        <stop offset="1" stopColor={DEEP[s]} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kz-sky-glow')} gradientUnits="userSpaceOnUse" cx={SUN[s][0]} cy={SUN[s][1]} r={GLOW_R[s]}>
        <stop offset="0" stopColor={GLOW[s]} stopOpacity={GLOW_SHOWN[s]} />
        <stop offset=".4" stopColor={GLOW[s]} stopOpacity={GLOW_SHOWN[s] * 0.4} />
        <stop offset="1" stopColor={GLOW[s]} stopOpacity={0} />
      </radialGradient>
      {/* A bacia, onde o céu desce até as montanhas claras do oeste: elipse larga e baixa. */}
      <radialGradient id={def.id('kz-sky-basin')} gradientUnits="userSpaceOnUse" cx="300" cy={HZ} r="460" gradientTransform={`translate(300 ${HZ}) scale(1.5 0.42) translate(-300 ${-HZ})`}>
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={BASIN_SHOWN[s]} />
        <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={BASIN_SHOWN[s] * 0.4} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kz-sky-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2={HZ}>
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={0.45} />
        <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-blush')} gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2={HZ}>
        <stop offset="0" stopColor={BLUSH} stopOpacity={0} />
        <stop offset=".65" stopColor={BLUSH} stopOpacity={0.4} />
        <stop offset="1" stopColor="#F6C07A" stopOpacity={0.75} />
      </linearGradient>
      {/* Nuvens: o corpo aceso em cima à esquerda e sombreado embaixo à direita, a luz que apaga, a base escura. */}
      <linearGradient id={def.id('kz-sky-cloud')} x1=".15" y1="0" x2=".85" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-lit')} x1=".2" y1="0" x2=".7" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".6" stopColor={LIT[s]} stopOpacity={0.7} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.15} />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-base')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BASE[s]} stopOpacity={0} />
        <stop offset="1" stopColor={BASE[s]} stopOpacity={0.65} />
      </linearGradient>
      {/* Capuz da torre e topo da bigorna: lisos, apagando nas pontas. */}
      <linearGradient id={def.id('kz-sky-cap')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0} />
        <stop offset=".5" stopColor={LIT[s]} stopOpacity={0.8} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0} />
      </linearGradient>
      {/* Fibras de cirro: cheias na cabeça (esquerda), apagando para a cauda. */}
      <linearGradient id={def.id('kz-sky-fiber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={LIT[s]} stopOpacity={0.55} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0} />
      </linearGradient>
      {SOFT_FILLS(s).map(([name, color]) => (
        <radialGradient key={name} id={def.id(`kz-sky-soft-${name}`)}>
          <stop offset="0" stopColor={color} />
          <stop offset=".5" stopColor={color} stopOpacity={0.75} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      ))}
      {/* Primavera: as faixas de kasumi, mais densas no meio, e o véu, mais denso do lado do sol. */}
      <linearGradient id={def.id('kz-sky-kasumi')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        <stop offset=".5" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
        <stop offset="1" stopColor="#F4D8DC" stopOpacity={0.45} />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-veil')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity={0.5} />
        <stop offset=".5" stopColor={LIT[s]} stopOpacity={0.22} />
        <stop offset="1" stopColor={LIT[s]} stopOpacity={0.08} />
      </linearGradient>
      {/* Verão: a cortina do aguaceiro debaixo da bigorna. */}
      <linearGradient id={def.id('kz-sky-shower')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5E7498" stopOpacity={0.6} />
        <stop offset="1" stopColor="#5E7498" stopOpacity={0} />
      </linearGradient>
      {/* Outono: a auréola do disco, os raios (fortes perto do sol, sumindo no alto), a sombra entre eles e as barras. */}
      <radialGradient id={def.id('kz-sky-aureole')}>
        <stop offset="0" stopColor="#FFF4CC" />
        <stop offset=".18" stopColor="#FFE29A" stopOpacity={0.85} />
        <stop offset=".5" stopColor="#FFC470" stopOpacity={0.35} />
        <stop offset="1" stopColor="#FFB060" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kz-sky-ray')} gradientUnits="userSpaceOnUse" cx={SUN[2][0]} cy={SUN[2][1]} r="640">
        <stop offset="0" stopColor="#FFE6A8" stopOpacity={0.5} />
        <stop offset=".35" stopColor="#FFDCA0" stopOpacity={0.24} />
        <stop offset="1" stopColor="#FFDCA0" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('kz-sky-ray-shade')} gradientUnits="userSpaceOnUse" cx={SUN[2][0]} cy={SUN[2][1]} r="700">
        <stop offset="0" stopColor="#5A5A92" stopOpacity={0} />
        <stop offset=".2" stopColor="#5A5A92" stopOpacity={0.16} />
        <stop offset="1" stopColor="#5A5A92" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kz-sky-bar')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A88A9E" stopOpacity={0.75} />
        <stop offset=".5" stopColor="#86687E" stopOpacity={0.92} />
        <stop offset="1" stopColor="#B87A66" stopOpacity={0.9} />
      </linearGradient>
      {/* Rastros novos do avião: nítidos junto dele (à direita da caixa), apagando para trás. */}
      <linearGradient id={def.id('kz-sky-trail')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#FFF2DC" stopOpacity={0} />
        <stop offset=".6" stopColor="#FFF2DC" stopOpacity={0.6} />
        <stop offset="1" stopColor="#FFFFFF" />
      </linearGradient>
      {/* Inverno: a claridade em volta da fresta, a escada que desce dela e o corpo das faixas de neve. */}
      <radialGradient id={def.id('kz-sky-pale')} gradientUnits="userSpaceOnUse" cx={GAP_AT[0]} cy={GAP_AT[1]} r="380">
        <stop offset="0" stopColor="#FFF8EA" stopOpacity={0.7} />
        <stop offset=".35" stopColor="#F6F2EA" stopOpacity={0.3} />
        <stop offset="1" stopColor="#F2F0EC" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('kz-sky-ladder')} gradientUnits="userSpaceOnUse" x1="0" y1={GAP_AT[1]} x2="0" y2={HZ}>
        <stop offset="0" stopColor="#FBF6EA" stopOpacity={0.5} />
        <stop offset="1" stopColor="#FBF6EA" stopOpacity={0} />
      </linearGradient>
      {/* Rolo do teto: a borda de trás some no claro, a barriga escurece embaixo. */}
      <linearGradient id={def.id('kz-sky-roll')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C6CCD4" stopOpacity={0} />
        <stop offset=".3" stopColor="#B0B6C0" stopOpacity={0.85} />
        <stop offset=".75" stopColor="#8C939E" stopOpacity={0.92} />
        <stop offset="1" stopColor="#737A86" stopOpacity={0.95} />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-snowband')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9399A4" />
        <stop offset=".6" stopColor="#767C88" />
        <stop offset="1" stopColor="#5C626C" />
      </linearGradient>
      <linearGradient id={def.id('kz-sky-streak')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E8ECF2" stopOpacity={0.55} />
        <stop offset="1" stopColor="#E8ECF2" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

// Abóbada: o degradê da estação, o azul fundo no alto à direita, a claridade em volta do sol e a da bacia.
function Dome() {
  const def = useDef()
  return (
    <g>
      <rect width={W} height={H} fill={def.url('kz-sky-dome')} />
      <rect width={W} height={H} fill={def.url('kz-sky-deep')} />
      <rect width={W} height={H} fill={def.url('kz-sky-glow')} />
      <rect width={W} height={H} fill={def.url('kz-sky-basin')} />
    </g>
  )
}

// Pinta um volume: corpo em degradê, sombras das dobras, luz e brilho das cristas e, se tiver, a base escura.
function Mass({ v, s }: { v: Volume; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={v.body} fill={def.url('kz-sky-cloud')} />
      <path d={v.shade} fill={SHADE[s]} opacity={0.42} />
      <path d={v.lit} fill={def.url('kz-sky-lit')} />
      <path d={v.glint} fill={LIT[s]} opacity={0.8} />
      {v.base && <path d={v.base} fill={def.url('kz-sky-base')} />}
    </g>
  )
}

// Bolotas de borda esfumada: cada elipse com o degradê radial dela (o degradê vale para a caixa de cada uma), giradas rot°.
function Soft({ items, fill, opacity, rot }: { items: Box[]; fill: string; opacity?: number; rot?: number }) {
  const def = useDef()
  return (
    <g fill={def.url(`kz-sky-soft-${fill}`)} opacity={opacity}>
      {items.map(([x, y, rx, ry], k) => (
        <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} transform={rot ? `rotate(${rot} ${num(x)} ${num(y)})` : undefined} />
      ))}
    </g>
  )
}

// Deriva lenta de um grupo de nuvens (o vaivém é longo e suave: ninguém o vê voltar). O vento do alto vem do oeste.
function Drift({ by, dur, children }: { by: number; dur: number; children: ReactNode }) {
  return (
    <g className="kz-sky-drift" style={{ '--drift': `${by}px`, '--dur': `${dur}s` } as CSSProperties}>
      {children}
    </g>
  )
}

// Grupo que respira (a opacidade vai de low a 1 e volta): raios, cortinas, a auréola.
function Breathe({ dur, low, lag = 0, children }: { dur: number; low: number; lag?: number; children: ReactNode }) {
  return (
    <g className="kz-sky-breathe" style={{ '--dur': `${dur}s`, '--low': low, animationDelay: `${-lag}s` } as CSSProperties}>
      {children}
    </g>
  )
}

/*
 * Primavera: o véu leitoso com o arco do halo, as mechas altas, os cúmulos macios (o halo de bruma, o volume e de novo a
 * bruma por cima da base) e as faixas de kasumi sobre a bacia, com o rosado das flores; à direita, a bruma na crista.
 */
function Spring({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={VEIL} fill={def.url('kz-sky-veil')} />
      <Soft items={VEIL_FIBERS} fill="lit" opacity={0.4} rot={4} />
      <g fill="none">
        {HALO_RINGS.map(([dr, color, width, opacity], k) => <circle key={k} cx={SUN[0][0]} cy={SUN[0][1]} r={HALO_R + dr} stroke={color} strokeWidth={width} opacity={opacity} />)}
      </g>
      <Drift by={36} dur={58}>
        <Soft items={WISP_TAILS} fill="lit" opacity={0.5} rot={-3} />
        <Soft items={soft(WISP_PUFFS, 0.2, 0.4, 1.9, 0.8)} fill="shade" opacity={0.25} />
        <Soft items={soft(WISP_PUFFS, 0, 0, 1.7, 0.78)} fill="lit" opacity={0.7} />
        <Soft items={soft(WISP_PUFFS, -0.2, -0.25, 1, 0.45)} fill="lit" />
      </Drift>
      {SPRING_CUMULI.slice(3).map((v, k) => (
        <g key={k}>
          <Soft items={SPRING_BLUR[k + 3]} fill="lit" opacity={0.5} />
          <Mass v={v} s={s} />
        </g>
      ))}
      <Drift by={30} dur={66}>
        {SPRING_CUMULI.slice(0, 3).map((v, k) => (
          <g key={k}>
            <Soft items={SPRING_BLUR[k]} fill="lit" opacity={0.5} />
            <Mass v={v} s={s} />
            <Soft items={soft(SPRING_HEAPS[k].filter(([, y, r]) => y + r > SPRING_BOXES[k][1] - 8), 0, 0.7, 1.6, 0.8)} fill="mid" opacity={0.75} />
          </g>
        ))}
      </Drift>
      <Soft items={KASUMI_ROSE} fill="rose" opacity={0.55} />
      {KASUMI_BANDS.slice(3).map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-kasumi')} />)}
      <Drift by={40} dur={50}>
        {KASUMI_BANDS.slice(0, 3).map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-kasumi')} />)}
      </Drift>
      <path d={KASUMI_LIGHT} fill={LIT[s]} opacity={0.3} />
      <Soft items={SPRING_MIST} fill="haze" opacity={0.5} rot={-19} />
    </g>
  )
}

/*
 * Verão: a bigorna ao longe com o aguaceiro e o relâmpago, a torre da esquerda, o capuz e o nyūdōgumo (o topo que incha,
 * a sombra dos flancos), os cúmulos miúdos rente às montanhas e os de perto derivando com os fiapos.
 */
function Summer({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={ANVIL_TOP} fill={def.url('kz-sky-cap')} />
      <Soft items={ANVIL_FIBERS} fill="lit" opacity={0.6} />
      <Mass v={ANVIL} s={s} />
      <Breathe dur={9} low={0.5}>
        <Soft items={SHOWER_VEIL} fill="shade" opacity={0.6} rot={12} />
        <path d={SHOWER} fill="none" stroke={def.url('kz-sky-shower')} strokeWidth={1.2} strokeLinecap="round" />
      </Breathe>
      <g className="kz-sky-flash">
        <Soft items={[[78, 214, 26, 15], [60, 196, 14, 9]]} fill="flash" />
      </g>
      <Mass v={NYUDO_LEFT} s={s} />
      <path d={PILEUS} fill={def.url('kz-sky-cap')} />
      <Mass v={NYUDO} s={s} />
      <g className="kz-sky-swell">
        <Mass v={NYUDO_TOP} s={s} />
      </g>
      <Soft items={NYUDO_FLANKS} fill="shade" opacity={0.5} />
      {SUMMER_CUMULI.slice(3).map((v, k) => <Mass key={k} v={v} s={s} />)}
      <Drift by={34} dur={64}>
        {SUMMER_CUMULI.slice(0, 3).map((v, k) => <Mass key={k} v={v} s={s} />)}
        <path d={FRACTUS} fill={MIDTONE[s]} opacity={0.6} />
      </Drift>
    </g>
  )
}

/*
 * Outono: o disco com a auréola, os cirros no alto, o rastro velho, o céu de escamas em contraluz (o véu das manchas, o
 * corpo dos flocos, a sombra do lado oposto ao sol, a luz do lado dele e o ouro dos mais próximos), as lentes a sotavento
 * do Atago e, na frente do sol, as barras de estrato com a barriga acesa.
 */
function Autumn({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Breathe dur={9} low={0.75}>
        <circle cx={SUN[2][0]} cy={SUN[2][1]} r={110} fill={def.url('kz-sky-aureole')} />
      </Breathe>
      <circle cx={SUN[2][0]} cy={SUN[2][1]} r={15} fill="#FFE6A6" opacity={0.6} />
      <circle cx={SUN[2][0]} cy={SUN[2][1]} r={11.5} fill="#FFF6DA" />
      <circle cx={SUN[2][0]} cy={SUN[2][1]} r={8} fill="#FFFFFF" opacity={0.85} />
      <Drift by={30} dur={48}>
        {CIRRUS.map(({ wide, thin, wisps, ang }, k) => (
          <g key={k}>
            <Soft items={wisps} fill="lit" opacity={0.4} rot={ang} />
            <g fill="none" stroke={def.url('kz-sky-fiber')} strokeLinecap="round">
              <path d={wide} strokeWidth={3.6} opacity={0.3} />
              <path d={thin} strokeWidth={1.1} opacity={0.5} />
            </g>
          </g>
        ))}
      </Drift>
      <Drift by={18} dur={70}>
        <Soft items={TRAIL_KNOTS.map(([x, y, rx, ry]) => [x, y + 1.5, rx * 1.2, ry * 1.3])} fill="shade" opacity={0.3} rot={-3} />
        <Soft items={TRAIL_KNOTS} fill="lit" opacity={0.75} rot={-3} />
        <Soft items={TRAIL_DROPS} fill="lit" opacity={0.5} />
      </Drift>
      <Soft items={SCALE_PATCHES.map(([x, y, rx, ry]) => [x, y, rx * 0.95, ry * 0.85])} fill="lit" opacity={0.18} />
      <Soft items={SCALES.map(([x, y, rx, ry]) => [x, y, rx * 1.3, ry * 1.25])} fill="mid" opacity={0.85} />
      <Soft items={SCALES.filter(([, , rx]) => rx > 3.5).map((b) => sunward(b, -0.4, 1, 0.75))} fill="shade" opacity={0.45} />
      <Soft items={SCALES.filter(([, , rx]) => rx > 3).map((b) => sunward(b, 0.4, 0.7, 0.55))} fill="lit" />
      <Soft items={SCALES_NEAR.map((b) => sunward(b, 0.3, 1.1, 0.9))} fill="gold" opacity={0.8} />
      {LENSES.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-cap')} opacity={0.9} />)}
      {BAR_PATHS.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-bar')} />)}
      <path d={BAR_GLOW} fill="#FFD890" opacity={0.85} />
      <path d={BAR_RIM} fill={LIT[s]} opacity={0.5} />
      <Soft items={AUTUMN_MIST} fill="gold" opacity={0.35} rot={-19} />
    </g>
  )
}

/*
 * Inverno: o teto de rolos (corpo, barriga escura, franja clara), a claridade em volta da fresta, o azul desbotado dela com
 * o disco pálido, o véu e os farrapos por cima, a borda acesa e a escada de luz; embaixo, as faixas de neve com as
 * cortinas que respiram e derivam sobre as montanhas, os farrapos que correm e a nuvem baixa agarrada ao monte.
 */
function Winter() {
  const def = useDef()
  return (
    <g>
      {ROLLS.rolls.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-roll')} />)}
      <Soft items={ROLLS.sacks} fill="belly" opacity={0.45} />
      <Soft items={ROLLS.rims} fill="rim" opacity={0.4} />
      <rect width={W} height={360} fill={def.url('kz-sky-pale')} />
      <Soft items={GAP} fill="gap" />
      <circle cx={GAP_AT[0]} cy={GAP_AT[1]} r={22} fill={def.url('kz-sky-soft-rim')} />
      <circle cx={GAP_AT[0]} cy={GAP_AT[1]} r={8.5} fill="#FFFDF4" opacity={0.92} />
      <Soft items={[[GAP_AT[0] - 6, GAP_AT[1] + 2, 40, 7], [GAP_AT[0] + 30, GAP_AT[1] - 3, 30, 5]]} fill="rim" opacity={0.55} />
      <path d={GAP_SHREDS} fill="#8A919C" opacity={0.7} />
      <Soft items={GAP_RIM} fill="rim" />
      <Breathe dur={13} low={0.3}>
        {LADDER.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-ladder')} opacity={0.45} />)}
      </Breathe>
      <Drift by={26} dur={44}>
        {CURTAINS.map((_, k) => (
          <Breathe key={k} dur={9 + k * 1.3} low={0.45} lag={k * 2.1}>
            <Soft items={CURTAIN_VEILS.slice(k * 2, k * 2 + 2)} fill="curtain" opacity={0.6} />
            <path d={CURTAIN_STREAKS[k]} fill="none" stroke={def.url('kz-sky-streak')} strokeWidth={1.3} strokeLinecap="round" strokeDasharray="1.5 4" />
          </Breathe>
        ))}
      </Drift>
      <path d={SNOW_CORES} fill={def.url('kz-sky-snowband')} opacity={0.6} />
      <Soft items={soft(SNOW_PUFFS, 0, 0.1, 1.9, 0.9)} fill="snow" opacity={0.7} />
      <Soft items={soft(SNOW_PUFFS, -0.2, -0.45, 1.2, 0.4)} fill="rim" opacity={0.35} />
      <Drift by={32} dur={36}>
        <Soft items={soft(SCUD_PUFFS, 0, 0, 1.8, 0.8)} fill="snow" opacity={0.55} />
      </Drift>
      <Drift by={-20} dur={30}>
        <Soft items={WINTER_MIST} fill="rim" opacity={0.75} rot={-19} />
      </Drift>
    </g>
  )
}

// Perspectiva aérea: a névoa da estação engole as nuvens rente às montanhas; no outono o arrebol tinge essa faixa.
function Horizon({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <rect y={120} width={W} height={H - 120} fill={def.url('kz-sky-haze')} opacity={HAZE_SHOWN[s]} />
      {s === 2 && <rect y={130} width={W} height={H - 130} fill={def.url('kz-sky-blush')} />}
    </g>
  )
}

// Raios do poente: as fatias de sombra azulada e, entre elas, as de luz, em dois turnos que respiram devagar com as nuvens.
function Rays() {
  const def = useDef()
  return (
    <g>
      {SHADE_RAYS.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-ray-shade')} opacity={0.36} />)}
      {[LIGHT_RAYS, LATE_RAYS].map((paths, j) => (
        <Breathe key={j} dur={11 + j * 3} low={0.35} lag={j * 6}>
          {paths.map((d, k) => <path key={k} d={d} fill={def.url('kz-sky-ray')} opacity={0.5} />)}
        </Breathe>
      ))}
    </g>
  )
}

/*
 * Voo em círculo num plano horizontal visto de baixo e de lado: o vaivém de x e o de y, defasados de um quarto, fazem a
 * volta; o corpo gira com o rumo; o grupo de fora achata tudo (flat) como a perspectiva achata o círculo.
 */
function Orbit({ at: center, r, dur, phase, cw, flat, children }: { at: Pt; r: number; dur: number; phase: number; cw: boolean; flat: number; children: ReactNode }) {
  const lag = -phase * dur
  return (
    <g transform={`translate(${pt(center)}) scale(1 ${flat})`}>
      <g className="kz-sky-orbit-x" style={{ '--r': `${num(r)}px`, animationDuration: `${dur / 2}s`, animationDelay: `${lag}s` } as CSSProperties}>
        <g className="kz-sky-orbit-y" style={{ animationDuration: `${dur / 2}s`, animationDelay: `${lag - dur * (cw ? 0.75 : 0.25)}s` }}>
          <g className="kz-sky-turn" style={{ '--turn0': cw ? '-90deg' : '90deg', '--turn1': cw ? '270deg' : '-270deg', animationDuration: `${dur}s`, animationDelay: `${lag}s` } as CSSProperties}>
            {children}
          </g>
        </g>
      </g>
    </g>
  )
}

// Travessia em linha reta, com a ave virada para o rumo; o atraso negativo já abre a cena com ela no meio do caminho.
function Cross({ from, to, dur, delay, size, children }: { from: Pt; to: Pt; dur: number; delay: number; size: number; children: ReactNode }) {
  const style = { '--from': `${num(from[0])}px ${num(from[1])}px`, '--to': `${num(to[0])}px ${num(to[1])}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` }
  return (
    <g className="kz-sky-cross" style={style as CSSProperties}>
      <g transform={`rotate(${num(angleOf(from, to))}) scale(${num(size)})`}>{children}</g>
    </g>
  )
}

// Asas que batem: encolhem até flap da altura, a cada beat segundos.
const flap = (beat: number, lag: number, depth: number) => ({ '--flap': depth, animationDuration: `${num(beat)}s`, animationDelay: `${num(-lag)}s` }) as CSSProperties

// Milhafres o ano todo, planando nas térmicas: a asa inclina devagar nas curvas e a cauda torce para governar.
function Kites() {
  return (
    <g>
      {KITES.map(({ size, ...orbit }, k) => (
        <Orbit key={k} flat={0.5} {...orbit}>
          <g transform={`scale(${size})`}>
            <g className="kz-sky-bank" style={{ animationDuration: `${orbit.dur / 2}s`, animationDelay: `${-k * 2.7}s` }}>
              <path d={KITE.wings} fill="#40312A" />
              <path d={KITE.coverts} fill="#2C211B" opacity={0.7} />
              <path d={KITE.trailing} fill="#221A16" opacity={0.6} />
              <path d={KITE.windows} fill="#A2927E" opacity={0.8} />
              <path d={KITE.carpal} fill="#1C1512" opacity={0.75} />
              <path d={KITE.barring} fill="none" stroke="#2A201A" strokeWidth={0.4} opacity={0.6} />
              <path d={KITE.fingers} fill="none" stroke="#1E1814" strokeWidth={0.5} />
            </g>
            <g className="kz-sky-tail" style={{ animationDelay: `${-k * 1.3}s` }}>
              <path d={KITE.tail} fill="#5A4636" />
              <path d={KITE.bars} fill="none" stroke="#32261E" strokeWidth={0.55} />
            </g>
            <path d={KITE.feet} fill="none" stroke="#D8B040" strokeWidth={0.8} strokeLinecap="round" />
            <path d={KITE.body} fill="#523F32" />
            <path d={KITE.streaks} fill="none" stroke="#2C221C" strokeWidth={0.45} />
            <path d={KITE.head} fill="#A8987E" />
            <path d={KITE.mask} fill="none" stroke="#3A2C24" strokeWidth={0.6} />
            <path d={KITE.cere} fill="#E0C050" />
            <path d={KITE.beak} fill="#2A2420" />
          </g>
        </Orbit>
      ))}
    </g>
  )
}

// Andorinhas em voltas rápidas, batendo as asas aos arrancos entre os planeios.
function Swallows() {
  return (
    <g>
      {SWALLOW_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="kz-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <g className="kz-sky-beat" style={{ animationDelay: `${-k * 0.37}s` }}>
              <path d={SWALLOW.wings} fill="#1C2030" />
              <path d={SWALLOW.lining} fill="#C8BEB0" opacity={0.6} />
            </g>
            <path d={SWALLOW.body} fill="#232838" />
            <path d={SWALLOW.mirrors} fill="none" stroke="#F0EAE0" strokeWidth={0.7} />
            <path d={SWALLOW.belly} fill="#EEE4D4" />
            <path d={SWALLOW.throat} fill="#8C3C26" />
            <path d={SWALLOW.collar} fill="none" stroke="#161A26" strokeWidth={0.7} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Andorinhões do verão: foices pretas contra o azul, com o branco do uropígio piscando nas viradas.
function Swifts() {
  return (
    <g>
      {SWIFT_LOOPS.map(({ style, size }, k) => (
        <g key={k} className="kz-sky-loop" style={style}>
          <g transform={`scale(${size})`}>
            <path className="kz-sky-beat" d={SWIFT.wings} fill="#22242C" style={{ animationDuration: '1.7s', animationDelay: `${-k * 0.29}s` }} />
            <path d={SWIFT.body} fill="#2A2C34" />
            <path d={SWIFT.scales} fill="none" stroke="#6A6C74" strokeWidth={0.4} />
            <path d={SWIFT.rump} fill="#F2F0EA" />
            <path d={SWIFT.throat} fill="#D6D2CA" />
          </g>
        </g>
      ))}
    </g>
  )
}

// Uma garça, branca ou real, com batidas lentas e fundas.
function Wader({ ink, beat, lag }: { ink: typeof EGRET_INK; beat: number; lag: number }) {
  return (
    <g>
      <g className="kz-sky-flap" style={flap(beat, lag, 0.6)}>
        <path d={HERON.wings} fill={ink.wing} />
        <path d={HERON.flight} fill={ink.flight} />
        <path d={HERON.shoulder} fill={ink.shoulder} opacity={0.7} />
        <path d={HERON.quills} fill="none" stroke="#3A3C44" strokeWidth={0.35} opacity={0.35} />
      </g>
      <path d={HERON.legs} fill="none" stroke={ink.legs} strokeWidth={0.9} strokeLinecap="round" />
      <path d={HERON.feet} fill="none" stroke={ink.feet} strokeWidth={0.9} strokeLinecap="round" />
      <path d={HERON.body} fill={ink.body} />
      <path d={HERON.neck} fill={ink.neck} />
      <path d={HERON.crop} fill="none" stroke="#8A8C94" strokeWidth={0.4} opacity={0.5} />
      <path d={HERON.bill} fill={ink.bill} />
    </g>
  )
}

// Garças-brancas em fila (primavera e verão) e a garça-real descendo para o Kamo (verão ao inverno).
function Waders({ s }: { s: Season }) {
  return (
    <g>
      {s < 2 && EGRET_CROSSINGS.map((cross, k) => (
        <Cross key={k} {...cross}>
          <Wader ink={EGRET_INK} beat={0.62 + k * 0.03} lag={k * 0.22} />
        </Cross>
      ))}
      {s > 0 && (
        <Cross {...HERON_CROSSING}>
          <Wader ink={HERON_INK} beat={0.8} lag={0} />
        </Cross>
      )}
    </g>
  )
}

// Um corvo: asas que batem devagar e fundo, cauda em leque, corpo e o bico pesado.
function Crow({ beat, lag }: { beat: number; lag: number }) {
  return (
    <g>
      <g className="kz-sky-flap" style={flap(beat, lag, 0.4)}>
        <path d={CROW.wings} fill="#18181C" />
        <path d={CROW.gloss} fill="#30344A" opacity={0.6} />
      </g>
      <path d={CROW.tail} fill="#1C1C22" />
      <path d={CROW.vanes} fill="none" stroke="#0C0C10" strokeWidth={0.4} />
      <path d={CROW.body} fill="#141418" />
      <path d={CROW.head} fill="#101014" />
    </g>
  )
}

// Corvos voltando ao monte no outono; no inverno, três que cruzam baixo.
function Crows({ s }: { s: Season }) {
  return (
    <g>
      {CROW_CROSSINGS[s === 2 ? 0 : 1].map((cross, k) => (
        <Cross key={k} {...cross}>
          <Crow beat={0.36 + (k % 4) * 0.04} lag={k * 0.2} />
        </Cross>
      ))}
    </g>
  )
}

// Uma gaivota: as asas (que batem, ou só inclinam quando ela plana na térmica), o corpo branco, a pinta, o bico e os pés.
function Gull({ soaring, lag }: { soaring: boolean; lag: number }) {
  return (
    <g>
      <g className={soaring ? 'kz-sky-bank' : 'kz-sky-flap'} style={soaring ? { animationDuration: '6s', animationDelay: `${num(-lag * 9)}s` } : flap(0.44, lag, 0.35)}>
        <path d={GULL.wings} fill="#F2F4F6" />
        <path d={GULL.dusky} fill="#8A9098" opacity={0.75} />
        <path d={GULL.wedge} fill="#FFFFFF" />
        <path d={GULL.tips} fill="#1E2026" />
      </g>
      <path d={GULL.feet} fill="none" stroke="#C83C2C" strokeWidth={0.7} strokeLinecap="round" />
      <path d={GULL.body} fill="#FBFCFC" />
      <path d={GULL.spot} fill="none" stroke="#4A4E56" strokeWidth={0.7} strokeLinecap="round" />
      <path d={GULL.bill} fill="#B8322A" />
    </g>
  )
}

// Gaivotas do inverno: a coluna que sobe em espiral e as que já saem em fila por cima do monte, rumo ao lago.
function Gulls() {
  return (
    <g>
      {GULL_COLUMN.map(({ size, ...orbit }, k) => (
        <Orbit key={k} flat={0.42} {...orbit}>
          <g transform={`scale(${num(size)})`}>
            <Gull soaring lag={orbit.phase} />
          </g>
        </Orbit>
      ))}
      {GULL_CROSSINGS.map((cross, k) => (
        <Cross key={k} {...cross}>
          <Gull soaring={false} lag={k * 0.13} />
        </Cross>
      ))}
    </g>
  )
}

// Bando de pombos do templo rodando por cima do salão: a formação inteira vira com o rumo e cada um bate no seu tempo.
function Pigeons() {
  return (
    <g className="kz-sky-loop" style={PIGEON_LOOPS[0].style}>
      {PIGEONS.map(({ at: [x, y], size, ink: [dark, pale, edge] }, k) => (
        <g key={k} transform={`translate(${pt([x, y])}) scale(${num(size)})`}>
          <g className="kz-sky-flap" style={flap(0.2 + (k % 3) * 0.015, k * 0.07, 0.3)}>
            <path d={PIGEON.wings} fill={pale} />
            <path d={PIGEON.edge} fill={edge} />
          </g>
          <path d={PIGEON.tail} fill={dark} />
          <path d={PIGEON.band} fill={edge} />
          <path d={PIGEON.body} fill={dark} />
          <path d={PIGEON.head} fill={edge} opacity={0.6} />
          <path d={PIGEON.bill} fill="#3A3634" />
        </g>
      ))}
    </g>
  )
}

// Patos do inverno em cunha, com as batidas curtas e rápidas, cada um um pouco depois do da frente.
function Ducks() {
  return (
    <Cross from={[-90, 84]} to={[1360, -6]} dur={24} delay={15} size={0.5}>
      {DUCKS.map(([x, y], k) => (
        <g key={k} transform={`translate(${pt([x, y])})`}>
          <g className="kz-sky-flap" style={flap(0.15, Math.hypot(x, y) * 0.004, 0.3)}>
            <path d={DUCK.wings} fill="#B4B2AC" />
            <path d={DUCK.edge} fill="#4A4640" />
          </g>
          <path d={DUCK.body} fill="#A8A29A" />
          <path d={DUCK.breast} fill="#5A3A2C" />
          <path d={DUCK.neck} fill="#22382E" />
          <path d={DUCK.head} fill="#1E3A2C" />
          <path d={DUCK.collar} fill="none" stroke="#F0EEE8" strokeWidth={0.7} />
          <path d={DUCK.bill} fill="#D0B040" />
        </g>
      ))}
    </Cross>
  )
}

// Avião do outono, alto e devagar, com os dois rastros novos atrás.
function Plane() {
  const def = useDef()
  return (
    <Cross from={[-220, 118]} to={[1500, 6]} dur={110} delay={34} size={0.6}>
      <path d={PLANE.trails} fill={def.url('kz-sky-trail')} />
      <path d={PLANE.wings} fill="#E8DCCC" />
      <path d={PLANE.stabilizer} fill="#E8DCCC" />
      <path d={PLANE.engines} fill="none" stroke="#B8AC9C" strokeWidth={1.2} strokeLinecap="round" />
      <path d={PLANE.fuselage} fill="#FFF8EA" />
    </Cross>
  )
}

/*
 * Céu inteiro, do fundo para a frente: a abóbada, as nuvens da estação (com o sol dela), a névoa do horizonte por cima
 * delas, os raios do poente e, na frente, as aves da estação e os milhafres.
 */
export function Sky({ s }: { s: Season }) {
  return (
    <g>
      <SkyDefs s={s} />
      <Dome />
      {s === 0 && <Spring s={s} />}
      {s === 1 && <Summer s={s} />}
      {s === 2 && <Autumn s={s} />}
      {s === 3 && <Winter />}
      <Horizon s={s} />
      {s === 2 && <Rays />}
      <g className="place-day">
        {s === 2 && <Plane />}
        {s === 3 && <Gulls />}
        {s === 3 && <Ducks />}
        <Waders s={s} />
        {s >= 2 && <Crows s={s} />}
        {s < 3 && <Pigeons />}
        {s < 2 && <Swallows />}
        {s === 1 && <Swifts />}
        <Kites />
      </g>
    </g>
  )
}
