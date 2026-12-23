import { useEffect, useRef, type CSSProperties } from 'react'
import { noise, num, pt, samples, type Pt } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'
import { mid, pick } from '../graveyard/layout'

/**
 * Medidas, cores e traços do vau de Watari. Câmera baixa, com o horizonte em HORIZON: tudo que toca a água cresce com
 * depth(y), de 0,18 na margem de lá a 1 nas pernas dela. Duas luzes só: a claridade fria que vaza entre as nuvens, de
 * cima, e o candeeiro do rito (LAMP), quente e baixo, à esquerda.
 */
export const W = 680
export const H = 330
const HORIZON = 160
export const SHORE = 184
export const LAMP: Pt = [206, 221]
export const depth = (y: number) => (y - HORIZON) / 130

export const COLD = '#A9BED0'
export const WARM = '#FFB866'
/** O que o pano larga no rio: sangue, ou barro na versão censurada. line é a cor do lençol na linha d'água dela, onde a Front o continua. */
export const BLOOD = { bright: '#A3121C', thread: '#86101A', stain: '#5E0911', far: '#7E161C', middle: '#5C0A12', line: '#3F070E', near: '#22040A', sheen: '#F0A097', edge: '#C23A3E' }
export const MUD = { bright: '#5C4F3A', thread: '#4E4431', stain: '#3A3325', far: '#454336', middle: '#2C2A20', line: '#1F1E17', near: '#12120D', sheen: '#B4AC96', edge: '#6E6450' }
export type Foul = typeof BLOOD

/** Degrau da cena, índice de toda tabela por estado: isca, as quatro faixas de vida e a libertação. */
export const stepOf = (s: number, lure: boolean) => (lure ? 0 : s + 1)

/** Opacidade com transição; em zero, sai também da pintura. */
export const fade = (k: number, dur = 2.2): CSSProperties => ({ opacity: k, visibility: k > 0 ? 'visible' : 'hidden', transition: `opacity ${dur}s ease, visibility ${dur}s` })
export const tint = (stopColor: string): CSSProperties => ({ stopColor, transition: 'stop-color 2.2s ease' })

/**
 * Rajada do ataque e respingo do golpe: toca uma vez as animações marcadas com data-on. Remontar por key, como nos
 * outros cenários, cortaria no meio as transições de cor da mesma correção.
 */
export const useStrike = (event?: DragonEvent | null) => {
  const ref = useRef<SVGGElement>(null)
  const [kind, id] = [event?.kind, event?.id]
  useEffect(() => {
    if (kind) ref.current?.querySelectorAll<SVGAnimationElement>(`[data-on=${kind}]`).forEach((a) => a.beginElement())
  }, [kind, id])
  return ref
}

/** Contorno fechado e macio, pelos meios dos pontos. */
export const soft = (pts: Pt[]) => `M${pt(mid(pts[pts.length - 1], pts[0]))}${pts.map((p, i) => `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % pts.length]))}`).join('')}Z`

/** Lâmina de água deitada: fina nas pontas e cheia no meio. */
export const lens = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}q${num(w / 2)} ${num(-h)} ${num(w)} 0q${num(-w / 2)} ${num(h)} ${num(-w)} 0Z`
/** Reflexo de algo em cx: n lâminas quebradas pela correnteza, mais juntas no eixo. */
export const glints = (cx: number, half: number, y0: number, y1: number, n: number, seed: number) =>
  samples(n).map((u, k) => {
    const y = y0 + (y1 - y0) * u
    const w = pick(seed + k, 0.35, 1) * half * (0.5 + depth(y) * 0.6)
    return lens(cx + (noise(seed + k + 200) - 0.5) * half * 1.1 - w / 2, y, w, 0.5 + depth(y) * pick(seed + k + 400, 0.6, 1.8))
  }).join('')
/** Lâminas soltas por toda a largura; nenhuma cruza a emenda das cópias. */
export const chop = (y0: number, y1: number, n: number, seed: number, long = 34) =>
  samples(n).map((_, k) => {
    const y = y0 + (y1 - y0) * noise(seed + k)
    const w = pick(seed + k + 200, 0.25, 1) * long * depth(y)
    return lens(noise(seed + k + 400) * (W - w), y, w, 0.35 + depth(y) * pick(seed + k + 600, 0.3, 1.2))
  }).join('')
/** Anel de gota na água, achatado pela perspectiva. */
export const ring = (x: number, y: number, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.3)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r * 0.3)} 0 1 0 ${num(-r * 2)} 0`

