import { samples, shade, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { Bark, bark, Oni, oni, Ridge, type Surface } from './Bark'
import { boxOn, draw, lerp, local, lower, many, R, range, strip, trace } from './romonDraw'
import { PALETTE, SNOW, type Season } from './layout'

/**
 * Telhado irimoya do Rōmon: a água da frente sobe do beiral de pontas viradas até o espigão, com o frontão de cada lado
 * na metade de cima. O portão fica à esquerda do olho, então só o frontão da direita mostra uma fresta da face dele.
 */
const HALF = 8.7
const EAVE = 9.9
const LIFT = 1.05
const TOP = 14.1
const FOOT = 0.52
const eaveY = (x: number) => EAVE + LIFT * Math.abs(x / HALF) ** 3.2
const EAVES = samples(60).map((t) => (t * 2 - 1) * HALF).map((x) => R(x, eaveY(x)))

// Borda da água da frente: do canto do beiral, em curva côncava, até o pé do frontão (v = FOOT) e dali ao espigão.
const slope = (v: number, dir: number): Pt => {
  const half = v < FOOT ? HALF - (HALF - 5.75) * (v / FOOT) ** 0.62 : 5.75 - 0.45 * ((v - FOOT) / (1 - FOOT))
  const y = v < FOOT ? EAVE + LIFT * (1 - v / FOOT) ** 2.2 + 1.95 * (v / FOOT) ** 1.15 : EAVE + 1.95 + (TOP - EAVE - 1.95) * ((v - FOOT) / (1 - FOOT)) ** 1.08
  return [dir * half, y]
}
const WATER: Surface = (a, t) => {
  const u = a * 2 - 1
  const [x, y] = slope(t, 1)
  const mid = EAVE + (TOP - EAVE) * (0.86 * t + 0.14 * t * t)
  const thick = 0.48 * (1 - t) ** 4 * (1 - 0.8 * u ** 6)
  return R(u * x, mid + (y - mid) * Math.abs(u) ** 3.2 + thick)
}
const BARK = bark(WATER, EAVES, { rows: 30, veins: 330, seed: 5000, slides: [{ a: 0.24, w: 0.1, t: 0.2 }, { a: 0.71, w: 0.15, t: 0.27 }] })

/*
 * Forro do beiral visto de baixo: k vai da borda (0) à parede (1). Duas fiadas de caibros (futanoki), a de fora
 * (hiendaruki) apoiada na travessa kioi e a de dentro (jidaruki) na terça sobre as mísulas.
 */
const WALL = 9.24
const under = (x: number, k: number): Pt => R(x * (1 - 0.36 * k), lerp(eaveY(x) - 0.12, WALL, k))
const KIOI = 0.46
const XS = range(-HALF + 0.24, HALF - 0.24, 0.274)
const soffit = (k: number) => samples(40).map((t) => under((t * 2 - 1) * (HALF - 0.12), k))
const tips = (k: number, w: number, h: number) => many(XS, (x) => {
  const [u, v] = under(x, k)
  return `M${(u - w / 2).toFixed(1)} ${(v - h / 2).toFixed(1)}h${w}v${h}h${-w}Z`
})
const RAFTERS = {
  field: poly([...soffit(0), ...soffit(1).reverse()]),
  outer: many(XS, (x) => seg(under(x, 0), under(x, KIOI))),
  inner: many(XS, (x) => seg(under(x, KIOI), under(x, 1))),
  kioi: strip(soffit(KIOI), -1.1, 0.7),
  kioiShade: strip(soffit(KIOI), 0.7, 2),
  outerTips: tips(0.05, 2.5, 2.2),
  innerTips: tips(KIOI + 0.13, 2.1, 1.7),
  purlin: strip(soffit(1), -1.4, 1.2),
  fascia: strip(EAVES, 0, 2.6),
  fasciaLight: trace(EAVES.map(([x, y]): Pt => [x, y + 0.7])),
  hips: many([-1, 1], (d) => poly([under(d * (HALF - 0.7), 1), under(d * (HALF - 0.1), 0.95), under(d * HALF, 0), under(d * (HALF - 0.55), 0.02)])),
  caps: many([-1, 1], (d) => poly([R(d * 8.72, EAVE + 1.02), R(d * 8.2, EAVE + 0.82), R(d * 8.16, EAVE + 0.62), R(d * 8.64, EAVE + 0.76)])),
}

export function Eaves({ s }: { s: Season }) {
  const [red, dark] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s]]
  return (
    <g>
      <path d={RAFTERS.field} fill={shade(dark, 0.55)} />
      <g fill="none">
        <path d={RAFTERS.inner} stroke={shade(red, 0.62)} strokeWidth="2.6" />
        <path d={RAFTERS.inner} stroke={shade(red, 0.82)} strokeWidth="0.8" transform="translate(-.7)" />
        <path d={RAFTERS.outer} stroke={shade(red, 0.76)} strokeWidth="2.8" />
        <path d={RAFTERS.outer} stroke={PALETTE.vermilionLight[s]} strokeWidth="0.8" opacity="0.7" transform="translate(-.8)" />
      </g>
      <path d={RAFTERS.kioiShade} fill="#200C0C" opacity="0.5" />
      <path d={RAFTERS.innerTips} fill={shade(PALETTE.gold[s], 0.9)} />
      <path d={RAFTERS.kioi} fill={shade(red, 0.86)} />
      <path d={RAFTERS.hips} fill={red} stroke={dark} strokeWidth="0.6" />
      <path d={RAFTERS.purlin} fill={shade(red, 0.7)} />
      <path d={RAFTERS.outerTips} fill={mix(PALETTE.gold[s], PALETTE.plaster[s], 0.45)} />
      <path d={RAFTERS.fascia} fill={red} />
      <path d={RAFTERS.fasciaLight} fill="none" stroke={PALETTE.vermilionLight[s]} strokeWidth="0.9" />
      <path d={RAFTERS.caps} fill={PALETTE.gold[s]} stroke={shade(PALETTE.gold[s], 0.55)} strokeWidth="0.5" />
    </g>
  )
}

