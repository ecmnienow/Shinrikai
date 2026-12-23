import { Batch, disc, rng } from '../draw'
import { Inks } from '../Inks'
import type { Season } from '../layout'
import { Flask } from './gear'
import { NONNA, SKIN, type Cloth } from './wardrobe'

/**
 * A nonna ao lado dele, com a térmica no colo: quando a cuia baixa, ela ergue o antebraço, inclina a garrafa e serve. Em
 * centímetros, sentada de frente, com o meio do corpo em x = 0; o antebraço gira no cotovelo (-16, -74).
 */
const HAIR = ['#D8CDBE', '#A8988A', '#6E6056']

// Florzinhas do vestido, presas ao caimento da saia.
const print = (color: string) => {
  const [r, b] = [rng(77), new Batch()]
  for (let i = 0; i < 46; i++) {
    const [y, k] = [-56 + r() * 30, r(-1, 1)]
    // No colo o tecido fica largo; do joelho para baixo, fecha.
    const x = k * (y < -42 ? 20 : 19 - (y + 42) * 0.1)
    for (let p = 0; p < 4; p++) b.add(color, disc([x + Math.cos(p * 1.57) * 0.8, y + Math.sin(p * 1.57) * 0.8], 0.6))
    b.add('#E8B43C', disc([x, y], 0.45))
  }
  return b.fills(0.9)
}

