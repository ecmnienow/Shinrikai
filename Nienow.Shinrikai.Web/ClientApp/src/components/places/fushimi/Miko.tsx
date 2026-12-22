import { mix } from '../fluelen/draw'
import { HAIR, pleats, SKIN } from './cloth'
import { PALETTE, type Season } from './layout'

/**
 * A miko que varre, de perfil para a direita e olhos na vassoura: um pé adiante, o tronco inclinado, a mão direita em cima
 * do cabo e a esquerda embaixo. O corpo acompanha a varrida; braços, mangas e vassoura giram pelo ombro.
 */
const [WHITE, FOLD, COOL] = ['#FBF9F4', '#B4B9D0', '#8388A8']
const [RED, RED_LIT, RED_DIM, RED_DEEP] = ['#D2321E', '#F2653F', '#9C2216', '#64140F']

const HAKAMA = 'M-8.6 -57.4C-11.6 -48 -14.4 -30 -16.2 -4.4C-11 -1 -4 -0.4 0.4 -1.8C6 0.4 13.4 0 18.4 -3C16.4 -22 13.4 -42 9.4 -57.4Z'

function Hakama() {
  return (
    <g>
      <path d={HAKAMA} fill={RED} />
      <path d="M-8.6 -57.4C-11.6 -48 -14.4 -30 -16.2 -4.4C-14.4 -3.2 -12.4 -2.4 -10.4 -1.8C-10 -22 -7.6 -42 -4.6 -57.4Z" fill={RED_LIT} opacity="0.85" />
      <path d="M4.4 -57.4C8 -42 10.4 -22 11.6 -0.8C14 -1.2 16.4 -1.8 18.4 -3C16.4 -22 13.4 -42 9.4 -57.4Z" fill={RED_DIM} opacity="0.8" />
      {/* Vão entre as duas pernas, com o joelho da frente empurrando o pano. */}
      <path d="M1.6 -40C-0.4 -26 -0.8 -12 0.4 -1.8C2.4 -1 4 -0.6 5.4 -0.6C3.4 -12 2.4 -26 1.6 -40Z" fill={RED_DEEP} opacity="0.8" />
      <path d="M5 -40C8.8 -34 9.6 -26 8.6 -18C7 -24 6 -32 5 -40Z" fill={RED_LIT} opacity="0.6" />
      {/* Pregas: cada uma com o fundo escuro e o vinco aceso do lado do sol. */}
      <path d={pleats([[[-6, -56], [-9.4, -30], [-11, -2.2], 1.4], [[-3, -56], [-5.4, -30], [-6, -1.2], 1.5], [[0, -56], [-1.6, -40], [-2.4, -20], 1], [[3.4, -56], [6, -40], [8, -0.4], 1.3], [[6.4, -56], [10.6, -34], [13.4, -1], 1.2]])} fill={RED_DEEP} opacity="0.62" />
      <path d="M-7.6 -53C-10.8 -36 -12.8 -20 -13.4 -3.4M-4.4 -53C-7 -36 -8.4 -20 -8.6 -2.4M-1.4 -52C-3.2 -36 -3.8 -20 -3.4 -2M2.6 -52C4.6 -36 5.8 -20 6.6 -1.4M5.6 -52C8.8 -36 10.4 -20 11 -1.6M8.4 -52C12 -36 14 -20 15.6 -3" fill="none" stroke={RED_LIT} strokeWidth="0.5" opacity="0.85" />
      <path d="M-16.2 -4.4C-11 -1 -4 -0.4 0.4 -1.8C6 0.4 13.4 0 18.4 -3" fill="none" stroke={RED_DEEP} strokeWidth="0.7" />
      <path d="M-16 -6.4C-11 -3 -4 -2.4 0.2 -3.8C6 -1.6 13.2 -2 18.2 -5" fill="none" stroke={RED_LIT} strokeWidth="0.4" strokeDasharray="1 0.8" opacity="0.7" />
      {/* Fenda lateral: aparece o branco do kosode. */}
      <path d="M-1.6 -55C-3.4 -51 -4 -47 -3.4 -42C-1.4 -46 0 -50 0.6 -55Z" fill={WHITE} />
      <path d="M-0.6 -55C-1.8 -51 -2.6 -47 -3.4 -42C-1.4 -46 0 -50 0.6 -55Z" fill={FOLD} />
      {/* Cós em três voltas e o laço da frente. */}
      <path d="M-9.4 -60.4C-3 -58.4 4 -58.6 9.8 -60.8L10 -55.4C4 -53.2 -4 -53.2 -9.6 -55.2Z" fill="#BC2A1A" />
      <path d="M-9.4 -60.4C-3 -58.4 4 -58.6 9.8 -60.8L9.9 -59.4C4 -57.2 -3 -57 -9.4 -59Z" fill={RED_LIT} />
      <path d="M-9.5 -57.4C-3 -55.4 4 -55.6 9.9 -57.6" fill="none" stroke={RED_DEEP} strokeWidth="0.45" />
      <path d="M8.6 -58C11.4 -62.4 15.8 -61.6 15.4 -58.8C15 -56.4 11.4 -55.8 9 -56.6C11.6 -54 14.4 -53.4 13.8 -51.4C12.4 -49.8 9.4 -52.4 8.2 -55.6Z" fill={RED} />
      <path d="M8.4 -56C10.6 -50 11.6 -44 11.4 -37.4L13.6 -37.8C13.6 -45 12 -51 9.8 -56.6Z" fill={RED_LIT} />
      <path d="M7.6 -55.6C8.6 -49 8.6 -43 7.8 -38.4L9.8 -37.8C10.6 -44 10 -50 9 -56Z" fill={RED_DIM} />
      <path d="M9.8 -58C11.6 -60 13.6 -60.6 14.4 -59.4" fill="none" stroke={RED_DEEP} strokeWidth="0.45" />
      <path d="M7.6 -58.6L10 -58.8L10.2 -55.4L7.8 -55.2Z" fill={RED} stroke={RED_DEEP} strokeWidth="0.35" />
    </g>
  )
}

