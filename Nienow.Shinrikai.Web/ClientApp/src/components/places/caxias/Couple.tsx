import type { Season } from './layout'

/** O casal que sobe a rua de braço dado, de costas, a 100 unidades de altura, com os pés em (0, 0). */
type Tone = [string, string, string]
type Outfit = { skirt: Tone; blouse: Tone; hers: Tone | null; trousers: Tone; shirt: Tone; his: Tone | null }
const OUTFITS: Outfit[] = [
  { skirt: ['#F2A6BA', '#E0809A', '#AE5670'], blouse: ['#FFF3F4', '#F2D6DC', '#CFA6B0'], hers: null, trousers: ['#76829A', '#586478', '#3C4656'], shirt: ['#CFE2F2', '#A9C6E2', '#7C9CBC'], his: null },
  { skirt: ['#FFFDF4', '#F0E8D4', '#CDBFA0'], blouse: ['#FFFDF4', '#F0E8D4', '#CDBFA0'], hers: ['#F4DCA0', '#DDBC74', '#A98444'], trousers: ['#A08E70', '#7E6C52', '#5A4C38'], shirt: ['#FFFFFF', '#F2ECDC', '#CEC4AC'], his: ['#F0D698', '#D4B068', '#9E7A3C'] },
  { skirt: ['#A4544C', '#7E3A34', '#54241F'], blouse: ['#F0BE64', '#D49A38', '#9E6C20'], hers: null, trousers: ['#6A645C', '#4A4640', '#302D29'], shirt: ['#90A268', '#6E7F4E', '#4B5834'], his: ['#7C6250', '#5C4634', '#3A2A1E'] },
  { skirt: ['#5A6C94', '#3E4C6C', '#28324A'], blouse: ['#BE4A50', '#8E2F38', '#5E1C24'], hers: ['#E4685E', '#C2403C', '#862824'], trousers: ['#58524C', '#3A3632', '#242120'], shirt: ['#B4865C', '#8A6244', '#5C3E2A'], his: ['#6A5242', '#4A372A', '#2C2018'] },
]
const HAIR: Tone = ['#7A5236', '#4A2C1E', '#2C1810']

/** Perna que recua e avança: calça ou meia, com a dobra do joelho e o salto do sapato. */
const Leg = ({ x, w, tone: [lit, mid, dark], lag }: { x: number; w: number; tone: Tone; lag: number }) => (
  <g className="cx-step" style={{ animationDelay: `${lag}s` }}>
    <g transform={`translate(${x} 0)`}>
      <path d={`M${-w} -48L${-w * 0.8} -5H${w * 0.8}L${w} -48Z`} fill={mid} />
      <path d={`M${-w} -48L${-w * 0.8} -5H${-w * 0.3}V-48Z`} fill={lit} />
      <path d={`M${w} -48L${w * 0.8} -5H${w * 0.3}L${w * 0.4} -48Z`} fill={dark} />
      <path d={`M${-w * 0.7} -27Q0 -24.5 ${w * 0.7} -27M${-w * 0.6} -9Q0 -7.5 ${w * 0.6} -9`} fill="none" stroke={dark} strokeWidth="0.7" />
      <path d={`M${-w * 0.95} -6H${w * 0.95}L${w * 1.1} -1.5Q0 1.5 ${-w * 1.1} -1.5Z`} fill="#33241E" />
      <path d={`M${-w * 0.95} -6H0V-4.5H${-w}Z`} fill="#7A5A48" />
      <path d={`M${-w * 0.8} -2.5H${w * 0.8}V0H${-w * 0.8}Z`} fill="#17100D" />
    </g>
  </g>
)