const Skirt = ({ s }: { s: Season }) => {
  const { dress: [lit, mid, dark, deep], print: flowers, apron, stockings } = NONNA[s]
  return (
    <g>
      {[-8.5, 8.5].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-4.2 -29L-3.3 -5H3.3L4.2 -29Z" fill={stockings} />
          <path d="M-4.2 -29L-3.3 -5H-1.3L-1.6 -29Z" fill="#FFFFFF" opacity="0.25" />
          <path d="M-4.2 -29H4.2L4 -23Q0 -20 -4 -23Z" fill="#1A1210" opacity="0.35" />
          <path d="M-4.6 -7C-6 -4 -6 -1 -5.2 0H5.6C6.3 -1.5 5.6 -4.5 4.4 -7Q0 -3.5 -4.6 -7Z" fill="#4A2A22" />
          <path d="M-4.6 -7C-5.8 -4 -6 -1.5 -5.4 -0.5C-3.5 -1.5 -3 -3.5 -3 -5.7Z" fill="#9A6A50" />
          <path d="M-5.2 -1H5.7V0.6H-5.2Z" fill="#1E120E" />
        </g>
      ))}
      {/* Do joelho para baixo: a saia cai mais estreita, na sombra do colo. */}
      <path d="M-22 -46C-21.5 -38 -19.5 -31 -18.5 -26Q-9 -21.5 0 -22.5Q10 -21.5 18.5 -26C19.5 -32 21.5 -39 22 -46Z" fill={dark} />
      <path d="M-22 -46C-21.5 -38 -19.5 -31 -18.5 -26Q-14 -23.7 -10 -22.9C-12.5 -31 -14 -39 -14 -46Z" fill={mid} />
      <path d="M-15 -42Q-14 -32 -12 -23.5M-5 -40Q-5 -30 -4.5 -22.7M6 -40Q6 -30 5 -22.7M15 -42Q14 -32 12.5 -23.6" fill="none" stroke={deep} strokeWidth="0.9" opacity="0.55" />
      <path d="M-18.7 -27.5Q-9 -23 0 -24Q10 -23 18.7 -27.5L18.5 -26Q10 -21.5 0 -22.5Q-9 -21.5 -18.5 -26Z" fill={deep} opacity="0.7" />
      {/* Colo: as duas coxas em escorço, acesas em cima, e a dobra escura embaixo do joelho. */}
      <path d="M-15 -60C-22 -58 -25 -51 -23.5 -45C-22 -40.5 -16 -39 -11 -39.5C-6 -40 -2 -41.5 0 -43.5C2 -41.5 6 -40 11 -39.5C16 -39 22 -40.5 23.5 -45C25 -51 22 -58 15 -60Z" fill={mid} />
      <path d="M-15 -60C-22 -58 -25 -51 -23.5 -45C-21 -48 -14 -49 -9 -48C-5 -47.2 -2 -46 0 -44.5L-1 -60Z" fill={lit} opacity="0.9" />
      <path d="M15 -60C22 -58 25 -51 23.5 -45C22 -40.5 16 -39 11 -39.5C6 -40 2 -41.5 0 -43.5C5 -46 9 -47 13 -47.5C17 -50 17 -56 12 -60Z" fill={dark} opacity="0.7" />
      <path d="M-23 -44C-20 -39.5 -13 -38.5 -8 -39.5C-4 -40.2 -1.5 -41.5 0 -43C1.5 -41.5 4 -40.2 8 -39.5C13 -38.5 20 -39.5 23 -44C21.5 -37 14 -35 8 -36C4 -36.7 1.5 -38 0 -39.5C-1.5 -38 -4 -36.7 -8 -36C-14 -35 -21.5 -37 -23 -44Z" fill={deep} opacity="0.55" />
      <Inks of={print(flowers)} />
      {apron && (
        <g>
          <path d="M-11.5 -41C-12 -35 -12 -31 -11.5 -28Q0 -23.5 11.5 -28C12 -32 12 -36 11.5 -41Q0 -36.5 -11.5 -41Z" fill="#D9D5C8" />
          <path d="M4 -38.7Q8 -39.3 11.5 -41C12 -36 12 -32 11.5 -28Q8 -26.5 4.5 -25.9Z" fill="#B4B0A4" />
          <path d="M-11.7 -30.5Q0 -26 11.7 -30.5" fill="none" stroke="#C4574E" strokeWidth="0.9" />
          <path d="M-12 -60C-14 -54 -14.5 -48 -13 -42.5Q-6 -40.5 0 -43Q6 -40.5 13 -42.5C14.5 -48 13.5 -54 11 -60Z" fill="#FBF7EC" />
          <path d="M11 -60C13.5 -54 14.5 -48 13 -42.5Q9.5 -41.5 6 -41.8C9.5 -48 9 -54 5.5 -60Z" fill="#CFCBC0" />
          <path d="M-13 -42.5Q-6 -40.5 0 -43Q6 -40.5 13 -42.5" fill="none" stroke="#A8A498" strokeWidth="0.9" />
          <path d="M-7 -57Q-9 -50 -7.5 -44M5 -57Q7 -50 6 -44M0 -56V-45" fill="none" stroke="#B8B4A8" strokeWidth="0.7" opacity="0.7" />
        </g>
      )}
    </g>
  )
}
const Bodice = ({ cloth: [lit, mid, dark, deep] }: { cloth: Cloth }) => (
  <g>
    <path d="M-5.5 -103C-11 -102 -15.5 -100 -17 -95L-14.5 -57H14.5L17 -95C15.5 -100 11 -102 5.5 -103Q0 -97 -5.5 -103Z" fill={mid} />
    <path d="M-5.5 -103C-11 -102 -15.5 -100 -17 -95L-14.5 -57H-7C-10 -72 -10 -90 -5.5 -103Z" fill={lit} />
    <path d="M5.5 -103C11 -102 15.5 -100 17 -95L14.5 -57H6.5C10.5 -72 10.5 -90 5.5 -103Z" fill={dark} />
    <path d="M-10 -83Q-5 -78.5 0 -82Q5 -78.5 10 -83M-12 -68Q-7 -65 -3 -67M12 -68Q7 -65 3 -67" fill="none" stroke={deep} strokeWidth="0.7" opacity="0.5" strokeLinecap="round" />
    <path d="M-6 -103.5Q0 -95.5 6 -103.5L7.5 -100.5Q0 -91.5 -7.5 -100.5Z" fill="#FBF7EC" />
    <path d="M-14.5 -60Q0 -56.5 14.5 -60L14.5 -56.5Q0 -53 -14.5 -56.5Z" fill={deep} opacity="0.7" />
  </g>
)
const Shawl = ({ cloth: [lit, mid, dark, deep] }: { cloth: Cloth }) => (
  <g>
    <path d="M-7 -104.5C-14 -103 -19.5 -99 -21 -91L-22 -77Q-14 -72 -8 -72L0 -86L8 -72Q15 -72 22 -78L21 -91C19.5 -99 14 -103 7 -104.5Q0 -98 -7 -104.5Z" fill={mid} />
    <path d="M-7 -104.5C-14 -103 -19.5 -99 -21 -91L-22 -77Q-18 -74 -14 -73C-15 -86 -13 -97 -7 -104.5Z" fill={lit} />
    <path d="M7 -104.5C14 -103 19.5 -99 21 -91L22 -78Q18 -75 13 -73.5C15 -86 13 -97 7 -104.5Z" fill={dark} />
    <path d="M-19 -84Q-11 -78 -5 -78M19 -84Q11 -78 5 -78M-17 -92Q-9 -86 -2 -88M17 -92Q9 -86 2 -88" fill="none" stroke={deep} strokeWidth="0.7" opacity="0.6" />
    <path d={[...Array(8)].map((_, i) => `M${-22 + i * 2} ${-76.5 + i * 0.6}v3.2M${22 - i * 2} ${-77 + i * 0.6}v3.2`).join('')} stroke={lit} strokeWidth="0.8" strokeLinecap="round" />
    <path d="M-2.5 -89a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0" fill="#D9B45A" />
  </g>
)

