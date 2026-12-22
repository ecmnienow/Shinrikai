import { noise, num, type Pt } from '../../battle/art'
import { poly, seg } from '../fluelen/draw'
import { line, samples, times, type Sink } from './Trail'

/** O que uma folha larga mostra de perto. As curvas seguem a lâmina de Plants: q até a ponta, com a barriga em 45%. */
const curve = (p: Pt, len: number, dir: number, bend: number) => {
  const [c, s] = [Math.cos(dir) * len, Math.sin(dir) * len]
  return (t: number): Pt => [p[0] + 2 * t * (1 - t) * (c * 0.45 - s * bend) + t * t * c, p[1] + 2 * t * (1 - t) * (s * 0.45 + c * bend) + t * t * s]
}
/** Nervura central e as laterais, que saem dela em par e param antes da borda. */
export const veins = (p: Pt, len: number, wide: number, dir: number, pairs: number) => {
  const [mid, up, down] = [curve(p, len, dir, 0), curve(p, len, dir, wide), curve(p, len, dir, -wide)]
  const side = (edge: (t: number) => Pt, t: number) => {
    const [a, b] = [mid(t), edge(Math.min(0.94, t + 0.14))]
    return seg(a, [a[0] + (b[0] - a[0]) * 0.78, a[1] + (b[1] - a[1]) * 0.78])
  }
  return line(samples(3, 0, 0.94).map(mid)) + times(pairs, (i) => side(up, 0.2 + (0.6 * i) / pairs) + side(down, 0.2 + (0.6 * i) / pairs)).join('')
}
/** Brilho: a metade da folha voltada para o sol, recuada da borda e da nervura. */
export const gloss = (p: Pt, len: number, wide: number, dir: number) => {
  const up = Math.cos(dir) - Math.sin(dir) * 0.6 > 0 ? -1 : 1
  const [outer, inner] = [curve(p, len, dir, wide * up * 0.8), curve(p, len, dir, wide * up * 0.22)]
  return poly([...samples(5, 0.2, 0.84).map(outer), ...samples(3, 0.8, 0.26).map(inner)])
}
/** Broto: um raminho que passa da copa com folhas novas, ainda fechadas, aos pares e uma na ponta. */
export function sprout(to: Sink, foot: Pt, len: number, seed: number) {
  const lean = (noise(seed) - 0.55) * 0.9
  const at = (t: number): Pt => [foot[0] + Math.sin(lean * t) * len * t, foot[1] - Math.cos(lean * t) * len * t]
  to.put('shoot', line(samples(4).map(at)))
  const leaf = ([x, y]: Pt, size: number, a: number) => {
    const [c, s] = [Math.cos(a) * size, Math.sin(a) * size]
    return `M${num(x)} ${num(y)}q${num(c * 0.5 - s * 0.24)} ${num(s * 0.5 + c * 0.24)} ${num(c)} ${num(s)}q${num(-c * 0.6 + s * 0.2)} ${num(-s * 0.6 - c * 0.2)} ${num(-c)} ${num(-s)}Z`
  }
  ;[0.5, 0.74].forEach((t, i) => [-1, 1].forEach((side) => to.put(side < 0 ? 'sproutLit' : 'sprout', leaf(at(t), len * (0.42 - i * 0.1), -Math.PI / 2 + lean + side * (0.75 - i * 0.2)))))
  to.put('sproutLit', leaf(at(1), len * 0.32, -Math.PI / 2 + lean))
}
