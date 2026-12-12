import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, errorMessage } from '../../api/client'
import type { BattleSetting, Response } from '../../api/types'
import { PageTitle } from '../../components/common'
import { CREATURES, MODALITIES, toCreature, type Creature, type Modality } from '../../components/creatures'
import { useDialogs } from '../../components/Dialogs'
import type { DragonEvent } from '../../components/Dragon'

/**
 * A criatura selecionada, animada e com a vida ajustável, para ver as faixas de dano e as reações sem abrir uma batalha:
 * a vida é a quantidade de estágios dela (stages), para cada ponto mostrar um.
 */
function CreatureStage({ creature }: { creature: Creature }) {
  const { name, Art, of, stages } = CREATURES[creature]
  const [hp, setHp] = useState(stages)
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
      <Art hp={hp} max={stages} event={event} />
      <div className="row controls">
        <label className="inline">
          Vida <input type="range" min={0} max={stages} value={hp} aria-label={`Vida ${of}`} onChange={(e) => setHp(Number(e.target.value))} />
        </label>
        <span className="muted">{hp} / {stages}</span>
        <button type="button" onClick={() => nudge(-1)} disabled={hp === 0}>Dano</button>
        <button type="button" onClick={() => nudge(1)} disabled={hp === stages}>Cura</button>
      </div>
    </section>
  )
}

/** Qual criatura cada modalidade de estudo desafia: a escolha vale na hora, para todos os alunos. */
function BattleSettings() {
  const dialogs = useDialogs()
  const [battles, setBattles] = useState<BattleSetting[] | null>(null)
  useEffect(() => {
    api<BattleSetting[]>('/battles').then(setBattles).catch((err) => dialogs.error(errorMessage(err, 'Não foi possível carregar as batalhas.')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function change(modality: Modality, creature: Creature) {
    try {
      await api<Response>(`/battles/${modality}`, { method: 'PUT', json: { creature } })
      setBattles((list) => list?.map((b) => (b.modality === modality ? { modality, creature } : b)) ?? null)
    } catch (err) {
      dialogs.error(errorMessage(err, 'Não foi possível salvar a criatura.'))
    }
  }

  if (battles === null) return null
  return (
    <section className="card row battle-settings">
      {(Object.keys(MODALITIES) as Modality[]).map((m) => (
        <label key={m}>
          {MODALITIES[m]}
          <select value={toCreature(battles.find((b) => b.modality === m)?.creature)} onChange={(e) => change(m, e.target.value as Creature)}>
            {(Object.keys(CREATURES) as Creature[]).map((c) => <option key={c} value={c}>{CREATURES[c].name}</option>)}
          </select>
        </label>
      ))}
    </section>
  )
}

/** Miniatura parada: o CSS (classe paused) e o SMIL ficam congelados. */
function CreatureThumb({ creature, active, onSelect }: { creature: Creature; active: boolean; onSelect: () => void }) {
  const { name, Art, stages } = CREATURES[creature]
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
      <Art hp={stages} max={stages} event={null} />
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
      <BattleSettings />
      <CreatureStage key={selected} creature={selected} />
      <div className="grid2">
        {creatures.map((c) => <CreatureThumb key={c} creature={c} active={c === selected} onSelect={() => select(c)} />)}
      </div>
    </main>
  )
}
