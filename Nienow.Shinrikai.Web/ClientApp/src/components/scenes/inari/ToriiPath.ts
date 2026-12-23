import type { Pt } from '../../battle/art'

// O caminho que sobe o morro de Inari, comum aos portais, à escadaria e às lanternas dela.

// Altura do desenho comum do torii.
export const H = 62
/** O caminho no parâmetro t, do portal grande na beira da estrada (0) ao santuário (1). */
export const way = (t: number) => ({
  x: 612 - t * 66 - Math.sin(t * Math.PI) * 26,
  y: 292 - t * 112,
  h: H * (1 - t * 0.8),
  slope: 0.13 * Math.sin(Math.PI * Math.min(1, t / 0.8)),
})
/** Ponto do desenho comum levado ao lugar do portal em t. */
export const onGate = (t: number, [px, py]: Pt): Pt => {
  const { x, y, h, slope } = way(t)
  const k = h / H
  return [x + px * k * (1 - slope), y + (py - px * slope) * k]
}

/** Andon do caminho: lugar no caminho, lado (em meias larguras da escada) e até que faixa de vida segue aceso. */
export const ANDON = [{ t: 0.17, v: 1.32, until: 2 }, { t: 0.4, v: -1.34, until: 1 }, { t: 0.62, v: 1.34, until: 3 }, { t: 0.86, v: -1.36, until: 0 }]
export const isLit = (until: number, s: number) => s < 4 && s <= until
// Quanto a pedra e os pilares perto de t estão aquecidos.
export const warmth = (t: number, s: number) => Math.min(1, ANDON.filter((a) => isLit(a.until, s)).reduce((sum, a) => sum + Math.max(0, 1 - Math.abs(a.t - t) / 0.17), 0))
