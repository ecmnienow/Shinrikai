import { noise, num, samples, type Pt } from '../../battle/art'
import { crack } from '../graveyard/layout'
import { DAWN } from './layout'
import { Glow } from './ShrineKit'
import { MOONLIT, RISING, STONE } from './ShrineShapes'

/*
 * Honden do alto do morro, em nagare-zukuri: o telhado de casca de hinoki desce comprido para a frente, com chigi e
 * katsuogi na cumeeira. Fica num terraço de pedra seca; o pé do prédio está em (0, 0).
 */

// Muro do terraço: pedras de tamanhos diferentes, encaixadas sem argamassa.
const WALL = [0, 1, 2].flatMap((row) => samples(8).slice(1).map((u, i) => {
  const x = -34 + u * 68 - (row % 2) * 3.4 - 4
  const y = 1 + row * 4
  const w = 7.2 + noise(row * 11 + i) * 1.4
  return `M${num(x)} ${num(y + 0.6)}Q${num(x + 0.4)} ${num(y)} ${num(x + 1.4)} ${num(y)}L${num(x + w - 1.2)} ${num(y + noise(i + row) * 0.5)}Q${num(x + w)} ${num(y + 0.4)} ${num(x + w)} ${num(y + 1.4)}L${num(x + w - 0.4)} ${num(y + 3.4)}Q${num(x + 3)} ${num(y + 4)} ${num(x + 0.2)} ${num(y + 3.4)}Z`
})).join('')
const WALL_TOP = 'M-36 1.4C-20 0.2 16 0.2 34 1.2L32 -1C16 -2 -18 -2 -34 -0.8Z'

const ROOF = 'M-15 -32C-16.6 -25.6 -20.6 -20 -27.6 -17C-18 -15.4 -9 -14.8 0 -14.8S18 -15.4 27.6 -17C20.6 -20 16.6 -25.6 15 -32Z'
const EAVES = 'M-27.6 -17C-18 -15.4 -9 -14.8 0 -14.8S18 -15.4 27.6 -17L26.6 -14.6C18 -13 9 -12.4 0 -12.4S-18 -13 -26.6 -14.6Z'
// As fiadas da casca acompanham a curva do beiral.
const BARK = samples(6).slice(1, 6).map((u) => `M${num(-15.4 - u * u * 9.4)} ${num(-31 + u * 13.4)}Q0 ${num(-29.4 + u * 14)} ${num(15.4 + u * u * 9.4)} ${num(-31 + u * 13.4)}`).join('')
const BARK_DOWN = samples(12).map((u) => `M${num(-14 + u * 28)} -30.6Q${num(-16 + u * 32)} -23 ${num(-23 + u * 46)} -16`).join('')
const ROOF_LIT = 'M15 -32C16.6 -25.6 20.6 -20 27.6 -17C22 -16.2 17 -15.6 12 -15.2C14 -20 12.6 -27 10.6 -32Z'
const ROOF_DAWN = 'M-15 -32C-16.6 -25.6 -20.6 -20 -27.6 -17C-22 -16.2 -17 -15.6 -12 -15.2C-14 -20 -12.6 -27 -10.6 -32Z'
const CHIGI = 'M12 -31.6L17.4 -41.4L18.8 -40.6L13.6 -31ZM17 -31.6L11.4 -41L12.8 -41.8L18.4 -32.2ZM-12 -31.6L-17.4 -41.4L-18.8 -40.6L-13.6 -31ZM-17 -31.6L-11.4 -41L-12.8 -41.8L-18.4 -32.2Z'
const KATSUOGI = [-8, -2.7, 2.7, 8]
const PILLARS = [-15, -6, 6, 15].map((x) => `M${x - 0.9} -13V-2H${x + 0.9}V-13Z`).join('')
const RAIL = 'M-21 -6.4H-7M7 -6.4H21M-20.6 -4.4H-7M7 -4.4H20.6M-20.4 -7.4V-2M-14 -6.4V-2M-7.6 -7.4V-2M7.6 -7.4V-2M14 -6.4V-2M20.4 -7.4V-2'
const LATTICE = `${[-4, -2.7, -1.3, 1.3, 2.7, 4].map((x) => `M${x} -11.4V-3`).join('')}M-5 -9H5M-5 -6H5`
const STAIRS = samples(4).map((u) => `M${num(-4.6 - u * 1.6)} ${num(-2 + u * 4)}H${num(4.6 + u * 1.6)}`).join('')

