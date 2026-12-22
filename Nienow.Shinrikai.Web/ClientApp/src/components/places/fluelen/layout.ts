import { noise, type Pt } from '../../battle/art'

/**
 * Medidas e cores compartilhadas pelas partes de Flüelen. A vista é a da encosta acima da vila, olhando para noroeste
 * sobre o Urnersee, o braço sul do lago dos Quatro Cantões: à esquerda, embaixo, a vila com a igreja branca e o porto; a
 * linha do Gotthard desce na diagonal, colada à margem, do fundo da vila até o canto de baixo; à direita o lago turquesa
 * e, do outro lado, o Gitschen, de calcário cinza, que sobe direto da água e enche o meio do quadro, com as cristas do
 * Urirotstock à direita e a planície do Reuss e Altdorf à esquerda, contra as montanhas azuladas do vale.
 */
export { FADE_MS, on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720

// Linha d'água da margem de lá, ao pé do Gitschen: o reflexo das montanhas é espelhado em torno dela.
export const WATER = 372
export const FLIP = `matrix(1 0 0 -1 0 ${2 * WATER})`

/*
 * Lago: a margem de lá corre quase reta em WATER; a de cá desce na diagonal, do porto (a ponta mais à esquerda, onde a
 * água entra entre o cais e o bosque da orla) até o canto de baixo, ao lado da linha.
 */
export const LAKE: Pt[] = [
  [520, 374], [640, 371], [800, 370], [1000, 371], [1160, 372], [1290, 373], [1290, 730], [930, 730], [872, 684], [812, 636],
  [752, 592], [694, 552], [636, 514], [584, 482], [540, 456], [500, 436], [462, 420], [436, 408], [446, 394], [476, 384],
]
export const LAKE_D = `M${LAKE.map(([x, y]) => `${x} ${y}`).join('L')}Z`

// Ponto dentro do lago (par-ímpar), para brilho, barcos e aves caírem na água.
export function inLake([x, y]: Pt) {
  let inside = false
  LAKE.forEach((a, i) => {
    const b = LAKE[(i + 1) % LAKE.length]
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) inside = !inside
  })
  return inside
}
// Ponto sorteado no lago entre as alturas y0 e y1.
export const onLake = (seed: number, y0: number, y1: number): Pt => {
  for (let k = seed; ; k += 2) {
    const p: Pt = [noise(k) * W, y0 + noise(k + 1) * (y1 - y0)]
    if (inLake(p)) return p
  }
}

/*
 * Linha do Gotthard em perspectiva: uma reta que foge de NEAR (no pé do quadro, escala 1) para VANISH. q é a distância
 * ao longo dela, medida em px na escala de NEAR (0 em NEAR, crescendo para o fundo); a escala no ponto q é scale(q) e as
 * medidas de lado e de altura encolhem com ela, as de comprimento (ao longo da linha) com o quadrado dela. ACROSS é a
 * direção de lado no chão (horizontal na tela, de distância constante): para a direita fica o lago, para a esquerda a
 * vila. Em NEAR, 1 m de altura ou de lado mede MPX px e 1 m ao longo da linha mede 5,3 px.
 */
export const NEAR: Pt = [704, 693]
export const VANISH: Pt = [-804, -75]
export const Z = Math.hypot(NEAR[0] - VANISH[0], NEAR[1] - VANISH[1])
export const MPX = 6.4
export const scale = (q: number) => Z / (Z + q)
export const track = (q: number, side = 0, up = 0): Pt => {
  const s = scale(q)
  return [VANISH[0] + (NEAR[0] - VANISH[0]) * s + side * MPX * s, VANISH[1] + (NEAR[1] - VANISH[1]) * s - up * MPX * s]
}
// Ângulo da linha na tela, apontando para o fundo.
export const TRACK_DEG = (Math.atan2(VANISH[1] - NEAR[1], VANISH[0] - NEAR[0]) * 180) / Math.PI
// Onde a linha entra atrás das casas da vila (o trem some ali) e onde sai pelo pé do quadro.
export const TRACK_FAR = 1080
export const TRACK_NEAR = -70
// Estrada da beira do lago, do lado da vila, e a cerca de árvores entre ela e a linha (em metros de lado).
export const ROAD = [-13, -7]
export const TREE_ROW = -4.6

