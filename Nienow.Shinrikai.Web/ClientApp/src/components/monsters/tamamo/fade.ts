import { useLayoutEffect, type RefObject } from 'react'

const LUMA = [0.213, 0.715, 0.072]
const dull = (hex: string, keep: number) => {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const gray = rgb.reduce((sum, c, i) => sum + c * LUMA[i], 0)
  return `rgb(${rgb.map((c) => gray + (c - gray) * keep).join(' ')})`
}

/**
 * A figura perde a cor: a conta do filtro saturate(), feita em cada cor. Como filtro, o Firefox o refaria inteiro a cada quadro do
 * rig, a 4 ms por vez. Vai no style, que vence o atributo, para o do React seguir com a cor original. O degradê do fogo fica como
 * está: é o mesmo dos kitsunebi em volta dela.
 */
export const useFaded = (svg: RefObject<SVGSVGElement | null>, keep: number) => useLayoutEffect(() => {
  const root = svg.current!
  const figure = [...root.querySelectorAll<SVGElement>('.tamamo-figure *')]
  const gradients = new Set(figure.flatMap((el) => [el.getAttribute('fill'), el.getAttribute('stroke')]).filter((paint) => paint?.startsWith('url(') && !paint.includes('flame')))
  const stops = [...gradients].flatMap((url) => [...root.querySelectorAll<SVGElement>(`${url!.slice(4, -1)} stop`)])
  for (const el of [...figure, ...stops]) {
    for (const name of ['fill', 'stroke', 'stop-color']) {
      const color = el.getAttribute(name)
      if (color?.startsWith('#')) el.style.setProperty(name, keep < 1 ? dull(color, keep) : '')
    }
  }
})
