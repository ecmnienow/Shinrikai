/** Sangōki de frente: a mandíbula aberta carregando o disparo e a crina de lâminas em volta. */

/** Lâminas da crina: [graus a partir do alto, raio da ponta, meia largura]. */
const MANE: [number, number, number][] = [[-122, 80, 7], [-104, 94, 8], [-84, 84, 7], [-66, 97, 8.5], [-46, 90, 8], [-27, 98, 8], [27, 98, 8], [46, 90, 8], [66, 97, 8.5], [84, 84, 7], [104, 94, 8], [122, 80, 7]]

const SPARKS = [[-150, 21], [-95, 24], [-40, 20], [15, 23], [70, 20], [130, 24]]

/** Metade direita do crânio, espelhada depois: [forma, face à esquerda da luz, face na sombra]. */
const FACETS: [string, string, string][] = [
  ['M0-58L10-54L15-36L8-14L0-10Z', '#eef1fb', '#c3c7dc'],
  ['M10-54L24-44L34-26L15-36Z', '#c9cde2', '#777d99'],
  ['M15-36L34-26L37-14L22-16L8-14Z', '#a0a6c2', '#585e7a'],
  ['M8-14L22-16L19 2L12 10L0 12V-10Z', '#d5d9ec', '#8e94b0'],
  ['M22-16L37-14L37 1L31 13L24 8L18 2Z', '#8f95b3', '#454b66'],
  ['M18 2L24 8L21 15L12 10Z', '#6f7593', '#333850'],
  ['M37 1L42 17L37 32L30 24L31 13Z', '#767c9b', '#2f344a'],
]

export const CyberDragonIIIEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-cyberDragonIII-blade" x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor="#eceffa" /><stop offset={0.48} stopColor="#a3a9c6" /><stop offset={0.52} stopColor="#4b5170" /><stop offset={1} stopColor="#1d2136" />
      </linearGradient>
      <linearGradient id="medal-cyberDragonIII-hull" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#3b4260" /><stop offset={1} stopColor="#070914" /></linearGradient>
      <radialGradient id="medal-cyberDragonIII-orb" cx={0.45} cy={0.45} r={0.55}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.42} stopColor="#e4f6ff" /><stop offset={0.72} stopColor="#74c6ff" /><stop offset={1} stopColor="#1f6bff" />
      </radialGradient>
      <radialGradient id="medal-cyberDragonIII-glow">
        <stop offset={0} stopColor="#dff4ff" stopOpacity={1} /><stop offset={0.35} stopColor="#5db4ff" stopOpacity={0.7} /><stop offset={1} stopColor="#1f6bff" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-cyberDragonIII-throat" gradientUnits="userSpaceOnUse" cx={0} cy={34} r={34}>
        <stop offset={0} stopColor="#5fb8ff" /><stop offset={0.5} stopColor="#1b4bb0" /><stop offset={1} stopColor="#050818" />
      </radialGradient>
      <linearGradient id="medal-cyberDragonIII-jaw" x1={0} y1={0} x2={1} y2={0.6}><stop offset={0} stopColor="#dfe3f3" /><stop offset={0.4} stopColor="#8c92af" /><stop offset={1} stopColor="#262b40" /></linearGradient>
    </defs>
    {MANE.map(([deg, tip, w]) => <path key={deg} transform={`translate(4 6) rotate(${deg})`} d={`M${-w}-24L${-w * 0.8}-${tip * 0.62}L0-${tip}L${w * 0.8}-${tip * 0.62}L${w}-24Z`} fill="#02040d" opacity={0.5} />)}
    <circle cy={34} r={62} fill="url(#medal-cyberDragonIII-glow)" opacity={0.6} />
  </>
)

