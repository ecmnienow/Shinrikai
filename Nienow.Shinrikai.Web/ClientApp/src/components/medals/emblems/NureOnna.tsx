/** Linha do corpo da serpente, da ponta da cauda ao pescoço: x, y e meia largura. Entre WRAP[0] e WRAP[1] passa por trás do pente; em WRAP[0] tem de estar fora do contorno dele, senão o corpo aparece cortado. */
const BODY = [[-68, 58, 0.5], [-54, 52, 3], [-32, 45, 6], [-2, 35, 8.6], [28, 24, 10], [52, 8, 9.8], [50, -11, 9.6], [18, -20, 10.2], [-20, -16, 10.4], [-43, -17, 10.4], [-51, -34, 10], [-38, -50, 9.4], [-14, -53, 8.4], [6, -48, 7.6]]
const WRAP = [5.6, 9]
const COMB = 'M-46 14C-46-14-24-28 0-28C24-28 46-14 46 14V50H-46Z'

/** Ponto da curva de Catmull-Rom que passa por BODY. */
const along = (t: number) => {
  const i = Math.min(Math.floor(t), BODY.length - 2)
  const f = t - i
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => BODY[Math.max(0, Math.min(BODY.length - 1, k))])
  return b.map((_, k) => (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3) / 2)
}

/** Fileiras de escamas, a cada 3,6 de comprimento: posição, sentido do corpo e meia largura. */
const ROWS: { t: number; x: number; y: number; half: number; dx: number; dy: number }[] = []
for (let t = 0, gone = 3.6; t < BODY.length - 1; t += 0.02) {
  const [x, y, half] = along(t)
  const [nx, ny] = along(t + 0.02)
  const step = Math.hypot(nx - x, ny - y)
  gone += step
  if (gone >= 3.6) {
    ROWS.push({ t, x, y, half, dx: (nx - x) / step, dy: (ny - y) / step })
    gone = 0
  }
}

/** Claridade de um ponto do corpo roliço, com a luz no alto à esquerda: across vai de -1 (ventre) a 1. */
const glow = (across: number, dx: number, dy: number) => {
  const tilt = across * (Math.PI / 2)
  return Math.max(0, Math.sin(tilt) * (dy * -0.5 + dx * 0.62) + Math.cos(tilt) * 0.6)
}

/** Dorso verde-negro com as manchas em losango, nas cores de nure/look.ts (DORSAL e SPOT); column 2 é a linha do meio. */
const dorsal = (light: number, i: number, column: number) =>
  Math.abs((i % 11) - 5) * 0.8 + Math.abs(column - 2) * 1.5 < 3.3 ? `hsl(160 24% ${6 + 17 * light}%)` : `hsl(${166 - 10 * light} ${30 + 6 * light}% ${13 + 45 * light}%)`

/** Sentido do corpo em t. */
const heading = (t: number) => {
  const [[x, y], [nx, ny]] = [along(t), along(t + 0.01)]
  const step = Math.hypot(nx - x, ny - y)
  return [(nx - x) / step, (ny - y) / step]
}

/** Onde o dorso encontra o ventre creme: numa beirada nos trechos deitados e além do meio onde o corpo vira para cima. */
const seam = (dy: number) => -0.5 + 0.42 * Math.abs(dy)

/** Ponto da pele: t no comprimento e across na largura, de -1 (ventre) a 1. */
const skin = (t: number, across: number) => {
  const [x, y, half] = along(t)
  const [dx, dy] = heading(t)
  const reach = half * Math.sin(across * (Math.PI / 2))
  return `${(x + dy * reach).toFixed(2)} ${(y - dx * reach).toFixed(2)}`
}

