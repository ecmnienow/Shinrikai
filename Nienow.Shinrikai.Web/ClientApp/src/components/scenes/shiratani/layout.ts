import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { noise, num, pt, type Pt } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'

/*
 * Medidas do vale de Shiratani Unsuikyō, em Yakushima, comuns ao cenário e à yamahime (as pernas na água, o cabelo que
 * escorre pela pedra até o riacho).
 */
export const W = 680
export const H = 330
/** Superfície do riacho na frente da pedra, onde entram os pés e o cabelo. */
export const WATER = 297
/**
 * Bloco de granito em que ela se senta, visto de frente e um pouco de cima: a ponta redonda da esquerda, a borda de trás do
 * alto (y 221 a 227, tapada no meio pelo quadril), a face da direita, por onde desce o cabelo, e a base na água.
 */
export const SEAT = 'M270 240.5C266 252 265.5 270 269 284C271 290 274 295 277 298H500C497 284 492 266 484 252C480 245.5 476 240 470 235.5C460 229.5 450 227.6 440 226.6C420 223 400 221.8 384 221.6C352 221.2 316 222 296 223.8C284 225.4 274 231 270 240.5Z'
/** Lábio da frente do alto, da ponta esquerda à face da direita, logo atrás dos joelhos: separa o alto aceso da face. */
export const SEAT_TOP: Pt[] = [[270, 240.5], [279, 243], [294, 244], [312, 244.6], [330, 245], [362, 246], [400, 245.4], [420, 244.8], [440, 244.6], [460, 244], [478.6, 243.2]]
/** Faixa de vida em cinco degraus: a isca é o 0, as faixas de combate do 1 ao 3 e a derrota o 4. */
export const stepOf = (s: number, lure: boolean) => (lure ? 0 : Math.min(4, s + 1))

/** Remonta as animações CSS de um golpe nos elementos do cenário que sentem a rajada (classe shiratani-gust). */
export function useGust(event: DragonEvent | null | undefined): RefObject<SVGGElement> {
  const root = useRef<SVGGElement>(null)
  useEffect(() => {
    if (!event) return
    root.current?.querySelectorAll<SVGGElement>('.shiratani-gust').forEach((g) => {
      g.classList.remove('blown')
      void g.getBoundingClientRect()
      g.classList.add('blown')
    })
  }, [event])
  return root
}

/*
 * Luz e cores do cenário (Shiratani.tsx). O sol baixo entra pela esquerda, entre os cedros (DUSK): acende as faces viradas
 * para lá e o alto das pedras. Da direita vem a claridade fria da névoa do vale (MIST), que contorna o lado de lá. Os planos
 * sobem até HORIZON com a distância e clareiam na névoa; o primeiro plano é o mais escuro.
 */
export const DUSK = '#FFC890'
export const MIST = '#CAD8DE'
export const HORIZON = 196
/** Escala de um plano pelo y em que ele toca o chão: 1 na linha d'água dela, 0 no horizonte. */
export const depth = (y: number) => (y - HORIZON) / (WATER - HORIZON)

export const GRANITE = { deep: '#22231E', base: '#4E4E46', face: '#77746A', lit: '#BDAE92', cool: '#98A8A8', lichen: '#C9CDB4' }
export const MOSS = { deep: '#1C3013', base: '#41601F', mid: '#668629', lit: '#A3BA4C', glow: '#EADF94' }
export const BARK = { deep: '#22120C', base: '#53301F', mid: '#7A432B', lit: '#B26A44', rim: '#F2B47C', grey: '#8C8176', pale: '#BDB2A2' }
export const FERN = { deep: '#182A12', base: '#355420', lit: '#83A443', rim: '#D6DE8E' }
// Folhas de outono no chão e na água: as da hime-shara e do bordo que já caíram.
export const AUTUMN = ['#D9A23C', '#C8582C', '#9A3C22', '#E7C55C']

/** Opacidade com transição; em zero, sai também da pintura. */
export const fade = (k: number, dur = 2.4): CSSProperties => ({ opacity: k, visibility: k > 0 ? 'visible' : 'hidden', transition: `opacity ${dur}s ease, visibility ${dur}s` })
export const tint = (stopColor: string, dur = 2.4): CSSProperties => ({ stopColor, transition: `stop-color ${dur}s ease` })

export const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Sorteio de a a b pelo ruído da semente.
export const pick = (seed: number, a: number, b: number) => a + noise(seed) * (b - a)
export const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
/** Contorno fechado e macio, pelos meios dos pontos. */
export const soft = (pts: Pt[]) => `M${pt(mid(pts[pts.length - 1], pts[0]))}${pts.map((p, i) => `Q${pt(p)} ${pt(mid(p, pts[(i + 1) % pts.length]))}`).join('')}Z`
/** Lâmina d'água deitada: fina nas pontas e cheia no meio. */
export const lens = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}q${num(w / 2)} ${num(-h)} ${num(w)} 0q${num(-w / 2)} ${num(h)} ${num(-w)} 0Z`
/** Linha aberta e macia pelos meios dos pontos. */
export const smooth = (pts: Pt[]) => `M${pt(pts[0])}${pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${pt(mid(pts[i], p))}`).join('')}L${pt(pts[pts.length - 1])}`
/** O alto da pedra dela, da borda de trás ao lábio (SEAT_TOP). */
export const SEAT_PLANE = `M270 240.5C274 231 284 225.4 296 223.8C316 222 352 221.2 384 221.6C400 221.8 420 223 440 226.6C450 227.6 460 229.5 470 235.5C474 238 477 240.5 478.6 243.2${smooth([...SEAT_TOP].reverse()).replace('M', 'L')}Z`
