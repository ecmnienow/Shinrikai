import type { Pt } from '../../battle/art'

/**
 * Medidas e cores compartilhadas pelas partes do Sagano Torokko. A vista é de dentro da garganta do Hozu (Hozukyō), da
 * margem rochosa, perto da água, olhando rio acima: o rio esmeralda vem do fundo, entre as encostas íngremes, e passa
 * por baixo da ponte de ferro que cruza a garganta de lado a lado, vista de frente e um pouco de baixo. O trem sai do
 * túnel da encosta esquerda, atravessa a ponte e para na estação Torokko Hozukyō, na ponta direita, antes do túnel
 * seguinte. Assim o trem aparece inteiro, de lado, em todas as estações, contra a mata e o vale ao fundo.
 */
export { FADE_MS, on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720
// Escala na distância da ponte: px por metro.
export const M = 10

// Linha d'água ao pé dos pilares da ponte: o reflexo do fundo e da ponte é espelhado em torno dela.
export const WATER = 476
export const FLIP = `matrix(1 0 0 -1 0 ${2 * WATER})`

/*
 * Água: a margem esquerda desce da rocha ao pé do encontro esquerdo até o canto de baixo, a direita sai do pé do
 * encontro direito e da estação; no meio, o rio sobe para o fundo da garganta (a linha mais alta, em 460, é a água mais
 * distante, vista por baixo da treliça).
 */
export const RIVER: Pt[] = [
  [-10, 572], [40, 542], [100, 510], [150, 490], [200, 483], [320, 476], [460, 468], [560, 462], [640, 460], [730, 462],
  [840, 468], [960, 476], [1040, 482], [1160, 487], [1236, 495], [1290, 512], [1290, 730], [-10, 730],
]
export const RIVER_D = `M${RIVER.map(([x, y]) => `${x} ${y}`).join('L')}Z`

/*
 * Ponte do Hozugawa (a única travessia do rio principal na linha): treliça Warren de banzo superior curvo (camelback),
 * com montantes, pintada de verde, de 85 m de vão livre sobre o rio, apoiada em dois encontros de tijolo vermelho e
 * pedra cinza. O trem passa por dentro dela: a treliça do lado de cá fica na frente do trem. Dos encontros às bocas dos
 * túneis e à estação, vigas de alma cheia pretas sobre a rocha. RAIL é o topo do trilho; truss, o x dos dois apoios da
 * treliça; trussEnd e trussMid, a altura dela (do trilho ao banzo superior) nas pontas e no meio do vão.
 */
export const RAIL = 306
export const BRIDGE = {
  left: 112,
  right: 1040,
  truss: [176, 1026] as Pt,
  trussEnd: 78,
  trussMid: 118,
}

/*
 * Túneis: a boca esquerda (de onde o trem sai) e a direita (para onde ele vai), cada uma com o x do lado de dentro da
 * boca, onde o trem some, e a largura e a altura da abertura. O trem só é visto entre as duas (TRAIN_CLIP).
 */
export const TUNNEL_LEFT = { x: 100, width: 46, height: 60 }
export const TUNNEL_RIGHT = { x: 1246, width: 46, height: 60 }
export const TRAIN_CLIP = { x0: TUNNEL_LEFT.x, x1: TUNNEL_RIGHT.x }

// Estação Torokko Hozukyō, sem funcionários, entre dois túneis: a plataforma do lado de cá da linha, do fim da ponte ao
// túnel direito, com os tanukis de Shigaraki.
export const STATION = { x0: 1040, x1: 1240 }

/*
 * Trem, rumo a Kameoka (para a direita): na frente o SK200-1 (vagão nº 1, com a cabine de comando), depois SK100-2,
 * SK100-11, SK100-1, o SK300-1 "The Rich" (nº 5, aberto) e, atrás, a locomotiva DE10 1104, que fica sempre do lado de
 * Saga e empurra nesse sentido. Medidas em px já na escala M, com x = 0 na ponta dianteira do engate do SK200 e o trem
 * crescendo para a esquerda (x negativo).
 */
export const TRAIN = {
  loco: 142,
  car: 136,
  gap: 4,
  cars: 5,
  // Do trilho ao teto do vagão e ao topo da cabine da locomotiva.
  carHeight: 36,
  cabHeight: 39,
}
export const TRAIN_LENGTH = TRAIN.loco + TRAIN.cars * (TRAIN.car + TRAIN.gap)
// Onde a ponta do trem para: na plataforma, rente ao túnel direito.
export const TRAIN_STOP = 1226
// Volta inteira do trem: sai do túnel, para na estação, segue e some; o resto da volta ele passa dentro do túnel.
export const TRAIN_LOOP_S = 44

/*
 * Barcos do Hozugawa kudari: descem do fundo da garganta, passam por baixo da ponte e vêm para quem olha, saindo por
 * baixo, à esquerda do meio. BOAT_PATH é a linha do meio do canal (pedras e espuma ficam fora de BOAT_HALF * depth(y)
 * dela); depth(y) é a escala no ponto y da água: 1 na linha da ponte, menor ao fundo, maior perto.
 */
export const BOAT_PATH: Pt[] = [[700, 463], [662, 500], [582, 580], [472, 690], [420, 770]]
export const BOAT_HALF = 70
export const depth = (y: number) => Math.max(0.35, 1 + (y - WATER) / 110)

// Paleta por estação (primavera, verão, outono, inverno): cada parte pode ter as próprias, mas estas amarram o conjunto.
export const PALETTE = {
  skyTop: ['#8EB4D8', '#3A7AC4', '#5288C6', '#9EA8B6'],
  skyLow: ['#EEE6E8', '#C8DEEE', '#F4DCB8', '#D8DCE2'],
  haze: ['#ECE4EC', '#D4E4EE', '#F0DEC6', '#E4E8EC'],
  // Luz que bate nas faces voltadas para quem olha (o sol vem do alto, atrás e à direita de quem olha).
  light: ['#FFF6E6', '#FFFFF0', '#FFD8A0', '#EAF0FF'],
  far: ['#A6B2C8', '#7896B8', '#98A0B6', '#B8C0CA'],
  // Rio Hozu: verde-esmeralda nos poços fundos, mais claro e turquesa no raso, espuma branca nas corredeiras.
  waterDeep: ['#1E5C54', '#135048', '#25524A', '#34504E'],
  water: ['#3E8A7C', '#2C8478', '#4A8274', '#5E7E7C'],
  waterShallow: ['#78B4A2', '#62B4A4', '#86AE92', '#92A8A6'],
  foam: ['#F2F6F2', '#FFFFFF', '#F4F2EA', '#F0F4F8'],
  cedar: ['#2C4834', '#224030', '#2C4230', '#3A3E2E'],
  pine: ['#3C6838', '#2C582C', '#385C34', '#324E38'],
  broadleaf: ['#5C8844', '#3C6C32', '#4C6C38', '#44603C'],
  maple: ['#98C848', '#4C8832', '#C8321C', '#6A5048'],
  mapleLight: ['#C8E876', '#78AE4E', '#F2682A', '#8A7068'],
  yamazakura: ['#F2D0D6', '#487832', '#C86838', '#6A5650'],
  bamboo: ['#A6C064', '#5E9440', '#8AA24E', '#6E8A52'],
  moss: ['#86AC48', '#5C8C38', '#788A3C', '#5E7A4A'],
  grass: ['#98BE5E', '#689842', '#BEA65E', '#B4AC96'],
  bark: ['#5A4A3C', '#4E4034', '#5A4636', '#4A4440'],
  // Rocha da garganta (chert e arenito do grupo Tanba): cinza-azulado, molhado e escuro rente à água.
  rock: ['#8A8C88', '#7E807A', '#8C867C', '#8E9298'],
  rockDark: ['#4A4E4C', '#40463F', '#4C4842', '#565C62'],
  rockLight: ['#B8BAB2', '#AEB0A6', '#BCB4A4', '#C4CAD0'],
}
export const SNOW = '#F4F8FC'
export const SNOW_SHADE = '#C6D2E2'