/** Rosto quase de perfil, pálpebras baixas; o cabelo cai pelas costas, preso no papel branco (takenaga). */
function Head({ s }: { s: Season }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Rabo comprido: volume, brilho em faixa e pontas aparadas. */}
      <path d="M-7 -92C-11.6 -84 -13.4 -72 -13 -60C-12.8 -52 -12.6 -47 -13.4 -42.6C-11 -41 -8 -41.6 -6 -43.4C-5 -52 -5 -62 -4.4 -70C-3.8 -78 -2 -84 0.4 -88Z" fill={HAIR.base} />
      <path d="M-3 -88C-6 -80 -7.4 -70 -7.6 -60C-7.8 -53 -7.6 -47 -8 -42C-7.2 -42.4 -6.6 -42.8 -6 -43.4C-5 -52 -5 -62 -4.4 -70C-3.8 -78 -2 -84 0.4 -88Z" fill={HAIR.deep} />
      <path d="M-11 -76C-12 -68 -12 -60 -11.8 -50M-9.4 -76C-10.4 -68 -10.4 -58 -10.4 -46M-7.6 -76C-8.8 -66 -8.8 -56 -9 -46" fill="none" stroke={HAIR.sheen} strokeWidth="0.5" />
      <path d="M-11.8 -71C-12.2 -67 -12.2 -64 -12 -60" fill="none" stroke="#B9A6B2" strokeWidth="0.8" />
      <path d="M-1.4 -92C-1.4 -88.6 -2 -86.6 -3 -84.8L4.4 -82.6C4.6 -85 4.8 -87 5.4 -88.6Z" fill={SKIN.shade} />
      <path d="M-1.4 -92C-1.4 -88.6 -2 -86.6 -3 -84.8L0 -83.8C0.2 -86.8 0.6 -89 1.6 -91Z" fill={SKIN.base} />
      <path d="M-2.6 -99C-2 -104 6.6 -105.4 8.8 -100.6C9.4 -99.2 9.2 -98 9.4 -97C9.8 -96 10.8 -95 11 -94.2C11 -93.6 10.2 -93.6 9.9 -93.4C9.8 -92.8 10.2 -92.4 10.1 -91.9C9.8 -91.6 10 -91.2 9.8 -90.8C9.4 -90.4 9.4 -89.8 9 -89C8 -87.4 5.4 -87 3 -88C-0.6 -90 -2.6 -94 -2.6 -99Z" fill={SKIN.base} />
      <path d="M3 -88C5.4 -87 8 -87.4 9 -89C6.4 -88.8 3.6 -90.6 2.2 -94.4C0.4 -93.4 0.8 -90 3 -88Z" fill={SKIN.shade} opacity="0.55" />
      <ellipse cx="6.8" cy="-93" rx="1.7" ry="1.1" fill="#EC9080" opacity="0.4" />
      <path d="M6.2 -96.6Q7.4 -95.4 9 -96.4M6.4 -96.2L5.8 -95.8" fill="none" stroke={HAIR.deep} strokeWidth="0.65" />
      <path d="M5.8 -99.4Q7.2 -100.4 8.8 -99.6" fill="none" stroke={HAIR.sheen} strokeWidth="0.5" />
      <path d="M8.9 -92Q9.6 -92.3 10.1 -91.9Q9.6 -91.2 9 -91.3Z" fill="#C64A42" />
      <path d="M9.4 -94.2Q9.9 -93.7 10.2 -93.7" fill="none" stroke={SKIN.shade} strokeWidth="0.4" />
      <path d="M8.9 -101C9 -106.4 1.6 -108.8 -3.6 -106.4C-8.6 -104 -10 -97.6 -8.6 -91.6C-7.6 -88.4 -4.4 -86.6 -1.6 -88C0.2 -89.6 0.8 -92 1 -94C1.6 -98 4.8 -99.6 8.9 -101Z" fill={HAIR.base} />
      <path d="M1.4 -96.6C2.8 -97.6 3.8 -96 3.4 -94.2C3 -92.8 2 -92 1.4 -92.6C0.8 -93.6 0.8 -95.8 1.4 -96.6Z" fill={SKIN.base} />
      <path d="M1.9 -95.6Q2.9 -95.4 2.3 -93.6" fill="none" stroke={SKIN.shade} strokeWidth="0.4" />
      {/* Franja e a mecha lateral (bin), cortada na altura do queixo. */}
      <path d="M8.9 -101C6 -100.4 3 -99 2 -96.6C3.4 -95 4.6 -91 4.2 -87.4L2.6 -87.6C2.6 -91 1.6 -94 0 -96C0.6 -100 4.4 -102.4 8.9 -101Z" fill={HAIR.deep} />
      <path d="M-7.6 -100C-6.6 -104 -3.4 -106 0 -106M-7.6 -96C-7 -101 -3.8 -103.8 0.6 -104.2M-6.6 -92.4C-6.4 -97.4 -3.6 -101 1.4 -102.4M-4.6 -90C-4.4 -95 -2.6 -98.4 1.6 -100.4M4 -105.4C6 -104.8 7.6 -103.6 8.2 -102.2" fill="none" stroke={HAIR.sheen} strokeWidth="0.45" />
      <path d="M-7 -101.4C-5.6 -104.4 -3 -105.6 -0.4 -105.4" fill="none" stroke="#C4B2BC" strokeWidth="0.8" />
      <path d="M-10 -89.4L-4.4 -86.4L-7 -77.6L-12.6 -79.4Z" fill="#FFFFFF" />
      <path d="M-6 -87.2L-4.4 -86.4L-7 -77.6L-9 -78.2Z" fill={FOLD} />
      <path d="M-10.8 -86.6L-5.4 -84.2M-12 -82.2L-6.4 -80" stroke={RED} strokeWidth="0.8" />
      <path d="M-8 -85.4C-11 -88.8 -13.6 -87 -12.4 -85.2S-9.6 -84.4 -8 -85.4C-6.6 -83 -7.4 -80.6 -8.6 -79.6" fill="none" stroke={RED} strokeWidth="0.7" />
      {s === 0 && <path d="M-1.6 -104.6l1.6 -1.2l1.6 1.2l-1 1.8h-1.4Z" fill="#F8C8D8" />}
      {s === 0 && <path d="M0 -104h0.1" stroke={PALETTE.gold[s]} strokeWidth="0.9" />}
    </g>
  )
}

