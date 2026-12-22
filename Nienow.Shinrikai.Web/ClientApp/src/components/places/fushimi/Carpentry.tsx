import { samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly } from '../fluelen/draw'
import { box, draw, line, local, many, R, range, SHADOW } from './romonDraw'
import { PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/** Peças de marcenaria comuns ao portão e aos corredores, e os degradês de material de todo o conjunto. */
export function Materials({ s }: { s: Season }) {
  const def = useDef()
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  const stops = (list: [number, string, number?][]) => list.map(([o, c, a = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)
  return (
    <defs>
      {/* Cilindro: a luz bate à esquerda do meio, e a borda da sombra ainda pega o reflexo do piso. */}
      <linearGradient id={def.id('fi-gate-round')}>
        {stops([[0, mix(red, dark, 0.45)], [0.12, red], [0.3, light], [0.42, mix(light, red, 0.5)], [0.6, red], [0.86, dark], [0.95, shade(dark, 0.86)], [1, mix(dark, red, 0.4)]])}
      </linearGradient>
      <linearGradient id={def.id('fi-gate-gold')} x1="0" y1="0" x2="1" y2="0.4">
        {stops([[0, shade(PALETTE.gold[s], 0.8)], [0.3, '#FFF0B8'], [0.5, PALETTE.gold[s]], [1, shade(PALETTE.gold[s], 0.52)]])}
      </linearGradient>
      <linearGradient id={def.id('fi-gate-roof')} x1="0" y1="0" x2="1" y2="0.55">
        {stops([[0, mix(PALETTE.barkLight[s], PALETTE.light[s], 0.3)], [0.38, mix(PALETTE.bark[s], PALETTE.barkLight[s], 0.3)], [0.7, PALETTE.bark[s]], [1, mix(PALETTE.bark[s], PALETTE.barkDark[s], 0.65)]])}
      </linearGradient>
      {/* A água é côncava: escurece no íngreme do alto e abre no raso junto do beiral. */}
      <linearGradient id={def.id('fi-gate-sheen')} x1="0" y1="0" x2="0" y2="1">
        {stops([[0, PALETTE.barkDark[s], 0.42], [0.3, PALETTE.barkDark[s], 0.06], [0.62, PALETTE.light[s], 0.05], [0.84, PALETTE.light[s], 0.2], [1, PALETTE.light[s], 0.04]])}
      </linearGradient>
      {/* Lado do sol e lado da sombra de cada água. */}
      <linearGradient id={def.id('fi-gate-sides')}>
        {stops([[0, PALETTE.light[s], 0.24], [0.32, PALETTE.light[s], 0.04], [0.62, SHADOW, 0.04], [1, SHADOW, 0.34]])}
      </linearGradient>
      <linearGradient id={def.id('fi-gate-snow')} x1="0" y1="0" x2="1" y2="0.6">
        {stops([[0, '#FFFFFF'], [0.35, SNOW], [0.7, mix(SNOW, SNOW_SHADE, 0.55)], [1, mix(SNOW_SHADE, '#9FB4D2', 0.35)]])}
      </linearGradient>
      <linearGradient id={def.id('fi-gate-under')} x1="0" y1="0" x2="0" y2="1">
        {stops([[0, SHADOW, 0.46], [0.55, SHADOW, 0.17], [1, SHADOW, 0]])}
      </linearGradient>
      <linearGradient id={def.id('fi-gate-inside')} x1="0" y1="0" x2="0" y2="1">
        {stops([[0, '#170B0C'], [0.6, '#3A1C16'], [1, '#5E3222']])}
      </linearGradient>
      {/* Sol rasante do poente (outono) ou claridade da manhã, da esquerda para a direita. */}
      <linearGradient id={def.id('fi-gate-sun')}>
        {stops([[0, PALETTE.light[s], [0.2, 0.18, 0.42, 0.12][s]], [0.6, PALETTE.light[s], 0.05], [1, SHADOW, 0.16]])}
      </linearGradient>
    </defs>
  )
}

/** Pilares redondos: fuste, sombra na parede, base de pedra (soseki) e a cinta de metal do pé (nemaki) quando há foot. */
export function Columns({ s, xs, y0, y1, r, foot = false }: { s: Season; xs: number[]; y0: number; y1: number; r: number; foot?: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={many(xs, (x) => box(x + r, x + r + 0.13, y0, y1))} fill={SHADOW} opacity="0.26" />
      {xs.map((x) => <path key={x} d={box(x - r, x + r, y0, y1)} fill={def.url('fi-gate-round')} />)}
      {foot && (
        <g>
          <path d={many(xs, (x) => draw(local(x, y0), 'M', [-r - 0.14, -0.05], 'Q', [-r - 0.12, 0.1], [-r, 0.12], 'L', [r, 0.12], 'Q', [r + 0.12, 0.1], [r + 0.14, -0.05], 'Z'))} fill={PALETTE.stoneLight[s]} />
          <path d={many(xs, (x) => draw(local(x, y0), 'M', [r * 0.2, 0.12], 'L', [r, 0.12], 'Q', [r + 0.12, 0.1], [r + 0.14, -0.05], 'L', [r * 0.3, -0.05], 'Z'))} fill={PALETTE.stoneDark[s]} opacity="0.6" />
          {xs.map((x) => <path key={x} d={box(x - r - 0.015, x + r + 0.015, y0 + 0.12, y0 + 0.44)} fill={def.url('fi-gate-gold')} />)}
          <path d={many(xs, (x) => many([-0.6, 0, 0.6], (k) => draw(local(x + k * r, y0 + 0.28), 'M', [0, 0.09], 'L', [0.05, 0], 'L', [0, -0.09], 'L', [-0.05, 0], 'Z')))} fill="#5A3A18" opacity="0.7" />
          <path d={many(xs, (x) => line(x - r, y0 + 0.4, x + r, y0 + 0.4) + line(x - r, y0 + 0.17, x + r, y0 + 0.17))} fill="none" stroke="#5A3A18" strokeWidth="0.5" opacity="0.7" />
        </g>
      )}
    </g>
  )
}

/** Viga deitada: topo aceso, barriga na sombra e a sombra dela na parede. */
export const Beam = ({ s, x0, x1, y, h }: { s: Season; x0: number; x1: number; y: number; h: number }) => (
  <g>
    <path d={box(x0, x1, y - 0.12, y)} fill={SHADOW} opacity="0.32" />
    <path d={box(x0, x1, y, y + h)} fill={PALETTE.vermilion[s]} />
    <path d={box(x0, x1, y + h * 0.74, y + h)} fill={PALETTE.vermilionLight[s]} opacity="0.75" />
    <path d={box(x0, x1, y, y + h * 0.26)} fill={PALETTE.vermilionDark[s]} opacity="0.75" />
  </g>
)

/** Ferragem dourada que abraça a viga no pilar, com as pontas recortadas e o cravo no meio. */
const plate = (x: number, y: number, w: number, h: number) =>
  draw(local(x, y), 'M', [-w, 0], 'L', [w, 0], 'Q', [w * 0.86, h * 0.25], [w * 1.16, h / 2], 'Q', [w * 0.86, h * 0.75], [w, h], 'L', [-w, h], 'Q', [-w * 0.86, h * 0.75], [-w * 1.16, h / 2], 'Q', [-w * 0.86, h * 0.25], [-w, 0], 'Z')
export function Plates({ xs, y, w, h }: { xs: number[]; y: number; w: number; h: number }) {
  const def = useDef()
  const dots = (r: number) => many(xs, (x) => poly(samples(8).slice(0, -1).map((t): Pt => R(x + r * Math.cos(t * 2 * Math.PI), y + h / 2 + r * Math.sin(t * 2 * Math.PI)))))
  return (
    <g>
      {xs.map((x) => <path key={x} d={plate(x, y, w, h)} fill={def.url('fi-gate-gold')} />)}
      <path d={many(xs, (x) => line(x - w * 0.86, y + h * 0.14, x + w * 0.86, y + h * 0.14) + line(x - w * 0.86, y + h * 0.86, x + w * 0.86, y + h * 0.86))} fill="none" stroke="#5A3A18" strokeWidth="0.5" opacity="0.6" />
      <path d={dots(0.08)} fill="#6A4418" />
      <path d={dots(0.045)} fill="#FFF0B8" />
    </g>
  )
}

/** Janela de grade (renji): barras verdes de quina para fora, uma face no sol e outra na sombra, na moldura vermelha. */
export function Renji({ s, x0, x1, y0, y1 }: { s: Season; x0: number; x1: number; y0: number; y1: number }) {
  const n = Math.round((x1 - x0 - 0.2) / 0.175)
  const bars = range(0, n - 1, 1).map((k) => x0 + 0.1 + ((k + 0.5) * (x1 - x0 - 0.2)) / n)
  const green = PALETTE.renji[s]
  return (
    <g>
      <path d={box(x0, x1, y0, y1)} fill={PALETTE.vermilion[s]} />
      <path d={box(x0, x1, y1 - 0.045, y1) + box(x0, x0 + 0.04, y0, y1)} fill={PALETTE.vermilionLight[s]} />
      <path d={box(x0, x1, y0, y0 + 0.04) + box(x1 - 0.04, x1, y0, y1)} fill={PALETTE.vermilionDark[s]} />
      <path d={box(x0 + 0.1, x1 - 0.1, y0 + 0.1, y1 - 0.1)} fill={shade(green, 0.28)} />
      <path d={many(bars, (x) => box(x - 0.055, x, y0 + 0.1, y1 - 0.1))} fill={mix(green, PALETTE.light[s], 0.22)} />
      <path d={many(bars, (x) => box(x, x + 0.045, y0 + 0.1, y1 - 0.1))} fill={shade(green, 0.72)} />
      <path d={box(x0 + 0.1, x1 - 0.1, y1 - 0.24, y1 - 0.1) + box(x0 + 0.1, x0 + 0.17, y0 + 0.1, y1 - 0.1)} fill="#0E1412" opacity="0.42" />
    </g>
  )
}
