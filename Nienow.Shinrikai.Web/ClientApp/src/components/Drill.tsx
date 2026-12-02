import { useEffect, useRef, useState, type ReactNode } from 'react'
import { errorMessage, fire, post } from '../api/client'
import { useDialogs } from './Dialogs'
import { shuffle } from './common'

/** Respostas a partir das quais a página está em andamento: só avança corrigindo; corrigida, Repetir só volta se houve erro. */
const ANSWERS_TO_LOCK = 5

/**
 * Mecânica comum das telas de estudo em lista (vocabulário, transcrição e kanjis): sessão gerada
 * no servidor em páginas de 10 → Anterior / Próximo / Corrigir / Repetir / Refazer erradas.
 * A correção e o contador adaptativo ficam no servidor.
 */
export function useDrill<Item, Answer, Result extends { wrong: boolean }, Session extends object = object>({ basePath, params, restartOn, emptyMessage, idOf, resultIdOf, checkBody }: {
  /** "/vocabulary", "/transcription" ou "/kanjis" */
  basePath: string
  /** Parâmetros da sessão; null enquanto falta escolher (ex.: assunto). */
  params: Record<string, unknown> | null
  /**
   * Só a mudança deste valor (ex.: o assunto) recomeça a lista. Os demais parâmetros (ex.: kanji, múltipla
   * escolha) mantêm a página e as páginas corrigidas, e reembaralham as outras palavras. Sem ele, qualquer
   * parâmetro recomeça.
   */
  restartOn?: unknown
  emptyMessage: (mistakes: boolean) => string
  idOf: (item: Item) => number
  resultIdOf: (result: Result) => number
  checkBody: (page: Item[], answers: Record<number, Answer>) => unknown
}) {
  const dialogs = useDialogs()
  const [mistakes, setMistakes] = useState(false)
  const [pages, setPages] = useState<Item[][] | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [pageIndex, setPageIndex] = useState(0)
  const [page, setPage] = useState<Item[]>([])
  const [answers, setAnswers] = useState<Record<number, Answer>>({})
  const [results, setResults] = useState<Record<number, Result> | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Primeira página ainda acessível: ao avançar de uma página corrigida, ela e as anteriores ficam para trás,
  // para as palavras já exercitadas não voltarem.
  const [floor, setFloor] = useState(0)
  // Conta as listas novas (assunto ou modo); a troca de apresentação mantém a rodada.
  const [round, setRound] = useState(0)
  const started = useRef<string | null>(null)

  const answered = page.filter((i) => [answers[idOf(i)]].flat().join('').trim() !== '').length
  const inProgress = results === null && answered >= ANSWERS_TO_LOCK

  const log = (action: string, option?: string) => fire(`${basePath}/interactions`, { action, option })

  useEffect(() => {
    log('Pagina inicial')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basePath])

  // Recarrega quando os parâmetros (assunto, nível, direção) ou o modo mudam.
  const paramsKey = JSON.stringify(params)
  useEffect(() => {
    if (params === null) return
    let cancelled = false
    const start = JSON.stringify([mistakes, restartOn === undefined ? params : restartOn])
    setBusy(true)
    setMessage(null)
    post<{ pages: Item[][] } & Session>(`${basePath}/sessions`, { ...params, mistakes })
      .then((s) => {
        if (cancelled) return
        setSession(s)
        if (started.current === start && pages?.length) {
          // Mesma lista com outra apresentação: as páginas corrigidas ficam como estão (a palavra que saiu da lista,
          // acertada em "Refazer erradas", segue como estava). As demais, inclusive a atual, recebem as palavras
          // restantes na nova ordem do servidor, para a troca não servir de cola (ver as opções e depois digitar).
          const fixed = (index: number) => index < floor || (results !== null && index === pageIndex)
          const byId = new Map(s.pages.flat().map((i) => [idOf(i), i]))
          const fixedIds = new Set(pages.filter((_, index) => fixed(index)).flat().map(idOf))
          const rest = s.pages.flat().filter((i) => !fixedIds.has(idOf(i)))
          const kept = pages.map((p, index) => (fixed(index) ? p.map((i) => byId.get(idOf(i)) ?? i) : rest.splice(0, p.length)))
          setPages(kept)
          setPage(kept[pageIndex])
          if (results === null) setAnswers({})
          return
        }
        started.current = start
        setRound((r) => r + 1)
        setFloor(0)
        setPages(s.pages)
        showPage(s.pages, 0)
        if (s.pages.length === 0) setMessage(emptyMessage(mistakes))
      })
      .catch((e) => !cancelled && setMessage(e.message))
      .finally(() => !cancelled && setBusy(false))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basePath, mistakes, paramsKey])

  function reset(items: Item[]) {
    setPage(items)
    setAnswers({})
    setResults(null)
  }

  function showPage(all: Item[][], index: number) {
    setPageIndex(index)
    reset(all[index] ?? [])
  }

  function go(delta: number) {
    const next = pageIndex + delta
    if (!pages || next < floor || next >= pages.length) return
    if (delta > 0 && inProgress) return
    if (delta > 0 && results !== null) setFloor(next)
    showPage(pages, next)
    log(delta > 0 ? 'Proxima pagina' : 'Pagina anterior', String(next + 1))
  }

  function repeat() {
    reset(shuffle(page))
    log('Repetir lista')
  }

  async function check() {
    if (page.length === 0) return
    const pending = page.length - answered
    const warning = pending === 1
      ? 'Uma pergunta está sem resposta e será corrigida como errada.'
      : `${pending} perguntas estão sem resposta e serão corrigidas como erradas.`
    if (pending > 0 && !(await dialogs.confirm(`${warning} Deseja corrigir mesmo assim?`, 'Perguntas sem resposta'))) return
    setBusy(true)
    try {
      const res = await post<Result[]>(`${basePath}/check`, checkBody(page, answers))
      setResults(Object.fromEntries(res.map((r) => [resultIdOf(r), r])))
      if (res.every((r) => !r.wrong)) dialogs.info('Parabéns, todas as respostas estão corretas.')
    } catch (e) {
      dialogs.error(errorMessage(e, 'Falha ao corrigir.'))
    } finally {
      setBusy(false)
    }
  }

  return {
    page, pageIndex, floor, inProgress, totalPages:pages?.length ?? 0, hasSession: pages !== null, session, round, totalItems: pages?.flat().length ?? 0,
    answers, setAnswers, results, resultOf: (item: Item) => results?.[idOf(item)],
    message, busy, mistakes, toggleMistakes: () => setMistakes((m) => !m), go, repeat, check,
  }
}

