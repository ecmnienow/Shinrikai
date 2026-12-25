import { add, angleOf, dist, noise, polar, type Pt } from '../../battle/art'
import { WATER } from '../../scenes/shiratani/layout'
import { clamp, cos, lerp, mixPt, p2, plateau, ramp, ring, sin, smooth, type Pen } from '../body/kin'
import { settled, type Band } from '../body/pose'
import { toSkull } from '../face/skull'
import { headToBody, type Frame } from '../nure/strands'
import type { Act } from './gestures'
import { HEAD_X } from './look'

/*
 * Cabeleira da yamahime, mais comprida que ela: sai da nuca, desce pelas costas, deita no alto da pedra, escorre pela quina
 * da direita e boia no riacho, rio abaixo. É o que ela tem de yōkai. Revelada, parte das mechas se ergue sozinha num leque
 * atrás dela e serpenteia, afinando até abrir em fios; no bote, três disparam por cima da cabeça até o aluno e bebem (as
 * pontas avermelham e o sangue sobe por elas em pulsos; censurada, é o ki dele, uma luz fria). A partir de 50% as mechas
 * erguidas estrangulam em nós, e a 25% duas foram cortadas pelo ramo: os pedaços caem pelos lados dela, um encalha junto da
 * pedra e o outro a corrente leva. Calada, tudo volta para a água.
 *
 * Tudo no espaço do cenário: só a raiz acompanha a cabeça e o tronco, que o rig gira em volta da cintura.
 */
const WAIST: Pt = [362, 192]
/** Ponto do espaço da cabeça dela levado ao do tronco: headToBody põe a cabeça em x 350. */
const recede = ([x, y]: Pt): Pt => [x + (HEAD_X - 350) / 1.14, y]
export const onBody = (p: Pt, tilt: number) => headToBody(recede(p), tilt)
/** Assenta no crânio dela as raízes do cabelo da Nure-onna: só a altura muda, senão a nuca cresce com a massa solta das costas. */
export const seat = ([x, y]: Pt) => recede([x, toSkull([x, y])[1]])
const turnAt = (c: Pt, q: Pt, deg: number) => add(c, polar(dist(c, q), angleOf(c, q) + deg))
const NODES = 36
const COUNT = 9
/** Até onde o leque sobe: a borda da copa, no alto do quadro. */
const TOP = 14
/** Para onde fica a luz da tarde, que acende um lado de cada mecha: em cima, à esquerda. */
const LIGHT: Pt = [-0.6, -0.8]

/**
 * Onde a mecha i deita: pelas costas, pelo alto da pedra atrás do quadril (a borda de trás fica em y 221 a 235, o lábio da
 * frente em 244 a 247), e despenca pela quina da direita, por baixo de onde acabam as mechas de trás do rig (que deitam numa
 * reta só e passam da pedra), e rio abaixo.
 */
