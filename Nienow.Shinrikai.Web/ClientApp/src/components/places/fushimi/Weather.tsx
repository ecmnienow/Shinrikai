import { noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { AutumnLeaves, GreenLeaves, Petals } from './Falling'
import { Insects } from './Insects'
import { H, PALETTE, speck, W, type Season } from './layout'
import { SUN } from './Sky'
import { Snowfall } from './Snowfall'
import { RangeMist } from './SpringLight'

/** O ar da cena: o sol filtrado, a poeira que ele acende, o que cai em cada estação e a vinheta. */

/*
 * Fachos que se abrem do sol da estação, por entre os ramos. Cada um são três leques, um dentro do outro, para a beira
 * se desfazer sem filtro: [ângulo, abertura, força].
 */
const SHAFTS: [number, number, number][][] = [
  [[34, 5, 0.8], [47, 7, 1], [61, 4, 0.7], [73, 6, 0.8]],
  [[40, 4, 0.8], [52, 6, 1], [64, 4, 0.7], [77, 7, 0.8]],
  [[-13, 4, 0.7], [2, 5, 0.9], [13, 4, 0.8], [27, 7, 1], [43, 5, 0.8]],
  [],
]
const REACH = [620, 640, 860, 0]
const fan = ([x, y]: Pt, a: number, half: number, reach: number) => {
  const tip = (r: number, b: number): Pt => {
    const [dx, dy] = polar(r, b)
    return [x + dx, y + dy]
  }
  return `M${pt(tip(26, a - half * 0.7))}L${pt(tip(reach, a - half))}L${pt(tip(reach, a + half))}L${pt(tip(26, a + half * 0.7))}Z`
}
function Rays({ s }: { s: Season }) {
  const def = useDef()
  const [x, y] = SUN[s]
  return (
    <g className="place-day">
      <defs>
        <radialGradient id={def.id(`fi-ray-${s}`)} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={REACH[s]}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity="0" />
          <stop offset="0.16" stopColor={PALETTE.light[s]} stopOpacity="0.17" />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity="0.1" />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
        </radialGradient>
      </defs>
      {SHAFTS[s].map(([a, half, force], k) => (
        <g key={k} opacity={num(force)}>
          <g className="fi-air-breathe" style={{ animationDuration: `${9 + k * 2.3}s`, animationDelay: `${-k * 3.7}s` }} fill={def.url(`fi-ray-${s}`)}>
            {[1, 0.72, 0.4].map((w) => <path key={w} d={fan([x, y], a, half * w, REACH[s])} />)}
          </g>
        </g>
      ))}
    </g>
  )
}

// Poeira e pólen no caminho dos fachos: grupos que boiam fora de passo, de poucos grãos cada um.
const DUST = Array.from({ length: 5 }, (_, g) => Array.from({ length: 13 }, (_, k) => {
  const v = (i: number) => noise(10200 + g * 60 + k * 4 + i)
  return speck([60 + v(0) * 940, 210 + v(1) * 450])
}).join(''))
const Dust = ({ s }: { s: Season }) => (
  <g className="place-day" fill="none" stroke={['#FFF6DC', '#FFFBD0', '#FFE4A4', '#FFFFFF'][s]} strokeLinecap="round" opacity={[0.6, 0.85, 0.95, 0][s]}>
    {DUST.map((d, g) => <path key={g} className="fi-air-dust" style={{ animationDuration: `${7 + g * 1.7}s`, animationDelay: `${-g * 3.1}s` }} d={d} strokeWidth={1.3 + g * 0.45} />)}
  </g>
)

const Falling = ({ s }: { s: Season }) => (
  <g>
    {s !== 3 && <Rays s={s} />}
    {s !== 3 && <Dust s={s} />}
    {s === 0 && <RangeMist />}
    <Insects s={s} />
    {s === 0 && <Petals />}
    {s === 1 && <GreenLeaves />}
    {s === 2 && <AutumnLeaves />}
    {s === 3 && <Snowfall />}
  </g>
)

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  const def = useDef()
  const [x, y] = SUN[s]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-shine')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity="0.55" />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity="0.16" />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id('fi-vignette')} cx="0.46" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#1A1428" stopOpacity="0" />
          <stop offset="1" stopColor="#1A1428" stopOpacity="0.42" />
        </radialGradient>
      </defs>
      {/* O brilho do ar em volta do sol vaza por cima dos ramos e do telhado. */}
      <ellipse className="place-day" cx={x} cy={y} rx={[430, 380, 640, 360][s]} ry={[330, 300, 430, 210][s]} fill={def.url('fi-shine')} opacity={[0.4, 0.45, 0.5, 0.4][s]} />
      <rect width={W} height={H} fill={PALETTE.light[s]} opacity={[0.04, 0, 0.08, 0.03][s]} />
      <rect width={W} height={H} fill={def.url('fi-vignette')} />
      {[prev, s].filter((c): c is Season => c != null).map((c) => <g key={c} className={c === prev ? 'fi-leave' : 'fi-enter'}><Falling s={c} /></g>)}
    </g>
  )
}