const Her = ({ s }: { s: Season }) => {
  const { skirt, blouse, hers } = OUTFITS[s]
  return (
    <g>
      {/* Saia rodada, com as pregas que abrem na barra. */}
      <path d="M-26 -56C-30 -42 -33.5 -30 -35 -20.5Q-26 -16 -18 -17Q-9 -15.5 -2 -20.5C-4.5 -32 -7 -42 -9 -56Z" fill={skirt[1]} />
      <path d="M-26 -56C-30 -42 -33.5 -30 -35 -20.5Q-31 -18 -27 -17.3C-26 -30 -24 -44 -21 -56Z" fill={skirt[0]} />
      <path d="M-9 -56C-7 -42 -4.5 -32 -2 -20.5Q-6 -17.5 -11 -16.6C-11 -30 -12.5 -44 -14 -56Z" fill={skirt[2]} />
      <path d="M-20 -50Q-22 -34 -22 -17M-16 -50Q-15 -34 -15.5 -16.6M-24 -46Q-28 -32 -30 -18.5" fill="none" stroke={skirt[2]} strokeWidth="0.8" opacity="0.7" />
      <path d="M-34.7 -22.5Q-26 -18 -18 -19Q-9 -17.5 -2.4 -22.5" fill="none" stroke={skirt[0]} strokeWidth="0.9" opacity="0.8" />
      {/* Blusa, com o braço solto do lado do sol. */}
      <path d="M-27 -80Q-17 -87 -8 -80L-8.5 -54H-26.5Z" fill={blouse[1]} />
      <path d="M-27 -80Q-23 -83.5 -19 -84.2C-22 -74 -22 -64 -21 -54H-26.5Z" fill={blouse[0]} />
      <path d="M-8 -80Q-11 -83 -14 -84C-11 -74 -11.5 -64 -12 -54H-8.5Z" fill={blouse[2]} />
      <path d="M-17.5 -78V-58M-22 -60Q-18 -57 -13 -60" fill="none" stroke={blouse[2]} strokeWidth="0.7" opacity="0.7" />
      <path d="M-26.5 -57.5H-8.5V-53.5H-26.5Z" fill={skirt[2]} />
      <path d="M-27 -80Q-33.5 -66 -31 -51L-27 -51.5Q-27.5 -64 -23.5 -77Z" fill={s === 1 ? '#E2B08C' : blouse[1]} />
      <path d="M-27 -80Q-33.5 -66 -31 -51L-29.4 -51.2Q-31 -66 -25.5 -79Z" fill={s === 1 ? '#F4CDAE' : blouse[0]} />
      <path d="M-31.5 -51.5q0.5 4.5 3 4.3q2 -0.3 1.7 -4.5Z" fill="#E2B08C" />
      {/* Cabelo comprido, com a mecha ao sol. */}
      <path d="M-25 -84Q-26 -99 -17 -99Q-8 -99 -9.5 -84Q-10 -73 -16.5 -70Q-24 -73 -25 -84Z" fill={HAIR[1]} />
      <path d="M-25 -84Q-26 -99 -17 -99C-22 -95 -22.5 -84 -21 -73Q-24.7 -77 -25 -84Z" fill={HAIR[0]} />
      <path d="M-19 -96Q-20 -84 -18 -72M-15 -97Q-14 -84 -15.5 -71M-12 -94Q-11 -84 -13 -74" fill="none" stroke={HAIR[2]} strokeWidth="0.7" />
      {hers && (s === 3 ? (
        <g>
          <path d="M-25.5 -89Q-26 -101.5 -17 -101.5Q-8 -101.5 -8.5 -89Q-17 -85.5 -25.5 -89Z" fill={hers[1]} />
          <path d="M-25.5 -89Q-26 -101.5 -17 -101.5C-21.5 -98 -22 -92 -21.5 -87.7Z" fill={hers[0]} />
          <path d="M-25.5 -91Q-17 -87.5 -8.5 -91L-8.5 -88Q-17 -84.5 -25.5 -88Z" fill={hers[2]} />
          <path d="M-19.2 -102.5a2.3 2.2 0 1 0 4.6 0a2.3 2.2 0 1 0 -4.6 0" fill={hers[0]} />
          <path d="M-26 -82Q-17 -77 -8 -82L-8.5 -77.5Q-17 -73 -25.5 -77.5Z" fill={hers[1]} />
          <path d="M-24 -78L-26 -64L-21.5 -63.5L-20.5 -76.5Z" fill={hers[1]} />
        </g>
      ) : (
        <g>
          <path d="M-23.5 -94Q-23.5 -104 -17 -104Q-10.5 -104 -10.5 -94Z" fill={hers[1]} />
          <path d="M-23.5 -94Q-23.5 -104 -17 -104C-20.5 -101.5 -20.5 -97 -20.5 -94Z" fill={hers[0]} />
          <path d="M-32 -91.5Q-17 -85 -2 -91.5Q-8 -96 -10.5 -96Q-17 -93 -23.5 -96Q-26 -96 -32 -91.5Z" fill={hers[1]} />
          <path d="M-32 -91.5Q-26 -96 -23.5 -96Q-20 -94.4 -17 -94.3L-17.5 -88.3Q-25 -88.5 -32 -91.5Z" fill={hers[0]} />
          <path d="M-23.6 -97Q-17 -94 -10.5 -97L-10.5 -94.5Q-17 -91.5 -23.6 -94.5Z" fill="#B8443F" />
        </g>
      ))}
      {s === 1 && (
        <g>
          <path d="M-41 -52q8 -13 15 0" fill="none" stroke="#7A5228" strokeWidth="1.4" />
          <path d="M-43 -52q9.5 4 19 0l-2.2 14q-7.3 3 -14.6 0Z" fill="#B07C44" />
          <path d="M-43 -52q4 1.7 8 2l-0.5 13.5q-3 -0.3 -5.3 -1.5Z" fill="#DDB074" />
          <path d="M-42 -47.5q8.5 3.5 17 0M-41.4 -43.5q8 3.2 15.7 0M-37 -50v13M-33 -49.6v13.6M-29 -50v13" fill="none" stroke="#7A5228" strokeWidth="0.6" />
          <path d="M-41 -52.5q3 -3 5 -0.5q2 -3 5 0q3 -2.5 5 0.5q-7.5 2.5 -15 0Z" fill="#4E3478" />
        </g>
      )}
    </g>
  )
}