const BEDS: Pt[][] = Array.from({ length: COUNT }, (_, i) => [
  [388 + 2 * i, 160],
  [398 + 3 * i, 231 + 0.5 * i],
  [430 + 3 * i, 233 + 0.5 * i],
  [456 + 2.4 * i, 235 + 0.5 * i],
  [474 + 1.8 * i, 243 + 0.6 * i],
  [482 + 1.4 * i, 258],
  [486 + i, 276],
  [489 + 0.9 * i, WATER],
  [516 + 6 * i, WATER + 4 + 1.4 * i],
  [558 + 9 * i, WATER + 9 + 2 * i],
  [602 + 10 * i, WATER + 12 + 2 * i],
])
/** Raiz na nuca, no espaço da cabeça; o rumo do leque (graus, -90 para cima), a largura e quanto do leito a mecha alcança. */
const ROOTS = Array.from({ length: COUNT }, (_, i) => ({
  root: [372 + 1.4 * i, 68.6 + 1.8 * i] as Pt,
  fan: -160 + (136 * i) / (COUNT - 1) + 8 * (noise(i * 3.1) - 0.5),
  reach: 150 + 40 * noise(i * 5.7 + 2),
  width: 5.4 + 3 * noise(i * 2.3 + 1),
  bed: 0.74 + 0.26 * noise(i * 7.9 + 4),
  seed: i * 13.7,
  tone: ([0, 1, 2, 0, 1, 2, 1, 0, 2] as const)[i],
}))
/** Tom de cada mecha do leque e a ordem de pintura: as do meio, que vão para trás da cabeça, primeiro. */
export const FAN_TONES = ROOTS.map(({ tone }) => tone)
export const FAN_ORDER = ROOTS.map((_, i) => i).sort((a, b) => Math.abs(cos(ROOTS[a].fan)) - Math.abs(cos(ROOTS[b].fan)))
// Ordem em que as mechas se erguem e quantas ficam no ar em cada faixa (a 25% duas foram cortadas e as erguidas são menos).
const RISE = [4, 1, 6, 2, 7, 0, 5, 3, 8]
const LIFTED = [4, 6, 7, 5, 0]
const CUT = [2, 6]
const CUT_AT = 0.5
const WRITHE = [18, 24, 30, 16, 0]
// Nós de cada faixa: onde a mecha estrangula.
const KNOTS = [[], [], [0.46], [0.34, 0.62], []]

/** Reamostra uma linha quebrada em n pontos igualmente espaçados, de 0 a share do comprimento. */
function resample(line: Pt[], n: number, share = 1): Pt[] {
  const lengths = line.slice(1).map((p, k) => dist(line[k], p))
  const total = lengths.reduce((a, b) => a + b, 0) * share
  return Array.from({ length: n }, (_, j) => {
    let left = (total * j) / (n - 1)
    let k = 0
    while (k < lengths.length - 1 && left > lengths[k]) left -= lengths[k++]
    return mixPt(line[k], line[k + 1], clamp(left / (lengths[k] || 1)))
  })
}
const normalAt = (p: Pt[], k: number): Pt => {
  const [a, b] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]]
  const len = dist(a, b) || 1
  return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
}
const offset = (p: Pt[], w: number[], v: number) => p.map((q, k): Pt => {
  const n = normalAt(p, k)
  return [q[0] + n[0] * w[k] * v, q[1] + n[1] * w[k] * v]
})
const curve = (p: Pt[]) => `M${p2(p[0])}${smooth(p)}`
/** Fita fechada em volta da linha, de largura w para cada lado. */
const ribbon = (p: Pt[], w: number[]) => {
  const back = offset(p, w, -1).reverse()
  const front = offset(p, w, 1)
  return `M${p2(front[0])}${smooth(front)}L${p2(back[0])}${smooth(back)}Z`
}
/** A meia largura com sinal: positiva quando o lado +1 da mecha está virado para a luz, negativa quando é o -1. */
const toLight = (p: Pt[], w: number[]) => w.map((v, k) => {
  const n = normalAt(p, k)
  return v * clamp(3 * (n[0] * LIGHT[0] + n[1] * LIGHT[1]), -1, 1)
})
/** Cabelo seco e pesado: cheio até perto do fim e afinando só no último quinto; blunt deixa a ponta cortada reta. */
const girth = (u: number, w: number, blunt = false) => w * (0.5 + 0.5 * ramp(u, 0, 0.08)) * (1 - 0.3 * u) * (blunt ? 1 : Math.max(0.08, 1 - ramp(u, 0.8, 1)))
/** No ar a mecha afina da nuca à ponta, onde some aberta em fios. */
const aloft = (u: number, w: number) => 0.78 * w * (0.55 + 0.45 * ramp(u, 0, 0.1)) * (1 - u) ** 0.85 * (1 - ramp(u, 0.72, 0.97))

