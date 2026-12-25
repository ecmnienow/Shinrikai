import type { CSSProperties, ReactNode } from 'react'
import { num, type Pt } from '../../battle/art'
import { on, SEASONS, type Season } from './layout'
import { limbAt, PERCH, PERCH_LIT } from './frontLeaves'
import { Macaque } from './Macaque'

/**
 * Aves e borboletas, cada uma na estação em que está na ilha: o tobi residente; na primavera o mikado-ageha e o mejiro na
 * azaleia; no verão os amatsubame (andorinhões), o tsumabeni-chō e o akashōbin no galho; no outono os sashiba em migração,
 * que sobem juntos na térmica da encosta do Mocchomu; no inverno o ruribitaki. O yakuzaru
 * senta no galho da direita, e no frio são dois, encostados. Somem à noite (place-day).
 */
const secs = (duration: number, delay = 0) => ({ animationDuration: `${num(duration)}s`, animationDelay: `${num(delay)}s` })

/*
 * Voo em círculo visto de lado: um grupo vai e vem na horizontal e outro na vertical, um quarto de volta depois. Nas pontas,
 * onde a ave vem para quem olha ou se afasta, a pose de lado dá lugar à de frente (head), com as asas inteiras; é ali que o
 * perfil troca de sentido. O raio vertical é menor: o círculo é visto quase de perfil.
 */