type Drill = Pick<ReturnType<typeof useDrill>,
  'page' | 'pageIndex' | 'floor' | 'inProgress' | 'totalPages' | 'hasSession' | 'results' | 'message' | 'busy' | 'mistakes' | 'toggleMistakes' | 'go' | 'repeat' | 'check'>

/** Formulário da página atual com a navegação e os botões do original. */
export function DrillForm({ drill, children }: { drill: Drill; children: ReactNode }) {
  const { page, pageIndex, totalPages, results, busy } = drill
  const hasErrors = results !== null && Object.values(results).some((r) => r.wrong)
  const modeButton = (
    <button type="button" onClick={drill.toggleMistakes}>{drill.mistakes ? 'Modo normal' : 'Refazer erradas'}</button>
  )

  return (
    <>
      {page.length > 0 && (
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); drill.check() }}>
          {children}

          <nav className="row center">
            <button type="button" onClick={() => drill.go(-1)} disabled={pageIndex <= drill.floor}>Anterior</button>
            <span className="muted">{pageIndex + 1} / {totalPages}</span>
            <button type="button" onClick={() => drill.go(1)} disabled={pageIndex >= totalPages - 1 || drill.inProgress}>Próximo</button>
          </nav>

          <div className="row">
            <button className="primary" disabled={busy || results !== null || hasErrors}>Corrigir</button>
            <button type="button" className="primary" onClick={drill.repeat} disabled={busy || drill.inProgress || (results !== null && !hasErrors)}>Repetir</button>
            <span className="spacer" />
            {modeButton}
          </div>
        </form>
      )}

      {page.length === 0 && drill.hasSession && <div className="row">{modeButton}</div>}

      {drill.message && <p className="notice">{drill.message}</p>}
    </>
  )
}
