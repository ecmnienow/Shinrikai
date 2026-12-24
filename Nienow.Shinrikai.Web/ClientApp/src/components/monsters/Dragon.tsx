import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject, type SVGProps } from 'react'
import { add, angleOf, at, curveOf, DefsScope, dist, frame, ik, noise, num, pathOf, polar, pt, samples, scoped, stageOf, STILL, useDef, useScope, wrap, type Pt, type Shape } from '../battle/art'
import './shared.css'

export { stageOf }

/** Evento da última correção: golpe do aluno (acertos) ou ataque do dragão (erros). */
/**
 * Item corrigido que a criatura pode mostrar, de qualquer modalidade de estudo (palavra, kanji, gramática): o texto
 * em japonês, a leitura em kana quando ele tem kanji e o significado.
 */
export interface StudyCard {
  text: string
  reading?: string
  meaning?: string
}

export interface DragonEvent {
  kind: 'hit' | 'attack'
  /** Muda a cada correção, para a animação repetir mesmo com o mesmo tipo. */
  id: number
  /** Itens acertados e errados nesta correção; os atalhos do professor não trazem nenhum. */
  right?: StudyCard[]
  wrong?: StudyCard[]
}

type Edge = (t: number, out: number) => Pt
// lit, sheen e glow: tom do miolo claro, do brilho e a força dele (os das penas, frios e com a raque à vista; sem eles,
// ficam os das escamas).
export type Field = { rims: string; glints: string; light: string; dark: string; lit?: string; sheen?: string; glow?: number }
/**
 * Pata articulada, de perfil. rest: juntas em pé (ombro ou quadril, cotovelo ou joelho, punho ou jarrete, nó dos dedos
 * e ponta dos dedos); half: meia largura da pele em cada junta até o nó dos dedos; bulge: músculo no meio de cada
 * osso; digits e claws: dedos (base, ponta) e garras em pé; spur: a espora atrás do jarrete (ou do punho), virada
 * para trás; dead: ângulo de cada osso deitado, antes do giro que o Dragon.css soma na derrota; origin: centro desse
 * giro.
 */
type Limb = { rest: Pt[]; half: number[]; bulge: number[]; digits: Pt[][]; claws: number[][]; spur: number[]; dead: number[]; origin: Pt }

const SKIN = ['#9d342b', '#96352e', '#82423b', '#6b514d', '#514b49']
const FAR = ['#54201d', '#51211e', '#49302d', '#3d3331', '#302d2c']
const MEMBRANE = ['#713021', '#713021', '#67352c', '#55413c', '#423b39']
const FAR_MEMBRANE = ['#45180f', '#45180f', '#3f1f19', '#332724', '#282423']
const BELLY = ['#A8714A', '#A3704D', '#8E6F5A', '#766760', '#615B57']
// Na derrota o Dragon.css ainda gira a cabeça (-22°) e gira e dobra a asa (26°) por cima destes valores: no total, a
// cabeça deita no chão e a asa fica sobre o dorso.
const HEAD_TILT = [0, 0, -4, -12, -9]
const WING_DROOP = [0, 0, 6, 8, 4]
// A asa do lado de lá fica mais erguida que a de cá, e mais ainda na derrota, para as pontas não aparecerem sob ela.
const FAR_DROOP = [-10, -10, -4, 0, -16]
// Arrastando-se (crawl), o corpo gira em volta do ombro até a anca deitar no chão.
export const CRAWL_TILT = 22
export const CRAWL_PIVOT: Pt = [368, 190]
// Caído sobre os braços (slump), o corpo todo gira para a frente em volta da anca no chão, com o pescoço preso a ele,
// e a cabeça se solta e cai no chão (HEAD_FALL, ver Drop), de onde estava na faixa anterior, e ali fica na derrota.
export const SLUMP_TILT = -10
export const SLUMP_PIVOT: Pt = [560, 300]
const HEAD_FALL = [-40, 172, 12, 1, 1]
// O pescoço gira em volta de .dragon-head (CSS), abaixo da raiz dele: a cada faixa ele é deslocado para a raiz voltar à
// cernelha, que no crawl vai com o tronco inclinado.
const HEAD_ORIGIN: Pt = [355, 205]
export const NECK_ROOT: Pt = [366, 172]
const spin = (p: Pt, deg: number, c: Pt): Pt => add(c, polar(dist(c, p), angleOf(c, p) + deg))
const [ROOT_X, ROOT_Y] = spin(NECK_ROOT, CRAWL_TILT, CRAWL_PIVOT)
const [HEAD_X, HEAD_Y] = spin(NECK_ROOT, HEAD_TILT[3], HEAD_ORIGIN)
// Onde a cabeça estava, presa ao pescoço do corpo que se arrasta, quando se soltou.
const HEAD_LOOSE = `translate(${num(ROOT_X - HEAD_X - 24)} ${num(ROOT_Y - HEAD_Y)}) rotate(${HEAD_TILT[3]} ${pt(HEAD_ORIGIN)})`
// Movimento parado (cabeça, passos, cauda, asa): amplitude e duração do ciclo por faixa; derrotado, não se mexe.
export const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.3, 1.6, 2.2, 3, 3]
// Contorno fino e escuro só para separar a silhueta; o volume vem dos degradês e das escamas.
export const EDGE = '#2A0E0B'
const BLOOD = '#7A1714'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
// Ponto p afastado d na direção unitária n.
const off = (p: Pt, n: Pt, d: number) => add(p, [n[0] * d, n[1] * d])
const rad = (deg: number) => (deg * Math.PI) / 180

// Borda à distância half(t) da curva c, no lado side da normal; out afasta mais para fora (negativo, para dentro).
const edgeOf = (c: Pt[], side: number, half: (t: number) => number = () => 0): Edge => (t, out) => {
  const [x, y] = at(c, t)
  const { nx, ny } = frame(c, t)
  const d = (half(t) + out) * side
  return [x + nx * d, y + ny * d]
}

