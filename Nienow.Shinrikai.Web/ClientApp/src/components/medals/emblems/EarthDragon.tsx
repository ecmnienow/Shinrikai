/** Anéis dos chifres, da raiz à ponta: x, y, giro e meia largura. */
const NEAR = [[-13.3, 34.3, -17, 3.1], [-14.9, 29.1, -17, 4.1], [-17.1, 22.4, -20, 5.1], [-20.3, 14.3, -25, 6.1], [-25, 5, -29, 7], [-30.9, -5.5, -31, 7.7], [-37.9, -16.6, -31, 7.9], [-44.2, -28.6, -24, 7.5], [-49.2, -40.5, -22, 6.6], [-53.2, -51, -23, 5.4], [-57.3, -59.1, -32, 4.2], [-61.7, -64.7, -55, 3], [-66.3, -66.8, -77, 1.9]]
const FAR = [[12.5, -30.3, 37, 6.5], [19.1, -39.1, 35, 6.6], [25.5, -48.4, 30, 6.2], [29.9, -58.1, 17, 5.5], [31.5, -67.4, -1, 4.5], [30.5, -75.1, -17, 3.6], [28.3, -80.9, -30, 2.8], [25.8, -85.1, -35, 2]]

const NECK = 'M-9-24L-16-33L-31-39L-38-39L-48-49L-46-41L-54-40L-66-48L-62-38L-78-34V66H-48Q-40 44-26 30Q-13 20-6 8Z'
const PLATES = 'M-71-34L-60-41L-51-37L-47-26L-58-20L-70-24ZM-76-22L-68-22L-58-17.6L-49-8.6L-60-3L-76-6ZM-55-18L-46-22L-36-4L-31 6L-46 9L-57 0L-48-8ZM-76-3.6L-61-1L-49 9L-58 15L-76 13'
const SLABS = 'M-70-60L-48-76L-42-60L-52-52L-66-44ZM-9-50L-7-72L5-74L9-62L0-54ZM11-62L8-76L24-74L24-60L18-56ZM36-58L35-72L50-62L56-46L48-46L40-56ZM54-36L52-45L58-46L72-34L72-16L62-26ZM58-12L62-23L74-12L74 6L64 1ZM59 16L64 4L74 9L72 28L63 26ZM54 38L63 29L70 31L60 52L49 50ZM36 60L47 52L56 56L40 72L27 66ZM-45-62L-43-50L-37-48L-33-60L-36-66ZM-30-58L-27-70L-12-73L-12-62L-18-53L-26-51ZM-42 66L-29 53L-14 58L-6 72H-40ZM38-34L42-37L45-33L41-29ZM49-12L52-14L53-10L50-8ZM43-22L45-23L46-21L44-19.6Z'
const SKULL = 'M-13-25L-9-27.5L-4-26L0-28.5L4-26.5L10-28L15.5-24.5L20-20.5L23.5-16L21.2-14.5L22.5-9L26-7V1L30 6L33.6 12L37 15L37 19L39 10L42 14.5L44 21L44.6 29L43.4 37L39.5 43L35 41L28.5 34L20 27L10 20L-1 14L-9 9L-12 4L-17-3L-18-5.5L-21-10L-16-7L-14-9L-12-12L-14.5-18Z'
const JAW = 'M-12 5L-10 16L-8 30L-3 38L-10 41L-2 44L4 45.5L8 50.5L4 53.5L1 57L9 58.6L16 58L24 54L30 47L32 41L24 40L12 34L2 26L-4 12Z'

const Horn = ({ rings }: { rings: number[][] }) => (
  <>
    {rings.map(([x, y, turn, width], i) => {
      const sleeve = i < rings.length - 1 ? 'L.8-1.95H-.8Z' : 'Q.5-2.2-.3-4Q-.7-2-1 0Z'
      return (
        <g key={y} transform={`translate(${x} ${y}) rotate(${turn}) scale(${width})`}>
          <path d={`M-1.04 .1Q0 1.4 1.04 .1${sleeve}`} fill="#2a0905" opacity={0.8} />
          <path d={`M-1 0Q0 .95 1 0${sleeve}`} fill="url(#medal-earthDragon-horn)" />
          <path d="M-.62-1.8L-.68 .2M-.1-1.8L-.12 .4M.42-1.8L.5 .2" stroke="#4a120a" strokeWidth={0.09} opacity={0.6} />
          <path d="M-1 0Q0 .95 1 0" fill="none" stroke="#f0b27c" strokeWidth={0.16} />
        </g>
      )
    })}
  </>
)