// Cada trem (InterRegio, Panorama ou cargueiro, Traverso) tem a sua vez de 46 s na linha; os três nunca se cruzam.
export const TRAIN_LOOP_S = 46

/*
 * Vapor de rodas: entra pela direita, longe, por trás do abeto da moldura, vem para a esquerda pelo largo, vira e desce
 * na direção da câmera, até sumir atrás da sacada. SHIP_PATH é a linha d'água no meio do casco: o ponto de partida e os
 * três pontos de cada curva de Bézier; passa a mais de 100 px da margem de cá. SHIP_RUN_S é a travessia dentro do ciclo.
 */
export const SHIP_PATH: Pt[] = [[1450, 392], [1300, 397], [1110, 408], [990, 446], [915, 470], [884, 516], [906, 580], [928, 642], [1000, 760], [1100, 940]]
export const SHIP_LOOP_S = 84
export const SHIP_RUN_S = 70

// Gitschen: o cume e a linha d'água ao pé dele.
export const PEAK: Pt = [760, 70]

// Paleta por estação (primavera, verão, outono, inverno).
export const PALETTE = {
  skyTop: ['#4C84C8', '#2762B6', '#356CBA', '#46566E'],
  skyLow: ['#DAE8F2', '#C6DEF0', '#CEE0EE', '#AAB6C4'],
  haze: ['#D4E4F2', '#C8DEF2', '#CCDEF0', '#D2DCE8'],
  far: ['#7E98B8', '#6888B0', '#8494B0', '#A6B4C8'],
  farLit: ['#A6BAD2', '#94B0CE', '#AAB4C8', '#C8D2E0'],
  // Calcário do Gitschen: cinza claro ao sol, azulado na sombra.
  rock: ['#9AA0A6', '#9EA2A4', '#A49E98', '#9CA4B0'],
  rockLit: ['#C8CAC8', '#D0D0CA', '#D2C8B8', '#D4DAE2'],
  rockShade: ['#5E6878', '#5A6676', '#64646E', '#6E7A8C'],
  forest: ['#3E6A3E', '#2E5A32', '#3E5A34', '#3A4E42'],
  forestDark: ['#26442C', '#1C3C24', '#283C26', '#2C3A36'],
  // Faias e bordos da encosta: verde-novo, verde fundo, amarelo e cobre, e os galhos nus.
  beech: ['#8CBE4E', '#4E8A3A', '#D69A2E', '#8A7A6E'],
  beechLit: ['#B6DA72', '#6EA64A', '#F0BC48', '#A8988A'],
  larch: ['#A6CC62', '#5E9440', '#E8A632', '#9A8A70'],
  pasture: ['#9CC85A', '#7CB04E', '#B4AE62', '#E8EEF4'],
  pastureLit: ['#BEDE7A', '#A0CA68', '#CCC27A', '#F6F8FA'],
  meadow: ['#8CBE52', '#6AA444', '#9EAA52', '#E4EAF0'],
  // Lago: o turquesa da água de degelo, mais leitoso na primavera e no verão, mais escuro e limpo no inverno.
  lake: ['#389CA8', '#1C92A2', '#218892', '#3A7686'],
  lakeDeep: ['#286C7A', '#14606E', '#185A68', '#2A5060'],
  lakeLight: ['#A4DADE', '#84D6DE', '#8CD0DA', '#9EBAC8'],
  roof: ['#8A4A3A', '#8A4A3A', '#844636', '#E8EEF4'],
  light: ['#FFF6E6', '#FFFFF4', '#FFF4DC', '#EAF0FF'],
}
export const SNOW = '#F4F8FC'
export const SNOW_SHADE = '#BCCADC'
