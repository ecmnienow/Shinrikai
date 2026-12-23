import type { Season } from '../layout'
import { Gourd } from './gear'
import { NONNO, SKIN, type Cloth } from './wardrobe'

/**
 * O nonno que toma o chimarrão, sentado de frente, em centímetros, com o assento a 44 do chão e o meio do corpo em x = 0. O
 * braço de cá (à direita da tela) é articulado no cotovelo: leva a cuia à boca e volta, e a cuia gira ao contrário para
 * ficar sempre de pé. A volta dura 16 s, no compasso da nonna (Caxias.css, cx-mate-*).
 */
const HAIR = ['#F2F0EA', '#CFCBC2', '#98938A']

const Leg = ({ x, dir, cloth: [lit, mid, dark, deep] }: { x: number; dir: number; cloth: Cloth }) => (
  <g transform={`translate(${x} 0) scale(${dir} 1)`}>
    {/* Bota de cano alto, com o vinco do tornozelo e o salto. */}
    <path d="M-7 -33L-6.5 -9Q-8 -5 -7.5 -1.5L-7 0H7.5Q10 -1 9.5 -4Q8 -8 6 -10L6.5 -33Z" fill="#3A241A" />
    <path d={dir > 0 ? 'M5 -33L5.5 -10Q8 -7 8.5 -3.5Q6 -5 3 -8L2.5 -33Z' : 'M-6.5 -32L-6 -9Q-7.5 -5 -7 -2Q-4 -4 -3.5 -9L-3.5 -32Z'} fill="#1E110C" opacity="0.8" />
    <path d={dir > 0 ? 'M-6 -31L-5.5 -10Q-7 -5 -6.5 -2Q-4 -5 -3.5 -10L-3.5 -31Z' : 'M5.5 -31L5 -11Q7.5 -8 8.5 -4Q6 -5 3 -9L3 -31Z'} fill="#8A5C40" opacity="0.85" />
    <path d="M-6 -12Q0 -9.5 6 -12M-5.5 -15Q0 -13 5.5 -15" fill="none" stroke="#1E110C" strokeWidth="0.7" opacity="0.7" />
    <path d="M-7.5 -1.8Q1 -0.5 9.5 -2.5L9 0H-7Z" fill="#17100C" />
    <path d="M-5 -3.5Q0 -2.2 5.5 -4" fill="none" stroke="#C49A78" strokeWidth="0.6" opacity="0.6" />
    {/* Bombacha: larga no joelho, franzida em cima da bota. */}
    <path d="M-15 -58C-20 -52 -19 -40 -14 -33C-10 -29 -8 -29 -7 -28.5H7C9 -29 13 -30 15 -34C19 -42 18 -53 12 -58Z" fill={mid} />
    <path d={dir > 0 ? 'M-15 -58C-20 -52 -19 -40 -14 -33L-9 -30C-13 -40 -13 -50 -7 -57Z' : 'M12 -58C18 -53 19 -42 15 -34L10 -30.5C13 -40 13 -50 6 -57Z'} fill={lit} opacity="0.85" />
    <path d={dir > 0 ? 'M12 -58C18 -53 19 -42 15 -34C13 -30 9 -29 7 -28.5L2 -29C8 -36 9 -48 5 -58Z' : 'M-15 -58C-20 -52 -19 -40 -14 -33C-11 -29 -8 -29 -7 -28.5L-2 -29C-8 -36 -10 -48 -7 -58Z'} fill={dark} />
    <path d="M-8 -52Q-2 -46 6 -50M-10 -44Q-2 -38 9 -43M-11 -37Q-3 -32 11 -36M-6 -33L-6.5 -29M-1 -32V-28.5M4 -32.5L4.5 -29" fill="none" stroke={deep} strokeWidth="0.8" strokeLinecap="round" opacity="0.6" />
    <path d="M-7.5 -30.5H7.5V-28H-7.5Z" fill={dark} />
  </g>
)

