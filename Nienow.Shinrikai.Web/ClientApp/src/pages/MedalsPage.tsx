import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../api/client'
import type { BattleSetting, Victory } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { CREATURES, MODALITIES, shownCreature, toCreature, type Creature, type Modality } from '../components/battle/creatures'
import { PageTitle } from '../components/common'
import { Medal } from '../components/medals/Medal'
import { MEDALS } from '../components/medals/medals'

/** Tela em que se enfrenta a criatura de cada modalidade. */
const STUDY: Record<Modality, string> = { vocabulary: '/vocabulario', kanji: '/kanjis' }

/**
 * Uma medalha por criatura que o usuário logado derrotou com o conteúdo dominado, da conquista mais recente para a mais
 * antiga, e em silhueta as que ele ainda pode ganhar: só as das criaturas que as modalidades desafiam hoje.
 */
export function MedalsPage() {
  const seesSensitive = useAuth().user?.seesSensitive ?? false
  const [victories, setVictories] = useState<Victory[]>([])
  const [battles, setBattles] = useState<BattleSetting[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([api<Victory[]>('/battles/victories'), api<BattleSetting[]>('/battles')])
      .then(([list, settings]) => {
        // Criatura que saiu do cliente não tem mais desenho.
        setVictories(list.filter((v) => v.creature in CREATURES))
        setBattles(settings)
      })
      .catch((e) => setError(errorMessage(e, 'Não foi possível carregar suas medalhas.')))
  }, [])

  if (error) return <main><p className="notice error">{error}</p></main>
  if (!battles) return <main><p className="notice">Carregando…</p></main>

  // Duas modalidades podem desafiar a mesma criatura: a medalha é uma só.
  const missing = new Map<Creature, Modality[]>()
  for (const modality of Object.keys(MODALITIES) as Modality[]) {
    const creature = shownCreature(toCreature(battles.find((b) => b.modality === modality)?.creature), seesSensitive)
    if (victories.some((v) => v.creature === creature)) continue
    missing.set(creature, [...(missing.get(creature) ?? []), modality])
  }

  return (
    <main>
      <PageTitle help={<Link className="button" to="/perfil">Meus dados</Link>}>Minhas medalhas ({victories.length} de {victories.length + missing.size})</PageTitle>
      <ul className="medals">
        {victories.map(({ creature, count, first }) => {
          const { kanji, kana, motif } = MEDALS[creature as Creature]
          return (
            <li key={creature} className="card">
              <Medal creature={creature as Creature} />
              <ruby lang="ja">{kanji}<rt>{kana}</rt></ruby>
              <strong>{CREATURES[creature as Creature].name}</strong>
              <p>{motif}.</p>
              <small className="muted">{count === 1 ? '1 vitória, em' : `${count} vitórias, a primeira em`} {new Date(first).toLocaleDateString('pt-BR')}</small>
            </li>
          )
        })}
        {[...missing].map(([creature, modalities]) => (
          <li key={creature} className="card missing">
            <Medal creature={creature} />
            <strong>Medalha a conquistar</strong>
            <p>Derrote a criatura e domine o conteúdo: responda a lista toda e não deixe nada em "Refazer erradas".</p>
            {modalities.map((m) => <Link key={m} to={STUDY[m]}>{MODALITIES[m]}</Link>)}
          </li>
        ))}
      </ul>
    </main>
  )
}
