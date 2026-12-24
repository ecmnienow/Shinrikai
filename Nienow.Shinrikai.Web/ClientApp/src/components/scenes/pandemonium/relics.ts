import { BOTTOM, LEFT, noise, RIGHT, type Pt } from './layout'
import { outlines } from './contour'
import { fbm, field, gridOf } from './planes'
import { sculpt, shine, type Bone, type Knot } from './sculpt'

/*
 * O que emoldura o quadro, em contraluz: à esquerda, a caveira chifruda de um demônio colossal, meio enterrada e virada para
 * a rocha dele; à direita, o marco de basalto com a corrente arrebentada de quem esteve preso ao lago ardente.
 */
const YAW = 0.2
const TILT = 0.07
const [CX, CY, SIZE] = [-46, 576, 0.92]
/** Da caveira (u para a direita, v para baixo, z para quem olha) para a cena. */
const onSkull = ([u, v, z, r]: Knot): Knot => {
  const [x, deep] = [u * Math.cos(YAW) + z * Math.sin(YAW), z * Math.cos(YAW) - u * Math.sin(YAW)]
  return [CX + (x * Math.cos(TILT) - v * Math.sin(TILT)) * SIZE, CY + (x * Math.sin(TILT) + v * Math.cos(TILT)) * SIZE, deep, r * SIZE]
}
const pair = (bone: Bone): Bone[] => [-1, 1].map((side) => ({ ...bone, at: bone.at.map(([u, v, z, r]): Knot => [u * side, v, z, r]) }))
const SKULL: Bone[] = [
  { at: [[0, -26, -22, 50]], k: 12 },
  // Calota redonda, com um rombo de borda partida no alto da testa.
  { at: [[-31, -36, -20, 26], [2, -60, -18, 30], [32, -36, -20, 26]], k: 16 },
  { at: [[17, -70, 12, 9], [25, -61, 10, 8], [20, -52, 18, 4]], dig: true, k: 2 },
  ...pair({ at: [[30, 40, -6, 16], [16, 46, 14, 17]], k: 12 }),
  // Maçãs do rosto e o arco até a têmpora, com o buraco dela por trás.
  ...pair({ at: [[12, 28, 28, 8], [32, 25, 24, 10], [50, 12, 4, 9], [56, -8, -14, 9]], k: 6 }),
  ...pair({ at: [[50, 32, 0, 12]], dig: true, k: 6 }),
  // Órbitas puxadas para a têmpora, sob a arcada em V.
  ...pair({ at: [[18, 11, 17, 13], [35, 3, 10, 15]], dig: true, k: 4 }),
  ...pair({ at: [[4, 0, 40, 7], [20, -13, 42, 8], [42, -24, 28, 9], [58, -22, 4, 9]], k: 4 }),
  { at: [[0, 0, 40, 6], [0, 18, 46, 5]], k: 5 },
  ...pair({ at: [[5, 28, 34, 6], [7, 38, 30, 8]], dig: true, k: 3 }),
  ...pair({ at: [[8, -36, 26, 2.4], [13, -60, 12, 2]], dig: true, k: 5 }),
  // Dentes: os da frente curtos, a presa comprida.
  ...pair({ at: [[5, 52, 34, 4.4], [5, 66, 33, 3]], k: 1.5 }),
  ...pair({ at: [[15, 50, 32, 5.4], [18, 82, 33, 1.4]], k: 1.5 }),
  ...pair({ at: [[25, 48, 24, 4.6], [26, 62, 23, 3]], k: 1.5 }),
  { at: [[-42, -44, -10, 17], [-60, -62, -8, 15.5], [-70, -92, -4, 12.6], [-64, -126, 2, 8.6], [-44, -150, 8, 1.6]], k: 4, rings: 4 },
  { at: [[42, -46, -10, 17], [60, -58, -6, 15], [73, -76, 0, 13]], k: 4, rings: 4 },
].map((bone) => ({ ...bone, at: (bone.at as Knot[]).map(onSkull) }))

const boulder = (x: number, y: number, r: number, z: number, tall = 0.7): Bone => ({ at: [[x, y, z, r]], tall, k: 2 })
const chipped = (x: number, y: number) => fbm(x / 15, y / 12, 61, 2) * 7 + Math.abs(fbm(x / 26, y / 19, 77, 1)) * 8
const cracked = (x: number, y: number) => fbm(x / 17, y / 14, 18, 2) * 3.4 - Math.max(0, 0.12 - Math.abs(fbm(x / 34, y / 30, 40, 1))) * 26

