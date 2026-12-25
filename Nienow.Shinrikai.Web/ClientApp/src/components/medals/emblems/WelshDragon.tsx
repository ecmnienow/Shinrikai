/** Pedras da torre, das que pegam o luar às da sombra. */
const STONES = [
  ['#b3bfcb', 'M-49.5 51L-49.5 45L-49 44.5L-46.5 44L-39.5 43L-37 43.5L-37 50.5L-44.5 51.5ZM-50 43L-50.5 37.5L-50 35.5L-46.5 35L-40.5 34L-38 34.5L-38 41.5L-45.5 43ZM-51 34.5L-51.5 29L-51 28L-49 27L-44.5 26.5L-42.5 26.5L-42.5 32L-48 34.5ZM-41 32.5L-41.5 25.5L-40.5 24.5L-37 24L-33.5 23.5L-32 24.5L-32 30.5L-36.5 32ZM-51.5 27.5L-52 21L-51.5 19L-49 17.5L-42.5 16L-39.5 15.5L-39.5 23L-47 26ZM-52.5 18.5L-53 12.5L-52.5 11.5L-50 9.5L-45.5 8L-43.5 8L-43.5 13.5L-49 17ZM-53.5 11L-54 4.5L-53.5 2.5L-51.5 1L-48-.5L-46 0L-46 6L-50.5 9ZM-44.5 6L-45-.5L-44-3L-41.5-3.5L-36.5-5L-35-4.5L-34.5 2.5L-39.5 5ZM-54 2.5L-54.5-3L-54-5.5L-49.5-9L-44.5-11L-42-11.5L-42-5L-50-.5ZM-55-6L-55.5-12L-54.5-14L-50.5-17.5L-43.5-21L-40-21L-40.5-15L-50-9.5ZM-55.5-13.5L-56-19L-56-21.5L-53.5-24L-49.5-27L-47-27.5L-47-21.5L-52.5-17ZM-56-22.5L-56.5-27L-56-29.5L-54-32L-52.5-33L-51.5-33L-51.5-28L-54-24.5Z'],
  ['#7c8ba1', 'M-35 49.5L-35.5 43L-34.5 42.5L-31 41.5L-28 41.5L-26.5 42L-26.5 48.5L-30.5 50ZM-36 41.5L-36.5 33.5L-35.5 32.5L-31.5 32L-28.5 32L-26.5 32L-26.5 39.5L-31 40.5ZM-37.5 22.5L-38.5 16L-37.5 14.5L-36.5 13.5L-32 13L-30.5 13.5L-30 21.5L-33.5 22.5ZM-42 14L-42.5 8.5L-42 6.5L-39 5.5L-37.5 6L-37 6L-36.5 11.5L-39 14ZM8.5 30L10 23.5L12.5 23L18 24.5L22 25.5L23 27L22 32.5L16 32ZM13 12L14.5 7.5L17 6.5L23 8.5L26 10.5L27.5 11.5L26.5 15.5L21 15Z'],
  ['#4f5d73', 'M5 47.5L6.5 42.5L9 41.5L15 42L18.5 43L20 44.5L19 49.5L12.5 50ZM20 50.5L21.5 44.5L23 43.5L25 44L27.5 45L28 46L27 51.5L24.5 51.5ZM10 39.5L11.5 32.5L13 32L15.5 32.5L19.5 33.5L20.5 34.5L19 41.5L15 41.5ZM20.5 41.5L22 35.5L23.5 34.5L27 35.5L28.5 36L29 36.5L28 43.5L25.5 43.5ZM23.5 33L24.5 27.5L25.5 26.5L28.5 27.5L29.5 28.5L30 29.5L29 34.5L27 34.5ZM14 21.5L16 15L19 15.5L25 17L29.5 20L30.5 21L29.5 26.5L24 25Z'],
]
/** A grossura da parede, à vista na quebra. */
const BREAKS = 'M-25 49L-26.5 41L-25 40L-26.5 31L-30.5 31L-32 23L-29 22L-30 12.5L-35.5 13L-36.5 5L-33.5 3.5L-34.5-5.5L-40.5-4.5L-41.5-12.5L-38.5-14L-39.5-22.5L-46-20.5L-47-28.5L-50.5-27L-51-34L-47-33.5L-46.5-26.5L-43-28L-42-20L-35.5-22L-34.5-13.5L-37.5-11.5L-36.5-3.5L-30.5-4.5L-29.5 4.5L-32.5 6L-31.5 14L-26 13.5L-25 22.5L-28 24L-26.5 32L-22.5 32L-21 41L-22.5 42L-21 50ZM4.5 49L5.5 40.5L9.5 41L10.5 31.5L8 30.5L9 22.5L13 22.5L14.5 14L12.5 13L13.5 6L9.5 6.5L8.5 13.5L10.5 15L9 23.5L5 23L4 31.5L6.5 32.5L5.5 41.5L1.5 41.5L.5 49.5Z'
const WALLS = 'M-49.5 51.5L-54.5 5L-57-27.5L-51-34L-50.5-27L-47-28.5L-46-20.5L-39.5-22.5L-38.5-14L-41.5-12.5L-40.5-4.5L-34.5-5.5L-33.5 3.5L-36.5 5L-35.5 13L-30 12.5L-29 22L-32 23L-30.5 31L-26.5 31L-25 40L-26.5 41L-25 49ZM27.5 51.5L31 20.5L27.5 17.5L28 11L13.5 6L12.5 13L14.5 14L13 22.5L9 22.5L8 30.5L10.5 31.5L9.5 41L5.5 40.5L4.5 49Z'

