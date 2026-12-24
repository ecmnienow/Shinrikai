/** O gato demônio agarrado à roda de carro de boi em chamas (火車), no meio da tempestade. */

const HEAD = 'M0-60C8-60 14-58 19-55C25-68 33-77 43-85C47-70 47-56 43-44C48-37 50-30 51-24L62-18L53-13L60-4L50-3L52 8L30 16H-30L-52 8L-50-3L-60-4L-53-13L-62-18L-51-24C-50-30-48-37-43-44C-47-56-47-70-43-85C-33-77-25-68-19-55C-14-58-8-60 0-60Z'
const FLAME = 'M0 66C-22 68-42 60-50 44C-57 48-64 47-70 42C-62 39-60 32-60 24C-67 24-74 18-78 8C-69 12-62 9-60 0C-60-10-68-18-66-34C-59-25-52-20-49-10C-47-17-50-25-45-36C-42-26-37-18-34-9C-31-14-30-17-28-22C-24-15-18-12-10-13H10C15-12 20-15 23-22C26-16 28-14 31-9C34-18 39-26 39-38C46-28 46-19 48-10C49-22 58-29 60-46C68-28 58-16 60-4C64 4 71 3 79-6C78 10 71 18 61 20C61 28 65 34 73 36C66 42 58 43 51 43C43 60 22 68 0 66Z'

const SPOKES = Array.from({ length: 12 }, (_, i) => i * 30)

export const KashaEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-kasha-cloud" cx={0.35} cy={0.2} r={0.9}>
        <stop offset={0} stopColor="#a3a9bf" /><stop offset={0.4} stopColor="#565b72" /><stop offset={1} stopColor="#151522" />
      </radialGradient>
      <linearGradient id="medal-kasha-fur" gradientUnits="userSpaceOnUse" x1={-38} y1={-70} x2={34} y2={10}>
        <stop offset={0} stopColor="#6d6a86" /><stop offset={0.3} stopColor="#2c2a3b" /><stop offset={0.7} stopColor="#110e18" /><stop offset={1} stopColor="#050308" />
      </linearGradient>
      <linearGradient id="medal-kasha-ear" x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor="#2a0a10" /><stop offset={1} stopColor="#b2432a" /></linearGradient>
      <linearGradient id="medal-kasha-outer" gradientUnits="userSpaceOnUse" x1={0} y1={62} x2={0} y2={-44}>
        <stop offset={0} stopColor="#ff9a1f" /><stop offset={0.5} stopColor="#f2541b" /><stop offset={1} stopColor="#a81c12" />
      </linearGradient>
      <linearGradient id="medal-kasha-inner" gradientUnits="userSpaceOnUse" x1={0} y1={62} x2={0} y2={-30}>
        <stop offset={0} stopColor="#fff3a8" /><stop offset={0.55} stopColor="#ffc233" /><stop offset={1} stopColor="#ff7d1f" />
      </linearGradient>
      <radialGradient id="medal-kasha-core">
        <stop offset={0} stopColor="#fff6c4" /><stop offset={0.45} stopColor="#ffa92b" /><stop offset={1} stopColor="#8f1d0c" />
      </radialGradient>
      <linearGradient id="medal-kasha-wood" gradientUnits="userSpaceOnUse" x1={-30} y1={-30} x2={30} y2={32}>
        <stop offset={0} stopColor="#b8794a" /><stop offset={0.35} stopColor="#5c2f1c" /><stop offset={1} stopColor="#1c0a08" />
      </linearGradient>
      <linearGradient id="medal-kasha-gold" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#fff0b4" /><stop offset={0.5} stopColor="#dda03c" /><stop offset={1} stopColor="#6d3f0e" /></linearGradient>
      <radialGradient id="medal-kasha-eye" cx={0.5} cy={0.65} r={0.6}>
        <stop offset={0} stopColor="#fffde0" /><stop offset={0.5} stopColor="#ffe04a" /><stop offset={1} stopColor="#ff7a12" />
      </radialGradient>
      <radialGradient id="medal-kasha-glow"><stop offset={0} stopColor="#ffb52e" stopOpacity={0.75} /><stop offset={1} stopColor="#ff5a12" stopOpacity={0} /></radialGradient>
    </defs>

    {/* Nuvem de tempestade em volutas. */}
    <g transform="translate(0 -12)">
    <path d="M-76-6C-74-22-62-26-56-22C-60-38-44-48-32-40C-30-56-8-62 2-50C10-62 34-58 36-42C48-50 62-38 57-24C66-26 76-18 76-4V30H-76Z" fill="url(#medal-kasha-cloud)" />
    <path d="M-76 22C-70 8-56 8-50 14C-50 2-34-2-28 8H30C36-4 52 0 52 12C60 6 72 10 76 22V74H-76Z" fill="#0c0b16" opacity={0.6} />
    <g fill="none" stroke="#d5daea" strokeLinecap="round" opacity={0.6}>
      <path d="M-56-22C-50-20-47-14-51-10C-55-7-60-11-57-15M-32-40C-24-36-20-28-25-23C-30-19-37-24-33-30M2-50C8-46 10-40 6-37" strokeWidth={1.3} /><path d="M36-42C28-40 25-31 30-28C35-26 39-31 36-34M57-24C50-22 48-15 53-12C57-11 60-15 58-18" strokeWidth={1} opacity={0.6} />
    </g>
    </g>
    <circle cy={22} r={66} fill="url(#medal-kasha-glow)" />
    <path d={FLAME} fill="#0a0509" opacity={0.45} transform="translate(4 5)" />
  </>
)