/*
 * Frontão (hafu): o topo da casca dobra sobre a empena, e debaixo dela vêm a tábua vermelha com as ferragens douradas e,
 * à direita, a fresta da parede de treliça com o pingente gegyo.
 */
const GABLE = samples(16).map((t) => FOOT - 0.03 + t * (1 - FOOT + 0.03))
const verge = (d: number, out: number | ((v: number) => number)) => GABLE.map((v) => {
  const [x, y] = slope(v, d)
  return R(x + d * (typeof out === 'number' ? out : out(v)), y)
})
const ribbon = (d: number, a: number, b: number | ((v: number) => number)) => poly([...verge(d, a), ...verge(d, b).reverse()])
/*
 * A água de trás desce do espigão para longe do olho: na tela o pé dela cai mais baixo que o da frente e some atrás do
 * telhado, e é isso que fecha a empena. REAR são os pontos dessa borda, do pé ao vértice.
 */
const REAR = GABLE.map((v) => {
  const [x, y] = slope(v, 1)
  const far = Math.max(0, 1 - (v - FOOT) / (1 - FOOT))
  return R(x + 0.3 + 0.42 * far, y + 0.12 - 1.15 * far ** 1.1)
})
const across = (t: number, k: number): Pt => {
  const [a, b] = [verge(1, 0.28)[Math.round(t * 16)], REAR[Math.round(t * 16)]]
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
}
const PEDIMENT = {
  wall: poly([...verge(1, 0.1), ...[...REAR].reverse(), R(5.8, 11)]),
  battens: many([0.3, 0.55, 0.8], (k) => trace(samples(8).map((t) => across(t, k)))),
  tie: poly([across(0.3, 0), across(0.36, 1), across(0.45, 1), across(0.39, 0)]),
  tieLight: seg(across(0.39, 0), across(0.45, 1)),
  shade: ribbon(1, 0.28, 0.46),
  board: strip(REAR, -0.4, 2.6),
  boardLight: trace(lower(REAR, 0.2)),
  bark: strip(REAR, -3, -0.4),
}
function Pediment({ s }: { s: Season }) {
  const [red, dark] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s]]
  return (
    <g>
      <path d={PEDIMENT.wall} fill={shade(dark, 0.72)} />
      <path d={PEDIMENT.battens} fill="none" stroke={shade(red, 0.62)} strokeWidth="0.7" />
      <path d={PEDIMENT.tie} fill={shade(red, 0.74)} />
      <path d={PEDIMENT.tieLight} stroke={shade(PALETTE.vermilionLight[s], 0.8)} strokeWidth="0.5" />
      <path d={PEDIMENT.board} fill={shade(red, 0.66)} />
      <path d={PEDIMENT.boardLight} fill="none" stroke={shade(red, 0.95)} strokeWidth="0.5" />
      <path d={PEDIMENT.bark} fill={s === 3 ? SNOW : PALETTE.barkDark[s]} />
      <path d={PEDIMENT.shade} fill="#160808" opacity="0.4" />
    </g>
  )
}
const HAFU = {
  board: ribbon(1, 0.12, 0.32) + ribbon(-1, 0.1, 0.2),
  boardLight: trace(verge(1, 0.15)) + trace(verge(-1, 0.17)),
  bark: ribbon(1, -0.08, 0.14) + ribbon(-1, -0.08, 0.12),
  roll: trace(verge(1, -0.14)) + trace(verge(-1, -0.14)),
  metal: many([0.03, 0.5, 0.94], (t) => {
    const [x, y] = slope(FOOT + t * (1 - FOOT), 1)
    return boxOn(R, x + 0.1, x + 0.34, y - 0.13, y + 0.13) + boxOn(R, -x - 0.21, -x - 0.09, y - 0.13, y + 0.13)
  }),
  gegyo: draw(local(5.78, 13.05), 'M', [-0.13, 0.42], 'L', [0.13, 0.42], 'Q', [0.24, 0.2], [0.12, 0.06], 'Q', [0.2, -0.1], [0, -0.32], 'Q', [-0.2, -0.1], [-0.12, 0.06], 'Q', [-0.24, 0.2], [-0.13, 0.42], 'Z'),
  boss: draw(local(5.78, 13.24), 'M', [-0.07, 0], 'L', [0, 0.07], 'L', [0.07, 0], 'L', [0, -0.07], 'Z'),
}
function Gable({ s }: { s: Season }) {
  return (
    <g>
      <path d={HAFU.board} fill={PALETTE.vermilion[s]} />
      <path d={HAFU.boardLight} fill="none" stroke={PALETTE.vermilionLight[s]} strokeWidth="0.8" />
      <path d={HAFU.metal} fill={PALETTE.gold[s]} />
      <path d={HAFU.bark} fill={PALETTE.barkDark[s]} />
      <path d={HAFU.roll} fill="none" stroke={PALETTE.barkLight[s]} strokeWidth="1.3" opacity="0.6" />
      <path d={HAFU.gegyo} fill={shade(PALETTE.gold[s], 0.9)} stroke={shade(PALETTE.vermilionDark[s], 0.6)} strokeWidth="0.5" />
      <path d={HAFU.boss} fill={shade(PALETTE.gold[s], 0.45)} />
      {s === 3 && <path d={ribbon(1, -0.12, 0.08) + ribbon(-1, -0.12, 0.08)} fill={SNOW} />}
    </g>
  )
}

const ONI = [-1, 1].map((d) => oni(local(d * 5.5, TOP - 0.36, 1, d), d))
const SADDLE = range(-5.35, 5.35, 0.5945).map((x) => R(x, TOP - 0.32 + 0.12 * (x / 5.35) ** 2))
const CRESTS = range(-4.6, 4.6, 1.15).map((x) => R(x, TOP + 0.17 + 0.12 * (x / 5.35) ** 2))

export function RomonRoof({ s }: { s: Season }) {
  return (
    <g>
      <Eaves s={s} />
      <Pediment s={s} />
      <Bark s={s} b={BARK} />
      <Gable s={s} />
      <Ridge s={s} pts={SADDLE} k={19.5} crests={CRESTS} />
      {ONI.map((o, k) => <Oni key={k} s={s} o={o} k={19.5} />)}
    </g>
  )
}
