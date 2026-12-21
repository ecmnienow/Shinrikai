import type { Pt } from '../../battle/art'

/**
 * Medidas e estado compartilhados pelas partes do jardim do Seiryōden (ImperialGarden). A lua fica no alto à esquerda
 * (MOON), então toda aresta voltada para cima e para a esquerda recebe o luar frio e as sombras projetadas caem para a
 * direita e um pouco para baixo; as luzes quentes (fogueira, salão, candeeiro e lanternas) se apagam com a vida.
 */
export const W = 680
export const H = 330
export const MOON: Pt = [116, 46]
// Direção das sombras do luar no chão (por unidade de altura do objeto).
export const MOON_SHADOW: Pt = [0.9, 0.18]
export const MOUNTAINS = 'M0 190C50 172 96 182 140 168C190 154 240 170 290 162C350 152 404 170 460 160C520 152 580 168 680 158V330H0Z'
export const KAGARIBI = 172

// Fração de vida acima da qual cada luz segue acesa.
const FIRE = 0.82
const HALL = 0.7
const LAMP = 0.62
const LANTERN_LIGHT = [0.76, 0.55]

/** Estado da cena numa faixa s com a fração de vida f: o que segue aceso, se venta e se o ritual já está montado. */
export type Garden = { s: number; f: number; lit: boolean; hall: boolean; lamp: boolean; lanterns: boolean[]; wind: boolean; exposed: boolean }

export const garden = (s: number, f: number): Garden => {
  const lit = f > FIRE
  // A rajada que apaga a fogueira é a primeira; o vento segue até a derrota.
  return { s, f, lit, hall: f > HALL, lamp: f > LAMP, lanterns: LANTERN_LIGHT.map((l) => f > l), wind: !lit && s < 4, exposed: s >= 2 }
}