type Strokes = { fill: [string, string, string]; lit: string; groove: string; sheen: string; gleam: string }
const empty = (): Strokes => ({ fill: ['', '', ''], lit: '', groove: '', sheen: '', gleam: '' })
/**
 * Pinta uma mecha: o corpo, dois sulcos, o brilho comprido e o curto do lado onde a tarde bate e, no ar, a faixa clara
 * desse lado, que dá o volume.
 */
function lay(out: Strokes, p: Pt[], w: number[], tone: 0 | 1 | 2, seed: number, aired = false) {
  out.fill[tone] += ribbon(p, w)
  const lit = toLight(p, w)
  const cut = (q: Pt[], from: number, to: number) => q.slice(Math.floor(from * (p.length - 1)), Math.ceil(to * (p.length - 1)) + 1)
  const strand = (v: number, from: number, to: number, side = w) => curve(cut(offset(p, side, v), from, to))
  out.groove += strand(-0.4 + 0.1 * noise(seed), 0.04, 0.92) + strand(0.35, 0.1, 0.8)
  out.sheen += strand(0.2, 0.06, 0.7, lit)
  out.gleam += strand(0.45, 0.12 + 0.1 * noise(seed + 1), 0.3 + 0.1 * noise(seed + 2), lit)
  if (!aired) return
  const [inner, outer] = [cut(offset(p, lit, 0.1), 0.04, 0.8), cut(offset(p, lit, 0.8), 0.04, 0.8).reverse()]
  out.lit += `M${p2(inner[0])}${smooth(inner)}L${p2(outer[0])}${smooth(outer)}Z`
}

/**
 * A ponta que se abre em fios: cada um sai de dentro da mecha em from, se afasta dos vizinhos conforme open, ondula por
 * conta própria e afina até sumir, uns mais curtos que os outros.
 */
function fray(p: Pt[], w: number[], seed: number, open: number, from = 0.62) {
  const [k0, last] = [Math.round(from * (p.length - 1)), p.length - 1]
  return Array.from({ length: 6 }, (_, j) => {
    const v = (j - 2.5) / 3.2 + 0.14 * (noise(seed + j) - 0.5)
    const line = p.slice(k0, last + 1 - Math.round(2.4 * noise(seed + j + 3))).map((q, m): Pt => {
      const f = m / (last - k0)
      const n = normalAt(p, k0 + m)
      const off = w[k0] * v + open * f ** 1.5 * (5 * v + 1.4 * Math.sin(4 * f + seed + j))
      return [q[0] + n[0] * off, q[1] + n[1] * off]
    })
    return { line, width: line.map((_, m) => (0.32 + 0.24 * noise(seed + j + 9)) * (1 - m / line.length) ** 0.8 + 0.05) }
  })
}

/** O que se pinta de uma mecha solta no ar (as do leque e os pedaços cortados), cada uma no seu grupo, para a de trás não riscar a da frente. */
type Hank = { fibers: string; body: string; lit: string; groove: string; crest: string; tips: string; ends: string }
const hankOf = (): Hank => ({ fibers: '', body: '', lit: '', groove: '', crest: '', tips: '', ends: '' })
// Fios de dentro da mecha: [lado, de onde, até onde], em fração da meia largura e do comprimento.
const STRANDS: [number, number, number][] = [[-0.62, 0.04, 0.72], [-0.24, 0.12, 0.88], [0.14, 0.02, 0.8], [0.5, 0.18, 0.92], [0.78, 0.3, 0.62]]
/**
 * Mecha no ar, sem contorno: o corpo afina até a ponta, os fios de dentro correm ao comprido e se juntam onde ela estrangula
 * num nó, a faixa clara e o brilho ficam do lado da tarde, e uns fios se soltam das bordas ao longo dela.
 */
