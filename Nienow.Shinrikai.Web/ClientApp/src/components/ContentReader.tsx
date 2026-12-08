import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, errorMessage, fire } from '../api/client'
import type { ContentGroup, ContentListItem, StudyStatus } from '../api/types'
import { EditLink, PageTitle } from './common'

/** Tempo de leitura para declarar conhecimento (setTimeout de 20000 ms do original). */
export const READING_TIME_MS = 20_000

/** Marca e descrição de cada situação da anotação adaptativa, na ordem da legenda. */
const STATUS: Record<StudyStatus, { mark: string; label: string }> = {
  New: { mark: '○', label: 'Não estudado' },
  Studied: { mark: '◐', label: 'Estudado' },
  Review: { mark: '↻', label: 'Revisar (mais erros que acertos nos exercícios)' },
  Mastered: { mark: '✓', label: 'Dominado (todos os exercícios acertados)' },
  Locked: { mark: '🔒', label: 'Bloqueado' },
}

/**
 * Estrutura comum de Views/Grammar/Index.cshtml e Views/Text/Index.cshtml: menu por nível à
 * esquerda, conteúdo à direita, Anterior/Próximo (pulando os bloqueados) com "Fazer exercícios" entre eles e o
 * "contador de tempo" que declara o conhecimento após 20 s no mesmo conteúdo. O conteúdo aberto fica em ?id=, para
 * que voltar dos exercícios (pelo navegador ou ao terminar) reabra o mesmo.
 */
export function ContentReader({ basePath, title, help, emptyText, onLocked, exercisesLink, showExercises, editLink, onContentClick }: {
  /** "/grammar" ou "/texts": lista em GET {basePath}, conteúdo em GET {basePath}/{id}, conhecimento em POST {basePath}/{id}/knowledge. */
  basePath: string
  title: string
  help: ReactNode
  emptyText: string
  onLocked?: (item: ContentListItem) => void
  exercisesLink: (id: number) => string
  /** Gramática: só se houver exercícios; Texto: sempre (como no original). */
  showExercises: (item: ContentListItem) => boolean
  editLink: (id: number) => string
  onContentClick?: (e: MouseEvent<HTMLDivElement>) => void
}) {
  const [groups, setGroups] = useState<ContentGroup[]>([])
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [active, setActive] = useState<ContentListItem | null>(null)
  const [content, setContent] = useState<{ title: string; body: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const id = Number(params.get('id'))

  useEffect(() => {
    api<ContentGroup[]>(basePath).then(setGroups).catch((e) => setError(e.message))
  }, [basePath])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const flat = groups.flatMap((g) => g.items)

  // Abre o ?id= ao carregar e sempre que a URL muda: link do corpo, voltar e avançar do navegador.
  useEffect(() => {
    const item = flat.find((i) => i.id === id)
    if (item?.hasEnoughLevel && item.id !== active?.id) select(item)
  }, [groups, id])

  /** Link do corpo para outro conteúdo (`<a href="/gramatica?id=105">`) entra no histórico; bloqueado mostra os pré-requisitos. */
  function onClick(e: MouseEvent<HTMLDivElement>) {
    const a = (e.target as HTMLElement).closest('a')
    if (!a || a.origin !== location.origin || e.ctrlKey || e.metaKey || e.shiftKey) {
      onContentClick?.(e)
      return
    }
    e.preventDefault()
    const target = a.pathname === location.pathname ? flat.find((i) => i.id === Number(new URL(a.href).searchParams.get('id'))) : undefined
    if (target && !target.hasEnoughLevel) onLocked?.(target)
    else navigate(a.pathname + a.search)
  }

  async function select(item: ContentListItem) {
    if (!item.hasEnoughLevel) {
      onLocked?.(item)
      return
    }
    setActive(item)
    setParams({ id: String(item.id) }, { replace: true })
    setOpen((o) => ({ ...o, [item.level]: true }))
    setError(null)
    try {
      setContent(await api<{ title: string; body: string }>(`${basePath}/${item.id}`))
      // TriggerTimeOut: reinicia a cada troca de conteúdo.
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        fire(`${basePath}/${item.id}/knowledge`)
        // Só "Não estudado" muda: Revisar e Dominado vêm dos exercícios, não da leitura.
        if (item.status === 'New')
          setGroups((gs) => gs.map((g) => ({ ...g, items: g.items.map((i) => (i.id === item.id ? { ...i, status: 'Studied' } : i)) })))
      }, READING_TIME_MS)
    } catch (e) {
      setError(errorMessage(e, 'Falha ao carregar.'))
    }
  }

  function move(delta: number) {
    if (!active) return
    for (let i = flat.findIndex((x) => x.id === active.id) + delta; i >= 0 && i < flat.length; i += delta) {
      if (flat[i].hasEnoughLevel) {
        select(flat[i])
        return
      }
    }
  }

  return (
    <main className="reader">
      <aside className="reader-menu" aria-label="Conteúdos">
        {groups.map((g) => (
          <div key={g.level} className="level-group">
            <button type="button" className="level-toggle" aria-expanded={!!open[g.level]} onClick={() => setOpen((o) => ({ ...o, [g.level]: !o[g.level] }))}>
              {g.level}
            </button>
            {open[g.level] && (
              <ul>
                {g.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`content-item ${active?.id === item.id ? 'active' : ''} ${item.hasEnoughLevel ? '' : 'locked'}`}
                      onClick={() => select(item)}
                      title={STATUS[item.status].label}
                      aria-label={`${item.title} (${STATUS[item.status].label})`}
                    >
                      <span className={`status-mark ${item.status}`} aria-hidden="true">{STATUS[item.status].mark}</span>
                      {item.title}
                    </button>
                    <EditLink to={editLink(item.id)} label={`Editar ${item.title}`} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {groups.length > 0 && (
          <ul className="status-legend" aria-label="Legenda">
            {Object.entries(STATUS).map(([status, s]) => (
              <li key={status}><span className={`status-mark ${status}`} aria-hidden="true">{s.mark}</span>{s.label}</li>
            ))}
          </ul>
        )}
      </aside>

      <section className="reader-content">
        <PageTitle help={help}>{content?.title ?? title}</PageTitle>
        {error && <p className="error">{error}</p>}
        {content ? (
          <div className="card reading" lang="ja" onClick={onClick} dangerouslySetInnerHTML={{ __html: content.body }} />
        ) : (
          <p className="muted">{groups.length === 0 ? 'Nenhum conteúdo cadastrado.' : emptyText}</p>
        )}
        <nav className="row center">
          <button type="button" onClick={() => move(-1)} disabled={!active}>Anterior</button>
          {content && active && showExercises(active) && (
            <Link className="button primary" to={exercisesLink(active.id)}>Fazer exercícios</Link>
          )}
          <button type="button" onClick={() => move(1)} disabled={!active}>Próximo</button>
        </nav>
      </section>
    </main>
  )
}
