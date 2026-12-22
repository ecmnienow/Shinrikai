import { useEffect, useState } from 'react'
import LINES from 'virtual:creature-lines'
import { api, errorMessage } from '../../api/client'
import type { BattleSetting, Response } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { FpsMeter, PageTitle } from '../../components/common'
import { artOf, CREATURES, MODALITIES, RATINGS, shownCreature, toCreature, type Creature, type Modality, type Rating } from '../../components/battle/creatures'
import { Modal, useDialogs } from '../../components/Dialogs'
import type { DragonEvent } from '../../components/monsters/Dragon'
import { SoundToggle } from '../../components/SoundToggle'
import { LORE } from '../../components/battle/lore'

const RatingBadge = ({ rating }: { rating: Rating }) => <span className={`rating ${rating}`}>{RATINGS[rating]}</span>

/** "?" que abre a lore da criatura: a lenda, o cenário, a batalha da isca à derrota e as fontes. */
function LoreButton({ creature }: { creature: Creature }) {
  const [open, setOpen] = useState(false)
  const { legend, scene, battle, sources } = LORE[creature]
  return (
    <>
      <button type="button" className="icon help" title="Lore" aria-label={`Lore ${CREATURES[creature].of}`} onClick={() => setOpen(true)}>?</button>
      {open && (
        <Modal title={CREATURES[creature].name} onClose={() => setOpen(false)} wide>
          <div className="lore">
            <h4>A lenda</h4>
            <p>{legend}</p>
            <h4>O cenário</h4>
            <p>{scene}</p>
            <h4>A batalha</h4>
            <p>{battle}</p>
            {sources && <p className="muted">Fontes: {sources}</p>}
          </div>
        </Modal>
      )}
    </>
  )
}

/**
 * A criatura selecionada, animada e com a vida ajustável, para ver as faixas de dano e as reações sem abrir uma batalha:
 * a vida é a quantidade de estágios dela (stages), para cada ponto mostrar um. "Roupa" esconde as camadas garment de
 * quem tem o corpo desenhado embaixo, para refinar a anatomia; "Corpo" troca, em quem tem os dois, o corpo SD pelo
 * realista (6,5 cabeças). Censurada, mostra o que vê quem não pode ver conteúdo sensível: a 18+ dá lugar ao dragão, a de
 * cenas censuradas recebe censored e as camadas sensitive somem.
 */
function CreatureStage({ creature, censored }: { creature: Creature; censored: boolean }) {
  const { name, rating } = CREATURES[creature]
  const shown = shownCreature(creature, !censored)
  const { of, stages } = CREATURES[shown]
  // Só quem tem dois corpos lê real, e só quem tem cenas censuráveis lê censored; os outros ignoram.
  const Art = artOf(shown)
  const [hp, setHp] = useState(stages)
  const [event, setEvent] = useState<DragonEvent | null>(null)
  const [dressed, setDressed] = useState(true)
  const [real, setReal] = useState(false)
  const nudge = (delta: number) => {
    setHp(hp + delta)
    setEvent({ kind: delta < 0 ? 'hit' : 'attack', id: (event?.id ?? 0) + 1 })
  }
  return (
    <section className={`card stack battle creature-stage rated-${rating} ${censored ? 'censored' : ''} ${dressed ? '' : 'undressed'}`}>
      <div className="row">
        <strong>{name}</strong>
        <RatingBadge rating={rating} />
        <LoreButton creature={creature} />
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
        {'sound' in CREATURES[shown] && <SoundToggle />}
        <code className="muted">{creature}</code>
        <FpsMeter />
      </div>
      {shown !== creature && <p className="notice">Criatura 18+: quem não pode ver conteúdo sensível enfrenta o {CREATURES[shown].name.toLowerCase()} no lugar dela.</p>}
      <p className="notice error unrated">Tem camadas marcadas como sensitive, mas está classificada como livre: classifique-a como "scenes" em creatures.ts.</p>
      <Art hp={hp} max={stages} event={event} real={real} censored={censored} />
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
      {(Object.keys(MODALITIES) as Modality[]).map((m) => {
        const chosen = toCreature(battles.find((b) => b.modality === m)?.creature)
        return (
          <label key={m}>
            {MODALITIES[m]}
            <select value={chosen} onChange={(e) => change(m, e.target.value as Creature)}>
              {(Object.keys(CREATURES) as Creature[]).map((c) => <option key={c} value={c}>{CREATURES[c].name} ({RATINGS[CREATURES[c].rating]})</option>)}
            </select>
            {shownCreature(chosen, false) !== chosen && <span className="muted hint">Quem não pode ver conteúdo sensível enfrenta o dragão.</span>}
          </label>
        )
      })}
    </section>
  )
}

