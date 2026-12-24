import type { CSSProperties } from 'react'
import { noise, num, pt, type Pt } from '../../battle/art'

/*
 * Medidas e luz do Pandemônio (../Pandemonium.tsx), na escala do viewBox do dragão demoníaco. As asas dele cobrem o miolo
 * do quadro: do lugar se veem os dois lados, o vão do alto e o chão.
 */
export const BOX = [-118, -50, 918, 700] as const
export const [LEFT, TOP, W, H] = BOX
export const RIGHT = LEFT + W
export const BOTTOM = TOP + H
/** Linha em que o lago some na fumaça. */
export const HORIZON = 414
/** Borda de trás da laje em que ele pisa; os dedos dos pés ficam em FEET. */
export const SHORE = 536
export const FEET = 566
/** Boca da cratera. */
export const CRATER: Pt = [-30, 172]
/** Rosto da boca do inferno: o meio, entre os olhos. */
export const FACE: Pt = [706, 268]

/*
 * Duas luzes: a do alto, fria e cinzenta, que entra pela fumaça como no desenho original, e a de baixo, da lava, que acende
 * a face de baixo de tudo. O longe é mais claro e sem cor, o perto é quase preto. O laranja vivo fica com o dragão, a cratera,
 * a boca e as costuras do lago.
 */
export const ASH = { light: '#b9b6bd', pale: '#85818a', mid: '#5b555c', dark: '#3a3438', deep: '#241d20' }
/** Lava da mais quente à crosta fria. */
export const LAVA = { white: '#fff0b8', hot: '#ffb84a', body: '#ff7c1f', deep: '#d9430d', dull: '#8a220b', crust: '#2b1512' }

/** Quanto o lugar arde em cada faixa: o calor que sai do dragão volta para ele, e na queda tudo se apaga. */
export const RAGE = [0.3, 0.5, 0.75, 1, 0]

/** Opacidade com transição; em zero, sai também da pintura. */
export const fade = (k: number, dur = 1.6): CSSProperties => ({ opacity: k, visibility: k > 0 ? 'visible' : 'hidden', transition: `opacity ${dur}s ease, visibility ${dur}s` })
/** Sorteio de a a b pelo ruído da semente. */
export const pick = (seed: number, a: number, b: number) => a + noise(seed) * (b - a)
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
/** Contorno fechado e macio, pelos meios dos pontos. */
export const soft = (pts: Pt[]) => `M${pt(mid(pts[pts.length - 1], pts[0]))}${pts.map((p, i) => `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % pts.length]))}`).join('')}Z`
/** Rocha partida: quebra cada lado dos pontos em lascas de até jag, sempre iguais para a mesma semente. */
export const craggy = (pts: Pt[], jag: number, seed: number, step = 9): Pt[] => pts.flatMap((a, i) => {
  if (i === pts.length - 1) return [a]
  const b = pts[i + 1]
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
  return Array.from({ length: n }, (_, k): Pt => {
    const u = k / n
    const off = k ? jag : 0
    return [a[0] + (b[0] - a[0]) * u + (noise(seed + i * 40 + k) - 0.5) * off, a[1] + (b[1] - a[1]) * u + (noise(seed + i * 40 + k + 900) - 0.5) * off]
  })
})
export { noise, num, pt, type Pt }
