import { useDef } from '../../battle/art'
import { disc } from './house'
import { tone, type Scene } from './stage'

// Gente da loja, de perfil para o campo: o aprendiz (detchi) sai a 75% com a lanterna e a concha d'água, o patrão a 50%, de
// castiçal, e a 25% pega a vassoura. Cada um é desenhado no dobro do tamanho, com a origem no chão entre os pés. A luz quente
// vem da direita, do fogo que eles seguram; por trás, o papel aceso do shōji recorta as costas.
const MASTER_AT = 'translate(92 296.5) scale(.5)'
const DETCHI_AT = 'translate(166 297) scale(.5)'

// Patrão: quimono de listras miúdas até o tornozelo, haori escuro com o mon da casa e o cordão (himo), tabi branco e zōri.
const KIMONO = 'M-13 -50C-15 -34 -14 -18 -14.4 -5C-7 -3 4 -2.6 13 -5C12.4 -20 12 -36 10.6 -50Z'
const KIMONO_OVERLAP = 'M4 -48C7 -34 8 -18 6.4 -3.6L13 -5C12.4 -20 12 -36 10.6 -50Z'
const KIMONO_STRIPES = 'M-11 -48C-12.4 -32 -11.6 -18 -12 -5M-8 -47C-9 -32 -8.6 -18 -8.8 -4.4M-5 -46C-5.6 -32 -5 -18 -5.4 -3.8M-2 -46C-2.2 -32 -1.4 -18 -2 -3.4M1 -46C1.6 -32 2.2 -18 1.6 -3.2M7 -46C9 -34 9.6 -20 9 -4.2'
const KIMONO_FOLDS = 'M-9 -44C-6 -32 -9 -18 -7 -4.4L-4.4 -4C-6 -18 -3 -30 -6 -44ZM0 -44C3 -32 0 -20 2.6 -3.6L4.8 -3.8C3.6 -18 5 -32 3 -44Z'
const TABI = 'M-10 -6H-3.4C-2.6 -4 .6 -3 2.6 -2.2V0H-11ZM3 -6H9C10 -4 13.4 -3 15.6 -2.2V0H2.6Z'
const ZORI = 'M-12 -.4H4V1.4H-12ZM1.6 -.4H17V1.4H1.6Z'
const HAORI = 'M-5 -102.6C-11 -101.6 -15.6 -98.6 -17 -92C-19 -78 -18 -62 -20.6 -45C-13 -41.6 -4 -41 4 -43.4C6 -52 7.6 -62 8.4 -72C9.4 -82 10 -92 7.4 -97.6C5.4 -101 2.4 -102.8 -.6 -103Z'
const HAORI_FOLDS = 'M-14 -88C-12 -74 -15 -60 -15.6 -44.6L-12.4 -43.6C-11.6 -58 -9.6 -74 -14 -88ZM-6 -76C-3.6 -64 -7 -54 -6 -42.4L-3 -42.2C-3.4 -54 0 -64 -6 -76Z'
const HAORI_LIGHT = 'M-9.6 -84C-7.4 -72 -10 -58 -10 -43M-1 -78C1.4 -66 -1 -54 -.4 -42.4'
const CHEST = 'M.4 -102.6C5.4 -100.6 9.6 -96.6 10.4 -90C11.8 -78 11.4 -64 10.8 -50H4C6 -66 6.6 -86 .4 -102.6Z'
const HAORI_BAND = 'M-1.4 -103C4.6 -98 7.4 -88 6.8 -72C6.4 -62 5.2 -52 4 -43.4L6.8 -44.2C8.4 -54 9.2 -64 9.4 -73C9.8 -86 7 -97 1.4 -103.4Z'
const UNDER_COLLAR = 'M0 -103.6L6.4 -96.4L7.6 -98.4L3.4 -104.6Z'
const OBI = 'M8.6 -72C10 -72.4 11 -72.2 11.6 -72L11.4 -61.4H7.6Z'
const HIMO = 'M7.4 -78C9 -76.6 10.6 -76.6 11.8 -78M9.8 -77C8.8 -74 9.4 -71.6 9 -69M10 -77C11 -74 10.4 -72 11.2 -69.4'

