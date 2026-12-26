import type { Pt } from '../../battle/art'

/**
 * Medidas e cores compartilhadas pelas partes do Kiyomizu-dera. A vista é a clássica, do Okunoin (a sudeste do Hondō,
 * um pouco acima do piso do palco), olhando para noroeste: o salão principal de telhado de casca de hinoki enche o
 * centro e a direita, com a face sul (a do palco) fugindo para a esquerda e a face leste para a direita; o butai avança
 * sobre a encosta nos pilares de keyaki; à esquerda, atrás, o pagode de três andares e os outros prédios vermelhos
 * entre as árvores, e mais longe a bacia de Quioto com a torre e as montanhas do oeste; à direita e atrás do salão, a
 * mata do monte Otowa; embaixo, o vale Kinunkei de bordos e cerejeiras e, ao pé do palco, a cascata Otowa.
 */
export { FADE_MS, on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720
// Escala no salão: px por metro de altura.
export const M = 12

/*
 * Projeção paralela (sem ponto de fuga, como uma teleobjetiva) do salão, do palco e do que fica junto deles. Em metros:
 * w para oeste, a partir da face leste do salão; n para norte, a partir da borda sul (da frente) do palco; h para cima,
 * a partir do piso do palco. O canto sudeste do palco, no piso, cai em ORIGIN. Oeste foge para a esquerda e sobe um
 * pouco; norte foge para a direita e sobe. Quem está mais perto de quem olha tem w e n menores.
 */
export const ORIGIN: Pt = [790, 420]
export const AXIS_W: Pt = [-10.4, -1.7]
export const AXIS_N: Pt = [6.2, -2.3]
export const P = (w: number, n: number, h = 0): Pt => [
  ORIGIN[0] + w * AXIS_W[0] + n * AXIS_N[0],
  ORIGIN[1] + w * AXIS_W[1] + n * AXIS_N[1] - h * M,
]

/*
 * Hondō: corpo de 36 m (leste-oeste) por 24 m, com o beiral a eave m do piso e a cumeeira (leste-oeste) a ridge m.
 * À frente dele, ao sul, o palco (butai) de 18 m por 10 m, entre as duas alas (gakuya, os alpendres dos músicos), que
 * têm telhado próprio; o guarda-corpo tem rail m. O piso do salão, das alas e do palco é o mesmo (h = 0).
 */
export const HALL = { w0: 0, w1: 36, n0: 10, n1: 34, eave: 6, ridge: 18 }
export const STAGE = { w0: 9, w1: 27, n0: 0, n1: 10, rail: 1.1 }
export const WINGS = [{ w0: 3, w1: 9, n0: 4, n1: 10 }, { w0: 27, w1: 33, n0: 4, n1: 10 }]
// Altura do chão (h, negativa) debaixo do palco e das alas: 13 m abaixo do piso na borda da frente, subindo em degraus
// de pedra até 1 m abaixo ao pé do salão. A leste do salão (w < 0) há um terraço a -1 m, de onde a escada desce à cascata.
export const ground = (n: number) => -13 + 1.2 * Math.min(10, Math.max(0, n))

/*
 * Linhas que amarram as partes na tela (y em cada x, por interpolação de polilinha):
 * HORIZON, o pé das montanhas do oeste, onde a bacia de Quioto acaba; a cidade aparece dali até o topo da mata do
 * recinto (PRECINCT_LINE) e só à esquerda do salão.
 * HILL_LINE, o contorno da mata do monte Otowa contra o céu, atrás e à direita do salão.
 * VALLEY_LINE, o topo das copas do vale e da encosta do lado de cá, que cobrem o pé dos pilares; a clareira da cascata
 * Otowa (OTOWA) fica aberta nelas.
 */
export const HORIZON = 262
export const PRECINCT_LINE: Pt[] = [[0, 338], [120, 330], [250, 336], [380, 348], [470, 356]]
export const HILL_LINE: Pt[] = [[380, 300], [470, 262], [560, 226], [700, 172], [860, 120], [1000, 84], [1140, 52], [1280, 30]]
export const VALLEY_LINE: Pt[] = [[0, 430], [140, 420], [300, 424], [430, 414], [520, 428], [600, 448], [700, 466], [780, 462], [900, 446], [1010, 430], [1110, 420], [1200, 412], [1280, 396]]
export const lineAt = (line: Pt[], x: number) => {
  const k = Math.max(1, line.findIndex(([px]) => px >= x) < 0 ? line.length - 1 : line.findIndex(([px]) => px >= x))
  const [[x0, y0], [x1, y1]] = [line[k - 1], line[k]]
  return y0 + ((y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0))))
}

