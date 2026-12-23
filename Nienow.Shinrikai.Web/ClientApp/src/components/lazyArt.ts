import { lazy, type ComponentType } from 'react'

/**
 * Desenho baixado só quando aparece, junto com as folhas de estilo dele. O CSS entra por aqui, e não pelo componente,
 * porque as criaturas importam peças umas das outras: pelo componente, a jorōgumo traria também o CSS da kitsune, o da
 * nure-onna e o da hone-onna. As folhas chegam em qualquer ordem: uma nunca pode depender de vir depois da outra.
 */
export const lazyArt = <P>(load: () => Promise<[ComponentType<P>, ...unknown[]]>) => lazy(() => load().then(([art]) => ({ default: art })))
