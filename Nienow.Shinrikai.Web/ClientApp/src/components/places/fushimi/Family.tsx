import { shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { HAIR, INK, MOTIFS, pleats, SKIN } from './cloth'
import { PALETTE, type Season } from './layout'
import { Hand } from './Woman'

/** A família que visita o santuário: mãe e filha de mãos dadas na escadaria, a avó de bengala e o neto agachado. */
const TOP = ['#F2E6CE', '#FBFAF4', '#8E3A3A']
const SKIRT = ['#7FA0C4', '#E8C860', '#5A4A44']

/** Menina de costas: chapéu e avental do jardim de infância, vestido de verão ou, no outono, o quimono do Shichi-Go-San. */
function Girl({ s }: { s: Season }) {
  const cloth = ['#6C93CC', '#F4A6A0', '#D23A34'][s]
  const [dark, lit] = [shade(cloth, 0.68), mix(cloth, PALETTE.light[s], 0.45)]
  const kimono = s === 2
  const hem = kimono ? -7 : -25
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[-6.4, 6.4].map((x, k) => (
        <g key={x} className="fi-life-foot" style={{ animationDelay: k ? '0s' : '-0.86s' }}>
          <path d={`M${x - 4} -28H${x + 4}L${x + 3} -2H${x - 3}Z`} fill={SKIN.base} />
          <path d={`M${x + 0.8} -28H${x + 4}L${x + 3} -2H${x + 0.8}Z`} fill={SKIN.shade} opacity="0.6" />
          <path d={`M${x - 3.6} -10H${x + 3.6}L${x + 3.2} -2H${x - 3.2}Z`} fill="#FFFFFF" />
          <path d={`M${x - 4.6} 1.6C${x - 5} -4 ${x + 5} -4 ${x + 4.6} 1.6Z`} fill={kimono ? '#C8443E' : '#7A3434'} />
        </g>
      ))}
      {/* Braço livre e o que sobe até a mão da mãe. */}
      <path d="M11 -64C17 -58 20 -48 20.6 -38L15.6 -36.6C14 -46 12 -52 8 -56Z" fill={s === 1 ? SKIN.base : cloth} />
      <path d="M15.4 -38.6C15 -34 16.6 -31 18.6 -31.4C20.8 -32 21.2 -36 20.4 -39.4Z" fill={SKIN.shade} />
      <path d="M-9 -66C-13 -68 -16 -70.6 -18.4 -74L-22.6 -70.4C-19.6 -63.6 -14.6 -58.4 -9 -55Z" fill={s === 1 ? SKIN.base : lit} />
      <path d={`M-12.6 -67C-15.6 -52 -17.6 -40 ${kimono ? -15 : -19.6} ${hem}Q0 ${hem + 5} ${kimono ? 15 : 19.6} ${hem}C17.6 -40 15.6 -52 12.6 -67Q0 -71 -12.6 -67Z`} fill={cloth} />
      <path d={`M-12.6 -67C-15.6 -52 -17.6 -40 ${kimono ? -15 : -19.6} ${hem}L${kimono ? -9.6 : -13} ${hem + 2}C-12 -40 -10 -54 -7.6 -69Z`} fill={lit} opacity="0.8" />
      <path d={`M5 -69C8 -54 9 -40 9 ${hem + 2.8}L${kimono ? 15 : 19.6} ${hem}C17.6 -40 15.6 -52 12.6 -67Z`} fill={dark} opacity="0.65" />
      <path d={pleats([[[-6, -58], [-7, -44], [-7.6, hem + 3], 1.1], [[0, -58], [0.8, -44], [0.4, hem + 3], 1.1], [[6, -58], [7.4, -44], [8.4, hem + 3], 1.1]])} fill={dark} opacity="0.6" />
      {kimono && (
        <g>
          {/* Manga comprida que pende dos dois lados, bordos da barra e o laço dourado do obi. */}
          <path d="M11 -63C17 -57 20 -48 20.6 -39L20 -20C17 -17.6 13.4 -19 12.4 -22C13 -36 12 -48 8 -56Z" fill={dark} />
          <path d={[[-9, -14], [-2, -18], [5, -13], [10, -20], [-6, -27], [3, -29], [16.6, -28]].map(([x, y], k) => MOTIFS[k % 2 ? 0 : 2]([x, y], 3.2, k * 47)).join('')} fill="#F8D070" />
          <path d="M-14.4 -56Q0 -52 14.4 -56L14.8 -43Q0 -39 -15 -43Z" fill="#E8B84A" />
          <path d="M0 -52C-5 -62 -15 -63 -16 -56C-16.4 -49 -12 -43 0 -48C12 -43 16.4 -49 16 -56C15 -63 5 -62 0 -52Z" fill="#F4CE6C" />
          <path d="M0 -48C-6 -45 -11.6 -45 -14.4 -49C-9 -48.6 -4 -50 0 -52C4 -50 9 -48.6 14.4 -49C11.6 -45 6 -45 0 -48Z" fill="#A87420" opacity="0.7" />
          <path d="M-2.6 -54H2.6V-46H-2.6Z" fill="#C8443E" />
        </g>
      )}
      {s === 0 && (
        <g>
          {/* Bolsa amarela a tiracolo do jardim de infância. */}
          <path d="M-9.6 -67.6L13 -42" stroke="#C89A28" strokeWidth="1.8" />
          <path d="M7 -45L20 -43.6L19 -30.6L6.4 -32Z" fill="#F4CC3E" />
          <path d="M7 -45L20 -43.6L19.4 -37.6Q13 -35 6.7 -39Z" fill="#D8A828" />
        </g>
      )}
      <path d="M-4 -73H4V-66Q0 -64 -4 -66Z" fill={SKIN.shade} />
      <path d="M-14.6 -86C-15.4 -98 -8 -103 0 -103S15.4 -98 14.6 -86C14.4 -78 11 -72.6 7.6 -70.4Q0 -67.6 -7.6 -70.4C-11 -72.6 -14.4 -78 -14.6 -86Z" fill={HAIR.base} />
      <path d="M5 -102C12 -100.4 15.2 -95 14.6 -86C14.4 -78 11 -72.6 7.6 -70.4L3 -69.2C9 -78 10 -92 5 -102Z" fill={HAIR.deep} />
      <path d="M-11.6 -88C-11.6 -80 -9 -75 -6.4 -72.6M-7 -90C-7 -82 -5 -76 -3.4 -72M-1.6 -90C-1.6 -82 -1 -76 0 -72" fill="none" stroke={HAIR.sheen} strokeWidth="0.9" />
      {s === 2 ? (
        <g>
          <path d="M-6 -97a7 6 0 1 0 13 0a7 6 0 1 0 -13 0Z" fill={HAIR.base} />
          <path d="M-3.6 -100C-1 -103 3 -102.6 5 -99.6" fill="none" stroke={HAIR.sheen} strokeWidth="1" />
          <path d={MOTIFS[0]([-7.4, -96], 5, 10) + MOTIFS[0]([-11.6, -91], 3.6, 40)} fill="#FFF4F0" />
          <path d={MOTIFS[0]([-9.6, -100], 3.4, 0)} fill="#F07A6A" />
          <path d="M-12.6 -88v8M-10.4 -88v9.6" stroke="#F4CE6C" strokeWidth="0.9" />
        </g>
      ) : (
        <g>
          <path d="M-20 -88C-16 -94 16 -94 20 -88C17 -83.4 -17 -83.4 -20 -88Z" fill={s ? '#D8B26A' : '#D8A828'} />
          <path d="M-13.4 -89C-13.6 -102 -7 -107 0 -107S13.6 -102 13.4 -89Q0 -85.6 -13.4 -89Z" fill={s ? '#F2D898' : '#F8D648'} />
          <path d="M5 -106C11 -103.6 13.6 -98 13.4 -89L7.6 -87.6C9 -94 8.4 -101 5 -106Z" fill={s ? '#B08840' : '#C89A28'} opacity="0.7" />
          <path d="M-13.6 -92Q0 -88 13.6 -92L13.4 -88.6Q0 -84.8 -13.4 -88.6Z" fill={s ? '#C8443E' : '#2E4E8C'} />
          <path d="M2 -88.4L6.6 -80M3.6 -88.4L9.6 -81.6" stroke={s ? '#C8443E' : '#2E4E8C'} strokeWidth="1.6" />
        </g>
      )}
    </g>
  )
}

