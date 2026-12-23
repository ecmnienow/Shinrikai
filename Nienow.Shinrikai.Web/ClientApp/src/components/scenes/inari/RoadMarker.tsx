import { DAWN } from './layout'
import { Fissure, Flame, FoxFire, Glow, type Near, Smoke } from './ShrineKit'
import { bush, MOONLIT, RISING, STONE } from './ShrineShapes'

/*
 * Michishirube, o marco de pedra que manda para Inari, com o jizō de beira de estrada e o montinho de pedras que os
 * viajantes deixam ao pé dele. O marco racha e perde o topo conforme ela enfraquece.
 */

const FACE = 'M-7 0L-7.3 -14L-6.8 -26L-7.2 -37.6L-5.4 -40.4L-1.6 -42.6L1.4 -42.2L5.6 -38.8L5.4 -26L5.9 -12L5.6 0Z'
const SIDE = 'M5.6 0L5.9 -12L5.4 -26L5.6 -38.8L8.2 -40.2L8.6 -26L8.2 -14L8.8 -1Z'
const CROWN = 'M-7.2 -37.6L-5.4 -40.4L-1.6 -42.6L1.4 -42.2L5.6 -38.8L8.2 -40.2L4 -44L0 -44.6L-4 -42.6Z'
// Sem o canto de cima, na última faixa, com a cicatriz clara da quebra.
const BROKEN = {
  face: 'M-7 0L-7.3 -14L-6.8 -26L-6.9 -32.8L-4.4 -34.4L-3.4 -37.6L-1 -40.4L1.4 -42.2L5.6 -38.8L5.4 -26L5.9 -12L5.6 0Z',
  crown: 'M1.4 -42.2L5.6 -38.8L8.2 -40.2L4 -44L2.6 -44.2Z',
}
const SCAR = 'M1.4 -42.2L-1 -40.4L-3.4 -37.6L-4.4 -34.4L-6.9 -32.8L-6.2 -31.4L-3.2 -33.4L-2 -36.6L0.6 -39.2L2.8 -41Z'
const CHIPS = 'M-7.3 -14L-5.9 -15.2L-6.6 -18.6L-7 -19ZM5.9 -12L4.6 -10.6L5.2 -7.8L5.7 -7ZM-7 -26.4L-6 -27.4L-6.4 -30L-7 -30Z'
const WORDS = [['稲', -29], ['荷', -19], ['道', -9]] as const

const Marker = ({ s }: { s: number }) => (
  <g>
    <path d="M-34 4.4C-20 0.4 0 -1 10 1C6 5 -16 7.4 -34 4.4Z" fill="#070A16" opacity={0.55} />
    <path d={s < 3 ? FACE : BROKEN.face} fill="#59627A" />
    <path d="M-7 0L-7.3 -14L-6.8 -26L-6.9 -32.8L-4.4 -34.4L-4.2 -26L-3.8 -12L-4.4 0Z" fill={STONE.dark} opacity={0.6} />
    <path d={SIDE} fill="#8C97B4" />
    <path d={s < 3 ? CROWN : BROKEN.crown} fill="#A8B4D2" />
    {s >= 3 && <path d={SCAR} fill="#B7C0D6" />}
    <path d={CHIPS} fill="#8E98B2" />
    <path d={bush([-2.6, -36], 3.4, 2.2, 5).dark + bush([4, -5], 1.6, 3, 15).dark} fill="#8D9C7E" opacity={0.34} />
    <path d={bush([3.4, -24], 1.3, 2.2, 25).dark} fill="#B49B62" opacity={0.3} />
    <g fontSize="8.4" textAnchor="middle" fontFamily="serif" fontWeight="600">
      {WORDS.map(([c, y]) => (
        <g key={c}>
          <text x={-0.4} y={y + 0.45} fill="#AAB6D4" opacity={0.7}>{c}</text>
          <text x={-0.9} y={y} fill="#151A2C">{c}</text>
        </g>
      ))}
    </g>
    <path className="inari-dawn" d={BROKEN.face + SIDE} fill="#D9A58C" opacity={DAWN[s] * 0.24} />
    <path className="inari-dawn" d="M5.6 -38.8L8.2 -40.2L8.6 -26L8.2 -14L8.8 -1L7.8 -1L7.4 -14L7.8 -26L7.4 -39Z" fill={MOONLIT} opacity={0.7 * (1 - DAWN[s])} />
    <path className="inari-dawn" d="M-7 0L-7.3 -14L-6.8 -26L-6.9 -32.8L-4.4 -34.4L-3 -26L-2.6 -12L-3 0Z" fill={RISING} opacity={0.6 * DAWN[s]} />
    <path d="M-8.4 1C-8.6 -3 -7.6 -7 -6.8 -8.4C-6 -6.6 -5.4 -7.4 -4.8 -5C-3.8 -5.6 -3 -2.6 -1.4 -2.8C0.4 -3 1.6 -1 3.4 -1.6C5 -2.2 7.4 -1.4 9.4 1Z" fill={STONE.moss} />
    <path d="M-7.6 -3.6C-7 -5.4 -6.6 -5.8 -6 -5.2M-4.2 -3.2C-3.4 -3 -2.8 -1.8 -1.8 -1.8M2.6 -1C4 -1.4 5.4 -1.4 6.6 -0.8" fill="none" stroke={STONE.mossLit} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
    {s >= 1 && <Fissure w={0.5} d="M5.4 -27L3.6 -25.6L4 -23.4L2.4 -22M5.5 -15L4 -14.2L4.4 -12" />}
    {s >= 2 && <Fissure w={0.6} d="M-7 -25.4L-5.4 -24.2L-5.8 -21L-3.8 -18.6L-0.6 -17.8L0.8 -15.4L3.4 -15.8M-3.8 -18.6L-5 -15.6L-4.2 -13M8.4 -20L6.6 -18.4L5.6 -19.2" />}
  </g>
)

