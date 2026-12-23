import { useContext, useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, curveOf, dist, frame, noise, num, polar, pt, samples, STILL, wrap, type Pt } from '../../battle/art'
import { AMPLITUDE, ClockContext, FAR_WING_OFFSET, FRONT_LIMB, GAIT_FRAMES, GAIT_PHASES, GaitContext, gaitPose, HEAD_FIT, TAIL_PITCH, TAIL_REST, toeAngles, TORSO } from '../Dragon'
import { lerp, oval, turn, type Art } from './Skeleton'

/*
 * Dragões montados em peças soltas (o cibernético e o a vapor): a geometria das placas, o desenho de cada parte do
 * corpo com as peças que ainda estão nela, a queda delas até o chão e a pilha, os cilindros entre os ossos das patas e
 * os dedos que dobram. Cada aparência pinta as suas peças (Piece.draw) e diz o que sai de onde uma peça caiu (Mark).
 */

/**
 * Peça de metal: contorno (d, com evenodd para anéis), furos escuros, frestas entre painéis (seams), sombra e brilho,
 * a linha de neon (glow: ciano na armadura, alaranjada nos dutos quentes do corpo), parafusos e, se fill, a cor no lugar
 * do degradê do tipo; c, axis e w dizem como ela cai e deita no chão (ver Pile).
 */
export type Kind = 'armor' | 'frame'
export type Plate = Art & { glow?: string; bolts?: Pt[]; seams?: string; evenodd?: boolean; fill?: string; amber?: Pt[] }
/**
 * Peça solta: slot diz em que parte do Dragon ela vai (e em que sistema está desenhada), from, o degrau em que cai
 * (20: só na derrota), link, a vértebra do pescoço que a leva, se ele se dobra, e spark, de onde espirram faíscas depois que ela sai, enquanto a parte ainda tem corpo.
 */
export type DrawMotion = { enabled: boolean; resting: boolean; poses?: Pt[][] }
export type Piece = { slot: string; kind: Kind; draw: (n: number, motion?: DrawMotion) => ReactNode; c: Pt; axis: number; w: number; from: number; spark?: Pt; link?: number }

export const poly = (ps: Pt[]) => `M${ps.map(pt).join('L')}Z`
export const open = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
// Ponto along no sentido deg a partir de p e across para o lado de deg + 90.
export const go = (p: Pt, deg: number, along: number, across = 0): Pt => add(add(p, polar(along, deg)), polar(across, deg + 90))
// Lado da luz (em cima, à esquerda) de uma peça no sentido deg: +1 se deg + 90 aponta para ele.
export const litSide = (deg: number) => {
  const [nx, ny] = polar(1, deg + 90)
  return nx + ny < 0 ? 1 : -1
}
export const centroid = (ps: Pt[]): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]
// Polilinha deslocada de off para o lado da normal, em cada ponto pela direção dos vizinhos (trilhos, pares de mangueiras).
export const offsetLine = (points: Pt[], off: number): Pt[] => points.map((p, i) => {
  const [x0, y0] = points[Math.max(0, i - 1)]
  const [x1, y1] = points[Math.min(points.length - 1, i + 1)]
  const len = Math.max(0.001, Math.hypot(x1 - x0, y1 - y0))
  return [p[0] - ((y1 - y0) / len) * off, p[1] + ((x1 - x0) / len) * off]
})

// Placa chanfrada de a até b, com meia largura w0 na raiz e w1 na ponta; bevel é quanto das quinas o chanfro corta.
export const slab = (a: Pt, b: Pt, w0: number, w1: number, bevel = 0.35): Plate => {
  const deg = angleOf(a, b)
  const [k0, k1] = [w0 * bevel, w1 * bevel]
  const lit = litSide(deg)
  return {
    d: poly([go(a, deg, 0, -w0 + k0), go(a, deg, k0, -w0), go(b, deg, -k1, -w1), go(b, deg, 0, -w1 + k1), go(b, deg, 0, w1 - k1), go(b, deg, -k1, w1), go(a, deg, k0, w0), go(a, deg, 0, w0 - k0)]),
    light: open([go(a, deg, k0 + 1, lit * (w0 - 1.2)), go(b, deg, -k1 - 1, lit * (w1 - 1.2))]),
    shade: open([go(a, deg, k0 + 1, -lit * (w0 - 1.4)), go(b, deg, -k1 - 1, -lit * (w1 - 1.4))]),
    c: lerp(a, b, 0.5),
    axis: deg,
    w: Math.max(2, Math.min(w0, w1)),
  }
}
// Mesma placa, com a faixa de neon no meio e um parafuso em cada quina da raiz.
export const plated = (a: Pt, b: Pt, w0: number, w1: number, glow = true): Plate => {
  const deg = angleOf(a, b)
  const len = dist(a, b)
  return {
    ...slab(a, b, w0, w1),
    seams: open([go(a, deg, len * 0.55, -w0 * 0.95), go(a, deg, len * 0.55 + 2, w0 * 0.95)]),
    glow: glow ? open([go(a, deg, len * 0.12), go(a, deg, len * 0.45)]) : undefined,
    bolts: [go(a, deg, w0 * 0.5, -w0 * 0.6), go(a, deg, w0 * 0.5, w0 * 0.6)],
  }
}

