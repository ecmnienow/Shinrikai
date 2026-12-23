import { angleOf, num, pt, samples, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import type { Mark } from '../ink'

/*
 * Osso esculpido: a luz vem do alto, à esquerda, e cada face pega o tom do lado para onde olha. Osso longo é roliço, com as
 * pontas largas da junta e a haste fina; osso chato é chanfrado na borda. Nada de tubo reto nem de chapa.
 */
const LIGHT = -118
const TONES: [number, Mark[0]][] = [[0.74, 'bone'], [0.5, 'face'], [0.26, 'panel'], [0.04, 'mid'], [-Infinity, 'slab']]
const toneOf = (glow: number) => TONES.find(([min]) => glow > min)![1]
const facing = (deg: number) => Math.cos(((deg - LIGHT) * Math.PI) / 180)

// ——— Curvas ———
/** Quina mais fechada que isto, em graus, fica viva. */
const CORNER = 118
const sharp = (a: Pt, p: Pt, b: Pt) => 180 - Math.abs(((angleOf(p, a) - angleOf(p, b) + 720) % 360) - 180) < CORNER
/** Pontos da curva que passa pelos dados. crisp: a quina fechada continua quina, como no contorno de um osso chato. */
export const smooth = (ps: Pt[], closed: boolean, steps = 4, crisp = closed): Pt[] => {
  const n = ps.length
  const at = (i: number) => (closed ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))])
  const cut = (i: number) => crisp && (closed || (i > 0 && i < n - 1)) && sharp(at(i - 1), at(i), at(i + 1))
  const runs = ps.slice(0, closed ? n : n - 1).flatMap((p, i) => {
    const [a, b, c, d] = [cut(i) ? p : at(i - 1), p, at(i + 1), cut(i + 1) ? at(i + 1) : at(i + 2)]
    return samples(steps).slice(0, -1).map((t): Pt => {
      const w = [(-t + 2 * t * t - t ** 3) / 2, (2 - 5 * t * t + 3 * t ** 3) / 2, (t + 4 * t * t - 3 * t ** 3) / 2, (-t * t + t ** 3) / 2]
      return [0, 1].map((k) => a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3]) as Pt
    })
  })
  return closed ? runs : [...runs, ps[n - 1]]
}
const poly = (ps: Pt[]) => `M${ps.map(pt).join('L')}Z`
const thread = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
/** Linha solta, amaciada. */
export const stroke = (...lines: Pt[][]) => lines.map((ps) => thread(smooth(ps, false))).join('')
/** Contorno fechado, amaciado. */
const shape = (ps: Pt[], steps = 4) => poly(smooth(ps, true, steps))

const signed = (ps: Pt[]) => ps.reduce((sum, [x, y], i) => sum + x * ps[(i + 1) % ps.length][1] - y * ps[(i + 1) % ps.length][0], 0) / 2
const around = (ps: Pt[]) => ps.reduce((sum, p, i) => sum + Math.hypot(ps[(i + 1) % ps.length][0] - p[0], ps[(i + 1) % ps.length][1] - p[1]), 0)

/** Osso chato: o contorno com a borda chanfrada, um tom por face, e o miolo. deep: quanto o chanfro entra, em meias espessuras. */
export const flat = (outline: Pt[], { deep = 0.72, core = 'panel' }: { deep?: number; core?: Mark[0] } = {}): Mark[] => {
  const ps = smooth(outline, true)
  const n = ps.length
  const turn = Math.sign(signed(ps))
  const depth = (deep * Math.abs(signed(ps))) / around(ps)
  const inner = ps.map((p, i) => go(p, angleOf(ps[(i + n - 1) % n], ps[(i + 1) % n]) + 90 * turn, depth))
  const tones = ps.map((p, i) => toneOf(0.34 + 0.62 * facing(angleOf(p, ps[(i + 1) % n]) - 90 * turn)))
  // Faces seguidas do mesmo tom viram uma só.
  const start = tones.findIndex((t, i) => t !== tones[(i + n - 1) % n])
  const faces: [Mark[0], number, number][] = []
  tones.forEach((_, k) => {
    const i = (Math.max(0, start) + k) % n
    const last = faces[faces.length - 1]
    if (last?.[0] === tones[i]) last[2]++
    else faces.push([tones[i], i, 1])
  })
  const run = (list: Pt[], i: number, count: number) => samples(count).map((_, k) => list[(i + k) % n])
  return [
    ['bound', poly(ps)], [core, poly(ps)],
    ...faces.map(([tone, i, count]): Mark => [tone, poly([...run(ps, i, count), ...run(inner, i, count).reverse()])]),
    ['edge', faces.filter(([tone]) => tone === 'bone' || tone === 'face').map(([, i, count]) => thread(run(inner, i, count))).join('')],
    ['rim', faces.filter(([tone]) => tone === 'bone').map(([, i, count]) => thread(run(ps, i, count).map((p, k) => lerp(p, inner[(i + k) % n], 0.16)))).join('') || 'M0 0'],
  ]
}

