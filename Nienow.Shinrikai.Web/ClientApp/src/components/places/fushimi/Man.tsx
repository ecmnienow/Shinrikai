import { shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { HAIR, INK, pleats, SKIN } from './cloth'
import { PALETTE, type Season } from './layout'
import { Hand } from './Woman'

/**
 * O marido, de costas, com o rosto voltado para ela. Peso na perna direita, ombro direito mais baixo. Primavera de blazer
 * leve, verão de camisa com a manga dobrada, outono de tweed e inverno de sobretudo com cachecol.
 */
const COAT = ['#5F7288', '#ECEAE2', '#6B5440', '#364460']
const PANTS = ['#4A4A56', '#5E6E88', '#34323A', '#2A2A32']

const LEGS = [
  { d: 'M-11.4 -56C-12.6 -44 -12.4 -34 -11 -25C-10.6 -16 -10.4 -8 -10.4 -1.6Q-6.6 0 -2.8 -1.4C-2.4 -10 -2.2 -20 -1.4 -28C-0.6 -38 0.4 -48 0.6 -56Z', dim: 'M-3.4 -56C-4 -42 -5.6 -32 -5.4 -22C-5.4 -14 -5.2 -6 -5 -1L-2.8 -1.4C-2.4 -10 -2.2 -20 -1.4 -28C-0.6 -38 0.4 -48 0.6 -56Z', lit: 'M-11.4 -50C-12 -42 -11.6 -33 -10 -25C-9.6 -17 -9.4 -9 -9.4 -2', x: -6.6 },
  { d: 'M-1 -56C-0.4 -44 0.4 -34 1 -25C1.4 -16 1.6 -8 1.8 -1.6Q5.6 0 9.6 -1.6C9.8 -10 10.4 -18 11 -26C12 -36 12.4 -46 11.8 -56Z', dim: 'M7.4 -56C8 -44 7 -34 6.4 -24C6.4 -16 6.6 -8 7 -0.8L9.6 -1.6C9.8 -10 10.4 -18 11 -26C12 -36 12.4 -46 11.8 -56Z', lit: 'M1.2 -48C1.6 -38 2 -30 2.4 -22C2.8 -14 3 -8 3.2 -2', x: 5.7 },
]
const FOLDS = [
  pleats([[[-1.4, -47], [-6, -45], [-11, -48], 0.6], [[-2, -29], [-6, -25], [-10.6, -28], 0.8], [[-2.4, -24], [-6, -22], [-9.6, -24.6], 0.5], [[-3, -6], [-6, -3], [-10, -6], 0.8], [[-3.2, -10.4], [-6, -8.4], [-9, -10], 0.5]]),
  pleats([[[0, -47], [5, -44], [11.4, -47], 0.6], [[1.6, -27], [5, -24.6], [10, -28.6], 0.7], [[2, -23], [5, -21.6], [9, -24], 0.5], [[2.4, -6], [5.6, -3], [9.4, -6], 0.8], [[2.6, -10], [5.6, -8.4], [9, -10.6], 0.5]]),
]

/** Cabeça em perfil perdido para a esquerda, do lado do sol: nuca aparada, orelha, têmpora e maçã do rosto. */
const Head = () => (
  <g className="fi-life-head" style={{ animationDelay: '-4s' }} strokeLinecap="round">
    <path d="M4 -92C3.6 -88 4.4 -85 6 -82.6Q0 -78.6 -5.6 -82.8C-4.6 -85 -4.6 -87.4 -5 -90Z" fill={SKIN.base} />
    <path d="M0.8 -91C1.2 -87 0.8 -83.6 1.2 -80.6Q4 -81 6 -82.6C4.4 -85 3.6 -88 4 -92Z" fill={SKIN.shade} opacity="0.75" />
    <path d="M-3.6 -86.6C-3.6 -85 -3.8 -84 -4.2 -83" fill="none" stroke={SKIN.lit} strokeWidth="0.9" />
    <path d="M-3.4 -104C-6.6 -103.6 -8.2 -101 -8.4 -98.4C-8.6 -97 -9.6 -95.4 -9.4 -94C-9.2 -90.8 -7.8 -88 -5.2 -87.2C-2.6 -87 -1 -89.4 -1 -92.6Z" fill={SKIN.base} />
    <path d="M-5.2 -87.2C-2.6 -87 -1 -89.4 -1 -92.6C-2.8 -90 -5.4 -89 -8.4 -90.4C-7.6 -88.6 -6.4 -87.6 -5.2 -87.2Z" fill={SKIN.shade} opacity="0.7" />
    <path d="M-8.4 -98.4C-8.6 -97 -9.6 -95.4 -9.4 -94" fill="none" stroke={SKIN.lit} strokeWidth="0.7" />
    <path d="M-7.6 -98.6L-9.2 -98.2M-7.4 -100.8Q-8.2 -101.4 -8.8 -100.8" fill="none" stroke={HAIR.base} strokeWidth="0.6" />
    <path d="M7.4 -97C8.4 -104 5 -108.8 -0.4 -109C-5 -109 -8 -106.4 -8.6 -102C-7 -101.6 -6 -100.4 -6 -98C-6 -95.6 -5.4 -94.6 -4.6 -94C-4 -91.6 -2.6 -90 -0.6 -89.4C2 -89 4.6 -89.6 5.4 -91C6.6 -92.6 7.2 -94.8 7.4 -97Z" fill={HAIR.base} />
    {/* Degradê da nuca: o corte ralo mostra a pele. */}
    <path d="M-4.6 -94C-4 -91.6 -2.6 -90 -0.6 -89.4C2 -89 4.6 -89.6 5.4 -91C6 -92 6.6 -93.2 6.9 -94.4C3.4 -92 -1.4 -92 -4.6 -94Z" fill={mix(HAIR.base, SKIN.shade, 0.42)} />
    <path d="M3 -107.8C6.6 -106 8 -102 7.4 -97C7.2 -94.8 6.6 -92.6 5.4 -91C3.6 -90 3.4 -92 4.2 -94.6C5.6 -99 5.4 -104 3 -107.8Z" fill={HAIR.deep} />
    <path d="M-3.8 -99.2C-5.8 -100.2 -6.8 -98 -6.2 -95.8C-5.8 -94.4 -5 -93.4 -4.2 -93.8C-3.4 -94.8 -3.2 -98 -3.8 -99.2Z" fill={SKIN.base} />
    <path d="M-4.4 -98.2C-5.6 -98.4 -5.8 -97 -5.2 -95.4" fill="none" stroke={SKIN.shade} strokeWidth="0.5" />
    {/* Redemoinho no alto, de onde as mechas descem. */}
    <path d="M-7.4 -103.4C-6 -106.4 -3.4 -107.8 -0.6 -107.6M-5.6 -102.8C-4.4 -105 -2.4 -106 -0.2 -105.8M-3 -102.8C-3.4 -99 -2.6 -96 -1.4 -93.6M-0.4 -104.4C-0.8 -100.6 0 -97 1 -94M2 -104.4C2.6 -101 2.8 -98 2.8 -95M0.2 -105.4q1.8 -0.2 1.6 1.2" fill="none" stroke={HAIR.sheen} strokeWidth="0.5" />
    <path d="M-6.8 -104C-5.6 -106 -3.8 -107 -2 -107.2" fill="none" stroke="#B9A6B2" strokeWidth="0.6" />
  </g>
)

export function Man({ s, coat = COAT[s], pants = PANTS[s] }: { s: Season; coat?: string; pants?: string }) {
  const sun = PALETTE.light[s]
  const [dark, deep, lit] = [shade(coat, 0.7), shade(coat, 0.48), mix(coat, sun, 0.38)]
  const summer = s === 1
  const hem = s === 3 ? 14 : 0
  const seam = summer ? '#A6A6B8' : deep
  // Braço que balança: ombro, cotovelo um pouco aberto, antebraço para a frente do corpo e a mão.
  const arms = [
    { origin: '-12px -80px', delay: '0s', d: 'M-8 -84.4C-13.6 -83 -16.4 -78 -17.4 -71C-18.4 -65 -19.2 -61 -18.6 -56.6C-18.4 -52 -17.4 -48 -16.6 -44.4Q-14 -43 -11.8 -44.6C-12 -50 -12 -55 -11.8 -60L-8.4 -72Z', dim: 'M-9 -74C-11.8 -68 -13.6 -62 -14 -56C-14 -52 -13.8 -48 -13.4 -43.8L-11.8 -44.6C-12 -50 -12 -55 -11.8 -60L-8.4 -72Z', short: 'M-8 -84.4C-13.6 -83 -16.4 -78 -17.4 -71L-18.8 -62.4Q-15.6 -60.2 -11.6 -61.6L-8.4 -72Z', roll: 'M-18.9 -63.2Q-15.4 -61 -11.4 -62.4L-11.6 -59.8Q-15.4 -58.4 -18.9 -60.6Z', x: -14.4, side: 1 as const },
    { origin: '12px -78px', delay: '-0.86s', d: 'M8.6 -83C14 -81.6 17 -76.4 17.8 -69.6C18.8 -64 19.8 -60 19.2 -55.6C18.8 -51 17.8 -47 17 -43.4Q14.6 -42 12.2 -43.6C12.4 -49 12.2 -54 12 -59L8.8 -71Z', dim: 'M12.6 -80.6C14.4 -74 15 -66 15.4 -58C15.4 -52 14.8 -47 14.4 -42.6Q15.8 -42.6 17 -43.4C17.8 -47 18.8 -51 19.2 -55.6C19.8 -60 18.8 -64 17.8 -69.6C17 -75 15.2 -79 12.6 -80.6Z', short: 'M8.6 -83C14 -81.6 17 -76.4 17.8 -69.6L19.4 -61Q16 -59.2 12 -60.6L8.8 -71Z', roll: 'M19.5 -62Q16 -60 11.8 -61.4L12 -58.8Q16 -57.4 19.5 -59.4Z', x: 14.8, side: -1 as const },
  ]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {LEGS.map(({ d, dim, lit: ridge, x }, k) => (
        <g key={x} className="fi-life-foot" style={{ animationDelay: k ? '0s' : '-0.86s' }}>
          <path d={`M${x - 4.4} 1.8C${x - 4.8} -2 ${x - 3.6} -4.6 ${x} -4.8S${x + 4.8} -2 ${x + 4.4} 1.8Q${x} 3.4 ${x - 4.4} 1.8Z`} fill={summer ? '#8A6848' : '#3A2822'} />
          <path d={`M${x - 3.8} -0.4C${x - 3.4} -2.4 ${x - 2.4} -3.4 ${x - 1} -3.6`} fill="none" stroke={summer ? '#D8B48A' : '#8A6A58'} strokeWidth="0.7" />
          <path d={`M${x - 4.4} 1.2Q${x} 2.6 ${x + 4.4} 1.2V2.2Q${x} 3.8 ${x - 4.4} 2.2Z`} fill={INK} />
          <path className="fi-life-sole" style={{ animationDelay: k ? '0s' : '-0.86s' }} opacity="0" d={`M${x - 4} 1.8C${x - 4} -1.6 ${x + 4} -1.6 ${x + 4} 1.8Q${x} 4 ${x - 4} 1.8Z`} fill="#6E5A4E" />
          <path d={d} fill={pants} />
          <path d={dim} fill={INK} opacity="0.36" />
          <path d={ridge} fill="none" stroke={mix(pants, sun, 0.42)} strokeWidth="0.9" opacity="0.8" />
          <path d={FOLDS[k]} fill={INK} opacity="0.42" />
          <path d={FOLDS[k]} fill={mix(pants, sun, 0.3)} opacity="0.4" transform="translate(-0.3 -1)" />
        </g>
      ))}
      <g className="fi-life-trunk" style={{ animationDelay: '-0.86s' }}>
        <path d={`M-13 -56L-11.8 ${-46 + hem}Q0 ${-41 + hem} 12.8 ${-46 + hem}L12.4 -56Z`} fill={INK} opacity="0.35" />
        {summer && <path d="M-11.4 -58C-12 -52 -12 -48 -11.8 -45Q0 -41.8 12.4 -45C12.6 -50 12.2 -54 11.4 -58Z" fill={pants} />}
        {arms.map((arm) => (
          <g key={arm.x} className="fi-life-arm" style={{ transformOrigin: arm.origin, animationDelay: arm.delay }}>
            <Hand x={arm.x} y={-42.6} d={arm.side === 1 ? -1 : 1} />
            {!summer && <path d={`M${arm.x - 2.6} -45.4H${arm.x + 2.6}L${arm.x + 2.3} -42Q${arm.x} -41 ${arm.x - 2.3} -42Z`} fill="#F6F4F0" />}
            <path d={arm.d} fill={summer ? SKIN.base : coat} />
            <path d={arm.dim} fill={summer ? SKIN.shade : deep} opacity={summer ? 0.55 : 0.5} />
            {summer && <path d={arm.short} fill={coat} />}
            {summer && <path d={arm.short} fill={dark} opacity={arm.side === 1 ? 0 : 0.4} />}
            {summer && <path d={arm.roll} fill={arm.side === 1 ? '#FFFFFF' : shade(coat, 0.84)} stroke={seam} strokeWidth="0.4" />}
            {!summer && <path d={arm.side === 1 ? pleats([[[-18.6, -59], [-15, -57], [-11.8, -60], 0.8], [[-18.6, -55.6], [-15, -54.6], [-12, -57], 0.6], [[-12, -79], [-14.6, -74], [-14.8, -66], 0.7], [[-17, -47], [-14, -46], [-12, -47.4], 0.4]]) : pleats([[[19.2, -58], [15.6, -56], [12.2, -59], 0.8], [[19.2, -54.6], [15.6, -53.6], [12.4, -56], 0.6], [[12, -78], [14.8, -73], [15.2, -65], 0.7], [[17.4, -46], [14.6, -45], [12.4, -46.4], 0.4]])} fill={deep} opacity="0.7" />}
            {arm.side === 1 && <path d="M-9.6 -83.6C-14 -81.6 -16 -77 -16.8 -71L-18 -62" fill="none" stroke={mix(lit, '#FFFFFF', 0.3)} strokeWidth="0.8" opacity="0.8" />}
          </g>
        ))}
        {/* Costas: espáduas, cintura e aba, mais curta do lado que carrega o peso. */}
        <path d={`M-13 ${-45.4 + hem}C-13.6 -54 -11.8 -62 -12 -69C-12.2 -76 -10.4 -82 -6.4 -85.6Q0 -81.8 6.4 -85C10.8 -81.4 12.6 -76 12.4 -68.6C12.2 -62 13.6 -54 13.4 ${-46.4 + hem}Q1 ${-41.6 + hem} -13 ${-45.4 + hem}Z`} fill={coat} />
        <path d={`M-13 ${-45.4 + hem}C-13.6 -54 -11.8 -62 -12 -69C-12.2 -76 -10.4 -82 -6.4 -85.6L-4 -84.4C-7.4 -78 -7.6 -70 -8.6 -62C-9.4 -56 -9.6 -50 -9 ${-44.2 + hem}Z`} fill={lit} opacity="0.75" />
        <path d={`M3.6 -83.6L6.4 -85C10.8 -81.4 12.6 -76 12.4 -68.6C12.2 -62 13.6 -54 13.4 ${-46.4 + hem}Q10 ${-44.6 + hem} 5.6 ${-43.6 + hem}C6.6 -54 8.6 -64 7.8 -72C7.2 -78 5.6 -81.4 3.6 -83.6Z`} fill={dark} opacity="0.7" />
        <path d={pleats([[[-9.4, -78], [-6.4, -71.6], [-2, -70.6], 0.9], [[10, -77.6], [7, -70.6], [3, -70], 0.9], [[-11.8, -63], [-7, -58.6], [-1.6, -60.4], 0.9], [[12.2, -62], [7.6, -57.6], [2.4, -59.6], 0.9], [[-12.2, -58.6], [-8, -55.4], [-4, -56.4], 0.6], [[12.6, -57], [9, -54], [5, -55.2], 0.6], [[-9.6, -56], [-9.8, -51], [-8.6, -46], 0.6], [[8.8, -56], [9.4, -51], [8.8, -46], 0.6]])} fill={seam} opacity={summer ? 0.8 : 0.6} />
        <path d={pleats([[[-11, -65], [-7, -61], [-2.6, -62.4], 0.6], [[-8.6, -80], [-6.6, -75], [-3.6, -73.4], 0.5], [[1.4, -76], [3, -70], [2, -64], 0.6]])} fill={mix(lit, '#FFFFFF', 0.35)} opacity="0.6" />
        <path d={`M0.2 -82.4C0.8 -74 0 -64 0.6 ${-57 + hem}M-9.6 -83C-11.4 -79.6 -11.8 -75 -11.2 -70M9.6 -82.2C11.6 -79 12 -75 11.6 -70`} fill="none" stroke={seam} strokeWidth="0.45" />
        {summer
          ? (
            <g>
              {/* Pala com a prega macho da camisa e o cós com cinto. */}
              <path d="M-10.6 -79Q0 -74.8 11 -78.4M-0.6 -76.4L-1.4 -60M1.4 -76.4L1.8 -60" fill="none" stroke={seam} strokeWidth="0.45" />
              <path d="M-12.6 -48.6Q0 -44 13 -49L13.1 -46.4Q0 -41.4 -12.8 -45.8Z" fill="#6A4A34" />
              <path d="M-12.6 -48.2Q0 -43.6 13 -48.6" fill="none" stroke="#B08A64" strokeWidth="0.5" />
            </g>
          )
          : (
            <g>
              <path d={`M0.6 ${-57 + hem}C0.8 ${-52 + hem} 0.4 ${-47 + hem} 0.2 ${-43 + hem}L2 ${-43 + hem}C1.8 ${-48 + hem} 1.4 ${-53 + hem} 0.6 ${-57 + hem}Z`} fill={INK} opacity="0.75" />
              <path d={`M-12.6 ${-47 + hem}Q1 ${-43.2 + hem} 13 ${-48 + hem}`} fill="none" stroke={seam} strokeWidth="0.35" strokeDasharray="0.9 0.7" />
            </g>
          )}
        {/* Tweed: espinha miúda que some na sombra. No sobretudo, a martingale de dois botões. */}
        {s === 2 && <path d={Array.from({ length: 9 }, (_, j) => Array.from({ length: 6 }, (_, i) => `M${-9.4 + i * 3.4} ${-78 + j * 3.8}l0.8 -1l0.8 1`).join('')).join('')} fill="none" stroke={mix(coat, '#F0D8A8', 0.4)} strokeWidth="0.35" opacity="0.7" />}
        {s === 3 && <path d="M-7.4 -60.4Q0 -58 7.8 -60.8L7.8 -57.4Q0 -54.6 -7.4 -57Z" fill={mix(coat, lit, 0.3)} stroke={deep} strokeWidth="0.5" />}
        {s === 3 && <path d="M-5.4 -58.4h0.1M5.8 -58.8h0.1" stroke="#C8B48A" strokeWidth="1.3" />}
        <Head />
        {s !== 3 && <path d="M-6 -85.4Q0 -88.6 6.2 -85L6.8 -81.6Q0 -84 -6.6 -82Z" fill="#FFFFFF" />}
        {s !== 3 && <path d="M-6.6 -84.2Q0 -87.2 6.8 -83.8L9.2 -79.8Q5 -77.6 0.2 -78Q-4.8 -77.8 -8.8 -80.4Z" fill={summer ? '#F8F7F2' : mix(coat, lit, 0.4)} />}
        {s !== 3 && <path d="M-8.8 -80.4Q-4.8 -77.8 0.2 -78Q5 -77.6 9.2 -79.8" fill="none" stroke={seam} strokeWidth="0.6" />}
        {s === 3 && <Scarf />}
      </g>
    </g>
  )
}