const LEFT_GRID = gridOf(LEFT - 3, 436, 182, BOTTOM - 432, 1.9)
const RIGHT_GRID = gridOf(606, 456, RIGHT - 602, BOTTOM - 452, 2)
const CHAIN_GRID = gridOf(622, 540, 160, BOTTOM - 538, 1.7)
// O entulho é liso o bastante para uma grade mais rala.
const [LEFT_FLOOR, RIGHT_FLOOR] = [gridOf(LEFT - 3, 600, 182, BOTTOM - 596, 2.4), gridOf(606, 600, RIGHT - 602, BOTTOM - 596, 2.4)]
const NIGHT = ['#050304', '#0f0a0c', '#1f171a', '#382d31', '#5e5258', '#94878e']
const BONE = ['#060405', '#150e10', '#2e2325', '#524544', '#85746e', '#bfada3']
const IRON = ['#050405', '#121014', '#28252a', '#48444b', '#7d7880', '#c4bec6']

const LEFT_ROCKS = [boulder(-112, 654, 34, 20), boulder(-70, 662, 38, 26, 0.75), boulder(-24, 667, 33, 24, 0.72), boulder(8, 664, 19, 20, 0.66)]
const RIGHT_ROCKS = [boulder(796, 652, 34, 22), boulder(760, 664, 30, 26, 0.76), boulder(727, 664, 15, 20, 0.7)]
// Colunas do marco: baixas na frente, a mais alta na borda do quadro, topos chatos.
const COLUMNS: Bone[] = [[803, 470, 0, 17], [778, 497, 4, 15], [757, 541, 9, 13], [789, 566, 16, 15]].map(([x, top, z, r], i) => ({ at: [[x - 2 + 4 * noise(i), 670, z, r * 1.08], [x, top, z, r]], tall: 0.3, k: 1 }))

const turned = (x: number, y: number, deg: number, [u, v]: Pt): Pt => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  return [x + u * c - v * s, y + u * s + v * c]
}
/** Elo da corrente: de frente é um aro (open deixa uma ponta aberta), de lado é uma barra. */
const link = (x: number, y: number, deg: number, z: number, face: boolean, open = 0): Bone => ({
  k: 0.6,
  at: face
    ? Array.from({ length: 13 - open }, (_, i): Knot => [...turned(x, y, deg, [Math.cos((i / 12) * Math.PI * 2) * 13, Math.sin((i / 12) * Math.PI * 2) * 7.4]), z, 3.9])
    : [[...turned(x, y, deg, [-12.5, 0]), z + 4, 4.4], [...turned(x, y, deg, [12.5, 0]), z + 4, 4.4]],
})
const CHAIN: Bone[] = [
  { at: Array.from({ length: 13 }, (_, i): Knot => [758 + Math.cos((i / 12) * Math.PI * 2) * 14, 566 + Math.sin((i / 12) * Math.PI * 2) * 15, 30, 4.4]), k: 0.6 },
  ...([[754, 590, 102, 32, false], [746, 605, 130, 32, true], [730, 614, 162, 36, false], [711, 617, 180, 38, true], [692, 616, 187, 38, false]] as [number, number, number, number, boolean][]).map((l) => link(...l)),
  link(674, 621, 150, 32, true, 3),
]

const HEAD = sculpt(LEFT_GRID, SKULL, (x, y) => cracked(x, y) + fbm(x / 6, y / 5, 88, 2) * 1.4)
const PILE = sculpt(LEFT_FLOOR, LEFT_ROCKS, chipped)
const POST = sculpt(RIGHT_GRID, COLUMNS, (x, y) => cracked(x, y * 0.7))
const SCREE = sculpt(RIGHT_FLOOR, RIGHT_ROCKS, chipped)
const LINKS = sculpt(CHAIN_GRID, CHAIN, (x, y) => fbm(x / 5, y / 5, 9, 2) * 0.7)
/** O oco das órbitas e das ventas, por onde aparece o fogo de dentro. */
export const HOLLOWS = ([[-27, 9, 22, 21], [27, 9, 22, 21], [0, 33, 36, 11]] as Knot[]).map(onSkull)
  .map(([cx, cy, , r]) => outlines(LEFT_GRID, field(LEFT_GRID, (x, y, i) => (HEAD.mask[i] > 0 ? Math.min(HEAD.mask[i], 22 - HEAD.z[i], r - Math.hypot(x - cx, y - cy)) : -1)), [0])[0])
/** Na ordem de pintura. */
export const RELICS = [
  shine(HEAD, BONE, 7, [70, 640, 120], 170, { bright: 1.25, under: [PILE] }),
  shine(POST, NIGHT, 9, [600, 640, 90], 150, { bright: 1.3, under: [SCREE, LINKS] }),
  shine(PILE, NIGHT, 8, [80, 600, 110], 110, { bright: 0.72 }),
  shine(SCREE, NIGHT, 8, [590, 600, 110], 110, { bright: 0.72, under: [LINKS] }),
  shine(LINKS, IRON, 9, [600, 640, 90], 170, { bright: 1.5 }),
]
