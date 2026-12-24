/** Ichigōki de perfil diante da turbina: liga escura em facetas e o visor ciano aceso. */

const SKULL = 'M-66 5L-63-4L-57-8L-34-17L-15-27L3-39L25-37L39-22L41-6L36 8L14 13L-10 14L-40 15L-60 15Z'
const JAW = 'M37 7L40 21L26 32L-8 30L-40 26L-54 21L-56 17L-40 18.6L-8 18L14 15Z'
const VISOR = 'M-26-7L-10-17L20-20L31-14L13-6L-13-1Z'

/** Facetas do crânio: as viradas para o alto à esquerda acendem. */
const FACETS: [string, string][] = [
  ['M-34-17L-15-27L3-39L6-29L-11-20L-30-11Z', '#93b0c1'],
  ['M3-39L25-37L27-28L6-29Z', '#6b8798'],
  ['M25-37L39-22L41-6L31-14L27-28Z', '#263541'],
  ['M-30-11L-11-20L6-29L27-28L31-14L20-20L-10-17L-26-7Z', '#3f5463'],
  ['M-57-8L-34-17L-30-11L-53-2Z', '#b5cddb'],
  ['M-66 5L-63-4L-57-8L-53-2L-57 7L-62 12Z', '#7f99a9'],
  ['M-53-2L-30-11L-26-7L-21 2L-57 7Z', '#546b7b'],
  ['M-57 7L-21 2L-13 12L-40 15L-60 15L-62 12Z', '#24313c'],
  ['M-26-7L-13-1L13-6L31-14L41-6L36 8L12 7L-13 12L-21 2Z', '#344755'],
  ['M-13 12L12 7L36 8L14 13L-10 14Z', '#141d25'],
]

/** Anéis de blindagem do pescoço, de baixo para cima: [esquerda, direita] de cada junta. */
const RINGS = [[[12, 82], [70, 78]], [[20, 66], [74, 60]], [[24, 53], [72, 42]], [[22, 41], [65, 24]], [[14, 29], [54, 7]], [[6, 18], [40, -10]]]

/** Neon sem desfoque: halo largo, halo curto e o fio aceso. */
const Neon = ({ d, width = 1.3 }: { d: string; width?: number }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#19c8ec" strokeWidth={width * 5} opacity={0.18} /><path d={d} stroke="#26d9f5" strokeWidth={width * 2.4} opacity={0.45} /><path d={d} stroke="#d6fcff" strokeWidth={width} />
  </g>
)