/** Cachecol de lã: duas voltas no pescoço e a ponta jogada para as costas. */
const Scarf = () => (
  <g>
    <path d="M1.4 -83L7.4 -84.4C8.8 -77 9 -70 9.6 -62.4L3.4 -61.6C3 -69 2.6 -76 1.4 -83Z" fill="#9E342E" />
    <path d="M5.8 -83.8L7.4 -84.4C8.8 -77 9 -70 9.6 -62.4L7 -62C7 -70 6.8 -77 5.8 -83.8Z" fill="#5E1C1E" opacity="0.6" />
    <path d="M2.9 -72.6L8.7 -73.4M3.1 -69.6L8.9 -70.2M3.3 -65L9.3 -65.8" stroke="#EAD9BE" strokeWidth="0.9" />
    <path d="M3.8 -61.6l-0.2 3.6M5.4 -61.8l0 3.8M7 -62l0.2 3.6M8.6 -62.2l0.4 3.4" stroke="#9E342E" strokeWidth="0.8" strokeLinecap="round" />
    <path d="M-7.6 -91C-5 -87 4 -86.4 7.4 -90.6C9.6 -88 9.4 -83.6 7.8 -81.6C3 -77.6 -5 -78 -8 -82.4C-9.4 -85 -9 -89 -7.6 -91Z" fill="#B63E36" />
    <path d="M-7.6 -91C-5 -87 4 -86.4 7.4 -90.6L8.6 -88C4 -83.6 -4.6 -84 -8.7 -88Z" fill="#DC7060" />
    <path d="M3 -87.4C5 -88 6.6 -89.4 7.4 -90.6C9.6 -88 9.4 -83.6 7.8 -81.6C6 -80 3.6 -79.2 1 -79C4 -81.4 4.4 -84.4 3 -87.4Z" fill="#5E1C1E" opacity="0.5" />
    <path d="M-8.6 -85.6C-5 -81.4 3 -81 8.6 -85.4M-6 -88C-4 -86 -1 -85 2 -85.2" fill="none" stroke="#7A2624" strokeWidth="0.6" />
  </g>
)
export const MAN_CAST = 'M-11 0L-12 -44L-18 -42C-20 -60 -18 -82 -6 -86C-10 -98 -6 -109 0 -109S10 -98 6 -86C18 -82 20 -60 18 -42L13 -44L10 0H2L0 -40L-2 0Z'