function Soar({ at: [x, y], rx, ry, dur, lag, size, head, children }: { at: Pt; rx: number; ry: number; dur: number; lag: number; size: number; head: ReactNode; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`} style={{ '--rx': `${rx}px`, '--ry': `${ry}px` } as CSSProperties}>
      <g className="yakushima-soar-x" style={secs(dur / 2, -lag)}>
        <g className="yakushima-soar-y" style={secs(dur / 2, -lag - dur / 4)}>
          <g transform={`scale(${size})`}>
            <g className="yakushima-soar-side" style={secs(dur, -lag)}>{children}</g>
            <g className="yakushima-soar-head" style={secs(dur, -lag)}>{head}</g>
          </g>
        </g>
      </g>
    </g>
  )
}

// Sashiba (Butastur indicus) planando, de baixo e de lado: asa comprida de ponta escura, peito barrado, cauda com faixas.
const Sashiba = () => (
  <g>
    <path d="M-1 -1C-7 -7 -16 -12 -27 -12.6C-29 -12.4 -30.4 -11.4 -31 -10L-28 -9.8L-30 -7.6L-26.4 -8L-27.6 -5.6L-23.6 -6.6C-17 -4.4 -9 -0.6 -3 2.6Z" fill="#C9AE92" />
    <path d="M1 -1C7 -8 15 -14 25 -16C27 -16 28.6 -15.2 29.4 -14L26.4 -13.4L28.6 -11.4L25 -11.4L26.4 -9L22.4 -9.8C16 -7 9 -2 4 2.4Z" fill="#B99A7C" />
    <path d="M-27 -12.6C-29 -12.4 -30.4 -11.4 -31 -10L-28 -9.8L-30 -7.6L-26.4 -8L-27.6 -5.6L-23.6 -6.6L-22 -11.6ZM25 -16C27 -16 28.6 -15.2 29.4 -14L26.4 -13.4L28.6 -11.4L25 -11.4L26.4 -9L22.4 -9.8L20 -14.6Z" fill="#4A3630" />
    <path d="M-20 -9.4L-19 -5M-14.6 -8L-13.4 -2.6M-9 -5.6L-7.6 0M17 -12.4L18.6 -7.8M11.6 -9.8L13.4 -5M6.6 -6L8.6 -1.6" stroke="#8A6A54" strokeWidth="0.8" />
    <path d="M10.4 -1.4C8 -3.6 3 -3.4 -2 -1.6L-14 0.4L-15 4.4L-3 3.6C3 4.4 8 2.6 10.4 -1.4Z" fill="#8E6248" />
    <path d="M6 0.6C3 2.6 -1 3.4 -4 3.2L-3 1C0 1.4 3.4 1 6 0.6Z" fill="#EADBC6" />
    <path d="M-8 -0.4L-8.6 4M-11 0L-11.8 4.2M-13.4 0.4L-14.4 4.3" stroke="#4A3630" strokeWidth="1" />
    <path d="M10.2 -1.6L12.6 -0.4L10 0Z" fill="#2C2628" />
    <circle cx="8.6" cy="-1.8" r="0.6" fill="#F2C444" />
  </g>
)
// Tobi (milhafre): maior, pardo, com a mancha clara na mão da asa, a face escura e a cauda chanfrada.
const Tobi = () => (
  <g>
    <path d="M3 -2C8 -9 16 -15 27 -18C31 -18.6 34 -17.6 36 -15.6L31.4 -15.8L35 -12.8L30 -14L32.6 -10.4L27.6 -12.2L29 -8.6L24.6 -10.6C17 -8.6 10 -4 5 1.6Z" fill="#6E5240" />
    <path d="M22 -15.6C25 -16.8 28 -17 30 -16.2C28.6 -14.8 27 -13.6 25 -12.4C23.4 -12.6 22.4 -13.8 22 -15.6Z" fill="#CDB598" />
    <path d="M8 -4.6C13 -8.4 18 -11 24.6 -10.6C17 -8.6 10 -4 5 1.6Z" fill="#4A3529" />
    <path d="M-1 -1.6C-7 -8 -16 -13 -27 -14C-31 -14 -34 -12.4 -35.6 -10L-31.4 -10.8L-34 -7.2L-29.6 -9.2L-31 -5.4L-27 -7.8L-27.4 -4.4L-23.6 -6.8C-16 -4.6 -8 -0.6 -3 3Z" fill="#5C4334" />
    <path d="M-23 -11.8C-26 -12.8 -29 -12.6 -31 -11.4C-29.4 -10.2 -27.6 -9.2 -25.4 -8.4C-23.8 -9 -23 -10.2 -23 -11.8Z" fill="#D8C2A4" />
    <path d="M-7 -2.6C-12 -6 -17 -7.6 -23.6 -6.8C-16 -4.6 -8 -0.6 -3 3Z" fill="#3E2C22" />
    <path d="M14.6 -2.6C13.6 -4.4 11 -5 8.8 -4.2C6 -3.4 2 -3 -3 -1.6C-8 -0.6 -13 -0.6 -18.4 -1.6L-16.4 0.8L-18.8 4C-13 4 -7 3.6 -2 3.6C4 3.8 9 2.2 11.6 0.2C13.6 -0.6 14.8 -1.4 14.6 -2.6Z" fill="#6A4C3A" />
    <path d="M-12 0.2L-12.4 3.4M-15 0L-15.6 3.6M8 0.4L4 1.6M5 -1.2L0.6 0.4M1 1.6L-4 2.2" stroke="#A88A6C" strokeWidth="0.6" strokeLinecap="round" />
    <path d="M12.8 -3.2C11.6 -3.8 9.8 -3.2 9 -2C10.4 -1.5 12 -1.8 13 -2.5Z" fill="#34241C" />
    <path d="M14.3 -3.1C15.9 -3 17 -2 16.8 -0.7C15.9 -1.4 14.9 -1.5 14 -1.2Z" fill="#2A2422" />
  </g>
)
// De frente (vindo ou indo): asas abertas num V raso, corpo redondo e a cabeça no meio.
const Raptor = ({ wing, hand, body, face }: { wing: string; hand: string; body: string; face: string }) => (
  <g>
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M1 -1.2C8 -4.4 16 -7.4 25 -8.2C30 -8.4 33 -7.2 34.6 -5L30.4 -5.8L32.8 -3.2L28.4 -4.6L29.4 -2.2L24.4 -3.6C16 -2.6 8 0.6 1 3Z" fill={wing} />
        <path d="M23 -7.9C30 -8.6 33 -7.2 34.6 -5L30.4 -5.8L32.8 -3.2L28.4 -4.6L29.4 -2.2L24.4 -3.6L21.8 -3.2Z" fill={hand} />
      </g>
    ))}
    <path d="M-5.4 3.4C-3 2.2 3 2.2 5.4 3.4C3 4.6 -3 4.6 -5.4 3.4Z" fill={hand} />
    <path d="M-3.4 0.4C-3.4 -2.6 -1.8 -4.4 0 -4.4C1.8 -4.4 3.4 -2.6 3.4 0.4C3.4 3 1.8 4.6 0 4.6C-1.8 4.6 -3.4 3 -3.4 0.4Z" fill={body} />
    <path d="M-1.9 -2.4C-1.9 -4 -1 -4.9 0 -4.9C1 -4.9 1.9 -4 1.9 -2.4L0 -0.6Z" fill={face} />
  </g>
)
const SwiftHead = () => (
  <g fill="#2A2630">
    {[1, -1].map((side) => <path key={side} transform={`scale(${side} 1)`} d="M0.6 -1C7 -5 14 -6 21 -3.4C14 -3.8 7 -1.4 0.6 1.8Z" />)}
    <ellipse rx="2.1" ry="1.9" />
    <path d="M-1 0.4C-0.6 1.5 0.6 1.5 1 0.4Z" fill="#B8AEB4" />
  </g>
)
const SASHIBA_HEAD = <Raptor wing="#C0A184" hand="#4A3630" body="#EADBC6" face="#6E4A38" />
const TOBI_HEAD = <Raptor wing="#5C4334" hand="#3E2C22" body="#6A4C3A" face="#8A6A52" />
// Amatsubame (andorinhão): foice preta, garganta clara e a faixa branca sobre a cauda em forquilha.
const Swift = () => (
  <g fill="#2A2630">
    <path d="M0 -0.6C-4 -6 -10 -11 -19 -13C-13 -8.4 -8 -3.4 -4.4 1.6ZM1 -0.6C5 -5 12 -9 21 -9.4C14 -6.4 8 -2.4 3.4 1.8Z" />
    <path d="M8.6 -0.8C6 -2.6 0 -2 -5 0L-13 -1.4L-9.4 0.8L-13 3.4L-4.6 1.8C1 2.6 6.4 1.8 8.6 -0.8Z" />
    <path d="M-5.6 -0.4L-7.8 -0.2L-7.4 1.4L-5 1.6Z" fill="#F0E8EC" />
    <path d="M7 0.4C5.6 1.2 4 1.6 2.6 1.6L4 0.2Z" fill="#B8AEB4" />
  </g>
)

/** Borboleta que bate as asas (escala em x) e passeia em volta do ponto. */
function Butterfly({ at: [x, y], size, lag, wing, mark, tip }: { at: Pt; size: number; lag: number; wing: string; mark: string; tip: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="yakushima-flit" style={secs(13 + lag, -lag * 3)}>
        <g transform={`rotate(24) scale(${size})`}>
          {[1, -1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <g className="yakushima-flap" style={secs(0.32, -lag)}>
                <path d="M0.4 -1C3 -8 8 -11.4 12.6 -11C13 -6.6 10 -1.4 5 0.4C9 0.6 11 3 10 6.4C7 9 2.4 7.4 0.4 2.4Z" fill={wing} />
                <path d="M8.4 -10.4C10 -11.2 11.6 -11.2 12.6 -11C12.8 -8 11.6 -5 9.4 -2.4C10 -5.4 9.8 -8 8.4 -10.4Z" fill={tip} />
                <path d="M3 -5.4C5 -7 6.6 -7.4 7.8 -7L6.6 -3.4L3.4 -2.4ZM3 2.4C5 1.8 7 2.6 8 4.2L5.6 6L3 4.6Z" fill={mark} />
              </g>
            </g>
          ))}
          <path d="M0 -4V5M-0.2 -4L-2 -7.4M0.2 -4L2 -7.4" stroke="#241E1C" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

type Plumage = { back: string; belly: string; wing: string; bill: string; flank?: string; ring?: string }
// Ave miúda pousada, de perfil para a direita; bill é o comprimento do bico em relação ao do mejiro.
function Perched({ at: [x, y], size, flip = 1, bill = 1, ink, lag }: { at: Pt; size: number; flip?: number; bill?: number; ink: Plumage; lag: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size * flip} ${size})`}>
      <path d="M-1 6.4V9.4M1.4 6.4V9.4" stroke="#5A4438" strokeWidth="0.8" />
      <path d="M-6 0L-15.6 6.6L-14.4 8L-4 4.4Z" fill={ink.wing} />
      <path d="M-7 1.6C-6.6 -3.4 -2 -6 2 -6.6C6 -5.4 7 -1 5.6 2.6C4 6.4 -0.6 7.8 -4 6.6C-6.2 5.6 -7.2 3.6 -7 1.6Z" fill={ink.back} />
      <path d="M6 -2C7 1.6 4.6 5.6 0.6 6.8C-1.6 7.2 -3.4 6.8 -4.4 6.2C-0.4 5.6 3 2.4 3.6 -2.6Z" fill={ink.belly} />
      {ink.flank && <path d="M-3.6 5.8C-1 5.2 1.4 3.2 2.2 0.6C2.8 3 1 5.6 -1.6 6.6Z" fill={ink.flank} />}
      <path d="M-7.6 2.4C-6 -1.4 -2.4 -2.8 0.6 -2.4C0.8 0.6 -2.4 4 -9.4 5.4Z" fill={ink.wing} />
      <g className="yakushima-peek" style={secs(7, -lag)}>
        <path d="M-0.6 -5.4C-0.4 -9.4 2.4 -11 5 -10.6C7.8 -10 8.8 -7.6 8 -5.4C7 -3 3 -2 0.6 -3.4Z" fill={ink.back} />
        <path d="M8 -5.6C7 -3.4 4.4 -2.4 2.4 -2.8C4.4 -4 6 -5.4 6.4 -6.8Z" fill={ink.belly} />
        <path d={`M8 -8.4L${num(8 + 4 * bill)} ${num(-6.8 + bill * 0.4)}L8 -6Z`} fill={ink.bill} />
        {ink.ring && <circle cx="5.7" cy="-7.9" r="1.2" fill={ink.ring} />}
        <circle cx="5.7" cy="-7.9" r="0.76" fill="#16120F" />
        <circle cx="5.9" cy="-8.3" r="0.28" fill="#FFFFFF" />
      </g>
    </g>
  )
}
const MEJIRO = { back: '#9DAE3C', belly: '#E6DCB4', wing: '#6E7E30', bill: '#3A3430', ring: '#FFFFFF' }
const AKASHOBIN = { back: '#C4552C', belly: '#E8935A', wing: '#A83F28', bill: '#D8301C' }
const RURIBITAKI = { back: '#3466B4', belly: '#EEEAE2', wing: '#28487E', bill: '#2A2626', flank: '#E8963C' }