export const CyberDragonEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-cyberDragon-heat" cx={0.45} cy={0.5} r={0.6}>
        <stop offset={0} stopColor="#b8fbff" /><stop offset={0.45} stopColor="#1fb6d6" /><stop offset={1} stopColor="#06303f" />
      </radialGradient>
      <linearGradient id="medal-cyberDragon-blade" x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor="#c4d6e0" /><stop offset={0.3} stopColor="#6c8292" /><stop offset={1} stopColor="#141c24" />
      </linearGradient>
      <linearGradient id="medal-cyberDragon-duct" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#b9ccd7" /><stop offset={0.4} stopColor="#4d6170" /><stop offset={1} stopColor="#0c1218" />
      </linearGradient>
      <linearGradient id="medal-cyberDragon-ring" x1={0} y1={0} x2={1} y2={0.3}>
        <stop offset={0} stopColor="#0e151b" /><stop offset={0.35} stopColor="#5d7484" /><stop offset={0.55} stopColor="#33444f" /><stop offset={1} stopColor="#0a0f14" />
      </linearGradient>
      <linearGradient id="medal-cyberDragon-visor" gradientUnits="userSpaceOnUse" x1={-24} y1={-18} x2={26} y2={-6}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.35} stopColor="#7df4ff" /><stop offset={0.75} stopColor="#17c3e6" /><stop offset={1} stopColor="#0a6f94" />
      </linearGradient>
      <linearGradient id="medal-cyberDragon-horn" gradientUnits="userSpaceOnUse" x1={20} y1={-60} x2={64} y2={-22}>
        <stop offset={0} stopColor="#d3e4ee" /><stop offset={0.5} stopColor="#68808f" /><stop offset={1} stopColor="#1b2730" />
      </linearGradient>
      <radialGradient id="medal-cyberDragon-glow"><stop offset={0} stopColor="#4ff0ff" stopOpacity={0.8} /><stop offset={1} stopColor="#12b5da" stopOpacity={0} /></radialGradient>
    </defs>

    {/* Turbina: duto, rotor de vinte e duas pás e o calor ciano entre elas. */}
    <g transform="translate(4 -4)">
      <circle r={60} fill="#04090d" opacity={0.5} cx={3} cy={4} /><circle r={60} fill="url(#medal-cyberDragon-duct)" /><circle r={55} fill="#05090d" /><circle r={52.6} fill="url(#medal-cyberDragon-heat)" />
      {Array.from({ length: 22 }, (_, i) => (
        <g key={i} transform={`rotate(${(i * 360) / 22})`}>
          <path d="M-3-12C5-24 9-40 4-53.6L-8-53.2C-3-40-4-24-6-12Z" fill="url(#medal-cyberDragon-blade)" /><path d="M4-53.6C9-40 5-24-3-12L-1.4-12C8-24 12-40 7.4-53Z" fill="#05090d" opacity={0.75} />
        </g>
      ))}
      <circle r={57.4} fill="none" stroke="#0b1116" strokeWidth={0.9} /><path d="M-54-22A58 58 0 0 1 14-56" fill="none" stroke="#f1fbff" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
      {Array.from({ length: 16 }, (_, i) => <circle key={i} transform={`rotate(${i * 22.5 + 8})`} cy={-57.5} r={1.2} fill="#0b1116" />)}
    </g>

    {/* Pescoço: anéis encaixados, com a junta acesa por baixo de cada um. */}
    <path d="M4 20L42-10L58 7L70 24L78 42L80 80H8L22 53Z" fill="#03070a" opacity={0.55} transform="translate(-4 3)" />
    {RINGS.slice(1).map(([[x, y], [u, v]], i) => {
      const [[a, b], [c, d]] = RINGS[i]
      return (
        <g key={y}>
          <path d={`M${a} ${b}L${c} ${d}L${u} ${v}Q${(x + u) / 2 + 3} ${(y + v) / 2 - 3} ${x} ${y}Z`} fill="url(#medal-cyberDragon-ring)" stroke="#070b0f" strokeWidth={0.8} />
          <path d={`M${x + 1} ${y + 1.6}Q${(x + u) / 2 + 3} ${(y + v) / 2 - 1} ${u - 1} ${v + 1.6}`} fill="none" stroke="#c0d6e2" strokeWidth={0.9} opacity={0.75} />
          <Neon d={`M${x + (u - x) * 0.24} ${y + (v - y) * 0.24 + 4}L${x + (u - x) * 0.42} ${y + (v - y) * 0.42 + 4.6}`} width={1.5} />
        </g>
      )
    })}
    <path d="M-60 24L26 40L44 12L36-20L60-40L20-30Z" fill="#020508" opacity={0.45} />
  </>
)

