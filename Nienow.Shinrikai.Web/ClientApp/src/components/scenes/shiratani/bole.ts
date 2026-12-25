import { add, noise, samples, type Pt } from '../../battle/art'
import { pick, poly, smooth } from './layout'

/*
 * Fuste de cedro visto de frente, comum aos yakusugi e ao toco: o eixo que ondula, a largura que abre no pé, a casca
 * em ângulo (a frente em 0) e as fibras que torcem com a altura.
 */
/** Fuste: eixo no pé, chão, meia largura, inclinação, torção (graus por unidade de altura), semente e, no toco, a altura do corte. */
export type Bole = { x: number; foot: number; w: number; lean: number; twist: number; seed: number; top?: number }
export const axis = (b: Bole, y: number) => b.x + b.lean * (b.foot - y) + Math.sin(y / 61 + b.seed) * b.w * 0.08
const half = (b: Bole, y: number) => b.w * (1 + 0.05 * Math.sin(y / 23 + b.seed) + 0.45 * Math.exp((y - b.foot) / 16))
/** Ponto da casca: a em graus, de −90 (borda esquerda) a 90 (direita), passando pela frente em 0. */
export const skin = (b: Bole, a: number, y: number): Pt => [axis(b, y) + Math.sin((Math.max(-90, Math.min(90, a)) * Math.PI) / 180) * half(b, y), y]
// Luz de cada ângulo da casca: o sol vem de −35°.
const light = (a: number) => Math.cos(((a + 35) * Math.PI) / 180)
export const outline = (b: Bole) => {
  const top = b.top ?? -14
  const ys = samples(16).map((u) => top + u * (b.foot - top))
  // O corte do toco ficou lascado e comido pela podridão.
  const rim = b.top == null ? [] : samples(12).slice(1, -1).map((u, k) => add(skin(b, -90 + u * 180, top), [0, (k % 3 === 1 ? -5 : 3) * noise(b.seed + k + 30)]))
  const foot = samples(10).slice(1, -1).map((u, k): Pt => add(skin(b, 90 - u * 180, b.foot), [0, (k % 2 ? 2 : -1) + noise(b.seed + k) * 2]))
  return poly([...ys.map((y) => skin(b, -90, y)), ...foot.reverse(), ...ys.map((y) => skin(b, 90, y)).reverse(), ...rim.reverse()])
}

/** Fibras: tiras finas que torcem com a altura, quebradas em lascas compridas, cada uma no tom da luz que a pega. */
export const fibres = (b: Bole, strips: number) => {
  const tones = { deep: '', mid: '', lit: '', grooves: '', ridges: '' }
  const da = 180 / strips
  const top = b.top ?? -14
  const turn = b.twist * (b.foot - top)
  for (let a0 = -90 - Math.max(0, turn) - da; a0 < 90 - Math.min(0, turn); a0 += da) {
    let y0 = b.top ?? -14 - noise(a0 + b.seed) * 60
    for (let n = 0; y0 < b.foot - 4; n++) {
      const seed = b.seed * 100 + a0 * 3 + n
      const y1 = Math.min(b.foot - 2, y0 + pick(seed, 60, 150))
      const ang = (y: number, f: number) => a0 + b.twist * (b.foot - y) + da * f + Math.sin(y / 29 + seed) * 2.5
      const ys = samples(8).map((t) => y0 + (y1 - y0) * t)
      const w = pick(seed + 5, 0.55, 0.95)
      const end = (i: number, f: number) => (i === 0 || i === 8 ? w * 0.5 : f)
      const left = ys.map((y, i) => skin(b, ang(y, end(i, 0)), y))
      const right = ys.map((y, i) => skin(b, ang(y, end(i, w)), y)).reverse()
      const mean = ang((y0 + y1) / 2, 0.5)
      if (Math.abs(mean) < 92) {
        const l = light(mean) + pick(seed + 9, -0.15, 0.15)
        tones[l > 0.6 ? 'lit' : l > 0.2 ? 'mid' : 'deep'] += poly([...left, ...right])
        tones.grooves += smooth(right)
        if (l > 0.25) tones.ridges += smooth(left.slice(1, 7))
      }
      y0 = y1 + pick(seed + 7, -10, 3)
    }
  }
  return tones
}
