import { add, angleOf, polar, pt, samples, type Pt } from '../../../../battle/art'
import { centroid, go } from '../../../parts/Mech'
import { lerp } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { blade, FARTHER, line, path } from './kit'

/*
 * Crânio de aço, no sistema da cabeça (antes do encaixe no pescoço): chapas facetadas que se encontram em arestas de
 * tinta, órbita funda, e fenestra com o conduíte do plasma, que só aparecem sem o elmo. As presas são as mesmas com e
 * sem armadura, e os chifres seguem os do elmo.
 */
export type Bone = { from: number; c: Pt; w: number; axis?: number; marks: Mark[] }

const grown = (ps: Pt[], by: number) => ps.map((p) => go(p, angleOf(centroid(ps), p), by))
type Tone = 'bone' | 'face' | 'panel' | 'mid' | 'dark' | 'deep'
/** Faceta: recua das vizinhas, para a tinta do fundo virar a aresta, e pega luz nas bordas de cima. */
const facet = (tone: Tone, ps: Pt[]): Mark[] => {
  const inner = grown(ps, -1.1)
  const [, cy] = centroid(inner)
  const top = inner.map((p, i): [Pt, Pt] => [p, inner[(i + 1) % inner.length]]).filter(([a, b]) => lerp(a, b, 0.5)[1] < cy - 2)
  return [[tone, path(inner)], ...(tone === 'dark' || tone === 'deep' ? [] : [['edge', top.map(([a, b]) => `M${pt(a)}L${pt(b)}`).join('')] as Mark])]
}
const inked = (ps: Pt[]): Mark => ['ink', path(grown(ps, 1.6))]

/** Facetas vizinhas: a tinta de todas primeiro, para fechar o contorno também nas reentrâncias. */
const facets = (list: [Tone, Pt[]][]): Mark[] => [...list.flatMap(([, ps]): Mark[] => [inked(ps), ['seam', path(ps)]]), ...list.flatMap(([tone, ps]) => facet(tone, ps))]

/**
 * Crânio e mandíbula seguem o elmo, que dita o formato: o bico, a linha do lábio subindo para trás, a órbita sob o olho dele,
 * o queixo e o ramo da mandíbula caem nos mesmos pontos, um pouco para dentro da chapa.
 */
export const CRANIUM: Bone = {
  from: 20, c: [222, 90], w: 22, marks: [
    ['ink', path([[209, 87], [214, 76], [232, 65], [257, 65], [283, 74], [299, 90], [299, 106], [285, 114], [262, 108], [222, 98]])],
    ...facets([
      ['face', [[132, 104], [134, 92], [142, 84], [150, 92], [148, 108], [140, 112], [134, 110]]],
      ['bone', [[142, 84], [154, 82], [164, 86], [167, 91.4], [150, 92]]],
      ['bone', [[164, 86], [198, 79], [200, 87], [176, 91], [167, 91.4]]],
      ['panel', [[150, 92], [176, 91], [182, 97], [180, 104], [148, 108]]],
      ['face', [[176, 91], [200, 87], [209, 87], [216, 96], [212, 102], [180, 104], [182, 97]]],
      ['mid', [[198, 79], [211, 70.5], [214, 78], [209, 87], [200, 87]]],
      ['bone', [[211, 70.5], [232, 62], [257, 61.5], [261, 70], [240, 69.5], [214, 78]]],
      ['deep', [[209, 87], [214, 78], [238, 70.5], [257, 74], [256, 83], [244, 89], [222, 91]]],
      ['panel', [[209, 87], [222, 91], [244, 89], [250, 97], [256, 104.5], [222, 101.5], [212, 102], [216, 96]]],
      ['face', [[257, 74], [261, 70], [274, 78], [273, 92], [260, 96], [250, 97], [244, 89], [256, 83]]],
      ['bone', [[257, 61.5], [282, 70.5], [297, 87], [291, 93], [287, 81], [274, 78], [261, 70]]],
      ['deep', [[274, 78], [287, 81], [291, 93], [284, 98], [273, 92]]],
      ['panel', [[250, 97], [260, 96], [273, 92], [284, 98], [291, 93], [300, 104], [293, 117], [276, 120], [262, 112], [256, 104.5]]],
    ]),
    ['deep', 'M141.6 93.4L154 87.6L160.4 90.2L151 97.4L143.4 98.6Z'], ['wire', 'M146 95.8L154.6 91.2'],
    ['navy', 'M275.6 88L286.6 84L288.4 89.4L278 93.6Z'], ['neon', 'M277 90L287.2 86'], ['aura', 'M277 90L287.2 86'],
    // Emendas, rebites e o uso
    ['seam', 'M178 83.6L180 90M196 88.6L195 102.6M230 91.6L228 101.6M243 63L244 69M272 94L268 115.4'],
    ['hair', 'M137 96L141 106M154 101L176 99.6M200 96L211 96.8M218 98.6L240 100.4M262 104L274 101M265 67L281 75M218 71L234 65.6'],
    ['scar', 'M168 86L176 84.4M186 99.6L191 98.4M234 95.6L240 96M280 109L288 106.4M249 64.6L254 64.8'],
    ['deep', 'M221.6 93.8L227 94.4L226.4 96.8L221.4 96Z'], ['neon', 'M266 109.4L275 110.8'],
    ['bolt', '137.4 107 .9 170.6 97 .9 205.4 81.6 .9 246.6 97.4 .9 265 84 1 291.6 102 1.1 281 114.6 .9'],
  ],
}

