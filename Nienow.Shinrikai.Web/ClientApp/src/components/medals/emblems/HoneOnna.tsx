/** Camadas da peônia, de fora para dentro: quantas pétalas, distância, tamanho e claridade. */
const LAYERS = [[8, 0, 1, 0], [7, 24, 0.8, 7], [6, 8, 0.6, 13], [5, 40, 0.4, 19]]

/** Peônia: pétalas de borda ondulada, mais claras do lado da luz e quase vinho no fundo das camadas. */
const Peony = ({ x, y, size, turn = 0 }: { x: number; y: number; size: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle cx={2.4} cy={3.8} r={21} fill="#14040c" opacity={0.5} />
    {LAYERS.map(([count, skew, grow, pale]) => (
      <g key={count}>
        {Array.from({ length: count }, (_, i) => {
          const deg = turn + skew + (i * 360) / count
          const lit = Math.cos(((deg + 42) * Math.PI) / 180)
          return (
            <g key={i} transform={`rotate(${deg}) scale(${grow})`}>
              <path d="M0 1C-9-3-14-13-10-20Q-7-24.4-4-21.6Q-1-25.4 1.6-22Q5-25.4 8-21.6Q13-18 9.6-10Q7-3 0 1Z" fill={`hsl(${338 + 6 * lit} ${66 + 12 * lit}% ${54 + 17 * lit + pale}%)`} stroke="#7d1c42" strokeWidth={0.7} />
              <path d="M-8.6-18Q-6.4-22.4-3.8-19.4Q-1-23 1.6-19.8Q4.6-23 7.6-19.4" fill="none" stroke="#ffe3ea" strokeWidth={1.3} opacity={0.55 + 0.4 * lit} />
              <path d="M0-3Q-4-9-5-16M0-3V-16M0-3Q4-9 5-16" fill="none" stroke="#a02d58" strokeWidth={0.7} opacity={0.55} />
              <path d="M0 1C-5-1-7-5-7-9Q0-4 7-9Q6-3 0 1Z" fill="#6e1238" opacity={0.42} />
            </g>
          )
        })}
      </g>
    ))}
    <circle r={4.4} fill="#7a1a3c" />
    {Array.from({ length: 9 }, (_, i) => <g key={i} transform={`rotate(${i * 40})`}><path d="M0 0V-4" stroke="#f6d27a" strokeWidth={0.7} /><circle cy={-4.4} r={1.1} fill={i > 5 || i < 1 ? '#ffe27a' : '#c98a22'} /></g>)}
    <circle r={1.6} fill="#f4c95a" />
  </g>
)

/** Folha de peônia, de três lóbulos, com a metade da luz mais clara. */
const Leaf = ({ at, turn }: { at: string; turn: number }) => (
  <g transform={`translate(${at}) rotate(${turn})`}>
    <path d="M0 0Q-7-4-11-13Q-6-13-4-10Q-6-18 0-26Q6-18 4-10Q6-13 11-13Q7-4 0 0Z" fill="#1d4a34" /><path d="M0 0Q-7-4-11-13Q-6-13-4-10Q-6-18 0-26Z" fill="#4f9a68" />
    <path d="M0 0V-22M0-4L-7-10M0-4L7-10" stroke="#a9dcae" strokeWidth={0.6} opacity={0.7} />
  </g>
)

/** Borla: cordão, nó dourado e franja de seda. */
const Tassel = ({ x, y, side }: { x: number; y: number; side: number }) => (
  <g transform={`translate(${x} ${y}) scale(${side} 1)`}>
    <path d="M0 0Q3.6 5 1.4 11" fill="none" stroke="#e9b45a" strokeWidth={1.5} /><path d="M-1.6 11L1.4 8L4.4 11L1.4 14.4Z" fill="#d99a3c" /><path d="M-1.6 11L1.4 8V14.4Z" fill="#ffe0a0" />
    <path d="M-1 14H3.8L6 34Q1.4 36.6-3.2 34Z" fill="#a51f3c" /><path d="M-1 14H1.4V35.6Q-1.4 35.6-3.2 34Z" fill="#e2506c" /><path d="M0 16L-1.4 34.6M1.4 16V35M2.8 16L4 34.4" stroke="#ffb3bf" strokeWidth={0.6} opacity={0.75} /><path d="M-1.4 16.6H4.2" stroke="#f4cf7a" strokeWidth={1.2} />
  </g>
)

/** A lanterna de peônia (botan-dōrō) que Otsuyu leva nas noites de Obon. */
export const HoneOnnaEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-honeOnna-glow">
        <stop offset={0} stopColor="#ffe9b0" stopOpacity={0.9} /><stop offset={0.45} stopColor="#ff9f6a" stopOpacity={0.4} /><stop offset={1} stopColor="#ff6a7a" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-honeOnna-paper" gradientUnits="userSpaceOnUse" cx={-3} cy={8} r={34}>
        <stop offset={0} stopColor="#fffdf0" /><stop offset={0.35} stopColor="#ffeaa8" /><stop offset={0.72} stopColor="#f7ad58" /><stop offset={1} stopColor="#c0603a" />
      </radialGradient>
      <linearGradient id="medal-honeOnna-lacquer" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#e2674a" /><stop offset={0.4} stopColor="#8f1f22" /><stop offset={1} stopColor="#360810" />
      </linearGradient>
    </defs>
    <circle cy={4} r={68} fill="url(#medal-honeOnna-glow)" />

    {/* Fitas de papel que descem do fundo da lanterna. */}
    {[-17, -8.5, 0, 8.5, 17].map((x, i) => (
      <g key={x}>
        <path d={`M${x - 3} 34Q${x - 5} 46 ${x * 1.3 - 3} 66H${x * 1.3 + 3}Q${x + 2} 46 ${x + 3} 34Z`} fill={['#f3e3e6', '#fffafa', '#fdf0ee', '#e8d2da', '#cdb0bf'][i]} />
        <path d={`M${x + 3} 34Q${x + 2} 46 ${x * 1.3 + 3} 66`} fill="none" stroke="#9c6a80" strokeWidth={0.8} opacity={0.7} />
      </g>
    ))}

    {/* Caixa facetada de papel: face da frente, as duas de lado e os cantos cortados. */}
    <path d="M-23-27H23L36 6L20 41H-20L-36 6Z" fill="#12030a" opacity={0.45} transform="translate(3 4)" />
    <path d="M-20-22H20L36 6L20 36H-20L-36 6Z" fill="url(#medal-honeOnna-paper)" />
    <path d="M20-22L36 6L20 36L15 6Z" fill="#a8432f" opacity={0.45} /><path d="M-20-22L-36 6L-20 36L-15 6Z" fill="#fff6d8" opacity={0.35} />
    <path d="M-20 36L-15 6H15L20 36Z" fill="#d9713c" opacity={0.28} /><path d="M-20-22L-15 6H15L20-22Z" fill="#fffbe8" opacity={0.4} />
    {/* A chama por trás do papel e as varetas de bambu. */}
    <path d="M0 31C-9 27-8 17-3 11C-2 7 0 3 1-3C3 5 9 11 8.6 20C8.4 27 5 31 0 31Z" fill="#fffef4" opacity={0.75} /><path d="M0 29C-4 26-4 20 0 15C4 20 5 26 0 29Z" fill="#fff" />
    <path d="M-18.6-14H18.6M-16.8-4H16.8M-16.8 16H16.8M-18.4 26H18.4M-22-14L-32.6 4M22-14L32.6 4" stroke="#b5602c" strokeWidth={0.7} opacity={0.6} />
    <g fill="none" stroke="#6d1518" strokeLinejoin="round">
      <path d="M-20-22H20L36 6L20 36H-20L-36 6Z" strokeWidth={2.8} /><path d="M-20-22L-15 6L-20 36M20-22L15 6L20 36M-36 6H-15M15 6H36M-15 6H15" strokeWidth={1.7} />
    </g>
    <path d="M-20.4-21.4L-35.4 5.6L-20.4 34.6M-19.6-22.6H18M-14.4 5.4H14.6M-19-20L-14.6 4" fill="none" stroke="#ff9f7c" strokeWidth={0.8} opacity={0.85} />

    {/* Tampa e base de laca. */}
    <path d="M-23-27H23L20-20H-20Z" fill="url(#medal-honeOnna-lacquer)" /><path d="M-22.4-26.4H22" stroke="#ffc0a0" strokeWidth={1} opacity={0.85} /><path d="M-20 34H20L16 40.6H-16Z" fill="url(#medal-honeOnna-lacquer)" /><path d="M-19 35H18" stroke="#ff9f7c" strokeWidth={0.8} opacity={0.7} />

    <Leaf at="-20-34" turn={-62} /><Leaf at="20-34" turn={62} /><Leaf at="-13-44" turn={-34} /><Leaf at="13-44" turn={36} />
    <Tassel x={-36} y={8} side={-1} /><Tassel x={36} y={8} side={1} />
    <Leaf at="-36 0" turn={-120} /><Leaf at="36 0" turn={120} />
    <Peony x={-35} y={2} size={0.5} turn={20} /><Peony x={35} y={2} size={0.5} turn={50} />
    <Peony x={-19} y={-37} size={0.66} turn={14} /><Peony x={20} y={-37} size={0.66} turn={30} />
    <Peony x={0} y={-41} size={0.98} />

    {/* Pétalas que o vento da noite soltou. */}
    {[[-47, 47, 24], [47, 49, -40], [-57, 24, 80], [55, 28, 150]].map(([x, y, turn]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M-6 0Q-4-6 2-5Q8-4 6 1Q1 4-6 0Z" fill="#d9587f" /><path d="M-6 0Q-3-5 2-4.6Q0-1-6 0Z" fill="#ffc4d3" /></g>
    ))}
  </>
)
