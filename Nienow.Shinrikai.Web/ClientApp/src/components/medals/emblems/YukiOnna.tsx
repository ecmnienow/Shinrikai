/** Faceta de um braço do cristal: contorno e para onde ela olha, em graus a partir da ponta. */
const FACETS: [string, number][] = [
  ['M-3.5-41L-15.5-52.5L-3.5-48Z', 40], ['M-3.5-41L-15.5-52.5L-3.5-36Z', -140], ['M3.5-41L15.5-52.5L3.5-48Z', -40], ['M3.5-41L15.5-52.5L3.5-36Z', 140],
  ['M-4-24L-24.5-40L-4-32.5Z', 40], ['M-4-24L-24.5-40L-4-17Z', -140], ['M4-24L24.5-40L4-32.5Z', -40], ['M4-24L24.5-40L4-17Z', 140],
  ['M0-6L-5-13V-54L0-66Z', -90], ['M0-6L5-13V-54L0-66Z', 90],
]

/** Gelo mais claro quanto mais a faceta olha para a luz, no alto à esquerda. */
const ice = (deg: number) => {
  const glow = Math.cos(((deg + 40) * Math.PI) / 180)
  return `hsl(${204 + 4 * (1 - glow)} ${56 + 8 * glow}% ${69 + 28 * glow}%)`
}

const ARMS = [0, 60, 120, 180, 240, 300]

const Crystal = () => (
  <>
    {ARMS.map((arm) => (
      <g key={arm} transform={`rotate(${arm})`}>
        {FACETS.map(([d, facing]) => <path key={d} d={d} fill={ice(arm + facing)} stroke="#f4fbff" strokeWidth={0.35} strokeLinejoin="round" />)}
        <path d="M-2.6-16V-51M-7-27.4L-19.6-37M7-27.4L19.6-37" stroke="#fff" strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
        <path d="M2.4-20L4.4-22M2.4-26L4.4-28M-2.4-36L-4.4-38M2.4-46L4.4-48" stroke="#2f6da3" strokeWidth={0.6} opacity={0.55} />
        <circle cy={-34} r={1.5} fill="#fff" opacity={0.9} /><circle cy={-34} r={3} fill="none" stroke="#4a8fc4" strokeWidth={0.5} opacity={0.6} />
      </g>
    ))}
    {ARMS.map((arm) => (
      <g key={arm} transform={`rotate(${arm})`}>
        <path d="M0 0L-9.6-16.6H9.6Z" fill={ice(arm + 180)} stroke="#fff" strokeWidth={0.5} /><path d="M-5-8.7L-9.6-16.6H9.6L5-8.7Z" fill={ice(arm)} stroke="#fff" strokeWidth={0.4} />
      </g>
    ))}
  </>
)

/** Volutas do sopro: a massa translúcida, o corpo e o fio aceso por cima. */
const GUSTS = [
  'M-78 25C-58 12-42 14-30 24C-22 31-10 30-9 22C-8 15-17 13-19 19',
  'M-76 41C-60 31-44 36-32 42C-20 48-8 46-7 38C-6 32-14 30-16 35',
  'M-68 55C-50 48-36 55-22 59C-4 64 26 63 38 53C46 46 41 37 34 40C29 42 31 48 35 47',
]

/** Fumaça da mecha: sobe da chama, sai da caixa e se enrola no fim. */
const SMOKE = 'M11 37C17 32 12 27 18 22C26 16 22 9 30 4C39-1 35-9 43-13C51-17 52-25 46-26C40-26.6 39-20 43.4-19.6'