export const CyberDragonOver = () => (
  <>
    {/* Chifres em lâmina, varridos para trás por cima do aro. */}
    <path d="M36-20L50-27L93-31L62-14L42-7ZM12-37L28-51L80-60L52-36L36-23Z" fill="#020508" opacity={0.5} transform="translate(3 4)" />
    <path d="M34-20L50-27L93-31L62-14L41-7Z" fill="#33454f" stroke="#080d11" strokeWidth={0.8} /><path d="M34-20L50-27L93-31L54-19L38-14Z" fill="url(#medal-cyberDragon-horn)" /><path d="M50-27L52-18L56-16.4" fill="none" stroke="#0a1015" strokeWidth={0.8} />
    <path d="M10-37L28-51L80-60L52-36L36-23L25-37Z" fill="#26343e" stroke="#080d11" strokeWidth={0.8} /><path d="M10-37L28-51L80-60L42-42L25-37Z" fill="url(#medal-cyberDragon-horn)" /><path d="M28-51L33-39.4L40-27M46-54L49-45L54-38" fill="none" stroke="#0a1015" strokeWidth={0.8} />
    <path d="M12-37.4L28.6-50L74-58.6" fill="none" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" opacity={0.9} /><Neon d="M40-39L58-47" width={1.1} /><Neon d="M50-19.6L68-24.4" width={1} />

    {/* Boca por dentro e a mandíbula. */}
    <path d="M-60 15L-40 15L-10 14L14 13L36 8L38 12L14 18L-8 20L-54 20Z" fill="#05090c" /><path d="M-50 17L14 15.6L34 11" stroke="#17c3e6" strokeWidth={2} opacity={0.5} fill="none" />
    <path d={JAW} fill="#2f404c" stroke="#070b0f" strokeWidth={0.9} />
    <path d="M40 21L26 32L-8 30L-40 26L-54 21L-38 22.4L-6 25L22 26Z" fill="#10181f" /><path d="M-56 17L-40 18.6L-8 18L14 15L37 7L38 11L16 19L-8 21.6L-40 21L-54 19Z" fill="#8ea8b7" /><path d="M-24 20.8L-22 28M2 21L4 30.6M20 17.6L25 31" stroke="#0a1015" strokeWidth={0.8} />
    <path d="M-52 18.2l2-5.4 2.4 5.4ZM-43 18.8l2-5 2.2 5ZM-34 19l2-4.6 2.2 4.6ZM-25 19l2-4.6 2.2 4.6ZM-16 19l2-4.4 2.2 4.4ZM-7 18.6l2-4.2 2.2 4.2Z" fill="#cfe0ea" />

    {/* Crânio em facetas. */}
    <path d={SKULL} fill="#10181f" stroke="#070b0f" strokeWidth={1.2} strokeLinejoin="round" />
    {FACETS.map(([d, fill]) => <path key={d} d={d} fill={fill} stroke={fill} strokeWidth={0.3} />)}
    <path d="M-60 14.4l1.6 7.2 3.4-7.2ZM-52 14.8l2 6.4 2.8-6.6ZM-42 14.6l2 5.4 2.4-5.6ZM-33 14.2l2 5 2.2-5.2ZM-24 13.8l2 4.8 2.2-5ZM-15 13.6l2 4.4 2-4.6Z" fill="#f2fafe" /><path d="M-57.6 14.6l-.8 7 3.4-7.2ZM-49.4 14.8l-.6 6.4 2.8-6.6ZM-39.8 14.6l-.2 5.4 2.4-5.6Z" fill="#7f97a5" />
    <path d="M-62.4-3.4L-57-7.6L-34-16.6L-15-26.6L3-38.4L25-36.6" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />
    <path d="M-53-2L-30-11M-57 7L-21 2L-13 12M6-29L3-39M27-28L25-37M27-28L31-14" fill="none" stroke="#d9ebf5" strokeWidth={0.7} opacity={0.55} />
    <path d="M-61.6 1.4L-56.4-2.4L-55.4 1.6L-59.6 4.4Z" fill="#05090c" /><path d="M-46-10L-41-3.6M-38-13L-34-6" stroke="#0d151b" strokeWidth={0.9} />

    {/* Visor: moldura funda, vidro aceso e a linha de varredura. */}
    <circle cx={0} cy={-11} r={30} fill="url(#medal-cyberDragon-glow)" opacity={0.6} />
    <path d={VISOR} fill="#04080b" stroke="#04080b" strokeWidth={3.6} strokeLinejoin="round" /><path d={VISOR} fill="url(#medal-cyberDragon-visor)" />
    <path d="M-23-7.6L-9-15.8L20-18.6L27-14.6L-6-11.4Z" fill="#fff" opacity={0.55} /><path d="M-13-1L13-6L31-14L26-13.4L10-8.6L-14-4Z" fill="#054a66" opacity={0.6} /><path d="M-6-16.4L-9-2M8-17.6L6-4.8M20-19L18-8.6" stroke="#054a66" strokeWidth={0.8} opacity={0.6} />

    {/* Bochecha: respiros de calor e a junta da mandíbula com o rotor. */}
    <path d="M-8 4.6L-4 9.4M-2 3.6L2 8.2M4 2.4L8 7" stroke="#05090c" strokeWidth={2.6} strokeLinecap="round" /><Neon d="M-7.4 5.4L-4.6 8.8M-1.4 4.4L1.4 7.6M4.6 3.2L7.4 6.4" width={0.9} />
    <Neon d="M-55 4.6L-28 0.6L-20 9" width={1} /><Neon d="M-46 23.6L-10 26L18 27" width={1} />
    <g transform="translate(29 6)">
      <circle cx={1} cy={1.6} r={11} fill="#020508" opacity={0.6} /><circle r={10.4} fill="url(#medal-cyberDragon-duct)" stroke="#070b0f" strokeWidth={0.8} /><circle r={7.4} fill="#05090c" /><circle r={6.4} fill="url(#medal-cyberDragon-heat)" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45})`} d="M-0.6-2C1-3.6 1.4-5 0.8-6.6L-1.6-6.4C-0.8-5-1-3.6-1.6-2Z" fill="#1a2730" />)}
      <circle r={2.3} fill="#dff3fb" /><path d="M-8.6-3.6A9.2 9.2 0 0 1 2-9" fill="none" stroke="#fff" strokeWidth={1} strokeLinecap="round" opacity={0.9} />
    </g>
  </>
)
