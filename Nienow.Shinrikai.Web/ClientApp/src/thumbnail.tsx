import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import './index.css'
import { CREATURES, shownCreature, type Creature } from './components/battle/creatures'

/*
 * Bancada do scripts/thumbnails.mjs (thumbnail.html): a criatura da query (c) com a vida cheia, sempre na versão
 * censurada, parada no primeiro quadro, e body com data-ready quando pronta. Sem criatura, só expõe ao script as que têm
 * miniatura (window.creatures): a 18+ fica de fora, inteira sensível.
 */
const creature = new URLSearchParams(location.search).get('c') as Creature | null
Object.assign(window, { creatures: (Object.keys(CREATURES) as Creature[]).filter((c) => shownCreature(c, false) === c) })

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
  flushSync(() => createRoot(document.getElementById('root')!).render(
    <div className="battle thumbnail censored">
      <Art hp={stages} max={stages} event={null} censored />
    </div>,
  ))
  // Dois quadros, para entrar o que as criaturas desenham no primeiro requestAnimationFrame.
  requestAnimationFrame(() => requestAnimationFrame(freeze))
}
