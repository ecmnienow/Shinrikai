import type { Pt } from '../../battle/art'
import { clamp, cross, dot, lerp, minus, mix3, plus, ramp, size, unit, type V3 } from '../body/kin'
import { carve, dense, sampled } from './curve'
import { holesIn, turning } from './detail/wounds'
import { parse, type Outline } from './skin'
import type { Frame, Side } from './skeleton'
import { apply, lift, mul, project, rotate, shift, spin, type Mat } from './space'

/*
 * Asa: braço, antebraço e dedos no espaço, com a membrana esticada entre eles. Cada ponto do desenho sabe entre quais
 * nervuras está, a que altura e a que distância delas; quando os dedos se movem, a membrana vai junto e o osso não afina.
 */
/** Batida: sweep traz a asa para a frente, lift a levanta, pitch joga as pontas para nós, fold fecha o leque (negativo o abre), billow enche a membrana e sag derruba o braço para fora. */
export type Stroke = { sweep: number; lift: number; pitch: number; fold: number; billow: number; sag: number }
type Spec = { m: 1 | -1; shoulder: V3; elbow: V3; wrist: V3; flank: V3[]; ribs: V3[][]; fan: number[]; crown: [Pt, Pt] }
const SPECS: Record<Side, Spec> = {
  L: {
    m: 1,
    shoulder: [240, 190, -42],
    elbow: [208, 138, -88],
    wrist: [212, 80, -62],
    flank: [[228, 240, -36], [218, 292, -34]],
    ribs: [
      [[212, 80, -62], [182, 112, -74], [153, 146, -82], [130, 182, -86], [115, 220, -86], [97, 256, -82], [80, 300, -76], [70, 350, -68], [70, 398, -60], [87, 450, -52]],
      [[212, 80, -62], [192, 128, -80], [176, 166, -88], [168, 206, -90], [163, 250, -86], [162, 290, -80], [165, 323, -74]],
    ],
    fan: [26, 12],
    crown: [[191, 86], [230, 101]],
  },
  R: {
    m: -1,
    shoulder: [400, 190, -42],
    elbow: [442, 126, -88],
    wrist: [436, 66, -62],
    flank: [[392, 240, -36], [384, 282, -34]],
    ribs: [
      [[436, 66, -62], [478, 92, -74], [518, 126, -82], [550, 163, -86], [566, 205, -86], [583, 250, -82], [597, 300, -76], [603, 350, -68], [604, 400, -60], [600, 453, -52]],
      [[436, 66, -62], [462, 110, -80], [485, 150, -88], [499, 195, -90], [506, 245, -86], [503, 295, -80], [497, 347, -74]],
      [[436, 66, -62], [450, 110, -78], [456, 150, -84], [452, 195, -84], [440, 240, -78], [430, 280, -72], [428, 312, -66]],
    ],
    fan: [26, 14, 6],
    crown: [[472, 70], [421, 86]],
  },
}
const N = 16
/** Meia grossura do osso do dedo: até aqui, a distância à nervura não muda quando o leque fecha. */
const BONE = 6
type Rib = V3[]

/** Ponto da nervura em t (0 no pulso, 1 na ponta; além disso, segue reto). */
const on = (rib: Rib, t: number): V3 => {
  const k = clamp(Math.floor(t * N), 0, N - 1)
  return mix3(rib[k], rib[k + 1], t * N - k)
}
const flat = (p: V3): V3 => [...project(p), 0]
/** Na tela: a distância até a nervura, positiva do lado da seguinte, e a que altura dela o ponto está. */
function beside(rib: Rib, [x, y]: Pt, m: number) {
  let [best, side, height] = [Infinity, 0, 0]
  for (let k = 0; k < N; k++) {
    const [a, b] = [rib[k], rib[k + 1]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const raw = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)
    const u = k === N - 1 ? Math.max(0, raw) : k === 0 ? Math.min(1, raw) : clamp(raw)
    const [ox, oy] = [x - a[0] - dx * u, y - a[1] - dy * u]
    const d = Math.hypot(ox, oy)
    if (d < best) [best, side, height] = [d, -m * Math.sign(dx * oy - dy * ox), k + u]
  }
  return { away: best * (side || 1), height }
}
/** Quanto cada vão passa por baixo do vizinho, para não abrir fresta entre eles. */
const LAP = 1.6
/** Recorta pela nervura, com o corte seguindo a curva dela; keep é o lado que fica (1, o da seguinte). */
const alongRib = (loops: Pt[][], rib: Rib, m: number, keep: 1 | -1) =>
  carve(loops, (p) => keep * beside(rib, p, m).away + LAP, (p) => beside(rib, p, m).height, (a, b) => {
    const between = rib.flatMap((_, k) => (k > Math.min(a, b) && k < Math.max(a, b) ? [k] : []))
    return (a < b ? between : between.reverse()).map((k): Pt => {
      const [p, q] = [rib[Math.max(0, k - 1)], rib[Math.min(N, k + 1)]]
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) / (LAP * keep * m)
      return [rib[k][0] - (q[1] - p[1]) / len, rib[k][1] + (q[0] - p[0]) / len]
    })
  })