const Head = ({ cap }: { cap: Cloth | null }) => (
  <g className="cx-mate-watch">
    <path d="M-4.5 -110L-5 -100Q0 -95.5 5 -100L4.5 -110Z" fill={SKIN.shade} />
    <path d="M-4.5 -109L-4.9 -100.8Q-3 -99 -1 -98.6L-1 -108Z" fill={SKIN.mid} />
    {/* Cabelo preso, com o coque atrás. */}
    <path d="M3 -131C10 -134 14 -129 12 -124C10 -121 6 -122 3 -125Z" fill={HAIR[2]} />
    <path d="M-9.5 -118C-12 -126 -8 -133.5 0 -133.5C8 -133.5 12 -126 9.5 -118Z" fill={HAIR[1]} />
    <path d="M-9.2 -118.5C-8.5 -122.5 -9 -124 -8 -126C-4 -126.5 3 -126.5 8 -124.5C8.8 -122.5 8.5 -121 9 -118.5C9.3 -113 6.5 -107.5 3.5 -106Q0 -104.7 -3.5 -106C-6.5 -107.5 -9.4 -113 -9.2 -118.5Z" fill={SKIN.mid} />
    <path d="M-9.2 -118.5C-8.5 -122.5 -9 -124 -8 -126L-4.5 -126.3C-6.5 -119 -6 -111 -3 -106C-6.5 -107.5 -9.4 -113 -9.2 -118.5Z" fill={SKIN.light} />
    <path d="M8 -124.5C8.8 -122.5 8.5 -121 9 -118.5C9.3 -113 6.5 -107.5 3.5 -106Q1.5 -105.2 0 -105.3C5 -109 6.5 -117 5 -125.5Z" fill={SKIN.shade} opacity="0.75" />
    <path d="M-10 -118C-11.5 -126 -7.5 -133 0 -133C-5 -130.5 -7.5 -127 -8.5 -122Z" fill={HAIR[0]} />
    <path d="M-8.5 -124.5C-5 -128.5 1 -129.5 8.5 -124C6 -131 -5 -132.5 -8.5 -124.5Z" fill={HAIR[1]} />
    <path d="M-7.5 -125.5C-4 -129.5 1 -130.5 5.5 -128.5M-6.5 -129C-3 -132 2 -132 6 -130" fill="none" stroke={HAIR[2]} strokeWidth="0.5" opacity="0.7" />
    {/* Olhos virados para ele e o sorriso. */}
    <path d="M-6 -118.3Q-3.9 -120.5 -1.7 -118.3Q-3.9 -116.7 -6 -118.3ZM1.7 -118.3Q3.9 -120.5 6 -118.3Q3.9 -116.7 1.7 -118.3Z" fill="#FBF7F0" />
    <path d="M-4.5 -118.5h.1M3.2 -118.5h.1" stroke="#4A3626" strokeWidth="2" strokeLinecap="round" />
    <path d="M-6.2 -118.3Q-3.9 -120.9 -1.5 -118.5M1.5 -118.5Q3.9 -120.9 6.2 -118.3" fill="none" stroke="#5A3624" strokeWidth="0.8" strokeLinecap="round" />
    <g className="cx-mate-blink" style={{ animationDelay: '-2.3s' }}><path d="M-6.2 -118.5Q-3.9 -120.9 -1.5 -118.5Q-3.9 -116.5 -6.2 -118.5ZM1.5 -118.5Q3.9 -120.9 6.2 -118.5Q3.9 -116.5 1.5 -118.5Z" fill={SKIN.mid} /></g>
    <path d="M-6.5 -121.8Q-4 -123.3 -1.8 -122M1.8 -122Q4 -123.3 6.5 -121.8" fill="none" stroke={HAIR[2]} strokeWidth="0.8" strokeLinecap="round" />
    <path d="M-0.7 -119C-1.2 -116.5 -1.8 -115.3 -1.6 -114.3Q0 -113.2 1.9 -114.3C2 -115.3 1.2 -116.5 0.8 -119Z" fill={SKIN.mid} />
    <path d="M0.5 -118.5C0.9 -116.5 2 -115.3 1.9 -114.3Q0.9 -113.5 0 -113.6C1.2 -115 0.5 -117 0.2 -118.5Z" fill={SKIN.shade} />
    <path d="M-7.3 -114a2.3 1.7 0 1 0 4.6 0a2.3 1.7 0 1 0 -4.6 0M3 -114a2.3 1.7 0 1 0 4.6 0a2.3 1.7 0 1 0 -4.6 0" fill={SKIN.blush} opacity="0.35" />
    <path d="M-3.2 -110.8Q0 -107.7 3.4 -110.9Q0 -109.8 -3.2 -110.8Z" fill="#FFFFFF" stroke="#A8483C" strokeWidth="0.6" strokeLinejoin="round" />
    <path d="M-4.3 -111.5l0.9 0.9M4.4 -111.5l-0.9 0.9M-6.8 -116.7l-1 0.6M6.8 -116.7l1 0.6" stroke={SKIN.deep} strokeWidth="0.45" opacity="0.7" strokeLinecap="round" />
    {/* Óculos redondos e os brincos. */}
    <path d="M-6.9 -118.2a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M0.9 -118.2a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M-0.9 -118.6Q0 -119.3 0.9 -118.6M-6.9 -118.7L-9.3 -119.3M6.9 -118.7L9.2 -119.3" fill="none" stroke="#8A6A30" strokeWidth="0.6" />
    <path d="M-5.8 -120l1.3 -0.6M2 -120l1.3 -0.6" stroke="#FFFFFF" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M-9 -112.5h.1M9 -112.5h.1" stroke="#E8C050" strokeWidth="1.6" strokeLinecap="round" />
    {cap && (
      <g>
        <path d="M-10.5 -121.5C-12.5 -131 -7 -137 0.5 -137C8 -137 12.5 -131 10.5 -121.5Q0 -127 -10.5 -121.5Z" fill={cap[1]} />
        <path d="M-10.5 -121.5C-12.5 -131 -7 -137 0.5 -137C-5 -134 -7.5 -129 -7 -123Z" fill={cap[0]} />
        <path d="M-10.8 -124Q0 -129.5 10.8 -124L10.3 -120.3Q0 -125.5 -10.3 -120.3Z" fill={cap[0]} />
        <path d={[...Array(9)].map((_, i) => `M${-9 + i * 2.25} ${-124.3 - Math.sin((i / 8) * 3.14) * 2.5}l0.2 3.2`).join('')} stroke={cap[2]} strokeWidth="0.6" />
        <path d="M-6 -133Q0 -130 6 -133M-9 -129Q0 -126.5 9 -129" fill="none" stroke={cap[2]} strokeWidth="0.5" opacity="0.7" />
        <path d="M-2.8 -138a2.9 2.7 0 1 0 5.8 0a2.9 2.7 0 1 0 -5.8 0" fill={cap[1]} />
        <path d="M-2.2 -138.7a1.5 1.3 0 1 0 3 0a1.5 1.3 0 1 0 -3 0" fill={cap[0]} />
      </g>
    )}
  </g>
)

