import { add, angleOf, dist, noise, polar, type Pt } from '../../battle/art'
import type { Side } from '../body/clips'
import { fallen, headTurn, holdOf, lastToss, released, type Mood } from './gestures'
import { clamp, disc, fix, lerp, mixPt, p2, plateau, ramp, ring, smooth, type Pen } from '../body/kin'

/*
 * Cabelo sempre encharcado da Nure-onna. Não há desenho pronto: cada mecha é um fio de comprimento fixo que nasce no
 * couro cabeludo e cai a prumo no cenário, qualquer que seja a inclinação do tronco e da cabeça. A água pesa as pontas
 * (elas se juntam em bicos), o que chega à pedra ou à água se deita sobre ela, o movimento da cabeça desce pelo fio com
 * atraso, e a mecha que uma mão segura acompanha a mão. Só no fim os pontos voltam ao espaço do tronco, que o svg gira.
 */

const WAIST: Pt = [362, 192]
const HEAD_PIVOT: Pt = [354, 116]
const HEAD_SCALE = 1.14
// Tombada, o tronco gira FALL graus em volta da cintura e desce DROP até o chão.
const FALL = -95
const DROP = 66
const GROUND = 297
export const HEAD_TILT = [0, 0, -3, -9, -8]
const AMPLITUDE = [1, 0.8, 0.6, 0.35, 0]
const CYCLE = [3.2, 3.6, 4.2, 5, 5]

const turnAt = (c: Pt, q: Pt, deg: number) => add(c, polar(dist(c, q), angleOf(c, q) + deg))
/** Tronco no instante t: o balanço sobre a cintura, que na queda vira o tombo, e a cabeça sobre ele. */
export type Frame = { sway: number; drop: number; head: number }
function bodyAt(mood: Mood, t: number): Frame {
  const { s, lure, marks } = mood
  if (s === 4) {
    const p = fallen(t, marks)
    return { sway: FALL * p, drop: DROP * p, head: HEAD_TILT[4] * p }
  }
  const phase = (Math.PI * t) / CYCLE[s]
  const amp = lure ? 0.6 : AMPLITUDE[s]
  const sway = amp * (-2.5 * Math.sin(phase) - 0.25 * (1 - Math.cos(2 * phase)) + 0.45 * Math.sin(phase * 1.61))
  const late = amp * -2.5 * Math.sin(phase - 0.5)
  return { sway, drop: 0, head: (lure ? 0 : HEAD_TILT[s]) + (mood.stand ? mood.stand.head(t) : headTurn(mood, t)) - 0.45 * late }
}
const toScene = ({ sway, drop }: Frame, q: Pt): Pt => add(turnAt(WAIST, q, sway), [0, drop])
const toBody = ({ sway, drop }: Frame, [x, y]: Pt): Pt => turnAt(WAIST, [x, y - drop], -sway)
/** Ponto desenhado no espaço da cabeça (o do rosto) levado ao do tronco. */
export const headToBody = ([x, y]: Pt, tilt: number) => turnAt(HEAD_PIVOT, [350 + HEAD_SCALE * (x - 350), 109 + HEAD_SCALE * (y - 104)], tilt)

