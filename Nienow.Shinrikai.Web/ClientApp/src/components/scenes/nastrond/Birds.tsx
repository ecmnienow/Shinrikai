import type { CSSProperties } from 'react'
import { noise, num, pt, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { VENOM } from './layout'

/** Corvo pousado, olhando para a esquerda (ou para a direita, flip), bicando de vez em quando (calm só pousa). */
export function Crow({ at, flip, k = 1, seed = 0, calm }: { at: Pt; flip?: boolean; k?: number; seed?: number; calm?: boolean }) {
  const dur = 3 + noise(seed) * 3
  return (
    <g transform={`translate(${pt(at)}) scale(${flip ? -k : k} ${k})`}>
      <Still name="crow-tail" box={[-3, -7, 18, 8]}>
        <path d="M-1 -2L-1.6 0M1.2 -2L1.4 0" stroke="#050505" strokeWidth={0.8} />
        <path d="M2 -5C6 -6 10 -5 14 -2.6L9 -2.4C6 -2 3 -2 1 -2.6Z" fill="#0A0A0C" />
      </Still>
      <g>
        {!STILL && !calm && <animateTransform attributeName="transform" type="rotate" values="0 0 -3;0 0 -3;-30 0 -3;0 0 -3;0 0 -3" keyTimes="0;0.7;0.78;0.86;1" dur={`${num(dur)}s`} begin={`${num(noise(seed + 1) * dur)}s`} repeatCount="indefinite" />}
        <Still name="crow-body" box={[-13, -14, 24, 14]}>
          <path d="M-11.5 -9.2L-7.4 -10.4C-6.6 -12.4 -3.4 -12.6 -2.2 -10.8C1 -10.6 5 -8.6 7 -5.8C5 -2.4 1 -1.6 -2 -2.4C-4.2 -3.4 -5.2 -5.8 -5.6 -8.2Z" fill="#0E0E12" stroke="#5E7A6A" strokeWidth={0.45} strokeOpacity={0.7} />
          <path d="M-11.5 -9.2L-7.4 -9.8L-7.6 -8.6Z" fill="#3A3A36" />
          {/* Asa dobrada, com o brilho azulado das penas na luz verde. */}
          <path d="M-3 -8.6C1 -8.6 5 -7 9 -4.4C5 -4 1 -4.4 -2.4 -5.6Z" fill="#16161C" stroke="#4A5E6A" strokeWidth={0.4} />
          <path d="M-3 -9.4C0 -9.4 3 -8.4 5.4 -6.6" fill="none" stroke="#7A9AA8" strokeWidth={0.6} opacity={0.6} />
          <circle cx={-5.6} cy={-10.4} r={0.7} fill={VENOM} />
        </Still>
      </g>
    </g>
  )
}

// Asas do corvo em voo: para cima e para baixo, trocadas pelo SMIL.
const WINGS_UP = 'M-3 0C-4 -6 -7 -12 -13 -15C-12 -11 -11 -9 -10 -7L-12 -7L-8 -4L-9 -3L-3 2ZM1 0C3 -7 8 -13 15 -15C14 -11 13 -9 11 -7L13 -7L9 -4L10 -3L3 2Z'
const WINGS_DOWN = 'M-3 0C-5 4 -8 8 -13 11C-12 8 -11 6 -10 4L-12 4L-8 2L-9 1L-3 2ZM1 0C4 4 8 9 14 11C13 8 12 6 11 4L13 4L9 2L10 1L3 2Z'
export function Flying({ k = 1, seed = 0 }: { k?: number; seed?: number }) {
  return (
    <g transform={`scale(${k})`}>
      <path d={WINGS_UP} fill="#0A0A0C">
        {!STILL && <animate attributeName="d" values={`${WINGS_UP};${WINGS_DOWN};${WINGS_UP}`} dur={`${num(0.3 + noise(seed) * 0.15)}s`} repeatCount="indefinite" />}
      </path>
      <path d="M-11.4 -0.8L-7.6 -1.8C-6.4 -3.2 -4 -3.2 -2.6 -2C1 -2.2 5 -1.4 8 -0.2L13.4 -1.4L12.6 0.6L13.6 2L8 1.8C3 3.2 -3 2.6 -6 0.6Z" fill="#0E0E12" />
    </g>
  )
}

// Derrotado, os corvos descem um a um sobre a carcaça (poleiro, espelhado, atraso em s).
const CARRION: [Pt, boolean, number][] = [[[214, 300], false, 1.2], [[352, 301], true, 1.9], [[470, 299], false, 2.6], [[560, 301], true, 3.4]]
export function Carrion() {
  return (
    <svg overflow="visible">
      {CARRION.map(([at, flip, delay], k) => (
        <g key={k} className="nastrond-land" style={{ animationDelay: `${delay}s` } as CSSProperties}>
          <Crow at={at} flip={flip} seed={k * 13 + 5600} />
        </g>
      ))}
    </svg>
  )
}
