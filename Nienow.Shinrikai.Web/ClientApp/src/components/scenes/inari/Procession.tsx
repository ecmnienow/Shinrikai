import { num, steadyLoops, useDef } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'
import { trail } from './HillsShape'
import { Fox, Kago, ProcessionDefs, type Cloth, type Dress, type Load } from './ProcessionFox'

/*
 * Kitsune no yomeiri: o casamento das raposas atravessando o morro para a direita. A cada faixa de vida os da frente do
 * cortejo se apagam (11, 8, 5, 2, 0 lanternas) e deixam um fio de fumaça azul; no ataque dela, as lanternas se inflamam.
 */
const LIT = [11, 8, 5, 2, 0]
type Walker = { dress: Dress; cloth: Cloth; load?: Load } | 'kago'
const WALKERS: Walker[] = [
  { dress: 'haori', cloth: 'brown', load: 'cane' },
  { dress: 'tomesode', cloth: 'plum' },
  { dress: 'happi', cloth: 'moss', load: 'box' },
  { dress: 'haori', cloth: 'navy' },
  { dress: 'hakama', cloth: 'black', load: 'parasol' },
  'kago',
  { dress: 'tomesode', cloth: 'black' },
  { dress: 'hakama', cloth: 'black' },
  { dress: 'haori', cloth: 'brown' },
  { dress: 'happi', cloth: 'moss' },
  { dress: 'kamishimo', cloth: 'navy' },
]
// A lanterna vai 7 à frente de quem a leva e 12 acima do chão.
const STEPS = WALKERS.map((walker, k) => ({ walker, x: 36 + k * 21.4, y: trail(29 + k * 21.4) - 12, k }))
// O balanço é de dois grupos, os pares e os ímpares, em vez de um por raposa: cada animação solta manda repintar o morro.
const PACES = [0, 1].map((odd) => ({ odd, delay: `${-odd * 1.1}s` }))
const WISP = 'M0 1C-2.4 -3 2.2 -5 0.6 -9C-0.8 -12.6 3 -14 2.2 -18C1.8 -20 3 -21.6 4.4 -22.4'

const FLAME = 'M0 -1C-3.4 -4 -2.4 -7 -0.8 -9.6C-0.4 -8 0.4 -8.6 0.2 -13C2.6 -10 4.4 -6 2.4 -1.6C1.8 -0.6 0.8 -0.4 0 -1Z'

/** Chōchin aceso: papel com as varetas, as argolas pretas e o brasão, a joia em chamas de Inari. */
function Lantern({ blaze }: { blaze: boolean }) {
  const def = useDef()
  return (
    <g className="inari-lantern">
      {blaze && <path className="inari-blaze" d={FLAME} fill={def.url('inari-procession-blaze')} />}
      <ellipse cy="0.6" rx="12" ry="11" fill={def.url('inari-procession-glow')} />
      <path d="M0 -4.2V-2.4" stroke="#1A1014" strokeWidth={0.4} />
      <ellipse cy="0.7" rx="2.1" ry="2.9" fill={def.url('inari-procession-paper')} />
      <path d="M-1.8 -0.7H1.8M-2.1 0.4H2.1M-2.1 1.4H2.1M-1.7 2.4H1.7" stroke="#C8742C" strokeWidth={0.16} opacity={0.7} />
      <path d="M-1.1 -2.3H1.1V-1.7H-1.1ZM-1 3.2H1V3.8H-1Z" fill="#1A1014" />
      <path d="M0 -0.8C0.9 0.2 1 1 0.7 1.7A0.8 0.8 0 0 1 -0.7 1.7C-1 1 -0.7 0.6 0 -0.8Z" fill="#B4301E" />
    </g>
  )
}

export function Procession({ s, event }: { s: number; event: DragonEvent | null }) {
  const def = useDef()
  const place = ({ x, y }: { x: number; y: number }) => `translate(${num(x)} ${num(y)})`
  return (
    <g>
      <ProcessionDefs />
      {STEPS.map(({ x, y, k }) => (
        <g key={k} className="inari-vanish" opacity={k < LIT[s] ? 1 : 0} transform={place({ x, y })}>
          <ellipse cx="-3" cy="12.4" rx="12" ry="2.2" fill={def.url('inari-procession-glow')} opacity={0.8} />
          <path d="M-15 12.6Q-8 11.2 -3 12.2Q-8 13.8 -15 12.6Z" fill="#070B1A" opacity={0.6} />
        </g>
      ))}
      {PACES.map(({ odd, delay }) => (
        <g key={odd} className="inari-walk" style={{ animationDelay: delay }}>
          {STEPS.filter(({ k }) => k % 2 === odd).map(({ walker, x, y, k }) => (
            <g key={k} className="inari-vanish" opacity={k < LIT[s] ? 1 : 0} transform={place({ x, y })}>
              <g transform={`translate(${walker === 'kago' ? -5 : -7} 12) scale(.2)`}>{walker === 'kago' ? <Kago /> : <Fox {...walker} />}</g>
            </g>
          ))}
        </g>
      ))}
      {/* A lanterna fica fora da raposa: o golpe remonta este grupo para a labareda recomeçar, e a raposa não pode sumir junto. */}
      <g key={event?.id} ref={steadyLoops} className={event?.kind === 'attack' ? 'inari-flare' : undefined}>
        {PACES.map(({ odd, delay }) => (
          <g key={odd} className="inari-bobbing" style={{ animationDelay: delay }}>
            {STEPS.slice(0, LIT[s]).filter(({ k }) => k % 2 === odd).map((step) => (
              <g key={step.k} transform={place(step)}><Lantern blaze={event?.kind === 'attack'} /></g>
            ))}
          </g>
        ))}
      </g>
      {STEPS.slice(LIT[s]).map((step) => (
        <g key={step.x} transform={place(step)}>
          <path className="inari-wisp" d={WISP} fill="none" stroke="#8FC8FF" strokeWidth={0.8} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}