function hank(out: Hank, p: Pt[], w: number[], seed: number) {
  const last = p.length - 1
  const span = (q: Pt[], from: number, to: number) => q.slice(Math.round(from * last), Math.round(to * last) + 1)
  out.body += ribbon(p, w)
  const lw = toLight(p, w)
  // A faixa clara fecha em ponta antes do fim do corpo, para não acabar num degrau.
  const fading = lw.map((v, k) => v * lerp(0.8, 0.15, ramp(k / last, 0.55, 0.85)))
  const [inner, outer] = [span(offset(p, lw, 0.1), 0.04, 0.85), span(offset(p, fading, 1), 0.04, 0.85).reverse()]
  out.lit += `M${p2(inner[0])}${smooth(inner)}L${p2(outer[0])}${smooth(outer)}Z`
  STRANDS.forEach(([v, from, to], j) => {
    const weave = w.map((x, k) => x * (v + 0.12 * Math.sin((7 * k) / last + seed + j)))
    out.groove += curve(span(offset(p, weave, 1), from, to))
  })
  out.crest += curve(span(offset(p, lw, 0.45), 0.06, 0.72)) + curve(span(offset(p, lw, 0.72), 0.2 + 0.1 * noise(seed), 0.46))
  for (let j = 0; j < 5; j++) {
    const k0 = Math.round((0.16 + 0.12 * j + 0.05 * noise(seed + j)) * last)
    const side = j % 2 ? 1 : -1
    const line = p.slice(k0, Math.min(last, k0 + Math.round((0.16 + 0.1 * noise(seed + j + 5)) * last)) + 1).map((q, m, all): Pt => {
      const n = normalAt(p, k0 + m)
      const off = side * (0.8 * w[k0 + m] + 5 * (m / Math.max(1, all.length - 1)) ** 1.6)
      return [q[0] + n[0] * off, q[1] + n[1] * off]
    })
    out.fibers += ribbon(line, line.map((_, m) => 0.32 * (1 - m / line.length) + 0.05))
  }
}
/** Ponta aberta em fios, que já beberam: os fios entram no corpo da mecha e a cor de sangue (ou da luz fria) fica neles. */
function frayed(out: Hank, p: Pt[], w: number[], seed: number, open: number, from?: number) {
  fray(p, w, seed, open, from).forEach(({ line, width }, j) => {
    out.fibers += ribbon(line, width)
    if (j % 2) out.crest += curve(line.slice(0, -2))
    out.tips += ribbon(line.slice(2 + ((j * 3) % 4)), width.slice(2 + ((j * 3) % 4)))
  })
}
/** Corte reto do ramo em p[k]: a borda de luz e os tocos desiguais que passam dela, para o lado dir (1 adiante, -1 atrás). */
function severed(out: Hank, p: Pt[], w: number[], k: number, dir: number, seed: number) {
  const n = normalAt(p, k)
  out.ends += curve([offset(p, w, -1)[k], offset(p, w, 1)[k]])
  out.fibers += Array.from({ length: 7 }, (_, j) => {
    const v = (j - 3) / 3.6 + 0.1 * (noise(seed + j) - 0.5)
    const base: Pt = [p[k][0] + n[0] * w[k] * v, p[k][1] + n[1] * w[k] * v]
    const [len, splay] = [dir * (0.4 + 2.8 * noise(seed + j * 2.7) ** 2), 0.5 * v + 0.3 * (noise(seed + j * 4.1) - 0.5)]
    return ribbon([base, [base[0] + (n[1] + n[0] * splay) * len, base[1] + (n[1] * splay - n[0]) * len]], [0.3, 0.05])
  }).join('')
}
/** Largura da mecha nos nós: estrangula em cada um e incha um pouco dos dois lados. */
const pinch = (u: number, knots: number[], tight: number) => knots.reduce((k, c) => {
  const d = Math.abs(u - c)
  return k * (1 + tight * (0.28 * Math.exp(-(((d - 0.075) / 0.035) ** 2)) - 0.72 * Math.exp(-((d / 0.035) ** 2))))
}, 1)

/** Quanto a mecha i está erguida numa faixa: nada na isca e calada. */
const liftOf = ({ s, lure }: Band, i: number) => (lure ? 0 : RISE.indexOf(i) < LIFTED[s] ? 1 : 0)