/** Rosto de frente, um pouco virado para a nonna; o chapéu vem por cima. */
const Head = ({ hat }: { hat: 'felt' | 'straw' | 'beret' }) => (
  <g className="cx-mate-sip">
    <path d="M-5 -111L-6 -101Q0 -97 6 -101L5 -111Z" fill={SKIN.shade} />
    <path d="M-5 -110L-5.7 -102Q-3 -100 -1 -100L-1 -109Z" fill={SKIN.mid} />
    {/* Orelhas e o cabelo branco do lado. */}
    <path d="M-9.5 -124C-12.5 -125 -12.5 -117 -9 -116.5ZM9.5 -124C12.3 -125 12.3 -117 9 -116.5Z" fill={SKIN.mid} />
    <path d="M-10.5 -122.5Q-11.3 -119.5 -9.5 -118M10.4 -122.5Q11.2 -119.5 9.5 -118" fill="none" stroke={SKIN.deep} strokeWidth="0.6" />
    <path d="M-9 -127C-10 -120 -8.7 -112.5 -5 -109C-2 -106.5 2.5 -106.5 5.3 -109C8.8 -112.5 10 -120 9 -127C7 -133 -7 -133 -9 -127Z" fill={SKIN.mid} />
    <path d="M-9 -127C-10 -120 -8.7 -112.5 -5 -109L-3 -108C-6.5 -113 -7 -121 -5.5 -128Z" fill={SKIN.light} />
    <path d="M9 -127C10 -120 8.8 -112.5 5.3 -109C3.6 -107.5 1.4 -107 -0.5 -107.2C5 -110 6.5 -119 5 -129Z" fill={SKIN.shade} opacity="0.8" />
    <path d="M-9.4 -127C-10.2 -124 -10 -121.5 -9.4 -119.5L-7.6 -121L-7.4 -127ZM9.4 -127C10.2 -124 10 -121.5 9.4 -119.5L7.7 -121L7.5 -127Z" fill={HAIR[1]} />
    {/* Olhos semicerrados de quem aprecia, com as rugas do sorriso. */}
    <path d="M-6 -122.3Q-4 -124.2 -1.8 -122.3Q-4 -120.9 -6 -122.3ZM2 -122.3Q4.2 -124.2 6.2 -122.3Q4.2 -120.9 2 -122.3Z" fill="#FBF7F0" />
    <path d="M-3.7 -122.5h.1M4.3 -122.5h.1" stroke="#3A2A20" strokeWidth="1.9" strokeLinecap="round" />
    <path d="M-6.2 -122.3Q-4 -124.5 -1.6 -122.4M1.8 -122.4Q4.2 -124.5 6.4 -122.3" fill="none" stroke="#5A3624" strokeWidth="0.8" strokeLinecap="round" />
    <g className="cx-mate-bliss">
      <path d="M-6.4 -122.7Q-4 -125 -1.4 -122.7Q-4 -120.3 -6.4 -122.7ZM1.6 -122.7Q4.2 -125 6.6 -122.7Q4.2 -120.3 1.6 -122.7Z" fill={SKIN.mid} />
      <path d="M-6.2 -122.4Q-4 -120.9 -1.6 -122.4M1.8 -122.4Q4.2 -120.9 6.4 -122.4" fill="none" stroke="#5A3624" strokeWidth="0.8" strokeLinecap="round" />
    </g>
    <g className="cx-mate-blink"><path d="M-6.2 -122.5Q-4 -124.6 -1.6 -122.5Q-4 -120.7 -6.2 -122.5ZM1.8 -122.5Q4.2 -124.6 6.4 -122.5Q4.2 -120.7 1.8 -122.5Z" fill={SKIN.mid} /></g>
    <path d="M-7 -120.5l-1.3 0.8M-7 -121.5l-1.5 0M7.2 -120.5l1.2 0.8M7.2 -121.5l1.4 0M-5.5 -119.8Q-4 -119.2 -2.5 -119.7M2.6 -119.7Q4.2 -119.2 5.7 -119.8" fill="none" stroke={SKIN.deep} strokeWidth="0.45" opacity="0.7" strokeLinecap="round" />
    <path d="M-7.3 -124.9Q-4.8 -127.8 -1.6 -126L-1.8 -125Q-4.4 -126.3 -6.8 -124.1ZM1.8 -126Q5 -127.8 7.5 -124.9L7 -124.1Q4.6 -126.3 2 -125Z" fill={HAIR[0]} />
    {/* Nariz italiano, comprido, e as bochechas coradas. */}
    <path d="M-1 -123.5C-1.6 -120 -2.6 -118 -2.4 -116.6C-1.6 -115.3 2 -115.3 2.7 -116.6C2.9 -118 1.6 -120 1 -123.5Z" fill={SKIN.mid} />
    <path d="M0.7 -123C1 -120 2.7 -118 2.6 -116.6C2.2 -115.5 0.8 -115.3 0 -115.4C1.5 -117 0.8 -120 0.3 -123Z" fill={SKIN.shade} />
    <path d="M-1 -121.5Q-1.5 -119 -1.6 -117.4" fill="none" stroke="#FFE4CC" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M-7.5 -117.5a2.3 1.7 0 1 0 4.6 0a2.3 1.7 0 1 0 -4.6 0M3.4 -117.5a2.3 1.7 0 1 0 4.6 0a2.3 1.7 0 1 0 -4.6 0" fill={SKIN.blush} opacity="0.3" />
    {/* Boca e o bigode cheio por cima. */}
    <path d="M-2.8 -112.3Q0 -110 3 -112.4" fill="none" stroke={SKIN.deep} strokeWidth="1" strokeLinecap="round" />
    <path d="M0 -115.2C-3 -115.6 -5.6 -113.8 -7.2 -111.3C-5.4 -111.4 -4.7 -111.9 -3.9 -112.4C-2.4 -111.6 -0.9 -112.2 0 -113C1 -112.2 2.5 -111.6 4 -112.4C4.8 -111.9 5.6 -111.4 7.3 -111.3C5.7 -113.8 3 -115.6 0 -115.2Z" fill={HAIR[1]} />
    <path d="M0 -115.2C-3 -115.6 -5.6 -113.8 -7.2 -111.3C-5 -112 -3 -113.8 -0.3 -113.9Z" fill={HAIR[0]} />
    <path d="M-1 -114.4Q-3 -114 -4.7 -112.6M1 -114.4Q3 -114 4.9 -112.6M0 -114.9V-113.3" fill="none" stroke={HAIR[2]} strokeWidth="0.45" strokeLinecap="round" />
    <path d="M-3 -109.5Q0 -108.3 3 -109.5" fill="none" stroke={SKIN.shade} strokeWidth="0.6" strokeLinecap="round" />
    {hat === 'beret' ? <Beret /> : <Hat straw={hat === 'straw'} />}
  </g>
)
const Beret = () => (
  <g>
    <path d="M-10.5 -127C-14 -130 -13.5 -137 -5 -139C4 -141 15 -138 14.5 -132C14 -129 11.5 -127.5 10 -126.5Q0 -130 -10.5 -127Z" fill="#23283A" />
    <path d="M-10.5 -127C-14 -130 -13.5 -137 -5 -139C-1 -139.8 3 -139.6 6 -139C-3 -137.5 -8 -133 -8 -128Z" fill="#4A5474" />
    <path d="M-10.5 -127.2Q0 -130.5 10.2 -126.7L10 -124.9Q0 -128.3 -10.3 -125.3Z" fill="#141826" />
    <path d="M1 -139.9l0.6 -2" stroke="#23283A" strokeWidth="1.2" strokeLinecap="round" />
  </g>
)
const Hat = ({ straw }: { straw: boolean }) => {
  const [lit, mid, dark, band] = straw ? ['#F6E2AE', '#DDBC74', '#A98444', '#7A2E28'] : ['#7E6A58', '#564438', '#33271F', '#1C1512']
  return (
    <g>
      <path d="M-9 -127Q0 -122.5 9 -127L8.5 -123.8Q0 -121 -8.5 -123.8Z" fill="#3A2418" opacity="0.35" />
      <path d="M-9.5 -129C-10 -138 -7.5 -143 -3 -142.3Q0 -140.8 3 -142.3C7.5 -143 10 -138 9.5 -129Z" fill={mid} />
      <path d="M-9.5 -129C-10 -138 -7.5 -143 -3 -142.3C-6 -139 -6.2 -134 -5.5 -128.3Z" fill={lit} />
      <path d="M9.5 -129C10 -138 7.5 -143 3 -142.3C5.5 -139 5.5 -133 4.5 -128Z" fill={dark} opacity="0.8" />
      <path d="M-9.7 -132.5Q0 -129.5 9.7 -132.5L9.5 -128.5Q0 -125.5 -9.5 -128.5Z" fill={band} />
      <path d="M-19 -130.5C-12 -133 -10 -130.5 -9.5 -129.5Q0 -126 9.5 -129.5C10 -130.5 12 -133 19 -130.5C15 -126.5 8 -123.9 0 -123.9C-8 -123.9 -15 -126.5 -19 -130.5Z" fill={mid} />
      <path d="M-19 -130.5C-12 -133 -10 -130.5 -9.5 -129.5Q-5 -127.9 0 -127.7L-1 -124.8C-8 -124.9 -15 -127.3 -19 -130.5Z" fill={lit} opacity="0.9" />
      <path d="M-19 -130.5C-14 -126.3 -8 -123.9 0 -123.9C8 -123.9 15 -126.5 19 -130.5C14 -127.5 7 -125.3 0 -125.3C-7 -125.3 -14 -127.5 -19 -130.5Z" fill={dark} />
      {straw && <path d="M-8.5 -136Q0 -133.5 8.5 -136M-7.5 -139Q0 -137 7.5 -139M-15 -129.5Q0 -124.5 15 -129.5M-6 -141.5L-7.5 -130M-2 -141L-2.5 -127.5M2 -141L2.5 -127.5M6 -141.5L7.5 -130" fill="none" stroke="#A98444" strokeWidth="0.45" opacity="0.7" />}
    </g>
  )
}

