import { pt, type Pt, useDef } from '../../battle/art'
import { MPX, track } from './layout'

/*
 * Geometria dos veículos dos trens de Flüelen. Cada veículo é descrito em coordenadas próprias de três números,
 * P3 = [a, side, up]: a em px de q ao longo da linha (0 na cabeceira voltada para quem olha, crescendo para o fundo),
 * side em metros de lado (negativo para o lado da vila, a face que se vê) e up em metros acima do trilho.
 *
 * Para a perspectiva, o veículo é cortado em módulos ao longo de a; cada módulo é um <g> que a linha leva com a escala
 * do trecho dele (ver Train.tsx). O Kit de um módulo recorta cada polígono e cada linha na faixa [lo, hi] de a e leva
 * o que sobra para a tela em escala de NEAR, com a origem no início do módulo (base). Assim nada precisa de clipPath,
 * que tiraria o trem do compositor no Firefox, e um polígono que atravessa a emenda sai em dois pedaços que se tocam.
 */
export type P3 = [number, number, number]

// Vetor da tela, em NEAR, de 1 px de a (ao longo da linha, para o fundo).
export const DIR: Pt = (() => {
  const [a, b] = [track(0), track(10)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
})()
// px de a por metro ao longo da linha, em NEAR.
export const AM = 5.3
// Meia largura da caixa, piso e teto dos carros, em metros.
export const HALF = 1.45
export const FLOOR = 1.15
export const ROOF = 3.95

// Reflexo do céu nos vidros por estação (o sol baixo do outono e a neve do inverno acendem mais).
export const GLARE = [0.34, 0.3, 0.36, 0.46]
export const GLARE_INK = ['#E6F0F8', '#F4FAFF', '#F2F6FA', '#EEF4FF']
// Céu que os vidros deitados (para-brisas, quina dos panorâmicos) devolvem.
export const SKY = ['#8FB2D8', '#78A8E0', '#86A8D6', '#B4C2D4']
// Sujeira de freio e de estrada embaixo: as folhas molhadas do outono e o sal do inverno sujam mais.
export const GRIME = [0.1, 0.06, 0.14, 0.16]
// Brilho dos faróis por estação (mais forte no inverno, no céu baixo e branco).
export const GLOW = [0.42, 0.24, 0.5, 0.6]

const project = (base: number, [a, side, up]: P3): Pt => [(a - base) * DIR[0] + side * MPX, (a - base) * DIR[1] - up * MPX]
/*
 * Eixo de um degradê entre dois pontos da seção do veículo (o a não conta): sai perpendicular à linha, então as faixas
 * de mesma cor correm ao longo do trem e o mesmo degradê serve a todos os trechos, sem degrau nas emendas.
 */
export const axis = ([, s0, u0]: P3, [, s1, u1]: P3) => {
  const d = (s0 - s1) * MPX * DIR[1] + (u0 - u1) * MPX * DIR[0]
  return { x1: s0 * MPX, y1: -u0 * MPX, x2: s0 * MPX - DIR[1] * d, y2: -u0 * MPX + DIR[0] * d }
}
// Os degradês de trainParts (Paints), pelo nome: devolve quem dá o fill de cada um.
export type Paint = 'red' | 'white' | 'copper' | 'shade' | 'roof' | 'glass'
export function usePaint() {
  const { url } = useDef()
  return (name: Paint) => url(`fl-train-${name}`)
}
const cut = (p: P3, q: P3, a: number): P3 => {
  const t = (a - p[0]) / (q[0] - p[0])
  return [a, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
}

// Recorte de Sutherland-Hodgman do polígono no semiplano de a (keep diz quem fica).
function clipSide(poly: P3[], a: number, keep: (x: number) => boolean) {
  const out: P3[] = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    if (keep(p[0])) out.push(p)
    if (keep(p[0]) !== keep(q[0])) out.push(cut(p, q, a))
  })
  return out
}

export type Kit = {
  lo: number
  hi: number
  // Ponto na tela (só se cair no módulo, para o que não se recorta: brilho de farol, texto).
  at: (p: P3) => Pt | null
  poly: (p: P3[]) => string
  line: (p: P3[]) => string
}

/*
 * O módulo é [lo, hi); o recorte vai um pouco além de hi (OVER) para cobrir a emenda com o vizinho do fundo, que é
 * pintado antes: sem isso o antisserrilhado das duas bordas deixa um fio claro entre eles. Uma forma de largura zero
 * em a (cabeceira, farol) fica só no módulo em que a cai, sem repetir na emenda.
 */
const OVER = 0.3