/** Escamas do pescoço, da base à nuca, cada uma por cima das de baixo: x, y e giro. */
const SCALES = [[-21, 40, 1], [-17, 42, 1], [-13, 43, 0], [-9, 44, 0], [-5, 46, -1], [-19, 31, 1], [-15, 33, 0], [-11, 35, 0], [-7, 37, 0], [-21, 20, 2], [-17, 23, 1], [-13, 25, 1], [-9, 28, 1], [-5, 31, 1], [-18, 13, 3], [-14, 16, 3], [-10, 19, 3], [-7, 22, 3], [-19, 3, 7], [-16, 6, 7], [-12, 10, 7], [-8, 14, 7], [-4, 17, 7], [-16, -4, 13], [-12, 1, 13], [-8, 5, 14], [-5, 9, 14], [-15, -14, 25], [-11, -9, 25], [-8, -5, 26], [-4, 0, 27], [0, 5, 27], [-9, -18, 38], [-5, -13, 39], [-2, -8, 40], [2, -3, 41], [-5, -27, 51], [-2, -21, 52], [1, -15, 53], [5, -9, 54], [8, -4, 55], [3, -27, 65], [6, -21, 66], [9, -15, 67], [12, -9, 68], [9, -33, 78], [11, -26, 79], [14, -20, 79], [16, -14, 80], [19, -8, 80], [17, -30, 92], [20, -24, 91], [22, -17, 91], [24, -11, 91]]
const SCALE = 'M-2.6-2.4Q-4.4 3 .4 8.8Q4.4 3 2.6-2.4Z'

const NECK = 'M16-34C-2-35-15-24-19-4C-22 12-21 32-22 58H10C9 48 8 36 10 27C13 17 21 14 33 14Z'
/** Emendas das placas da garganta. */
const PLATES = 'M17-5.4Q18.4 5.8 25.6 14.5M9.7-2.6Q12 8.8 19.5 16M3.6 2.4Q7.4 13.6 14.6 19M-.8 9.5Q4.3 20.4 11.2 24M-3 18Q3 28 9.4 30M-3.6 27Q3 36 9 36.8M-3.8 36.7Q3 44.4 9 44'
const SKULL = 'M10.3-29.1L12.4-31.9L15.5-32.6L30.4-30.1L30.3-32.2L31.6-34.2L34.4-33.4L39.2-30L39.7-31.7L41.5-31.7L48.5-26.8L51.7-25.4L53.2-26.3L54.9-25L57.5-21L59.4-19.4L62.9-18.4L66.6-18L66.8-19.6L67.8-19.5L71.8-16.4L77.2-15.6L78.2-16.6L79.4-15.7L81.8-11.7L83.1-7.3L82.9-3.7L82-.8L80.2-1.7L77.3-3.6L78.9-6.5L75.6-5.4L69.5-7L62.9-8.6L53.7-9.3L45.2-8.6L37.7-10.5L28.7-9.7L23.9-14.5L17.6-17.4L15.5-22.4Z'
const FAR_HORN = 'M-58.1-75.7C-48.2-72-41.4-64.1-31.5-57.8C-21.5-51.1-10.5-48.5-.4-45.6C9.7-43.2 18.7-37.1 26.2-29.9L14.7-30.8C6.1-34.7 .2-38.4-10.6-40.1C-23.5-43.7-33-52.3-40.5-59.6C-47-66.1-52.5-72-58.1-75.7Z'
const NEAR_HORN = 'M-72.8-51.3C-62.4-45.3-49.2-39.5-38.3-36.5C-27.5-34.6-15.3-34.3-5-34.8L12-32.9L10.8-28.9L-27.4-23.9C-40.2-27.9-51.6-33.3-59.7-39.7C-65.7-44.2-69.1-48.8-72.8-51.3Z'
const JAW = 'M39.1 6.1L44 10.7L48.9 14.5L53.6 18.9L58.5 21.6L62.7 22.3L64.5 23.5L64.5 25.1L60 27.5L55.7 27.6L51.4 26L48.5 23L46.2 19.9L43 17.8L38.8 16.8L34.3 17.2L28.8 20.3L33.4 14.4L37.5 11.3L36.3 9.2Z'