// Junta de servo: disco com o anel do rolamento, o eixo e, nos grandes, os parafusos em volta.
export const disc = (c: Pt, r: number): Plate => ({
  d: oval(c, r),
  holes: oval(c, r * 0.3),
  seams: oval(c, r * 0.66),
  light: `M${pt(add(c, polar(r * 0.82, 195)))}A${num(r * 0.82)} ${num(r * 0.82)} 0 0 1 ${pt(add(c, polar(r * 0.82, 285)))}`,
  shade: `M${pt(add(c, polar(r * 0.82, 15)))}A${num(r * 0.82)} ${num(r * 0.82)} 0 0 1 ${pt(add(c, polar(r * 0.82, 105)))}`,
  bolts: r >= 6 ? [0, 1, 2, 3, 4, 5].map((k) => add(c, polar(r * 0.84, k * 60 + 30))) : undefined,
  c,
  axis: 0,
  w: r,
})

// Pistão hidráulico de a até b: a camisa grossa até 55% e a haste fina saindo dela, com os olhais nas pontas.
export const piston = (a: Pt, b: Pt, r: number): Plate => {
  const deg = angleOf(a, b)
  const m = lerp(a, b, 0.55)
  const barrel = slab(a, m, r, r, 0.2)
  const rod = slab(go(m, deg, -1), b, r * 0.42, r * 0.42, 0.1)
  return {
    ...barrel,
    d: barrel.d + rod.d,
    light: `${barrel.light}${rod.light}`,
    holes: oval(go(a, deg, r * 0.6), r * 0.35) + oval(go(b, deg, -r * 0.4), r * 0.25),
    seams: open([go(m, deg, -2.5, -r), go(m, deg, -2.5, r)]),
    c: lerp(a, b, 0.5),
    w: r,
  }
}

// Atuador articulado em objetos independentes: camisa, haste, prensa-gaxeta, olhais, servoválvula e tubo da haste.
// A geometria da camisa e da haste é recalculada separadamente a cada quadro; o dobro de escala
// aumenta a espessura sem deslocar os pontos de ancoragem nem interferir nas articulações.
export type HydraulicPistonParts = {
  barrel: Plate
  rod: Plate
  gland: Plate
  baseEye: Plate
  rodEye: Plate
  valve: Plate
  tube: Plate
}
export const hydraulicPistonParts = (a: Pt, b: Pt, r: number, fixedBarrelLength = dist(a, b) * 0.59): HydraulicPistonParts => {
  const deg = angleOf(a, b)
  const span = dist(a, b)
  // A camisa mantém o comprimento de repouso e pivota no olhal; quem varia o curso é a haste, presa sempre em b.
  const barrelLen = Math.min(fixedBarrelLength, Math.max(2, span - Math.max(3.2, r * 0.65) - 1.9))
  const m = go(a, deg, barrelLen)
  const rodTip = b
  const barrel = slab(a, m, r, r * 0.94, 0.18)
  // Dupla ação: a servoválvula, sobre a camisa junto ao fundo, recebe pressão e retorno pelo pino furado do olhal (sem
  // mangueira que torça no giro) e manda o óleo à câmara do fundo, por baixo dela, e à da haste pelo tubo rígido que
  // corre pela camisa até a tomada junto à gaxeta.
  const v0 = Math.min(r * 0.9, barrelLen * 0.15)
  const v1 = v0 + Math.min(r * 2.2, barrelLen * 0.4)
  const valve = slab(go(a, deg, v0, -r * 0.75), go(a, deg, v1, -r * 0.75), r * 0.55, r * 0.55, 0.3)
  const port = go(m, deg, -2.6, -r * 0.45)
  const tube = slab(go(a, deg, v1 - 0.5, -r * 0.45), port, r * 0.16, r * 0.16, 0.1)
  const barrelSeams = [
    open([go(a, deg, barrelLen * 0.24, -r * 0.9), go(a, deg, barrelLen * 0.24, r * 0.9)]),
    open([go(a, deg, barrelLen * 0.76, -r * 0.9), go(a, deg, barrelLen * 0.76, r * 0.9)]),
  ].join('')
  const rodStart = go(m, deg, 1.9)
  const rod = slab(rodStart, rodTip, r * 0.43, r * 0.43, 0.12)
  const gland = slab(go(m, deg, -1.5), go(m, deg, 2.5), r * 1.13, r * 1.13, 0.16)
  const baseEye: Plate = {
    d: oval(a, r * 0.72),
    holes: oval(a, r * 0.28),
    seams: oval(a, r * 0.52),
    light: `M${pt(add(a, polar(r * 0.58, 205)))}A${num(r * 0.58)} ${num(r * 0.58)} 0 0 1 ${pt(add(a, polar(r * 0.58, 285)))}`,
    c: a, axis: 0, w: r * 0.72,
  }
  const rodEye: Plate = {
    d: oval(rodTip, r * 0.62),
    holes: oval(rodTip, r * 0.24),
    seams: oval(rodTip, r * 0.45),
    light: `M${pt(add(rodTip, polar(r * 0.49, 205)))}A${num(r * 0.49)} ${num(r * 0.49)} 0 0 1 ${pt(add(rodTip, polar(r * 0.49, 285)))}`,
    c: rodTip, axis: 0, w: r * 0.62,
  }
  return {
    barrel: { ...barrel, seams: barrelSeams, c: lerp(a, m, 0.5), w: r },
    rod: {
      ...rod,
      light: open([go(rodStart, deg, 1, -r * 0.18), go(rodTip, deg, -1, -r * 0.18)]),
      c: lerp(rodStart, rodTip, 0.5), w: r * 0.43,
    },
    gland: { ...gland, light: open([go(m, deg, -0.7, -r * 0.72), go(m, deg, 1.8, -r * 0.72)]), c: m, w: r * 1.13 },
    baseEye,
    rodEye,
    // O conector do motor de torque no meio da válvula e a tomada da haste na ponta do tubo.
    valve: { ...valve, holes: oval(go(a, deg, (v0 + v1) / 2, -r * 0.75), r * 0.2) },
    tube: { ...tube, d: tube.d + oval(port, r * 0.3), holes: oval(port, r * 0.12) },
  }
}

