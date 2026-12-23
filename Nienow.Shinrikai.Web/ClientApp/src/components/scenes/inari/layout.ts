import type { Pt } from '../../battle/art'

// Luz da cena: a lua minguante no alto à direita; derrotada, o sol nasce atrás dos montes.
export const MOON: Pt = [560, 58]
export const SUN: Pt = [318, 190]
export const VERMILION = '#C8402A'
// Quanto já amanheceu em cada faixa de vida (0 é noite fechada, 1 é o sol nascendo).
export const DAWN = [0, 0, 0, 0.12, 1]
// O quanto cada camada noturna sobrevive ao amanhecer: 1 na noite fechada, 0 com o sol nascendo.
export const NIGHT = DAWN.map((d) => 1 - d)