/** Meia largura para cada lado da linha (esquerda e direita de quem a percorre), em intervalos iguais. */
export type Girth = [number, number][]
/** Osso longo por uma linha: roliço, com cinco faces ao comprido. round: as pontas abauladas, 'twin' em dois côndilos. */
export const long = (line: Pt[], girth: Girth, { ends = ['ball', 'twin'], grain = true }: { ends?: [End, End]; grain?: boolean } = {}): Mark[] => {
  const axis = smooth(line, false, Math.max(2, Math.round(14 / (line.length - 1))))
  const n = axis.length - 1
  const half = (k: 0 | 1, i: number) => {
    const x = (i / n) * (girth.length - 1)
    const j = Math.min(girth.length - 2, Math.floor(x))
    const t = x - j
    return girth[j][k] + (girth[j + 1][k] - girth[j][k]) * t * t * (3 - 2 * t)
  }
  const course = (i: number) => angleOf(axis[Math.max(0, i - 1)], axis[Math.min(n, i + 1)])
  const on = (i: number, s: number, ahead = 0) => go(axis[i], course(i), ahead, s * half(s < 0 ? 0 : 1, i))
  const side = (s: number) => axis.map((_, i) => on(i, s))
  const cap = (i: number, dir: 1 | -1, end: End) => END[end].map(([s, r]) => on(i, s, dir * r * (half(0, i) + half(1, i)) * 0.5))
  const outline = [...side(-1), ...cap(n, 1, ends[1]), ...side(1).reverse(), ...cap(0, -1, ends[0]).reverse()]
  // O tom sai do lado: a face que olha para a luz clareia, a de baixo escurece.
  const lit = facing(course(Math.floor(n / 2)) + 90)
  const strips = [[-1, -0.6], [-0.6, -0.16], [-0.16, 0.3], [0.3, 0.68], [0.68, 1]]
  const mid = [...strips].map(([a, b]) => (a + b) / 2)
  const seamAt = (i: number, bow: number) => [-0.94, -0.4, 0.4, 0.94].map((s) => on(i, s, bow * (1 - s * s) * half(1, i)))
  return [
    ['bound', shape(outline, 1)], ['panel', shape(outline, 1)],
    ...strips.map(([a, b], k): Mark => [toneOf(0.4 + 0.66 * mid[k] * lit), poly([...side(a), ...side(b).reverse()])]),
    ['rim', thread(side(lit > 0 ? 0.8 : -0.8).slice(1, -1))],
    ...(grain ? [['seam', stroke(seamAt(Math.max(1, Math.round(n * 0.12)), 0.5), seamAt(Math.min(n - 1, Math.round(n * 0.88)), -0.5))], ['hair', stroke(side(0.1).slice(Math.round(n * 0.26), Math.round(n * 0.6)), side(-0.36).slice(Math.round(n * 0.4), Math.round(n * 0.76)))]] as Mark[] : []),
  ]
}
type End = 'ball' | 'twin' | 'flat' | 'tip'
/** Pontas: afastamento lateral e o quanto avança, em meias larguras. */
const END: Record<End, number[][]> = { ball: [[-0.72, 0.5], [0, 0.78], [0.72, 0.5]], twin: [[-0.76, 0.52], [-0.4, 0.66], [0, 0.26], [0.4, 0.66], [0.76, 0.52]], flat: [[0, 0.12]], tip: [[0, 0.4]] }

