/*
 * Vento comum ao cabelo e ao pano, em função do relógio da figura. Tudo dá uma volta completa em LOOP segundos: as ondas têm
 * períodos que cabem nele um número inteiro de vezes.
 */
const LOOP = 12
export const cycle = (time: number, turns: number, phase = 0) => Math.sin((Math.PI * 2 * turns * time) / LOOP + phase)

/** Rajada de 0 a 1: cresce depressa, cede devagar. */
const gust = (time: number) => Math.min(1, Math.max(0, 0.5 + 0.34 * cycle(time, 1, 0.4) + 0.2 * cycle(time, 2, 1.9) + 0.12 * cycle(time, 5, 0.7)))

/** Velocidade do vento: 0 é ar parado e BREEZE, a brisa dos desenhos. Com a força (wind) acima de 1 ele não chega a ceder. */
export const speedAt = (time: number, wind: number) => wind * (0.35 + 1.1 * gust(time)) + 0.6 * Math.max(0, wind - 1)
export const BREEZE = 0.72