const CHOCHIN: Pt[] = [[-10.4, -9.4], [10.4, -9.4]]
const Chochin = ({ at: [x, y], lit }: { at: Pt; lit: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 -4V-2.8" stroke="#14101A" strokeWidth={0.5} />
    <ellipse rx={1.9} ry={2.6} fill={lit ? '#FFD694' : '#5A6078'} />
    <path d="M-1.8 -1H1.8M-1.9 0.2H1.9M-1.7 1.4H1.7" stroke="#B0502E" strokeWidth={0.35} opacity={0.7} />
    <path d="M-1 -2.6H1M-1 2.6H1" stroke="#14101A" strokeWidth={0.8} />
  </g>
)

const BODY = (
  <g>
    <path d="M-36 0H36L38 14H-40Z" fill="#10142A" />
    <path d={WALL} fill="#3A4462" />
    <path d={WALL_TOP} fill="#5C6A90" />
    <path d={crack([20, 2], 100, 10, 7)} fill="none" stroke="#0C1020" strokeWidth={0.5} />
    {/* Fundo do prédio sob o beiral, na sombra; as paredes de reboco entre os pilares. */}
    <path d="M-20 -14H20V0H-20Z" fill="#0F1020" />
    <path d="M-14 -12.4H-7V-3H-14ZM7 -12.4H14V-3H7Z" fill="#6A7090" />
    <path d="M-14 -12.4H-7V-9.6L-14 -8.4ZM7 -12.4H14V-9.6L7 -8.4Z" fill="#23263E" />
    <path d={PILLARS} fill="#8E3024" />
    <path d="M-16.4 -13.2H16.4V-11.6H-16.4Z" fill="#7A261E" />
    <path d="M-5 -11.6H5V-2.6H-5Z" fill="#2C1A18" />
    <path d="M-22 -2.6H22V-1.2H-22Z" fill="#7C4632" />
    <path d="M-22 -1.2H22V0H-22Z" fill="#1A1220" />
    <path d={RAIL} stroke="#9C3528" strokeWidth={0.8} fill="none" />
    <path d="M-6.4 -2H6.4L7.6 2.4H-7.6Z" fill="#4E5670" />
    <path d={STAIRS} stroke="#8E9AC0" strokeWidth={0.5} />
    {/* Telhado. */}
    <path d={ROOF} fill="#2B2A3C" />
    <path d={BARK_DOWN} fill="none" stroke="#1B1A2A" strokeWidth={0.4} />
    <path d={BARK} fill="none" stroke="#4A4A64" strokeWidth={0.5} />
    <path d={EAVES} fill="#6A5A50" />
    <path d="M-27 -15.8C-18 -14.2 -9 -13.6 0 -13.6S18 -14.2 27 -15.8" fill="none" stroke="#2C2228" strokeWidth={0.4} />
    <path d="M-26.6 -14.6C-18 -13 -9 -12.4 0 -12.4S18 -13 26.6 -14.6L25 -13.4C17 -12 9 -11.4 0 -11.4S-17 -12 -25 -13.4Z" fill="#0C0B18" opacity={0.8} />
    <path d={CHIGI} fill="#4E4456" />
    <path d="M-17.6 -33.6H17.6V-31H-17.6Z" fill="#1C1A28" />
    <path d="M-17.6 -33.6H17.6" stroke="#8FA0CC" strokeWidth={0.5} />
    {KATSUOGI.map((x) => (
      <g key={x}>
        <rect x={x - 1.3} y={-36} width={2.6} height={2.8} rx={1.1} fill="#5A4E5C" />
        <circle cx={x} cy={-34.4} r={0.75} fill="#C89C4A" />
      </g>
    ))}
    <path d="M-17.6 -33H-15.8V-31.4H-17.6ZM15.8 -33H17.6V-31.4H15.8ZM-0.9 -33H0.9V-31.4H-0.9Z" fill="#C89C4A" />
  </g>
)

/** Honden aceso: a luz sai pela treliça e escorre pela escada; apaga-se ao amanhecer. */
export function Honden({ s }: { s: number }) {
  const lit = s < 4
  return (
    <g>
      {BODY}
      <g className="inari-dawn" opacity={num((1 - DAWN[s]) * (1 - s * 0.12))}>
        <path d="M-5 -11.6H5V-2.6H-5Z" fill="#FFC46E" />
        <path d="M-3 -2H3L5 2.4H-5Z" fill="#FFB860" opacity={0.7} />
        <path d="M-14 -3H-7V-6L-14 -4ZM7 -3H14V-4L7 -6Z" fill="#FFA04A" opacity={0.5} />
        <path d="M-20 -13.2C-8 -12 8 -12 20 -13.2L16 -12.2H-16Z" fill="#FF9A48" opacity={0.6} />
        <Glow at={[0, -6]} r={30} k={0.8} />
      </g>
      <path d={LATTICE} stroke="#2A1614" strokeWidth={0.5} />
      <path className="inari-dawn" d={ROOF_LIT} fill={MOONLIT} opacity={0.22 * (1 - DAWN[s])} />
      <path className="inari-dawn" d="M27.6 -17C20.6 -20 16.6 -25.6 15 -32M17.4 -41.4L18.8 -40.6L13.6 -31M-12.8 -41.8L-11.4 -41" fill="none" stroke={MOONLIT} strokeWidth={0.6} opacity={0.8 * (1 - DAWN[s])} />
      <path className="inari-dawn" d={WALL} fill="#D9A58C" opacity={DAWN[s] * 0.42} />
      <path className="inari-dawn" d={ROOF} fill="#9A7260" opacity={DAWN[s] * 0.45} />
      <path className="inari-dawn" d="M-14 -12.4H-7V-3H-14ZM7 -12.4H14V-3H7Z" fill="#F2D3B4" opacity={DAWN[s] * 0.6} />
      <path className="inari-dawn" d={ROOF_DAWN} fill={RISING} opacity={DAWN[s] * 0.5} />
      {CHOCHIN.map((at) => <Chochin key={at[0]} at={at} lit={lit} />)}
      {/* Guizo (suzu) com a corda de panos, a caixa de moedas e os vasos de sakaki dos dois lados. */}
      <g className="inari-rope">
        <path d="M0 -10V-3.6" stroke="#E8E2D8" strokeWidth={1} />
        <path d="M0 -10V-3.6" stroke="#B0302A" strokeWidth={1} strokeDasharray="0.9 1.1" />
        <circle cy={-10.4} r={1.2} fill="#D8AC54" />
      </g>
      <path d="M-3.6 -3.4H3.6L3.2 -0.4H-3.2Z" fill="#4A2A20" />
      <path d="M-3.6 -3.4H3.6M-2 -3.2V-0.6M0 -3.2V-0.6M2 -3.2V-0.6" stroke="#8A5A3C" strokeWidth={0.4} />
      <path d="M-6.4 -2.6L-6.8 -5M-6.4 -2.6L-5.6 -5.2M6.4 -2.6L6.8 -5M6.4 -2.6L5.6 -5.2" stroke="#5E8A5A" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M-7 -2.8h1.2v1.6h-1.2ZM5.8 -2.8h1.2v1.6h-1.2Z" fill={STONE.lit} />
    </g>
  )
}
