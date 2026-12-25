import type { Pt } from '../../battle/art'
import { WATER } from '../../scenes/shiratani/layout'
import type { Side } from '../body/clips'
import { clamp, cos, disc, fix, lerp, p2, plateau, ring, sin, smooth, type Pen } from '../body/kin'
import { lapOf, type Act } from './gestures'

/*
 * Pernas da yamahime, de frente: sentada na quina da pedra, as coxas vêm na nossa direção, deitadas e paradas (são desenho
 * de Legs.tsx), e as canelas pendem dos joelhos diante da face da pedra, com os pés no riacho. A câmera olha um pouco de
 * cima (TILT): a canela que balança para a frente encurta na tela e o pé sobe; no chute ele sai da água.
 *
 * Canela e pé são um contorno só: desce pela borda da esquerda, passa pelas pontas dos dedos e sobe pela da direita. O alto
 * some sob o joelho, que é o fim da coxa (Legs.tsx), parado e pintado por cima: mais largo que a canela, ele avança sobre
 * ela como em quem está sentada na quina. O volume é um degradê de lado a lado (Legs.tsx), que serve porque de frente a
 * canela pende quase a prumo: luz do entardecer na esquerda, sombra e a claridade fria da névoa na direita.
 */
/**
 * Centro de cada joelho na tela (o de lá é o espelho do de cá em volta do meio do corpo), o lado de fora da perna e onde a
 * canela descansa (lean): a de cá um pouco mais à frente. Pouco: com a de lá recolhida rumo à pedra, a câmera do alto a
 * encurtava tanto que a perna parecia mais curta que a outra.
 */
export const KNEES: Record<Side, { at: Pt; out: number; splay: number; phase: number; lean: number }> = {
  near: { at: [345, 241], out: -1, splay: 5, phase: 0, lean: 12 },
  far: { at: [379.4, 241], out: 1, splay: 3, phase: 2.5, lean: 6 },
}
const SHIN = 58
const FOOT = 30
const TILT = 30
// Canela de frente, do centro do joelho ao tornozelo: [fração, lado de fora, lado de dentro]. As frações até ~0,12 ficam sob
// o joelho (Legs.tsx) e por isso são mais estreitas que ele, mesmo com a canela balançando. A panturrilha estufa mais alto
// por fora e mais cheia e mais baixo por dentro; embaixo, o maléolo de dentro fica mais alto que o de fora.
const CALF: [number, number, number][] = [[-0.09, 5, 5.4], [-0.068, 8, 8.4], [-0.044, 10, 10.4], [-0.02, 11, 11.4], [0.02, 11.2, 11.6], [0.08, 11.8, 12.2], [0.14, 12.4, 12.8], [0.26, 12.8, 13.4], [0.38, 12.2, 13.8], [0.52, 10.4, 11.8], [0.64, 8.2, 8.8], [0.76, 6.8, 7], [0.86, 5.8, 6], [0.93, 5.5, 6.3], [1, 6, 5.5]]
// Peito do pé, do tornozelo à raiz dos dedos: [fração do comprimento, fora, dentro].
const INSTEP: [number, number, number][] = [[0.12, 5, 5.5], [0.36, 5.8, 6.2], [0.6, 6.5, 6.8], [0.78, 6.4, 6.9]]
// Dedos, do mínimo ao dedão: [centro, de fora (-) para dentro (+), meia largura, fração da ponta].
const TOES: [number, number, number][] = [[-5.2, 1.3, 0.88], [-2.7, 1.3, 0.93], [-0.2, 1.4, 0.97], [2.4, 1.5, 1], [5.4, 1.9, 0.98]]
const TOE_ROOT = 0.84

