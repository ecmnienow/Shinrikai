const KNIT = [-24, -20, -15.6, -11, -6, -1, 3.4]

/** Jizō de pedra com o gorro e o babador que as mães costuram: a mesma figura serve ao grande e ao pequeno. */
const Jizo = () => (
  <g>
    <path d="M-10-12C-24-11-33-3-35 10C-38 26-37 40-39 52H19C17 40 18 26 15 10C13-3 4-11-10-12Z" fill="#060a1c" opacity={0.45} transform="translate(3.6 4)" />
    {/* Manto: massa única e as dobras que caem dos braços postos. */}
    <path d="M-10-12C-24-11-32-3-34 10C-37 26-36 38-38 50H18C16 38 17 26 14 10C12-3 4-11-10-12Z" fill="url(#medal-ubume-stone)" stroke="#23273c" strokeWidth={0.9} />
    <path d="M6-8C12-2 13 4 14 10C17 26 16 38 18 50H2C6 36 8 20 6-8Z" fill="#1d2140" opacity={0.42} /><path d="M-26-5C-33 4-34 20-34 34L-35 49H-29C-29 34-30 16-22-2Z" fill="#fff" opacity={0.42} />
    <path d="M-29 16C-26 28-18 34-10 34C-2 34 6 28 9 16C10 30 6 42-10 43C-26 42-30 30-29 16Z" fill="#4c5270" opacity={0.5} />
    <path d="M-28 17C-25 28-18 33-10 33C-2 33 5 28 8 17M-30 26C-27 38-18 42-10 42C-2 42 7 38 10 26M-22 41L-24 50M-10 43V50M2 41L4 50M-32 38L-33 49M12 36L13 49" fill="none" stroke="#3a3f5c" strokeWidth={1.1} strokeLinecap="round" opacity={0.75} /><path d="M-29 18C-26 29-19 34.4-10 34.4M-31 27C-28 39-19 43.4-10 43.4" fill="none" stroke="#fff" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />

    {/* Babador vermelho, de pano grosso, com o viés branco. */}
    <path d="M-28-9C-33 4-28 17-10 19C8 17 13 4 8-9Q-10 2-28-9Z" fill="#160a18" opacity={0.4} transform="translate(1 2)" /><path d="M-28-9C-33 4-28 17-10 19C8 17 13 4 8-9Q-10 2-28-9Z" fill="url(#medal-ubume-red)" stroke="#5c0d12" strokeWidth={0.8} />
    <path d="M-29.6 1C-30 11-24 17-10 18C4 17 10 11 9.6 1" fill="none" stroke="#fdf0e6" strokeWidth={2.4} strokeLinecap="round" /><path d="M-29.6 2.4C-30 12-24 18.2-10 19C4 18.2 10 12 9.6 2.4" fill="none" stroke="#8a2a2a" strokeWidth={0.6} opacity={0.7} />
    <path d="M-23-5Q-24 4-20 11M-15-2Q-16 4-14 9M4-5Q5 4 1 11" fill="none" stroke="#6d1015" strokeWidth={1.1} strokeLinecap="round" opacity={0.6} /><path d="M-26-6Q-28 2-25 9" fill="none" stroke="#ff9a80" strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />

    {/* Mãos postas. */}
    <path d="M-10 2.6C-7 5-5.4 11-4.4 16L-2 24Q-6 28-10 28Q-14 28-18 24L-15.6 16C-14.6 11-13 5-10 2.6Z" fill="#12142a" opacity={0.4} transform="translate(1.6 1.6)" /><path d="M-10 2.6C-7 5-5.4 11-4.4 16L-2 24Q-6 28-10 28Q-14 28-18 24L-15.6 16C-14.6 11-13 5-10 2.6Z" fill="url(#medal-ubume-stone)" stroke="#23273c" strokeWidth={0.7} />
    <path d="M-10 3.4V27M-12.4 9L-13.6 17M-7.6 9L-6.4 17" fill="none" stroke="#3a3f5c" strokeWidth={0.8} strokeLinecap="round" /><path d="M-11 5C-13.4 9-14.6 14-16.4 22" fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />

    {/* Cabeça: orelhas compridas, rosto cheio, olhos fechados e o sorriso leve. */}
    <path d="M-20-14Q-10-6 0-14L-2-8Q-10-4-18-8Z" fill="#23273c" opacity={0.6} />
    <path d="M-25-33Q-31-33-30-25Q-29.4-17-26-15Q-23-16-24-22ZM5-33Q11-33 10-25Q9.4-17 6-15Q3-16 4-22Z" fill="url(#medal-ubume-stone)" stroke="#23273c" strokeWidth={0.8} /><path d="M-27.4-29Q-28.6-22-26-18M7.6-29Q8.4-22 6-18" fill="none" stroke="#4c5270" strokeWidth={0.9} strokeLinecap="round" />
    <path d="M-10-49C1-49 7.4-41 7.2-30C7-19 0-10.4-10-10.4C-20-10.4-27-19-27.2-30C-27.4-41-21-49-10-49Z" fill="url(#medal-ubume-stone)" stroke="#23273c" strokeWidth={0.9} />
    <path d="M0-46C5-41 7.4-36 7.2-30C7-19 0-10.4-10-10.4C-1-16 3-30 0-46Z" fill="#23274a" opacity={0.36} /><path d="M-24-32C-24-23-20-16-14-13" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
    <path d="M-21-28.6Q-16.6-31.6-12.8-28.8M-7.2-28.8Q-3.4-31.6 1-28.6" fill="none" stroke="#4c5270" strokeWidth={1.1} strokeLinecap="round" /><path d="M-20.6-24.6Q-16.6-20.8-12.6-24.2M-7.4-24.2Q-3.4-20.8 0.6-24.6" fill="none" stroke="#1c2036" strokeWidth={1.7} strokeLinecap="round" />
    <path d="M-10.6-26Q-12.4-21-11.6-20Q-10-19-8.4-20" fill="none" stroke="#3a3f5c" strokeWidth={1} strokeLinecap="round" /><path d="M-14-16.4Q-10-13.6-6-16.4" fill="none" stroke="#1c2036" strokeWidth={1.4} strokeLinecap="round" />
    <ellipse cx={-18} cy={-19} rx={3} ry={1.7} fill="#f08a80" opacity={0.3} /><ellipse cx={-2.4} cy={-19} rx={3} ry={1.7} fill="#d96a68" opacity={0.3} />

    {/* Gorro de tricô, com a barra dobrada. */}
    <path d="M-28-34C-29-51-20-59-10-59C0-59 9-51 8-34Q-10-42-28-34Z" fill="url(#medal-ubume-red)" stroke="#5c0d12" strokeWidth={0.8} />
    <path d="M-20-54Q-24-46-24-38M-14-57.6Q-17-48-17-40M-6-57.6Q-3-48-3-40M0-54Q4-46 4-38M-10-58V-40.6" fill="none" stroke="#7d1218" strokeWidth={1} opacity={0.6} /><path d="M-23-50Q-18-57-10-57.4" fill="none" stroke="#ffb09a" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} />
    <path d="M-29.4-35.6Q-10-45 9.4-35.6L9-28.6Q-10-38-29-28.6Z" fill="#c92a28" stroke="#5c0d12" strokeWidth={0.8} strokeLinejoin="round" /><path d="M-28.8-34.4Q-20-39-10-39.6" fill="none" stroke="#ff9a80" strokeWidth={1.3} strokeLinecap="round" />
    <path d={KNIT.map((x) => `M${x} ${-39.4 + ((x + 10) ** 2) / 72}L${x * 0.98} ${-33 + ((x + 10) ** 2) / 80}`).join('')} stroke="#7d1218" strokeWidth={0.9} opacity={0.65} />
  </g>
)