// Barbatana em lâmina: base de b0 a b1 e a ponta em tip, com o gume curvo e o neon pela nervura.
export const fin = (b0: Pt, b1: Pt, tip: Pt): Plate => {
  const m = lerp(b0, b1, 0.5)
  return {
    d: `M${pt(b0)}Q${pt(lerp(m, tip, 0.65))} ${pt(tip)}Q${pt(lerp(b1, tip, 0.3))} ${pt(b1)}Z`,
    light: open([lerp(b0, tip, 0.2), lerp(lerp(b0, tip, 0.5), m, 0.15), lerp(b0, tip, 0.85)]),
    glow: open([lerp(m, b1, 0.3), lerp(m, tip, 0.75)]),
    c: lerp(m, tip, 0.35),
    axis: angleOf(b0, b1),
    w: 2.5,
  }
}

// Lâmina em arco (ombreira, joelheira): faixa entre os raios r e r + t, dos ângulos a0 a a1, em volta de c.
export const lame = (c: Pt, r: number, t: number, a0: number, a1: number): Plate => {
  const arc = (rr: number, from: number, to: number) => samples(10).map((u) => add(c, polar(rr, from + (to - from) * u)))
  return {
    d: poly([...arc(r + t, a0, a1), ...arc(r, a1, a0)]),
    light: open(arc(r + t - 1.3, a0 + 5, a1 - 5)),
    shade: open(arc(r + 1.3, a0 + 5, a1 - 5)),
    glow: open(arc(r + t * 0.5, a0 + 18, a0 + (a1 - a0) * 0.45)),
    bolts: [add(c, polar(r + t / 2, a0 + 7)), add(c, polar(r + t / 2, a1 - 7))],
    c: add(c, polar(r + t / 2, (a0 + a1) / 2)),
    axis: (a0 + a1) / 2 + 90,
    w: t / 2 + 1,
  }
}

// Ponto à distância off da curva c em t, no lado da normal (para baixo e para a frente, num pescoço ou dorso que desce).
export const beside = (c: Pt[], t: number, off: number): Pt => {
  const p = at(c, t)
  const { nx, ny } = frame(c, t)
  return [p[0] + nx * off, p[1] + ny * off]
}
// Faixa ao longo da curva c, de t0 a t1, up para o lado do dorso e down para o do ventre (colares do pescoço).
export const band = (c: Pt[], t0: number, t1: number, up: (t: number) => number, down: (t: number) => number): Plate => {
  const ts = samples(6).map((u) => t0 + (t1 - t0) * u)
  const tm = (t0 + t1) / 2
  return {
    d: poly([...ts.map((t) => beside(c, t, -up(t))), ...[...ts].reverse().map((t) => beside(c, t, down(t)))]),
    light: open(ts.slice(1, -1).map((t) => beside(c, t, -up(t) + 1.6))),
    shade: open(ts.slice(1, -1).map((t) => beside(c, t, down(t) - 1.6))),
    seams: open([beside(c, t0 + (t1 - t0) * 0.7, -up(tm) * 0.9), beside(c, t0 + (t1 - t0) * 0.62, down(tm) * 0.9)]),
    glow: open(ts.slice(1, -1).map((t) => beside(c, t, (down(t) - up(t)) * 0.5))),
    bolts: [beside(c, t0 + (t1 - t0) * 0.25, -up(tm) * 0.6), beside(c, t0 + (t1 - t0) * 0.25, down(tm) * 0.7)],
    c: beside(c, tm, (down(tm) - up(tm)) / 2),
    axis: angleOf(at(c, t0), at(c, t1)),
    w: Math.max(3, (t1 - t0) * 30),
  }
}

/**
 * Vértebra mecânica em c, no sentido deg: bloco octogonal de meio comprimento s e meia altura h, com a crista para -y
 * (o dorso, se a coluna corre da cabeça para a cauda) e o pino da junta no meio.
 */
export const block = (c: Pt, deg: number, s: number, h: number, crest: number): Plate => {
  const P = (x: number, y: number) => add(c, turn([x, y], deg))
  return {
    d: poly([P(-s, -h * 0.7), P(-s * 0.7, -h), P(s * 0.7, -h), P(s, -h * 0.7), P(s, h * 0.7), P(s * 0.7, h), P(-s * 0.7, h), P(-s, h * 0.7)]) +
      poly([P(-s * 0.5, -h), P(-s * 0.1 + crest * 0.3, -h - crest), P(s * 0.4 + crest * 0.3, -h - crest * 0.9), P(s * 0.6, -h)]),
    holes: oval(P(0, h * 0.1), h * 0.32),
    seams: open([P(-s * 0.62, -h * 0.45), P(s * 0.62, -h * 0.45)]),
    light: open([P(-s * 0.6, -h + 1), P(s * 0.6, -h + 1)]),
    shade: open([P(-s * 0.6, h - 1), P(s * 0.6, h - 1)]),
    c,
    axis: deg,
    w: h + 1,
  }
}