/** Raiz da mecha no cenário, com a cabeça e o tronco do quadro. */
const rootOf = (head: Pt, frame: Frame) => turnAt(WAIST, onBody(head, frame.head), frame.sway)

function bedLine(i: number, root: Pt, t: number, share: number) {
  const p = resample([root, ...BEDS[i]], NODES, share)
  // Na água o cabelo ondula de lado e vai e volta com a corrente; na pedra fica quieto.
  return p.map(([x, y], k): Pt => {
    const wet = ramp(y, WATER - 4, WATER + 6)
    const u = k / (NODES - 1)
    return [x + wet * 3 * Math.sin(t * 0.42 + ROOTS[i].seed + u * 2), y + wet * 1.8 * Math.sin(t * 1.1 - x * 0.06 + ROOTS[i].seed)]
  })
}

/**
 * Mecha erguida: sobe no rumo do leque, abre para fora e enrola a ponta como gavinha, serpenteando. As do meio vão para trás
 * da cabeça e a distância as encurta; cortada, é a primeira metade da mesma curva.
 */
function fanLine(i: number, root: Pt, act: Act, t: number, share: number) {
  const { fan, reach, seed } = ROOTS[i]
  const { s, marks } = act
  const writhe = WRITHE[Math.min(s, 4)]
  const out = i < COUNT / 2 ? -1 : 1
  // O ramo do aluno espanta o leque para trás, e ele volta serpenteando.
  const flinch = 26 * ring(t - marks.hit - 0.25, 0.9, 1.6)
  const step = (reach * (0.45 + 0.55 * Math.abs(cos(fan))) * share) / (NODES - 1)
  let [x, y] = root
  const p = Array.from({ length: NODES }, (_, k): Pt => {
    const u = (k / (NODES - 1)) * share
    if (k > 0) {
      const a = fan + out * (30 * u + 70 * ramp(u, 0.5, 1)) + writhe * u * Math.sin(t * 1.7 - 7 * u + seed) + 0.5 * writhe * u * Math.sin(t * 2.9 - 13 * u + seed * 1.3) + flinch * u
      x += cos(a) * step
      y += sin(a) * step
    }
    return [x, y]
  })
  // A que subiria acima da copa vai mais para trás, e a distância a baixa: nada se achata contra a borda do quadro.
  const top = Math.min(...p.map(([, y]) => y))
  const squeeze = top < TOP ? (root[1] - TOP) / (root[1] - top) : 1
  return p.map(([x, y]): Pt => [x, root[1] + (y - root[1]) * squeeze])
}

/** Mechas do bote: [ponto de controle 1, ponto de controle 2, ponta] de cada uma, e a que rasteja na água na isca. */
const LASHES: [Pt, Pt, Pt][] = [[[372, 8], [214, 24], [42, 132]], [[352, 14], [196, 56], [34, 178]], [[396, 22], [244, 82], [52, 222]]]
const CREEP: [Pt, Pt, Pt] = [[440, WATER + 16], [240, WATER + 22], [46, WATER + 8]]
const bezier = (a: Pt, [b, c, d]: [Pt, Pt, Pt], u: number): Pt => {
  const v = 1 - u
  return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]
}

