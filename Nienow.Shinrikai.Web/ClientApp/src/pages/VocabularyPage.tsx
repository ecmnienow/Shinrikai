import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { PageTitle } from '../components/common'
import { HELP, HelpButton } from '../components/Help'
import { WordDrill, type VariationChoice } from '../components/WordDrill'

/** Port de Views/Vocabulary/Index.cshtml (Estudo de Vocabulário). */
export function VocabularyPage() {
  const { user } = useAuth()
  const [toJapanese, setToJapanese] = useState(false)
  // Mostra/pede a forma em kanji da palavra no assunto (palavras sem kanji seguem em kana). A escolha fica
  // no localStorage, por aluno.
  const kanjiKey = `shinrikai.vocabulary.useKanji.${user?.id}`
  const [useKanji, setUseKanji] = useState(() => localStorage.getItem(kanjiKey) === 'true')
  const changeUseKanji = (value: boolean) => {
    setUseKanji(value)
    localStorage.setItem(kanjiKey, String(value))
  }
  // Revisão em kanji sugerida pela tela: vale até o aluno voltar à lista completa ou sair da tela.
  const [kanjiReview, setKanjiReview] = useState(false)
  // Variante escolhida pelo aluno (nula = a recomendada pelo servidor). Fica no localStorage, por aluno.
  const choiceKey = `shinrikai.vocabulary.variation.${user?.id}`
  const [choice, setChoice] = useState<VariationChoice | null>(() => JSON.parse(localStorage.getItem(choiceKey) ?? 'null'))
  const changeChoice = (value: VariationChoice | null) => {
    setChoice(value)
    localStorage.setItem(choiceKey, JSON.stringify(value))
  }

  return (
    <main className="study">
      <PageTitle help={<HelpButton id={HELP.vocabulary} />}>Estudo de Vocabulário</PageTitle>
      <WordDrill
        basePath="/vocabulary"
        sessionParams={{ toJapanese, useKanji: useKanji || kanjiReview, kanjiReview, multipleChoice: choice?.multipleChoice ?? null }}
        variation={{ choice, onChange: changeChoice }}
        kanjiReview={{ active: kanjiReview, onChange: setKanjiReview }}
        battle="vocabulary"
        promptLang={toJapanese ? 'pt-BR' : 'ja'}
        answerLang={toJapanese ? 'ja' : 'pt-BR'}
        extraControls={
          <div className="row">
            <div className="row" role="radiogroup" aria-label="Direção">
              <label className="inline">
                <input type="radio" checked={!toJapanese} onChange={() => setToJapanese(false)} /> Japonês para português
              </label>
              <label className="inline">
                <input type="radio" checked={toJapanese} onChange={() => setToJapanese(true)} /> Português para japonês
              </label>
            </div>
            <span className="spacer" />
            <label className="inline">
              <input type="checkbox" checked={useKanji || kanjiReview} disabled={kanjiReview} onChange={(e) => changeUseKanji(e.target.checked)} /> Usar kanji
            </label>
          </div>
        }
      />
    </main>
  )
}
