const FEATHER = 'M0 0C-3.6-6-5.2-16-4.6-28Q-4-37 1-41Q4.8-35 4.8-26C5-16 3.4-6 0 0Z', HALF = 'M0 0Q.6-22 1-41Q4.8-35 4.8-26C5-16 3.4-6 0 0Z'
const RIFTS = 'M12 6L16 11L14 17L19 22M25 1L29 7L26 13M36-1L42 4L41 10L48 14M46-6L52-2L60-3'
const KEY = 'M-4.4-4H4.4V52L0 58L-4.4 52Z', BIT = 'M3 30H22V35H15V39H22V46H15V49H3Z', BOW = 'M0-6C-10-4-19-10-18-20C-17-27-10-29-6-26C-10-34-6-42 0-43C6-42 10-34 6-26C10-29 17-27 18-20C19-10 10-4 0-6ZM0-12C5-10 12-13 12-19C11-23 6-22 3-18C1-24 3-31 0-36C-3-31-1-24-3-18C-6-22-11-23-12-19C-12-13-5-10 0-12Z'

/** Fileira de penas entre dois pontos da asa: posição, ângulo e comprimento vão do ombro à ponta. */
const row = (count: number, [x0, y0, x1, y1]: number[], [a0, a1]: number[], [l0, l1]: number[]) =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t - 5 * Math.sin(Math.PI * t), turn: a0 + (a1 - a0) * t, size: (l0 + (l1 - l0) * t) / 41 }
  })

/** Asa deitada para a direita: rêmiges da mão e do braço, depois as coberteiras. */
const ROWS = [
  [...row(7, [8, 0, 30, -7], [176, 138], [22, 33]), ...row(8, [31, -7, 44, -9], [134, 80], [36, 40])],
  [...row(6, [7, -1, 30, -8], [172, 136], [14, 20]), ...row(6, [31, -8, 44, -10], [130, 82], [21, 22])],
  row(9, [7, -3, 44, -11], [165, 86], [9, 11]),
]

/** Uma asa: penas com a metade de baixo na sombra, e a dobra do braço por cima. */
const Wing = ({ turn, side, size = 1, fill, dark, edge, rift }: { turn: number; side: number; size?: number; fill: [string, string, string]; dark: string; edge: string; rift?: boolean }) => (
  <g transform={`scale(${side * size} ${size}) rotate(${turn})`}>
    {ROWS.map((feathers, r) => (
      <g key={r}>
        {feathers.map((f) => (
          <g key={f.x + f.turn} transform={`translate(${f.x} ${f.y}) rotate(${f.turn}) scale(${r ? 0.95 : 1.05} ${f.size})`}>
            <path d={FEATHER} fill={fill[r]} stroke={dark} strokeWidth={0.7} /><path d={HALF} fill={dark} opacity={0.3} transform={side < 0 ? 'translate(1 0) scale(-1 1)' : undefined} />
            <path d="M0-4Q.4-22 1-38" fill="none" stroke={edge} strokeWidth={0.7} opacity={0.8} />
          </g>
        ))}
      </g>
    ))}
    <path d="M2 4C8-8 20-15 32-15C40-15 47-14 51-9C46-5 40-6 34-6C22-5 12-1 5 8Z" fill={fill[1]} stroke={dark} strokeWidth={0.8} /><path d="M3 2C9-8 20-14 32-14C40-14 46-13 50-9.6C44-11 38-11 32-10.6C20-10 10-5 3 2Z" fill={edge} />
    <path d="M10 0L14 1M16-4L20-2M23-7L26-5M30-8.6L33-7M37-9L39-7.4" stroke={dark} strokeWidth={0.8} opacity={0.6} />
    {/* Fendas de fogo do inferno, que ele traz desde a queda. */}
    {rift && <g fill="none" strokeLinejoin="round"><path d={RIFTS} stroke="#0b0203" strokeWidth={2.6} /><path d={RIFTS} stroke="#ff3a1a" strokeWidth={1.5} /><path d={RIFTS} stroke="#ffd8a0" strokeWidth={0.5} /></g>}
  </g>
)

const pair = [-1, 1]

