import { features } from '../face/features'
import type { FacePalette } from '../parts/Face'

/** Moça do mato: mandíbula larga e baixa, queixo firme, nariz largo e sobrancelha cheia. */
export const YAMA_FACE = features({
  eyeH: 0.8, eyeW: 1.04, tilt: 3.4, browLift: -3, brow: 1.3, browArch: 0.7, browTail: -0.8, browTilt: -1, lipW: 1.16, lashes: 1, blush: 0.6,
  cheek: 0.6, jaw: 0.6, angle: 2.4, chinW: 1.8,
  nose: { len: 1, root: 0.6, bridge: 0.1, hump: 0.2, ball: 0.4, wing: 2.4, wingH: 0.9, open: 1.1, line: 0.9 },
})
/** Espaço da cabeça no do tronco: recuada até HEAD_X, ela assenta sobre o eixo dele (x 362), com o queixo adiante do pescoço. */
export const HEAD_X = 345
export const HEAD = `translate(${HEAD_X} 109) scale(1.14) translate(-350 -104)`

// Pele da yamahime: na isca, mais branca que a das moças da aldeia e morna; no combate ela perde o sangue que não bebeu e
// esfria a cada faixa. Derrotada, volta a ser só uma moça pálida.
export const LURE_SKIN = '#F8ECE4'
export const SKIN = ['#F3EBEA', '#EDE5E7', '#E3DDE3', '#D8D3DB', '#EEE4E0']
// Cabelo seco e liso, negro com reflexo violeta; as pontas que beberam ficam cor de sangue.
export const HAIR = ['#09080B', '#121016', '#1D1922']
export const HAIR_GROOVE = '#040306'
export const HAIR_SHEEN = '#675C7C'
export const HAIR_GLEAM = '#CFC4E2'
export const BLOOD = { wet: '#A3121C', deep: '#5E0810', gleam: '#F08A84' }
// O que o cabelo suga na versão censurada: o ki do aluno, uma luz fria.
export const KI = { wet: '#9FD4E8', deep: '#3E7E9C', gleam: '#E8F8FF' }
// Luz do entardecer que entra pela esquerda, entre os cedros, e a da névoa do vale, à direita.
export const DUSK = '#FFC890'
export const MIST = '#CAD8DE'
// Saia de samambaia (urajiro), presa num cordão de cipó: o verde, a sombra, a luz, o avesso branco e as pontas secas.
export const FERN = { skin: '#557A36', shade: '#2C421C', light: '#9CBA62', under: '#DCE6CC', dry: '#B48C42', cord: '#5E4A30', cordLight: '#9A8058' }
// Pente de buxo (tsuge-gushi), dourado do uso.
export const COMB = { skin: '#D6A45A', shade: '#8A5A24', light: '#F2CF8E' }
// Ramo de sakaki do golpe, com o shide de papel.
export const SAKAKI = { leaf: '#2F5A2A', light: '#6E9A4E', stem: '#5A4026', paper: '#F4F1E8' }

export const LURE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#C08A86', iris: ['#A07C60', '#3A2418'], lips: '#BC4458', blush: '#F2A0A6', brow: '#1E1614' }
/** Olhos de ouro velho e boca escura de quem bebeu, fora da isca. */
export const COLD_FACE: FacePalette = { skin: SKIN[0], lid: '#6E4A5E', iris: ['#E2BC72', '#6A2A12'], lips: '#7A2236', blush: '#C48A9A', brow: '#141016' }

/**
 * Pente preso no alto da cabeça, do lado de cá, no espaço do rosto (matriz do svg): os dentes entram no cabelo para cima, sob as
 * mechas, e a lombada fica de fora. É onde a mão o deixa no fim do pente e de onde o tira no fim do sorriso.
 */
export const COMB_SPOT = [-0.2, -0.34, 0.61, -0.56, 346.2, 62.3]
