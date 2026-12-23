import { createRoot } from 'react-dom/client'
import './index.css'
import { CREATURES, shownCreature, type Creature } from './components/battle/creatures'
import { PLACES } from './components/places/places'
import { WhenReady } from './lazyBench'

/*
 * Bancada do scripts/thumbnails.mjs (thumbnail.html): a criatura da query (c) com a vida cheia, sempre na versão
 * censurada, parada no primeiro quadro, e body com data-ready quando pronta. Sem criatura, só expõe ao script o que
 * tem miniatura (window.drawings): os lugares, que ele abre em place.html, e as criaturas, menos a 18+, inteira sensível.
 */
const creature = new URLSearchParams(location.search).get('c') as Creature | null
Object.assign(window, {
  drawings: { creatures: (Object.keys(CREATURES) as Creature[]).filter((c) => shownCreature(c, false) === c), places: Object.keys(PLACES) },
})

const freeze = () => {
  document.querySelectorAll('svg').forEach((s) => {
    s.pauseAnimations()
    s.setCurrentTime(0)
  })
  document.getAnimations().forEach((a) => {
    a.pause()
    a.currentTime = 0
  })
  document.body.dataset.ready = 'true'
}

if (creature == null) document.body.dataset.ready = 'true'
else {
  const { Art, stages } = CREATURES[creature]
  // Dois quadros, para entrar o que as criaturas desenham no primeiro requestAnimationFrame.
  const settle = () => void requestAnimationFrame(() => requestAnimationFrame(freeze))
  createRoot(document.getElementById('root')!).render(
    <div className="battle thumbnail censored">
      <WhenReady onReady={settle}>
        <Art hp={stages} max={stages} event={null} censored />
      </WhenReady>
    </div>,
  )
}