export function kit(lo: number, hi: number, base: number): Kit {
  const end = hi + OVER
  const inside = (a: number) => a >= lo && a <= end
  const skip = (min: number, max: number) => max < lo || min >= hi
  return {
    lo,
    hi,
    at: (p) => (p[0] >= lo && p[0] < hi ? project(base, p) : null),
    poly: (p) => {
      const as = p.map(([a]) => a)
      const [min, max] = [Math.min(...as), Math.max(...as)]
      if (skip(min, max)) return ''
      const clipped = clipSide(clipSide(p, lo, (a) => a >= lo), end, (a) => a <= end)
      const cs = clipped.map(([a]) => a)
      // Só a borda de uma forma que passa da emenda: nada a pintar.
      if (clipped.length < 3 || (max > min && Math.max(...cs) - Math.min(...cs) < 1e-6)) return ''
      return `M${clipped.map((q) => pt(project(base, q))).join('L')}Z`
    },
    line: (p) => {
      let d = ''
      p.slice(1).forEach((q, i) => {
        let [u, v] = [p[i], q]
        if (skip(Math.min(u[0], v[0]), Math.max(u[0], v[0]))) return
        if (u[0] !== v[0]) {
          if (!inside(u[0])) u = cut(u, v, u[0] < lo ? lo : end)
          if (!inside(v[0])) v = cut(u, v, v[0] < lo ? lo : end)
          if (u[0] === v[0]) return
        }
        const [a, b] = [pt(project(base, u)), pt(project(base, v))]
        d += d.endsWith(a) ? `L${b}` : `M${a}L${b}`
      })
      return d
    },
  }
}

/*
 * Formas montadas sobre o Kit: retângulos na face de cá (lado side, de a0 a a1 e de u0 a u1), no teto (plano de altura
 * up, de lado s0 a s1) e na cabeceira (plano de a constante), círculos nesses planos (rodas, faróis, para-choques) e a
 * mola em zigue-zague. Todas devolvem o caminho já recortado: vazio se o módulo não tem nada dela.
 */
export const shapes = (k: Kit) => {
  const face = (a0: number, a1: number, u0: number, u1: number, side = -HALF) => k.poly([[a0, side, u0], [a1, side, u0], [a1, side, u1], [a0, side, u1]])
  const top = (a0: number, a1: number, up: number, s0 = -HALF, s1 = HALF) => k.poly([[a0, s0, up], [a1, s0, up], [a1, s1, up], [a0, s1, up]])
  const front = (a: number, u0: number, u1: number, s0 = -HALF, s1 = HALF) => k.poly([[a, s0, u0], [a, s1, u0], [a, s1, u1], [a, s0, u1]])
  // Círculo de raio r (m) na face (a, up): sai elíptico, como a roda vista de viés.
  const ring = (a: number, up: number, r: number, side = -HALF, n = 14) =>
    k.poly(Array.from({ length: n }, (_, i): P3 => [a + Math.cos((i / n) * 2 * Math.PI) * r * AM, side, up + Math.sin((i / n) * 2 * Math.PI) * r]))
  // Círculo na cabeceira (side, up).
  const disc = (a: number, side: number, up: number, r: number, n = 10) =>
    k.poly(Array.from({ length: n }, (_, i): P3 => [a, side + Math.cos((i / n) * 2 * Math.PI) * r, up + Math.sin((i / n) * 2 * Math.PI) * r]))
  // Círculo deitado no teto (side, a), para ventiladores e isoladores vistos de cima.
  const lid = (a: number, side: number, up: number, r: number, n = 10) =>
    k.poly(Array.from({ length: n }, (_, i): P3 => [a + Math.cos((i / n) * 2 * Math.PI) * r * AM, side + Math.sin((i / n) * 2 * Math.PI) * r, up]))
  const coil = (a: number, u0: number, u1: number, w: number, n: number, side = -HALF + 0.05) =>
    k.line(Array.from({ length: 2 * n + 1 }, (_, i): P3 => [a + (i % 2 ? w : -w) / 2, side, u0 + ((u1 - u0) * i) / (2 * n)]))
  // Traço vertical na face (colunas, frisos de porta, aletas).
  const post = (a: number, u0: number, u1: number, side = -HALF - 0.01) => k.line([[a, side, u0], [a, side, u1]])
  // Traço ao longo da face, na altura up.
  const rule = (a0: number, a1: number, up: number, side = -HALF - 0.01) => k.line([[a0, side, up], [a1, side, up]])
  return { face, top, front, ring, disc, lid, coil, post, rule }
}

export const each = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('')
