import { angleOf, dist, pt, samples, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { blade, line, path, swell, type Plating } from '../armor/kit'
import { muscle, type Along } from '../armor/limbs'
import type { On } from '../armor/vertebra'

/*
 * Esqueleto do Sangōki, na linguagem do crânio (armor/skull): osso facetado de aço lilás, com a medula azul acesa numa
 * fenda. Cada osso sai das medidas da peça que o cobre, para o corpo sem armadura ter a mesma silhueta, e é
 * fino, para os sistemas internos (systems) aparecerem entre eles.
 */

/** opens é o degrau em que o que o cobre começa a abrir; antes dele, nem é desenhado. */
export type Bone = Plating & { opens?: number; far?: boolean }

/** Medula: a fenda azul-marinho com o fio aceso, de u0 a u1 do osso. */
export const marrow = (f: Along, u0: number, u1: number, w: number): Mark[] => {
  const d = line([f(u0 + 0.05, 0), f(u1 - 0.05, 0)])
  return [['navy', path([f(u0, 0), f(u0 + 0.06, w), f(u1 - 0.06, w), f(u1, 0), f(u1 - 0.06, -w), f(u0 + 0.06, -w)])], ['aura', d], ['neon', d]]
}
export const along = (a: Pt, b: Pt): Along => (u, s) => go(lerp(a, b, u), angleOf(a, b), 0, s)
/** Osso longo de a até b, com a meia largura half ao longo dele: as cabeças largas, a haste fina e a medula no meio. */
export const long = (a: Pt, b: Pt, half: number[], slit = 0.24): Mark[] => {
  const f = along(a, b)
  const [h0, h1] = [half[0], half[half.length - 1]]
  const neck = Math.min(0.2, 5 / dist(a, b))
  const bolt = Math.min(0.8, Math.min(h0, h1) * 0.24).toFixed(2)
  return [
    ...muscle(f, 0, 1, half, half.map((h) => -h), 0.46), ...marrow(f, slit, 1 - slit, Math.min(...half) * 0.36),
    ['seam', `${line([f(neck, h0 * 0.8), f(neck * 1.3, 0), f(neck, -h0 * 0.8)])}${line([f(1 - neck, h1 * 0.8), f(1 - neck * 1.3, 0), f(1 - neck, -h1 * 0.8)])}`],
    ['bolt', `${pt(f(neck * 0.6, 0))} ${bolt} ${pt(f(1 - neck * 0.6, 0))} ${bolt}`],
  ]
}

/** Corpo da vértebra entre as alturas v0 e v1, com a cintura fina, os dois pratos das pontas e a medula de um ao outro. */
export const centrum = (on: On, v0: number, v1: number, waist: number): Mark[] => {
  const edge = (v: number, pinch: number) => samples(6).map((u) => on(0.05 + 0.9 * u, v + pinch * swell(u)))
  const plate = (u: number): Mark[] => {
    const ps = [on(u - 0.07, v0 - waist * 0.4), on(u + 0.07, v0 - waist * 0.4), on(u + 0.07, v1 + waist * 0.4), on(u - 0.07, v1 + waist * 0.4)]
    return [['ink', path(ps)], ['mid', path(ps.map((p) => lerp(on(u, (v0 + v1) / 2), p, 0.86)))], ['edge', line([ps[1], ps[2]])]]
  }
  const mid = (v0 + v1) / 2
  return [...plate(0.02), ...plate(0.95), ...blade(edge(v0, waist), edge(v1, -waist), 0.42, true), ...marrow((u, s) => on(u, mid + s), 0.2, 0.84, (v1 - v0) * 0.13), ['bolt', `${pt(on(0.14, mid))} .7`]]
}
/** Fenda da medula de um centrum, que o pulso de luz acende. */
export const cord = (on: On, v0: number, v1: number): Pt[] => {
  const [mid, w] = [(v0 + v1) / 2, (v1 - v0) * 0.13]
  return [on(0.2, mid), on(0.26, mid - w), on(0.78, mid - w), on(0.84, mid), on(0.78, mid + w), on(0.26, mid + w)]
}
