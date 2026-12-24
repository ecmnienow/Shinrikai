/** Dragão de latão rebitado abraçado ao mostrador do Mannen-dokei, com as engrenagens à mostra. */

const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'

/** Ponto em torno do eixo do relógio, a deg graus do alto. */
const polar = (radius: number, deg: number) => [radius * Math.sin((deg * Math.PI) / 180), -radius * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ')

/** Roda dentada com raios vazados. */
const gear = (radius: number, teeth: number, spokes: number) => {
  const step = 360 / teeth
  const rim = Array.from({ length: teeth }, (_, i) => `${polar(radius - 1.6, i * step)}L${polar(radius, (i + 0.22) * step)}L${polar(radius, (i + 0.5) * step)}L${polar(radius - 1.6, (i + 0.72) * step)}`).join('L')
  const [inner, outer, gap] = [radius * 0.32, radius - 3.4, 360 / spokes]
  const holes = Array.from({ length: spokes }, (_, i) => `M${polar(inner, i * gap + 14)}L${polar(outer, i * gap + 7)}A${outer} ${outer} 0 0 1 ${polar(outer, (i + 1) * gap - 7)}L${polar(inner, (i + 1) * gap - 14)}Z`).join('')
  return `M${rim}Z${holes}`
}

/** Corpo em anel, da ponta da cauda à nuca: cada virola com a largura e a luz da posição dela. */
const HOOPS = Array.from({ length: 21 }, (_, i) => {
  const [from, to] = [272 - i * 13.6, 272 - (i + 1.12) * 13.6]
  const width = (t: number) => 3 + 20 * Math.min(1, t / 9) ** 0.75 - Math.max(0, t - 15) * 0.7
  const [a, b] = [width(i), width(i + 1)]
  const lift = Math.cos((((from + to) / 2 + 42) * Math.PI) / 180)
  const shine = 50 + a * 0.27 * lift
  return {
    from, to, lift,
    shell: `M${polar(50 - a / 2, from)}L${polar(50 + a / 2, from)}Q${polar(51.5 + (a + b) / 4, (from + to) / 2)} ${polar(50 + b / 2, to)}L${polar(50 - b / 2, to)}Z`,
    shine: `M${polar(shine, from - 2)}L${polar(shine, to + 2)}`,
    seam: `M${polar(50 - b / 2, to + 1.5)}L${polar(50 + b / 2, to + 1.5)}`,
    rivets: (i < 3 ? [] : [-0.3, 0, 0.3]).map((k) => polar(50 + b * k, to + 3.4)),
    fin: `M${polar(49 + a / 2, from - 1)}L${polar(57.5 + a / 2, from + 5)}L${polar(49 + b / 2, to + 3)}Z`,
    tall: i > 4 && i < 20,
  }
})

export const SteamDragonEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-steamDragon-plate" gradientUnits="userSpaceOnUse" x1={-52} y1={-58} x2={48} y2={58}>
        <stop offset={0} stopColor="#f6da92" /><stop offset={0.35} stopColor="#c0903e" /><stop offset={0.7} stopColor="#976a2a" /><stop offset={1} stopColor="#6a4818" />
      </linearGradient>
      <linearGradient id="medal-steamDragon-head" gradientUnits="userSpaceOnUse" x1={-34} y1={-24} x2={-14} y2={20}>
        <stop offset={0} stopColor="#f6da92" /><stop offset={0.3} stopColor="#d9ad5c" /><stop offset={0.65} stopColor="#b08038" /><stop offset={1} stopColor="#6a4818" />
      </linearGradient>
      <linearGradient id="medal-steamDragon-claw" x1={0} y1={0} x2={0.6} y2={1}><stop offset={0} stopColor="#f4f2ee" /><stop offset={0.5} stopColor="#a8a094" /><stop offset={1} stopColor="#3a3630" /></linearGradient>
      <linearGradient id="medal-steamDragon-brass" x1={0} y1={0} x2={1} y2={1}><stop offset={0} stopColor="#fff3bf" /><stop offset={0.45} stopColor="#dda743" /><stop offset={1} stopColor="#6a4210" /></linearGradient>
      <radialGradient id="medal-steamDragon-face" cx={0.38} cy={0.32} r={0.8}><stop offset={0} stopColor="#fffdf0" /><stop offset={0.7} stopColor="#efe0b8" /><stop offset={1} stopColor="#b39a64" /></radialGradient>
      <radialGradient id="medal-steamDragon-ember" cx={0.45} cy={0.5} r={0.6}><stop offset={0} stopColor="#ffe8a0" /><stop offset={0.45} stopColor="#ff9a30" /><stop offset={1} stopColor="#8a1a04" /></radialGradient>
      <radialGradient id="medal-steamDragon-steam" cx={0.35} cy={0.28} r={0.8}><stop offset={0} stopColor="#ffffff" /><stop offset={0.6} stopColor="#e6dfe8" stopOpacity={0.95} /><stop offset={1} stopColor="#9d8ea6" stopOpacity={0.85} /></radialGradient>
    </defs>
    <circle cx={6} cy={16} r={62} fill="#0a030c" opacity={0.5} />
  </>
)

