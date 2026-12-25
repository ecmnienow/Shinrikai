import { clamp, dot, lerp, unit, type V3 } from '../body/kin'
import type { Tone } from './detail/pen'

/*
 * Cor e luz: cada escama tem o tom da altura dela no corpo e clareia ou escurece conforme o lado para que está virada
 * agora. A luz fria vem do alto, à esquerda; a da lava, de baixo.
 */
type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const mix = (a: Rgb, b: Rgb, u: number): Rgb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
/** Degraus de 2 em 2: menos que isso não se vê, e o DOM não é tocado à toa. */
const css = (c: Rgb) => `rgb(${c.map((v) => clamp(Math.round(v / 2) * 2, 0, 255)).join()})`
const ramp = (stops: [number, string][]) => {
  const list = stops.map(([at, hex]) => ({ at, c: rgb(hex) }))
  return (x: number): Rgb => {
    const i = clamp(list.findIndex((s) => s.at > x) - 1, 0, list.length - 2)
    if (x >= list[list.length - 1].at) return list[list.length - 1].c
    return mix(list[i].c, list[i + 1].c, clamp((x - list[i].at) / (list[i + 1].at - list[i].at)))
  }
}
/** Tom de cada camada por altura (y): os degradês do desenho original. */
export const HUES = {
  scale: ramp([[60, '#6c6f78'], [312, '#45484f'], [620, '#26282d']]),
  plate: ramp([[110, '#8a8d95'], [255, '#5c6069'], [400, '#363940']]),
  blade: ramp([[190, '#9a9da8'], [230, '#4e515c'], [270, '#1c1d22']]),
  throat: ramp([[110, '#34373f'], [178, '#26292f'], [196, '#3b3e46'], [216, '#5b5f68']]),
}
export type Hue = keyof typeof HUES

const SKY: V3 = unit([-0.42, -0.6, 0.68])
const PIT: V3 = unit([0.06, 0.86, 0.5])
export type Shade = { day: number; warm: number }
/** Luz que uma escama virada para side recebe do alto (day) e da lava (warm). */
export function shade(side: V3): Shade {
  // Um pouco de frente para todas: sem isso, uma escama sozinha virada para baixo vira remendo marrom.
  const n = unit([side[0], side[1], side[2] + 0.75])
  return { day: 0.5 + 0.78 * Math.max(0, dot(n, SKY)) ** 1.3, warm: Math.max(0, dot(n, PIT)) ** 2 }
}
/** Força da lava na pose do desenho. */
const CALM = 0.5
/**
 * Cor de uma escama virada para side; ember (0 a 1) é a força da lava, e ash, o quanto o corpo já apagou. still é a luz dela
 * na pose do desenho, em que a cor tem de ser a dele: só a diferença clareia ou escurece.
 */
export function lit(base: Rgb, side: V3, ember: number, ash: number, still: Shade = { day: 1, warm: 0 }) {
  const { day, warm } = shade(side)
  const k = (day / still.day) * (1 - 0.42 * ash)
  const red = warm * ember - still.warm * CALM * (1 - ash)
  return css([base[0] * k + 74 * red, base[1] * k + 24 * red, base[2] * k + 6 * red])
}
/** Quanto a membrana escurece quando a asa vira de quina para a luz. */
export const dusk = (n: V3) => 0.5 * (1 - Math.min(1, 0.25 + Math.abs(n[2]) * 0.9))

const LAVA = ramp([[0, '#1d0f0d'], [0.3, '#5e1808'], [0.62, '#c63a06'], [0.9, '#fd5905'], [1.25, '#ff9d3c'], [1.6, '#ffe2a0']])
/** Cor da lava na temperatura heat: apagada em 0, acesa em 0,9 e branca de tão quente acima disso. */
export const molten = (heat: number) => css(LAVA(heat))
/** Temperatura da lava em cada faixa de dano. */
export const HEAT = [0.92, 0.8, 0.62, 0.42, 0.06]

/** Cor e força das tintas de detalhe que não são lava. */
const TONES: Record<Exclude<Tone, 'hot' | 'crack'>, { color: string; opacity: number }> = {
  edge: { color: '#b9bfca', opacity: 0.42 },
  soft: { color: '#8a909c', opacity: 0.22 },
  groove: { color: '#050609', opacity: 0.6 },
  bone: { color: '#d3d6dc', opacity: 0.85 },
  flesh: { color: '#6b2016', opacity: 0.9 },
}
/** Tinta de um detalhe com a lava na temperatura heat; ash (0 a 1) é o quanto o corpo já apagou. */
export function toned(tone: Tone, heat: number, ash: number) {
  if (tone === 'hot') return { color: molten(heat * 1.6), opacity: 1 }
  if (tone === 'crack') return { color: molten(heat * 0.82), opacity: 0.95 }
  const { color, opacity } = TONES[tone]
  return { color, opacity: opacity * (1 - 0.45 * ash) }
}