/** Chifre, garra ou presa: a raiz grossa que afina em curva até a ponta, com os anéis de crescimento perto da raiz. */
export const tusk = (line: Pt[], w: number, { rings = 5, groove = false, taper = 0.8 }: { rings?: number; groove?: boolean; taper?: number } = {}): Mark[] => {
  const axis = smooth(line, false, 5)
  const n = axis.length - 1
  const course = (i: number) => angleOf(axis[Math.max(0, i - 1)], axis[Math.min(n, i + 1)])
  const on = (i: number, s: number, ahead = 0) => go(axis[i], course(i), ahead, s * w * (1 - i / n) ** taper)
  const side = (s: number) => axis.map((_, i) => on(i, s))
  const lit = facing(course(Math.floor(n / 2)) + 90) > 0 ? 1 : -1
  const ring = (u: number) => {
    const i = Math.round(u * n)
    return thread([-1, -0.5, 0, 0.5, 1].map((s) => on(i, s, 0.45 * w * (1 - s * s))))
  }
  return [
    ['bound', poly([...side(-1), ...side(1).reverse()])], ['mid', poly([...side(-1), ...side(1).reverse()])],
    ['panel', poly([...side(lit), ...side(lit * -0.35).reverse()])], ['bone', poly([...side(lit), ...side(lit * 0.42).reverse()])], ['slab', poly([...side(-lit), ...side(-lit * 0.68).reverse()])],
    ['rim', thread(side(lit * 0.86).slice(0, -1))], ['hair', thread(side(lit * -0.1).slice(1, -2))],
    ...(rings ? [['seam', samples(rings).slice(0, -1).map((u) => ring(0.05 + 0.42 * u ** 1.25)).join('')] as Mark] : []),
    ...(groove ? [['navy', poly([...side(0.24).slice(2, Math.round(n * 0.6)), ...side(-0.24).slice(2, Math.round(n * 0.6)).reverse()])], ['glow', thread(axis.slice(3, Math.round(n * 0.55)))]] as Mark[] : []),
  ]
}
/** Dente: a raiz (x, y), o comprimento e a grossura. */
export type Tooth = [number, number, number, number]
/** Fileira de dentes no sentido deg, curvados em curl graus da raiz à ponta. */
export const fangs = (list: Tooth[], deg: number, curl: number) => list.flatMap(([x, y, len, w]) => tusk([go([x, y], deg, -1.4), go([x, y], deg + curl * 0.3, len * 0.55), go([x, y], deg + curl, len)], w, { rings: 0, taper: 0.7 }))
/** Alvéolo: a bossa de osso de onde o chifre nasce, no sentido deg, com o lábio que abraça a raiz. */
export const socket = (c: Pt, deg: number, w: number): Mark[] => flat(([[1, -1.1], [1.4, 0], [1, 1.1], [-0.3, 1.22], [-1.6, 0.8], [-2.4, 0], [-1.6, -0.8], [-0.3, -1.22]] as Pt[]).map(([u, v]) => go(c, deg, u * w, v * w)), { deep: 0.8 })

/** Vão escuro do osso, com a borda de baixo acesa: órbita, fenestra ou forame. */
export const hollow = (ps: Pt[]): Mark[] => {
  const rim = smooth(ps, true, 5, false)
  return [['slab', poly(rim)], ['deep', poly(rim.map((p, i) => go(p, angleOf(p, rim[(i + Math.floor(rim.length / 2)) % rim.length]), 0.7)))], ['edge', thread(rim.slice(Math.floor(rim.length / 2)))]]
}
/** Cristal da medula, encravado. */
export const gem = (ps: Pt[]): Mark[] => {
  const c: Pt = [ps.reduce((sum, p) => sum + p[0], 0) / ps.length, ps.reduce((sum, p) => sum + p[1], 0) / ps.length]
  return [['navy', poly(ps)], ['azure', poly(ps.map((p) => lerp(c, p, 0.7)))], ['ice', poly(ps.slice(0, Math.ceil(ps.length / 2)).map((p) => lerp(c, p, 0.5)))]]
}
/** Eixo da junta, no meio dos côndilos: pequeno, para a forma do osso mandar. */
export const pin = (c: Pt, r: number): Mark[] => [
  ['deep', oval(c, r * 1.2)], ['mid', oval(c, r)], ['deep', oval(c, r * 0.7)], ['wire', oval(c, r * 0.58)], ['azure', oval(c, r * 0.38)],
  ['rim', `M${pt(go(c, 200, r * 0.86))}A${num(r * 0.86)} ${num(r * 0.86)} 0 0 1 ${pt(go(c, 290, r * 0.86))}`],
]
/** Peça vista na sombra, do lado de lá: cada tom desce um. */
const FAR: Partial<Record<Mark[0], Mark[0]>> = { bone: 'panel', face: 'mid', panel: 'mid', mid: 'slab', slab: 'gun', rim: 'edge', edge: 'dim', ice: 'azure', azure: 'cobalt' }
export const shaded = (marks: Mark[]) => marks.map(([pen, d]): Mark => [FAR[pen] ?? pen, d])