// O topo partido, tombado no capim com a face clara da quebra para cima.
const FallenTop = () => (
  <g transform="translate(92 306)">
    <path d="M-10 1.8C-4 0 6 0.4 8 1.8C2 4 -6 4 -10 1.8Z" fill="#070A16" opacity={0.6} />
    <g className="inari-fallen">
      <path d="M-7 1.6L-7.6 -2.4L-3.4 -5.4L2 -4.6L6.6 -1.4L5.6 2.2L-1 2.8Z" fill="#59627A" />
      <path d="M-7.6 -2.4L-3.4 -5.4L2 -4.6L6.6 -1.4L1 -1.8L-3.4 -0.8Z" fill="#B7C0D6" />
      <path d="M-1 2.8L-3.4 -0.8L1 -1.8" fill="none" stroke={STONE.deep} strokeWidth={0.4} />
    </g>
  </g>
)

// Jizō: cabeça lisa, olhos fechados, as mãos postas; gorro e babador vermelhos de quem perdeu um filho.
const Jizo = ({ s }: { s: number }) => (
  <g transform="translate(131 301)">
    <path d="M-20 2.2C-12 -0.4 4 -0.6 8.4 1.2C4 4 -12 4.4 -20 2.2Z" fill="#070A16" opacity={0.55} />
    <path d="M-7 1.4L-6 -2.6H6L7 1.4Z" fill="#3D4560" />
    <path d="M-6 -2.6H6L6.6 -1.4H-6.6Z" fill="#7C88AC" />
    <path d="M-5 -2.6C-5.8 -7 -5.4 -12 -3 -14.6H3C5.4 -12 5.8 -7 5 -2.6Z" fill="#525C79" />
    <path d="M3 -14.6C5.4 -12 5.8 -7 5 -2.6H3C3.6 -7 3.4 -11 1.6 -14.6Z" fill="#8895B7" />
    <path d="M-3 -3C-3.6 -5.6 -3.4 -8 -2.4 -9.6M0.4 -3C0.6 -5 0.4 -7 0 -8.4M3 -3.4C3.2 -5 3 -7 2.4 -8.8" fill="none" stroke={STONE.deep} strokeWidth={0.5} />
    <path d="M-3.8 -18.4A3.8 4.4 0 0 0 3.8 -18.4C3.8 -21.4 2 -23.2 0 -23.2S-3.8 -21.4 -3.8 -18.4Z" fill="#656F8E" />
    <path d="M1.6 -22.6C3 -21.8 3.8 -20.4 3.8 -18.4C3.8 -16.4 2.6 -14.8 1 -14.2C2.4 -16.4 2.6 -20 1.6 -22.6Z" fill="#9AA6C6" />
    <path d="M-2.4 -18.2q0.9 0.7 1.7 0M0.7 -18.2q0.9 0.7 1.7 0M-0.8 -15.8q0.8 0.5 1.6 0" fill="none" stroke={STONE.deep} strokeWidth={0.45} strokeLinecap="round" />
    <path d="M-4.2 -19.6C-4.2 -23.4 -2.2 -25 0 -25S4.2 -23.4 4.2 -19.6C1.6 -20.6 -1.6 -20.6 -4.2 -19.6Z" fill="#96252A" />
    <path d="M-4.5 -19.2C-1.6 -20.4 1.6 -20.4 4.5 -19.2L4.4 -20.6C1.6 -21.8 -1.6 -21.8 -4.4 -20.6ZM2 -24.4C3.4 -23.6 4 -22.4 4.1 -20.8L3.1 -21.2C3 -22.6 2.8 -23.6 2 -24.4Z" fill="#C7503F" />
    <path d="M-3.6 -14.4C-1.4 -13.2 1.4 -13.2 3.6 -14.4C5 -12.4 5.2 -10 4.6 -8.4C1.6 -7.2 -2 -7.2 -4.6 -8.4C-5.2 -10 -5 -12.4 -3.6 -14.4Z" fill="#96252A" />
    <path d="M-1.8 -13.4L-2.4 -7.6M1.2 -13.2L1.8 -7.6" stroke="#5E1420" strokeWidth={0.6} />
    <path d="M3.6 -14.4C5 -12.4 5.2 -10 4.6 -8.4L3 -7.8C3.4 -10 3.2 -12 2.4 -13.8Z" fill="#C7503F" />
    <path className="inari-dawn" d="M-7 1.4L-6 -2.6H-5C-5.8 -7 -5.4 -12 -3 -14.6C-4.4 -17 -4.6 -18.6 -4 -19.8Q0 -20.8 4 -19.8C4.6 -18.6 4.4 -17 3 -14.6C5.4 -12 5.8 -7 5 -2.6H6L7 1.4Z" fill="#E0A88C" opacity={DAWN[s] * 0.3} />
    <path className="inari-dawn" d="M-5 -2.6C-5.8 -7 -5.4 -12 -3 -14.6C-4 -11 -4.2 -7 -3.6 -2.6ZM-3.8 -18.4C-3.8 -20.4 -3 -22 -1.8 -22.8C-2.8 -20 -2.8 -17 -1.6 -14.6C-3 -15.4 -3.8 -17 -3.8 -18.4Z" fill={RISING} opacity={0.8 * DAWN[s]} />
  </g>
)