/** Mãe de costas, com a filha pela mão direita. */
export function Mother({ s }: { s: Season }) {
  const [top, skirt, sun] = [TOP[s], SKIRT[s], PALETTE.light[s]]
  const [dark, lit] = [shade(top, 0.72), mix(top, sun, 0.5)]
  const [sd, sl] = [shade(skirt, 0.62), mix(skirt, sun, 0.45)]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[-4.6, 4.8].map((x, k) => (
        <g key={x} className="fi-life-foot" style={{ animationDelay: k ? '-0.86s' : '0s' }}>
          <path d={`M${x - 2.4} -20H${x + 2.4}L${x + 1.7} -1H${x - 1.7}Z`} fill={SKIN.base} />
          <path d={`M${x + 0.4} -20H${x + 2.4}L${x + 1.7} -1H${x + 0.4}Z`} fill={SKIN.shade} opacity="0.7" />
          <path d={`M${x - 3} 1.6C${x - 3.4} -4.4 ${x + 3.4} -4.4 ${x + 3} 1.6Z`} fill={s === 1 ? '#C89A68' : '#5A3428'} />
        </g>
      ))}
      <g className="fi-life-trunk">
        <g className="fi-life-hem">
          <path d="M-9 -58C-12 -44 -14.6 -30 -16 -15.4Q0 -10 16 -15.4C14.6 -30 12.4 -44 9.4 -58Z" fill={skirt} />
          <path d="M-9 -58C-12 -44 -14.6 -30 -16 -15.4L-10.6 -13.8C-9.6 -30 -8 -45 -5 -58Z" fill={sl} opacity="0.75" />
          <path d="M4 -58C7 -44 8.2 -30 8.4 -13.4L16 -15.4C14.6 -30 12.4 -44 9.4 -58Z" fill={sd} opacity="0.6" />
          <path d={pleats([[[-5, -56], [-8, -36], [-7.6, -13], 1.2], [[-1, -56], [-1.6, -36], [-2, -12.4], 1.2], [[3, -56], [4.4, -36], [4, -12.4], 1.3], [[7, -56], [10, -36], [11.6, -14], 1.1]])} fill={sd} opacity="0.7" />
          {s === 1 && <path d={[[-10, -22], [-4, -30], [2, -20], [7, -34], [11, -22], [-7, -42], [2, -44]].map(([x, y], k) => MOTIFS[0]([x, y], 1.8, k * 31)).join('')} fill="#FFFFFF" />}
        </g>
        <path d="M-10.6 -55C-11.8 -66 -13 -77 -8 -83.6Q0 -80.6 8 -83.6C13 -77 11.8 -66 10.8 -55Q0 -51.4 -10.6 -55Z" fill={top} />
        <path d="M-10.6 -55C-11.8 -66 -13 -77 -8 -83.6L-4.4 -82.4C-8.4 -74 -7.6 -64 -6.4 -53.6Z" fill={lit} />
        <path d="M4.6 -82.4L8 -83.6C13 -77 11.8 -66 10.8 -55L5.4 -53.4C7.6 -64 7.6 -75 4.6 -82.4Z" fill={dark} opacity="0.65" />
        <path d={pleats([[[-9, -62], [-4, -58], [1, -60], 0.9], [[9.6, -62], [5, -58], [1.4, -59], 0.8], [[-7.6, -78], [-5, -72], [-1.6, -71], 0.7], [[7.6, -78], [5, -72], [2, -71], 0.7]])} fill={dark} opacity="0.7" />
        {/* Braço esquerdo com a sacola no ombro; o direito desce até a filha. */}
        <Hand x={-15.6} y={-46} d={-1} />
        <path d="M-7.6 -83.4C-13.6 -81.6 -16 -74 -16.8 -64L-18 -45.6L-13 -44.6C-12.2 -55 -11.4 -64 -9 -72Z" fill={top} />
        <path d="M-11.4 -72C-13 -62 -13.8 -54 -14 -44.8L-13 -44.6C-12.2 -55 -11.4 -64 -9 -72Z" fill={dark} opacity="0.7" />
        <path d="M-9.6 -83L-19 -56M-6.6 -82.6L-12 -55.4" stroke="#8A6240" strokeWidth="1" />
        <path d="M-21 -57L-9.4 -55.6L-10.4 -38L-22.4 -39.6Z" fill={['#C8A878', '#EFE6D0', '#3E5A54'][s]} />
        <path d="M-13.4 -56L-9.4 -55.6L-10.4 -38L-14.6 -38.6Z" fill={INK} opacity="0.25" />
        <path d="M7.6 -83.4C13.4 -81 15.6 -74 17 -65L20.6 -50.4L16.4 -48.2C13 -56 10.8 -64 8.6 -71Z" fill={top} />
        <path d="M11.4 -78C13 -68 15.8 -58 18.6 -49.4L20.6 -50.4L17 -65C15.8 -72 14.4 -76 11.4 -78Z" fill={dark} opacity="0.7" />
        <path d="M16.6 -49.4L20.4 -51.2C22 -48.6 22.6 -46.4 21.6 -44.6C19.4 -43.4 17.2 -46 16.6 -49.4Z" fill={SKIN.base} />
        <path d="M-3.6 -90H3.6L4.4 -82Q0 -79.6 -4.4 -82Z" fill={SKIN.shade} />
        {/* Cabelo solto até o ombro; chapéu de palha no verão. */}
        <g className="fi-life-head">
          <path d="M-9 -97C-9.6 -105 -5 -109 0 -109S9.6 -105 9 -97C9.6 -90 10.6 -84 9.4 -77.4Q0 -73.4 -9.4 -77.4C-10.6 -84 -9.6 -90 -9 -97Z" fill={mix(HAIR.base, '#6A4030', 0.35)} />
          <path d="M3.4 -108.4C7.6 -107 9.4 -103 9 -97C9.6 -90 10.6 -84 9.4 -77.4L4 -75.6C7 -86 7 -100 3.4 -108.4Z" fill={HAIR.deep} opacity="0.8" />
          <path d="M-6.6 -102C-7 -94 -7.4 -86 -6.8 -78.4M-3.6 -105C-4 -96 -4 -86 -3.4 -77M0 -106C0 -96 0.4 -86 0.4 -76.6" fill="none" stroke="#A88070" strokeWidth="0.6" />
          {s === 1 && (
            <g>
              <path d="M-16 -99C-13 -104 13 -104 16 -99C13 -95 -13 -95 -16 -99Z" fill="#C89C58" />
              <path d="M-8.6 -100C-8.6 -109 -4.4 -112 0 -112S8.6 -109 8.6 -100Q0 -97 -8.6 -100Z" fill="#EFD49A" />
              <path d="M3 -111.6C7 -110 8.8 -106 8.6 -100L4.8 -98.8C5.8 -104 5.4 -108.6 3 -111.6Z" fill="#A87C3C" opacity="0.7" />
              <path d="M-8.8 -102Q0 -99 8.8 -102L8.6 -99.4Q0 -96.2 -8.6 -99.4Z" fill="#3E5A8C" />
            </g>
          )}
        </g>
      </g>
      <g transform="translate(33.4 1) scale(0.64)"><Girl s={s} /></g>
    </g>
  )
}
export const FAMILY_CAST = 'M-14 -14C-10 -50 -16 -40 -21 -42C-20 -66 -14 -82 -5 -86C-10 -98 -4 -109 0 -109S10 -98 5 -86C14 -82 17 -66 22 -48C24 -62 28 -66 33 -66S43 -60 41 -46C46 -34 46 -20 44 -14L38 0H28L22 -16C22 -30 20 -40 14 -44L16 -14L6 0H-6Z'