export const Nonna = ({ s }: { s: Season }) => {
  const { top, shawl, cap, sleeves } = NONNA[s]
  const [lit, mid, dark, deep] = top
  const bare = sleeves === 'short'
  return (
    <g>
      <Skirt s={s} />
      <g className="cx-mate-breathe" style={{ animationDelay: '-1.7s' }}>
        <Bodice cloth={top} />
        {/* Braço de lá, com a mão no colo. */}
        <path d="M15 -99.5C20 -97 22 -91 23 -84L24.5 -74C24 -70 18.5 -69 16.5 -73L12.5 -90Z" fill={bare ? SKIN.shade : dark} />
        <path d="M24.5 -75C25 -70 21 -66 17 -62.5L8.5 -56L5 -60L12 -67L16.5 -74Z" fill={bare ? SKIN.shade : dark} />
        <path d="M16.5 -74L12 -67L5 -60L6.3 -58.5C11 -62 17 -67 20 -73Z" fill={bare ? SKIN.mid : mid} />
        {bare && <path d="M15 -99.5C20 -97 22 -91 22.8 -85.5Q18 -82 14 -84.5L12.5 -90Z" fill={dark} />}
        <path d="M9.5 -57.5C7 -61 3 -61 0.5 -58.5L-2.5 -54.5C-2.5 -53 -1 -52.8 0 -53.6C-0.3 -52 1.2 -51.3 2.5 -52.2C3 -51 4.5 -51 5.5 -52C8 -53 9.5 -55 9.5 -57.5Z" fill={SKIN.mid} />
        <path d="M0 -53.6L2 -56.5M2.5 -52.2L4.3 -55" stroke={SKIN.deep} strokeWidth="0.5" strokeLinecap="round" />
        <path d="M-3.5 -101l-1 3" stroke="#C8932E" strokeWidth="0.6" />
        {shawl && <Shawl cloth={shawl} />}
        <Head cap={cap} />
        <path d="M-15 -99.5C-20 -97 -22 -91 -22.5 -84L-21.5 -73C-20 -69 -14 -69 -12.5 -73L-11.5 -90Z" fill={bare ? SKIN.mid : mid} />
        <path d="M-15 -99.5C-20 -97 -22 -91 -22.5 -84L-21.5 -73C-21 -71.5 -20 -70.7 -19 -70.3C-19.5 -80 -18 -91 -15 -99.5Z" fill={bare ? SKIN.light : lit} />
        {bare && <path d="M-15 -99.5C-20 -97 -22 -91 -22.3 -85.5Q-17 -81.5 -11.8 -84.5L-11.5 -90Z" fill={mid} />}
        {bare && <path d="M-15 -99.5C-20 -97 -22 -91 -22.3 -85.5Q-20.5 -83.9 -18.5 -83.3C-18.5 -90 -17 -96 -15 -99.5Z" fill={lit} />}
        {/* Antebraço e térmica. */}
        <g className="cx-mate-pour">
          <g transform="translate(-4 -66)"><g className="cx-mate-tip"><Flask /></g></g>
          <path d="M-21.5 -76C-22 -71 -19 -68.5 -15 -67.5L-5 -63.5L-3 -69L-13 -76Z" fill={bare ? SKIN.mid : mid} />
          <path d="M-21.5 -76C-22 -71 -19 -68.5 -15 -67.5L-10 -65.5L-9.3 -67.5C-14 -69 -18 -71 -18.5 -76Z" fill={bare ? SKIN.light : lit} />
          {!bare && <path d="M-7 -72L-3 -69.5L-5 -63L-9 -64.7Z" fill={deep} opacity="0.45" />}
          <path d="M-5.5 -69.5C-2.5 -71.5 1.5 -70.5 2.5 -68C3 -65.5 1.5 -62.5 -1.5 -62C-4 -61.8 -6.5 -63.5 -6.5 -66Z" fill={SKIN.mid} />
          <path d="M-5.5 -69.5C-4 -70.7 -2 -70.9 -0.5 -70.4C-3 -69 -4.5 -66 -4 -62.7C-5.5 -63.2 -6.5 -64.5 -6.5 -66Z" fill={SKIN.light} />
          <path d="M-0.5 -68.5L2.3 -67M-1 -66.5L2 -65M-1.5 -64.5L0.8 -63.2" stroke={SKIN.deep} strokeWidth="0.55" strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}