const Torso = ({ s }: { s: Season }) => {
  const { shirt, vest } = NONNO[s]
  return (
    <g>
      <path d="M-6 -104C-13 -103 -18 -101 -19.5 -96L-17 -56H17L19.5 -96C18 -101 13 -103 6 -104Q0 -100 -6 -104Z" fill={shirt[1]} />
      <path d="M-6 -104C-13 -103 -18 -101 -19.5 -96L-17 -56H-8C-11 -72 -11 -90 -6 -104Z" fill={shirt[0]} />
      <path d="M6 -104C13 -103 18 -101 19.5 -96L17 -56H8C12 -72 12 -90 6 -104Z" fill={shirt[2]} opacity="0.85" />
      <path d="M-13 -66Q-8 -62 -3 -65M13 -68Q8 -64 3 -67M0 -98V-58M-14 -80Q-10 -78 -8 -80" fill="none" stroke={shirt[3]} strokeWidth="0.7" opacity="0.65" strokeLinecap="round" />
      <path d="M0 -92h.1M0 -84h.1M0 -76h.1M0 -68h.1" stroke="#6A6A66" strokeWidth="1.3" strokeLinecap="round" />
      {vest ? (
        <g>
          <path d="M-9 -103.5C-14 -102.5 -17.5 -100.5 -19 -96L-17.5 -55H-4C-3.5 -70 -4 -88 -9 -103.5Z" fill={vest[1]} />
          <path d="M-13 -102C-16 -101 -18 -99 -19 -96L-17.5 -55H-13C-14.5 -72 -15 -88 -13 -102Z" fill={vest[0]} />
          <path d="M9 -103.5C14 -102.5 17.5 -100.5 19 -96L17.5 -55H4C3.5 -70 4 -88 9 -103.5Z" fill={vest[2]} />
          <path d="M-15 -72h7.5M7.5 -72h7.5" stroke={vest[3]} strokeWidth="1.3" />
          <path d="M-9 -103.5C-4 -88 -3.5 -70 -4 -55M9 -103.5C4 -88 3.5 -70 4 -55" fill="none" stroke={vest[3]} strokeWidth="0.7" />
          <path d="M-5 -84h.1M-4.7 -76h.1M-4.7 -68h.1" stroke="#D9B46A" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      ) : (
        // Suspensório, no verão.
        <path d="M-9 -103L-9.5 -57M9 -103L9.5 -57" fill="none" stroke="#5A3A26" strokeWidth="2.6" />
      )}
      {/* Guaiaca: o cinto largo de couro, com a fivela de prata. */}
      <path d="M-17.5 -60Q0 -56 17.5 -60L18 -53.5Q0 -49.5 -18 -53.5Z" fill="#5A351E" />
      <path d="M-17.5 -60Q0 -56 17.5 -60L17.6 -58.8Q0 -54.8 -17.6 -58.8Z" fill="#A87048" />
      <path d="M-4 -57.6H4V-51.6H-4Z" fill="#D9DDE0" />
      <path d="M-2.4 -56.2H2.4V-53H-2.4Z" fill="#7E888E" />
      <path d="M-13 -58.3v5M-9 -57.5v5M9 -57.5v5M13 -58.3v5" stroke="#E2BE86" strokeWidth="0.5" strokeDasharray="0.8 0.9" />
    </g>
  )
}
/** Lenço vermelho no pescoço, com o nó e as duas pontas. */
const Scarf = ({ cloth: [lit, mid, dark, deep] }: { cloth: Cloth }) => (
  <g>
    <path d="M-8.5 -104.5Q0 -99 8.5 -104.5L7 -99.5Q0 -94.5 -7 -99.5Z" fill={mid} />
    <path d="M-8.5 -104.5Q-4 -101.4 0 -101.3L-1 -97.3Q-5 -98 -7 -99.5Z" fill={lit} />
    <path d="M-1 -98.5L-6.5 -86.5L-1.5 -88.5L0.3 -97Z" fill={mid} />
    <path d="M1 -98.5L6 -85L0.5 -88L-0.3 -97Z" fill={dark} />
    <path d="M-2.7 -99.5Q0 -101.3 2.7 -99.5Q3 -96.3 0 -95.8Q-3 -96.3 -2.7 -99.5Z" fill={mid} />
    <path d="M-2.3 -99.3Q-0.5 -100.5 1 -100.2L-0.5 -97Z" fill={lit} />
    <path d="M-1.5 -96L-4.5 -89M1.5 -96L3.5 -89M-6 -102.5Q-3.5 -100.8 -2.5 -99" fill="none" stroke={deep} strokeWidth="0.55" opacity="0.7" />
  </g>
)
/** Pala (o poncho gaúcho) do inverno: cai dos ombros ao colo, com as listras e a franja. */
const Poncho = ({ cloth: [lit, mid, dark, deep] }: { cloth: Cloth }) => (
  <g>
    <path d="M-7 -105C-16 -103 -22 -99 -25 -90L-29 -57Q-14 -48 0 -49Q15 -48 29 -58L25 -90C22 -99 16 -103 7 -105Q0 -100 -7 -105Z" fill={mid} />
    <path d="M-7 -105C-16 -103 -22 -99 -25 -90L-29 -57Q-22 -52.5 -15 -50.5C-18 -68 -16 -90 -7 -105Z" fill={lit} />
    <path d="M7 -105C16 -103 22 -99 25 -90L29 -58Q22 -53 14 -50.5C18 -68 16 -90 7 -105Z" fill={dark} />
    <path d="M-27.5 -69Q0 -58 27.5 -70L28 -65.5Q0 -53.5 -28 -64.5Z" fill="#E6D3AE" />
    <path d="M-27.8 -67.2Q0 -56.2 27.8 -68" fill="none" stroke="#7A2E26" strokeWidth="1.3" />
    <path d="M-12 -98Q-17 -78 -16 -55M-4 -99Q-6 -76 -5 -51M6 -99Q9 -76 7 -51M14 -97Q20 -78 19 -54" fill="none" stroke={deep} strokeWidth="0.8" opacity="0.5" />
    <path d={Array.from({ length: 24 }, (_, i) => `M${-28 + i * 2.45} ${-56.5 + Math.sin((i / 23) * 3.14) * 7.5}v3.4`).join('')} stroke="#E6D3AE" strokeWidth="0.8" strokeLinecap="round" />
  </g>
)