/** Pinta as mechas que disparam no bote: crescem, bebem e voltam. */
function drawLashes(ink: Pen, act: Act, t: number, roots: Pt[]) {
  const since = t - act.marks.attack
  const lure = act.lure
  const reach = act.s < 4 ? ramp(since, 0.08, lure ? 0.9 : 0.42) - ramp(since, lure ? 1.7 : 1.25, lure ? 2.4 : 1.9) : 0
  if (reach <= 0.01) {
    paint(ink, 'lash', empty())
    ink.d('lash.tip', '')
    ink.d('lash.pulse', '')
    return
  }
  const drink = plateau(since, lure ? 0.9 : 0.42, lure ? 1.1 : 0.6, lure ? 1.7 : 1.2, lure ? 2 : 1.5)
  const out = empty()
  let [tip, pulse] = ['', '']
  const routes: [Pt, [Pt, Pt, Pt]][] = lure ? [[[498, WATER + 2], CREEP]] : LASHES.map((c, k) => [roots[RISE[k]], c])
  routes.forEach(([root, ctrl], k) => {
    const p = Array.from({ length: NODES }, (_, j) => {
      const u = (reach * j) / (NODES - 1)
      const [x, y] = bezier(root, ctrl, u)
      // Chicoteia enquanto cresce e assenta quando a ponta chega.
      const whip = (lure ? 3 : 9) * (1 - drink) * Math.sin(u * 14 - since * 18 + k * 2)
      return [x, y + whip * Math.sin(u * Math.PI)] as Pt
    })
    const w = p.map((_, j) => (lure ? 4.4 : 4.2 - 0.6 * k) * (1 - 0.6 * (j / (NODES - 1))) * (1 - 0.8 * ramp(j / (NODES - 1), 0.74, 1)))
    const tone = ([2, 1, 0] as const)[k]
    lay(out, p, w, tone, 400 + k * 9, true)
    // A ponta que bebeu é a que se abriu em fios; os goles sobem por dentro da mecha até a cabeça, como um risco de luz que
    // corre, em vez de contas.
    fray(p, w, 400 + k * 9, reach).forEach(({ line, width }, j) => {
      out.fill[tone] += ribbon(line, width)
      tip += ribbon(line.slice(1 + (j % 3)), width.slice(1 + (j % 3)))
    })
    for (let n = 0; n < 3 && drink > 0.2; n++) {
      const c = (1 - ((since * 1.3 + n / 3) % 1)) * (NODES - 1)
      const lens = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map((d) => {
        const x = clamp(c + d, 0, NODES - 1.001)
        const j = Math.floor(x)
        return { q: mixPt(p[j], p[j + 1], x - j), half: lerp(w[j], w[j + 1], x - j) }
      })
      pulse += ribbon(lens.map(({ q }) => q), lens.map(({ half }, m) => half * 0.8 * drink * Math.sin((Math.PI * m) / 6)))
    }
  })
  paint(ink, 'lash', out)
  ink.d('lash.tip', tip)
  ink.fade('lash.tip', 0.3 + 0.7 * ramp(since, 0.4, 1))
  ink.d('lash.pulse', pulse)
}

/**
 * Os pedaços que o ramo cortou despencam por trás dela, pendendo do corte e girando devagar, e pousam na água pelos lados,
 * longe das pernas: ali ficam, boiando abertos e ondulando, até a cura (quando somem) ou a derrota. [de onde cai, onde
 * pousa, rumo deitado na água]
 */