export const MANDIBLE: Bone = {
  from: 20, c: [222, 122], w: 10, marks: [
    ...facets([
      ['face', [[148, 122], [166, 121], [169, 132], [162, 142], [154, 137]]],
      ['panel', [[166, 121], [190, 117.5], [193, 130], [169, 132]]],
      ['face', [[190, 117.5], [214, 114], [218, 127.5], [193, 130]]],
      ['mid', [[214, 114], [242, 111], [248, 126], [218, 127.5]]],
      ['panel', [[242, 111], [262, 108], [284, 107], [298, 113], [290, 123], [268, 127], [248, 126]]],
    ]),
    ['deep', 'M222 117.4L238 115.6L241.4 121.6L225.4 123.2Z'], ['navy', 'M224.6 118.6L237 117.2L239.2 120.8L226.8 122Z'], ['neon', 'M227 120.4L237.4 119.2'],
    ['seam', 'M177 119.4L179.6 131M203 115.6L206 128.8M264 108.4L267 126.6'], ['hair', 'M152 127L164 126.6M171 127L189 124.8M197 123.4L213 121.4M250 119L262 118M272 115L286 114.4'], ['scar', 'M182 121.4L187 120.8M208 118L212 117.4'],
    ['bolt', '159.4 131.4 .9 185.6 127 .7 198.6 119.6 .7 254.6 114.4 .8 281.4 116 1.1'],
  ],
}

// Presa em gancho, com a face na sombra atrás: x e y da raiz, na linha do lábio, largura e altura (negativa sobe, na mandíbula).
const fang = ([x, y, w, h]: number[]): Mark[] => {
  const [a, b, tip]: Pt[] = [[x, y], [x + w, y], [x + w * 0.62, y + h]]
  const mid: Pt = [x + w * 0.66, y]
  return [inked([a, b, tip]), ['bone', path([a, mid, tip])], ['mid', path([mid, b, tip])]]
}
export const UPPER_FANGS: Bone = { from: 18, c: [186, 108], w: 5, marks: [[146, 107, 9, 13], [159, 105.4, 6, 8], [166, 104.6, 9, 12.4], [178, 103.4, 6, 8], [186, 103, 9, 12], [199, 102, 6, 7.4], [210, 101.4, 6, 7], [221, 101, 6, 6.6], [232, 101.6, 5, 5.6], [242, 102.4, 5, 5]].flatMap(fang) }
export const LOWER_FANGS: Bone = { from: 18, c: [190, 116], w: 4, marks: [[155, 122, 7, -11], [174.6, 119.6, 7, -10.6], [194.6, 117.2, 7, -10.4], [205.6, 115.8, 6, -9], [216, 114.4, 6, -8.4], [227, 113, 5, -7.4], [237, 112, 5, -6.4]].flatMap(fang) }