/** A torre de Vortigern partida pelo dragão que dormia na lagoa debaixo dela. */
export const WelshDragonEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-welshDragon-ember">
        <stop offset={0} stopColor="#fff0b4" /><stop offset={0.25} stopColor="#ffb347" stopOpacity={0.9} /><stop offset={0.6} stopColor="#e2521a" stopOpacity={0.5} /><stop offset={1} stopColor="#a82408" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-welshDragon-mist">
        <stop offset={0} stopColor="#e4f0f7" stopOpacity={0.95} /><stop offset={0.45} stopColor="#9dbbd0" stopOpacity={0.6} /><stop offset={1} stopColor="#6d8aa5" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="medal-welshDragon-inside" gradientUnits="userSpaceOnUse" x1={0} y1={-20} x2={0} y2={48}>
        <stop offset={0} stopColor="#1a1013" /><stop offset={0.5} stopColor="#5c2010" /><stop offset={1} stopColor="#ff9c36" />
      </linearGradient>
      <linearGradient id="medal-welshDragon-break" gradientUnits="userSpaceOnUse" x1={0} y1={-34} x2={0} y2={46}>
        <stop offset={0} stopColor="#3d3038" /><stop offset={0.4} stopColor="#8a4524" /><stop offset={1} stopColor="#ffb84e" />
      </linearGradient>
      <linearGradient id="medal-welshDragon-water" gradientUnits="userSpaceOnUse" x1={0} y1={40} x2={0} y2={70}>
        <stop offset={0} stopColor="#5d7a90" /><stop offset={0.3} stopColor="#26384a" /><stop offset={1} stopColor="#0a1019" />
      </linearGradient>
      <linearGradient id="medal-welshDragon-shade" gradientUnits="userSpaceOnUse" x1={14} y1={-6} x2={0} y2={30}>
        <stop offset={0} stopColor="#16030a" stopOpacity={0.8} /><stop offset={1} stopColor="#16030a" stopOpacity={0} />
      </linearGradient>
      <linearGradient id="medal-welshDragon-belly" gradientUnits="userSpaceOnUse" x1={8} y1={10} x2={4} y2={50}>
        <stop offset={0} stopColor="#8a5a1c" /><stop offset={0.4} stopColor="#d39a3c" /><stop offset={1} stopColor="#f2b04a" />
      </linearGradient>
      <linearGradient id="medal-welshDragon-skin" gradientUnits="userSpaceOnUse" x1={26} y1={-46} x2={58} y2={10}>
        <stop offset={0} stopColor="#d84a68" /><stop offset={0.45} stopColor="#a11c3c" /><stop offset={1} stopColor="#5a0a20" />
      </linearGradient>
      <radialGradient id="medal-welshDragon-eye">
        <stop offset={0} stopColor="#7fefff" stopOpacity={0.9} /><stop offset={1} stopColor="#1aa6e0" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="medal-welshDragon-gold" gradientUnits="userSpaceOnUse" x1={26} y1={-14} x2={44} y2={30}>
        <stop offset={0} stopColor="#ffe7a6" /><stop offset={0.4} stopColor="#d99a3a" /><stop offset={1} stopColor="#7a4212" />
      </linearGradient>
    </defs>

    {/* Luar na névoa, atrás da boca, e as serras. */}
    <ellipse cx={46} cy={4} rx={66} ry={60} fill="url(#medal-welshDragon-mist)" />
    <path d="M-72 30L-58 20L-48 26L10 30L24 24L34 28L46 14L53 19L62 8L74 18V50H-72Z" fill="#33475a" /><path d="M46 14L53 19L62 8L74 18L66 17L61 24L54 24L49 29ZM24 24L34 28L27 32Z" fill="#5b748a" />
    <path d="M-72 40L20 41L38 34L50 38L60 30L74 36V54H-72Z" fill="#1a2634" />

    {/* A parede do fundo, por dentro, acesa pela brasa da lagoa. */}
    <path d="M-44 46L-47-6L-40-12L-34-6L-26-12L-16-8L-6-14L4-6L12 4L24 10L28 46Z" fill="url(#medal-welshDragon-inside)" /><path d="M-46 0L10 2M-47 9L20 10M-48 18L24 19M-49 27L26 28M-38-10V0M-28 0V9M-40 9V18M-30 18V27M-42 27V38" stroke="#1a0a08" strokeWidth={1} opacity={0.55} />
    <ellipse cx={-24} cy={36} rx={26} ry={46} fill="url(#medal-welshDragon-ember)" />

    <path d="M-14-14.7L-25.8-14.9L-17.9-4.2ZM-18.5-.7L-27.4 .7L-19.6 8.5ZM-19.9 12.3L-27.3 15.9L-20.3 21.4Z" fill="#8a5a42" stroke="#1c080c" strokeWidth={0.7} /><path d="M-14-14.7L-25.8-14.9L-15.3-11.2ZM-18.5-.7L-27.4 .7L-18.9 2.4ZM-19.9 12.3L-27.3 15.9L-20 15.3Z" fill="#fbe6cf" />
    <path d={NECK} fill="#2c0410" stroke="#14020a" strokeWidth={1} />
    {SCALES.map(([x, y, turn]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <path d={SCALE} fill="#9c1d3c" stroke="#26030e" strokeWidth={0.7} /><path d="M-2.6-2.4Q-4.4 3 .4 8.8Q-2 3-.6-2.4Z" fill="#e0607a" /><path d="M1.4-2.4Q3 3 .4 8.8Q4.4 3 2.6-2.4Z" fill="#5a0a20" />
      </g>
    ))}
    <path d="M14-14C0-9-9 4-9 28V58H-3V34C-3 14 5-1 18-5Z" fill="#16030a" opacity={0.4} />
    <path d="M26-6C6-4-3 12-3.6 30V58H10C9 48 8 36 10 27C13 17 21 14 33 14Z" fill="url(#medal-welshDragon-belly)" stroke="#4d260a" strokeWidth={0.8} />
    <path d={PLATES} fill="none" stroke="#4d260a" strokeWidth={1} /><path d={PLATES} transform="translate(0 -.9)" fill="none" stroke="#ffe3a0" strokeWidth={0.9} />
    <path d={NECK} fill="url(#medal-welshDragon-shade)" />

    {/* As duas metades, com a parede acesa por dentro na quebra. */}
    <path d={BREAKS} fill="url(#medal-welshDragon-break)" stroke="#170a0a" strokeWidth={0.8} strokeLinejoin="round" />
    <path d={WALLS} fill="#232d3c" stroke="#0f1520" strokeWidth={1.2} strokeLinejoin="round" />
    <path d={WALLS} fill="url(#medal-welshDragon-ember)" opacity={0.5} />
    {STONES.map(([tone, stones]) => <path key={tone} d={stones} fill={tone} />)}
    <path d="M-48.5 51.5L-49 46L-48 45L-45.5 44.5M-34.5 50L-35 44L-33.5 43L-30.5 42M-49.5 43.5L-50 38L-49 36L-45.5 35.5M-35.5 42L-36 34.5L-35 33L-31 32.5M-50 35L-50.5 29.5L-50 28.5L-48.5 28M-40.5 33L-41 26.5L-39.5 25.5L-36.5 25M-51 28L-51.5 21.5L-50.5 20L-48 18.5M-37 23L-37.5 16.5L-36.5 15L-35.5 14.5M-52 19L-52.5 13L-51.5 12L-49.5 10.5M-41 15L-41.5 9L-41 7L-38.5 6.5M-52.5 11.5L-53 5L-52.5 3.5L-51 1.5M-44 7L-44 0L-43-2L-40.5-2.5M-53.5 3.5L-54-2.5L-53-5L-49-8M-54.5-5L-54.5-11.5L-54-13L-50-17M-55-12.5L-55.5-18.5L-55-21L-53-23.5M-55-21.5L-55.5-26.5L-55.5-28.5L-53-31.5M9 30.5L11 24L13 23.5L19 25.5M13.5 12.5L15 8.5L17.5 7.5L23.5 9" fill="none" stroke="#f1f6fa" strokeWidth={0.7} strokeLinejoin="round" opacity={0.75} />

    {/* Seteira, com o clarão de dentro e a ombreira ao luar. */}
    <path d="M-52.4-6Q-50.6-10-48-7L-44.6 11L-50 12Z" fill="#160b0c" /><path d="M-50-4Q-49-7-48-7L-44.6 11L-47.4 11.4Z" fill="#ff9c36" />

    {/* Lagoa: a brasa no fundo, o reflexo partido das duas metades e a pedra que acabou de cair. */}
    <path d="M-80 42L-54 42Q-44 46.4-26 46.8L10 47Q24 46.4 33 42.4L80 42V80H-80Z" fill="url(#medal-welshDragon-water)" />
    <path d="M-54 42Q-44 46.4-26 46.8L-28 50L-23 52L-31 55L-26 58L-36 62L-40 58L-50 56L-46 52L-56 49L-50 46ZM10 47Q24 46.4 33 42.4L30 46L36 49L28 52L32 55L24 59L18 56L22 53L12 51Z" fill="#090e17" opacity={0.7} />
    <ellipse cx={-8} cy={55} rx={36} ry={17} fill="url(#medal-welshDragon-ember)" />
    <path d="M-25 48Q-8 50.4 9 48Q-6 52.6-25 48ZM-34 53Q-10 56.6 14 52.6Q-6 60-34 53ZM-24 59Q-8 62.4 12 58.6Q-6 66-24 59ZM-30 65Q-20 67-14 65Q-22 69-30 65Z" fill="#fff0b4" opacity={0.95} />
    <path d="M40 46L42 39L48 37L53 41L54 46Z" fill="#74839a" stroke="#0f1520" strokeWidth={0.9} /><path d="M42 39L48 37L50 41L44 43Z" fill="#aebac7" />
    <path d="M36 47Q46 50 58 46.6M32 50Q46 55 62 50M-62 47Q-56 49-48 49M-62 53Q-54 56-44 56M18 58Q30 60 42 56" fill="none" stroke="#c9dcea" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
  </>
)

