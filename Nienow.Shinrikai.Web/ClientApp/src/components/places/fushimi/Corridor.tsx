import { noise, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { Bark, bark, Oni, oni, Ridge, type Surface } from './Bark'
import { Beam, Columns, Plates } from './Carpentry'
import { PALETTE, SNOW, tuft, type Season } from './layout'
import { lanterns, HungLanterns } from './Passage'
import { along, box, draw, drift, flower, lerp, line, local, many, R, range, SHADOW } from './romonDraw'

/**
 * Corredor lateral (kairō) dos dois lados do portão: vãos de janela renji entre pilares roliços, mísula simples em barco,
 * beiral de caibros à vista com as lanternas de bronze (tsuri-dōrō) e o telhado de casca com a cumeeira de telhas.
 */
const [SILL, HEAD] = [1.35, 2.75]
const EAVE = 3.72

function build(x0: number, x1: number) {
  const seed = 5400 + Math.round(x1)
  const posts = range(x0, x1, (x1 - x0) / Math.round((x1 - x0) / 2.1))
  const bays = posts.slice(1).map((x, k): Pt => [posts[k] + 0.27, x - 0.27])
  const water: Surface = (a, t) => R(lerp(lerp(x0 - 0.7, x1 + 0.7, a), lerp(x0 - 0.35, x1 + 0.35, a), t ** 0.7), 4.02 + 1.46 * t ** 1.2)
  const saddle = range(x0 - 0.35, x1 + 0.35, (x1 - x0 + 0.7) / 8).map((x) => R(x, 5.38))
  const rafters = range(x0 - 0.55, x1 + 0.55, 0.26)
  const frames = (pad: number) => many(bays, ([a, b]) => box(a + pad, b - pad, SILL + pad, HEAD - pad))
  const bars = bays.flatMap(([a, b]) => {
    const n = Math.round((b - a - 0.2) / 0.175)
    return range(0, n - 1, 1).map((k) => a + 0.1 + ((k + 0.5) * (b - a - 0.2)) / n)
  })
  return {
    posts,
    water,
    roof: bark(water, along(R(x0 - 0.7, EAVE), R(x1 + 0.7, EAVE), 40), { rows: 13, veins: Math.round((x1 - x0) * 9), seed, slides: x0 < 0 ? [{ a: 0.66, w: 0.09, t: 0.42 }, { a: 0.9, w: 0.05, t: 0.24 }] : [{ a: 0.3, w: 0.12, t: 0.34 }] }),
    saddle,
    crests: saddle.slice(0, -1).map(([x, y], k): Pt => [(x + saddle[k + 1][0]) / 2, y - 7]),
    cap: x0 < 0 ? oni(local(x0 - 0.35, 5.36, 0.76, -1), -1) : oni(local(x1 + 0.35, 5.36, 0.76), 1),
    lamps: bays.map(([a, b]): Pt => [(a + b) / 2, 3.12]),
    window: {
      frame: frames(0),
      hole: frames(0.1),
      frameLight: many(bays, ([a, b]) => box(a, b, HEAD - 0.045, HEAD) + box(a, a + 0.04, SILL, HEAD)),
      frameDark: many(bays, ([a, b]) => box(a, b, SILL, SILL + 0.04) + box(b - 0.04, b, SILL, HEAD)),
      frameCast: many(bays, ([a, b]) => box(a, b + 0.06, SILL - 0.07, SILL)),
      /*
       * O outro lado do corredor, pelas frestas: a janela dos fundos clara, deslocada para a direita pela profundidade, o
       * pilar de dentro e o piso encerado.
       */
      far: many(bays, ([a, b]) => box(a + 0.42, b - 0.12, 1.78, 2.5)),
      farPosts: many(bays, ([a, b]) => box(a + 0.16, a + 0.32, SILL + 0.1, HEAD - 0.1) + box((a + b) / 2 + 0.2, (a + b) / 2 + 0.26, 1.78, 2.5)),
      floor: many(bays, ([a, b]) => box(a + 0.1, b - 0.1, SILL + 0.1, SILL + 0.26)),
      lit: many(bars, (x) => box(x - 0.055, x, SILL + 0.1, HEAD - 0.1)),
      dim: many(bars, (x) => box(x, x + 0.04, SILL + 0.1, HEAD - 0.1)),
      // A travessa fina que amarra as barras por trás.
      tie: many(bays, ([a, b]) => box(a + 0.1, b - 0.1, 2.02, 2.08)),
      cast: many(bays, ([a, b]) => box(a + 0.1, b - 0.1, HEAD - 0.26, HEAD - 0.1) + box(a + 0.1, a + 0.18, SILL + 0.1, HEAD - 0.1)),
      studs: many(bays, ([a, b]) => many([a + 0.05, b - 0.05], (x) => flower(R(x, SILL + 0.05), 0.8, 4) + flower(R(x, HEAD - 0.05), 0.8, 4))),
    },
    plaster: {
      // Nuvens de umidade e o escorrido debaixo das vigas e dos peitoris.
      blotches: many(range(0, bays.length * 4, 1), (i) => tuft(R(lerp(x0, x1, noise(seed + i)), i % 2 ? 3.2 + noise(seed + i * 3) * 0.2 : 1.12 + noise(seed + i * 3) * 0.16), 3 + noise(seed + i * 5) * 6, 1 + noise(seed + i * 7) * 1.4, seed + i * 9, 8, 0.6)),
      runs: many(range(0, bays.length * 5, 1), (i) => {
        const x = lerp(x0, x1, noise(seed + 200 + i))
        const y = i % 2 ? 2.92 : SILL
        return poly([R(x, y), R(x + 0.05, y), R(x + 0.02, y - 0.1 - noise(seed + 240 + i) * 0.16)])
      }),
      cracks: many(posts.slice(0, -1), (x, i) => crack(R(x + 0.2, 3.3 - noise(seed + i) * 0.1), seed + i * 4)),
    },
    boats: many(posts, (x) => draw(local(x, 3.34), 'M', [-0.55, 0.18], 'L', [0.55, 0.18], 'L', [0.55, 0.12], 'Q', [0.48, 0], [0.3, 0], 'L', [-0.3, 0], 'Q', [-0.48, 0], [-0.55, 0.12], 'Z')),
    bellies: many(posts, (x) => draw(local(x, 3.34), 'M', [0.55, 0.12], 'Q', [0.48, 0], [0.3, 0], 'L', [-0.3, 0], 'Q', [-0.48, 0], [-0.55, 0.12])),
    boatTops: many(posts, (x) => line(x - 0.54, 3.505, x + 0.54, 3.505)),
    blocks: many(posts, (x) => box(x - 0.2, x + 0.2, 3.24, 3.35)),
    chamfers: many(posts, (x) => poly([R(x - 0.2, 3.24), R(x + 0.2, 3.24), R(x + 0.15, 3.18), R(x - 0.15, 3.18)])),
    // Caibros: a barriga clara de cada um no forro escuro e a ponta pintada.
    rafters: many(rafters, (x) => line(x, 3.62, x * 0.998, 3.53)),
    tips: many(rafters, (x) => box(x - 0.065, x + 0.065, 3.6, 3.72)),
    tipShade: many(rafters, (x) => box(x - 0.065, x + 0.065, 3.6, 3.63)),
    // Pé dos pilares, só entrevisto pela cerca: a pedra de base e a cinta de metal.
    stones: many(posts, (x) => draw(local(x, 0), 'M', [-0.28, 0], 'Q', [-0.26, 0.14], [-0.17, 0.16], 'L', [0.17, 0.16], 'Q', [0.26, 0.14], [0.28, 0], 'Z')),
    shoes: many(posts, (x) => box(x - 0.17, x + 0.17, 0.16, 0.5)),
    rot: many(posts, (x, i) => tuft(R(x + 0.06, 1.2), 1.6, 3 + noise(seed + i) * 2, seed + i * 3, 7, 0.7)),
    tiles: tiles(saddle),
  }
}
const crack = ([x, y]: Pt, seed: number) => `M${x.toFixed(1)} ${y.toFixed(1)}` + many([0, 1, 2], (k) => `l${((noise(seed + k) - 0.3) * 2.4).toFixed(1)} ${(0.8 + noise(seed + k + 9)).toFixed(1)}`)

/*
 * Cumeeira de telhas sobre a casca: fiadas chatas (noshi-gawara) de juntas desencontradas, a fila de telhas redondas do
 * topo (ganburi) e os discos (tomoe) que fecham o pé de cada fila.
 */
function tiles(saddle: Pt[]) {
  const [[xa, y], [xb]] = [saddle[0], saddle[saddle.length - 1]]
  const xs = (step: number, shift = 0) => range(0, Math.floor((xb - xa - shift) / step), 1).map((k) => xa + shift + k * step)
  return {
    joints: many(xs(8), (x) => seg([x, y - 1.6], [x, y - 3.6])) + many(xs(8, 4), (x) => seg([x, y - 10], [x, y - 11.4])),
    rounds: many(xs(5.2, 1), (x) => `M${x.toFixed(1)} ${(y - 11.6).toFixed(1)}a2.1 2.4 0 0 1 4.2 0Z`),
    glints: many(xs(5.2, 1), (x) => seg([x + 0.9, y - 12.9], [x + 2, y - 13.5])),
    discs: many(xs(5.2, 3), (x) => `M${(x - 1.5).toFixed(1)} ${(y - 0.6).toFixed(1)}a1.5 1.5 0 0 0 3 0Z`),
  }
}
type Parts = ReturnType<typeof build>
const SIDES = new Map([-19, 5.4].map((x0) => [x0, build(x0, x0 < 0 ? -5.4 : 11)]))
/** Lanternas de bronze do beiral, na tela; no verão as da esquerda dão lugar às de papel. */
export const eaveLamps = (s: Season) => [...SIDES].flatMap(([x0, p]) => (s === 1 && x0 < 0 ? [] : p.lamps)).map(([x, y]) => R(x, y))

function Windows({ s, w }: { s: Season; w: Parts['window'] }) {
  const green = PALETTE.renji[s]
  return (
    <g>
      <path d={w.frameCast} fill={SHADOW} opacity="0.3" />
      <path d={w.frame} fill={PALETTE.vermilion[s]} />
      <path d={w.frameLight} fill={PALETTE.vermilionLight[s]} />
      <path d={w.frameDark} fill={PALETTE.vermilionDark[s]} />
      <path d={w.hole} fill="#1C1412" />
      <path d={w.floor} fill="#6A3A22" />
      <path d={w.far} fill={mix(PALETTE.light[s], green, 0.4)} opacity={[0.55, 0.5, 0.7, 0.55][s]} />
      <path d={w.farPosts} fill={shade(PALETTE.vermilion[s], 0.55)} />
      <path d={w.tie} fill={shade(green, 0.45)} />
      <path d={w.lit} fill={mix(green, PALETTE.light[s], 0.2)} />
      <path d={w.dim} fill={shade(green, 0.62)} />
      <path d={w.cast} fill="#0E1412" opacity="0.46" />
      <path d={w.studs} fill={PALETTE.gold[s]} />
    </g>
  )
}

function Tiles({ s, t }: { s: Season; t: Parts['tiles'] }) {
  const clay = mix(PALETTE.barkDark[s], '#6A7078', 0.4)
  return (
    <g>
      <path d={t.joints} fill="none" stroke="#120C0A" strokeWidth="0.5" opacity="0.7" />
      <path d={t.discs} fill={clay} stroke="#120C0A" strokeWidth="0.35" />
      {s !== 3 && <path d={t.rounds} fill={clay} stroke="#120C0A" strokeWidth="0.35" />}
      {s !== 3 && <path d={t.glints} fill="none" stroke={mix(clay, PALETTE.light[s], 0.6)} strokeWidth="0.7" strokeLinecap="round" />}
    </g>
  )
}

export function Corridor({ s, x0, x1 }: { s: Season; x0: number; x1: number }) {
  const def = useDef()
  const p = SIDES.get(x0)!
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  // Até onde desce a sombra do beiral; o sol vem da esquerda e a borda dela se quebra em cada pilar.
  const reach = [2.75, 2.4, 3, 3.1][s]
  return (
    <g>
      <path d={box(x0, x1, 0, 3.7)} fill={PALETTE.plaster[s]} />
      <path d={p.plaster.blotches} fill={mix(PALETTE.plaster[s], '#8A7A62', 0.5)} opacity="0.26" />
      <path d={p.plaster.runs} fill="#7A6A54" opacity="0.4" />
      <path d={p.plaster.cracks} fill="none" stroke="#7A6A5C" strokeWidth="0.35" opacity="0.7" />
      <path d={box(x0, x1, 0, 1)} fill={shade(red, 0.8)} />
      <path d={many(range(x0, x1, 0.3), (x) => line(x, 0, x, 0.95))} fill="none" stroke={dark} strokeWidth="0.6" />
      <Windows s={s} w={p.window} />
      <Beam s={s} x0={x0} x1={x1} y={0.94} h={0.18} />
      <Beam s={s} x0={x0} x1={x1} y={2.92} h={0.2} />
      <Columns s={s} xs={p.posts} y0={0} y1={3.2} r={0.16} />
      <path d={p.rot} fill={shade(dark, 0.8)} opacity="0.28" />
      <path d={p.stones} fill={PALETTE.stoneLight[s]} />
      <path d={p.shoes} fill={PALETTE.gold[s]} />
      <Plates xs={p.posts} y={2.92} w={0.17} h={0.2} />
      <path d={p.boats + p.blocks} fill={SHADOW} opacity="0.35" transform="translate(1.2 1.6)" />
      <path d={p.chamfers} fill={shade(dark, 0.9)} />
      <path d={p.blocks} fill={mix(red, light, 0.5)} />
      <path d={p.boats} fill={mix(red, light, 0.2)} />
      <path d={p.bellies} fill="none" stroke={dark} strokeWidth="0.9" />
      <path d={p.boatTops} fill="none" stroke={light} strokeWidth="0.6" />
      <path d={box(x0 - 0.6, x1 + 0.6, 3.52, 3.74)} fill={shade(dark, 0.5)} />
      <path d={p.rafters} fill="none" stroke={shade(red, 0.86)} strokeWidth="2" />
      <path d={p.tips} fill={mix(PALETTE.gold[s], PALETTE.plaster[s], 0.45)} />
      <path d={p.tipShade} fill={shade(PALETTE.gold[s], 0.6)} />
      <path d={box(x0, x1, 2.3, 3.52)} fill={def.url('fi-gate-under')} />
      <path d={box(x0, x1, reach, 3.52) + many(p.posts, (x) => poly([R(x - 0.16, reach), R(x + 0.3, reach), R(x + 0.16, reach - 0.16), R(x - 0.16, reach - 0.1)]))} fill={SHADOW} opacity="0.18" />
      {s === 3 && (
        <path d={many(p.posts.slice(1), (x, k) => drift(along(R(p.posts[k] + 0.27, SILL - 0.01), R(x - 0.27, SILL - 0.01), 8), 1, 5450 + k * 9) + drift(along(R(p.posts[k] + 0.17, 1.12), R(x - 0.17, 1.12), 8), 1.5, 5460 + k * 9))} fill={SNOW} />
      )}
      <Bark s={s} b={p.roof} />
      <path d={poly([...samples(20).map((a) => p.water(a, 0.86)), ...samples(20).map((a) => p.water(1 - a, 1))])} fill={SHADOW} opacity={s === 3 ? 0.12 : 0.3} />
      <Ridge s={s} pts={p.saddle} k={14} crests={p.crests} />
      <Tiles s={s} t={p.tiles} />
      <Oni s={s} o={p.cap} k={14.8} />
      {!(s === 1 && x0 < 0) && <HungLanterns s={s} lamps={LAMPS.get(x0)!} />}
    </g>
  )
}
const LAMPS = new Map([...SIDES].map(([x0, p]) => [x0, lanterns(p.lamps)]))
