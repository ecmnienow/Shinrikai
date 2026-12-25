import { createRoot } from 'react-dom/client'
import './index.css'
import { PLACES, type Place } from './components/places/places'
import type { Season } from './components/places/season'
import { WhenReady } from './lazyBench'

/*
 * Bancada de place.html: o lugar p (padrão kinkakuji) na estação s (0 a 3), com o viewBox de todas as camadas trocado
 * por vb ("x y w h") para ver um trecho de perto e, com t, parado t segundos dentro das animações; body ganha data-ready
 * quando pronto; night põe a classe night na raiz do lugar. window.season(s) troca a estação, para medir a transição.
 */
const query = new URLSearchParams(location.search)
const { Art } = PLACES[(query.get('p') ?? 'kinkakuji') as Place]
const root = createRoot(document.getElementById('root')!)
const setup = () => {
  if (query.has('night')) document.querySelector('#root > div')?.classList.add('night')
  const layers = [...document.querySelectorAll<SVGSVGElement>('#root > div > svg')]
  const vb = query.get('vb')
  if (vb) layers.forEach((svg) => svg.setAttribute('viewBox', vb))
  // hide: índices das camadas da cena (filhos do primeiro svg) a esconder; o Kinkaku-ji tem 1 céu, 2 água, 3 reflexo da
  // mata, 4 do pavilhão, 5 luz do ouro, 6 morros, 7 pavilhão, 8 lampejo no ouro, 9 lago, 10 ondas no ouro, 11 margens.
  query.get('hide')?.split(',').forEach((k) => layers[0]?.children[Number(k)]?.setAttribute('display', 'none'))
  // layers: svgs inteiros a esconder, pela ordem (no Sagano: 0 céu, 1 terra, 2 a 4 rio, 5 o que se move, 6 frente, 7 clima;
  // no Kiyomizu-dera: 0 céu, 1 céu da noite, 2 fundo e salão, 3 visitantes, 4 vale e cascata, 5 água e fila, 6 primeiro
  // plano, 7 clima, 8 tinta da noite, 9 luzes; em Flüelen: 0 céu, 1 céu da noite, 2 terra, 3 vida do lago, 4 vapor, 5 bosque
  // do cais, 6 trem, 7 frente, 8 clima, 9 tinta da noite, 10 luzes; no Fushimi Inari: 0 céu, 1 céu da
  // noite, 2 terra, 3 vida, 4 primeiro plano, 5 clima, 6 tinta da noite, 7 luzes; em Caxias: 0 céu, 1 céu da noite,
  // 2 terra, 3 vida, 4 parreiral, 5 moldura, 6 clima, 7 tinta da noite, 8 luzes; em Yakushima: 0 céu, 1 céu da noite,
  // 2 terra, 3 água, 4 blocos e primeiro plano, 5 aves e insetos, 6 clima, 7 tinta da noite, 8 luzes).
  query.get('layers')?.split(',').forEach((k) => layers[Number(k)]?.style.setProperty('display', 'none'))
  const t = query.get('t')
  if (t != null) document.getAnimations().forEach((a) => {
    a.pause()
    a.currentTime = Number(t) * 1000
  })
  requestAnimationFrame(() => requestAnimationFrame(() => (document.body.dataset.ready = 'true')))
}
const show = (s: Season) => root.render(<WhenReady onReady={setup}><Art season={s} /></WhenReady>)
Object.assign(window, { season: show })
show(Number(query.get('s') ?? 0) as Season)
