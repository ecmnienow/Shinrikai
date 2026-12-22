import { num, pt, type Pt } from '../../battle/art'

/**
 * Projeção do vapor. O barco é medido em três eixos próprios (x para a proa, y para o bordo virado para a câmera, z para
 * cima; 1 unidade = 1 px quando ele está no pé do quadro) e desenhado como a câmera da encosta o vê: de cima, a ELEV
 * graus, com a proa no rumo phi (0 vem de frente, negativo vai para a esquerda da tela, positivo para a direita). A
 * projeção é paralela: a perspectiva fica por conta da escala do percurso. Como o barco é simétrico, y troca de bordo
 * com o rumo (side 1 é boreste para cá, -1 bombordo) e a ordem de pintura vale para os dois lados.
 */
export type V3 = [number, number, number]
export type Z = number | ((x: number) => number)

const ELEV = (27 * Math.PI) / 180
export const SE = Math.sin(ELEV)
const CE = Math.cos(ELEV)
const dotp = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const zAt = (z: Z, x: number) => (typeof z === 'number' ? z : z(x))
/*
 * Contornos em planta, sempre no mesmo sentido (o bordo de cá da popa à proa, o de lá de volta), para a normal de cada
 * trecho apontar para fora.
 */
export const plan = (x0: number, x1: number, hw: (x: number) => number, n = 16): Pt[] => {
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n)
  return [...xs.map((x): Pt => [x, hw(x)]), ...xs.reverse().map((x): Pt => [x, -hw(x)])]
}
export const box = (x0: number, x1: number, y0: number, y1: number): Pt[] => [[x0, y1], [x1, y1], [x1, y0], [x0, y0]]

export type View = ReturnType<typeof view>
export function view(phi: number) {
  const side = phi < 0 ? -1 : 1
  const [SP, CP] = [Math.sin(Math.abs(phi)), Math.cos(phi)]

  const P = ([x, y, z]: V3): Pt => [side * (x * SP - y * CP), (x * CP + y * SP) * SE - z * CE]
  // Para onde fica a câmera e para onde fica o sol (do alto, à esquerda da tela e de frente), nos eixos do barco.
  const VIEW: V3 = [CP * CE, SP * CE, SE]
  const LIGHT: V3 = [-0.75 * side * SP + 0.45 * CP, 0.75 * side * CP + 0.45 * SP, 0.6]
  // Deslocamento da sombra na água por unidade de altura.
  const SHADOW: Pt = [-LIGHT[0] / LIGHT[2], -LIGHT[1] / LIGHT[2]]

  const faces = (n: V3) => dotp(n, VIEW) > 0
  // Tom da face pela normal: 0 ao sol, 1 de raspão, 2 na sombra.
  const tone = (n: V3) => {
    const lit = dotp(n, LIGHT) / Math.hypot(...n)
    return lit > 0.4 ? 0 : lit > -0.05 ? 1 : 2
  }

  const poly = (pts: V3[]) => `M${pts.map((p) => pt(P(p))).join('L')}Z`
  const line = (pts: V3[]) => `M${pts.map((p) => pt(P(p))).join('L')}`
  const dot = (v: V3, r: number) => {
    const [x, y] = P(v)
    return `M${num(x - r)} ${num(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
  }
  // Quadro vertical entre dois cantos opostos (vidraça, pano de bandeira, boca da caixa).
  const pane = ([x0, y0, z0]: V3, [x1, y1, z1]: V3) => poly([[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]])

  const top = (pl: Pt[], z: Z) => poly(pl.map(([x, y]) => [x, y, zAt(z, x)]))

  /*
   * Paredes do contorno entre z0 e z1, só as viradas para a câmera, num caminho por tom. Com back, as de costas, vistas
   * por dentro (a borda falsa do lado de lá).
   */
  function walls(pl: Pt[], z0: Z, z1: Z, back = false) {
    const out = ['', '', '']
    pl.forEach((a, i) => {
      const b = pl[(i + 1) % pl.length]
      const n: V3 = [a[1] - b[1], b[0] - a[0], 0]
      if ((n[0] === 0 && n[1] === 0) || faces(n) === back) return
      out[tone(back ? [-n[0], -n[1], 0] : n)] += poly([[a[0], a[1], zAt(z0, a[0])], [b[0], b[1], zAt(z0, b[0])], [b[0], b[1], zAt(z1, b[0])], [a[0], a[1], zAt(z1, a[0])]])
    })
    return out
  }

  /*
   * Caixa da roda: meio tambor de eixo atravessado, de y0 a y1. band é a chapa curva (só o que a câmera vê, por tom) e
   * rim(y, k) o arco de raio k no plano y, da proa à popa, para as faces e os enfeites.
   */
  function drum(cx: number, cz: number, r: number, y0: number, y1: number, n = 16) {
    const rim = (y: number, k = r) => Array.from({ length: n + 1 }, (_, i): V3 => [cx + k * Math.cos((i / n) * Math.PI), y, cz + k * Math.sin((i / n) * Math.PI)])
    const [a, b] = [rim(y0), rim(y1)]
    const band = ['', '', '']
    a.slice(1).forEach((p, i) => {
      const mid = ((i + 0.5) / n) * Math.PI
      const normal: V3 = [Math.cos(mid), 0, Math.sin(mid)]
      if (faces(normal)) band[tone(normal)] += poly([a[i], p, b[i + 1], b[i]])
    })
    return { band, rim }
  }

  /*
   * Tubo (chaminé) entre os centros a e b: strip(f0, f1) é a faixa da silhueta entre duas frações da largura, da esquerda
   * para a direita da tela, para o corpo, o lado de sol e o de sombra; mouth é a boca de cima.
   */
  function tube(a: V3, b: V3, ra: number, rb: number) {
    const ring = ([x, y, z]: V3, r: number) => Array.from({ length: 16 }, (_, i) => P([x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), z]))
    const [pa, pb] = [P(a), P(b)]
    const off = (p: Pt) => (p[0] - pa[0]) * (pb[1] - pa[1]) - (p[1] - pa[1]) * (pb[0] - pa[0])
    const [low, high] = [ring(a, ra), ring(b, rb)]
    const [left, right] = [1, -1].map((sign) => [low, high].map((pts) => pts.reduce((m, p) => (sign * off(p) > sign * off(m) ? p : m))))
    const mix = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
    const strip = (f0: number, f1: number) => `M${[mix(left[0], right[0], f0), mix(left[0], right[0], f1), mix(left[1], right[1], f1), mix(left[1], right[1], f0)].map(pt).join('L')}Z`
    return { strip, base: `M${low.map(pt).join('L')}Z`, mouth: `M${high.map(pt).join('L')}Z` }
  }

  return { side, P, SHADOW, poly, line, dot, pane, top, walls, drum, tube }
}