type Clump = {
  root: Pt
  len: number
  /** Rumo em que sai da cabeça e em que acaba caindo (graus; 90 é a prumo). */
  from: number
  to: number
  width: number
  seed: number
  /** Camada de pintura: 0 no fundo, 2 por cima. */
  tone: 0 | 1 | 2
  /** Lado para onde se deita no chão. */
  lie: 1 | -1
}
// Cabeleira de trás: nasce em arco da coroa à nuca, cobre as costas e se abre em mechas de comprimentos bem diferentes.
const BACK: Clump[] = Array.from({ length: 15 }, (_, i) => {
  const u = i / 14
  const n = noise(i * 3.7 + 2)
  return {
    root: [lerp(352, 383, u ** 0.8), 56 + 26 * u ** 1.6 + 3 * n],
    len: 158 + 62 * noise(i * 5.3 + 7) + (i % 4 === 1 ? 20 : 0),
    from: lerp(30, 72, u) + 8 * (n - 0.5),
    to: lerp(91, 78, u) + 5 * (noise(i * 2.9) - 0.5),
    width: 7.2 + 3.6 * noise(i * 7.1 + 1) - (i % 5 === 3 ? 3 : 0),
    seed: i * 11.3,
    tone: ([0, 1, 0, 2, 1] as const)[i % 5],
    lie: i % 5 === 2 ? -1 : 1,
  }
})
// Mechas finas que se soltam da massa e apanham mais luar.
const LOOSE: Clump[] = Array.from({ length: 7 }, (_, i) => ({
  root: [lerp(360, 384, i / 6), 58 + 22 * (i / 6)], len: 130 + 80 * noise(i * 9.1 + 4), from: lerp(28, 60, i / 6), to: lerp(84, 70, i / 6),
  width: 0.7 + 0.8 * noise(i * 4.4), seed: 300 + i * 17, tone: 2, lie: i % 3 ? 1 : -1,
}))

/** Mecha lateral: um feixe de fios que se cruzam de leve em volta de uma linha só, para a mão poder juntá-los. */
type Ply = { offset: number; twist: number; width: number; tone: 0 | 1 | 2; ends: number }
type Lock = { root: Pt; len: number; from: number; to: number; spread: number; plies: Ply[]; seed: number }
// [desvio do centro, fase do cruzamento, largura, camada, onde acaba na mecha]
const ply = ([offset, twist, width, tone, ends]: [number, number, number, 0 | 1 | 2, number]): Ply => ({ offset, twist, width, tone, ends })
const LOCKS: Record<Side, Lock> = {
  near: {
    root: [341.4, 66], len: 126, from: 103, to: 95, spread: 4.6, seed: 41,
    plies: ([[-0.7, 0.3, 3.5, 0, 0.94], [0.55, 1.7, 3.8, 1, 0.86], [0, 3.1, 3.2, 2, 1], [-1.15, 4.4, 1.7, 2, 0.74], [1.25, 5.2, 1.5, 1, 0.66], [0.3, 0.9, 1.9, 0, 0.8]] as [number, number, number, 0 | 1 | 2, number][]).map(ply),
  },
  far: {
    root: [377.6, 74], len: 112, from: 74, to: 84, spread: 4, seed: 67,
    plies: ([[-0.6, 0.9, 3.2, 0, 1], [0.6, 2.4, 3.4, 1, 0.84], [0.1, 4, 2.6, 2, 0.93], [1.2, 5.6, 1.4, 1, 0.7]] as [number, number, number, 0 | 1 | 2, number][]).map(ply),
  },
}
// Franja molhada colada na testa: raiz junto da risca, comprimento, rumo e largura (no espaço da cabeça).
const FRINGE: [number, number, number, number, number][] = [
  [351, 55, 20, 112, 2.6], [354.6, 54, 26, 104, 2.1], [358.6, 53.4, 17, 92, 1.8], [362.6, 54, 21, 74, 2.3], [366.6, 55.6, 25, 66, 2.4], [349, 57.4, 13, 122, 1.5], [369.4, 58, 15, 62, 1.6],
]
// Mechas que grudam no rosto quando ela já não tem força para afastá-las (≤25%).
const PLASTERED: [number, number, number, number, number][] = [[352.6, 56, 44, 95, 2], [362.6, 56, 50, 88, 2.2], [357.4, 55, 36, 97, 1.3], [367, 58, 40, 80, 1.6]]

