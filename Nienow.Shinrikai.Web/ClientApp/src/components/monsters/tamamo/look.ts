import { features } from '../face/features'

/** Oval clássico: maçã cheia, queixo macio e nariz curto de ponta leve. */
export const TAMAMO_FACE = features({
  eyeH: 0.88, tilt: 2.4, lipH: 1.1, lipW: 0.96, cheek: 1.4, jaw: -1, chinW: 0.8,
  nose: { bridge: 0.3, up: 0.4, wing: -1.4, wingH: -0.3, open: 0.8, line: 0.9 },
})

// Cores da Tamamo-no-Mae, compartilhadas pelas partes do desenho.
export const HAIR = '#141117'
export const EDGE = '#5E4A52'
export const GOLD = '#D9AE4E'
export const FUR = '#D9952F'
// Jūnihitoe em kasane de ouro, oliva, lavanda e carmim, de fora para dentro: as bordas das camadas aparecem em faixas na
// gola, nas mangas e na barra.
export const KASANE = ['#D4A53A', '#6B7A2E', '#E9E2F2', '#C7B8DE', '#8E1B2A', '#F5EFE3']
export const UCHIKI = '#A797C6'
export const KARAGINU = '#9C1C2C'
// Cores da luz na seda: o luar frio, o reflexo quente do jardim, a sombra funda do carmim e o brilho dele.
export const MOONLIT = '#E6E4FF'
export const WARM = '#FFC07A'
export const CRIMSON_DEEP = '#4A0A14'
export const CRIMSON_LIT = '#D2485C'
/** Contorno do brocado: escuro contra a noite e quase nada contra o próprio brocado. */
export const CRIMSON_EDGE = '#4E0F1A'
