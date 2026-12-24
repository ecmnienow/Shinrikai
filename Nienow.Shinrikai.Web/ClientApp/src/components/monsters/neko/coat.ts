import { at, curveOf, frame, noise, pt, samples, shade, type Pt, type Shape } from '../../battle/art'
import { edgeFur } from '../kitsune/fur'

/*
 * Pelagem da Tora: kijitora velha, tigrada de marrom com peito, meias e focinho brancos. A lua fica no alto, atrás e à
 * direita (scenes/odoriba/stage.ts), então o dorso, a nuca e o alto de cada volume recebem o luar frio; a frente pega a
 * luz morna do shōji. Desbota a cada faixa de dano, e o branco amarela.
 */
export const FUR = ['#8C7252', '#866C4E', '#7C654A', '#6E5D48', '#605445']
export const FUR_FAR = ['#6A563E', '#65523C', '#5E4E3C', '#544A3E', '#4A4440']
export const CREAM = ['#EEE6D2', '#E8E0CC', '#DDD5C2', '#CCC6B6', '#B8B4A8']
export const STRIPE = '#2A1E14'
export const EDGE = '#3A2C20'
export const PAD = '#D89A94'
export const PAD_DARK = '#A8645E'
export const BLOOD = '#7E1F19'
export const INDIGO = ['#2E4A7A', '#2E4876', '#30466E', '#334462', '#354256']
export const MOONLIGHT = '#DCE4F6'

// Os quatro tons de cada pelo (fundo da mecha, fio escuro, fio claro e fio de guarda) e a pele por baixo deles.
export type Tones = { skin: string; deep: string; dark: string; light: string; bright: string }
export const tabby = (fur: string): Tones => ({ skin: shade(fur, 0.8), deep: shade(fur, 0.62), dark: shade(fur, 0.76), light: shade(fur, 1.16), bright: shade(fur, 1.48) })
export const white = (cream: string): Tones => ({ skin: shade(cream, 0.9), deep: shade(cream, 0.78), dark: shade(cream, 0.86), light: cream, bright: shade(cream, 1.08) })
// As listras são pelo mais escuro, e não tinta: os fios marrons aparecem entre os pretos.
export const INK: Tones = { skin: STRIPE, deep: STRIPE, dark: '#22170E', light: '#3A2A1C', bright: '#5E4830' }

type Field = (x: number, y: number) => number
type Area = (x: number, y: number) => boolean

/** Dentro da silhueta ou não: o pelo só nasce onde há corpo. */
export const insideOf = (shape: Shape): Area => {
  const ring = shape.segs.flatMap((_, k) => samples(12).slice(1).map((t) => at(curveOf(shape, k), t)))
  return (x, y) => ring.reduce((odd, [x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]
    return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd
  }, false)
}

// Listra do tigrado: a curva do risco, a largura na raiz e onde ela se parte (0 a 1), como na cavala.
export type Stripe = [curve: Pt[], width: number, gap?: number]
/** Quem está sobre uma listra: larga na raiz, fina na ponta e com a margem tremida pelo pelo. */
export const striped = (stripes: Stripe[]): Area => {
  const dabs = stripes.flatMap(([curve, width, gap = 2], k) => samples(22).filter((t) => Math.abs(t - gap) > 0.07).map((t, i): [Pt, number] => [at(curve, t), width * (1 - t) ** 0.55 * (0.8 + noise(k * 31 + i) * 0.45)]))
  return (x, y) => dabs.some(([[cx, cy], r]) => (x - cx) ** 2 + (y - cy) ** 2 < r * r)
}

/** A tinta por baixo do pelo da listra: a mesma curva, com a margem desfeita em pontas, para o risco se ler inteiro. */
export const inkOf = (stripes: Stripe[]) => stripes.flatMap(([curve, width, gap], k) => (gap ? [[0, gap - 0.05], [gap + 0.05, 1]] : [[0, 1]]).map(([from, to]) => {
  const side = (sign: number) => samples(16).map((u, i) => {
    const t = from + (to - from) * u
    const [x, y] = at(curve, t)
    const { nx, ny } = frame(curve, t)
    const off = sign * width * (1 - t) ** 0.45 * (0.8 + noise(k * 47 + i * 3 + sign) * 0.6) * Math.min(1, (t - from) * 14 + (from ? 0 : 1), (to - t) * 14)
    return pt([x + nx * off, y + ny * off])
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
})).join('')

export const both = (a: Area, b: Area): Area => (x, y) => a(x, y) && b(x, y)
export const except = (a: Area, b: Area): Area => (x, y) => a(x, y) && !b(x, y)

/** Valor que desliza entre pontos dados [posição, valor], para bordas e comprimentos que mudam ao longo do corpo. */
export const along = (stops: [number, number][]) => (u: number) => {
  const k = Math.max(1, stops.findIndex(([at]) => at >= u))
  const [[a, va], [b, vb]] = u > stops[stops.length - 1][0] ? [stops[stops.length - 1], stops[stops.length - 1]] : [stops[k - 1], stops[k]]
  const f = b === a ? 0 : Math.min(1, Math.max(0, (u - a) / (b - a)))
  return va + (vb - va) * f * f * (3 - 2 * f)
}

/**
 * Franja da silhueta com o luar sobre a própria mecha: o brilho é a mesma franja, mais curta e mais fina. O de edgeFur
 * passa da ponta do pelo e, contra o céu da noite, vira fio solto.
 */
export const rimmed = (curves: Pt[][], count: number, size: number, lean: number, seed: number, width = 1.5) => ({
  fill: edgeFur(curves, count, size, lean, seed, width).fill, glint: edgeFur(curves, count, size * 0.62, lean, seed, width * 0.34).fill,
})

/** Sentido inverso de uma curva: as silhuetas da gata correm ao contrário do que edgeFur espera. */
export const back = (curve: Pt[]) => [...curve].reverse()

export type { Area, Field }
