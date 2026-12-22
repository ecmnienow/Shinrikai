import { noise, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { draw, drift, lerp, many, strip, trace, type Face } from './romonDraw'
import { on, PALETTE, SNOW, SNOW_SHADE, tuft, type Season } from './layout'
import { RoofSnow, roofSnow, type Slide } from './RoofSnow'
import { oval } from './Trees'

/**
 * Hiwadabuki, a cobertura de casca de hinoki do portão, dos corredores e do salão principal. O ponto (a, t) da água vai
 * da ponta esquerda à direita (a) e do beiral ao espigão (t); cut é a borda de baixo do corte da casca.
 */
export type Surface = (a: number, t: number) => Pt
type Options = { rows: number; veins: number; seed: number; slides: Slide[] }
const LEAVES = ['#C8321C', '#E8742A', '#F0B23C']
const N = 48

const course = (S: Surface, t: number, a0 = 0, a1 = 1) => trace(samples(32).map((k) => S(lerp(a0, a1, k), t)))
const patch = (S: Surface, a0: number, a1: number, t0: number, t1: number) =>
  poly([...samples(10).map((k) => S(lerp(a0, a1, k), t0)), ...samples(10).map((k) => S(lerp(a1, a0, k), t1))])
const outline = (S: Surface) => [
  ...samples(N).map((a) => S(a, 0)), ...samples(18).map((t) => S(1, t)),
  ...samples(N).map((a) => S(1 - a, 1)), ...samples(18).map((t) => S(0, 1 - t)),
]
const maple = ([x, y]: Pt, r: number, turn: number) => poly(samples(10).slice(0, -1).map((t, i): Pt => {
  const k = i % 2 ? r * 0.42 : r
  return [x + k * Math.cos(turn + t * 2 * Math.PI), y + k * 0.65 * Math.sin(turn + t * 2 * Math.PI)]
}))

export function bark(S: Surface, cut: Pt[], { rows, veins, seed, slides }: Options) {
  const lip = samples(cut.length - 1).map((a) => S(a, 0))
  const between = (k: number) => cut.map((p, i): Pt => [lerp(p[0], lip[i][0], k), lerp(p[1], lip[i][1], k)])
  const levels = samples(rows).slice(1, -1)
  // Escorrido da chuva: riscos curtos no sentido da queda.
  const vein = (i: number, len: number) => {
    const [a, t] = [noise(seed + i * 3), noise(seed + i * 3 + 1) * (1 - len) + len]
    return seg(S(a, t), S(a + (noise(seed + i) - 0.5) * 0.004, t - len * (0.4 + 0.6 * noise(seed + i * 3 + 2))))
  }
  const scatter = (n: number, from: number, reach: number) => Array.from({ length: n }, (_, i) => S(0.02 + noise(from + i) * 0.96, noise(from + i * 3 + 7) ** 1.7 * reach))
  return {
    body: poly(outline(S)),
    cut: poly([...cut, ...[...lip].reverse()]),
    cutFoot: poly([...cut, ...between(0.3).reverse()]),
    layers: many([0.16, 0.32, 0.48, 0.64, 0.8], (k) => trace(between(k))),
    lip: trace(lip),
    foot: trace(cut),
    dark: many(levels, (t) => course(S, t)),
    // A ponta clara de cada fiada só aparece em trechos, onde a casca levantou.
    light: many(levels, (t, k) => {
      const a = noise(seed + k * 5) * 0.55
      return course(S, t - 0.24 / rows, a, a + 0.18 + noise(seed + k * 5 + 1) * 0.26)
    }),
    veinsDark: many(samples(veins), (_, i) => vein(i, 0.11)),
    veinsLight: many(samples(veins), (_, i) => vein(i + veins, 0.08)),
    // Remendos: panos de casca trocados em reformas diferentes.
    fresh: many(samples(6), (_, i) => {
      const [a, k] = [noise(seed + 70 + i) * 0.85, 1 + Math.floor(noise(seed + 80 + i) * (rows - 5))]
      return patch(S, a, a + 0.05 + noise(seed + 90 + i) * 0.1, k / rows, (k + 2 + Math.floor(noise(seed + 95 + i) * 3)) / rows)
    }),
    moss: many(scatter(34, seed + 100, 0.2), (p, i) => tuft(p, 1.4 + noise(seed + i) * 3.4, 0.5 + noise(seed + i + 9) * 0.6, seed + i * 5, 7, 0.6)),
    leaves: LEAVES.map((_, c) => many(scatter(17, seed + 400 + c * 60, 0.85), (p, i) => maple(p, 1.1 + noise(seed + i + c) * 0.7, i))),
    petals: many(scatter(44, seed + 700, 0.7), (p, i) => oval(p, 0.7 + noise(seed + i) * 0.3, 0.5)),
    // Musgo de quina, em almofadas mais juntas, e o fio dele que desce nas fiadas de baixo.
    corners: many([0, 1], (side) => many(samples(13), (_, i) => {
      const [u, t] = [noise(seed + 820 + side * 20 + i) ** 1.4 * 0.13, noise(seed + 860 + side * 20 + i) ** 1.3 * 0.34]
      return tuft(S(side ? 0.985 - u : 0.015 + u, t), 1.6 + noise(seed + 900 + i) * 3.6, 0.6 + noise(seed + 930 + i) * 0.7, seed + 950 + side * 50 + i * 5, 8, 0.6)
    })),
    stale: many(samples(5), (_, i) => {
      const [a, k] = [noise(seed + 750 + i) * 0.84, 1 + Math.floor(noise(seed + 760 + i) * (rows - 4))]
      return patch(S, a, a + 0.04 + noise(seed + 770 + i) * 0.09, k / rows, (k + 1 + Math.floor(noise(seed + 780 + i) * 3)) / rows)
    }),
    snow: roofSnow(S, cut, slides, seed),
  }
}
type BarkPaths = ReturnType<typeof bark>

export function Bark({ s, b }: { s: Season; b: BarkPaths }) {
  const def = useDef()
  return (
    <g>
      <path d={b.body} fill={def.url('fi-gate-roof')} />
      <path d={b.fresh} fill={PALETTE.barkLight[s]} opacity="0.2" />
      <path d={b.stale} fill={PALETTE.barkDark[s]} opacity="0.2" />
      <g fill="none">
        <path d={b.dark} stroke={PALETTE.barkDark[s]} strokeWidth="0.75" opacity="0.45" />
        <path d={b.light} stroke={mix(PALETTE.barkLight[s], PALETTE.light[s], 0.25)} strokeWidth="0.6" opacity="0.4" />
        <path d={b.veinsDark} stroke={PALETTE.barkDark[s]} strokeWidth="0.6" opacity="0.32" />
        <path d={b.veinsLight} stroke={PALETTE.barkLight[s]} strokeWidth="0.6" opacity="0.4" />
      </g>
      <path d={b.body} fill={def.url('fi-gate-sheen')} />
      <path d={b.body} fill={def.url('fi-gate-sides')} />
      <path d={b.moss} fill={mix(PALETTE.moss[s], PALETTE.bark[s], 0.35)} opacity={[0.6, 0.62, 0.4, 0][s]} />
      {s !== 3 && <path d={b.corners} fill={mix(PALETTE.moss[s], PALETTE.barkDark[s], 0.2)} opacity="0.6" />}
      {s === 0 && <path d={b.petals} fill="#F9DCE4" opacity="0.9" />}
      {s === 2 && LEAVES.map((color, c) => <path key={color} d={b.leaves[c]} fill={color} />)}
      <path d={b.cut} fill={shade(PALETTE.barkDark[s], 1.08)} />
      <path d={b.cutFoot} fill={PALETTE.barkLight[s]} opacity="0.35" />
      <path d={b.layers} fill="none" stroke={shade(PALETTE.barkDark[s], 0.55)} strokeWidth="0.45" opacity="0.8" />
      <path d={b.lip} fill="none" stroke={mix(PALETTE.barkLight[s], PALETTE.light[s], 0.3)} strokeWidth="1.1" opacity="0.8" />
      {s === 3 && <RoofSnow p={b.snow} />}
    </g>
  )
}

/** Espigão em caixa (hakomune): rodapé, almofada com florões e a tampa saliente. pts é a linha do pé, k a escala em px. */
export function Ridge({ s, pts, k, crests }: { s: Season; pts: Pt[]; k: number; crests: Pt[] }) {
  const wide = pts.map(([x, y], i): Pt => [x + (i === 0 ? -0.12 : i === pts.length - 1 ? 0.12 : 0) * k, y])
  return (
    <g>
      <path d={strip(pts, 0, -0.98 * k)} fill={PALETTE.barkDark[s]} />
      <path d={strip(wide, 0.05 * k, -0.16 * k)} fill={PALETTE.bark[s]} />
      <path d={strip(wide, -0.12 * k, -0.17 * k)} fill={PALETTE.barkLight[s]} />
      <path d={strip(pts, -0.26 * k, -0.3 * k) + strip(pts, -0.68 * k, -0.72 * k)} fill={PALETTE.gold[s]} opacity="0.55" />
      <path d={strip(pts, -0.72 * k, -0.8 * k)} fill="#120C0A" opacity="0.55" />
      <path d={strip(wide, -0.8 * k, -1.02 * k)} fill={PALETTE.bark[s]} />
      <path d={strip(wide, -0.96 * k, -1.04 * k)} fill={mix(PALETTE.barkLight[s], PALETTE.light[s], 0.3)} />
      <path d={many(crests, ([x, y]) => oval([x + 0.03 * k, y + 0.04 * k], 0.17 * k, 0.17 * k))} fill="#120C0A" opacity="0.6" />
      <path d={many(crests, (c) => oval(c, 0.16 * k, 0.16 * k))} fill={PALETTE.gold[s]} />
      <path d={many(crests, (c) => oval(c, 0.09 * k, 0.09 * k))} fill={shade(PALETTE.gold[s], 0.62)} />
      <path d={many(crests, ([x, y]) => oval([x - 0.03 * k, y - 0.03 * k], 0.05 * k, 0.05 * k))} fill="#FFF3C8" />
      <g opacity={on(s, 3)}>
        <path d={strip(wide.map(([x, y], i): Pt => [x, y - (i % 3) * 0.2]), -0.98 * k, -1.3 * k)} fill={SNOW} />
        <path d={strip(wide, -0.96 * k, -1.06 * k)} fill={SNOW_SHADE} />
      </g>
    </g>
  )
}

/** Onigawara, a peça que fecha a ponta do espigão: ombros em voluta, chifres e o florão dourado no peito. d é o lado (±1). */
export const oni = (f: Face, d: number) => ({
  body: draw(f, 'M', [-0.34, 0], 'L', [0.36, 0.02], 'C', [0.56, 0.04], [0.56, 0.3], [0.36, 0.3], 'C', [0.5, 0.5], [0.44, 0.74], [0.36, 0.86],
    'C', [0.52, 0.98], [0.5, 1.24], [0.3, 1.46], 'C', [0.32, 1.24], [0.22, 1.12], [0.08, 1.12], 'C', [-0.06, 1.12], [-0.16, 1.2], [-0.2, 1.36], 'C', [-0.36, 1.2], [-0.4, 1], [-0.3, 0.86], 'Z'),
  volutes: draw(f, 'M', [0.42, 0.12], 'C', [0.3, 0.06], [0.24, 0.22], [0.36, 0.22], 'M', [0.3, 0.9], 'C', [0.38, 1], [0.38, 1.14], [0.32, 1.28], 'M', [-0.2, 0.92], 'Q', [0.04, 1.04], [0.24, 0.92]),
  // O sol vem da esquerda da tela: na peça espelhada ele pega a borda de fora.
  lit: draw(f, 'M', d < 0 ? [0.36, 0.3] : [-0.34, 0.04], 'L', d < 0 ? [0.4, 0.8] : [-0.3, 0.84]),
  boss: f(0.02, 0.56),
  snow: [f(-0.3, 1.24), f(0, 1.14), f(0.32, 1.3)],
})
export function Oni({ s, o, k }: { s: Season; o: ReturnType<typeof oni>; k: number }) {
  return (
    <g>
      <path d={o.body} fill={shade(PALETTE.barkDark[s], 0.86)} />
      <path d={o.volutes} fill="none" stroke={PALETTE.barkLight[s]} strokeWidth={0.04 * k} opacity="0.8" />
      <path d={o.lit} fill="none" stroke={PALETTE.barkLight[s]} strokeWidth={0.055 * k} />
      <path d={oval(o.boss, 0.14 * k, 0.14 * k)} fill={PALETTE.gold[s]} />
      <path d={oval(o.boss, 0.07 * k, 0.07 * k)} fill={shade(PALETTE.gold[s], 0.6)} />
      {s === 3 && <path d={drift(o.snow, 0.12 * k, 5100)} fill={SNOW} />}
    </g>
  )
}