/** Pás do cata-vento: a face lisa e a dobra que pega a luz. */
const BLADES = [['#e8402f', '#ff9a7c'], ['#ffc93a', '#fff0a8'], ['#f2f6ff', '#ffffff'], ['#e8402f', '#ff9a7c'], ['#ffc93a', '#fff0a8'], ['#f2f6ff', '#ffffff']]

const Leaf = ({ x, y, turn, fill, light }: { x: number; y: number; turn: number; fill: string; light: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cy={1.6} rx={10} ry={2.8} fill="none" stroke="#a9c4f0" strokeWidth={0.7} opacity={0.7} /><ellipse cy={1.8} rx={7} ry={1.8} fill="#050a1c" opacity={0.5} />
    <g transform={`rotate(${turn}) scale(1 0.62)`}><path d="M-8 0Q-3-6 3-5Q8-3 9 0Q8 3 3 5Q-3 6-8 0Z" fill={fill} /><path d="M-8 0Q-3-6 3-5Q8-3 9 0Z" fill={light} /><path d="M-11 0H8M-3 0L0-4M2 0L5-3.4M-3 0L0 4M2 0L5 3.4" stroke="#6d2a10" strokeWidth={0.7} fill="none" /></g>
  </g>
)

/** Jizō grande e pequeno à beira do vau, com o cata-vento, as folhas no rio e os vaga-lumes. */
export const UbumeEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-ubume-stone" x1={0} y1={0} x2={0.9} y2={1}>
        <stop offset={0} stopColor="#f3f4f8" /><stop offset={0.4} stopColor="#b9bdcc" /><stop offset={0.75} stopColor="#7d8299" /><stop offset={1} stopColor="#454a66" />
      </linearGradient>
      <linearGradient id="medal-ubume-red" x1={0} y1={0} x2={0.9} y2={1}>
        <stop offset={0} stopColor="#ff6a50" /><stop offset={0.45} stopColor="#d42a28" /><stop offset={1} stopColor="#7d0f1a" />
      </linearGradient>
      <radialGradient id="medal-ubume-firefly">
        <stop offset={0} stopColor="#fdffd0" /><stop offset={0.22} stopColor="#e2f56a" stopOpacity={0.85} /><stop offset={1} stopColor="#c8e040" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="medal-ubume-river" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#7d9ad8" /><stop offset={0.35} stopColor="#34508f" /><stop offset={1} stopColor="#0a1230" />
      </linearGradient>
    </defs>
    {/* Morros na névoa da outra margem. */}
    <circle cx={-6} cy={-14} r={54} fill="#ffe7b8" opacity={0.14} /><circle cx={-6} cy={-14} r={42} fill="#ffe7b8" opacity={0.18} />
    <path d="M-72 6Q-54-14-38-2Q-22-16-4 0Q16-18 36-4Q54-16 74 4V50H-72Z" fill="#26366d" opacity={0.75} /><path d="M-72 22Q-50 8-30 20Q0 8 30 20Q52 8 74 20V52H-72Z" fill="#182452" /><path d="M-72 30Q-40 22-8 28T74 26V38H-72Z" fill="#b8c8f0" opacity={0.22} />
    {/* Susuki em pluma na margem. */}
    {[[-48, 44, -10, 1], [-58, 46, -22, 0.86], [-42, 46, 4, 0.74], [60, 46, 16, 0.7]].map(([x, y, turn, size]) => (
      <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
        <path d="M0 0Q-1-28-3-46" fill="none" stroke="#8a9a68" strokeWidth={1.4} /><path d="M0 0Q-10-16-20-20M0 0Q8-14 14-22" fill="none" stroke="#5f7450" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M-2-40Q-9-48-11-58Q-8-55-6.6-53Q-10-62-9-70Q-6-64-4.6-60Q-6-70-2-78Q-1-70-1-62Q1-68 4-71Q4-63 2-56Q4-58 6-59Q5-48-2-40Z" fill="#b7a98e" /><path d="M-2-40Q-9-48-11-58Q-8-55-6.6-53Q-10-62-9-70Q-6-64-4.6-60Q-6-70-2-78Q-4-60-2-40Z" fill="#fff4dc" /><path d="M-2-42Q-4-60-2-74M-2.6-48L-7-56M-3-54L-7-64M-2-52L3-62" fill="none" stroke="#8a7a60" strokeWidth={0.7} opacity={0.7} />
      </g>
    ))}

    <path d="M-74 46Q-40 40 0 44T74 42V74H-74Z" fill="url(#medal-ubume-river)" /><path d="M-66 50H-54M-52 60H-42M56 50H66M42 60H56M-20 66.4H-14" stroke="#c3d6fa" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />

    {/* Cata-vento fincado ao lado do pequeno. */}
    <path d="M44.6-22L49 50" stroke="#2a1410" strokeWidth={3.2} /><path d="M44.2-22L48.4 50" stroke="#d9a868" strokeWidth={1.7} />
    <g transform="translate(44-22)">
      <circle cx={2} cy={3.6} r={16} fill="#060a1c" opacity={0.3} />
      {BLADES.map(([fill, light], i) => (
        <g key={i} transform={`rotate(${i * 60 - 14})`}>
          <path d="M0 0C-6-6-6-14 1-19C9-19 13-14 12-8C9-9 4-6 0 0Z" fill={fill} stroke="#3a1a20" strokeWidth={0.6} strokeLinejoin="round" /><path d="M1-19C9-19 13-14 12-8C10-12 5-15 0-14Q-1-17 1-19Z" fill={light} /><path d="M0-1C-4-7-3-12 0-14" fill="none" stroke="#7a2a30" strokeWidth={0.7} opacity={0.55} />
        </g>
      ))}
      <circle r={3} fill="#c98a22" stroke="#4a2408" strokeWidth={0.6} /><circle cx={-0.8} cy={-0.9} r={1.2} fill="#fff0b0" />
    </g>

    {/* Pedra da margem, com musgo, e os dois Jizō encostados. */}
    <path d="M-52 52Q-52 47-40 46.6L38 46Q52 46 54 51Q54 55 46 56H-42Q-52 57-52 52Z" fill="#2c3150" stroke="#12152c" strokeWidth={0.8} /><path d="M-49 50Q-46 47.4-38 47.2L38 46.8Q47 47 50 49.6Q20 53-10 52Q-34 52-49 50Z" fill="#8a90aa" /><path d="M-47 49.6Q-42 46.6-34 48Q-28 45.6-22 48Q-30 52-47 49.6ZM20 49Q28 46 36 48Q44 46.6 48 49.4Q34 52 20 49Z" fill="#7fa058" />
    <path d="M-50 57Q-20 60 6 58T52 57" fill="none" stroke="#dbe7ff" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
    <Jizo />
    <g transform="translate(33 22) rotate(-5) scale(0.56)"><Jizo /></g>

    <Leaf x={-29} y={61} turn={-14} fill="#c2541c" light="#ffb04a" /><Leaf x={-4} y={61.6} turn={12} fill="#a8321c" light="#f0704a" /><Leaf x={25} y={61} turn={8} fill="#b97a14" light="#ffd860" />
    {[[-46, -22, 9], [-52, 14, 7], [19, -46, 8], [22, -14, 5.6]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="url(#medal-ubume-firefly)" /><circle cx={x} cy={y} r={1.3} fill="#fffff0" /></g>)}
  </>
)
