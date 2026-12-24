/** Bunbuku chagama: a chaleira de ferro do Morin-ji com cabeça, patas e cauda de tanuki, sob a lua do susuki. */

const FACE = 'M0-29C12-30 22-25 26-15L35-13L29-6L38 2L30 5L34 14L23 14C17 22 9 26 0 26C-9 26-17 22-23 14L-34 14L-30 5L-38 2L-29-6L-35-13L-26-15C-22-25-12-30 0-29Z'
const TAIL = 'M22 56C40 68 66 66 78 49L85 48L83 40C91 28 93 12 88-3L94-9L86-13C83-25 74-36 60-43C65-33 65-24 60-16L52-17L54-9C45-2 39 9 37 21L30 23L33 30C29 39 25 47 22 56Z'

/** Cravos (arare) do bojo: fileiras que abrem com a curva. */
const STUDS = [[12, 26, 7], [18.4, 34, 9], [24.8, 40, 11]].flatMap(([y, half, count]) => Array.from({ length: count }, (_, i) => {
  const u = (i / (count - 1)) * 2 - 1
  return [half * Math.sin(u * 1.35) / Math.sin(1.35), y + 2.6 * (1 - u * u), 1.9 * Math.sqrt(1.06 - u * u * 0.7)]
}))

/** Haste de susuki: as espigas saem do alto em leque e pendem para um lado. */
const Susuki = ({ x, y, turn, size }: { x: number; y: number; turn: number; size: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} fill="none" strokeLinecap="round">
    <path d="M0 0C-1-22 0-40 3-54" stroke="#6b6a30" strokeWidth={1.8} /><path d="M0-2C-6-18-13-28-23-33M0-6C5-22 13-29 23-30" stroke="#86954b" strokeWidth={1.7} />
    {Array.from({ length: 9 }, (_, i) => {
      const [angle, long] = [((-16 + i * 11.5) * Math.PI) / 180, 27 - Math.abs(i - 4) * 1.3]
      const [sx, sy, dx, dy] = [2 + i * 0.1, -50 + i * 1.1, Math.sin(angle) * long, -Math.cos(angle) * long]
      const strand = `M${sx} ${sy}Q${sx + dx * 0.55} ${sy + dy * 0.95 - 3} ${sx + dx + 2} ${sy + dy + 2 + i * 0.9}`
      return <g key={i}><path d={strand} stroke="#a58a4e" strokeWidth={3} /><path d={strand} stroke="#fff6da" strokeWidth={1.7} strokeDasharray="1.8 1" /></g>
    })}
  </g>
)

