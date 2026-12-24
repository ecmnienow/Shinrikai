import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../api/client'
import type { Subject, VocabularyItem, VocabularyResult, VocabularyVariation } from '../api/types'
import { Battle } from './battle/Battle'
import type { Modality } from './battle/creatures'
import { DrillForm, useDrill } from './Drill'

/** Variante escolhida pelo aluno, com a aptidão vigente quando ele escolheu. */
export interface VariationChoice {
  multipleChoice: boolean
  apt: boolean
}

/**
 * Tela de estudo em lista: Views/Vocabulary/Index.cshtml e Views/Transcription/Index.cshtml.
 * Assunto → lista embaralhada em páginas de 10 (ver {@link useDrill}).
 */
export function WordDrill({ basePath, extraControls, sessionParams, promptLang, answerLang, variation, kanjiReview, battle }: {
  /** "/vocabulary" ou "/transcription" */
  basePath: string
  /** Controles extras (ex.: direção da tradução) — mudam a sessão via sessionParams. */
  extraControls?: ReactNode
  sessionParams?: Record<string, unknown>
  promptLang: string
  answerLang: string
  /** Variação de páginas (só vocabulário): o aluno troca livremente entre múltipla escolha e digitação. */
  variation?: { choice: VariationChoice | null; onChange: (choice: VariationChoice | null) => void }
  /** Revisão em kanji (só vocabulário): sugere as palavras que o aluno já acerta em kana, mas ainda não em kanji. */
  kanjiReview?: { active: boolean; onChange: (active: boolean) => void }
  /** Modalidade da batalha mostrada sobre a lista (sem ela, não há batalha). */
  battle?: Modality
}) {
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [subject, setSubject] = useState<Subject | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reviewCount, setReviewCount] = useState(0)

  useEffect(() => {
    api<Subject[]>(`${basePath}/subjects`).then(setSubjects).catch((e) => setError(e.message))
  }, [basePath])

  const params = subject && { subjectId: subject.id, ...sessionParams }
  const drill = useDrill<VocabularyItem, string, VocabularyResult, VocabularyVariation>({
    basePath,
    params,
    restartOn: [subject?.id, kanjiReview?.active],
    emptyMessage: (mistakes) => {
      if (mistakes) return 'Nenhuma palavra pendente neste assunto. 🎉'
      if (kanjiReview?.active) return 'Nenhuma palavra para revisar em kanji neste assunto.'
      return 'Este assunto não tem palavras para estudar.'
    },
    idOf: (i) => i.wordId,
    resultIdOf: (r) => r.wordId,
    checkBody: (page, answers) => ({
      subject: subject?.name,
      ...sessionParams,
      answers: page.map((i) => ({ wordId: i.wordId, prompt: i.prompt, answer: answers[i.wordId] ?? '' })),
    }),
  })

  // Para a batalha, o lado japonês de cada palavra com a leitura e o significado; só existe depois de corrigir, então
  // não entrega a leitura antes.
  const cards = Object.fromEntries(drill.page.map((i) => {
    const other = drill.resultOf(i)?.expected[0] ?? ''
    return [i.wordId, promptLang === 'ja' ? { text: i.prompt, reading: i.reading ?? undefined, meaning: other } : { text: other, meaning: i.prompt }]
  }))

  // A sugestão de revisão em kanji muda com o assunto, a direção e cada correção.
  const toJapanese = sessionParams?.toJapanese === true
  useEffect(() => {
    if (!kanjiReview) return
    if (!subject) return
    api<number>(`${basePath}/kanji-review?subjectId=${subject.id}&toJapanese=${toJapanese}`).then(setReviewCount).catch(() => setReviewCount(0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basePath, subject, toJapanese, drill.results])

  // A recomendação mudou desde a escolha do aluno: a escolha é descartada e passa a valer a recomendada.
  const session = drill.session
  useEffect(() => {
    if (!session) return
    if (!variation?.choice) return
    if (variation.choice.apt !== session.apt) variation.onChange(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  return (
    <>
      <div className="card stack">
        <label>
          Assunto
          <select value={subject?.id ?? ''} onChange={(e) => setSubject(subjects.find((s) => s.id === Number(e.target.value)) ?? null)}>
            <option value="">Selecione</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        {/* Trocar a apresentação no meio da página apagaria as respostas sem corrigir. */}
        <fieldset className="plain" disabled={drill.inProgress}>
          {extraControls}
          {variation && session && (
            <div className={`row ${session.apt ? '' : 'attention'}`}>
              <label className="inline">
                <input
                  type="checkbox"
                  checked={session.multipleChoice}
                  onChange={(e) => variation.onChange({ multipleChoice: e.target.checked, apt: session.apt })}
                /> Múltipla escolha
              </label>
              {!session.apt && <span className="muted">Recomendamos a múltipla escolha até você acertar mais palavras deste assunto.</span>}
              {session.apt && session.multipleChoice && <span className="muted">Você já pode estudar digitando as respostas.</span>}
            </div>
          )}
          {kanjiReview?.active && (
            <div className="row">
              <span className="muted">Revisão em kanji: só as palavras que você já acerta em kana.</span>
              <button type="button" className="link" onClick={() => kanjiReview.onChange(false)}>Voltar à lista completa</button>
            </div>
          )}
          {kanjiReview && !kanjiReview.active && subject && reviewCount > 0 && (
            <div className="row attention">
              <span>Você já acerta {reviewCount} {reviewCount === 1 ? 'palavra' : 'palavras'} deste assunto em kana, mas ainda não em kanji.</span>
              <button type="button" onClick={() => kanjiReview.onChange(true)}>Revisar em kanji</button>
            </div>
          )}
          {drill.inProgress && (extraControls || variation) && <span className="muted">Corrija a página para trocar estas opções.</span>}
        </fieldset>
      </div>

      {battle && drill.totalItems > 0 && <Battle modality={battle} content={params} round={drill.round} total={drill.totalItems} results={drill.results} cards={cards} />}

      <DrillForm drill={drill}>
        {drill.page.map((item) => {
          const r = drill.resultOf(item)
          return (
            <div key={item.wordId} className={`word-row ${r ? (r.wrong ? 'wrong' : 'right') : ''}`}>
              <span className="prompt" lang={promptLang}>
                {/* Furigana só depois de corrigir, para não entregar a leitura antes. */}
                {item.reading
                  ? <ruby>{item.prompt}{drill.results !== null && <rt>{item.reading}</rt>}</ruby>
                  : item.prompt}
              </span>
              {item.options ? (
                <div className="choices" role="radiogroup" aria-label={`Resposta para ${item.prompt}`}>
                  {item.options.map((o) => (
                    <label key={o} className="inline option">
                      <input
                        type="radio"
                        name={`word-${item.wordId}`}
                        checked={drill.answers[item.wordId] === o}
                        disabled={drill.results !== null}
                        onChange={() => drill.setAnswers((a) => ({ ...a, [item.wordId]: o }))}
                      />
                      <span lang={answerLang}>{o}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  lang={answerLang}
                  value={drill.answers[item.wordId] ?? ''}
                  readOnly={drill.results !== null}
                  aria-label={`Resposta para ${item.prompt}`}
                  onChange={(e) => drill.setAnswers((a) => ({ ...a, [item.wordId]: e.target.value }))}
                />
              )}
              {r?.wrong && <span className="expected" lang={answerLang}>{r.expected.join(', ')}</span>}
              {r?.meaning && (
                <span className="meaning">
                  “<span lang={answerLang}>{r.answer}</span>” é a tradução de <span lang={promptLang}>{r.meaning}</span>
                </span>
              )}
            </div>
          )
        })}
      </DrillForm>

      {error && <p className="notice">{error}</p>}
    </>
  )
}
