/** Listra de tigre em cunha, atravessada na perna: entra pela borda e morre no meio. */
const Stripes = ({ d }: { d: string }) => <path d={d} fill="#1a0f14" opacity={0.92} />

/** Pata de felino vista de frente: quatro dedos, com as garras. */
const Paw = ({ x, y, size = 1, dark = false }: { x: number; y: number; size?: number; dark?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-10 3Q-11.6-5-5-7.6Q1-9.6 7-6.6Q12-3 10.4 3Q6 5.4 0 5Q-7 5.4-10 3Z" fill={dark ? '#9a4f1c' : '#eb9a3c'} stroke="#2a120c" strokeWidth={0.8} />
    <path d="M-8-1.6Q-7-6-2-7.2Q3-8 6-6" fill="none" stroke={dark ? '#d98a48' : '#ffe0a0'} strokeWidth={1.5} strokeLinecap="round" opacity={0.85} />
    <path d="M-5.4 4.4Q-6.4 1-5-1.4M0 4.8Q-0.6 1 0-1.6M5.4 4.4Q5.8 1 4.8-1.4" fill="none" stroke="#3a1810" strokeWidth={1.1} strokeLinecap="round" />
    {[-7.8, -2.8, 2.8, 7.6].map((claw) => <path key={claw} d={`M${claw - 1.3} 3.4L${claw - 0.6} 7.6L${claw + 1.3} 3.8Z`} fill="#fbf3dc" stroke="#4a3a2a" strokeWidth={0.35} />)}
  </g>
)

/** Camada da nuvem negra: gomos entre os pontos dados, com a beirada acesa só do lado da lua, e as volutas por dentro. */
const Cloud = ({ tops, curls, tone }: { tops: [number, number][]; curls: string; tone: string }) => {
  const d = `M${tops[0].join(' ')}${tops.slice(1).map(([x, y], i) => {
    const radius = (Math.hypot(x - tops[i][0], y - tops[i][1]) * 0.56).toFixed(1)
    return `A${radius} ${radius} 0 0 1 ${x} ${y}`
  }).join('')}V84H-80Z`
  return (
    <g>
      <path d={d} fill="#04030a" opacity={0.6} transform="translate(-1-2)" /><path d={d} fill="#b9b4ec" /><path d={d} fill="#5b5694" transform="translate(1 1.5)" /><path d={d} fill={`url(#medal-nue-cloud-${tone})`} transform="translate(2.2 3.6)" />
      <path d={curls} fill="none" stroke="#07050f" strokeWidth={2} strokeLinecap="round" opacity={0.6} transform="translate(0.8 1)" /><path d={curls} fill="none" stroke="#8d87c8" strokeWidth={1.3} strokeLinecap="round" />
    </g>
  )
}

/** Mechas da juba em volta da cara, compridas e caídas para baixo. */
const MANE = Array.from({ length: 19 }, (_, i) => {
  const [from, tip, to] = [[i, 15], [i + 0.62, 21.5 + (i % 3) * 2.2], [i + 1, 15]].map(([turn, radius]) => {
    const rad = (turn * 2 * Math.PI) / 19
    return [-30 + radius * 0.98 * Math.sin(rad), -17 - radius * Math.cos(rad) + (radius > 15 ? 1.6 : 0)]
  })
  return `${i ? '' : `M${from.map((n) => n.toFixed(1)).join(' ')}`}Q${((from[0] + tip[0]) / 2 - (from[1] - tip[1]) * 0.18).toFixed(1)} ${((from[1] + tip[1]) / 2 + (from[0] - tip[0]) * 0.18).toFixed(1)} ${tip.map((n) => n.toFixed(1)).join(' ')}Q${((to[0] + tip[0]) / 2).toFixed(1)} ${((to[1] + tip[1]) / 2).toFixed(1)} ${to.map((n) => n.toFixed(1)).join(' ')}`
}).join('') + 'Z'

/** Tufos do flanco, deitados para trás: x, y, tamanho e tom. */
const TUFTS: [number, number, number, string][] = [
  [-8, -25, 1.2, '#f0cf9c'], [3, -26, 1.2, '#f0cf9c'], [14, -23, 1.15, '#e2b684'], [24, -18, 1, '#d3a06c'],
  [-13, -18, 1.2, '#dcb07a'], [-2, -19, 1.25, '#e2b684'], [9, -17, 1.2, '#c79460'], [20, -12, 1, '#b17c4c'],
  [-9, -11, 1.1, '#a8754a'], [2, -11, 1.15, '#a8754a'], [13, -8, 1.05, '#8a5a38'], [-2, -3, 1.05, '#7a4c32'], [8, -1, 1.05, '#6a4030'], [2, 6, 1, '#573328'], [12, 7, 0.9, '#4a2a24'],
]

/** Flecha de Yorimasa: haste de bambu, ponta de ferro e penas de águia. */
const Arrow = () => (
  <g transform="translate(-2 51.4) rotate(9)">
    <path d="M-80 0H84" stroke="#1a0f0a" strokeWidth={3.4} /><path d="M-80-0.4H84" stroke="#d8a75c" strokeWidth={2} /><path d="M-80-1H84" stroke="#fff0c0" strokeWidth={0.6} />
    <path d="M-93 0L-78-5.4L-81 0L-78 5.4Z" fill="#6d7488" stroke="#12121c" strokeWidth={0.7} /><path d="M-93 0L-78-5.4L-81 0Z" fill="#eef2fb" /><path d="M-79-1.6H-74V1.6H-79Z" fill="#a8261c" />
    <path d="M58-0.8L64-8H88L82-0.8Z" fill="#f4eee0" stroke="#241a18" strokeWidth={0.6} /><path d="M58 0.8L64 8H88L82 0.8Z" fill="#b9ad9c" stroke="#241a18" strokeWidth={0.6} />
    <path d="M66-7.6H71.6L66-0.9H60.6ZM77-7.6H82.6L77-0.9H71.6Z" fill="#4a3026" /><path d="M66 7.6H71.6L66 0.9H60.6ZM77 7.6H82.6L77 0.9H71.6Z" fill="#2c1b18" /><path d="M54-1.6H58V1.6H54Z" fill="#a8261c" />
  </g>
)

/** Quimera de cara de macaco, corpo de tanuki, patas de tigre e cauda de serpente, na nuvem negra que a flecha atravessa. */
export const NueEmblem = () => (
  <>
    <defs>
      {[['back', '#4a4582', '#1b1836'], ['mid', '#3b3670', '#120f26'], ['front', '#2f2a5a', '#080612']].map(([tone, top, foot]) => (
        <linearGradient key={tone} id={`medal-nue-cloud-${tone}`} x1={0} y1={0} x2={0} y2={1}><stop offset={0} stopColor={top} /><stop offset={0.7} stopColor={foot} /></linearGradient>
      ))}
      <linearGradient id="medal-nue-fur" gradientUnits="userSpaceOnUse" x1={-8} y1={-30} x2={26} y2={24}>
        <stop offset={0} stopColor="#c79a68" /><stop offset={0.35} stopColor="#80563a" /><stop offset={0.75} stopColor="#432a24" /><stop offset={1} stopColor="#1e1218" />
      </linearGradient>
      <linearGradient id="medal-nue-tiger" x1={0} y1={0} x2={1} y2={0.4}>
        <stop offset={0} stopColor="#ffcf73" /><stop offset={0.45} stopColor="#e88a2c" /><stop offset={1} stopColor="#7d350f" />
      </linearGradient>
      <linearGradient id="medal-nue-snake" gradientUnits="userSpaceOnUse" x1={20} y1={-60} x2={62} y2={0}>
        <stop offset={0} stopColor="#d6f08a" /><stop offset={0.45} stopColor="#6fa23c" /><stop offset={1} stopColor="#20401f" />
      </linearGradient>
      <radialGradient id="medal-nue-face" cx={0.36} cy={0.3} r={0.8}>
        <stop offset={0} stopColor="#ffb09a" /><stop offset={0.5} stopColor="#dd5a4a" /><stop offset={1} stopColor="#7d1f24" />
      </radialGradient>
    </defs>
    <circle cx={6} cy={-18} r={50} fill="#e6e4ff" opacity={0.12} /><circle cx={6} cy={-18} r={42} fill="#f0ecff" opacity={0.62} /><circle cx={6} cy={-18} r={42} fill="none" stroke="#fff" strokeWidth={0.8} opacity={0.7} />
    <Cloud tone="back" tops={[[-80, 30], [-68, 8], [-50, 12], [-40, 28], [-20, 34], [2, 38], [24, 36], [42, 26], [50, 8], [66, -2], [80, 10]]} curls="M-66 22C-70 14-60 10-57 17C-56 23-63 24-63 19M64 14C58 8 66 2 70 8C72 14 65 16 65 11" />
    <Cloud tone="mid" tops={[[-80, 48], [-62, 34], [-42, 40], [-24, 47], [-6, 42], [12, 46], [28, 41], [44, 44], [54, 30], [80, 36]]} curls="M-56 48C-61 41-51 37-48 44C-47 50-54 51-54 46M60 48C54 41 63 36 67 42C69 48 62 50 61 45" />

    {/* Cauda: a serpente nasce da anca, sobe e volta a cabeça para a frente. */}
    <path d="M36 4C54 4 66-12 61-30C57-45 42-52 28-49L27-42C38-43 48-38 51-28C54-15 46-7 34-8Z" fill="#090512" opacity={0.4} transform="translate(2.4 3.4)" />
    <path d="M36 4C54 4 66-12 61-30C57-45 42-52 27-50L27-42C38-43 48-38 51-28C54-15 46-7 34-8Z" fill="url(#medal-nue-snake)" stroke="#12240f" strokeWidth={0.9} />
    <path d="M36 1.4C50 1 60-12 57-29C53-41 41-46 28-44.4L27-42C38-43 48-38 51-28C54-15 46-7 34-8Z" fill="#e9e7b0" opacity={0.75} />
    <path d="M44-2L49 1.6M50-7L56-3.6M53-13L60.6-12M54-20L62-21M53-27L61-31M49-33.4L56-39M43.6-38L48-45.6M37-41L38.6-49" stroke="#1c3a18" strokeWidth={2.6} opacity={0.85} /><path d="M58-14C59-28 52-42 36-47" fill="none" stroke="#f6ffc8" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
    <path d="M13-45.4L6-44.4M6-44.4L1.6-47M6-44.4L2.4-41" stroke="#e0332a" strokeWidth={1.4} strokeLinecap="round" fill="none" />
    <path d="M30-51Q22-56 15-51Q10.6-48 12-44.6Q18-40 28-41Q32-46 30-51Z" fill="url(#medal-nue-snake)" stroke="#12240f" strokeWidth={0.9} /><path d="M12-44.6Q19-45.6 26-43.6" fill="none" stroke="#12240f" strokeWidth={0.9} /><path d="M17-50.6Q20-52.6 23-49.6Q20-47.4 17-50.6Z" fill="#ffd93a" stroke="#12240f" strokeWidth={0.7} /><path d="M20-51.4V-48.8" stroke="#101008" strokeWidth={0.9} />

    {/* Pernas do lado de lá. */}
    <path d="M8 8Q20 4 24 14Q22 24 21 33H10Q10 22 6 16Z" fill="#8a4218" stroke="#2a120c" strokeWidth={0.8} /><Stripes d="M8 13Q15 13 19 17Q13 17 8 16ZM22 21Q16 21 12 24Q17 24.6 21.6 24.6Z" /><Paw x={14} y={35} size={0.85} dark />
    <path d="M-26 0Q-14 2-18 12Q-28 18-40 20L-46 12Q-36 8-26 0Z" fill="#a85420" stroke="#2a120c" strokeWidth={0.8} /><Stripes d="M-22 4Q-22 10-18 13Q-25 12-24 4ZM-30 6Q-31 12-28 17Q-34 14-33 8Z" /><g transform="rotate(16-46 16)"><Paw x={-46} y={18} size={0.9} dark /></g>

    {/* Corpo de tanuki: dorso arqueado, pelo em tufos, ventre na sombra. */}
    <path d="M-28-6C-24-22-14-31-4-32Q2-37 10-38Q6-34.6 8-31Q14-35 21-34.6Q17-31 18-27.6Q25-30 31-28.6Q26.6-25.4 28-21.6Q35-23 40-20.6Q36-17.6 37-13.6Q43-13.6 47-10Q43.6-7.4 44-3C47 5 45 14 40 20L36 17L32 22L26 17L20 21L14 16L7 20L1 15L-6 19L-12 14L-20 16Q-30 8-28-6Z" fill="url(#medal-nue-fur)" stroke="#1a0d10" strokeWidth={1} strokeLinejoin="round" />
    <path d="M-20-16Q-14-27-3-29.4Q-4-25-10-20Q-16-14-20-8Z" fill="#f7dcae" opacity={0.75} />
    {TUFTS.map(([x, y, size, tone]) => <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${14 + x * 0.7}) scale(${size})`}><path d="M-4 0.6Q2-4 10-1.4Q6-0.4 5 1Q8 1 9.6 2.6Q2 5-4 0.6Z" fill="#160a0e" opacity={0.55} transform="translate(0.6 1.2)" /><path d="M-4 0.6Q2-4 10-1.4Q6-0.4 5 1Q8 1 9.6 2.6Q2 4.4-4 0.6Z" fill={tone} /></g>)}
    <path d="M-20 16L-12 14L-6 19L1 15L7 20L14 16L20 21L26 17L32 22L36 17L40 20Q42 10 38 6Q20 14-4 10Q-16 8-24 10Z" fill="#12080e" opacity={0.5} />

    {/* Anca e perna de trás, com o jarrete; ombro e perna da frente. */}
    <path d="M24-6Q42-8 45 6Q46 16 40 21L45 28Q45 33 43 37H31Q32 30 30 25Q20 18 19 8Q19-3 24-6Z" fill="url(#medal-nue-tiger)" stroke="#2a120c" strokeWidth={0.9} /><Stripes d="M44 1Q34 1 28 6Q36 5 45 6ZM46 11Q36 9 27 14Q37 14 45 16ZM20 3Q26 1 30-3Q27 4 20 7ZM41 21Q35 20 30 23Q36 24 42 24.6ZM45 29Q38 28 34 30.6Q39 32 45 32.4Z" /><Paw x={36} y={39} />
    <path d="M23-3Q32-7 38-2" fill="none" stroke="#fff0c0" strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
    <path d="M-22-4Q-8-8-2 4Q0 14-5 22L-5 37H-18L-19 22Q-26 10-22-4Z" fill="url(#medal-nue-tiger)" stroke="#2a120c" strokeWidth={0.9} /><Stripes d="M-1 4Q-9 2-15 6Q-8 7-0.6 9ZM-24 6Q-17 8-13 13Q-19 12-23.4 11ZM-2 15Q-9 13-14 17Q-8 18-3.6 19.6ZM-19.4 21Q-14 21-10 24Q-15 25-19 24.4ZM-5 26Q-10 25-13 28Q-9 29.6-5 29.6ZM-18.6 30Q-14 30-11 33Q-15 33.6-18.4 33Z" /><Paw x={-12} y={39} size={1.06} />

    {/* Cabeça de macaco: juba clara, cara vermelha, sobrancelha pesada e as presas. */}
    <path d={MANE} fill="#090512" opacity={0.5} transform="translate(2.6 3.6)" /><path d={MANE} fill="#d9cbb0" stroke="#2c2018" strokeWidth={0.8} strokeLinejoin="round" />
    <path d={MANE} fill="#fffaea" transform="translate(-31-19) scale(0.8) translate(30 17)" opacity={0.75} /><path d="M-14-32Q-6-22-9-9Q-15 2-29 5Q-20-1-17-9Q-12-18-17-28Z" fill="#5f4e48" opacity={0.6} />
    <path d="M-30-31Q-22-35-17-28Q-13-20-17-11Q-18 0-29 1Q-40 1-42-10Q-46-20-42-27Q-37-35-30-31Z" fill="url(#medal-nue-face)" stroke="#4a1016" strokeWidth={0.9} />
    <path d="M-42-22Q-36-29-30-22Q-24-29-17-22L-18-18Q-24-23-30-17Q-36-23-42-18Z" fill="#8d2429" /><path d="M-41.6-23Q-36-29-30.6-23.4" fill="none" stroke="#ffc9b4" strokeWidth={1.4} strokeLinecap="round" /><path d="M-29-23.4Q-24-28-18-23" fill="none" stroke="#ff9c86" strokeWidth={1} strokeLinecap="round" />
    <path d="M-40-17Q-35.6-22-32-15.6Q-36-13-40-17ZM-28-15.6Q-24.4-22-19.6-17Q-24-13-28-15.6Z" fill="#ffe14a" stroke="#1c080a" strokeWidth={1.2} /><circle cx={-35.4} cy={-16.8} r={1.4} fill="#140608" /><circle cx={-24.6} cy={-16.8} r={1.4} fill="#140608" /><circle cx={-36} cy={-17.4} r={0.5} fill="#fff" /><circle cx={-25.2} cy={-17.4} r={0.5} fill="#fff" />
    <path d="M-32-15L-33.6-9.6Q-30-7.6-26.4-9.6L-28-15" fill="#f0806c" opacity={0.8} /><path d="M-32.6-9.6L-31-8.6M-27.4-9.6L-29-8.6" stroke="#3a0a10" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M-38-6.6Q-30-9-21-6.6Q-20-1.4-25-0.6Q-30 0.8-35-0.8Q-39-2-38-6.6Z" fill="#2a070c" stroke="#ff9c86" strokeWidth={0.7} /><path d="M-37-6.4L-35.6-1.6L-34-6.8ZM-22.2-6.4L-23.6-1.6L-25.4-6.8Z" fill="#fff8e4" /><path d="M-33-7V-5M-30-7.4V-5.2M-27-7V-5" stroke="#fff8e4" strokeWidth={2} /><path d="M-33-1Q-30-3.4-27-1Z" fill="#d8505a" />
    <path d="M-41-12Q-39-9-40-5M-19-12Q-20.6-9-19.6-5" fill="none" stroke="#6d161c" strokeWidth={0.9} opacity={0.7} />

    <Arrow />
    <Cloud tone="front" tops={[[-80, 66], [-60, 58], [-44, 58], [-25, 51], [-9, 54], [8, 51], [23, 56], [42, 55], [52, 66], [80, 62]]} curls="M-36 68C-41 61-31 57-28 63C-27 69-34 70-34 65M28 69C23 63 32 59 35 65C36 70 30 71 29 67M-2 64C-5 59 2 57 4 61C5 65 0 66 0 63" />
  </>
)

/** A ponta e as penas da flecha passam por cima do aro. */
export const NueOver = () => (
  <>
    <clipPath id="medal-nue-rim"><path clipRule="evenodd" d="M-110-110H110V110H-110ZM-69.5 0a69.5 69.5 0 1 0 139 0a69.5 69.5 0 1 0-139 0Z" /></clipPath>
    <g clipPath="url(#medal-nue-rim)"><Arrow /></g>
  </>
)
