const TAIL_ROWS = 25

/** Fileira de escamas da água (0) à raiz da nadadeira (1): centro, meia largura e giro, em graus. */
const row = (t: number) => {
  const swing = Math.PI * t
  return { x: 9 + 15 * Math.cos(swing), y: 74 - 94 * t, half: 19.5 + 12 * Math.cos(swing), turn: (-Math.atan2(15 * Math.PI * Math.sin(swing), 94) * 180) / Math.PI }
}

/** Cor da escama pela posição na largura: acende a um quarto da borda esquerda e vai do verde-água ao violeta na sombra. */
const scale = (side: number, i: number) => `hsl(${164 + 52 * side + 16 * Math.sin(i * 0.8 + side * 4)} ${56 - 6 * side}% ${76 - 66 * Math.abs(side - 0.3)}%)`

/** Uma fileira de escamas lado a lado, com a borda livre virada para a nadadeira. */
const Scales = ({ x, y, half, turn, count, tone }: { x: number; y: number; half: number; turn: number; count: number; tone: number }) => {
  const across = (n: number) => half * Math.sin(((n / count) * 2 - 1) * (Math.PI / 2))
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})`}>
      {Array.from({ length: count }, (_, n) => {
        const [from, to, mid, tip] = [across(n), across(n + 1), across(n + 0.5), -3.4 - half * 0.18]
        return (
          <g key={n}>
            <path d={`M${from.toFixed(1)} 4C${from.toFixed(1)} ${(tip * 0.7).toFixed(1)} ${mid.toFixed(1)} ${tip.toFixed(1)} ${mid.toFixed(1)} ${tip.toFixed(1)}S${to.toFixed(1)} ${(tip * 0.7).toFixed(1)} ${to.toFixed(1)} 4Z`} fill={scale((n + 0.5) / count, tone)} stroke="#04283a" strokeWidth={0.5} />
            {n < count - 2 && <path d={`M${(from * 0.8 + mid * 0.2).toFixed(1)} ${(tip * 0.3).toFixed(1)}Q${(from * 0.5 + mid * 0.5).toFixed(1)} ${(tip * 0.8).toFixed(1)} ${mid.toFixed(1)} ${(tip * 0.86).toFixed(1)}`} fill="none" stroke="#f6fff4" strokeWidth={0.7} opacity={0.75 - n * 0.16} />}
          </g>
        )
      })}
    </g>
  )
}

/** Fileiras da cauda entre duas alturas, da nadadeira para a água, cada uma por cima da anterior. */
const Body = ({ from, to }: { from: number; to: number }) => (
  <>
    {Array.from({ length: to - from + 1 }, (_, i) => to - i).map((i) => {
      const { x, y, half, turn } = row(i / (TAIL_ROWS - 1))
      return <g key={i}>{i < TAIL_ROWS - 1 && <path d={`M${-half} 4V-4H${half}V4Z`} fill="#0b4055" transform={`translate(${x} ${y}) rotate(${turn})`} />}<Scales x={x} y={y} half={half} turn={turn} count={i % 2 ? 6 : 5} tone={i} /></g>
    })}
  </>
)

/** Escamas que sobem pela raiz da nadadeira: primeiro as que acompanham as bordas, depois as do meio, que morrem em ponta entre os raios. */
const ROOT: [number, number, number, number, number][] = [
  [-26, -26.6, 1.6, -64, 1], [-21.4, -24.6, 2.5, -64, 2], [-16.8, -22.6, 3.2, -62, 2], [-12.4, -21.4, 3.8, -54, 3],
  [19, -26.4, 1.6, 58, 1], [14.6, -23.8, 2.5, 60, 2], [10, -22.4, 3.2, 60, 2], [5, -21.6, 3.6, 46, 3],
  [-4, -38, 1.7, 0, 1], [-4.2, -34.6, 3.2, 0, 2], [-4.6, -31.2, 4.8, 0, 3], [-5, -27.8, 6.4, 0, 4], [-5.4, -24.6, 7.6, 0, 5], [-5.8, -21.8, 8, 0, 6],
]

/** Raios da nadadeira: as pontas da borda recortada, da ponta de fora à fenda do meio, e a borda da frente. */
const LOBES: { rim: [number, number][]; lead: string; light: number }[] = [
  { rim: [[-86, -48], [-76, -61], [-63, -68], [-50, -71], [-37, -69], [-25, -62], [-15, -52], [-6, -41]], lead: 'M-4-16C-16-22-30-22-46-34C-58-43-72-48-86-48', light: 1 },
  { rim: [[80, -56], [70, -67], [57, -73], [44, -75], [31, -71], [19, -63], [8, -53], [-2, -41]], lead: 'M-4-16C8-20 22-24 36-36C48-46 64-54 80-56', light: 0 },
]

const Fluke = () => (
  <>
    {LOBES.map(({ rim, lead, light }) => {
      const edge = rim.slice(1).map(([x, y], i) => `Q${(x + rim[i][0]) / 2 - 1} ${(y + rim[i][1]) / 2 + 2.6} ${x} ${y}`).join('')
      return (
        <g key={light}>
          <path d={`${lead}${edge}Q-4-32-4-16Z`} fill={`url(#medal-ningyo-fin-${light})`} />
          {rim.slice(1).map(([x, y]) => (
            <g key={x} fill="none" strokeLinecap="round">
              <path d={`M-4-18Q${(x * 0.62 - 1.5).toFixed(1)} ${(y * 0.34 - 12).toFixed(1)} ${x} ${y}`} stroke="#06384f" strokeWidth={1.7} opacity={0.55} />
              <path d={`M-4.8-18.6Q${(x * 0.62 - 2.3).toFixed(1)} ${(y * 0.34 - 12.8).toFixed(1)} ${x - 0.6} ${y - 0.4}`} stroke={light ? '#e9fff6' : '#a9d8f4'} strokeWidth={0.8} opacity={light ? 0.95 : 0.7} />
            </g>
          ))}
          <path d={`M${rim[0].join(' ')}${edge}`} fill="none" stroke={light ? '#f2fffb' : '#c7e6fb'} strokeWidth={1.2} strokeLinejoin="round" />
          <path d={lead} fill="none" stroke="#0a4a63" strokeWidth={4.4} strokeLinecap="round" /><path d={lead} fill="none" stroke={light ? '#b9fbe6' : '#7cc3e6'} strokeWidth={2} strokeLinecap="round" transform="translate(-0.4-0.9)" />
        </g>
      )
    })}
  </>
)