export const BakeDanukiEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-bakeDanuki-moon" cx={0.4} cy={0.36} r={0.7}><stop offset={0} stopColor="#fffef2" /><stop offset={0.7} stopColor="#fbeeb8" /><stop offset={1} stopColor="#d3bb6c" /></radialGradient>
      <radialGradient id="medal-bakeDanuki-halo"><stop offset={0.6} stopColor="#fff2b8" stopOpacity={0.45} /><stop offset={1} stopColor="#fff2b8" stopOpacity={0} /></radialGradient>
      <radialGradient id="medal-bakeDanuki-fur" gradientUnits="userSpaceOnUse" cx={-12} cy={-20} r={56}><stop offset={0} stopColor="#e6b27a" /><stop offset={0.4} stopColor="#b57a45" /><stop offset={0.75} stopColor="#7a4a26" /><stop offset={1} stopColor="#3f2212" /></radialGradient>
      <linearGradient id="medal-bakeDanuki-tail" gradientUnits="userSpaceOnUse" x1={40} y1={0} x2={90} y2={40}><stop offset={0} stopColor="#dba56b" /><stop offset={0.5} stopColor="#a0683a" /><stop offset={1} stopColor="#4f2c16" /></linearGradient>
      <radialGradient id="medal-bakeDanuki-iron" gradientUnits="userSpaceOnUse" cx={-20} cy={10} r={78}><stop offset={0} stopColor="#b9b4b0" /><stop offset={0.25} stopColor="#76716f" /><stop offset={0.6} stopColor="#383437" /><stop offset={1} stopColor="#0e0c0f" /></radialGradient>
      <linearGradient id="medal-bakeDanuki-bronze" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#ffe3ad" /><stop offset={0.5} stopColor="#c98a3c" /><stop offset={1} stopColor="#5c350f" /></linearGradient>
      <linearGradient id="medal-bakeDanuki-leaf" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#c6f27a" /><stop offset={0.5} stopColor="#5fb83a" /><stop offset={1} stopColor="#22651f" /></linearGradient>
      <linearGradient id="medal-bakeDanuki-paw" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#8a5a38" /><stop offset={0.5} stopColor="#4a2b1a" /><stop offset={1} stopColor="#1d0f09" /></linearGradient>
    </defs>

    {/* Lua cheia da noite do tsukimi e o morro de capim. */}
    <circle cx={-6} cy={-22} r={66} fill="url(#medal-bakeDanuki-halo)" /><circle cx={-6} cy={-22} r={44} fill="url(#medal-bakeDanuki-moon)" />
    <path d="M-40-38A9 7 0 1 0-28-32A9 7 0 0 0-40-38ZM24-46A6 5 0 1 0 31-42A6 5 0 0 0 24-46ZM22-16A7 5 0 1 0 30-12A7 5 0 0 0 22-16Z" fill="#d3bb6c" opacity={0.45} />
    <path d="M-74 40Q-40 24-6 34Q34 24 74 38V74H-74Z" fill="#0c2a1c" /><path d="M-74 40Q-40 24-6 34Q34 24 74 38" fill="none" stroke="#7fc08a" strokeWidth={1.2} opacity={0.5} />
    <Susuki x={-52} y={64} turn={-4} size={1.22} /><Susuki x={-40} y={66} turn={-22} size={1.05} /><Susuki x={30} y={52} turn={4} size={1.1} />
  </>
)

