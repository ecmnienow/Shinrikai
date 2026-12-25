import type { Pt } from '../../battle/art'
import { clamp, fix, lerp, minus, mixPt, p2, ramp, times, type V3 } from '../body/kin'
import { flex, nape, limb, parse, pinned, type Skin } from './skin'
import type { Bone, Frame } from './skeleton'
import { lift, project, rotate } from './space'
import { lineAt, sectionAt } from './torso'
import { headRelief } from './volume'

/*
 * Garganta. De frente são as escamas em V do desenho, onde ele as pôs. De lado são as mesmas: a linha do meio delas corre para a
 * frente do pescoço, a metade de lá some atrás dela, e a de cá se abre em leque para a nuca.
 */
/** Linha do meio no desenho, do queixo ao peito: o vão de cada V. */
const MIDDLE: Pt[] = [[313, 130], [311, 142], [310, 154.5], [304, 167.5], [295, 181], [284, 192.5], [277, 204], [273, 218]]
/** Cada escama: onde ela fica no desenho, até onde a metade de cá vai a partir do meio e a largura que ela tem de lado. */
const PLATES: { at: Pt; far: number; wide: number }[] = [
  { at: [314, 141], far: 10, wide: 13 },
  { at: [315, 153], far: 16, wide: 19 },
  { at: [311, 167], far: 18, wide: 24 },
  { at: [300, 181], far: 17, wide: 27 },
  { at: [284, 194], far: 10, wide: 26 },
  { at: [281, 207], far: 10, wide: 22 },
]
/**
 * As duas de baixo ficam sob a juba, e o desenho só mostra um pedaço delas: de lado, as duas de cima, com os riscos delas, são repetidas
 * ali. Elas saem de baixo das originais, já inteiras.
 */
