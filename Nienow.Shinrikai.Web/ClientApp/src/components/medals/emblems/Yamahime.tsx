/** Bordas do cabelo, da coroa ao poço: os mesmos nós dos dois lados, para as mechas saírem no meio. */
const LEFT = [2, -56, -8, -56, -14, -50, -14, -41, -14, -34, -9, -31, -9, -26, -9, -20, -11, -16, -12, -8, -13, 0, -14, 6, -14, 12, -15, 18, -18, 24, -20, 30, -23, 38, -27, 42, -31, 48, -35, 54, -38, 60, -39, 72]
const RIGHT = [2, -56, 12, -56, 18, -50, 18, -41, 18, -34, 13, -31, 13, -26, 13, -20, 15, -16, 16, -8, 17, 0, 18, 6, 18, 12, 19, 18, 22, 24, 24, 30, 27, 38, 31, 42, 35, 48, 40, 54, 43, 60, 45, 72]
/** Quanto cada nó abaixo do quadril recolhe as mechas na sua queda, para a pedra aparecer entre uma e outra. */
const PINCH: Record<number, number> = { 17: 0.1, 18: 0.26, 19: 0.3, 20: 0.24, 21: 0.06 }
/** Onde o cabelo se divide em quedas desiguais. */
const PARTS = [0, 0.13, 0.36, 0.66, 0.84, 1]
const FALLS = PARTS.slice(1).map((to, i) => [PARTS[i], to])

/** Nós de um fio, dada a fração da largura e a queda a que ele pertence. */
const nodes = (u: number, [from, to] = FALLS.find((fall) => u <= fall[1])!) =>
  LEFT.map((left, i) => +(left + (RIGHT[i] - left) * (u + ((from + to) / 2 - u) * (PINCH[Math.floor(i / 2)] ?? 0))).toFixed(1))
const curve = (list: number[]) => `${list.slice(0, 2).join(' ')}C${list.slice(2).join(' ')}`

/** Mecha entre duas frações da largura: desce por uma borda e volta pela outra. */
const lock = (from: number, to: number) => {
  const fall = FALLS.find((part) => (from + to) / 2 < part[1])
  const back = nodes(to, fall)
  return `M${curve(nodes(from, fall))}L${curve(back.map((_, i) => back[back.length - 2 - i + (i % 2) * 2]))}Z`
}

const LOCKS = [0, 0.06, 0.13, 0.2, 0.28, 0.36, 0.43, 0.51, 0.59, 0.66, 0.72, 0.78, 0.84, 0.92, 1]
const EACH_FALL = FALLS.map(([from, to]) => lock(from, to)).join('')

/** Preto de reflexo violeta (HAIR de yama/look.ts), aceso a um quarto da largura, com o fio claro alternando com o fundo. */
const gloss = (i: number) => `hsl(262 ${12 + 6 * (i % 2)}% ${6 + 26 * Math.exp(-(((LOCKS[i] - 0.26) / 0.2) ** 2)) * (i % 2 ? 1 : 0.5) + (i % 3 ? 0 : 4)}%)`

/** Reflexos por trecho do fio (distância da coroa e comprimento, em centésimos): cabeça, meio das costas e quadril. */
const SHEEN: [number, number, number][] = [
  [0.09, 9, 4], [0.17, 8, 7], [0.25, 7.4, 8], [0.33, 7.4, 7], [0.42, 7.8, 5.4], [0.52, 8.4, 4], [0.64, 9, 2.6],
  [0.1, 47, 9], [0.19, 46, 12], [0.28, 47, 9], [0.38, 48, 6], [0.72, 48, 4],
]

/**
 * Fronde de urajiro do manto e da saia, da raiz à ponta: folíolos estreitos dos dois lados da nervura, os que olham para a luz
 * mais claros, nos verdes de FERN em yama/look.ts. bend entorta a nervura; lit vai de 0, na sombra, a 1.
 */
