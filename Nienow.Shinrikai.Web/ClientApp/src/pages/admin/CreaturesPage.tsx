import { memo, Suspense, useEffect, useRef, useState, type DragEvent, type HTMLAttributes, type KeyboardEvent } from 'react'
import LINES from 'virtual:creature-lines'
import { api, errorMessage } from '../../api/client'
import type { CreatureSetting, Response } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { FpsMeter, PageTitle } from '../../components/common'
import { artOf, CREATURES, orderedCreatures, RATINGS, shownCreature, type Creature, type Rating } from '../../components/battle/creatures'
import { Modal, useDialogs } from '../../components/Dialogs'
import { useScore } from '../../components/battle/score'
import type { DragonEvent } from '../../components/monsters/Dragon'
import { SoundToggle } from '../../components/SoundToggle'
import { useCensored } from '../../components/battle/useCensored'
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
 * cenas censuradas recebe censored e as camadas sensitive somem. As ferramentas de desenho (roupa, id, quadros por
 * segundo e o aviso de classificação) são só do administrador. memo: arrastar as miniaturas redesenha a página a cada
 * troca, e a criatura do palco tem milhares de elementos.
 */
export const CreatureStage = memo(function CreatureStage({ creature, censored }: { creature: Creature; censored: boolean }) {
  const { isAdmin } = useAuth()
  const { name, rating } = CREATURES[creature]
  const shown = shownCreature(creature, !censored)
  const { of, stages } = CREATURES[shown]
  // Só quem tem dois corpos lê real, e só quem tem cenas censuráveis lê censored; os outros ignoram.
  const Art = artOf(shown)
  const [hp, setHp] = useState(stages)
  const [event, setEvent] = useState<DragonEvent | null>(null)
  const [dressed, setDressed] = useState(true)
  const [real, setReal] = useState(false)
  const stage = useRef<HTMLElement>(null)
  useScore(stage, shown, { hp, max: stages, event, censored })
  const nudge = (delta: number) => {
    setHp(hp + delta)
    setEvent({ kind: delta < 0 ? 'hit' : 'attack', id: (event?.id ?? 0) + 1 })
  }
  return (
    <section ref={stage} className={`card stack battle creature-stage rated-${rating} ${censored ? 'censored' : ''} ${dressed ? '' : 'undressed'}`}>
      <div className="row">
        <strong>{name}</strong>
        <RatingBadge rating={rating} />
        <LoreButton creature={creature} />
        <span className="spacer" />
        {isAdmin && (
          <label className="inline dress">
            <input type="checkbox" checked={dressed} onChange={(e) => setDressed(e.target.checked)} /> Roupa
          </label>
        )}
        <label className="inline body-choice">
          Corpo
          <select value={real ? 'real' : 'sd'} onChange={(e) => setReal(e.target.value === 'real')}>
            <option value="sd">SD</option>
            <option value="real">Realista</option>
          </select>
        </label>
        <SoundToggle />
        {isAdmin && <code className="muted">{creature}</code>}
        {isAdmin && <FpsMeter />}
      </div>
      {shown !== creature && <p className="notice">Criatura 18+: quem não pode ver conteúdo sensível enfrenta o {CREATURES[shown].name.toLowerCase()} no lugar dela.</p>}
      {isAdmin && <p className="notice error unrated">Tem camadas marcadas como sensitive, mas está classificada como livre: classifique-a como "scenes" em creatures.ts.</p>}
      <Suspense fallback={<p className="notice">Carregando…</p>}>
        <Art hp={hp} max={stages} event={event} real={real} censored={censored} />
      </Suspense>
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
})

// Primeiro quadro de cada criatura, gerado por `npm run thumbnails` (scripts/thumbnails.mjs).
const THUMBNAILS = import.meta.glob<string>('../../assets/creatures/*.webp', { eager: true, query: '?url', import: 'default' })

/**
 * Miniatura: a imagem do primeiro quadro, sem montar a criatura. Montadas, mesmo pausadas, as criaturas seguiam pesando:
 * o steadyLoops grava startTime nas animações sem fim, e aí o script manda nelas no lugar do CSS; há laços em
 * requestAnimationFrame; e os milhares de elementos SVG de cada uma entravam na composição de todo quadro que o palco
 * anima. É sempre a versão censurada, porque as imagens vão para o repositório: a sem censura só no palco.
 * onEnable põe embaixo a opção que libera a criatura aos professores; a liberada (enabled) ganha destaque. drag deixa
 * arrastar o cartão, e onMove é a mesma coisa pelas setas do teclado, na alça. lines mostra o tamanho do código da
 * criatura e do cenário.
 */
export function CreatureThumb({ creature, active, onSelect, enabled = false, onEnable, drag, onMove, lines }: {
  creature: Creature
  active: boolean
  onSelect: () => void
  enabled?: boolean
  onEnable?: (enabled: boolean) => void
  drag?: HTMLAttributes<HTMLDivElement>
  onMove?: (delta: number) => void
  lines?: { creature: number; scene: number }
}) {
  const { name, rating } = CREATURES[creature]
  const onKey = (e: KeyboardEvent) => {
    const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]
    if (delta == null) return
    e.preventDefault()
    onMove?.(delta)
  }
  const src = THUMBNAILS[`../../assets/creatures/${creature}.webp`]
  return (
    <div className={`card creature-card ${active ? 'selected' : ''} ${enabled ? 'enabled' : ''}`} {...drag}>
      <button type="button" className="stack" aria-pressed={active} onClick={onSelect}>
        <span className="row"><strong>{name}</strong><RatingBadge rating={rating} /></span>
        {src == null ? <span className="censored-art">Sem miniatura: rode npm run thumbnails.</span> : <img src={src} alt="" draggable={false} />}
        {lines && (
          <span className="row muted creature-lines" title="Linhas de código, sem a base que as criaturas compartilham">
            <span>Criatura: {lines.creature.toLocaleString('pt-BR')} linhas</span>
            <span>{lines.scene === 0 ? 'Sem cenário próprio' : `Cenário: ${lines.scene.toLocaleString('pt-BR')} linhas`}</span>
          </span>
        )}
      </button>
      {onEnable && (
        <div className="row creature-options">
          <label className="inline">
            <input type="checkbox" checked={enabled} aria-label={`Habilitar ${name} para professores`} onChange={(e) => onEnable(e.target.checked)} />
            {enabled ? 'Habilitada para professores' : 'Habilitar para professores'}
          </label>
          <span className="drag-handle" role="button" tabIndex={0} title="Arraste para mudar a ordem (ou use as setas)" aria-label={`Mover ${name}`} onKeyDown={onKey}>⠿</span>
        </div>
      )}
    </div>
  )
}