/** As seis asas de Isaías, do negro caído ao branco redimido, e a estrela que caiu no alto. */
export const AbaddonEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-abaddon-light">
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.3} stopColor="#fff1c8" stopOpacity={0.6} /><stop offset={1} stopColor="#ff8a4a" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-abaddon-embers">
        <stop offset={0} stopColor="#ffb060" /><stop offset={0.35} stopColor="#ff3a1a" stopOpacity={0.75} /><stop offset={1} stopColor="#7a0808" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="medal-abaddon-gold" gradientUnits="userSpaceOnUse" x1={-16} y1={-30} x2={18} y2={20}>
        <stop offset={0} stopColor="#fff8cf" /><stop offset={0.3} stopColor="#f2c14e" /><stop offset={0.65} stopColor="#b27a1e" /><stop offset={1} stopColor="#5e3608" />
      </linearGradient>
    </defs>

    {/* Fogo do abismo embaixo, para as asas negras recortarem, e luz em cima. */}
    <ellipse cy={52} rx={78} ry={44} fill="url(#medal-abaddon-embers)" /><circle cy={-44} r={52} fill="url(#medal-abaddon-light)" opacity={0.75} />
    <g transform="translate(0 -52)">
      {[0, 45, 90, 135].map((deg) => <path key={deg} transform={`rotate(${deg})`} d={deg % 90 ? 'M0-13L1.6 0L0 13L-1.6 0Z' : 'M0-22L2.6 0L0 22L-2.6 0Z'} fill="#ffffff" />)}
      <circle r={4.4} fill="#fffbe0" />
    </g>

    <g transform="translate(0 15)">{pair.map((side) => <Wing key={side} side={side} turn={41} size={1.2} fill={side < 0 ? ['#1a1112', '#2c0b0d', '#4a1515'] : ['#120b0c', '#220809', '#381012']} dark="#060203" edge={side < 0 ? '#ff3a1a' : '#c92a12'} rift />)}</g>
    <g transform="translate(0 2)">
      {pair.map((side) => <g key={side} opacity={0.4} transform="translate(2 5)"><Wing side={side} turn={4} size={1.2} fill={['#0b0203', '#0b0203', '#0b0203']} dark="#0b0203" edge="#0b0203" /></g>)}
      {pair.map((side) => <Wing key={side} side={side} turn={4} size={1.2} fill={side < 0 ? ['#9a9493', '#aea8a5', '#c6c0bb'] : ['#787271', '#8c8684', '#a39d99']} dark="#2a2220" edge={side < 0 ? '#f0e9e0' : '#c8c0b8'} />)}
    </g>
  </>
)

/** As asas brancas e a chave do abismo, na frente do aro. */
export const AbaddonOver = () => (
  <>
    <g transform="translate(0 -4)">
      {pair.map((side) => <g key={side} opacity={0.4} transform="translate(3 6)"><Wing side={side} turn={-42} size={1.22} fill={['#0b0203', '#0b0203', '#0b0203']} dark="#0b0203" edge="#0b0203" /></g>)}
      {pair.map((side) => <Wing key={side} side={side} turn={-42} size={1.22} fill={side < 0 ? ['#faf7ef', '#fffdf8', '#ffffff'] : ['#e6dcc8', '#f1e9d9', '#faf7ef']} dark="#a08a68" edge="#ffffff" />)}
    </g>
    <g transform="translate(0 4)">
      <path d={KEY + BIT} fill="#0b0203" opacity={0.5} transform="translate(3 5)" /><path d={BOW} fill="#0b0203" opacity={0.5} fillRule="evenodd" transform="translate(3 5)" />
      <path d={BIT} fill="#e0a838" stroke="#4a2a06" strokeWidth={0.8} /><path d="M4 31H21V32.4H5ZM15.4 39.6H21V41H15.4Z" fill="#fff8cf" /><path d="M4 47H14.6V38.6L22 34.6V35H15V39H22V46H15V49H4Z" fill="#8a5410" /><path d="M8 35L11 38L8 41L5 38Z" fill="#4a2a06" />
      <path d={KEY} fill="url(#medal-abaddon-gold)" stroke="#4a2a06" strokeWidth={0.8} /><path d="M-3.4-3H-1V54L-3.4 51.4Z" fill="#fff8cf" /><path d="M1.6-3H4V51.6L1.6 54.6Z" fill="#6b3f0a" opacity={0.7} />
      {[-3, 2, 22, 27].map((y) => <g key={y}><path d={`M-6.4 ${y}Q0 ${y + 2} 6.4 ${y}V${y + 3.4}Q0 ${y + 5.4}-6.4 ${y + 3.4}Z`} fill="url(#medal-abaddon-gold)" stroke="#4a2a06" strokeWidth={0.7} /><path d={`M-5.6 ${y + 0.8}Q-3 ${y + 1.6} 0 ${y + 1.8}`} fill="none" stroke="#fff8cf" strokeWidth={1} /></g>)}
      <path d={BOW} fill="url(#medal-abaddon-gold)" stroke="#4a2a06" strokeWidth={0.8} fillRule="evenodd" />
      <path d="M-16.8-19C-16-25-10.4-27-6.4-24M-7-28C-8-35-5-41 0-41.6M7.4-24.6C12-27 16-25 16.6-20M-17-17C-17-11-11-6.6-3-7.4" fill="none" stroke="#fffbe0" strokeWidth={1.3} strokeLinecap="round" />
      <circle cy={-15.6} r={4} fill="#fff4da" stroke="#4a2a06" strokeWidth={0.8} /><path d="M-2.6-16.6Q-1.6-19 1-18.6" fill="none" stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round" /><path d="M2.6-14.4Q1.6-12.4-.6-12.4" fill="none" stroke="#d89a2a" strokeWidth={1.1} />
    </g>
  </>
)