/** A aba do pala que sobe com o antebraço, do cotovelo até perto do punho, com a listra e a franja na barra. */
const PonchoWing = ({ cloth: [, mid, dark, deep] }: { cloth: Cloth }) => (
  <g>
    <path d="M12 -88C20 -92 32 -90 41 -86L42 -64C32 -62 20 -61 13 -65C8 -72 8 -82 12 -88Z" fill={dark} />
    <path d="M12 -88C20 -92 32 -90 41 -86L41.4 -79C31 -82 20 -83 10 -80C10 -83 10.6 -86 12 -88Z" fill={mid} />
    <path d="M17 -86Q15 -76 18 -65M25 -88Q23 -76 25 -64" fill="none" stroke={deep} strokeWidth="0.8" opacity="0.5" />
    <path d="M35 -88.2L38.6 -87L39.4 -64.2L35.8 -63.4Z" fill="#E6D3AE" />
    <path d="M36.8 -87.6L37.6 -63.8" stroke="#7A2E26" strokeWidth="1.3" />
    <path d={Array.from({ length: 9 }, (_, i) => `M${41 + i * 0.12} ${-85.5 + i * 2.6}h3.4`).join('')} stroke="#E6D3AE" strokeWidth="0.9" strokeLinecap="round" />
  </g>
)

