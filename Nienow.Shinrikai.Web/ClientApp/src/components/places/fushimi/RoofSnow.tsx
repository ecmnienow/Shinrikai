import { noise, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import type { Surface } from './Bark'
import { SNOW, SNOW_SHADE, tuft } from './layout'
import { lerp, lower, many, range, trace } from './romonDraw'

/**
 * Neve pousada numa água de casca. Ela não cobre por igual: junta-se no pé do espigão e nas quinas, o vento risca
 * cristas (sastrugi) de barriga azul, e aqui e ali uma placa escorrega e deixa a casca molhada à vista.
 */
export type Slide = { a: number; w: number; t: number }
const [BLUE, DEEP] = [mix(SNOW_SHADE, '#9FB4D2', 0.45), '#8EA3C4']
const N = 90

export function roofSnow(S: Surface, cut: Pt[], slides: Slide[], seed: number) {
  // Borda de baixo da neve em t: 0 no beiral, e sobe com flancos rasgados onde a placa caiu.
  const edge = (a: number) => Math.max(0, ...slides.map(({ a: c, w, t }) => {
    const k = 1 - Math.abs(a - c) / (w / 2) + (noise(seed + Math.round(a * N)) - 0.5) * 0.12
    return t * Math.min(1, Math.max(0, k * 4.5)) * (0.84 + 0.16 * Math.sin(a * 60 + seed))
  }))
  const lump = (a: number) => 1.5 + 1.1 * Math.sin(a * 31 + seed) + 0.8 * Math.sin(a * 73 + seed * 2) + 0.9 * noise(seed + Math.round(a * N) + 300)
  const lip = (raise: number) => samples(N).map((a): Pt => {
    const [x, y] = S(a, edge(a))
    return [x, y + lump(a) * (edge(a) > 0.02 ? 0.5 : 1) - raise]
  })
  const crown = [...samples(18).map((t) => S(1, t)), ...samples(N).map((a) => S(1 - a, 1)), ...samples(18).map((t) => S(0, 1 - t))]
  const sheet = (raise: number) => poly([...lip(raise), ...lower(crown, -1.4)])
  // Crista de vento: dorso em arco pelo alto e a barriga na sombra por baixo, mais funda no meio.
  const ridge = (a: number, t: number, w: number, h: number) => ({
    belly: poly([...samples(12).map((q) => S(a + q * w, t + 0.012 * Math.sin(q * 7 + seed))), ...samples(12).map((q) => S(a + (1 - q) * w, t + 0.012 * Math.sin((1 - q) * 7 + seed) - h * Math.sin((1 - q) * Math.PI) ** 0.8))]),
    // A crista acesa engrossa no meio e morre nas pontas.
    crest: poly([...samples(12).map((q) => S(a + q * w, t + 0.012 * Math.sin(q * 7 + seed))), ...samples(12).map((q) => S(a + (1 - q) * w, t + 0.012 * Math.sin((1 - q) * 7 + seed) + h * 0.5 * Math.sin((1 - q) * Math.PI)))]),
  })
  const ridges = range(0, 21, 1).map((i) => {
    const [a, t] = [noise(seed + 20 + i) * 0.86, 0.12 + ((i % 7) + noise(seed + 50 + i) * 0.8) * 0.108]
    const w = Math.min(0.97 - a, 0.07 + noise(seed + 80 + i) * 0.2)
    return t - 0.05 > Math.max(edge(a), edge(a + w), edge(a + w / 2)) ? ridge(a, t, w, 0.03 + noise(seed + 110 + i) * 0.045) : null
  }).filter((r) => r != null)
  const inSlide = (n: number, at: (i: number, slide: Slide) => string) => many(slides, (slide, k) => many(range(0, n - 1, 1), (i) => at(k * n + i, slide)))
  return {
    under: sheet(0),
    sheet: sheet(2),
    // Vales largos no sentido da queda, onde a neve baixou.
    valleys: many(range(0, 6, 1), (i) => {
      const [a, w] = [0.05 + i * 0.135 + noise(seed + 140 + i) * 0.06, 0.03 + noise(seed + 150 + i) * 0.045]
      const low = Math.max(edge(a), edge(a + w)) + 0.05
      return poly([...samples(8).map((k) => S(a + Math.sin(k * 5 + i) * 0.008, lerp(low, 0.94, k))), ...samples(8).map((k) => S(a + w * (0.5 + 0.5 * Math.sin((1 - k) * Math.PI)) + Math.sin((1 - k) * 5 + i) * 0.008, lerp(0.94, low, k)))])
    }),
    bellies: many(ridges, (r) => r.belly),
    crests: many(ridges, (r) => r.crest),
    // Monte no pé do espigão, de borda em gomos, e a sombra que ele faz logo abaixo.
    bank: poly([...samples(40).map((a) => S(a, 0.9 - 0.05 * Math.abs(Math.sin(a * 19 + seed)) - 0.02 * noise(seed + 170 + a * 40))), ...samples(40).map((a) => S(1 - a, 1))]),
    bankShade: poly([...samples(40).map((a) => S(a, 0.86 - 0.07 * Math.abs(Math.sin(a * 19 + seed + 0.25)))), ...samples(40).map((a) => S(1 - a, 0.95))]),
    corners: many([0, 1], (side) => many([0.04, 0.1, 0.19], (t, i) => tuft(S(side ? 0.985 - i * 0.012 : 0.015 + i * 0.012, t), 11 - i * 2, 2.6, seed + 190 + side * 9 + i * 4, 11, 0.35))),
    // O corte da placa que ficou: parede azul acima da casca descoberta.
    scarp: many(slides, ({ a, w }) => trace(samples(24).map((q) => a - w / 2 + q * w).filter((u) => edge(u) > 0.02).map((u): Pt => [S(u, edge(u))[0], S(u, edge(u))[1] + 0.5]))),
    wet: many(slides, ({ a, w, t }) => poly([...samples(10).map((q) => S(a - w / 2 + q * w, 0.004)), ...samples(10).map((q) => S(a + w * 0.4 - q * w * 0.8, t * 0.95))])),
    clods: inSlide(8, (i, { a, w, t }) => tuft(S(a + (noise(seed + 210 + i) - 0.5) * w * 0.86, noise(seed + 230 + i) ** 1.5 * t * 0.7), 1.2 + noise(seed + 250 + i) * 3, 0.7 + noise(seed + 270 + i) * 0.8, seed + 290 + i * 5, 7, 0.6)),
    tracks: inSlide(4, (i, { a, w, t }) => {
      const u = a + (noise(seed + 310 + i) - 0.5) * w * 0.7
      return seg(S(u, t * 0.9), S(u + 0.003, t * (0.2 + noise(seed + 330 + i) * 0.3)))
    }),
    ice: icicles(cut, seed),
  }
}

// Pingentes em pencas: compridos onde a água do degelo junta, meros dentes no resto.
function icicles(cut: Pt[], seed: number) {
  const spikes = cut.slice(1, -1).flatMap(([x, y], i) => [0, 1].filter((k) => noise(seed + 350 + i * 2 + k) > 0.34).map((k) => {
    const cluster = Math.max(0, Math.sin(i * 0.55 + seed)) ** 2
    const h = 1.2 + noise(seed + 400 + i * 2 + k) * (1.8 + 6 * cluster)
    return { x: x + k * 1.9 + noise(seed + 450 + i), y: y - 0.4, h, w: 0.45 + h * 0.07 }
  }))
  return {
    body: many(spikes, ({ x, y, h, w }) => `M${pt([x - w, y])}L${pt([x + w, y])}L${pt([x + 0.1, y + h])}Z`),
    glint: many(spikes.filter((c) => c.h > 3), ({ x, y, h }) => seg([x - 0.2, y + 0.4], [x, y + h * 0.7])),
  }
}

export function RoofSnow({ p }: { p: ReturnType<typeof roofSnow> }) {
  const def = useDef()
  return (
    <g>
      <path d={p.wet} fill="#141018" opacity="0.3" />
      <path d={p.tracks} fill="none" stroke={SNOW_SHADE} strokeWidth="0.7" opacity="0.6" />
      <path d={p.clods} fill={BLUE} transform="translate(.4 .7)" />
      <path d={p.clods} fill={SNOW} />
      <path d={p.ice.body} fill="#CFE2F2" />
      <path d={p.ice.glint} fill="none" stroke="#FFFFFF" strokeWidth="0.45" />
      <path d={p.under} fill={shade(DEEP, 1.06)} />
      <path d={p.sheet} fill={def.url('fi-gate-snow')} />
      <path d={p.valleys} fill={BLUE} opacity="0.3" />
      <path d={p.bankShade} fill={DEEP} opacity="0.34" />
      <path d={p.bank} fill={SNOW} />
      <path d={p.bellies} fill={DEEP} opacity="0.3" />
      <path d={p.crests} fill="#FFFFFF" opacity="0.85" />
      <path d={p.corners} fill={BLUE} opacity="0.55" transform="translate(1 1.6)" />
      <path d={p.corners} fill="#FFFFFF" opacity="0.9" />
      <path d={p.scarp} fill="none" stroke={DEEP} strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  )
}
