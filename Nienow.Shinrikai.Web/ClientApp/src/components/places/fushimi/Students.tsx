import { shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { HAIR, INK, pleats, SKIN } from './cloth'
import { PALETTE, type Season } from './layout'
import { Hand } from './Woman'

/** Dois estudantes em excursão que descem a escadaria, de frente: gakuran e marinheiro, ou o uniforme leve do verão. */
const NAVY = '#2C3654'

const Face = () => (
  <g strokeLinecap="round">
    <path d="M-3.4 -88H3.4L4 -81Q0 -77.6 -4 -81Z" fill={SKIN.shade} />
    <path d="M-7.8 -98C-8.4 -91 -5 -86 0 -85.4C5 -86 8.4 -91 7.8 -98C7.6 -105 -7.6 -105 -7.8 -98Z" fill={SKIN.base} />
    <path d="M3 -103C6 -97 5.4 -90 1 -85.5C5.4 -86.4 8.4 -91 7.8 -98Z" fill={SKIN.shade} opacity="0.45" />
    <path d="M-3.6 -95.4v1.7M3.6 -95.4v1.7" stroke={HAIR.deep} strokeWidth="1.2" />
    <path d="M-5.2 -98.2Q-3.8 -99 -2.4 -98.4M5.2 -98.2Q3.8 -99 2.4 -98.4" fill="none" stroke={HAIR.base} strokeWidth="0.5" />
    <path d="M-1.8 -89.8Q0 -88 1.8 -89.8" fill="none" stroke="#B04A40" strokeWidth="0.7" />
    <path d="M0.2 -93L0.6 -91.8" stroke={SKIN.shade} strokeWidth="0.5" />
    <path d="M-5.4 -91.8h0.1M5.4 -91.8h0.1" stroke="#E88A78" strokeWidth="2.2" opacity="0.4" />
  </g>
)

/** Braço que balança, com a mão: d é o lado do corpo. */
const Arm = ({ d, ink, short }: { d: 1 | -1; ink: string; short: boolean }) => (
  <g className="fi-life-arm" style={{ transformOrigin: `${d * 10}px -80px`, animationDelay: d === 1 ? '-0.86s' : '0s' }}>
    <Hand x={d * 15} y={-45} d={d === 1 ? 1 : -1} />
    <g transform={`scale(${d} 1)`}>
      <path d="M8 -83C13.6 -80.6 15.8 -73 16.6 -63L17.2 -46L12.8 -45.4C12.4 -55 11.6 -64 9 -72Z" fill={short ? SKIN.base : ink} />
      <path d={d === 1 ? 'M12.4 -79C14 -68 14.8 -56 14.9 -45.7L17.2 -46L16.6 -63C15.8 -73 14.6 -77 12.4 -79Z' : 'M9 -72C11.6 -64 12.4 -55 12.8 -45.4L13.8 -45.5C13.6 -56 12.8 -66 10.6 -74Z'} fill={short ? SKIN.shade : INK} opacity="0.45" />
      {short && <path d="M8 -83C13.6 -80.6 15.8 -73 16.8 -63.4L11 -62.4C10.8 -66 10 -69.4 9 -72Z" fill={d === 1 ? shade(ink, 0.8) : ink} />}
    </g>
  </g>
)

const Shoes = ({ ink }: { ink: string }) => (
  <g>
    {[-4.8, 4.8].map((x) => <path key={x} d={`M${x - 3.4} 2C${x - 3.8} -3 ${x - 2} -4.6 ${x} -4.6S${x + 3.8} -3 ${x + 3.4} 2Z`} fill={ink} />)}
  </g>
)

export function SchoolBoy({ s }: { s: Season }) {
  const summer = s === 1
  const coat = summer ? '#F6F7F8' : '#2A2C38'
  const [lit, dark] = [mix(coat, PALETTE.light[s], summer ? 0.5 : 0.22), shade(coat, summer ? 0.78 : 0.5)]
  const hem = summer ? -55 : -49
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g className="fi-life-foot"><Shoes ink="#241C1C" /></g>
      <path d="M-10.6 -58L-9 -2.4Q-5 -0.8 -1.6 -2.4L0 -44L1.6 -2.4Q5 -0.8 9 -2.4L10.8 -58Z" fill="#2E3040" />
      <path d="M-9.4 -52L-8 -3M2.8 -40L3.4 -3" fill="none" stroke="#6A6E86" strokeWidth="0.9" />
      <path d={pleats([[[-8, -28], [-5, -25], [-1.6, -27], 0.7], [[2, -27], [5, -24], [9, -27], 0.7], [[-8, -7], [-5, -5], [-2, -7], 0.6], [[2, -7], [5, -5], [8.6, -7], 0.6]])} fill={INK} />
      <g className="fi-life-trunk">
        <Arm d={-1} ink={lit} short={summer} />
        <Arm d={1} ink={coat} short={summer} />
        <path d={`M-11 ${hem}C-11.8 -64 -13 -76 -8 -83.4Q0 -80 8 -83.4C13 -76 11.8 -64 11.2 ${hem}Q0 ${hem + 3} -11 ${hem}Z`} fill={coat} />
        <path d={`M-11 ${hem}C-11.8 -64 -13 -76 -8 -83.4L-5 -82C-9 -74 -8 -62 -7 ${hem + 1}Z`} fill={lit} />
        <path d={`M4.6 -82.2L8 -83.4C13 -76 11.8 -64 11.2 ${hem}L6 ${hem + 1.6}C8 -62 7.4 -74 4.6 -82.2Z`} fill={dark} opacity="0.65" />
        <path d={`M0 -80V${hem + 2}`} stroke={dark} strokeWidth="0.6" />
        <path d={[-76, -70, -64, -58].map((y) => `M1.2 ${y}h0.1`).join('')} stroke={summer ? '#A8ACB8' : PALETTE.gold[s]} strokeWidth="1.5" />
        <Face />
        {summer
          ? <path d="M-5 -83.6L-0.4 -79L-4 -76L-7.4 -82.4ZM5 -83.6L0.4 -79L4 -76L7.4 -82.4Z" fill="#FFFFFF" stroke={dark} strokeWidth="0.4" />
          : <path d="M-5 -85.4Q0 -81.4 5 -85.4L5.4 -80.8Q0 -77.4 -5.4 -80.8Z" fill={shade(coat, 0.7)} stroke="#6A6E86" strokeWidth="0.4" />}
        <path d="M-9 -93C-11 -104 -6 -110.4 0.6 -110.4S11 -104 9 -93L7.4 -96.6C6.6 -99 5.4 -100 5 -102C3 -99.4 0 -99 -2 -101.4C-3.6 -99 -6 -98.4 -7.4 -96.6Z" fill={HAIR.base} />
        <path d="M4 -109.6C9 -107.6 10.4 -101 9 -93L7.4 -96.6C7.6 -101 6.6 -106 4 -109.6Z" fill={HAIR.deep} />
        <path d="M-7 -102C-6 -106 -3 -108.4 0 -108.6M-4 -103C-3 -105.6 -1 -107 1 -107.4" fill="none" stroke={HAIR.sheen} strokeWidth="0.6" />
        {/* Mochila: só as alças aparecem de frente. */}
        <path d="M-7.4 -82.6C-8.4 -74 -8.6 -68 -8 -61M7.6 -82.6C8.6 -74 8.8 -68 8.2 -61" fill="none" stroke={['#7A3434', '#3E5A8C', '#8A6240'][s]} strokeWidth="2.4" />
      </g>
    </g>
  )
}

