import { useContext, type ReactNode } from 'react'
import { add, noise, num, polar, pt, samples, STILL, type Pt } from '../battle/art'
import { ClockContext } from '../monsters/Dragon'

// Largura de uma volta: cada camada é desenhada duas vezes, emendada, e corre uma largura inteira por volta.
const W = 680
const FAR = '#1C281F'
const MID = '#0D130F'
const STONE = '#1A231D'
const STONE_EDGE = '#34423A'
const BONE = '#7C7764'
const GLOW = '#7CF08A'

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

// Relevo de x = 0 a W fechado por baixo, suavizado pelos meios; as pontas ficam na altura y, para a emenda das cópias
// não aparecer.
const ridge = (y: number, amp: number, step: number, seed: number) => {
  const n = W / step
  const pts = samples(n).map((u, i): Pt => [u * W, i % n === 0 ? y : y + (noise(seed + i) - 0.5) * 2 * amp])
  return `M0 330L${pt(pts[0])}${pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${pt(mid(pts[i], p))}`).join('')}L${pt(pts[n])}L${W} 330Z`
}

// Árvore seca: cada galho, torto pelo ruído, abre em dois mais finos e mais curtos até a profundidade acabar.
const branches = (p: Pt, deg: number, len: number, w: number, depth: number, seed: number): [string, number][] => {
  const end = add(p, polar(len, deg - 90))
  const bend = add(mid(p, end), polar(len * 0.25 * (noise(seed) - 0.5), deg))
  const own: [string, number] = [`M${pt(p)}Q${pt(bend)} ${pt(end)}`, w]
  if (depth === 0) return [own]
  const spread = 20 + noise(seed + 1) * 22
  return [own, ...[-1, 1].flatMap((side, k) => branches(end, deg + side * spread + (noise(seed + 2 + k) - 0.5) * 16, len * (0.62 + noise(seed + 4 + k) * 0.2), w * 0.62, depth - 1, seed * 3 + k + 7))]
}
const tree = (x: number, y: number, h: number, lean: number, seed: number, depth = 5) =>
  branches([x, y], lean, h * 0.42, h * 0.07, depth, seed).map(([d, w], k) => <path key={k} d={d} strokeWidth={num(w)} />)

// Lápides: arredondada, cruz, obelisco e quebrada, com a base em (0, 0) e altura h.
const stone = (kind: number, h: number) => {
  const w = h * 0.36
  switch (kind) {
    case 0:
      return `M${-w} 0V${num(-h + w)}A${num(w)} ${num(w)} 0 0 1 ${num(w)} ${num(-h + w)}V0Z`
    case 1:
      return `M-2 0V${num(-h * 0.62)}H${num(-w)}V${num(-h * 0.76)}H-2V${-h}H2V${num(-h * 0.76)}H${num(w)}V${num(-h * 0.62)}H2V0Z`
    case 2:
      return `M${-w} 0L${num(-w * 0.6)} ${-h}L0 ${num(-h - w)}L${num(w * 0.6)} ${-h}L${w} 0Z`
    default:
      return `M${-w} 0V${num(-h * 0.7)}L${num(-w * 0.3)} ${num(-h * 0.85)}L${num(w * 0.1)} ${num(-h * 0.62)}L${num(w * 0.5)} ${num(-h * 0.8)}L${w} ${num(-h * 0.55)}V0Z`
  }
}
// x, base, altura, tipo e inclinação.
const STONES = [[30, 292, 18, 3, 6], [180, 284, 22, 0, -6], [214, 290, 18, 1, 4], [250, 278, 16, 2, 0], [300, 293, 24, 3, -3],
  [352, 282, 14, 0, 8], [400, 296, 20, 1, -12], [610, 286, 20, 0, 3], [646, 294, 16, 2, -5]]
// Fogos-fátuos: posição, raio e período da flutuação.
const WISPS = [[150, 238, 2.4, 4.2], [330, 226, 1.8, 5.1], [470, 216, 2.2, 3.7], [575, 248, 2, 4.6]]
// Ossos (x, y, comprimento, ângulo) e crânios (x, y, escala, giro) espalhados no chão da frente.
const BONES = [[22, 318, 12, 14], [70, 324, 9, -30], [128, 314, 14, 70], [196, 322, 10, -8], [262, 316, 12, 40], [318, 326, 11, -60],
  [384, 318, 13, 12], [446, 324, 9, 80], [500, 315, 12, -20], [596, 322, 14, 25], [640, 316, 10, -45]]
const SKULLS = [[96, 320, 1, -12], [292, 324, 0.85, 18], [470, 318, 1.1, -6], [660, 326, 0.9, 30]]

const FAR_LAYER = (
  <g fill={FAR}>
    <path d={ridge(214, 16, 85, 900)} />
    {/* Ruína de castelo no morro, com janelas ainda acesas de verde. */}
    <path d="M180 262V168H186V160H192V168H198V150L194 146L204 128L214 146L210 150V190H232V176L238 180L242 172L248 182V190H262V158H268V152L274 158L277 150L280 160V262Z" />
    <g fill={GLOW} opacity={0.45}>
      <rect x={201} y={156} width={3} height={5} rx={1.5} />
      <rect x={269} y={170} width={3} height={5} rx={1.5} />
      <rect x={220} y={204} width={3} height={4} rx={1.5} />
    </g>
    <g stroke={FAR} fill="none" strokeLinecap="round">
      {tree(110, 212, 34, -6, 31, 3)}
      {tree(610, 210, 40, 8, 57, 3)}
    </g>
  </g>
)

const MID_LAYER = (
  <g>
    <path d={ridge(264, 6, 85, 300)} fill={MID} />
    <g stroke={MID} fill="none" strokeLinecap="round">
      {tree(92, 268, 150, -4, 11)}
      {tree(528, 270, 120, 10, 23)}
    </g>
    {/* Cerca de ferro torta, com barras faltando. */}
    <g stroke={MID} strokeWidth={1.6} strokeLinecap="round" fill="none">
      <path d="M418 280H452M462 279H502M418 268H446M468 267H502" />
      {samples(12).map((u, k) => noise(k + 80) < 0.2 ? null : (
        <path key={k} d={`M${num(418 + u * 84)} 290l${num((noise(k + 90) - 0.5) * 6)} ${num(-24 - noise(k + 95) * 6)}`} transform={`rotate(${num((noise(k + 99) - 0.5) * 12)} ${num(418 + u * 84)} 290)`} />
      ))}
    </g>
    {STONES.map(([x, y, h, kind, lean], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${lean})`}>
        <ellipse cx={0} cy={1} rx={h * 0.7} ry={2.5} fill={MID} />
        <path d={stone(kind, h)} fill={STONE} stroke={STONE_EDGE} strokeWidth={0.8} />
        <path d={`M${num(-h * 0.12)} ${num(-h * 0.6)}l2 3l-1.5 3l2 3`} fill="none" stroke={MID} strokeWidth={0.7} />
      </g>
    ))}
    {WISPS.map(([x, y, r, dur], k) => (
      <g key={k} transform={`translate(${x} ${y})`}>
        <circle r={r * 4} fill="url(#graveyard-wisp)" />
        <circle r={r} fill={GLOW} />
        {!STILL && <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;3 -6;-2 -10;0 0" dur={`${dur}s`} repeatCount="indefinite" />}
        {!STILL && <animate attributeName="opacity" values="0.9;0.4;1;0.9" dur={`${dur * 0.8}s`} repeatCount="indefinite" />}
      </g>
    ))}
  </g>
)