/** A cabeça inteira: os chifres e o focinho passam do aro, e cortá-los no meio deixaria emenda. */
export const WelshDragonOver = () => (
  <>
    <g fill="#000" opacity={0.4} transform="translate(2.5 4.5)"><path d={FAR_HORN} /><path d={NEAR_HORN} /><path d={SKULL} /><path d={JAW} /></g>

    <path d={FAR_HORN} fill="#7a5342" stroke="#1c080c" strokeWidth={0.8} />
    <path d="M-58.1-75.7C-48.2-72-41.4-64.1-31.5-57.8C-21.5-51.1-10.5-48.5-.4-45.6C9.7-43.2 18.7-37.1 26.2-29.9C15.9-38.3 5-40.5-9.4-43C-22.2-45.7-32.5-54.2-41-62.1C-47.4-67.8-52.7-72.9-58.1-75.7Z" fill="#fff1de" /><path d="M-58.1-75.7C-52.7-72.9-47.4-67.8-41-62.1C-32.5-54.2-22.2-45.7-9.4-43C5-40.5 15.9-38.3 26.2-29.9L20.6-30.3C11-36.7 1.9-38.7-10.2-41.6C-22.6-44.6-32.5-52.4-40.7-60.6C-47.2-66.8-52.6-72.4-58.1-75.7Z" fill="#c79c80" />
    <path d="M-58.1-75.7C-52.5-72-47-66.1-40.5-59.6C-33-52.3-23.5-43.7-10.6-40.1C.2-38.4 6.1-34.7 14.7-30.8" fill="none" stroke="#f09a3c" strokeWidth={0.8} />
    <path d="M9-50.3C17.2-48.4 26.8-42 38.8-29.9L33-31.6C25-39.2 16.5-45.5 9-50.3Z" fill="#8a5f4a" stroke="#1c080c" strokeWidth={0.7} /><path d="M9-50.3C17.2-48.4 26.8-42 38.8-29.9C27.1-39.5 18.8-45.2 9-50.3Z" fill="#fff1de" />

    <path d={NEAR_HORN} fill="#8a5f4a" stroke="#1c080c" strokeWidth={0.8} />
    <path d="M-72.8-51.3C-62.4-45.3-49.2-39.5-38.3-36.5C-27.5-34.6-15.3-34.3-5-34.8L-9.8-32.5C-20-31.1-32.1-31-41.1-32.9C-52.1-35.9-63.8-43.3-72.8-51.3Z" fill="#fff1de" /><path d="M-72.8-51.3C-63.8-43.3-52.1-35.9-41.1-32.9C-32.1-31-20-31.1-9.8-32.5L-14.5-29.8C-26.4-28.2-35.2-28.8-44.3-31C-55.3-34.4-65.5-43-72.8-51.3ZM-35-27.7Q-26.1-26.5-16-28.2L-27.6-24.9Z" fill="#c79c80" />
    <path d="M-72.8-51.3C-69.1-48.8-65.7-44.2-59.7-39.7C-51.6-33.3-40.2-27.9-27.4-23.9" fill="none" stroke="#f09a3c" strokeWidth={0.8} />
    <path d="M-20.2-34.2L-5.1-35.1L12.7-33L11.7-28.7L-25.7-24.2Q-12.3-27.2-6-30.4Q-18-29.7-12.5-32.8Z" fill="#6e1029" stroke="#1c080c" strokeWidth={0.6} /><path d="M-20.2-34.2L-5.1-35.1L12.7-33L-4.7-33.1Z" fill="#d84a68" />

    {/* Mechas de escama que varrem a nuca. */}
    <path d="M-30-22.8L-18.4-21.5L-5.2-24.5L12.1-31L18.6-17.1L12.7-13.8L-5.8-12.6L-20.4-12.8L-8.8-17.6L-16.9-18.7Z" fill="#3a0616" stroke="#1c080c" strokeWidth={0.6} /><path d="M-30-22.8L-18.4-21.5L-4.9-22.7L6.6-21.1L15-18.2L5.8-18.7L-5.7-19.8L-17-19.2ZM-20.4-12.8L-7.7-17.8L2.6-17.4L15.7-15.1L3-14.7L-7.3-15.3Z" fill="#c93a58" />

    {/* Boca. */}
    <path d="M38.2 6.2L38.4-2L43.2-6.7L49.9-4L49.4-1.5L45.6 .9L46.9 3.2L53.1 9.1L59.7 17.3L63 21.4L58.2 22.5L48.5 15Z" fill="#1d0309" /><path d="M41.3-1L43.4-1.8L46.9 3.2L52.7 9.2L59.5 18.7L52.4 13.8L46.5 7.3Z" fill="#b8243e" /><path d="M43.4-1.8L46.9 3.2L52.7 9.2L59.5 18.7L52.4 10.6L46.6 4.6Z" fill="#f2808a" />
    <path d="M43.2 11L43.9 6.4L46.2 13.1ZM46.7 13.7L47.8 8.1L50 15.9ZM50.6 16.8L52 10.7L54.1 19.5Z" fill="#fff3d0" stroke="#1c080c" strokeWidth={0.4} />
    <path d={JAW} fill="url(#medal-welshDragon-gold)" stroke="#1c080c" strokeWidth={0.8} />
    <path d="M39.1 6.1L44 10.7L48.9 14.5L53.6 18.9L58.5 21.6L62.7 22.3L64.5 23.5L64.4 24.8L59.2 26L55 25.3L50.1 22.8L46.3 18.3L41.8 13.9L37.5 11.3Z" fill="#7a1230" /><path d="M39.1 6.1L44 10.7L48.9 14.5L53.6 18.9L58.5 21.6L62.7 22.3L57.8 22.6L52.9 20.1L48.2 16L43.1 11.7Z" fill="#f2808a" />
    <path d="M55.2 20.2L59 15.1L58.6 22ZM58.6 21.8L63.7 12.9L62.3 22.6ZM61.6 22.5L66.6 17.7L64.3 23.7Z" fill="#fff3d0" stroke="#1c080c" strokeWidth={0.4} />

    <path d="M54.8-5.2L63.2-6.8L69.9-7.3L78.3-5.8L76.6-1.9L68.9-1.7L59.3-2.2Z" fill="#4a0a18" />
    <path d="M55.3-4.8L54.8 1.6L58.9-4.8ZM58.9-4.8L59.1 3.3L63-4.7ZM63-4.5L63.3 .9L66.7-4.6ZM66.2-4.5L65.2 4.7L70.9-3.8ZM70.9-3.8L69.5 2.8L74.1-3.3ZM73.6-3.7L71 6.6L78.6-4Z" fill="#fff3d0" stroke="#1c080c" strokeWidth={0.4} />
    <path d={SKULL} fill="url(#medal-welshDragon-skin)" stroke="#1c080c" strokeWidth={0.9} />
    <path d="M27.3-9.9L33.5-11.3L40.2-11.5L45.1-9L53.6-10.2L62.8-9.5L69.5-7L68.8-5.8L63.4-5.5L57.1-5L52.8-2.9L48.1-3.8L44.1-6.4L38.9-8.4L33.4-8.5L28.8-5.6Z" fill="#b47732" stroke="#1c080c" strokeWidth={0.5} /><path d="M40.2-11.5L45.1-9L53.7-9.6L62.9-8.8L69.1-6.7L62.2-7.1L53.9-7.8L45.4-7Z" fill="#f0c274" />

    {/* Planos do crânio: têmpora funda, crista, sobrolho e dorso do focinho acesos. */}
    <path d="M11.9-28.9L19.6-29.1L28.5-26.9L34.5-24.6L40.7-24.1L41.3-20.1L34.4-20.5L32.6-17.1L26.2-19.3L20.9-19.5L17.5-24.5Z" fill="#36061a" /><path d="M17-28L28.7-25.6L33.2-22.6L26.9-22.6ZM19-23.8L27.1-21.3L21.3-20.5Z" fill="#7d1531" />
    <path d="M11.6-31.1L15.5-32.6L24.6-30.9L30.4-29.9L38.8-26.8L42.6-27.1L46.2-24.4L40.7-24.5L34.5-24.6L28.5-27.2L19.1-29.5Z" fill="#f2808a" /><path d="M15.5-32.6L24.6-30.9L30.4-29.9L38.8-26.8L34.3-26.4L27.2-28.6L18.5-30.5Z" fill="#ffd0cc" />
    <path d="M38.1-7.4L40.7-13.2L48.6-13.8L54-13.7L59.1-11.2L63.9-11L69.5-7L62.9-9L53.7-9.8L45.1-9Z" fill="#36061a" />
    <path d="M30.3-32.2L31.6-34.2L34.4-33.4L39.2-30L35.8-30.2ZM39.7-31.7L41.5-31.7L48.5-26.8L52.7-23.1L46.9-25.4ZM51.7-25.4L53.2-26.3L54.9-25L57.5-21L55.2-21.6ZM59.4-19.4L62.9-18.4L66.6-18L71.9-15.8L78.6-13.5L71.3-13.8L62.9-15.4ZM66.6-18L66.8-19.6L67.8-19.5L71.8-16.4Z" fill="#f2808a" />
    <path d="M62-14.8L68.4-11.6L74.3-8.4L79.3-6.8L76.1-5.4L69.8-8.4L64.4-11.1ZM34.1-19.5L35.3-20.8L39.4-20.5L42.9-18.7L45.5-16.1L50.9-16.2L53.5-17.3L57.8-16.3L62.9-12.2L58.7-12.5L53-14.2L48-14.4L42-15.4L36.8-16.7Z" fill="#d84a68" /><path d="M34.1-19.5L35.3-20.8L39.4-20.5L42.9-18.7L45.5-16.1L38.9-17.9ZM62-14.8L68.4-11.6L74.3-8.4L67.1-11ZM50.9-16.2L53.5-17.3L57.8-16.3L60.3-14.1L55.1-15.4Z" fill="#ffb3b0" />
    <path d="M71.9-12.6L74.3-13.4L77.4-12.2L79.6-9.6L79.2-7.2L76.6-8L73.8-10.1Z" fill="#1c0308" /><path d="M78.2-16.6L79.4-15.7L81.8-11.7L83.1-7.3L80.7-11.1Z" fill="#ffb3b0" />

    {/* Barbela: crescente, folha e o gancho na comissura. */}
    <path d="M28.7-6.1C25.3-1.5 23.7 3.3 24.5 7.3C25.8 11.6 30.3 14.6 34.3 14.3L38 11.3L40.8 8.6L39.2 3.8L35.4-.6L35.5-6.8L31.8-9.9L30.1-5.8Z" fill="#451c07" stroke="#1c080c" strokeWidth={0.7} />
    <path d="M28.7-6.1C25.3-1.5 23.7 3.3 24.5 7.3C25.8 11.6 30.3 14.6 34.3 14.3L38 11.3C32.6 12 28.4 9 26.7 5.1C25.6 .7 27.2-2.7 28.7-6.1Z" fill="#a8651f" /><path d="M28.7-6.1C25.3-1.5 23.7 3.3 24.5 7.3C25 9.5 26.7 11.5 28.7 12.8C26.5 10.2 25.4 7.6 25.5 4.9C25.4 .8 27-2.6 28.7-6.1Z" fill="#ffd98c" />
    <path d="M28.7 6.2C29.7 3.8 32.1 1.9 34.9 1.9L39.5 4L39.4 7C37.7 9 34.7 10.4 32.2 9.1Z" fill="#8a4f17" stroke="#1c080c" strokeWidth={0.4} /><path d="M28.7 6.2C29.7 3.8 32.1 1.9 34.9 1.9L39.5 4C35.5 3 31.9 3.7 28.7 6.2Z" fill="#ffd98c" />
    <path d="M31.8-9.9L35.5-6.8L34.8-1.5L34.7 1.1L31.7 2.2L28.8 1L28.5-3.3Z" fill="#b87326" stroke="#1c080c" strokeWidth={0.4} /><path d="M31.8-9.9L32.9-5.3L32.5 1.6L31.7 2.2L28.8 1L28.5-3.3Z" fill="#ffe7a6" />
    <path d="M45.7-8.4C41.4-10.1 37-9 35.1-5.8C33.4-1.9 35.6 2.3 39.5 4.2C37.8 .2 38.6-3.8 42.3-6.4Z" fill="#c98632" stroke="#1c080c" strokeWidth={0.6} /><path d="M45.7-8.4C41.4-10.1 37-9 35.1-5.8C33.4-1.9 35.6 2.3 39.5 4.2C36 .6 35.6-2.5 36.6-4.9C38.5-7.9 42-8.8 45.7-8.4Z" fill="#ffe7a6" />

    {/* Leque de espinhos atrás da mandíbula. */}
    <path d="M-12.2-6.7Q2.9-15.2 16.7-17.5L25.2-14.9Q8-11.3-12.2-6.7ZM-3.9 .8Q9.5-8.8 23.1-13.7L27.5-12Q13.5-4.8-3.9 .8ZM8 7.8Q16.5-3 26.2-10.9L29.5-7.1Q21.1 .9 8 7.8Z" fill="#a3745a" stroke="#1c080c" strokeWidth={0.7} /><path d="M-12.2-6.7Q2.9-15.2 16.7-17.5L21.4-16.4Q5.5-13.2-12.2-6.7ZM-3.9 .8Q9.5-8.8 23.1-13.7L25-13Q10.9-6.7-3.9 .8ZM8 7.8Q16.5-3 26.2-10.9L27.4-9.5Q18.5-1 8 7.8Z" fill="#fff1de" />
    <path d="M17.2-17.2L20.9-19.9L26.6-19.8L32.5-18.2L26.6-16.4L21.4-16.2ZM24.3-13.4L27.8-16.1L31.5-16.9L32.3-11.1L28.3-12.1ZM31.8-16.9L33.6-18.1L36.1-16.6L38.3-12.4L34.5-13.5Z" fill="#c93a58" stroke="#1c080c" strokeWidth={0.6} /><path d="M17.2-17.2L20.9-19.9L26.6-19.8L32.5-18.2L25.2-18.5ZM24.3-13.4L27.8-16.1L31.5-16.9L28-14.6ZM31.8-16.9L33.6-18.1L36.1-16.6L38.3-12.4L34.7-15.7Z" fill="#ffb3b0" />

    {/* Olho aceso na órbita. */}
    <path d="M41.1-21.4L45.5-22.7L51.3-20.1L53.5-17.7L50.1-15.9L45-16.5Z" fill="#12020a" />
    <circle cx={51} cy={-19} r={8} fill="url(#medal-welshDragon-eye)" />
    <path d="M42.9-21.9L47.1-21.3L51.2-16.2L46.4-16.8Z" fill="#3fd8ff" /><path d="M44.6-20.8L47.1-20.3L49.2-17.6L46.7-18.1Z" fill="#efffff" />
    <path d="M37.7-26.2L42.6-27.1L46.6-24.2L52.4-22.1L57-18.7L54.3-18.3L50.4-20L44.7-22.2L40.9-22.8Z" fill="#a11c3c" stroke="#1c080c" strokeWidth={0.4} /><path d="M37.7-26.2L42.6-27.1L46.6-24.2L52.4-22.1L57-18.7L51.1-21.2L45.4-23.4Z" fill="#ffb3b0" />
  </>
)
