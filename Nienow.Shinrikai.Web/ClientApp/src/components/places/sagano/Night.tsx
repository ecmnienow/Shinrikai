import type { Pt } from '../../battle/art'
import { NightLights, NightTint, starField, type Pool } from '../night'
import { RAIL, STATION, TUNNEL_LEFT, TUNNEL_RIGHT, type Season } from './layout'

/**
 * Noite do Sagano Torokko (as camadas são as de ../night): o trem não roda à noite e os barcos já desceram o rio; só a
 * estação Hozukyō, sem funcionários, fica com as lâmpadas da plataforma acesas, e os sinais das bocas dos túneis.
 */
const POOLS: Pool[] = [[[(STATION.x0 + STATION.x1) / 2, RAIL - 28], 120, 52, 0.6]]
export const Tint = () => <NightTint pools={POOLS} />

// Céu livre: entre as copas das duas encostas, acima da treliça da ponte.
const STARS = starField(7600, [300, 962], 172, () => true)
const MOON: Pt = [470, 76]
const LAMPS: Pt[] = [
  ...[0.22, 0.5, 0.8].map((t): Pt => [STATION.x0 + (STATION.x1 - STATION.x0) * t, RAIL - 42]),
  [TUNNEL_LEFT.x + 14, RAIL - 66],
  [TUNNEL_RIGHT.x - 14, RAIL - 66],
]

export const Lights = ({ s }: { s: Season }) => <NightLights s={s} moon={MOON} stars={STARS} lamps={LAMPS} />