export function SchoolGirl({ s }: { s: Season }) {
  const summer = s === 1
  const top = summer ? '#F8F9FB' : NAVY
  const [lit, dark] = [mix(top, PALETTE.light[s], summer ? 0.5 : 0.25), shade(top, summer ? 0.8 : 0.55)]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[-4.8, 4.8].map((x, k) => (
        <g key={x} className="fi-life-foot" style={{ animationDelay: k ? '-0.86s' : '0s' }}>
          <path d={`M${x - 2.9} -38H${x + 2.9}L${x + 2} -2H${x - 2}Z`} fill={SKIN.base} />
          <path d={`M${x + 0.6} -38H${x + 2.9}L${x + 2} -2H${x + 0.6}Z`} fill={SKIN.shade} opacity="0.55" />
          <path d={`M${x - 2.6} -19Q${x} -18 ${x + 2.6} -19L${x + 2.1} -2H${x - 2.1}Z`} fill={summer ? '#FFFFFF' : '#20263C'} />
          <path d={`M${x - 3.2} 2C${x - 3.6} -3 ${x - 2} -4.4 ${x} -4.4S${x + 3.6} -3 ${x + 3.2} 2Z`} fill="#4A2C24" />
        </g>
      ))}
      <g className="fi-life-trunk">
        <g className="fi-life-hem">
          <path d="M-9.4 -59C-12 -50 -13.6 -42 -14.6 -33.4Q0 -29 14.6 -33.4C13.6 -42 12 -50 9.6 -59Z" fill={NAVY} />
          <path d={[-11, -6.8, -2.4, 2.4, 6.8, 11].map((x) => `M${x * 0.72} -57L${x} -32L${x + 1.9} -31.8L${x * 0.72 + 0.8} -57Z`).join('')} fill="#151A2E" />
          <path d={[-12.4, -8.4, -4].map((x) => `M${x * 0.72} -57L${x} -32.6`).join('')} stroke="#6A78A4" strokeWidth="0.6" />
        </g>
        <Arm d={-1} ink={lit} short={summer} />
        <Arm d={1} ink={top} short={summer} />
        <path d="M-10.2 -56C-11.2 -66 -12 -76 -7.6 -83Q0 -80 7.6 -83C12 -76 11.2 -66 10.4 -56Q0 -53 -10.2 -56Z" fill={top} />
        <path d="M-10.2 -56C-11.2 -66 -12 -76 -7.6 -83L-5 -82C-8.4 -74 -7.4 -64 -6.4 -55Z" fill={lit} />
        <path d="M4.6 -82L7.6 -83C12 -76 11.2 -66 10.4 -56L5.4 -55C7.4 -64 7.4 -74 4.6 -82Z" fill={dark} opacity="0.7" />
        <path d="M-10 -93C-11 -86 -10.6 -80 -9.6 -74.6C-7 -73.6 -4.4 -75 -4 -78L-3 -88H3L4 -78C4.4 -75 7 -73.6 9.6 -74.6C10.6 -80 11 -86 10 -93Z" fill={HAIR.deep} />
        <Face />
        {/* Gola de marinheiro com três fios brancos e o lenço vermelho. */}
        <path d="M-6 -84.6L-11.4 -78L-9.6 -72L0 -66L9.6 -72L11.4 -78L6 -84.6L0 -72.6Z" fill={summer ? '#34508C' : '#1E2540'} />
        <path d="M-9.6 -77.6L-8.4 -73.4L0 -68L8.4 -73.4L9.6 -77.6" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
        <path d="M0 -69.4C-3 -66 -5 -61 -5.4 -57.6L-1.6 -59.4L0 -66L1.6 -59.4L5.4 -57.6C5 -61 3 -66 0 -69.4Z" fill="#C8343A" />
        <path d="M-1.6 -69.6H1.6L1.4 -66H-1.4Z" fill="#E85A56" />
        <path d="M-9.8 -92C-11.4 -104 -6 -110.4 0 -110.4S11.4 -104 9.8 -92C8.8 -94 8.4 -97 7.6 -99.4C5 -100 2 -101 0.6 -103.6C-1 -100.8 -5 -99.6 -7.6 -99C-8.4 -97 -8.8 -94 -9.8 -92Z" fill={HAIR.base} />
        <path d="M-7.6 -102C-6.6 -106.4 -3 -108.6 0 -108.6M-5 -102.4C-4 -105.4 -2 -106.8 0.4 -107M-9.4 -88C-9.8 -84 -9.4 -80 -8.8 -76.6" fill="none" stroke={HAIR.sheen} strokeWidth="0.6" />
        <path d="M6.6 -82.4C8.4 -70 11 -60 13.6 -51" fill="none" stroke="#4A2C24" strokeWidth="1.3" />
        <path d="M9.6 -52L21 -53.4L22 -40.6L10.6 -39.4Z" fill="#5A342A" />
        <path d="M9.6 -52L21 -53.4L21.5 -46.6Q16 -44 10.1 -45.6Z" fill="#7E4C3A" />
      </g>
    </g>
  )
}
export const STUDENT_CAST = 'M-9 0L-10 -44L-17 -42C-19 -62 -16 -80 -5 -85C-12 -98 -7 -110 0 -110S12 -98 5 -85C16 -80 19 -62 17 -42L11 -44L9 0Z'
