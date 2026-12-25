import { shade, type Pt } from '../../battle/art'
import { line, p2, smooth } from '../body/kin'
import type { FacePalette } from '../parts/Face'
import { tonesOf } from './features'
import { brush, swell } from './pen'
import { Soft } from './Soft'

/**
 * Nariz em três quartos. O contorno do lado de lá (raiz, dorso, ponta) dá o caráter; a asa e a narina de cá, a largura.
 * Desvios em unidades do rosto, a partir de um nariz médio.
 */
export type NoseShape = {
  /** Desce a ponta e a base. */
  len: number
  /** Raiz funda (negativo) ou alta. */
  root: number
  bridge: number
  /** Dorso convexo. */
  hump: number
  /** Projeção da ponta, quanto ela arrebita, quanto cai sobre a base e quanto é redonda. */
  out: number
  up: number
  hook: number
  ball: number
  wing: number
  wingH: number
  open: number
  /** Narina em fenda, de serpente. */
  slit: boolean
  /** Peso do traço e das sombras, e quanto a ponta avermelha. */
  line: number
  relief: number
  red: number
}
const MEDIUM: NoseShape = { len: 0, root: 0, bridge: 0, hump: 0, out: 0, up: 0, hook: 0, ball: 0, wing: 0, wingH: 0, open: 1, slit: false, line: 1, relief: 1, red: 0 }