const PIECES: [Pt, Pt, number][] = [[[327, 60], [262, WATER + 10], 172], [[406, 66], [446, WATER + 10], 6]]
function drawDrift(ink: Pen, act: Act, t: number) {
  const since = t - act.marks.worse
  const kept = act.s === 3 || (act.from.s === 3 && (act.s === 4 || t - act.marks.better < 1))
  PIECES.forEach(([from, to, lie], k) => {
    const out = hankOf()
    if (kept && since >= 0) {
      const { reach, width, seed } = ROOTS[CUT[k]]
      // Caindo, pende quase a prumo; na água deita, se espalha e ondula, e os fios se abrem desde o meio.
      const [fall, float] = [clamp(since / 1.1) ** 2, ramp(since, 0.9, 1.4)]
      const base = lerp(100 + 20 * Math.sin(since * 2.2 + k), lie, float)
      const step = (reach * (1 - CUT_AT) * 0.8) / (NODES - 1)
      let [px, py] = [0, 0]
      const line = Array.from({ length: NODES }, (_, j): Pt => {
        if (j > 0) {
          const a = base + lerp(14, 34, float) * Math.sin((5 * j) / (NODES - 1) + since * 1.6 + seed)
          px += cos(a) * step
          py += sin(a) * step * lerp(1, 0.5, float)
        }
        return [px, py]
      })
      const mid = line[NODES >> 1]
      const [cx, cy] = [lerp(from[0], to[0], fall) + 6 * Math.sin(since * 3 + k) * (1 - fall), lerp(from[1], to[1], fall) + 0.8 * float * Math.sin(since * 1.3 + k)]
      const p = line.map(([a, b]): Pt => [cx + a - mid[0], cy + b - mid[1]])
      const w = p.map((_, j) => aloft(CUT_AT + (1 - CUT_AT) * (j / (NODES - 1)), width) * lerp(1, 1.5, float))
      hank(out, p, w, seed)
      severed(out, p, w, 0, -1, seed)
      frayed(out, p, w, seed, lerp(1, 2.4, float), lerp(0.62, 0.3, float))
    }
    Object.entries(out).forEach(([key, d]) => ink.d(`drift.${k}.${key}`, d))
    ink.fade(`drift.${k}`, act.s < 3 ? 1 - ramp(t - act.marks.better, 0, 1) : 1)
  })
}

/** Pinta a cabeleira longa; frame é o do tronco e da cabeça, do cabelo da Nure-onna. */
export function drawTresses(ink: Pen, act: Act, t: number, frame: Frame) {
  const back = empty()
  const passed = settled(act.marks, t, 1.3)
  const roots = ROOTS.map(({ root }) => rootOf(root, frame))
  // Nas mechas que caçam (Kumamoto), a partir de 50%: a mecha estrangula em nó quando a faixa chega e solta na cura.
  const tied = KNOTS[act.s].length > 0
  const knots = tied ? KNOTS[act.s] : KNOTS[act.from.s]
  const tight = tied ? passed : 1 - passed
  ROOTS.forEach(({ width, bed, seed, tone }, i) => {
    const out = hankOf()
    const rise = lerp(liftOf(act.from, i), liftOf(act, i), clamp(passed * 1.4 - 0.05 * RISE.indexOf(i)))
    // Cortada a 25%, a mecha erguida termina no meio, reta; deitada, a ponta cortada fica na água.
    const cut = !act.lure && act.s === 3 && CUT.includes(i)
    const share = cut ? CUT_AT : 1
    const lying = bedLine(i, roots[i], t, bed * (cut ? 0.85 : 1))
    const lifted = rise > 0 ? fanLine(i, roots[i], act, t, share) : lying
    const p = lying.map((q, k) => mixPt(q, lifted[k], rise * ramp(k / (NODES - 1), 0, 0.15 + 0.5 * (1 - rise))))
    // Deitada, o peso a mantém cheia; no ar afina desde a nuca, como cabelo de verdade.
    const w = p.map((_, k) => {
      const u = (k / (NODES - 1)) * share
      return lerp(girth(k / (NODES - 1), width, cut && rise > 0.5), aloft(u, width) * pinch(u, knots, tight), rise)
    })
    if (rise <= 0.5) {
      lay(back, p, w, tone, seed)
    } else {
      hank(out, p, w, seed)
      if (cut) severed(out, p, w, NODES - 1, 1, seed)
      else frayed(out, p, w, seed, ramp(rise, 0.5, 1))
    }
    Object.entries(out).forEach(([key, d]) => ink.d(`fan.${i}.${key}`, d))
  })
  paint(ink, 'tresses', back)
  drawLashes(ink, act, t, roots)
  drawDrift(ink, act, t)
}

function paint(ink: Pen, key: string, { fill, lit, groove, sheen, gleam }: Strokes) {
  fill.forEach((d, k) => ink.d(`${key}.${k}`, d))
  ink.d(`${key}.lit`, lit)
  ink.d(`${key}.groove`, groove)
  ink.d(`${key}.sheen`, sheen)
  ink.d(`${key}.gleam`, gleam)
}