const REPEATED = [2, 3]
const DOWN: V3 = [-19, 25.5, 0]
const moved = (d: string) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${fix(Number(x) + DOWN[0])} ${fix(Number(y) + DOWN[1])}`)
const nearest = ([x, y]: Pt) => PLATES.reduce((best, { at }, k) => (Math.hypot(at[0] - x, at[1] - y) < Math.hypot(PLATES[best].at[0] - x, PLATES[best].at[1] - y) ? k : best), 0)
const middleOf = (d: string) => {
  const { xy } = parse(d)
  return [0, 1].map((c) => xy.reduce((sum, spot) => sum + spot[c], 0) / xy.length) as Pt
}
export const repeated = (d: string) => (REPEATED.includes(nearest(middleOf(d))) ? moved(d) : '')
/** Quanto da frente do pescoço as escamas ocupam, do queixo (0) ao peito (1). */
const [TOP, FOOT] = [0.06, 0.93]
/** O meio do V não chega à beirada: uma ponta do braço de lá ainda aparece. */
const NOTCH = 4
/** Quanto a escama sobe por unidade que entra no pescoço, nessa mesma escala. */
const RISE = 0.0036
const REACH: Pt[] = [[301, 128], [328, 126], [332, 146], [331, 162], [322, 178], [298, 202], [276, 220], [268, 214], [270, 194], [288, 170], [299, 150]]
/** O que é da garganta, e não da cabeça: as escamas e tudo o que está riscado nelas. */
export const onThroat = (d: string) => parse(d).xy.every(([x, y]) => {
  let inside = false
  for (let i = 0, j = REACH.length - 1; i < REACH.length; j = i++) {
    const [[ax, ay], [bx, by]] = [REACH[i], REACH[j]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
})
const LENGTHS = MIDDLE.slice(1).map(([x, y], i) => Math.hypot(x - MIDDLE[i][0], y - MIDDLE[i][1]))
const WHOLE = LENGTHS.reduce((a, b) => a + b, 0)
/** Altura de um ponto na linha do meio (0 a 1) e quanto ele se afasta dela: positivo é o lado de cá. */
function spotOf([x, y]: Pt): [height: number, aside: number] {
  let [best, height, aside, before] = [Infinity, 0, 0, 0]
  LENGTHS.forEach((long, i) => {
    const [[ax, ay], [bx, by]] = [MIDDLE[i], MIDDLE[i + 1]]
    const [dx, dy] = [(bx - ax) / long, (by - ay) / long]
    const u = clamp((x - ax) * dx + (y - ay) * dy, i ? 0 : -20, i < LENGTHS.length - 1 ? long : long + 20)
    const away = Math.hypot(x - ax - dx * u, y - ay - dy * u)
    if (away < best) [best, height, aside] = [away, (before + u) / WHOLE, away * Math.sign((x - ax) * dy - (y - ay) * dx)]
    before += long
  })
  return [height, aside]
}

/** Quanto DOWN vale nessa altura. */
const STEP = ((FOOT - TOP) * Math.hypot(DOWN[0], DOWN[1])) / WHOLE

/** Por onde passa, no desenho, a beirada da garganta: o que está além dela, no ombro de lá, dá a volta por trás do pescoço. */
const NECKLINE = 292
export const behind = ([x, y]: Pt, side: number) => (x < NECKLINE ? lerp(x, NECKLINE, ramp(y, 132, 146) * ramp(side, 0.04, 0.26)) : x)

/** Frente do pescoço de perfil, da papada ao alto do peito. */
const BUST = sectionAt(246)
const NECK_BONES: Bone[] = ['collar', 'neck1', 'neck2', 'skull', 'jaw']
const JOWL = pinned([lift(296, 128, 72)], NECK_BONES.map(nape))
const BIB = pinned([[BUST.middle, 246, BUST.heart + BUST.deep]], (['spine', 'chest', 'collar'] as Bone[]).map(limb))
/** turned é o quanto ela já está de lado; held, o quanto as escamas repetidas ainda estão guardadas debaixo das originais, e back, a volta até lá. */
type Throat = { at: (u: number, inside?: number) => Pt; turned: number; back: V3; held: number }
export function throatOf(f: Frame): Throat {
  const [a, b] = [JOWL, BIB].map((skin) => project(flex(skin, f).p.slice(0, 3) as unknown as V3))
  const long = b[1] - a[1]
  // A garganta entra logo abaixo da mandíbula e só volta para a frente no peito.
  const [c, d]: Pt[] = [[a[0] + 34, a[1] + 0.32 * long], [b[0] + 2, b[1] - 0.4 * long]]
  return {
    turned: ramp(f.side, 0.12, 0.85),
    back: times(rotate(f.neck1, DOWN), ramp(f.side, 0.62, 0.22)),
    held: ramp(f.side, 0.62, 0.22),
    // inside entra no pescoço, a partir da beirada.
    at: (u, inside = 0) => {
      const v = 1 - u
      const [x, y] = [0, 1].map((k) => v * v * v * a[k] + 3 * v * v * u * c[k] + 3 * v * u * u * d[k] + u * u * u * b[k])
      const [dx, dy] = [0, 1].map((k) => v * v * (c[k] - a[k]) + 2 * v * u * (d[k] - c[k]) + u * u * (b[k] - d[k]))
      const size = Math.hypot(dx, dy)
      return [x + (dy / size) * inside, y - (dx / size) * inside]
    },
  }
}
/** A beirada do pescoço, do queixo ao peito: a altura e quanto cada escama avança sobre a de baixo. */
const STEPS: Pt[] = [[0, 0], ...PLATES.flatMap((_, k): Pt[] => {
  const [from, to] = [k, k + 1].map((i) => lerp(TOP, FOOT, i / PLATES.length))
  return [[from + 0.02, -0.2], [lerp(from, to, 0.6), -1.9], [to, -2.6]]
}), [1, 0]]
/** No desenho, a ponta de lá das escamas fica a esta distância da linha do meio. */
const FAR_TIP = 7
const EDGE = pinned(STEPS.map(([u]) => {
  let left = clamp((u - TOP) / (FOOT - TOP)) * WHOLE
  const k = LENGTHS.findIndex((long, i) => left <= long || i === LENGTHS.length - 1 || ((left -= long), false))
  const [x, y] = mixPt(MIDDLE[k], MIDDLE[k + 1], Math.min(1, left / LENGTHS[k]))
  return lift(x - FAR_TIP, y, headRelief(x, y, 0))
}), NECK_BONES.map(nape))
/** Por onde passa a beirada agora, enquanto as escamas andam do meio da garganta para a frente do pescoço. */
export function edgeOf({ at, turned }: Throat, f: Frame): Pt[] {
  const { p } = flex(EDGE, f)
  return STEPS.map(([u, out], i) => mixPt(project([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]), at(u, out), turned))
}
export const throatFill = (edge: Pt[]) => {
  const [[ax, ay], [bx, by]] = [edge[0], edge[edge.length - 1]]
  return `M${edge.map(p2).join('L')}L${p2([bx + 70, by])}L${p2([ax + 60, ay])}Z`
}
/** A tinta da cabeça não passa da beirada do pescoço: a garganta entra mais do que no desenho. */
export function hemmed(skin: Skin, edge: Pt[], turned: number) {
  const { p, rest } = skin
  const foot = edge[edge.length - 1][1]
  for (let i = 0; i < p.length; i += 3) {
    if (rest[i + 1] < 138 || rest[i] > 340) continue
    const [x, y] = project([p[i], p[i + 1], p[i + 2]])
    p.set(lift(lerp(x, Math.max(x, lineAt(edge, y) + 2), turned * ramp(y, foot + 8, foot - 8)), y, p[i + 2]), i)
  }
  return skin
}
/** O ombro de lá e a tinta do tronco se recolhem até o corpo: line é a frente dele na altura y. */
export function withdrawn(skin: Skin, line: (y: number) => number, gone: number) {
  const { p } = skin
  for (let i = 0; i < p.length; i += 3) {
    const [x, y] = project([p[i], p[i + 1], p[i + 2]])
    p.set(lift(lerp(x, Math.max(x, line(y) + 3), gone), y, p[i + 2]), i)
  }
  return skin
}
type Place = { height: Float64Array; inside: Float64Array }
const places = new WeakMap<Skin, Place>()
function placeOf(skin: Skin, home: (i: number) => Pt, whole: boolean): Place {
  const n = skin.rest.length / 3
  const [height, inside] = [new Float64Array(n), new Float64Array(n)]
  skin.ends.forEach((end, l) => {
    const start = l ? skin.ends[l - 1] : 0
    const middle = [0, 1].map((c) => Array.from({ length: end - start }, (_, i) => home(start + i)[c]).reduce((a, b) => a + b, 0) / (end - start))
    const plate = PLATES[nearest(middle as Pt)]
    const [far, wide] = [whole ? PLATES[REPEATED[0]].far : plate.far, plate.wide]
    for (let i = start; i < end; i++) {
      const [up, aside] = spotOf(home(i))
      const t = aside / far
      // Junto da beirada a pele foge de nós, e tudo se aperta.
      const away = t < 0 ? aside * 0.42 : (wide - NOTCH) * (0.4 * t + 0.6 * (1 - Math.cos((Math.min(t, 1.15) * Math.PI) / 2)))
      inside[i] = Math.max(-1.6, NOTCH + away)
      // O braço do V sobe para a nuca.
      height[i] = lerp(TOP, FOOT, up) - RISE * Math.max(0, away)
    }
  })
  return { height, inside }
}
/** Leva a pele da garganta, já na pose, para a frente do pescoço, o quanto ele já se virou; whole são as escamas repetidas. */
export function swung(skin: Skin, { at, turned, back, held }: Throat, whole = false) {
  if (!places.has(skin)) places.set(skin, placeOf(skin, (i) => project([skin.rest[i * 3], skin.rest[i * 3 + 1], skin.rest[i * 3 + 2]]), whole))
  const { height, inside } = places.get(skin)!
  const { p } = skin
  if (turned) height.forEach((u, i) => {
    const spot: V3 = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]
    const from = project(whole ? minus(spot, back) : spot)
    p.set(lift(...mixPt(from, at(whole ? u - held * STEP : u, inside[i]), turned), spot[2]), i * 3)
  })
  return skin
}