/** Yakuzaru no galho da direita, em x: o trecho do galho vem junto, porque as folhas do primeiro plano ficam atrás dele. */
const Troop = ({ s, xs }: { s: Season; xs: [number, number, number][] }) => (
  <g>
    <path d={PERCH} fill="#2A201C" />
    <path d={PERCH_LIT} fill="none" stroke="#6A564A" strokeWidth="1.2" opacity="0.8" />
    {xs.map(([x, size, lag]) => <Macaque key={x} s={s} at={[x, limbAt(x) - 2.6]} size={size} lag={lag} />)}
    <path d="M1172 74C1166 78 1163 85 1165 91C1171 88 1174 81 1172 74ZM1178 76C1176 83 1178 90 1183 94C1186 88 1184 80 1178 76ZM1168 73C1160 72 1153 75 1149 80C1156 82 1164 80 1168 73Z" fill={['#28402A', '#25331C', '#2C3A1E', '#27352C'][s]} />
    <path d="M1172 74C1168 80 1166 85 1165 91M1178 76C1179 82 1181 88 1183 94M1168 73C1161 75 1155 77 1149 80" fill="none" stroke={['#3E5A34', '#3E4A26', '#4A5428', '#3C4C40'][s]} strokeWidth="0.6" />
  </g>
)