/** Touceira de susuki: raiz, escala, número de folhas e de plumas, inclinação do vento (-1 a 1) e semente. */
export type Tuft = [x: number, y: number, k: number, blades: number, plumes: number, lean: number, seed: number]

/** Folhas em fita, vergadas pelo peso; as de fora deitam mais. */
export const blades = ([x, y, k, n, , lean, seed]: Tuft) =>
  samples(n - 1).map((u, i) => {
    const dx = ((u - 0.5) * 74 + lean * 16 + (noise(seed + i) - 0.5) * 20) * k
    const h = pick(seed + i + 30, 34, 66) * k * (1.15 - Math.abs(u - 0.5) * 0.7)
    const root = x + (u - 0.5) * 9 * k
    const w = 0.95 * k
    const tip = `${num(root + dx)} ${num(y - h + Math.abs(dx) * 0.45)}`
    return `M${num(root - w)} ${num(y)}Q${num(root + dx * 0.35 - w)} ${num(y - h * 1.02)} ${tip}Q${num(root + dx * 0.35 + w)} ${num(y - h * 0.9)} ${num(root + w)} ${num(y)}Z`
  }).join('')

/** Plumas do outono: do alto de cada colmo sai um leque de espigas finas que pendem a favor do vento, soltando seda. */
export const plumes = ([x, y, k, , count, lean, seed]: Tuft) => {
  const all = samples(Math.max(1, count - 1)).slice(0, count).map((u, i) => {
    const dx = ((u - 0.5) * 44 + lean * 20 + (noise(seed + i + 70) - 0.5) * 16) * k
    const h = pick(seed + i + 90, 54, 96) * k
    const root = x + (u - 0.5) * 6 * k
    const base: Pt = [root + dx * 0.6, y - h * 0.72]
    const reach = pick(seed + i + 110, 25, 36) * k
    // De perto, o leque é mais cheio.
    const n = k > 1 ? 13 : 7
    const spikes = samples(n - 1).map((v, j): Pt[] => {
      const open = (v - 0.5) * 1.3
      const len = reach * (1 - Math.abs(v - 0.45) * 0.55) * pick(seed + i * 20 + j, 0.82, 1.12)
      const from: Pt = [base[0], base[1] - reach * 0.16 * (1 - Math.abs(v * 2 - 1))]
      const sway = lean * 0.75 + open * 0.45 + (u - 0.5) * 0.4
      return [from, [from[0] + sway * len * 0.3, from[1] - len * 0.72], [from[0] + sway * len, from[1] - len * (0.86 - Math.abs(sway) * 0.42)]]
    })
    // Seda: fiapos que seguem a espiga e só no fim se soltam dela.
    const hairs = spikes.flatMap(([a, b, c], j) => samples(k > 1 ? 9 : 4).slice(1).map((t, m) => {
      const [p, q] = [0, 1].map((d) => (1 - t) ** 2 * a[d] + 2 * t * (1 - t) * b[d] + t * t * c[d])
      const [dx, dy] = [0, 1].map((d) => (1 - t) * (b[d] - a[d]) + t * (c[d] - b[d]))
      const len = (pick(seed + j * 9 + m, 2.2, 4.4) * k) / Math.hypot(dx, dy)
      const out = (m % 2 ? 1 : -1) * 0.45
      return `M${num(p)} ${num(q)}l${num((dx - dy * out) * len)} ${num((dy + dx * out) * len)}`
    })).join('')
    return { stem: `M${num(root)} ${y}Q${num(root + dx * 0.12)} ${num(y - h * 0.45)} ${pt(base)}`, silk: spikes.map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join(''), hairs }
  })
  return { stems: all.map((p) => p.stem).join(''), silk: all.map((p) => p.silk).join(''), hairs: all.map((p) => p.hairs).join('') }
}

/** Beira do cascalho da margem de cá, de cima para baixo: daqui para a direita é rio, atrás e na frente dela. */
export const EDGE: Pt[] = [[0, 224], [22, 230], [38, 246], [48, 266], [70, 288], [106, 303], [150, 312], [204, 319], [262, 332]]
export const EDGE_LINE = EDGE.slice(1).map((p, k) => `Q${pt(EDGE[k])} ${pt(mid(EDGE[k], p))}`).join('')
