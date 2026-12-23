import { add, angleOf, noise, polar, type Pt } from '../../battle/art'
import { fingerAt, SHOULDER, WING_ROOT, wingJoints, wingThumb, type WingArt } from '../Dragon'
import { lerp } from '../parts/Skeleton'

/*
 * As formas da asa podre em cada pose da batida (DragonLook.wingArt). O volume vem de sombras e luzes desenhadas em cada
 * painel, entre um dedo e outro: a que o dedo projeta na pele logo abaixo dele (billow e crease, uma dentro da outra, para
 * a passagem ficar macia), o bojo iluminado no meio (swell), as pregas que saem do pulso (folds) e a borda ressecada
 * (trail, singe e scorch). Os ossos são roliços: metade de baixo na sombra (shade) e um fio de luz em cima (light).
 *
 * Toda forma tem o mesmo número de pontos em qualquer pose, para o SMIL passar de uma à outra.
 */
const xy = ([x, y]: Pt) => `${x.toFixed(1)} ${y.toFixed(1)}`
const poly = (pts: Pt[]) => `M${pts.map(xy).join('L')}Z`
const smooth = (pts: Pt[]) => {
  const mid = (k: number) => lerp(pts[k % pts.length], pts[(k + 1) % pts.length], 0.5)
  return `M${xy(mid(pts.length - 1))}${pts.map((p, k) => `Q${xy(p)} ${xy(mid(k))}`).join('')}Z`
}
const steps = (n: number, from = 0, to = 1) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))
const quad = (a: Pt, c: Pt, b: Pt, u: number): Pt => lerp(lerp(a, c, u), lerp(c, b, u), u)

// Até que fração de cada dedo (e do corpo, no fim) a pele ainda chega, e quanto ela some no meio de cada painel.
const REACH = [0.62, 0.54, 0.64, 0.74, 1]
const GAP = [0.2, 0.1, 0.16, 0.08]
// Rasgos: painel, ponto na borda, fração do pulso até ela, comprimento e largura (correm no sentido das pregas).
const TEARS: [number, number, number, number, number][] = [[1, 0.5, 0.32, 9, 4.2], [2, 0.32, 0.42, 12, 5.4], [2, 0.74, 0.3, 8, 3.6], [3, 0.36, 0.46, 13, 6.4], [3, 0.8, 0.52, 17, 8], [3, 0.6, 0.22, 7, 3]]
const FRINGE = 6

// Osso roliço ao longo de along (0 a 1), com meia largura half: contorno, faixa de sombra embaixo e de luz em cima.
const ENDS = [0, 0.03, 0.08, 0.16, 0.5, 0.84, 0.92, 0.97, 1]
const PHALANGES = [0, 0.03, 0.09, 0.2, 0.31, 0.38, 0.45, 0.58, 0.7, 0.78, 0.9, 1]
const roll = (along: (u: number) => Pt, half: (u: number) => number, us: number[]) => {
  const side = (from: number, to: number, k: number) => us.map((t): Pt => {
    const u = from + (to - from) * t
    const [a, b] = [along(Math.max(0, u - 0.02)), along(Math.min(1, u + 0.02))]
    const [nx, ny] = polar(1, angleOf(a, b) + 90)
    const down = ny < 0 ? -1 : 1
    const [x, y] = along(u)
    const h = half(u) * k * down
    return [x + nx * h, y + ny * h]
  })
  const band = (a: number, b: number, from = 0, to = 1) => poly([...side(from, to, a), ...side(from, to, b).reverse()])
  return { outline: smooth([...side(0, 1, -1), ...side(0, 1, 1).reverse()]), shade: band(0.1, 1), light: band(-0.78, -0.34, 0.03, 0.93) }
}
// Nó de junta no ponto u.
const knob = (u: number, at: number, k: number) => 1 + k * Math.exp(-(((u - at) / 0.05) ** 2))