/** Placa do ventre (VENTRAL): vai de uma fileira à outra pela curva do corpo, para não abrir fresta do lado de fora da volta. */
const Scute = ({ from, to }: { from: number; to: number }) => {
  const steps = [0, 1, 2, 3].map((k) => from + ((to - from) * k) / 3)
  const [dx, dy] = heading(from)
  const light = glow(seam(dy) - 0.3, dx, dy)
  return (
    <>
      <path d={`M${steps.map((t) => skin(t, -1)).join('L')}L${[...steps].reverse().map((t) => skin(t, seam(heading(t)[1]) + 0.05)).join('L')}Q${skin(from - (to - from) * 0.4, (seam(dy) - 1) / 2)} ${skin(from, -1)}Z`} fill={`hsl(51 ${34 + 12 * light}% ${63 + 22 * light}%)`} stroke="#6a6440" strokeWidth={0.45} strokeLinejoin="round" />
      <path d={`M${steps.map((t) => skin(t, -1)).join('L')}L${[...steps].reverse().map((t) => skin(t, -0.72)).join('L')}Z`} fill="#4a4a2c" opacity={0.3} />
    </>
  )
}

const Coils = ({ from, to }: { from: number; to: number }) => (
  <>
    <path d={`M${ROWS.filter(({ t }) => t >= from + 0.7 && t <= to - 0.7).map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} transform="translate(2.4 4.4)" fill="none" stroke="#020a12" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" opacity={0.42} />
    {ROWS.map(({ t, x, y, half, dx, dy }, i) => t >= from && t <= to && (
      <g key={t} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((Math.atan2(-dx, dy) * 180) / Math.PI).toFixed(1)})`}>
        {Array.from({ length: 5 }, (_, n) => {
          const edge = seam(dy)
          const [a, b, mid] = [n - 0.06, n + 1.06, n + 0.5].map((k) => half * Math.sin((edge + (k * (1 - edge)) / 5) * (Math.PI / 2)))
          return <path key={n} d={`M${a.toFixed(1)} 3C${a.toFixed(1)}-2 ${mid.toFixed(1)}-4 ${mid.toFixed(1)}-4S${b.toFixed(1)}-2 ${b.toFixed(1)} 3Z`} fill={dorsal(glow(edge + ((n + 0.5) * (1 - edge)) / 5, dx, dy), i, n)} stroke="#0c1613" strokeWidth={0.4} />
        })}
        {i % 2 === 0 && <path d={`M${(half * 0.42).toFixed(1)}-1.6V1.4`} stroke="#ddf2ea" strokeWidth={half * 0.14} strokeLinecap="round" opacity={Math.max(0, dx) * 0.85} />}
      </g>
    ))}
    {ROWS.map(({ t }, i) => t >= from && t <= to && <Scute key={t} from={t} to={ROWS[i + 1]?.t ?? t + 0.1} />)}
  </>
)

/** Crisântemo de ouro polvilhado (maki-e). */
const Kiku = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {Array.from({ length: 14 }, (_, i) => <path key={i} transform={`rotate(${(i * 360) / 14})`} d="M0-3Q-2.4-7 0-10.6Q2.4-7 0-3Z" fill={i > 9 || i < 2 ? '#ffe9a0' : '#d9962c'} stroke="#7a3c0c" strokeWidth={0.35} />)}
    <circle r={2.7} fill="#ffdf80" stroke="#8a4c10" strokeWidth={0.5} />
  </g>
)

