/** Pernas do lado direito, da base à ponta: duas para a frente, a terceira curta e a quarta para trás. */
const LEGS: [number, number][][] = [
  [[4, -20], [15, -42], [24, -60], [27, -86]],
  [[7, -16], [31, -33], [49, -49], [71, -61]],
  [[8, -10], [25, -8], [36, 3], [43, 17]],
  [[6, -5], [24, 11], [39, 33], [47, 72]],
]
const WIDTHS = [5, 3.9, 2.6]

const between = ([x1, y1]: [number, number], [x2, y2]: [number, number], t: number) => `${(x1 + (x2 - x1) * t).toFixed(1)} ${(y1 + (y2 - y1) * t).toFixed(1)}`

/** Perna preta de anéis amarelos: cada segmento afina até a garra, com o fio de luz do lado de cima. */
const Leg = ({ points }: { points: [number, number][] }) => (
  <g strokeLinecap="round">
    {WIDTHS.map((width, i) => {
      const [a, b] = [points[i], points[i + 1]]
      return (
        <g key={i}>
          <path d={`M${between(a, b, 0)}L${between(a, b, 1)}`} stroke="#0b0a12" strokeWidth={width + 1} />
          <path d={`M${between(a, b, 0)}L${between(a, b, 1)}`} stroke="#2b2838" strokeWidth={width} />
          {[[0.3, 0.42], [0.74, 0.88]].map(([from, to]) => (
            <g key={from} strokeLinecap="butt">
              <path d={`M${between(a, b, from)}L${between(a, b, to)}`} stroke="#b97d0c" strokeWidth={width + 0.9} /><path d={`M${between(a, b, from)}L${between(a, b, to)}`} stroke="#ffd83a" strokeWidth={width * 0.62} transform="translate(-0.5-0.5)" />
            </g>
          ))}
          <path d={`M${between(a, b, 0.05)}L${between(a, b, 0.95)}`} stroke="#c9d2f0" strokeWidth={width * 0.2} opacity={0.75} transform={`translate(${-width * 0.2} ${-width * 0.24})`} />
          <circle cx={b[0]} cy={b[1]} r={width * 0.52} fill="#0b0a12" /><circle cx={b[0] - 0.5} cy={b[1] - 0.6} r={width * 0.2} fill="#aab4da" />
        </g>
      )
    })}
  </g>
)

const Legs = () => <>{[-1, 1].flatMap((side) => LEGS.map((leg, i) => <Leg key={side * (i + 1)} points={leg.map(([x, y]) => [x * side, y])} />))}</>

const LEGS_SHADOW = [-1, 1].flatMap((side) => LEGS.map((leg) => `M${leg.map(([x, y]) => `${x * side} ${y}`).join('L')}`)).join('')

const SPOKES = 24
const RINGS = [15, 21, 27, 33, 39, 45, 51, 57, 63, 69, 75]

const knot = (radius: number, i: number) => {
  const rad = (i * 2 * Math.PI) / SPOKES
  return `${(radius * Math.sin(rad)).toFixed(1)} ${(-4 - radius * Math.cos(rad)).toFixed(1)}`
}

/** Fios da espiral, um pouco puxados para o centro entre um raio e outro. */
const SPIRAL = RINGS.map((radius) => `M${knot(radius, 0)}${Array.from({ length: SPOKES }, (_, i) => `Q${knot(radius * 0.95, i + 0.5)} ${knot(radius, i + 1)}`).join('')}`).join('')
const RADII = Array.from({ length: SPOKES }, (_, i) => `M0-4L${knot(78, i)}`).join('')