/** A avó, curvada na bengala, sorri para o neto à esquerda. */
export function Grandma({ s }: { s: Season }) {
  const [knit, skirt] = [['#B88CA8', '#9CC0B4', '#7A6A9A'][s], ['#6A6478', '#5E6A78', '#54404A'][s]]
  const [dark, lit] = [shade(knit, 0.7), mix(knit, PALETTE.light[s], 0.5)]
  const [sd, sl] = [shade(skirt, 0.62), mix(skirt, PALETTE.light[s], 0.35)]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {[-4.6, 4].map((x) => (
        <g key={x}>
          <path d={`M${x - 2} -12H${x + 2.4}L${x + 2} -1H${x - 1.6}Z`} fill={mix(SKIN.shade, '#6A5A60', 0.35)} />
          <path d={`M${x - 6} 1.6C${x - 6} -1.6 ${x - 2.6} -3.4 ${x + 2.4} -3.2Q${x + 3.4} -0.6 ${x + 3} 1.6Z`} fill="#4A3230" />
        </g>
      ))}
      <path d="M-6.4 -50C-9 -36 -10.4 -22 -11.4 -8.6Q1 -4.4 13 -8.6C13 -24 12 -38 8.6 -50Z" fill={skirt} />
      <path d="M-6.4 -50C-9 -36 -10.4 -22 -11.4 -8.6L-6.6 -7.2C-6.4 -22 -5 -36 -2.4 -50Z" fill={sl} opacity="0.8" />
      <path d={pleats([[[-1, -48], [-3, -28], [-2.6, -6.6], 1.2], [[3, -48], [3.6, -28], [3, -6.4], 1.4], [[6.6, -48], [9, -28], [9.4, -7.4], 1.3]])} fill={sd} opacity="0.75" />
      {/* Braço de trás, com a mão nas costas. */}
      <path d="M-8 -48.6C-10.8 -57 -12.4 -66 -9 -73C-5 -79.6 4.6 -80 9 -74C13 -67 12 -56 10.4 -46Q1 -42.6 -8 -48.6Z" fill={knit} />
      <path d="M-8 -48.6C-10.8 -57 -12.4 -66 -9 -73L-6 -76.4C-8 -66 -6.8 -56 -4 -46.4Z" fill={lit} />
      <path d="M4 -78C7 -77.6 9 -76 10 -73C13 -67 12 -56 10.4 -46L4.6 -45C8 -56 8 -68 4 -78Z" fill={dark} opacity="0.75" />
      <path d={pleats([[[8, -73], [10.6, -62], [6, -53], 1.2], [[-7, -56], [-2, -52], [4, -54], 0.9], [[-6, -70], [-3, -65], [2, -64], 0.7]])} fill={dark} opacity="0.7" />
      <path d="M-10 -66C-10 -60 -9 -54 -7.4 -48.4" fill="none" stroke={dark} strokeWidth="0.5" />
      <path d="M-9.4 -62h0.1M-8.8 -56h0.1M-7.8 -51h0.1" stroke="#F8F0E0" strokeWidth="1.2" />
      <g className="fi-life-nod" style={{ animationDuration: '4s' }}>
        <path d="M-5.4 -82L1.4 -81L2.4 -74C-1 -72.4 -4.6 -72.6 -7 -75Z" fill={SKIN.base} />
        <path d="M-1.6 -81.6L1.4 -81L2.4 -74L-1 -73.2C-0.4 -76 -0.6 -79 -1.6 -81.6Z" fill={SKIN.shade} />
        <path d="M-9.4 -76.4C-6 -73.6 0 -73 5 -77L6.4 -73.4C1 -69 -6 -69.6 -10.2 -72.6Z" fill="#F8F2EA" />
        <path d="M-3.4 -96C-10 -97 -14 -94 -14 -90C-14.4 -88.6 -15.8 -87.4 -15.6 -86.4C-15.2 -85.8 -14.4 -85.8 -14.4 -85C-14.6 -84 -14 -83 -13.8 -82C-13 -79 -8 -78.4 -4 -80.4C0 -84 0 -90 -3.4 -96Z" fill={SKIN.base} />
        <path d="M-13.8 -82C-13 -79 -8 -78.4 -4 -80.4C-2.4 -82 -1.6 -84 -1.4 -86.4C-5 -82.4 -9.4 -81 -13.8 -82Z" fill={SKIN.shade} opacity="0.6" />
        <path d="M-13 -88.6Q-11.4 -90.2 -9.8 -88.8M-13.4 -83.8Q-12 -82.4 -10.4 -83.4M-8.6 -90q0.8 0.8 0.8 1.8" fill="none" stroke="#7A5048" strokeWidth="0.6" />
        <ellipse cx="-9.4" cy="-85.4" rx="1.8" ry="1.2" fill="#E88A78" opacity="0.45" />
        <circle cx="5.6" cy="-93" r="4.6" fill="#B4AEB2" />
        <path d="M-13.8 -92C-13.4 -99 -6.6 -101.6 -1 -99.4C5 -96.6 5.4 -88 2.4 -83.4C0.4 -80.6 -3 -81 -4 -83C-4 -86.6 -5 -88.6 -6 -90.6C-8.4 -92 -11 -92 -13.8 -92Z" fill="#CFCACC" />
        <path d="M0 -98.8C5 -96.6 5.4 -88 2.4 -83.4C0.4 -80.6 -3 -81 -4 -83C1 -86 2.4 -93 0 -98.8Z" fill="#8C858C" opacity="0.7" />
        <path d="M-11.6 -94C-9 -97.6 -5 -98.8 -1.6 -98M-9 -93.4C-6 -95.6 -3 -95.6 0 -93.6M3 -95C5 -96.4 7.6 -95.4 8.4 -93.4" fill="none" stroke="#FFFFFF" strokeWidth="0.6" />
        <path d="M-5 -88.4C-3.4 -89.6 -2 -88 -2.6 -86C-3 -84.8 -4 -84.4 -4.6 -85.2Z" fill={SKIN.base} />
        {s === 1 && (
          <g>
            <path d="M-19 -92C-14 -97 4 -99 10 -93.6C7 -90.6 -12 -88.6 -19 -92Z" fill="#8C9CB0" />
            <path d="M-12 -94C-12 -102 -7 -104.6 -2 -104C3.6 -103.4 6.6 -100 6.6 -94.4Q-3 -91.6 -12 -94Z" fill="#C4D0DC" />
            <path d="M-12 -95.6Q-3 -93 6.6 -96V-94Q-3 -91 -12 -93.6Z" fill="#5A6A88" />
          </g>
        )}
      </g>
      {/* Bengala de cabo curvo e o braço que se apoia nela. */}
      <path d="M-16.4 1L-15.4 -51C-15.4 -55.6 -20.6 -55.6 -20.4 -51.6" fill="none" stroke="#5A3820" strokeWidth="1.8" />
      <path d="M-16.9 0L-15.9 -50" stroke="#A87848" strokeWidth="0.5" />
      <path d="M-1 -74C4 -72.6 5 -67 3 -62C1 -57 -5 -52.6 -11.6 -49.8L-13.6 -54.4C-9 -57.4 -6 -61 -5.6 -66C-5.4 -70 -4 -73 -1 -74Z" fill={knit} />
      <path d="M3 -62C1 -57 -5 -52.6 -11.6 -49.8L-12.4 -51.8C-6 -55 -1 -59 1.4 -65C2.6 -68 2.4 -71 1 -73C4.4 -71 4.6 -66 3 -62Z" fill={dark} opacity="0.75" />
      <path d="M-12 -55C-15 -56.4 -18 -55.4 -18.4 -53C-18.4 -50.6 -14.6 -49.4 -11.4 -50.4Z" fill={SKIN.base} />
      <path d="M-17.4 -52.4L-14.4 -52M-17 -51L-14 -50.6" stroke={SKIN.shade} strokeWidth="0.5" />
    </g>
  )
}
export const GRANDMA_CAST = 'M-10 0C-11 -20 -8 -46 -11 -60L-18 -50L-17 0H-15L-14 -52C-12 -76 -8 -78 -6 -80C-16 -84 -14 -99 -4 -100S10 -92 3 -80C14 -74 12 -52 13 -8L8 0Z'

