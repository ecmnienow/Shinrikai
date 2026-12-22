import { useEffect, useState } from 'react'
import { api, errorMessage } from '../api/client'
import type { BattleSetting, CreatureSetting, Response } from '../api/types'
import { CREATURES, MODALITIES, orderedCreatures, RATINGS, shownCreature, toCreature, type Creature, type Modality } from '../components/battle/creatures'
import { useCensored } from '../components/battle/useCensored'
import { PageTitle } from '../components/common'
import { useDialogs } from '../components/Dialogs'
import { CreatureStage, CreatureThumb } from './admin/CreaturesPage'

/** Qual criatura cada modalidade de estudo desafia: a escolha vale na hora, para todos os alunos. Só entre as habilitadas e a atual. */
function BattleSettings({ creatures }: { creatures: Creature[] }) {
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
      {(Object.keys(MODALITIES) as Modality[]).map((m) => {
        const chosen = toCreature(battles.find((b) => b.modality === m)?.creature)
        return (
          <label key={m}>
            {MODALITIES[m]}
            <select value={chosen} onChange={(e) => change(m, e.target.value as Creature)}>
              {(creatures.includes(chosen) ? creatures : [chosen, ...creatures]).map((c) => <option key={c} value={c}>{CREATURES[c].name} ({RATINGS[CREATURES[c].rating]})</option>)}
            </select>
            {shownCreature(chosen, false) !== chosen && <span className="muted hint">Quem não pode ver conteúdo sensível enfrenta o dragão.</span>}
          </label>
        )
      })}
    </section>
  )
}

/** Criaturas que o administrador liberou aos professores: a de cada batalha e a galeria, com a censura de quem está vendo. */
export function TeacherCreaturesPage() {
  const dialogs = useDialogs()
  const { censored, toggle } = useCensored()
  const [creatures, setCreatures] = useState<Creature[] | null>(null)
  const [selected, setSelected] = useState<Creature | null>(null)
  useEffect(() => {
    api<CreatureSetting[]>('/battles/creatures')
      .then((settings) => setCreatures(orderedCreatures(settings).filter((c) => settings.some((s) => s.id === c && s.forTeachers))))
      .catch((err) => dialogs.error(errorMessage(err, 'Não foi possível carregar as criaturas.')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (creatures === null) return null
  const shown = selected ?? creatures[0]
  const select = (c: Creature) => {
    setSelected(c)
    window.scrollTo(0, 0)
  }
  return (
    <main className="stack">
      <PageTitle>Criaturas ({creatures.length})</PageTitle>
      <div className="row"><span className="spacer" />{toggle}</div>
      <BattleSettings creatures={creatures} />
      {shown == null ? <p className="notice">O administrador ainda não habilitou nenhuma criatura para os professores.</p> : <CreatureStage key={`${shown}-${censored}`} creature={shown} censored={censored} />}
      <div className="grid2">
        {creatures.map((c) => <CreatureThumb key={c} creature={c} active={c === shown} onSelect={() => select(c)} />)}
      </div>
    </main>
  )
}
