import { Suspense, useEffect, useRef, useState } from 'react'
import { api, post } from '../../api/client'
import type { BattleSetting, Mastery } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { artOf, CREATURES, shownCreature, toCreature, type Creature, type Modality } from './creatures'
import { useScore } from './score'
import type { DragonEvent, StudyCard } from '../monsters/Dragon'
import { SoundToggle } from '../SoundToggle'

// Cada palavra é corrigida uma vez e cada erro cura a criatura: com 60% da lista em vida, vencê-la exige uns 80% de
// acertos; os corações (no mínimo três) acabam logo depois de 20% de erros.
const hpFor = (total: number) => Math.ceil(total * 0.6)
const livesFor = (total: number) => Math.max(3, Math.floor(total * 0.2) + 1)

/** O que falta para a medalha de uma criatura já derrotada. */
function medalHint({ unseen, pending, mastered }: Mastery) {
  if (mastered) return 'A medalha está no seu perfil.'
  const missing = [unseen > 0 && `${unseen} por responder`, pending > 0 && `${pending} em "Refazer erradas"`].filter(Boolean)
  return `A medalha vem quando você dominar o conteúdo: ${unseen + pending === 1 ? 'falta' : 'faltam'} ${missing.join(' e ')}.`
}

/**
 * Batalha da lista de estudo: cada acerto tira um ponto de vida da criatura (dragão, dracolich, dragão de ossos, dragão cibernético, kitsune,
 * gashadokuro, Ryū, bake-danuki, oni, yuki-onna, Tamamo-no-Mae, dragão demoníaco, Abadom, jorōgumo, nue, nure-onna, hone-onna, ningyo ou o mecha Hitotsume, a que o administrador
 * escolheu para a modalidade); cada erro devolve um ponto a ela e custa um coração ao aluno. A correção vem do servidor; a batalha
 * repassa à criatura os itens acertados e errados (cards, de qualquer modalidade), que ela pode mostrar. A batalha
 * vive só no cliente e recomeça a cada rodada (lista nova); a medalha da vitória é o
 * servidor que dá, quando o conteúdo (content, os parâmetros da lista) está dominado. Perder não bloqueia o estudo.
 */
export function Battle({ modality, content, round, total, results, cards }: {
  modality: Modality
  content: Record<string, unknown> | null
  round: number
  total: number
  results: Record<number, { wrong: boolean }> | null
  cards?: Record<number, StudyCard>
}) {
  // Tamanho da lista no início da rodada; a lista encolhe no "Refazer erradas" sem mudar a batalha.
  const [words, setWords] = useState(total)
  const max = hpFor(words)
  const [hp, setHp] = useState(hpFor(total))
  const [lives, setLives] = useState(livesFor(total))
  const [event, setEvent] = useState<DragonEvent | null>(null)
  // Com a rodada: a resposta que chega depois de outra lista começar não vale para a batalha nova.
  const [claim, setClaim] = useState<{ round: number; result: Mastery | null } | null>(null)
  // Nula até o servidor responder, para não mostrar o dragão e trocar logo depois; sem resposta, fica o dragão.
  const [creature, setCreature] = useState<Creature | null>(null)
  const seesSensitive = useAuth().user?.seesSensitive ?? false
  useEffect(() => {
    api<BattleSetting[]>('/battles')
      .then((battles) => setCreature(toCreature(battles.find((b) => b.modality === modality)?.creature)))
      .catch(() => setCreature('dragon'))
  }, [modality])
  // Palavras já pontuadas na rodada: o Repetir de uma página com erros vem com as respostas recém-mostradas e
  // não conta na batalha (o servidor corrige e atualiza o contador normalmente).
  const scored = useRef(new Set<string>())

  useEffect(() => {
    scored.current.clear()
    setWords(total)
    setHp(hpFor(total))
    setLives(livesFor(total))
    setEvent(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  useEffect(() => {
    if (!results) return
    if (hp === 0 || lives === 0) return
    const fresh = Object.entries(results).filter(([id]) => !scored.current.has(id))
    if (fresh.length === 0) return
    fresh.forEach(([id]) => scored.current.add(id))
    const misses = fresh.filter(([, r]) => r.wrong).length
    const left = Math.max(0, hp - (fresh.length - misses))
    // Derrotado nesta página, o dragão não se recupera dos erros dela.
    setHp(left === 0 ? 0 : Math.min(max, left + misses))
    setLives(Math.max(0, lives - misses))
    const pick = (wrong: boolean) => fresh.filter(([, r]) => r.wrong === wrong).flatMap(([id]) => cards?.[Number(id)] ?? [])
    setEvent({ kind: misses > 0 ? 'attack' : 'hit', id: (event?.id ?? 0) + 1, right: pick(false), wrong: pick(true) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results])

  // Derrotada a criatura, cada correção seguinte pode ser a que termina de dominar o conteúdo.
  const defeated = hp === 0
  useEffect(() => {
    if (!results || !defeated || !creature) return
    if (claim?.round === round && claim.result?.mastered) return
    // A medalha é da criatura que o aluno viu, não da que foi escolhida para a modalidade.
    post<Mastery>('/battles/victories', { ...content, modality, creature: shownCreature(creature, seesSensitive) })
      .then((result) => setClaim({ round, result }), () => setClaim({ round, result: null }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, defeated, creature])

  const stage = useRef<HTMLDivElement>(null)
  const shown = creature && shownCreature(creature, seesSensitive)
  useScore(stage, shown, { hp, max, event, censored: !seesSensitive })

  if (shown === null) return null
  const maxLives = livesFor(words)
  const { name, of, won, lost } = CREATURES[shown]
  const Art = artOf(shown)
  return (
    <div ref={stage} className={`card stack battle ${seesSensitive ? '' : 'censored'}`}>
      <div className="row">
        <strong>{name}</strong>
        <span className="spacer" />
        <span className="muted">{hp} / {max}</span>
        <SoundToggle />
      </div>
      <div className="hp" role="progressbar" aria-label={`Vida ${of}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
        <div style={{ width: `${max > 0 ? (hp / max) * 100 : 0}%` }} />
      </div>
      <Suspense fallback={<p className="notice">Carregando…</p>}>
        <Art hp={hp} max={max} event={event} censored={!seesSensitive} />
      </Suspense>
      <div className="row">
        <span className="hearts" role="img" aria-label={`${lives} de ${maxLives} corações`}>
          {Array.from({ length: maxLives }, (_, i) => <span key={i} className={i < lives ? '' : 'lost'}>♥</span>)}
        </span>
        {defeated && <span className="ok">{won} {claim?.round === round && claim.result && medalHint(claim.result)}</span>}
        {claim?.round === round && !claim.result && <span className="error">Não foi possível verificar a medalha.</span>}
        {hp > 0 && lives === 0 && <span className="muted">{lost} Use "Refazer erradas" para treinar os erros.</span>}
      </div>
    </div>
  )
}
