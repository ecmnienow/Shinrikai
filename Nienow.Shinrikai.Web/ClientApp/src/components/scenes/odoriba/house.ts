import { noise, num, type Pt } from '../../battle/art'

// O que as partes da Mizumoto-ya dividem: traços iguais reunidos num caminho só, e as duas luzes da casa. O luar vem do alto e
// da direita, frio; o andon do cômodo da frente (em ANDON) aquece o papel, o degrau e o chão.
export const ANDON: Pt = [118, 254]

export const disc = (x: number, y: number, rx: number, ry = rx) => {
  const [a, b] = [num(rx), num(ry)]
  return `M${num(x - rx)} ${num(y)}a${a} ${b} 0 1 0 ${num(2 * rx)} 0a${a} ${b} 0 1 0 ${num(-2 * rx)} 0Z`
}

/** Veio da madeira numa tábua deitada: fios que ondulam e não vão de ponta a ponta. */
export const grain = (x: number, y: number, w: number, h: number, n: number, seed: number) => Array.from({ length: n }, (_, i) => {
  const [from, wave, run] = [noise(seed + i), noise(seed + i + 40) - 0.5, 0.45 + noise(seed + i + 80) * 0.4]
  const drift = (wave * h) / n
  return `M${num(x + w * from * (1 - run))} ${num(y + (h * (i + 0.5)) / n)}q${num((w * run) / 4)} ${num(drift)} ${num((w * run) / 2)} 0t${num((w * run) / 2)} ${num(drift / 2)}`
}).join('')

/** O mesmo veio numa peça em pé. */
export const grainUp = (x: number, y: number, w: number, h: number, n: number, seed: number) => Array.from({ length: n }, (_, i) => {
  const [from, wave, run] = [noise(seed + i), noise(seed + i + 40) - 0.5, 0.45 + noise(seed + i + 80) * 0.4]
  const drift = (wave * w) / n
  return `M${num(x + (w * (i + 0.5)) / n)} ${num(y + h * from * (1 - run))}q${num(drift)} ${num((h * run) / 4)} 0 ${num((h * run) / 2)}t${num(drift / 2)} ${num((h * run) / 2)}`
}).join('')
