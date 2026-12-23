import { useContext } from 'react'
import { Censored, num, pt, STILL, type Pt } from '../../battle/art'
import { Loop, MOVES } from './Loop'
import { vars } from './wounded'

const HEAD = 'M-2 -2.4C1 -4 5 -4.2 8 -2.6C10.4 -1.4 11.4 -0.4 11.2 0.5C10.8 1.8 7 2.8 3.4 2.8C1 2.8 -1 2.6 -2 2.4Z'

// Cabeça da serpente, virada para +x: o focinho, a boca, a narina, o olho aceso e a língua que entra e sai.
function SerpentHead({ at, deg, k = 1, delay = 0 }: { at: Pt; deg: number; k?: number; delay?: number }) {
  return (
    <g transform={`translate(${pt(at)}) rotate(${deg}) scale(${k} ${Math.abs(deg) > 90 ? -k : k})`}>
      <Loop {...MOVES.tongue} delay={delay}>
        <path d="M10 0.6L15 0.8L17.4 -0.6M15 0.8L17.2 2.2" fill="none" stroke="#C0283A" strokeWidth={0.7} strokeLinecap="round" />
      </Loop>
      <path d={HEAD} fill="#3A4A2A" stroke="#0A0E08" strokeWidth={0.7} />
      <path d="M11 0.8C8 1.6 5 1.8 2 1.4" fill="none" stroke="#0A0E08" strokeWidth={0.6} />
      <path d="M0 2.4C3 2.9 7 2.6 10.4 1.4" fill="none" stroke="#B9AE6E" strokeWidth={0.8} opacity={0.8} />
      <path d="M0 -2.2C3 -3.4 6 -3.4 8.6 -1.9" fill="none" stroke="#A3BE74" strokeWidth={0.6} opacity={0.7} />
      <ellipse cx={5.8} cy={-1.2} rx={1.2} ry={0.9} fill="#F2D23A" />
      <ellipse cx={5.9} cy={-1.2} rx={0.35} ry={0.9} fill="#0A0A04" />
      <circle cx={9.6} cy={-0.7} r={0.3} fill="#0A0E08" />
    </g>
  )
}

// Corpo ao longo de d: contorno, dorso, o losango das escamas e o brilho úmido.
function SerpentBody({ d, w }: { d: string; w: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#0A0E08" strokeWidth={w + 1.4} />
      <path d={d} stroke="#38482A" strokeWidth={w} />
      <path d={d} stroke="#141C10" strokeWidth={w * 0.72} strokeDasharray={`${num(w * 0.55)} ${num(w * 0.7)}`} strokeLinecap="butt" opacity={0.85} />
      <path d={d} stroke="#9A8E4E" strokeWidth={w * 0.2} strokeDasharray="0.8 1.4" strokeLinecap="butt" transform={`translate(0.3 ${num(w * 0.36)})`} opacity={0.75} />
      <path d={d} stroke="#C2DA94" strokeWidth={w * 0.13} strokeDasharray="5 3" transform={`translate(-0.3 ${num(-w * 0.28)})`} opacity={0.6} />
    </g>
  )
}

/**
 * Serpente que mora na carcaça: a Grímnismál (34) conta que há mais delas sob Yggdrasil do que um tolo imagina, ao lado
 * de Níðhöggr. body é o trecho parado, enfiado no corpo; neck, o que sai dele a partir de root e balança com a cabeça
 * na ponta (tip, deg).
 */
export function Serpent({ body, root, neck, tip, deg, w = 5, k = 1, delay = 0 }: { body?: string; root: Pt; neck: string; tip: Pt; deg: number; w?: number; k?: number; delay?: number }) {
  if (useContext(Censored)) return null
  return (
    <g className="lich-emerge">
      {body && <SerpentBody d={body} w={w} />}
      <g transform={`translate(${pt(root)})`}>
        <Loop {...MOVES.serpent} delay={delay}>
          <SerpentBody d={neck} w={w * 0.92} />
          <g transform={`translate(${pt(tip)})`}>
            <Loop {...MOVES.serpentHead} delay={delay}><SerpentHead at={[0, 0]} deg={deg} k={k} delay={delay} /></Loop>
          </g>
        </Loop>
      </g>
    </g>
  )
}

const WAVE = (a: number) => `M0 0Q9 ${-a} 18 0T36 0T54 0Q60 ${num(a * 0.6)} 66 0`
/** Serpente nadando na superfície do veneno, indo embora de from para dir (±1). */
export function Swimmer({ from, dir, k = 1, delay }: { from: Pt; dir: number; k?: number; delay: number }) {
  if (useContext(Censored) || STILL) return null
  return (
    <g transform={`translate(${pt(from)}) scale(${-dir * k} ${k})`}>
      <g className="lich-leave" style={vars({ '--d': delay })}>
        <g fill="none" strokeLinecap="round">
          {([['#0A0E08', 5], ['#3A4C2C', 3.8], ['#A3BE74', 0.7]] as [string, number][]).map(([stroke, width]) => (
            <path key={width} d={WAVE(4)} stroke={stroke} strokeWidth={width}>
              <animate attributeName="d" values={`${WAVE(4)};${WAVE(-4)};${WAVE(4)}`} dur="0.9s" repeatCount="indefinite" />
            </path>
          ))}
        </g>
        <SerpentHead at={[0, 0]} deg={180} k={0.9} />
        <path d="M-12 3Q20 6 70 3.4M-4 5.4Q26 8 60 6" fill="none" stroke="#9AE0A0" strokeWidth={0.6} opacity={0.5} />
      </g>
    </g>
  )
}