export const KashaOver = () => (
  <>
    {/* Volutas da nuvem que saem por cima do aro, dos dois lados da cabeça. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M34-14C44-8 60-12 66-22C80-18 93-31 86-43C90-56 75-66 65-57C58-67 43-62 42-50Z" fill="#05050c" opacity={0.5} transform={`translate(${side * 2.4} 4)`} /><path d="M34-14C44-8 60-12 66-22C80-18 93-31 86-43C90-56 75-66 65-57C58-67 43-62 42-50Z" fill={side < 0 ? '#7b8099' : '#4a4e64'} stroke="#12121e" strokeWidth={0.9} />
        <path d="M34-14C44-8 60-12 66-22C80-18 93-31 86-43C84-32 74-28 66-32C62-22 48-18 36-24Z" fill="#1b1b2b" opacity={0.6} /><path d="M65-57C74-55 78-46 72-41C66-37 59-43 63-48C65.4-50.6 69-48.6 68-46M66-22C58-23 54-31 60-35M86-43C84-36 78-33 74-34" fill="none" stroke={side < 0 ? '#e6e9f6' : '#a7abc4'} strokeWidth={1.3} strokeLinecap="round" />
      </g>
    ))}
    <path d="M-85-44C-88-55-75-64-66-56M-63-58C-57-64-47-61-44-53" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />

    {/* Gato: massa escura, o alto frio da lua e o rosto aceso por baixo pelo fogo. */}
    <path d={HEAD} fill="#04030a" opacity={0.5} transform="translate(3 3)" />
    <path d={HEAD} fill="url(#medal-kasha-fur)" />
    <path d="M40-79C33-72 26-62 23-52C30-50 36-46 40-41C43-52 43-66 40-79ZM-40-79C-33-72-26-62-23-52C-30-50-36-46-40-41C-43-52-43-66-40-79Z" fill="url(#medal-kasha-ear)" />
    <path d="M40-79C36-66 34-56 33-46L40-41C43-52 43-66 40-79ZM-40-79C-34-70-29-60-28-50L-23-52C-26-62-33-72-40-79Z" fill="#090408" opacity={0.6} />
    <path d="M23-52L28-58L28-51L34-54L33-47L39-46L40-40C35-46 29-50 23-52ZM-23-52L-28-58L-28-51L-34-54L-33-47L-39-46L-40-40C-35-46-29-50-23-52Z" fill="#4c4860" />
    <path d="M-42-83C-33-76-25-67-19-54C-14-57-8-59 0-59" fill="none" stroke="#c3c6de" strokeWidth={1.4} strokeLinecap="round" /><path d="M-44-82C-47-68-47-56-43-44C-48-37-50-30-50-25L-60-18" fill="none" stroke="#a8abc8" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
    <path d="M42-82C34-75 26-67 20-54" fill="none" stroke="#a8abc8" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
    <path d="M-5-58L0-43L5-58L3-47L0-37L-3-47ZM-13-56L-8-45L-6-39L-13-47ZM13-56L8-45L6-39L13-47Z" fill="#06040a" opacity={0.85} />
    <path d="M-10-28C-7-36 7-36 10-28C9-18 14-14 20-10H-20C-14-14-9-18-10-28Z" fill="#3b3648" /><path d="M-6-34C-3-24-6-16-12-10H2C2-20 0-28 0-36Z" fill="#8d86a3" opacity={0.6} />
    <path d="M-50-3L-58-5L-51-12C-38-6-30-4-22-12L-16-6V8H-48ZM50-3L58-5L51-12C38-6 30-4 22-12L16-6V8H48Z" fill="#d9481b" opacity={0.55} />
    <path d="M-6-19Q0-22.6 6-19Q4-14 0-12Q-4-14-6-19Z" fill="#c9452c" /><path d="M-4-18.8Q-1-20.6 2-19.8" fill="none" stroke="#ffb8a0" strokeWidth={1.1} strokeLinecap="round" />
    {[-1, 1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <circle cx={22} cy={-33} r={20} fill="url(#medal-kasha-glow)" opacity={0.8} />
        <path d="M7-26C12-39 24-46 41-46C40-33 30-23 17-22C12-22 8-23 7-26Z" fill="#050208" />
        <path d="M10-27C15-36 24-41 37-42.6C35-32 27-25.4 17.6-25C14-25 11.4-25.6 10-27Z" fill="url(#medal-kasha-eye)" />
        <path d="M23.4-39C26-34 25-29 21.6-26C19.4-30 20.4-35 23.4-39Z" fill="#1a0504" />
        <path d="M5-27C11-40 24-47 43-48C28-44 16-38 9-26Z" fill="#23202f" /><path d="M7-29C13-40 25-46 41-47.4" fill="none" stroke="#8f8aa8" strokeWidth={0.9} opacity={0.7} />
      </g>
    ))}
    <circle cx={-26} cy={-36} r={1.4} fill="#fff" /><circle cx={19} cy={-34} r={1.4} fill="#fff" />

    {/* Labaredas que sobem dos dois lados, do vermelho ao amarelo. */}
    <path d={FLAME} fill="url(#medal-kasha-outer)" stroke="#6b0f0b" strokeWidth={0.7} />
    <path d={FLAME} fill="url(#medal-kasha-inner)" transform="translate(0 6) scale(0.85)" />
    <path d="M-53 30C-57 22-53 14-56 4C-50 9-47 14-47 22ZM-58-16C-53-10-50-2-50 6C-54 0-58-6-58-16ZM54 26C58 18 54 10 60 2C62 12 60 20 54 26ZM54-24C57-14 52-6 53 4C49-4 50-14 54-24Z" fill="#fff9cf" opacity={0.85} />

    {/* Roda: miolo em brasa, doze raios, a cinta interna e as seis cambotas com ferragem de latão. */}
    <g transform="translate(0 24)">
      <circle r={36} fill="url(#medal-kasha-core)" />
      <path d="M-14 28C-18 20-10 14-14 4C-6 8-6 14-4 18C0 12-2 6 2-4C8 6 6 12 8 16C12 14 12 8 16 4C20 14 14 22 16 28Z" fill="#fffbd6" opacity={0.65} />
      {SPOKES.map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path d="M-2.2-7L-1.7-31H1.7L2.2-7Z" fill="#1c0907" transform="translate(1 1)" opacity={0.6} /><path d="M-2.2-7L-1.7-31H1.7L2.2-7Z" fill="url(#medal-kasha-wood)" />
          <path d={deg < 180 ? 'M-1.5-8L-1.1-30' : 'M1.5-8L1.1-30'} stroke="#ffc58a" strokeWidth={0.7} opacity={0.8} />
        </g>
      ))}
      <circle r={22} fill="none" stroke="#1c0907" strokeWidth={3} /><circle r={22} fill="none" stroke="#8a4f2e" strokeWidth={1.5} />
      <circle cx={1.4} cy={1.8} r={34.2} fill="none" stroke="#120405" strokeWidth={8.4} opacity={0.6} />
      <circle r={34.2} fill="none" stroke="url(#medal-kasha-wood)" strokeWidth={8.2} />
      <circle r={38.1} fill="none" stroke="#1a0807" strokeWidth={0.9} /><circle r={30.2} fill="none" stroke="#ffb45a" strokeWidth={0.9} opacity={0.9} />
      <path d="M-34.4-14.4A37.3 37.3 0 0 1 6-36.8" fill="none" stroke="#ffe0b8" strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
      {SPOKES.filter((deg) => deg % 60 === 0).map((deg) => (
        <g key={deg} transform={`rotate(${deg + 15})`}>
          <path d="M-4.6-38.6H4.6L3.8-29.8H-3.8Z" fill="#1a0705" /><path d="M-4-38.2H4L3.2-30.2H-3.2Z" fill="url(#medal-kasha-gold)" /><path d="M0-38V-30.4" stroke="#6d3f0e" strokeWidth={0.8} /><circle cx={-2} cy={-34.2} r={0.7} fill="#5a320a" /><circle cx={2} cy={-34.2} r={0.7} fill="#5a320a" />
        </g>
      ))}
      <circle cx={1.2} cy={1.6} r={10.4} fill="#120405" opacity={0.6} /><circle r={10} fill="url(#medal-kasha-wood)" stroke="#1a0807" strokeWidth={0.8} />
      <circle r={7} fill="url(#medal-kasha-gold)" /><circle r={4.4} fill="#2b100a" /><circle cx={-0.7} cy={-0.8} r={2.9} fill="#8a4f2e" /><path d="M-8.4-3.4A9 9 0 0 1 2-8.8" fill="none" stroke="#ffe0b8" strokeWidth={1.2} strokeLinecap="round" />
    </g>

    {/* Patas agarradas à cambota. */}
    {[-1, 1].map((side) => (
      <g key={side} transform={`translate(${side * 25} -4) scale(${side} 1) rotate(38)`}>
        <path d="M-11 1C-13-8-7-15 1-15C9-15 13-8 11 1C7 6-7 6-11 1Z" fill="#050308" opacity={0.6} transform="translate(1 2.4)" />
        <path d="M-11 1C-13-8-7-15 1-15C9-15 13-8 11 1C7 5-7 5-11 1Z" fill="url(#medal-kasha-fur)" stroke="#07040a" strokeWidth={0.7} />
        <path d="M-7.6 3V-3M-2.4 4.4V-3M2.8 4.4V-3M7.8 3V-3" stroke="#050308" strokeWidth={1.1} strokeLinecap="round" /><path d="M-9-7C-6-12-2-13 3-13" fill="none" stroke={side < 0 ? '#8f8aa8' : '#c3c6de'} strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />
        {[-9.6, -5, 0.2, 5.4, 9.6].map((x) => <path key={x} d={`M${x - 1.5} 2.6Q${x} 1.4 ${x + 1.5} 2.6Q${x + 1} 8 ${x - 1} 10.6Q${x - 1.4} 7 ${x - 1.5} 2.6Z`} fill="#fff1cf" stroke="#4a2a14" strokeWidth={0.4} />)}
      </g>
    ))}

    {/* Línguas que passam na frente da roda. */}
    <path d="M-44 44C-40 50-34 52-30 48C-32 42-28 38-27 32C-22 38-22 43-18 47C-13 46-14 42-12 38C-8 43-9 48-5 51C0 48-1 40 4 33C9 40 8 46 13 49C21 47 21 40 28 34C29 40 30 46 36 46C40 46 42 42 45 38C44 56 24 66 0 66C-22 66-42 60-44 44Z" fill="url(#medal-kasha-outer)" />
    <path d="M-38 54C-32 56-26 54-24 48C-21 53-18 55-14 54C-11 52-13 49-11 46C-8 51-8 55-4 57C2 55 1 48 4 43C8 48 8 54 13 55C20 55 25 51 27 46C29 51 32 52 36 50C28 62 14 66 0 66C-16 66-30 62-38 54Z" fill="url(#medal-kasha-inner)" />
  </>
)