// Cúbicas (Catmull-Rom) que passam por todos os pontos, a partir do primeiro; o M fica com quem chama.
const through = (p: Pt[], closed = false) => {
  const n = p.length
  const get = (i: number) => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6])} ${pt(c)}`
  }).join('')
}

// Tubo ao longo de uma espinha cúbica, com meia largura half(t): cauda, ossos da asa, dedos.
const tubePath = (spine: Pt[], half: (t: number) => number, n = 18) => {
  const side = (s: number) => samples(n).map((t) => edgeOf(spine, s, half)(t, 0))
  const pts = [...side(-1), ...side(1).reverse()]
  return `M${pt(pts[0])}${through(pts, true)}Z`
}
// Espinha cúbica equivalente à quadrática a, c, b.
const cubicOf = (a: Pt, c: Pt, b: Pt): Pt[] => [a, lerp(a, c, 2 / 3), lerp(b, c, 2 / 3), b]

// Só os trechos ks do contorno, para traçar a borda que fica à vista de uma parte encostada em outra.
const strokeOf = (shape: Shape, ks: number[]) => ks.map((k) => {
  const [a, b, c, d] = curveOf(shape, k)
  return `M${pt(a)}C${pt(b)} ${pt(c)} ${pt(d)}`
}).join('')

// Junta, campo a campo, os caminhos de várias peças do mesmo tipo (espinhos, placas).
const join = <T extends Record<string, string>>(...parts: T[]) =>
  Object.fromEntries(Object.keys(parts[0]).map((k) => [k, parts.map((p) => p[k]).join('')])) as T

/**
 * Escamas em fileiras desencontradas sobre uma área, viradas no sentido flow(x, y) em graus (0 para trás, 90 para
 * baixo; null pula o ponto, fora da parte). rims: a borda livre, que faz sombra na escama seguinte; glints: o brilho
 * do lado da luz (em cima, à esquerda); light e dark: o miolo de parte delas, clareado ou escurecido, para a pele não
 * ficar lisa. O desenho é recortado depois pela silhueta da parte. Com feather, cada célula vira uma pena comprida de
 * ponta arredondada, e o brilho, a raque no meio dela.
 */
function scaleField(x0: number, y0: number, x1: number, y1: number, step: number, flow: (x: number, y: number) => number | null, seed: number, feather = false): Field {
  const rims: string[] = []
  const glints: string[] = []
  const light: string[] = []
  const dark: string[] = []
  for (let row = 0; y0 + row * step * 0.7 < y1; row++) {
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) {
      const i = seed * 1000 + x * 7.3 + row * 31.1
      const cx = x + (noise(i) - 0.5) * step * 0.2
      const cy = y0 + row * step * 0.7 + (noise(i + 1) - 0.5) * step * 0.2
      const deg = flow(cx, cy)
      if (deg === null) continue
      const a = (deg * Math.PI) / 180
      const [dx, dy] = [Math.cos(a), Math.sin(a)]
      const r = step * 0.62
      const o = (along: number, across: number) => pt([cx + (dx * along - dy * across) * r, cy + (dy * along + dx * across) * r])
      const up = 0.5 * dy - dx > 0 ? 1 : -1
      const rim = feather ? `M${o(-0.3, 0.8)}C${o(0.6, 1)} ${o(1.4, 0.7)} ${o(1.7, 0.12)}L${o(1.52, 0)}L${o(1.72, -0.12)}C${o(1.4, -0.7)} ${o(0.6, -1)} ${o(-0.3, -0.8)}` : `M${o(-0.2, 1)}Q${o(1.3, 0)} ${o(-0.2, -1)}`
      rims.push(rim)
      glints.push(feather ? `M${o(-0.2, 0)}Q${o(0.8, up * 0.12)} ${o(1.5, 0)}M${o(0.55, 0.05)}L${o(0.95, 0.55)}M${o(0.85, -0.05)}L${o(1.2, -0.48)}` : `M${o(-0.1, up * 0.7)}Q${o(0.55, up * 0.6)} ${o(0.9, up * 0.15)}`)
      const v = noise(i + 2)
      if (v < 0.3) light.push(`${rim}Z`)
      else if (v > 0.7) dark.push(`${rim}Z`)
    }
  }
  return { rims: rims.join(''), glints: glints.join(''), light: light.join(''), dark: dark.join(''), ...(feather && { lit: '#BFE6FF', sheen: '#EAF8FF', glow: 0.5 }) }
}

/**
 * Espinhos ao longo de uma borda, do tamanho size(t), deitados no sentido lean (+1 ou -1 ao longo dela). Cada um vem
 * em duas metades, a da frente clara e a de trás escura: dá volume sem degradê, que valeria para a fileira inteira.
 * A base entra 1,5 px na pele, sem fresta.
 */
function ridge(edge: Edge, count: number, size: (t: number) => number, lean: number) {
  const light: string[] = []
  const dark: string[] = []
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count
    const h = size(t)
    const [bx, by] = edge(t, -1.5)
    const [ox, oy] = edge(t, -0.5)
    const [ax, ay] = edge(t - 0.01, -1.5)
    const [cx, cy] = edge(t + 0.01, -1.5)
    const len = Math.hypot(cx - ax, cy - ay)
    const [tx, ty] = [((cx - ax) / len) * lean, ((cy - ay) / len) * lean]
    const o = (along: number, out: number) => pt([bx + tx * along + (ox - bx) * out, by + ty * along + (oy - by) * out])
    light.push(`M${o(-h * 0.3, 0)}Q${o(-h * 0.05, h * 0.7)} ${o(h * 0.5, h)}L${o(0, 0)}Z`)
    dark.push(`M${o(0, 0)}L${o(h * 0.5, h)}Q${o(h * 0.3, h * 0.42)} ${o(h * 0.32, 0)}Z`)
  }
  return { light: light.join(''), dark: dark.join('') }
}

/**
 * Placas do ventre ao longo de uma borda: faixa de profundidade depth(t) para dentro, cortada em count placas.
 * band: a faixa; seams: as emendas, curvas; shine: o brilho na frente de cada placa.
 */
function plates(edge: Edge, count: number, depth: (t: number) => number) {
  const outer = samples(16).map((t) => edge(t, 0.4))
  const inner = samples(16).reverse().map((t) => edge(t, -depth(t)))
  const cut = (t: number, from: number, to: number) => `M${pt(edge(t, from))}Q${pt(edge(t + 0.3 / count, -depth(t) * 0.5))} ${pt(edge(t, to))}`
  return {
    band: `M${pt(outer[0])}${through(outer)}L${pt(inner[0])}${through(inner)}Z`,
    seams: Array.from({ length: count - 1 }, (_, k) => cut((k + 1) / count, 0.4, -depth((k + 1) / count))).join(''),
    shine: Array.from({ length: count }, (_, k) => cut((k + 0.22) / count, -0.6, -depth((k + 0.22) / count) + 1.2)).join(''),
  }
}

/**
 * Chifre: espinha curva da base (dentro da cabeça) à ponta, afinando, com anéis de crescimento curvados para a ponta.
 * Quebrado, termina pouco antes da metade num corte irregular.
 */
function horn(spine: Pt[], width: number, broken = false) {
  const half = (t: number) => width * Math.pow(1 - t, 0.85)
  const end = broken ? 0.42 : 1
  const left = edgeOf(spine, -1, half)
  const right = edgeOf(spine, 1, half)
  const ts = samples(14).map((t) => t * end)
  const [fx, fy] = at(spine, end + 0.05).map((v, i) => v - at(spine, end)[i])
  const shift = (p: Pt, k: number): Pt => [p[0] + fx * k, p[1] + fy * k]
  const jag = broken ? [shift(lerp(left(end, 0), right(end, 0), 0.35), 1), shift(lerp(left(end, 0), right(end, 0), 0.7), -0.5)] : []
  const pts = [...ts.map((t) => left(t, 0)), ...jag, ...(broken ? ts : ts.slice(0, -1)).reverse().map((t) => right(t, 0))]
  const rings = samples(9).slice(1, -1).map((t) => t * end * 0.95)
  return {
    outline: `M${pt(pts[0])}${through(pts, true)}Z`,
    rings: rings.map((t) => `M${pt(left(t, -0.4))}Q${pt(at(spine, t + 0.035))} ${pt(right(t, -0.4))}`).join(''),
  }
}

// Corpo de perfil, voltado para a esquerda: peito alto, dorso arqueado e ventre recolhido antes da coxa.
export const TORSO: Shape = {
  start: [338, 178],
  segs: [
    [[352, 156], [392, 146], [430, 146]],
    [[470, 144], [510, 146], [532, 166]],
    [[548, 184], [548, 218], [532, 234]],
    [[516, 246], [488, 246], [462, 242]],
    [[420, 238], [384, 254], [356, 244]],
    [[338, 236], [330, 206], [338, 178]],
  ],
}
// Pescoço em S, da cernelha à nuca; a base fica dentro do corpo e o alto, sob a cabeça.
export const NECK: Shape = {
  start: [380, 170],
  segs: [
    [[352, 158], [318, 132], [296, 108]],
    [[288, 98], [284, 90], [278, 84]],
    [[264, 88], [254, 100], [256, 110]],
    [[264, 140], [292, 178], [322, 204]],
    [[334, 214], [342, 226], [350, 236]],
    [[372, 226], [384, 196], [380, 170]],
  ],
}
// Crânio em cunha até a linha da boca: testa alta, focinho afinando até a narina; a mandíbula fica separada, com a
// boca entreaberta.
export const UPPER: Shape = {
  start: [288, 92],
  segs: [
    [[278, 76], [258, 68], [236, 70]],
    [[220, 72], [204, 80], [188, 84]],
    [[174, 87], [160, 88], [150, 90]],
    [[144, 91], [139, 95], [139, 100]],
    [[139, 106], [143, 110], [150, 112]],
    [[184, 115], [222, 116], [256, 116]],
    [[270, 116], [282, 113], [290, 107]],
    [[294, 101], [293, 96], [288, 92]],
  ],
}
export const JAW: Shape = {
  start: [153, 117],
  segs: [
    [[184, 120], [222, 121], [256, 120]],
    [[270, 120], [282, 118], [290, 112]],
    [[292, 122], [280, 134], [262, 137]],
    [[228, 140], [190, 134], [166, 128]],
    [[156, 125], [151, 121], [153, 117]],
  ],
}
const torso = (k: number) => curveOf(TORSO, k)
const neck = (k: number) => curveOf(NECK, k)

const TORSO_PATH = pathOf(TORSO)
const NECK_PATH = pathOf(NECK)
const NECK_EDGE = strokeOf(NECK, [0, 3, 4])
const UPPER_PATH = pathOf(UPPER)
const JAW_PATH = pathOf(JAW)
// A cabeça é desenhada grande e encolhida na ponta do pescoço: a nuca (284, 104) vai para (272, 92), a 72%.
export const HEAD_FIT = 'translate(272 92) scale(.72) translate(-284 -104)'
// Quina da boca, onde a mandíbula gira ao abrir.
const HINGE: Pt = [288, 114]
// Quanto a mandíbula gira (graus) com a boca aberta na baforada.
const JAW_OPEN = -15
// Fundo da boca, mais claro perto da garganta, onde o fogo está; desce bem abaixo do lábio, para aparecer inteiro com a
// boca aberta.
const MOUTH = 'M150 112.5 C184 115.5 222 115.5 256 115.5 C270 115.5 282 112.5 291 105 L292 120 C282 128 262 134 230 137 C200 138 170 133 152 123Z'

// Cauda: da garupa cai até o meio, perto do chão, e a ponta sobe de novo até a lâmina.
const TAIL_SPINE: Pt[] = [[516, 192], [580, 288], [662, 286], [690, 190]]
export const tailHalf = (t: number) => 29 * Math.pow(1 - t, 0.75) + 2
// Lâmina da ponta da cauda, apontando para +x no sistema local, com farpas para trás e nervuras.
export const SPADE = 'M-3 -3.5 C4 -6 10 -13 14 -15 C15 -8 20 -3 28 0 C20 3 15 8 14 15 C10 13 4 6 -3 3.5Z'
export const SPADE_RIBS = 'M0 0 L25 0 M5 -1.5 Q10 -6 13 -12 M5 1.5 Q10 6 13 12'

const TORSO_SCALES = scaleField(328, 142, 552, 256, 9, (x, y) => (x < 350 ? 75 : clamp((y - 165) / 80) * 55), 1)
const NECK_SCALES = scaleField(250, 84, 384, 240, 7, (_, y) => 28 + clamp((y - 100) / 120) * 30, 2)
const HEAD_SCALES = scaleField(136, 62, 298, 144, 4.5, (_, y) => (y > 116 ? 12 : -4), 3)
// Revestimento de cada parte: escamas ou, na aparência emplumada (plumage), penas maiores no mesmo sentido.
export const SCALES = { torso: TORSO_SCALES, neck: NECK_SCALES, head: HEAD_SCALES }
export const PLUMES = {
  torso: scaleField(328, 142, 552, 256, 12, (x, y) => (x < 350 ? 75 : clamp((y - 165) / 80) * 55), 1, true),
  neck: scaleField(250, 84, 384, 240, 9, (_, y) => 28 + clamp((y - 100) / 120) * 30, 2, true),
  head: scaleField(136, 62, 298, 144, 5.5, (_, y) => (y > 116 ? 12 : -4), 3, true),
}

const BACK_RIDGE = join(ridge(edgeOf(torso(0), -1), 5, (t) => 12 + t * 6, 1), ridge(edgeOf(torso(1), -1), 6, (t) => 18 - t * 8, 1))
const NECK_RIDGE = ridge(edgeOf(neck(0), 1), 7, (t) => 12 - t * 5, -1)
// Calombos no alto do focinho, babado de espinhos atrás da bochecha e na quina da mandíbula.
const HEAD_RIDGE = join(ridge(edgeOf(curveOf(UPPER, 1), 1), 5, () => 3.2, -1), ridge(edgeOf(curveOf(UPPER, 6), 1), 3, () => 8, 1))
const JAW_RIDGE = ridge(edgeOf(curveOf(JAW, 2), -1), 3, () => 6, -1)
// Faixa entre duas bordas, na ordem da de fora; a de dentro volta ao contrário.
const ribbon = (outer: Pt[], inner: Pt[]) => `M${pt(outer[0])}${through(outer)}L${pt(inner[inner.length - 1])}${through([...inner].reverse())}Z`
/**
 * Penugem do ventre emplumado: a faixa da barriga, da frente (rasa, onde o peito a cobre) até antes da anca, onde a
 * cauda a continua com a mesma largura; o mesmo campo de penas miúdas da cauda.
 */
const DOWN_ALONG: [Edge, number][] = [...samples(12).map((t): [Edge, number] => [edgeOf(torso(4), -1), 1 - t]), ...samples(6).slice(1).map((t): [Edge, number] => [edgeOf(torso(3), -1), 1 - t * 0.8])]
// Afina no fim até quase a borda: a anca cobre a raiz da cauda, e o que aparece dela começa rente ao contorno.
const downDepth = (u: number) => (6 + 9 * Math.min(1, u / 0.4)) * (1 - 0.85 * Math.pow(clamp((u - 0.7) / 0.3), 1.5))
const TORSO_DOWN = ribbon(DOWN_ALONG.map(([e, t]) => e(t, 0.4)), DOWN_ALONG.map(([e, t], k) => e(t, -downDepth(k / (DOWN_ALONG.length - 1)))))
const TORSO_DOWN_FIELD = scaleField(340, 212, 545, 258, 5, () => 0, 77, true)
/**
 * Placas do ventre de escamas na faixa do emplumado: as placas atravessam a mesma faixa do peito até a anca, cada
 * emenda na perpendicular dela, com o brilho logo abaixo da borda de fora de cada placa.
 */
export const BELLY_PLATES = (() => {
  const cut = DOWN_ALONG.map(([e, t], k): [Pt, Pt] => [e(t, 0.4), e(t, -downDepth(k / (DOWN_ALONG.length - 1)))])
  return {
    band: TORSO_DOWN,
    seams: cut.slice(1, -1).map(([a, b]) => `M${pt(a)}L${pt(b)}`).join(''),
    shine: cut.slice(0, -1).map(([a, b], k) => {
      const from = lerp(a, b, 0.15)
      return `M${pt(from)}L${pt(lerp(from, lerp(cut[k + 1][0], cut[k + 1][1], 0.15), 0.6))}`
    }).join(''),
  }
})()
export const THROAT_PLATES = join(plates(edgeOf(neck(3), 1), 9, () => 10), plates(edgeOf(neck(4), 1), 3, () => 10))
export const CHIN_PLATES = plates(edgeOf(curveOf(JAW, 3), -1), 7, () => 5)
// Brilho no alto do dorso, um pouco para dentro da borda.
const BACK_RIM = (() => {
  const pts = [...samples(10).map((t) => edgeOf(torso(0), -1)(t, -3)), ...samples(10).slice(1).map((t) => edgeOf(torso(1), -1)(t, -3))]
  return `M${pt(pts[0])}${through(pts)}`
})()

const NEAR_HORN = horn([[274, 84], [300, 64], [330, 54], [354, 30]], 8)
const BROKEN_HORN = horn([[274, 84], [300, 64], [330, 54], [354, 30]], 8, true)
const FAR_HORN = horn([[262, 80], [282, 60], [302, 48], [318, 24]], 6.5)

// Dentes [x, tamanho]: os maiores são as presas; curvam um pouco para trás, para a garganta. A base acompanha os
// lábios, que descem do focinho para a quina da boca.
const UPPER_TEETH = [[156, 5], [163, 9], [171, 4], [179, 5], [188, 4.5], [197, 7], [206, 4], [215, 4.5], [224, 4], [233, 3.5], [242, 3]]
const LOWER_TEETH = [[159, 4], [167, 7.5], [175, 3.5], [184, 4], [193, 3.5], [202, 4.5], [211, 3.5], [220, 3], [229, 3]]
const FANGS = UPPER_TEETH.map(([x, h]) => [x, Math.min(115.5, 112.8 + (x - 150) * 0.045), h]).map(([x, y, h]) =>
    `M${num(x - 2)} ${num(y)}Q${num(x - 1.4)} ${num(y + h * 0.6)} ${num(x + 0.6)} ${num(y + h)}Q${num(x + 1.4)} ${num(y + h * 0.45)} ${num(x + 2)} ${num(y)}Z`).join('')
const LOWER_FANGS = LOWER_TEETH.map(([x, h]) => [x, Math.min(120.5, 117.4 + (x - 153) * 0.04), h]).map(([x, y, h]) =>
    `M${num(x - 1.8)} ${num(y)}Q${num(x - 1.2)} ${num(y - h * 0.6)} ${num(x + 0.6)} ${num(y - h)}Q${num(x + 1.3)} ${num(y - h * 0.45)} ${num(x + 1.8)} ${num(y)}Z`).join('')

// Baforada: a cada FIRE_EVERY[s] segundos (0: nunca) a boca abre e a labareda sai por cerca de um segundo. Cada vez
// mais rara conforme apanha; da penúltima faixa em diante, nada.
export const FIRE_EVERY = [5, 8, 12, 0, 0]
// Instantes (s) de um ciclo de period segundos como keyTimes do SMIL.
const beats = (period: number, marks: number[]) => [0, ...marks, period].map((t) => (t / period).toFixed(3)).join(';')
/** Trecho do ciclo (s) em que a boca está ocupada com a baforada: de quando começa a abrir até fechar. */
export const PUFF = [1, 2.6]
/**
 * Agenda da boca (DragonLook.agenda), num laço de loop segundos do relógio do documento, múltiplo do ciclo da baforada: ela
 * cala nos trechos de lulls, e a mandíbula passa também pelos gestos de jaw (instante, graus). Nos trechos de wings as asas
 * se recolhem e baixam (LOWERED), fora da linha de tiro; para isso o laço é múltiplo também do ciclo delas.
 */
export type Agenda = { loop: number; lulls: [number, number][]; jaw: number[][]; wings: [number, number][] }
/** Animação da baforada: marks, os instantes dela, e values, o valor em cada um, com o de repouso no começo e no fim. */
const puffing = (period: number, begin: string | undefined, marks: number[], values: string[], agenda?: Agenda, gestures: [number, string][] = []) => {
  if (!agenda) return { values: values.join(';'), keyTimes: beats(period, marks), dur: `${period}s`, begin }
  const first = ((parseFloat(begin ?? '0') % period) + period) % period
  const [from, to] = PUFF
  const puffs = Array.from({ length: Math.floor(agenda.loop / period) }, (_, k) => first + k * period).filter((t) => t + to < agenda.loop && !agenda.lulls.some(([a, b]) => t + from < b && t + to > a))
  const keys = [...puffs.flatMap((t) => marks.map((m, i): [number, string] => [t + m, values[i + 1]])), ...gestures].sort((a, b) => a[0] - b[0])
  return { values: [values[0], ...keys.map(([, v]) => v), values[0]].join(';'), keyTimes: [0, ...keys.map(([t]) => t), agenda.loop].map((t) => (t / agenda.loop).toFixed(6)).join(';'), dur: `${agenda.loop}s`, begin: '0s' }
}

// Labareda saindo da boca para a frente (-x), alargando com leve queda; seed sacode a borda em línguas, mais soltas
// para a ponta, como fogo e não jato.
const plume = (len: number, width: number, seed: number) => {
  const side = (s: number) => samples(13).map((u, i): Pt => {
    const lick = 0.65 + noise(seed * 31 + i * 7 + s) * (0.4 + u * 0.6)
    const w = width * Math.sin((Math.PI / 2) * Math.min(1, u * 1.4)) * lick
    return [-len * u + (noise(seed + i * 3 + s) - 0.5) * u * 10, len * u * 0.1 + s * (3 + w)]
  })
  const pts = [...side(-1), [-len * 1.08, len * 0.1] as Pt, ...side(1).reverse()]
  return `M${pt(pts[0])}${through(pts, true)}Z`
}
// Camadas, de fora para dentro: chama alaranjada, amarela e o miolo quase branco; cada uma treme entre quatro formas.
export const FLAME = [[130, 22], [104, 14], [70, 7]].map(([len, width], k) => [0, 1, 2, 3].map((f) => plume(len, width, f * 10 + k)))

// Asa: braço (ombro, cotovelo, pulso) e quatro dedos abrindo a membrana até as pontas; a raiz fica presa ao corpo.
export const SHOULDER: Pt = [398, 166]
export const FAR_WING_OFFSET: Pt = [18, -6]
const FAR_WING_PIVOT: Pt = add(SHOULDER, FAR_WING_OFFSET)
const WRIST: Pt = [340, 48]
const ELBOW: Pt = [368, 104]
const TIPS: Pt[] = [[424, 14], [506, 24], [570, 74], [582, 146]]
export const WING_ROOT: Pt = [486, 182]
const WING_LEN = [dist(SHOULDER, ELBOW), dist(ELBOW, WRIST), ...TIPS.map((tip) => dist(WRIST, tip))]
const quad = (a: Pt, c: Pt, b: Pt, u: number): Pt => lerp(lerp(a, c, u), lerp(c, b, u), u)
// Asa podre: até que fração de cada dedo, a partir do pulso, a membrana ainda chega e quanto ela some no meio de cada
// painel (também em fração do pulso até a borda).
const ROT_REACH = [0.6, 0.5, 0.62, 0.72]
const ROT_GAP = [0.3, 0.12, 0.22, 0.1]
// Furos por estado da membrana: painel, ponto na borda (u), fração do pulso até ela (k) e raio.
const WING_HOLES = [[], [[1, 0.35, 0.75, 7], [2, 0.45, 0.8, 5]],
  [[1, 0.5, 0.3, 6], [2, 0.3, 0.38, 9], [2, 0.75, 0.28, 6], [3, 0.35, 0.45, 10], [3, 0.85, 0.55, 13], [3, 0.6, 0.22, 6]]]
/**
 * Pose da asa: ângulos do braço, do antebraço e de cada dedo, de perfil, e a batida (beat, em graus, girando em volta
 * do eixo do corpo: 0 é a asa erguida de perfil, 90 deitada apontando para o aluno, além disso abaixo do ombro). As
 * pontas batem com tip, para se atrasarem em relação ao braço como uma vela cedendo ao ar.
 */
export type WingPose = { arm: number; fore: number; fan: number[]; beat: number; tip: number }
export const OPEN: WingPose = { arm: angleOf(SHOULDER, ELBOW), fore: angleOf(ELBOW, WRIST), fan: TIPS.map((tip) => angleOf(WRIST, tip)), beat: 0, tip: 0 }
// Recolhida: cotovelo para trás e para cima, pulso à frente e dedos deitados sobre o dorso, juntos.
export const FOLDED: WingPose = { arm: -58, fore: -158, fan: [6, 10, 14, 19], beat: 0, tip: 0 }
/** Recolhida e baixa, rente ao dorso, para o que passa por cima dela. */
const LOWERED: WingPose = { ...FOLDED, beat: 48, tip: 52 }
const HALF: WingPose = { arm: -86, fore: -138, fan: [-10, 0, 10, 20], beat: 0, tip: 0 }
// Abrindo, a asa passa um pouco do ponto, esticada, antes de assentar.
const STRETCH: WingPose = { arm: -122, fore: -110, fan: [-28, -13, 3, 22], beat: 0, tip: 0 }
// Batida: sobe com o braço erguido e as pontas ainda para baixo; desce até abaixo do ombro com as pontas para trás.
const UP: WingPose = { arm: -126, fore: -108, fan: [-30, -15, 1, 20], beat: -10, tip: 25 }
const DOWN: WingPose = { arm: -108, fore: -120, fan: [-18, -6, 8, 22], beat: 125, tip: 100 }
// Ciclo de 10 tempos: parada aberta, recolhe, fica recolhida, abre e assenta, e bate duas vezes (descida mais rápida).
const WING_STEPS: [number, WingPose][] = [[0, OPEN], [1, OPEN], [1.5, HALF], [2, FOLDED], [4.5, FOLDED], [5, HALF], [5.6, STRETCH], [6.2, OPEN],
  [7, OPEN], [7.35, UP], [7.6, DOWN], [8.05, UP], [8.3, DOWN], [8.9, OPEN], [10, OPEN]]
// Duração do ciclo da asa (s) por faixa de dano; da penúltima em diante, parada (recolhida na penúltima).
export const WING_EVERY = [10, 12, 15, 0, 0]

/**
 * Valor de uma medida da pose no tempo t (cíclico, 0 a 10) por curva de Hermite entre as poses-chave: o gesto passa
 * por elas sem parar em cada uma e só freia onde a medida inverte o sentido (lá a inclinação é zero, sem passar do ponto).
 */
const keyAt = (t: number, get: (pose: WingPose) => number) => {
  const u = ((t % 10) + 10) % 10
  const i = Math.max(0, WING_STEPS.findIndex(([at]) => at > u) - 1)
  const [t0, t1] = [WING_STEPS[i][0], WING_STEPS[i + 1][0]]
  const v = (k: number) => get(WING_STEPS[Math.min(WING_STEPS.length - 1, Math.max(0, k))][1])
  const slope = (k: number) => {
    if (k === 0 || k === WING_STEPS.length - 1 || (v(k) - v(k - 1)) * (v(k + 1) - v(k)) <= 0) return 0
    return (v(k + 1) - v(k - 1)) / (WING_STEPS[k + 1][0] - WING_STEPS[k - 1][0])
  }
  const s = (u - t0) / (t1 - t0)
  const [h00, h10, h01, h11] = [2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2]
  return h00 * v(i) + h10 * (t1 - t0) * slope(i) + h01 * v(i + 1) + h11 * (t1 - t0) * slope(i + 1)
}
// Pose no tempo t: o antebraço segue o braço com atraso e os dedos mais ainda, um depois do outro, como um chicote; por
// cima, uma respiração lenta (três por ciclo) ergue o braço e abre os dedos de leve.
const poseAt = (t: number): WingPose => {
  const breath = Math.sin((6 * Math.PI * t) / 10)
  return {
    arm: keyAt(t, (p) => p.arm) - 2 * breath,
    fore: keyAt(t - 0.06, (p) => p.fore),
    fan: [0, 1, 2, 3].map((i) => keyAt(t - 0.1 - 0.03 * i, (p) => p.fan[i]) + (i - 1.5) * breath),
    beat: keyAt(t, (p) => p.beat),
    tip: keyAt(t - 0.1, (p) => p.tip),
  }
}
// Instantes dos quadros: densos enquanto a asa se mexe, espaçados enquanto só respira.
const WING_T = (() => {
  const busy = (t: number) => [[0.8, 2.3], [4.3, 6.6], [6.8, 9.2]].some(([a, b]) => t >= a && t < b)
  const ts: number[] = []
  for (let t = 0; t < 9.999; t += busy(t) ? 0.1 : 0.5) ts.push(t)
  return [...ts, 10]
})()
export const WING_TIMES = WING_T.map((t) => (t / 10).toFixed(4)).join(';')
/** Mistura de duas poses: a (0) a b (1). */
const blend = (a: WingPose, b: WingPose, u: number): WingPose => {
  const mix = (p: number, q: number) => p + (q - p) * u
  return { arm: mix(a.arm, b.arm), fore: mix(a.fore, b.fore), fan: a.fan.map((deg, i) => mix(deg, b.fan[i])), beat: mix(a.beat, b.beat), tip: mix(a.tip, b.tip) }
}

// Juntas da pose: a batida achata a altura em relação ao ombro (cos), mais no braço que nas pontas.
export const wingJoints = ({ arm, fore, fan, beat, tip }: WingPose) => {
  const lift = (p: Pt): Pt => [p[0], SHOULDER[1] + (p[1] - SHOULDER[1]) * Math.cos(rad(beat + (tip - beat) * clamp(dist(p, SHOULDER) / 250)))]
  const elbow = add(SHOULDER, polar(WING_LEN[0], arm))
  const wrist = add(elbow, polar(WING_LEN[1], fore))
  return { elbow: lift(elbow), wrist: lift(wrist), tips: fan.map((deg, i) => lift(add(wrist, polar(WING_LEN[i + 2], deg)))), spread: clamp((fan[2] - fan[0]) / 28) }
}

// Dedo da asa arqueado para fora, como osso: ponto u (0 no pulso, 1 na ponta); o de BoneDragon cai com a mesma curva.
const bowOf = (wrist: Pt, tip: Pt): Pt => {
  const [mx, my] = lerp(wrist, tip, 0.5)
  return [mx + (tip[1] - wrist[1]) * 0.07, my - (tip[0] - wrist[0]) * 0.07]
}
export const fingerAt = (wrist: Pt, tip: Pt, u: number) => quad(wrist, bowOf(wrist, tip), tip, u)
// Garra do polegar, no pulso.
export const wingThumb = (wrist: Pt) => {
  const p = [[-1, -2], [-7, -10], [-14, -12], [-20, -9], [-14, -7], [-10, -3], [-7, 3]].map((d) => pt(add(wrist, d as Pt)))
  return `M${p[0]}C${p.slice(1, 4).join(' ')}C${p.slice(4).join(' ')}Z`
}

/**
 * Pena de base a ponta, de meia largura w, com o cálamo estreito, o vexilo largo e a ponta arredondada; bend a curva
 * para o lado da normal (+1) ou o oposto (-1). O vexilo de fora (o da normal negativa) é o mais largo, como nas penas de
 * voo. outline: o contorno; quill: a raque.
 */
const feather = (base: Pt, tip: Pt, w: number, bend: number) => {
  const len = dist(base, tip)
  const d = polar(1, angleOf(base, tip))
  const n: Pt = [-d[1], d[0]]
  const p = (a: number, b: number) => pt(off(add(base, [d[0] * a * len, d[1] * a * len]), n, b * w + bend * a * a * len * 0.08))
  return {
    outline: `M${p(0, -0.3)}C${p(0.18, -0.95)} ${p(0.62, -0.9)} ${p(0.88, -0.55)}Q${p(0.99, -0.3)} ${p(1, 0.05)}Q${p(0.95, 0.4)} ${p(0.8, 0.62)}C${p(0.55, 0.95)} ${p(0.15, 0.8)} ${p(0, 0.3)}Z`,
    quill: `M${p(0.02, 0)}Q${p(0.5, 0.06)} ${p(0.94, 0)}`,
  }
}

/**
 * Penas da asa emplumada, em leque como numa ave: as de voo (plumes) passam da borda de fuga, com as primárias saindo
 * da mão (do dedo da frente ao pulso), as secundárias do antebraço e as terciárias do braço; por cima, quatro fileiras de
 * coberteiras (coverts), curtas e largas como telhas, cada vez mais curtas e mais perto da borda de ataque, e as raques de todas (quills). Rasgada
 * (torn), faltam penas de voo e coberteiras. A mesma conta em todas as poses, para o SMIL passar de uma a outra.
 */
const FLIGHT = 20
const MOLT = [3, 7, 8, 12, 16]
const COVERTS: [number, number, number][] = [[0.84, 0.26, 8], [0.66, 0.25, 7.6], [0.48, 0.24, 7.2], [0.3, 0.23, 6.6]]
const wingPlumage = (wrist: Pt, elbow: Pt, tips: Pt[], trail: { a: Pt; c: Pt; b: Pt }[], torn: number) => {
  const edge = (v: number) => {
    const u = Math.min(3.999, Math.max(0, v) * 4)
    const { a, c, b } = trail[Math.floor(u)]
    return quad(a, c, b, u - Math.floor(u))
  }
  const knots: [number, Pt][] = [[0, fingerAt(wrist, tips[0], 0.55)], [0.45, wrist], [0.8, elbow], [1, lerp(elbow, SHOULDER, 0.7)]]
  const root = (v: number) => {
    const k = Math.max(1, knots.findIndex(([at]) => at >= v))
    const [[v0, p0], [v1, p1]] = [knots[k - 1], knots[k]]
    return lerp(p0, p1, (v - v0) / (v1 - v0))
  }
  // Curvam para o lado da borda de fuga que segue (o de v crescente), como as penas de voo de verdade.
  const lay = (v: number, from: number, to: number, w: number, reach = 0) => {
    const [r, e] = [root(v), edge(v)]
    const ahead = edge(v + 0.02)
    const d = polar(1, angleOf(r, e))
    const side = -d[1] * (ahead[0] - e[0]) + d[0] * (ahead[1] - e[1]) > 0 ? 1 : -1
    return feather(lerp(r, e, from), add(lerp(r, e, to), [d[0] * reach, d[1] * reach]), w, side)
  }
  const flight = samples(FLIGHT - 1).map((v, j) => {
    if (torn > 0 && MOLT.includes(j)) return undefined
    const span = dist(root(v), edge(v))
    return lay(v, Math.max(0, 1 - (95 - 30 * v) / span), 1, 4.4 + 2.6 * v, 15 - 7 * v)
  }).filter((f) => f !== undefined)
  const coverts = COVERTS.flatMap(([at, len, w], row) => samples(17).slice(0, torn > 0 && row === 0 ? -3 : undefined).map((u) => {
    const v = 0.03 + u * 0.94
    const span = dist(root(v), edge(v))
    const size = Math.min(0.45, Math.max(len, 16 / span))
    return lay(v, Math.max(0, at - size), at, Math.min(w, span * 0.09))
  }))
  return {
    plumes: flight.reverse().map((f) => f.outline).join(''),
    coverts: coverts.map((f) => f.outline).join(''),
    quills: [...flight, ...coverts].map((f) => f.quill).join(''),
  }
}

/**
 * Desenho da asa na pose: membrana (torn: 0 inteira, 1 rasgada e furada a partir da metade da vida, 2 podre), ossos
 * afinando, o brilho ao longo deles, nervuras, juntas e a garra do polegar. Sempre com o mesmo número de pontos, para o
 * SMIL passar de uma pose a outra.
 */
const wingArt = (pose: WingPose, torn: number) => {
  const { elbow, wrist, tips, spread } = wingJoints(pose)
  // Borda de fuga cedendo para o pulso, como membrana esticada.
  const trail = [...tips.slice(1), WING_ROOT].map((b, i) => ({ a: tips[i], c: lerp(lerp(tips[i], b, 0.5), wrist, i === 3 ? 0.18 : 0.26), b }))
  const finger = (i: number, f: number) => (i === 4 ? WING_ROOT : quad(wrist, bowOf(wrist, tips[i]), tips[i], f))
  // Rasgada, a borda entre o 2º e o 4º dedo vira serrilha mordida e abrem-se dois furos (pintados com evenodd), que
  // fecham com a asa recolhida. Podre, a membrana recua das pontas, que ficam só no osso, e o que sobra vira farrapo
  // irregular, com tiras compridas entre os rasgos.
  const edges = trail.map(({ a, c, b }, i) => {
    if (torn === 0 || (torn === 1 && (i === 0 || i === 3))) return `Q${pt(c)} ${pt(b)}`
    if (torn === 2) {
      const [from, to] = [ROT_REACH[i], ROT_REACH[i + 1] ?? 1]
      const rags = samples(14).slice(1, -1).map((u, k) => {
        const f = from + (to - from) * u - ROT_GAP[i] * Math.sin(Math.PI * u) + (k % 2 ? 0.06 + noise(i * 20 + k) * 0.2 : -noise(i * 20 + k) * 0.1)
        return `L${pt(lerp(wrist, quad(a, c, b, u), f))}`
      })
      return `L${pt(finger(i, from))}${rags.join('')}L${pt(finger(i + 1, to))}`
    }
    return samples(8).slice(1).map((u, k) => {
      const p = quad(a, c, b, u)
      const bite = k % 2 === 0 && u < 1 ? 4 + noise(i * 10 + k) * 6 : 0
      return `L${pt(lerp(p, wrist, bite / Math.max(1, dist(p, wrist))))}`
    }).join('')
  }).join('')
  const holes = WING_HOLES[torn].map(([i, u, k, r], h) => {
    const { a, c, b } = trail[i]
    const [x, y] = lerp(wrist, quad(a, c, b, u), k)
    return `M${samples(torn === 2 ? 10 : 6).slice(1).map((v, j) => pt([x + Math.cos(v * 6.28) * r * spread * (0.7 + noise(j + h * 50) * 0.5), y + Math.sin(v * 6.28) * r * spread * (0.7 + noise(j + h * 50 + 9) * 0.5)])).join('L')}Z`
  }).join('')
  // Nervuras: um tronco por painel, do pulso ao fundo da borda de fuga, abrindo em ramos antes dela (como uma folha).
  const veins = trail.map(({ a, c, b }) => {
    const end = quad(a, c, b, 0.5)
    const fork = lerp(wrist, end, 0.55)
    const branch = (from: Pt, u: number) => `M${pt(from)}Q${pt(lerp(lerp(from, quad(a, c, b, u), 0.5), end, 0.18))} ${pt(quad(a, c, b, u))}`
    return `M${pt(lerp(wrist, end, 0.12))}L${pt(end)}${branch(fork, 0.2)}${branch(fork, 0.8)}${branch(lerp(fork, end, 0.5), 0.36)}${branch(lerp(fork, end, 0.5), 0.64)}`
  }).join('')
  const knuckle = ([x, y]: Pt, r: number) => `M${num(x + r)} ${num(y)}A${r} ${r} 0 1 0 ${num(x - r)} ${num(y)}A${r} ${r} 0 1 0 ${num(x + r)} ${num(y)}Z`
  return {
    membrane: `M${pt(wrist)}Q${pt(bowOf(wrist, tips[0]))} ${pt(tips[0])}${edges}L${pt(SHOULDER)}L${pt(elbow)}Z${holes}`,
    bones: [
      tubePath(cubicOf(SHOULDER, lerp(SHOULDER, elbow, 0.5), elbow), (t) => 4.6 - t * 1.2, 5),
      tubePath(cubicOf(elbow, lerp(elbow, wrist, 0.5), wrist), (t) => 3.6 - t * 0.8, 5),
      ...tips.map((tip) => tubePath(cubicOf(wrist, bowOf(wrist, tip), tip), (t) => 2.6 - t * 2, 6)),
    ].join(''),
    shine: `M${pt(SHOULDER)}L${pt(elbow)}L${pt(wrist)}${tips.map((tip) => `M${pt(wrist)}Q${pt(bowOf(wrist, tip))} ${pt(tip)}`).join('')}`,
    veins,
    // Coletor da asa mecânica: corre rente ao úmero e ao rádio, pelo lado da membrana, até o pulso onde nascem as nervuras.
    feed: `M${[SHOULDER, elbow, wrist].map((p) => pt(add(p, polar(9, angleOf(p, WING_ROOT))))).join('L')}`,
    knuckles: knuckle(elbow, 4.2) + knuckle(wrist, 3.4),
    // Juntas entre as falanges, que só a asa de ossos mostra.
    joints: tips.flatMap((tip) => [0.38, 0.7].map((u) => knuckle(quad(wrist, bowOf(wrist, tip), tip, u), 2.6 - u * 1.4))).join(''),
    thumb: wingThumb(wrist),
    ...wingPlumage(wrist, elbow, tips, trail, torn),
  }
}
/** Formas de uma asa própria (DragonLook.wingArt) numa pose, pelo nome. */
export type WingArt = (pose: WingPose) => Record<string, string>
// Quadros da asa própria no ciclo e recolhida, uma vez só por aparência.
const OWN_WINGS = new Map<WingArt, { all: Record<string, string>[]; weak: Record<string, string> }>()
const ownWing = (art: WingArt) => {
  const own = OWN_WINGS.get(art) ?? { all: WING_T.map((t) => art(poseAt(t))), weak: art(FOLDED) }
  OWN_WINGS.set(art, own)
  return own
}
// Quadros do ciclo, inteira, rasgada e podre; o primeiro é a asa aberta, parada.
const WING_FRAMES = [0, 1, 2].map((torn) => WING_T.map((t) => wingArt(poseAt(t), torn)))
// Na penúltima faixa, fraco, o dragão deixa as asas recolhidas e paradas.
const WEAK_WING = [0, 1, 2].map((torn) => wingArt(FOLDED, torn))

// Garra em gancho saindo da ponta do dedo (x, y) para a frente e para baixo, até o chão; dir -1 a vira para trás.
export const claw = ([x, y, s]: number[], dir = 1) => `M${num(x)} ${num(y - s * 0.3)}Q${num(x - s * 1.1 * dir)} ${num(y - s * 0.4)} ${num(x - s * 1.4 * dir)} ${num(y + s * 0.8)}Q${num(x - s * 0.7 * dir)} ${num(y + s * 0.25)} ${num(x + s * 0.1 * dir)} ${num(y + s * 0.35)}Z`

// As patas de cá ficam sobre o corpo, com o ombro e a coxa saltando dele como músculos (a borda some no alto, onde se
// fundem ao corpo); as de lá ficam atrás dele. Da frente: ombro largo, braço descendo até o cotovelo, que dobra para
// trás, antebraço grosso afinando até o punho e mão apoiada nos dedos, com garras grandes. Deitada, estica-se para a
// frente com a palma no chão.
export const FRONT_LIMB: Limb = {
  rest: [[368, 188], [374, 246], [359, 283], [343, 294], [313, 305]],
  half: [19, 11, 7, 7],
  bulge: [5, 3.5, 0.5],
  digits: [[[343, 294], [326, 302.7]], [[342, 296.5], [319, 303.9]], [[341, 299], [312, 304.6]]],
  claws: [[325.5, 302.6, 6], [318.5, 303.8, 7], [311.5, 304.5, 8]],
  spur: [364, 285, 4.5],
  dead: [55, 80, 95, 100],
  origin: [368, 192],
}
// De trás: coxa larga e musculosa no quadril, joelho para a frente, canela forte em diagonal até o jarrete alto (o
// vão do joelho fica entre as duas) e metatarso até os dedos. Deitada, encolhe-se sob o corpo como a de um gato deitado:
// joelho à frente no chão, canela para trás e pé apoiado à frente.
export const HIND_LIMB: Limb = {
  rest: [[496, 196], [468, 250], [509, 270], [502, 293], [460, 306]],
  half: [30, 14, 9.5, 9],
  bulge: [7, 5, 2],
  digits: [[[502, 293], [472, 302.7]], [[501, 295.5], [464.5, 303.9]], [[500, 298], [457, 304.6]]],
  claws: [[471.5, 302.6, 6], [464, 303.8, 7], [456.5, 304.5, 8]],
  spur: [518, 273, 6],
  dead: [120, -11, 152, 172],
  origin: [496, 200],
}
// Pata de trás solta, de lado no chão (Drop gira 90°): coxa deitada, canela erguida para trás e o pé virado para cima,
// com as garras no ar.
const SEVERED_HIND: Limb = { ...HIND_LIMB, dead: [90, 60, 5, -30] }
// A de cá cai diante do corpo, esticada no chão com os dedos para trás.
const SPRAWLED_HIND: Limb = { ...HIND_LIMB, dead: [90, 105, 85, 90] }

// Quadros de um ciclo de passos; o balanço do corpo usa os mesmos, no mesmo relógio (SMIL), para o pé plantado
// acompanhar o corpo descendo.
export const GAIT_FRAMES = 16
export const GAIT_CYCLE = CYCLE
export const GAIT_PHASES = { front: 0.25, hind: 0, farFront: 0.75, farHind: 0.5 } as const
// Um quarto de ciclo no ar: com as quatro fases espaçadas igualmente, só uma pata
// perde contato por vez e as outras três continuam sustentando o corpo na projeção 2D.
export const GAIT_SWING = 0.25

// Carga de cada pata ao pousar: sobe do zero e volta a ele (sin²), sem degrau no toque, para o corpo amortecer
// o peso em vez de dar um tranco.
const SUPPORT_TRANSFER_WINDOW = 0.34
const footTransferPulse = (progress: number, phase: number) => {
  const elapsed = (((progress + phase - GAIT_SWING) % 1) + 1) % 1
  return elapsed >= SUPPORT_TRANSFER_WINDOW ? 0 : Math.sin((Math.PI * elapsed) / SUPPORT_TRANSFER_WINDOW) ** 2
}
const pairTransfer = (progress: number, a: number, b: number) =>
  (footTransferPulse(progress, a) + footTransferPulse(progress, b)) / 2

/** Diferença de transferência de apoio entre dianteiras e traseiras (-1 a +1). */
export const supportBalanceAt = (progress: number) =>
  Math.max(-1, Math.min(1, (pairTransfer(progress, GAIT_PHASES.front, GAIT_PHASES.farFront) -
    pairTransfer(progress, GAIT_PHASES.hind, GAIT_PHASES.farHind)) * 2))

/** Derivada suavizada do apoio; usada como impulso visual de aceleração/desaceleração. */
export const supportTransferRateAt = (progress: number, stage: number) => {
  if (stage >= 3) return 0
  const dt = 1 / GAIT_FRAMES
  const rate = (supportBalanceAt(progress + dt) - supportBalanceAt(progress - dt)) / (2 * dt)
  return Math.max(-1, Math.min(1, rate * 0.16))
}

export const HIP_BALANCE_MAX = 0.8
const HIP_BALANCE_PIVOT: Pt = HIND_LIMB.rest[0]
// O peito afunda quando a carga passa às dianteiras (ângulo negativo abaixa o que está à frente do quadril).
export const hipBalanceAt = (progress: number, stage: number) =>
  stage >= 3 ? 0 : -HIP_BALANCE_MAX * AMPLITUDE[stage] * supportBalanceAt(progress)
// O corpo desce duas vezes por ciclo, no fundo pouco depois do pouso de cada pata de trás (0,25 e 0,75): o peso cai
// sobre a pata já apoiada, nunca antes de ela tocar o chão.
const BOB_LAG = 0.07
const bobOf = (p: number, s: number) => AMPLITUDE[s] * (1 - Math.cos(4 * Math.PI * (p - BOB_LAG)))
// A raiz das asas responde ao mesmo heave do tronco, em contrarrolagem sutil e no mesmo relógio walk.
// O limite baixo evita que esta compensação altere a pose principal de batida da asa.
export const WING_COUNTERROLL_MAX = 0.45
export const wingCounterRoll = (progress: number, stage: number) => {
  if (stage >= 3) return 0
  const response = 0.5 * bobOf(progress, stage) / 3 +
    0.32 * supportBalanceAt(progress) * AMPLITUDE[stage] +
    0.18 * supportTransferRateAt(progress, stage)
  return Math.max(-WING_COUNTERROLL_MAX, Math.min(WING_COUNTERROLL_MAX, -WING_COUNTERROLL_MAX * response))
}
// A cauda combina heave do tórax, transferência entre apoios e variação do próprio sinal de apoio.
// Os dez segmentos preservam seus comprimentos e sua onda; a correção total fica limitada a 0,8°.
export const TAIL_COUNTERPITCH_MAX = 0.8
export const tailCounterPitch = (progress: number, stage: number) => {
  const response = 0.35 * bobOf(progress, stage) / 3 +
    0.45 * supportBalanceAt(progress) * AMPLITUDE[stage] +
    0.2 * supportTransferRateAt(progress, stage)
  const pitch = -TAIL_COUNTERPITCH_MAX * response
  return Math.max(-TAIL_COUNTERPITCH_MAX, Math.min(TAIL_COUNTERPITCH_MAX, pitch))
}

// Juntas a partir da raiz, com os comprimentos da pose em pé e os ângulos dados.
export const fk = (rest: Pt[], angles: number[]) => angles.reduce<Pt[]>((j, deg, k) => [...j, add(j[k], polar(dist(rest[k], rest[k + 1]), deg))], [rest[0]])
// Pata de trás dobrada sob o corpo inclinado (crawl): deitada como na derrota, compensando a inclinação.
const TUCKED = fk(HIND_LIMB.rest, HIND_LIMB.dead.map((deg) => deg - CRAWL_TILT))
// Patas da frente nas faixas finais (pinned, slump): andando, parada em pé e deitada como a de uma esfinge, com o
// cotovelo no chão e o antebraço e a mão para a frente (ângulos já compensando o giro do slump).
const FRONT_POSE = [undefined, FRONT_LIMB.rest, fk(FRONT_LIMB.rest, [104, 150, 180, 190])]
// Deitado inteiro (rest): as patas na pose da derrota.
const RESTING = { front: fk(FRONT_LIMB.rest, FRONT_LIMB.dead), hind: fk(HIND_LIMB.rest, HIND_LIMB.dead) }

// Caminhada em quatro tempos: cada pata fica no ar por um quarto exato do ciclo; o resto é apoio.
// As quatro fases espaçadas em 0,25 não se sobrepõem, evitando tirar simultaneamente as duas patas do mesmo lado.
const REACH = 13
// Velocidade do chão (px/s): o pé apoiado corre para trás com ele, durante toda a janela de apoio.
const groundSpeed = (s: number, cycle: number, reach: number) => (2 * REACH * reach * AMPLITUDE[s]) / ((1 - GAIT_SWING) * cycle)

/**
 * Pose no instante p do ciclo (0 a 1). O dragão anda sem sair do lugar: quem corre é o chão. Apoiado, o pé fica preso
 * ao chão e vai da frente para trás; no fim do apoio o punho (ou jarrete) sobe, empurrando, e no passo a mão sai do
 * chão com os dedos pendendo e volta à frente. A raiz desce com o corpo (bob) e o cotovelo é resolvido entre ela e o
 * punho, então a pata dobra sozinha quando o peso cai sobre ela.
 */
// Passo (look.step muda): quanto o nó dos dedos sobe no meio dele, na amplitude cheia; que fração do alcance ele
// recua, para o pé pousar mais perto e sair mais atrás; quantas vezes REACH ele alcança (a passada e o chão juntos); e
// toe, quantas vezes a dobra, o atraso e o tempo de deitar de cada dedo (TOE_SPRINGS) o dragão usa.
export type Step = { lift: number; push: number; reach: number; toe?: { flex?: number; lag?: number; settle?: number } }
const STEP: Step = { lift: 7, push: 0, reach: 1 }
const stride = (rest: Pt[], p: number, bob: number, pitch: number, a: number, { lift, push, reach }: Step) => {
  const swing = p < GAIT_SWING
  const u = swing ? p / GAIT_SWING : (p - GAIT_SWING) / (1 - GAIT_SWING)
  const ease = (1 - Math.cos(Math.PI * u)) / 2
  // sin² em vez de sin: o pé sai e pousa com velocidade vertical zero, sem bater no chão.
  const w = swing ? Math.sin(Math.PI * u) ** 2 * a : 0
  const dx = ((swing ? 1 - 2 * ease : 2 * u - 1) + push) * REACH * reach * a
  const roll = (swing ? 12 * (1 - u) + 14 * Math.sin(Math.PI * u) : 12 * clamp((u - 0.6) / 0.4)) * a
  const root = spin([rest[0][0], rest[0][1] + bob], pitch, HIP_BALANCE_PIVOT)
  const knuckle: Pt = [rest[3][0] + dx, rest[3][1] - lift * w]
  const wrist = add(knuckle, polar(-dist(rest[2], rest[3]), angleOf(rest[2], rest[3]) - roll))
  const [wx, wy] = [rest[2][0] - rest[0][0], rest[2][1] - rest[0][1]]
  const bend = Math.sign(wx * (rest[1][1] - rest[0][1]) - wy * (rest[1][0] - rest[0][0]))
  const elbow = ik(root, wrist, dist(rest[0], rest[1]), dist(rest[1], rest[2]), bend)
  return [root, elbow, wrist, knuckle, add(knuckle, polar(dist(rest[3], rest[4]), angleOf(rest[3], rest[4]) - 10 * w))]
}
// Quadros do passo (o último repete o primeiro, para o laço não saltar); sem movimento, só a pose em pé; derrotado,
// deitada; com uma pose fixa (pose), só ela.
export const gaitPose = (rest: Pt[], phase: number, progress: number, stage: number, step = STEP): Pt[] =>
  stride(rest, (progress + phase) % 1, bobOf(progress, stage), hipBalanceAt(progress, stage), AMPLITUDE[stage], step)

const posesOf = (limb: Limb, phase: number, s: number, pose: Pt[] | undefined, step: Step) => {
  if (s === 4) return [fk(limb.rest, limb.dead)]
  if (pose) return [pose]
  if (STILL) return [limb.rest]
  return samples(GAIT_FRAMES).map((p) => gaitPose(limb.rest, phase, p, s, step))
}

/**
 * Dedos: um tendão flexor só, que passa atrás do punho (ou do jarrete), os dobra quando a pata se recolhe no passo, como
 * nas aves, e cada dedo o segue pela própria mola e pelo próprio amortecedor (na carne, o tendão e a almofada; no dragão
 * cibernético, um cilindro no dorso de cada dedo). O mais longo, mais pesado, dobra mais tarde e, de mola mais dura,
 * menos. No fim do passo o tendão afrouxa e as molas estendem os dedos para receber o chão; a pata pousa sobre o nó e
 * cada dedo deita no tempo dele, sem bater (como o músculo da canela freia a ponta do pé humano), o mais longo primeiro.
 */
// Do dedo mais curto ao mais longo: atraso da dobra (fração do passo), dobra e extensão (graus, na amplitude cheia) e
// quanto o amortecedor leva para deitar o dedo (fração do apoio).
const TOE_SPRINGS = [
  { lag: 0, flex: 16, extend: 9, settle: 0.06 },
  { lag: 0.1, flex: 15, extend: 7, settle: 0.045 },
  { lag: 0.2, flex: 12, extend: 5, settle: 0.03 },
]
const TOE_FRAMES = 48
// Rampa suave de 0 a 1 enquanto v vai de 0 a 1.
const ramp = (v: number) => {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}
// Ângulo do dedo sobre a base (graus; + ergue a ponta) no instante p da passada, na amplitude a, no passo do dragão.
const toeAngle = (limb: Limb, toe: number, p: number, a: number, { lift, toe: k }: Step) => {
  const { extend, ...spring } = TOE_SPRINGS[toe]
  const [lag, flex, settle] = [spring.lag * (k?.lag ?? 1), spring.flex * (k?.flex ?? 1), spring.settle * (k?.settle ?? 1)]
  if (p >= GAIT_SWING) {
    // Amortecimento crítico: o dedo deita sem passar do chão.
    const x = (p - GAIT_SWING) / (1 - GAIT_SWING) / settle
    return extend * a * (1 + x) * Math.exp(-x)
  }
  // A dobra segue a subida do nó (sin², a do stride), mas a mola cede antes de a ponta da garra (nib), girada com o
  // dedo e com o pé (que pende 10° no passo), descer a menos de um terço do que o nó subiu: o dedo pende, sem raspar.
  // Num passo baixo, em que nem o dedo reto livra o chão, ela ergue a ponta.
  const u = p / GAIT_SWING
  const w = Math.sin(Math.PI * u) ** 2 * a
  const [x, y, size] = limb.claws[toe]
  const nib: Pt = [x - size * 1.2, y + size * 0.5]
  const scrapes = (deg: number) => rotatePoint(rotatePoint(nib, limb.digits[toe][0], deg), limb.rest[3], -10 * w)[1] > nib[1] + (lift * w * 2) / 3
  let deg = extend * a * ramp((u - 0.55) / 0.45) - flex * w * ramp((u - lag) / 0.35)
  while (scrapes(deg) && deg < 45) deg += 0.25
  return deg
}
// Ângulos do dedo toe nos quadros do ciclo (o último repete o primeiro), na fase da pata.
export const toeAngles = (limb: Limb, toe: number, phase: number, a: number, step: Step) =>
  samples(TOE_FRAMES).map((p) => toeAngle(limb, toe, (p + phase) % 1, a, step))
// Peso na almofada sob o nó no instante p: nenhum no passo; no apoio, sobe ao pousar, chega ao pico a 15% e cede.
const padLoad = (p: number) => {
  if (p < GAIT_SWING) return 0
  const x = (p - GAIT_SWING) / (1 - GAIT_SWING) / 0.15
  return x * Math.exp(1 - x)
}
// Leque dos dedos (graus, da base): os de trás, mais longe, sobem um pouco, para os três aparecerem.
const TOE_FAN = [8, 4, 0]
/** Dedo toe da pata, aberto no leque e girando na base no relógio das patas enquanto ela anda, na faixa s. */
export function ToeTurn({ limb, toe, phase, s, walking, children }: { limb: Limb; toe: number; phase: number; s: number; walking: boolean; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const { cycle, step } = useContext(GaitContext)
  const turn = (deg: number) => `${num(deg + TOE_FAN[toe])} ${pt(limb.digits[toe][0])}`
  return (
    <g transform={`rotate(${turn(0)})`}>
      {walking && !STILL && <animateTransform key={cycle} attributeName="transform" type="rotate" values={toeAngles(limb, toe, phase, AMPLITUDE[s], step).map(turn).join(';')} dur={`${cycle}s`} begin={clock.run('walk', cycle)} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

/**
 * Pele da pata nas juntas j, do ombro ao nó dos dedos: dos dois lados, cada junta afastada na bissetriz dos ossos
 * vizinhos e o meio de cada osso afastado pela largura mais o músculo; o alto e a ponta fecham arredondados (ombro e
 * nó dos dedos). O
 * número de pontos é sempre o mesmo, para o SMIL poder passar de um quadro a outro.
 */
const skinOf = ({ half, bulge }: Limb, j: Pt[]) => {
  const dirs = [0, 1, 2].map((k) => polar(1, angleOf(j[k], j[k + 1])))
  const normal = ([x, y]: Pt): Pt => [-y, x]
  const bisector = (k: number): Pt => {
    const [a, b] = [normal(dirs[Math.max(0, k - 1)]), normal(dirs[Math.min(2, k)])]
    const len = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [(a[0] + b[0]) / len, (a[1] + b[1]) / len]
  }
  const side = (s: number) => [0, 1, 2, 3].flatMap((k) => {
    const joint = off(j[k], bisector(k), half[k] * s)
    return k < 3 ? [joint, off(lerp(j[k], j[k + 1], 0.5), normal(dirs[k]), ((half[k] + half[k + 1]) / 2 + bulge[k]) * s)] : [joint]
  })
  const pts = [off(j[0], dirs[0], -half[0] * 0.8), ...side(1), off(j[3], dirs[2], half[3] * 0.9), ...side(-1).reverse()]
  return `M${pt(pts[0])}${through(pts, true)}Z`
}

// Movimento rígido do osso k da pose em pé até a pose j: gira em torno da junta e a leva ao lugar novo.
const boneMove = (rest: Pt[], j: Pt[], k: number) => ({
  shift: `${num(j[k][0] - rest[k][0])} ${num(j[k][1] - rest[k][1])}`,
  turn: `${num(wrap(angleOf(j[k], j[k + 1]) - angleOf(rest[k], rest[k + 1])))} ${pt(rest[k])}`,
})

// Escamas de cada osso na pose em pé, viradas para a ponta da pata; o grupo do osso as leva quando ele se mexe. O
// primeiro osso cobre também o ombro (ou a coxa) acima da junta.
const boneFields = ({ rest, half, bulge }: Limb, seed: number, feather = false) => [0, 1, 2].map((k) => {
  const [a, b] = [rest[k], rest[k + 1]]
  const len = dist(a, b)
  const deg = angleOf(a, b)
  const [ux, uy] = polar(1, deg)
  const pad = half[k] + bulge[k]
  return scaleField(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, feather ? 7 : 5, (x, y) => {
    const u = ((x - a[0]) * ux + (y - a[1]) * uy) / len
    if (u < (k === 0 ? -0.35 : 0) || u > 1) return null
    const v = Math.abs((y - a[1]) * ux - (x - a[0]) * uy)
    return v <= half[k] + (half[k + 1] - half[k]) * u + bulge[k] * Math.sin(Math.PI * u) + 1 ? deg : null
  }, seed + k, feather)
})
const FRONT_FIELDS = boneFields(FRONT_LIMB, 5)
const HIND_FIELDS = boneFields(HIND_LIMB, 8)
// Emplumada, como numa ave: penas no ombro e na coxa (o primeiro osso), escamas do cotovelo e do joelho para baixo.
const FRONT_PLUMES = [boneFields(FRONT_LIMB, 5, true)[0], ...FRONT_FIELDS.slice(1)]
const HIND_PLUMES = [boneFields(HIND_LIMB, 8, true)[0], ...HIND_FIELDS.slice(1)]

/**
 * Cauda em TAIL_N vértebras rígidas, cada uma com inclinação (pitch, no plano do desenho) e guinada (yaw, em volta da
 * vertical: positiva vem para o aluno) próprias. A projeção de perfil encurta a vértebra virada (cos yaw) e a
 * profundidade (depth, positiva para o aluno) decide se a ponta passa por trás ou pela frente do corpo.
 */
const TAIL_N = 10
const TAIL_FRAMES = 32
export const TAIL_REST = samples(TAIL_N).map((t) => at(TAIL_SPINE, t))
export const TAIL_LEN = TAIL_REST.slice(1).map((p, k) => dist(TAIL_REST[k], p))
export const TAIL_PITCH = TAIL_REST.slice(1).map((p, k) => angleOf(TAIL_REST[k], p))
export const TAIL_HALF = samples(TAIL_N).map(tailHalf)
type TailPose = { pitch: number[]; yaw: number[]; size?: number[]; joints: Pt[]; depth: number[] }
const tailOf = (pitch: number[], yaw: number[], size?: number[]): TailPose => {
  const joints = [TAIL_REST[0]]
  const depth = [0]
  pitch.forEach((p, k) => {
    const len = TAIL_LEN[k] * (size?.[k] ?? 1)
    const flat = len * Math.cos(rad(p))
    joints.push(add(joints[k], [flat * Math.cos(rad(yaw[k])), len * Math.sin(rad(p))]))
    depth.push(depth[k] + flat * Math.sin(rad(yaw[k])))
  })
  return { pitch, yaw, size, joints, depth }
}
/**
 * Abano em onda: a base puxa e cada vértebra segue com atraso, girando um pouco mais que a anterior; a ponta vai de
 * trás do corpo para o lado do aluno e, ao mesmo tempo, a onda de altura afunda o meio e levanta a ponta. Na penúltima
 * faixa, fraco, a cauda pende até quase o chão e mal abana; derrotado, fica deitada no chão, estendida para trás. Os
 * quadros 5 e 6 são a cauda deitada do corpo que se arrasta (crawl) e do que caiu sobre os braços (slump), desfazendo
 * a inclinação do corpo (com a raiz descendo mais inclinada até o chão).
 */
const TAIL_DROOP = { pitch: [76, 62, 44, 26, 12, 4, 4, 5, 5, 2], yaw: [0, -5, -10, -15, -20, -26, -32, -38, -44, -48] }
const TAIL_LEAN = [0, CRAWL_TILT, CRAWL_TILT + SLUMP_TILT]
// Cauda estendida no chão de quem dorme (look.laid): inteira, ela passaria da borda do quadro; em vez de só virar para o
// fundo, o que achata cada vértebra, também diminui por igual com a distância (size).
const LAID = 7
const TAIL_LAID = { pitch: [43, 34, 9, 10, 10, 10, 9, 7, 5, 8], yaw: [0, 6, 14, 23, 30, 34, 37, 38, 38, 36], size: [1, 1, 0.97, 0.93, 0.89, 0.85, 0.81, 0.77, 0.74, 0.67] }
const tailPoses = (s: number) => {
  if (s === LAID) return [tailOf(TAIL_LAID.pitch, TAIL_LAID.yaw, TAIL_LAID.size)]
  if (s >= 4) return [tailOf([42, 26, 5, -1, 1, 4, 5, 6, 5, -6].map((deg, k) => deg - TAIL_LEAN[s - 4] + (s > 4 && k < 2 ? 16 : 0)), [0, -8, -18, -30, -42, -52, -58, -62, -62, -60])]
  const base = s === 3 ? TAIL_DROOP : { pitch: TAIL_PITCH, yaw: TAIL_PITCH.map(() => 0) }
  if (STILL) return [tailOf(base.pitch, base.yaw)]
  const a = AMPLITUDE[s]
  return samples(TAIL_FRAMES).map((p) => {
    const counter = tailCounterPitch(p, s)
    return tailOf(
      base.pitch.map((deg, k) => deg + a * (3 + (9 * k) / (TAIL_N - 1)) * Math.sin(2 * Math.PI * p + 1 - 0.45 * k) + counter),
      base.yaw.map((deg, k) => deg + a * (12 + (48 * k) / (TAIL_N - 1)) * Math.sin(2 * Math.PI * p - 0.35 * k)),
    )
  })
}

/**
 * Pele: as juntas projetadas afastadas pela meia largura na normal do eixo (um cilindro visto de lado), com a normal
 * sempre do mesmo lado de junta em junta, para o contorno não torcer quando uma vértebra aponta para o aluno.
 */
const tailSkin = ({ joints }: TailPose) => {
  const normals = joints.reduce<Pt[]>((ns, _, k) => {
    const [a, b] = [joints[Math.max(0, k - 1)], joints[Math.min(TAIL_N, k + 1)]]
    const len = dist(a, b)
    const prev = ns[k - 1] ?? [0, -1]
    if (len < 0.5) return [...ns, prev]
    const n: Pt = [(a[1] - b[1]) / len, (b[0] - a[0]) / len]
    return [...ns, n[0] * prev[0] + n[1] * prev[1] < 0 ? [-n[0], -n[1]] : n]
  }, [])
  const side = (s: number) => joints.map((p, k) => off(p, normals[k], TAIL_HALF[k] * s))
  const dir = (a: Pt, b: Pt) => polar(1, angleOf(a, b))
  const pts = [off(joints[0], dir(joints[0], joints[1]), -TAIL_HALF[0] * 0.8), ...side(1), off(joints[TAIL_N], dir(joints[TAIL_N - 1], joints[TAIL_N]), TAIL_HALF[TAIL_N] * 0.9), ...side(-1).reverse()]
  return `M${pt(pts[0])}${through(pts, true)}Z`
}

/**
 * Placas do ventre: a linha de baixo do cilindro projetada (vai para o meio quando o ventre se vira para o aluno) e
 * a faixa até a metade da largura, que some quando o ventre fica de costas. Começa fora do quadril, onde a raiz some.
 */
const tailPlates = ({ joints, pitch, yaw }: TailPose) => {
  const rows = joints.map((p, k) => {
    const [th, ph] = [rad(pitch[Math.min(k, TAIL_N - 1)]), rad(yaw[Math.min(k, TAIL_N - 1)])]
    const down: Pt = [-Math.sin(th) * Math.cos(ph), Math.cos(th)]
    const h = TAIL_HALF[k]
    return [off(p, down, h + 0.4), off(p, down, h * (1 - 0.5 * clamp(1 - 4 * Math.sin(th) * Math.sin(ph))))]
  })
  // Penugem do ventre emplumado: na perpendicular à linha do ventre, funda como a do tronco na raiz e afinando com a
  // cauda; sem a torção, que a faria inchar e afinar em ondas a cada passo.
  const outer = rows.map((r) => r[0])
  const fuzz = outer.map((o, k) => {
    const n = polar(1, angleOf(outer[Math.max(0, k - 1)], outer[Math.min(TAIL_N, k + 1)]) - 90)
    const inward = n[0] * (joints[k][0] - o[0]) + n[1] * (joints[k][1] - o[1]) < 0 ? -1 : 1
    return off(o, n, TAIL_HALF[k] * 0.5 * inward)
  })
  const strip = (from: Pt[][]) => ribbon(from.map((r) => r[0]), from.map((r) => r[1]))
  return {
    down: strip(outer.slice(1).map((o, k) => [o, fuzz[k + 1]])),
    // As emendas das placas do ventre de escamas, na mesma faixa da penugem.
    downSeams: outer.slice(2, -1).map((o, k) => `M${pt(o)}L${pt(fuzz[k + 2])}`).join(''),
  }
}

// Escamas e espinho de cada vértebra no sistema dela (origem na junta, +x para a ponta); o grupo da vértebra os leva.
const tailFields = (feather: boolean) => TAIL_LEN.map((len, k) => scaleField(0, -TAIL_HALF[k] - 2, len + 1.5, TAIL_HALF[k] + 2, feather ? 9 : 7, (x, y) =>
  Math.abs(y) <= TAIL_HALF[k] + ((TAIL_HALF[k + 1] - TAIL_HALF[k]) * x) / len + 1 ? 0 : null, 40 + k, feather))
const TAIL_FIELDS = tailFields(false)
const TAIL_PLUMES = tailFields(true)
// Penugem do ventre da cauda emplumada: penas pequenas só na metade de baixo de cada vértebra (y positivo), que a faixa
// do ventre recorta, continuando a do tronco até a ponta.
const TAIL_DOWN = TAIL_LEN.map((len, k) => scaleField(0, 0, len + 1.5, TAIL_HALF[k] + 2, 5, (x, y) =>
  y >= (TAIL_HALF[k] + ((TAIL_HALF[k + 1] - TAIL_HALF[k]) * x) / len) * 0.15 ? 0 : null, 60 + k, true))
const TAIL_SPIKES = TAIL_LEN.map((len, k) =>
  ridge((t, out) => [t * len, -(TAIL_HALF[k] + (TAIL_HALF[k + 1] - TAIL_HALF[k]) * t + out)], 1, () => 10 - ((k + 0.5) / TAIL_N) * 7, 1))

/**
 * Recorte da cópia da frente: um quadrilátero folgado (espinhos e lâmina cabem nele) por vértebra que passou para o
 * lado do aluno além da meia espessura do quadril (TAIL_COVER); as outras viram um ponto, mantendo o mesmo número de
 * pontos para o SMIL. A raiz, presa no quadril, nunca vem para a frente: assim a cauda não atravessa a nádega e a coxa
 * de um lado para o outro, só passa à frente delas o trecho que de fato veio para cá.
 */
const TAIL_COVER = 14
const tailCover = ({ joints, depth }: TailPose) => TAIL_LEN.map((_, k) => {
  const [a, b] = [joints[k], joints[k + 1]]
  const last = k === TAIL_N - 1
  if (k === 0 || (depth[k] + depth[k + 1]) / 2 <= TAIL_COVER) return `M${pt(a)}L${pt(a)}L${pt(a)}L${pt(a)}Z`
  const u = dist(a, b) < 0.5 ? ([1, 0] as Pt) : polar(1, angleOf(a, b))
  const n: Pt = [-u[1], u[0]]
  const [from, to] = [off(a, u, -1), off(b, u, last ? 30 : 1)]
  const [r0, r1] = [TAIL_HALF[k] + 12, last ? 24 : TAIL_HALF[k + 1] + 12]
  return `M${pt(off(from, n, r0))}L${pt(off(to, n, r1))}L${pt(off(to, n, -r1))}L${pt(off(from, n, -r0))}Z`
}).join('')

// Quadros de cada faixa: pele, placas, o movimento de cada vértebra, o espinho sumindo quando o dorso fica de costas e
// o recorte da cópia da frente.
const TAIL_ART = [0, 1, 2, 3, 4, 5, 6, LAID].map((s) => {
  const poses = tailPoses(s)
  const plates = poses.map(tailPlates)
  return {
    skin: poses.map(tailSkin),
    down: plates.map((p) => p.down),
    downSeams: plates.map((p) => p.downSeams),
    moves: TAIL_LEN.map((_, k) => poses.map(({ joints, pitch, yaw, size }) => ({ at: pt(joints[k]), squash: `${(Math.cos(rad(yaw[k])) * (size?.[k] ?? 1)).toFixed(3)} ${size?.[k] ?? 1}`, turn: num(pitch[k]) }))),
    spikes: TAIL_LEN.map((_, k) => poses.map(({ pitch, yaw }) => clamp(1 + 4 * Math.sin(rad(pitch[k])) * Math.sin(rad(yaw[k]))).toFixed(2))),
    cover: poses.map(tailCover),
  }
})

// Dedo: tubo da base (o nó, erguido) à ponta, afinando até a largura da garra, com as falanges estufadas e as dobras
// entre elas. A primeira falange desce até o chão e as duas da ponta pisam deitadas nele; flesh engrossa a primeira
// com músculo, para ela não parecer só osso.
const digit = ([base, tip]: Pt[], flesh = 0) => {
  const spine = cubicOf(base, [lerp(base, tip, 0.35)[0], tip[1]], tip)
  const half = (t: number) => 4 - t * 1.4 + flesh * (1 - t) ** 2 + 0.35 * Math.cos(6 * Math.PI * t)
  const [left, right] = [edgeOf(spine, -1, half), edgeOf(spine, 1, half)]
  return { outline: tubePath(spine, half, 12), rings: [1 / 6, 1 / 2, 5 / 6].map((t) => `M${pt(left(t, -0.4))}Q${pt(at(spine, t + 0.05))} ${pt(right(t, -0.4))}`).join('') }
}

// Parte do corpo: cor, escamas recortadas pela silhueta e o degradê de volume por cima. edge, quando a parte encosta
// em outra, traça só a borda que fica à vista (o resto da silhueta fica sem contorno, sem emenda aparente).
function Hide({ d, clip, fill, field, edge, form }: { d: string; clip: string; fill: string; field: Field; edge?: string; form?: string }) {
  const def = useDef()
  return (
    <>
      <path d={d} fill={fill} stroke={edge ? undefined : EDGE} strokeWidth={0.9} strokeOpacity={0.65} />
      <Grain clip={clip} field={field} form={form ?? def.url('dragon-body-form')} />
      {edge && <path d={edge} fill="none" stroke={EDGE} strokeWidth={0.9} strokeOpacity={0.65} />}
    </>
  )
}

/** Penugem clara do ventre emplumado (tronco e cauda): sombra, bordas finas e a raque branca de cada pena. */
function Fuzz({ field }: { field: Field }) {
  return (
    <>
      <path d={field.dark} fill="#160504" opacity={0.12} />
      <path d={field.rims} fill="none" stroke="#1A0605" strokeWidth={0.5} opacity={0.3} />
      <path d={field.glints} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
    </>
  )
}

/** O desenho da pele dentro do recorte clip: claros, escuros, bordas e brilhos do revestimento e o degradê de volume. */
export function Grain({ clip, field, form }: { clip: string; field: Field; form: string }) {
  return (
    <g clipPath={`url(#${clip})`}>
      <path d={field.light} fill={field.lit ?? '#F7B49C'} opacity={0.14} />
      <path d={field.dark} fill="#160504" opacity={0.2} />
      <path d={field.rims} fill="none" stroke="#1A0605" strokeWidth={0.7} opacity={0.55} />
      <path d={field.glints} fill="none" stroke={field.sheen ?? '#FFC9B2'} strokeWidth={0.55} opacity={field.glow ?? 0.3} />
      <rect width="680" height="330" fill={form} />
    </g>
  )
}

