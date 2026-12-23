import type { FacePalette } from '../parts/Face'
import { LURE_SKIN } from '../nure/look'

// Pele por faixa de vida: morta, ela perde o sangue, esverdeia e acinzenta. Na isca e libertada ela tem a cor de uma viva.
export const SKIN = ['#E9E6E0', '#DADBD3', '#C6CABF', '#B2B8AC', '#F8EAE0']
export { LURE_SKIN }
// Livor: o sangue que parou e assentou embaixo da pele.
export const LIVID = '#6A4A6E'
export const VEIN = '#5E6E92'

// Sangue: o que ainda corre, o que empapou o pano, o que secou e o brilho dele.
export const BLOOD = { wet: '#A3121C', deep: '#6A0A12', dry: '#3A070B', gleam: '#F08A84' }
// Carne aberta, da borda da pele ao fundo: pele virada, gordura, músculo, fibra e a cavidade escura.
export const FLESH = { rim: '#D8BFA4', fat: '#D8A95E', muscle: '#8E1F26', fibre: '#D8645C', dark: '#4A0A10', pit: '#1A0307' }
export const GUT = { edge: '#4E0F1A', skin: '#B4606A', light: '#F0BEB6', vessel: '#7A1626' }
export const BONE = { edge: '#4E3A2C', shade: '#8E7656', skin: '#D9CBAA', light: '#FAF2DC' }

export const LIVE_FACE: FacePalette = { skin: LURE_SKIN, lid: '#B87A72', iris: ['#B98A66', '#4A2C1E'], lips: '#B8505A', blush: '#EE9C98', brow: '#2A1E1A' }
export const DEAD_FACE: FacePalette = { skin: SKIN[0], lid: '#6A4A62', iris: ['#B8C4C8', '#46525C'], lips: '#6E5468', blush: '#9A86A6', brow: '#1E1C20' }

/** Pano: a cor, a sombra, a luz, o contorno, o avesso, a gola e a faixa da cintura. */
export type Cloth = { skin: string; shade: string; light: string; edge: string; inside: string; collar: string; sash: string; sashShade: string }
// Viva, quimono de algodão índigo com kasuri miúdo; morta, a mortalha branca (kyōkatabira), encharcada.
export const KIMONO: Cloth = { skin: '#5C6D9A', shade: '#252E4C', light: '#A9B8DC', edge: '#1B2138', inside: '#1E2540', collar: '#EDE6DA', sash: '#A9763C', sashShade: '#5E3A18' }
export const SHROUD: Cloth = { skin: '#E6E0D4', shade: '#77737A', light: '#FFFDF6', edge: '#4A464C', inside: '#5A5458', collar: '#F2EDE2', sash: '#D4CCBC', sashShade: '#7E766C' }
// Cueiro do bebê, de folha de cânhamo (asanoha), e a pedra em que ele se transforma.
export const SWADDLE = { skin: '#B8433C', shade: '#6E1F1E', light: '#E89A86', edge: '#42100F' }
export const STONE = { skin: '#8C8A84', shade: '#4A4A48', light: '#C4C2B8', edge: '#2A2A2A', moss: '#6E7A44' }

// Luz quente do candeeiro do nagare kanjō, à esquerda, e a claridade fria das nuvens, à direita.
export const LAMP = '#FFC98A'
export const CLOUD_LIGHT = '#B9CBDD'
