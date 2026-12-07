import { useLayoutEffect, useRef, useState } from 'react'
import { PageTitle } from '../../components/common'
import { CREATURES, type Creature } from '../../components/creatures'
import type { DragonEvent } from '../../components/Dragon'

const MAX = 12

/** A criatura selecionada, animada e com a vida ajustável, para ver as faixas de dano e as reações sem abrir uma batalha. */
function CreatureStage({ creature }: { creature: Creature }) {
  const { name, Art, of } = CREATURES[creature]
  const [hp, setHp] = useState(MAX)
  const [event, setEvent] = useState<DragonEvent | null>(null)
  const nudge = (delta: number) => {
    setHp(hp + delta)
    setEvent({ kind: delta < 0 ? 'hit' : 'attack', id: (event?.id ?? 0) + 1 })
  }
  return (
    <section className="card stack battle creature-stage">
      <div className="row">
        <strong>{name}</strong>
        <span className="spacer" />
        <code className="muted">{creature}</code>
      </div>
      <Art hp={hp} max={MAX} event={event} />
      <div className="row controls">
        <label className="inline">
          Vida <input type="range" min={0} max={MAX} value={hp} aria-label={`Vida ${of}`} onChange={(e) => setHp(Number(e.target.value))} />
        </label>
        <span className="muted">{hp} / {MAX}</span>
        <button type="button" onClick={() => nudge(-1)} disabled={hp === 0}>Dano</button>
        <button type="button" onClick={() => nudge(1)} disabled={hp === MAX}>Cura</button>
      </div>
    </section>
  )
}

/** Miniatura parada: o CSS (classe paused) e o SMIL ficam congelados. */
function CreatureThumb({ creature, active, onSelect }: { creature: Creature; active: boolean; onSelect: () => void }) {
  const { name, Art } = CREATURES[creature]
  const box = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    // O oni e o dragão de ossos retomam o próprio SMIL depois de uma pausa sua; congelado, isso não vale.
    box.current?.querySelectorAll('svg').forEach((s) => {
      s.pauseAnimations()
      s.unpauseAnimations = () => {}
    })
  }, [])
  return (
    <button ref={box} type="button" className={`card stack battle creature-card paused ${active ? 'selected' : ''}`} aria-pressed={active} onClick={onSelect}>
      <strong>{name}</strong>
      <Art hp={MAX} max={MAX} event={null} />
    </button>
  )
}

export function CreaturesPage() {
  const creatures = Object.keys(CREATURES) as Creature[]
  const [selected, setSelected] = useState<Creature>(creatures[0])
  // O palco fica no topo: escolhida lá embaixo, a criatura só aparece animada se a página subir até ele.
  const select = (c: Creature) => {
    setSelected(c)
    window.scrollTo(0, 0)
  }
  return (
    <main className="stack">
      <PageTitle>Criaturas ({creatures.length})</PageTitle>
      <CreatureStage key={selected} creature={selected} />
      <div className="grid2">
        {creatures.map((c) => <CreatureThumb key={c} creature={c} active={c === selected} onSelect={() => select(c)} />)}
      </div>
    </main>
  )
}
