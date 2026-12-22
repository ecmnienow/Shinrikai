import type { ReactElement } from 'react'
import { noise } from '../../battle/art'
import { px, type Season } from './layout'
import { BankPlants, BankSoil, NEAR_LANTERN, ShadeSide } from './Bank'
import { FrontGate } from './ToriiFront'
import { FAR_COUNT, FarGate, haze, veiled } from './ToriiFar'
import { Path } from './Path'
import { Shrub, type Kind, type Plant } from './Plants'
import { at, CLIMB, GATES, times } from './Trail'
import { Otsuka } from './Otsuka'
import { TrailLamps } from './TrailLamps'
import { TunnelFeet } from './TunnelFeet'
import { TunnelWall } from './TunnelWall'
import { TUNNEL_COUNT, TunnelDefs, TunnelGate } from './Tunnel'

/**
 * O Senbon Torii: os portais doados um a um, quase encostados, da boca do túnel ao alto do monte. Pintado de trás para a
 * frente com o mato que o ladeia. Quem sobe não vê inscrição nenhuma: o nome do doador e a data ficam nas costas dos
 * pilares.
 */
export { NEAR_LANTERN }
export { LAMPS } from './TrailLamps'
export const MOUTH = at(GATES[1], 0, 1.8)

/*
 * Mata da subida: de cada portal nascem uma moita de um lado ou dos dois; onde o trecho é encoberto (veiled), ela vem por
 * cima dos pilares. Os cedros ficam soltos, na beira da trilha.
 */
const KINDS: Kind[] = ['kashi', 'azalea', 'momiji', 'kashi', 'sasa', 'aoki']
type Growth = { behind: Plant[]; over: Plant[] }
const GROWTH: Growth[] = CLIMB.map((g, i) => {
  const z = g.c[2]
  const growth: Growth = { behind: [], over: [] }
  if (z < 40 && i % 3) return growth
  ;[-1, 1].forEach((side) => {
    const seed = 120000 + g.k * 4000 + side * 1500
    if (noise(seed) < 0.22) return
    const hide = z > 40 && veiled(g) > 0.5 && noise(seed + 1) < 0.62
    const kind = KINDS[Math.floor(noise(seed + 2) * KINDS.length)]
    const tall = kind === 'momiji' ? 1.5 : 1
    const plant: Plant = {
      kind, seed, u: px(z), far: haze(z) + 0.05,
      base: at(g, side * (hide ? 1.9 : 2.7 + noise(seed + 3)), hide ? -0.5 : -0.3),
      w: 1.1 + noise(seed + 4) * 0.8, h: (1.5 + noise(seed + 5) * 1.2) * tall,
    }
    growth[hide ? 'over' : 'behind'].push(plant)
  })
  if (z > 44 && i % 4 === 2) {
    const side = noise(g.k + 5) < 0.4 ? -1 : 1
    ;[0, 1, 2].forEach((n) => {
      const w = 1.2 + noise(g.k * 3 + n) * 0.8
      growth[n ? 'behind' : 'over'].push({ kind: 'sugi', seed: 190000 + g.k * 700 + n * 90, base: at(g, side * (3.4 + n * 1.9 + noise(g.k + n) * 0.6), -0.8 - n * 0.3), u: px(z), w, h: w * 2.9, far: haze(z) + 0.18 })
    })
  }
  return growth
})

export function SenbonTorii({ s }: { s: Season }) {
  const climb: ReactElement[] = []
  for (let i = FAR_COUNT - 1; i >= 0; i--) {
    const { behind, over } = GROWTH[i]
    climb.push(
      <g key={i}>
        {behind.map((plant) => <Shrub key={plant.seed} s={s} plant={plant} />)}
        <FarGate s={s} i={i} />
        {over.map((plant) => <Shrub key={plant.seed} s={s} plant={plant} />)}
      </g>,
    )
  }
  const tunnel: ReactElement[] = []
  times(TUNNEL_COUNT, (i) => tunnel.unshift(<TunnelGate key={i} s={s} i={i} />))
  return (
    <g>
      <TunnelDefs s={s} />
      <BankSoil s={s} />
      {climb}
      <Otsuka s={s} />
      <ShadeSide s={s} />
      <Path s={s} />
      {tunnel}
      <TunnelWall s={s} />
      <TunnelFeet s={s} />
      <TrailLamps s={s} />
      <BankPlants s={s} />
      <FrontGate s={s} />
    </g>
  )
}
