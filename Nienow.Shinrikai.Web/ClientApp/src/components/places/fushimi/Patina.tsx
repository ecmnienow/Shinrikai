import { noise, samples, shade, type Pt } from '../../battle/art'
import { mix, poly } from '../fluelen/draw'
import { box, draw, lerp, line, local, many, POSTS, R, range, SHADOW, UPPER } from './romonDraw'
import { PALETTE, tuft, type Season } from './layout'

/** Idade do portão: o vermelhão desbotado peça a peça, o veio que volta a aparecer, o reboco manchado e as sombras finas. */
const spots = (n: number, seed: number, at: (i: number) => Pt, w: number, h: number) =>
  many(range(0, n - 1, 1), (i) => tuft(at(i), w * (0.5 + noise(seed + i) * 0.8), h * (0.5 + noise(seed + i + 40) * 0.8), seed + 80 + i * 5, 8, 0.7))
const grain = (xs: number[], r: number, y0: number, y1: number, seed: number) => many(xs, (x, i) => many([-0.55, -0.1, 0.25, 0.6], (k, j) => {
  const a = lerp(y0, y1, noise(seed + i * 4 + j) * 0.7)
  return line(x + k * r, a, x + k * r + 0.01, a + (y1 - y0) * (0.12 + noise(seed + i * 4 + j + 50) * 0.24))
}))
const worn = (xs: number[], r: number, y0: number, seed: number) => many(xs, (x, i) => tuft(R(x - r * 0.2, y0 + 0.25), r * 13, 6 + noise(seed + i) * 5, seed + i * 7, 9, 0.5))

// Sombra de cada mísula na viga e no reboco de baixo: um dente de pontas recuadas, caído para a direita.
const teeth = (xs: number[], y: number, w: number, h: number) => many(xs, (x) => draw(local(x + 0.08, y), 'M', [-w, 0], 'L', [w, 0], 'L', [w * 0.62, -h * 0.5], 'L', [w * 0.3, -h], 'L', [-w * 0.2, -h], 'L', [-w * 0.6, -h * 0.5], 'Z'))
const BAYS = [-3.18, 0, 3.18]
const GATE_WEAR = {
  grain: grain(POSTS, 0.27, 0.9, 3.8, 8000) + grain(UPPER, 0.22, 6.5, 8.1, 8050),
  worn: worn(POSTS, 0.27, 0.8, 8100),
  // Vigas repintadas em anos diferentes: trechos entre pilares um tom acima ou abaixo.
  fresh: box(-1.44, 1.44, 4.07, 4.24) + box(2.06, 4.3, 4.95, 5.08) + box(-3.9, -1.8, 8.36, 8.48),
  stale: box(-4.3, -2.06, 4.07, 4.24) + box(-1.44, 1.44, 4.95, 5.08) + box(1.8, 3.9, 8.36, 8.48),
  chips: spots(26, 8200, (i) => R(-4.9 + noise(8230 + i) * 9.8, [4.02, 4.88, 8.3][i % 3] + noise(8260 + i) * 0.08), 1.5, 0.7),
  stains: spots(12, 8300, (i) => R(BAYS[i % 3] + (noise(8330 + i) - 0.5) * 2, 4.4 + noise(8350 + i) * 0.4), 5, 1.5) + spots(8, 8400, (i) => R((i % 2 ? 1 : -1) * (2 + noise(8430 + i) * 1.8), 6.92 - noise(8440 + i) * 0.4), 4.5, 1.6),
  runs: many(range(0, 17, 1), (i) => {
    const x = (i % 2 ? 1 : -1) * (1.9 + noise(8460 + i) * 2)
    const y = i % 3 ? 6.95 : 4.86
    return poly([R(x, y), R(x + 0.06, y), R(x + 0.02, y - 0.12 - noise(8480 + i) * 0.28)])
  }),
  teeth: teeth([...POSTS, ...BAYS], 5.16, 0.34, 0.24) + teeth([...UPPER, -2.85, 0, 2.85], 8.56, 0.34, 0.22),
}
export const GatePatina = ({ s }: { s: Season }) => (
  <g>
    <path d={GATE_WEAR.stains} fill="#8A7454" opacity="0.16" />
    <path d={GATE_WEAR.runs} fill="#6E5A44" opacity="0.34" />
    <path d={GATE_WEAR.fresh} fill={PALETTE.vermilionLight[s]} opacity="0.3" />
    <path d={GATE_WEAR.stale} fill={PALETTE.vermilionDark[s]} opacity="0.26" />
    <path d={GATE_WEAR.worn} fill={mix(PALETTE.vermilionLight[s], PALETTE.plaster[s], 0.45)} opacity="0.2" />
    <path d={GATE_WEAR.grain} fill="none" stroke={shade(PALETTE.vermilionDark[s], 0.8)} strokeWidth="0.45" opacity="0.55" />
    <path d={GATE_WEAR.chips} fill={mix(PALETTE.trunk[s], PALETTE.vermilionLight[s], 0.4)} opacity="0.6" />
    <path d={GATE_WEAR.teeth} fill={SHADOW} opacity="0.3" />
  </g>
)

/*
 * Portas do andar de cima, de perto: o veio das tábuas, as cantoneiras douradas (hasso) recortadas em nuvem, a tranca
 * (kannuki) com os suportes e o cadeado, a soleira gasta. LEAVES repete os eixos das quatro folhas.
 */
const LEAVES = [-1.1, -0.37, 0.37, 1.1]
const corner = (x: number, y: number, dx: number, dy: number) =>
  draw((u, v) => R(x + u * dx, y + v * dy), 'M', [0, 0], 'L', [0.2, 0], 'Q', [0.15, 0.03], [0.17, 0.06], 'Q', [0.09, 0.05], [0.07, 0.12], 'Q', [0.05, 0.2], [0.02, 0.17], 'L', [0, 0.24], 'Z')
