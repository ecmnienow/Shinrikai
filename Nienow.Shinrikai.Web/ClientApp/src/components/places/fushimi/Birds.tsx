import type { CSSProperties, ReactNode } from 'react'
import { num } from '../../battle/art'
import type { Season } from './layout'

/**
 * As poucas aves do céu, cada uma no voo da sua espécie: andorinhas que batem e planam (de abril ao verão), um milhafre
 * (tobi) que gira na térmica do verão e dois corvos que voltam ao monte no fim da tarde de outono. No inverno, nenhuma.
 * Vistas de lado, voando para a esquerda; o ombro da asa fica em (0, 0) do grupo dela, e a mão articula no punho.
 */
type Beat = { dur: number; name: string }
const beat = ({ dur, name }: Beat, lag = 0): CSSProperties => ({ animationName: name, animationDuration: `${dur}s`, animationDelay: `${-lag}s` })

function Wing({ arm, hand, wrist, dur, glide, far }: { arm: ReactNode; hand: ReactNode; wrist: string; dur: number; glide: boolean; far?: boolean }) {
  const kind = glide ? 'glide' : 'row'
  return (
    <g transform={far ? 'translate(-3 -1) scale(0.9)' : undefined} opacity={far ? 0.8 : 1}>
      <g className="fi-sky-beat" style={beat({ dur, name: `fi-sky-wing-${kind}` })}>
        {arm}
        <g transform={`translate(${wrist})`}>
          <g className="fi-sky-beat" style={beat({ dur, name: `fi-sky-hand-${kind}` }, -dur * 0.06)}>{hand}</g>
        </g>
      </g>
    </g>
  )
}

/** Andorinha-das-chaminés: dorso azul-aço, garganta ferrugem, ventre claro e as duas guias longas da cauda. */
function Swallow() {
  const wing = (far?: boolean) => (
    <Wing
      far={far}
      dur={1.5}
      glide
      wrist="-5 -17"
      arm={<path d="M-9 0C-10 -7 -9 -13 -5 -18L3 -15C5 -9 8 -4 11 0Z" fill={far ? '#2C3A5A' : '#22325A'} />}
      hand={<><path d="M-1 -1C2 -14 12 -28 27 -37C22 -25 16 -11 8 2Z" fill={far ? '#26314C' : '#1A2646'} /><path d="M1 -3C5 -14 13 -25 24 -34C16 -22 11 -12 6 0Z" fill="#4A64A0" opacity="0.5" /></>}
    />
  )
  return (
    <g>
      {wing(true)}
      <path d="M20 -1C30 -4 42 -6 56 -5C44 -3 34 0 26 2C36 4 46 8 54 12C40 11 28 7 19 3Z" fill="#1A2646" />
      <path d="M-24 0C-21 -5 -14 -7 -6 -6.6C6 -6.4 16 -4 24 0C14 5 0 6.6 -10 5C-17 4 -21 2.4 -24 0Z" fill="#22325A" />
      <path d="M-20 1.6C-14 3 -4 2.4 6 1C13 0.4 19 0 24 0C14 5 0 6.6 -10 5C-15 4.2 -18 3 -20 1.6Z" fill="#F0E6DA" />
      <path d="M-22 0C-19 -1 -15 -0.6 -12 1.4C-13 3.8 -17 3.6 -20 2Z" fill="#B4482E" />
      <path d="M-24 0L-28 1L-23.4 1.4Z" fill="#161A28" />
      <path d="M-18.4 -2.4h.1" stroke="#0C0E18" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M-18 -5C-8 -7 6 -6 16 -3C6 -4 -8 -4.6 -18 -5Z" fill="#5A78B4" opacity="0.7" />
      <g transform="translate(-4 -3)">{wing()}</g>
    </g>
  )
}

