import type { Air } from '.'

/** Contas do que se mexe: tudo sai do relógio e do que ele andou, para a cena voltar igual quando o relógio volta. */
export const TAU = Math.PI * 2
export const ease = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const frac = (x: number) => x - Math.floor(x)
/** Segundos que os morcegos passam no ar depois de um abalo forte. */
export const SCARE = 4.6
/** Trecho em que o chão e as colunas se repetem (strip, em layers.ts). */
export const SPAN = 1030
/** Velocidade das colunas, a do chão é 1. */
export const COLUMNS = 0.7

/** Chama draw em cada lugar da tela em que cai um ponto da faixa, já corrido. */
export function wherever(x: number, { dist }: Air, speed: number, margin: number, draw: (x: number) => void) {
  const first = x - ((dist * speed) % SPAN)
  for (let at = first < -margin ? first + SPAN : first; at < 1200 + margin; at += SPAN) draw(at)
}

/** De 0 a 1 quando ele cai: na luta a brecha para em 0,92 e só na queda se abre de todo, aos poucos. */
export const hush = ({ open }: Air) => ease(0.93, 0.995, open)
