import { createContext, type CSSProperties } from 'react'
import type { DragonEvent } from '../Dragon'

/**
 * Estado que as partes do dracolich leem sem ele descer pelo Dragon: n, o degrau de dano (0 na isca, 12 derrotado; cada
 * um abre alguma coisa no corpo), a faixa (s) e o último golpe ou ataque.
 */
export const Wounded = createContext<{ n: number; s: number; event: DragonEvent | null }>({ n: 0, s: 0, event: null })

/** Variáveis de CSS no style de um elemento. */
export const vars = (v: Record<string, string | number>) => v as CSSProperties