export const CyberDragonIIIOver = () => (
  <>
    {/* Crina: lâminas de aço com a fresta azul, as de trás mais escuras. Deitada para a esquerda, a lâmina espelha para a face acesa ficar em cima. */}
    {[1, 0].map((row) => MANE.filter((_, i) => i % 2 === row).map(([deg, tip, w]) => (
      <g key={deg} transform={`rotate(${deg}) scale(${deg < -45 ? -1 : 1} 1)`}>
        <path d={`M${-w}-20L${-w * 0.9}-${tip * 0.62}L0-${tip}L${w * 0.9}-${tip * 0.62}L${w}-20Z`} fill="url(#medal-cyberDragonIII-blade)" stroke="#070914" strokeWidth={0.9} strokeLinejoin="round" />
        <path d={`M-1.7-${tip * 0.5}L0-${tip * 0.78}L1.7-${tip * 0.5}L0-${tip * 0.44}Z`} fill="#2f8bff" stroke="#070914" strokeWidth={0.6} /><path d={`M-0.6-${tip * 0.52}L0-${tip * 0.72}`} stroke="#d9f1ff" strokeWidth={0.8} strokeLinecap="round" />
        <path d={`M${-w * 0.9}-${tip * 0.62}L0-${tip - 0.8}`} stroke="#fff" strokeWidth={1} strokeLinecap="round" opacity={deg < 60 ? 0.95 : 0.3} />
        {row === 1 && <path d={`M${-w}-20L${-w * 0.9}-${tip * 0.62}L0-${tip}L${w * 0.9}-${tip * 0.62}L${w}-20Z`} fill="#0a0e22" opacity={0.4} />}
      </g>
    )))}

    {/* Casco negro que segura o crânio e a mandíbula. */}
    <path d="M0-52L26-44L44-20L52 6L50 34L38 56L20 70H-20L-38 56L-50 34L-52 6L-44-20L-26-44Z" fill="url(#medal-cyberDragonIII-hull)" stroke="#05060f" strokeWidth={1} />

    {/* Garganta acesa e a mandíbula aberta, com os pistões nas laterais. */}
    <path d="M-34 8L34 8L38 34L26 56L0 64L-26 56L-38 34Z" fill="url(#medal-cyberDragonIII-throat)" />
    <path d="M-20 20L-13 50M20 20L13 50M-28 24L-21 48M28 24L21 48" stroke="#03061a" strokeWidth={2} opacity={0.45} />
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M43 10L38 46" stroke="#05060f" strokeWidth={8.6} strokeLinecap="round" /><path d="M43 10L40.6 27" stroke={side < 0 ? '#c9cee2' : '#6a708d'} strokeWidth={6.2} /><path d="M40.8 26L38 46" stroke="#eef2fc" strokeWidth={2.6} />
        <path d="M44.6 11L42.4 26" stroke="#fff" strokeWidth={1} opacity={side < 0 ? 0.8 : 0.3} />
      </g>
    ))}
    <path d="M-44 36L-33 40L-24 53L0 60L24 53L33 40L44 36L41 52L28 66L12 74H-12L-28 66L-41 52Z" fill="url(#medal-cyberDragonIII-jaw)" stroke="#05060f" strokeWidth={1} strokeLinejoin="round" />
    <path d="M24 53L33 40L44 36L41 52L28 66L12 74L0 68V60Z" fill="#0b0e20" opacity={0.5} /><path d="M-43 37L-33 41L-24 54L0 61L24 54L33 41L43 37" fill="none" stroke="#bfe4ff" strokeWidth={1.4} strokeLinejoin="round" opacity={0.9} /><path d="M-26 54L-28 66M26 54L28 66M-10 58L-9 72M10 58L9 72" stroke="#05060f" strokeWidth={0.9} />

    {/* Esfera de energia. */}
    <circle cy={34} r={34} fill="url(#medal-cyberDragonIII-glow)" />
    {SPARKS.map(([deg, reach]) => <path key={deg} transform={`translate(0 34) rotate(${deg})`} d={`M0-13L3-${reach * 0.72}L-1.6-${reach * 0.82}L1-${reach + 5}`} fill="none" stroke="#e9f8ff" strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" opacity={0.95} />)}
    <circle cy={34} r={15.4} fill="url(#medal-cyberDragonIII-orb)" /><path d="M-10 27C-4 22 6 22 11 29C5 27-3 28-8 33ZM-9 41C-2 46 7 45 12 38C6 40-2 40-7 37Z" fill="#fff" opacity={0.9} /><circle cx={-1} cy={34} r={6} fill="#fff" />

    {/* Presas de baixo, na frente do brilho. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M36 42L31 24L27 47Z" fill="#f7faff" stroke="#05060f" strokeWidth={0.7} /><path d="M36 42L31 24L31.6 45Z" fill="#7b83a5" /><path d="M24.6 53L20.6 40L16 56Z" fill="#f7faff" stroke="#05060f" strokeWidth={0.7} /><path d="M24.6 53L20.6 40L20.6 54.6Z" fill="#7b83a5" /><path d="M13 57.4L10 48L6 59.4Z" fill="#dce4f5" stroke="#05060f" strokeWidth={0.7} />
      </g>
    ))}

    {/* Crânio: placas claras em facetas, espelhadas; a direita inteira cai na sombra. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M0-58L10-54L24-44L34-26L37-14L37 1L42 17L37 32L30 25L25 16L12 12L0 14Z" fill="#070914" stroke="#05060f" strokeWidth={1.8} strokeLinejoin="round" />
        {FACETS.map(([d, lit, shaded]) => <path key={d} d={d} fill={side < 0 ? lit : shaded} stroke="#12162a" strokeWidth={0.6} strokeLinejoin="round" />)}
        {/* Presas de cima. */}
        <path d="M22 14L19.6 30L14.4 11.6Z" fill="#f7faff" stroke="#05060f" strokeWidth={0.7} /><path d="M22 14L19.6 30L18.6 13Z" fill="#7b83a5" /><path d="M33 25L29.6 37L26.4 18Z" fill="#dce4f5" stroke="#05060f" strokeWidth={0.7} /><path d="M11.4 11.6L8.6 21L5 12.6Z" fill="#e8eefb" stroke="#05060f" strokeWidth={0.7} />
        {/* Olho fundo sob a arcada. */}
        <path d="M9-14L22-27L38-24L36-13L22-9Z" fill="#04050d" /><circle cx={24} cy={-17} r={14} fill="url(#medal-cyberDragonIII-glow)" opacity={0.75} /><path d="M12.6-14.4L23-22.6L34.6-20.6L32.6-15L22-11.6Z" fill="#3d9bff" /><path d="M16-15L24-20.4L31-19.2L29.6-16.2L22-13.8Z" fill="#e6f6ff" />
        <path d="M7-15L20-31L41-29L37-23L23-25.6L10-13Z" fill={side < 0 ? '#d9ddef' : '#7a80a0'} stroke="#05060f" strokeWidth={0.8} strokeLinejoin="round" /><path d="M8-16L20.6-30L40-28.4" fill="none" stroke="#fff" strokeWidth={1} opacity={side < 0 ? 1 : 0.45} />
        {/* Chifre da têmpora, narina e rebites. */}
        <path d="M30-34L38-52L58-66L46-42L40-28Z" fill={side < 0 ? '#c4c9df' : '#5c6280'} stroke="#05060f" strokeWidth={0.9} strokeLinejoin="round" /><path d="M58-66L46-42L40-28L36-32L42-46Z" fill="#0b0e20" opacity={side < 0 ? 0.35 : 0.5} />
        <path d="M4 6L10-1L11 5L6 9Z" fill="#05060f" /><path d="M25-7L34-5.4M26-2L34.6-0.6" stroke="#0c1022" strokeWidth={1.6} strokeLinecap="round" /><circle cx={36} cy={13} r={1.2} fill="#0c1022" />
      </g>
    ))}
    <path d="M0-57L-9.6-53L-24-43L-33.6-26M-37-13L-37 1M0-57V-12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.9} />
    {/* Crista do alto, a do meio na frente. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M6-55L15-81L21-45L13-40Z" fill={side < 0 ? '#b9bed6' : '#666c8a'} stroke="#05060f" strokeWidth={0.9} strokeLinejoin="round" /><path d="M15-81L21-45L13-40L14.6-56Z" fill="#0b0e20" opacity={0.5} />
      </g>
    ))}
    <path d="M-7-50L0-90L7-50L0-34Z" fill="#eef1fb" stroke="#05060f" strokeWidth={0.9} strokeLinejoin="round" /><path d="M0-90L7-50L0-34Z" fill="#5a607e" /><path d="M-6-51L-0.6-84" stroke="#fff" strokeWidth={1} strokeLinecap="round" />
    <path d="M0-48L3.4-40L0-24L-3.4-40Z" fill="#2f8bff" stroke="#0a1030" strokeWidth={0.7} /><path d="M-1-44L-1.4-38L-0.4-32" fill="none" stroke="#e6f6ff" strokeWidth={1} strokeLinecap="round" />
    <path d="M-26 16L-12 11.4L0 13.6L12 11.4L26 16" fill="none" stroke="#9fd6ff" strokeWidth={1.3} opacity={0.85} />
  </>
)