/** Quatro dedos por cima do cabo e o polegar do outro lado. */
const Grip = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) rotate(-18)`} strokeLinecap="round">
    <path d="M-3.6 -2.6C-1.6 -3.8 1.6 -3.6 2.4 -2C3 0 2.8 2.4 1.8 3.6C0 4.6 -2.4 4 -3.6 2.4Z" fill={SKIN.base} />
    <path d="M-2.4 -3C-1.4 -5 0.6 -5.6 1.6 -4.8C2 -3.8 0.8 -3 -0.4 -2.2Z" fill={SKIN.base} />
    <path d="M-3.6 2.4C-2.4 4 0 4.6 1.8 3.6C2.4 2.8 2.7 1.8 2.8 0.6C1.4 2.4 -1.4 2.8 -3.6 1.2Z" fill={SKIN.shade} opacity="0.7" />
    <path d="M-0.4 -1.6L2.6 -1.4M-0.6 0L2.8 0.3M-0.6 1.6L2.5 2" stroke={SKIN.shade} strokeWidth="0.4" />
  </g>
)

// Ramos de bambu do takebōki: abrem do nó e arrastam as pontas no chão.
const TWIGS = Array.from({ length: 15 }, (_, k) => {
  const x = 19 + k * 1.75
  return { d: `M${(29.4 + k * 0.32).toFixed(1)} -17Q${((29.4 + k * 0.32 + x) / 2 + 1).toFixed(1)} -9 ${x.toFixed(1)} ${(1.8 - ((k * 7) % 5) * 0.5).toFixed(1)}`, k }
})
const Broom = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M10.6 -78L31.4 -16" stroke="#7E5E2C" strokeWidth="2.3" />
    <path d="M10.2 -78L31 -16.4" stroke="#DDBE7A" strokeWidth="1" />
    <path d="M14.6 -67.6l2.2 -0.8M19.6 -52.6l2.2 -0.8M24.4 -38l2.2 -0.8M28 -27.4l2.2 -0.8" stroke="#5E431E" strokeWidth="0.7" />
    <path d="M29 -17.4C26 -11 21.4 -5 18.4 1.2C26 3.2 37 3 44.4 0.6C40 -6 36.6 -12 34.4 -18.4Z" fill="#6E5028" />
    {['#4C3518', '#B48E50', '#8C6A36'].map((ink, i) => <path key={ink} d={TWIGS.filter(({ k }) => k % 3 === i).map((t) => t.d).join('')} stroke={ink} strokeWidth="0.8" />)}
    <path d="M28.6 -17.2L34.8 -18.8M28 -14.8L35.2 -16.6M27 -12.2L36 -14.4" stroke="#E0C48A" strokeWidth="0.9" />
  </g>
)

// Manga larga: nasce no ombro, dobra no cotovelo e pende do antebraço.
const FAR_SLEEVE = 'M4 -78C10 -76 16.6 -69 21.4 -60.6L18.8 -55.4C17.4 -48 16 -42 14 -37.4C10.4 -38.4 8.6 -42 8 -48C7 -58 4 -68 4 -78Z'
const NEAR_SLEEVE = 'M-3.6 -82.6C2 -84 6 -80.4 7.6 -76C9.4 -72 12.4 -70 16 -69.4L15.6 -63.4C14.6 -54 12.6 -45.4 9.4 -38.4C4.8 -38.6 1.2 -42 0.4 -49C-0.4 -55.4 -2.8 -60 -5 -66C-7 -72 -7 -79.6 -3.6 -82.6Z'

export function Miko({ s }: { s: Season }) {
  const warm = mix(WHITE, PALETTE.light[s], 0.2)
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[[-9.6, 1], [8, 1.6]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-4.4 1.4Q3 2.8 10 1L9.4 -0.6H-4Z" fill="#7A3A2A" />
          <path d="M-4 -0.4H9.4" stroke="#E0C090" strokeWidth="0.8" />
          <path d="M-3.4 -0.6C-4 -4 -2 -7 0 -8H5C5 -5 8.6 -3.4 9 -0.8Z" fill="#FFFFFF" />
          <path d="M-3.4 -0.6C-1 -2 5 -2.4 9 -0.8ZM2.6 -8H5C5 -5 6.4 -3.8 7.8 -2.6C5 -3.4 3 -5 2.6 -8Z" fill={FOLD} />
          <path d="M1.4 -0.6Q4 -4.6 7.4 -1.6" fill="none" stroke={RED} strokeWidth="0.9" />
        </g>
      ))}
      <g className="fi-life-lean">
        <Hakama />
        {/* Tronco inclinado, com o pano solto acima do cós (ohashori). */}
        <path d="M-9.6 -59.6C-12 -68 -11.4 -78 -6 -84.6C-2 -87.6 3 -86.6 6.4 -83.4C10.4 -78 11.6 -68 10 -60C4 -57.6 -4 -57.4 -9.6 -59.6Z" fill={WHITE} />
        <path d="M-9.6 -59.6C-12 -68 -11.4 -78 -6 -84.6L-3.4 -85.8C-7 -78 -7.4 -68 -5.4 -58.6Z" fill={warm} />
        <path d="M3 -58.4C6.4 -66 7 -75 4 -85C5 -84.6 5.8 -84 6.4 -83.4C10.4 -78 11.6 -68 10 -60C8 -59.2 5.6 -58.6 3 -58.4Z" fill={FOLD} opacity="0.7" />
        <path d={pleats([[[-9.4, -61], [-6, -65], [-6.8, -72], 0.8], [[-5.4, -59.6], [-3, -63], [-3, -68], 0.7], [[0, -59.4], [2, -63], [5.6, -67], 0.7], [[5.4, -60], [7.6, -64], [9.6, -67], 0.7], [[-9.6, -63.4], [-4, -60.6], [1, -61.4], 0.7]])} fill={COOL} opacity="0.55" />
        <g className="fi-sweep">
          <path d={FAR_SLEEVE} fill={FOLD} />
          <path d={pleats([[[7, -70], [11, -62], [17, -58], 1], [[9.4, -58], [11.6, -50], [12.4, -41], 1]])} fill={COOL} opacity="0.8" />
          <path d="M18.8 -55.4C17.4 -48 16 -42 14 -37.4" fill="none" stroke={RED} strokeWidth="0.7" />
          <path d="M18.4 -60L22 -55.6L20.4 -52.6L16.6 -56.6Z" fill={SKIN.shade} />
          <Broom />
          <Grip x={21} y={-52.4} />
        </g>
        {/* Golas: a branca de baixo, a vermelha e a do kosode, cruzadas sobre o peito. */}
        <path d="M0.6 -87C4 -83 7 -78.4 8.4 -72.6L10 -76C8.4 -81 6 -84.6 3.4 -87Z" fill="#FFFFFF" />
        <path d="M-1 -87.4C3 -82.6 6.4 -77.4 7.8 -70.6L8.8 -73.6C7.4 -79 4.4 -84 0.8 -87.6Z" fill={RED} />
        <path d="M-3 -87.4C1.4 -82 5 -76 6.6 -67.4L8.2 -70.8C6.8 -77.6 3.4 -82.8 -0.8 -87.8Z" fill="#FFFFFF" stroke={FOLD} strokeWidth="0.35" />
        <g className="fi-life-nod"><Head s={s} /></g>
        {s === 3 && (
          <g>
            {/* Inverno: agasalho curto acolchoado, em gomos. */}
            <path d="M-10.8 -65C-12.4 -76 -9 -86 -3 -88C2 -87 6.8 -83 8.8 -76C9.8 -72 10 -68 9.4 -64.4C3 -61.4 -5 -61.6 -10.8 -65Z" fill="#EFE7EA" />
            <path d="M2 -86.4C6 -83.6 8 -79 8.8 -76C9.8 -72 10 -68 9.4 -64.4C7 -63.2 4 -62.6 1.4 -62.4C5 -70 5.4 -79 2 -86.4Z" fill={FOLD} opacity="0.8" />
            <path d="M-11.4 -69.6Q-1 -65.6 9.8 -69.4M-11.2 -74.6Q-1 -70.8 9 -75M-9.8 -79.8Q-1 -76.4 7 -80" fill="none" stroke={COOL} strokeWidth="0.5" opacity="0.8" />
          </g>
        )}
        <g className="fi-sweep">
          <path d="M13 -69L18 -70L18.6 -65L14 -62.8Z" fill={SKIN.base} />
          <Grip x={16.4} y={-66.6} />
          <path d={NEAR_SLEEVE} fill={WHITE} />
          <path d="M-3.6 -82.6C2 -84 6 -80.4 7.6 -76C9.4 -72 12.4 -70 16 -69.4L15.8 -67C10 -67.4 6.4 -70 4 -74.4C2 -78.6 -1 -80.6 -5.4 -79.6Z" fill={warm} />
          <path d="M15.6 -63.4C14.6 -54 12.6 -45.4 9.4 -38.4C6.6 -38.6 4.2 -39.8 2.6 -42C7.4 -47 10 -54 9.6 -62C11.6 -62.4 13.6 -62.8 15.6 -63.4Z" fill={FOLD} opacity="0.75" />
          <path d={pleats([[[-4.6, -75], [0, -67], [8, -64], 1.1], [[-2, -80], [3, -71], [10, -67.6], 0.8], [[1.6, -58], [4.6, -51], [4.4, -42], 1.1], [[6, -62], [8, -54], [6.4, -44], 0.9], [[-4.4, -66], [-1, -61.6], [3.4, -61], 0.8]])} fill={COOL} opacity="0.6" />
          <path d="M15.6 -63.4C14.6 -54 12.6 -45.4 9.4 -38.4" fill="none" stroke={RED} strokeWidth="0.8" />
          <path d="M14.4 -61C13.4 -53 11.6 -46 9 -40.4" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
          {/* Cordão vermelho que arremata a boca da manga. */}
          <path d="M14.9 -58.6l-1 3.4l1 0.4M13 -50.4l-1.2 3.4l1 0.4" fill="none" stroke={RED} strokeWidth="0.6" />
        </g>
      </g>
    </g>
  )
}
export const MIKO_CAST = 'M-15 0C-14 -26 -11 -50 -12 -60C-14 -84 -10 -108 0 -108S12 -92 8 -84C16 -78 22 -66 22 -56L40 -4L18 -2L16 -40C16 -26 17 -12 18 0Z'
