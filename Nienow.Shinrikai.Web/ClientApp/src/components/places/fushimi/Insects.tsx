import type { CSSProperties, ReactNode } from 'react'
import type { Season } from './layout'

/**
 * Um ou dois insetos por estação, rentes ao mato: borboleta-da-couve na primavera, a ageha de faixa azul e a libélula-tigre
 * (oniyanma) no verão, as libélulas vermelhas (akatombo) no outono.
 */
const Wander = ({ at: [x, y], k, way, dur, lag = 0, children }: { at: [number, number]; k: number; way: string; dur: number; lag?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="fi-air-wander" style={{ animationName: `fi-air-${way}`, animationDuration: `${dur}s`, animationDelay: `${lag}s` } as CSSProperties}>
      <g transform={`scale(${k})`}>{children}</g>
    </g>
  </g>
)

/** Borboleta em três quartos: as quatro asas fecham juntas no eixo do corpo, a de lá um pouco menor. */
function Butterfly({ wing, body, dur }: { wing: ReactNode; body: string; dur: number }) {
  return (
    <g transform="rotate(24)">
      <g className="fi-air-wing" style={{ animationDuration: `${dur}s` }}>{wing}</g>
      <g transform="scale(-0.8 0.94)"><g className="fi-air-wing" style={{ animationDuration: `${dur}s` }}>{wing}</g></g>
      <path d="M-1.4 -9C-2 -3 -1.8 6 0 13C1.8 6 2 -3 1.4 -9Z" fill={body} />
      <path d="M-0.6 -9C-3 -14 -5 -17 -8 -18M0.6 -9C3 -14 5 -17 8 -18" fill="none" stroke={body} strokeWidth="0.9" strokeLinecap="round" />
    </g>
  )
}
const WHITE = (
  <>
    <path d="M1 -5C7 -17 17 -23 25 -21C27 -13 22 -3 11 1C6 2 2 0 1 -5Z" fill="#FFFDF4" />
    <path d="M18 -22C21 -23 24 -22 25 -21C26 -18 25.6 -15 24 -12C22 -15 20 -18 18 -22Z" fill="#6A6A70" />
    <circle cx="15" cy="-9" r="1.7" fill="#6A6A70" />
    <path d="M1 1C8 0 16 2 19 8C18 15 10 18 5 15C2 11 1 6 1 1Z" fill="#F6F2DC" />
    <path d="M1 -4C8 -9 15 -14 21 -18M2 -3C8 -5 14 -6 20 -7M2 3C7 5 11 8 14 12" fill="none" stroke="#C8C6B0" strokeWidth="0.6" />
  </>
)
const AGEHA = (
  <>
    <path d="M1 -5C8 -18 20 -28 31 -28C31 -20 25 -8 13 1C6 2 2 0 1 -5Z" fill="#16161C" />
    <path d="M27 -26C24 -17 18 -8 10 -1L7 -3C14 -10 20 -18 25 -25Z" fill="#4AC4DA" />
    <path d="M1 0C8 -1 17 1 20 8L24 17L17 16C12 20 6 18 4 13C2 9 1 5 1 0Z" fill="#16161C" />
    <path d="M8 -0.6C12 0 15 3 16 7L10 9C8 6 7 3 8 -0.6Z" fill="#3AAFCC" />
    <path d="M17 11.6h.1M12.6 14.4h.1M8 14.6h.1" stroke="#7ADCE8" strokeWidth="1.8" strokeLinecap="round" />
  </>
)

/** Libélula de lado, pairando: dois pares de asas de vidro que tremem, tórax rajado e abdome em anéis. */
function Dragonfly({ ink, band, eye, dur }: { ink: string; band: string; eye: string; dur: number }) {
  const wings = (
    <>
      <path d="M-4 -4C-13 -18 -20 -28 -30 -32C-34 -31 -33 -26 -28 -20C-21 -12 -12 -6 -2 -3Z" fill="#F4FAFF" opacity="0.62" />
      <path d="M2 -4C-1 -18 0 -29 -6 -36C-11 -37 -14 -31 -12 -24C-10 -16 -4 -8 0 -3Z" fill="#E6F0FA" opacity="0.55" />
      <path d="M-4 -4L-29 -30M-3 -3.6L-27 -21M2 -4L-8 -35M1 -4L-12 -25M-12 -14L-14 -11M-19 -22L-22 -17M-1 -16L-7 -14M-3 -25L-10 -22" fill="none" stroke="#5A5650" strokeWidth="0.55" opacity="0.7" />
      <path d="M-28 -30.4L-24 -27M-7.4 -34.6L-5.6 -30" stroke={ink} strokeWidth="1.8" />
    </>
  )
  return (
    <g>
      <g transform="translate(3 0) scale(0.86) rotate(12)" opacity="0.7"><g className="fi-air-buzz" style={{ animationDuration: `${dur}s` }}>{wings}</g></g>
      <path d="M5 -2C16 -3 30 -2 42 1C43 2.4 42 3.4 41 3.2C30 2.6 16 2.6 6 3Z" fill={ink} />
      <path d="M13 -2.4V2.8M20 -2.3V2.7M27 -1.8V2.7M34 -0.7V3" stroke={band} strokeWidth="1.5" />
      <path d="M-9 -3C-6 -6 3 -6 7 -2C7 3 1 6 -5 4.6C-9 3 -10 0 -9 -3Z" fill={ink} />
      <path d="M-5 -4.6L-2 4.4M0.6 -5L3 3.6" stroke={band} strokeWidth="1.7" />
      <circle cx="-11.4" cy="0" r="3.6" fill={eye} />
      <path d="M-13 -1.6a1.6 1.6 0 0 1 1.8 -1" stroke="#FFFFFF" strokeWidth="0.9" fill="none" opacity="0.8" />
      <path d="M-4 4.6L-7 8M-1 5L-3 9M2 4.6L1.4 8.4" stroke="#2A2420" strokeWidth="0.8" fill="none" />
      <g className="fi-air-buzz" style={{ animationDuration: `${dur}s` }}>{wings}</g>
    </g>
  )
}

export function Insects({ s }: { s: Season }) {
  return (
    <g className="place-day">
      {s === 0 && <Wander at={[612, 500]} k={0.42} way="flutter" dur={17}><Butterfly wing={WHITE} body="#4A4648" dur={0.24} /></Wander>}
      {s === 1 && (
        <>
          <Wander at={[640, 470]} k={0.46} way="flutter" dur={14} lag={-4}><Butterfly wing={AGEHA} body="#16161C" dur={0.2} /></Wander>
          <Wander at={[420, 560]} k={0.36} way="hover" dur={19}><Dragonfly ink="#1C1C20" band="#E8D23A" eye="#2FA87A" dur={0.09} /></Wander>
        </>
      )}
      {s === 2 && [[575, 500, 0.3, 17, -3], [318, 560, 0.36, 21, -12]].map(([x, y, k, dur, lag]) => (
        <Wander key={x} at={[x, y]} k={k} way="hover" dur={dur} lag={lag}><Dragonfly ink="#C4301C" band="#8E1E12" eye="#7A2018" dur={0.1} /></Wander>
      ))}
    </g>
  )
}
