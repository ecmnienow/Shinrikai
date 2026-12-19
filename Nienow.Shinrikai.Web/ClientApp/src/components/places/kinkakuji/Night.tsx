import type { Pt } from '../../battle/art'
import { NightLights, NightTint, starField, type Pool } from '../night'
import { PAVILION, SHORE, type Season } from './layout'

/**
 * Noite do Kinkaku-ji (as camadas são as de ../night): o pavilhão fica aceso, como nas raras visitas noturnas, e o
 * reflexo dele acende junto na água; dentro do térreo, a luz das lanternas.
 */
const MID = (PAVILION.left + PAVILION.right) / 2
const POOLS: Pool[] = [
  [[MID, SHORE - 130], 130, 135, 0.72],
  [[MID, SHORE + 96], 125, 100, 0.5],
]
export const Tint = () => <NightTint pools={POOLS} sky={230} />

// Céu livre: entre o pinheiro da esquerda e o bordo da direita, acima do morro e da copa atrás do pavilhão.
const STARS = starField(7300, [312, 918], 150, ([x, y]) => y < 132 || x < 500 || x > 590)
const MOON: Pt = [430, 72]
const LAMPS: Pt[] = [-46, 0, 46].map((dx) => [MID + dx, PAVILION.floor1 - 24])

export const Lights = ({ s }: { s: Season }) => <NightLights s={s} moon={MOON} stars={STARS} lamps={LAMPS} />
