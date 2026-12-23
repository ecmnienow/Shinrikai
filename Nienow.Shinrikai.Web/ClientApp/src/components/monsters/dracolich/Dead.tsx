import { createContext, useContext, type ReactNode } from 'react'
import { add, capsule, Censored, polar, pt, taper, useDef, type Pt } from '../../battle/art'
import { CLOT } from './flesh'
import { Loop, MOVES, swing } from './Loop'
import { Wounded } from './wounded'

/*
 * Os mortos de Náströnd: os que Níðhöggr engoliu (Völuspá 39) e os que ele carrega nas asas (66). Meio digeridos, com a
 * mortalha grudada, desenhados em pé com a cintura na origem e a cabeça para cima (-y).
 */

// Membro de dois ossos a partir de p: ângulos e comprimentos do braço e do antebraço (ou da coxa e da canela), cada um
// afinando até a junta, com a luz de um lado e a sombra do outro; em bare, o segundo está aberto até o osso.
export function Bough({ p, a, b, w, bare, foot }: { p: Pt; a: [number, number]; b: [number, number]; w: number; bare?: boolean; foot?: boolean }) {
  const def = useDef()
  const elbow = add(p, polar(a[1], a[0]))
  const wrist = add(elbow, polar(b[1], b[0]))
  const palm = add(wrist, polar(w * 0.45, b[0]))
  const limb = (dx: number, dy: number, k: number) => {
    const [q, r, s] = [p, elbow, wrist].map((c): Pt => add(c, [dx, dy]))
    return taper(q, r, w * 0.62 * k, w * 0.42 * k) + taper(r, s, w * 0.5 * k, w * 0.28 * k)
  }
  const digits = (foot ? [-60, -40, -20] : [-38, -14, 10, 34]).map((deg) => {
    const base = add(palm, polar(w * 0.3, b[0] + deg * 1.6))
    const knuckle = add(base, polar(foot ? 1.6 : 2.5, b[0] + deg * 0.6))
    return `M${pt(base)}L${pt(knuckle)}L${pt(add(knuckle, polar(foot ? 1.6 : 2.6, b[0] + deg * 0.9 + 14)))}`
  }).join('')
  const skin = limb(0, 0, 1) + capsule(wrist, palm, w * 0.34, w * 0.38)
  const along = (u: number) => add(elbow, polar(b[1] * u, b[0]))
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={digits} fill="none" stroke="#14130D" strokeWidth={1.7} />
      {/* O contorno por baixo dos dois ossos, para a junta não virar bolinha. */}
      <path d={skin} fill="none" stroke="#14130D" strokeWidth={1.3} />
      <path d={skin} fill={def.url('lich-corpse')} />
      <path d={digits} fill="none" stroke="#8E9070" strokeWidth={0.95} />
      <path d={limb(w * 0.26, w * 0.12, 0.42)} fill="#15160E" opacity={0.32} />
      <path d={limb(-w * 0.26, -w * 0.1, 0.26)} fill="#E2E2BE" opacity={0.42} />
      {bare && (
        <>
          <path d={taper(along(0.06), along(0.9), w * 0.42, w * 0.22)} fill="#3A0C0A" stroke="#7E2A1E" strokeWidth={0.4} />
          <path d={taper(along(0.02), along(0.96), w * 0.24, w * 0.15)} fill="#D9CCA6" />
          <path d={taper(add(along(0.04), [w * 0.1, 0]), add(along(0.94), [w * 0.07, 0]), w * 0.1, w * 0.07)} fill="#7E6E50" opacity={0.7} />
        </>
      )}
      <path d={`M${pt(add(elbow, polar(w * 0.34, a[0] + 90)))}Q${pt(add(elbow, polar(w * 0.3, a[0])))} ${pt(add(elbow, polar(w * 0.34, a[0] - 90)))}`} fill="none" stroke="#23241A" strokeWidth={0.5} opacity={0.7} />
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

/** Cabeça de morto: a pele colada no crânio, o couro cabeludo arrancado de um lado e a boca aberta. */
export function DeadSkull() {
  const def = useDef()
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M-4.8 -36C-6.4 -40 -7.2 -44 -5.6 -49M-3.6 -39C-4.8 -44 -3.2 -47 -4.2 -52M-1.4 -41C-2.2 -45 -0.4 -48 -1.6 -53" fill="none" stroke="#1E1A12" strokeWidth={0.5} opacity={0.75} />
      {/* Queixo caído, com o fundo da boca. */}
      <path d="M-3.2 -29.8C-3.2 -26.6 -2.6 -24.4 -0.6 -23.7C1.4 -23.2 3 -24.2 3.8 -26C4.2 -27.2 4.3 -28.4 4.2 -29.8Z" fill={def.url('lich-skull')} stroke="#14130D" strokeWidth={0.6} />
      <path d="M-2.4 -29.4H3.4C3.4 -27.4 2.8 -26 0.9 -25.6C-1 -25.6 -2.2 -26.8 -2.4 -29.4Z" fill="#140504" />
      <path d="M-5.2 -33.6C-6 -39 -2.8 -42 0.7 -42C4.6 -42 6.6 -39 6 -34.8C5.9 -33 5.3 -32 4.7 -31.2C4.8 -30 4.3 -29.2 3.5 -28.7L-2.5 -28.5C-3.5 -29 -4 -29.9 -4 -30.9C-4.8 -31.7 -5.1 -32.6 -5.2 -33.6Z" fill={def.url('lich-skull')} stroke="#14130D" strokeWidth={0.65} />
      <path d="M-1.6 -41.6C0 -40.6 0.4 -39 2 -38.8C3.8 -38.4 4.6 -37 6.1 -36.2C6.3 -39.6 4.2 -42 0.7 -42C-0.2 -42 -1 -41.9 -1.6 -41.6Z" fill="#DCD2B0" stroke="#6E4A38" strokeWidth={0.35} strokeOpacity={0.7} />
      {/* Têmpora e face fundas, a sobrancelha e a maçã do rosto na luz. */}
      <ellipse cx={5} cy={-34.4} rx={1.7} ry={2.8} fill="#1C1D13" opacity={0.4} />
      <ellipse cx={-3.6} cy={-31} rx={1.2} ry={1.8} fill="#1C1D13" opacity={0.35} />
      <path d="M-3.9 -35.6C-3.8 -37 -0.6 -37 -0.4 -35.2C-0.4 -33.4 -1.4 -32.9 -2.4 -33C-3.4 -33.2 -3.9 -34.2 -3.9 -35.6ZM1.1 -35.2C1.4 -36.9 4.2 -36.8 4.3 -35.2C4.3 -33.8 3.6 -32.8 2.6 -32.9C1.6 -33 1.1 -33.8 1.1 -35.2Z" fill="#080402" />
      <path d="M-4.4 -36.4C-3.4 -37.8 -1.2 -37.7 -0.2 -36.3M1 -36.4C2 -37.8 4 -37.7 4.8 -36.2" fill="none" stroke="#D9D6B2" strokeWidth={0.6} opacity={0.75} />
      <path d="M-4 -32.2C-3 -31.4 -1.8 -31.6 -1.2 -32M2 -32C3 -31.5 4.2 -31.8 4.8 -32.6" fill="none" stroke="#D9D6B2" strokeWidth={0.5} opacity={0.6} />
      <path d="M0.3 -33.2L1.1 -31.2L0.3 -31.4L-0.5 -31.2Z" fill="#080402" />
      <path d="M-2 -28.7v0.9M-1 -28.7v1.2M0.1 -28.7v1.3M1.2 -28.7v1.2M2.2 -28.7v1.1M3 -28.7v0.8M-1.4 -25.9v-0.8M-0.4 -25.6v-1M0.7 -25.6v-1M1.7 -25.8v-0.9" stroke="#DCD0AA" strokeWidth={0.6} strokeLinecap="butt" />
    </g>
  )
}

