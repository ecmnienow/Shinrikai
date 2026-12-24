/** Nigōki: a asa de membrana aberta em leque sobre os dois reatores azuis, no ombro e no joelho. */

type Point = [number, number]

const WRIST: Point = [-42, -40]
/** Dedos da asa: [curva, ponta]. O último é a barra presa ao flanco. */
const FINGERS: [Point, Point][] = [[[-14, -82], [22, -94]], [[16, -72], [68, -69]], [[34, -52], [95, -26]], [[32, -26], [91, 17]], [[-6, -8], [42, 30]]]

/** Barra que afina até a ponta, pelos dois lados da curva. */
const spar = ([cx, cy]: Point, [tx, ty]: Point, width: number) => {
  const [x, y] = WRIST
  const length = Math.hypot(tx - x, ty - y)
  const [nx, ny] = [(-(ty - y) / length) * width, ((tx - x) / length) * width]
  return `M${x + nx} ${y + ny}Q${cx + nx * 0.7} ${cy + ny * 0.7} ${tx} ${ty}Q${cx - nx * 0.7} ${cy - ny * 0.7} ${x - nx} ${y - ny}Z`
}

/** Ponto a t da curva do dedo. */
const along = ([c, tip]: [Point, Point], t: number) => WRIST.map((w, i) => (1 - t) ** 2 * w + 2 * t * (1 - t) * c[i] + t * t * tip[i]) as Point

const PANELS = FINGERS.slice(1).map((lower, i) => {
  const upper = FINGERS[i]
  const [[a, b], [c, d]] = [upper[1], lower[1]]
  const [mx, my] = [((a + c) / 2) * 0.72 + WRIST[0] * 0.28, ((b + d) / 2) * 0.72 + WRIST[1] * 0.28]
  const belly = [(a + 2 * mx + c) / 4, (b + 2 * my + d) / 4]
  return {
    skin: `M${WRIST}Q${upper[0]} ${upper[1]}Q${mx} ${my} ${lower[1]}Q${lower[0]} ${WRIST}Z`,
    fold: `M${WRIST}Q${(upper[0][0] + lower[0][0]) / 2} ${(upper[0][1] + lower[0][1]) / 2} ${belly}Q${(belly[0] + mx + c) / 3 + 2} ${(belly[1] + my + d) / 3 + 1} ${lower[1]}Q${lower[0]} ${WRIST}Z`,
    seams: [0.45, 0.72].map((t) => `M${along(upper, t)}Q${along([[(upper[0][0] + lower[0][0]) / 2, (upper[0][1] + lower[0][1]) / 2], belly as Point], t * 0.92)} ${along(lower, t)}`).join(''),
    hem: `M${upper[1]}Q${mx} ${my} ${lower[1]}`,
  }
})

