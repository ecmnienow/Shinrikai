import { useState } from 'react'

/**
 * Valor que count tinha antes da última mudança: diz o que se perdeu (ou voltou) para a saída ser animada uma vez. Com
 * event, um golpe que não muda count esquece a perda anterior, para ela não se repetir quando o desenho remonta.
 */
export function useBefore(count: number, event?: unknown) {
  const [seen, setSeen] = useState({ count, before: count, event })
  if (seen.count === count && seen.event === event) return seen.before
  setSeen({ count, before: seen.count, event })
  return seen.count
}