const DOORS = {
  tones: many(LEAVES.filter((_, i) => i % 2 === 0), (x) => box(x - 0.345, x + 0.345, 6.38, 8.2)),
  grain: many(LEAVES, (x, i) => many([-0.31, -0.27, 0.27, 0.31], (k, j) => line(x + k, 6.5 + noise(8500 + i * 4 + j) * 0.3, x + k + 0.008, 7.4 + noise(8520 + i * 4 + j) * 0.7)) + many([7.28, 7.35, 6.7], (y, j) => line(x - 0.22, y, x + 0.05 + noise(8540 + i * 3 + j) * 0.15, y + 0.008))),
  corners: many(LEAVES, (x) => corner(x - 0.34, 8.19, 1, -1) + corner(x + 0.34, 8.19, -1, -1) + corner(x - 0.34, 6.39, 1, 1) + corner(x + 0.34, 6.39, -1, 1)),
  bolt: box(-0.62, 0.62, 7.0, 7.09),
  boltLight: line(-0.62, 7.08, 0.62, 7.08),
  brackets: many([-0.5, -0.2, 0.2, 0.5], (x) => box(x - 0.035, x + 0.035, 6.95, 7.14)),
  lock: draw(local(0, 6.86), 'M', [-0.08, 0], 'L', [0.08, 0], 'L', [0.07, 0.13], 'L', [-0.07, 0.13], 'Z'),
  shackle: draw(local(0, 6.99), 'M', [-0.045, 0], 'Q', [-0.045, 0.1], [0, 0.1], 'Q', [0.045, 0.1], [0.045, 0]),
  sill: box(-1.5, 1.5, 6.3, 6.38),
  sillWear: many([-0.7, 0, 0.7], (x) => box(x - 0.25, x + 0.25, 6.345, 6.38)),
  // A verga e a coluna da esquerda jogam sombra em L nas folhas.
  cast: draw(R, 'M', [-1.46, 8.28], 'L', [1.46, 8.28], 'L', [1.46, 8.02], 'L', [-1.22, 8.02], 'L', [-1.34, 7.9], 'L', [-1.34, 6.38], 'L', [-1.46, 6.38], 'Z'),
}
export function DoorDetail({ s }: { s: Season }) {
  const gold = PALETTE.gold[s]
  return (
    <g>
      <path d={DOORS.tones} fill={PALETTE.vermilionDark[s]} opacity="0.16" />
      <path d={DOORS.grain} fill="none" stroke={shade(PALETTE.vermilionDark[s], 0.75)} strokeWidth="0.4" opacity="0.7" />
      <path d={DOORS.corners} fill={gold} stroke={shade(gold, 0.45)} strokeWidth="0.25" />
      <path d={DOORS.bolt} fill={mix(PALETTE.trunk[s], '#1A1010', 0.4)} />
      <path d={DOORS.boltLight} fill="none" stroke={PALETTE.barkLight[s]} strokeWidth="0.4" />
      <path d={DOORS.brackets} fill={gold} />
      <path d={DOORS.shackle} fill="none" stroke={gold} strokeWidth="0.6" />
      <path d={DOORS.lock} fill={shade(gold, 0.8)} stroke={shade(gold, 0.4)} strokeWidth="0.3" />
      <path d={DOORS.sill} fill={PALETTE.vermilionDark[s]} />
      <path d={DOORS.sillWear} fill={mix(PALETTE.trunk[s], PALETTE.plaster[s], 0.4)} opacity="0.6" />
      <path d={DOORS.cast} fill={SHADOW} opacity="0.32" />
    </g>
  )
}

// Guarda-corpo da varanda: tinta roída no lado de cima dos corrimãos, emendas com cinta dourada, pregos e as juntas do piso.
const RAIL = {
  bare: many(range(0, 21, 1), (i) => {
    const [x, y] = [-5.4 + noise(8600 + i) * 10.8, [7.07, 6.75, 6.29][i % 3]]
    return box(x, x + 0.1 + noise(8620 + i) * 0.26, y - 0.025, y + 0.01)
  }),
  sleeves: many([-3.7, 0, 3.7], (x) => box(x - 0.13, x + 0.13, 6.99, 7.11) + box(x - 0.1, x + 0.1, 6.67, 6.77)),
  sleeveLines: many([-3.7, 0, 3.7], (x) => many([-0.09, 0.09], (k) => line(x + k, 6.99, x + k, 7.11)) + line(x, 6.99, x, 7.11)),
  nails: many(samples(20), (t) => draw(local(lerp(-5.5, 5.5, t), 6.2), 'M', [-0.03, 0], 'L', [0, 0.03], 'L', [0.03, 0], 'L', [0, -0.03], 'Z')),
  boards: many(samples(16), (t) => line(lerp(-5.9, 5.9, t), 6.23, lerp(-5.9, 5.9, t), 6.3)),
}
export const RailPatina = ({ s }: { s: Season }) => (
  <g>
    <path d={RAIL.boards} fill="none" stroke={PALETTE.vermilionDark[s]} strokeWidth="0.5" opacity="0.8" />
    <path d={RAIL.nails} fill={PALETTE.gold[s]} />
    {s !== 3 && <path d={RAIL.bare} fill={mix(PALETTE.trunk[s], PALETTE.plaster[s], 0.35)} opacity="0.65" />}
    <path d={RAIL.sleeves} fill={PALETTE.gold[s]} />
    <path d={RAIL.sleeveLines} fill="none" stroke="#5A3A18" strokeWidth="0.4" opacity="0.7" />
  </g>
)