/** O dragão dos terremotos rompendo o chão, que se abre em lajes em volta dele. */
export const EarthDragonEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-earthDragon-horn">
        <stop offset={0} stopColor="#8a2c1a" /><stop offset={0.25} stopColor="#ee7a50" /><stop offset={0.55} stopColor="#ac3c24" /><stop offset={1} stopColor="#3c0e08" />
      </linearGradient>
      <linearGradient id="medal-earthDragon-bone" gradientUnits="userSpaceOnUse" x1={22} y1={-20} x2={0} y2={24}>
        <stop offset={0} stopColor="#fffbe6" /><stop offset={0.5} stopColor="#efe3bf" /><stop offset={1} stopColor="#bda877" />
      </linearGradient>
      <linearGradient id="medal-earthDragon-jaw" gradientUnits="userSpaceOnUse" x1={0} y1={22} x2={12} y2={60}>
        <stop offset={0} stopColor="#5e4c30" /><stop offset={0.5} stopColor="#97825a" /><stop offset={1} stopColor="#4a3b25" />
      </linearGradient>
      <radialGradient id="medal-earthDragon-ember">
        <stop offset={0} stopColor="#ffd98a" stopOpacity={0.95} /><stop offset={0.35} stopColor="#ff7a1e" stopOpacity={0.75} /><stop offset={1} stopColor="#c23a08" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-earthDragon-dust">
        <stop offset={0} stopColor="#efe3ae" stopOpacity={0.75} /><stop offset={1} stopColor="#a89a5c" stopOpacity={0} />
      </radialGradient>
    </defs>

    <ellipse cx={30} cy={-4} rx={52} ry={60} fill="url(#medal-earthDragon-dust)" />

    {/* Chão partido em lajes, com a luz no gume de cima. */}
    <path d="M-80-80H80V80H10L24 63L34 57L45 48L51 36L60 26L56 14L61 1L55-12L59-25L51-35L46-44L38-54L30-60L18-53L8-60L0-51L-9-55L-15-47L-24-49L-30-41L-38-47L-46-42L-56-48L-66-40L-80-40ZM-50 66L-30 49L-12 54.6L2 68V80H-50Z" fill="#120d08" />
    <path d={SLABS} fill="#6f5638" />
    <path d="M-70-60L-48-76L-46-68L-62-56L-66-44ZM-9-50L-7-72L5-74L-1-68L-3-58ZM11-62L8-76L24-74L14-70ZM36-58L35-72L50-62L40-64ZM54-36L52-45L58-46L72-34L60-39ZM58-12L62-23L74-12L64-16ZM59 16L64 4L74 9L66 11ZM54 38L63 29L70 31L63 34L49 50ZM36 60L47 52L56 56L47 58L27 66ZM-45-62L-43-50L-40-57L-33-60L-36-66ZM-30-58L-27-70L-12-73L-19-66L-25-64L-26-51ZM-42 66L-29 53L-14 58L-27 58ZM38-34L42-37L45-33L41-34ZM49-12L52-14L53-10L51-11Z" fill="#c9a874" />

    <Horn rings={FAR} />

    {/* Pescoço: couraça em cima, papo em pregas embaixo. */}
    <path d={NECK} fill="#17110d" />
    <path d="M-78 12L-57 17L-46 10L-28 7L-8 6Q-14 20-27 29Q-41 43-49 66H-78Z" fill="#5a392b" />
    <path d="M-76 22Q-52 22-32 9M-76 30Q-48 29-27 13M-74 39Q-44 36-23 18M-70 48Q-42 43-22 24M-64 57Q-42 50-30 33M-56 64Q-46 57-41 48" fill="none" stroke="#1d0f0a" strokeWidth={2.2} /><path d="M-76 20Q-52 20-32 7M-76 28Q-48 27-27 11M-74 37Q-44 34-23 16M-70 46Q-42 41-22 22M-64 55Q-43 48-31 32" fill="none" stroke="#b07a5c" strokeWidth={0.9} opacity={0.8} />
    <path d={PLATES} fill="#979b79" stroke="#0f130f" strokeWidth={0.7} />
    <path d="M-71-34L-60-41L-51-37L-60-31ZM-76-22L-68-22L-58-17.6L-66-14L-76-16ZM-55-18L-46-22L-40-11L-48-12ZM-76-3.6L-61-1L-55 4L-65 5L-76 3Z" fill="#e6e3b8" />
    <path d="M-70-24L-60-28L-47-26L-58-20ZM-76-6L-64-10L-49-8.6L-60-3ZM-57 0L-46-4L-31 6L-46 9ZM-76 13L-63 9L-49 9L-58 15Z" fill="#46524a" />

    <path d="M-46-47L-38-46L-32-38L-34-29L-43-33ZM-35-42L-27-41L-20-35L-20-27L-32-28ZM-20-33L-14-39L-10-36L-12-27L-20-26ZM-35-25.6L-26-24.6L-14-24L-12-16L-19-9L-27-12Z" fill="#979b79" stroke="#0f130f" strokeWidth={0.8} />
    <path d="M-46-47L-38-46L-32-38L-40-39ZM-35-42L-27-41L-20-35L-29-35ZM-20-33L-14-39L-10-36L-15-31ZM-35-25.6L-26-24.6L-14-24L-24-20Z" fill="#e6e3b8" /><path d="M-43-33L-39-34L-33-32L-34-29ZM-32-28L-29-31L-20-30L-20-27ZM-27-12L-22-15L-12-16L-19-9Z" fill="#46524a" /><path d="M-24-25L-20-20L-24-14M-20-20L-14-18.4" fill="none" stroke="#0c0e0c" strokeWidth={1.3} />

    <g transform="translate(-1 -4) scale(1.1)">
      {/* Espinhos da coroa. */}
      <path d="M-9-26L-10-39L-4-32L-1-25ZM0-27L-3-43L4-34L6-26ZM7-26L6-43L12-33L13-25Z" fill="#8d7a52" stroke="#1a1008" strokeWidth={0.7} /><path d="M-9-26L-10-39L-6-27ZM0-27L-3-43L2-28ZM7-26L6-43L9-27Z" fill="#efe3bf" />

      {/* Mandíbula na sombra do crânio. */}
      <path d={JAW} fill="#0c0805" opacity={0.5} transform="translate(0 5)" /><path d={JAW} fill="url(#medal-earthDragon-jaw)" stroke="#1a1008" strokeWidth={0.8} />
      <path d="M-10 8L-6 23L3 34L14 42L28 47L33 40L20 28Z" fill="#2c0a06" />
      <path d="M.6 35Q2 27 7.6 22Q8.6 29 6 37ZM9 41Q9.6 35 13.6 31Q15 37 13.4 43ZM17 46Q19 38 25.6 34Q25 42 23 48ZM25.4 48Q27 42 32.6 39Q31 44 29.6 48Z" fill="#dccb9c" stroke="#1a1008" strokeWidth={0.6} />
      <path d="M-10.6 11L-7.4 23L-1 30L3 33.4L7 34.4L10 38.8L14 40.4L17.4 43.6L23 45L26 46L31 45L29.6 47.6L23 50.4L14 47.6L5 42L-3 35.4L-8 28Z" fill="url(#medal-earthDragon-bone)" stroke="#1a1008" strokeWidth={0.5} />
      <path d="M-10 41L-3 38.4L2 41.4L-2 42.6ZM1 57L6 52.6L13 53L9 56.4Z" fill="#cdb98a" /><path d="M-8 28L-3 35.4L5 42L14 47.6L23 50.4L24 54L16 58L9 58.6L16 53L8 47L-1 38Z" fill="#2a1d10" opacity={0.4} />
    </g>

    <path d="M-16.4 34Q-13 41-9.6 47Q-10 40-10.2 33.6Z" fill="url(#medal-earthDragon-horn)" stroke="#2a0905" strokeWidth={0.6} />
    <Horn rings={NEAR} />

    <g transform="translate(-1 -4) scale(1.1)">
      <path d={SKULL} fill="#0c0805" opacity={0.5} transform="translate(0 5)" /><path d={SKULL} fill="#2a1d12" stroke="#1a1008" strokeWidth={0.8} />
      {/* Dentes de cima, cada um para um lado. */}
      <path d="M-7 10Q-7 14-10 17Q-5 16.6-3.6 12.4ZM-1.4 13.4Q-1 22-5.6 28Q3 25.6 4.4 16ZM5.6 16.6Q6 20 3.4 24Q8.6 23 9 18.6ZM9.6 19Q10.4 27 6 33Q14 30.6 14.6 22ZM15.4 23.4Q16 27 13.6 30.6Q18.6 29.6 19 25.6ZM19.4 26.6Q20 38 12.6 46.6Q25 43 27 31.6ZM28 32.6Q28 38 24 42.6Q31 41.6 32.4 36ZM33 38Q33 44 28.6 49.6Q37 48 39 42.4Z" fill="#fff8de" stroke="#1a1008" strokeWidth={0.6} />

      <path d="M-13-25L-9-27L-4-24.4L-6-22.6L-9.6-22.4L-12.6-23.4ZM-12.6-22.6L-10.4-20.8L-8.8-16.6L-8.2-11L-9.6-10.6L-12.6-17ZM-20.6-9.6L-16-6.4L-14-8.4L-12-5L-8.4 0L-9.6 3.2L-12 3L-17-3L-18-5.4Z" fill="#d6c596" />
      <path d="M-8-22.5L-2-25L1-23L9-14.6L13.4-7L16-1.4L17.2 5L14 9.2L8.8-1L5-2.8L.8-9L-3.2-17Z" fill="url(#medal-earthDragon-bone)" />
      <path d="M1-27.5L4-26L10-27.5L15.5-24L20-20L23-16.2L20.8-14.8L22-8.6L25.6-6.6V1.4L29.6 6.4L33.2 12.4L36.6 15.4L36 19.6L38.4 21.4L43 22L44 29L43 36L41 38L36 29.6L28 16.4L22 10L17.6 4L16.6-1.6L21.4-.6L22-2.4L14.6-11.6L10-16.4L2-23.4Z" fill="url(#medal-earthDragon-bone)" />
      <path d="M36.8 20.6L39 10L42 14.5L43.8 21L44.2 26L40 23Z" fill="#a8925f" /><path d="M36.8 20.6L39 10L40.4 22.6Z" fill="#fffbe6" />
      <path d="M14 10L16.6 7.2L18.6 8.6L25 14.2L24 20.2L22 19.8ZM12.4 13L16 12.6L21.4 19.6L13 16.2ZM10.4 19.2L12.6 16.8L24.4 21L27.4 26L26.8 29L29.4 32.8L20 26ZM25.4 16L31.6 23L37.6 30.6L40.6 37.4L39.4 42.4L34.8 40L29.8 33L28.2 26L24.8 20.4Z" fill="url(#medal-earthDragon-bone)" />
      <path d="M-9 1.6L-7.6 5.4L0 10.6L7 11.4L10.6 13L11.4 15.4L9.6 17.4L5 15.6L0 13.2L-8 8L-10.4 4.4Z" fill="#dcb888" />

      {/* Planos na sombra: gume da testa, calombos do dorso, base do focinho. */}
      <path d="M-8-22.5L-3.2-17L.8-9L5-2.8L7.6-3.4L3.4-11.4L-2-20ZM15.5-24L20-20L23-16.2L20.8-14.8L17-19ZM22-8.6L25.6-6.6V1.4L23.4-1.4ZM17.6 4L22 10L28 16.4L36 29.6L41 38L36.6 27L28 13L21 5ZM33.2 12.4L36.6 15.4L36 19.6L33.4 17ZM16 12.6L18 13L23 19.8L21.4 19.6ZM13 19.6L25 26L26.8 29L29.4 32.8L20 26L10.4 19.2ZM29.8 33L34 35L39.4 42.4L34.8 40Z" fill="#8f7848" opacity={0.8} />
      <path d="M33 26.6L36.6 30.4L37.4 35L34.4 33Z" fill="#1a1008" />
      <path d="M5.4-2.6L11-1.4L16-1.4M6-21L14-13M20-14L18.6-8L22-2" fill="none" stroke="#6e5a34" strokeWidth={0.8} />

      <circle cx={2} cy={4} r={14} fill="url(#medal-earthDragon-ember)" />
      <g transform="translate(2 4) rotate(35)">
        <ellipse rx={5.4} ry={3.5} fill="#ff8a1e" stroke="#3a0c02" strokeWidth={0.8} /><ellipse rx={3.4} ry={2.4} fill="#fff0a8" /><ellipse rx={0.8} ry={3} transform="rotate(12)" fill="#1c0300" />
      </g>
      {/* Sobrolho baixo sobre o olho. */}
      <path d="M-6-7L1-9L5-2.8L8.8-1L13 8L11 9L6.4 2.6L1.6-1L-3.6-3Z" fill="#2a1509" /><path d="M-3.6-3L1.6-1L6.4 2.6L11 9" fill="none" stroke="#d6a469" strokeWidth={0.8} />
    </g>
  </>
)

/** Os chifres, por cima do aro. */
export const EarthDragonOver = () => (
  <>
    {/* Sombra no aro. */}
    <path d="M-55-38L-60-54L-65-62L-73-67L-62-67L-54-60L-47-49L-42-36ZM35-55L37-62L36-72L30-82L21-90.4L25-82L27-72L26-60Z" fill="#000" opacity={0.38} transform="translate(3 4)" />
    <Horn rings={FAR.slice(2)} />
    <Horn rings={NEAR.slice(6)} />
  </>
)