// Cabeça de perfil: o rosto, a raspagem do alto (sakayaki), o cabelo dos lados e o coque (chonmage) dobrado para a frente.
const HEAD = 'M-5.4 -100C-6.4 -104 -9.8 -108 -10 -114.4C-10.2 -122 -4.6 -127.6 2.4 -127.6C8.4 -127.6 12 -124 11.8 -119.8L11.3 -117.8C12.4 -116 13.8 -114.8 14.6 -113.4C14.6 -112.6 13.4 -112.2 12.4 -112.1C12.4 -111.5 13 -111 12.9 -110.4C12.8 -110 12.2 -109.8 12.2 -109.4C12.3 -109 12.7 -108.6 12.4 -107.8C12 -107 12.4 -106.4 12 -105.4C11.2 -103.8 9 -103.6 6.8 -104L4.6 -104.8C4.4 -102.6 5 -100.6 6 -98.6Z'
const SAKAYAKI = 'M-8.8 -120.4C-6 -125.4 -1.4 -127.6 2.4 -127.6C7.4 -127.6 10.6 -125.4 11.4 -122.2C8.6 -121.2 6 -121.4 4 -121.4C-1 -122.6 -5.6 -122.4 -8.8 -120.4Z'
const SIDE_HAIR = 'M5.8 -121.4C1 -123 -5 -123 -8.8 -120.6C-11.4 -116 -10.6 -108.6 -6.2 -103.6C-4.4 -105.6 -3.2 -108.4 -2 -110.6L-.4 -116C1.6 -114.8 4.4 -115.4 5.2 -117.4Z'
const MAGE = 'M-10.6 -116.6C-13.4 -120.6 -12.4 -126 -7.4 -129C-3 -131.4 2.6 -131.4 6.2 -129.4C7 -128.6 6.6 -127.2 5.4 -127C1 -128.2 -3 -127.4 -5.6 -124.8C-7.4 -122.8 -8 -119.8 -8.2 -117Z'
const MASTER_EAR = 'M-1 -115.8C.6 -117.6 3 -116.4 2.6 -113.8C2.2 -111.6 .4 -110.4 -.6 -111.8Z'

// A marca da casa, o 水 no círculo, reduzida a traços.
const MARK = 'M0 -1.7v3.4M-1.7 -.9l1 .3l-1.1 1.3M1.6 -1l-1 .8l1.3 1.1'