// Montinho de pedras (ishizumi): largura, altura e deslocamento de cada uma, de baixo para cima.
const CAIRN = [[6.4, 3.4, 0], [5, 2.8, 0.6], [3.7, 2.4, -0.5], [2.5, 2, 0.3], [1.5, 1.6, 0]] as const
const Cairn = () => (
  <g transform="translate(84 298)">
    <path d="M-18 2C-10 0 4 -0.6 7 1C2 3.4 -10 4 -18 2Z" fill="#070A16" opacity={0.5} />
    {CAIRN.map(([w, h, dx], i) => {
      const y = -CAIRN.slice(0, i).reduce((sum, [, hh]) => sum + hh * 0.86, 0)
      return (
        <g key={w} transform={`translate(${dx} ${y.toFixed(1)})`}>
          <path d={`M${-w} ${-h * 0.4}Q${-w * 0.8} ${-h} 0 ${-h}T${w} ${-h * 0.5}Q${w * 0.9} ${h * 0.2} 0 ${h * 0.2}T${-w} ${-h * 0.4}Z`} fill={i % 2 ? '#4C5570' : '#5A6480'} />
          <path d={`M${-w * 0.5} ${-h * 0.9}Q${w * 0.8} ${-h * 1.1} ${w * 0.96} ${-h * 0.4}Q${w * 0.5} ${-h * 0.7} ${-w * 0.5} ${-h * 0.9}Z`} fill={STONE.lit} opacity={0.75} />
        </g>
      )
    })}
  </g>
)

/** O marco, o jizō e o montinho; a vela do jizō é a primeira a se apagar. */
export const Milestone = ({ s, event }: Near) => (
  <g>
    <Cairn />
    <g transform="translate(108 300)"><Marker s={s} /></g>
    {s >= 3 && <FallenTop />}
    <Jizo s={s} />
    <path d="M141.4 302V297.6Q142.4 297 143.4 297.6V302Z" fill={s < 1 ? '#F0DDBE' : '#8C93AC'} />
    {s < 1 && <><Glow at={[142.4, 294.6]} r={22} /><Flame at={[142.4, 297]} k={0.85} /></>}
    {s === 1 && <Smoke at={[142.4, 296.4]} />}
    <FoxFire event={event} lights={s < 1 ? [[[142.4, 297], 0.95]] : []} />
  </g>
)