/*
 * Pagode de três andares (Sanjū-no-tō, 31 m, vermelho), a oeste-noroeste do salão e mais longe: desenhado na escala
 * FAR_M, com o eixo em x e o pé em base. Os outros prédios do recinto (Kyōdō, Kaisandō, Todoroki-mon, Saimon) ficam
 * entre ele e a ponta oeste do salão, só com os telhados acima das árvores.
 */
export const FAR_M = 6
export const PAGODA = { x: 226, base: 336 }

// Clareira da cascata Otowa ao pé do palco, em px de tela: o alpendre de pedra com as três bicas, o tanque e a fila.
export const OTOWA = { x0: 680, x1: 900, y0: 582, y1: 704 }
// Chão da clareira, na projeção do salão: h do piso de pedra em volta do tanque.
export const OTOWA_FLOOR = -14.5

// Escada de pedra do terraço a leste do salão (h = -1) até a clareira da cascata, rente à face leste do palco.
export const STAIRS = { w0: -5, w1: -2, top: 8, bottom: -6 }

// Paleta por estação (primavera, verão, outono, inverno): cada parte pode ter as próprias, mas estas amarram o conjunto.
export const PALETTE = {
  skyTop: ['#86B0DA', '#3676C2', '#4E84C4', '#98A4B4'],
  skyLow: ['#F0E6E6', '#C6DCEE', '#F6D8AE', '#D6DAE0'],
  haze: ['#EEE4EA', '#D2E2EE', '#F2DCC0', '#E2E6EC'],
  // Luz nas faces voltadas para o sul e para o leste (o sol vem do alto, de trás e da esquerda de quem olha).
  light: ['#FFF4E4', '#FFFFF0', '#FFD49A', '#E8EEFF'],
  shadow: ['#2E2A3C', '#20263A', '#3C2418', '#2A324A'],
  far: ['#A4B0C8', '#7694B8', '#9A9EB4', '#B6BEC8'],
  // Cidade ao longe: as paredes claras e os telhados cinzentos na bruma.
  city: ['#C8C6CC', '#B4C2CE', '#D0BCA6', '#CCD0D6'],
  cityRoof: ['#8C8E98', '#76869A', '#948478', '#A0A6AE'],
  // Hinoki do telhado (hiwadabuki): castanho-acinzentado, grosso e macio, com musgo nas bordas.
  roof: ['#5E5246', '#54493C', '#5C4C3C', '#56504C'],
  roofLight: ['#8A7A66', '#7E7058', '#8C7254', '#84807A'],
  // Madeira velha sem pintura do salão e dos pilares de keyaki.
  wood: ['#6A5444', '#5E4A3A', '#6C4E36', '#5C5048'],
  woodLight: ['#9A8068', '#8E765C', '#A07A54', '#8A7E74'],
  woodDark: ['#34281E', '#2C2218', '#362416', '#2E2A26'],
  // Vermelhão (ni-nuri) do pagode e dos portões, e o branco dos painéis.
  vermilion: ['#D2482A', '#C83E22', '#D84A22', '#BE4A34'],
  vermilionDark: ['#8A2A1A', '#7E2414', '#8C2A12', '#7A3024'],
  plaster: ['#EEEAE2', '#F4F2EA', '#F4E2C8', '#E6EAF0'],
  stone: ['#9A9890', '#8E8E84', '#9C9282', '#9CA0A6'],
  stoneDark: ['#5A5852', '#50504A', '#5C5446', '#5E6268'],
  cedar: ['#2E4A36', '#244232', '#2E4432', '#3A4030'],
  pine: ['#3E6A3A', '#2E5A2E', '#3A5E36', '#34503A'],
  broadleaf: ['#62904A', '#3E6E34', '#587038', '#48623E'],
  maple: ['#9CCC4C', '#4E8A34', '#CC341C', '#6C524A'],
  mapleLight: ['#CCEA7A', '#7AB050', '#F46C2A', '#8C726A'],
  mapleGold: ['#B4D658', '#62983C', '#F0A828', '#7C6A58'],
  sakura: ['#F6D4DC', '#4A7A34', '#C86C3A', '#6C5852'],
  sakuraLight: ['#FFEEF2', '#6C9C4A', '#E8904A', '#8A746C'],
  moss: ['#88AE4A', '#5E8E3A', '#7A8C3E', '#607C4C'],
  grass: ['#9AC060', '#6A9A44', '#C0A860', '#B6AE98'],
  bark: ['#5C4C3E', '#504236', '#5C4838', '#4C4642'],
  water: ['#7CB4B0', '#5EAEA8', '#86AA9A', '#94A8AC'],
  foam: ['#F2F6F4', '#FFFFFF', '#F6F2E8', '#F0F4F8'],
}
export const SNOW = '#F4F8FC'
export const SNOW_SHADE = '#C6D2E2'
