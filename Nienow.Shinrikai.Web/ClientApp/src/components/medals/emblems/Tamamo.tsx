/** As nove caudas, das de fora para a do meio, que fica por cima. */
const TAILS = [84, -84, 63, -63, 42, -42, 21, -21, 0]

const lit = (deg: number) => Math.cos(((deg + 45) * Math.PI) / 180)

/** Contorno macio: raiz fina, barriga cheia e a ponta que se enrola para fora, com dois tufos no começo do branco. */
const PLUME = 'M-2.6 0C-4-12-12.6-20-13.6-35C-14.4-46-12.4-54-9.4-60C-10.6-62-11.4-64.4-11-67C-8.6-65-6.6-65-5-66.4C-1-75 7-82 16-82.4C20.6-82.4 23.6-80 23.4-77C18.6-77 15.8-74 16-69C16.4-66 17.4-64 19.6-62.6C18.4-60.4 17-59.6 15.6-59.6C17-52 16.6-46 15-39.6C12-27 4.6-13 2.6 0Z'
/** Parte branca: a beirada desce em mechas curvas sobre o ouro. */
const TIP = 'M-10.6-57.4C-10.4-53-9.4-50.4-7.4-48C-7.4-52-6.6-54.4-5-56C-3.8-51-2-47.6 1-44.6C0.6-50 1.4-53 3.2-55.4C4.6-51 6.6-48.4 9.2-46.6C8.8-51 9.4-53.6 10.8-55.6C11.8-53 13.4-51.4 15.8-50.4C16.5-53.6 16.2-57 15.6-59.6C17-59.6 18.4-60.4 19.6-62.6C17.4-64 16.4-66 16-69C15.8-74 18.6-77 23.4-77C23.6-80 20.6-82.4 16-82.4C7-82-1-75-5-66.4C-6.6-65-8.6-65-11-67C-11.4-64.4-10.6-62-9.4-60Z'

/** Cauda em pluma, de pé a partir da raiz e com a ponta branca virada para fora: ouro, plano aceso, plano de sombra e poucas mechas em curva. */
const Tail = ({ deg }: { deg: number }) => {
  const side = deg < 0 ? -1 : 1
  const left = lit(deg - side * 90) > 0
  const [near, far] = left ? ['#ffefae', '#8a3d0a'] : ['#8a3d0a', '#ffefae']
  return (
    <g transform={`rotate(${deg}) scale(${side} 1)`}>
      <path d={PLUME} fill="#1a041c" opacity={0.5} transform={`rotate(${-Math.abs(deg)}) translate(${side * 2.4} 3.6) rotate(${Math.abs(deg)})`} />
      <path d={PLUME} fill="url(#medal-tamamo-gold)" stroke="#6a3008" strokeWidth={0.7} /><path d={PLUME} fill={lit(deg) > 0 ? '#fff0b0' : '#7a2c06'} opacity={Math.abs(lit(deg)) * 0.24} />
      <path d="M-2-3C-3.6-13-11.6-22-12.6-36C-13.2-46-11.6-53-8.8-58C-9.4-46-8.6-37-6-27C-4-18-1.6-10-2-3Z" fill={near} opacity={left ? 0.8 : 0.42} />
      <path d="M2-3C4-14 11.4-27 14-40C15.4-46 15.6-52 14.8-58C11-50 11-41 8.6-31C6-20 2.6-12 2-3Z" fill={far} opacity={left ? 0.42 : 0.72} />
      <path d="M-0.6-9C-4.6-21-5.4-33-3-47C-2.6-34-2-22-0.6-9ZM2.6-14C6.6-25 8.4-35 7-47C4.6-36 3.4-25 2.6-14Z" fill="#8a3d0a" opacity={0.42} /><path d="M0.6-12C-1.6-24-1.4-36 1.6-49C2.6-37 2.4-24 0.6-12Z" fill="#fff6cc" opacity={0.7} />
      <g clipPath="url(#medal-tamamo-plume)"><path d={TIP} fill="#f4c878" opacity={0.75} transform="translate(-0.4 3)" /></g><path d={TIP} fill="url(#medal-tamamo-tip)" stroke="#8f6f96" strokeWidth={0.45} />
      <path d={left ? 'M23.4-77C16-79.6 9.6-74.6 9.2-66.6C9-60 11-56 10.8-55.6C11.8-53 13.4-51.4 15.8-50.4C16.5-53.6 16.2-57 15.6-59.6C17-59.6 18.4-60.4 19.6-62.6C17.4-64 16.4-66 16-69C15.8-74 18.6-77 23.4-77Z' : 'M-10.6-57.4C-10.4-53-9.4-50.4-7.4-48C-7.4-52-6.6-54.4-5-56C-4-66 2-76 13-81.8C5-80.6-1.6-74-5-66.4C-6.6-65-8.6-65-11-67C-11.4-64.4-10.6-62-9.4-60Z'} fill="#7d5c9c" opacity={0.4} />
      <path d="M-1.4-57C-0.6-66 4.4-74 12.4-77.6C6.4-72 2.4-65-1.4-57ZM5-57C5.4-65 8.4-71 14-75C10.4-69 8-63 5-57Z" fill="#a384b4" opacity={0.42} />
    </g>
  )
}

