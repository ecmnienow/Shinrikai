import { mix } from '../fluelen/draw'
import { PALETTE, SNOW_SHADE, type Season } from './layout'

/** Os bichos do pátio: o gato chita que mora no santuário e os pardais-monteses (suzume), nas unidades de People. */
export function Cat({ s }: { s: Season }) {
  const cold = s === 3
  const [white, orange, black] = ['#F8F1E6', '#D88A42', '#33282C']
  return (
    // No inverno o pelo cheio engorda a silhueta.
    <g transform={`scale(${cold ? 0.7 : 0.62} 0.62)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="fi-tail">
        <path d="M-13 -4C-29 -3 -36 -13 -29 -25" stroke="#9A5A26" strokeWidth={cold ? 8 : 6.4} />
        <path d="M-13 -5C-28 -4 -34 -13 -28 -25" stroke={orange} strokeWidth={cold ? 6.6 : 5} />
        <path d="M-31.4 -17.6l3.6 1.4M-31 -11.4l3.6 -1M-26 -6.6l1.6 -3.2" stroke="#9A5A26" strokeWidth="1.8" />
        <path d="M-29.6 -21.4L-28 -25.4" stroke={black} strokeWidth="5" />
      </g>
      {/* Tronco sentado, com a anca, o peito claro e as patas juntas. */}
      <path d="M-17 -1C-20 -14 -13 -27 0 -32C9 -32 14 -22 14 -10L14.6 -1Q0 2 -17 -1Z" fill={white} />
      <path d="M-17 -1C-20 -14 -13 -27 0 -32C2 -27 0 -20 -3 -16C-7 -11 -6 -5 -4 0Q-11 0.6 -17 -1Z" fill={orange} />
      <path d="M-14 -20C-11 -25 -6 -29 -1 -31C1 -27 -2 -22 -6 -21C-9 -20 -12 -18 -14 -20Z" fill={black} />
      <path d="M-17 -1C-18.6 -8 -17.4 -15 -14 -20C-14.6 -13 -13 -6 -9 -0.2Z" fill={mix(orange, PALETTE.light[s], 0.4)} />
      <path d="M6 -30C12 -26 14 -18 14 -10L14.6 -1L8 0C11 -10 11 -21 6 -30Z" fill="#8E86A0" opacity="0.45" />
      <path d="M-4 -1C-9 -4 -10 -12 -4 -15" stroke="#9A5A26" strokeWidth="1.2" />
      <path d="M2 -20C2 -12 3 -6 3 -2M8 -18C8.6 -12 8.4 -6 8.2 -2" stroke="#B0A6A8" strokeWidth="1.1" />
      <path d="M-1 0.4C-1.4 -3.6 5 -4 5.6 0ZM6 0.2C6 -3.6 12.4 -3.8 13 -0.2Z" fill="#FFFFFF" />
      {/* Pelagem: fios curtos no sentido do pelo, em cada mancha. */}
      <path d="M-14.6 -8l-1 2.6M-12.6 -12l-1.2 2.6M-11 -5l-0.8 2.4M-9.4 -15l-1.4 2M-8 -9l-1 2.4M-6.4 -5l-0.6 2.2M-13.4 -4l-0.6 2M-1.4 -40.6l-0.6 2M1.2 -40l-0.4 1.8M3 -42.6l-0.2 2M-2.6 -37.4l-0.6 1.4" stroke="#A8622C" strokeWidth="0.6" />
      <path d="M-10 -23l-1.6 1.4M-6.6 -25.6l-1.8 1.6M-3.4 -27.6l-1.6 1.8M9.4 -41.6l0.8 1.8M12 -41.4l1 1.8M14 -38.4l0.8 1.8" stroke="#6A5A5E" strokeWidth="0.6" />
      <path d="M2.6 -24l0.4 2.6M5 -23l0.4 2.8M7 -21.6l0.2 2.6M10 -20l0.4 2.6M4 -14l0.2 2.4M6.6 -13l0 2.6M10.4 -12l0.2 2.6M4.6 -29.8l0.4 1.8M8 -29.6l0.4 1.8" stroke="#D2C4BA" strokeWidth="0.6" />
      <path d="M1.4 -0.4v-1.6M3.4 -0.4v-1.6M8.2 -0.6v-1.4M10.4 -0.6v-1.4" stroke="#A89C9E" strokeWidth="0.7" />
      <path d="M1 -26l1.4 4M4.6 -27l0.8 4.4M8 -25l0.2 4" stroke="#D8CCC2" strokeWidth="0.9" />
      {/* Cabeça: orelhas, manchas, olhos semicerrados ao sol, focinho e bigodes. */}
      <g className="fi-life-ear">
        <path d="M-4 -38L-5 -48.4L3 -43ZM16 -38L17.4 -48L9.6 -43Z" fill={orange} />
        <path d="M-2.8 -40.6L-3.4 -45.6L1 -42.4ZM14.8 -40.6L15.6 -45.4L11.4 -42.4Z" fill="#E8A8A0" />
      </g>
      <path d="M-4.6 -36C-5 -42 0 -44.6 6 -44.6S17 -42 16.6 -36C16 -30 11.6 -27.4 6 -27.4S-4 -30 -4.6 -36Z" fill={white} />
      <path d="M-4.6 -36C-5 -42 0 -44.6 5.4 -44.6C6 -41 4.6 -37.6 1.4 -35.6C-1 -34.4 -3 -33.6 -4.2 -33Z" fill={orange} />
      <path d="M7 -44.6C13 -44.4 17 -42 16.6 -36C16.4 -34.6 16 -33.4 15.4 -32.4C12 -34 9 -38 7 -44.6Z" fill={black} />
      <path d="M-1.4 -43l1.2 3M1.4 -44l0.6 3.2" stroke="#9A5A26" strokeWidth="1.2" />
      <path d="M0 -36Q2 -38.4 4.2 -36Q2 -34.4 0 -36ZM8.4 -36Q10.6 -38.4 12.6 -36Q10.6 -34.4 8.4 -36Z" fill={s === 3 ? '#C8D25A' : '#A8C04A'} />
      <path d="M2.1 -37.2v2M10.5 -37.2v2" stroke="#1E1A20" strokeWidth="1.1" />
      <path d="M-0.2 -36.2Q2 -38.8 4.4 -36M8.2 -36Q10.6 -38.8 12.8 -36.2" stroke="#1E1A20" strokeWidth="0.9" />
      <path d="M5.2 -33.6H7.4L6.3 -32.2Z" fill="#D8706A" />
      <path d="M6.3 -32.2q-0.4 2 -2.4 1.6M6.3 -32.2q0.4 2 2.4 1.6" stroke="#8A6A68" strokeWidth="0.8" />
      <path d="M1.4 -33.2h0.1M0.8 -32h0.1M2.4 -31.8h0.1M10.8 -33.2h0.1M11.6 -32h0.1M10 -31.8h0.1" stroke="#A89088" strokeWidth="0.7" />
      <path d="M2.8 -36.8h0.1M11.2 -36.8h0.1" stroke="#FFFFFF" strokeWidth="0.9" />
      <path d="M1.6 -32.6L-6.6 -34M1.6 -31.4L-6 -30.4M11 -32.6L19 -34M11 -31.4L18.4 -30.4" stroke="#FFFFFF" strokeWidth="0.6" />
      <path d="M-17.4 -9C-18 -17 -11 -27 -2 -31.4M-4.6 -36C-5 -42 0 -44.6 5 -44.6" stroke={mix(orange, '#FFFFFF', 0.6)} strokeWidth="1.1" />
      {cold && <path d="M-18 -8l-2.4 1M-17.4 -13l-2.4 0M-15 -19l-2.2 -1M14.6 -9l2 0.8M14.4 -14l2.2 0M-4 -31l-2 1.2M16 -31.4l1.8 1.2" stroke={SNOW_SHADE} strokeWidth="1.4" />}
    </g>
  )
}

const BELLY = { slim: 'M15.6 -12C16 -5 9 0 2 0C-4 0 -9 -2 -12 -5C-4 -8 6 -14 9 -17Z', puffy: 'M17 -12C19 -3 10 2 1 1.6C-8 1.6 -13 -2 -14 -7C-5 -10 6 -15 9 -18Z' }
export function Sparrow({ s }: { s: Season }) {
  // Fukura-suzume: no frio o pardal eriça as penas e vira uma bolinha.
  const cold = s === 3
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 -1v4.4l-2 1.2M2 3.4l3 0.8M6.4 -1v4.2l-2 1.2M6.4 3.2l3 0.8" stroke="#B0785E" strokeWidth="1.2" />
      <path d="M-9 -6.6L-23 -4.4L-22.4 -1.8L-8 -2.6Z" fill="#5E4030" />
      <path d="M-10 -5.4L-22 -3.6" stroke="#A8805C" strokeWidth="0.8" />
      <path d={cold ? BELLY.puffy : BELLY.slim} fill="#EFE4D4" />
      <path d="M15.6 -11C15.8 -5 9 0 2 0C-2 0 -6 -0.8 -9 -2.6C0 -2.4 9 -4.6 12 -11.6Z" fill="#A8968E" opacity="0.6" />
      {/* Dorso castanho estriado, asa com as duas barras claras e as penas de voo. */}
      <path d={cold ? 'M-14 -7C-11 -15 -2 -19 7 -17C8 -11 2 -5 -6 -4Z' : 'M-14 -5.6C-10 -13 -1 -16.4 7 -15.6C7 -10 1 -4.6 -6 -3.6Z'} fill="#8A5E3C" />
      <path d="M-15.6 -4.6C-10 -10.6 -3 -13.4 4.6 -12.6C5 -7.6 -1 -3.8 -8 -3.4Z" fill="#6E472C" />
      <path d="M-15 -4.4C-10 -6 -5 -7 0 -6.8M-14 -5.4C-9 -8 -4 -9 1.6 -8.8" stroke="#C89A6A" strokeWidth="0.8" />
      <path d="M0.4 -12.2C-0.6 -9.6 -1 -7.6 -0.8 -5M3 -12.4C2.4 -10 2.2 -8.4 2.6 -6.6" stroke="#F6EAD6" strokeWidth="1.2" />
      <path d="M-16 -3.8C-11 -4.6 -6 -5.4 -1 -5.2M-15 -5C-10 -7.2 -5 -8 0.6 -7.8M-12.6 -7C-8 -9.8 -4 -10.6 1.4 -10.2" stroke="#3E281C" strokeWidth="0.5" />
      <path d="M4 -4.6l-1.6 1.4M7 -5l-1.6 1.6M9.4 -7l-1.4 1.6M1 -2.8l-1.6 0.8M11 -9.4l-1 1.6M6 -2.4l-1.6 0.8M9 -3.4l-1.4 1" stroke="#C2B0A0" strokeWidth="0.5" />
      <path d="M-20 -4.6L-22.6 -3M-9 -4.2L-21 -2.6" stroke="#3A261C" strokeWidth="0.5" />
      <path d="M-9 -11l4 -1.6M-6 -13.2l4 -1.4M-2 -14.6l4 -0.6" stroke="#33241E" strokeWidth="1" />
      {/* Cabeça: boné castanho, face branca com a pinta e o babador preto. */}
      <g className="fi-life-peck">
        <path d="M4 -13.6C4 -20 8.6 -22.4 12.4 -21.4C16.4 -20.4 18 -16.6 16.8 -13.4C15 -9.6 6 -8.6 4 -13.6Z" fill="#F4EBDD" />
        <path d="M4 -14C3.4 -20 8 -23 12.6 -21.8C16 -20.8 17.4 -18.4 17.4 -16.6C13 -17.6 8 -17 4 -14Z" fill="#7A3E24" />
        <path d="M5.4 -18C7 -20.6 10 -21.6 12.6 -21" stroke="#B8704A" strokeWidth="1" />
        <path d="M8 -14.6C9 -15.8 11.4 -15.2 11.4 -13.6C11.2 -12 8.8 -11.6 8 -12.8Z" fill="#2A2020" />
        <path d="M6.6 -19.4l2 -0.8M9 -20.2l2.2 -0.4M6 -17.4l2 -0.6M9.4 -18.6l2.4 -0.4M12.6 -20l1.8 0.6M5.8 -12.4l1 1.2M7.4 -11.4l1 1" stroke="#5A2A18" strokeWidth="0.4" />
        <path d="M17.4 -14.6C17 -11.6 15 -9.8 12.8 -9.8C13.2 -12 14.6 -14 17.4 -14.6Z" fill="#2A2020" />
        <path d="M17 -17.4L21.6 -14.8L17 -13.8Z" fill="#33282A" />
        <path d="M17.4 -16.6L20.6 -15" stroke="#8A8088" strokeWidth="0.6" />
        <circle cx="13.8" cy="-17" r="1.1" fill="#140E12" />
        <circle cx="13.5" cy="-17.4" r="0.35" fill="#FFFFFF" />
      </g>
    </g>
  )
}
