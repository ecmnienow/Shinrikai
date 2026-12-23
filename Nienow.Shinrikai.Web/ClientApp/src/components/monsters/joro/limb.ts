import { add, noise, num, polar, pt, samples, type Pt } from '../../battle/art'
import { line, pick, poly, setae, smooth } from './look'

/**
 * Peças da pata, cada uma no próprio sistema: x da junta de cima para a de baixo e o dorso em y negativo. As faces são
 * tiras que afinam (luz, sombra e rebatida) em vez de contorno, e tudo nasce do mesmo perfil.
 */
export type LegKind = 'femur' | 'patella' | 'tibia' | 'meta' | 'tarsus'
export type Kind = LegKind | 'coxa' | 'trochanter'
type Profile = { back: number[]; belly: number[]; bow: number }
// Meias larguras ao longo da peça. O fêmur engrossa no meio, onde fica o músculo; a tíbia, junto às duas juntas.
const PROFILES: Record<Kind, Profile> = {
  coxa: { back: [3.6, 4.9, 5.4, 5.2, 4.6, 4.2], belly: [3.6, 4.7, 5.2, 4.9, 4.4, 4], bow: 0 },
  trochanter: { back: [3.4, 4.3, 4.2, 3.2], belly: [3.2, 4.1, 4, 3], bow: 0 },
  femur: { back: [2.4, 3.5, 4.6, 5.1, 4.9, 4.3, 3.7, 3.4, 3.7, 3.2], belly: [2.2, 3.4, 4.3, 4.5, 4.1, 3.6, 3.2, 3, 3.3, 2.6], bow: 0.022 },
  patella: { back: [2.7, 3.7, 4, 3.8, 3], belly: [2.3, 2.9, 3, 2.8, 2.4], bow: 0.04 },
  tibia: { back: [2.4, 3.3, 3.5, 3.1, 2.8, 2.7, 3, 2.6], belly: [2.1, 2.9, 3, 2.7, 2.4, 2.3, 2.6, 2.2], bow: 0.012 },
  meta: { back: [1.8, 2.3, 2, 1.7, 1.55, 1.45, 1.4, 1.7, 1.5], belly: [1.6, 2, 1.8, 1.5, 1.35, 1.3, 1.3, 1.5, 1.2], bow: -0.012 },
  tarsus: { back: [1.2, 1.6, 1.5, 1.3, 1.05, 0.7], belly: [1.1, 1.4, 1.4, 1.2, 0.95, 0.6], bow: -0.02 },
}
/** Borda da fratura, do dorso ao ventre: lascas compridas e curtas, a mesma nas duas metades da pata. */
const SHARDS = [0.4, 3.6, 1.2, 2.4, -1.4, 4.8, 1.8, -0.6, 2.6, -2.2, 0.8]

/** Anel amarelo (de x0 a x1, frações da peça) e espinho móvel (posição, lado, comprimento, inclinação). */
export type Ring = [x0: number, x1: number]
export type Spine = [x: number, side: 1 | -1, len: number, lean: number]
export type Spec = { rings: Ring[]; spines: Spine[]; hairs: number; hair: [number, number] }

const between = (values: number[], u: number) => {
  const p = Math.min(1, Math.max(0, u)) * (values.length - 1)
  const i = Math.min(values.length - 2, Math.floor(p))
  const f = p - i
  return values[i] + (values[i + 1] - values[i]) * f * f * (3 - 2 * f)
}