/** Altura t em que a linha entre duas nervuras passa por p. */
function height(a: Rib, b: Rib, [x, y]: Pt) {
  const miss = (t: number) => {
    const [l, r] = [on(a, t), on(b, t)]
    return ((r[0] - l[0]) * (y - l[1]) - (r[1] - l[1]) * (x - l[0])) / (Math.hypot(r[0] - l[0], r[1] - l[1]) || 1)
  }
  let [best, least, last] = [0.03, Infinity, miss(0.03)]
  for (let k = 1; k <= 52; k++) {
    const t = 0.03 + k * 0.025
    const now = miss(t)
    if (Math.abs(now) < least) [best, least] = [t, Math.abs(now)]
    if (now * last <= 0) {
      const u = t - (0.025 * now) / (now - last || 1)
      const [l, r, q] = [on(a, u), on(b, u), [x, y, 0] as V3]
      const s = dot(minus(q, l), minus(r, l)) / dot(minus(r, l), minus(r, l))
      if (s > -1.2 && s < 2.2) return u
    }
    last = now
  }
  return best
}
export const WING_LAYERS = ['skin', 'fold', 'vein', 'sheen', 'ink', 'lava', 'shine', 'knuckle', 'char', 'ember'] as const
type WingLayer = (typeof WING_LAYERS)[number]
/** Pedaço de uma camada: at guarda, por ponto, a altura t, a distância às duas nervuras e a largura do vão em repouso. */
/** bites: contornos que uma ferida abre (hole) ou engole, com o número dela. */
type Piece = Outline & { at: Float64Array; rest: Float64Array; bites: { l: number; id: number; hole: boolean }[] }
type Panel = { a: number; b: number; pieces: Partial<Record<WingLayer, Piece>> }
export type Wing = { spec: Spec; ribs: Rib[]; body: V3[]; places: number[]; panels: Panel[]; crown: Partial<Record<WingLayer, Outline & { rest: Float64Array }>> }

const gather = (loops: Pt[][]) => {
  const ends: number[] = []
  loops.forEach((l) => ends.push((ends[ends.length - 1] ?? 0) + l.length))
  const total = ends[ends.length - 1] ?? 0
  return { p: new Float64Array(total * 3), on: new Uint8Array(total).fill(1), ends }
}

