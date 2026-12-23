import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { StillFlame } from './Flames'
import { LEAF_TINTS, MAPLE, MAPLE_VEINS, OAK, OAK_VEINS } from './leaves'
import { GOLD, VERMILION } from './silk'

/*
 * O que a moça largou na estrada ao virar raposa: a lanterna tombada, que ainda arde até a luta esfriar, o par de geta (um em
 * pé, outro virado) e as folhas em que o feitiço se desfez.
 */
const LEAVES = Array.from({ length: 13 }, (_, k): { at: Pt; turn: number; size: number; oak: boolean } => ({
  at: [272 + 300 * noise(9301 + k * 3), 304 + 16 * noise(9341 + k * 3)],
  turn: 360 * noise(9381 + k),
  size: 0.42 + 0.3 * noise(9421 + k),
  oak: k % 3 === 0,
}))

const Leaves = () => (
  <>
    {LEAVES.map(({ at, turn, size, oak }, k) => (
      <g key={k} transform={`translate(${pt(at)}) scale(1 .5) rotate(${num(turn)}) scale(${num(size)})`}>
        <path d={oak ? OAK : MAPLE} fill="#0C0A10" opacity={0.4} transform="translate(-1 2)" />
        <path d={oak ? OAK : MAPLE} fill={LEAF_TINTS[k % LEAF_TINTS.length]} stroke="#4A1A0E" strokeWidth={0.4} opacity={0.85} />
        <path d={oak ? OAK_VEINS : MAPLE_VEINS} fill="none" stroke="#FFD9A0" strokeWidth={0.4} opacity={0.5} />
      </g>
    ))}
  </>
)

// Lanterna deitada: o papel rasgou do lado de cima e queima pela borda; a vara partiu no nó.
const PAPER = 'M-13 -7C-8 -12.6 8 -12.6 13 -7V7C8 12 -8 12 -13 7Z'
const TEAR = 'M-6 -11L-3.4 -6.4L-5 -3L-0.6 -4.8L1.8 -0.8L3.4 -5.2L6.6 -4L6 -11.2C2 -12.4 -3 -12.2 -6 -11Z'
const HOOPS = 'M-9.6 -9.6Q-11.6 0 -9.6 9.2M-6 -11Q-8 0 -6 10.8M-2 -11.6Q-3.8 0 -2 11.2M2 -11.6Q0.4 0 2 11.2M6 -11Q4.6 0 6 10.8M9.6 -9.6Q8.6 0 9.6 9.2'
const EMBERS = 'M-6 -11L-3.4 -6.4L-5 -3L-0.6 -4.8L1.8 -0.8L3.4 -5.2L6.6 -4L6 -11.2'

function FallenLantern({ s }: { s: number }) {
  const def = useDef()
  const lit = s < 2
  return (
    <g>
      <path d={blob([0, 9], 26, 3.4, 9461, 0.3)} fill="#0C0A10" opacity={0.45} />
      {lit && <ellipse cy="4" rx="40" ry="15" fill={def.url('kitsune-flame-glow')} opacity={s === 0 ? 0.9 : 0.5} />}
      <path d="M15 -1L31 -7L30.4 -9L14.6 -3ZM34 -3.4L52 3.6L51.4 5.4L33 -1.4Z" fill="#8A6A42" stroke="#3A2616" strokeWidth={0.4} />
      <path d="M31 -7L32.4 -8.8L30.8 -8.4L32 -10L30.4 -9M34 -3.4L32.2 -3.8L33.8 -2.4L31.8 -2L33 -1.4" fill="none" stroke="#D8BE8C" strokeWidth={0.4} />
      <path d={PAPER} fill={lit ? '#A9D2F2' : '#6A7690'} stroke="#3E5478" strokeWidth={0.5} />
      <path d={TEAR} fill="#141826" />
      <path d={HOOPS} fill="none" stroke="#3E5478" strokeWidth={0.6} opacity={0.8} />
      <path d={EMBERS} fill="none" stroke={lit ? '#8FD0FF' : '#2A2230'} strokeWidth={0.9} strokeLinejoin="round" />
      <path d="M-13 -7H-16.4V7H-13ZM13 -7H16.4V7H13Z" fill="#1E1614" stroke={GOLD} strokeWidth={0.35} />
      <path d="M-16.4 1C-20 2 -22 4.6 -21 7.4M-21 7.4L-24.6 11M-21 7.4L-22.4 12M-21 7.4L-19.8 11.6" fill="none" stroke={VERMILION} strokeWidth={0.8} strokeLinecap="round" />
      <text transform="translate(2.4 6) rotate(90)" x="-8" fontSize="6.4" fill={VERMILION} fontFamily="serif" opacity={lit ? 0.9 : 0.6}>荷</text>
      {lit && <g transform={`translate(1 -8) scale(${s === 0 ? 0.42 : 0.26})`}><g className="kitsune-flame-low"><StillFlame /></g></g>}
      {s === 2 && <path className="kitsune-smoke-thin" d="M1 -5C-3 -9 4 -13 0.6 -18C-2 -22.4 4 -25 2 -31" fill="none" stroke="#A8B8D4" strokeWidth={1} strokeLinecap="round" />}
    </g>
  )
}