const FOG_LAYER = (
  <g fill="url(#graveyard-fog)">
    {[[70, 298, 140], [330, 290, 120], [560, 300, 150], [210, 262, 110], [470, 258, 90]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.12} />)}
  </g>
)

const NEAR_LAYER = (
  <g>
    <path d={ridge(306, 2.5, 40, 700)} fill="url(#graveyard-dirt)" />
    <g stroke="#2C3529" strokeWidth={0.9} strokeLinecap="round" fill="none">
      {samples(22).slice(1).map((u, k) => {
        const x = u * W - 14
        return <path key={k} d={[-3, -1, 1, 3].map((dx, j) => `M${num(x)} 309q${dx * 0.6} -3 ${num(dx * 1.4 + (noise(k * 4 + j) - 0.5) * 2)} ${num(-4 - noise(k * 4 + j + 50) * 5)}`).join('')} />
      })}
    </g>
    {/* Costelas de um bicho grande, meio enterradas. */}
    <g stroke={BONE} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.55}>
      <path d="M548 324H602" />
      {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${552 + k * 11} 324q-5 -12 ${4 + k} -${15 - k * 1.5}`} />)}
    </g>
    {BONES.map(([x, y, len, turn], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${turn})`} fill={BONE} stroke={BONE} opacity={0.6}>
        <path d={`M${-len / 2} 0H${len / 2}`} strokeWidth={1.8} />
        {[-1, 1].flatMap((side) => [-1, 1].map((up) => <circle key={`${side}${up}`} cx={(side * len) / 2} cy={up * 1.1} r={1.3} stroke="none" />))}
      </g>
    ))}
    {SKULLS.map(([x, y, k, turn], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`} opacity={0.7}>
        <path d="M-5 0A5 5 0 1 1 5 0L4 3H-4ZM-3 3H3L2.5 5.5H-2.5Z" fill={BONE} />
        <circle cx={-2} cy={0.4} r={1.4} fill="#0B0E0C" />
        <circle cx={2} cy={0.4} r={1.4} fill="#0B0E0C" />
        <path d="M0 1.8l-0.6 1h1.2Z" fill="#0B0E0C" />
      </g>
    ))}
  </g>
)

/**
 * Camada que corre para a direita (o dragão anda para a esquerda) a factor da velocidade do chão: as duas cópias
 * emendadas cobrem a tela enquanto ela corre uma largura inteira. Parado (speed 0), fica onde está. Também a usam os
 * cenários dos outros dragões.
 */
export function Layer({ speed, factor, children }: { speed: number; factor: number; children: ReactNode }) {
  // No relógio do dragão: muda de velocidade e para sem saltar (parada, fica onde estava).
  const clock = useContext(ClockContext)
  const channel = `graveyard-${factor}`
  const dur = speed > 0 ? Number(num(W / (speed * factor))) : 0
  const begin = clock.run(channel, dur)
  return (
    <g transform={`translate(${num(W * (clock.phase(channel) - 1))} 0)`}>
      {dur > 0 && <animateTransform key={speed} attributeName="transform" type="translate" from={`${-W} 0`} to="0 0" dur={`${dur}s`} begin={begin} repeatCount="indefinite" />}
      {children}
      <g transform={`translate(${W} 0)`}>{children}</g>
    </g>
  )
}

/**
 * Cemitério à noite por onde o dragão de ossos caminha: céu com a lua esverdeada, morros com uma ruína de castelo, árvores
 * secas, lápides, cerca torta e fogos-fátuos, névoa baixa e o chão com ossos e crânios. As camadas correm em parallax
 * (mais devagar quanto mais longe) na velocidade dos pés, que cai com o dano; derrotado, tudo para. Num svg interno,
 * que recorta o cenário no quadro e não desce com o corpo na derrota.
 */
export function Graveyard({ speed }: { speed: number }) {
  return (
    <svg overflow="hidden">
      <defs>
        <linearGradient id="graveyard-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080B0A" />
          <stop offset=".6" stopColor="#152019" />
          <stop offset="1" stopColor="#34462F" />
        </linearGradient>
        <radialGradient id="graveyard-moon" cx=".4" cy=".35">
          <stop offset="0" stopColor="#F0F7E2" />
          <stop offset="1" stopColor="#A9C095" />
        </radialGradient>
        <radialGradient id="graveyard-halo">
          <stop offset=".3" stopColor="#B8E0A0" stopOpacity={0.22} />
          <stop offset="1" stopColor="#B8E0A0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="graveyard-wisp">
          <stop offset="0" stopColor={GLOW} stopOpacity={0.5} />
          <stop offset="1" stopColor={GLOW} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="graveyard-cloud">
          <stop offset=".4" stopColor="#090C0B" stopOpacity={0.8} />
          <stop offset="1" stopColor="#090C0B" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="graveyard-fog">
          <stop offset="0" stopColor="#A8C2A6" stopOpacity={0.16} />
          <stop offset="1" stopColor="#A8C2A6" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="graveyard-dirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B231C" />
          <stop offset=".25" stopColor="#111712" />
          <stop offset="1" stopColor="#080A09" />
        </linearGradient>
        <clipPath id="graveyard-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#graveyard-frame)">
        <rect width={W} height={330} fill="url(#graveyard-sky)" />
        {samples(18).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(8 + noise(k + 400) * 130)} r={num(0.4 + noise(k + 420) * 0.7)} fill="#DDE8D0" opacity={num(0.2 + noise(k + 440) * 0.5)} />)}
        <circle cx={112} cy={64} r={80} fill="url(#graveyard-halo)" />
        <circle cx={112} cy={64} r={28} fill="url(#graveyard-moon)" />
        <g fill="#7E9470" opacity={0.25}>
          <circle cx={104} cy={58} r={5} />
          <circle cx={120} cy={74} r={3.5} />
          <circle cx={116} cy={52} r={2.2} />
        </g>
        <Layer speed={speed} factor={0.05}>
          <g fill="url(#graveyard-cloud)">
            {[[60, 78, 60], [120, 70, 50], [300, 40, 90], [360, 48, 60], [520, 96, 80], [600, 88, 50]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.16} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={0.15}>{FAR_LAYER}</Layer>
        <Layer speed={speed} factor={0.45}>{MID_LAYER}</Layer>
        <Layer speed={speed} factor={0.7}>{FOG_LAYER}</Layer>
        <Layer speed={speed} factor={1}>{NEAR_LAYER}</Layer>
      </g>
    </svg>
  )
}
