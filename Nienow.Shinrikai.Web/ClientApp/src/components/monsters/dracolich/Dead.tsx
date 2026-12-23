import { createContext, useContext, type ReactNode } from 'react'
import { add, Censored, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { CLOT } from './flesh'
import { Loop, MOVES, swing } from './Loop'
import { Wounded } from './wounded'

/*
 * Os mortos de Náströnd: os que Níðhöggr engoliu (Völuspá 39) e os que ele carrega nas asas (66). Meio digeridos, com a
 * mortalha grudada, desenhados em pé com a cintura na origem e a cabeça para cima (-y).
 */

// Membro de dois ossos a partir de p: ângulos e comprimentos do braço e do antebraço (ou da coxa e da canela), com a
// pele, a luz de um lado e, em bare, o osso à mostra no segundo trecho.
export function Bough({ p, a, b, w, bare, foot }: { p: Pt; a: [number, number]; b: [number, number]; w: number; bare?: boolean; foot?: boolean }) {
  const elbow = add(p, polar(a[1], a[0]))
  const wrist = add(elbow, polar(b[1], b[0]))
  const d = `M${pt(p)}L${pt(elbow)}L${pt(wrist)}`
  const digits = (foot ? [-58, -40, -22] : [-34, -12, 10, 32]).map((deg) => `M${pt(wrist)}L${pt(add(wrist, polar(3.4, b[0] + deg * 0.7)))}L${pt(add(wrist, polar(foot ? 5 : 7, b[0] + deg)))}`).join('')
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={digits} stroke="#12110B" strokeWidth={2} />
      <path d={digits} stroke="#8A8C6C" strokeWidth={1.1} />
      <path d={d} stroke="#12110B" strokeWidth={w + 1.4} />
      <path d={d} stroke="#74775A" strokeWidth={w} />
      <path d={d} stroke="#B4B78E" strokeWidth={w * 0.28} transform={`translate(${num(-w * 0.25)} ${num(-w * 0.12)})`} opacity={0.75} />
      {bare && (
        <>
          <path d={`M${pt(elbow)}L${pt(wrist)}`} stroke={CLOT} strokeWidth={w * 0.9} />
          <path d={`M${pt(elbow)}L${pt(wrist)}`} stroke="#E2D6B2" strokeWidth={w * 0.42} />
        </>
      )}
      <circle cx={num(elbow[0])} cy={num(elbow[1])} r={w * 0.34} fill="#4A1410" stroke="none" />
    </g>
  )
}

// Galho que balança na junta p. Só o morto que pende da barriga mexe os membros (Limber): em todos, pesava no Firefox.
const Limber = createContext(false)
function Hung({ p, delay, a, children }: { p: Pt; delay: number; a: number; children: ReactNode }) {
  if (!useContext(Limber)) return <>{children}</>
  return (
    <g transform={`translate(${pt(p)})`}>
      <Loop {...swing(a)} delay={delay}><g transform={`translate(${pt([-p[0], -p[1]])})`}>{children}</g></Loop>
    </g>
  )
}

export function DeadSkull() {
  const def = useDef()
  return (
    <g>
      <path d="M-3.6 -29.4L-3 -24.6C-1 -23.2 1.6 -23.2 3.4 -24.8L4 -29.4Z" fill="#6A6C50" stroke="#12110B" strokeWidth={0.6} />
      <path d="M-5 -33.4C-5.4 -38.6 -2 -41 0.6 -41C4 -41 5.8 -38 5.4 -34.2C5.2 -31.8 4.6 -30.8 4 -30L3.4 -28.4H-2.8L-3.4 -30.2C-4.4 -31 -4.9 -32 -5 -33.4Z" fill={def.url('lich-corpse')} stroke="#12110B" strokeWidth={0.7} />
      <path d="M-1 -41C1 -38 4 -38.4 5.4 -35.6C5.6 -39 3.4 -41 0.6 -41Z" fill="#E2D6B2" />
      <ellipse cx={-1.9} cy={-34.4} rx={1.5} ry={1.3} fill="#070402" />
      <ellipse cx={2.5} cy={-34.2} rx={1.4} ry={1.3} fill="#070402" />
      <path d="M0 -32.6L0.9 -30.9L-0.7 -31Z" fill="#070402" />
      <path d="M-2.4 -28.6H3V-26.6C1.4 -25.4 -1 -25.4 -2.2 -26.6Z" fill="#160504" />
      <path d="M-2 -28.6v1M-0.8 -28.6v1.2M0.4 -28.6v1.2M1.6 -28.6v1.1M2.6 -28.6v0.9M-1.6 -25.9v-0.9M-0.2 -25.6v-1M1.2 -25.7v-1" stroke="#E2D6B2" strokeWidth={0.7} />
      <path d="M-4.6 -36C-6 -40 -7 -44 -5.4 -49M-3.4 -39C-4.4 -44 -3 -47 -4 -52M-1 -41C-1.6 -45 0 -48 -1.2 -53" fill="none" stroke="#1E1A12" strokeWidth={0.6} opacity={0.85} />
    </g>
  )
}