const DECK = 'M-15 -1.6C-15 -2.6 -14 -3 -12.8 -3H12.8C14.2 -3 15 -2.6 15 -1.6V0.6H-15Z'
const THONG = 'M-8 -3C-5 -7.6 1 -8 6 -3.4M-8 -3C-6 -5.6 -1 -5.8 5 -3.2'

function FallenGeta() {
  const def = useDef()
  return (
    <>
      <g transform="translate(452 311) rotate(-7) scale(.86)">
        <path d="M-17 4.6H15L18 6H-13Z" fill="#0C0A10" opacity={0.45} />
        <path d="M-9.4 0.4H-4.4V4.4H-9.4ZM5 0.4H10V4.4H5Z" fill="#5E4028" stroke="#3A2616" strokeWidth={0.3} />
        <path d={DECK} fill={def.url('nogi-paulownia')} stroke="#3A2616" strokeWidth={0.4} />
        <path d="M-13 -1.8C-4 -2.2 6 -1.4 13 -1.8M-10 -0.4C-2 -0.8 6 0 12 -0.4" fill="none" stroke="#4A3220" strokeWidth={0.3} opacity={0.7} />
        <path d={THONG} fill="none" stroke="#7A2214" strokeWidth={1.8} strokeLinecap="round" />
        <path d={THONG} fill="none" stroke="#E8684C" strokeWidth={0.8} strokeLinecap="round" />
      </g>
      {/* O outro caiu virado, com os dentes para cima e a tira arrebentada. */}
      <g transform="translate(420 317) rotate(11) scale(.9)">
        <path d="M-16 2.6H16L13 4.4H-17Z" fill="#0C0A10" opacity={0.45} />
        <path d="M-9.4 -4.8H-4.4V-0.6H-9.4ZM5 -4.8H10V-0.6H5Z" fill="#7A5636" stroke="#3A2616" strokeWidth={0.3} />
        <path d="M-9.4 -4.8H-4.4M5 -4.8H10" stroke="#C8A878" strokeWidth={0.5} />
        <path d="M-15 -0.8H15V1.4C15 2.4 14.2 2.8 12.8 2.8H-12.8C-14 2.8 -15 2.4 -15 1.4Z" fill={def.url('nogi-paulownia')} stroke="#3A2616" strokeWidth={0.4} />
        <path d="M-15 1C-19 0.4 -21 2.4 -24 1.6M-14 2.6C-17 4.4 -19 3.6 -21.6 5" fill="none" stroke="#C8402A" strokeWidth={1.3} strokeLinecap="round" />
      </g>
    </>
  )
}

/** Tudo o que ficou no chão, por baixo da raposa; derrotada, a lanterna já se apagou. */
export function Dropped({ s }: { s: number }) {
  return (
    <g>
      <Leaves />
      <g opacity={0.82}><FallenGeta /></g>
      <g transform="translate(566 314) rotate(6) scale(.72)"><FallenLantern s={s} /></g>
    </g>
  )
}