const Frond = ({ line: [x0, y0, x1, y1, bend, lit], half = 6 }: { line: number[]; half?: number }) => {
  const [dx, dy] = [x1 - x0, y1 - y0]
  const [cx, cy] = [x0 + dx / 2 - dy * bend, y0 + dy / 2 + dx * bend]
  const count = Math.round(Math.hypot(dx, dy) / 1.7)
  const sides = [1, -1].map((side) => ({ d: '', light: 0, side }))
  for (let i = 1; i < count; i++) {
    const t = i / count
    const [x, y] = [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1]
    const [vx, vy] = [(1 - t) * (cx - x0) + t * (x1 - cx), (1 - t) * (cy - y0) + t * (y1 - cy)]
    const [tx, ty] = [vx / Math.hypot(vx, vy), vy / Math.hypot(vx, vy)]
    const size = half * (0.5 + 0.5 * Math.min(1, t / 0.25)) * Math.cos((Math.PI / 2) * Math.max(0, (t - 0.4) / 0.62))
    for (const leaf of sides) {
      leaf.light += ty * leaf.side * 0.6 - tx * leaf.side * 0.8
      leaf.d += `M${(x - tx).toFixed(1)} ${(y - ty).toFixed(1)}L${(x + (tx * 0.5 - ty * leaf.side * 0.87) * size).toFixed(1)} ${(y + (ty * 0.5 + tx * leaf.side * 0.87) * size).toFixed(1)}L${(x + tx).toFixed(1)} ${(y + ty).toFixed(1)}Z`
    }
  }
  return (
    <>
      {sides.map(({ d, light, side }) => <path key={side} d={d} fill={light > 0 ? `hsl(84 40% ${32 + 24 * lit}%)` : `hsl(94 41% ${17 + 13 * lit}%)`} />)}
      <path d={`M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={`hsl(78 40% ${26 + 42 * lit}%)`} strokeWidth={0.7} strokeLinecap="round" />
    </>
  )
}

/** Barrado de frondes penduradas lado a lado, espelhado em x = 2; o lado direito fica na sombra. */
const tier = (left: number[][]) => left.flatMap(([x0, y0, x1, y1], i) => [[x0, y0, x1, y1, 0.07, 1 - i * 0.1], [4 - x0, y0, 4 - x1, y1, -0.07, 0.38 - i * 0.05]])
const SKIRT = tier([[-17, 15, -34, 43], [-14, 16, -28, 47], [-11, 16, -21, 49], [-7, 16, -13, 50]])
const HEM = tier([[-30, -9, -37, 9], [-26, -8, -32, 13], [-21, -8, -25, 15], [-16, -8, -18, 16], [-11, -8, -12, 16]])
const SHOULDERS = tier([[-28, -17, -37, -1], [-24, -21, -31, 4], [-19, -24, -24, 6], [-14, -26, -17, 7], [-9, -27, -11, 7]])

/** Samambaia: a nervura em arco e os folíolos que diminuem até a ponta. */
const Fern = ({ at, turn, size = 1, dark = false }: { at: string; turn: number; size?: number; dark?: boolean }) => (
  <g transform={`translate(${at}) rotate(${turn}) scale(${size})`}>
    {Array.from({ length: 13 }, (_, i) => {
      const t = i / 13
      return (
        <g key={i} transform={`translate(${(14 * t * t).toFixed(1)} ${(-44 * t).toFixed(1)}) rotate(${(34 * t).toFixed(0)}) scale(${(1.05 - t * 0.85).toFixed(2)})`}>
          <path d="M0 0Q-7-6-14-3Q-8 2 0 1.6Z" fill={dark ? '#2f6a34' : '#9fdc6a'} /><path d="M0 0Q7-6 14-3Q8 2 0 1.6Z" fill={dark ? '#173f22' : '#4a9a3e'} />
        </g>
      )
    })}
    <path d="M0 4Q1-26 14-44" fill="none" stroke={dark ? '#1a4a26' : '#e2ffb0'} strokeWidth={1} strokeLinecap="round" />
  </g>
)

/** Dedo que afina da raiz à ponta: raiz, dobra, ponta e as meias larguras das duas. */
const digit = ([x0, y0, cx, cy, x1, y1, w0, w1]: number[]) => {
  const [[ax, ay], [bx, by]] = [[cx - x0, cy - y0], [x1 - cx, y1 - cy]].map(([dx, dy]) => [-dy / Math.hypot(dx, dy), dx / Math.hypot(dx, dy)])
  const w = (w0 + w1) / 4
  const p = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`
  return `M${p(x0 + ax * w0, y0 + ay * w0)}Q${p(cx + (ax + bx) * w, cy + (ay + by) * w)} ${p(x1 + bx * w1, y1 + by * w1)}A${w1} ${w1} 0 0 0 ${p(x1 - bx * w1, y1 - by * w1)}Q${p(cx - (ax + bx) * w, cy - (ay + by) * w)} ${p(x0 - ax * w0, y0 - ay * w0)}Z`
}

/** Mão e antebraço numa peça só, sem traço no pulso: os cinco dedos por baixo, a pele e só as bordas de fora riscadas. */
const Hand = ({ digits, flesh, shade, edges }: { digits: number[][]; flesh: string; shade: string; edges: string }) => (
  <g stroke="#75606c" strokeWidth={0.6} strokeLinecap="round" strokeLinejoin="round">
    {digits.map((d) => (
      <g key={d[0]}>
        <path d={digit(d)} fill="url(#medal-yamahime-skin)" />
        <ellipse transform={`translate(${d[4]} ${d[5]}) rotate(${(Math.atan2(d[5] - d[3], d[4] - d[2]) * 180) / Math.PI})`} rx={0.75} ry={0.48} fill="#eebfc4" stroke="none" />
      </g>
    ))}
    <path d={flesh} fill="url(#medal-yamahime-skin)" stroke="none" /><path d={shade} fill="#bfa9b3" stroke="none" opacity={0.6} /><path d={edges} fill="none" />
  </g>
)

/** De costas na pedra do vale, de manto e saia de samambaia, o cabelo que ela penteia e que desce como cachoeira, entre o cedro e as serras de Yakushima. */
export const YamahimeEmblem = () => (
  <>
    <defs>
      <linearGradient id="medal-yamahime-sky" x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor="#b79f80" /><stop offset={0.45} stopColor="#f6e6c6" /><stop offset={1} stopColor="#b9c6c2" />
      </linearGradient>
      <linearGradient id="medal-yamahime-bark" x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor="#b5714a" /><stop offset={0.35} stopColor="#8a4a2e" /><stop offset={1} stopColor="#2c140f" />
      </linearGradient>
      <linearGradient id="medal-yamahime-rock" x1={0} y1={0} x2={0.7} y2={1}>
        <stop offset={0} stopColor="#c3ccc0" /><stop offset={0.4} stopColor="#75827a" /><stop offset={1} stopColor="#1d2a26" />
      </linearGradient>
      <linearGradient id="medal-yamahime-fall" gradientUnits="userSpaceOnUse" x1={0} y1={-50} x2={0} y2={70}>
        <stop offset={0.72} stopColor="#5f8fb4" stopOpacity={0} /><stop offset={0.85} stopColor="#8fc4da" stopOpacity={0.7} /><stop offset={0.92} stopColor="#dff6fc" stopOpacity={0.95} /><stop offset={1} stopColor="#ffffff" />
      </linearGradient>
      <linearGradient id="medal-yamahime-skin" gradientUnits="userSpaceOnUse" x1={-42} y1={-14} x2={40} y2={14}>
        <stop offset={0} stopColor="#fbf6f5" /><stop offset={0.7} stopColor="#f3ebea" /><stop offset={1} stopColor="#cbb8c0" />
      </linearGradient>
    </defs>

    {/* Serras em camadas, cada uma mais perto e mais escura, com a névoa entre elas. */}
    <circle r={71} fill="url(#medal-yamahime-sky)" />
    <path d="M-30 6L-6-22L4-14L22-42L34-28L44-36L74-4V40H-30Z" fill="#c3cbc6" /><path d="M22-42L34-28L44-36L74-4V20Q52-6 38-14L26-10Z" fill="#9fafae" opacity={0.8} />
    <path d="M-30 20L4-4L20 4L40-16L54-6L74-14V50H-30Z" fill="#8fa3a1" /><path d="M40-16L54-6L74-14V30Q60 6 44 6Z" fill="#6b8486" opacity={0.75} /><path d="M-30 14Q10 2 34 10T74 6V18Q40 14 10 20T-30 26Z" fill="#fff6e2" opacity={0.6} />
    <path d="M22 30L26 12L30 30ZM36 32L41 6L46 32ZM48 32L54 10L60 32ZM60 32L65 8L70 32Z" fill="#4a6464" /><path d="M34 34Q50 26 74 30V62H30Z" fill="#354b4c" />

    {/* Cedro gigante: tronco torcido, sulcos da casca, raízes e o musgo do lado da sombra. */}
    <path d="M-74-74H-32C-36-50-33-24-34 0C-34 24-28 44-14 62L-74 74Z" fill="#071409" opacity={0.4} transform="translate(4 0)" /><path d="M-74-74H-33C-37-50-34-24-35 0C-35 24-30 44-16 62L-74 74Z" fill="url(#medal-yamahime-bark)" />
    <path d="M-66-74C-62-40-68-10-63 20S-66 60-68 70M-57-74C-54-46-60-16-54 12S-54 52-50 66M-48-74C-46-44-51-18-46 8S-42 44-32 62M-40-74C-40-46-43-22-40 4S-34 42-24 60" fill="none" stroke="#2a100c" strokeWidth={1.8} opacity={0.75} /><path d="M-63-74C-59-40-65-10-60 20M-54-74C-51-46-57-16-51 12S-50 48-46 62M-45-74C-43-44-48-18-43 8" fill="none" stroke="#f0b088" strokeWidth={1} opacity={0.6} />
    <path d="M-60-20Q-54-30-52-18Q-52-4-57 0Q-62-8-60-20Z" fill="#2a100c" opacity={0.7} /><path d="M-59-19Q-54-27-53.4-18" fill="none" stroke="#d98a60" strokeWidth={1} />
    <path d="M-72 34Q-60 26-54 36Q-46 30-40 42Q-32 40-24 56L-16 62L-74 74Z" fill="#4f8a35" /><path d="M-72 34Q-60 26-54 36Q-46 30-40 42" fill="none" stroke="#c0e87a" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M-40-50C-34-54-28-54-22-52" fill="none" stroke="#5a2a1a" strokeWidth={3.4} strokeLinecap="round" />
    {[[-34, -58, 1.1], [-24, -50, 1], [-46, -46, 0.9]].map(([x, y, size]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`} fill="none" strokeLinecap="round">
        <path d="M0-3Q-8-2-12 7M0-3Q-5 0-7 11M0-3Q0 2-1 13M0-3Q5 0 6 11M0-3Q8-2 12 6" stroke="#123a20" strokeWidth={4.4} /><path d="M-1-4Q-8-3-12 5M-1-4Q-5-1-7.4 9M-1-4Q-1 2-2 11" stroke="#5fa544" strokeWidth={1.8} /><path d="M0-3Q5 0 5.6 9M0-3Q8-2 11.4 5" stroke="#3a7a38" strokeWidth={1.6} />
      </g>
    ))}

    {/* Pedra de granito coberta de musgo. */}
    <path d="M-62 76L-57 44L-49 35L-34 31L-22 24H24L42 28L57 42L64 76Z" fill="#06130a" opacity={0.45} transform="translate(3 3)" /><path d="M-62 76L-57 44L-49 35L-34 31L-22 24H24L42 28L57 42L64 76Z" fill="url(#medal-yamahime-rock)" stroke="#0f1c16" strokeWidth={0.8} />
    <path d="M42 28L57 42L64 76H46L44 48Z" fill="#0c1814" opacity={0.5} /><path d="M-49 35L-57 44L-60 62L-44 56L-36 42Z" fill="#eef4e4" opacity={0.35} /><path d="M-18 40L-14 74M4 38L6 74M22 40L28 74M-40 52L-30 74" stroke="#14201c" strokeWidth={1.2} opacity={0.6} />
    <path d="M-57 44L-49 35L-34 31L-22 24H24L42 28L57 42Q50 38 45 44Q40 34 32 42Q24 36 14 42Q4 34-6 41Q-16 35-26 44Q-32 38-39 46Q-45 40-50 47Q-54 43-57 44Z" fill="#3d5a34" /><path d="M-56 43L-48.4 36L-33.6 32.2L-21 25.4H24L41 29.4" fill="none" stroke="#9cba62" strokeWidth={1.4} strokeLinejoin="round" />
    {/* Poço em que as quedas chegam. */}
    <path d="M-72 62Q-40 56 0 60T72 58V76H-72Z" fill="#1d6468" /><path d="M-72 62Q-40 56 0 60T72 58" fill="none" stroke="#a5e6dc" strokeWidth={1.2} opacity={0.8} />

    {/* Saia e manto de urajiro em camadas, sobre um fundo de folha escura que não deixa fresta, com cordão de cipó na cintura e na nuca. */}
    <path d="M-9-28C-20-26-31-22-36-6L-37 10L-34 44Q2 56 40 44L41 10L40-6C35-22 24-26 13-28Z" fill="#06130a" opacity={0.36} transform="translate(3 4)" />
    <path d="M-19 13C-22 26-28 36-32 43Q-20 48-8 46Q2 49 12 46Q26 48 38 42C34 34 27 26 23 13Z" fill="#283b19" />{SKIRT.map((line) => <Frond key={line[2]} line={line} />)}
    <path d="M-21 14.4Q2 19 25 14.4" fill="none" stroke="#2f2416" strokeWidth={4.4} strokeLinecap="round" /><path d="M-21 14Q2 18.4 25 14" fill="none" stroke="#9a8058" strokeWidth={2.6} strokeDasharray="2 1.2" />
    {/* Antebraço e mão de cá, apoiados na pedra. */}
    <Hand
      digits={[[-40.4, 26.6, -44, 25.6, -47.6, 27.8, 1.3, 0.85], [-43.2, 29.6, -47.2, 29.8, -50.4, 33, 1.15, 0.75], [-43, 31.2, -47.4, 32.2, -50, 36.4, 1.15, 0.75], [-42, 32.8, -45.8, 34.6, -47.4, 38.8, 1.1, 0.72], [-40.2, 33.6, -42.8, 36, -43.4, 39.8, 1, 0.66]]}
      flesh="M-35.4 5C-36.4 12-38.4 18-40 22.6C-41.6 25.2-44.4 27.6-44.8 30C-45 32.4-43 34.8-40.2 35C-37.8 34.6-36.6 31.6-35.6 27.6C-34 21.6-31.2 14-29.8 6Z"
      shade="M-29.8 6C-31.2 14-34 21.6-35.6 27.6C-36.6 31.6-37.8 34.6-40.2 35C-38.8 32.4-38 29-37 25.4C-35.4 19.4-33 12.6-32 6Z"
      edges="M-35.4 5C-36.4 12-38.4 18-40 22.6C-40.4 23.4-41 24.2-41.6 24.8M-29.8 6C-31.2 14-34 21.6-35.6 27.6C-36.6 31.6-37.6 34-39.4 34.8M-43.6 28.6Q-42.4 28.4-41.6 27.6"
    />
    <path d="M-9-28C-18-26-26-23-30-15C-34-7-36 2-35 8L-20 13H24L39 8C40 2 38-7 34-15C30-23 22-26 13-28Z" fill="#283b19" />
    <path d="M-15-26Q-11-28.6-7-29.6M11-29.6Q15-28.6 19-26" fill="none" stroke="#2f2416" strokeWidth={3.4} strokeLinecap="round" /><path d="M-15-26.4Q-11-29-7-30M11-30Q15-29 19-26.4" fill="none" stroke="#9a8058" strokeWidth={1.9} strokeLinecap="round" strokeDasharray="1.6 1.3" />
    {[...HEM, ...SHOULDERS].map((line) => <Frond key={`${line[2]} ${line[3]}`} line={line} half={5.2} />)}

    {/* O cabelo: massa única e mechas da coroa ao pé da pedra, onde vira água. */}
    <path d={EACH_FALL} fill="#040a08" opacity={0.5} transform="translate(3.4 4)" /><path d={EACH_FALL} fill="#09080b" stroke="#09080b" strokeWidth={0.8} />
    {LOCKS.slice(1).map((to, i) => <path key={to} d={lock(LOCKS[i], to)} fill={gloss(i)} />)}
    <path d={lock(0.66, 1)} fill="#03050c" opacity={0.42} />
    {SHEEN.map(([u, start, length]) => <path key={`${u} ${start}`} d={`M${curve(nodes(u))}`} pathLength={100} strokeDasharray={`0 ${start} ${length} 200`} fill="none" stroke="#cfc4e2" strokeWidth={1.7} opacity={1 - u * 0.8} />)}
    <path d={EACH_FALL} fill="url(#medal-yamahime-fall)" /><path d={`M${curve(nodes(0.01))}`} fill="none" stroke="#a99cc4" strokeWidth={1.1} opacity={0.85} />

    {/* Pente de buxo inteiro dentro do cabelo, os fios que ele alisa e a mão por cima do dorso. */}
    <path d="M-4 3C-5 10-5 16-6 24M0 4C-0.6 12-0.6 18-1 27M4 4C4 12 5 18 5 26M8 3C9 10 10 16 11 24" fill="none" stroke="#cfc4e2" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
    <g transform="translate(1.4-7) rotate(-7)">
      <path d="M-9 0C-9-7-4.6-10.4 0-10.4C4.6-10.4 9 0 9 0L8.6 9H-8.6Z" fill="#02040a" opacity={0.55} transform="translate(1.2 1.8)" />
      <path d="M-8.4 0V8.4M-6.3 0V9M-4.2 0V9.2M-2.1 0V9.4M0 0V9.4M2.1 0V9.4M4.2 0V9.2M6.3 0V9M8.4 0V8.4" stroke="#d6a45a" strokeWidth={1.25} strokeLinecap="round" />
      <path d="M-9.4 1.4C-9.4-6.6-5-10.4 0-10.4C5-10.4 9.4-6.6 9.4 1.4Z" fill="#e2b46a" stroke="#6a4218" strokeWidth={0.7} /><path d="M-7.6-1C-7-6-3.6-8.6 0.6-8.8" fill="none" stroke="#fbe4b4" strokeWidth={1.5} strokeLinecap="round" /><path d="M-8.6-0.4H8.6" stroke="#8a5a24" strokeWidth={0.8} />
    </g>

    {/* Antebraço que sai de baixo do manto e volta às costas: quatro dedos no corpo do pente e o polegar por baixo, na raiz dos dentes. */}
    <path d="M44-2C38-8.6 30-12.4 23.4-13.2L13-17.6L3-11L4-5L16-5L21.4-7.8C27-7.2 34-2 39 5Z" fill="#050308" opacity={0.5} transform="translate(0.8 2.4)" />
    <Hand
      digits={[[14, -16.2, 9.8, -18, 6, -15, 1.05, 0.68], [13, -14.6, 7.8, -16.2, 3.2, -12.6, 1.15, 0.74], [12.8, -12.4, 7.2, -13.6, 2.2, -9.8, 1.2, 0.76], [13.4, -10.2, 8.4, -11, 3.8, -7.4, 1.15, 0.74], [17, -8.6, 13.2, -5.4, 7.6, -4.6, 1.5, 0.9]]}
      flesh="M44-2C38-8.6 30-12.4 23.4-13.2C20.6-13.6 18.6-15 16.8-16.6C15.6-17.6 14.2-17.8 13.2-17.2C11.8-16.2 11.2-14.8 11.2-13C11.2-11.2 11.8-9.8 12.8-8.9C14-7.8 15.6-7 17.2-7C18.8-7 20-7.7 21.6-7.7C27.2-7.2 34-2 39 5C41 8.6 47.6 3.4 44-2Z"
      shade="M17.2-7C18.8-7 20-7.7 21.6-7.7C27.2-7.2 34-2 39 5L41.6 3C35.6-4 28.4-8.8 22-9.5C20-9.7 18.4-8.6 17.2-7Z"
      edges="M44-2C38-8.6 30-12.4 23.4-13.2C20.6-13.6 18.6-15 16.8-16.6C15.8-17.5 14.8-17.8 14-17.6M17.4-7C18.8-7 20-7.7 21.6-7.7C27.2-7.2 34-2 39 5M12.6-9.1Q13.4-8.3 14.4-8.1"
    />
    <Frond line={[33, -17, 47, 6, -0.16, 0.42]} half={6} /><Frond line={[29, -20, 41, 1, -0.12, 0.36]} half={5} />

    {/* Respingo raso de cada queda no poço. */}
    {[[-38, 6], [-19, 10], [7, 13], [30, 8], [46, 7]].map(([x, r]) => (
      <g key={x} transform={`translate(${x} 62)`}><ellipse cy={1} rx={r + 5} ry={3.4} fill="none" stroke="#c9f6ee" strokeWidth={0.8} opacity={0.7} /><ellipse rx={r} ry={2.6} fill="#f4ffff" opacity={0.8} /><circle cx={-r} cy={-5} r={0.9} fill="#fff" /><circle cx={r * 0.8} cy={-7} r={0.8} fill="#fff" /></g>
    ))}

    <Fern at="-58 72" turn={-26} size={0.8} dark /><g transform="scale(-1 1)"><Fern at="-60 70" turn={-26} size={0.76} dark /></g>
  </>
)
