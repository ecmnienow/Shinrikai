import { add, at, frame, noise, num, polar, pt, samples, type Pt } from '../../battle/art'

/**
 * Medidas, cores e traços compartilhados pelas partes do cemitério (Graveyard). A lua fica no alto à esquerda (MOON):
 * toda face voltada para a esquerda e para cima recebe o luar esverdeado, e as sombras caem para a direita. Quanto mais
 * longe o plano, mais claro e lavado pela névoa; o chão dos pés é o mais escuro.
 */
export const W = 680
export const H = 330
// Os planos de perto têm duas telas de largura, para o caminho demorar a se repetir. Nada pode cruzar a emenda das
// cópias (x = 0 e a largura), senão some de repente quando a volta recomeça.
export const WIDE = 1360
export const MOON: Pt = [112, 64]

export const GLOW = '#7CF08A'
export const INK = '#070B09'
export const RANGE = { far: '#35503F', near: '#2A4234', lit: '#5D8168' }
export const CASTLE = { hill: '#203329', dark: '#182720', stone: '#2C4336', lit: '#6C9277' }
export const HILL = { ground: '#14211A', stone: '#24362C', lit: '#5A7C64', bone: '#6F8069', boneDark: '#2B3A30' }
export const YARD = { ground: '#0C1410', stone: '#2A3831', side: '#151F19', lit: '#8BA68D', moss: '#3F5A34', wood: '#1A1A14', iron: '#0A100D' }
export const DIRT = { bone: '#A39C80', boneLit: '#D3CBA9', boneDark: '#4C4938', grass: '#31432F', grassLit: '#5D7A55' }

/** O que muda com a faixa de dano s: ver Graveyard. */
export type Yard = { s: number; crows: boolean; ghosts: number; hands: boolean; dawn: boolean }
export const yard = (s: number): Yard => ({ s, crows: s < 1, ghosts: [0, 1, 3, 5, 5][s], hands: s === 3, dawn: s === 4 })

export const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
export const line = (pts: Pt[]) => `M${pts.map(pt).join('L')}`
// Sorteio de a a b pelo ruído da semente.
export const pick = (seed: number, a: number, b: number) => a + noise(seed) * (b - a)

