/** Cabeça do mecha ashigaru sob o jingasa, o olho aceso no trilho e o sashimono da unidade atrás. */

/** Gomos do jingasa, do alto à aba: [x e y na aba, x e y na aba seguinte, cor]. */
const PANELS: [number, number, number, number, string][] = [
  [-71, -12, -53, -8.4, '#93a5bd'], [-53, -8.4, -33, -5.4, '#c3d2e4'], [-33, -5.4, -8, -4, '#8d9fb8'], [-8, -4, 17, -5.4, '#62728b'], [17, -5.4, 37, -8.4, '#3f4b60'], [37, -8.4, 55, -12, '#262f3f'],
]

/** Lâminas da ombreira, de cima para baixo. */
const LAMES = [34, 45, 56, 67]

/** Brasão da unidade: o olho dentro do disco. */
const Crest = ({ x, y, r, ground, ink }: { x: number; y: number; r: number; ground: string; ink: string }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 10})`}>
    <circle r={10} fill={ground} /><path d="M-8 0Q0-7.4 8 0Q0 7.4-8 0Z" fill={ink} /><circle r={2.9} fill={ground} /><circle r={1.2} fill={ink} />
  </g>
)

/** Ombreira (sode) amarrada com cordão vermelho. */
const Sode = ({ side }: { side: number }) => (
  <g transform={`translate(-8 0) scale(${side} 1)`}>
    <path d="M30 32L74 28V84H34Z" fill="#05080c" opacity={0.6} transform="translate(-2 3)" />
    {LAMES.map((y, i) => (
      <g key={y}>
        <path d={`M${32 + i} ${y}L78 ${y - 6}V${y + 7}L${34 + i} ${y + 11}Z`} fill={side < 0 ? 'url(#medal-hitotsume-plate)' : 'url(#medal-hitotsume-shade)'} stroke="#0a0e15" strokeWidth={0.9} />
        <path d={`M${33 + i} ${y + 1}L78 ${y - 5}`} stroke={side < 0 ? '#eaf2fc' : '#9fb0c8'} strokeWidth={1.1} opacity={0.8} />
        {[38, 45, 52, 59, 66].map((x) => <path key={x} d={`M${x + i * 0.6} ${y + 3 - (x - 32) * 0.13}l3.4 6.6M${x + 3.4 + i * 0.6} ${y + 2.6 - (x - 32) * 0.13}l-3.4 6.8`} stroke="#6d0f14" strokeWidth={2.2} />)}
        {[38, 45, 52, 59, 66].map((x) => <path key={x} d={`M${x + i * 0.6} ${y + 3 - (x - 32) * 0.13}l3.4 6.6M${x + 3.4 + i * 0.6} ${y + 2.6 - (x - 32) * 0.13}l-3.4 6.8`} stroke={side < 0 ? '#ff5a48' : '#d2332c'} strokeWidth={1.2} />)}
      </g>
    ))}
  </g>
)

export const HitotsumeEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-hitotsume-plate" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#b9c9dd" /><stop offset={0.45} stopColor="#66778f" /><stop offset={1} stopColor="#2a3445" /></linearGradient>
      <linearGradient id="medal-hitotsume-shade" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#5d6d85" /><stop offset={1} stopColor="#161d28" /></linearGradient>
      <linearGradient id="medal-hitotsume-flag" gradientUnits="userSpaceOnUse" x1={34} y1={-70} x2={66} y2={-50}><stop offset={0} stopColor="#f2503f" /><stop offset={0.35} stopColor="#c4281f" /><stop offset={0.6} stopColor="#e23f32" /><stop offset={1} stopColor="#7d1212" /></linearGradient>
      <linearGradient id="medal-hitotsume-cone" gradientUnits="userSpaceOnUse" x1={-8} y1={-72} x2={-8} y2={0}><stop offset={0} stopColor="#0a0e16" stopOpacity={0.55} /><stop offset={0.35} stopColor="#0a0e16" stopOpacity={0} /><stop offset={0.8} stopColor="#0a0e16" stopOpacity={0} /><stop offset={1} stopColor="#0a0e16" stopOpacity={0.5} /></linearGradient>
      <radialGradient id="medal-hitotsume-eye" cx={0.42} cy={0.4} r={0.65}><stop offset={0} stopColor="#ffffff" /><stop offset={0.4} stopColor="#ffc9bd" /><stop offset={0.65} stopColor="#ff2e3e" /><stop offset={1} stopColor="#8a0614" /></radialGradient>
      <radialGradient id="medal-hitotsume-glow"><stop offset={0} stopColor="#ff5a5f" stopOpacity={0.95} /><stop offset={0.4} stopColor="#ff2e3e" stopOpacity={0.45} /><stop offset={1} stopColor="#ff2e3e" stopOpacity={0} /></radialGradient>
      <radialGradient id="medal-hitotsume-brass" cx={0.35} cy={0.3} r={0.8}><stop offset={0} stopColor="#fff3bf" /><stop offset={0.5} stopColor="#dda743" /><stop offset={1} stopColor="#6a4210" /></radialGradient>
    </defs>

    {/* Fachos da colônia e a sombra do conjunto no esmalte. */}
    <path d="M-74-70L-30-74L-6 20ZM74-20L70 30L-6 20Z" fill="#eaf6d8" opacity={0.12} /><path d="M-66-4L62-4L74 74H-74Z" fill="#060905" opacity={0.45} />
    {/* Peito de lâminas entre as duas ombreiras. */}
    <path d="M-44 44H28L36 80H-52Z" fill="url(#medal-hitotsume-shade)" stroke="#0a0e15" strokeWidth={1} /><path d="M-46 56H30M-48 66H33" stroke="#0a0e15" strokeWidth={1.4} /><path d="M-45 57.4H-10M-47 67.4H-14" stroke="#9fb0c8" strokeWidth={0.9} opacity={0.7} />
    <Sode side={1} /><Sode side={-1} />
  </>
)

export const HitotsumeOver = () => (
  <>
    {/* Sashimono: haste, travessa e o pano com o brasão. */}
    <path d="M37-78C46-81 54-75 65-79C63-60 66-40 63-8C54-4 46-9 37-5Z" fill="#05080c" opacity={0.45} transform="translate(3 4)" />
    <path d="M36-79C46-82 54-76 64-80C62-60 65-40 62-8C54-4 46-9 36-5Z" fill="url(#medal-hitotsume-flag)" stroke="#4a0a0a" strokeWidth={0.8} /><path d="M44-79.6C42-60 45-40 43-7M56-78C54-58 58-40 55-6" fill="none" stroke="#5a0c0c" strokeWidth={2} opacity={0.35} /><path d="M39-78C38-60 40-44 39-30" fill="none" stroke="#ffb09c" strokeWidth={1.2} opacity={0.7} strokeLinecap="round" />
    <path d="M34-88V20" stroke="#0a0e15" strokeWidth={4} /><path d="M33.6-88V20" stroke="#c9a25a" strokeWidth={2.2} /><path d="M32-81.4L67-82.6" stroke="#0a0e15" strokeWidth={3.8} strokeLinecap="round" /><path d="M32-81.8L66-83" stroke="#c9a25a" strokeWidth={2} strokeLinecap="round" /><circle cx={33.8} cy={-89.6} r={2.8} fill="url(#medal-hitotsume-brass)" stroke="#3a2208" strokeWidth={0.6} />
    {[-70, -52, -34].map((y) => <path key={y} d={`M32 ${y}H37.4`} stroke="#f7ead0" strokeWidth={2.2} />)}
    <Crest x={50.4} y={-61} r={10.4} ground="#fbf3e2" ink="#7d1212" />

    {/* Cabeça: casco escuro, visor em rasgo e a máscara menpō. */}
    <path d="M-54-10H38L36 18L27 38L10 50H-26L-43 38L-52 18Z" fill="#05080c" opacity={0.6} transform="translate(3 4)" /><path d="M-54-10H38L36 18L27 38L10 50H-26L-43 38L-52 18Z" fill="#1c2430" stroke="#070a10" strokeWidth={1.1} />
    <path d="M-52 16L-46 20L-38 37L-24 47L-26 50L-43 38Z" fill="#8d9fb8" /><path d="M36 16L30 20L22 37L8 47L10 50L27 38Z" fill="#303b4c" />
    <path d="M-49 0H33L32 18H-48Z" fill="#04060a" /><path d="M-48 1.6H32M-47.4 17H31.6" stroke="#5a6a82" strokeWidth={1.4} /><path d="M-47 5H31M-47 13.4H31" stroke="#8fa0b8" strokeWidth={1.1} opacity={0.75} />
    {[-44, -38, -32, 2, 8, 14, 20, 26].map((x) => <path key={x} d={`M${x} 5.4V13`} stroke="#2c3748" strokeWidth={1.4} />)}
    {/* Carro da lente no trilho. */}
    <circle cx={-15} cy={9} r={30} fill="url(#medal-hitotsume-glow)" /><path d="M-27 2.4H-3L-1 6V12.4L-3 16H-27L-29 12.4V6Z" fill="#36435a" stroke="#070a10" strokeWidth={0.9} /><path d="M-26.4 3.4H-4" stroke="#c3d2e4" strokeWidth={0.9} opacity={0.85} />
    <circle cx={-15} cy={9.2} r={8.6} fill="#0a0306" /><circle cx={-15} cy={9.2} r={7.2} fill="url(#medal-hitotsume-eye)" /><circle cx={-17.4} cy={6.6} r={1.9} fill="#fff" /><path d="M-9.6 12A6.4 6.4 0 0 1-15 15.4" fill="none" stroke="#ffd0c8" strokeWidth={0.9} strokeLinecap="round" />
    <path d="M-46 8.6L30 9.6" stroke="#ff8a86" strokeWidth={1} opacity={0.6} /><path d="M-38 1L-46 17M14 1L4 17M20 1L10 17" stroke="#dbe9fa" strokeWidth={1.6} opacity={0.14} />

    {/* Menpō: aresta do nariz, bochechas em facetas e as fendas de respiro. */}
    <path d="M-47 20H-15L-8 26V47H-23L-38 36Z" fill="#a3b4cb" /><path d="M31 20H-1L-8 26V47H7L22 36Z" fill="#46536a" /><path d="M-15 20H-1L2 33L-8 40L-18 33Z" fill="#c9d7e8" /><path d="M-8 20H-1L2 33L-8 40Z" fill="#5d6d85" />
    <path d="M-47 20H-15L-20 27L-42 29ZM31 20H-1L4 27L26 29Z" fill="#fff" opacity={0.2} /><path d="M-47 20.6H31" stroke="#eef5fd" strokeWidth={1.1} opacity={0.85} />
    <path d="M-38 30L-24 28M-35.4 34.4L-22 32.6M-32 38.8L-20 37.4M22 30L8 28M19.4 34.4L6 32.6M16 38.8L4 37.4" stroke="#070a10" strokeWidth={2.2} strokeLinecap="round" /><path d="M-14 41.4L-8 44.6L-2 41.4" fill="none" stroke="#070a10" strokeWidth={1.4} />
    <path d="M-47 20L-38 36L-23 47H7L22 36L31 20" fill="none" stroke="#070a10" strokeWidth={1.1} />

    {/* Shinobi-no-o: cordão da aba ao queixo, com o nó e as borlas. */}
    <path d="M-53-6C-52 14-42 36-9 49M37-6C36 14 26 36-7 49" fill="none" stroke="#5a0c0c" strokeWidth={4.4} strokeLinecap="round" /><path d="M-53.4-6C-52.4 14-42.4 36-9 48.4M36.6-6C35.6 14 25.6 36-7 48.4" fill="none" stroke="#e8402f" strokeWidth={2.6} strokeLinecap="round" /><path d="M-53.6-4C-52 14-42 34-14 46" fill="none" stroke="#ffb09c" strokeWidth={0.9} strokeDasharray="2 2" />
    <path d="M-9 50C-14 54-18 58-19 65H-13C-12 59-9 56-7 52C-5 56-2 59-1 65H5C4 58 0 54-5 50Z" fill="#c42a1f" stroke="#5a0c0c" strokeWidth={0.7} /><path d="M-13 45H-1L1 51L-7 55L-15 51Z" fill="#e8402f" stroke="#5a0c0c" strokeWidth={0.9} /><path d="M-11 46.6L-4 46.4" stroke="#ffb09c" strokeWidth={1.2} strokeLinecap="round" />

    {/* Jingasa: gomos batidos do alto à aba, com a sombra funda que ela joga no visor. */}
    <path d="M-60-9Q-8 7 46-9L38 0Q-8 7-54 0Z" fill="#020407" opacity={0.7} />
    <path d="M-8-75C-24-62-54-38-75-20C-78-16-76-12-71-11Q-8 5 55-11C60-12 62-16 59-20C38-38 8-62-8-75Z" fill="#05080c" opacity={0.5} transform="translate(3 4)" />
    {PANELS.map(([x, y, u, v, fill]) => <path key={x} d={`M-8-75Q${-8 + (x + 8) * 0.42} ${-60} ${x} ${y}L${u} ${v}Q${-8 + (u + 8) * 0.42} ${-60} -8-75Z`} fill={fill} stroke="#10161f" strokeWidth={0.8} strokeLinejoin="round" />)}
    {PANELS.slice(1).map(([x, y]) => <path key={x} d={`M-8.6-72Q${-9 + (x + 8) * 0.42} ${-59.4} ${x - 0.9} ${y - 1}`} fill="none" stroke="#e6f0fb" strokeWidth={0.8} opacity={x < 0 ? 0.75 : 0.3} />)}
    <path d="M-8-75C-24-62-54-38-71-12L-53-8.4L-33-5.4L-8-4L17-5.4L37-8.4L55-12C38-38 8-62-8-75Z" fill="url(#medal-hitotsume-cone)" />
    <path d="M-75-20C-78-15-76-10-71-9Q-8 7 55-9C60-10 62-15 59-20L55-14.4Q-8 0-71-14.4Z" fill="#33405a" stroke="#070a10" strokeWidth={0.9} /><path d="M-74-18.6L-70.6-13.8Q-8 0.8 54-13.8" fill="none" stroke="#f1f7fe" strokeWidth={1.3} strokeLinecap="round" opacity={0.9} />
    {[-62, -48, -34, -20, -6, 8, 22, 36, 48].map((x) => <circle key={x} cx={x} cy={-5.6 - ((x + 8) / 63) ** 2 * 6.4} r={1.2} fill="#c9d7e8" stroke="#070a10" strokeWidth={0.4} />)}
    <g transform="translate(-31 -27) skewY(-8) skewX(-6)"><Crest x={0} y={0} r={9.4} ground="#d2332c" ink="#fbf3e2" /></g>
    <path d="M-15-68Q-8-65-1-68L-3-76H-13Z" fill="url(#medal-hitotsume-brass)" stroke="#3a2208" strokeWidth={0.7} /><circle cx={-8} cy={-79} r={5} fill="url(#medal-hitotsume-brass)" stroke="#3a2208" strokeWidth={0.8} /><circle cx={-9.8} cy={-80.8} r={1.4} fill="#fff" />
  </>
)
