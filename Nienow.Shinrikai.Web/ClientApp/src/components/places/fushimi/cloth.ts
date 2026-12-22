import { add, noise, polar, pt, type Pt } from '../../battle/art'

/** Traço da roupa e do corpo das pessoas do pátio, em unidades de 100 por 1,65 m, com os pés em (0, 0). */
export const HAIR = { base: '#231A1E', deep: '#0F0A0D', sheen: '#6A5660' }
export const SKIN = { base: '#EFC8A8', lit: '#FBE2CA', shade: '#C28E72' }
export const INK = '#1E1A28'

/** Prega: nasce fina em a, engorda w no meio e some em c, passando por b. */
export const pleat = (a: Pt, b: Pt, c: Pt, w: number) => {
  const [dx, dy] = [c[0] - a[0], c[1] - a[1]]
  const l = Math.hypot(dx, dy)
  return `M${pt(a)}Q${pt(b)} ${pt(c)}Q${pt([b[0] - (dy / l) * w * 2, b[1] + (dx / l) * w * 2])} ${pt(a)}Z`
}
export const pleats = (list: [Pt, Pt, Pt, number][]) => list.map((p) => pleat(...p)).join('')

/** Motivos da estampa, por estação: cerejeira, ipomeia, bordo e camélia. */
const sakura = (c: Pt, r: number, rot: number) => [0, 1, 2, 3, 4].map((k) => {
  const a = rot + k * 72
  return `M${pt(c)}Q${pt(add(c, polar(r * 1.1, a - 38)))} ${pt(add(c, polar(r, a - 9)))}L${pt(add(c, polar(r * 0.78, a)))}L${pt(add(c, polar(r, a + 9)))}Q${pt(add(c, polar(r * 1.1, a + 38)))} ${pt(c)}Z`
}).join('')
const asagao = (c: Pt, r: number, rot: number) => `M${pt(add(c, polar(r, rot)))}${[1, 2, 3, 4, 5].map((k) => `Q${pt(add(c, polar(r * 1.24, rot + k * 72 - 36)))} ${pt(add(c, polar(r, rot + k * 72)))}`).join('')}Z`
const momiji = (c: Pt, r: number, rot: number) =>
  `M${[-105, -62, 0, 62, 105].map((a, k) => `${pt(add(c, polar(r * [0.8, 1.05, 1.25, 1.05, 0.8][k], rot + a)))}L${pt(add(c, polar(r * 0.34, rot + a + 24)))}`).join('L')}Z`
const tsubaki = (c: Pt, r: number, rot: number) => [0, 1, 2, 3, 4].map((k) => {
  const p = add(c, polar(r * 0.5, rot + k * 72))
  return `M${pt(add(p, [-r * 0.52, 0]))}a${(r * 0.52).toFixed(2)} ${(r * 0.52).toFixed(2)} 0 1 0 ${(r * 1.04).toFixed(2)} 0a${(r * 0.52).toFixed(2)} ${(r * 0.52).toFixed(2)} 0 1 0 ${(-r * 1.04).toFixed(2)} 0Z`
}).join('')
export const MOTIFS = [sakura, asagao, momiji, tsubaki]

// Ramo que sobe em diagonal da barra para o quadril: as flores crescem e se juntam embaixo, como no hōmongi.
const BOUGH: [Pt, number][] = [
  [[-6.4, -5.4], 2.7], [[-1.6, -7.6], 2.4], [[3.4, -5.8], 2.6], [[7.8, -8.6], 2.3], [[-7.6, -12.4], 2.2], [[0.6, -13.6], 2.5], [[5.4, -14.4], 2], [[8.6, -17.4], 1.8],
  [[-3.6, -18.6], 1.8], [[3, -21.4], 2.1], [[7.4, -25.6], 1.8], [[0.2, -28.4], 1.5], [[5.2, -32.4], 1.7], [[8.8, -36.4], 1.4], [[-8.2, -25], 1.3], [[3.4, -40.6], 1.3], [[7, -46], 1.2],
]
const SLEEVE: [Pt, number][] = [[[-18.4, -42], 2.3], [[-14.8, -43.6], 1.9], [[-17, -49], 1.7], [[-13.4, -54.6], 1.5], [[-16.4, -60], 1.3], [[-10.8, -66], 1.2], [[-6, -77], 1.1]]
const bunch = (s: number, list: [Pt, number][], part: number) => list.filter((_, k) => (k % 3 === 0) === (part === 1)).map(([c, r], k) => MOTIFS[s](c, r, noise(k + part * 7 + c[0]) * 360)).join('')
export const PRINT = [0, 1, 2, 3].map((s) => ({
  skirt: [bunch(s, BOUGH, 0), bunch(s, BOUGH, 1)],
  sleeve: [bunch(s, SLEEVE, 0), bunch(s, SLEEVE, 1)],
  sprig: 'M-9 -2.6C-4 -8 -2 -13 -4 -19M-1.6 -7.4C2 -12 1 -18 3.4 -22C5.4 -27 3.6 -33 6 -39M3 -21C6 -22 7.6 -25 8.6 -30',
}))