const NODES = 11
type Field = {
  mood: Mood
  t: number
  frame: Frame
  /** Deslocamento da raiz há um instante, por nó: o fio repete com atraso o caminho da cabeça. */
  trail: Pt[]
  amp: number
  writhe: number
  /** Leva as raízes para o crânio de quem usa o cabelo. */
  seat: (p: Pt) => Pt
}
/** Superfície onde o cabelo se deita: a pedra na queda, a água da poça na isca e as voltas da serpente na cobra. */
const floorOf = ({ t, mood: { s, lure, marks, stand } }: Field, seed: number) => {
  const n = noise(seed + 0.7)
  if (stand) return stand.floor(t) + 13 * n
  if (s === 4) return GROUND - 6 + 10 * n
  return (lure ? 253 : 240) + 13 * n - sunk(marks, lure, t)
}
/** Quanto o corpo está descido na poça (o CSS o leva): a superfície sobe em relação a ele. */
const sunk = ({ hide, reveal }: Mood['marks'], lure: boolean, t: number) => 64 * (lure ? ramp(t - hide, 0.3, 1.7) : 1 - ramp(t - reveal, 0, 1.3))

function field(mood: Mood, t: number, seat: Field['seat']): Field {
  const frame = bodyAt(mood, t)
  const crown: Pt = [366, 70]
  const rootAt = (time: number) => {
    const f = bodyAt(mood, time)
    return toScene(f, headToBody(crown, f.head))
  }
  const now = rootAt(t)
  const trail = Array.from({ length: NODES }, (_, k): Pt => {
    const past = rootAt(t - 0.42 * (k / (NODES - 1)))
    return [past[0] - now[0], (past[1] - now[1]) * 0.4]
  })
  const { s, lure, marks } = mood
  // Trancos do corpo inteiro, que o CSS move: o cabelo fica para trás, passa do ponto e assenta.
  const jolt = (from: number, x: number, hz: number, decay: number, wait = 0) => trail.forEach((p, k) => {
    const u = k / (NODES - 1)
    p[0] += x * u ** 1.4 * ring(t - from - wait - 0.16 * u, hz, decay)
  })
  // No terceiro bote ela usa o próprio cabelo como chicote, e ele vai junto para o lado do aluno.
  jolt(marks.attack, mood.strike % 3 === 2 ? -58 : 34, 1.15, 2.2, mood.strike % 3 === 2 ? 0.18 : 0)
  jolt(marks.hit, -30, 1.3, 2.4, 0.16)
  jolt(marks.reveal, 26, 0.7, 1.1, 0.3)
  jolt(marks.worse, 40, 1, 1.9, 0.5)
  jolt(marks.better, -14, 0.6, 1.4)
  jolt(lastToss(mood, t), 20, 0.9, 1.5)
  return { mood, t, frame, seat, trail, amp: lure ? 0.7 : AMPLITUDE[s], writhe: lure || mood.stand ? 0 : [0, 3, 13, 7, 0][s] }
}

/** Fio que cai de root: devolve os nós no cenário. */
function strand(f: Field, { root, len: whole, from, to, seed, lie }: Omit<Clump, 'width' | 'tone'>, floor?: number): Pt[] {
  // Derrotada, as mechas que cairiam para o lado do barco ficam enroladas junto da cabeça.
  // Na poça, as pontas param antes da borda de pedra.
  const len = f.mood.s === 4 && lie < 0 ? whole * 0.45 : f.mood.lure && floor !== undefined ? whole * 0.84 : whole
  const { t, frame, trail, amp, writhe } = f
  let [x, y] = toScene(frame, headToBody(f.seat(root), frame.head))
  const step = len / (NODES - 1)
  // Na queda a cabeça leva a raiz junto, mas o fio procura o prumo do cenário.
  const start = from + (frame.head + frame.sway) * (f.mood.s === 4 ? 0.5 : 1)
  const out: Pt[] = [[x, y]]
  for (let k = 1; k < NODES; k++) {
    const u = k / (NODES - 1)
    let a = lerp(start, to, 1 - Math.exp(-3.4 * u))
    a += amp * 3.6 * u * (Math.sin(t * 1.15 - 3.2 * u + seed) + 0.5 * Math.sin(t * 2.3 - 5 * u + seed * 1.7))
    a += writhe * ramp(u, 0.45, 1) * Math.sin(t * 2.1 - 7.5 * u + seed * 2.3)
    if (floor !== undefined) {
      const near = clamp(1 - (floor - y) / 24)
      // Deitado na água, o cabelo ondula de lado; na pedra e na serpente ele só pousa.
      const dead = f.mood.s === 4
      const wash = f.mood.lure ? 7 * Math.sin(t * 0.9 - 6 * u + seed) : (dead ? 15 : 4) * Math.sin(seed + (dead ? 11 : 5) * u)
      a = lerp(a, (lie > 0 ? 1 : 179) + wash, near * near * (3 - 2 * near))
    }
    const rad = (a * Math.PI) / 180
    x += Math.cos(rad) * step
    y += Math.sin(rad) * step
    if (floor !== undefined && y > floor + 2) y = lerp(y, floor + 2, 0.7)
    out.push([x, y])
  }
  // O que já pousou não acompanha o balanço da cabeça.
  return out.map(([px, py], k) => {
    const free = floor === undefined ? 1 : clamp((floor - py + 4) / 30, 0.12, 1)
    return [px + trail[k][0] * free, py + trail[k][1] * free]
  })
}

