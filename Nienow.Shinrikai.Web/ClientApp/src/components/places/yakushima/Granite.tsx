import { shade, useDef, type Pt } from '../../battle/art'
import { depthIn } from './graniteField'
import { cracks, fringe, grain, greens, sheen, sheets, threads } from './graniteMarks'
import { relief, type Relief, type Slab } from './graniteRelief'
import { BACK, DUSK, LEFT_SLABS, RIGHT, SHOULDER, UPPER } from './graniteSlabs'
import { grove, type Crown, type Grove } from './grove'
import { mix, PALETTE as P, type Season } from './layout'

/**
 * O granito de Yakushima: a laje que desce da crista até o rio (Granite), com a película de água à parte (GraniteWet), as
 * lajes alaranjadas da encosta leste (RightRock) e as do morro do norte, na bruma (BackRock). O relevo sai de campos
 * calculados uma vez; a estação só troca as cores.
 */
// Dez tons, do fundo encharcado da calha à crista lavada, a partir da cor da rocha e da face acesa dela.
const tones = (s: Season, rock: string, lit: string) => {
  const low = mix(P.graniteLow[s], rock, 0.12)
  const wet = [shade(P.seep[s], 0.72), P.seep[s], P.graniteDark[s], mix(P.graniteDark[s], low, 0.5)]
  return [...wet, low, mix(low, rock, 0.55), mix(rock, lit, 0.12), mix(rock, lit, 0.68), mix(lit, P.water[s], 0.2), mix(lit, P.water[s], 0.5)]
}
const granite = (s: Season) => tones(s, P.granite[s], P.graniteLit[s])
// As do leste não têm calha preta: a sombra delas é o próprio ocre fechado.
const ochre = (s: Season) => {
  const rock = mix(P.ochre[s], P.graniteLit[s], 0.22)
  const sky = mix(P.light[s], P.water[s], 0.5)
  return [...[0.3, 0.38, 0.48, 0.6, 0.74, 0.88, 1].map((k) => shade(rock, k)), ...[0.25, 0.42, 0.6].map((t) => mix(P.ochre[s], sky, t))]
}
// A laje da sombra só recebe o azul do alto do céu.
const dusk = (s: Season) => granite(s).map((c, k) => mix(c, mix(P.shadow[s], P.skyTop[s], 0.25), 0.12 + 0.025 * k))
// O ar que se mete entre o mirante e o morro do norte: clareia a rocha e, mais ainda, o verde dela.
const air = (s: Season) => mix(P.haze[s], P.skyTop[s], 0.38)
const far = (s: Season) => granite(s).map((c) => mix(c, air(s), 0.36))
const GREEN = [P.gap, P.leaf, P.leafLight]

// A borda junto do rio e do paredão fica nua: ali a água lava a rocha.
const BANK: Pt[] = [
  [782, 494], [850, 548], [912, 600], [952, 640], [946, 676], [890, 716], [860, 730],
  [876, 696], [920, 676], [928, 652], [890, 612], [806, 536],
]
const detail = (slab: Slab) => {
  const r = relief(slab)
  return { ...r, cracks: cracks(r), sheets: sheets(r), threads: threads(r), grain: grain(r), greens: greens(r, ([x, y]) => depthIn(BANK, x, y) > 0) }
}
// Nada se monta no import: cada grupo nasce na primeira vez em que é pintado e serve às quatro estações, que só trocam as cores.
const once = <T,>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
const left = once(() => LEFT_SLABS.map(detail))
const wet = once(() => left().map(sheen))
const east = once(() => RIGHT.map(detail))
const north = once(() => BACK.map(relief))
// As copas miúdas que comem as bordas, no mesmo traço da mata em volta.
const rimOf = (rocks: Relief[], size: number, box: [number, number, number, number]) => {
  const own = rocks.flatMap(({ slab }) => (slab.crowns ?? []).map(([x, y, r], k): Crown => ({ x, y, r, tone: 0.35 + 0.5 * Math.sin(k * 2.3) })))
  return grove([...(size ? rocks.flatMap((r) => fringe(r, size)) : []), ...own].sort((p, q) => p.y - q.y), box, 1.5, [0.2, 0.36, 0.54, 0.72], 1.5)
}
const shoulderRim = once(() => rimOf(left().filter((r) => r.slab === SHOULDER), 0, [120, 130, 304, 200]))
const upperRim = once(() => rimOf(left().filter((r) => r.slab === UPPER), 0, [330, 238, 374, 282]))
const eastRim = once(() => rimOf(east(), 4.6, [1094, 420, 1284, 576]))
const northRim = once(() => rimOf(north(), 3, [748, 230, 1090, 322]))

