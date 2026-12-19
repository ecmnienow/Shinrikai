import { useEffect, useRef, useState, type RefObject } from 'react'

/** Estações dos lugares e a troca entre elas, comuns a todos os desenhos da página Lugares. */
export type Season = 0 | 1 | 2 | 3
export const SEASONS = ['Primavera', 'Verão', 'Outono', 'Inverno']
// Cada estação fica SEASON_MS na tela. Pedida outra, a cena anoitece em DUSK_MS, fica NIGHT_MS no escuro e passa à
// seguinte em FADE_MS (as transições de cor e opacidade do CSS), já amanhecendo.
export const SEASON_MS = 22000
export const DUSK_MS = 5000
export const NIGHT_MS = 3000
export const FADE_MS = 4000

// Opacidade de uma camada que só existe em algumas estações (ex.: on(s, 3) para a neve, on(s, 0, 1) para as folhas novas).
export const on = (s: Season, ...seasons: Season[]) => (seasons.includes(s) ? 1 : 0)

/**
 * Cópia parada de uma camada da cena que sai, posta por cima da nova e apagada só por opacidade (no compositor). Trocar
 * as cores de milhares de elementos por transição de CSS repintava a cena inteira a cada quadro e derrubava a troca para
 * ~15 quadros/s. Os ids ganham sufixo, senão as referências url(#...) de uma cena resolveriam nas defs da outra; cada
 * animação da cópia para no instante da original, para nada pular na troca. As imagens dos trechos parados (useBake)
 * passam da cena para a cópia, já carregadas: uma imagem clonada levaria um quadro para aparecer.
 */
export function freeze(scene: SVGSVGElement) {
  const copy = scene.cloneNode(true) as SVGSVGElement
  copy.querySelectorAll('[id]').forEach((e) => (e.id = `${e.id}-old`))
  copy.querySelectorAll('*').forEach((e) => {
    for (const a of e.attributes) {
      if (a.name === 'href' && a.value.startsWith('#')) a.value = `${a.value}-old`
      else if (a.value.includes('url(#')) a.value = a.value.replace(/url\(#([^)]+)\)/g, 'url(#$1-old)')
    }
  })
  copy.removeAttribute('role')
  copy.setAttribute('aria-hidden', 'true')
  scene.after(copy)
  const baked = scene.querySelectorAll('image[data-bake]')
  copy.querySelectorAll('image[data-bake]').forEach((image, k) => image.replaceWith(baked[k]))
  const live = scene.getAnimations({ subtree: true })
  copy.getAnimations({ subtree: true }).forEach((a, k) => {
    a.pause()
    a.currentTime = live[k]?.currentTime ?? 0
  })
  copy.classList.add('place-leaving')
  copy.addEventListener('animationend', (e) => e.target === copy && copy.remove())
}

/**
 * Estação à mostra num lugar. Toda estação começa de dia e acaba de noite: pedida outra, night fica verdadeiro (a raiz
 * ganha a classe night, que acende as camadas place-night e apaga o que é do dia, place-day) e só no fim da noite, com
 * quase nada se mexendo, as camadas data-freeze são congeladas e a estação troca. A noite sai junto com as cópias, então
 * a estação nova já aparece amanhecendo. prev é a estação que sai, enquanto o clima dela ainda some.
 */
export function useSeason(season: Season, root: RefObject<HTMLElement>) {
  const [s, setS] = useState(season)
  const [prev, setPrev] = useState<Season | null>(null)
  const target = useRef(season)
  target.current = season
  const night = season !== s
  useEffect(() => {
    if (!night) return
    const timer = setTimeout(() => {
      root.current?.querySelectorAll<SVGSVGElement>(':scope > svg[data-freeze]:not(.place-leaving)').forEach((layer) => freeze(layer))
      setPrev(s)
      setS(target.current)
    }, DUSK_MS + NIGHT_MS)
    return () => clearTimeout(timer)
  }, [night, s, root])
  useEffect(() => {
    if (prev == null) return
    const timer = setTimeout(() => setPrev(null), FADE_MS + 500)
    return () => clearTimeout(timer)
  }, [prev])
  return { s, prev, night }
}