const normalAt = (p: Pt[], k: number): Pt => {
  const [a, b] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]]
  const len = dist(a, b) || 1
  return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
}
/** Ponto da mecha na altura u (0 a 1) e no lado v (-1 a 1) da largura w. */
const inside = (p: Pt[], w: number[], u: number, v: number): Pt => {
  const x = clamp(u) * (p.length - 1)
  const k = Math.min(p.length - 2, Math.floor(x))
  const [n, c, half] = [normalAt(p, k), mixPt(p[k], p[k + 1], x - k), lerp(w[k], w[k + 1], x - k)]
  return [c[0] + n[0] * half * v, c[1] + n[1] * half * v]
}
/** Largura do cabelo molhado: cheia no terço de cima, afinando em bico. */
const girth = (u: number, w: number) => w * (0.12 + 0.88 * ramp(u, -0.02, 0.16)) * (1 - 0.42 * u) * Math.max(0, 1 - u ** 5) ** 0.7
/** Fita fechada em volta da linha, terminando em ponta. */
const ribbon = (p: Pt[], w: number[]) => {
  const side = (v: number) => p.map((q, k): Pt => {
    const n = normalAt(p, k)
    return [q[0] + n[0] * w[k] * v, q[1] + n[1] * w[k] * v]
  })
  const back = side(-1).reverse()
  const right = side(1)
  return `M${p2(right[0])}${smooth(right)}L${p2(back[0])}${smooth(back)}Z`
}
/** Pontas que se separam do bico da mecha, juntas pela água e cada uma para o seu lado. */
const tails = (p: Pt[], w: number[], seed: number) => [-1, 1].map((v, i) => {
  const from = 0.66 + 0.1 * noise(seed + i)
  const spread = v * (1.6 + 2.6 * noise(seed + i + 3))
  const line = [0, 0.35, 0.7, 1].map((e) => {
    const q = inside(p, w, lerp(from, 1, e), v * 0.45)
    const n = normalAt(p, p.length - 2)
    return [q[0] + n[0] * spread * e * e, q[1] + n[1] * spread * e * e] as Pt
  })
  return ribbon(line, [w[6] * 0.5, w[6] * 0.42, w[6] * 0.24, 0.05])
}).join('')