// Braços do patrão. De castiçal: a manga pende do antebraço à frente do peito. De vassoura: as duas mãos no cabo, erguido.
const SLEEVE_DOWN = 'M-6.4 -99.6C-13 -97 -14.4 -87 -10.4 -79C-10.4 -71 -8.4 -61 -5 -55.6C2 -54 9.6 -56 13.4 -60.4C14.6 -67 15.6 -75 17.6 -82.4C11.6 -84 4.4 -85 1.6 -91C.6 -96 -2 -100 -6.4 -99.6Z'
const SLEEVE_DOWN_FOLDS = 'M-9 -80C-3 -76 5 -77 15 -81.6L14.6 -79C6 -74 -3 -73 -9.6 -77ZM-4 -74C-4.6 -66 -3 -60 -1 -55L1.6 -55.2C-.6 -61 -1.4 -67 -.6 -74ZM6 -75C4.6 -68 5.6 -62 6.6 -56.4L8.8 -57.4C7.8 -63 8 -69 9.4 -76Z'
const HAND_DOWN = 'M15.6 -84.4C18.6 -86.6 22 -86.6 24 -85.2C25.4 -84.4 25 -82.6 23.4 -82C21 -80.6 18 -80.2 15.8 -80.6Z'
const TESHOKU = 'M20 -83.6L31 -86M27 -87.6H39.4L37.4 -84.6H29.2Z'
const CANDLE = 'M31.4 -87.6L31.8 -97H34.6L35 -87.6Z'
const FLAME = 'M33.2 -97C30.4 -100.4 31.8 -104.4 33.6 -108C35.6 -104 36.2 -100.2 33.2 -97Z'
const SLEEVE_UP = 'M-6.4 -99.6C-13.4 -97 -14 -87.6 -8.4 -80C-8.6 -72.6 -6 -64 -1.4 -60.6C4.6 -60.4 10.4 -64.6 12 -71L15 -82.4L9.6 -87.4C5.4 -85.6 2.6 -87 1.6 -91C.6 -96 -2 -100 -6.4 -99.6Z'
const SLEEVE_UP_FOLDS = 'M-7.4 -80.6C-2 -77 5 -78 12 -83L13.4 -80.6C6 -75 -2 -73.4 -8 -77.4ZM-2 -74C-3 -68 -1 -64 1.6 -60.8L4 -61.4C1.6 -65 1 -69 2 -74.6Z'
const FOREARM_UP = 'M9 -87L14.4 -81.8L18.8 -88.4L15.4 -92.4Z'
const FAR_FOREARM = 'M7 -95L10 -88L18.4 -99L15 -103Z'
const FAR_CUFF = 'M4.6 -96L10.6 -86L13.6 -89.6L8.8 -98Z'
const FISTS = 'M14.4 -91.6C15 -94 18.4 -94.4 20 -92.4C21 -90.6 20.4 -87.8 18.4 -87C16.2 -86.6 14 -88.6 14.4 -91.6ZM16.6 -102.4C17.2 -104.8 20.6 -105.2 22 -103.2C23 -101.4 22.4 -98.8 20.6 -98C18.4 -97.6 16.2 -99.6 16.6 -102.4Z'
const KNUCKLES = 'M16.6 -93.4l.6 5.6M18.4 -93.6l.4 5.8M18.8 -104.2l.6 5.6M20.6 -104.2l.4 5.6'
// Vassoura de palha (hōki): o cabo de bambu, as amarras e o leque de fibra, que abre para a ponta.
const BROOM_STICK = 'M13.2 -72L27.6 -138'
const BROOM_HEAD = 'M25.4 -136L30.4 -135C33.4 -142 38.6 -150 41 -159C36 -165 27 -167 19.4 -163.6C20.4 -154 23.4 -145 25.4 -136Z'
const BROOM_STRAWS = 'M26.4 -137C24.6 -146 22.4 -155 21.4 -165.6M27.2 -137C26.4 -146 25.4 -156 25.6 -167.4M28 -137C28.6 -146 29.4 -156 30.4 -167.6M28.8 -136.6C30.6 -145 33.4 -154 35.4 -165M29.6 -136C32.6 -143 36.6 -151 39.6 -161.6'