/** Camélia branca: pétalas claras do lado da luz, miolo em tubo de estames. */
const Camellia = ({ x, y, size, turn }: { x: number; y: number; size: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <circle cx={1.4} cy={2.4} r={15} fill="#02141f" opacity={0.45} />
    {[200, 330, 95].map((deg) => (
      <g key={deg} transform={`rotate(${deg + turn})`}>
        <path d="M0-8Q-12-15-3-28Q9-20 0-8Z" fill="#17503a" /><path d="M0-8Q9-20-3-28Q-1-18 0-8Z" fill="#3f9a63" /><path d="M0-9Q-2-18-3-27" stroke="#a5e0a8" strokeWidth={0.7} fill="none" />
      </g>
    ))}
    {[0, 144, 288, 72, 216, 360].map((deg, i) => {
      const lit = Math.cos(((deg + turn + 45) * Math.PI) / 180)
      return (
        <g key={deg} transform={`rotate(${deg + turn}) scale(${i > 4 ? 0.9 : 1})`}>
          <path d="M0 0C-10-2-14-12-7-17Q-3.4-19.6 0-16.8Q3.4-19.6 7-17C14-12 10-2 0 0Z" fill={`hsl(208 ${34 - 20 * lit}% ${87 + 11 * lit}%)`} stroke="#7d9bb5" strokeWidth={0.6} />
          <path d="M0-2C-7-4-8-11-4-14" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.8} /><path d="M1-3Q6-7 5-13M0-4V-12" fill="none" stroke="#8ea9c2" strokeWidth={0.6} opacity={0.6} />
        </g>
      )
    })}
    <circle cx={0.6} cy={0.9} r={5.6} fill="#6c5a2a" opacity={0.55} />
    {Array.from({ length: 11 }, (_, i) => <path key={i} transform={`rotate(${i * 32.7})`} d="M0-1.6V-4.6" stroke="#f7e9a8" strokeWidth={1} />)}
    {Array.from({ length: 11 }, (_, i) => <circle key={i} transform={`rotate(${i * 32.7})`} cy={-5} r={1.15} fill={i > 6 || i < 2 ? '#ffd23f' : '#d08a12'} />)}
    <circle r={2.2} fill="#c98a1c" /><circle cx={-0.6} cy={-0.7} r={1} fill="#fff0a0" />
  </g>
)

