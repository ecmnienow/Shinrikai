import type { Pt } from '../../battle/art'

// O que as partes do Odoriba dividem: a largura do quadro, a lua (a luz da cena vem dela, do alto e da direita), a faixa de
// dano e as cores do campo à noite e no amanhecer.
export const W = 680
export const MOON: Pt = [548, 62]
export type Scene = { s: number; lure: boolean; dawn: boolean }
export const tone = (dawn: boolean, [night, day]: string[]) => (dawn ? day : night)

// As sete flores do outono (aki no nanakusa) que o Man'yōshū enumera, de cores apagadas ao luar e vivas no amanhecer:
// hagi, kikyō, ominaeshi, nadeshiko, fujibakama e kuzu (a sétima, o obana, é o próprio susuki).
export const BLOOM = {
  hagi: ['#7A4E6A', '#C8609A'],
  kikyo: ['#4E4A86', '#6A58D0'],
  ominaeshi: ['#7E7434', '#E0C838'],
  nadeshiko: ['#8A5E70', '#EE8AAC'],
  fujibakama: ['#7A6A80', '#C8A8D0'],
  kuzu: ['#6A3E6A', '#A84A9A'],
}
export const STEM = ['#3E4A36', '#6E7A3E']
// Quanto do luar chega ao chão em cada faixa, com as nuvens fechando; no amanhecer a luz é outra.
export const MOONLIGHT = [1, 0.85, 0.62, 0.46, 0]