/** Papel dobrado em zigue-zague (shide), com a dobra de trás na sombra. */
const Shide = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-1.6 0H4.4V6H8V12H11V18H4V12.4H0.6V6.6H-1.6Z" fill="#0c0512" opacity={0.5} transform="translate(1.2 1.6)" />
    <path d="M-3 0H3L4.6 6.4H-1.4Z" fill="#fffdf6" /><path d="M-1.4 6.4H4.6L3 8.2H-3Z" fill="#b9a9c9" /><path d="M-3 8.2H3L4.8 14H-1.2Z" fill="#fffdf6" /><path d="M-1.2 14H4.8L3.2 15.8H-2.8Z" fill="#b9a9c9" /><path d="M-2.8 15.8H3.2L4.6 21H-1.4Z" fill="#f4ecf6" />
  </g>
)

/** Lua de outono atrás do leque de caudas. */
export const TamamoEmblem = () => (
  <>
    <circle cx={6} cy={-22} r={49} fill="#ffe3a8" opacity={0.2} /><circle cx={6} cy={-22} r={40} fill="#ffe9b8" opacity={0.75} /><path d="M-16-48Q-8-56 2-54Q-4-48-10-44ZM18-54Q28-52 32-44Q24-46 18-54Z" fill="#c99a62" opacity={0.4} />
  </>
)