export function Nose({ shape, palette, id }: { shape: Partial<NoseShape>; palette: FacePalette; id: string }) {
  const { len, root, bridge, hump, out, up, hook, ball, wing, wingH, open, slit, line: weight, relief, red } = { ...MEDIUM, ...shape }
  const { skin } = palette
  const { warm, shadow, deep } = tonesOf(palette)
  const far: Pt[] = [
    [84.8 - root * 0.6, 101],
    [83.8 - root, 109],
    [82.7 - root * 0.8 - bridge * 0.3 - hump * 0.85, 118 + len * 0.1],
    [80.7 - root * 0.3 - bridge * 0.8 - hump, 127.4 + len * 0.35],
    [78 - bridge - hump * 0.3 - out * 0.35, 135.8 + len * 0.7],
    [75.2 - bridge * 0.5 - out - ball * 0.35, 141.4 + len - up * 0.8 + hook * 0.6 - ball * 0.4],
    [74 - bridge * 0.3 - out - ball * 0.55, 145 + len - up + hook],
    [75.3 - bridge * 0.2 - out * 0.8 - ball * 0.2, 148.2 + len - up * 0.8 + hook * 1.1 + ball * 0.45],
    [78.6 - out * 0.3, 150 + len - up * 0.35 + hook * 0.5 + ball * 0.25],
  ]
  const tip = far[6]
  const ala: Pt[] = [[88.2 + wing * 0.6, 141.6 + len - wingH], [91.6 + wing, 143.8 + len - wingH * 0.6], [92.8 + wing * 1.1, 147.4 + len], [90.8 + wing * 0.9, 150.4 + len], [87.4 + wing * 0.5, 150.6 + len]]
  const base: Pt = [82.6, 151 + len]
  const body = `${line(far)}L${p2(base)}${smooth([base, [87.4 + wing * 0.5, 150.8 + len], ala[3], ala[2], ala[1], ala[0], [100, 130], [100, 101]])}Z`
  const y = 149.9 + len - up * 0.2
  const nostril = slit
    ? brush([[82.4, 149.4 + len], [84.8, 147.6 + len], [88.2 + wing * 0.4, 146.4 + len]], swell(1.15 * open, 0.45))
    : `M81.9 ${y}C82.6 ${147.7 + len - open * 0.6 - up * 0.3} ${86 + wing * 0.3} ${146.9 + len - open * 0.7} ${88.6 + wing * 0.6} ${149.3 + len}C${86.4 + wing * 0.3} ${149 + len + open * 0.2} 83.6 ${149.7 + len + open * 0.3} 81.9 ${y}Z`
  const farNostril = slit
    ? brush([[77.2 - out * 0.3, 149.4 + len + hook * 0.4], [78.4 - out * 0.2, 148 + len + hook * 0.3], [79.8, 147.2 + len]], swell(0.9 * open))
    : brush([[77.4 - out * 0.3, 149.2 + len - up * 0.4 + hook * 0.4], [79 - out * 0.2, 148.5 + len - up * 0.5 + hook * 0.3], [80.2, 149.3 + len - up * 0.2]], swell(0.8 * open))
  return (
    <g>
      <defs>
        <clipPath id={`${id}-clip`}><path d={`${line(far)}L${p2(base)}L${87.4 + wing * 0.5} ${151.2 + len}L106 ${152 + len}V98H84Z`} /></clipPath>
        <linearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="84" y1="112" x2={98 + wing} y2="115.8">
          <stop offset=".3" stopColor={skin} />
          <stop offset="1" stopColor={skin} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-rise`} gradientUnits="userSpaceOnUse" x1="0" y1="101" x2="0" y2="108">
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id={`${id}-root`} maskUnits="userSpaceOnUse" x="60" y="98" width="50" height="66"><rect x="60" y="98" width="50" height="66" fill={`url(#${id}-rise)`} /></mask>
        {/* Paralelo ao dorso: nasce na quina, enche o plano lateral e some na bochecha. */}
        <linearGradient id={`${id}-side`} gradientUnits="userSpaceOnUse" x1={86 - root * 0.5 - bridge * 0.3} y1="112" x2={99.5 - root * 0.4} y2="115.6">
          <stop offset="0" stopColor={shadow} stopOpacity={0} />
          <stop offset=".3" stopColor={shadow} stopOpacity={0.4} />
          <stop offset=".55" stopColor={shadow} stopOpacity={0.24} />
          <stop offset="1" stopColor={shadow} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-drop`} gradientUnits="userSpaceOnUse" x1="0" y1="106" x2="0" y2={147 + len}>
          <stop offset="0" stopColor="#000" />
          <stop offset=".32" stopColor="#fff" />
          <stop offset=".72" stopColor="#ccc" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${id}-plane`} maskUnits="userSpaceOnUse" x="70" y="100" width="40" height="62"><rect x="70" y="100" width="40" height="62" fill={`url(#${id}-drop)`} /></mask>
        <Soft id={`${id}-shade`} color={shadow} peak={0.62} />
        <Soft id={`${id}-warm`} color={warm} peak={0.5} />
        <Soft id={`${id}-glow`} color="#FFFFFF" peak={0.85} />
        {red > 0 && <Soft id={`${id}-flush`} color={palette.blush} peak={0.9} />}
      </defs>
      {/* Sombra que o nariz deita no lábio de cima e na bochecha de cá. */}
      <ellipse cx={84.6 + wing * 0.4} cy={152.6 + len} rx={11 + wing} ry="3.6" fill={`url(#${id}-warm)`} opacity={0.8 * relief} />
      <ellipse cx={95 + wing} cy={146.6 + len} rx="5" ry="6" fill={`url(#${id}-shade)`} opacity={0.24 * relief} />
      <g mask={`url(#${id}-root)`}>
        <path d={body} fill={`url(#${id}-skin)`} />
        <g clipPath={`url(#${id}-clip)`}>
          <rect x="78" y="104" width="30" height={50 + len} fill={`url(#${id}-side)`} mask={`url(#${id}-plane)`} opacity={relief} />
          {/* Sob a ponta e no sulco que a separa da asa. */}
          <ellipse cx={79.6 - out * 0.4} cy={150.6 + len - up * 0.3 + hook * 0.6} rx="7.4" ry={3.6 + ball * 0.4} fill={`url(#${id}-shade)`} opacity={0.95 * relief} />
          <ellipse cx={86 + wing * 0.4} cy={144.4 + len - wingH * 0.4} rx="2.4" ry="5.6" fill={`url(#${id}-shade)`} transform={`rotate(-14 86 ${144.4 + len})`} opacity={0.42 * relief} />
          <ellipse cx={90.4 + wing} cy={150 + len} rx="4.6" ry="2.6" fill={`url(#${id}-shade)`} opacity={0.75 * relief} />
          {red > 0 && <ellipse cx={tip[0] + 9} cy={tip[1] + 0.6} rx="16" ry="8.5" fill={`url(#${id}-flush)`} opacity={red} />}
        </g>
      </g>
      <path d={brush(far.slice(2, 6).map(([x, fy], i): Pt => [x + 2.7 + i * 0.15, fy]), swell(1.9 + ball * 0.2, 0.6))} fill="#FFFFFF" opacity={0.12} />
      <ellipse cx={tip[0] + 3.4 + ball * 0.2} cy={tip[1] - 1.6} rx={2.5 + ball * 0.5} ry={2 + ball * 0.4} fill={`url(#${id}-glow)`} opacity={0.6} />
      <ellipse cx={90 + wing * 0.9} cy={144.8 + len - wingH * 0.5} rx="1.6" ry="1.3" fill={`url(#${id}-glow)`} opacity={0.25} />
      {/* Traço fino no dorso e cheio na ponta. */}
      <path d={brush(far.slice(1), (t) => weight * (0.12 + 1.02 * Math.sin(Math.PI * t ** 1.75) ** 0.9))} fill={deep} opacity={0.6} />
      <path d={nostril} fill={shade(deep, 0.8)} opacity={0.78} />
      <path d={farNostril} fill={deep} opacity={0.55} />
      <path d={brush([...ala, [84.4 + wing * 0.2, 151.3 + len]], swell(0.75 * weight, 0.6))} fill={deep} opacity={0.42} />
    </g>
  )
}
