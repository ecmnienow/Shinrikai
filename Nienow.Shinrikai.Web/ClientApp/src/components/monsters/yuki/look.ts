import type { Pt } from '../../battle/art'
import type { Side } from '../body/clips'
import type { LimbLook } from '../body/Limbs'
import { features } from '../face/features'

/** Coração: testa larga, mandíbula suave e queixo pequeno; olhar aflito e nariz miúdo, quase apagado na pele. */
export const YUKI_FACE = features({
  eyeH: 0.86, tilt: -0.6, lid: 0.04, wing: 0.7, lashes: 1, lash: 0.85, brow: 0.7, browArch: 0.4, browTail: 1.8, browTilt: 2.4, lipW: 0.8, lipH: 0.84, lipTone: 0.72, smile: -0.8, teeth: '#EDF1F6',
  temple: 1.4, jaw: -5, angle: -2, chin: -2, chinW: -2.4,
  nose: { len: -2.5, root: -1.6, bridge: -1.6, hump: -1, out: -1.2, up: 1.2, wing: -2.2, wingH: -0.8, open: 0.6, line: 0.8 },
})
/** Anéis de neve estampados em cada manga, na caixa da pintura dela. */
export const SLEEVE_SPOTS: Record<Side, Pt[]> = { near: [[272, 200], [300, 176]], far: [[290, 204]] }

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