type V3 = [number, number, number]
const unitOf = ([x, y]: Pt): Pt => {
  const len = Math.hypot(x, y) || 1
  return [x / len, y / len]
}
const plus = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k]
/** Para a direita da tela de quem segue o rumo d. */
const right = ([x, y]: Pt): Pt => [y, -x]
/** Normal do lado de fora: a borda corre com a carne à direita de quem a segue. */
const normal = ([x, y]: Pt): Pt => [-y, x]
const curve = (p: Pt[]) => `M${p2(p[0])}${smooth(p)}`
/** Brilho em lente, junto à borda: fino nas pontas e mais largo no meio, at da largura para dentro. */
const lens = (rim: Rim[], at: number, w: number) => {
  const bulge = (s: number) => rim.map(([p, th], i): Rim => [p, th * at + s * w * Math.sin((Math.PI * i) / (rim.length - 1))])
  const [outer, inner] = [inset(bulge(-1), (d) => d), inset(bulge(1), (d) => d).reverse()]
  return `${curve(outer)}L${p2(inner[0])}${smooth(inner)}Z`
}
/** Rumo na tela de um rumo no espaço (x para a direita, y para baixo, z para nós), com a câmera um pouco acima. */
const screen = ([x, y, z]: V3): Pt => [x, y * cos(TILT) + z * sin(TILT)]

/** Um ponto da borda e a largura do membro ali, que mede o quanto as faixas de luz e sombra entram. */
type Rim = [Pt, number]
const inset = (rim: Rim[], depth: (th: number) => number) =>
  rim.map(([p, th], i): Pt => {
    const [a, b] = [rim[Math.max(0, i - 1)][0], rim[Math.min(rim.length - 1, i + 1)][0]]
    return plus(p, normal(unitOf([b[0] - a[0], b[1] - a[1]])), -depth(th))
  })

/** Quanto cada canela balança para a frente e se abre para fora (graus), quanto o pé aponta e quanto os dedos encolhem. */
function swing(side: Side, act: Act, t: number) {
  const { s, lure, marks } = act
  const { phase, splay, lean } = KNEES[side]
  const wave = (period: number, lag = 0) => Math.sin((2 * Math.PI * t) / period + phase - lag)
  if (s === 4) {
    const still = clamp((t - marks.dead) / 2)
    return { fore: lerp(lean - 2 + 6 * wave(3.6), lean - 8, still), open: lerp(splay, splay + 4, still), point: lerp(42, 30, still), curl: 0 }
  }
  // Susto: as canelas saltam na revelação, no golpe do ramo e no bote.
  const startle = 30 * ring(t - marks.reveal, 0.8, 1.6) + 16 * ring(t - marks.hit - 0.3, 1.4, 2.6) + 12 * ring(t - marks.attack, 1.1, 2)
  if (lure) {
    const { cycle, u } = lapOf(t)
    // No riso a perna de cá chuta duas vezes na nossa direção e a ponta dos dedos risca a água: o chute toma o lugar do
    // balanço. Só até uns 64°: mais alto, a câmera do alto encurtava a canela e ela lia como toco; mais baixo, o pé
    // afundava em vez de riscar a água.
    const kick = side === 'near' && cycle === 1 ? plateau(u, 4.2, 4.6, 4.9, 5.4) + plateau(u, 5.6, 6, 6.2, 6.7) : 0
    // Penteando ela quase não mexe os pés; sorrindo, bate a água devagar.
    const amp = cycle === 0 ? 7 : 13
    return {
      fore: lerp(lean + amp * wave(3.6), 64, kick) + startle,
      open: lerp(splay + 2 * wave(5.2, 1), 2, kick),
      point: lerp(42 + 8 * wave(3.6, 1), 34, kick),
      curl: 0.3 * Math.max(0, wave(3.6, 1.8)),
    }
  }
  const [amp, period] = [[10, 12, 16, 5][s], [2.6, 2.2, 1.8, 4.4][s]]
  return { fore: lean + amp * wave(period) + startle, open: splay + 2 * wave(period * 1.7), point: 36 + 6 * wave(period, 1), curl: [0.4, 0.5, 0.8, 0.1][s] * (0.5 + 0.5 * wave(period, 2)) }
}

/** Onde a perna atravessa a superfície da água, ou nada se o pé está todo fora. */
function surfaceOf(knee: Pt, ankle: Pt, toe: Pt): Pt | undefined {
  const cross = (a: Pt, b: Pt): Pt => plus(a, [b[0] - a[0], b[1] - a[1]], (WATER - a[1]) / (b[1] - a[1]))
  if (ankle[1] >= WATER) return cross(knee, ankle)
  if (toe[1] >= WATER) return cross(ankle, toe)
  return undefined
}