/** Espinho: raiz de a a b, a ponta e a flecha da curva; a metade de cima clara, a de baixo na sombra, com a alma acesa. */
export const spike = (from: number, a: Pt, b: Pt, tip: Pt, bow = 4): Bone => {
  const [root, deg] = [lerp(a, b, 0.5), angleOf(lerp(a, b, 0.5), tip)]
  const mid = go(lerp(root, tip, 0.5), deg, 0, -bow)
  const [up, down] = [lerp(a, tip, 0.5), lerp(b, tip, 0.5)].map((p) => go(p, deg, 0, -bow))
  const at = (u: number) => (u < 0.5 ? lerp(root, mid, u * 2) : lerp(mid, tip, u * 2 - 1))
  return { from, c: mid, w: 5, axis: deg, marks: [
    ['ink', path([go(a, deg, -2, -2.2), go(up, deg, 0, -2.2), go(tip, deg, 5), go(down, deg, 0, 2.2), go(b, deg, -2, 2.2)])], ['bone', path([a, up, tip, mid, root])], ['mid', path([root, mid, tip, down, b])],
    ['navy', path([go(at(0.12), deg, 0, -1.6), at(0.62), go(at(0.12), deg, 0, 1.6)])], ['neon', `M${pt(at(0.14))}L${pt(at(0.5))}`],
    ['seam', [0.28, 0.55].map((u) => `M${pt(lerp(a, up, u * 1.4))}L${pt(lerp(b, down, u * 1.4))}`).join('')], ['edge', `M${pt(a)}L${pt(up)}L${pt(lerp(up, tip, 0.9))}`],
  ] }
}

/** Chifre do crânio: só aparece a partir do degrau bare, em que cai a lâmina do elmo que o cobria. */
export type Horn = Bone & { bare: number }
/** Os chifres do elmo ditam a raiz, a ponta e a curva: cada um destes corre por dentro da lâmina que o cobre. */
const horn = (bare: number, from: number, a: Pt, b: Pt, tip: Pt, bow = 0): Horn => ({ ...spike(from, a, b, tip, bow), bare })
type Shape = [Pt, Pt, Pt, number]
const HIGH: Shape = [[257, 61], [278, 69], [367, 14], 1]
const LONG: Shape = [[289, 78], [299, 95], [434, 25], 4]
/** Segue a lâmina presa à testa, que só cai com o elmo: fica por baixo dela. */
export const INNER_HORN = horn(6, 17, [278, 69], [291, 80], [377, 22], -2)
export const CROWN = [horn(7, 16, ...HIGH), horn(6, 15, ...LONG), horn(5, 14, [299, 93], [301, 107], [366, 97], 3), horn(9, 13, [300, 106], [293, 118], [333, 117], 1), horn(10, 17, [236, 61], [260, 60], [288, 40], 2)]
/** Lâmina da testa, onde o elmo tem a dele. */
export const BROW = horn(11, 14, [197, 78], [213, 69.6], [225, 62], 0.6)
/** Os dois maiores do lado de lá, um pouco atrás e mais altos, como os do elmo. */
export const FAR_CROWN = [HIGH, LONG].map(([a, b, tip, bow]) => horn(6, 12, add(a, FARTHER), add(b, FARTHER), add(tip, FARTHER), bow))
export const JAW_SPIKE = horn(9, 16, [268, 127], [288, 122], [316, 137], -3)

/**
 * Bochecha: o leque de lâminas foscas que liga a mandíbula ao lábio de cima. Gira com a mandíbula em volta da dobradiça:
 * fechada, recolhe atrás do elmo; aberta, as lâminas aparecem e fecham o canto da boca.
 */
export const cheek = (hinge: Pt): Bone => ({ from: 11, c: add(hinge, [-28, -8]), w: 6, marks: [[212, 226, 35], [201, 214, 36], [190, 203, 39], [177, 192, 44]].flatMap(([low, high, r]) => {
  const ray = (deg: number, reach: number) => samples(5).map((u) => add(hinge, polar(8 + (reach - 8) * u, deg + 5 * Math.sin(Math.PI * u))))
  const slit = [0.4, 0.86].map((u) => add(hinge, polar(8 + (r - 8) * u, (low + high) / 2 + 2)))
  return [...blade(ray(high, r - 2), ray(low, r)), ['wire', line(slit)] as Mark, ['bolt', `${pt(add(hinge, polar(r - 4, high - 3)))} .6`] as Mark]
}) })