const CAST: ReactNode[] = [
  <>
    <Soar at={[560, 96]} rx={150} ry={26} dur={38} lag={6} size={0.62} head={TOBI_HEAD}><Tobi /></Soar>
    <Butterfly at={[452, 654]} size={0.56} lag={1} wing="#2E2A2C" mark="#9CD8C4" tip="#2E2A2C" />
    <Butterfly at={[604, 630]} size={0.5} lag={3} wing="#2E2A2C" mark="#A8E0CC" tip="#2E2A2C" />
    <Perched at={[590, 590]} size={0.86} ink={MEJIRO} lag={2} />
    <Perched at={[508, 628]} size={0.86} flip={-1} ink={MEJIRO} lag={5} />
    <Troop s={0} xs={[[1204, 0.86, 0]]} />
  </>,
  <>
    {([[620, 90, 210, 40, 11, 0, 0.62], [760, 70, 170, 34, 9, 4, 0.5], [700, 140, 230, 30, 13, 8, 0.44], [860, 120, 150, 26, 10, 6, 0.38]] as const).map(([x, y, rx, ry, dur, lag, size]) => (
      <Soar key={x} at={[x, y]} rx={rx} ry={ry} dur={dur} lag={lag} size={size} head={<SwiftHead />}><Swift /></Soar>
    ))}
    <Butterfly at={[552, 640]} size={0.7} lag={2} wing="#F8F2E2" mark="#FFFBF0" tip="#EE6A2C" />
    {/* Ponta seca do galho, fora das folhas, onde o akashōbin espreita. */}
    <path d="M1150 146C1132 154 1116 161 1088 161.4C1080 161.6 1074 160 1068 157M1094 161C1088 164.6 1084 166 1078 166.6" fill="none" stroke="#2A201C" strokeWidth="2.2" strokeLinecap="round" />
    <Perched at={[1106, 150]} size={1.15} flip={-1} bill={2.3} ink={AKASHOBIN} lag={1} />
  </>,
  <>
    {([[560, 128, 74, 15, 17, 0, 0.62], [584, 104, 66, 14, 19, 7, 0.54], [548, 84, 80, 14, 21, 12, 0.48], [590, 62, 62, 12, 18, 3, 0.42], [566, 42, 70, 11, 22, 15, 0.36], [600, 24, 58, 9, 20, 9, 0.31]] as const).map(([x, y, rx, ry, dur, lag, size]) => (
      <Soar key={y} at={[x, y]} rx={rx} ry={ry} dur={dur} lag={lag} size={size} head={SASHIBA_HEAD}><Sashiba /></Soar>
    ))}
    <Troop s={2} xs={[[1204, 0.86, 0]]} />
  </>,
  <>
    <Soar at={[640, 120]} rx={170} ry={24} dur={42} lag={15} size={0.56} head={TOBI_HEAD}><Tobi /></Soar>
    <Perched at={[590, 588]} size={1} ink={RURIBITAKI} lag={3} />
    <Troop s={3} xs={[[1230, 0.8, 5], [1204, 0.88, 0]]} />
  </>,
]

export function Life({ s, prev }: { s: Season; prev: Season | null }) {
  return SEASONS.map((_, k) => (k === s || k === prev) && <g key={k} className="yakushima-air" opacity={on(s, k as Season)}>{CAST[k]}</g>)
}
