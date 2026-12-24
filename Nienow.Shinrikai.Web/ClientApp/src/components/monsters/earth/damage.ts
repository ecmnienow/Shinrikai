/*
 * O que cada ponto de vida perdido arranca do dragão da terra, em STEPS degraus. As placas racham e caem, deixando à mostra o
 * couro e a carne; os chifres e o gancho da asa quebram. No degrau 1 ele acorda, ainda enterrado; em FREED sai da terra, inteiro;
 * no último, cai.
 */
export const STEPS = 16
/** Acima disto da vida ele ainda está enterrado. */
export const LURE = 0.875
export const FREED = 2
export function degreeOf(hp: number, max: number) {
  if (hp <= 0) return STEPS
  // O golpe que o solta não lhe arranca nada, tenha a batalha 5 pontos ou 50.
  if (hp === Math.floor(max * LURE)) return FREED
  return Math.min(STEPS - 1, Math.floor((1 - hp / max) * STEPS + 1e-6))
}

const BROKEN: string[][] = [
  [], [], [],
  ['plate:107', 'plate:109', 'plate:127'],
  ['plate:124', 'plate:71'],
  ['horn:tip', 'plate:108'],
  ['plate:129', 'plate:112'],
  ['plate:75', 'plate:105'],
  ['hook:N:5', 'hook:N:4', 'plate:113'],
  ['plate:63', 'plate:119'],
  ['plate:23', 'plate:24', 'plate:16', 'plate:29'],
  ['plate:67', 'plate:106'],
  ['horn:brow', 'plate:88'],
  ['plate:128'],
  ['plate:121', 'plate:70', 'plate:78'],
  ['plate:62', 'plate:84', 'plate:118', 'plate:117'],
  ['plate:122', 'plate:120', 'plate:116'],
]
export const brokenAt = (degree: number) => BROKEN.slice(0, degree + 1).flat()

export type Point = [x: number, y: number]
/** Onde o chifre de cá e o gancho da asa quebram: a peça, a linha da fratura e, com os cantos, a parte de fora dela, com o meio do pedaço que cai. */
export const FRACTURES: Record<string, { piece: string; line: Point[]; corners: Point[]; center: Point }> = {
  'horn:tip': { piece: 'hornN', line: [[748, 150], [764, 143], [772, 131], [777, 98], [785, 122], [799, 117], [818, 108]], corners: [[900, 20], [650, 20]], center: [754, 98] },
  'horn:brow': { piece: 'hornN', line: [[834, 354], [848, 347], [857, 352], [869, 388], [874, 347], [886, 337], [906, 322]], corners: [[980, 500], [820, 500]], center: [886, 376] },
  'hook:N:4': { piece: 'hook:N:3', line: [[384, 40], [379, 55], [399, 63], [375, 72], [371, 88], [364, 112]], corners: [[450, 112], [450, 40]], center: [410, 90] },
}

/**
 * Estalactites do teto, que correm com a caverna e se repetem com ela (overhead, em scenes/cavern/breach.ts): onde pendem, qual desenho, o tamanho e a linha
 * do chão em que batem. A partir do degrau 3 cai uma por ponto; as quatro primeiras pendem onde o teto vai abrir.
 */
export interface Spike { x: number; kind: 1 | 2 | 3; size: number; flip: 1 | -1; ground: number }
export const FIRST_SPIKE = 3
/** Quantas pendem sobre as brechas (HOLES, em scenes/cavern/breach.ts). */
export const DOOMED = 4
/** Quanto a raiz de cada uma some no teto, na escala dela. */
export const ROOT = 40
export const SPIKES: Spike[] = ([
  [970, 1, 1.2, 1, 702], [300, 2, 1.15, -1, 612], [1072, 3, 1.3, 1, 616], [386, 1, 1.05, 1, 700],
  [612, 1, 1.5, 1, 706], [846, 1, 1.2, -1, 609], [540, 3, 1.1, -1, 611], [742, 2, 1.1, 1, 698], [680, 3, 0.9, 1, 614], [148, 1, 1.3, -1, 704], [46, 2, 0.9, 1, 611], [1204, 1, 0.95, 1, 617], [1296, 2, 1.25, -1, 700],
] as [number, Spike['kind'], number, Spike['flip'], number][]).map(([x, kind, size, flip, ground]) => ({ x, kind, size, flip, ground }))
export const GRAVITY = 900
/** Segundos até a n-ésima estalactite de um golpe se soltar e, solta, até bater no chão. */
export const loosening = (n: number) => 0.25 + 0.3 * (n % 3)
export const DROPPING = 0.95
