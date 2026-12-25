import type { LimbLook } from '../body/Limbs'

// Kimono e pele perdem o brilho gelado a cada faixa, puxando para um cinza-azulado de neve suja.
export const KIMONO = ['#F8FBFE', '#EEF3F9', '#E2EAF3', '#D4DEE9', '#C7D2DE']
export const SKIN = ['#F2F6FB', '#ECF1F7', '#E2E8F0', '#D6DEE8', '#CAD3DF']
export const LURE_SKIN = '#F7E9E1'
export const HAIR = '#15181F'
export const EDGE = '#7D90A6'
export const ICE = '#3D6C9C'
/** Pele dos braços: na isca, corada; depois, sangue nenhum, com a sombra, as pontas dos dedos e as veias azuladas e as unhas de gelo. */
export const limbLook = (s: number, lure: boolean): LimbLook => (lure
  ? { skin: LURE_SKIN, tone: '#A08A84', flesh: '#C98A80', glow: '#FFFFFF', nail: '#F2DEDA', blush: '#F29A9E' }
  : { skin: SKIN[s], tone: '#8A9BB1', flesh: '#7F9CC0', glow: '#FFFFFF', nail: s < 2 ? '#A9CBEA' : '#8FA9C4', blush: '#A9C6E6', vein: '#5C86C0' })