/** Traços de uma massa de cabelo, por camada e por tipo de luz. */
type Strokes = { fill: [string, string, string]; groove: string; sheen: string; gleam: string; wisp: string }
const empty = (): Strokes => ({ fill: ['', '', ''], groove: '', sheen: '', gleam: '', wisp: '' })
const curve = (points: Pt[]) => `M${p2(points[0])}${smooth(points)}`
/** Fios desenhados por dentro da mecha: sulcos escuros, brilho comprido e, onde a curva pega o luar, um brilho curto e forte. */
function comb(out: Strokes, p: Pt[], w: number[], seed: number, count: number, bands: [number, number][]) {
  for (let i = 0; i < count; i++) {
    const v = -0.82 + (1.64 * (i + 0.5)) / count + 0.12 * (noise(seed + i) - 0.5)
    const [a, b] = [0.03 + 0.18 * noise(seed + i + 9), 0.72 + 0.24 * noise(seed + i + 19)]
    const line = (from: number, to: number) => curve([0, 0.25, 0.5, 0.75, 1].map((e) => inside(p, w, lerp(from, to, e), v * (1 - 0.25 * e))))
    if (i % 2) out.groove += line(a, b)
    else out.sheen += line(a + 0.04, b - 0.08)
    if (i % 3 !== 2) {
      const [from, to] = bands[i % bands.length]
      out.gleam += line(from + 0.05 * noise(seed + i + 29), to - 0.05 * noise(seed + i + 39))
    }
  }
}

function paint(ink: Pen, key: string, { fill, groove, sheen, gleam, wisp }: Strokes) {
  fill.forEach((d, k) => ink.d(`${key}.${k}`, d))
  ink.d(`${key}.groove`, groove)
  ink.d(`${key}.sheen`, sheen)
  ink.d(`${key}.gleam`, gleam)
  ink.d(`${key}.wisp`, wisp)
}

/**
 * Gotas que correm pelas mechas: descem devagar, param pesadas na ponta e despencam até a superfície. Cada caminho leva
 * duas, desencontradas.
 */
function beads(paths: Pt[][], t: number, to: number, seed: number) {
  let [drops, glints] = ['', '']
  paths.forEach((p, i) => [0, 1].forEach((j) => {
    const period = 3.4 + 2.6 * noise(seed + i * 3 + j)
    const u = (t / period + noise(seed + i * 5 + j * 2)) % 1
    const [run, hang] = [clamp(u / 0.66) ** 1.5, plateau(u, 0.6, 0.68, 0.74, 0.76)]
    const x = lerp(0.12 + 0.3 * j, 0.97, run) * (p.length - 1)
    const k = Math.min(p.length - 2, Math.floor(x))
    const [cx, cy] = mixPt(p[k], p[k + 1], x - k)
    const drop = u > 0.74 ? 235 * (((u - 0.74) * period) ** 2) : 0
    if (cy + drop > to) return
    const r = 0.7 + 0.5 * hang
    const stretch = 1 + Math.min(1.6, drop * 0.05)
    drops += `M${fix(cx)} ${fix(cy + drop - r * 1.7 * stretch)}Q${fix(cx + r * 1.1)} ${fix(cy + drop)} ${fix(cx)} ${fix(cy + drop + r)}Q${fix(cx - r * 1.1)} ${fix(cy + drop)} ${fix(cx)} ${fix(cy + drop - r * 1.7 * stretch)}Z`
    glints += disc(cx - r * 0.25, cy + drop, r * 0.3)
  }))
  return { drops, glints }
}

/** Mecha lateral já com a pega da mão: devolve a linha do feixe e a largura do aperto em cada nó, no espaço do tronco. */
function lockLine(f: Field, side: Side, grip: Pt | undefined): { line: Pt[]; pinch: number[] } {
  const lock = LOCKS[side]
  const { t, mood, frame } = f
  const dead = mood.s === 4
  const free = strand(f, { ...lock, lie: side === 'near' ? 1 : -1, to: mood.lure || side === 'near' ? lock.to : 77 }, dead ? floorOf(f, lock.seed) : undefined)
  const { along, force } = grip ? holdOf(side, mood, t) : { along: 0.5, force: 0 }
  const bounce = (grip ? released(side, mood, t) : []).reduce((sum, since) => sum + ring(since, 1.25, 1.5), 0)
  const held = inside(free, free.map(() => 0), along, 0)
  const to = grip ? toScene(frame, grip) : held
  const line = free.map(([x, y], k): Pt => {
    const u = k / (NODES - 1)
    // Acima da mão o fio se estica até ela; abaixo, pende dela.
    const w = force * (u <= along ? (u / along) ** 1.15 : 1 - 0.3 * ((u - along) / (1 - along)))
    const kick = (side === 'near' ? -1 : 1) * 6.5 * bounce * u ** 1.3
    return [x + (to[0] - held[0]) * w + kick, y + (to[1] - held[1]) * w]
  })
  const pinch = free.map((_, k) => 1 - 0.72 * force * Math.exp(-(((k / (NODES - 1) - along) / 0.13) ** 2)))
  return { line: line.map((p) => toBody(frame, p)), pinch }
}