/** O neto de cócoras, olhando os pardais à esquerda com as mãos nos joelhos. */
export function Boy({ s }: { s: Season }) {
  const [shirt, pants, cap] = [['#F4C23E', '#5AA0D0', '#C85A34'][s], ['#4A5A78', '#D8C49A', '#4A4038'][s], ['#C8443E', '#F4F2EA', '#3E5A54'][s]]
  const [dark, lit] = [shade(shirt, 0.7), mix(shirt, PALETTE.light[s], 0.5)]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M-10.6 1.4C-11 -2 -7.6 -3.8 -3.4 -3.6L2.4 -3.8C3.6 -2 3.4 0 3 1.4Z" fill="#F4F2EC" />
      <path d="M-10.6 1.4Q-4 2.4 3 1.4V0.2H-10.6Z" fill={cap} />
      {/* Perna de trás, canela, coxa dobrada e o quadril perto do calcanhar. */}
      <path d="M-4 -3.4L-9.6 -15.6C-9.6 -18.6 -6 -20 -3.6 -18.4L9 -13C11.6 -10.4 11 -6 7.4 -4.6C3.4 -3.4 1 -5 0.4 -7.6L-3.4 -10.4L1.4 -3.4Z" fill={pants} />
      <path d="M-3.4 -10.4L1.4 -3.4H-1.4L-6 -11.6ZM0.4 -7.6C1 -5 3.4 -3.4 7.4 -4.6C11 -6 11.6 -10.4 9 -13C9 -9.6 5 -7.4 0.4 -7.6Z" fill={INK} opacity="0.35" />
      <path d="M-9.4 -15.8C-9 -18.4 -6 -19.6 -3.6 -18.4L6 -14.2" fill="none" stroke={mix(pants, '#FFFFFF', 0.4)} strokeWidth="0.8" />
      <path d="M10.6 -11C13 -19 9 -29 2.6 -32C-1.6 -33.4 -5.6 -31 -5.6 -27C-5.4 -22 -2 -18 0 -14.4Q6 -10 10.6 -11Z" fill={shirt} />
      <path d="M10.6 -11C13 -19 9 -29 2.6 -32C6 -26 7.4 -18 5.6 -11.6Z" fill={dark} opacity="0.7" />
      <path d="M-5.6 -27C-5.4 -22 -2 -18 0 -14.4L2 -14C0 -20 -2 -25 -2.4 -31.6C-4.4 -31 -5.6 -29.4 -5.6 -27Z" fill={lit} />
      <path d={pleats([[[8, -14], [4, -17], [0, -16], 0.8], [[9, -20], [5, -20], [2, -18], 0.6]])} fill={dark} opacity="0.8" />
      <g className="fi-life-nod" style={{ transformOrigin: '-1px -32px', animationDuration: '3s' }}>
        <path d="M-4 -34H3V-30Q-1 -28.6 -4 -30.6Z" fill={SKIN.shade} />
        <path d="M-1 -51C-8 -52 -12.4 -47.6 -12 -43C-12.6 -41.8 -13.4 -41 -13 -40.2C-12.6 -39.8 -12.2 -39.6 -12.2 -38.8C-12.4 -35 -9 -32.4 -5 -32.4C1.6 -32.4 4 -37 4 -42Z" fill={SKIN.base} />
        <path d="M-12.2 -38.8C-12.4 -35 -9 -32.4 -5 -32.4C1.6 -32.4 4 -37 4 -42C1 -37 -5 -34.6 -12.2 -38.8Z" fill={SKIN.shade} opacity="0.5" />
        <path d="M-9.8 -42.8v1.8" stroke={HAIR.deep} strokeWidth="1.2" />
        <path d="M-11.8 -37.4Q-10.4 -36 -9 -37" fill="none" stroke="#A84A3C" strokeWidth="0.6" />
        <ellipse cx="-6.8" cy="-38.8" rx="1.8" ry="1.2" fill="#E88A78" opacity="0.5" />
        <path d="M-10 -46.4C-6 -44.6 -4 -44.6 -3.4 -42C-2.6 -44 0 -43.6 0 -41.4C0 -39.4 -1.6 -39 -2.2 -38.6C-1.6 -36 0 -34 1.6 -33.4C5.6 -35.6 6.8 -41 5.6 -46C4 -51.6 -8 -53 -10 -46.4Z" fill={HAIR.base} />
        <path d="M-10.8 -45.6C-11.4 -53 -6 -56 -1.4 -55.6C4 -55 6.8 -51 6 -45Q-3 -43.4 -10.8 -45.6Z" fill={cap} />
        <path d="M1.6 -55C5.4 -53 6.6 -49.6 6 -45L2.6 -44.6C3.6 -48.6 3.4 -52 1.6 -55Z" fill={INK} opacity="0.3" />
        <path d="M-10.4 -47C-14 -47.4 -17 -46.4 -18 -44.6C-15 -43.6 -12 -43.8 -10 -44.6Z" fill={shade(cap, 0.72)} />
      </g>
      {/* Braço sobre o joelho, com a mão que aponta. */}
      <path d="M2 -28.6C4.6 -26 3.6 -22 0 -20L-9.6 -17.4L-10.6 -21L-3 -24.4C-2.4 -27.4 -0.6 -29.4 2 -28.6Z" fill={shirt} />
      <path d="M3 -26.6C3.6 -23.6 2.6 -21.4 0 -20L-9.6 -17.4L-9.9 -18.6C-5 -20 0.6 -22 3 -26.6Z" fill={dark} opacity="0.75" />
      <path d="M-10 -21L-14.6 -21.4L-18 -22L-14.6 -20L-13.6 -17.6L-9.8 -17.4Z" fill={SKIN.base} stroke={SKIN.base} strokeWidth="0.9" />
    </g>
  )
}