/** Serpente do mar enrolada no pente de laca vermelha, na chuva de Iwami. */
export const NureOnnaEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-nureOnna-lacquer" gradientUnits="userSpaceOnUse" x1={-40} y1={-30} x2={36} y2={40}>
        <stop offset={0} stopColor="#ff6a4a" /><stop offset={0.3} stopColor="#d3261f" /><stop offset={0.7} stopColor="#8f0f16" /><stop offset={1} stopColor="#4a050d" />
      </linearGradient>
      <linearGradient id="medal-nureOnna-head" x1={0} y1={0} x2={0.4} y2={1}>
        <stop offset={0} stopColor="#a9d2c0" /><stop offset={0.42} stopColor="#477867" /><stop offset={1} stopColor="#1a2e28" />
      </linearGradient>
      <clipPath id="medal-nureOnna-behind"><path clipRule="evenodd" transform="rotate(-5 0 10)" d={`M-150-150H150V150H-150Z${COMB}`} /></clipPath>
      <linearGradient id="medal-nureOnna-sea" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#3f8fae" /><stop offset={1} stopColor="#06202f" />
      </linearGradient>
    </defs>
    {/* Nuvem baixa e chuva atrás. */}
    <path d="M-72-46Q-56-56-42-47Q-28-60-10-50Q8-62 26-50Q44-60 58-46Q68-50 74-42V-74H-72Z" fill="#0b2233" opacity={0.7} />
    <path d={Array.from({ length: 38 }, (_, i) => `M${((i * 47) % 150) - 70} ${((i * 29) % 104) - 62}l-4 15`).join('')} stroke="#d8f1fb" strokeWidth={1.1} strokeLinecap="round" opacity={0.75} />
    <path d="M-72 40Q-40 32-10 38T72 36V74H-72Z" fill="#15475f" />

    {/* Kushi: dorso em arco, dentes e o ouro polvilhado. */}
    <g transform="rotate(-5 0 10)">
      <path d={COMB} fill="#020a12" opacity={0.45} transform="translate(3 5)" />
      <path d="M-46 12H-40V52L-44 49ZM46 12H40V52L44 49Z" fill="url(#medal-nureOnna-lacquer)" />
      {Array.from({ length: 21 }, (_, i) => <g key={i}><path d={`M${-37.6 + i * 3.68} 10H${-35.4 + i * 3.68}L${-36 + i * 3.68} 53H${-37 + i * 3.68}Z`} fill={`hsl(358 78% ${44 - i}%)`} /><path d={`M${-37.4 + i * 3.68} 14V50`} stroke="#ff9a80" strokeWidth={0.5} opacity={0.7 - i * 0.025} /></g>)}
      <path d="M-46 14C-46-14-24-28 0-28C24-28 46-14 46 14Q0 20-46 14Z" fill="url(#medal-nureOnna-lacquer)" stroke="#33030a" strokeWidth={0.8} />
      <path d="M-43 10C-42-13-22-24.6 0-24.6C22-24.6 42-13 43 10" fill="none" stroke="#f0bd52" strokeWidth={1.2} /><path d="M-44 12.4Q0 18.4 44 12.4" fill="none" stroke="#f0bd52" strokeWidth={1.2} />
      {/* Ondas (seigaiha) e crisântemos de maki-e. */}
      {[[-34, 9], [-24, 10.4], [-14, 11.4], [-4, 11.8], [6, 11.8], [16, 11.4], [26, 10.4], [36, 9]].map(([x, y]) => <path key={x} d={`M${x - 5} ${y}A5 5 0 0 1 ${x + 5} ${y}M${x - 3.2} ${y}A3.2 3.2 0 0 1 ${x + 3.2} ${y}M${x - 1.4} ${y}A1.4 1.4 0 0 1 ${x + 1.4} ${y}`} fill="none" stroke="#ffd878" strokeWidth={0.7} />)}
      <Kiku x={-14} y={-7} size={1.02} /><Kiku x={10} y={-11} size={0.8} /><Kiku x={27} y={-1} size={0.62} />
      <path d="M-4-7Q-1-2 6-2Q14-2 20 1M-24-5Q-31-3-35 4M-1-15Q2-18 4-16" fill="none" stroke="#e9ac3c" strokeWidth={0.9} strokeLinecap="round" />
      <path d="M-41 2C-37-14-20-23-2-23.4C-18-20-32-11-36 3Z" fill="#fff" opacity={0.42} />
    </g>

    {/* O trecho de trás vem depois do da frente, para as escamas seguirem a ordem, e recortado pelo contorno do pente. */}
    <Coils from={0} to={WRAP[0]} />
    <g clipPath="url(#medal-nureOnna-behind)"><Coils from={WRAP[0]} to={WRAP[1]} /><path d="M-46 14C-46-14-24-28 0-28C18-28 34-20 41-6" transform="rotate(-5 0 10)" fill="none" stroke="#020a12" strokeWidth={6} opacity={0.4} /></g>
    <Coils from={WRAP[1]} to={99} />

    {/* Cabeça: placas largas, fosseta, olho em fenda e a língua bífida. */}
    <g transform="translate(8-47.4) rotate(12)">
      <path d="M-4 8Q12 13 27 5L24 1L-4-4Z" fill="#020a12" opacity={0.4} transform="translate(1 4)" />
      <path d="M25 2.4Q32 3.6 37 1.4M37 1.4Q41-1.6 45-1M37 1.4Q41 2.4 43.6 5.6" fill="none" stroke="#ff4a3c" strokeWidth={1.7} strokeLinecap="round" />
      <path d="M-4 3Q10 11.6 22 7Q27 5.4 26 2.6L10 1Z" fill="#e6dfb4" stroke="#16221e" strokeWidth={0.7} />
      <path d="M-5-7.4Q2-11.6 10-10.6Q20-9 26-3.4Q29 0.4 26.4 3Q16 5.4 8 4.4Q0 3.4-5 6.4Z" fill="url(#medal-nureOnna-head)" stroke="#0c1613" strokeWidth={0.8} />
      <path d="M-4-6.4Q4-10 11-9Q18-7.6 23.4-3.6" fill="none" stroke="#f4fff8" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />
      <path d="M0-6Q5-3 4 2.6M5-9Q9-6 9.6-3.4M-3 1Q0-1 3.6-1M19-6Q18-3 21 0" fill="none" stroke="#16221e" strokeWidth={0.9} opacity={0.8} />
      <path d="M9-3.6Q13.6-7.6 18-3.6Q13.6-0.6 9-3.6Z" fill="#dbe05a" stroke="#0c1613" strokeWidth={1} /><path d="M13.6-6V-1.6" stroke="#0a0a10" strokeWidth={1.4} /><circle cx={12.2} cy={-4.6} r={0.6} fill="#fff" /><path d="M8-4.6Q13-9.4 19-4.8" fill="none" stroke="#16221e" strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={24} cy={-1.4} r={0.8} fill="#06182a" />
    </g>

    <path d="M-26-60l-3.4 13M34-24l-3.4 13M-4-38l-3 11M54-52l-3.4 13M-30 14l-3.4 13M58 14l-3 12M12 20l-3 11" stroke="#f2fbff" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />

    {/* A onda que quebra na frente do pente. */}
    <path d="M-72 56C-60 46-48 48-42 56C-36 62-26 60-22 55C-14 46 0 48 6 56C12 62 22 60 26 54C34 44 50 46 56 54C62 58 68 54 74 48V74H-72Z" fill="url(#medal-nureOnna-sea)" />
    <path d="M-72 56C-60 46-48 48-42 56C-36 62-26 60-22 55C-14 46 0 48 6 56C12 62 22 60 26 54C34 44 50 46 56 54C62 58 68 54 74 48" fill="none" stroke="#9fd3e6" strokeWidth={4.4} strokeLinecap="round" /><path d="M-72 54.6C-60 44.6-48 46.6-42 54.6C-36 60.6-26 58.6-22 53.6C-14 44.6 0 46.6 6 54.6C12 60.6 22 58.6 26 52.6C34 42.6 50 44.6 56 52.6C62 56.6 68 52.6 74 46.6" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />
    <path d="M-58 64Q-46 58-34 65M-18 63Q-6 57 4 64M30 63Q42 55 54 63" fill="none" stroke="#7cc4dc" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
    {[[-26, 49, 1.8], [-20, 45.6, 1.3], [22, 48, 1.9], [28, 43.6, 1.3], [58, 46, 1.7], [-48, 42, 1.4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" />)}
  </>
)