/** Nove caudas em leque, por cima do aro, sobre a Sesshō-seki que solta vapor. */
export const TamamoOver = () => (
  <>
    <defs>
      <linearGradient id="medal-tamamo-stone" x1={0} y1={0} x2={1} y2={0.9}>
        <stop offset={0} stopColor="#a79fc0" /><stop offset={0.35} stopColor="#5d5474" /><stop offset={1} stopColor="#171022" />
      </linearGradient>
      <linearGradient id="medal-tamamo-gold" gradientUnits="userSpaceOnUse" x1={0} y1={-2} x2={3} y2={-60}>
        <stop offset={0} stopColor="#8a3d0a" /><stop offset={0.4} stopColor="#df8f22" /><stop offset={0.8} stopColor="#f7bf48" /><stop offset={1} stopColor="#ffdf8a" />
      </linearGradient>
      <linearGradient id="medal-tamamo-tip" gradientUnits="userSpaceOnUse" x1={0} y1={-46} x2={10} y2={-80}>
        <stop offset={0} stopColor="#f3e2ee" /><stop offset={0.45} stopColor="#ffffff" /><stop offset={1} stopColor="#ffffff" />
      </linearGradient>
      <clipPath id="medal-tamamo-plume"><path d={PLUME} /></clipPath>
      <linearGradient id="medal-tamamo-vapour" x1={0} y1={1} x2={0} y2={0}>
        <stop offset={0} stopColor="#a347f0" /><stop offset={0.5} stopColor="#cf96ff" stopOpacity={0.9} /><stop offset={1} stopColor="#f3dcff" stopOpacity={0.15} />
      </linearGradient>
    </defs>
    <g transform="translate(0 30) scale(1.06)">{TAILS.map((deg) => <Tail key={deg} deg={deg} />)}</g>
    <g clipPath="url(#medal-tamamo-clip)">
      <path d="M-74 74V52C-68 42-58 46-57 52C-52 46-42 50-42 57C-36 58-32 64-34 74ZM74 74V50C68 40 57 45 56 52C51 47 42 51 42 58C36 60 32 66 34 74Z" fill="#3a0f5e" /><path d="M-74 58C-68 46-59 49-57 56C-51 50-44 54-43 61C-37 62-34 66-35 74H-74ZM74 57C67 45 58 49 56 56C51 51 44 55 43 62C38 63 34 68 35 74H74Z" fill="#9a55da" /><path d="M-70 53Q-62 47-57.4 54.6Q-51 49-44 58M68 51Q60 47 56.4 54.6Q51 50 45 58" fill="none" stroke="#ecd2ff" strokeWidth={1.4} strokeLinecap="round" />
      <g transform="translate(0-6)">
      {/* A pedra: planos quebrados, a fenda por onde sai o veneno e o musgo de enxofre. */}
      <path d="M-42 80L-39 50L-28 33L-13 21L4 15L19 20L32 33L40 50L44 80Z" fill="#12041a" opacity={0.55} transform="translate(2.4-1.6)" />
      <path d="M-42 74L-39 50L-28 33L-13 21L4 15L19 20L32 33L40 50L44 74Z" fill="url(#medal-tamamo-stone)" stroke="#120a1a" strokeWidth={1} />
      <path d="M-39 50L-28 33L-13 21L-16 36L-26 48Z" fill="#cfc8e2" opacity={0.6} /><path d="M-13 21L4 15L8 27L-4 34L-16 36Z" fill="#e4def2" opacity={0.55} /><path d="M4 15L19 20L22 34L8 27Z" fill="#8a80a6" opacity={0.6} />
      <path d="M19 20L32 33L40 50L30 50L22 34Z" fill="#1c1428" opacity={0.6} /><path d="M-26 48L-16 36L-4 34L-8 56L-22 74H-42L-39 50Z" fill="#4a4260" opacity={0.5} /><path d="M22 34L30 50L40 50L44 74H18L12 54Z" fill="#0d0716" opacity={0.5} />
      <path d="M-28 33L-13 21L4 15L19 20" fill="none" stroke="#f6f0ff" strokeWidth={1} opacity={0.8} />
      <path d="M4 15L1 24L6 31L0 40L5 48L-1 60" fill="none" stroke="#1a0826" strokeWidth={3} strokeLinejoin="round" /><path d="M4 16L1 24L6 31L0 40L5 48L-1 60" fill="none" stroke="#c77dff" strokeWidth={1.3} strokeLinejoin="round" /><path d="M6 31L12 36M0 40L-7 43" stroke="#a05ae0" strokeWidth={1} />

      {/* Shimenawa: palha torcida em volta da pedra, com os três shide. */}
      <Shide x={-23} y={47} /><Shide x={-1} y={50} /><Shide x={21} y={47} />
      <path d="M-37.4 39Q0 54 37.4 39L40.4 47Q0 64-40.4 47Z" fill="#6d4a1c" /><path d="M-37.4 39Q0 54 37.4 39L39 43.4Q0 59-39 43.4Z" fill="#e2bd6d" />
      {Array.from({ length: 15 }, (_, i) => {
        const x = -37 + i * 5.3
        const y = 47.4 - (x * x) / 172
        return <g key={i}><path d={`M${x - 2} ${y + 6.6}Q${x} ${y + 1.6} ${x + 3} ${y - 0.4}`} fill="none" stroke="#5a3a12" strokeWidth={1} /><path d={`M${x - 0.6} ${y + 5}Q${x + 1.2} ${y + 1.6} ${x + 3.8} ${y + 0.4}`} fill="none" stroke="#fff0b8" strokeWidth={0.8} opacity={0.85} /></g>
      })}

      </g>
      {/* Vapor que sai da fenda. */}
      <path d="M3 15C-10 12-20 4-16-7C-13-16-24-19-31-14C-26-24-10-25-8-13C-7-3-4 6 5 11Z" fill="url(#medal-tamamo-vapour)" opacity={0.85} /><path d="M3 13C14 9 21 0 16-10C12-19 20-28 29-26C23-22 21-16 24-8C27 4 16 13 4 16Z" fill="url(#medal-tamamo-vapour)" opacity={0.75} />
      <path d="M-5 9C-14 4-14-4-12-10C-11-16-17-20-22-19M9 9C19 4 21-3 19-9C17-16 20-22 24-24" fill="none" stroke="#fbeeff" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
    </g>
  </>
)