function drawLock(ink: Pen, side: Side, f: Field, grip: Pt | undefined) {
  const { spread, plies, seed } = LOCKS[side]
  const { line, pinch } = lockLine(f, side, grip)
  const out = empty()
  plies.forEach(({ offset, twist, width, tone, ends }, i) => {
    const p = line.map((_, k): Pt => {
      const u = (k / (NODES - 1)) * ends
      const q = inside(line, pinch, u, 0)
      const n = normalAt(line, Math.round(u * (NODES - 1)))
      const d = (offset * (0.5 + 0.6 * u) + 0.55 * Math.sin(u * 6.4 + twist)) * spread * 0.62 * pinch[k]
      return [q[0] + n[0] * d, q[1] + n[1] * d]
    })
    const w = p.map((_, k) => girth(k / (NODES - 1), width) * (0.35 + 0.65 * pinch[k]))
    out.fill[tone] += ribbon(p, w) + (width > 2 ? tails(p, w, seed + i * 7) : '')
    comb(out, p, w, seed + i * 13, width > 2 ? 4 : 2, [[0.06, 0.24], [0.44, 0.62]])
  })
  // Fios que escapam da mecha e secam no ar.
  for (let i = 0; i < 5; i++) {
    const v = (i % 2 ? 1 : -1) * (1.1 + noise(seed + i))
    out.wisp += curve([0.2, 0.45, 0.7, 0.95].map((u, k) => inside(line, line.map(() => spread), u + 0.06 * noise(seed + i + 5), v * (0.5 + 0.22 * k))))
  }
  paint(ink, `hair.${side}`, out)
  const { drops, glints } = beads([line], f.t, side === 'near' ? 294 : 200, seed)
  ink.d(`hair.${side}.drops`, drops)
  ink.d(`hair.${side}.glints`, glints)
}

/** Franja e mechas coladas no rosto, no espaço da cabeça: pendem no prumo do cenário e as pontas mal se mexem. */
function drawFringe(ink: Pen, f: Field) {
  const tilt = f.frame.head + f.frame.sway
  const sheet = (list: typeof FRINGE, sway: number) => {
    let [fill, sheen] = ['', '']
    list.forEach(([x0, y0, len, from, width], i) => {
      let [x, y] = [x0, y0]
      const p = [f.seat([x, y])]
      for (let k = 1; k < 6; k++) {
        const u = k / 5
        const a = lerp(from, 90 - clamp(tilt, -30, 30), u * 0.75) + sway * u * Math.sin(f.t * 1.4 - 2 * u + i * 1.9)
        x += (Math.cos((a * Math.PI) / 180) * len) / 5
        y += (Math.sin((a * Math.PI) / 180) * len) / 5
        p.push(f.seat([x, y]))
      }
      const w = p.map((_, k) => width * (0.75 + 0.35 * Math.sin((k / 5) * 2.4)) * (1 - (k / 5) ** 3))
      fill += ribbon(p, w)
      sheen += curve(p.slice(1).map((q, k): Pt => [q[0] - w[k + 1] * 0.35, q[1]]))
    })
    return { fill, sheen }
  }
  const front = sheet(FRINGE, 4 * f.amp)
  ink.d('hair.fringe', front.fill)
  ink.d('hair.fringe.sheen', front.sheen)
  const wet = sheet(PLASTERED, 1.6 * f.amp)
  ink.d('hair.plastered', wet.fill)
  ink.d('hair.plastered.sheen', wet.sheen)
}