/** Cauda furta-cor que mergulha nas ondas entre as camélias brancas da Yao Bikuni. */
export const NingyoEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-ningyo-fin-1" gradientUnits="userSpaceOnUse" x1={-10} y1={-18} x2={-58} y2={-72}>
        <stop offset={0} stopColor="#0f6f86" /><stop offset={0.4} stopColor="#3cc4bd" /><stop offset={0.75} stopColor="#a5f0d2" /><stop offset={1} stopColor="#f0d9ff" />
      </linearGradient>
      <linearGradient id="medal-ningyo-fin-0" gradientUnits="userSpaceOnUse" x1={0} y1={-20} x2={56} y2={-72}>
        <stop offset={0} stopColor="#0b4a68" /><stop offset={0.45} stopColor="#2a86b8" /><stop offset={0.8} stopColor="#7f9ee6" /><stop offset={1} stopColor="#d3b4f2" />
      </linearGradient>
      <linearGradient id="medal-ningyo-wave" x1={0} y1={0} x2={0.3} y2={1}>
        <stop offset={0} stopColor="#3aa7c9" /><stop offset={0.5} stopColor="#12608a" /><stop offset={1} stopColor="#052a45" />
      </linearGradient>
    </defs>
    <circle cx={8} cy={-14} r={46} fill="#d8f6ff" opacity={0.13} /><circle cx={8} cy={-14} r={35} fill="#e8fbff" opacity={0.16} />
    <path d="M-72 26Q-52 14-34 24T4 24T40 22T74 26V72H-72Z" fill="#0d4a6c" /><path d="M-72 26Q-52 14-34 24T4 24T40 22T74 26" fill="none" stroke="#7fd0e6" strokeWidth={1} opacity={0.7} />
    <path d="M-60 32H-40M-24 34H-6M44 31H62M-30 29H-20" stroke="#8fdcec" strokeWidth={1} strokeLinecap="round" opacity={0.6} />

    <path d="M0-14C4 14 0 40 2 74H62C60 46 44 26 22 2Q12-8 4-18Z" fill="#021824" opacity={0.42} />
    <Body from={0} to={TAIL_ROWS - 1} />

    {/* Onda da frente, aberta pela cauda, com a crista de espuma. */}
    <path d="M-72 48C-58 34-42 38-34 46C-24 55-10 54-4 46C0 41 6 42 8 47C16 56 38 56 46 47C54 39 66 40 74 46V74H-72Z" fill="url(#medal-ningyo-wave)" />
    <path d="M-60 58Q-40 48-24 60M-46 64Q-34 58-22 66M22 62Q38 54 58 60M30 68Q42 62 56 67M-8 58Q4 52 16 60" fill="none" stroke="#7fd6ea" strokeWidth={1.1} strokeLinecap="round" opacity={0.65} />
    <path d="M-72 48C-58 34-42 38-34 46C-24 55-10 54-4 46C0 41 6 42 8 47C16 56 38 56 46 47C54 39 66 40 74 46" fill="none" stroke="#bfeaf6" strokeWidth={4.6} strokeLinecap="round" /><path d="M-72 46.6C-58 32.6-42 36.6-34 44.6C-24 53.6-10 52.6-4 44.6C0 39.6 6 40.6 8 45.6C16 54.6 38 54.6 46 45.6C54 37.6 66 38.6 74 44.6" fill="none" stroke="#ffffff" strokeWidth={2.6} strokeLinecap="round" />
    {[[-4, 40, 2.4], [-9, 44, 1.7], [2, 37, 1.5], [46, 41, 2.6], [51, 37, 1.6], [41, 46, 1.8], [54, 42, 1.4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" />)}

    <Camellia x={-41} y={24} size={1.02} turn={12} />
    <Camellia x={-20} y={51} size={0.72} turn={40} />
    {[[-24, -2, 2.2], [-31, -12, 1.5], [22, -8, 2], [31, 6, 1.6], [-12, 16, 1.6], [40, -10, 1.3]].map(([x, y, r]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${r})`}><path d="M0-2.2Q1.5-0.4 1.2 0.7A1.3 1.3 0 0 1-1.2 0.7Q-1.5-0.4 0-2.2Z" fill="#c9f3ff" /><circle cx={-0.4} cy={0.4} r={0.4} fill="#fff" /></g>
    ))}
  </>
)

/** A nadadeira aberta, inteira, e uma das camélias passam por cima do aro. */
export const NingyoOver = () => (
  <>
    <path d="M-4-16C-16-22-30-22-46-34C-58-43-72-48-86-48Q-76-68-50-71Q-20-66-4-42Q14-68 44-75Q68-76 80-56C64-54 48-46 36-36C22-24 8-20-4-16Z" fill="#031a1a" opacity={0.4} transform="translate(2.6 4.4)" />
    <Fluke />
    {ROOT.map(([x, y, half, turn, count], i) => <Scales key={`${x} ${y}`} x={x} y={y} half={half} turn={turn} count={count} tone={TAIL_ROWS + 13 - i} />)}
    {/* Só acima da borda da nadadeira: abaixo, a última fileira repetida riscaria a cauda. */}
    <clipPath id="medal-ningyo-root"><path d="M-30-60H30V-13.6H-30Z" /></clipPath>
    <g clipPath="url(#medal-ningyo-root)"><Body from={TAIL_ROWS - 4} to={TAIL_ROWS - 1} /></g>
    <Camellia x={57} y={44} size={0.98} turn={-20} />
  </>
)