const BUST = 'M-6.6 3C-7.6 -5 -7 -10 -9.6 -17C-10.2 -21.6 -6 -23.8 -2.6 -24.6L2.6 -24.6C6 -23.8 10.2 -21.6 9.6 -17C7 -10 7.6 -5 6.6 3Z'
const OPEN_RIBS = 'M-0.4 -18.8C3 -20.4 6.2 -19.4 7.6 -17M-0.9 -15.8C2.6 -17.4 6.2 -16.4 7.4 -13.8M-0.7 -12.6C2.6 -14.2 5.8 -13.2 6.6 -10.6M-0.1 -9.4C2.4 -10.8 4.8 -10 5.6 -7.8M1 -6.4C2.6 -7.2 3.8 -6.8 4.4 -5.6'
/** Da cintura para cima: o peito dissolvido de um lado, com as costelas, a mortalha em faixas e os braços soltos. */
export function DeadBust({ arms, ragged = true }: { arms: [[number, number], [number, number]]; ragged?: boolean }) {
  const def = useDef()
  return (
    <g>
      <Hung p={[8.4, -20]} delay={0.5} a={7}><Bough p={[8.4, -20]} a={[arms[1][0], 14]} b={[arms[1][1], 13]} w={3.4} bare /></Hung>
      <Hung p={[0, -24]} delay={0.2} a={5}><DeadSkull /></Hung>
      <path d={BUST} fill={def.url('lich-corpse')} stroke="#14130D" strokeWidth={0.7} />
      <path d="M9.4 -18C8 -11 7.4 -5 6.6 3L2.6 3C4 -4 5 -12 6.6 -21.6C8.6 -21 9.8 -20 9.4 -18Z" fill="#15160E" opacity={0.34} />
      {/* Peito aberto de um lado: o vão, as costelas roliças e a borda da pele. */}
      <path d="M-0.6 -21C4 -22.4 8.6 -20 8.2 -15.6C7.2 -9.6 6 -5.4 1.4 -4C-1.4 -9 -1.8 -15.6 -0.6 -21Z" fill="#120404" stroke="#7A2A1E" strokeWidth={0.7} />
      <path d={OPEN_RIBS} fill="none" stroke="#6E6246" strokeWidth={1.5} strokeLinecap="round" />
      <path d={OPEN_RIBS} fill="none" stroke="#E2D6B2" strokeWidth={0.8} strokeLinecap="round" transform="translate(-0.1 -0.3)" />
      <path d="M-8.4 -20C-5.6 -21.4 -3 -21 -1 -19.6M-1 -23.6V-20" fill="none" stroke="#D9D8B6" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
      <path d="M-8 -16.6C-5.4 -15.4 -3.4 -15.6 -1.6 -16.4M-7.4 -13C-5 -11.8 -3 -12 -1 -12.8M-6.8 -9.4C-4.6 -8.4 -2.4 -8.6 -0.4 -9.2" fill="none" stroke="#2E3022" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
      <path d="M-9.2 -19C-4 -15 4 -8 7 -3L6.6 1C1 -4 -6 -11 -9.4 -15.6Z" fill={def.url('lich-linen')} stroke="#1C1A13" strokeWidth={0.5} />
      <path d="M-7 -4C-2 -2 3 -2.4 7 -5L6.8 -1.4C3 0.6 -3 0.8 -6.8 -0.6Z" fill={def.url('lich-linen')} stroke="#1C1A13" strokeWidth={0.5} />
      <path d="M-7.6 -16.4C-3 -12.6 3 -6.6 6.4 -1.8M-5.6 -2.6C-1.6 -1.2 2.6 -1.4 6 -3" fill="none" stroke="#2A271C" strokeWidth={0.45} opacity={0.8} />
      <path d="M-8.4 -18C-4.4 -14.8 0.6 -10.6 4 -6.6" fill="none" stroke="#CFC8A8" strokeWidth={0.4} opacity={0.6} />
      {ragged && <path d="M-6.8 1L-5.4 6L-3.4 2.4L-1.6 8L0.6 3L2.8 7L4 2.4L6 5L6.8 1Z" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.6} />}
      <Hung p={[-8.4, -20]} delay={0} a={9}><Bough p={[-8.4, -20]} a={[arms[0][0], 14]} b={[arms[0][1], 13]} w={3.6} /></Hung>
    </g>
  )
}

