import type { Pt } from '../../battle/art'
import { features } from '../face/features'

/** Semente de melão das gravuras de Edo (urizane-gao): oval comprido e liso, olhos rasgados, boca miúda e o nariz de ponta caída. */
export const HONE_FACE = features({
  eyeW: 1.1, eyeH: 0.58, tilt: 3.4, wing: 1.2, lashes: 1, brow: 0.5, browLift: 4.6, browArch: 0.5, browTail: 0.8,
  mouthX: -2.6, lipW: 0.66, lipH: 1.16, blush: 0.6, relief: 0.8, cheek: -0.4, jaw: -3, angle: 2, chin: 3, chinW: -0.6,
  nose: { len: 4, root: 0.2, bridge: -0.4, out: 1.8, hook: 4.4, ball: -1.2, wing: -2.6, wingH: -0.4, open: 0.55, line: 1.35 },
})
/** A cabeça pende para o ombro de cá a cada faixa, em graus; a última vale enquanto ela tomba. */
export const HEAD_TILT = [0, -2, -5, -10, -10]
/** Seda da peônia do kanzashi e da lanterna, viva e murcha, das pétalas de fora às de dentro; e o lugar do kanzashi, no espaço da cabeça. */
export const PEONY = [['#F7B8C4', '#E07A90', '#B83A58', '#7A1A34'], ['#C8A0A8', '#9A7078', '#6E4450', '#3E2028']]
export const PEONY_PIN: Pt = [392.4, 59.6]