// n posições encaixadas ao longo da cúbica c, com o sentido dela e o meio comprimento que fecha os vãos.
export const chain = (c: Pt[], n: number) => {
  const len = samples(24).slice(1).reduce((sum, t, i) => sum + dist(at(c, i / 24), at(c, t)), 0)
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    const { tx, ty } = frame(c, t)
    return { p: at(c, t), deg: (Math.atan2(ty, tx) * 180) / Math.PI, s: len / n / 2.15, t }
  })
}

// Lâmina de chifre ao longo da cúbica c, afinando até a ponta, com a aresta de luz e o gume em neon.
export const blade = (c: Pt[], w: number): Plate => {
  const side = (k: number) => samples(10).map((t) => beside(c, t, w * (1 - t) ** 0.8 * k))
  return { d: poly([...side(1), ...side(-1).reverse()]), light: open(side(-0.45).slice(0, 9)), glow: open(side(0.6).slice(1, 9)), c: at(c, 0.4), axis: angleOf(c[0], c[3]), w: w * 0.6 }
}

// Componente desenhado à mão, com o degrau em que cai e como deita no chão (c, axis, w, como em Piece).
export const gadget = (slot: string, from: number, c: Pt, axis: number, w: number, draw: (n: number) => ReactNode, spark?: Pt): Piece => ({ slot, kind: 'frame', from, c, axis, w, spark, draw })

// Linhas do alto e do ventre do tronco, da frente para trás, para as placas acompanharem o corpo.
export const HULL_TOP = [...samples(20).map((t) => at(curveOf(TORSO, 0), t)), ...samples(20).slice(1).map((t) => at(curveOf(TORSO, 1), t))]
export const HULL_BOTTOM = [...samples(20).map((t) => at(curveOf(TORSO, 4), 1 - t)), ...samples(20).slice(1).map((t) => at(curveOf(TORSO, 3), 1 - t))]
export const yAt = (line: Pt[], x: number) => {
  if (x <= line[0][0]) return line[0][1]
  const i = line.findIndex((p) => p[0] >= x)
  if (i < 0) return line[line.length - 1][1]
  const [a, b] = [line[i - 1], line[i]]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}
// Ponto do flanco em x, a fração v do alto (0) ao ventre (1).
export const hullAt = (x: number, v: number): Pt => [x, yAt(HULL_TOP, x) + (yAt(HULL_BOTTOM, x) - yAt(HULL_TOP, x)) * v]

/**
 * Placa do flanco de x0 a x1, entre as frações v0 e v1 da altura, com as bordas seguindo o corpo, quinas chanfradas e
 * lap px de sobra para cima e para baixo, para encavalar com as vizinhas; neon, se glow, numa faixa contínua de uma
 * placa à outra, na altura band.
 */
export const patch = (x0: number, x1: number, v0: number, v1: number, glow?: number, lap = 2): Plate => {
  const c = 3
  const edge = (v: number, dy: number) => samples(6).map((u) => add(hullAt(x0 + c + (x1 - x0 - 2 * c) * u, v), [0, dy]))
  const top = edge(v0, -lap)
  const bottom = edge(v1, lap)
  const mid = (x0 + x1) / 2
  const h = (yAt(HULL_BOTTOM, mid) - yAt(HULL_TOP, mid)) * (v1 - v0)
  return {
    d: poly([add(hullAt(x0, v0), [0, c - lap]), ...top, add(hullAt(x1, v0), [0, c - lap]), add(hullAt(x1, v1), [0, lap - c]), ...[...bottom].reverse(), add(hullAt(x0, v1), [0, lap - c])]),
    light: open(top.slice(1, -1).map((p) => add(p, [0, 1.5]))),
    shade: open(bottom.slice(1, -1).map((p) => add(p, [0, -1.5]))),
    seams: open([hullAt(x0 + (x1 - x0) * 0.62, v0 + 0.04), hullAt(x0 + (x1 - x0) * 0.6, v1 - 0.04)]),
    glow: glow === undefined ? undefined : open(samples(4).map((u) => hullAt(x0 + 2 + (x1 - x0 - 4) * u, glow))),
    bolts: [add(hullAt(x0 + 4, v0), [0, 3 - lap]), add(hullAt(x0 + 4, v1), [0, lap - 3])],
    c: hullAt(mid, (v0 + v1) / 2),
    axis: 0,
    w: Math.max(3, h / 2),
  }
}

export const polylineLength = (line: Pt[]) => line.slice(1).reduce((sum, p, i) => sum + dist(line[i], p), 0)
export const cubicLength = (curve: Pt[]) => samples(32).slice(1).reduce((sum, t, i) => sum + dist(at(curve, i / 32), at(curve, t)), 0)
export const cubicPath = (curve: Pt[]) => `M${pt(curve[0])}C${pt(curve[1])} ${pt(curve[2])} ${pt(curve[3])}`