// Pernas a partir da cintura (0, 0), para baixo, com o que resta da mortalha.
function Legs({ thighs, shins }: { thighs: [number, number]; shins: [number, number] }) {
  const def = useDef()
  return (
    <g>
      <Hung p={[3, 1]} delay={0.7} a={5}><Bough p={[3, 1]} a={[thighs[1], 14]} b={[shins[1], 14]} w={4} foot bare /></Hung>
      <Hung p={[-3, 1]} delay={0.1} a={6}><Bough p={[-3, 1]} a={[thighs[0], 14]} b={[shins[0], 15]} w={4.4} foot /></Hung>
      <path d="M-7 -3C-8 4 -7 9 -8.6 14L-5 10L-3.4 18L-0.6 11L2.6 15L4 10L7.6 12C6.4 7 7.6 3 7 -3Z" fill={def.url('lich-linen')} stroke="#1C1A13" strokeWidth={0.5} />
    </g>
  )
}

/**
 * Morto levado na asa, com o dedo dela na origem: dobrado sobre o osso pela barriga (0), a cabeça de um lado e as pernas
 * do outro; pendurado de ponta-cabeça por um tornozelo (1); ou trespassado no peito, largado para trás (2). Quem chama o
 * leva até o ponto do dedo em cada quadro.
 */
export function Hooked({ pose, delay }: { pose: number; delay: number }) {
  const def = useDef()
  return (
    <g transform="scale(0.8)">
      <Loop {...swing(pose === 1 ? 9 : 4)} delay={delay}>
        {pose === 0 && (
          <g>
            <g transform="translate(5 3) rotate(-14)"><Legs thighs={[84, 78]} shins={[104, 92]} /></g>
            <g transform="translate(-4 3) rotate(-166)"><DeadBust arms={[[-104, -88], [-80, -96]]} ragged={false} /></g>
            <path d="M-9 4C-7 -4 6 -5 10 3L7 8C4 2 -4 2 -6 9Z" fill={def.url('lich-linen')} stroke="#1C1A13" strokeWidth={0.5} />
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
        <path d="M-3 -1C-4 4 -2 8 -3.4 13M3 0C4 5 2.6 8 3.6 12" fill="none" stroke="#4A0B0A" strokeWidth={1} strokeLinecap="round" opacity={0.85} />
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
