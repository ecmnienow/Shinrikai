import type { CSSProperties } from 'react'
import { noise, num, type Pt } from '../../battle/art'
import { pick } from '../inari/HillsShape'
import { tussock, type Tussock } from '../inari/VergePlants'
import { frond } from './plants'
import { MOONLIGHT, type Scene } from './stage'

/*
 * O susuki da lua de outono. A luz vem de trás: a folha é escura com a beira acesa, e a pluma, que é só fio, brilha
 * inteira. Pende para a esquerda à direita da roda, para o olhar voltar para ela.
 */
type Clump = { at: Pt; h: number; of: Tussock }
const plant = (x: number, y: number, h: number, blades: number, plumes: number, seed: number, side = 1): Clump => ({ at: [x, y], h, of: tussock(h, blades, plumes, seed, side) })
// Os do campo, em volta da roda.
const FIELD = [plant(430, 270, 24, 9, 3, 11), plant(366, 275, 16, 8, 2, 23), plant(660, 268, 30, 9, 3, 37, -1), plant(470, 305, 48, 13, 5, 41), plant(250, 323, 30, 10, 3, 53), plant(603, 311, 40, 12, 4, 67, -1), plant(666, 302, 58, 13, 5, 83, -1)]
// A moldura: as touceiras grandes dos dois cantos, rentes a quem olha.
const LEFT = [plant(-8, 346, 112, 14, 4, 101), plant(12, 344, 70, 12, 3, 131), plant(36, 342, 36, 10, 2, 151)]
const RIGHT = [plant(708, 348, 126, 14, 5, 171, -1), plant(688, 345, 60, 11, 3, 191, -1), plant(500, 343, 34, 10, 2, 211)]

type Ink = { blade: string; rim: string; plume: string; silk: string }
const NIGHT: Ink = { blade: '#13242C', rim: '#7E9AB4', plume: '#8B90AC', silk: '#EFEFF8' }
const DAY: Ink = { blade: '#565C32', rim: '#D8C47C', plume: '#C8A880', silk: '#FFF2DA' }
const NEAR_NIGHT: Ink = { blade: '#070D16', rim: '#8AA4CC', plume: '#5C6484', silk: '#F2F2FC' }
const NEAR_DAY: Ink = { blade: '#2A3020', rim: '#C8AC68', plume: '#A88C70', silk: '#FFEFD4' }

function Clumps({ list, ink, light, from = 0 }: { list: Clump[]; ink: Ink; light: number; from?: number }) {
  return (
    <>
      {list.map(({ at: [x, y], h, of }, i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="odo-susuki" fill="none" strokeLinecap="round" style={{ '--i': from + i } as CSSProperties}>
            <path d={of.stems} stroke={ink.blade} strokeWidth={h * 0.012 + 0.2} />
            <path d={of.blades} fill={ink.blade} />
            <path d={of.ribs} stroke={ink.rim} strokeWidth={h * 0.004 + 0.14} opacity={light * 0.6} />
            <path d={of.plumes} stroke={ink.plume} strokeWidth={h * 0.014 + 0.1} opacity={0.75} />
            <path d={of.plumes} transform={`translate(0 ${num(-h * 0.006)})`} stroke={ink.silk} strokeWidth={h * 0.005 + 0.1} opacity={light * 0.8} />
            <path d={of.silk} stroke={ink.silk} strokeWidth={h * 0.002 + 0.12} opacity={light * 0.7} />
          </g>
        </g>
      ))}
    </>
  )
}
const lightOf = ({ s, dawn }: Scene) => (dawn ? 0.9 : 0.35 + MOONLIGHT[s] * 0.65)

export const Susuki = (scene: Scene) => <Clumps list={FIELD} ink={scene.dawn ? DAY : NIGHT} light={lightOf(scene)} />

/** O susuki da moldura. */
export const FrontSusuki = (scene: Scene) => (
  <Clumps list={[...LEFT, ...RIGHT]} ink={scene.dawn ? NEAR_DAY : NEAR_NIGHT} light={lightOf(scene)} from={3} />
)

// Folhas compridas em contraluz na beira de baixo: altas nos cantos, ralas no meio, onde os pés da gata pisam.
const edge = (x: number) => (x < 90 ? 1 - x / 110 : x > 470 ? 0.34 + (x - 470) / 330 : 0.2)
const FRONDS = Array.from({ length: 118 }, (_, k) => {
  const x = -4 + (k / 117) * 690
  const h = 44 * edge(x) * pick(k + 6000, 0.55, 1.1)
  return { near: k % 3 === 0, d: frond([x, 336], -90 + pick(k + 6200, -46, 46), h, 0.6 + h * 0.016, h * 0.3 * noise(k + 6400)) }
})
const fronds = (near: boolean) => FRONDS.filter((f) => f.near === near).map((f) => f.d).join('')

/** A beira parada do primeiro plano. */
export function FrontEdge({ s, dawn }: Scene) {
  return (
    <g>
      <path d={fronds(false)} fill={dawn ? '#353C24' : '#0B1520'} />
      <path d={fronds(true)} fill={dawn ? '#232A1A' : '#060C14'} />
      <path d={fronds(false)} fill={dawn ? '#D8BC74' : '#9FBAD8'} opacity={dawn ? 0.16 : 0.05 + MOONLIGHT[s] * 0.13} transform="translate(0.7 0.5)" />
    </g>
  )
}