export const lichWing: WingArt = (pose) => {
  const { elbow, wrist, tips, spread } = wingJoints(pose)
  const ends = [...tips, WING_ROOT]
  const edge = (i: number, u: number) => {
    const [a, b] = [ends[i], ends[i + 1]]
    return quad(a, lerp(lerp(a, b, 0.5), wrist, i === 3 ? 0.18 : 0.26), b, u)
  }
  // Ponto do painel i: u de um dedo ao outro, f do pulso à borda, com a pele cedendo um pouco entre os dois.
  const skin = (i: number, u: number, f: number): Pt => {
    const p = lerp(wrist, edge(i, u), f)
    // Junto de cada dedo a pele segue o arco dele, igual dos dois lados, para um painel emendar no outro.
    const arch = (k: number): Pt => {
      if (k === 4) return [0, 0]
      const [[bx, by], [x, y]] = [fingerAt(wrist, ends[k], f), lerp(wrist, ends[k], f)]
      return [bx - x, by - y]
    }
    const [a, b] = [arch(i), arch(i + 1)]
    return [p[0] + a[0] * (1 - u) ** 2 + b[0] * u * u, p[1] + a[1] * (1 - u) ** 2 + b[1] * u * u + Math.sin(Math.PI * u) * f * 3 * spread]
  }
  const reach = (i: number, u: number) => REACH[i] + (REACH[i + 1] - REACH[i]) * u - GAP[i] * Math.sin(Math.PI * u)

  // Franja: línguas de larguras e comprimentos diferentes, largas na base, uma ou outra bem comprida.
  const fringe = [0, 1, 2, 3].map((i) => steps(FRINGE + 1).slice(0, -1).map((u0, k) => {
    const [s, du] = [i * 20 + k, 1 / FRINGE]
    const [u1, um] = [u0 + du, u0 + du * (0.35 + noise(s + 3) * 0.4)]
    const [n0, n1] = [k === 0 ? REACH[i] : reach(i, u0) - noise(s) * 0.07, k === FRINGE - 1 ? REACH[i + 1] : reach(i, u1) - noise(s + 1) * 0.07]
    // A última só sobe em curva até o osso: em língua, voltava numa farpa colada nele.
    const tip = k === FRINGE - 1 ? n0 + (n1 - n0) * 0.45 : Math.min(k === 0 ? REACH[i] + 0.05 : 1, reach(i, um) + 0.03 + noise(s + 7) ** 2 * 0.24)
    return `${k === 0 ? `L${xy(i < 4 ? skin(i, 0, n0) : WING_ROOT)}` : ''}Q${xy(skin(i, um - du * 0.16, n0 + (tip - n0) * 0.45))} ${xy(skin(i, um, tip))}Q${xy(skin(i, um + du * 0.14, n1 + (tip - n1) * 0.35))} ${xy(skin(i, u1, n1))}`
  }).join('')).join('')
  const tears = TEARS.map(([i, u, f, len, w], h) => {
    const [c, out] = [skin(i, u, f), skin(i, u, f + 0.05)]
    const deg = angleOf(c, out)
    return smooth(steps(10, 0, 0.9).map((v, k) => {
      const a = v * 2 * Math.PI
      const r = 0.72 + noise(h * 30 + k) * 0.5
      return add(c, add(polar(Math.cos(a) * len * r * (0.35 + 0.65 * spread), deg), polar(Math.sin(a) * w * r * spread, deg + 90)))
    }))
  }).join('')

  // Faixa de um painel entre as frações u0 e u1 da largura, afinando no pulso e na borda.
  const lens = (i: number, u0: number, u1: number, f0: number, f1: number) => {
    const fs = steps(6, f0, f1)
    return poly([...fs.map((f) => skin(i, u0, f)), ...fs.map((f, k) => skin(i, u0 + (u1 - u0) * Math.sin((Math.PI * (k + 0.6)) / 6.2), f)).reverse()])
  }
  const underArm = (w: number) => {
    const pull = (p: Pt, k: number) => lerp(p, WING_ROOT, k)
    return poly([wrist, elbow, SHOULDER, pull(SHOULDER, w * 0.9), pull(elbow, w), pull(wrist, w * 0.45)])
  }
  const panels = [0, 1, 2, 3]
  const fold = (a: Pt, b: Pt, w: number, sag: number) => {
    const m = lerp(a, b, 0.5)
    return `M${xy(a)}Q${xy([m[0], m[1] + sag - w])} ${xy(b)}Q${xy([m[0], m[1] + sag + w])} ${xy(a)}Z`
  }
  const vessel = (i: number, u: number) => {
    const [root, fork] = [skin(i, u * 0.8 + 0.1, 0.1), skin(i, u, 0.36)]
    return `M${xy(root)}Q${xy(skin(i, u - 0.06, 0.24))} ${xy(fork)}` + [-0.2, 0.06, 0.24].map((d, k) => `M${xy(fork)}Q${xy(skin(i, u + d * 0.3, 0.5))} ${xy(skin(i, Math.min(0.95, Math.max(0.05, u + d)), 0.62 + k * 0.05))}`).join('')
  }

  const arm = roll((u) => lerp(SHOULDER, elbow, u), (u) => (4.8 - u * 1.4) * knob(u, 0, 0.35) * knob(u, 1, 0.3), ENDS)
  const fore = roll((u) => lerp(elbow, wrist, u), (u) => (3.5 - u * 0.8) * knob(u, 0, 0.45) * knob(u, 1, 0.35), ENDS)
  const fingers = tips.map((tip) => roll((u) => fingerAt(wrist, tip, u), (u) => (2.7 - u * 2.55) * knob(u, 0.02, 0.4) * knob(u, 0.38, 0.35) * knob(u, 0.7, 0.4), PHALANGES))
  const bones = [arm, fore, ...fingers]
  // Carne que ainda reveste os ossos, de largura irregular, até onde a pele chega.
  const strip = (along: (u: number) => Pt, half: (k: number) => number, n: number) => {
    const line = steps(n).map(along)
    const off = (k: number, side: number) => add(line[k], polar(half(k + (side > 0 ? 40 : 0)) * (1 - 0.65 * (k / n)), angleOf(line[Math.max(0, k - 1)], line[Math.min(n - 1, k + 1)]) + 90 * side))
    return smooth([...line.map((_, k) => off(k, 1)), ...line.map((_, k) => off(k, -1)).reverse()])
  }
  const meat = [
    strip((u) => lerp(SHOULDER, elbow, u * 0.96), (k) => 7 + noise(k + 3) * 4, 7),
    strip((u) => lerp(elbow, wrist, u * 0.98), (k) => 5 + noise(k + 13) * 4, 7),
    ...tips.map((tip, i) => strip((u) => fingerAt(wrist, tip, u * REACH[i]), (k) => 3.4 + noise(k + i * 11 + 23) * 4.4, 9)),
  ]
  const joint = ([x, y]: Pt, r: number) => `M${(x + r).toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 1 0 ${(x - r).toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 1 0 ${(x + r).toFixed(1)} ${y.toFixed(1)}Z`
  // Beira ressecada: a faixa a partir da fração f do alcance da pele. As três, paralelas, fazem a passagem macia.
  const dry = (f: number) => panels.map((i) => smooth([...steps(9).map((u, k) => skin(i, u, reach(i, u) * (f + (noise(i * 9 + k + 60) - 0.5) * 0.07))), ...steps(5).map((u) => skin(i, u, Math.min(1.04, reach(i, u) + 0.34))).reverse()])).join('')
  return {
    membrane: `M${xy(wrist)}L${xy(skin(0, 0, 0.3))}${fringe}Q${xy(add(lerp(WING_ROOT, SHOULDER, 0.5), [0, 5]))} ${xy(SHOULDER)}L${xy(elbow)}Z${tears}`,
    tears,
    trail: dry(0.62),
    singe: dry(0.76),
    scorch: dry(0.89),
    billow: panels.map((i) => lens(i, 0, 0.42, 0.02, REACH[i] + 0.1)).join('') + underArm(0.2),
    crease: panels.map((i) => lens(i, 0, 0.2, 0.02, REACH[i] + 0.06)).join('') + underArm(0.1),
    swell: panels.map((i) => lens(i, 0.52, 0.84, 0.14, reach(i, 0.68) + 0.04)).join(''),
    folds: panels.slice(1).flatMap((i) => [0.3, 0.52, 0.76].map((u, k) => fold(skin(i, u, 0.07), skin(i, u + 0.04, 0.5 + noise(i * 7 + k) * 0.16), 0.9 + spread * 0.6, 1.5 * spread))).join('')
      + [0.3, 0.55, 0.8].map((f, k) => fold(lerp(elbow, SHOULDER, k * 0.22), lerp(skin(3, 0.9 - k * 0.2, 0.7), WING_ROOT, k * 0.3), 1.6, 3 * f)).join(''),
    vessels: vessel(1, 0.4) + vessel(2, 0.55) + vessel(3, 0.28) + vessel(3, 0.68),
    meat: meat.join(''),
    bones: bones.map((b) => b.outline).join('') + joint(elbow, 4.6) + joint(wrist, 4.2),
    shade: bones.map((b) => b.shade).join(''),
    light: bones.map((b) => b.light).join(''),
    thumb: wingThumb(wrist),
  }
}