const DETAILS: WingLayer[] = ['fold', 'vein', 'sheen', 'knuckle']
const TORN: WingLayer[] = ['char', 'ember']
/** Passo dos pontos: a beirada de um rasgo pede mais, e as miudezas, que são muitas, menos. */
const finer = (layer: WingLayer, cut: boolean) => (TORN.includes(layer) || (layer === 'skin' && cut) ? 3 : DETAILS.includes(layer) ? 13 : 7)
export function winged(side: Side, drawn: Partial<Record<WingLayer, string>>): Wing {
  const holes = holesIn(side)
  const cuts = holes.flatMap((h) => h.skin)
  const art = { ...drawn, skin: (drawn.skin ?? '') + cuts.join(''), char: holes.map((h) => h.char).join(''), ember: holes.map((h) => h.ember).join('') }
  const spec = SPECS[side]
  const ribs = spec.ribs.map((r) => sampled(r, N))
  // A última nervura é o próprio braço, do pulso ao ombro, e segue presa ao flanco.
  const body = [spec.wrist, spec.elbow, spec.shoulder, ...spec.flank].map((p) => lift(...p))
  const reach = [0]
  body.slice(1).forEach((p, i) => reach.push(reach[i] + Math.hypot(p[0] - body[i][0], p[1] - body[i][1])))
  const places = reach.map((r) => r / reach[reach.length - 1])
  const seen = [...ribs, limbRib(body, places)].map((r) => r.map(flat))
  const [[ax, ay], [bx, by]] = spec.crown
  const above = ([x, y]: Pt) => (-spec.m * ((bx - ax) * (y - ay) - (by - ay) * (x - ax))) / Math.hypot(bx - ax, by - ay)
  const across = ([x, y]: Pt) => x * (bx - ax) + y * (by - ay)
  const panels: Panel[] = ribs.map((_, a) => ({ a, b: a + 1, pieces: {} }))
  const wing: Wing = { spec, ribs, body, places, panels, crown: {} }
  for (const layer of WING_LAYERS) {
    const { xy, on: corner, ends } = parse(art[layer] ?? '')
    const loops = ends.map((end, l) => dense(xy, corner, l ? ends[l - 1] : 0, end, finer(layer, l >= ends.length - cuts.length))).filter((l) => l.length > 2)
    const top = carve(loops, (p) => above(p) + LAP, across)
    if (top.length) {
      const o = gather(top)
      top.flat().forEach(([x, y], i) => o.p.set(lift(x, y, spec.wrist[2]), i * 3))
      wing.crown[layer] = { ...o, rest: o.p.slice() }
    }
    const web = carve(loops, (p) => LAP - above(p), across)
    for (const { a, b, pieces } of panels) {
      const inner = a ? alongRib(web, seen[a], spec.m, 1) : web
      const mine = b < ribs.length ? alongRib(inner, seen[b], spec.m, -1) : inner
      if (!mine.length) continue
      const o = gather(mine)
      const at = new Float64Array((o.p.length / 3) * 4)
      mine.flat().forEach((p, i) => {
        const t = height(seen[a], seen[b], p)
        const [l, r] = [on(seen[a], t), on(seen[b], t)]
        const w = Math.hypot(r[0] - l[0], r[1] - l[1])
        const s = ((p[0] - l[0]) * (r[0] - l[0]) + (p[1] - l[1]) * (r[1] - l[1])) / (w * w || 1)
        at.set([t, s * w, (1 - s) * w, w], i * 4)
        o.p.set(lift(p[0], p[1], spec.wrist[2]), i * 3)
      })
      const bites = mine.flatMap((loop, l) => {
        const hole = TORN.includes(layer) || (layer === 'skin' && turning(loop) < 0)
        const away = ({ at: [x, y] }: { at: Pt }) => Math.min(...loop.map((p) => Math.hypot(p[0] - x, p[1] - y)))
        const torn = hole ? [...holes].sort((h, k) => away(h) - away(k))[0] : DETAILS.includes(layer) ? holes.find((h) => h.crosses(loop)) : undefined
        return torn ? [{ l, id: torn.id, hole }] : []
      })
      pieces[layer] = { ...o, at, rest: o.p.slice(), bites }
    }
  }
  return wing
}
const limbRib = (body: V3[], places: number[]): Rib => Array.from({ length: N + 1 }, (_, k) => {
  const t = k / N
  const next = places.findIndex((p) => p > t)
  const i = next < 0 ? places.length - 2 : next - 1
  return mix3(body[i], body[i + 1], (t - places[i]) / (places[i + 1] - places[i]))
})