/** Reator: anel aparafusado, garganta funda e o rotor sobre a luz azul. */
const Reactor = ({ x, y, scale }: { x: number; y: number; scale: number }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <circle cx={2} cy={3} r={27} fill="#02050b" opacity={0.6} />
    <circle r={26} fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={1} />
    {Array.from({ length: 8 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 45 + 22.5})`}><path d="M-9.6-21.4L-8-26.4H8L9.6-21.4Q0-24.6-9.6-21.4Z" fill="#05080e" opacity={0.35} /><circle cy={-23} r={1.5} fill="#10151f" /><circle cx={-0.4} cy={-23.4} r={0.6} fill="#e8eef8" /></g>
    ))}
    <circle r={20} fill="#04070d" /><circle r={18.4} fill="url(#medal-cyberDragonII-core)" />
    {Array.from({ length: 14 }, (_, i) => (
      <g key={i} transform={`rotate(${(i * 360) / 14})`}>
        <path d="M-1.8-6C2.4-9 4.6-13.6 3.2-18.2L-1.6-18.4C0.6-13.6-0.6-9.6-3.4-6.4Z" fill="#0b1c3c" /><path d="M-1.8-6C2.4-9 4.6-13.6 3.2-18.2L1.8-18.3C2.8-13.6 1-9.4-2.4-6.2Z" fill="#c8e4ff" opacity={0.85} />
      </g>
    ))}
    <circle r={6.6} fill="#0a1a38" /><circle r={5.2} fill="url(#medal-cyberDragonII-hub)" /><circle cx={-1.6} cy={-1.8} r={1.6} fill="#fff" />
    <path d="M-23.6-8A25 25 0 0 1 3-24.8" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.95} /><path d="M17.6 6A18.6 18.6 0 0 1-6 17.6" fill="none" stroke="#9fd0ff" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
  </g>
)

export const CyberDragonIIEmblem = () => (
  <>
    <defs>
      <radialGradient id="medal-cyberDragonII-membrane" gradientUnits="userSpaceOnUse" cx={-30} cy={-24} r={128}>
        <stop offset={0} stopColor="#8fb6ff" /><stop offset={0.28} stopColor="#5560c8" /><stop offset={0.62} stopColor="#332f7c" /><stop offset={1} stopColor="#1a173f" />
      </radialGradient>
      <linearGradient id="medal-cyberDragonII-spar" gradientUnits="userSpaceOnUse" x1={-40} y1={-70} x2={40} y2={20}>
        <stop offset={0} stopColor="#f3f6fb" /><stop offset={0.5} stopColor="#a4adbd" /><stop offset={1} stopColor="#545d70" />
      </linearGradient>
      <linearGradient id="medal-cyberDragonII-plate" x1={0} y1={0} x2={1} y2={1}>
        <stop offset={0} stopColor="#f0f3f8" /><stop offset={0.4} stopColor="#9da6b6" /><stop offset={1} stopColor="#333b4b" />
      </linearGradient>
      <linearGradient id="medal-cyberDragonII-hull" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#39435a" /><stop offset={1} stopColor="#080b13" /></linearGradient>
      <radialGradient id="medal-cyberDragonII-core">
        <stop offset={0.2} stopColor="#d9f1ff" /><stop offset={0.55} stopColor="#3f9bff" /><stop offset={1} stopColor="#0b3aa8" />
      </radialGradient>
      <radialGradient id="medal-cyberDragonII-hub" cx={0.35} cy={0.3} r={0.8}><stop offset={0} stopColor="#ffffff" /><stop offset={0.5} stopColor="#8ec8ff" /><stop offset={1} stopColor="#1d5bd6" /></radialGradient>
      <radialGradient id="medal-cyberDragonII-glow"><stop offset={0} stopColor="#5fb0ff" stopOpacity={0.85} /><stop offset={1} stopColor="#2f86ff" stopOpacity={0} /></radialGradient>
      <clipPath id="medal-cyberDragonII-body"><circle r={70} /></clipPath>
    </defs>
    {PANELS.map(({ skin }) => <path key={skin} d={skin} fill="#03060e" opacity={0.45} transform="translate(5 7)" />)}
  </>
)

export const CyberDragonIIOver = () => (
  <>
    {/* Membrana: cada pano esticado entre dois dedos, com a dobra na sombra. */}
    {PANELS.map(({ skin, fold, seams, hem }) => (
      <g key={skin}>
        <path d={skin} fill="url(#medal-cyberDragonII-membrane)" stroke="#0d0b26" strokeWidth={0.8} />
        <path d={fold} fill="#0b0a24" opacity={0.45} />
        <path d={seams} fill="none" stroke="#a9b6ff" strokeWidth={0.8} opacity={0.45} /><path d={hem} fill="none" stroke="#b9c6ff" strokeWidth={1.3} opacity={0.75} />
      </g>
    ))}
    {FINGERS.map(([curve, tip], i) => {
      const [kx, ky] = along([curve, tip], 0.5)
      return (
        <g key={tip[0]}>
          <path d={spar(curve, tip, 5)} fill="#04060d" opacity={0.5} transform="translate(1.6 2.4)" /><path d={spar(curve, tip, 4.6)} fill="url(#medal-cyberDragonII-spar)" stroke="#0a0e16" strokeWidth={0.8} />
          <path d={`M${WRIST}Q${curve} ${tip}`} fill="none" stroke="#2b3345" strokeWidth={0.9} opacity={0.75} />
          {i < 4 && (
            <g transform={`translate(${kx} ${ky}) rotate(${(Math.atan2(tip[1] - WRIST[1], tip[0] - WRIST[0]) * 180) / Math.PI})`}>
              <path d="M-7-4.6L6-3.8L8 0L6 3.8L-7 4.6L-9 0Z" fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={0.8} /><path d="M-4-1.6L4-1.2V1.2L-4 1.6Z" fill="#3f9bff" />
            </g>
          )}
        </g>
      )
    })}

    {/* Antebraço com o pistão e a garra do polegar. */}
    <path d="M-43-46C-50-54-58-60-68-62C-62-54-56-46-51-37Z" fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={0.8} /><path d="M-66-61C-59-56-53-49-49-41L-51-37C-56-46-62-54-66-61Z" fill="#1c2232" opacity={0.7} />
    <path d="M-53-36L-60 6L-46 12L-31-32Z" fill="#04060d" opacity={0.5} transform="translate(3 3)" /><path d="M-53-36L-60 6L-46 12L-31-32Z" fill="url(#medal-cyberDragonII-hull)" stroke="#070a11" strokeWidth={0.9} />
    <path d="M-52-32L-57-2L-50 0L-43-31Z" fill="url(#medal-cyberDragonII-plate)" /><path d="M-40-27L-45-7" stroke="#0a0e16" strokeWidth={6} strokeLinecap="round" /><path d="M-40-27L-43-15" stroke="#8e98aa" strokeWidth={4.4} /><path d="M-43-16L-46 2" stroke="#e6ecf6" strokeWidth={2.4} />
    <path d="M-54-20L-45-19M-55.6-10L-47-9" stroke="#2b3345" strokeWidth={1} /><path d="M-52-32L-57-2" stroke="#fff" strokeWidth={1.1} opacity={0.9} />
    <path d="M-54-44L-44-51L-33-46L-30-35L-38-28L-50-30Z" fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={0.9} /><circle cx={-42} cy={-39.4} r={5.4} fill="#10151f" /><circle cx={-42} cy={-39.4} r={3.4} fill="url(#medal-cyberDragonII-hub)" /><path d="M-53-43.6L-44-50L-34-45.6" fill="none" stroke="#fff" strokeWidth={1.1} opacity={0.9} />

    {/* Corpo: casco negro e as placas cinza por cima, do peito à coxa. */}
    <g clipPath="url(#medal-cyberDragonII-body)">
      <path d="M-76 12L-58 0C-46-12-26-14-8-8L14 8L46 22L64 42L66 80H-76Z" fill="url(#medal-cyberDragonII-hull)" />
      {['M-76 14L-58-1L-44 2L-50 20L-76 32Z', 'M-76 36L-51 24L-46 38L-54 48L-72 56Z', 'M-70 60L-52 51L-40 56L-38 80H-70Z', 'M6 6L22 11L47 23L38 32L12 24Z', 'M20 66L50 62L56 84H18Z', 'M-33 55L-12 60L14 57L12 66L-10 69L-30 64Z', 'M-28 67L-10 71L12 68V80H-26Z'].map((d) => (
        <g key={d}><path d={d} fill="#02040a" opacity={0.7} transform="translate(1.6 2.4)" /><path d={d} fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={0.8} /></g>
      ))}
      <path d="M-75 14L-58 0L-45 3M-75 36.6L-52 25.4M-69 60.4L-52 52.4M7 7L22 12L45 23" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinecap="round" opacity={0.9} />
      <path d="M-64 14L-53 9M-65 20L-55 15M-66 43L-54 37M26 18L34 21.6" stroke="#1a2130" strokeWidth={1.7} strokeLinecap="round" /><circle cx={16} cy={14} r={1.2} fill="#1a2130" /><circle cx={-60} cy={6} r={1.2} fill="#1a2130" />
      {/* Ombreira: três lâminas que abraçam o reator. */}
      {['M-58 10C-55-10-34-20-12-15C6-11 16 0 19 14L11 17C7 4-4-5-18-5C-34-5-44 5-46 19Z', 'M-46-6C-38-15-26-18-12-15L-16-6C-26-6-34-3-40 3Z', 'M-6-13.6C6-10 15-1 19 14L11 17C9 8 3 1-6-3Z'].map((d) => <path key={d} d={d} fill="url(#medal-cyberDragonII-plate)" stroke="#0a0e16" strokeWidth={0.9} />)}
      <path d="M-57 8C-54-9-34-19-12-14C-2-12 6-7 11-1" fill="none" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" opacity={0.95} /><path d="M-30-11L-22-12.6M2-7L8-2" stroke="#3f9bff" strokeWidth={2.4} strokeLinecap="round" />
      {/* Pistão da coxa, do ombro ao joelho. */}
      <path d="M4 42L28 52" stroke="#04060d" strokeWidth={11} /><path d="M2 41L18 48" stroke="#7d879a" strokeWidth={8.6} /><path d="M3 38.4L18.6 45.2" stroke="#e6ecf6" strokeWidth={1.8} /><path d="M17 47.6L30 53" stroke="#d6deeb" strokeWidth={4.6} /><path d="M-10 60L30 60L20 80H-20Z" fill="#0a0e18" opacity={0.7} />
      <circle cx={-16} cy={27} r={42} fill="url(#medal-cyberDragonII-glow)" opacity={0.55} /><circle cx={40} cy={48} r={28} fill="url(#medal-cyberDragonII-glow)" opacity={0.5} />
    </g>
    <Reactor x={40} y={47} scale={0.64} />
    <Reactor x={-17} y={27} scale={1.04} />
  </>
)