/** Crista de x = 0 a width, suavizada pelos meios; as pontas ficam na altura y, para a emenda não aparecer. */
export const crest = (y: number, amp: number, step: number, seed: number, width = W) => {
  const n = width / step
  const pts = samples(n).map((u, i): Pt => [u * width, i % n === 0 ? y : y + (noise(seed + i) - 0.5) * 2 * amp])
  return `M0 ${num(y)}${pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${pt(mid(pts[i], p))}`).join('')}L${pt(pts[n])}`
}
/** O mesmo relevo fechado por baixo. */
export const ridge = (y: number, amp: number, step: number, seed: number, width = W) => `${crest(y, amp, step, seed, width)}V${H}H0Z`

/** Tufos de capim entre x0 e x1, com a raiz em y: cada um é um leque de folhas que o ruído inclina. */
export const tufts = (x0: number, x1: number, y: number, n: number, h: number, seed: number) =>
  samples(n).map((u, k) => {
    const x = x0 + u * (x1 - x0) + (noise(seed + k) - 0.5) * ((x1 - x0) / n) * 0.8
    return [-0.8, -0.3, 0.2, 0.7].map((lean, j) => {
      const tall = h * pick(seed + k * 7 + j, 0.45, 1)
      return `M${num(x + lean * 1.6)} ${num(y)}q${num(lean * tall * 0.15)} ${num(-tall * 0.6)} ${num((lean + noise(seed + k + j * 3) - 0.5) * tall * 0.7)} ${num(-tall)}`
    }).join('')
  }).join('')

/** Rachadura em zigue-zague a partir de p, na direção deg, com uma lasca saindo do meio. */
export const crack = (p: Pt, deg: number, len: number, seed: number) => {
  const pts = [p]
  for (let k = 0; k < 5; k++) pts.push(add(pts[k], polar(len / 5, deg + (noise(seed + k) - 0.5) * 95)))
  return line(pts) + line([pts[2], add(pts[2], polar(len * 0.28, deg + (noise(seed + 9) < 0.5 ? 60 : -60)))])
}

export type Tree = { body: string; lit: string; tips: Pt[] }
/**
 * Árvore seca: cada galho é uma tira que afina, torta pelo ruído, e abre em dois mais curtos até a profundidade acabar.
 * lit é a beirada de cada galho voltada para a lua; tips, as pontas, para pendurar ou pousar coisas.
 */
export const grow = (root: Pt, height: number, lean: number, seed: number, depth = 6): Tree => {
  const body: string[] = []
  const lit: string[] = []
  const tips: Pt[] = []
  const branch = (p: Pt, deg: number, len: number, w: number, left: number, sd: number) => {
    const end = add(p, polar(len, deg - 90))
    const bend = add(mid(p, end), polar(len * 0.32 * (noise(sd) - 0.5), deg))
    const thin = w * (left === 0 ? 0.25 : 0.68)
    // Normal voltada para a lua (alto à esquerda).
    const side = Math.cos((deg * Math.PI) / 180) + Math.sin((deg * Math.PI) / 180) > 0 ? 180 : 0
    const off = (q: Pt, d: number) => add(q, polar(d, deg + side))
    body.push(`M${pt(off(p, w / 2))}Q${pt(off(bend, w * 0.4))} ${pt(off(end, thin / 2))}L${pt(off(end, -thin / 2))}Q${pt(off(bend, -w * 0.4))} ${pt(off(p, -w / 2))}Z`)
    if (w > 0.7) lit.push(`M${pt(off(p, w * 0.5))}Q${pt(off(bend, w * 0.42))} ${pt(off(end, thin / 2))}L${pt(off(end, thin * 0.2))}Q${pt(off(bend, w * 0.2))} ${pt(off(p, w * 0.26))}Z`)
    if (left === 0) {
      tips.push(end)
      return
    }
    const spread = 18 + noise(sd + 1) * 24
    for (const [k, turn] of [-1, 1].entries())
      branch(add(end, polar(-thin * 0.3, deg - 90)), deg + turn * spread + (noise(sd + 2 + k) - 0.5) * 18, len * pick(sd + 4 + k, 0.62, 0.84), thin, left - 1, sd * 3 + k + 7)
    // Galho curto e quebrado no meio do caminho.
    if (left > 2 && noise(sd + 8) > 0.4) branch(mid(bend, end), deg + (noise(sd + 9) < 0.5 ? -58 : 58), len * 0.34, w * 0.34, 0, sd + 11)
  }
  branch(root, lean, height * 0.34, height * 0.085, depth, seed)
  return { body: body.join(''), lit: lit.join(''), tips }
}

/** Tira que afina de w0 a w1 ao longo da cúbica c (costela, raiz, chifre) e a beirada dela do lado da lua. */
export const strip = (c: Pt[], w0: number, w1: number, n = 10) => {
  const side = (from: number, to: number) => samples(n).map((t): Pt => {
    const [x, y] = at(c, t)
    const { nx, ny } = frame(c, t)
    // A normal que olha para o alto à esquerda é a do luar.
    const up = nx + ny < 0 ? 1 : -1
    const w = (w0 + (w1 - w0) * t) / 2
    return [x + nx * up * (from + (to - from) * 0.5) * w, y + ny * up * (from + (to - from) * 0.5) * w]
  })
  return { body: poly([...side(1, 1), ...side(-1, -1).reverse()]), lit: poly([...side(1, 1), ...side(0.3, 0.3).reverse()]) }
}
export const join = (parts: { body: string; lit: string }[]) => ({ body: parts.map((p) => p.body).join(''), lit: parts.map((p) => p.lit).join('') })
