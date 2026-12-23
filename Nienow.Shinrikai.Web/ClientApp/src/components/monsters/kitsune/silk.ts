import { noise, num, type Pt } from '../../battle/art'
import { tongue } from './coat'
import { blade } from './fur'

/*
 * Seda da moça da estrada: branca em cima e tingida de índigo na barra (bokashi), com o campo de susuki, a névoa, os
 * kitsunebi e as raposas correndo pintados nela (yūzen), pontos de ouro e as dobras do caimento.
 */
export const SILK = '#E6E9F0'
export const FOLD = '#6E7098'
export const INDIGO = '#34508F'
export const GOLD = '#E3B54A'
export const VERMILION = '#C8402A'

/** Dobra: sombra em cunha que nasce fina em a e abre até a barra em b, com barriga bow para o lado. */
export const pleat = ([x0, y0]: Pt, [x1, y1]: Pt, w0: number, w1: number, bow = 0) => {
  const [mx, my] = [(x0 + x1) / 2 + bow, (y0 + y1) / 2]
  return `M${num(x0)} ${num(y0)}Q${num(mx)} ${num(my)} ${num(x1)} ${num(y1)}L${num(x1 + w1)} ${num(y1)}Q${num(mx + (w0 + w1) * 0.42)} ${num(my)} ${num(x0 + w0)} ${num(y0)}Z`
}

/** Touceira de susuki pintada: hastes que se curvam ao vento e as plumas penteadas na ponta. */
export const susuki = (x: number, y: number, count: number, height: number, seed: number, lean = 1) => {
  const out = { stems: '', plumes: '' }
  for (let k = 0; k < count; k++) {
    const h = height * (0.6 + noise(seed + k) * 0.55)
    const [bx, dx] = [x + (noise(seed + k + 20) - 0.5) * count * 1.6, lean * h * (0.16 + noise(seed + k + 40) * 0.4)]
    const [tx, ty] = [bx + dx, y - h]
    out.stems += `M${num(bx)} ${num(y)}Q${num(bx + dx * 0.12)} ${num(y - h * 0.66)} ${num(tx)} ${num(ty)}`
    if (k % 2) out.stems += `M${num(bx)} ${num(y)}Q${num(bx - lean * h * 0.1)} ${num(y - h * 0.4)} ${num(bx - lean * h * 0.34)} ${num(y - h * 0.36)}`
    for (let j = 0; j < 7; j++) {
      const droop = 18 + j * 9 + noise(seed + k * 9 + j) * 12
      out.plumes += blade(tx - lean * j * 0.5, ty + j * 1.1, lean > 0 ? droop : 180 - droop, h * 0.2 + 2, 0.75, lean * 0.2)
    }
  }
  return out
}

/** Kitsunebi pintado: a chama em três tons (o de fora vaza para o tecido) e o fio que se enrola dela. */
export const foxfire = (spots: [number, number, number][]) => ({
  outer: spots.map(([x, y, k]) => tongue(x, y, 3 * k, 13 * k, 2.2 * k) + tongue(x - 2.4 * k, y - 0.6 * k, 1.6 * k, 7 * k, -1.4 * k)).join(''),
  inner: spots.map(([x, y, k]) => tongue(x, y + 0.6 * k, 1.9 * k, 8 * k, 1.4 * k)).join(''),
  core: spots.map(([x, y, k]) => tongue(x, y + 1.2 * k, 1 * k, 3.6 * k, 0.6 * k)).join(''),
  curl: spots.map(([x, y, k]) => {
    const s = (...v: number[]) => v.map((n) => num(n * k)).join(' ')
    return `M${num(x + 3 * k)} ${num(y + 3.4 * k)}c${s(4, 1, 6, -3, 3.4, -4.4)}c${s(-1.8, -0.6, -2.4, 1.6, -0.8, 2)}`
  }).join(''),
})

/** Faixas de névoa (kasumi) das pinturas antigas: tiras de pontas redondas empilhadas. */
export const mist = (bands: [number, number, number][]) => bands.map(([x, y, w]) =>
  `M${num(x)} ${num(y)}h${num(w)}a1.5 1.5 0 0 1 0 3h${num(-w * 0.34)}a1.2 1.2 0 0 0 0 2.4h${num(-w * 0.4)}a1.4 1.4 0 0 1 0 -2.6h${num(-w * 0.26)}a1.4 1.4 0 0 1 0 -2.8Z`).join('')

/** Raposa correndo, vista de lado, virada para a esquerda; centrada em (0, 0). */
export const RUNNER = 'M-10 -1.4L-8.6 -4.4L-7.6 -2.6L-6.4 -4.2L-6 -2C-3.6 -2.4 0 -2.8 3 -2.2C5 -3.6 8 -4.8 11.4 -4C13 -3.4 14.4 -2 14.8 -0.4C12 -1.6 9 -1.2 6.6 0.2C6.6 1.6 8 2.6 10 3.2L9.4 4.2C6.8 3.6 5 2.6 3.8 1.4C1.6 2 -1 2 -3 1.4C-4.4 2.8 -6.8 3.4 -9.4 3.2L-9.4 2.2C-7.6 2.2 -6.2 1.4 -5.6 0.2C-6.6 0.4 -8 0 -8.8 -0.4L-12 -0.2L-12.2 -0.8Z'

/** Folha de ouro picada (kirihaku), espalhada numa caixa. */
export const flakes = ([x0, y0, x1, y1]: number[], count: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const [x, y] = [x0 + (x1 - x0) * noise(seed + k), y0 + (y1 - y0) * noise(seed + k + 60)]
  const r = 0.4 + 0.7 * noise(seed + k + 120)
  return `M${num(x)} ${num(y - r)}l${num(r)} ${num(r * 0.8)}l${num(-r * 0.7)} ${num(r)}l${num(-r)} ${num(-r * 0.6)}Z`
}).join('')

// Brasão da espiga de arroz (ine no maru), a marca de Inari: duas espigas dobradas em círculo.
export const crest = ([x, y]: Pt, r: number) => {
  const ear = (dir: number) => Array.from({ length: 7 }, (_, k) => {
    const a = ((90 + dir * (24 + k * 21)) * Math.PI) / 180
    return blade(x + r * 0.9 * Math.cos(a), y + r * 0.9 * Math.sin(a), (a * 180) / Math.PI + dir * 62, r * 0.74, r * 0.56, dir * 0.14)
  }).join('')
  const on = (u: number, v: number) => `${num(x + r * u)} ${num(y + r * v)}`
  const stem = (dir: number) => `M${on(0, 1)}C${on(0.4 * dir, 0.2)} ${on(0.3 * dir, -0.3)} ${on(0, -0.5)}`
  return { ears: ear(1) + ear(-1), stems: stem(-1) + stem(1) }
}
