import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { api, errorMessage } from '../../api/client'
import type { BattleSetting, Response } from '../../api/types'
import { PageTitle } from '../../components/common'
import { CREATURES, MODALITIES, toCreature, type Creature, type Modality } from '../../components/creatures'
import { useDialogs } from '../../components/Dialogs'
import type { DragonEvent } from '../../components/Dragon'
import type { Kitsune } from '../../components/Kitsune'

/**
 * A criatura selecionada, animada e com a vida ajustável, para ver as faixas de dano e as reações sem abrir uma batalha:
 * a vida é a quantidade de estágios dela (stages), para cada ponto mostrar um. "Roupa" esconde as camadas garment de
 * quem tem o corpo desenhado embaixo, para refinar a anatomia; "Corpo" troca, em quem tem os dois, o corpo SD pelo
 * realista (6,5 cabeças).
 */
function CreatureStage({ creature }: { creature: Creature }) {
  const { name, of, stages } = CREATURES[creature]
  // Só quem tem dois corpos lê real; os outros ignoram.
  const Art: ComponentType<Parameters<typeof Kitsune>[0]> = CREATURES[creature].Art
  const [hp, setHp] = useState(stages)
  const [event, setEvent] = useState<DragonEvent | null>(null)
  const [dressed, setDressed] = useState(true)
  const [real, setReal] = useState(false)
  const nudge = (delta: number) => {
    setHp(hp + delta)
    setEvent({ kind: delta < 0 ? 'hit' : 'attack', id: (event?.id ?? 0) + 1 })
  }
  return (
    <section className={`card stack battle creature-stage ${dressed ? '' : 'undressed'}`}>
      <div className="row">
        <strong>{name}</strong>
        <span className="spacer" />
        <label className="inline dress">
          <input type="checkbox" checked={dressed} onChange={(e) => setDressed(e.target.checked)} /> Roupa
        </label>
        <label className="inline body-choice">
          Corpo
          <select value={real ? 'real' : 'sd'} onChange={(e) => setReal(e.target.value === 'real')}>
            <option value="sd">SD</option>
            <option value="real">Realista</option>
          </select>
        </label>
        <code className="muted">{creature}</code>
      </div>
      <Art hp={hp} max={stages} event={event} real={real} />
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