/** Alga (wakame) que ela traz do fundo do mar, enroscada numa das mechas de trás: serpenteia por ela e solta folhas. */
function drawKelp(ink: Pen, f: Field) {
  if (!ink.has('hair.kelp')) return
  const host = strand(f, { ...BACK[11], len: 172 }, floorOf(f, BACK[11].seed)).map((q) => toBody(f.frame, q))
  const wide = host.map(() => 5)
  const at = (u: number) => inside(host, wide, u, Math.sin(u * 15 + 0.6))
  ink.d('hair.kelp', curve(Array.from({ length: 15 }, (_, i) => at(0.36 + 0.044 * i))))
  ink.d('hair.kelp.leaves', [0.4, 0.48, 0.57, 0.66, 0.74, 0.84].map((u, i) => {
    const [x, y] = at(u)
    const [side, flap] = [i % 2 ? 1 : -1, 2 * Math.sin(f.t * 1.3 + i * 1.9) * f.amp]
    const len = 6 + 3 * noise(i + 40)
    return `M${p2([x, y])}Q${fix(x + side * len * 0.7)} ${fix(y - 2 + flap)} ${fix(x + side * len)} ${fix(y + 4 + flap)}Q${fix(x + side * len * 0.4)} ${fix(y + 3.4)} ${p2([x, y])}Z`
  }).join(''))
}

/**
 * Desenha o cabelo inteiro; grips são os pontos das mãos que podem estar segurando cada mecha, no
 * espaço do tronco, whole diz se é a vez da cabeleira de trás e seat, para que crânio vão as raízes.
 */
export function drawHair(ink: Pen, mood: Mood, t: number, grips: Partial<Record<Side, Pt>>, whole: boolean, seat: Field['seat']) {
  const f = field(mood, t, seat)
  if (whole) drawBack(ink, f)
  drawFringe(ink, f)
  drawLock(ink, 'near', f, grips.near)
  drawLock(ink, 'far', f, grips.far)
  return { frame: f.frame }
}
function drawBack(ink: Pen, f: Field) {
  const { mood, t } = f
  const back = empty()
  const runs: Pt[][] = []
  const mass = (c: Clump, i: number, strands: number) => {
    const p = strand(f, c, floorOf(f, c.seed)).map((q) => toBody(f.frame, q))
    const w = p.map((_, k) => girth(k / (NODES - 1), c.width))
    back.fill[c.tone] += ribbon(p, w) + (c.width > 3 ? tails(p, w, c.seed) : '')
    comb(back, p, w, c.seed, strands, i % 2 ? [[0.07, 0.2], [0.46, 0.6]] : [[0.1, 0.24], [0.38, 0.55]])
    if (i % 3 === 0) runs.push(p)
  }
  BACK.forEach((c, i) => mass(c, i, 5))
  LOOSE.forEach((c, i) => mass(c, i + 1, 1))
  // Fios soltos no contorno, que a chuva não assentou.
  BACK.filter((_, i) => i > 8).forEach((c, i) => {
    const p = strand(f, { ...c, from: c.from - 16, to: c.to - 9, len: c.len * 0.55, seed: c.seed + 5 }, mood.s === 4 ? floorOf(f, c.seed) : undefined).map((q) => toBody(f.frame, q))
    back.wisp += curve([p[1], p[4], p[7], p[10]]) + (i % 2 ? curve([p[0], p[3], p[6]]) : '')
  })
  paint(ink, 'hair.back', back)
  drawKelp(ink, f)
  const { drops, glints } = beads(runs, t, mood.s === 4 ? 0 : mood.lure ? 192 : 296, 500)
  ink.d('hair.back.drops', drops)
  ink.d('hair.back.glints', glints)
}