type WingPose = { ribs: Rib[]; crown: Mat; elbow: V3; shoulder: V3; flank: V3[] }
const X: V3 = [1, 0, 0]
const Y: V3 = [0, 1, 0]
const Z: V3 = [0, 0, 1]
/** Põe os ossos da asa no lugar: at dá a batida em cada altura da asa, porque a ponta vive um instante atrás do ombro. */
export function poseWing({ spec, ribs, body, places }: Wing, f: Frame, at: (u: number) => Stroke): WingPose {
  const { m } = spec
  const [wrist0, elbow0, shoulder0, ...flank0] = body
  const base = f.wing[m === 1 ? 'L' : 'R']
  const toward = ({ sweep, lift: up, pitch }: Stroke, extra = 0) => mul(mul(base, spin(Y, sweep * m)), mul(spin(Z, (up + extra) * m), spin(X, pitch)))
  // O braço levanta menos que os dedos: erguido por inteiro, o pulso cruzaria por cima da cabeça.
  const arm = (u: number) => {
    const w = at(u)
    return { ...w, lift: w.lift * (w.lift > 0 ? 0.35 : 0.7), pitch: 0 }
  }
  const root = arm(0)
  const shoulder = apply(base, shoulder0)
  const elbow = plus(shoulder, rotate(toward(root, -38 * Math.max(0, root.fold) - 8 * Math.min(0, root.fold) - root.sag), minus(elbow0, shoulder0)))
  const second = arm(0.1)
  const fore = toward(second, 22 * Math.max(0, second.fold) - 6 * Math.min(0, second.fold) - 0.8 * second.sag)
  const wrist = plus(elbow, rotate(fore, minus(wrist0, elbow0)))
  const waves = Array.from({ length: N + 1 }, (_, k) => at(0.15 + (0.85 * k) / N))
  const posed = ribs.map((rib, i) => {
    const out: Rib = [wrist]
    for (let k = 1; k <= N; k++) {
      const w = waves[k]
      // Dobrada, a asa também recolhe os dedos para trás, mais na ponta.
      const turn = toward({ ...w, pitch: w.pitch - 14 * Math.max(0, w.fold) * (k / N) }, -w.fold * spec.fan[i])
      out.push(plus(out[k - 1], rotate(turn, minus(rib[k], rib[k - 1]))))
    }
    return out
  })
  const flank = flank0.map((p) => apply(f.back[m === 1 ? 'L' : 'R'], p))
  return { ribs: [...posed, limbRib([wrist, elbow, shoulder, ...flank], places)], crown: mul(shift(wrist), mul([...toward(waves[0]).map((v, i) => (i % 4 === 3 ? 0 : v))], shift([-wrist0[0], -wrist0[1], -wrist0[2]]))), elbow, shoulder, flank }
}
/** Estica a membrana de um vão entre as duas nervuras já posadas; o que passa do braço para dentro fica preso às costas (back). */
export function stretch({ a, b, pieces }: Panel, { ribs, crown }: WingPose, back: Mat, at: (u: number) => Stroke, m: number) {
  const inner = b === ribs.length - 1
  const [ra, rb] = [ribs[a], ribs[b]]
  const rows = Array.from({ length: N + 1 }, (_, k) => {
    const across = minus(rb[k], ra[k])
    const down = minus(ra[Math.min(N, k + 1)], ra[Math.max(0, k - 1)])
    // Largura na tela, negativa se as nervuras se cruzaram: aí o vão se recolhe na primeira, em vez de aparecer do avesso.
    const seen = (-m * (down[0] * across[1] - down[1] * across[0])) / (Math.hypot(down[0], down[1]) || 1)
    return { wide: size(across), across: unit(across), out: unit(cross(down, across)), air: at(k / N).billow, open: ramp(seen, -2, 16) }
  })
  const front = rows[N - 4].out[2] < 0 ? -1 : 1
  Object.values(pieces).forEach((piece) => {
    const { p, at: where, rest: drawn } = piece
    for (let i = 0, j = 0; i < p.length; i += 3, j += 4) {
      const [t, left, right, rest] = [where[j], where[j + 1], where[j + 2], where[j + 3]]
      const k = clamp(Math.floor(t * N), 0, N - 1)
      const u = t * N - k
      const [r0, r1] = [rows[k], rows[k + 1]]
      const wide = lerp(r0.wide, r1.wide, u)
      const edge = Math.min(BONE, rest * 0.45)
      const give = Math.max(0, wide - 2 * edge) / Math.max(1, rest - 2 * edge)
      const spread = left < edge ? left : right < edge ? wide - right : edge + (left - edge) * give
      const open = lerp(r0.open, r1.open, u)
      const d = left < 0 ? left : lerp(edge * Math.min(1, left / rest), spread, open)
      const s = clamp(left / rest)
      const puff = lerp(r0.air, r1.air, u) * 4 * s * (1 - s) * Math.min(1, t * 1.5) * front * Math.min(1, wide / 60) * open
      // Junto ao pulso as nervuras se encontram e a pele é uma peça só com o polegar: sem isso, de quina, ela viraria um cabo.
      const loose = ramp(t, 0.04, 0.26)
      const rooted = inner ? ramp(-right, 2, 34) : 0
      const firm = loose < 1 ? apply(crown, [drawn[i], drawn[i + 1], drawn[i + 2]]) : rooted ? apply(back, [drawn[i], drawn[i + 1], drawn[i + 2]]) : null
      const own = loose < 1 ? loose : 1 - rooted
      for (let c = 0; c < 3; c++) {
        const free = lerp(ra[k][c], ra[k + 1][c], u) + lerp(r0.across[c], r1.across[c], u) * d + lerp(r0.out[c], r1.out[c], u) * puff
        p[i + c] = firm ? lerp(firm[c], free, own) : free
      }
    }
  })
  return { out: rows[N - 5].out, depth: (ra[N - 5][2] + rb[N - 5][2]) / 2 }
}
export const crowned = (o: Outline & { rest: Float64Array }, m: Mat) => {
  for (let i = 0; i < o.rest.length; i += 3) o.p.set(apply(m, [o.rest[i], o.rest[i + 1], o.rest[i + 2]]), i)
  return o
}