/**
 * Garradas no flanco, sobre a caixa torácica (curva a, controle, b). A partir de 50% abrem em feridas: lábio escuro e
 * rasgado, carne cortada e o fundo mais escuro; a 25% a do meio se escancara e as costelas atravessam as aberturas,
 * sombreadas como cilindros e com o lábio de cima projetando sombra dentro, o que dá a profundidade do corte.
 */
const GASHES: Pt[][] = [[[398, 184], [410, 196], [422, 212]], [[410, 180], [422, 192], [434, 208]], [[422, 178], [434, 190], [446, 204]], [[452, 200], [459, 209], [466, 220]], [[444, 212], [450, 219], [456, 228]]]
// Meia largura de cada ferida por faixa (as duas últimas aparecem a 50%).
const GASH_W = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [2.2, 3, 2.2, 2.2, 2], [2.8, 8, 2.8, 3, 2.6], [2.8, 8, 2.8, 3, 2.6]]
// Costelas saindo da espinha, curvando para trás e descendo para a frente até o ventre.
const RIBS = Array.from({ length: 9 }, (_, k) => 366 + 12 * k).map((x) => `M${x} 150C${x + 8} 175 ${x + 4} 215 ${x - 12} 248`).join('')
const lipOf = ([a, c, b]: Pt[], w: number) => {
  const len = dist(a, b)
  const n: Pt = [(b[1] - a[1]) / len, (a[0] - b[0]) / len]
  return { upper: `M${pt(a)}Q${pt(off(c, n, 2 * w))} ${pt(b)}`, lower: `M${pt(a)}Q${pt(off(c, n, -2 * w))} ${pt(b)}`, lens: `M${pt(a)}Q${pt(off(c, n, 2 * w))} ${pt(b)}Q${pt(off(c, n, -2 * w))} ${pt(a)}Z` }
}