const BUST = 'M-6.6 3C-7.6 -5 -7 -10 -9.6 -17C-10.2 -21.6 -6 -23.8 -2.6 -24.6L2.6 -24.6C6 -23.8 10.2 -21.6 9.6 -17C7 -10 7.6 -5 6.6 3Z'
/** Da cintura para cima: o peito dissolvido de um lado, com as costelas, a mortalha em faixas e os braços soltos. */
export function DeadBust({ arms, ragged = true }: { arms: [[number, number], [number, number]]; ragged?: boolean }) {
  const def = useDef()
  return (
    <g>
      <Hung p={[8.4, -20]} delay={0.5} a={7}><Bough p={[8.4, -20]} a={[arms[1][0], 14]} b={[arms[1][1], 13]} w={3.4} bare /></Hung>
      <Hung p={[0, -24]} delay={0.2} a={5}><DeadSkull /></Hung>
      <path d={BUST} fill={def.url('lich-corpse')} stroke="#12110B" strokeWidth={0.8} />
      <path d="M-0.6 -21C4 -22.4 8.6 -20 8.4 -15.6C7.4 -9.6 6 -5.4 1.4 -4C-1.4 -9 -1.8 -15.6 -0.6 -21Z" fill="#1A0605" stroke="#6E1D17" strokeWidth={1} />
      <path d="M-0.6 -18.8C3 -20.4 6.4 -19.4 8 -17M-1 -15.8C2.6 -17.4 6.4 -16.4 7.8 -13.8M-0.8 -12.6C2.6 -14.2 6 -13.2 7 -10.6M-0.2 -9.4C2.4 -10.8 5 -10 6 -7.6" fill="none" stroke="#E2D6B2" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-7.6 -14C-4 -12 -2 -14 -0.8 -12M-6.8 -8C-4 -6 -1 -7 1.4 -4" fill="none" stroke="#3C3F2E" strokeWidth={0.7} />
      <path d="M-9 -19C-4 -15 4 -8 7 -3L6.6 1C1 -4 -6 -11 -9.4 -15.6Z" fill="#8C866C" stroke="#24221A" strokeWidth={0.6} />
      <path d="M-7 -4C-2 -2 3 -2.4 7 -5L6.8 -1.4C3 0.6 -3 0.8 -6.8 -0.6Z" fill="#7A745C" stroke="#24221A" strokeWidth={0.6} />
      {ragged && <path d="M-6.8 1L-5.4 6L-3.4 2.4L-1.6 8L0.6 3L2.8 7L4 2.4L6 5L6.8 1Z" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.6} />}
      <Hung p={[-8.4, -20]} delay={0} a={9}><Bough p={[-8.4, -20]} a={[arms[0][0], 14]} b={[arms[0][1], 13]} w={3.6} /></Hung>
    </g>
  )
}

// Pernas a partir da cintura (0, 0), para baixo, com o que resta da mortalha.
function Legs({ thighs, shins }: { thighs: [number, number]; shins: [number, number] }) {
  return (
    <g>
      <Hung p={[3, 1]} delay={0.7} a={5}><Bough p={[3, 1]} a={[thighs[1], 14]} b={[shins[1], 14]} w={4} foot bare /></Hung>
      <Hung p={[-3, 1]} delay={0.1} a={6}><Bough p={[-3, 1]} a={[thighs[0], 14]} b={[shins[0], 15]} w={4.4} foot /></Hung>
      <path d="M-7 -3C-8 4 -7 9 -8.6 14L-5 10L-3.4 18L-0.6 11L2.6 15L4 10L7.6 12C6.4 7 7.6 3 7 -3Z" fill="#7A745C" stroke="#24221A" strokeWidth={0.6} />
    </g>
  )
}

/**
 * Morto levado na asa, com o dedo dela na origem: dobrado sobre o osso pela barriga (0), a cabeça de um lado e as pernas
 * do outro; pendurado de ponta-cabeça por um tornozelo (1); ou trespassado no peito, largado para trás (2). Quem chama o
 * leva até o ponto do dedo em cada quadro.
 */