// Aprendiz: menino de cabeça raspada, quimono de listras (shima) arregaçado no obi, avental índigo da casa (maekake) e os
// tamancos que estavam na pedra.
const BOY_LEGS = 'M-7.6 -24C-7.6 -16 -6.8 -10 -6.6 -3.6H-1.6C-1.2 -10 -.6 -16 -.6 -24ZM2 -24C2.8 -16 3.4 -10 3.6 -3.6H8.8C9 -10 9.6 -16 9 -24Z'
const BOY_FEET = 'M-7 -5H-1.6C0 -4 2 -3.4 2.8 -2.4H-7.4ZM3.4 -5H8.8C10.4 -4 12.4 -3.4 13.2 -2.4H3Z'
const BOY_GETA = 'M-8.6 -2.6H4V-1H-8.6ZM1.8 -2.6H14.4V-1H1.8ZM-6 -1h2V1h-2ZM0 -1h2V1h-2ZM4.4 -1h2V1h-2ZM10.4 -1h2V1h-2Z'
const BOY_KIMONO = 'M-2 -72C-7 -71 -10 -67 -10.4 -61C-11.4 -50 -10.4 -36 -11.4 -21C-5 -18.6 5 -18.4 12 -21C11.8 -34 11.4 -48 10.2 -59C9.4 -66 6.6 -70.4 3 -72Z'
const BOY_STRIPES = 'M-7.6 -68C-9 -54 -8 -36 -8.6 -20.4M-4.6 -70.6C-6 -56 -5 -38 -5.4 -19.8M-1.4 -71C-2.6 -56 -1.8 -38 -2 -19.4M8 -63C8.8 -48 9.2 -34 9.4 -20.4'
const BOY_FOLDS = 'M-9 -44C-6 -36 -8.6 -28 -7.4 -20L-4.6 -19.6C-6 -28 -3.6 -36 -6.4 -44Z'
const BOY_COLLAR = 'M-1 -72.4L6.6 -60L8.2 -62L3.6 -72.6Z'
const APRON = 'M.4 -47H10.8L12.8 -24.4C8.6 -22.8 4 -22.8 -.4 -24Z'
const BOY_OBI = 'M-10.9 -51.4C-4 -49.8 4 -49.8 10.9 -51.6L11.1 -46.6C4 -45 -4 -45 -10.8 -46.4Z'
const BOY_HEAD = 'M-3.6 -69.4C-4.4 -72.6 -8.4 -75.6 -8.8 -82C-9.2 -89.4 -3.6 -94.4 2.8 -94.4C9.4 -94.4 12.8 -90 12.4 -85.4L12 -83.4C13 -82.2 13.8 -81 14.2 -79.9C14.2 -79.2 13.2 -78.9 12.5 -78.8L12.8 -77.4C12.4 -77 11.6 -76.6 11.8 -76.1C12.2 -75.6 12.7 -75.6 12.5 -74.8C12 -72.6 10 -71.6 7.4 -72L4.8 -72.6L5.6 -68Z'
const BOY_SCALP = 'M6 -86.4C2 -86 -1.6 -83 -4.4 -76.6C-7 -78.4 -8.6 -80 -8.8 -82C-9.2 -89.4 -3.6 -94.4 2.8 -94.4C8.6 -94.4 11.8 -91.2 12.3 -87.6C10 -86.8 8 -86.6 6 -86.4Z'
const BOY_EAR = 'M-.6 -82.6C1 -84.4 3.6 -83.2 3.2 -80.4C2.8 -78.2 1 -77 0 -78.4Z'
const BOY_FAR_ARM = 'M7 -67C12 -66 16 -64 19.6 -62.6L18.8 -57C18.6 -52 18 -47 16.4 -43C12.4 -42 9 -44 7.6 -48Z'
const BOY_FAR_HAND = 'M18.6 -62.6C21 -64 24 -63.6 25 -62C25.4 -60.2 23.6 -58.6 21.6 -58.4L18.4 -58.6Z'
const BOY_SLEEVE = 'M-2.6 -70.4C-8.4 -69.6 -12 -63 -14 -55C-14 -49.6 -12.4 -44.6 -9 -42.4C-5 -42.4 -1.6 -46 -.4 -51C1 -57 2.4 -64 1.4 -68Z'
const BOY_SLEEVE_FOLDS = 'M-9.6 -62C-8 -57 -10 -50 -8.6 -43L-6.4 -43.2C-7.4 -50 -5 -57 -7.6 -63Z'
const BOY_FOREARM = 'M-12.6 -50.6C-15.4 -53 -16.8 -58 -17.4 -63.6L-13.2 -64.4C-12 -60 -10.4 -57 -8 -55Z'
const BOY_FIST = 'M-18.4 -63.4C-19 -66.4 -17 -68.8 -14.6 -68.6C-12.4 -68.2 -11.6 -65.6 -12.4 -63.2C-14 -61.6 -17 -61.6 -18.4 -63.4Z'
// Concha (hishaku) com que ele joga água na gata, e o balde (teoke) aos pés dele.
const LADLE = 'M-13 -57L-19.6 -92'
const LADLE_CUP = 'M-25.6 -101.4L-15.4 -103.2L-14 -93.6C-17 -91.2 -21 -90.6 -24 -91.8Z'
const TEOKE = 'M-32 -21H-13L-14.6 0H-30.4Z'
const TEOKE_HANDLE = 'M-31 -20V-33H-28.6V-20ZM-16.4 -20V-33H-14V-20ZM-32 -33.4H-13V-30.8H-32Z'
// Lanterna de papel (chōchin) do aprendiz, pendurada numa vareta; origem na ponta da vareta.
const CHOCHIN = 'M-5.4 6.4C-11 10 -12 15 -12 20C-12 25 -11 30 -5.4 33.6H5.4C11 30 12 25 12 20C12 15 11 10 5.4 6.4Z'
const CHOCHIN_RIBS = [[10, 9], [13.4, 11], [16.8, 11.8], [20.2, 12], [23.6, 11.8], [27, 11], [30.2, 9]].map(([y, r]) => `M${-r} ${y}Q0 ${y + 2.6} ${r} ${y}`).join('')