export function Wounds({ s }: { s: number }) {
  const def = useDef()
  const open = GASHES.map((g, k) => ({ g, w: GASH_W[s][k] })).filter(({ w }) => w > 0)
  // A 75% ainda são só as três garradas, riscadas.
  const cuts = s === 1 ? GASHES.slice(0, 3).map(([a, c, b]) => `M${pt(a)}Q${pt(c)} ${pt(b)}`).join('') : ''
  return (
    <g strokeLinecap="round">
      {cuts && <path d={cuts} fill="none" stroke="#2E0807" strokeWidth={3.6} />}
      {cuts && <path d={cuts} fill="none" stroke="#B3332A" strokeWidth={1.5} />}
      {/* Só a ferida escancarada chega ao osso. */}
      <clipPath id={def.id('dragon-gash')}><path d={open.filter(({ w }) => w >= 5).map(({ g, w }) => lipOf(g, w * 0.7).lens).join('')} /></clipPath>
      {open.map(({ g, w }, k) => (
        <g key={k}>
          <path d={lipOf(g, w + 0.9).lens} fill="#2E0807" />
          <path d={lipOf(g, w).lens} fill="#8E211A" />
          <path d={lipOf(g, w * 0.8).lens} fill="#3A0705" />
        </g>
      ))}
      <g clipPath={def.url('dragon-gash')} fill="none">
        {s >= 3 && (
          <>
            <path d={RIBS} stroke="#1A0303" strokeWidth={5.4} opacity={0.6} />
            <path d={RIBS} stroke="#7D6A52" strokeWidth={3.8} />
            <path d={RIBS} stroke="#BFAE90" strokeWidth={2} transform="translate(-0.6 -0.3)" />
            <path d={RIBS} stroke="#EDE2CC" strokeWidth={0.6} opacity={0.6} transform="translate(-1 -0.5)" />
          </>
        )}
        {open.map(({ g, w }, k) => <path key={k} d={lipOf(g, w * 0.7).upper} stroke="#120202" strokeWidth={w * 1.1} opacity={0.65} />)}
      </g>
      {/* A borda de baixo, molhada, pega a luz. */}
      {open.map(({ g, w }, k) => <path key={k} d={lipOf(g, w).lower} fill="none" stroke="#D9584A" strokeWidth={0.7} opacity={0.8} />)}
      {s >= 2 && <path d="M422 211 Q425 221 421 226 Q417 221 422 211Z M434 207 Q437 217 433 222 Q429 217 434 207Z M466 219 Q469 228 465 232 Q461 228 466 219Z" fill={BLOOD} />}
    </g>
  )
}

function Ridge({ part }: { part: { light: string; dark: string } }) {
  return (
    <>
      <path d={part.light} fill="#E2D1B4" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.6} />
      <path d={part.dark} fill="#6B5A4C" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.6} />
    </>
  )
}

function Plates({ part, fill }: { part: { band: string; seams: string; shine: string }; fill: string }) {
  return (
    <>
      <path d={part.band} fill={fill} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
      <path d={part.band} fill="url(#dragon-belly-form)" />
      <path d={part.seams} fill="none" stroke="#4A2614" strokeWidth={0.9} opacity={0.6} />
      <path d={part.shine} fill="none" stroke="#FFE4BE" strokeWidth={0.7} opacity={0.4} />
    </>
  )
}

function Horn({ part, shade }: { part: { outline: string; rings: string }; shade?: boolean }) {
  return (
    <>
      <path d={part.outline} fill="url(#dragon-horn)" stroke="#3A2C24" strokeWidth={0.8} />
      {shade && <path d={part.outline} fill="#1A0D0A" opacity={0.4} />}
      <path d={part.rings} fill="none" stroke="#4E3F33" strokeWidth={0.8} opacity={0.6} />
      <path d={part.rings} fill="none" stroke="#FFF3DC" strokeWidth={0.5} opacity={0.45} transform="translate(-0.8 -0.6)" />
    </>
  )
}

// Caminho que passa pelos quadros frames (SMIL); com um quadro só, fica parado nele. times (keyTimes) espaça os quadros.
/**
 * Relógio das animações cíclicas (SMIL), por canal (passo, asa, fogo, chão, cenário): guarda o começo e a duração do
 * ciclo e, quando a faixa muda a duração, recomeça na mesma fase (begin no passado); parado, guarda a fase. Sem ele,
 * cada animação nova entraria na fase do relógio do documento e tudo saltaria na troca de faixa.
 */
export type Clock = { now: number; run: (channel: string, dur: number, keepTime?: boolean) => string; phase: (channel: string, at?: number) => number; since: (mark: string, on: boolean) => number }
export const ClockContext = createContext<Clock>({ now: 0, run: () => '0s', phase: () => 0, since: () => 0 })
// Passada agora: a duração do ciclo, a da faixa (GAIT_CYCLE) ou a da aparência (look.gait), o passo (Step) e a velocidade do
// chão, em px/s.
export const GaitContext = createContext({ cycle: CYCLE[0], step: STEP, pace: 0 })
function useClock(svg: RefObject<SVGSVGElement | null>): Clock {
  const cycles = useRef(new Map<string, { start: number; dur: number }>()).current
  const marks = useRef(new Map<string, number>()).current
  const now = svg.current?.getCurrentTime() ?? 0
  const phase = (channel: string, at = now) => {
    const c = cycles.get(channel)
    if (c === undefined) return 0
    return c.dur > 0 ? ((((at - c.start) / c.dur) % 1) + 1) % 1 : c.start
  }
  // Na fase, ou no tempo dentro do ciclo (keepTime), para o que é marcado em segundos, como a baforada.
  const run = (channel: string, dur: number, keepTime = false) => {
    const c = cycles.get(channel)
    if (c?.dur !== dur) {
      const into = phase(channel) * (keepTime && c?.dur ? c.dur : dur)
      cycles.set(channel, dur > 0 ? { start: now - (into % dur), dur } : { start: phase(channel), dur: 0 })
    }
    return `${cycles.get(channel)!.start.toFixed(3)}s`
  }
  // Desde quando a marca está ligada, no tempo do documento: o mesmo instante para todas as partes que a leem, mesmo
  // montadas depois; desligada, esquece, e a próxima vez que ligar marca o instante novo.
  const since = (mark: string, on: boolean) => {
    if (!on) marks.delete(mark)
    else if (!marks.has(mark)) marks.set(mark, now)
    return marks.get(mark) ?? now
  }
  return { now, run, phase, since }
}

/**
 * Troca de movimento (faixa nova): a parte vai, em SETTLE s, do quadro que estava na tela até onde o movimento novo
 * estará nesse instante, por cima do ciclo; no fim vale o que estiver por baixo (o ciclo novo ou a pose parada).
 */
