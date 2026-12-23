import { useContext, type ReactNode } from 'react'
import { Censored, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { HitBurst } from './Bursts'
import { Hooked } from './Dead'
import { CLOT, strand, torn } from './flesh'
import { Forearm } from './Head'
import { Wounded, vars } from './wounded'

/*
 * O que cai dele uma vez, no degrau em que se solta: os lençóis de pele, os mortos da asa e o braço que ele mastigava.
 * Cada um despenca girando, espirra ao bater no veneno e afunda. E, quando a cabeça cai, os tendões que a seguravam.
 */
const RIVER = 304

/** Queda de from até o rio em dur segundos, girando spin graus, com o espirro na superfície. */
function Plunge({ from, dur = 0.75, delay = 0, spin, children }: { from: Pt; dur?: number; delay?: number; spin: number; children: ReactNode }) {
  const [x, y] = from
  return (
    <g>
      <g transform={`translate(${pt(from)})`}>
        <g className="lich-plunge" style={vars({ '--d': delay, '--t': `${dur}s`, '--dy': `${num(RIVER - y)}px`, '--spin': `${spin}deg` })}>{children}</g>
      </g>
      <g transform={`translate(${num(x)} ${RIVER})`}>
        {[0, 1].map((k) => <ellipse key={k} className="lich-ripple" rx={16} ry={2.6} fill="none" stroke="#B8F0B0" strokeWidth={1.1} style={vars({ '--d': delay + dur * 0.86 + k * 0.16 })} />)}
        <g className="lich-splash" style={vars({ '--d': delay + dur * 0.86 })}>
          <path d="M-14 0C-13 -4 -15 -7 -17 -9A1.6 1.6 0 1 1 -14.6 -10.6C-12 -8 -10 -5 -8 -3C-8 -8 -8 -12 -7.4 -15A1.8 1.8 0 1 1 -4 -14.6C-3.4 -10 -2 -6 0 -3C2 -7 4 -10 7 -12A1.7 1.7 0 1 1 9 -9.6C7 -7 6.6 -4 7 -2C10 -5 12 -6 14 -6.4A1.4 1.4 0 1 1 14.4 -3.8C13 -3 12.6 -1.4 13 0Z" fill="#2A4A2C" stroke="#7CC88A" strokeWidth={0.6} opacity={0.9} />
          <path d="M-10 -1C-8 -4 -7 -8 -6 -12M1 -2C3 -5 5 -8 7 -10" fill="none" stroke="#D8FFC8" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
        </g>
      </g>
    </g>
  )
}

// Lençol de escamas que se desprende: o couro por cima, as fileiras de escamas e a carne grudada na borda de baixo.
function Slough({ seed, k }: { seed: number; k: number }) {
  const def = useDef()
  const hide = torn([0, 0], 20, 12, seed)
  const scales = [-11, -7, -3, 1, 5, 9].flatMap((y, row) => Array.from({ length: 8 }, (_, i) => `M${num(-20 + i * 5.2 + (row % 2) * 2.6 + noise(seed + i + row * 9))} ${num(y + noise(seed + i * 3 + row) * 1.4)}a2.7 2.9 0 0 0 5.4 -0.4`)).join('')
  return (
    <g transform={`scale(${k})`}>
      <path d={torn([0.4, 1.6], 21.5, 13, seed)} fill={def.url('lich-raw')} />
      <path d={hide} fill={def.url('lich-slough')} stroke="#0E100A" strokeWidth={0.5} strokeOpacity={0.7} />
      <clipPath id={def.id(`lich-slough-${seed}`)}><path d={hide} /></clipPath>
      <g clipPath={def.url(`lich-slough-${seed}`)}>
        <path d={scales} fill="none" stroke="#14170F" strokeWidth={0.6} opacity={0.6} />
        <path d={scales} fill="none" stroke="#C2C8A8" strokeWidth={0.35} opacity={0.28} transform="translate(-0.4 -0.6)" />
        <ellipse cx={6} cy={4} rx={13} ry={8} fill={def.url('lich-clot')} />
      </g>
    </g>
  )
}

// Peles que se soltam: o degrau, de onde e o tamanho.
const SLOUGHS: [number, Pt, number][] = [[1, [346, 200], 0.8], [3, [528, 196], 1], [5, [420, 236], 1.15], [6, [318, 176], 0.85], [8, [496, 162], 1.05], [10, [364, 190], 1]]
// Mortos da asa, no ponto do dedo com ela aberta: o degrau em que a asa os larga (HOOKS, em Wing) e a pose.
const DROPPED: [number, Pt, number][] = [[4, [473, 22], 2], [7, [563, 132], 1], [9, [533, 66], 0]]

export function Falls() {
  const { n, s, worse } = useContext(Wounded)
  if (useContext(Censored) || STILL || s === 4 || !worse) return null
  return (
    <g>
      {SLOUGHS.filter(([from]) => from === n).map(([from, at, k]) => <Plunge key={from} from={at} spin={noise(from) > 0.5 ? 130 : -110} delay={0.12} dur={0.95}><Slough seed={2200 + from} k={k} /></Plunge>)}
      {DROPPED.filter(([from]) => from === n).map(([from, at, pose]) => <Plunge key={from} from={at} spin={pose === 1 ? 24 : -70} dur={at[1] > 100 ? 0.6 : 0.85}><Hooked pose={pose} delay={0} /></Plunge>)}
      {n === 6 && <Plunge from={[185, 104]} spin={-160} dur={0.7}><g transform="scale(0.72)"><Forearm /></g></Plunge>}
    </g>
  )
}

const SINEWS: [Pt, Pt, number][] = [[[262, 102], [206, 214], 3], [[270, 94], [216, 206], 2.2], [[258, 108], [198, 224], 2], [[276, 88], [226, 212], 1.6], [[266, 98], [212, 222], 2.6]]
/** Decapitação: os tendões e a pele que ainda seguravam a cabeça esticam atrás dela, rompem um a um, e o toco estoura. */
export function Beheading() {
  if (useContext(Censored) || STILL) return null
  return (
    <g>
      {SINEWS.map(([a, b, w], k) => (
        <g key={k} transform={`translate(${pt(a)})`}>
          <path className="lich-snap" d={strand([0, 0], [b[0] - a[0], b[1] - a[1]], w, k % 2 ? 5 : -5)} fill={k % 2 ? '#B59A7E' : '#8E1A14'} stroke={CLOT} strokeWidth={0.5} style={vars({ '--d': k * 0.07 })} />
        </g>
      ))}
      <HitBurst at={[262, 100]} seed={2260} big />
    </g>
  )
}