function Defs({ dawn }: { dawn: boolean }) {
  const def = useDef()
  const across = (id: string, x1: number, x2: number, colors: string[]) => (
    <linearGradient id={def.id(id)} x1={x1} x2={x2} gradientUnits="userSpaceOnUse">
      {colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}
    </linearGradient>
  )
  return (
    <defs>
      {across('people-skin', -10, 14, dawn ? ['#7A5442', '#B8866A', '#F0C8A4'] : ['#3E2620', '#8A5A3E', '#F2B878'])}
      {across('people-scalp', -10, 13, dawn ? ['#5A5458', '#8E8486', '#D0B8A8'] : ['#2A2830', '#5C5050', '#C09470'])}
      {across('people-haori', -20, 18, dawn ? ['#2A2A3A', '#3E3C50', '#6E6068'] : ['#12121C', '#262636', '#5E4640'])}
      {across('people-kimono', -14, 13, dawn ? ['#5A5460', '#847C80', '#B8A494'] : ['#26242E', '#4C4650', '#9A7258'])}
      {across('people-shima', -12, 20, dawn ? ['#54606E', '#8A96A0', '#C8BCA8'] : ['#242A36', '#4E5662', '#B08A62'])}
      {across('people-apron', 0, 13, dawn ? ['#2A4270', '#4A6A9A'] : ['#16223E', '#3E4A6A'])}
      <radialGradient id={def.id('people-paper')}>
        <stop offset="0" stopColor="#FFF6D0" />
        <stop offset=".5" stopColor="#FFD488" />
        <stop offset="1" stopColor="#D8762C" />
      </radialGradient>
      {/* Contraluz do shōji no chão: a sombra deles vem para o lado de quem olha. */}
      <linearGradient id={def.id('people-cast')} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#020305" stopOpacity={0.6} />
        <stop offset="1" stopColor="#020305" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

function Master({ s, dawn }: Scene) {
  const def = useDef()
  const broom = s >= 3
  const [skin, haori] = [def.url('people-skin'), def.url('people-haori')]
  return (
    <g transform={MASTER_AT} fill="none">
      <path d="M-13 0H16L26 32H-24Z" fill={def.url('people-cast')} />
      <path d={ZORI} fill="#1E140E" />
      <path d={TABI} fill={tone(dawn, ['#8E8078', '#D8CCC0'])} />
      <path d="M-10 -6L-11 0H-6L-6.6 -6ZM3 -6L2.6 0H6L5.8 -6Z" fill="#2A2228" opacity={0.6} />
      <path d={KIMONO} fill={def.url('people-kimono')} />
      <path d={KIMONO_OVERLAP} fill="#C08A5C" opacity={0.25} />
      <path d={KIMONO_STRIPES} stroke="#17151C" strokeWidth={0.7} opacity={0.7} />
      <path d={KIMONO_FOLDS} fill="#0C0A10" opacity={0.45} />
      <path d="M4 -48C7 -34 8 -18 6.4 -3.6" stroke="#0C0A10" strokeWidth={0.9} />
      <path d={CHEST} fill={def.url('people-kimono')} />
      <path d={OBI} fill={tone(dawn, ['#A87434', '#D0A050'])} />
      {broom && <path d={FAR_CUFF} fill="#1E1C28" />}
      {broom && <path d={FAR_FOREARM} fill={skin} />}
      <path d={HAORI} fill={haori} />
      <path d={HAORI_FOLDS} fill="#06060C" opacity={0.5} />
      <path d={HAORI_LIGHT} stroke="#7A6E80" strokeWidth={0.8} opacity={0.4} />
      <path d={HAORI_BAND} fill={tone(dawn, ['#4E3E44', '#7A6C74'])} stroke="#0A0A10" strokeWidth={0.4} />
      <path d={HIMO} stroke="#E8D8C0" strokeWidth={0.8} />
      {/* O papel aceso atrás contorna as costas do haori. */}
      <path d="M-17 -92C-19 -78 -18 -62 -20.6 -45" stroke="#E8A050" strokeWidth={0.9} opacity={0.7} />

      <g transform="translate(0 -101) scale(.85) translate(0 101)">
        <path d={HEAD} fill={skin} />
        <path d="M4.6 -104.8C2 -106 .4 -108 -.4 -110.4C-1 -106 -2 -102 -5.4 -100L6 -98.6C5 -100.6 4.4 -102.6 4.6 -104.8Z" fill="#1E0E0A" opacity={0.5} />
        <path d={UNDER_COLLAR} fill={tone(dawn, ['#C8B098', '#F0E4D4'])} />
        <path d={SAKAYAKI} fill={def.url('people-scalp')} />
        <path d={SIDE_HAIR} fill="#120E12" />
        <path d="M-8 -119C-9.4 -114 -8.4 -109 -5.8 -105M-5 -120.6C-7 -115 -5.8 -110 -4.4 -107.4M-1 -121C-2.6 -118.6 -2.4 -116 -1.4 -113.4" stroke="#4A4048" strokeWidth={0.5} />
        <path d={MAGE} fill="#120E12" stroke="#3E343C" strokeWidth={0.3} />
        <path d="M-10.8 -126.6L-6.8 -122.6" stroke="#D8C8B0" strokeWidth={1.1} />
        <path d="M-4 -129.6C-1 -130.4 2.4 -130.2 5 -129" stroke="#8A7470" strokeWidth={0.6} />
        <path d={MASTER_EAR} fill="#A06A48" stroke="#3A1E16" strokeWidth={0.5} />
        {/* Sobrancelha franzida e olho aberto, virado para a gata. */}
        <path d="M6.8 -121L11.8 -118.9" stroke="#1A1012" strokeWidth={1.1} strokeLinecap="round" />
        <path d="M7.6 -116.6Q9.2 -118.4 11 -117L10.6 -115.8Q9 -115.4 7.6 -116.6Z" fill="#F4E4D0" stroke="#140A0A" strokeWidth={0.4} />
        <circle cx="10" cy="-116.6" r="0.8" fill="#140A0A" />
        <path d="M12.4 -109.6L9.8 -109M9 -112.6Q8 -110.8 8.4 -108.8" stroke="#5A2A1E" strokeWidth={0.6} />
        <path d="M11.3 -117.8C12.4 -116 13.8 -114.8 14.6 -113.4" stroke="#FFE0AC" strokeWidth={0.6} />
      </g>

      {broom ? (
        <g>
          <path d={FOREARM_UP} fill={skin} />
          <path d={SLEEVE_UP} fill={haori} stroke="#0A0A12" strokeWidth={0.4} />
          <path d={SLEEVE_UP_FOLDS} fill="#06060C" opacity={0.5} />
          <g className="odo-broom" style={{ transformOrigin: '18px -95px' }}>
            <path d={BROOM_STICK} stroke="#20160C" strokeWidth={2.6} strokeLinecap="round" />
            <path d={BROOM_STICK} stroke={tone(dawn, ['#8A7044', '#C8A868'])} strokeWidth={1.6} strokeLinecap="round" />
            <path d={BROOM_HEAD} fill={tone(dawn, ['#6E5A34', '#B09458'])} stroke="#20160C" strokeWidth={0.5} />
            <path d={BROOM_STRAWS} stroke="#33260F" strokeWidth={0.6} />
            <path d="M31 -138C34.6 -145 38.4 -152 40.6 -159" stroke="#F0C880" strokeWidth={0.7} opacity={0.6} />
            <path d="M24.4 -139.6L31.6 -138M23.8 -143L33 -141" stroke="#8A2A22" strokeWidth={1.2} />
          </g>
          <path d={FISTS} fill={skin} stroke="#3A1E16" strokeWidth={0.4} />
          <path d={KNUCKLES} stroke="#5A2A1E" strokeWidth={0.4} />
        </g>
      ) : (
        <g>
          <path d={TESHOKU} fill="#2A2420" stroke="#2A2420" strokeWidth={1.4} />
          <path d={CANDLE} fill="#F4E2C0" />
          <path d="M27 -87.4H39.4" stroke="#C89858" strokeWidth={0.7} />
          <circle className="odo-flame" cx="33.4" cy="-101" r="26" fill={def.url('odo-lamp')} />
          <path className="odo-flame" d={FLAME} fill="#FFB040" />
          <path d="M33.2 -97.4C31.6 -99.8 32.6 -102 33.5 -104C34.6 -102 35 -99.8 33.2 -97.4Z" fill="#FFF8DC" />
          <path d={HAND_DOWN} fill={skin} stroke="#3A1E16" strokeWidth={0.4} />
          <path d={SLEEVE_DOWN} fill={haori} stroke="#0A0A12" strokeWidth={0.4} />
          <path d={SLEEVE_DOWN_FOLDS} fill="#06060C" opacity={0.5} />
          <path d="M17.6 -82.4C15.6 -75 14.6 -67 13.4 -60.4" stroke="#F0A858" strokeWidth={0.9} opacity={0.9} />
        </g>
      )}
      {/* Mon da casa no ombro do haori. */}
      <g transform="translate(-9 -90)" stroke="#B0A09C">
        <circle r="2.6" strokeWidth={0.5} />
        <path d={MARK} strokeWidth={0.5} />
      </g>
    </g>
  )
}

function Apprentice({ dawn }: Scene) {
  const def = useDef()
  const [skin, shima] = [def.url('people-skin'), def.url('people-shima')]
  return (
    <g transform={DETCHI_AT} fill="none">
      <path d="M-9 0H14L18 28H-20Z" fill={def.url('people-cast')} />
      <path d="M-34 1.4H-10L-8 4H-36Z" fill="#020305" opacity={0.5} />
      <path d={TEOKE_HANDLE} fill={tone(dawn, ['#4A3624', '#8E6E4A'])} stroke="#120B07" strokeWidth={0.5} />
      <path d={TEOKE} fill={tone(dawn, ['#5A4028', '#A07C50'])} stroke="#120B07" strokeWidth={0.6} />
      <path d="M-28 -20L-27 0M-24 -20L-23.6 0M-20 -20L-20.4 0" stroke="#20150C" strokeWidth={0.6} />
      <path d="M-13.6 -20L-15 0H-18.4L-17.6 -20Z" fill="#F0A858" opacity={0.45} />
      <path d="M-31.4 -14.6H-13.6M-30.6 -4.6H-14.4" stroke="#1E140A" strokeWidth={1.8} />
      <path d={disc(-22.5, -21, 9.6, 2)} fill="#1A110A" />
      <path d={disc(-22.4, -20.6, 8, 1.3)} fill={tone(dawn, ['#6A7EA8', '#B8C0D8'])} />
      <path d="M-20 -20.8Q-17 -20 -15.4 -20.6" stroke="#FFD898" strokeWidth={0.7} />

      <path d={BOY_FAR_ARM} fill="#3A3A44" />
      <path d={BOY_LEGS} fill={skin} />
      <path d="M-7.6 -24H9V-19C4 -16.6 -3 -16.6 -7.4 -19Z" fill="#120A0A" opacity={0.5} />
      <path d={BOY_FEET} fill={skin} />
      <path d={BOY_GETA} fill="#4A321E" />
      <path d="M-8.4 -2.5H4M2 -2.5H14.4" stroke="#C89458" strokeWidth={0.6} />
      <path d={BOY_KIMONO} fill={shima} />
      <path d={BOY_STRIPES} stroke="#141822" strokeWidth={1.1} opacity={0.65} />
      <path d={BOY_FOLDS} fill="#0A0C12" opacity={0.5} />
      <path d={APRON} fill={def.url('people-apron')} />
      <path d="M4.4 -45C4 -38 5 -30 4.2 -23.4M9 -45C9.4 -38 10 -30 10.2 -23.6" stroke="#0A1226" strokeWidth={0.7} opacity={0.7} />
      <g transform="translate(6.4 -35)" stroke="#E0D0B4">
        <circle r="3.2" strokeWidth={0.6} />
        <path d={MARK} strokeWidth={0.6} />
      </g>
      <path d={BOY_OBI} fill={tone(dawn, ['#6A3426', '#A85A3E'])} />
      <path d="M-10.8 -48.8C-4 -47.4 4 -47.4 11 -49" stroke="#1E0E0A" strokeWidth={0.5} />
      <path d="M10.2 -59C11.4 -48 11.8 -34 12 -21" stroke="#FFC070" strokeWidth={0.9} opacity={0.8} />
      <path d={BOY_COLLAR} fill="#1A1C26" />

      <g transform="translate(1 -69) scale(.8) translate(-1 69)">
        <path d={BOY_HEAD} fill={skin} />
        <path d="M4.8 -72.6C2 -73.4 0 -75 -1.2 -77.4C-1.6 -73.4 -2.4 -71 -3.6 -69.4L5.6 -68Z" fill="#1E0E0A" opacity={0.5} />
        <path d={BOY_SCALP} fill={def.url('people-scalp')} />
        <path d={BOY_EAR} fill="#B07A54" stroke="#3A1E16" strokeWidth={0.5} />
        {/* Olho arregalado e boca aberta de susto, virados para a gata. */}
        <path d="M8.2 -87.4Q10 -88.6 11.8 -87.2" stroke="#2A1816" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M8 -83.4Q9.8 -86 12 -84.2L11.6 -82.2Q9.6 -81.4 8 -83.4Z" fill="#F4E4D0" stroke="#1A0C0A" strokeWidth={0.5} />
        <circle cx="10.8" cy="-83.4" r="1" fill="#140A0A" />
        <path d="M12.6 -77.4Q10.8 -78 10.2 -76.4Q10.6 -74.8 12.4 -75.2Z" fill="#3A120E" />
      </g>

      <g className="odo-ladle" style={{ transformOrigin: '-10px -52px' }}>
        <path d={LADLE} stroke="#1E150B" strokeWidth={2.2} strokeLinecap="round" />
        <path d={LADLE} stroke={tone(dawn, ['#A0854E', '#D8BC80'])} strokeWidth={1.3} strokeLinecap="round" />
        <path d={LADLE_CUP} fill={tone(dawn, ['#7E6440', '#BC9C68'])} stroke="#1E150B" strokeWidth={0.5} />
        <path d="M-22.2 -101.8L-21 -91.4M-18.6 -102.4L-17.4 -91.4M-25.2 -98L-14.8 -99.8" stroke="#33240F" strokeWidth={0.5} />
        <path d="M-15.6 -103L-14.2 -93.8" stroke="#FFD898" strokeWidth={0.7} />
        <path d={BOY_FOREARM} fill={tone(dawn, ['#8A5A3E', '#C8987A'])} stroke="#3A1E16" strokeWidth={0.4} />
        <path d={BOY_FIST} fill={tone(dawn, ['#A8704A', '#D8A888'])} stroke="#3A1E16" strokeWidth={0.4} />
        <path d="M-17.6 -65.4h4.6M-17.8 -63.6h4.8" stroke="#5A2A1E" strokeWidth={0.4} />
      </g>
      <path d={BOY_SLEEVE} fill={shima} stroke="#0E1018" strokeWidth={0.4} />
      <path d="M-11.4 -60C-12 -54 -11.4 -48 -9.8 -43.4M-4.4 -69C-7 -60 -5.6 -52 -5 -44.4M-1.4 -69C-2.6 -62 -2.4 -56 -2.4 -48.4" stroke="#141822" strokeWidth={1} opacity={0.65} />
      <path d={BOY_SLEEVE_FOLDS} fill="#0A0C12" opacity={0.45} />

      <path d="M18 -60L31 -64" stroke="#3A281A" strokeWidth={1.5} strokeLinecap="round" />
      <path d={BOY_FAR_HAND} fill="#F2B878" stroke="#3A1E16" strokeWidth={0.4} />
      <g className="odo-lantern" style={{ transformOrigin: '31px -64px' }}>
        <g transform="translate(31 -64)">
          <path d="M0 0V3.4M-3 6.4Q0 .6 3 6.4" stroke="#140E0C" strokeWidth={0.9} />
          <path d={CHOCHIN} fill={def.url('people-paper')} opacity={dawn ? 0.9 : 1} />
          <path d={CHOCHIN_RIBS} stroke="#A8581C" strokeWidth={0.6} opacity={0.75} />
          <path d={CHOCHIN_RIBS} stroke="#FFFBE4" strokeWidth={0.4} opacity={0.7} transform="translate(0 1)" />
          <text y="23.4" fontSize="9" textAnchor="middle" fill="#6A2A10" fontFamily="serif">水</text>
          <path d="M-6 5H6V8H-6ZM-6 32.4H6V35.4H-6Z" fill="#140E0C" />
          <path d="M1 5.4H5.6M1 32.9H5.6" stroke="#8A6A50" strokeWidth={0.5} />
          <circle cy="20" r="46" fill={def.url('odo-lamp')} opacity={dawn ? 0.35 : 1} />
        </g>
      </g>
    </g>
  )
}

export function People(scene: Scene) {
  if (scene.s < 1) return null
  return (
    <g className="odo-people">
      <Defs dawn={scene.dawn} />
      {scene.s >= 2 && <Master {...scene} />}
      <Apprentice {...scene} />
    </g>
  )
}
