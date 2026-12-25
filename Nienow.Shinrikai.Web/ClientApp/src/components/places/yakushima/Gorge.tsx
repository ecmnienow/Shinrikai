import { shade, useDef } from '../../battle/art'
import { fringe } from './gorgeFringe'
import { bands, once, type Field } from './gorgeRelief'
import { blockField, pebbleField, wallField } from './gorgeRocks'
import { mix, PALETTE as P, type Season } from './layout'
import { lap } from './waterFlow'

type Ramp = [at: number, color: string][]
const tint = (ramp: Ramp, v: number) => {
  const k = Math.max(1, ramp.findIndex(([at]) => at >= v))
  const [[a, from], [b, to]] = [ramp[k - 1], ramp[k]]
  return mix(from, to, Math.min(1, Math.max(0, (v - a) / (b - a))))
}
// Do vão ao espelho do céu na rocha molhada, do escuro ao rosado aceso no granito seco, do vão à ponta acesa na folha.
const COLD = [0.03, 0.06, 0.09, 0.12, 0.155, 0.19, 0.23, 0.27, 0.32, 0.38, 0.45, 0.54, 0.66]
const DRY = [0.04, 0.09, 0.14, 0.19, 0.24, 0.29, 0.35, 0.41, 0.47, 0.54, 0.61, 0.69, 0.78, 0.88]
const cold = (s: Season): Ramp => [
  [0, shade(P.wallDark[s], 0.55)], [0.08, P.wallDark[s]], [0.22, P.wall[s]],
  [0.45, mix(P.wall[s], mix(P.skyTop[s], P.haze[s], 0.35), 0.3)], [0.85, mix(P.wall[s], mix(P.skyTop[s], P.haze[s], 0.5), 0.75)],
]
const dry = (s: Season): Ramp => [
  [0, mix(P.wallDark[s], P.graniteDark[s], 0.25)], [0.12, mix(P.wallDark[s], P.graniteDark[s], 0.8)], [0.3, P.graniteLow[s]],
  [0.5, P.granite[s]], [0.7, P.graniteLit[s]], [0.95, mix(P.graniteLit[s], P.light[s], 0.75)],
]
const leaf = (s: Season): Ramp => [[0.04, P.gap[s]], [0.25, P.leafDark[s]], [0.46, P.leaf[s]], [0.67, P.leafLight[s]], [0.88, P.leafTip[s]]]

/** Faixas de um campo: a rocha fria, a úmida (meio-termo) e a seca, cada uma na sua região, com sobra entre vizinhas. */
const layers = (field: Field) => {
  const { value, warm, mask } = field
  const only = (f: (q: number) => number) => mask.map((m, q) => Math.min(m, f(q) * 25))
  return {
    base: bands(field, value, [-1], mask)[0],
    cold: bands(field, value, COLD, only((q) => 0.6 - warm[q])),
    damp: bands(field, value, DRY, only((q) => Math.min(warm[q] - 0.42, 0.78 - warm[q]))),
    dry: bands(field, value, DRY, only((q) => warm[q] - 0.66)),
  }
}
const wall = once(() => layers(wallField()))
const bed = once(() => layers(pebbleField()))
const blocks = once(() => layers(blockField()))
const Painted = ({ of, s }: { of: ReturnType<typeof layers>; s: Season }) => {
  const [ice, sun] = [cold(s), dry(s)]
  return (
    <>
      <path d={of.base} fill={tint(ice, 0.05)} />
      {of.cold.map((d, k) => <path key={k} d={d} fill={tint(ice, COLD[k] + 0.02)} />)}
      {of.damp.map((d, k) => <path key={k} d={d} fill={mix(tint(ice, DRY[k] + 0.03), tint(sun, DRY[k] + 0.03), 0.5)} />)}
      {of.dry.map((d, k) => <path key={k} d={d} fill={tint(sun, DRY[k] + 0.03)} />)}
    </>
  )
}

/** Paredão, soleira, degrau de cima e leito: tudo o que é rocha parada atrás da água. */
export const Gorge = ({ s }: { s: Season }) => {
  const def = useDef()
  const green = leaf(s)
  const { mass, tones, levels } = fringe()
  return (
    <g>
      <Painted of={wall()} s={s} />
      <Painted of={bed()} s={s} />
      <g transform="scale(.5)">
        {mass.map((d, k) => <path key={k} d={d} fill={tint(green, 0.04)} />)}
        {tones.map((list, i) => {
          const tone = tint(green, levels[i] + 0.06)
          // As folhas da encosta direita (Forest.tsx), com a cor lisa de reserva.
          return (
            <g key={i} fill={`${def.url(`grove-right-${i}`)} ${tone}`} stroke={tone} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 6 3 5 0 4 2 7 4 6 1 5">
              {list.map((d, k) => <path key={k} d={d} />)}
            </g>
          )
        })}
      </g>
    </g>
  )
}
/** Blocos que ficam na frente da água, no pé da queda e no rio. */
export const Boulders = ({ s }: { s: Season }) => (
  <g>
    <Painted of={blocks()} s={s} />
    {lap(s).map((d, k) => <path key={k} d={d} fill={mix(P.waterShade[s], P.water[s], k / 2)} fillOpacity={0.55 + k * 0.2} />)}
  </g>
)
