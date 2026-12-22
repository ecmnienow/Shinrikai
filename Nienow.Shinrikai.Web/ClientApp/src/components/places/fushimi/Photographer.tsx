import { shade } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { HAIR, INK, pleats, SKIN } from './cloth'
import { PALETTE, type Season } from './layout'

/** Visitante de joelho no chão, com a câmera apontada para o gato à direita. */
export function Photographer({ s }: { s: Season }) {
  const summer = s === 1
  const coat = ['#5E8C86', '#EFC23A', '#7A7440'][s]
  const pants = ['#5A5A68', '#8A7A5C', '#3E4658'][s]
  const pack = ['#C87A3C', '#3E5A8C', '#8E3A2C'][s]
  const [dark, lit] = [shade(coat, 0.68), mix(coat, PALETTE.light[s], 0.45)]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Perna de trás ajoelhada: canela no chão e a ponta do tênis. */}
      <path d="M-28 1.6C-30 -3 -28 -7 -24.6 -7.4L-19 -6.4L-18 1.6Z" fill="#EDEAE2" />
      <path d="M-28.4 1.6C-29.6 -1.4 -29.4 -4 -28 -6L-26.4 -5.4C-27.4 -3 -27.4 -0.6 -26.4 1.6Z" fill="#A83A30" />
      <path d="M-21.4 -7.8C-14 -9.6 -8 -11 -7.6 -16C-8 -22 -12 -26 -11 -30L4 -29C5 -20 6.4 -10 4.6 -3C3.6 1.6 0 2 -4 1.8L-20.6 1.4Z" fill={shade(pants, 0.8)} />
      <path d="M-20.6 1.4L-4 1.8C0 2 3.6 1.6 4.6 -3C0 -1 -10 -3 -20.8 -2.6Z" fill={INK} opacity="0.4" />
      {/* Perna da frente, com o joelho alto. */}
      <path d="M9 1.8C8.6 -1.8 10.6 -4 13.6 -4.2L18 -4C22 -3 25 -1.4 25.4 1.8Z" fill="#EDEAE2" />
      <path d="M9 1.8V0.4H25L25.4 1.8Z" fill="#A83A30" />
      <path d="M-11 -30C-4 -36 8 -34.6 18.4 -31.4C22 -29.8 22.4 -26.4 21 -23L17.8 -3.4H10.4L12 -20L-2 -18C-8 -18.4 -12.6 -24 -11 -30Z" fill={pants} />
      <path d="M12 -20L-2 -18C-7 -18.2 -11.4 -22 -11.4 -27C-4 -22 6 -24 14 -25.4C15.6 -18 14.8 -10 13 -3.4H10.4Z" fill={INK} opacity="0.32" />
      <path d="M-6 -32.6C2 -34.4 10 -33 18 -30.6C21 -29.4 21.4 -26.6 20.2 -23L18.4 -12" fill="none" stroke={mix(pants, PALETTE.light[s], 0.5)} strokeWidth="0.9" />
      <path d={pleats([[[19.6, -26], [15, -22.6], [12.6, -21], 0.9], [[18.6, -14], [15, -11.4], [12, -12], 0.7], [[-8, -30], [-3, -26], [4, -27], 0.8]])} fill={INK} opacity="0.5" />
      {/* Mochila, tronco inclinado para a câmera e o cordão. */}
      <path d="M-9 -63C-16.6 -64 -20.6 -58 -20.4 -48C-20.2 -38 -17 -32.4 -9 -32.6Z" fill={pack} />
      <path d="M-20.4 -48C-20.2 -38 -17 -32.4 -9 -32.6L-9 -38C-14 -38 -17 -42 -20.4 -48Z" fill={shade(pack, 0.62)} />
      <path d="M-18.6 -50C-18.4 -44 -16.6 -40 -12.6 -39.4L-12 -50.4Z" fill={mix(pack, '#FFFFFF', 0.18)} />
      <path d="M-18.4 -51.6L-11 -51.8M-15 -63.6C-15 -67 -10.6 -67 -10.4 -63.4" fill="none" stroke={shade(pack, 0.5)} strokeWidth="1" />
      <path d="M-11.6 -29C-12.6 -40 -12 -54 -6 -62.6C-2 -66.6 5 -66 8 -62C10.6 -54 8 -40 5.4 -28.4Q-3 -25.6 -11.6 -29Z" fill={coat} />
      <path d="M-11.6 -29C-12.6 -40 -12 -54 -6 -62.6L-2.6 -64.8C-7 -54 -7.4 -40 -6 -27.4Z" fill={lit} />
      <path d="M8 -62C10.6 -54 8 -40 5.4 -28.4L0 -27C4 -38 5.4 -50 4.4 -58Z" fill={dark} opacity="0.6" />
      <path d={pleats([[[-10, -36], [-4, -33], [3, -36], 1], [[-9, -43], [-3, -40], [4, -43], 0.8]])} fill={dark} opacity="0.8" />
      <path d="M-3.4 -64C-7.6 -56 -8 -46 -6.6 -38" fill="none" stroke={shade(pack, 0.7)} strokeWidth="2.2" />
      {/* Braço de trás sustenta a lente. */}
      <path d="M5 -60C11 -56.6 15 -55 19.6 -59.4L23.4 -69L27 -67.4C26 -59 21 -49.6 14.6 -49.2C9 -48.8 5 -52 3 -55Z" fill={summer ? SKIN.shade : dark} />
      <path d="M22.8 -69.6C23 -73 25 -75 27.4 -74.6C29.4 -73.4 29.4 -69.6 27.2 -66.6Z" fill={SKIN.base} />
      <g className="fi-life-ear" style={{ transformOrigin: '2px -64px', animationDuration: '9s' }}>
        <path d="M-1 -73L6 -71L6.8 -64C3.4 -61.4 -1.2 -62 -3.2 -64.6Z" fill={SKIN.base} />
        <path d="M2 -71.6L6 -71L6.8 -64C5.6 -63 4 -62.6 2.6 -62.6C3.4 -65.6 3.2 -68.6 2 -71.6Z" fill={SKIN.shade} />
        <path d="M-5.4 -66.4C-2 -63.4 4 -63 7.8 -65.6L8.6 -61.6C4 -58.6 -3 -59.2 -6.6 -62.4Z" fill={lit} />
        <path d="M1.6 -87C9 -88.6 13.6 -85 13.6 -80.6C14 -79 15.4 -77.6 15.2 -76.6C14.8 -76 14 -76 14 -75.2C14.2 -73.6 13.6 -72.2 13 -71C11 -68.6 5 -68.6 2 -71C-1.6 -75 -1.6 -83 1.6 -87Z" fill={SKIN.base} />
        <path d="M13 -71C11 -68.6 5 -68.6 2 -71C0.6 -72.6 -0.4 -75 -0.6 -77.4C4 -72.6 8.6 -71 13 -71Z" fill={SKIN.shade} opacity="0.55" />
        <path d="M13.4 -83C13 -90 6.6 -92.4 1 -91C-5 -89.4 -7.4 -82 -5.4 -75.6C-4 -71.6 0 -70.6 2.6 -72.4C3.6 -74.6 3.6 -76.6 4.6 -79C7 -82 10 -82.6 13.4 -83Z" fill={HAIR.base} />
        <path d="M-3.6 -86C-1.6 -89 2 -90 5.4 -89.4M-4 -81C-2.6 -85.4 1 -87.6 6 -87.4M-3.4 -76.6C-2.6 -81 0 -84 4 -85" fill="none" stroke={HAIR.sheen} strokeWidth="0.6" />
        <path d="M4 -80C5.6 -81 6.8 -79.4 6.2 -77.4C5.6 -76 4.6 -75.8 4 -76.6Z" fill={SKIN.base} stroke={SKIN.shade} strokeWidth="0.5" />
        {summer && <path d="M-6 -83C-6 -91 0 -94 5 -93C10.4 -92 13.4 -88 13.4 -83.6L-6 -82Z" fill="#3E5A54" />}
        {summer && <path d="M-6 -84.4L-13 -82.4C-12 -80.4 -9 -80 -5.4 -81Z" fill="#2A403C" />}
        {/* Câmera colada ao olho, com o clarão da lente. */}
        <path d="M13 -82.4H21.4V-72.4H12.6V-79Z" fill="#23232B" />
        <path d="M14.6 -84.6H19.4V-82.4H14.6Z" fill="#3A3A46" />
        <path d="M21.4 -81L29 -81.6V-72.8L21.4 -73.6Z" fill="#34343E" />
        <path d="M23.6 -81.2V-73.4M26 -81.4V-73" stroke="#6A6A78" strokeWidth="0.7" />
        <path d="M29 -81.6C30.6 -79.6 30.6 -74.8 29 -72.8Z" fill="#7A9CC8" />
        <path d="M13.4 -81.4H20.8M21.8 -80H28.6" stroke="#8A8A98" strokeWidth="0.6" />
      </g>
      {/* Braço da frente, com o cotovelo apoiado no joelho. */}
      <path d="M-3 -61C3 -62.6 6.4 -58 7.6 -52L15 -43.6L17.4 -68L21.4 -67.6C22 -56 21.4 -44 18.6 -37.4C15.6 -34.4 11.6 -36 8.6 -39L-2.4 -51.6C-5 -55.4 -5.6 -60 -3 -61Z" fill={summer ? SKIN.base : coat} />
      <path d="M15 -43.6L17.4 -68L18.6 -67.9C18.6 -56 17.8 -46 15.4 -40ZM18.6 -37.4C15.6 -34.4 11.6 -36 8.6 -39L-2.4 -51.6C2 -50 8 -43 13 -40C15 -39 17 -38 18.6 -37.4Z" fill={summer ? SKIN.shade : dark} opacity="0.8" />
      {summer && <path d="M-3 -61C3 -62.6 6.4 -58 7.6 -52L3.4 -45.4L-2.4 -51.6C-5 -55.4 -5.6 -60 -3 -61Z" fill={lit} />}
      <path d="M16.8 -68C16 -71.6 17.6 -74 20 -74C22.6 -74 23.2 -70.4 21.8 -67.4Z" fill={SKIN.base} />
      <path d="M18 -72.4L21.8 -72.2M17.8 -70.6L21.9 -70.4" stroke={SKIN.shade} strokeWidth="0.5" />
    </g>
  )
}
export const PHOTO_CAST = 'M-29 0L-20 -8L-10 -16L-20 -36C-22 -56 -16 -66 -8 -64C-8 -84 0 -93 8 -92L30 -82V-72L24 -60L18 -36L22 -28L18 -4L25 0Z'