// Primeiro quadro de cada criatura, gerado por `npm run thumbnails` (scripts/thumbnails.mjs).
const THUMBNAILS = import.meta.glob<string>('../../assets/creatures/*.webp', { eager: true, query: '?url', import: 'default' })

/**
 * Miniatura: a imagem do primeiro quadro, sem montar a criatura. Montadas, mesmo pausadas, as criaturas seguiam pesando:
 * o steadyLoops grava startTime nas animações sem fim, e aí o script manda nelas no lugar do CSS; há laços em
 * requestAnimationFrame; e os milhares de elementos SVG de cada uma entravam na composição de todo quadro que o palco
 * anima. É sempre a versão censurada, porque as imagens vão para o repositório: a sem censura só no palco.
 * lines mostra o tamanho do código da criatura e do cenário.
 */
function CreatureThumb({ creature, active, onSelect, lines }: { creature: Creature; active: boolean; onSelect: () => void; lines?: { creature: number; scene: number } }) {
  const { name, rating } = CREATURES[creature]
  const src = THUMBNAILS[`../../assets/creatures/${creature}.webp`]
  return (
    <button type="button" className={`card stack creature-card ${active ? 'selected' : ''}`} aria-pressed={active} onClick={onSelect}>
      <span className="row"><strong>{name}</strong><RatingBadge rating={rating} /></span>
      {src == null ? <span className="censored-art">Sem miniatura: rode npm run thumbnails.</span> : <img src={src} alt="" />}
      {lines && (
        <span className="row muted creature-lines" title="Linhas de código, sem a base que as criaturas compartilham">
          <span>Criatura: {lines.creature.toLocaleString('pt-BR')} linhas</span>
          <span>{lines.scene === 0 ? 'Sem cenário próprio' : `Cenário: ${lines.scene.toLocaleString('pt-BR')} linhas`}</span>
        </span>
      )}
    </button>
  )
}

export function CreaturesPage() {
  const creatures = Object.keys(CREATURES) as Creature[]
  const { user } = useAuth()
  const [selected, setSelected] = useState<Creature>(creatures[0])
  // O adm vê tudo; "Ver como censurado" é só a prévia do que vê quem tem censura, guardada por usuário.
  const previewKey = `shinrikai.creatures.preview.${user?.id}`
  const [censored, setCensored] = useState(() => localStorage.getItem(previewKey) === 'true')
  const changePreview = (value: boolean) => {
    setCensored(value)
    localStorage.setItem(previewKey, String(value))
  }
  // O palco fica no topo: escolhida lá embaixo, a criatura só aparece animada se a página subir até ele.
  const select = (c: Creature) => {
    setSelected(c)
    window.scrollTo(0, 0)
  }
  return (
    <main className="stack">
      <PageTitle>Criaturas ({creatures.length})</PageTitle>
      <div className="row ratings">
        {(Object.keys(RATINGS) as Rating[]).map((r) => (
          <span key={r}><RatingBadge rating={r} /> {creatures.filter((c) => CREATURES[c].rating === r).length}</span>
        ))}
        <span className="spacer" />
        <label className="inline"><input type="checkbox" checked={censored} onChange={(e) => changePreview(e.target.checked)} /> Ver como censurado</label>
      </div>
      <BattleSettings />
      <CreatureStage key={`${selected}-${censored}`} creature={selected} censored={censored} />
      <div className="grid2">
        {creatures.map((c) => <CreatureThumb key={c} creature={c} active={c === selected} onSelect={() => select(c)} lines={LINES[c]} />)}
      </div>
    </main>
  )
}