export function Hooked({ pose, delay }: { pose: number; delay: number }) {
  return (
    <g transform="scale(0.8)">
      <Loop {...swing(pose === 1 ? 9 : 4)} delay={delay}>
        {pose === 0 && (
          <g>
            <g transform="translate(5 3) rotate(-14)"><Legs thighs={[84, 78]} shins={[104, 92]} /></g>
            <g transform="translate(-4 3) rotate(-166)"><DeadBust arms={[[-104, -88], [-80, -96]]} ragged={false} /></g>
            <path d="M-9 4C-7 -4 6 -5 10 3L7 8C4 2 -4 2 -6 9Z" fill="#8C866C" stroke="#24221A" strokeWidth={0.7} />
          </g>
        )}
        {pose === 1 && (
          <g>
            <Bough p={[2, 28]} a={[-96, 14]} b={[-84, 14]} w={4.2} foot />
            <Bough p={[-3, 28]} a={[-142, 13]} b={[128, 13]} w={4} foot bare />
            <g transform="translate(0 28) rotate(176)"><DeadBust arms={[[-112, -80], [-66, -98]]} ragged={false} /></g>
          </g>
        )}
        {pose === 2 && (
          <g>
            <g transform="translate(9 14) rotate(-20)"><Legs thighs={[102, 88]} shins={[112, 98]} /></g>
            <g transform="translate(9 14) rotate(-62)"><DeadBust arms={[[160, 154], [128, 150]]} ragged={false} /></g>
          </g>
        )}
        <path d="M-3 -1C-4 4 -2 8 -3.4 13M3 0C4 5 2.6 8 3.6 12" fill="none" stroke="#5E0E0C" strokeWidth={1.5} strokeLinecap="round" />
      </Loop>
    </g>
  )
}

/** O morto que ficou preso no talho da barriga, de cabeça para baixo, com os braços e a cabeça soltos. */
export const Dangling = () => (
  <Limber.Provider value>
    <g transform="rotate(180) scale(1.06)"><DeadBust arms={[[-104, -84], [-72, -98]]} ragged={false} /></g>
  </Limber.Provider>
)

/** Antes do talho: o rosto e a mão de quem está dentro, empurrando a pele da barriga; depois, o braço que a rompeu. */
export function Trapped({ torn: ripped }: { torn: boolean }) {
  if (useContext(Censored)) return null
  const hand = 'M-1 5C-4 3 -5 0 -4 -3M-3.6 -2C-6 -5 -6.6 -7 -6.4 -10M-1.8 -3C-3 -7 -3 -9 -2.6 -12M0.8 -3C1 -7 1.4 -9 1.6 -11.6M3 -2C4.4 -5 5.4 -7 6 -9M3.4 1C6 0 7.4 -1.4 8.6 -3.4'
  return (
    <g>
      <g transform="translate(441 240)">
        <Loop {...MOVES.press} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={hand} stroke="#14120C" strokeWidth={4.4} opacity={0.5} transform="translate(0.9 1.3)" />
          <path d={hand} stroke="#7E7A60" strokeWidth={3.6} />
          <path d={hand} stroke="#D6CFA8" strokeWidth={1.1} transform="translate(-0.8 -0.9)" opacity={0.75} />
        </Loop>
      </g>
      {!ripped && (
        <g transform="translate(415 240)">
          <Loop {...MOVES.press} delay={1.1}>
            <path d="M-6.4 0C-7 -6 -3 -8.6 0.4 -8.4C4.4 -8.2 7 -5 6.4 0C6 4 3.6 7 0 7C-3.6 7 -6 4 -6.4 0Z" fill="#7E7A60" stroke="#14120C" strokeWidth={1.2} strokeOpacity={0.5} />
            <path d="M-3.8 -2.6C-3 -4 -1.4 -4 -0.8 -2.6C-1.4 -1.6 -3 -1.4 -3.8 -2.6ZM1.4 -2.6C2.2 -4 3.8 -3.8 4.2 -2.4C3.6 -1.4 2 -1.4 1.4 -2.6ZM-1.8 2.2C-1 1 1.6 1 2.4 2.4C2.6 5 -1.6 5.4 -1.8 2.2Z" fill="#14120C" opacity={0.75} />
            <path d="M-5 -4C-3.6 -7 0 -7.4 2 -7M0.2 -2L-0.4 0.6" fill="none" stroke="#D6CFA8" strokeWidth={0.9} opacity={0.7} strokeLinecap="round" />
          </Loop>
        </g>
      )}
    </g>
  )
}

/** Braço que saiu pelo primeiro buraco da barriga e tateia o ar. */
export function Reaching() {
  const { n } = useContext(Wounded)
  if (useContext(Censored) || n < 4) return null
  return (
    <g className="lich-emerge" transform="translate(406 238)">
      <Loop {...swing(14)}><Bough p={[0, -3]} a={[78, 16]} b={[112, 15]} w={4} /></Loop>
    </g>
  )
}