/** Cristal de neve de seis braços e, na frente, o andon da cabana cuja chama se apaga com o sopro. */
export const YukiOnnaEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-yukiOnna-glow">
        <stop offset={0} stopColor="#fff2c0" stopOpacity={0.95} /><stop offset={0.35} stopColor="#ffb648" stopOpacity={0.6} /><stop offset={1} stopColor="#ff8a1f" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="medal-yukiOnna-paper" gradientUnits="userSpaceOnUse" cx={8} cy={43} r={34}>
        <stop offset={0} stopColor="#ffd98a" /><stop offset={0.28} stopColor="#d98f3c" /><stop offset={0.6} stopColor="#7d5140" /><stop offset={1} stopColor="#3f3a52" />
      </radialGradient>
      <linearGradient id="medal-yukiOnna-wood" x1={0} y1={0} x2={1} y2={0.4}>
        <stop offset={0} stopColor="#8a5a3c" /><stop offset={0.4} stopColor="#4a2a1c" /><stop offset={1} stopColor="#1c0f10" />
      </linearGradient>
      <linearGradient id="medal-yukiOnna-gust" gradientUnits="userSpaceOnUse" x1={-72} y1={0} x2={30} y2={0}>
        <stop offset={0} stopColor="#bfe6ff" stopOpacity={0.5} /><stop offset={0.45} stopColor="#e9f8ff" /><stop offset={1} stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id="medal-yukiOnna-smoke" gradientUnits="userSpaceOnUse" x1={10} y1={38} x2={52} y2={-26}>
        <stop offset={0} stopColor="#8f8a96" stopOpacity={0.55} /><stop offset={0.35} stopColor="#c3cedd" stopOpacity={0.9} /><stop offset={1} stopColor="#eef6ff" stopOpacity={0.55} />
      </linearGradient>
      <linearGradient id="medal-yukiOnna-flame" x1={0} y1={1} x2={1} y2={0}>
        <stop offset={0} stopColor="#ffffff" /><stop offset={0.35} stopColor="#ffe27a" /><stop offset={1} stopColor="#ff6a1a" />
      </linearGradient>
    </defs>

    <g transform="translate(0-12) scale(0.86)">
      <g transform="translate(3 5)" fill="#061a33" opacity={0.42}>
        {ARMS.map((arm) => <path key={arm} transform={`rotate(${arm})`} d="M0-66L5-54V-49L15.5-52.5L5-36V-34L24.5-40L5-17L9-10H-9L-5-17L-24.5-40L-5-34V-36L-15.5-52.5L-5-49V-54Z" />)}
      </g>
      <Crystal />
    </g>

    {/* Andon de porta aberta: caixa de madeira, papel do fundo e o prato de óleo. */}
    <g>
      <circle cx={6} cy={36} r={42} fill="url(#medal-yukiOnna-glow)" opacity={0.3} />
      <path d="M-19 14L27 14L30 68H-15Z" fill="#04101f" opacity={0.5} />
      <path d="M-20 12H20V62H-20Z" fill="url(#medal-yukiOnna-paper)" />
      <path d="M-20 12H20V16.5Q0 20-20 16.5ZM-20 12H-13Q-16 34-13 62H-20Z" fill="#2a1524" opacity={0.4} />
      <path d="M-6.6 12V62M6.6 12V62M-20 28H20" stroke="#5a3318" strokeWidth={1.1} opacity={0.55} />
      <path d="M-5 50L1 62M17 50L11 62" stroke="#24130f" strokeWidth={1.8} /><path d="M-8 47Q6 52 20 47Q17 54 6 54Q-5 54-8 47Z" fill="#2c1a1c" />
      <ellipse cx={6} cy={47} rx={14} ry={2.6} fill="#a8672a" /><ellipse cx={6} cy={46.8} rx={11} ry={1.7} fill="#ffd27a" />
      {/* Chama quase apagada: um toco na mecha e as línguas que o vento já arrancou. */}
      <circle cx={8} cy={43} r={11} fill="url(#medal-yukiOnna-glow)" />
      <path d="M1.6 47C-0.6 43.4 0.6 40.6 4 39.6C7.6 38.6 9.4 36.6 13 36.8C11.6 39 13 41 10.6 43.8C8.4 46.4 5 48 1.6 47Z" fill="url(#medal-yukiOnna-flame)" stroke="#c2470f" strokeWidth={0.5} /><path d="M2.8 46.2C1.4 43.4 3.8 41.6 6.6 40.8C7.4 43.4 6 46 2.8 46.2Z" fill="#fffdf0" />
      <path d="M13.6 34.6C15.4 33.8 16 32 18.4 31.6C18.2 34 17 35.8 14.6 36.2ZM17.4 28.6C18.4 28 18.8 27 20 26.8C19.8 28.2 19.2 29.2 18 29.6Z" fill="#ff8a2a" />
      <path d="M-24 8L-20 12V62H-24ZM20 12L24 8V62H20Z" fill="url(#medal-yukiOnna-wood)" /><path d="M-26 5H26L23 12.6H-23Z" fill="url(#medal-yukiOnna-wood)" /><path d="M-25.4 5.6H25" stroke="#d8a27a" strokeWidth={1} opacity={0.8} />
      <path d="M-9 5C-9-6 9-6 9 5" fill="none" stroke="#1c0f10" strokeWidth={2.8} /><path d="M-9 4C-8.4-5 5-5.6 7.8 0" fill="none" stroke="#a87350" strokeWidth={1} />
      <path d="M-26 62H26V67H-26Z" fill="url(#medal-yukiOnna-wood)" /><path d="M-23.4 12V60" stroke="#c98d62" strokeWidth={0.9} opacity={0.75} />
      {/* A neve que o vento já encostou na madeira. */}
      <path d="M-27 5.4Q-24 1-17 2.6Q-11 0-4 3Q3 2 7 5.4Q-2 8-8 6.6Q-12 10-16 7Q-22 9.6-27 5.4Z" fill="#f4fbff" /><path d="M-24.6 7.4L-23.4 15L-22 8ZM-16 7L-14.8 12L-13.6 7ZM-8.6 6.6L-7.8 10.6L-6.8 6.6Z" fill="#d3ecfb" />
      <path d="M-24.6 62V26Q-20 32-21.6 42Q-18 50-19 62Z" fill="#dff2ff" opacity={0.75} />
      {/* Fumaça da mecha, que o sopro leva para fora da caixa. */}
      <g fill="none" strokeLinecap="round">
        <path d={SMOKE} stroke="#0c2744" strokeWidth={5} opacity={0.35} transform="translate(1.4 2)" /><path d="M11 37C17 32 12 27 18 22C26 16 22 9 30 4" stroke="url(#medal-yukiOnna-smoke)" strokeWidth={6.4} opacity={0.6} />
        <path d={SMOKE} stroke="url(#medal-yukiOnna-smoke)" strokeWidth={3.8} /><path d="M20 20C19 13 27 11 27 4C27-2 34-4 33-11C32-15 28-14 28.6-11" stroke="#dbe6f4" strokeWidth={1.8} opacity={0.6} /><path d={SMOKE} stroke="#fff" strokeWidth={1} opacity={0.6} transform="translate(-0.7-0.6)" />
      </g>
    </g>

    {GUSTS.map((d) => (
      <g key={d} fill="none" strokeLinecap="round">
        <path d={d} stroke="#0c3560" strokeWidth={6} opacity={0.3} transform="translate(1.4 2.4)" /><path d={d} stroke="#8fcdf4" strokeWidth={5.6} opacity={0.6} />
        <path d={d} stroke="url(#medal-yukiOnna-gust)" strokeWidth={3.2} /><path d={d} stroke="#7dbbe6" strokeWidth={0.7} opacity={0.8} transform="translate(0.4 1.5)" />
      </g>
    ))}
    {[[-40, 6, 3], [-52, 33, 2.4], [38, 26, 2.6], [44, 44, 3.2], [-34, 48, 2], [52, 12, 2]].map(([x, y, r]) => (
      <path key={x} transform={`translate(${x} ${y}) scale(${r})`} d="M0-1V1M-0.87-0.5L0.87 0.5M-0.87 0.5L0.87-0.5" stroke="#fff" strokeWidth={0.34} strokeLinecap="round" />
    ))}
  </>
)