export type Limb = typeof FRONT_LIMB
export type LimbSlot = keyof typeof GAIT_PHASES
// Cinemática, duração, amostragem e defasagem vêm de Dragon.tsx; pistões e ossos calculam a mesma pose.
export const legPoseFromAngles = (rest: Pt[], angles: number[]): Pt[] => angles.reduce<Pt[]>((j, deg, k) => [...j, add(j[k], polar(dist(rest[k], rest[k + 1]), deg))], [rest[0]])
export const rotateAround = (p: Pt, c: Pt, deg: number): Pt => add(c, polar(dist(c, p), angleOf(c, p) + deg))
export const localToBone = (p: Pt, joints: Pt[], rest: Pt[], bone: number): Pt => {
  const shift: Pt = [joints[bone][0] - rest[bone][0], joints[bone][1] - rest[bone][1]]
  const turn = wrap(angleOf(joints[bone], joints[bone + 1]) - angleOf(rest[bone], rest[bone + 1]))
  return rotateAround([p[0] - shift[0], p[1] - shift[1]], rest[bone], -turn)
}
export const pointOnBone = (a: Pt, b: Pt, along: number, side: number): Pt => {
  const deg = angleOf(a, b)
  return add(lerp(a, b, along), polar(side, deg + 90))
}

// Haste à mostra com o pistão todo recolhido: a camisa tem o comprimento que sobra disso na passada mais curta.
export const PISTON_ROD_MIN_VISIBLE = 3

/**
 * Atuador hidráulico entre dois segmentos articulados. O corpo fica referenciado ao osso proximal e a ponta da haste
 * é recalculada no sistema local desse osso a cada quadro da passada; assim a haste realmente estende/recolhe, em vez
 * de apenas girar como uma peça rígida. O curso é o que a junta dá: para ele crescer, o olhal da haste vai numa orelha
 * longe do pino (ver limbOf), não numa haste que passa do ponto de fixação.
 */
export const PISTON_SETTLE = 0.8
export type PistonSettle = { from: HydraulicPistonParts; to: HydraulicPistonParts; at: number }
export const pickPistonPose = (frames: HydraulicPistonParts[], phase: number) =>
  frames[Math.max(0, Math.min(frames.length - 1, Math.round(phase * (frames.length - 1))))]

/**
 * Tinta do cilindro: id é o prefixo dos degradês da camisa (-piston-recessed) e da haste (-piston-rod), com -far do lado
 * de lá; os pares são [de cá, de lá]; glint, se houver, tinge todos os brilhos.
 */
export type PistonPaint = { id: string; className: string; edge: [string, string]; tube: [string, string]; valve: [string, string]; port: [string, string]; glint?: string }
/**
 * stage é a faixa cuja passada as patas usam; live, se o cilindro ainda tem pressão para andar; slumped, a pata da frente
 * dobrada sob o peito caído.
 */
