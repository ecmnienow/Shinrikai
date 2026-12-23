import { memo, type CSSProperties } from 'react'
import { useDef, type Pt } from '../../battle/art'
import { dab, disc, rng } from './draw'
import { H, W, type Season } from './layout'

/** Céu do planalto: cúmulos no verão, nuvens leves na primavera, cirros altos no outono e o azul limpo da manhã de geada. */
const SKY = [
  ['#2E7FCB', '#5EA6E2', '#A9D6F0', '#F0F4E0'],
  ['#1C5CB4', '#3F88D3', '#93C4E8', '#E9EEDD'],
  ['#3A78B8', '#74A6CE', '#C8D2CC', '#FBE3B0'],
  ['#2F6FB6', '#6AA3D6', '#B4D3E8', '#F7E8DA'],
]
// Bolha: a cor do lado do sol, do corpo e da barriga.
const CLOUD = [['#FFFFFF', '#F8FBFD', '#DCE8F2', '#C2D6E8'], ['#FFFFFF', '#F6F8FB', '#D3DFEC', '#B4C8DE'], ['#FFFBF0', '#FFF2DC', '#EBD6C0', '#CDB8AE'], ['#FFFFFF', '#FBF4F0', '#E6E0E4', '#CCD2DE']]
/** Cúmulo: centro da base, meia largura, altura, semente, deriva e duração. */
type Cumulus = [number, number, number, number, number, number, number]
const CUMULI: Cumulus[][] = [
  [[470, 258, 130, 62, 11, 26, 58], [1080, 210, 150, 54, 29, -22, 74], [240, 262, 90, 44, 41, 18, 66]],
  [[520, 262, 190, 150, 11, 24, 62], [1130, 236, 210, 120, 29, -20, 80], [250, 276, 130, 84, 41, 16, 70]],
  [[560, 280, 120, 34, 17, 20, 70]],
  [],
]
const cumulus = ([x, y, w, h, seed]: Cumulus) => {
  const r = rng(seed)
  return Array.from({ length: 120 }, (): [Pt, number] => {
    const u = r(-1, 1)
    const env = (1 - u * u) ** 0.8 * (0.72 + 0.28 * Math.sin(u * 7 + seed))
    return [[x + u * w, y - r() ** 0.8 * h * env], w * r(0.05, 0.17) * (0.55 + env * 0.5)]
  }).sort((a, b) => a[0][1] - b[0][1])
}
// Cirros: fibras longas e translúcidas, que se somam em véus penteados pelo vento.
const CIRRUS = Array.from({ length: 5 }, (_, k) => {
  const r = rng(300 + k * 7)
  const [x, y] = [360 + k * 200, 40 + r(0, 130)]
  return Array.from({ length: 13 }, () => dab(x + r(-110, 110), y + r(-16, 16), r(120, 300), r(3, 13), -0.16 + r(-0.05, 0.05)))
})
const CIRRUS_O = [0.08, 0, 0.17, 0.07]

export const Sky = memo(({ s }: { s: Season }) => {
  const { id, url } = useDef()
  const drift = (dx: number, dur: number) => ({ '--dx': `${dx}px`, animationDuration: `${dur}s` }) as CSSProperties
  return (
    <g>
      <defs>
        <linearGradient id={id('cx-sky')} x1="0" y1="0" x2="0" y2="1">
          {SKY[s].map((c, k) => <stop key={c} offset={[0, 0.22, 0.4, 0.52][k]} stopColor={c} />)}
        </linearGradient>
        <radialGradient id={id('cx-puff')} cx="0.34" cy="0.26" r="0.8">
          {CLOUD[s].map((c, k) => <stop key={k} offset={[0, 0.5, 0.8, 1][k]} stopColor={c} />)}
        </radialGradient>
        <radialGradient id={id('cx-sun')}>
          <stop offset="0" stopColor="#FFF6DC" stopOpacity="0.85" />
          <stop offset="0.4" stopColor="#FFE9B8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#FFE9B8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={url('cx-sky')} />
      <path d={disc([190, 40], 420, 300)} fill={url('cx-sun')} opacity={[0.6, 0.4, 0.8, 0.95][s]} />
      {CIRRUS_O[s] > 0 && CIRRUS.map((fibres, k) => <g key={k} className="cx-drift" style={drift(k % 2 ? 40 : -34, 90 + k * 12)} fill="#FFFFFF">{fibres.map((d) => <path key={d} d={d} opacity={CIRRUS_O[s]} />)}</g>)}
      {CUMULI[s].map((c) => (
        <g key={c[4]} className="cx-drift" style={drift(c[5], c[6])} fill={url('cx-puff')}>
          {cumulus(c).map(([p, r], k) => <path key={k} d={disc(p, r)} />)}
        </g>
      ))}
    </g>
  )
})