export const BakeDanukiOver = () => (
  <>
    {/* Cauda felpuda, anelada, que sobe por fora do aro. */}
    <path d={TAIL} fill="#06120b" opacity={0.5} transform="translate(3 5)" /><path d={TAIL} fill="url(#medal-bakeDanuki-tail)" stroke="#2c170b" strokeWidth={1} strokeLinejoin="round" />
    <path d="M60-43C74-36 83-25 86-13L94-9L88-3C89.4 1 90.2 5 90.4 9L83 4L79 11L73 2L67 7L63-3L55 0L54-9L52-17L60-16C65-24 65-33 60-43Z" fill="#2f1a10" /><path d="M83 40L85 48L78 49C66 66 40 68 22 56L24 50C40 60 62 58 72 46C82 35 86 20 84 6L90.4 9C91 20 88.6 31 83 40Z" fill="#3a1f10" opacity={0.6} />
    <path d="M39 24C42 11 50 2 58-5M43 34C47 22 56 12 65 9M48 44C54 34 64 26 74 13M58 50C67 44 75 34 79 22" fill="none" stroke="#ffe0b4" strokeWidth={1.4} strokeLinecap="round" opacity={0.65} /><path d="M61-40C67-34 71-26 71-17" fill="none" stroke="#a97a52" strokeWidth={1.4} strokeLinecap="round" />

    {/* Patas de trás, sob o bojo. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`translate(${side * 33} 58) scale(${side} 1)`}>
        <path d="M-13 2C-13-8 13-10 15 1C16 9 8 11 0 11C-8 11-13 9-13 2Z" fill="url(#medal-bakeDanuki-paw)" stroke="#170b06" strokeWidth={0.9} /><path d="M2 10V4M7.4 9V3.4M-3.4 10V4" stroke="#170b06" strokeWidth={1.2} strokeLinecap="round" /><path d="M-9-1C-5-5 5-6 11-2" fill="none" stroke="#c99466" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
      </g>
    ))}

    {/* Chaleira: bojo de ferro com os cravos, a aba (hane) e o fundo. */}
    <path d="M-30 2C-46 6-52 18-52 30L-48 40C-45 54-32 64-14 68H14C32 64 45 54 48 40L52 30C52 18 46 6 30 2Z" fill="#050804" opacity={0.5} transform="translate(3 4)" />
    <path d="M-50 34C-50 52-36 65-15 69H15C36 65 50 52 50 34Z" fill="url(#medal-bakeDanuki-iron)" stroke="#0b090b" strokeWidth={1} /><path d="M50 34C50 52 36 65 15 69H-4C16 62 32 52 37 37Z" fill="#050406" opacity={0.55} /><path d="M-44 43C-41 54-31 61.4-18 65" fill="none" stroke="#d8d2cc" strokeWidth={1.3} strokeLinecap="round" opacity={0.6} />
    <path d="M-30 2C-46 6-51 18-51 31Q0 44 51 31C51 18 46 6 30 2Z" fill="url(#medal-bakeDanuki-iron)" stroke="#0b090b" strokeWidth={1} /><path d="M30 2C46 6 51 18 51 31H22C30 22 32 12 26 2Z" fill="#050406" opacity={0.45} />
    {STUDS.map(([x, y, r]) => <g key={`${x}${y}`}><circle cx={x + 0.5} cy={y + 0.7} r={r} fill="#050406" opacity={0.75} /><circle cx={x} cy={y} r={r} fill={x < 8 ? '#8b8683' : '#4d484a'} /><circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.42} fill="#f4eee6" opacity={x < 8 ? 0.95 : 0.45} /></g>)}
    <path d="M-54 28.6Q0 41 54 28.6L53.4 33.6Q0 46.4-53.4 33.6Z" fill="url(#medal-bakeDanuki-iron)" stroke="#0b090b" strokeWidth={1} /><path d="M-53 30Q-6 40.6 38 33.4" fill="none" stroke="#efe8e0" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} /><path d="M-52 35Q0 47.6 52 35L50 40Q0 52-50 40Z" fill="#050406" opacity={0.5} />
    {[-1, 1].map((side) => (
      <g key={side} transform={`translate(${side * 45} 15)`}><path d="M-5-6H5L6 3Q0 7-6 3Z" fill="url(#medal-bakeDanuki-iron)" stroke="#0b090b" strokeWidth={0.8} /><circle cy={7} r={6.4} fill="none" stroke="#2a1606" strokeWidth={4} /><circle cy={7} r={6.4} fill="none" stroke="url(#medal-bakeDanuki-bronze)" strokeWidth={2.6} /></g>
    ))}

    <g transform="translate(-2 -15) rotate(-5)">
      {/* Orelhas redondas. */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 21} -22) scale(${side} 1) rotate(18)`}>
          <path d="M-9 8C-13-4-8-14 1-14C10-14 14-4 9 8Z" fill="#2f1a10" stroke="#170b06" strokeWidth={0.9} /><path d="M-5 7C-8-2-5-9 1-9C7-9 9-2 6 7Z" fill={side < 0 ? '#e8c493' : '#a5774c'} /><path d="M-3 7L-1-2L1 5L3-3L4 7Z" fill="#fff1d2" opacity={0.8} />
        </g>
      ))}
      {/* Tampa da chaleira feita de chapéu. */}
      <path d="M-18-27C-16-36-9-40 0-40C9-40 16-36 18-27Q0-21-18-27Z" fill="url(#medal-bakeDanuki-iron)" stroke="#0b090b" strokeWidth={1} /><path d="M-13-31C-10-36-5-38 1-38" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} /><path d="M-3-39L-4-43H4L3-39Z" fill="#7a4a1c" /><circle cy={-46} r={4.6} fill="url(#medal-bakeDanuki-bronze)" stroke="#2a1606" strokeWidth={0.8} /><circle cx={-1.5} cy={-47.6} r={1.3} fill="#fff" />

      {/* Cara: massa de pelo, máscara escura, testa e focinho claros. */}
      <path d={FACE} fill="#0a0502" opacity={0.55} transform="translate(2.6 5)" /><path d={FACE} fill="url(#medal-bakeDanuki-fur)" stroke="#2c170b" strokeWidth={1.1} strokeLinejoin="round" />
      <path d="M0-29C12-30 22-25 26-15L35-13L29-6L38 2L30 5L34 14L23 14C17 22 9 26 0 26C10 20 16 12 16 2C20-8 14-22 0-29Z" fill="#2c170b" opacity={0.35} />
      <path d="M-34-12L-28-6L-36 1.6L-28 5L-32 13M-25-15C-21-24-12-28-2-28" fill="none" stroke="#ffe3b8" strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M4-6C7-15 18-16 24-9C29-2 33 6 29 12L24 9L23 14L17 9C11 7 7 3 5 0C4-2 3-4 4-6Z" fill="#2b170e" /><path d="M5-13C9-20 18-22 25-15C19-17 12-15 8-10Z" fill={side < 0 ? '#fff0cf' : '#d9bd8c'} />
          <circle cx={13} cy={-4} r={6.6} fill="#0d0604" /><circle cx={13} cy={-4} r={5.6} fill="#c97a1e" /><circle cx={13} cy={-3.6} r={4} fill="#120805" /><path d="M8.6-1.4A5.4 5.4 0 0 0 17.4-1.4Q13 1.4 8.6-1.4Z" fill="#ffc95a" opacity={0.8} />
        </g>
      ))}
      <circle cx={-15} cy={-6.4} r={2} fill="#fff" /><circle cx={11} cy={-6.4} r={2} fill="#fff" /><circle cx={-11} cy={-1.8} r={0.9} fill="#fff" opacity={0.8} /><circle cx={15} cy={-1.8} r={0.9} fill="#fff" opacity={0.8} />
      <path d="M0-4C5-3 8 2 12 7C15 15 9 23 0 23C-9 23-15 15-12 7C-8 2-5-3 0-4Z" fill="#fbecca" /><path d="M0-4C5-3 8 2 12 7C15 15 9 23 0 23C8 18 9 10 5 4C3 1 1-1 0-4Z" fill="#a37d4e" opacity={0.4} />
      <path d="M-7 13.4Q-4 17.4 0 14.4Q4 17.4 7 13.4Q6 22.4 0 22.4Q-6 22.4-7 13.4Z" fill="#7a1f17" /><path d="M-4 19.6Q0 16.6 4 19.6Q2.6 22 0 22Q-2.6 22-4 19.6Z" fill="#f08a78" /><path d="M-10 11.6Q-5 17.6 0 13.6Q5 17.6 10 11.6M0 9V13.6" fill="none" stroke="#2b170e" strokeWidth={1.5} strokeLinecap="round" />
      <path d="M-6 4.4Q0 0.6 6 4.4Q5 9.6 0 10.4Q-5 9.6-6 4.4Z" fill="#160a07" /><path d="M-3.6 4.2Q-1 2.8 1.6 3.2" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} /><path d="M-9 9.6l-0.1 0M-10 12.8l-0.1 0M9 9.6l0.1 0M10 12.8l0.1 0" stroke="#7a4a26" strokeWidth={1.3} strokeLinecap="round" />

      {/* Folha da transformação na testa. */}
      <path d="M1-12C-9-16-12-25-4-36C6-32 10-22 1-12Z" fill="#1c0d05" opacity={0.45} transform="translate(1.4 2)" /><path d="M1-12C-9-16-12-25-4-36C6-32 10-22 1-12Z" fill="url(#medal-bakeDanuki-leaf)" stroke="#143d12" strokeWidth={0.8} /><path d="M1-10C0-18-2-26-3.6-34M-0.6-18L-6-22M-1.6-24L-6.6-27M-0.4-18L5-22M-1.6-24L3-28" fill="none" stroke="#e9ffb8" strokeWidth={0.9} strokeLinecap="round" opacity={0.85} />
    </g>

    {/* Patas da frente apoiadas no bojo. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`translate(${side * 21} 17) scale(${side} 1) rotate(-14)`}>
        <path d="M-8-8C-9 2-9 10 0 11C9 10 9 2 7-9Z" fill="#050406" opacity={0.6} transform="translate(1.4 2.4)" /><path d="M-8-8C-9 2-9 10 0 11C9 10 9 2 7-9Z" fill="url(#medal-bakeDanuki-paw)" stroke="#170b06" strokeWidth={0.9} />
        <path d="M-3 10V4.6M2.6 10V4.6" stroke="#170b06" strokeWidth={1.2} strokeLinecap="round" /><path d={side < 0 ? 'M5-5C6 1 6 5 4 8' : 'M-6-4C-7 1-6.4 5-5 7'} fill="none" stroke="#c99466" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
      </g>
    ))}
  </>
)
