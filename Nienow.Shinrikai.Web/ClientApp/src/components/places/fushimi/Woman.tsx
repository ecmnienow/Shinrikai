import { num, pt, shade, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { HAIR, pleats, PRINT, SKIN } from './cloth'
import { PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * A mulher do casal, de costas, com o rosto voltado para o marido (perfil perdido). O peso está na perna esquerda: o
 * quadril sai para esse lado e os ombros compensam. Primavera, verão (yukata com laço bunko), outono e inverno (estola).
 */
export type Look = { cloth: string; lining: string; obi: string; cord: string; prints: string[]; parasol?: boolean; flower?: string; hair?: string; bag?: boolean }
const WIFE: Look[] = [
  { cloth: '#EDB2C0', lining: '#FFF4F0', obi: '#7E9E5C', cord: '#F8E8B4', prints: ['#FFFFFF', '#F9DCE4'] },
  { cloth: '#6FA3D0', lining: '#F4F8FA', obi: '#C8443E', cord: '#F4E6B4', prints: ['#F6F9FC', '#2E4E8C'], parasol: true },
  { cloth: '#C98038', lining: '#962F24', obi: '#6A2A38', cord: '#E8B24C', prints: ['#F4C868', '#92301E'] },
  { cloth: '#80527E', lining: '#EAD8E8', obi: '#D6BE76', cord: '#962C36', prints: ['#F6E4EC', '#D23E50'], parasol: true },
]

const SKIRT = 'M-9.4 -58C-12.8 -49 -13.6 -39 -12.2 -27C-11 -17 -10.2 -9 -10.2 -2C-6.6 -0.2 -2 0.4 1.6 -0.4C5.4 -1 9.2 -2.4 11.8 -4.2C10.6 -14 11 -25 11.6 -35C12 -45 10.6 -54 9 -58Z'
const TORSO = 'M-9.6 -56C-11 -62 -11.8 -69 -11 -75.4C-10.4 -80 -8 -83 -4.6 -84.6Q0 -80 5 -85.6C8.8 -84 10.8 -80.6 11.2 -76C11.8 -69 10.6 -62 9.4 -56Z'
const SLEEVE = 'M-6 -83.6C-11.4 -82.8 -15 -79 -17.2 -72.4C-19.2 -66 -20.4 -59 -20.8 -52L-21.4 -41.6C-21.2 -38.6 -18.4 -37.4 -15.6 -38L-11.6 -39.8C-11.2 -49 -10.4 -58 -7.4 -67Z'
// Braço direito dobrado, com a manga pendendo do antebraço.
const BENT = 'M6 -84.4C11.4 -84 15 -80 17.2 -73.6C18.8 -69 20.6 -66 20.2 -62.4C19.4 -58 18.6 -52 18.8 -45C18.8 -41.6 16 -40.2 13.4 -40.8L10.2 -42.4C10.8 -50 10.6 -59 7.4 -68Z'

function Obi({ s, obi, cord }: { s: Season; obi: string; cord: string }) {
  const sun = PALETTE.light[s]
  const [lit, dim, deep] = [mix(obi, sun, 0.4), shade(obi, 0.72), shade(obi, 0.46)]
  const band = 'M-11 -70C-4 -67.4 4 -67.8 11.2 -70.6L10 -56.6C4 -54.2 -4 -54 -10.2 -56Z'
  if (s === 1) {
    return (
      <g strokeLinejoin="round">
        <path d={band} fill={obi} />
        <path d="M3 -68.4C6 -68.6 9 -69.6 11.2 -70.6L10 -56.6C8 -55.8 6 -55.2 3.6 -55ZM-10.6 -61C-4 -58.8 4 -59 10.6 -61.4L10.4 -59.6C4 -57.4 -4 -57.2 -10.4 -59.4Z" fill={dim} />
        {/* Laço bunko: duas alças que caem do nó, com a dobra de dentro escura. */}
        <path d="M-1 -53L-6.4 -42.6L-1.6 -41L1.4 -52ZM0.6 -53L5.4 -41.4L9 -43.6L3 -54Z" fill={dim} />
        <path d="M0 -66C-5 -72.4 -13.6 -72 -15.4 -66C-16.4 -60 -14.4 -54 -10.8 -51.4C-6.4 -53.4 -2.6 -58 0 -62ZM0 -66C5 -72.4 13.6 -72.6 15.4 -66.6C16.4 -60.6 14.6 -55 11 -52.4C6.6 -54.4 2.6 -58.6 0 -62Z" fill={obi} />
        <path d="M0 -66C-5 -72.4 -13.6 -72 -15.4 -66C-10.6 -69.4 -5 -67.8 0 -64ZM0 -66C4 -71.4 10 -72.8 13.4 -70.4C9 -70 4 -67.4 0 -64Z" fill={lit} />
        <path d="M-10.8 -51.4C-6.4 -53.4 -2.6 -58 0 -62C-4.4 -59.6 -10.6 -57 -13.6 -56C-13 -54 -12 -52.4 -10.8 -51.4ZM15.4 -66.6C16.4 -60.6 14.6 -55 11 -52.4C6.6 -54.4 2.6 -58.6 0 -62C6 -59.8 12.6 -60 15.4 -66.6Z" fill={dim} />
        <path d={pleats([[[-1, -64], [-6, -66], [-12, -64], 0.5], [[-1, -63], [-6, -61], [-11, -56], 0.5], [[1, -64], [6, -66], [12.4, -65], 0.5], [[1, -63], [6, -61], [11, -57], 0.5]])} fill={deep} />
        <path d="M-2.4 -67.4Q0 -68.8 2.6 -67.4L3 -60.6Q0 -59 -2.8 -60.6Z" fill={obi} />
        <path d="M-2.4 -67.4Q0 -68.8 2.6 -67.4L2.6 -65.8Q0 -67 -2.5 -65.8Z" fill={lit} />
        <path d="M-12.6 -66.4l1.6 -1M-11.6 -61l1.8 -0.8M-7.6 -58.6l1.4 -1M8 -68l1.8 0.2M11 -62.6l1.8 -0.2M8 -58.8l1.4 0.4" stroke={cord} strokeWidth="0.8" strokeLinecap="round" />
      </g>
    )
  }
  return (
    <g strokeLinejoin="round">
      <path d={band} fill={shade(obi, 0.88)} />
      <path d="M8.4 -69.6L11.2 -70.6L10 -56.6L8 -55.8ZM-10.2 -56C-4 -54 4 -54.2 10 -56.6L9.8 -54.8C4 -52.4 -4 -52.2 -10 -54.2Z" fill={deep} opacity="0.7" />
      {/* Tare, a ponta que sobra embaixo, e o tambor (taiko) abaulado sobre a almofada. */}
      <path d="M-6.8 -56.6H6.6L6.2 -49.6Q0 -48.2 -6.4 -49.6Z" fill={dim} />
      <path d="M-6.4 -51L6.3 -51" stroke={cord} strokeWidth="0.6" />
      <path d="M-8.6 -73.4C-6 -76.6 6 -77 8.8 -74C9.6 -69 9.6 -62 8.8 -56.8C5 -54.4 -5 -54.2 -8.6 -56.4C-9.4 -62 -9.4 -69 -8.6 -73.4Z" fill={obi} />
      <path d="M-8.6 -73.4C-6 -76.6 6 -77 8.8 -74C4 -74.6 -4 -74.4 -8.8 -71.6ZM-8.6 -73.4C-9.4 -69 -9.4 -62 -8.6 -56.4L-6.6 -55.6C-7.4 -62 -7.4 -68 -6.4 -74.6Z" fill={lit} />
      <path d="M5.4 -75.8C7 -75.4 8.2 -74.8 8.8 -74C9.6 -69 9.6 -62 8.8 -56.8C7.6 -56 6.2 -55.4 4.6 -55.2C6.2 -61 6.4 -69 5.4 -75.8ZM-8.8 -58.6C-4 -56.6 4 -56.8 9 -59L8.8 -56.8C5 -54.4 -5 -54.2 -8.6 -56.4Z" fill={dim} />
      {/* Brocado: losangos de folhas em fiadas, que se achatam nas bordas do tambor. */}
      <path d={[-70.6, -67, -60.4].map((y, j) => [-6.4, -3.4, 0, 3.4, 6.4].map((x, i) => (i + j) % 2 ? '' : `M${num(x)} ${num(y - 1.5)}l${num(1.7 - Math.abs(x) * 0.12)} 1.5l${num(-1.7 + Math.abs(x) * 0.12)} 1.5l${num(-1.7 + Math.abs(x) * 0.12)} -1.5Z`).join('')).join('')} fill={mix(obi, cord, 0.6)} />
      <path d="M-7.6 -65.4Q0 -63.8 7.8 -65.8M-7.6 -68.8Q0 -67.4 7.8 -69.2M-7.4 -61.8Q0 -60 7.6 -62.2" fill="none" stroke={deep} strokeWidth="0.35" opacity="0.8" />
      <path d="M-11 -63C-4 -60.4 4 -60.6 10.8 -63.6" fill="none" stroke={shade(cord, 0.5)} strokeWidth="2.2" />
      <path d="M-11 -63.6C-4 -61 4 -61.2 10.8 -64.2" fill="none" stroke={cord} strokeWidth="1.7" />
      <path d="M-11 -63.6C-4 -61 4 -61.2 10.8 -64.2" fill="none" stroke={shade(cord, 0.66)} strokeWidth="1.7" strokeDasharray="0.4 1.1" />
    </g>
  )
}

/** Cabeça em perfil perdido, voltada para a direita: a nuca, a orelha, a curva da face e o coque baixo. */
function Head({ s, hair = HAIR.base, flower = ['#FFFFFF', '#F4C8D8', '#E8481E', '#D8283A'][s] }: { s: Season; hair?: string; flower?: string }) {
  const petals = (c: Pt, r: number) => [0, 72, 144, 216, 288].map((a) => `M${pt(c)}L${pt([c[0] + Math.sin((a * Math.PI) / 180) * r, c[1] - Math.cos((a * Math.PI) / 180) * r])}`).join('')
  return (
    <g className="fi-life-head" strokeLinecap="round">
      <path d="M-3.4 -91C-3 -87 -3.8 -83.6 -5.2 -81.4Q0 -76.6 5.4 -82C4.2 -84.4 4 -87 4.8 -89.4Z" fill={SKIN.base} />
      <path d="M0.6 -88C1.4 -84.4 1 -81.4 0.4 -79C2.4 -79.4 4.2 -80.6 5.4 -82C4.2 -84.4 4 -87 4.8 -89.4Z" fill={SKIN.shade} opacity="0.75" />
      <path d="M-2.6 -87.4C-2.6 -85 -3.2 -83 -4 -81.6" fill="none" stroke={SKIN.lit} strokeWidth="1" />
      {/* Face: têmpora, a ponta dos cílios, a maçã e o queixo. */}
      <path d="M3 -103C6 -102.6 7.8 -100.4 8 -97.8C8.4 -96.4 9.2 -95 9 -93.4C8.8 -90.6 7 -88.4 4.6 -87.8C2.4 -87.8 1 -90 1 -93Z" fill={SKIN.base} />
      <path d="M4.6 -87.8C2.4 -87.8 1 -90 1 -93C2.6 -90.4 5 -89.6 8.2 -90.6C7.4 -89 6.2 -88.2 4.6 -87.8Z" fill={SKIN.shade} opacity="0.8" />
      <path d="M7 -98.4L9 -98M7.4 -100.4Q8 -100.8 8.4 -100.2" fill="none" stroke={HAIR.base} strokeWidth="0.55" />
      <ellipse cx="6.8" cy="-93.8" rx="1.7" ry="1.2" fill="#E88A78" opacity="0.45" />
      <path d="M-7.2 -96C-8 -102.4 -4.6 -107.4 0.6 -107.6C5 -107.6 7.4 -104.6 7.8 -101C6.4 -100.4 5.6 -99 5.6 -96.6C5.4 -93.4 4.6 -91 3 -89.4C1.6 -90 0.4 -88.6 -0.4 -87.6C-1.8 -89.4 -3.6 -89.2 -4.6 -89.6C-6.2 -91.2 -7 -93.4 -7.2 -96Z" fill={hair} />
      {/* Orelha com a hélice e o brinco de luz. */}
      <path d="M3.4 -98C5.4 -99.2 6.4 -97 5.8 -95C5.4 -93.6 4.6 -92.6 3.8 -93C3 -93.8 2.8 -96.8 3.4 -98Z" fill={SKIN.base} />
      <path d="M4 -97.2C5.2 -97.4 5.4 -96 4.8 -94.6" fill="none" stroke={SKIN.shade} strokeWidth="0.5" />
      <path d="M-6.4 -98C-6 -102.6 -3.4 -105.8 0.4 -106.2M-5.6 -92.4C-5 -91 -4 -90.2 -3 -89.8M2 -105.8C4.4 -105.2 6 -103.6 6.6 -101.6M-0.8 -89.6C-0.2 -91 0.4 -91.8 1.4 -92.4M3 -91C3.4 -92 3.6 -92.6 3.6 -93.4" fill="none" stroke={HAIR.sheen} strokeWidth="0.5" />
      {/* Coque: rolo baixo, com as voltas e o reflexo em arco. */}
      <path d="M-7.4 -98.4C-7.8 -103 -4 -105 -0.6 -104.4C3 -103.8 4.6 -100.6 3.4 -97.4C2.2 -94 -1 -92.8 -3.8 -93.6C-6 -94.2 -7.2 -96 -7.4 -98.4Z" fill={HAIR.deep} />
      <path d="M-7 -98.8C-7.2 -102.6 -4 -104.2 -1 -103.6C2 -103 3.4 -100.4 2.4 -97.8C1.4 -95.2 -1.2 -94.4 -3.6 -95C-5.6 -95.6 -6.8 -97 -7 -98.8Z" fill={hair} />
      <path d="M-5.8 -99.4C-5.4 -102 -3 -103 -0.8 -102.4M-4.6 -98.8C-4 -100.8 -2.2 -101.4 -0.6 -100.8C0.8 -100.2 1 -98.6 0.2 -97.4M-3 -98.4C-2.4 -99.4 -1.4 -99.4 -0.8 -98.8M-5.6 -97.6C-4.8 -96.2 -3.2 -95.8 -1.8 -96" fill="none" stroke={HAIR.sheen} strokeWidth="0.55" />
      <path d="M-5.6 -100.8C-4.8 -102.4 -3 -103 -1.4 -102.8" fill="none" stroke="#B9A6B2" strokeWidth="0.6" />
      <path d="M-2.8 -88.8q-0.6 1.8 0 3.2M2.4 -89.4q0.8 1.6 0.4 3.2M-0.2 -87.8l0.2 1.6" fill="none" stroke={HAIR.base} strokeWidth="0.3" />
      <path d="M-1 -101.6L7.4 -106.4" stroke={PALETTE.gold[s]} strokeWidth="0.9" />
      <path d={`${petals([5, -105.2], 1.6)}${petals([7.4, -104], 1.3)}`} stroke={flower} strokeWidth="1.5" />
      <path d="M5 -105.2h0.1M7.4 -104h0.1" stroke={PALETTE.gold[s]} strokeWidth="0.8" />
      <path d="M7.6 -102.8v3.4M8.6 -103.4v4.4" stroke={PALETTE.gold[s]} strokeWidth="0.4" />
    </g>
  )
}

export function Woman({ s, look = WIFE[s] }: { s: Season; look?: Look }) {
  const { cloth, lining, obi, cord, prints, parasol, flower, hair, bag = !parasol } = look
  const [dark, deep, lit] = [shade(cloth, 0.72), shade(cloth, 0.5), mix(cloth, PALETTE.light[s], 0.5)]
  const sole = s === 1 ? '#8A6240' : '#C8A274'
  return (
    <g strokeLinejoin="round">
      {/* Zōri (no verão, geta): o calcanhar sobe e mostra a sola na passada. */}
      {[-4.6, 5.4].map((x, k) => (
        <g key={x} className="fi-life-foot" style={{ animationDelay: k ? '-0.86s' : '0s' }}>
          <path d={`M${x - 3.6} 0.6H${x + 3.6}L${x + 3.4} ${s === 1 ? 1.6 : 2.6}H${x - 3.4}Z${s === 1 ? `M${x - 2.8} 1.4h1.4v1.8h-1.4ZM${x + 1.4} 1.4h1.4v1.8h-1.4Z` : ''}`} fill={sole} />
          <path d={`M${x - 2.6} 0.8C${x - 3.4} -2 ${x - 2.4} -4.6 ${x - 2} -9H${x + 2}C${x + 2.4} -4.6 ${x + 3.4} -2 ${x + 2.6} 0.8Q${x} 1.6 ${x - 2.6} 0.8Z`} fill={s === 1 ? SKIN.base : '#F8F6F0'} />
          <path d={`M${x + 0.8} -9H${x + 2}C${x + 2.4} -4.6 ${x + 3.4} -2 ${x + 2.6} 0.8L${x + 0.8} 1.2Z`} fill={s === 1 ? SKIN.shade : '#A9A6BC'} opacity="0.7" />
          <path d={`M${x - 3} -0.4Q${x} -2.6 ${x + 3} -0.4`} fill="none" stroke={cord} strokeWidth="0.8" />
          <path className="fi-life-sole" style={{ animationDelay: k ? '-0.86s' : '0s' }} d={`M${x - 3.2} 1.2C${x - 3.6} -3.4 ${x + 3.6} -3.4 ${x + 3.2} 1.2Q${x} 3.6 ${x - 3.2} 1.2Z`} fill="#6A4632" opacity="0" />
        </g>
      ))}
      <g className="fi-life-trunk">
      <g className="fi-life-hem">
        <path d="M6 -2.4C8 -8 9.6 -14 9.8 -20L11.6 -20C11 -13 11.4 -8 12.8 -3.2C10.6 -1.8 8.4 -1.4 6 -2.4Z" fill={lining} />
        <path d={SKIRT} fill={cloth} />
        <path d="M-9.4 -58C-12.8 -49 -13.6 -39 -12.2 -27C-11 -17 -10.2 -9 -10.2 -2L-6.6 -0.7C-7.4 -14 -10 -26 -9.6 -38C-9.4 -46 -8 -52 -6 -57Z" fill={lit} opacity="0.7" />
        <path d="M-9.4 -58C-12.8 -49 -13.6 -39 -12.2 -27L-10.8 -27C-12 -38 -11.2 -49 -8 -57.6Z" fill={PALETTE.light[s]} opacity="0.5" />
        <path d="M2 -57C6.4 -45 6 -32 4.6 -20C4 -12 4.2 -6 5 -1C8 -1.8 10 -3 11.8 -4.2C10.6 -14 11 -25 11.6 -35C12 -45 10.6 -54 9 -58Z" fill={dark} opacity="0.55" />
        <path d="M7.6 -56C9.6 -44 8.6 -30 8 -20C7.6 -13 8.2 -7 9.4 -3C10.4 -3.4 11.2 -3.8 11.8 -4.2C10.6 -14 11 -25 11.6 -35C12 -45 10.6 -54 9 -58Z" fill={deep} opacity="0.4" />
        {/* Estampa antes das pregas, para a sombra delas correr por cima das flores. */}
        <path d={PRINT[s].sprig} fill="none" stroke={mix(deep, prints[1], 0.3)} strokeWidth="0.55" opacity="0.8" />
        {prints.map((ink, k) => <path key={ink} d={PRINT[s].skirt[k]} fill={ink} />)}
        {/* Pregas: saem do obi, repuxam no quadril de apoio e quebram atrás do joelho. */}
        <path d={pleats([[[-7, -56], [-7.6, -44], [-3, -33], 0.9], [[-3, -55.6], [-2.4, -44], [1.6, -36], 0.8], [[6.4, -56], [4.6, -46], [0.4, -40], 0.9], [[8.8, -54], [8, -44], [4.4, -36], 0.8], [[-10.6, -30], [-6, -25], [0, -24.6], 0.9], [[10.8, -27], [6, -22], [1.6, -21.6], 0.9], [[-9.8, -17], [-5, -13], [-1, -13.4], 0.7], [[1.4, -36], [2.4, -20], [0.8, -1], 1], [[6, -19], [7.6, -11], [6.6, -2], 0.8], [[-6.4, -22], [-7.4, -11], [-5.6, -1], 0.7]])} fill={deep} opacity="0.5" />
        <path d={pleats([[[-8.4, -54], [-9.4, -44], [-5.4, -34], 0.7], [[-1.6, -55], [-0.8, -46], [3, -39], 0.6], [[-9.8, -28], [-5.6, -23.4], [-1, -23], 0.6], [[0, -34], [0.8, -20], [-0.6, -2], 0.6]])} fill={lit} opacity="0.75" />
        <path d="M0.4 -55C1.6 -40 2 -20 1.4 -0.6" fill="none" stroke={deep} strokeWidth="0.35" opacity="0.8" />
        <path d="M-10.2 -2C-6.6 -0.2 -2 0.4 1.6 -0.4C5.4 -1 9.2 -2.4 11.8 -4.2" fill="none" stroke={lining} strokeWidth="0.8" />
      </g>
      <path d={TORSO} fill={cloth} />
      <path d="M-9.6 -56C-11 -62 -11.8 -69 -11 -75.4C-10.4 -80 -8 -83 -4.6 -84.6L-2.6 -82.6C-7.6 -78 -8 -66 -6.6 -56Z" fill={lit} opacity="0.65" />
      <path d="M3.4 -83.6L5 -85.6C8.8 -84 10.8 -80.6 11.2 -76C11.8 -69 10.6 -62 9.4 -56H5C7.4 -65 7.4 -76 3.4 -83.6Z" fill={dark} opacity="0.6" />
      <path d={pleats([[[0.2, -79], [0.8, -74], [0, -69], 0.4], [[-7, -80], [-5.4, -75], [-6.6, -70], 0.6], [[7.4, -80], [6, -75], [7, -70], 0.6], [[-3.6, -79.6], [-4.4, -76], [-7.8, -73], 0.4], [[4, -80], [5, -76.4], [8.4, -74], 0.4]])} fill={deep} opacity="0.55" />
      <Obi s={s} obi={obi} cord={cord} />
      {/* Braço direito dobrado: leva a bolsinha (kinchaku) ou o cabo do guarda-sol. */}
      {bag && (
        <g className="fi-life-arm" style={{ transformOrigin: '10px -80px', animationDelay: '-0.86s' }}>
          <path d="M17 -46C16.6 -42 16.8 -39 16.6 -36.6M18.4 -46C18.6 -42 17.8 -39 17.6 -36.6" fill="none" stroke={cord} strokeWidth="0.6" />
          <path d="M14.6 -36.4C12.4 -33.4 11.8 -28.6 14 -26.6C16 -25.4 19 -25.6 20.6 -27C22 -29.4 21 -33.6 19 -36.4Q16.8 -35.4 14.6 -36.4Z" fill={obi} />
          <path d="M17.6 -35.8L19 -36.4C21 -33.6 22 -29.4 20.6 -27C19.4 -26 18 -25.7 16.6 -25.8C18.6 -28.6 18.8 -32.6 17.6 -35.8Z" fill={shade(obi, 0.6)} />
          <path d="M14 -38.6Q16.8 -36.4 19.6 -38.6L19 -36.2Q16.8 -35 14.6 -36.2Z" fill={mix(obi, '#FFFFFF', 0.4)} />
        </g>
      )}
      <g className="fi-life-arm" style={{ transformOrigin: '10px -80px', animationDelay: '-0.86s' }}>
        <path d={BENT} fill={cloth} />
        <path d="M6 -84.4C11.4 -84 15 -80 17.2 -73.6C18.8 -69 20.6 -66 20.2 -62.4C19.4 -58 18.6 -52 18.8 -45C18.8 -41.6 16 -40.2 13.4 -40.8C15.8 -48 15.6 -58 14.8 -66C13.6 -73 10.4 -80 6 -84.4Z" fill={dark} opacity="0.62" />
        <g transform="scale(-1 1) translate(2.8 -2.4)">{prints.map((ink, k) => <path key={ink} d={PRINT[s].sleeve[k]} fill={ink} opacity="0.82" />)}</g>
        <path d={pleats([[[17.6, -65], [13, -62], [9.6, -65], 0.9], [[17.8, -62], [14.4, -55], [14.6, -46], 0.9], [[8.6, -78], [11.4, -72], [11.4, -65], 0.8], [[11.8, -58], [12.6, -50], [11.6, -43], 0.6]])} fill={deep} opacity="0.65" />
        <path d="M18.9 -52C18.6 -48.6 18.7 -46 18.8 -45C18.8 -42.6 17.6 -41.2 16 -40.8" fill="none" stroke={lining} strokeWidth="0.7" />
      </g>
      <g className="fi-life-arm" style={{ transformOrigin: '-10px -80px' }}>
        <Hand x={-19.8} y={-46.6} d={-1} />
        <path d={SLEEVE} fill={cloth} />
        <path d="M-6 -83.6C-11.4 -82.8 -15 -79 -17.2 -72.4C-19.2 -66 -20.4 -59 -20.8 -52L-21.4 -41.6L-18.6 -38.2C-18.4 -50 -17 -64 -12.6 -73C-10.6 -77 -8.4 -80.4 -6 -83.6Z" fill={lit} opacity="0.65" />
        <path d="M-11.6 -39.8C-11.2 -49 -10.4 -58 -7.4 -67L-9.6 -68C-13 -58 -14.4 -48 -14.4 -38.4Z" fill={dark} opacity="0.6" />
        {prints.map((ink, k) => <path key={ink} d={PRINT[s].sleeve[k]} fill={ink} />)}
        <path d={pleats([[[-17.4, -70], [-14, -66], [-9, -68], 0.8], [[-18.4, -64], [-14.6, -61.4], [-10.4, -63], 0.6], [[-15.6, -62], [-17.2, -52], [-16.4, -41], 0.9], [[-9.4, -80], [-12.6, -76], [-13.6, -70], 0.7], [[-12.4, -56], [-13.4, -48], [-13, -41], 0.6]])} fill={deep} opacity="0.55" />
        <path d="M-20.8 -53L-21.4 -41.6C-21.3 -39.4 -20 -38.2 -18.4 -37.9L-19.4 -41L-19.6 -52.6Z" fill={lining} />
        <path d="M-20.3 -51.6L-20.6 -42.4L-19.6 -41.4L-19.7 -52Z" fill={deep} opacity="0.7" />
      </g>
      {/* A gola (eri) cai para trás e deixa ver a nuca; por dentro, o branco do haneri. */}
      <path d="M-7.4 -84.4C-5 -76.6 5 -76.4 7.6 -85.4L5.6 -86C3.4 -80 -3.6 -80 -5.4 -85Z" fill={deep} />
      <Head s={s} hair={hair} flower={flower} />
      <path d="M-6.4 -85C-4.4 -78 4.6 -78 6.6 -85.8L5.8 -86C3.6 -79.6 -3.6 -79.6 -5.6 -85.2Z" fill="#FFFFFF" />
      <path d="M-8 -84.2C-5.6 -75.6 5.6 -75.4 8.2 -85.2L6.4 -85.8C4.2 -77.4 -4.2 -77.4 -6.3 -84.9Z" fill={cloth} />
      <path d="M-8 -84.2C-6.6 -79.4 -3.6 -77.2 0 -77L0 -78.6C-3.2 -78.8 -5.4 -81 -6.3 -84.9Z" fill={lit} />
      {s === 3 && <Shawl />}
      {parasol && <Wagasa s={s} />}
      </g>
    </g>
  )
}

/** Mão que sai da manga, relaxada: o dorso, o polegar e os dedos em leque curto. d é o lado do polegar. */
export const Hand = ({ x, y, d }: { x: number; y: number; d: 1 | -1 }) => (
  <g transform={`translate(${x} ${y}) scale(${d} 1)`} strokeLinecap="round">
    <path d="M-1.6 -4C-1.8 -1 -2.4 1 -2 3.2C-1.8 5 -1.4 6.8 -0.6 8.2C-0.2 8.8 0.4 8.6 0.6 8C1.2 8.4 1.6 7.8 1.6 7C2.2 5 2.4 2.6 2 0.6L1.7 -4Z" fill={SKIN.base} />
    <path d="M-1.8 0.6C-3 1.8 -3.4 3.6 -3 5.2C-2.6 5.8 -2 5.4 -1.9 4.6L-1.2 2.6Z" fill={SKIN.base} />
    <path d="M0.8 -4H1.7L2 0.6C2.4 2.6 2.2 5 1.6 7C1.4 8 1 8.2 0.7 8C1 4 1 0 0.8 -4Z" fill={SKIN.shade} opacity="0.75" />
    <path d="M-0.9 4.4L-0.6 7.6M0.2 4.2L0.5 7.4M1.1 4L1.3 6.6M-1.7 2.4L-1.9 4.2" stroke={SKIN.shade} strokeWidth="0.4" />
  </g>
)

/** Estola de lã clara do inverno, que cobre os ombros e cai em pontas desiguais. */
const Shawl = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M-6.8 -86C-14.4 -83.4 -18.6 -75 -20 -64C-14 -59.4 -8 -64.6 -2 -62.4S11 -59.6 19.8 -64.6C18.6 -75.6 15 -84 7 -87C4.4 -80.6 -4 -80 -6.8 -86Z" fill="#F4EFEA" />
    <path d="M7 -87C15 -84 18.6 -75.6 19.8 -64.6C15.6 -62.2 11 -61.6 6.4 -61.6C11.4 -68 11 -78 3.4 -82.6C5 -83.4 6.4 -85 7 -87Z" fill="#A49EB8" opacity="0.65" />
    <path d={pleats([[[-8, -82], [-13, -75], [-14.6, -63], 1], [[-3.6, -80.6], [-6.6, -73], [-7, -63.4], 0.9], [[1, -80.6], [2, -72], [0.6, -62], 1], [[5.4, -82], [8.8, -74], [7.6, -61.6], 1], [[9, -82], [14.6, -74], [14.8, -62.6], 0.9]])} fill="#A9A3BC" opacity="0.8" />
    <path d={pleats([[[-9.8, -82], [-15, -74], [-16.8, -64], 0.7], [[-5, -80.6], [-8.6, -72], [-9.4, -63.6], 0.6], [[-0.4, -80.4], [-0.6, -72], [-1.8, -62.6], 0.6]])} fill="#FFFFFF" />
    <path d={Array.from({ length: 16 }, (_, k) => `M${num(-19 + k * 2.5)} ${num(-62.8 + Math.sin(k * 1.1) * 1.2)}l${num((k - 8) * 0.08)} 4`).join('')} stroke="#E8E0DC" strokeWidth="0.8" />
  </g>
)

/** Wagasa apoiado no ombro: varetas de bambu, papel oleado que a luz atravessa e, no inverno, a neve na coroa. */
const HUB: Pt = [9, -130]
const RIBS = Array.from({ length: 19 }, (_, k): Pt => {
  const a = ((k / 18) * 2 - 1) * 1.5
  return [HUB[0] + Math.sin(a) * 38, -105 + Math.cos(a) * 8 - Math.sin(a) * 2.6]
})
const rib = (p: Pt, k = 1): string => {
  const [x, y] = [HUB[0] + (p[0] - HUB[0]) * k, HUB[1] + (p[1] - HUB[1]) * k]
  return `Q${pt([(HUB[0] + x) / 2 + (x - HUB[0]) * 0.18, HUB[1] + (y - HUB[1]) * 0.3])} ${pt([x, y])}`
}
const PANELS = RIBS.slice(1).map((b, k) => {
  const a = RIBS[k]
  return `M${pt(HUB)}${rib(a)}Q${pt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.3])} ${pt(b)}Q${pt([(HUB[0] + b[0]) / 2 + (b[0] - HUB[0]) * 0.18, HUB[1] + (b[1] - HUB[1]) * 0.3])} ${pt(HUB)}Z`
})
// Anel pintado no papel, entre dois raios da copa.
const ring = (k0: number, k1: number) => {
  const curve = (k: number) => RIBS.map((p) => pt([HUB[0] + (p[0] - HUB[0]) * (k + 0.06), HUB[1] + (p[1] - HUB[1]) * k * 0.94]))
  return `M${curve(k0).join('L')}L${curve(k1).reverse().join('L')}Z`
}
function Wagasa({ s }: { s: Season }) {
  const ink = s === 1 ? '#F3E3C2' : '#B62E28'
  const glow = s === 1 ? '#FFF9E6' : '#F0705A'
  const tones = [mix(ink, glow, 0.75), mix(ink, glow, 0.35), ink, shade(ink, 0.82), shade(ink, 0.64)]
  const zone = (k: number) => Math.min(4, Math.floor(((k + 1) / PANELS.length) * 5))
  return (
    <g strokeLinecap="round">
      <path d="M10.4 -82L9.2 -128" stroke="#4A3428" strokeWidth="1.5" />
      <path d="M10 -82L8.9 -118" stroke="#B88E62" strokeWidth="0.5" />
      {/* Avesso na sombra, com as varetas de apoio que abrem do cubo. */}
      <path d={`M${RIBS.map(pt).join('L')}Q${HUB[0]} -108 ${pt(RIBS[0])}Z`} fill={shade(ink, 0.42)} />
      <path d={RIBS.filter((_, k) => k % 2).map((p) => `M9.4 -112L${pt([HUB[0] + (p[0] - HUB[0]) * 0.8, p[1] - 1])}`).join('')} stroke={mix(ink, '#C8A070', 0.5)} strokeWidth="0.4" />
      <g opacity="0.94">{tones.map((tone, i) => <path key={tone} d={PANELS.filter((_, k) => zone(k) === i).join('')} fill={tone} />)}</g>
      {/* A cabeça e a contraluz aparecem através do papel. */}
      <path d="M-8 -101C-8 -107 -4 -110.6 0.6 -110.6S9 -107 9 -101C4 -98.6 -3 -98.8 -8 -101Z" fill="#3A2420" opacity="0.2" />
      <path d={`M${pt(HUB)}${rib(RIBS[2])}L${pt(RIBS[6])}Q-2 -122 ${pt(HUB)}Z`} fill="#FFFFFF" opacity="0.18" />
      <path d={ring(0.7, 0.82)} fill={s === 1 ? '#C8443E' : '#F6E8D8'} opacity="0.85" />
      <path d={ring(0.93, 0.965)} fill={shade(ink, 0.6)} opacity="0.7" />
      <path d={RIBS.map((p) => `M${pt(HUB)}${rib(p)}`).join('')} fill="none" stroke={shade(ink, 0.5)} strokeWidth="0.4" opacity="0.85" />
      <path d={RIBS.map((p) => `M${pt(p)}l${num((p[0] - HUB[0]) * 0.03)} 1.2`).join('')} stroke="#5A3E2C" strokeWidth="0.8" />
      <path d="M6 -129.4C6.6 -132 7.8 -133.6 9 -134C10.2 -133.6 11.4 -132 12 -129.4Q9 -127.8 6 -129.4Z" fill="#2A1E22" />
      <path d="M7 -130.6Q7.8 -132.6 8.8 -133" fill="none" stroke="#8A7A80" strokeWidth="0.5" />
      {s === 3 && (
        <g>
          <path d="M-22 -112C-18 -120 -6 -131 6 -135.6C10 -137 14 -135.6 18 -132.6C28 -127 36 -119 40 -113C32 -118 27 -113 20 -117S7 -111.6 0 -114S-14 -108.6 -22 -112Z" fill={SNOW} />
          <path d="M40 -113C32 -118 27 -113 20 -117S7 -111.6 0 -114S-14 -108.6 -22 -112L-18.6 -115C-12 -112.6 -6 -118 2 -117.4C9 -115.6 14 -121 21 -120.4C28 -118 34 -120 40 -113Z" fill={SNOW_SHADE} />
        </g>
      )}
    </g>
  )
}
/** Contorno que a projeta no chão; o guarda-sol tem a sua sombra. */
export const WOMAN_CAST = 'M-10 0C-14 -30 -10 -48 -14 -40L-21 -40C-20 -66 -14 -82 -5 -86C-10 -98 -4 -108 2 -108S11 -96 5 -86C14 -84 21 -66 19 -42L11 -42C12 -28 11 -10 12 -2Z'
export const PARASOL_CAST = 'M-30 -106C-20 -122 0 -132 9 -132S38 -122 48 -106C30 -94 -12 -94 -30 -106Z'
