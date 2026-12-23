import { noise, num, useDef, type Pt } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'
import { DAWN } from './layout'
import { mix, type Mass } from './ShrineShapes'

// Mato, luz de lanterna e chamas repartidos pelo perto da estrada de Inari.

export type Near = { s: number; event: DragonEvent | null }

const MORNING = ['#2B4140', '#4A6350', '#F0B682']
type Wood = { of: Mass[]; tones: string[]; s: number; shine?: number; haze?: number }
/**
 * Árvores ou moitas de um plano, de trás para a frente. Cada uma é pintada inteira antes da seguinte, senão a luz da que
 * está atrás aparece por cima da que a cobre. haze (0 a 1) lava as cores da manhã com a distância.
 */
export const Growth = ({ of, tones: [a, b, c], s, shine = 0.7, haze = 0 }: Wood) => {
  const [shadow, green, sun] = MORNING.map((m) => mix(m, '#7A6E92', haze))
  return (
    <g>
      {of.map((m, i) => (
        <g key={i}>
          <path d={m.dark} fill={a} />
          <path d={m.mid} fill={b} />
          <path d={m.lit} fill={c} opacity={shine} />
          {DAWN[s] > 0 && (
            <g className="inari-morning" opacity={DAWN[s]}>
              <path d={m.dark} fill={shadow} />
              <path d={m.mid} fill={green} />
              <path d={m.sun} fill={sun} opacity={0.8 - haze * 0.4} />
            </g>
          )}
        </g>
      ))}
    </g>
  )
}

export const KIT_DEFS = (def: ReturnType<typeof useDef>) => (
  <>
    <radialGradient id={def.id('inari-kit-warm')}>
      <stop offset="0" stopColor="#FFD690" stopOpacity={0.8} />
      <stop offset=".3" stopColor="#F5A044" stopOpacity={0.34} />
      <stop offset="1" stopColor="#E07A2A" stopOpacity={0} />
    </radialGradient>
    <radialGradient id={def.id('inari-kit-fox')}>
      <stop offset="0" stopColor="#D8F0FF" stopOpacity={0.95} />
      <stop offset=".3" stopColor="#5AA8FF" stopOpacity={0.5} />
      <stop offset="1" stopColor="#2A62E0" stopOpacity={0} />
    </radialGradient>
  </>
)

export function Glow({ at: [x, y], r, k = 1 }: { at: Pt; r: number; k?: number }) {
  const def = useDef()
  return <circle cx={num(x)} cy={num(y)} r={r} fill={def.url('inari-kit-warm')} opacity={k} />
}

const FLAME = 'M0 0.3C-1.6 -0.3 -1.8 -2.2 -0.9 -3.4C-0.2 -4.3 -0.1 -5.2 0.2 -6.4C1.1 -4.8 1.9 -3.2 1.7 -1.8C1.5 -0.5 0.8 0.3 0 0.3Z'
/** Chama de vela ou de lanterna, com a raiz em at. */
export const Flame = ({ at: [x, y], k = 1 }: { at: Pt; k?: number }) => (
  <g transform={`translate(${num(x)} ${num(y)}) scale(${k})`}>
    <g className="inari-wick" style={{ animationDelay: `${num(-noise(x) * 2)}s` }}>
      <path d={FLAME} fill="#FF9C3E" />
      <path d={FLAME} transform="scale(.58)" fill="#FFF3CC" />
    </g>
  </g>
)

/** Rachadura na pedra: o traço escuro e a quina de baixo no luar. */
export const Fissure = ({ d, w = 0.7 }: { d: string; w?: number }) => (
  <g fill="none" strokeLinejoin="round">
    <path d={d} transform="translate(0.4 0.5)" stroke="#AEB6CC" strokeWidth={w * 0.7} opacity={0.8} />
    <path d={d} stroke="#0B0E1C" strokeWidth={w} />
  </g>
)

/** O fio de fumaça da vela que acabou de se apagar. */
export const Smoke = ({ at: [x, y], k = 1 }: { at: Pt; k?: number }) => (
  <g transform={`translate(${num(x)} ${num(y)}) scale(${k})`}>
    <path className="inari-smoke" d="M0 0C-1.6 -3 1.8 -5 0.4 -8.4C-0.8 -11.4 1.8 -13.4 1 -17" fill="none" stroke="#B9C2DA" strokeWidth={0.9} strokeLinecap="round" style={{ animationDelay: `${num(-noise(x + 9) * 4)}s` }} />
  </g>
)

/** No ataque dela, o fogo das velas e das tōrō vira kitsunebi por um instante. */
export function FoxFire({ event, lights }: { event: DragonEvent | null; lights: [Pt, number][] }) {
  const def = useDef()
  if (event?.kind !== 'attack') return null
  return (
    <g key={event.id}>
      {lights.map(([[x, y], k]) => (
        <g key={`${x} ${y}`} transform={`translate(${num(x)} ${num(y)}) scale(${k})`}>
          <g className="inari-foxfire">
            <circle cy={-2.6} r={13} fill={def.url('inari-kit-fox')} />
            <path d={FLAME} transform="scale(1.5)" fill="#3E8CFF" />
            <path d={FLAME} fill="#E4F6FF" />
          </g>
        </g>
      ))}
    </g>
  )
}
