import { shade } from '../../battle/art'
import type { FacePalette } from '../parts/Face'
import type { NoseShape } from './Nose'
import { blend } from './pen'

/** O que distingue um rosto do outro, no espaço de 200×240: escalas em volta de 1 e desvios em unidades do rosto. */
export type Features = {
  eyeW: number
  eyeH: number
  /** Positivo sobe o canto de fora do olho. */
  tilt: number
  /** Onde a pálpebra de cima faz o cume: menor puxa para o nariz, maior para a têmpora. */
  arch: number
  /** Asa do delineado, cílios soltos no canto e o peso da faixa deles. */
  wing: number
  lashes: number
  lash: number
  iris: number
  /** Quanto a pálpebra já pesa em repouso, a força do sulco dela e, se houver, a cor do traço no canto de fora. */
  lid: number
  crease: number
  rim: string
  /** Sobrancelha: peso, arco, altura, cauda caída (positivo) e aflição, que sobe a ponta de dentro. */
  brow: number
  browArch: number
  browLift: number
  browTail: number
  browTilt: number
  lipW: number
  lipH: number
  /** Cor da boca (1 é a do batom inteiro), a boca de quando nada acontece e o desvio dela para o lado. */
  lipTone: number
  rest: 'smile' | 'flat'
  mouthX: number
  teeth: string
  /** Quanto os cantos da boca sobem em repouso. */
  smile: number
  blush: number
  /** Força das sombras do osso. */
  relief: number
  /** Pinta sob o olho de cá, e o olho sem brilho de quem morreu. */
  mole: boolean
  hollow: boolean
  /** Osso: maçã e têmpora de lá, largura e altura do ângulo da mandíbula, comprimento e largura do queixo. */
  cheek: number
  temple: number
  jaw: number
  angle: number
  chin: number
  chinW: number
  nose: Partial<NoseShape>
}
export const features = (own: Partial<Features>): Features => ({
  eyeW: 1, eyeH: 1, tilt: 2, arch: 0.84, wing: 1, lashes: 3, lash: 1, iris: 1, lid: 0, crease: 1, rim: '', brow: 1, browArch: 1, browLift: 0, browTail: 0, browTilt: 0,
  lipW: 1, lipH: 1, lipTone: 1, rest: 'smile', mouthX: 0, teeth: '#F3EDE8', smile: 0, blush: 1, relief: 1, mole: false, hollow: false,
  cheek: 0, temple: 0, jaw: 0, angle: 0, chin: 0, chinW: 0, nose: {}, ...own,
})

/** Do espaço de 200×240 do rosto para o da cabeça. */
export const FACE_FIT = 'translate(325.34 46.51) scale(.29)'

/** Tons tirados da pele e do rubor: o quente, a sombra e o traço. */
export const tonesOf = ({ skin, blush }: FacePalette) => {
  const warm = shade(blush, 0.72)
  return { warm, shadow: blend(shade(skin, 0.74), warm, 0.34), deep: blend(shade(skin, 0.4), shade(blush, 0.4), 0.45) }
}