/** Aranha-jorō no meio da teia dourada, diante da cachoeira de Jōren. */
export const JorogumoEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-jorogumo-fall" x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor="#7fd2d4" /><stop offset={0.3} stopColor="#f4fffd" /><stop offset={0.62} stopColor="#b5ebe8" /><stop offset={1} stopColor="#4fa9ae" />
      </linearGradient>
      <linearGradient id="medal-jorogumo-rock" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#2a5a5e" /><stop offset={1} stopColor="#081c22" />
      </linearGradient>
      <radialGradient id="medal-jorogumo-belly" cx={0.34} cy={0.26} r={0.85}>
        <stop offset={0} stopColor="#fff79a" /><stop offset={0.35} stopColor="#ffd92e" /><stop offset={0.75} stopColor="#d18c08" /><stop offset={1} stopColor="#6d3c04" />
      </radialGradient>
      <radialGradient id="medal-jorogumo-head" cx={0.34} cy={0.28} r={0.85}>
        <stop offset={0} stopColor="#f4f6ff" /><stop offset={0.45} stopColor="#9aa0b8" /><stop offset={1} stopColor="#2a2838" />
      </radialGradient>
      <clipPath id="medal-jorogumo-body"><path d="M0-4C8-5 13 2 14.4 14C15.8 28 10 42 0 45C-10 42-15.8 28-14.4 14C-13 2-8-5 0-4Z" /></clipPath>
    </defs>

    {/* Paredão de basalto em colunas e a queda no meio. */}
    <path d="M-72-72H72V72H-72Z" fill="url(#medal-jorogumo-rock)" opacity={0.85} />
    {[[-70, -30], [-58, -44], [-46, -36], [-34, -52], [24, -50], [36, -34], [48, -46], [60, -28]].map(([x, y]) => (
      <g key={x}>
        <path d={`M${x} ${y}L${x + 5} ${y - 4}L${x + 12} ${y}V74H${x}Z`} fill="#123a40" /><path d={`M${x} ${y}L${x + 5} ${y + 3}V74H${x}Z`} fill="#4b8f8e" opacity={0.6} /><path d={`M${x} ${y}L${x + 5} ${y - 4}L${x + 12} ${y}L${x + 5} ${y + 3}Z`} fill="#7fc0b4" opacity={0.7} />
        <path d={`M${x} ${y + 26}L${x + 5} ${y + 29}L${x + 12} ${y + 26}M${x} ${y + 58}L${x + 5} ${y + 61}L${x + 12} ${y + 58}`} fill="none" stroke="#041418" strokeWidth={0.9} opacity={0.7} />
      </g>
    ))}
    <path d="M-24-74H24C24-40 28-6 32 60H-32C-28-6-24-40-24-74Z" fill="#021014" opacity={0.4} transform="translate(3 0)" /><path d="M-24-74H24C24-40 28-6 32 60H-32C-28-6-24-40-24-74Z" fill="url(#medal-jorogumo-fall)" />
    <path d="M-15-74C-15-30-20 10-21 56M-8-74C-9-30-10 20-11 56M-1-74C-2-30 0 20-1 56M7-74C6-30 9 10 10 56M14-74C14-30 18 10 20 56" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.5} /><path d="M-11-74C-12-30-15 10-16 56M3-74C3-30 5 20 5 56M17-74C17-30 22 10 24 56" fill="none" stroke="#2f868e" strokeWidth={1.7} opacity={0.6} />
    <path d="M-72 60Q-50 48-34 56Q-20 46-6 54Q8 46 22 54Q38 46 50 56Q62 50 72 60V74H-72Z" fill="#d6f4f0" opacity={0.75} /><path d="M-72 66Q-40 56-10 63T72 64V74H-72Z" fill="#2b8088" opacity={0.8} />

    <g fill="none" strokeLinejoin="round">
      <path d={RADII + SPIRAL} stroke="#0a2a26" strokeWidth={1.2} opacity={0.5} transform="translate(0.6 1)" />
      <path d={RADII} stroke="#e0a021" strokeWidth={0.9} /><path d={SPIRAL} stroke="#f7c545" strokeWidth={0.75} />
    </g>
    {Array.from({ length: SPOKES }, (_, i) => <circle key={i} r={i % 3 ? 0.9 : 1.4} fill="#fffbe0" transform={`translate(${knot(RINGS[(i * 5 + 3) % 11], i)})`} />)}

    <g transform="translate(3 5)" fill="none" stroke="#02100f" opacity={0.45}><path d={LEGS_SHADOW} strokeWidth={4.6} strokeLinejoin="round" /><path d="M0 0V38" strokeWidth={28} strokeLinecap="round" /></g>
    <Legs />

    {/* Abdome: amarelo, as faixas azul-esverdeadas e a mancha vermelha junto às fiandeiras. */}
    <g clipPath="url(#medal-jorogumo-body)">
      <path d="M-18-6H18V48H-18Z" fill="url(#medal-jorogumo-belly)" />
      <path d="M-18 30Q-10 26-8 34Q-5 42 0 40Q5 42 8 34Q10 26 18 30V50H-18Z" fill="#d3261c" /><path d="M-18 30Q-10 26-8 34Q-5 42 0 40" fill="none" stroke="#ff8a62" strokeWidth={1.2} />
      {[[-1, 3], [6.4, 4.4], [14.6, 4.6], [22.8, 4], [30, 2.6]].map(([y, h]) => (
        <g key={y}>
          <path d={`M-17 ${y - 2}Q0 ${y + 4.6} 17 ${y - 2}V${y + h - 2}Q0 ${y + h + 4.6}-17 ${y + h - 2}Z`} fill="#24626b" stroke="#0f2f38" strokeWidth={0.5} /><path d={`M-15 ${y - 0.6}Q-6 ${y + 3.6} 3 ${y + 3.4}`} fill="none" stroke="#8fe0d8" strokeWidth={1.1} opacity={0.85} />
        </g>
      ))}
      <path d="M4-6C10 8 9 30 0 46H18V-6Z" fill="#3a1c02" opacity={0.36} /><path d="M10-6C13 8 13 30 4 46H18V-6Z" fill="#2a1002" opacity={0.36} />
      <path d="M-9 2Q-12.4 12-11 26" fill="none" stroke="#fffde0" strokeWidth={2.6} strokeLinecap="round" opacity={0.8} />
    </g>
    <path d="M0-4C8-5 13 2 14.4 14C15.8 28 10 42 0 45C-10 42-15.8 28-14.4 14C-13 2-8-5 0-4Z" fill="none" stroke="#2a1604" strokeWidth={0.9} /><path d="M-3 43.6L0 48.6L3 43.6Z" fill="#1a1016" />

    {/* Cefalotórax prateado, os oito olhos e as quelíceras. */}
    <path d="M-5.6-24Q-7-30-4-33Q-0.6-31-1-25M5.6-24Q7-30 4-33Q0.6-31 1-25" fill="#1c1824" stroke="#0a0810" strokeWidth={0.6} /><path d="M-4.6-31.6Q-5.6-28.6-4.6-25.6" stroke="#b9c0dc" strokeWidth={0.8} fill="none" />
    <path d="M0-28C6-28 7-23 8.6-17C10-10 7-3 0-2C-7-3-10-10-8.6-17C-7-23-6-28 0-28Z" fill="url(#medal-jorogumo-head)" stroke="#15121c" strokeWidth={0.9} />
    <path d="M-5.4-17Q0-11 5.4-17M0-13V-4M-6.6-11L-2-10M6.6-11L2-10M-5-6L-1.4-7M5-6L1.4-7" fill="none" stroke="#3a364c" strokeWidth={1} strokeLinecap="round" opacity={0.8} />
    {[[-1.4, -25.6, 1], [1.4, -25.6, 1], [-1.5, -23, 1.1], [1.5, -23, 1.1], [-4.4, -25, 0.85], [4.4, -25, 0.85], [-4.8, -22.8, 0.85], [4.8, -22.8, 0.85]].map(([x, y, r]) => <g key={`${x} ${y}`}><circle cx={x} cy={y} r={r} fill="#08060c" /><circle cx={x - 0.3} cy={y - 0.35} r={r * 0.34} fill="#fff" /></g>)}
  </>
)

/** As pontas das pernas se apoiam no aro. */
export const JorogumoOver = () => (
  <>
    <clipPath id="medal-jorogumo-rim"><path clipRule="evenodd" d="M-110-110H110V110H-110ZM-69.5 0a69.5 69.5 0 1 0 139 0a69.5 69.5 0 1 0-139 0Z" /></clipPath>
    <g clipPath="url(#medal-jorogumo-rim)"><path d={LEGS_SHADOW} transform="translate(2 3.4)" fill="none" stroke="#1c0f02" strokeWidth={4} opacity={0.45} /><Legs /></g>
  </>
)
