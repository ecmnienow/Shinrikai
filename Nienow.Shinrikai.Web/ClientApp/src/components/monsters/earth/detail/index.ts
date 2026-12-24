import type { Stroke } from '../../../scenes/cavern/brush'
import { ARMOR } from './armor'
import { BODY } from './body'
import { HEAD } from './head'

/**
 * Acabamento de uma peça, nas coordenadas da cena em repouso: on só cai dentro dela; over passa da silhueta, até SPILL (musgo,
 * lascas, cristais). A chave é a da peça em pieces.bin; com "bare:" na frente, é o da ferida que ela deixa.
 */
export interface Detail { on?: Stroke; over?: Stroke }
export const SPILL = 18
export const DETAILS: Record<string, Detail | undefined> = { ...HEAD, ...ARMOR, ...BODY }