/** Gotas que o pé levanta quando sai da água: cada chute solta um punhado, que cai de volta em menos de um segundo. */
function splash(toe: Pt, since: number, seed: number) {
  if (since < 0 || since > 0.9) return ''
  return Array.from({ length: 7 }, (_, k) => {
    const [vx, vy] = [-30 + 60 * ((k * 0.37 + seed) % 1), -50 - 40 * ((k * 0.61 + seed) % 1)]
    const [x, y] = [toe[0] + vx * since, toe[1] + vy * since + 160 * since * since]
    return y > WATER + 1 ? '' : disc(x, y, 0.9 - 0.4 * since)
  }).join('')
}

const oval = ([x, y]: Pt, rx: number, ry: number) => `M${fix(x - rx)} ${fix(y)}a${fix(rx)} ${fix(ry)} 0 1 0 ${fix(2 * rx)} 0a${fix(rx)} ${fix(ry)} 0 1 0 ${fix(-2 * rx)} 0Z`
/** Anel na superfície em volta da perna: abre e some, três desencontrados por perna. */
const ripple = ([x]: Pt, u: number) => oval([x, WATER], 4 + 14 * u, 1.2 + 2.8 * u)

/** Pinta canelas e pés, a sombra deles na pedra e o que a água faz em volta. */
export function drawLegs(ink: Pen, act: Act, t: number) {
  for (const side of ['near', 'far'] as const) {
    const { at: knee, out, phase } = KNEES[side]
    const { fore, open, point, curl } = swing(side, act, t)
    // A canela no espaço, a frente dela (para onde o peito do pé vira) e o pé, que aponta entre as duas.
    const along: V3 = [out * sin(open), cos(fore) * cos(open), sin(fore) * cos(open)]
    const ahead: V3 = [0, -sin(fore), cos(fore)]
    const dS = screen(along)
    const dF = screen([0, 1, 2].map((i) => cos(point) * along[i] + sin(point) * ahead[i]) as V3)
    const ankle = plus(knee, dS, SHIN)
    const [rS, rF] = [right(unitOf(dS)), right(unitOf(dF))]
    // Largura à esquerda e à direita da tela: na de cá o lado de fora é a esquerda; na de lá, a direita.
    const sides = (outer: number, inner: number) => (out < 0 ? [outer, inner] : [inner, outer])
    const shin = CALF.map(([k, outer, inner]) => {
      const [l, r] = sides(outer, inner)
      const c = plus(knee, dS, SHIN * k)
      return { l: plus(c, rS, -l), r: plus(c, rS, r), th: l + r, k }
    })
    const foot = INSTEP.map(([k, outer, inner]) => {
      const [l, r] = sides(outer, inner)
      const c = plus(ankle, dF, FOOT * k)
      return { l: plus(c, rF, -l), r: plus(c, rF, r), th: l + r }
    })
    const toeAt = (across: number, k: number) => plus(plus(ankle, dF, FOOT * k), rF, across)
    // Dedos da esquerda para a direita da tela: cada um sobe da raiz, faz a ponta e volta à raiz.
    const toes = TOES.map(([c, w, tip]) => ({ c: -out * c, w, tip: tip - 0.05 * curl })).sort((a, b) => a.c - b.c)
    const tips: Rim[] = toes.flatMap(({ c, w, tip }): Rim[] => [[toeAt(c - w, TOE_ROOT + 0.02), 4], [toeAt(c, tip), 4], [toeAt(c + w, TOE_ROOT + 0.02), 4]])
    const left: Rim[] = [...shin.map(({ l, th }): Rim => [l, th]), ...foot.map(({ l, th }): Rim => [l, th])]
    const rightRim: Rim[] = [...shin.map(({ r, th }): Rim => [r, th]), ...foot.map(({ r, th }): Rim => [r, th])].reverse()
    const edge = [...left, ...tips, ...rightRim].map(([p]) => p)
    ink.d(`${side}.leg`, `${curve(edge)}Z`)
    // O traço do contorno só começa abaixo do centro do joelho: mais acima tudo fica sob ele.
    ink.d(`${side}.leg.edge`, curve(edge.slice(4, -4)))
    ink.d(`${side}.leg.rim`, curve(inset(rightRim.slice(2, -6), () => 1.3)))
    const mid = (k: number, lean: number) => plus(plus(knee, dS, SHIN * k), rS, lean)
    // O alto da canela, recolhido sob o joelho que avança, fica na sombra dele: oval macio que segue a borda de baixo do joelho;
    // faixa reta de lado a lado lia como liga.
    ink.d(`${side}.leg.under`, oval(mid(0.18, 0), 11.6, 5.4))
    // Brilho no lado da luz: na barriga da panturrilha e no peito do pé, em lente, sem risco comprido de costura. Começa
    // abaixo do joelho; rente a ele, a canela lustrosa sob a coxa fosca parecia de outro material.
    ink.d(`${side}.leg.gloss`, lens(left.slice(7, 12), 0.2, 1.1) + lens(left.slice(shin.length, shin.length + 4), 0.3, 0.8))
    ink.d(`${side}.leg.spot`, disc(...plus(plus(knee, dS, SHIN * 0.92), rS, out < 0 ? 4.6 : -4.6), 0.7))
    ink.d(`${side}.leg.blush`, toes.map(({ c, tip }) => disc(...toeAt(c, tip - 0.06), 2)).join(''))
    ink.d(`${side}.leg.lines`, [
      // Os maléolos: o de dentro mais alto, o de fora mais baixo.
      curve([0.86, 0.92, 0.97].map((k, i) => mid(k, -out * (4.6 - 0.6 * Math.sin(i))))),
      curve([0.94, 1, 1.05].map((k, i) => mid(k, out * (4.8 - 0.6 * Math.sin(i))))),
      // O tendão do dedão e as divisas dos dedos.
      curve([toeAt(-out * 2.6, 0.2), toeAt(-out * 4, 0.5), toeAt(-out * 5.2, 0.8)]),
      ...toes.slice(0, -1).map(({ c, w }) => curve([toeAt(c + w, TOE_ROOT - 0.06), toeAt(c + w, TOE_ROOT + 0.04)])),
    ].join(''))
    // Unha só no dedão e no vizinho: nos dedos miúdos, cinco em fila liam como barra de meia.
    ink.d(`${side}.leg.nail`, toes.filter(({ w }) => w >= 1.5).map(({ c, w, tip }) => `${curve([toeAt(c - 0.55 * w, tip - 0.07), toeAt(c, tip - 0.02), toeAt(c + 0.55 * w, tip - 0.07), toeAt(c, tip - 0.12)])}Z`).join(''))
    // Sombra na face da pedra atrás da canela: o sol vem da esquerda e ela se afasta da pedra quanto mais desce.
    const reach = (p: Pt): Pt => {
      const k = clamp((p[1] - knee[1]) / SHIN, 0, 1.4)
      return plus(p, [3 + 7 * k, 1 + 2 * k])
    }
    ink.d(`${side}.leg.cast`, `${curve(edge.map(reach))}Z`)
    // A água: anéis onde a perna corta a superfície e gotas quando o pé sai dela; a pele molhada brilha até a linha d'água.
    const toe = toeAt(toes[2].c, toes[2].tip)
    const hit = surfaceOf(knee, ankle, toe)
    for (let k = 0; k < 3; k++) {
      const age = (t * 0.62 + k / 3 + phase) % 1
      ink.d(`${side}.ripple.${k}`, hit ? ripple(hit, age) : '')
      ink.fade(`${side}.ripple.${k}`, hit ? 0.55 * (1 - age) : 0)
    }
    const { cycle, u: lap } = lapOf(t)
    const kicks = act.lure && side === 'near' && cycle === 1 ? [4.5, 5.95] : []
    ink.d(`${side}.splash`, kicks.map((when, i) => splash(toe, lap - when, 0.3 + i * 0.4)).join(''))
    const wet = left.map(([p]) => p).filter((p) => p[1] > WATER - 26 && p[1] < WATER - 2)
    ink.d(`${side}.leg.wet`, hit && wet.length > 1 ? curve(wet.map((p) => plus(p, rS, 1.4))) : '')
  }
}