const Mass = ({ r: { floor, levels }, ink }: { r: Relief; ink: string[] }) => (
  <>
    <path d={floor} fill={ink[0]} />
    {levels.map(([n, d]) => d && <path key={n} d={d} fill={ink[n]} />)}
  </>
)
const Rock = ({ r, s, ink, glow }: { r: ReturnType<typeof detail>; s: Season; ink: string[]; glow?: string[] }) => (
  <g>
    <Mass r={r} ink={ink} />
    {glow?.map((fill) => <path key={fill} d={r.outline} fill={fill} />)}
    <g fill="none">
      <path d={r.threads.dark} stroke={ink[2]} strokeWidth={6} opacity={0.42} />
      <path d={r.threads.light} stroke={ink[8]} strokeWidth={5} opacity={0.55} />
    </g>
    <path d={r.grain.dark} fill={ink[4]} opacity={0.5} />
    <path d={r.grain.light} fill={ink[9]} opacity={0.6} />
    <path d={r.sheets.map((e) => e.cast).join('')} fill={ink[2]} opacity={0.32} />
    <path d={r.sheets.map((e) => e.dark).join('') + r.cracks.dark} fill={ink[0]} />
    <path d={r.sheets.map((e) => e.arris).join('')} fill={ink[9]} />
    <path d={r.cracks.lip} fill="none" stroke={ink[9]} strokeWidth={6} opacity={0.6} />
    {GREEN.map((c, k) => <path key={k} d={r.greens[k]} fill={c[s]} />)}
  </g>
)

export const Granite = ({ s }: { s: Season }) => {
  const def = useDef()
  const glow = [def.url('granite-sky'), def.url('granite-foot')]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('granite-sky')} gradientUnits="userSpaceOnUse" x1={6200} y1={2300} x2={4700} y2={3900}>
          <stop offset={0} stopColor={mix(P.skyLow[s], P.skyTop[s], 0.12)} stopOpacity={0.26} />
          <stop offset={1} stopColor={P.haze[s]} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('granite-foot')} gradientUnits="userSpaceOnUse" x1={7100} y1={5500} x2={8000} y2={7000}>
          <stop offset={0} stopColor={P.shadow[s]} stopOpacity={0} />
          <stop offset={1} stopColor={P.shadow[s]} stopOpacity={0.48} />
        </linearGradient>
      </defs>
      <g transform="scale(.1)">
        {left().map((r) => <Rock key={r.slab.seed} r={r} s={s} ink={r.slab === DUSK ? dusk(s) : granite(s)} glow={glow} />)}
      </g>
      <Rim g={shoulderRim()} s={s} />
      <Rim g={upperRim()} s={s} />
    </g>
  )
}
/** Brilho da água nos escorridos, para o conjunto ligar por cima de Granite: forte depois da chuva do verão. */
export const GraniteWet = ({ s }: { s: Season }) => (
  <g transform="scale(.1)" opacity={[0.6, 0.9, 0.5, 0.35][s]}>
    <path d={wet().map((w) => w.film).join('')} fill={mix(P.waterShade[s], P.graniteLow[s], 0.35)} opacity={0.5} />
    <path d={wet().map((w) => w.glint).join('')} fill={P.water[s]} opacity={0.75} />
  </g>
)
// Os tons da mata, do vão à ponta acesa, com o ar do plano.
const Rim = ({ g, s, haze = 0 }: { g: Grove; s: Season; haze?: number }) => {
  const tones = [P.gap[s], mix(P.gap[s], P.leafDark[s], 0.9), mix(P.leafDark[s], P.leaf[s], 0.75), mix(P.leaf[s], P.leafLight[s], 0.6), P.leafLight[s]]
  // O tracejado irregular na cor do próprio tom faz da borda folhagem miúda, como na mata.
  const leafy = { strokeWidth: 3, strokeLinecap: 'round' as const, strokeDasharray: '1 6 3 5 0 4 2 7 4 6 1 5' }
  return (
    <g transform="scale(.5)" {...leafy}>
      {[g.mass, ...g.tones].map((d, k) => {
        const ink = mix(tones[k], air(s), haze)
        return <path key={k} d={d.join('')} fill={ink} stroke={ink} />
      })}
    </g>
  )
}
export const RightRock = ({ s }: { s: Season }) => (
  <g>
    <g transform="scale(.1)">{east().map((r) => <Rock key={r.slab.seed} r={r} s={s} ink={ochre(s)} />)}</g>
    <Rim g={eastRim()} s={s} />
  </g>
)
export const BackRock = ({ s }: { s: Season }) => {
  const def = useDef()
  return (
    <g>
      <g transform="scale(.1)">
        <linearGradient id={def.id('granite-mist')} gradientUnits="userSpaceOnUse" x1={0} y1={2620} x2={0} y2={3060}>
          <stop offset={0} stopColor={air(s)} stopOpacity={0} />
          <stop offset={1} stopColor={air(s)} stopOpacity={0.5} />
        </linearGradient>
        {north().map((r) => (
          <g key={r.slab.seed}>
            <Mass r={r} ink={far(s)} />
            <path d={r.outline} fill={def.url('granite-mist')} />
          </g>
        ))}
      </g>
      <Rim g={northRim()} s={s} haze={0.18} />
    </g>
  )
}