export const SETTLE = 0.8
type Settle<T> = { from: T; to: T; at: number }
const pick = <T,>(frames: T[], phase: number, times?: number[]) => {
  if (times === undefined || frames.length === 1) return frames[Math.round(phase * (frames.length - 1))]
  return frames[Math.max(0, times.filter((t) => t <= phase).length - 1)]
}
// Identifica o movimento sem comparar todos os quadros.
const sigOf = (frames: string[]) => `${frames.length}${frames[0]}${frames[frames.length >> 1]}`
function useSettle<T>(frames: T[], sig: string, channel: string, times?: number[]): Settle<T> | undefined {
  const clock = useContext(ClockContext)
  const last = useRef<{ sig: string; frames: T[]; times?: number[]; move?: Settle<T> }>(undefined)
  const was = last.current
  const move = was && was.sig !== sig && !STILL ? { from: pick(was.frames, clock.phase(channel), was.times), to: pick(frames, clock.phase(channel, clock.now + SETTLE), times), at: clock.now } : was?.move
  useEffect(() => {
    last.current = { sig, frames, times, move }
  })
  return move
}
const glide = (move: Settle<string> | undefined, attributeName: string, type?: string, additive?: boolean) => move && (
  <animateTransform key={`${attributeName}${type}${move.at}`} attributeName={attributeName} type={type} values={`${move.from};${move.to}`} begin={`${move.at.toFixed(3)}s`} dur={`${SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" additive={additive ? 'sum' : undefined} />
)
const part = <T,>(move: Settle<T> | undefined, get: (v: T) => string): Settle<string> | undefined => move && { from: get(move.from), to: get(move.to), at: move.at }

/** Desvio de um ciclo: os quadros que tomam o lugar dele por dur segundos a cada begin, e se t cai num deles (on). */
type Detour<T> = { begin: string; dur: number; times: string; frames: T[]; on: (t: number) => boolean }
const detoured = <T, U>(list: Detour<T>[], draw: (frame: T) => U): Detour<U>[] => list.map((d) => ({ ...d, frames: d.frames.map(draw) }))
/** Segundos em que a asa se recolhe e em que volta à batida, e por quantas voltas da agenda (duas horas) isso fica marcado. */
const [TUCK, UNTUCK, LAPS] = [1.2, 1.4, 30]
/** Asas baixas nos trechos da agenda: saem da batida, seguram e voltam a ela; um desvio para cada fase da batida em que eles caem. */
function useLoweredWings(s: number, agenda?: Agenda, still?: boolean): Detour<WingPose>[] {
  const clock = useContext(ClockContext)
  const period = WING_EVERY[s]
  const start = agenda && period > 0 && !still && !STILL ? parseFloat(clock.run('wing', period)) : undefined
  return useMemo(() => {
    if (!agenda || start === undefined) return []
    const phaseOf = (t: number) => ((((t - start) / period) % 1) + 1) % 1
    const groups = new Map<string, [number, number][]>()
    agenda.wings.forEach(([a, b]) => {
      const key = `${phaseOf(a).toFixed(3)} ${(b - a).toFixed(2)}`
      groups.set(key, [...(groups.get(key) ?? []), [a, b]])
    })
    return [...groups.values()].map((spans) => {
      const [a, b] = spans[0]
      const ts = [...samples(9).map((u) => a + TUCK * u), ...samples(9).map((u) => b - UNTUCK * (1 - u))]
      const lowAt = (t: number) => {
        const u = clamp(Math.min((t - a) / TUCK, (b - t) / UNTUCK))
        return u * u * (3 - 2 * u)
      }
      return {
        begin: Array.from({ length: LAPS }, (_, k) => spans.map(([from]) => `${(from + k * agenda.loop).toFixed(3)}s`).join(';')).join(';'),
        dur: b - a,
        times: ts.map((t) => ((t - a) / (b - a)).toFixed(4)).join(';'),
        frames: ts.map((t) => blend(poseAt(phaseOf(t) * 10), LOWERED, lowAt(t))),
        on: (t) => spans.some(([from, to]) => t % agenda.loop >= from && t % agenda.loop < to),
      }
    })
  }, [agenda, start, period])
}

function Morph({ frames, dur, times, channel = 'walk', detours = [], ...rest }: { frames: string[]; dur: string; times?: string; channel?: string; detours?: Detour<string>[] } & SVGProps<SVGPathElement>) {
  const clock = useContext(ClockContext)
  const begin = frames.length > 1 ? clock.run(channel, parseFloat(dur)) : undefined
  const move = useSettle(frames, sigOf(frames), channel, times?.split(';').map(Number))
  return (
    <path d={frames[0]} {...rest}>
      {begin && <animate key={dur} attributeName="d" values={frames.join(';')} dur={dur} begin={begin} repeatCount="indefinite" keyTimes={times} />}
      {detours.map((d) => <animate key={`${dur} ${d.begin}`} attributeName="d" values={d.frames.join(';')} dur={`${d.dur}s`} begin={d.begin} keyTimes={d.times} />)}
      {/* No meio de um desvio não há salto a amaciar: a pose dele é a mesma em toda faixa. */}
      {move && !detours.some(({ on }) => on(clock.now)) && <animate key={move.at} attributeName="d" values={`${move.from};${move.to}`} begin={`${move.at.toFixed(3)}s`} dur={`${SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
    </path>
  )
}

/*
 * Balanço de amplitude deg em volta de origin, com a duração dur e o início begin: vai para um lado, volta e passa um
 * pouco do outro, sempre devagar nas pontas. Para um pescoço ou cabeça a mais não se mover em bloco com o resto.
 */
function Swing({ deg, origin, dur, begin, children }: { deg: number; origin: Pt; dur: number; begin: number; children: ReactNode }) {
  const turns = [0, deg, 0, -deg * 0.7, 0].map((d) => `${num(d)} ${pt(origin)}`)
  return (
    <g>
      {deg !== 0 && !STILL && <animateTransform attributeName="transform" type="rotate" values={turns.join(';')} calcMode="spline" keySplines={Array(4).fill('.45 0 .55 1').join(';')} dur={`${dur}s`} begin={`${-begin}s`} repeatCount="indefinite" />}
      {children}
    </g>
  )
}
// A nuca, onde a cabeça se apoia no pescoço (o ponto que HEAD_FIT leva para a ponta dele).
export const NAPE: Pt = [272, 92]

// Pescoço que cede em volta da raiz (look.sag), sempre montado: ao ceder e ao se recompor, o settle o leva do ângulo
// que estava ao novo, em vez de saltar.
const SAG_CYCLE = 3.6
function Sag({ degs, children }: { degs: number[]; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const turns = degs.map((d) => `${d} ${pt(NECK_ROOT)}`)
  const begin = turns.length > 1 && !STILL ? clock.run('sag', SAG_CYCLE) : undefined
  const move = useSettle(turns, sigOf(turns), 'sag')
  return (
    <g transform={`rotate(${turns[0]})`}>
      {begin && <animateTransform attributeName="transform" type="rotate" values={turns.join(';')} dur={`${SAG_CYCLE}s`} begin={begin} repeatCount="indefinite" />}
      {glide(move, 'transform', 'rotate')}
      {children}
    </g>
  )
}

// Settle de uma pata pela pata inteira, com cada junta presa à ponta do osso de cima: o nó dos dedos em linha reta
// (com o corpo subindo junto, o pé fica parado no chão), a mão e os dedos girando pelo caminho mais curto e o cotovelo
// (ou joelho) resolvido entre a raiz e o punho. Se o punho sai do alcance ou a dobra troca de lado, cada osso gira pelo
// caminho mais curto a partir da raiz. Em SWEEP trechos ao longo da curva do settle (cada u da cubic-bezier .4 0 .2 1
// dá o instante e o avanço). O deslocamento e o giro de cada osso, interpolados em separado, abriam as juntas no meio
// de uma dobra grande.
const SWEEP = 8
type BoneMove = { shift: string; turn: string }
type Sweep = { at: number; times: string; moves: BoneMove[] }
const bendOf = (j: Pt[]) => Math.sign((j[2][0] - j[0][0]) * (j[1][1] - j[0][1]) - (j[2][1] - j[0][1]) * (j[1][0] - j[0][0]))
const sweepOf = (rest: Pt[], from: Pt[], to: Pt[]) => {
  const us = Array.from({ length: SWEEP + 1 }, (_, i) => i / SWEEP)
  const es = us.map((u) => 3 * u * u * (1 - u) + u ** 3)
  const len = (k: number, e: number) => dist(from[k], from[k + 1]) + (dist(to[k], to[k + 1]) - dist(from[k], from[k + 1])) * e
  const heading = (k: number, e: number) => angleOf(from[k], from[k + 1]) + wrap(angleOf(to[k], to[k + 1]) - angleOf(from[k], from[k + 1])) * e
  const chain = (e: number) => [0, 1, 2, 3].reduce((j, k) => [...j, add(j[k], polar(len(k, e), heading(k, e)))], [lerp(from[0], to[0], e)])
  const planted = (e: number) => {
    const [root, knuckle] = [lerp(from[0], to[0], e), lerp(from[3], to[3], e)]
    const wrist = add(knuckle, polar(len(2, e), heading(2, e) + 180))
    return [root, ik(root, wrist, len(0, e), len(1, e), bendOf(from)), wrist, knuckle, add(knuckle, polar(len(3, e), heading(3, e)))]
  }
  const flat = es.map(planted)
  const poses = bendOf(from) === bendOf(to) && flat.every((j, i) => Math.abs(dist(j[1], j[2]) - len(1, es[i])) < 0.5) ? flat : es.map(chain)
  // Giro de cada osso sem saltar de volta (−180 a 180) entre um trecho e o seguinte.
  const turns = [0, 1, 2, 3].map((k) => poses.map((j) => wrap(angleOf(j[k], j[k + 1]) - angleOf(rest[k], rest[k + 1]))).reduce<number[]>((ts, t, i) => [...ts, i ? ts[i - 1] + wrap(t - ts[i - 1]) : t], []))
  return {
    eased: es,
    times: us.map((u) => (1.2 * u * (1 - u) ** 2 + 0.6 * u * u * (1 - u) + u ** 3).toFixed(3)).join(';'),
    moves: (k: number): BoneMove[] => poses.map((j, i) => ({ shift: `${num(j[k][0] - rest[k][0])} ${num(j[k][1] - rest[k][1])}`, turn: `${num(turns[k][i])} ${pt(rest[k])}` })),
  }
}
const sweepGlide = (sweep: Sweep, type: 'translate' | 'rotate') => (
  <animateTransform key={`${type}${sweep.at}`} attributeName="transform" type={type} values={sweep.moves.map((m) => (type === 'translate' ? m.shift : m.turn)).join(';')} begin={`${sweep.at.toFixed(3)}s`} dur={`${SETTLE}s`} keyTimes={sweep.times} additive={type === 'rotate' ? 'sum' : undefined} />
)

// Grupo que acompanha um osso: começa no primeiro movimento e, com mais de um, passa por eles no ciclo. Com sweep, o
// settle segue a pata inteira (sweepOf) em vez de ir direto de um movimento ao outro.
function Bone({ moves, dur, sweep, children }: { moves: BoneMove[]; dur: string; sweep?: Sweep; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const begin = moves.length > 1 ? clock.run('walk', parseFloat(dur)) : undefined
  const flat = moves.map((m) => `${m.shift}|${m.turn}`)
  const move = useSettle(moves, sigOf(flat), 'walk')
  return (
    <g transform={`translate(${moves[0].shift}) rotate(${moves[0].turn})`}>
      {begin && <animateTransform key={`${dur}t`} attributeName="transform" type="translate" values={moves.map((m) => m.shift).join(';')} dur={dur} begin={begin} repeatCount="indefinite" />}
      {begin && <animateTransform key={`${dur}r`} attributeName="transform" type="rotate" values={moves.map((m) => m.turn).join(';')} dur={dur} begin={begin} repeatCount="indefinite" additive="sum" />}
      {sweep ? sweepGlide(sweep, 'translate') : glide(part(move, (m) => m.shift), 'transform', 'translate')}
      {sweep ? sweepGlide(sweep, 'rotate') : glide(part(move, (m) => m.turn), 'transform', 'rotate', true)}
      {children}
    </g>
  )
}

// Grupo de uma vértebra da cauda: leva o sistema dela à junta, encurta na guinada e gira na inclinação.
function Vertebra({ moves, dur, children }: { moves: { at: string; squash: string; turn: string }[]; dur: string; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const begin = moves.length > 1 ? clock.run('walk', parseFloat(dur)) : undefined
  const values = (key: 'at' | 'squash' | 'turn') => moves.map((m) => m[key]).join(';')
  const move = useSettle(moves, sigOf(moves.map((m) => `${m.at}|${m.squash}|${m.turn}`)), 'walk')
  return (
    <g transform={`translate(${moves[0].at}) scale(${moves[0].squash}) rotate(${moves[0].turn})`}>
      {begin && <animateTransform key={`${dur}t`} attributeName="transform" type="translate" values={values('at')} dur={dur} begin={begin} repeatCount="indefinite" />}
      {begin && <animateTransform key={`${dur}s`} attributeName="transform" type="scale" values={values('squash')} dur={dur} begin={begin} repeatCount="indefinite" additive="sum" />}
      {begin && <animateTransform key={`${dur}r`} attributeName="transform" type="rotate" values={values('turn')} dur={dur} begin={begin} repeatCount="indefinite" additive="sum" />}
      {glide(part(move, (m) => m.at), 'transform', 'translate')}
      {glide(part(move, (m) => m.squash), 'transform', 'scale', true)}
      {glide(part(move, (m) => m.turn), 'transform', 'rotate', true)}
      {children}
    </g>
  )
}

/**
 * Cauda: pele que dobra nas vértebras, escamas de cada uma recortadas por ela, placas, espinhos e a lâmina. No modo
 * mecânico ela é composta em dois passes complementares: atrás do corpo, um clipPath inverso deixa visíveis os
 * segmentos que não vieram para a frente; depois, o passe dianteiro usa TAIL_ART.cover como recorte positivo. Os dois
 * recortes compartilham os mesmos quadros e uma região folgada, para evitar cortes/falhas quando a cauda excede o
 * viewBox durante a oscilação. Os ids são únicos por instância de Tail.
 */
function Tail({ s, fill, belly, blade, back, bones, pose = s, plume, vertebra }: { s: number; fill: string; belly: string; blade: string; back?: boolean; bones?: (k: number) => ReactNode; pose?: number; plume?: ReactNode; vertebra?: (k: number, s: number) => ReactNode }) {
  const art = TAIL_ART[pose]
  const { cycle } = useContext(GaitContext)
  const dur = `${cycle}s`
  const clock = useContext(ClockContext)
  const tailId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const def = useDef()
  const frontClipId = `dragon-tail-front-${tailId}`
  const backClipId = `dragon-tail-back-${tailId}`
  if (bones) {
    // O passe traseiro e o dianteiro usam recortes complementares sincronizados.
    // A versão anterior usava um <mask> limitado ao viewBox 680x330: quando a cauda
    // se estendia além dessa caixa, a máscara cortava os últimos segmentos e a lâmina.
    // O recorte inverso abaixo tem uma região folgada e usa evenodd para remover
    // exatamente os mesmos polígonos que o passe dianteiro revela.
    const backFrames = art.cover.map((d) => `M-160 -160H840V540H-160Z${d}`)
    return (
      <>
        <defs>
          <clipPath id={backClipId} clipPathUnits="userSpaceOnUse">
            <Morph frames={backFrames} dur={dur} fillRule="evenodd" clipRule="evenodd" />
          </clipPath>
          <clipPath id={frontClipId} clipPathUnits="userSpaceOnUse">
            <Morph frames={art.cover} dur={dur} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${back ? backClipId : frontClipId})`}>
          {TAIL_LEN.map((_, k) => <Vertebra key={k} moves={art.moves[k]} dur={dur}>{bones(k)}</Vertebra>)}
        </g>
      </>
    )
  }
  const clip = def.id(`dragon-tail-${back ? 'back' : 'front'}`)
  return (
    <g clipPath={back ? undefined : def.url('dragon-tail-cover')}>
      {!back && <clipPath id={def.id('dragon-tail-cover')}><Morph frames={art.cover} dur={dur} /></clipPath>}
      <clipPath id={clip}><Morph frames={art.skin} dur={dur} /></clipPath>
      <Morph frames={art.skin} dur={dur} fill={fill} stroke={EDGE} strokeWidth={0.9} strokeOpacity={0.65} />
      <g clipPath={`url(#${clip})`}>
        {(plume === undefined ? TAIL_FIELDS : TAIL_PLUMES).map((field, k) => (
          <Vertebra key={k} moves={art.moves[k]} dur={dur}>
            <path d={field.light} fill={field.lit ?? '#F7B49C'} opacity={0.14} />
            <path d={field.dark} fill="#160504" opacity={0.2} />
            <path d={field.rims} fill="none" stroke="#1A0605" strokeWidth={0.7} opacity={0.55} />
            <path d={field.glints} fill="none" stroke={field.sheen ?? '#FFC9B2'} strokeWidth={0.55} opacity={field.glow ?? 0.3} />
            {vertebra?.(k, s)}
          </Vertebra>
        ))}
        {plume === undefined && (
          <>
            <Morph frames={art.down} dur={dur} fill={belly} />
            <Morph frames={art.down} dur={dur} fill="url(#dragon-belly-form)" />
            <Morph frames={art.downSeams} dur={dur} fill="none" stroke="#4A2614" strokeWidth={0.9} opacity={0.6} />
          </>
        )}
        <rect width="680" height="330" fill={def.url('dragon-body-form')} />
        {/* A penugem do ventre fica sobre o volume da cauda, clara como a do tronco. */}
        {plume !== undefined && (
          <g clipPath={`url(#${clip}-belly)`}>
            <clipPath id={`${clip}-belly`}><Morph frames={art.down} dur={dur} /></clipPath>
            <Morph frames={art.down} dur={dur} fill={belly} />
            {TAIL_DOWN.map((field, k) => <Vertebra key={k} moves={art.moves[k]} dur={dur}><Fuzz field={field} /></Vertebra>)}
          </g>
        )}
      </g>
      {TAIL_SPIKES.map((spike, k) => (
        <Vertebra key={k} moves={art.moves[k]} dur={dur}>
          {plume === undefined && (
            <g opacity={art.spikes[k][0]}>
              {art.spikes[k].length > 1 && <animate key={dur} attributeName="opacity" values={art.spikes[k].join(';')} dur={dur} begin={clock.run('walk', cycle)} repeatCount="indefinite" />}
              <Ridge part={spike} />
            </g>
          )}
          {k === TAIL_N - 1 && (
            <g transform={`translate(${num(TAIL_LEN[k])} 0)`}>
              {plume ?? (
                <>
                  <path d={SPADE} fill={blade} stroke={EDGE} strokeWidth={0.8} />
                  <path d={SPADE_RIBS} fill="none" stroke="#E39B7E" strokeWidth={0.7} opacity={0.45} />
                </>
              )}
            </g>
          )}
        </Vertebra>
      ))}
    </g>
  )
}

/**
 * Pata: dedos e garras (atrás da pele), a pele, que dobra nas juntas, e, recortados por ela, as escamas de cada osso
 * e o volume. phase desloca o passo no ciclo, para as patas se alternarem. As do lado de lá são as mesmas,
 * deslocadas (dx, dy), na cor da sombra e sem escamas. A pata solta (loose), caída no chão, tem escamas mas não se
 * funde ao corpo no alto. Só de ossos (bones), cada osso da pata leva os dele, sem pele. Com pose, fica parada nela (as
 * juntas, da raiz ao fim dos dedos). turn gira a pata inteira no pivô (origin) dentro das poses, no mesmo settle dos
 * ossos: girada pelo CSS, num relógio que não é o do SMIL (o Firefox gira no compositor), a pata saía de passo com os
 * ossos e as partes dela apareciam em lugares diferentes.
 */
function Leg({ limb, kind, phase, s, fill, fields, rot, shin, loose, bones, pose, turn = 0, dx = 0, dy = 0 }: { limb: Limb; kind: 'front' | 'hind'; phase: number; s: number; fill: string; fields?: Field[]; rot?: ReactNode; shin?: (k: number) => ReactNode; loose?: boolean; bones?: (k: number, poses?: Pt[][]) => ReactNode; pose?: Pt[]; turn?: number; dx?: number; dy?: number }) {
  const { cycle, step } = useContext(GaitContext)
  const clock = useContext(ClockContext)
  const poses = posesOf(limb, phase, s, pose, step).map((j) => (turn ? j.map((p) => rotatePoint(p, limb.origin, turn)) : j))
  const def = useDef()
  const dur = `${cycle}s`
  const moves = (k: number) => poses.map((j) => boneMove(limb.rest, j, k))
  const arc = useSettle(poses, sigOf(poses.map(String)), 'walk')
  const spin = useSettle([turn], `${turn}`, 'walk')
  const swept = arc && sweepOf(limb.rest, arc.from, arc.to)
  const girdleTurn = (deg: number) => `${num(deg)} ${pt(limb.rest[0])}`
  const sweep = (k: number, girdle = false): Sweep | undefined => arc && swept && { at: arc.at, times: swept.times, moves: swept.moves(k).map(({ shift, turn: bone }, i) => ({ shift, turn: girdle ? girdleTurn(spin ? spin.from + (spin.to - spin.from) * swept.eased[i] : turn) : bone })) }
  // Só de ossos, a cintura (bones(-1): escápula ou bacia) vem antes do primeiro osso e só acompanha o corpo subindo e
  // descendo, sem girar com o passo; gira só com a pata inteira (turn).
  if (bones) {
    const girdle = moves(0).map(({ shift }) => ({ shift, turn: girdleTurn(turn) }))
    return (
      <g className={`dragon-leg ${kind} ${loose ? 'loose' : fields ? 'near' : 'far'}`} style={{ transformOrigin: `${limb.origin[0] + dx}px ${limb.origin[1] + dy}px` }}>
        <g transform={`translate(${dx} ${dy})`}>
          <Bone moves={girdle} dur={dur} sweep={sweep(0, true)}>{bones(-1, poses)}</Bone>
          {[0, 1, 2, 3].map((k) => <Bone key={k} moves={moves(k)} dur={dur} sweep={sweep(k)}>{bones(k, poses)}</Bone>)}
        </g>
      </g>
    )
  }
  const skin = poses.map((j) => skinOf(limb, j))
  // Andando, o início do laço no relógio das patas, para os dedos e a almofada.
  const walk = poses.length > 1 ? clock.run('walk', cycle) : undefined
  const clip = def.id(`dragon-${kind}-leg-${loose ? 'loose' : fields ? 'near' : 'far'}`)
  const xs = limb.rest.map(([x]) => x)
  const box = { x: Math.min(...xs) - 40, y: 150, width: Math.max(...xs) - Math.min(...xs) + 80, height: 170 }
  return (
    <g className={`dragon-leg ${kind} ${loose ? 'loose' : fields ? 'near' : 'far'}`} style={{ transformOrigin: `${limb.origin[0] + dx}px ${limb.origin[1] + dy}px` }}>
      <g transform={`translate(${dx} ${dy})`} mask={fields && !loose ? 'url(#dragon-leg-fade)' : undefined}>
        <clipPath id={clip}><Morph frames={skin} dur={dur} /></clipPath>
        {/* Espora do jarrete, presa ao metatarso: a base some sob a pele. */}
        <Bone moves={moves(2)} dur={dur}>
          <path d={claw(limb.spur, -1)} fill="url(#dragon-claw)" stroke="#3A2A22" strokeWidth={0.6} />
        </Bone>
        <Bone moves={moves(3)} dur={dur}>
          {/* Almofada carnuda sob o nó erguido, apoiada no chão atrás dos dedos: achata com o peso ao pousar e volta. */}
          <g transform={`translate(${num(limb.rest[3][0] - limb.half[3] * 0.4)} ${num(limb.rest[3][1] + limb.half[3] * 1.35)})`}>
            <g>
              {walk && <animateTransform key={dur} attributeName="transform" type="scale" values={samples(TOE_FRAMES).map((p) => padLoad((p + phase) % 1) * AMPLITUDE[s]).map((l) => `${num(1 + 0.08 * l)} ${num(1 - 0.2 * l)}`).join(';')} dur={dur} begin={walk} repeatCount="indefinite" />}
              <ellipse cy={-limb.half[3] * 0.6} rx={limb.half[3] * 0.95} ry={limb.half[3] * 0.6} fill={fill} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.65} />
            </g>
          </g>
          {/* Do dedo de trás para o da frente: os de trás mais na sombra; cada um gira na base, com a garra dele. */}
          {limb.digits.map((d, i) => {
            const toe = digit(d, kind === 'hind' ? 3 : 1.5)
            return (
              <ToeTurn key={i} limb={limb} toe={i} phase={phase} s={s} walking={Boolean(walk)}>
                <path d={toe.outline} fill={fill} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.65} />
                <path d={toe.outline} fill="#1A0605" opacity={0.3 - i * 0.12} />
                <path d={toe.rings} fill="none" stroke={EDGE} strokeWidth={0.6} opacity={0.5} />
                <path d={claw(limb.claws[i])} fill="url(#dragon-claw)" stroke="#3A2A22" strokeWidth={0.6} />
              </ToeTurn>
            )
          })}
        </Bone>
        <Morph frames={skin} dur={dur} fill={fill} stroke={EDGE} strokeWidth={0.9} strokeOpacity={0.65} />
        <g clipPath={`url(#${clip})`}>
          {fields?.map((field, k) => (
            <Bone key={k} moves={moves(k)} dur={dur}>
              <path d={field.light} fill={field.lit ?? '#F7B49C'} opacity={0.14} />
              <path d={field.rims} fill="none" stroke="#1A0605" strokeWidth={0.65} opacity={0.5} />
              <path d={field.glints} fill="none" stroke={field.sheen ?? '#FFC9B2'} strokeWidth={0.5} opacity={field.glow ?? 0.28} />
              {k === 0 && <ellipse cx={lerp(limb.rest[0], limb.rest[1], 0.3)[0]} cy={lerp(limb.rest[0], limb.rest[1], 0.3)[1]} rx={limb.half[0]} ry={limb.half[0] * 1.2} fill={def.url('dragon-muscle')} />}
            </Bone>
          ))}
          <rect {...box} fill={def.url('dragon-limb')} />
          <rect {...box} fill={fields ? def.url('dragon-near-limb') : 'url(#dragon-leg-shade)'} />
          {rot && <Bone moves={moves(0)} dur={dur}>{rot}</Bone>}
          {shin && [1, 2].map((k) => <Bone key={k} moves={moves(k)} dur={dur}>{shin(k)}</Bone>)}
        </g>
      </g>
    </g>
  )
}

/**
 * Formas da asa (membrana inteira, rasgada ou podre, nervuras, ossos, brilho, juntas e garra do
 * polegar) passando pelas poses do ciclo, uma vez só nas defs: as duas asas e o recorte das nervuras as reutilizam. As
 * asas caídas no chão (limp) usam outro jogo, parado e dobrado, para não baterem junto com as do corpo.
 */
function WingShapes({ s, torn, limp, still, plumage, mechanical, art, agenda }: { s: number; torn: number; limp?: boolean; still?: boolean; plumage?: boolean; mechanical?: boolean; art?: WingArt; agenda?: Agenda }) {
  const lowered = useLoweredWings(s, agenda, still)
  const detours = useMemo(() => (art ? detoured(lowered, art) : []), [lowered, art])
  const { all, weak }: { all: Record<string, string>[]; weak: Record<string, string> } = art ? ownWing(art) : { all: WING_FRAMES[torn], weak: WEAK_WING[torn] }
  // Repouso mecânico, crawl final e derrota usam a pose recolhida; STILL global apenas congela a pose corrente inicial.
  const frames = limp || s >= 3 || still ? [weak] : STILL || WING_EVERY[s] === 0 ? [all[0]] : all
  const timing = { dur: `${WING_EVERY[s]}s`, times: WING_TIMES, channel: 'wing' }
  const id = useDef().id(limp ? 'dragon-limp-wing' : 'dragon-wing')
  if (art) return Object.keys(weak).map((key) => <Morph key={key} id={`${id}-${key}`} frames={frames.map((f) => f[key])} detours={detoured(detours, (f) => f[key])} {...timing} />)
  return (
    <>
      {(['membrane', 'veins', 'bones', 'knuckles', 'joints', 'shine', 'thumb', ...(plumage ? ['plumes', 'coverts', 'quills'] as const : []), ...(mechanical ? ['feed'] as const : [])] as const).map((key) => (
        <Morph key={key} id={`${id}-${key}`} frames={frames.map((f) => f[key])} {...timing} />
      ))}
      <clipPath id={`${id}-clip`}><use href={`#${id}-membrane`} clipRule="evenodd" /></clipPath>
    </>
  )
}

// A base do atuador fica presa ao berço torácico; só a extremidade no úmero acompanha o ciclo da asa.
// O ponto fixo é retrotransformado pelo pivô e pela rotação externa para continuar coincidente com o suporte.
export type WingActuatorArt = { barrel: string; rod: string; highlight: string; baseEye: string; tipEye: string; pivotCap: string; c: Pt; axis: number; w: number }
export const WING_ACTUATOR_BASE: Pt = [414, 182]
const rotatePoint = (p: Pt, origin: Pt, deg: number): Pt => {
  const r = rad(deg)
  const x = p[0] - origin[0]
  const y = p[1] - origin[1]
  return [origin[0] + x * Math.cos(r) - y * Math.sin(r), origin[1] + x * Math.sin(r) + y * Math.cos(r)]
}
const capsulePath = (a: Pt, b: Pt, wa: number, wb = wa) => {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.max(0.001, Math.hypot(dx, dy))
  const n: Pt = [-dy / len, dx / len]
  const q = (p: Pt, side: number, width: number): Pt => [p[0] + n[0] * side * width, p[1] + n[1] * side * width]
  return `M${pt(q(a, 1, wa))}L${pt(q(b, 1, wb))}L${pt(q(b, -1, wb))}L${pt(q(a, -1, wa))}Z`
}
const circlePath = ([x, y]: Pt, r: number) => `M${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}Z`
export const wingActuatorGeometry = (s: number, far: boolean, pose: WingPose): WingActuatorArt => {
  const offset: Pt = far ? FAR_WING_OFFSET : [0, 0]
  const pivot = far ? FAR_WING_PIVOT : SHOULDER
  const turn = far ? FAR_DROOP[s] : WING_DROOP[s]
  const fixedWorld = add(WING_ACTUATOR_BASE, offset)
  const inverse = rotatePoint(fixedWorld, pivot, -turn)
  const base: Pt = [inverse[0] - offset[0], inverse[1] - offset[1]]
  const { elbow } = wingJoints(pose)
  const along = lerp(SHOULDER, elbow, 0.62)
  const axis = angleOf(SHOULDER, elbow) + 90
  const attach = add(along, polar(2.1, axis))
  const barrelEnd = lerp(base, attach, 0.58)
  const rodStart = lerp(base, attach, 0.53)
  return {
    barrel: capsulePath(base, barrelEnd, 2.8, 2.25),
    rod: capsulePath(rodStart, attach, 1.08, 0.92),
    highlight: `M${pt(add(base, polar(1.35, angleOf(base, barrelEnd) + 90)))}L${pt(add(barrelEnd, polar(1.05, angleOf(base, barrelEnd) + 90)))}`,
    baseEye: circlePath(base, 3.65),
    tipEye: circlePath(attach, 2.65),
    pivotCap: circlePath(SHOULDER, 6.4) + circlePath(SHOULDER, 4.7) + circlePath(SHOULDER, 2.25),
    c: lerp(base, attach, 0.5),
    axis: angleOf(base, attach),
    w: 4.1,
  }
}

export const wingCyclePoses = (s: number, still?: boolean): WingPose[] =>
  s >= 3 || still ? [FOLDED] : STILL || WING_EVERY[s] === 0 ? [poseAt(0)] : WING_T.map(poseAt)

// Pinos do cotovelo e do punho: os centros vêm da mesma cinemática que desenha úmero, rádio/ulna e dedos.
// Os três quadros de cada junta são concêntricos; os quatro parafusos permanecem nos mesmos ângulos locais.
export const wingJointHardwareGeometry = (pose: WingPose) => {
  const { elbow, wrist } = wingJoints(pose)
  const joints = [
    { p: elbow, outer: 5.0, rim: 3.85, hub: 1.9, boltOrbit: 3.55, bolt: 0.62 },
    { p: wrist, outer: 4.35, rim: 3.25, hub: 1.55, boltOrbit: 2.95, bolt: 0.54 },
  ]
  return {
    housings: joints.map(({ p, outer }) => circlePath(p, outer)).join(''),
    rims: joints.map(({ p, rim }) => circlePath(p, rim)).join(''),
    hubs: joints.map(({ p, hub }) => circlePath(p, hub)).join(''),
    fasteners: joints.map(({ p, boltOrbit, bolt }) => Array.from({ length: 4 }, (_, k) => {
      const q = add(p, polar(boltOrbit, k * 90 + 45))
      return circlePath(q, bolt)
    }).join('')).join(''),
    centers: joints.map(({ p }) => circlePath(p, 0.72)).join(''),
    c: lerp(elbow, wrist, 0.5),
    axis: angleOf(elbow, wrist),
    w: 5.0,
  }
}

/**
 * Correias sincronizadas que dobram a asa inteira com o atuador único do úmero. A polia do ombro é fixa no corpo e a do
 * cotovelo, presa ao antebraço, tem 1/1,74 do raio dela: quando o úmero gira, o antebraço gira 1,74 vez isso em relação
 * a ele, no sentido contrário, a razão que as poses da asa já seguem (recolhida, meio aberta, aberta e batendo). A segunda
 * correia, da polia presa ao úmero no cotovelo à do pulso, leva os dedos a 0,7 vez o cotovelo. As polias pequenas ficam
 * sob os pinos do cotovelo e do pulso (WingJointHardware); a grande, no ombro, à vista.
 */
const SHOULDER_PULLEY = 6.4
const beltRun = (a: Pt, ra: number, b: Pt, rb: number) => {
  const theta = (Math.acos((ra - rb) / dist(a, b)) * 180) / Math.PI
  return [-theta, theta].map((deg) => `M${pt(add(a, polar(ra, angleOf(a, b) + deg)))}L${pt(add(b, polar(rb, angleOf(a, b) + deg)))}`).join('')
}
export const wingBeltGeometry = (pose: WingPose) => {
  const { elbow, wrist } = wingJoints(pose)
  return beltRun(SHOULDER, SHOULDER_PULLEY, elbow, SHOULDER_PULLEY / 1.74) + beltRun(elbow, 2.6, wrist, 2.6 / 0.7)
}
// Correia dentada: borda escura, a borracha e os dentes em traço.
export const BELT_STROKES = [{ stroke: '#05080B', strokeWidth: 2.1 }, { stroke: '#2B3238', strokeWidth: 1.2 }, { stroke: '#8A96A0', strokeWidth: 0.5, strokeDasharray: '0.5 0.7' }]

function WingBelts({ s, far, still }: { s: number; far: boolean; still?: boolean }) {
  const frames = wingCyclePoses(s, still).map(wingBeltGeometry)
  const times = frames.length > 1 ? WING_TIMES : undefined
  return (
    <g className="cyber-wing-belts" fill="none" strokeLinecap="round" opacity={far ? 0.78 : 1}>
      {BELT_STROKES.map((style, k) => <circle key={k} cx={SHOULDER[0]} cy={SHOULDER[1]} r={SHOULDER_PULLEY} {...style} />)}
      {BELT_STROKES.map((style, k) => <Morph key={k} frames={frames} dur={`${WING_EVERY[s]}s`} times={times} channel="wing" {...style} />)}
    </g>
  )
}

function WingJointHardware({ s, far, still }: { s: number; far: boolean; still?: boolean }) {
  const poses = wingCyclePoses(s, still)
  const frames = poses.map(wingJointHardwareGeometry)
  const dur = `${WING_EVERY[s]}s`
  const times = frames.length > 1 ? WING_TIMES : undefined
  return (
    <g className="cyber-wing-joints" opacity={far ? 0.78 : 1}>
      <Morph frames={frames.map((f) => f.housings)} dur={dur} times={times} channel="wing" fill="#101B24" stroke="#02070B" strokeWidth={1.0} />
      <Morph frames={frames.map((f) => f.rims)} dur={dur} times={times} channel="wing" fill="none" stroke={far ? '#718391' : '#B7C6D0'} strokeWidth={0.82} />
      <Morph frames={frames.map((f) => f.hubs)} dur={dur} times={times} channel="wing" fill="#304653" stroke="#D0DCE4" strokeWidth={0.58} />
      <Morph frames={frames.map((f) => f.fasteners)} dur={dur} times={times} channel="wing" fill="#9AABB6" stroke="#071017" strokeWidth={0.42} />
      <Morph frames={frames.map((f) => f.centers)} dur={dur} times={times} channel="wing" fill="#071017" stroke="#D8E3E9" strokeWidth={0.42} />
    </g>
  )
}

// O olhal-base pertence ao berço torácico, não ao plano frontal da asa. Ele é desenhado
// antes da membrana para que a asa o encubra quando cruza à frente durante a batida descendente.
// A geometria continua retrotransformada pelo pivô: o centro permanece preso ao suporte do tórax.
function WingActuatorBaseEye({ s, far, still, agenda }: { s: number; far: boolean; still?: boolean; agenda?: Agenda }) {
  const detours = detoured(useLoweredWings(s, agenda, still), (pose) => wingActuatorGeometry(s, far, pose))
  const poses = wingCyclePoses(s, still)
  const art = poses.map((pose) => wingActuatorGeometry(s, far, pose))
  const dur = `${WING_EVERY[s]}s`
  const times = art.length > 1 ? WING_TIMES : undefined
  return (
    <g className="cyber-wing-actuator-base-eye">
      <Morph frames={art.map((a) => a.baseEye)} detours={detoured(detours, (a) => a.baseEye)} dur={dur} times={times} channel="wing" fill="#17232D" stroke="#8799A6" strokeWidth={0.75} />
    </g>
  )
}

function WingActuator({ s, far, still, agenda }: { s: number; far: boolean; still?: boolean; agenda?: Agenda }) {
  const detours = detoured(useLoweredWings(s, agenda, still), (pose) => wingActuatorGeometry(s, far, pose))
  const poses = wingCyclePoses(s, still)
  const art = poses.map((pose) => wingActuatorGeometry(s, far, pose))
  const dur = `${WING_EVERY[s]}s`
  const times = art.length > 1 ? WING_TIMES : undefined
  return (
    <g className="cyber-wing-actuator">
      <Morph frames={art.map((a) => a.barrel)} detours={detoured(detours, (a) => a.barrel)} dur={dur} times={times} channel="wing" fill="#263744" stroke="#050A0F" strokeWidth={1.35} strokeLinejoin="round" />
      <Morph frames={art.map((a) => a.rod)} detours={detoured(detours, (a) => a.rod)} dur={dur} times={times} channel="wing" fill="#A7B5BF" stroke="#111B23" strokeWidth={0.85} strokeLinejoin="round" />
      <Morph frames={art.map((a) => a.highlight)} detours={detoured(detours, (a) => a.highlight)} dur={dur} times={times} channel="wing" fill="none" stroke="#E1EDF3" strokeWidth={0.65} strokeLinecap="round" />
      <Morph frames={art.map((a) => a.tipEye)} detours={detoured(detours, (a) => a.tipEye)} dur={dur} times={times} channel="wing" fill="#243642" stroke="#D0DCE4" strokeWidth={0.65} />
    </g>
  )
}

// Tampa circular do pivô do ombro. É uma peça fixa na raiz, portanto precisa ficar
// atrás da membrana: na batida descendente a pele da asa passa à frente e a encobre.
// O osso do úmero e os elementos móveis continuam em primeiro plano depois da membrana.
function WingShoulderPivot() {
  return (
    <g className="cyber-wing-shoulder-pivot" data-depth-layer="under-membrane">
      <circle cx={SHOULDER[0]} cy={SHOULDER[1]} r={6.4} fill="#15222C" stroke="#03070B" strokeWidth={1.1} />
      <circle cx={SHOULDER[0]} cy={SHOULDER[1]} r={4.7} fill="none" stroke="#B5C4CE" strokeWidth={0.85} />
      <circle cx={SHOULDER[0]} cy={SHOULDER[1]} r={2.25} fill="#243947" stroke="#D8E3E9" strokeWidth={0.55} />
      <path d={`M${SHOULDER[0] - 1.3} ${SHOULDER[1]}h2.6M${SHOULDER[0]} ${SHOULDER[1] - 1.3}v2.6`} stroke="#66DDF2" strokeWidth={0.55} />
    </g>
  )
}

// Asa desenhada com as formas das defs; a do lado de lá (far) usa as cores da sombra e brilha menos.
function Wing({ s, look, far, limp }: { s: number; look: DragonLook; far?: boolean; limp?: boolean }) {
  const membrane = (far ? look.farMembrane : look.membrane)[s]
  const bone = (far ? look.far : look.skin)[s]
  const def = useDef()
  const id = def.id(limp ? 'dragon-limp-wing' : 'dragon-wing')
  // Só de ossos, sem a membrana e sem o tom dela por cima dos ossos. data-wing marca o sistema da asa para quem a
  // desmonta (ver BoneDragon).
  return (
    <g data-wing={far ? 'farWing' : 'wing'}>
      {/* Pivô do ombro e olhal fixo do pistão são ancoragens do tronco: ambos ficam sob a membrana. */}
      {look.mechanicalWing && !limp && <WingShoulderPivot />}
      {look.mechanicalWing && !limp && <WingActuatorBaseEye s={s} far={!!far} still={look.rest} agenda={look.agenda} />}
      {!look.bare && (
        <>
          <use href={`#${id}-membrane`} fill={membrane} fillRule="evenodd" stroke={EDGE} strokeWidth={0.9} strokeOpacity={0.7} />
          <use href={`#${id}-membrane`} fill={def.url('dragon-membrane')} fillRule="evenodd" />
          {!look.plumage && <use href={`#${id}-veins`} fill="none" stroke="#E7A080" strokeWidth={0.6} opacity={0.3} clipPath={`url(#${id}-clip)`} />}
        </>
      )}
      {!look.plumage && look.wing?.(id, !!far)}
      {look.mechanicalWing && !limp && <WingActuator s={s} far={!!far} still={look.rest} agenda={look.agenda} />}
      {look.wingArt ? look.wingOver?.(id, !!far) : (
        <>
          {/* Só de ossos, um contorno largo engrossa os ossos e as juntas dos dedos aparecem. */}
          {look.bare && <use href={`#${id}-bones`} fill="none" stroke={EDGE} strokeWidth={3.4} strokeLinejoin="round" />}
          <use href={`#${id}-bones`} fill={bone} stroke={look.bare ? bone : EDGE} strokeWidth={look.bare ? 1.8 : 0.8} strokeOpacity={look.bare ? 1 : 0.8} strokeLinejoin="round" />
          {!look.bare && <use href={`#${id}-bones`} fill={def.url('dragon-membrane')} />}
          <use href={`#${id}-knuckles`} fill={bone} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.8} />
          {look.bare && <use href={`#${id}-joints`} fill={bone} stroke={EDGE} strokeWidth={0.7} />}
          {look.mechanicalWing && !limp && <WingBelts s={s} far={!!far} still={look.rest} />}
          {look.mechanicalWing && !limp && <WingJointHardware s={s} far={!!far} still={look.rest} />}
          <use href={`#${id}-shine`} fill="none" stroke="#FFC9B2" strokeWidth={0.7} strokeLinecap="round" opacity={far ? 0.15 : 0.45} transform="translate(-0.8 -0.8)" />
          {/* Emplumada, as penas cobrem os dedos e o brilho deles; da asa fica à vista a borda de ataque e a garra do polegar. */}
          {look.plumage && look.wing?.(id, !!far)}
          <use href={`#${id}-thumb`} fill="url(#dragon-claw)" stroke="#3A2A22" strokeWidth={0.6} />
        </>
      )}
    </g>
  )
}

/**
 * Pequena rotação pélvica em torno da raiz do quadril, disparada pela transferência de apoio. As patas vão num
 * HipBalance invertido (feet), que desfaz o giro: a raiz delas já o segue em gaitPose e o pé apoiado fica no chão.
 */
function HipBalance({ s, active, feet, children }: { s: number; active: boolean; feet?: boolean; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const phaseTimes = samples(GAIT_FRAMES)
  const angles = active ? phaseTimes.map((p) => String(num((feet ? -1 : 1) * hipBalanceAt(p, s)))) : ['0']
  const move = useSettle(angles, angles.join('|'), 'walk', active ? phaseTimes : undefined)
  const { cycle } = useContext(GaitContext)
  const begin = active ? clock.run('walk', cycle) : undefined
  const transformOf = (angle: string) => `${angle} ${HIP_BALANCE_PIVOT[0]} ${HIP_BALANCE_PIVOT[1]}`
  return (
    <g transform={`rotate(${angles[0]} ${HIP_BALANCE_PIVOT[0]} ${HIP_BALANCE_PIVOT[1]})`} className="dragon-hip-balance">
      {begin && <animateTransform key={`hip-balance-${s}-${cycle}`} attributeName="transform" type="rotate" values={angles.map(transformOf).join(';')} keyTimes={phaseTimes.map((p) => p.toFixed(4)).join(';')} dur={`${cycle}s`} begin={begin} repeatCount="indefinite" />}
      {move && <animateTransform key={`hip-balance-settle-${move.at}`} attributeName="transform" type="rotate" values={`${transformOf(move.from)};${transformOf(move.to)}`} begin={`${move.at.toFixed(3)}s`} dur={`${SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
      {children}
    </g>
  )
}

/** Contrarrolagem das asas sincronizada ao tórax e à mesma transferência de apoio do quadril. */
function WingCounterRoll({ s, active, children }: { s: number; active: boolean; children: ReactNode }) {
  const clock = useContext(ClockContext)
  const phaseTimes = samples(GAIT_FRAMES)
  const angles = active ? phaseTimes.map((p) => String(num(wingCounterRoll(p, s)))) : ['0']
  const move = useSettle(angles, angles.join('|'), 'walk', active ? phaseTimes : undefined)
  const { cycle } = useContext(GaitContext)
  const begin = active ? clock.run('walk', cycle) : undefined
  const transformOf = (angle: string) => `${angle} ${SHOULDER[0]} ${SHOULDER[1]}`
  const cycleValues = angles.map(transformOf).join(';')
  const cycleTimes = phaseTimes.map((p) => p.toFixed(4)).join(';')
  return (
    <g transform={`rotate(${angles[0]} ${SHOULDER[0]} ${SHOULDER[1]})`} className="dragon-wing-balance">
      {begin && <animateTransform key={`wing-balance-${s}-${cycle}`} attributeName="transform" type="rotate" values={cycleValues} keyTimes={cycleTimes} dur={`${cycle}s`} begin={begin} repeatCount="indefinite" />}
      {move && <animateTransform key={`wing-balance-settle-${move.at}`} attributeName="transform" type="rotate" values={`${transformOf(move.from)};${transformOf(move.to)}`} begin={`${move.at.toFixed(3)}s`} dur={`${SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
      {children}
    </g>
  )
}

/**
 * Fogo da baforada, saindo da boca (já aberta) a cada period segundos: cresce, arde um segundo tremendo e se apaga. O
 * tremor roda sem parar, mas só aparece enquanto a labareda está visível.
 */
function Breath({ period, begin, agenda }: { period: number; begin: string; agenda?: Agenda }) {
  const def = useDef()
  return (
    <g transform="translate(166 121)" opacity={0} data-sound="breath" data-begin={parseFloat(begin)} data-period={period}>
      <animate attributeName="opacity" {...puffing(period, begin, [1.15, 1.3, 2.2, 2.55], ['0', '0', '1', '1', '0', '0'], agenda)} repeatCount="indefinite" />
      <g>
        <animateTransform attributeName="transform" type="scale" {...puffing(period, begin, [1.15, 1.45, 2.2, 2.55], ['0.05', '0.05', '1', '1.1', '0.75', '0.75'], agenda)} repeatCount="indefinite" />
        {FLAME.map((frames, k) => (
          <path key={k} d={frames[0]} fill={def.url(`dragon-fire-${k}`)}>
            <animate attributeName="d" values={[...frames, frames[0]].join(';')} dur={`${0.32 + k * 0.05}s`} repeatCount="indefinite" />
          </path>
        ))}
      </g>
    </g>
  )
}

/**
 * Aparência do dragão: paletas por faixa, olho, fogo e brasa (três tons, do claro ao escuro), a partir de que faixa a
 * asa aparece rasgada (ou se ela já vem podre, rotWings), a faixa em que cada parte se solta e cai (asas, cauda, pata de trás de lá) e camadas extras:
 * sobre o tronco (no lugar das feridas), no pescoço (no lugar dos arranhões), no alto das pernas de cá (presa à coxa e
 * ao ombro, que se mexem com o passo), na cabeça e na mandíbula (que gira junto ao abrir a boca), no chão (na frente de tudo e fora do
 * grupo que cai na derrota) e por cima de tudo (refeita a cada golpe ou ataque, como o resto do grupo do evento, e com a
 * velocidade do chão, em px/s, para o que cair nele correr junto). A camada da cabeça recebe o movimento da mandíbula
 * (JawMotion), para o que liga o crânio à mandíbula esticar junto ao abrir a boca. Com extraStage (fração da vida), a
 * aparência ganha um estágio extra dentro de uma faixa: dali para baixo, tronco, chão e a camada por cima recebem
 * extra = true. O corte (stump) vai na raiz da pata de trás solta, em (528, 192), com a pata ainda em pé. O cenário (scene) vai no fundo, atrás de tudo, com a velocidade do chão (0 parado ou sem movimento). O dracolich é
 * um dragão com outra aparência, nos mesmos movimentos. Só de ossos (bare), o dragão não desenha pele, escamas, membrana,
 * olho nem chifres: as patas e a cauda recebem os ossos de bone (de cada osso da pata ou de cada vértebra, no sistema
 * dele) e, na derrota, o corpo some, para a aparência desmontá-lo no chão (ground). Com crawl (faixa), dali até antes
 * da derrota o dragão se arrasta só nas patas da frente: corpo, asas, cauda e patas de trás inclinam CRAWL_TILT em volta
 * do ombro até a anca deitar no chão, e a pata de trás que restou fica dobrada sob ele; pescoço e patas da frente não
 * inclinam. Dentro da penúltima faixa, com pinned (fração da vida) as patas de trás caem (só de ossos, a aparência as
 * derruba no cenário) e ele para de andar, inclinado como no crawl e parado sobre as patas da frente, e com slump (fração menor) a cabeça cai e o peito deita sobre os braços. Tronco,
 * pescoço, cenário e a camada por cima recebem essa faixa final (late: 0, 1 parado ou 2 caído), para o que pende deles
 * desfazer os giros. A pele da asa (wing) vai sob os ossos dela, com o id das formas que batem (membrana, nervuras e o
 * recorte), para seguir a batida. Com rest, ele fica deitado inteiro, parado, na pose da derrota (patas, cauda estendida
 * no chão, asas fechadas, pescoço e cabeça no chão), sem andar nem cuspir fogo; ao sair dela as patas e a cauda passam
 * à pose nova em SETTLE, e as partes que o CSS da derrota gira ficam para a aparência animar.
 */
export type DragonPart = 'farWing' | 'wing' | 'tail' | 'farHind' | 'hind'
export type BonePart = 'front' | 'hind' | 'farFront' | 'farHind' | 'tail'
/** O que o pescoço articulado (DragonLook.poise) recebe: a cabeça, se ainda está presa, a amplitude e o ciclo do movimento parado e a inclinação da faixa. */
export type Poise = { head: ReactNode; amp: number; cycle: number; tilt: number }
/**
 * Movimento da mandíbula para quem desenha na cabeça: open leva um ponto para onde ele fica com a boca aberta (f, de 0
 * a 1, é quanto ele acompanha a mandíbula) e sync anima um atributo entre o valor de boca fechada e o de aberta, no
 * ritmo da baforada (nada, se a faixa não cospe fogo).
 */
export type JawMotion = { open: (p: Pt, f?: number) => Pt; sync: (attr: string, closed: string, open: string) => ReactNode }
const SHUT: JawMotion = { open: (p) => p, sync: () => null }
export type DragonLook = {
  name: string
  skin: string[]
  far: string[]
  belly: string[]
  membrane: string[]
  farMembrane: string[]
  eye: string[]
  fire: string[][]
  ember: string[]
  tornFrom: number
  rotWings?: boolean
  detach?: Partial<Record<DragonPart, number>>
  /** Passada no lugar da da faixa: a faixa cujo passo (amplitude e balanço) ela usa e a duração do ciclo. */
  gait?: { band: number; cycle: number }
  /** Passo no lugar de STEP: altura do pé e recuo. */
  step?: Step
  crawl?: number
  /** Congela a passada assim que a aparência entra na postura baixa (crawl). */
  stopAtCrawl?: boolean
  pinned?: number
  slump?: number
  extraStage?: number
  /** Defs da aparência no começo das do Dragon, com o prefixo dele (useDef): antes de qualquer uso e criadas uma vez só. */
  defs?: ReactNode
  scene?: (s: number, speed: number, late: number) => ReactNode
  stump?: ReactNode
  /** Embrulha cada parte caída no chão, nas coordenadas dela presa, com o que a aparência põe nela (corte, espasmo); com ele, a cauda e a pata levam para lá também as peças de tail, limb e shin. */
  fallen?: (part: DragonPart, piece: ReactNode) => ReactNode
  /** O que fica em volta de cada parte caída (nas coordenadas do quadro) e vai para trás junto com ela. */
  litter?: (part: DragonPart) => ReactNode
  torso?: (s: number, extra: boolean, late: number) => ReactNode
  neck?: (s: number, late: number) => ReactNode
  /** Pescoço que se dobra: desenha o pescoço e leva a cabeça na ponta dele, no lugar de neck. */
  poise?: (props: Poise) => ReactNode
  /** Por cima da asa de cá, no quadro do pescoço: para onde ele passa quando se vira para trás. */
  poiseOver?: () => ReactNode
  /** Quando a boca faz mais que soltar a baforada. */
  agenda?: Agenda
  /** Dentro da boca, atrás da mandíbula, com a inclinação do pescoço na faixa. */
  maw?: (tilt: number) => ReactNode
  /** O que cruza a junta do pescoço com o tronco: toThorax e toNeck levam um ponto de repouso de cada um à pose da faixa. */
  neckRoot?: (s: number, late: number, toThorax: (p: Pt) => Pt, toNeck: (p: Pt) => Pt) => ReactNode
  /**
   * Mais pescoços, atrás do de cá e da asa de cá (inclinam, cedem e caem junto com ele), na cor do lado de lá,
   * do mais distante ao mais perto: turn gira o pescoço na raiz (NECK_ROOT) e shift o desloca. Com head, leva a cabeça
   * desenhada com aquela aparência; sem ela, clip recorta o pescoço (nas coordenadas dele) e over desenha o toco por cima.
   * Com sway (graus), o pescoço balança em volta da raiz e a cabeça acena na nuca no ritmo dele, fora de fase com os
   * outros; lag (s) atrasa a baforada da cabeça dele. Cada um investe no seu próprio grupo, atrasado lunge (fração do
   * ciclo da investida) em relação ao de cá, para as cabeças não descerem juntas.
   */
  necks?: { turn: number; shift: Pt; head?: DragonLook; clip?: string; over?: ReactNode; sway?: number; lag?: number; lunge?: number }[]
  /** Quanto a cabeça de cá acena na nuca, em graus, no ritmo dela (para não se mover em bloco com as outras). */
  nod?: number
  /** Quanto o pescoço inteiro cede em volta da raiz, em graus (negativo baixa a cabeça), nos quadros de um ciclo. */
  sag?: (s: number, late: number) => number[] | undefined
  limb?: (kind: 'front' | 'hind', s: number) => ReactNode
  /** O que vai na canela (k 1) e no metatarso (k 2) da pata de cá, nas coordenadas de repouso da pata (FRONT_LIMB/HIND_LIMB). */
  shin?: (kind: 'front' | 'hind', k: number, s: number) => ReactNode
  /** O mesmo na pata de lá: a coxa ou o ombro (k 0), a canela (1) e o metatarso (2). */
  farLeg?: (kind: 'front' | 'hind', k: number) => ReactNode
  /** O que vai em cada vértebra k da cauda, por baixo dos espinhos: x ao longo do osso (0 a TAIL_LEN[k]), y de cima (-TAIL_HALF[k]) para a barriga. */
  tail?: (k: number, s: number) => ReactNode
  head?: (s: number, jaw: JawMotion) => ReactNode
  /** Canto da boca: cobre os dentes de cima e fica sob os espinhos da cabeça; sem jaw (cabeça avulsa), de boca fechada. */
  mouth?: (s: number, jaw: JawMotion) => ReactNode
  /** Sem os chifres da cabeça (a aparência desenha os seus em head). */
  hornless?: boolean
  jaw?: (s: number) => ReactNode
  /** A mandíbula de jaw é a inteira: a de escamas não é desenhada por baixo dela. */
  ownJaw?: boolean
  ground?: (s: number, extra: boolean, late: number) => ReactNode
  over?: (s: number, event: DragonEvent | null, speed: number, extra: boolean, late: number) => ReactNode
  bare?: boolean
  tongue?: boolean
  bone?: (part: BonePart, k: number, s: number, poses?: Pt[][]) => ReactNode
  wing?: (id: string, far: boolean) => ReactNode
  /** Estrutura hidráulica de ombro/asa, habilitada somente para o CyberDragon. */
  mechanicalWing?: boolean
  rest?: boolean
  /** Com rest, a cauda deita no chão sem achatar as vértebras (TAIL_LAID), em vez de na pose da derrota. */
  laid?: boolean
  /** Pose fixa de uma pata (juntas da raiz ao fim dos dedos), por cima da postura; sem ela, a da postura. */
  legPose?: (part: BonePart) => Pt[] | undefined
  /** Giro da pata inteira no pivô dela, que o settle leva junto com os ossos (ver Leg). */
  legTurn?: (part: BonePart) => number
  /**
   * Emplumado: penas no lugar das escamas (no corpo, no pescoço, na cabeça, nos ombros, nas coxas e na cauda), sem
   * chifres, espinhos nem placas, e a asa coberta de penas (as formas plumes, coverts e quills, que a camada wing pinta
   * por cima dos ossos). Devolve o que vai na ponta da cauda no lugar da lâmina, no sistema da última vértebra.
   */
  plumage?: (s: number) => ReactNode
  /** Tom do brilho dos degradês de volume, no lugar do quente das escamas. */
  light?: string
  /** Asa própria: as formas dela em cada pose, no lugar dos ossos, das correias e da garra; wing e wingOver as pintam. */
  wingArt?: WingArt
  /** Com wingArt, o que vai por cima do atuador: o esqueleto. */
  wingOver?: (id: string, far: boolean) => ReactNode
  /** Encaixe da cabeça no pescoço, para uma cabeça de outro tamanho; sem ele, HEAD_FIT. */
  headFit?: string
  /** Faixa cuja pose, batida e caimento as asas seguem, no lugar da faixa de vida (as do serafim seguem abertas até o fim). */
  wingBand?: (s: number) => number
}
export const DRAGON: DragonLook = {
  name: 'Dragão',
  skin: SKIN,
  far: FAR,
  belly: BELLY,
  membrane: MEMBRANE,
  farMembrane: FAR_MEMBRANE,
  eye: ['#FFF3A0', '#E7A52C', '#8C310E'],
  fire: [['#FFD27A', '#FF7A1E', '#B8260E'], ['#FFF4C2', '#FFB038', '#FF7A1E'], ['#FFFFFF', '#FFF1B0', '#FFD27A']],
  ember: ['#FFE08A', '#FF8A2A', '#FF5A1A'],
  tornFrom: 2,
}

/**
 * Parte que se solta do corpo e fica caída no chão: desloca (dx, dy), gira turn graus e achata (sx, sy) em volta de
 * origin. Na faixa em que se solta (falling) cai até lá; nas seguintes já está deitada.
 */
// turnFrom: giro da peça presa, que ela desfaz ao cair (a cabeça, do pescoço que cedia). rising: o caminho inverso, do
// chão até presa outra vez, quando a vida volta.
function Drop({ origin, to, falling, rising = false, turnFrom = [0, origin], children }: { origin: Pt; to: number[]; falling: boolean; rising?: boolean; turnFrom?: [number, Pt]; children: ReactNode }) {
  const [dx, dy, turn, sx, sy] = to
  const [ox, oy] = origin
  const [t0, [px, py]] = turnFrom
  // O relógio do SMIL é o do desenho, que já passou do 0 quando a peça cai: a queda começa ao montar, antes de pintar.
  const ref = useRef<SVGGElement>(null)
  useLayoutEffect(() => ref.current?.querySelectorAll<SVGAnimationElement>('.drop-fall').forEach((a) => a.beginElement()), [falling, rising])
  if (!falling && !rising) return <g transform={`translate(${dx} ${dy}) rotate(${turn} ${ox} ${oy}) translate(${ox} ${oy}) scale(${sx} ${sy}) translate(${-ox} ${-oy})`}>{children}</g>
  const fall = { className: 'drop-fall', begin: 'indefinite', dur: '0.8s', fill: 'freeze' as const, calcMode: 'spline' as const, keyTimes: '0;1', keySplines: rising ? '0 0 0.5 1' : '0.5 0 1 1' }
  const way = (held: string, lying: string) => (rising ? `${lying};${held}` : `${held};${lying}`)
  return (
    <g ref={ref}>
      <animateTransform attributeName="transform" type="translate" values={way('0 0', `${dx} ${dy}`)} {...fall} />
      <g>
        <animateTransform attributeName="transform" type="rotate" values={way(`0 ${ox} ${oy}`, `${turn} ${ox} ${oy}`)} {...fall} />
        <g transform={`translate(${ox} ${oy})`}>
          <g>
            <animateTransform attributeName="transform" type="scale" values={way('1 1', `${sx} ${sy}`)} {...fall} />
            <g transform={`translate(${-ox} ${-oy})`}>
              <g>
                {t0 !== 0 && <animateTransform attributeName="transform" type="rotate" values={way(`${t0} ${px} ${py}`, `0 ${px} ${py}`)} {...fall} />}
                {children}
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

const LEAVE = 680
/**
 * O que caiu fica para trás: a partir do pouso (delay, em s) corre com o chão, na velocidade dos pés, até sair do quadro,
 * e então some. Quando a velocidade muda, segue de onde está; com o dragão parado, fica onde está. O svg interno tem
 * relógio próprio no Chrome: por isso a animação começa por beginElement, e não por um begin no relógio do dragão.
 */
export function Drift({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  const { pace } = useContext(GaitContext)
  const g = useRef<SVGGElement>(null)
  const run = useRef<SVGAnimateTransformElement>(null)
  const landing = useRef(performance.now() + delay * 1000)
  const [gone, setGone] = useState(false)
  const shift = () => {
    const now = g.current?.transform.animVal
    return now && now.numberOfItems > 0 ? now.getItem(0).matrix.e : 0
  }
  useLayoutEffect(() => {
    const a = run.current
    if (a === null || STILL) return
    const x = shift()
    g.current?.setAttribute('transform', `translate(${x} 0)`)
    if (pace === 0) {
      a.endElement()
      return
    }
    a.setAttribute('values', `${x} 0;${LEAVE} 0`)
    a.setAttribute('dur', `${(LEAVE - x) / pace}s`)
    // Um temporizador, e não beginElementAt: se o dragão parar antes do pouso, o endElement não desfaz um começo marcado.
    const start = setTimeout(() => a.beginElement(), landing.current - performance.now())
    const left = () => shift() > LEAVE - 1 && setGone(true)
    a.addEventListener('endEvent', left)
    return () => {
      clearTimeout(start)
      a.removeEventListener('endEvent', left)
    }
  }, [pace])
  if (gone) return null
  return (
    <g ref={g}>
      <animateTransform ref={run} attributeName="transform" type="translate" begin="indefinite" fill="freeze" />
      {children}
    </g>
  )
}

/** Parte que se soltou do corpo: despenca (Drop) e fica para trás (Drift); a que já tinha caído quando o dragão apareceu ficou pelo caminho. */
function Shed({ fresh, children }: { fresh: boolean; children: ReactNode }) {
  const [seen] = useState(fresh)
  return seen ? <Drift delay={0.8}>{children}</Drift> : null
}

// Onde cada parte solta fica deitada no chão: deslocamento, giro e achatamento em volta da raiz (ver Drop). As asas
// deitam dobradas, achatadas e espelhadas diante do peito; a pata, de lado sobre a cauda caída, com o corte para trás.
const FALLEN: Record<DragonPart, number[]> = {
  farWing: [-150, 148, 11, -0.75, 0.7],
  wing: [-20, 148, 11, -0.8, 0.7],
  tail: [0, 54, 8, 1, 1],
  farHind: [22, 89, -90, 0.82, 0.82],
  hind: [-46, 90, -90, 0.82, 0.82],
}

// Em volta de que ponto cada parte gira ao cair: onde estava presa.
const PIVOT = { farWing: FAR_WING_PIVOT, tail: [516, 192] as Pt, farHind: [528, 196] as Pt, wing: SHOULDER }

// Degradês que a DragonHead usa com as cores da aparência (luz, músculo, olho e brasa): nas defs do Dragon e nas de
// quem a desenha fora dele.
export function HeadDefs({ look }: { look: DragonLook }) {
  const def = useDef()
  const light = look.light ?? '#FFC2A6'
  return (
    <>
      <linearGradient id={def.id('dragon-head-form')} gradientUnits="userSpaceOnUse" x1="0" y1="62" x2="0" y2="142">
        <stop offset="0" stopColor={light} stopOpacity={0.4} />
        <stop offset=".4" stopColor={light} stopOpacity={0} />
        <stop offset="1" stopColor="#1A0605" stopOpacity={0.45} />
      </linearGradient>
      <radialGradient id={def.id('dragon-muscle')}>
        <stop offset="0" stopColor={light} stopOpacity={0.28} />
        <stop offset="1" stopColor={light} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('dragon-eye')} cx="38%" cy="35%" r="70%">
        <stop offset="0" stopColor={look.eye[0]} />
        <stop offset=".35" stopColor={look.eye[1]} />
        <stop offset="1" stopColor={look.eye[2]} />
      </radialGradient>
      <radialGradient id={def.id('dragon-ember')}>
        <stop offset="0" stopColor={look.ember[0]} />
        <stop offset=".45" stopColor={look.ember[1]} stopOpacity={0.8} />
        <stop offset="1" stopColor={look.ember[2]} stopOpacity={0} />
      </radialGradient>
    </>
  )
}

/**
 * Cabeça do dragão, sem o encaixe no pescoço (HEAD_FIT): crânio, mandíbula que abre na baforada (a cada fire segundos,
 * de fireBegin), olho, narina com fumaça e brasa, chifres e o que a aparência põe nela. asleep fecha o olho com a
 * pálpebra (dragon-lid), que a isca do túmulo (Barrow) abre ao acordar.
 */
export function DragonHead({ s, look = DRAGON, fire = 0, fireBegin, jaw, asleep }: { s: number; look?: DragonLook; fire?: number; fireBegin?: string; jaw?: JawMotion; asleep?: boolean }) {
  const { bare } = look
  const def = useDef()
  const plumed = look.plumage !== undefined
  const coat = plumed ? PLUMES : SCALES
  const [skin, far, belly] = [look.skin[s], look.far[s], look.belly[s]]
  const gape = (deg: number) => `${num(deg)} ${pt(HINGE)}`
  // Trocar dur e begin de uma animação em curso não a reinicia: com outra agenda, ela nasce de novo.
  const rhythm = `${s}${look.agenda ? '-agenda' : ''}`
  return (
    <>
      {jaw && look.maw?.(HEAD_TILT[s])}
      {!bare && (
        <>
          {!plumed && !look.hornless && <Horn part={FAR_HORN} shade />}
          <path d={MOUTH} fill="url(#dragon-mouth)" />
          <Hide d={UPPER_PATH} clip="dragon-head-clip" fill={skin} field={coat.head} form={def.url('dragon-head-form')} />
          <g clipPath="url(#dragon-head-clip)">
            <ellipse cx="234" cy="87" rx="16" ry="9" fill="url(#dragon-occlusion)" />
            <ellipse cx="272" cy="106" rx="16" ry="12" fill={def.url('dragon-muscle')} opacity={0.6} />
          </g>
        </>
      )}
      {/* Mandíbula: gira na quina da boca para abrir na baforada. */}
      <g>
        {fire > 0 && <animateTransform key={rhythm} attributeName="transform" type="rotate" {...puffing(fire, fireBegin, [1, 1.25, 2.3, 2.6], [0, 0, JAW_OPEN, JAW_OPEN, 0, 0].map(gape), look.agenda, look.agenda?.jaw.map(([t, a]) => [t, gape(a)]))} repeatCount="indefinite" />}
        {!bare && !look.ownJaw && (
          <>
            <Hide d={JAW_PATH} clip="dragon-jaw-clip" fill={skin} field={coat.head} form={def.url('dragon-head-form')} />
            {!plumed && <Plates part={CHIN_PLATES} fill={belly} />}
            {!plumed && <Ridge part={JAW_RIDGE} />}
            <path d={LOWER_FANGS} fill="url(#dragon-tooth)" stroke="#5A3B2C" strokeWidth={0.5} />
          </>
        )}
        {look.jaw?.(s)}
        {s === 4 && look.tongue !== false && <path d="M170 120 Q168 127 155 128.5 Q161 125 161 120Z" fill="#9B4B4B" stroke="#542020" strokeWidth={0.6} />}
      </g>
      {!bare && (
        <>
          <path d={FANGS} fill="url(#dragon-tooth)" stroke="#5A3B2C" strokeWidth={0.5} />
          {look.mouth?.(s, jaw ?? SHUT)}
          {!plumed && <Ridge part={HEAD_RIDGE} />}

          <path d="M145.5 97.5 Q150 94.5 155 97 Q150.5 99 145.5 97.5Z" fill="#120605" />
          <path d="M145 95.8 Q150 92.6 156 95.4" fill="none" stroke="#FFC9B2" strokeWidth={0.6} opacity={0.5} />
          {s < 4 && <ellipse className="dragon-ember" cx="150" cy="97.3" rx="3.2" ry="1.7" fill={def.url('dragon-ember')} />}

          <path d="M220 88 Q229 80.5 244 83.5 Q240 90.5 222 90Z" fill="#160807" />
          {s < 4 && (
            <g>
              <ellipse cx="233" cy="86.2" rx="5.6" ry="4.2" fill={def.url('dragon-eye')} />
              <ellipse cx="234" cy="86.2" rx="1.2" ry="3.9" fill="#120704" />
              <circle cx="231" cy="84.4" r="1" fill="#FFF4D7" />
              {s === 3 && <path d="M220 88 Q229 80.5 244 83.5 Q236 88 220 88Z" fill={skin} />}
            </g>
          )}
          {asleep && <path className="dragon-lid" d="M220 88 Q229 80.5 244 83.5 Q240 90.5 222 90Z" fill={skin} stroke="#160807" strokeWidth={0.6} />}
          {s === 4 && <path d="M220 88 Q229 80.5 244 83.5 Q240 90.5 222 90Z" fill={skin} />}
          <path d={s === 4 ? 'M220.5 88.6 Q232 91 243.5 84.5' : 'M220 88 Q229 80.5 244 83.5'} fill="none" stroke="#160807" strokeWidth={1.3} strokeLinecap="round" />
          <path d="M212 84 Q228 72 252 75 Q264 78 270 86 Q254 79 238 80 Q224 81 212 84Z" fill={far} stroke={EDGE} strokeWidth={0.7} />
          <path d="M214 82.6 Q230 73.4 252 76.2" fill="none" stroke="#FFC9B2" strokeWidth={0.8} opacity={0.45} />

          {!plumed && !look.hornless && <Horn part={s < 2 ? NEAR_HORN : BROKEN_HORN} />}
          {s < 4 && (
            <g className="dragon-smoke">
              {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={147 - (k % 2) * 2} cy={95} r={3 + (k % 3)} fill="url(#dragon-smoke)" style={{ '--delay': `${-k * 0.52}s` } as CSSProperties} />)}
            </g>
          )}
          {s >= 2 && <path d="M262 92 Q265 104 260 109 Q255 104 262 92Z" fill={BLOOD} />}
        </>
      )}
      {jaw && look.head?.(s, jaw)}
      {fireBegin && <Breath key={rhythm} period={fire} begin={fireBegin} agenda={look.agenda} />}
    </>
  )
}

/**
 * Dragão da batalha, no mesmo desenho naturalista da kitsune: escamas geradas uma vez (ruído fixo) seguindo o
 * sentido de cada parte, placas no ventre, espinhos com lado de luz e de sombra, chifres com anéis, asa de ossos e
 * membrana com nervuras, e volume só por degradês. O desenho se degrada por faixa de vida: cortes (≤75%), chifre
 * quebrado, asa rasgada e sangue (≤50%), cor apagada, cabeça e asa caídas e olho fechando (≤25%), derrota deitada
 * de olho fechado (0). Parado, ele investe com a cabeça, recolhe, abre e bate as asas, abana a cauda (a ponta passa de trás para a frente do corpo) e marcha no lugar, cada vez
 * menos conforme se machuca; da narina sai fumaça e brilha a brasa. Os passos, a cauda, as asas e o balanço do corpo são SMIL (as
 * patas dobram nas juntas, com o pé plantado; a cauda, nas vértebras), o resto fica no Dragon.css; o único desfoque é o da sombra no chão, que
 * não se mexe.
 */
export function Dragon({ hp, max, event, look = DRAGON }: { hp: number; max: number; event: DragonEvent | null; look?: DragonLook }) {
  const s = stageOf(hp, max)
  const scope = useScope()
  const def = scoped(scope)
  const plumed = look.plumage !== undefined
  const coat = plumed ? PLUMES : SCALES
  const [frontCoat, hindCoat] = plumed ? [FRONT_PLUMES, HIND_PLUMES] : [FRONT_FIELDS, HIND_FIELDS]
  const plume = look.plumage?.(s)
  const light = look.light ?? '#FFC2A6'
  const skin = look.skin[s]
  const far = look.far[s]
  const belly = look.belly[s]
  // Faixas finais dentro da penúltima: 1 sem as patas de trás e parado (pinned), 2 caído sobre os braços (slump).
  const late = s !== 3 ? 0 : hp / max <= (look.slump ?? 0) ? 2 : hp / max <= (look.pinned ?? 0) ? 1 : 0
  // Faixa final em que estava antes da derrota: a cabeça e o que caiu nela ficam no chão.
  const lastLate = useRef(0)
  useEffect(() => {
    if (s < 4) lastLate.current = late
  })
  const prior = s === 4 ? lastLate.current : late
  // Já em cena: o que se solta daqui em diante cai à vista; o que já faltava quando ele apareceu, não.
  const live = useRef(false)
  useEffect(() => {
    live.current = true
  }, [])
  const svg = useRef<SVGSVGElement>(null)
  const body = useRef<SVGGElement>(null)
  const clock = useClock(svg)
  // Quanto o pescoço cedia (look.sag) quando a cabeça se soltou, ou quanto cederá quando ela, com a vida de volta, subir
  // do chão até ele: a queda parte dali e a subida termina ali.
  const sag = look.sag?.(s, late)
  const lastSag = useRef<number[]>(undefined)
  useEffect(() => {
    lastSag.current = sag
  })
  const loose = useRef(0)
  const [rising, setRising] = useState(false)
  if (late === 2 && lastLate.current === 1) loose.current = lastSag.current ? pick(lastSag.current, clock.phase('sag')) : 0
  if (late === 1 && lastLate.current === 2 && !rising && !STILL) {
    loose.current = sag ? pick(sag, clock.phase('sag', clock.now + SETTLE)) : 0
    setRising(true)
  }
  useEffect(() => {
    if (!rising) return
    const t = setTimeout(() => setRising(false), SETTLE * 1000)
    return () => clearTimeout(t)
  }, [rising])
  const crawling = (look.crawl !== undefined && s >= look.crawl && s < 4) || late > 0
  const gaitStopped = STILL || look.rest || late > 0 || (look.stopAtCrawl === true && crawling)
  // A passada mais longa (step.reach) alonga o ciclo junto, para o chão seguir na mesma velocidade.
  const step = look.step ?? STEP
  const { band, cycle: beat } = look.gait ?? { band: s, cycle: CYCLE[s] }
  const cycle = beat * step.reach
  const pace = gaitStopped ? 0 : groundSpeed(band, cycle, step.reach)
  const dash = pace > 0 ? Number(num(24 / pace)) : 0
  const dashBegin = clock.run('dash', dash)
  const motion = { '--amp': gaitStopped ? 0 : AMPLITUDE[band], '--cycle': `${cycle}s` } as CSSProperties
  const fire = STILL || look.rest ? 0 : FIRE_EVERY[s]
  const fireBegin = fire > 0 ? clock.run('fire', fire, true) : undefined
  // O golpe e o ataque são animações CSS: reiniciadas aqui, sem remontar o corpo (o que cortaria as transições).
  useLayoutEffect(() => {
    const g = body.current
    if (g === null || event === null) return
    g.classList.remove('hit', 'attack')
    void g.getBoundingClientRect()
    g.classList.add(event.kind)
  }, [event?.id])
  // A investida da cabeça é CSS com a duração da faixa (--cycle): ao mudar, segue na mesma fase.
  const spans = useRef(new WeakMap<Animation, number>()).current
  useLayoutEffect(() => {
    svg.current?.getAnimations({ subtree: true }).forEach((a) => {
      const dur = Number(a.effect?.getTiming().duration)
      const was = spans.get(a)
      if (was && was !== dur && a.currentTime !== null) a.currentTime = ((Number(a.currentTime) % was) / was) * dur
      spans.set(a, dur)
    })
  }, [s, cycle])
  const extra = look.extraStage !== undefined && max > 0 && hp / max <= look.extraStage
  const jawAt = (begin: string | undefined): JawMotion => ({
    open: ([x, y], f = 1) => {
      const a = (JAW_OPEN * f * Math.PI) / 180
      const [dx, dy] = [x - HINGE[0], y - HINGE[1]]
      return [HINGE[0] + dx * Math.cos(a) - dy * Math.sin(a), HINGE[1] + dx * Math.sin(a) + dy * Math.cos(a)]
    },
    sync: (attr, closed, open) => fire > 0 && <animate key={s} attributeName={attr} values={[closed, closed, open, open, closed, closed].join(';')} keyTimes={beats(fire, [1, 1.25, 2.3, 2.6])} dur={`${fire}s`} begin={begin} repeatCount="indefinite" />,
  })
  const jaw = jawAt(fireBegin)
  const lagged = (lag = 0) => fireBegin && `${(parseFloat(fireBegin) + lag).toFixed(3)}s`
  // Partes que a aparência solta: somem do corpo na faixa em que caem (detach) e nas seguintes; as patas de trás, a
  // partir de pinned, se a aparência o tiver (a que já tinha caído não cai de novo).
  const wingRot = look.rotWings ? 2 : Number(s >= look.tornFrom)
  const hindLost = (part: DragonPart) => late > 0 && look.pinned !== undefined && (part === 'hind' || part === 'farHind')
  const fell = (part: DragonPart) => hindLost(part) || (look.detach?.[part] ?? 5) <= s
  const kept = (part: DragonPart) => !fell(part)
  const drops = (part: DragonPart) => !STILL && (late === 0 ? look.detach?.[part] === s : late === 1 && hindLost(part) && (look.detach?.[part] ?? 5) > s)
  // Somado ao transform do grupo, para não apagar a inclinação de quem se arrasta (crawl).
  const bob = pace > 0 && <animateTransform key={`${band}-${cycle}`} attributeName="transform" type="translate" additive="sum" values={samples(GAIT_FRAMES).map((p) => `0 ${num(bobOf(p, band))}`).join(';')} dur={`${cycle}s`} begin={clock.run('walk', cycle)} repeatCount="indefinite" />
  const ws = look.wingBand?.(s) ?? s
  const wingBalanceActive = pace > 0 && !STILL && !look.rest && late === 0 && ws < 3
  const hipBalanceActive = pace > 0 && !STILL && !look.rest && late === 0 && s < 3 && !crawling
  const { bare, bone } = look
  const bones = (part: BonePart) => bone && ((k: number, poses?: Pt[][]) => bone(part, k, s, poses))
  const shins = (kind: 'front' | 'hind') => look.shin && ((k: number) => look.shin?.(kind, k, s))
  const farLeg = (kind: 'front' | 'hind') => look.farLeg && { rot: look.farLeg(kind, 0), shin: (k: number) => look.farLeg?.(kind, k) }
  // Desenho de cada parte solta. Com fallen, a cauda e a pata levam também as peças da aparência.
  const pieces = {
    farWing: <g transform={`translate(${pt(FAR_WING_OFFSET)})`}><Wing s={s} look={look} far limp /></g>,
    tail: <Tail s={4} fill={skin} belly={belly} blade={far} back plume={plume} vertebra={look.fallen ? look.tail : undefined} />,
    farHind: <><Leg limb={SEVERED_HIND} kind="hind" phase={0} s={4} fill={skin} fields={hindCoat} rot={look.fallen ? look.limb?.('hind', s) : undefined} shin={look.fallen ? shins('hind') : undefined} loose dx={32} dy={-4} />{look.stump}</>,
    wing: <Wing s={s} look={look} limp />,
  }
  // Inclinações e o encaixe do pescoço em CSS (.dragon-glide), para passarem de uma faixa a outra sem salto.
  const tilt = { rotate: `${crawling ? CRAWL_TILT : 0}deg`, transformOrigin: `${CRAWL_PIVOT[0]}px ${CRAWL_PIVOT[1]}px` } as CSSProperties
  const tailPose = look.rest ? (look.laid ? LAID : 4) : crawling ? 5 + Number(late === 2) : band
  const [rx, ry] = crawling ? spin(NECK_ROOT, CRAWL_TILT, CRAWL_PIVOT) : NECK_ROOT
  const [hx, hy] = spin(NECK_ROOT, HEAD_TILT[s], HEAD_ORIGIN)
  const neckShift = { translate: s < 4 ? `${num(rx - hx)}px ${num(ry - hy)}px` : '0px 0px' } as CSSProperties
  // Levam um ponto do tronco ou do pescoço, desenhado em repouso, para onde a faixa o pôs, no referencial do grupo externo.
  const toThorax = (p: Pt) => (crawling ? spin(p, CRAWL_TILT, CRAWL_PIVOT) : p)
  const toNeck = (p: Pt) => add(spin(p, HEAD_TILT[s], HEAD_ORIGIN), [rx - hx, ry - hy])
  const headOff = prior === 2 || rising
  // Na postura baixa, as patas dianteiras ficam apoiadas e imóveis; só a próxima faixa de dano desprende a pata distante.
  const frontPose = look.rest ? RESTING.front : late > 0 ? FRONT_POSE[late] : look.stopAtCrawl && crawling ? FRONT_POSE[1] : undefined
  // Corte na raiz da pata de trás de cá: o stump vem desenhado na raiz da de lá, 32 px à direita e 4 acima.
  const nearStump = <g transform="translate(-32 4)">{look.stump}</g>
  // A asa de cá, com a raiz deitada no dorso: sobre o corpo e, só de ossos, também sobre o pescoço e as patas, que sem
  // pele ficariam por cima da raiz dela.
  const nearWing = (
    <g className="dragon-glide" style={tilt}>
      {bob}
      {kept('wing') && (
        <g className="dragon-wing" style={{ transform: `rotate(${WING_DROOP[ws]}deg)`, transformOrigin: `${SHOULDER[0]}px ${SHOULDER[1]}px` }}>
          <WingCounterRoll s={band} active={wingBalanceActive}>
            <Wing s={s} look={look} />
          </WingCounterRoll>
        </g>
      )}
    </g>
  )

  const head = <Swing deg={s < 4 ? look.nod ?? 0 : 0} origin={NAPE} dur={2.9} begin={0}><g transform={look.headFit ?? HEAD_FIT}><DragonHead s={s} look={look} fire={fire} fireBegin={fireBegin} jaw={jaw} /></g></Swing>
  const skull = <g className="dragon-skull">{head}</g>
  const onNeck = (part: ReactNode) => (
    <g className="dragon-glide" style={neckShift}>
      {bob}
      <g className="dragon-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}><Sag degs={sag ?? [0]}>{part}</Sag></g>
    </g>
  )
  return (
    <ClockContext.Provider value={clock}>
    <GaitContext.Provider value={{ cycle, step, pace }}>
    <DefsScope.Provider value={scope}>
    <svg ref={svg} className={`dragon ${s === 4 || look.rest ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" overflow="visible" role="img" aria-label={`${look.name} com ${hp} de ${max} pontos de vida`}>
      <defs>
        {look.defs}
        <WingShapes s={ws} torn={wingRot} still={look.rest} plumage={plumed} mechanical={look.mechanicalWing} art={look.wingArt} agenda={look.agenda} />
        {look.detach && <WingShapes s={ws} torn={Math.max(1, wingRot)} limp plumage={plumed} mechanical={look.mechanicalWing} art={look.wingArt} />}
        {/* Mesmo degradê, em coordenadas absolutas, no corpo, pescoço e cauda: as emendas não aparecem. */}
        <linearGradient id={def.id('dragon-body-form')} gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="258">
          <stop offset="0" stopColor={light} stopOpacity={0.36} />
          <stop offset=".3" stopColor={light} stopOpacity={0} />
          <stop offset=".7" stopColor="#1A0605" stopOpacity={0.08} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.5} />
        </linearGradient>
        <HeadDefs look={look} />
        <linearGradient id={def.id('dragon-limb')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={light} stopOpacity={0.22} />
          <stop offset=".45" stopColor={light} stopOpacity={0} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.4} />
        </linearGradient>
        {/* Sombra do ventre no alto das patas, na mesma altura em todas, para emendar com o corpo. */}
        <linearGradient id="dragon-leg-shade" gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="310">
          <stop offset="0" stopColor="#1A0605" stopOpacity={0.5} />
          <stop offset=".45" stopColor="#1A0605" stopOpacity={0} />
          <stop offset=".85" stopColor="#1A0605" stopOpacity={0} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.3} />
        </linearGradient>
        {/* Patas de cá: o alto do ombro e da coxa some aos poucos no corpo, sem borda, e o volume acompanha o do corpo. */}
        <linearGradient id="dragon-leg-ramp" gradientUnits="userSpaceOnUse" x1="0" y1="168" x2="0" y2="232">
          <stop offset="0" stopColor="#000" />
          <stop offset=".45" stopColor="#555" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id="dragon-leg-fade" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
          <rect width="680" height="330" fill="url(#dragon-leg-ramp)" />
        </mask>
        <linearGradient id={def.id('dragon-near-limb')} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="310">
          <stop offset="0" stopColor={light} stopOpacity={0.3} />
          <stop offset=".3" stopColor={light} stopOpacity={0} />
          <stop offset=".65" stopColor="#1A0605" stopOpacity={0.15} />
          <stop offset="1" stopColor="#1A0605" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="dragon-belly-form" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE2B8" stopOpacity={0.35} />
          <stop offset=".5" stopColor="#FFE2B8" stopOpacity={0} />
          <stop offset="1" stopColor="#2A1206" stopOpacity={0.45} />
        </linearGradient>
        <linearGradient id={def.id('dragon-membrane')} gradientUnits="userSpaceOnUse" x1="340" y1="40" x2="560" y2="190">
          <stop offset="0" stopColor={look.light ?? '#F0A27E'} stopOpacity={0.5} />
          <stop offset=".45" stopColor={look.light ?? '#F0A27E'} stopOpacity={0} />
          <stop offset="1" stopColor="#120403" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id="dragon-horn" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF0CE" />
          <stop offset=".42" stopColor="#B8A58A" />
          <stop offset="1" stopColor="#51463E" />
        </linearGradient>
        <linearGradient id="dragon-claw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7EBD8" />
          <stop offset=".55" stopColor="#BFAE96" />
          <stop offset="1" stopColor="#4A3E35" />
        </linearGradient>
        <linearGradient id="dragon-tooth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6E4" />
          <stop offset="1" stopColor="#CDB894" />
        </linearGradient>
        <radialGradient id="dragon-mouth" cx=".97" cy=".45" r=".35">
          <stop offset="0" stopColor="#FF9A40" />
          <stop offset=".45" stopColor="#8A2812" />
          <stop offset="1" stopColor="#2A0A08" />
        </radialGradient>
        <radialGradient id="dragon-occlusion">
          <stop offset="0" stopColor="#120403" stopOpacity={0.45} />
          <stop offset="1" stopColor="#120403" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dragon-smoke">
          <stop offset="0" stopColor="#CFC6BD" stopOpacity={0.8} />
          <stop offset=".6" stopColor="#B4AAA0" stopOpacity={0.35} />
          <stop offset="1" stopColor="#B4AAA0" stopOpacity={0} />
        </radialGradient>
        <filter id="dragon-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="dragon-torso-clip"><path d={TORSO_PATH} /></clipPath>
        <clipPath id="dragon-neck-clip"><path d={NECK_PATH} /></clipPath>
        <clipPath id="dragon-head-clip"><path d={UPPER_PATH} /></clipPath>
        <clipPath id="dragon-jaw-clip"><path d={JAW_PATH} /></clipPath>
        {/* Fogo: claro na boca, esfriando e sumindo para a ponta; uma por camada, de fora para dentro. */}
        {look.fire.map(([a, b, c], k) => (
          <linearGradient key={k} id={def.id(`dragon-fire-${k}`)} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor={a} />
            <stop offset=".45" stopColor={b} stopOpacity={0.9} />
            <stop offset="1" stopColor={c} stopOpacity={0} />
          </linearGradient>
        ))}
      </defs>
      {/* A passada e a batida de asa, para a sonoplastia (battle/score.ts). */}
      {pace > 0 && <g data-sound="gait" data-begin={parseFloat(clock.run('walk', cycle))} data-period={cycle} />}
      {WING_EVERY[ws] > 0 && !look.rest && !STILL && kept('wing') && <g data-sound="wing" data-begin={parseFloat(clock.run('wing', WING_EVERY[ws]))} data-period={WING_EVERY[ws]} />}

      {look.scene?.(s, pace, prior)}
      <ellipse cx="420" cy="310" rx="180" ry="7" fill="#000" opacity={0.35} filter="url(#dragon-soft-shadow)" />
      <path d="M50 310 L650 310" stroke="currentColor" strokeWidth={1.2} opacity={0.2} />
      {/* O chão corre para trás na velocidade dos pés apoiados: é ele que anda, não o dragão. */}
      <path d="M50 311 L650 311" stroke="currentColor" strokeWidth={1.6} strokeDasharray="1.2 7 2.4 13.4" strokeDashoffset={num(-24 * clock.phase('dash'))} opacity={0.25}>
        {dash > 0 && <animate key={dash} attributeName="stroke-dashoffset" from="0" to="-24" dur={`${dash}s`} begin={dashBegin} repeatCount="indefinite" />}
      </path>

      {/* Partes soltas, atrás do corpo: cada uma cai uma vez, quando a faixa a solta, e fica para trás com o chão. Num svg
          interno, que as recorta na borda do quadro e que o CSS da derrota não desce junto com o corpo. */}
      {!bare && (
        <svg overflow="hidden" width={LEAVE} height={330}>
          {(['farWing', 'tail', 'farHind', 'wing'] as const).filter(fell).map((part) => (
            <Shed key={part} fresh={STILL || live.current || drops(part)}>
              <g transform="translate(-24 0)"><Drop origin={PIVOT[part]} to={FALLEN[part]} falling={!STILL}>{look.fallen?.(part, pieces[part]) ?? pieces[part]}</Drop></g>
              {look.litter?.(part)}
            </Shed>
          ))}
        </svg>
      )}

      {/* Tudo 24 px para a esquerda, para a cauda longa caber. */}
      {!(bare && s === 4) && <g ref={body} className="dragon-glide" transform="translate(-24 0)" style={{ rotate: `${late === 2 ? SLUMP_TILT : 0}deg`, transformOrigin: `${SLUMP_PIVOT[0] - 24}px ${SLUMP_PIVOT[1]}px` }}>
        <HipBalance s={band} active={hipBalanceActive}>
        {kept('farWing') && (
          <g className="dragon-glide" style={tilt}>
            {bob}
            {/* A asa do lado de lá nasce um pouco atrás e mais alta, mais erguida, e aparece por trás da outra. */}
            <g className="dragon-wing" style={{ transform: `rotate(${FAR_DROOP[ws]}deg)`, transformOrigin: `${FAR_WING_PIVOT[0]}px ${FAR_WING_PIVOT[1]}px` }}>
              <g transform={`translate(${pt(FAR_WING_OFFSET)})`}>
                <WingCounterRoll s={band} active={wingBalanceActive}>
                  <Wing s={s} look={look} far />
                </WingCounterRoll>
              </g>
            </g>
          </g>
        )}

        {/* Andar em sequência lateral: trás de cá, frente de cá, trás de lá, frente de lá, a um quarto de ciclo. */}
        <HipBalance s={band} active={hipBalanceActive} feet>
        <Leg limb={FRONT_LIMB} kind="front" phase={GAIT_PHASES.farFront} s={band} fill={far} dx={24} dy={-3} {...farLeg('front')} bones={bones('farFront')} turn={look.legTurn?.('farFront')} pose={look.legPose?.('farFront') ?? frontPose} />
        <g className="dragon-glide" style={tilt}>{kept('farHind') && <Leg limb={HIND_LIMB} kind="hind" phase={GAIT_PHASES.farHind} s={band} fill={far} dx={s === 4 ? 14 : 32} dy={-4} {...farLeg('hind')} bones={bones('farHind')} turn={look.legTurn?.('farHind')} pose={look.legPose?.('farHind') ?? (look.rest ? RESTING.hind : crawling ? TUCKED : undefined)} />}</g>
        </HipBalance>

        <g className="dragon-glide" style={tilt}>
          {bob}
          {kept('tail') && <Tail s={s} fill={skin} belly={belly} blade={far} back bones={bones('tail')} pose={tailPose} plume={plume} vertebra={look.tail} />}
          {!bare && (
            <>
              <Hide d={TORSO_PATH} clip="dragon-torso-clip" fill={skin} field={coat.torso} />
              <g clipPath="url(#dragon-torso-clip)">
                <ellipse cx="420" cy="176" rx="40" ry="22" fill={def.url('dragon-muscle')} />
              </g>
              {!plumed && <Plates part={BELLY_PLATES} fill={belly} />}
              {plumed && (
                <g clipPath="url(#dragon-torso-down)">
                  <clipPath id="dragon-torso-down"><path d={TORSO_DOWN} /></clipPath>
                  <path d={TORSO_DOWN} fill={belly} />
                  <Fuzz field={TORSO_DOWN_FIELD} />
                </g>
              )}
              <path d={BACK_RIM} fill="none" stroke={look.light ?? '#FFC9B2'} strokeWidth={1.6} strokeLinecap="round" opacity={0.3} />
              {!plumed && <Ridge part={BACK_RIDGE} />}
            </>
          )}
          {look.torso ? look.torso(s, extra, late) : s >= 1 && <Wounds s={s} />}
        </g>

        {/* A cauda que cruza para a frente do tronco fica acima dele, mas ainda atrás da asa e das patas próximas. */}
        {kept('tail') && bare && bone && (
          <g className="dragon-glide" style={tilt}>
            {bob}
            <Tail s={s} fill={skin} belly={belly} blade={far} bones={bones('tail')} pose={tailPose} vertebra={look.tail} />
          </g>
        )}

        {/* Os pescoços a mais saem do lado de lá: a asa de cá, erguida, passa na frente deles. */}
        {look.necks && !bare && (
          <g className="dragon-glide" style={neckShift}>
            {bob}
            {look.necks.map(({ turn, shift, head: other, clip, over, sway = 0, lag, lunge = 0 }, k) => (
              <g key={k} className="dragon-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)`, '--lag': -2 * (1 - lunge) } as CSSProperties}>
              <Sag degs={sag ?? [0]}>
                <g transform={`translate(${pt(shift)}) rotate(${turn} ${pt(NECK_ROOT)})`}>
                <Swing deg={s < 4 ? sway : 0} origin={NECK_ROOT} dur={3.4 + k * 0.9} begin={0.8 + k * 1.3}>
                  {clip && <clipPath id={def.id(`dragon-neck-cut-${k}`)}><path d={clip} /></clipPath>}
                  <g clipPath={clip && def.url(`dragon-neck-cut-${k}`)}>
                    <Hide d={NECK_PATH} clip="dragon-neck-clip" fill={far} field={coat.neck} edge={NECK_EDGE} />
                    {!plumed && <Plates part={THROAT_PLATES} fill={belly} />}
                    {!plumed && <Ridge part={NECK_RIDGE} />}
                  </g>
                  {over}
                  {other && !headOff && (
                    <g className="dragon-skull">
                      <Swing deg={s < 4 ? sway * 1.4 : 0} origin={NAPE} dur={2.3 + k * 0.6} begin={0.4 + k}>
                        <g transform={HEAD_FIT}><DragonHead s={s} look={other} fire={fire} fireBegin={lagged(lag)} jaw={jawAt(lagged(lag))} /></g>
                      </Swing>
                    </g>
                  )}
                </Swing>
                </g>
              </Sag>
              </g>
            ))}
          </g>
        )}
        {!bare && nearWing}

        {/* A manga flexível une a sela fixa do tórax ao colar móvel do pescoço. Os pontos já incluem as
            rotações de cada conjunto; a pequena folga da manga absorve também a investida CSS da cabeça. */}
        {look.neckRoot && s < 4 && (
          <g className="dragon-glide">
            {bob}
            {look.neckRoot(s, late, toThorax, toNeck)}
          </g>
        )}

        {onNeck(
          <>
            {!bare && (
              <>
                <Hide d={NECK_PATH} clip="dragon-neck-clip" fill={skin} field={coat.neck} edge={NECK_EDGE} />
                {!plumed && <Plates part={THROAT_PLATES} fill={belly} />}
                {!plumed && <Ridge part={NECK_RIDGE} />}
              </>
            )}
            {look.poise ? look.poise({ head: headOff ? null : skull, amp: gaitStopped ? 0 : AMPLITUDE[band], cycle, tilt: HEAD_TILT[s] }) : look.neck ? look.neck(s, late) : s >= 1 && (
              <g fill="none" strokeLinecap="round">
                <path d="M294 138 Q303 146 310 156 M303 134 Q312 142 319 152" stroke="#2E0807" strokeWidth={3.2} />
                <path d="M294 138 Q303 146 310 156 M303 134 Q312 142 319 152" stroke="#B3332A" strokeWidth={1.3} />
              </g>
            )}

            {!headOff && !look.poise && skull}
          </>,
        )}

        <HipBalance s={band} active={hipBalanceActive} feet>
        <g className="dragon-glide" style={tilt}>
          {kept('hind') ? <Leg limb={HIND_LIMB} kind="hind" phase={GAIT_PHASES.hind} s={band} fill={skin} fields={hindCoat} rot={look.limb?.('hind', s)} shin={shins('hind')} bones={bones('hind')} turn={look.legTurn?.('hind')} pose={look.legPose?.('hind') ?? (look.rest ? RESTING.hind : crawling ? TUCKED : undefined)} /> : nearStump}
        </g>
        <Leg limb={FRONT_LIMB} kind="front" phase={GAIT_PHASES.front} s={band} fill={skin} fields={frontCoat} rot={look.limb?.('front', s)} shin={shins('front')} bones={bones('front')} turn={look.legTurn?.('front')} pose={look.legPose?.('front') ?? frontPose} />
        </HipBalance>
        {bare && nearWing}
        {look.poiseOver && onNeck(look.poiseOver())}
        {kept('tail') && !bare && (
          <g className="dragon-glide" style={tilt}>
            {bob}
            {/* As peças de cada vértebra entram também aqui: sem elas, sumiam no trecho que vem para a frente. */}
            <Tail s={s} fill={skin} belly={belly} blade={far} pose={tailPose} plume={plume} vertebra={look.tail} />
          </g>
        )}
        {look.over?.(s, event, pace, extra, late)}
        </HipBalance>
      </g>}
      {/* A cabeça solta, de onde estava presa ao pescoço até o chão diante do peito, onde fica também na derrota. */}
      {headOff && (
        <svg overflow="visible">
          <g transform={HEAD_LOOSE}>
            <Drop origin={[272, 92]} to={HEAD_FALL} falling={late === 2 && !STILL} rising={rising && late === 1} turnFrom={[loose.current, NECK_ROOT]}>{head}</Drop>
          </g>
        </svg>
      )}
      {!bare && fell('hind') && (
        <svg overflow="visible">
          <g key={`drop-${late}`} transform="translate(-24 0)">
            <Drop origin={[496, 200]} to={FALLEN.hind} falling={drops('hind')}><Leg limb={SPRAWLED_HIND} kind="hind" phase={0} s={4} fill={skin} fields={hindCoat} rot={look.limb?.('hind', 4)} loose />{nearStump}</Drop>
          </g>
        </svg>
      )}
      {look.ground?.(s, extra, prior)}
    </svg>
    </DefsScope.Provider>
    </GaitContext.Provider>
    </ClockContext.Provider>
  )
}
