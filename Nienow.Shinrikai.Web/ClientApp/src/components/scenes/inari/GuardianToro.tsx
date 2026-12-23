import { DAWN } from './layout'
import { Fissure, Flame, Glow, Smoke } from './ShrineKit'
import { MOONLIT, RISING, STONE } from './ShrineShapes'

// Tōrō de pedra (kasuga-dōrō): base, haste com anel, mesa, caixa do fogo, telhado de pontas enroladas e a joia. O luar
// pega o lado direito de cada peça.
const PARTS = [
  'M-9 0L-7.6 -4H7.6L9 0Z',
  'M-6.6 -4L-5 -6.6H5L6.6 -4Z',
  'M-2.8 -6.6C-2.2 -10 -2.2 -20 -2.8 -24.4H2.8C2.2 -20 2.2 -10 2.8 -6.6Z',
  'M-3.4 -14H3.4V-17H-3.4Z',
  'M-3 -24.4H3L7.4 -28.4H-7.4ZM-7.4 -28.4H7.4V-30H-7.4Z',
  'M-5.6 -30H5.6L5 -40H-5Z',
  'M-11.4 -39C-10.6 -40.6 -9 -40.4 -7.6 -41.2C-4.6 -43 -3 -45.4 -2 -48H2C3 -45.4 4.6 -43 7.6 -41.2C9 -40.4 10.6 -40.6 11.4 -39C9 -38.2 6 -38.6 4.4 -39H-4.4C-6 -38.6 -9 -38.2 -11.4 -39Z',
  'M-2.2 -48H2.2L1.6 -49.4H-1.6ZM0 -54.4C1.8 -52.8 2.6 -51.6 2.3 -50.4C1.8 -49.2 -1.8 -49.2 -2.3 -50.4C-2.6 -51.6 -1.8 -52.8 0 -54.4Z',
].join('')
const LIT = 'M9 0L7.6 -4H4.8L5.6 0ZM6.6 -4L5 -6.6H2.6L3.6 -4ZM2.8 -6.6C2.2 -10 2.2 -20 2.8 -24.4H1.2C0.8 -20 0.8 -10 1.2 -6.6ZM3.4 -14H1.8V-17H3.4ZM7.4 -28.4H3.4V-30H7.4ZM5.6 -30L5 -40H3.6L4 -30ZM11.4 -39C10.6 -40.6 9 -40.4 7.6 -41.2C4.6 -43 3 -45.4 2 -48H0.6C1.4 -44.6 4 -41 11.4 -39ZM0 -54.4C1.8 -52.8 2.6 -51.6 2.3 -50.4L1 -50C1.2 -51.6 0.9 -53 0 -54.4Z'
const SEAMS = 'M-8.4 -1.6H8.4M-7.4 -28.4H7.4M-5.6 -30H5.6M-3 -8.4H3M-4 -41.6C-1.6 -42.6 1.6 -42.6 4 -41.6'

/** A lanterna de pedra ao lado do portal, com o halo dela no chão; na última faixa o fogo se apaga. */
export const Toro = ({ s }: { s: number }) => {
  const lit = s < 3
  return (
    <g transform="translate(540 296) scale(.9)">
      <path d="M-20 2.6C-10 -1 8 -1 11 1.6C4 4.4 -12 5 -20 2.6Z" fill="#070A16" opacity={0.6} />
      {lit && <ellipse cy={3} rx={30} ry={6} fill="#F0943E" opacity={0.16} />}
      <path d={PARTS} fill="#434B68" />
      <path d="M-9 0L-7.6 -4H-3L-4 0ZM-2.8 -6.6C-2.2 -10 -2.2 -20 -2.8 -24.4H-1C-0.6 -20 -0.6 -10 -1 -6.6ZM-11.4 -39C-10.6 -40.6 -9 -40.4 -7.6 -41.2C-4.6 -43 -3 -45.4 -2 -48H-0.8C-1.4 -44 -5 -40.6 -11.4 -39ZM-7.4 -28.4H-3V-30H-7.4Z" fill={STONE.deep} opacity={0.6} />
      <path className="inari-dawn" d={LIT} fill={MOONLIT} opacity={0.46 * (1 - DAWN[s])} />
      <path className="inari-dawn" d={LIT} transform="scale(-1 1)" fill={RISING} opacity={0.75 * DAWN[s]} />
      <path d="M-4.4 -39.6H4.4L4.8 -37.6H-4.8Z" fill={STONE.deep} opacity={0.7} />
      <path d={SEAMS} stroke={STONE.deep} strokeWidth={0.6} fill="none" />
      <path d="M-3.2 -31.6H3.2V-37.4H-3.2Z" fill={lit ? '#FFC26A' : '#0E1224'} />
      {lit && <><Glow at={[0, -34.4]} r={34} /><Flame at={[0, -31.8]} k={0.9} /></>}
      <path d="M-3.2 -34.6H3.2M0 -31.6V-37.4M-3.2 -31.6H3.2V-37.4H-3.2Z" stroke="#1A1D30" strokeWidth={0.8} fill="none" />
      {s === 3 && <Smoke at={[0, -37]} />}
      <path d="M-8.8 -0.4C-7.6 -2.6 -6 -1.4 -4.8 -2.4C-3.4 -3 -2.4 -1 -0.6 -1.4C0.6 -1.6 1.2 -0.6 1.8 0ZM-9 -39.8C-7.6 -41.6 -6 -41 -5 -42.4C-3.8 -43.4 -3 -41.6 -1.6 -42L-3 -40.4C-5 -39.8 -7 -39.4 -9 -39.8Z" fill={STONE.moss} />
      <path d="M-7.6 -2C-6.4 -2.6 -5.4 -2 -4.4 -2.6M-7 -41.2C-6 -41.4 -5.4 -42 -4.6 -42.8" fill="none" stroke={STONE.mossLit} strokeWidth={0.6} />
      {s >= 2 && <Fissure w={0.6} d="M2.4 -23L0.8 -21L1.4 -18.6L-0.6 -16.4L0.2 -13.6L-1.4 -11.4M10 -39.4L7.6 -40L6.4 -38.8L4.4 -40.8" />}
    </g>
  )
}