/** Peça de comprimento len e largura w; lit é o lado do luar (-1 dorso, 1 ventre); from e to cortam a peça partida. */
export function piece(kind: Kind, len: number, w: number, lit: 1 | -1, seed: number, spec: Spec, from = 0, to = 1) {
  const { back, belly, bow } = PROFILES[kind]
  const on = (u: number, v: number): Pt => [len * u, -Math.sin(Math.PI * u) * bow * len + v * w * between(v < 0 ? back : belly, u)]
  const span = to - from
  const steps = Math.max(8, Math.round((len * span) / 5))
  const along = (v: number) => samples(steps).map((t) => on(from + t * span, v))
  const crack = (x: number) => SHARDS.map((jag, i): Pt => add(on(x, (i / (SHARDS.length - 1)) * 2 - 1), [jag * w * 0.8, 0]))
  // Juntas arredondadas (côndilo) nas pontas inteiras; lascas na partida.
  const cap = (u: number, dir: 1 | -1) => [-0.5, 0, 0.5].map((v) => add(on(u, v * dir), [dir * w * (1.1 - Math.abs(v)), 0]))
  const end = to < 1 ? crack(to) : cap(1, 1)
  const start = from > 0 ? crack(from).reverse() : cap(0, -1)
  const body = to < 1 || from > 0 ? poly([...along(-1), ...end, ...along(1).reverse(), ...start]) : smooth([...along(-1), ...end, ...along(1).reverse(), ...start], true)
  // Tira entre as alturas v0 e v1 (do lado side) que afina nas duas pontas.
  const sliver = (side: number, v0: number, v1: number, a = 0.04, b = 0.96) => {
    const ts = samples(steps).map((t) => from + (a + (b - a) * t) * span)
    const swell = (t: number) => Math.max(0, Math.sin((Math.PI * ((t - from) / span - a)) / (b - a))) ** 0.6
    return smooth([...ts.map((t) => on(t, side * v0)), ...ts.reverse().map((t) => on(t, side * (v0 + (v1 - v0) * swell(t))))], true)
  }
  const inside = (x: number) => x > from + 0.02 && x < to - 0.02
  // O anel acompanha a volta do cilindro e tem a borda comida, com ilhas pretas e respingos amarelos em volta.
  const edge = (x: number, n: number, dir: number) => Array.from({ length: 7 }, (_, i): Pt => {
    const v = -1 + i / 3
    return add(on(x, v * 0.985), [dir * w * (1.5 * (1 - v * v) + (noise(seed + n * 13 + i) - 0.5) * 2.6), 0])
  })
  const rings = spec.rings.map(([x0, x1]): Ring => [Math.max(x0, from), Math.min(x1, to)]).filter(([x0, x1]) => x1 - x0 > 0.02)
  const band = rings.map(([x0, x1], n) => smooth([...edge(x0, n, 1), ...edge(x1, n + 5, 1).reverse()], true)).join('')
  const dot = (x: number, v: number, r: number) => {
    const [cx, cy] = on(x, v)
    return `M${num(cx - r * 1.5)} ${num(cy)}a${num(r * 1.5)} ${num(r)} 0 1 0 ${num(r * 3)} 0a${num(r * 1.5)} ${num(r)} 0 1 0 ${num(-r * 3)} 0`
  }
  const around = (n: number, r: number, seedShift: number) => rings.map(([x0, x1], b) => Array.from({ length: n }, (_, i) => {
    const s = seed + seedShift + b * 31 + i * 7
    const x = noise(s) < 0.5 ? x0 - pick(s + 1, 0.012, 0.045) : x1 + pick(s + 1, 0.012, 0.045)
    return inside(x) ? dot(x, pick(s + 2, -0.75, 0.75), r * pick(s + 3, 0.6, 1.3) * w) : ''
  }).join('')).join('')
  const pits = rings.map(([x0, x1], b) => Array.from({ length: Math.round((x1 - x0) * len * 0.5) }, (_, i) => {
    const s = seed + 200 + b * 41 + i * 5
    return dot(pick(s, x0 + 0.01, x1 - 0.01), pick(s + 1, -0.8, 0.8), pick(s + 2, 0.25, 0.55) * w)
  }).join('')).join('')
  // Cerdas deitadas para a ponta, dos dois lados e, mais curtas, na face.
  const brush = (side: 1 | -1, n: number, lift: number, shift: number) => setae(Math.round(n * span * 0.8), seed + shift, (t) => on(from + t * span, side * 0.94), () => side * lift, ...spec.hair)
  const face = setae(Math.round(spec.hairs * span * 1.3), seed + 400, (t) => on(from + t * span, noise(seed + Math.round(t * 997)) * 1.5 - 0.75), () => lit * 12, spec.hair[0] * 0.7, spec.hair[1] * 0.7)
  // Espinho: cone fino num encaixe claro, levemente curvo para a ponta da pata.
  const spines = spec.spines.filter(([x]) => inside(x)).map(([x, side, size, lean]) => {
    const root = on(x, side * 0.86)
    const tip = add(root, polar(size * w, side * lean))
    const mid = add(root, polar(size * w * 0.55, side * (lean + 9)))
    return `M${pt(add(root, [-0.55 * w, 0]))}Q${pt(add(mid, [-0.3 * w, 0]))} ${pt(tip)}Q${pt(add(mid, [0.35 * w, 0]))} ${pt(add(root, [0.6 * w, 0]))}Z`
  }).join('')
  const sockets = spec.spines.filter(([x]) => inside(x)).map(([x, side]) => dot(x, side * 0.82, 0.26 * w)).join('')
  // Brilho da quitina: traços partidos perto da crista iluminada; sulcos finos ao longo da face.
  const glints = Array.from({ length: Math.round((len * span) / 9) }, (_, i) => {
    const x = from + span * pick(seed + 500 + i * 3, 0.06, 0.88)
    return line([0, 0.5, 1].map((t) => on(x + (t * pick(seed + 501 + i * 3, 2, 6)) / len, lit * pick(seed + 502 + i * 3, 0.42, 0.62))))
  }).join('')
  const grooves = [-0.3, 0.12, 0.4].map((v, i) => line(samples(6).map((t) => on(from + span * (0.12 + i * 0.05 + t * (0.7 - i * 0.12)), v + (noise(seed + 600 + i * 9 + t * 6) - 0.5) * 0.12)))).join('')
  return {
    body, band, flecks: around(6, 0.42, 100), pits, spines, sockets, glints, grooves,
    rim: sliver(lit, 0.97, 0.66),
    glow: sliver(lit, 0.8, 0.22, 0.1, 0.9),
    core: sliver(-lit, 0.92, 0.2),
    bounce: sliver(-lit, 0.98, 0.78, 0.14, 0.86),
    hair: brush(1, spec.hairs, 34, 300) + brush(-1, spec.hairs, 34, 350),
    face,
    lit,
  }
}
export type Piece = ReturnType<typeof piece>