export function CreaturesPage() {
  const dialogs = useDialogs()
  // null enquanto carrega (ou se falhou): sem saber o que está gravado, não há o que marcar nem ordenar.
  const [settings, setSettings] = useState<CreatureSetting[] | null>(null)
  // A ordem enquanto arrasta e até o servidor confirmar; null, vale a gravada.
  const [draft, setDraft] = useState<Creature[] | null>(null)
  const [dragged, setDragged] = useState<Creature | null>(null)
  const saved = orderedCreatures(settings ?? [])
  const creatures = draft ?? saved
  const forTeachers = settings?.filter((s) => s.forTeachers).map((s) => s.id)
  useEffect(() => {
    api<CreatureSetting[]>('/battles/creatures').then(setSettings).catch((err) => dialogs.error(errorMessage(err, 'Não foi possível carregar as definições das criaturas.')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function enable(id: Creature, forTeachers: boolean) {
    try {
      await api<Response>(`/battles/creatures/${id}`, { method: 'PUT', json: { forTeachers } })
      setSettings((list) => [...(list ?? []).filter((s) => s.id !== id), { id, forTeachers, order: list?.find((s) => s.id === id)?.order ?? null }])
    } catch (err) {
      dialogs.error(errorMessage(err, 'Não foi possível salvar a criatura.'))
    }
  }

  const moved = (c: Creature, to: number) => {
    const list = creatures.filter((x) => x !== c)
    list.splice(to, 0, c)
    return list
  }

  async function saveOrder(list: Creature[]) {
    setDraft(list)
    try {
      if (list.join() !== saved.join()) {
        await api<Response>('/battles/creatures', { method: 'PUT', json: { creatures: list } })
        setSettings((old) => list.map((id, order) => ({ id, order, forTeachers: old?.find((s) => s.id === id)?.forTeachers ?? false })))
      }
    } catch (err) {
      dialogs.error(errorMessage(err, 'Não foi possível salvar a ordem.'))
    }
    setDraft(null)
  }

  /** Arrastar e soltar: a miniatura já troca de lugar ao passar sobre as outras; solta fora da galeria, volta. */
  const dragOf = (c: Creature) => ({
    draggable: dragged !== null || draft === null,
    'data-dragged': dragged === c || undefined,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.effectAllowed = 'move'
      // Sem dado, o Firefox não começa a arrastar.
      e.dataTransfer.setData('text/plain', c)
      setDragged(c)
    },
    onDragEnter: () => dragged && dragged !== c && setDraft(moved(dragged, creatures.indexOf(c))),
    onDragEnd: (e: DragEvent) => {
      setDragged(null)
      if (e.dataTransfer.dropEffect === 'none') setDraft(null)
    },
  })

  const accept = (e: DragEvent) => {
    if (dragged) e.preventDefault()
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    if (dragged) saveOrder(creatures)
  }

  const [selected, setSelected] = useState<Creature>(saved[0])
  const { censored, toggle } = useCensored()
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
        {forTeachers && <span className="muted">Para professores: {creatures.filter((c) => forTeachers.includes(c)).length}</span>}
        <span className="spacer" />
        {toggle}
      </div>
      <CreatureStage key={`${selected}-${censored}`} creature={selected} censored={censored} />
      <div className="grid2" onDragEnter={accept} onDragOver={accept} onDrop={drop}>
        {creatures.map((c, i) => (
          <CreatureThumb
            key={c}
            creature={c}
            active={c === selected}
            onSelect={() => select(c)}
            lines={LINES[c]}
            enabled={forTeachers?.includes(c)}
            onEnable={forTeachers && ((enabled) => enable(c, enabled))}
            drag={forTeachers && dragOf(c)}
            onMove={(delta) => draft === null && creatures[i + delta] && saveOrder(moved(c, i + delta))}
          />
        ))}
      </div>
    </main>
  )
}