/** Corvo-de-bico-grosso: asa larga de rêmiges abertas em dedos, testa alta e cauda em cunha. */
const CROW = ['#2A2230', '#3E3444']
function Crow({ lag }: { lag: number }) {
  const wing = (far?: boolean) => (
    <Wing
      far={far}
      dur={0.92 + lag * 0.08}
      glide={false}
      wrist="-9 -24"
      arm={<><path d="M-13 0C-16 -9 -15 -18 -10 -26L12 -24C16 -14 20 -6 21 0Z" fill={CROW[0]} /><path d="M-12 -4C-13 -12 -12 -19 -8 -25L2 -24C-2 -16 -4 -9 -4 -3Z" fill={CROW[1]} /></>}
      hand={<><path d="M-1 -1C-4 -12 -3 -25 2 -36L5 -22L10 -38L11 -21L18 -34L17 -17L25 -27L22 -10L29 -16L22 2Z" fill={CROW[0]} /><path d="M1 -4C0 -14 0 -22 2 -30M7 -4L9 -28M12 -3L16 -26M17 -2L22 -19" fill="none" stroke={CROW[1]} strokeWidth="1.3" /></>}
    />
  )
  return (
    <g>
      {wing(true)}
      <path d="M20 -4C32 -7 44 -7 54 -4L52 0L55 3C43 7 30 6 20 4Z" fill={CROW[0]} />
      <path d="M24 -2L52 -3M24 1L53 2" stroke={CROW[1]} strokeWidth="1" />
      <path d="M-30 -2C-28 -9 -20 -11 -12 -9C2 -10 16 -7 26 -2C18 6 2 9 -12 6C-20 6 -28 4 -30 -2Z" fill={CROW[0]} />
      <path d="M-26 -7C-18 -10 -12 -8 -6 -8C6 -8 16 -6 24 -3C10 -5 -8 -4 -26 -7Z" fill="#6A5A70" opacity="0.7" />
      <path d="M-28 -5C-34 -5 -40 -2 -43 2C-37 2 -32 2 -28 1Z" fill="#1A151E" />
      <path d="M-24.4 -4.4h.1" stroke="#F4D8B0" strokeWidth="1.6" strokeLinecap="round" />
      <g transform="translate(-2 -3)">{wing()}</g>
    </g>
  )
}

/**
 * Milhafre visto de baixo, de asas abertas. Ele gira num círculo deitado no céu: a rotação vai dentro de um achatamento, e
 * uma animação só leva a ave e vira o rumo dela.
 */
const Kite = () => (
  <g transform="translate(804 62) scale(1 0.36)">
    <g className="fi-sky-soar">
      <g transform="translate(66 0) rotate(-9) scale(0.3 0.5)">
        <path d="M-5 -18C-4 -26 4 -26 5 -18L7 18L13 38L0 33L-13 38L-7 18Z" fill="#5E4636" />
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M4 -14C16 -23 30 -24 42 -18L66 -14L56 -10L68 -5L54 -4L62 3L46 1C32 6 18 9 5 10Z" fill="#6A4E3A" />
            <path d="M6 -8C18 -15 30 -16 40 -13C30 -6 18 -2 6 0Z" fill="#9A7450" />
            <path d="M41 -13L55 -11L45 -4Z" fill="#E2CBA8" />
          </g>
        ))}
        <path d="M-3 -16h6l2 28h-10Z" fill="#8A6648" />
      </g>
    </g>
  </g>
)

/** O voo: way é o caminho (keyframes) e dur o ciclo, com a espera fora do quadro no fim dele. */
type Flight = { way: string; y: number; k: number; dur: number; lag: number; bird: ReactNode }
const FLIGHTS: Flight[][] = [
  [{ way: 'swoop', y: 104, k: 0.42, dur: 21, lag: 4.6, bird: <Swallow /> }, { way: 'dive', y: 60, k: 0.32, dur: 27, lag: 16, bird: <Swallow /> }],
  [{ way: 'dive', y: 78, k: 0.38, dur: 25, lag: 3, bird: <Swallow /> }],
  [{ way: 'home', y: 92, k: 0.46, dur: 46, lag: 0, bird: <Crow lag={0} /> }, { way: 'home', y: 118, k: 0.38, dur: 46, lag: -2.6, bird: <Crow lag={1} /> }],
  [],
]
export const Birds = ({ s }: { s: Season }) => (
  <g className="place-day">
    {s === 1 && <Kite />}
    {FLIGHTS[s].map((f, k) => (
      <g key={k} transform={`translate(1340 ${f.y})`}>
        <g className="fi-sky-fly" style={{ animationName: `fi-sky-${f.way}`, animationDuration: `${f.dur}s`, animationDelay: `${num(-f.lag)}s` }}>
          <g transform={`scale(${f.k})`}>{f.bird}</g>
        </g>
      </g>
    ))}
  </g>
)