/**
 * O que se vê pela boca da pata partida (dir 1, a ponta do toco; -1, o começo do pedaço): o avesso da casca, os feixes
 * claros de músculo que se soltaram e o fio do nervo, que pende para o ventre (sag 1) ou para o dorso (-1), o que for o
 * chão.
 */
export const rupture = (kind: Kind, len: number, w: number, x: number, dir: 1 | -1, seed: number, sag = 1) => {
  const { back, belly } = PROFILES[kind]
  const [top, low] = [between(back, x) * w, between(belly, x) * w]
  const base = len * x
  const strand = (y: number, reach: number, thick: number, sag: number) => {
    const tip: Pt = [base + dir * reach, y + sag]
    return `M${num(base - dir * 3)} ${num(y - thick)}Q${num(base + dir * reach * 0.5)} ${num(y - thick + sag * 0.2)} ${pt(tip)}Q${num(base + dir * reach * 0.4)} ${num(y + thick + sag * 0.4)} ${num(base - dir * 3)} ${num(y + thick)}Z`
  }
  const fibers = Array.from({ length: 6 }, (_, i) => strand(-top * 0.7 + ((top + low) * 0.7 * i) / 5, w * pick(seed + i, 2.6, 7.4), w * pick(seed + i + 9, 0.35, 0.8), pick(seed + i + 20, -1.2, 2)))
  return {
    hollow: `M${num(base - dir * 4)} ${num(-top)}L${num(base + dir * 1.6 * w)} ${num(-top * 0.9)}Q${num(base + dir * 3.4 * w)} 0 ${num(base + dir * 1.4 * w)} ${num(low * 0.9)}L${num(base - dir * 4)} ${num(low)}Z`,
    meat: fibers.join(''),
    grain: fibers.map((_, i) => `M${num(base - dir * 2)} ${num(-top * 0.7 + ((top + low) * 0.7 * i) / 5)}l${num(dir * pick(seed + i, 2, 5) * w)} ${num(pick(seed + i + 30, -0.4, 0.9))}`).join(''),
    // No pedaço caído o nervo se deita no chão em vez de pender.
    nerve: dir > 0
      ? `M${num(base)} ${num(low * 0.2)}q${num(4 * w)} ${num(0.8 * w * sag)} ${num(5.4 * w)} ${num(3.2 * w * sag)}t${num(0.8 * w)} ${num(3 * w * sag)}`
      : `M${num(base)} ${num(low * 0.4)}q${num(-4 * w)} ${num(-1.4 * w)} ${num(-7 * w)} ${num(0.6 * w)}t${num(-5 * w)} ${num(-0.4 * w)}`,
    lips: [[base, -top], [base, low]] as Pt[],
  }
}

/** Lado da peça voltado para o luar (alto, à direita), com ela no ângulo deg e o eixo y vezes flip: -1 dorso, 1 ventre. */
export const litSide = (flip: number, deg: number): 1 | -1 => {
  const [x, y] = polar(1, deg - 90)
  return x * 0.55 - y * flip * 0.83 > 0 ? -1 : 1
}

/** Garras do tarso: o par em pente, a do meio, que segura o fio, e as cerdas serrilhadas; a ponta toca o chão. */
export const CLAWS = {
  far: 'M-0.4 -0.9C1.2 -2 3 -1.7 3.9 0.2C4 0.9 3.7 1.4 3.4 1.6C3.3 0.4 2.2 -0.3 0.2 0.1Z',
  near: 'M-0.6 -0.3C1 -1.2 2.7 -0.8 3.3 0.8C3.4 1.5 3.1 1.9 2.8 2.1C2.7 1 1.7 0.4 -0.2 0.7Z',
  middle: 'M-0.2 0.5C0.8 0.4 1.6 0.8 1.7 1.7C1.2 1.3 0.6 1.2 -0.1 1.1Z',
  comb: 'M1.3 -0.1l-0.1 0.8M1.8 0l0 0.8M2.2 0.3l0.1 0.7M2.6 0.7l0 0.6',
  tuft: 'M-1.4 -0.9Q0.6 -2.4 2.4 -2.2M-1.6 -0.6Q0.2 -1.8 1.6 -2M-1.4 0.7Q0.4 1.8 1.6 2.9M-1.8 0.8Q-0.4 2 0.4 3M-1 0.8Q0.8 1.6 2.2 2.4',
}