/** Mão fechada em volta da cuia: palma atrás, dedos na frente. */
const Fingers = () => (
  <g>
    <path d="M-7 1.5C-8 4 -7.2 7 -5 8C-2.5 9 1 9 3 7.6C4.5 6 4.5 3.5 3.5 2.3C1 3.7 -4 3.7 -7 1.5Z" fill={SKIN.mid} />
    <path d="M-7 1.5C-8 4 -7.2 7 -5 8L-3.5 8.3C-5.5 6.5 -5.5 4 -4.8 2.6Z" fill={SKIN.light} />
    <path d="M-6.8 3.6Q-3 5 1 4.4M-6.5 5.8Q-3 7 1.5 6.4" fill="none" stroke={SKIN.deep} strokeWidth="0.55" opacity="0.75" strokeLinecap="round" />
    <path d="M3.5 2.3C5.5 0.5 6.5 -1.5 5.8 -3C4.7 -3.7 3.5 -2 2.3 0.5Z" fill={SKIN.mid} />
  </g>
)

export const Nonno = ({ s }: { s: Season }) => {
  const { trousers, shirt, scarf, poncho, hat } = NONNO[s]
  const rolled = s === 1
  return (
    <g>
      <Leg x={13} dir={1} cloth={trousers} />
      <Leg x={-13} dir={-1} cloth={trousers} />
      <g className="cx-mate-breathe">
        <Torso s={s} />
        {/* Braço de lá, com a mão pousada no joelho. */}
        <path d="M-17 -101C-22 -99 -25 -92 -26.5 -84L-28 -73C-27 -69 -21 -69 -19.5 -73L-15 -90Z" fill={shirt[1]} />
        <path d="M-18.5 -100C-23 -98 -25.5 -91 -26.8 -83L-28 -73C-27.5 -71 -26 -70 -24.5 -70C-25 -80 -22.5 -92 -18.5 -100Z" fill={shirt[0]} />
        <path d="M-28 -74C-28.5 -69 -25 -66 -21 -62L-14.5 -56.5L-10.5 -60.5L-17 -68L-20 -74Z" fill={rolled ? SKIN.mid : shirt[1]} />
        <path d="M-28 -74C-28.5 -69 -25 -66 -21 -62L-16.5 -58.3L-15 -60C-20 -64 -24 -69 -25 -74Z" fill={rolled ? SKIN.light : shirt[0]} />
        {rolled && <path d="M-28.5 -76Q-24 -72.5 -19 -75L-19.3 -71.5Q-24 -69 -28.3 -72.5Z" fill={shirt[2]} />}
        <path d="M-15.5 -58.5C-14 -61.5 -10.5 -61.5 -8 -58.5L-5 -53.5C-5 -51.8 -6.5 -51.6 -7.5 -52.5C-7 -51 -8.5 -50 -9.8 -51C-10 -49.8 -11.5 -49.5 -12.5 -50.7C-14.5 -52 -16 -55 -15.5 -58.5Z" fill={SKIN.mid} />
        <path d="M-15.5 -58.5C-14.5 -60.7 -12.5 -61.2 -10.7 -60.6C-12.5 -58 -13 -54 -12 -51C-14.5 -52 -16 -55 -15.5 -58.5Z" fill={SKIN.light} />
        <path d="M-7.5 -52.5L-9.5 -56M-9.8 -51L-11.5 -54.5" stroke={SKIN.deep} strokeWidth="0.5" strokeLinecap="round" />
        {poncho && <Poncho cloth={poncho} />}
        <Scarf cloth={scarf} />
        <Head hat={hat} />
        {/* Braço da cuia: o ombro fica, o antebraço gira no cotovelo (23, -76). */}
        {!poncho && (
          <>
            <path d="M17 -101C22.5 -99 25.5 -92 27 -84L28 -75C27.5 -71 21 -70 18.5 -74L14 -90Z" fill={shirt[2]} />
            <path d="M15.5 -96C18 -92 19 -84 20 -75L18.5 -74L14 -90Z" fill={shirt[1]} />
            <path d="M19 -88Q23 -86 26 -88M19.5 -80Q23 -78 27 -80" fill="none" stroke={shirt[3]} strokeWidth="0.7" opacity="0.6" />
          </>
        )}
        <g className="cx-mate-arm">
          {poncho ? (
            // Só o punho da camisa sai de baixo do pala.
            <>
              <path d="M36 -80L44.5 -79.3L43.6 -72L36 -71.5Z" fill={shirt[1]} />
              <path d="M36 -80L44.5 -79.3L44.2 -77L36 -77.6Z" fill={shirt[0]} />
              <PonchoWing cloth={poncho} />
            </>
          ) : (
            <>
              <path d="M20 -81.5C17 -79 17.5 -73 21 -71.5L43 -72.5L44 -79L24 -82Z" fill={rolled ? SKIN.mid : shirt[1]} />
              <path d="M20 -81.5L24 -82L44 -79L43.7 -77L24 -78.5C20.5 -78 19.5 -75 20 -72.3C17.5 -74 17.3 -79 20 -81.5Z" fill={rolled ? SKIN.light : shirt[0]} />
              {!rolled && <path d="M40 -79.8L44.5 -79.3L43.6 -72L39.3 -72Z" fill={shirt[2]} />}
              {rolled && <path d="M20 -82.5L26.5 -82.5L25.5 -71L20 -71C16.5 -73.5 16.7 -80 20 -82.5Z" fill={shirt[2]} />}
            </>
          )}
          <path d="M43 -79.5C46 -81 50 -80 52 -77.5C53 -75 51.5 -72 48 -71.5L43 -72.5Z" fill={SKIN.mid} />
          <g transform="translate(51 -76)"><g className="cx-mate-level"><Gourd /><Fingers /></g></g>
        </g>
      </g>
    </g>
  )
}
