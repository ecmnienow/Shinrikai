import { add, angleOf, dist, num, polar, pt, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'

/** Desenho de uma parte da armadura: onde vai (slot), o degrau em que cai, o centro dela e as marcas, já no lugar. */
export type Plating = { slot: string; from: number; c: Pt; w?: number; axis?: number; marks: Mark[]; surge?: Surge; link?: number }
/** Escama no caminho do pulso de luz: a vez dela, da garganta (0) à ponta da cauda, o cristal que acende e o raio do clarão. */
export type Surge = { turn: number; gem: Pt[]; r: number }
/** Voltas do pulso: pescoço, peito, ventre e cauda, uma escama por vez. */
export const TURNS = { neck: 0, chest: 6, belly: 7, tail: 13 }

/** Os chifres de lá são desenhados um pouco atrás e mais altos que os de cá. */
export const FARTHER: Pt = [10, -11]

/** Lâmina em arco (ombreira, joelheira): o setor entre os raios r0 e r1, de a0 a a1 graus, em volta de c. */
export const arcPlate = (c: Pt, r0: number, r1: number, a0: number, a1: number, tone: 'panel' | 'mid' | 'gun' = 'panel'): Mark[] => {
  const ring = (p: number, q: number, g: number) => {
    const [a, b, d, e] = [add(c, polar(q, a0 + g)), add(c, polar(q, a1 - g)), add(c, polar(p, a1 - g)), add(c, polar(p, a0 + g))]
    return `M${pt(a)}A${num(q)} ${num(q)} 0 0 1 ${pt(b)}L${pt(d)}A${num(p)} ${num(p)} 0 0 0 ${pt(e)}Z`
  }
  const arc = (r: number, g: number) => `M${pt(add(c, polar(r, a0 + g)))}A${num(r)} ${num(r)} 0 0 1 ${pt(add(c, polar(r, a1 - g)))}`
  const cuts = [0.25, 0.5, 0.75].map((u) => a0 + (a1 - a0) * u)
  return [
    ['ink', ring(r0 - 0.9, r1 + 0.9, -2)], [tone === 'panel' ? 'face' : 'mid', ring(r0, r1, 0)], [tone, ring(r0 + 1.2, r1 - 1.3, 2.5)],
    ['rim', arc(r1 - 0.4, 1)], ['edge', arc(r0 + 0.4, 1)],
    ['seam', cuts.map((a) => `M${pt(add(c, polar(r0 + 0.4, a)))}L${pt(add(c, polar(r1 - 0.4, a)))}`).join('')],
    ['bolt', [a0 + 6, a1 - 6].map((a) => `${pt(add(c, polar((r0 + r1) / 2, a)))} .75`).join(' ')],
  ]
}

const BLUED: Partial<Record<Mark[0], Mark[0]>> = { face: 'dusk', panel: 'night', mid: 'abyss' }
/** Aço azul-escuro do dorso, junto dos espinhos: as chapas passam para os tons da cabeça, e o claro fica nos fios de luz. */
export const blued = (marks: Mark[]) => marks.map(([pen, d]): Mark => [BLUED[pen] ?? pen, d])

export const line = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
export const path = (ps: Pt[]) => `${line(ps)}Z`
/** Contorno fechado com as quinas arredondadas em r. */
export const soft = (ps: Pt[], r = 2.4) => `${ps.map((p, i) => {
  const [a, b] = [ps[(i || ps.length) - 1], ps[(i + 1) % ps.length]].map((q) => lerp(p, q, Math.min(0.5, r / dist(p, q))))
  return `${i ? 'L' : 'M'}${pt(a)}Q${pt(p)} ${pt(b)}`
}).join('')}Z`
export const back = <T,>(list: T[]) => list.slice().reverse()
export const swell = (u: number) => Math.sin(Math.PI * u)

/**
 * Lâmina entre duas bordas (de cima para baixo, com o mesmo número de pontos): a tinta, o corpo escuro, a aba da frente
 * mais clara até o vinco, o chanfro que pega luz e a sombra onde a vizinha encobre. light: na chapa clara de fora.
 */
export const blade = (lead: Pt[], trail: Pt[], crease = 0.42, light = false): Mark[] => {
  const [body, lip, bevel] = light ? ['panel', 'face', 'bone'] as const : ['gun', 'mid', 'panel'] as const
  const strip = (a: number, b: number) => path([...lead.map((p, i) => lerp(p, trail[i], a)), ...back(lead.map((p, i) => lerp(p, trail[i], b)))])
  const ridge = lead.map((p, i) => lerp(p, trail[i], crease))
  const out = (ps: Pt[], from: Pt[]) => ps.map((p, i) => go(p, angleOf(from[i], p), 1.7))
  const [first, last] = [lerp(lead[0], trail[0], 0.5), lerp(lead[lead.length - 1], trail[trail.length - 1], 0.5)]
  const ends = [go(first, angleOf(ridge[1], first), 1.7), go(last, angleOf(ridge[ridge.length - 2], last), 1.7)]
  return [
    ['ink', path([ends[0], ...out(lead, trail), ends[1], ...back(out(trail, lead))])],
    [body, strip(0, 1)], [lip, strip(0, crease)], ['shade', strip(0.76, 1)], [bevel, strip(0, 0.13)],
    ['rim', line(lead.slice(1, -1))], ['edge', line(ridge.slice(1, -1))],
  ]
}