export const SteamDragonOver = () => (
  <>
    <g transform="translate(0 8)">
      {/* Mostrador: aro de latão, esmalte com os doze ramos e o miolo vazado. */}
      <circle r={41} fill="#1c0b08" /><circle r={39} fill="url(#medal-steamDragon-brass)" stroke="#4a2c0a" strokeWidth={0.8} /><circle r={35.6} fill="url(#medal-steamDragon-face)" stroke="#6a4210" strokeWidth={0.8} />
      {BRANCHES.split('').map((branch, i) => (
        <g key={branch} transform={`rotate(${i * 30})`}>
          <path d="M0-35V-33.4M9.2-33.8L8.8-32.4M-9.2-33.8L-8.8-32.4" stroke="#6a4210" strokeWidth={0.7} />
          <text transform={`translate(0 -27.6) rotate(${-i * 30})`} y={2.9} textAnchor="middle" fontSize={8} fontWeight={700} fill={i === 0 ? '#a81f14' : '#2b1410'} fontFamily="'Yu Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif">{branch}</text>
        </g>
      ))}
      <circle r={21.6} fill="#1a0b0a" stroke="#8a6120" strokeWidth={1.4} /><path d="M-19-9A21 21 0 0 1 12-17.4" fill="none" stroke="#000" strokeWidth={3.4} opacity={0.5} />
      {[[-7.4, 6.6, 12.4, 22, 5, 0.75], [9.6, -5, 10.2, 18, 4, 0.9], [8, 11, 7.6, 14, 4, 1]].map(([x, y, radius, teeth, spokes, light]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={gear(radius, teeth, spokes)} fill="#050202" opacity={0.7} transform="translate(1 1.4)" fillRule="evenodd" /><path d={gear(radius, teeth, spokes)} fill="url(#medal-steamDragon-brass)" stroke="#3a2208" strokeWidth={0.5} fillRule="evenodd" opacity={light} />
          <circle r={radius * 0.17} fill="#c8321e" stroke="#fff3bf" strokeWidth={0.6} />
        </g>
      ))}
      <g strokeLinejoin="round">
        <path d="M-2.2 5L-1.8-8L-4.4-13L0-24.6L4.4-13L1.8-8L2.2 5Z" transform="rotate(-52) translate(1 1.6)" fill="#000" opacity={0.4} /><path d="M-2.2 5L-1.8-8L-4.4-13L0-24.6L4.4-13L1.8-8L2.2 5Z" transform="rotate(-52)" fill="#1f3a6e" stroke="#0a1226" strokeWidth={0.7} /><path d="M-1.4 4L-1-8L-3-13L0-23Z" transform="rotate(-52)" fill="#8fb4ee" />
        <path d="M-1.6 7L-1.1-32L0-34L1.1-32L1.6 7Z" transform="rotate(38)" fill="#1f3a6e" stroke="#0a1226" strokeWidth={0.6} /><path d="M-1 6L-0.7-31" transform="rotate(38)" stroke="#9fc2f6" strokeWidth={0.8} />
      </g>
      <circle r={3.6} fill="url(#medal-steamDragon-brass)" stroke="#3a2208" strokeWidth={0.7} /><path d="M-33-12A35 35 0 0 1 4-34.6" fill="none" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
      <circle r={38} fill="none" stroke="#120504" strokeWidth={3} opacity={0.35} />

      {/* Corpo: barbatanas, virolas de latão, costura e rebites. */}
      {HOOPS.map(({ fin, tall, from }) => tall && <path key={from} d={fin} fill="url(#medal-steamDragon-brass)" stroke="#1a120a" strokeWidth={0.7} strokeLinejoin="round" />)}
      {HOOPS.map(({ shell, shine, seam, rivets, lift, from }) => (
        <g key={from}>
          <path d={shell} fill="url(#medal-steamDragon-plate)" stroke="#1a120a" strokeWidth={0.8} strokeLinejoin="round" />
          <path d={shine} stroke="#fff0c8" strokeWidth={3} strokeLinecap="round" opacity={0.28 + 0.35 * Math.max(0, lift)} /><path d={seam} stroke="#1a120a" strokeWidth={0.9} opacity={0.8} />
          {rivets.map((p) => <circle key={p} transform={`translate(${p})`} r={0.95} fill="#f6da92" stroke="#3a2810" strokeWidth={0.5} />)}
        </g>
      ))}

      <g transform="rotate(272) translate(0 -50)"><path d="M-3-2.4L4-6.4L19 0L4 6.4L-3 2.4Z" fill="url(#medal-steamDragon-brass)" stroke="#1a120a" strokeWidth={0.8} strokeLinejoin="round" /><path d="M-2 0H17" stroke="#6a4210" strokeWidth={0.8} /></g>

      {/* Patas agarradas ao aro do mostrador. */}
      {[118, 236].map((deg) => (
        <g key={deg} transform={`rotate(${deg}) translate(0 -44)`}>
          <path d="M-12-8C-12-14 12-14 12-8L10 3H-10Z" fill="#0a0302" opacity={0.6} transform="translate(1 2)" /><path d="M-12-8C-12-14 12-14 12-8L10 3H-10Z" fill="url(#medal-steamDragon-plate)" stroke="#1a120a" strokeWidth={0.8} />
          <path d="M-3.4-9V3M3.4-9V3" stroke="#1a120a" strokeWidth={1} /><path d="M-10-6H10" stroke="#f6da92" strokeWidth={1.4} strokeDasharray="1.2 2.6" />
          {[-7, 0, 7].map((x) => <path key={x} d={`M${x - 3} 2H${x + 3}Q${x + 2.4} 8 ${x} 13Q${x - 2.4} 8 ${x - 3} 2Z`} fill="url(#medal-steamDragon-claw)" stroke="#1a120a" strokeWidth={0.7} />)}
        </g>
      ))}
    </g>

    {/* Vapor das narinas, por cima do aro. */}
    <g stroke="#6f5f7a" strokeWidth={0.6}>
      <path d="M-76-33C-84-31-93-36-92-44C-98-50-92-60-84-58C-83-68-70-71-66-63C-58-63-56-53-62-49C-60-42-68-37-73-40Z" fill="url(#medal-steamDragon-steam)" /><path d="M-79-23C-85-19-93-22-93-28C-98-33-92-40-86-37C-82-40-76-37-77-32Z" fill="url(#medal-steamDragon-steam)" />
    </g>
    <path d="M-88-46C-90-52-84-56-80-52M-78-58C-74-64-67-61-69-56M-90-29C-91-33-87-35-85-33" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" /><path d="M-66-52C-64-46-70-42-74-45M-82-42C-86-40-89-43-88-46" fill="none" stroke="#85748f" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />

    {/* Cabeça. */}
    <g transform="translate(-10 -43) rotate(-6) scale(1.12)">
      <path d="M8-14C-4-26-18-26-28-18C-36-12-48-10-56-5C-62-1-61 7-55 11C-57 15-54 18-50 19L-24 22C-8 24 14 18 14 2Z" fill="#0a0302" opacity={0.4} transform="translate(2 4)" />
      {/* Chifres de tubo, com as cintas escuras. */}
      <path d="M-6-16C2-26 16-32 36-28C26-24 16-18 8-8Z" fill="url(#medal-steamDragon-plate)" stroke="#1a120a" strokeWidth={0.9} /><path d="M-2-18C6-26 18-29 32-28" fill="none" stroke="#fff0c8" strokeWidth={1.4} strokeLinecap="round" opacity={0.9} /><path d="M6-22.6L13-12.6M14-26L20-18M22-28L26.4-22.4" stroke="#5a3e14" strokeWidth={2} />
      <path d="M-14-19C-10-30 0-38 16-40C8-34 2-26-2-15Z" fill="url(#medal-steamDragon-plate)" stroke="#1a120a" strokeWidth={0.9} /><path d="M-11-21C-7-30 1-36 12-38.6" fill="none" stroke="#fff0c8" strokeWidth={1.3} strokeLinecap="round" opacity={0.9} /><path d="M-9.4-26L-1-21M-3.4-33L3.6-28.6" stroke="#5a3e14" strokeWidth={1.8} />
      {/* Mandíbula articulada por baixo do crânio. */}
      <path d="M-2 8L-30 10L-54 10C-58 13-55 18-50 19L-24 22C-10 23.6 4 20 8 11Z" fill="#a07432" stroke="#1a120a" strokeWidth={0.9} /><path d="M-52 17.6L-24 20.6C-10 22 2 19 7 13C-4 16-22 16-54 14Z" fill="#3a2810" opacity={0.7} /><path d="M-50 15.6L-24 17.8L-4 17" fill="none" stroke="#f6da92" strokeWidth={1.2} strokeDasharray="1.2 3" strokeLinecap="round" />
      <path d="M-54 9.6L-30 9.6L-4 9V13L-30 14L-54 13Z" fill="#1c0705" /><path d="M-50 14l1.8-4.6 2 4.6ZM-42 14.4l1.8-4.2 2 4.2ZM-34 14.4l1.8-4 2 4ZM-26 14.2l1.8-4 2 4Z" fill="#fff6dc" />
      {/* Crânio: chapa de latão em gomos, com a testa e o focinho rebitados. */}
      <path d="M6-15C-4-25-18-26-28-18C-36-12-48-10-56-5C-62-1-62 6-56 9L-30 10L-6 12C6 13 14 8 14 0C14-6 11-11 6-15Z" fill="url(#medal-steamDragon-head)" stroke="#1a120a" strokeWidth={1} />
      <path d="M-56 9l1.6 5.4 2.6-5.2ZM-47 9.4l1.4 4.6 2.4-4.6ZM-38 9.8l1.4 4.2 2.2-4.2ZM-29 10l1.4 4 2.2-3.8Z" fill="#fffaf0" stroke="#1a120a" strokeWidth={0.4} />
      <path d="M-58-2C-50-7-38-9-28-15C-19-22-8-22 2-16" fill="none" stroke="#fff0c8" strokeWidth={2} strokeLinecap="round" opacity={0.9} /><path d="M-57 5C-44 6-20 5-8 8C2 9 10 6 13 0C13 9 4 12-6 11.6L-30 9.6L-55 8.6Z" fill="#3a2810" opacity={0.55} />
      <path d="M-34-13.4C-33-6-35 2-38 9.4M-46-8.8C-46-2-47 4-49 9M-2-19.6C2-10 2 2-2 11" fill="none" stroke="#5a3e14" strokeWidth={1} /><path d="M-36.4-11C-36-5-37.6 2-40 7M-4.6-19C-1-10-1 2-4.6 10M-43-9C-43-3-44 3-46 8" fill="none" stroke="#f6da92" strokeWidth={1.5} strokeDasharray="0.1 3" strokeLinecap="round" />
      <path d="M-58-0.6C-55-3-51-3-51-0.6C-52 1.6-56 2.4-58-0.6Z" fill="#1c0705" /><path d="M-58-2.4C-55-5-50.6-4.6-49.6-1.6" fill="none" stroke="#f0c25a" strokeWidth={1.5} strokeLinecap="round" />
      {/* Olho: vigia de latão com o diafragma e a brasa por trás. */}
      <circle cx={-18} cy={-6} r={9.4} fill="#1a120a" opacity={0.7} /><circle cx={-18.4} cy={-6.6} r={8.8} fill="url(#medal-steamDragon-brass)" stroke="#1a120a" strokeWidth={0.8} /><circle cx={-18.4} cy={-6.6} r={6.2} fill="url(#medal-steamDragon-ember)" stroke="#1a120a" strokeWidth={0.9} />
      {[0, 60, 120, 180, 240, 300].map((deg) => <g key={deg} transform={`translate(-18.4 -6.6) rotate(${deg})`}><path d="M-3.8-4.9L0.8-6.1L2.7-4.5L-1.7-3.8Z" fill="#34302c" stroke="#1a120a" strokeWidth={0.4} /><circle cx={0} cy={-7.5} r={0.7} fill="#4a2c0a" /></g>)}
      <circle cx={-19.2} cy={-7.4} r={1.4} fill="#fff" />
      <path d="M-32-11C-28-21-14-24-4-15L-8-12C-15-18-24-17-29-8Z" fill="url(#medal-steamDragon-plate)" stroke="#1a120a" strokeWidth={0.8} /><path d="M-30-12C-26-20-15-21.6-6-15" fill="none" stroke="#fff0c8" strokeWidth={1.2} strokeLinecap="round" opacity={0.9} />
      <circle cx={4} cy={6} r={4.6} fill="url(#medal-steamDragon-brass)" stroke="#1a120a" strokeWidth={0.8} /><path d="M1.4 6H6.6" stroke="#1a120a" strokeWidth={1.1} />
    </g>
  </>
)
