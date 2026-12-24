import type { CSSProperties } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { Clouds } from './Clouds'
import { Moon } from './Moon'
import { Horizon, Stars } from './Stars'
import { W, type Scene } from './stage'

// Do zênite ao horizonte, por faixa: a noite de outono fecha aos poucos, com um clarão frio rente às serras; na derrota,
// o amanhecer.
const SKY = [
  ['#0A0F2A', '#141E46', '#26366A', '#4C5F94'], ['#0A0E26', '#131B3E', '#22305E', '#425383'], ['#090C20', '#111833', '#1D294E', '#38466F'],
  ['#07091A', '#0E142B', '#182242', '#2E3A5E'], ['#2A3A66', '#5C5C86', '#A87E90', '#F6BE90'],
]
// O Triângulo de Verão, que no começo da noite de outono desce para o oeste ao longo da Via Láctea: Vega (Orihime) e
// Altair (Hikoboshi), os amantes do Tanabata separados pelo rio do céu, e Deneb na beira dele.
const SUMMER_TRIANGLE = [[208, 18, '#E8F0FF', 1.3], [330, 70, '#FFF4E0', 1.15], [262, 6, '#E8F0FF', 1]] as const
// As que piscam, juntas em três compassos.
const TWINKLES: [number, number, number][] = [
  [24, 6, 0.9], [66, 34, 0.8], [118, 12, 0.7], [150, 52, 0.8], [186, 74, 0.7], [232, 44, 0.8], [300, 12, 0.7], [352, 24, 0.9], [396, 40, 0.8], [448, 18, 0.9],
  [372, 96, 0.7], [474, 104, 0.7], [640, 22, 0.9], [668, 108, 0.7], [506, 8, 0.8],
]
const glint = (x: number, y: number, r: number) => `M${x - r} ${y}h${r * 2}M${x} ${y - r}v${r * 2}`
// Gansos selvagens (kari) passando diante da lua, em fila torta: o "tsuki ni kari" das pinturas de outono.
const GEESE: Pt[] = [[504, 50], [515, 45], [526, 50], [537, 55], [548, 51], [559, 57], [570, 53]]
const GOOSE = 'M-4.4 0.8Q-2.2 -1.8 0 0Q2.2 -1.8 4.4 0.8M-1.2 0.2L1.8 -0.2'
// Morcegos (kōmori) que caçam os insetos do campo nas primeiras faixas: centro do voo e atraso.
const BATS = [[218, 84, 0], [264, 62, 1], [302, 100, 2]]
const BAT = 'M0 0Q-2.6 -3 -7 -2.2Q-5 0 -7.2 2Q-4.4 0.8 -2.4 2.8Q-1.2 1 0 2Q1.2 1 2.4 2.8Q4.4 0.8 7.2 2Q5 0 7 -2.2Q2.6 -3 0 0Z'
// Estrela cadente cruzando o céu limpo do começo da noite.
const METEOR = 'M120 30L176 52'
// Corvos da manhã (asagarasu) que passam sobre a estação no amanhecer.
const CROWS = [[220, 60, 0], [246, 72, 1], [270, 54, 2], [300, 66, 3]]
const CROW = 'M0 0Q-3 -3.4 -8 -2Q-5 -0.6 -3.4 0.6Q-1.4 0.4 0 1.4Q1.4 0.4 3.4 0.6Q5 -0.6 8 -2Q3 -3.4 0 0Z'

/** O fundo parado do céu. */
export function SkyBack({ s, dawn }: Scene) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('sky-night')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="232">
          {SKY[s].map((color, i) => <stop key={i} offset={[0, 0.42, 0.74, 1][i]} stopColor={color} />)}
        </linearGradient>
      </defs>
      <rect width={W} height="330" fill={def.url('sky-night')} />
      {!dawn && <Stars s={s} />}
      <Horizon dawn={dawn} />
    </g>
  )
}

/** O que se mexe nele: as estrelas que piscam, a lua, as nuvens e as aves. */
export function Sky({ s, dawn }: Scene) {
  const clear = s < 2
  return (
    <g>
      {!dawn && [0, 1, 2].map((i) => (
        <path key={i} className="odo-star" d={TWINKLES.filter((_, k) => k % 3 === i).map(([x, y]) => `M${x} ${y}h.01`).join('')} stroke="#F6F3E6" strokeWidth={1.6} strokeLinecap="round" style={{ '--i': i * 2 } as CSSProperties} />
      ))}
      {s === 0 && <path className="odo-meteor" d={METEOR} stroke="#F4F0E0" strokeWidth={0.8} strokeLinecap="round" />}
      {clear && SUMMER_TRIANGLE.map(([x, y, color, r]) => (
        <g key={x} stroke={color} strokeLinecap="round">
          <path d={`M${x} ${y}h.01`} strokeWidth={r * 5} opacity={0.14} />
          <path d={glint(x, y, r * 3)} strokeWidth={0.3} opacity={0.6} />
          <circle className="odo-star" cx={x} cy={y} r={r} fill={color} stroke="none" style={{ '--i': x % 7 } as CSSProperties} />
        </g>
      ))}
      <Moon s={s} dawn={dawn} />
      {clear && (
        <g className="odo-geese">
          {GEESE.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path className="odo-goose" d={GOOSE} fill="none" stroke="#141826" strokeWidth={0.8} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
            </g>
          ))}
        </g>
      )}
      <Clouds s={s} dawn={dawn} />
      {clear && BATS.map(([x, y, i]) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="odo-bat" style={{ '--i': i } as CSSProperties}>
            <path className="odo-wing" d={BAT} fill="#0A0C16" style={{ '--i': i } as CSSProperties} />
          </g>
        </g>
      ))}
      {dawn && CROWS.map(([x, y, i]) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="odo-crows" style={{ '--i': i } as CSSProperties}>
            <path className="odo-wing" d={CROW} fill="#141210" style={{ '--i': i } as CSSProperties} />
          </g>
        </g>
      ))}
    </g>
  )
}