export function MovingPiston({ limb, phase, bone, aAlong, bAlong, aSide, bSide, radius, stage, live, slumped, motion, far, paint }: {
  limb: Limb; phase: number; bone: number; aAlong: number; bAlong: number; aSide: number; bSide: number; radius: number; stage: number; live: boolean; slumped: boolean; motion?: DrawMotion; far: boolean; paint: PistonPaint
}) {
  const clock = useContext(ClockContext)
  const { cycle, step } = useContext(GaitContext)
  const active = Boolean(motion?.enabled && !STILL && live && stage < 4)
  const staticPose = !motion
    ? limb.rest
    : motion.resting
      ? legPoseFromAngles(limb.rest, limb.dead)
      : slumped
        ? legPoseFromAngles(limb.rest, [104, 150, 180, 190])
        : limb.rest
  // A mesma tabela de poses é fornecida pela Leg aos ossos e aos pistões. Isso evita que os atuadores
  // continuem numa pose de passada quando a articulação já entrou em repouso, arrasto ou colapso.
  const poses = motion?.poses?.length ? motion.poses : active
    ? samples(GAIT_FRAMES).map((p) => gaitPose(limb.rest, phase, p, stage, step))
    : [staticPose]
  const moving = active && poses.length > 1
  const scaledRadius = radius * 2
  const a = pointOnBone(limb.rest[bone], limb.rest[bone + 1], aAlong, aSide)
  const rodEnd = (joints: Pt[]) => localToBone(pointOnBone(joints[bone + 1], joints[bone + 2], bAlong, bSide), joints, limb.rest, bone)
  // Medida sempre na passada inteira, para a camisa não mudar de tamanho quando a pata para ou deita.
  const barrelLength = Math.min(...samples(GAIT_FRAMES).map((p) => dist(a, rodEnd(gaitPose(limb.rest, phase, p, 0, step))))) - 1.9 - PISTON_ROD_MIN_VISIBLE
  const artFrames = poses.map((joints) => hydraulicPistonParts(a, rodEnd(joints), scaledRadius, barrelLength))
  // Registrar o ciclo antes de amostrar a fase futura, como Morph/Bone fazem para manter o relógio comum.
  const dur = `${cycle}s`
  const begin = moving ? clock.run('walk', cycle) : undefined
  const signature = `${moving ? 'walk' : 'pose'}:${stage}:${motion?.resting ? 'rest' : 'live'}:${slumped ? 'slump' : 'normal'}:${STILL ? 'still' : 'animated'}:${poses.length}:${poses[0].join()}`
  const last = useRef<{ signature: string; frames: HydraulicPistonParts[]; settle?: PistonSettle }>(undefined)
  const previous = last.current
  const settle = previous && previous.signature !== signature && !STILL
    ? {
        from: pickPistonPose(previous.frames, clock.phase('walk')),
        to: pickPistonPose(artFrames, clock.phase('walk', clock.now + PISTON_SETTLE)),
        at: clock.now,
      }
    : previous?.settle
  useEffect(() => {
    last.current = { signature, frames: artFrames, settle }
  })
  const keyTimes = samples(GAIT_FRAMES).map((t) => t.toFixed(4)).join(';')
  const animate = (key: keyof HydraulicPistonParts, field: 'd' | 'light' | 'holes' | 'seams') => {
    const values = artFrames.map((frame) => frame[key][field] ?? '')
    const from = settle?.from[key][field] ?? ''
    const to = settle?.to[key][field] ?? ''
    return (
      <>
        {begin && values.length > 1 && <animate attributeName="d" values={values.join(';')} keyTimes={keyTimes} dur={dur} begin={begin} repeatCount="indefinite" />}
        {settle && from && to && <animate key={`piston-settle-${key}-${field}-${settle.at}`} attributeName="d" values={`${from};${to}`} begin={`${settle.at.toFixed(3)}s`} dur={`${PISTON_SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
      </>
    )
  }
  const paths = (key: keyof HydraulicPistonParts, field: 'd' | 'light' | 'holes' | 'seams') => artFrames.map((frame) => frame[key][field] ?? '')
  const tone = (pair: [string, string]) => pair[far ? 1 : 0]
  const glint = (color: string) => paint.glint ?? color
  const edge = tone(paint.edge)
  const bodyFill = `url(#${paint.id}-piston-recessed${far ? '-far' : ''})`
  const rodFill = `url(#${paint.id}-piston-rod${far ? '-far' : ''})`
  const eye = (key: 'baseEye' | 'rodEye') => {
    const d = paths(key, 'd')
    const holes = paths(key, 'holes')
    const seams = paths(key, 'seams')
    const light = paths(key, 'light')
    return (
      <g>
        <path d={d[0]} fill={bodyFill} stroke={edge} strokeWidth={1.2} paintOrder="stroke">{animate(key, 'd')}</path>
        {seams[0] && <path d={seams[0]} fill="none" stroke="#101820" strokeWidth={0.8}>{animate(key, 'seams')}</path>}
        {holes[0] && <path d={holes[0]} fill="#04070A">{animate(key, 'holes')}</path>}
        {light[0] && <path d={light[0]} fill="none" stroke={glint('#B9CBD8')} strokeWidth={0.65} opacity={far ? 0.18 : 0.3}>{animate(key, 'light')}</path>}
      </g>
    )
  }
  const barrel = paths('barrel', 'd')
  const barrelSeams = paths('barrel', 'seams')
  const barrelLight = paths('barrel', 'light')
  const rod = paths('rod', 'd')
  const rodLight = paths('rod', 'light')
  const gland = paths('gland', 'd')
  const glandLight = paths('gland', 'light')
  const tube = paths('tube', 'd')
  const valve = paths('valve', 'd')
  return (
    <g className={paint.className}>
      {eye('baseEye')}
      {/* Camisa/cilindro: objeto independente da haste, com anéis de reforço. */}
      <path d={barrel[0]} fill={bodyFill} stroke={edge} strokeWidth={1.7} strokeLinejoin="round" paintOrder="stroke">{animate('barrel', 'd')}</path>
      {barrelSeams[0] && <path d={barrelSeams[0]} fill="none" stroke="#111923" strokeWidth={0.85}>{animate('barrel', 'seams')}</path>}
      {barrelLight[0] && <path d={barrelLight[0]} fill="none" stroke={glint('#A9BAC8')} strokeWidth={0.65} opacity={far ? 0.2 : 0.32}>{animate('barrel', 'light')}</path>}
      <path d={tube[0]} fill={tone(paint.tube)} stroke={edge} strokeWidth={0.55}>{animate('tube', 'd')}</path>
      <path d={paths('tube', 'holes')[0]} fill="#04070A">{animate('tube', 'holes')}</path>
      <path d={valve[0]} fill={tone(paint.valve)} stroke={edge} strokeWidth={1.1} strokeLinejoin="round" paintOrder="stroke">{animate('valve', 'd')}</path>
      <path d={paths('valve', 'light')[0]} fill="none" stroke={glint('#A9BAC8')} strokeWidth={0.5} opacity={far ? 0.25 : 0.6}>{animate('valve', 'light')}</path>
      <path d={paths('valve', 'holes')[0]} fill={tone(paint.port)} stroke={edge} strokeWidth={0.3}>{animate('valve', 'holes')}</path>
      {/* Haste cromada: caminho e animação próprios, deslizando para dentro/fora da camisa. */}
      <path d={rod[0]} fill={rodFill} stroke={edge} strokeWidth={1.35} strokeLinejoin="round" paintOrder="stroke">{animate('rod', 'd')}</path>
      {rodLight[0] && <path d={rodLight[0]} fill="none" stroke={glint('#D5E2EB')} strokeWidth={0.72} strokeLinecap="round" opacity={far ? 0.3 : 0.58}>{animate('rod', 'light')}</path>}
      {/* Prensa-gaxeta/gland independente, abraçando a saída da haste. */}
      <path d={gland[0]} fill={bodyFill} stroke={edge} strokeWidth={1.2} paintOrder="stroke">{animate('gland', 'd')}</path>
      {glandLight[0] && <path d={glandLight[0]} fill="none" stroke={glint('#C1CED8')} strokeWidth={0.65} opacity={far ? 0.2 : 0.4}>{animate('gland', 'light')}</path>}
      {eye('rodEye')}
    </g>
  )
}

// band: a faixa cuja passada a pata usa.
export type ToeDrive = { limb: Limb; phase: number; toe: number; band: number; motion?: DrawMotion }
// Ângulos do dedo ao longo do ciclo, no relógio das patas; nada com a pata parada, deitada ou sem força.
export function useToe(drive: ToeDrive) {
  const clock = useContext(ClockContext)
  const { cycle, step } = useContext(GaitContext)
  const { phase, band, motion } = drive
  if (!motion?.enabled || STILL || (motion.poses?.length ?? 0) < 2) return undefined
  return { dur: `${cycle}s`, begin: clock.run('walk', cycle), angles: toeAngles(drive.limb, drive.toe, phase, AMPLITUDE[band], step) }
}
export const turning = (values: string[], { dur, begin }: { dur: string; begin: string }, type: 'rotate' | 'translate') => (
  <animateTransform key={`${type}${dur}`} attributeName="transform" type={type} values={values.join(';')} dur={dur} begin={begin} repeatCount="indefinite" />
)
export function Toe({ base, drive, children }: { base: Pt; drive: ToeDrive; children: ReactNode }) {
  const flex = useToe(drive)
  return <g>{flex && turning(flex.angles.map((d) => `${num(d)} ${pt(base)}`), flex, 'rotate')}{children}</g>
}

/**
 * Pescoço que perdeu o que o sustentava (DragonLook.sag), em graus em volta da raiz ao longo de um ciclo: a cabeça
 * cede devagar, escorrega acelerando como quem cai, é segura com um tranco e volta a subir. Bem
 * amostrado, para o ciclo e a troca de faixa (que parte do quadro mais próximo) não darem saltos.
 */
const easeIn = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
export const NECK_SAG = samples(48).map((u) => {
  const creep = u < 0.55 ? easeIn(u / 0.55) : easeIn((1 - u) / 0.3)
  const slip = u < 0.55 ? 0 : u < 0.63 ? ((u - 0.55) / 0.08) ** 2 : u < 0.7 ? 1 - 0.12 * Math.sin((Math.PI * (u - 0.63)) / 0.07) : easeIn((1 - u) / 0.3)
  return -10 - 3 * creep - 12 * slip
})

// ——— Peças no corpo e no chão ———

export const HEAD_SLOTS = new Set(['head', 'jaw'])


// Onde fica, no desenho todo, o sistema de cada parte em pé: cabeça (o HEAD_FIT do Dragon), vértebras da cauda e as
// partes do lado de lá, deslocadas como no Dragon.
const OFFSET: Record<string, Pt> = { farFront: [24, -3], farHind: [32, -4], farWing: FAR_WING_OFFSET }
const placeOf = (slot: string) => {
  if (HEAD_SLOTS.has(slot)) return { tf: HEAD_FIT, map: ([x, y]: Pt): Pt => [(x - 284) * 0.72 + 272, (y - 104) * 0.72 + 92], rot: 0, k: 0.72 }
  const tail = /^tail(\d)$/.exec(slot)
  if (tail) {
    const k = Number(tail[1])
    return { tf: `translate(${pt(TAIL_REST[k])}) rotate(${num(TAIL_PITCH[k])})`, map: (p: Pt) => add(TAIL_REST[k], turn(p, TAIL_PITCH[k])), rot: TAIL_PITCH[k], k: 1 }
  }
  const o = OFFSET[slot.replace(/-?\d$/, '')] ?? [0, 0]
  return { tf: `translate(${pt(o)})`, map: (p: Pt) => add(p, o), rot: 0, k: 1 }
}

export const GROUND = 306
type Spot = { tf: string; c: Pt; rot: number; k: number }

/**
 * Parte que está virada (data-turning, em graus): as peças do DOM seguem de perfil, escondidas, e saem de onde o giro as
 * mostra, achatadas em volta do eixo dela. data-rest traz quanto do giro ela acompanha e um ponto do eixo.
 */
const turnedAt = (el: Element | undefined, root: DOMMatrix) => {
  const [rest, yaw] = [el?.closest<SVGGElement>('[data-rest]'), el?.closest('[data-turning]')?.getAttribute('data-turning')]
  if (!rest || !yaw) return new DOMMatrix()
  const [share, x, y] = (rest.getAttribute('data-rest') ?? '').split(' ').map(Number)
  const cos = Math.cos((Number(yaw) * share * Math.PI) / 180)
  const squash = Math.max(0.35, Math.abs(cos)) * (cos < 0 ? -1 : 1)
  return new DOMMatrix([squash, 0, 0, 1, new DOMPoint(x, y).matrixTransform(root.inverse().multiply(rest.getScreenCTM() as DOMMatrix)).x * (1 - squash), 0])
}

export type Kit = { draw: (slot: string, n: number, upTo?: number, motion?: DrawMotion, pick?: (p: Piece, mark?: boolean) => boolean, lost?: number) => ReactNode; Pile: (props: { pieces: Piece[]; n: number; speed?: number }) => ReactNode; index: Map<Piece, number> }
/**
 * Peças de um dragão, na ordem do desenho (do fundo para a frente): draw desenha as de uma parte e Pile as que caem.
 * Mark é o que fica, até a derrota, onde uma peça saiu (faíscas, vapor), ou só por um instante (brief); burst, o estouro de uma peça ao se soltar.
 */
export function pieceKit(pieces: Piece[], { steps, pile, Mark, burst }: { steps: number; pile: string; Mark: ComponentType<{ at: Pt; seed: number; brief?: boolean }>; burst?: (p: Piece, delay: number) => ReactNode }): Kit {
  const INDEX = new Map(pieces.map((p, i) => [p, i]))
  const BY_SLOT = new Map<string, Piece[]>()
  pieces.forEach((p) => BY_SLOT.set(p.slot, [...(BY_SLOT.get(p.slot) ?? []), p]))
  // Peças no corpo agora, para as que caem partirem de onde estão (ver placed).
  const LIVE = new Map<Piece, SVGGElement>()
  // Peças da parte que ainda estão no corpo (from > upTo) e, por cima, as faíscas de onde as outras saíram, enquanto a
  // parte tiver corpo e ele não estiver derrotado. pick escolhe entre as peças da parte
  // e, com mark, entre as faíscas. Com lost, só marcam, e por um instante, as peças que caíram depois desse degrau.
  const draw = (slot: string, n: number, upTo = n, motion?: DrawMotion, pick: (p: Piece, mark?: boolean) => boolean = () => true, lost?: number) => {
    const all = BY_SLOT.get(slot) ?? []
    const brief = lost !== undefined
    const marked = all.filter((p) => p.from <= upTo && pick(p, true) && (brief ? p.from > lost && (p.spark || p.kind === 'armor') : p.spark))
    const alive = n < steps && all.some((p) => p.kind === 'frame' && p.from > upTo)
    return (
      <>
        {all.filter((p) => p.from > upTo && pick(p)).map((p) => <g key={INDEX.get(p)} ref={(el) => (el ? LIVE.set(p, el) : LIVE.delete(p))}>{p.draw(n, motion)}</g>)}
        {alive && !STILL && marked.map((p) => <Mark key={`s${INDEX.get(p)}${brief}`} at={p.spark ?? p.c} seed={INDEX.get(p) ?? 0} brief={brief} />)}
      </>
    )
  }

  /**
   * Onde a peça está ao cair: a matriz dela no desenho, lida ainda no corpo (o DOM é o do degrau anterior quando a pilha
   * monta), com a pose, a inclinação e o passo daquele instante; sem ela, a pose em pé (placeOf).
   */
  const placed = (p: Piece): Spot => {
    // As asas o Dragon desenha sozinho: a peça vai no sistema da asa que ele marca.
    const el = LIVE.get(p) ?? (LIVE.values().next().value?.closest('svg.dragon')?.querySelector<SVGGElement>(`[data-wing="${p.slot}"]`) ?? undefined)
    const root = el?.closest<SVGSVGElement>('svg.dragon')?.getScreenCTM()
    const own = el?.getScreenCTM()
    if (root && own) {
      const m = turnedAt(el, root).multiply(root.inverse()).multiply(own)
      const [ux, uy] = polar(1, p.axis)
      return { tf: `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(' ')})`, c: [m.a * p.c[0] + m.c * p.c[1] + m.e, m.b * p.c[0] + m.d * p.c[1] + m.f], rot: (Math.atan2(m.b * ux + m.d * uy, m.a * ux + m.c * uy) * 180) / Math.PI - p.axis, k: Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) }
    }
    const { tf, map, rot, k } = placeOf(p.slot)
    return { tf: `translate(-24 0) ${tf}`, c: add(map(p.c), [-24, 0]), rot, k }
  }

  /**
   * Peças caindo de onde estão até o chão, girando até deitar e quicando (o BoneDragon.css anima, com as classes do dragão de
   * ossos); a que estoura solta o burst da aparência. Soltas em vida (speed), correm
   * para trás com o chão e somem; paradas, ficam no chão. A pilha pode crescer: cada peça nova lê o lugar ao entrar e só
   * ela cai, as outras seguem deitadas.
   */
  function Pile({ pieces, n, speed }: { pieces: Piece[]; n: number; speed?: number }) {
    const [spots] = useState(() => new Map<Piece, Spot>())
    ;[...spots.keys()].filter((p) => !pieces.includes(p)).forEach((p) => spots.delete(p))
    pieces.forEach((p) => spots.has(p) || spots.set(p, placed(p)))
    return (
      <g className={pile}>
        {pieces.map((p) => {
          const i = INDEX.get(p) ?? 0
          const { tf, c: [cx, cy], rot, k } = spots.get(p) as Spot
          const a = (((p.axis + rot) % 180) + 180) % 180
          const dy = Math.max(0, GROUND - p.w * k - cy)
          const dur = 0.35 + Math.sqrt(dy) / 22
          const delay = noise(i + 3) * 0.6
          const style = { transformOrigin: `${num(cx)}px ${num(cy)}px`, '--dx': `${num((noise(i + 1) - 0.5) * 90)}px`, '--dy': `${num(dy)}px`, '--turn': `${num((a <= 90 ? -a : 180 - a) + (noise(i + 7) - 0.5) * 14)}deg`, '--dur': `${num(dur)}s`, '--delay': `${num(delay)}s` } as CSSProperties
          const mark = !STILL && burst?.(p, delay)
          const blast = mark && <g transform={`translate(${num(cx)} ${num(cy)})`}>{mark}</g>
          // data-w e data-kind: o tamanho e o tipo da peça, para o som do pouso (CyberDragon).
          const piece = <g className="bone-fall" style={style} data-w={p.w} data-kind={p.kind}><g transform={tf}>{p.draw(n)}</g></g>
          if (!speed) return <g key={i}>{blast}{piece}</g>
          return <g key={i} className="bone-slide" style={{ '--slide': `${num(speed * 1.6)}px`, '--start': `${num(delay + dur + 0.2)}s` } as CSSProperties}>{blast}{piece}</g>
        })}
      </g>
    )
  }
  return { draw, Pile, index: INDEX }
}
