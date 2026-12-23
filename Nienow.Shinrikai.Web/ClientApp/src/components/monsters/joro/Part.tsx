import { type ReactNode } from 'react'
import { num, STILL, useDef } from '../../battle/art'
import type { Piece } from './limb'
import type { Ink } from './look'

// Pintura das peças articuladas da aranha: as patas, as quelíceras e os palpos usam as mesmas.

/** Uma peça com as faces de luz do luar; os degradês são os de LimbDefs. */
export function Part({ art, ink, band, far }: { art: Piece; ink: Ink; band: string; far: boolean }) {
  const def = useDef()
  const shade = def.url(`joro-limb-${far ? 'far' : 'near'}-${art.lit > 0 ? 'low' : 'top'}`)
  return (
    <g>
      <path d={art.hair} fill="none" stroke={ink.hair} strokeWidth={0.26} strokeLinecap="round" opacity={0.55} />
      <path d={art.spines} fill={ink.spine} stroke={ink.glow} strokeWidth={0.18} />
      <path d={art.body} fill={ink.base} />
      <path d={art.band + art.flecks} fill={band} opacity={ink.bandDim} />
      <path d={art.pits} fill="#3A2A10" opacity={0.55 * ink.bandDim} />
      <path d={art.body} fill={shade} />
      <path d={art.core} fill={ink.core} opacity={0.36} />
      <path d={art.glow} fill={ink.glow} opacity={0.3} />
      {!far && <path d={art.grooves} fill="none" stroke={ink.core} strokeWidth={0.3} opacity={0.5} />}
      <path d={art.bounce} fill={ink.bounce} opacity={0.6} />
      <path d={art.rim} fill={ink.rim} opacity={far ? 0.6 : 0.85} />
      {!far && <path d={art.glints} fill="none" stroke="#E9F1FF" strokeWidth={0.38} strokeLinecap="round" opacity={0.45} />}
      {!far && <path d={art.face} fill="none" stroke={ink.hair} strokeWidth={0.2} opacity={0.5} />}
      {!far && <path d={art.sockets} fill={ink.membrane} opacity={0.6} />}
    </g>
  )
}

// Junta aberta: a pele clara e pregueada aparece só do lado que dobra; no dorso a casca fecha a volta num côndilo.
export const Membrane = ({ r, ink, lit }: { r: number; ink: Ink; lit: number }) => (
  <g transform={`scale(${num(r)})`}>
    <path d="M-1.3 0.1C-0.5 -0.4 0.5 -0.5 0.95 -0.2C1.2 0.3 0.8 0.95 0.1 1.05C-0.6 1.15 -1.3 0.9 -1.3 0.1Z" fill={ink.membrane} />
    <path d="M-0.8 -0.2C-0.6 0.2 -0.6 0.6 -0.8 1M-0.3 -0.3C0 0.1 0 0.6 -0.2 1.05M0.2 -0.4C0.5 0 0.5 0.5 0.3 1" fill="none" stroke={ink.core} strokeWidth={0.14} opacity={0.7} />
    <path d="M-1.2 0.5C-0.8 1 0 1.2 0.7 0.7" fill="none" stroke={ink.core} strokeWidth={0.35} opacity={0.5} />
    <path d="M-1.5 -1.18C-0.6 -1.35 0.5 -1.25 0.98 -0.55C1.2 -0.1 1.1 0.25 0.9 0.4C0.5 -0.1 -0.3 -0.3 -1.5 -0.1Z" fill={ink.base} />
    <path d="M-1.3 -0.16C-0.3 -0.34 0.5 -0.12 0.9 0.36" fill="none" stroke={ink.core} strokeWidth={0.18} />
    {lit < 0 && <path d="M-1.4 -1.16C-0.6 -1.3 0.4 -1.2 0.88 -0.6C0.3 -0.9 -0.5 -1 -1.4 -0.9Z" fill={ink.rim} opacity={0.75} />}
  </g>
)

/** Junta em x da peça de antes: gira o que vem depois dela pelos ângulos de cada quadro. */
export function Joint({ x, y = 0, deg, dur, children }: { x: number; y?: number; deg: number[]; dur: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x.toFixed(2)} ${y})`}>
      <g transform={`rotate(${deg[0].toFixed(2)})`}>
        {!STILL && deg.some((d) => d !== deg[0]) && (
          <animateTransform attributeName="transform" type="rotate" values={deg.map((d) => d.toFixed(2)).join(';')} dur={dur} repeatCount="indefinite" />
        )}
        {children}
      </g>
    </g>
  )
}

/** Degradê ao longo da grossura da peça: a crista acesa, a face, o lado de sombra e a rebatida do céu na borda. */
export function LimbDefs({ side, dead }: { side: 'near' | 'far'; dead: boolean }) {
  const def = useDef()
  const near = side === 'near'
  return (
    <defs>
      {(['top', 'low'] as const).map((lit) => (
        <linearGradient key={lit} id={def.id(`joro-limb-${side}-${lit}`)} x1="0" x2="0" y1={lit === 'top' ? 0 : 1} y2={lit === 'top' ? 1 : 0}>
          <stop offset="0" stopColor={dead ? '#C9B8B4' : near ? '#D5E2FA' : '#8FA6D0'} stopOpacity={dead ? 0.36 : near ? 0.5 : 0.4} />
          <stop offset=".2" stopColor={dead ? '#5E5C68' : near ? '#8FA5CE' : '#5F779F'} stopOpacity={near ? 0.34 : 0.24} />
          <stop offset=".42" stopColor="#1A2235" stopOpacity={0.04} />
          <stop offset=".7" stopColor="#03050A" stopOpacity={near ? 0.58 : 0.42} />
          <stop offset="1" stopColor="#0B1120" stopOpacity={near ? 0.78 : 0.55} />
        </linearGradient>
      ))}
      {near && (
        <radialGradient id={def.id('joro-hip-shadow')}>
          <stop offset="0" stopColor="#04040A" stopOpacity={0.85} />
          <stop offset=".6" stopColor="#04040A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#04040A" stopOpacity={0} />
        </radialGradient>
      )}
    </defs>
  )
}