const Him = ({ s }: { s: Season }) => {
  const { shirt, his } = OUTFITS[s]
  return (
    <g>
      <path d="M5 -86Q16 -92.5 27 -86L26 -45H6Z" fill={shirt[1]} />
      <path d="M5 -86Q9 -89 13 -89.7C10 -74 10 -58 11 -45H6Z" fill={shirt[0]} />
      <path d="M27 -86Q23 -89 19 -89.7C22 -74 22 -58 21 -45H26Z" fill={shirt[2]} />
      <path d="M16 -84V-48M10 -52Q16 -48.5 22 -52M9 -80Q16 -76.5 23 -80" fill="none" stroke={shirt[2]} strokeWidth="0.8" opacity="0.75" />
      <path d="M6 -48H26V-44H6Z" fill="#3A261A" />
      {/* Braço solto e o que ele dá a ela. */}
      <path d="M27 -86Q34 -70 31 -49L26.5 -49.5Q27 -66 22.5 -81Z" fill={shirt[2]} />
      <path d="M27 -86Q29 -80 30 -74Q28.5 -72 27.2 -73Q26 -78 23.5 -82.5Z" fill={shirt[1]} />
      <path d="M31.3 -49.5q0 4.8 -2.7 4.6q-2.3 -0.3 -2 -5Z" fill="#C88E6A" />
      <path d="M5 -86Q-3 -76 -9.5 -68.5L-6 -63.5Q2 -68 8.5 -76Z" fill={shirt[1]} />
      <path d="M5 -86Q-3 -76 -9.5 -68.5L-8.3 -66.8Q-1 -73 7 -82Z" fill={shirt[0]} />
      {s === 3 && (
        <g>
          {/* Pala de lã, listrado, com franja. */}
          <path d="M3 -87Q16 -95 29 -87L36 -51Q16 -42.5 -4 -51Z" fill={shirt[1]} />
          <path d="M3 -87Q8 -90.5 12 -91C7 -76 5 -60 6 -47.5Q0 -49 -4 -51Z" fill={shirt[0]} />
          <path d="M29 -87Q24 -90.5 20 -91C26 -76 28 -60 27 -47.5Q32 -49 36 -51Z" fill={shirt[2]} />
          <path d="M-1.5 -63Q16 -54.5 33.5 -63L34.3 -58.5Q16 -50 -2.3 -58.5Z" fill="#E6D3AE" />
          <path d="M-1.9 -60.8Q16 -52.3 33.9 -60.8" fill="none" stroke="#8E2F2A" strokeWidth="1.2" />
          <path d={Array.from({ length: 15 }, (_, i) => `M${-3 + i * 2.7} ${-50.5 + Math.sin((i / 14) * 3.14) * 4}v3.4`).join('')} stroke="#E6D3AE" strokeWidth="0.8" strokeLinecap="round" />
        </g>
      )}
      {/* Nuca, cabelo curto e orelhas. */}
      <path d="M12.5 -92H19.5V-84.5Q16 -82.5 12.5 -84.5Z" fill="#C88E6A" />
      <path d="M9 -98q-1.8 0 -1.3 2.5q0.4 2 2 1.8ZM23 -98q1.8 0 1.3 2.5q-0.4 2 -2 1.8Z" fill="#DDA47E" />
      <path d="M9.5 -90Q8 -105 16 -105Q24 -105 22.5 -90Q20 -86.5 16 -86.5Q12 -86.5 9.5 -90Z" fill="#5A3E2C" />
      <path d="M9.5 -90Q8 -105 16 -105C12 -102 11.5 -94 12.5 -87.8Q10.7 -88.3 9.5 -90Z" fill="#8E6A4C" />
      {his && (
        <g>
          <path d="M8.5 -101Q8.5 -112 16 -111Q23.5 -112 23.5 -101Z" fill={his[1]} />
          <path d="M8.5 -101Q8.5 -112 16 -111C12 -108.5 12 -104 12 -101Z" fill={his[0]} />
          <path d="M1 -98.5Q16 -92 31 -98.5Q25 -103 23.5 -103Q16 -100 8.5 -103Q7 -103 1 -98.5Z" fill={his[1]} />
          <path d="M1 -98.5Q7 -103 8.5 -103Q12 -101.5 16 -101.4L15.5 -95.4Q8 -95.6 1 -98.5Z" fill={his[0]} />
          <path d="M1 -98.5Q16 -92 31 -98.5Q16 -94.5 1 -98.5Z" fill={his[2]} />
          <path d="M8.5 -104Q16 -101 23.5 -104L23.5 -101.5Q16 -98.5 8.5 -101.5Z" fill={his[2]} />
        </g>
      )}
    </g>
  )
}

export const Couple = ({ s }: { s: Season }) => {
  const stockings: Tone = s > 1 ? ['#5A4844', '#3A2E2C', '#241B1A'] : ['#F0C6A6', '#D9A480', '#B07A5A']
  return (
    <g>
      <path d="M-36 1C-24 -4 26 -4 40 -2C66 0 70 4 44 5C16 7 -26 6 -36 1Z" fill="#14241A" opacity="0.38" />
      <Leg x={-22} w={3.6} tone={stockings} lag={0} />
      <Leg x={-13} w={3.6} tone={stockings} lag={-0.6} />
      <Leg x={11} w={5} tone={OUTFITS[s].trousers} lag={-0.3} />
      <Leg x={21} w={5} tone={OUTFITS[s].trousers} lag={-0.9} />
      <g className="cx-bob">
        <Him s={s} />
        <Her s={s} />
      </g>
    </g>
  )
}
