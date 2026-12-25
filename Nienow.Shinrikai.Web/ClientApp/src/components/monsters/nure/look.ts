import { features } from '../face/features'

/** Longo e frio: olhos rasgados, raiz do nariz funda, narinas em fenda e boca larga de lábios finos. */
export const NURE_FACE = features({
  eyeH: 0.66, eyeW: 1.12, tilt: 4.8, arch: 0.98, wing: 1.3, lashes: 1, brow: 0.8, browArch: 1.2, lipW: 1.12, lipH: 0.76, smile: 0.6, blush: 0.6,
  cheek: -1, temple: -0.6, jaw: -4, angle: 3, chin: 2.4, chinW: -2,
  nose: { len: 4, root: -3.2, bridge: -1.2, out: -0.6, hook: 0.8, ball: -0.4, wing: -1.4, wingH: -1, slit: true, open: 1.45 },
})

// Cores da Nure-onna por faixa de vida. Pele de afogada, branca e esverdeada, que acinzenta a cada faixa; na isca ela tem
// a cor de uma moça viva.
export const SKIN = ['#EEF0EA', '#E8EBE4', '#DFE3DB', '#D3D9CF', '#C7CEC4']
export const LURE_SKIN = '#F6E7DD'
// Escamas do dorso (verde-negro de serpente-do-mar), as placas do ventre e as manchas: perdem o brilho por faixa.
export const DORSAL = ['#2F4F47', '#2D4943', '#2F443F', '#323F3B', '#343A38']
export const VENTRAL = ['#D9D09C', '#D3CA9A', '#C9C29A', '#BDB898', '#AEAB94']
export const SHEEN = [0.5, 0.42, 0.32, 0.22, 0.12]
export const SPOT = '#16221E'
export const BLOOD = '#6E0E1C'
// Luz quente da lanterna do barco, à esquerda (até ela se apagar, a 25%), e o luar frio à direita.
export const LANTERN = '#FFD6A8'
export const MOON = '#CFE6F2'
export const WATER_TINT = '#DDEFF6'
// Cabelo encharcado: do fundo à mecha da frente, o sulco entre os fios, o brilho comprido e o luar que bate na curva.
export const HAIR = ['#0B0D12', '#13161D', '#1C212B']
export const HAIR_GROOVE = '#05070A'
export const HAIR_SHEEN = '#5B6A84'
export const HAIR_GLEAM = '#A9BED2'
