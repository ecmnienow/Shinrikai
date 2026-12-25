import type { FacePalette } from '../parts/Face'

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
export const COMB_SPOT = [-0.2, -0.34, 0.61, -0.56, 346.2, 61.4]
