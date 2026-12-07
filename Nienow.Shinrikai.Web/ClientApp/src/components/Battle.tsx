import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { BakeDanuki } from './BakeDanuki'
import { BoneDragon } from './BoneDragon'
import { DemonicDragon } from './DemonicDragon'
import { Dracolich } from './Dracolich'
import { Dragon, type DragonEvent, type StudyCard } from './Dragon'
import { Gashadokuro } from './Gashadokuro'
import { Jorogumo } from './Jorogumo'
import { Kitsune } from './Kitsune'
import { Nue } from './Nue'
import { Oni } from './Oni'
import { Ryu } from './Ryu'
import { TamamoNoMae } from './TamamoNoMae'
import { YukiOnna } from './YukiOnna'

// Criaturas da batalha, com o mesmo contrato de desenho (vida, máximo e último evento).
const CREATURES = {
  dragon: { name: 'Dragão', Art: Dragon, of: 'do dragão', won: 'Você derrotou o dragão!', lost: 'O dragão venceu esta rodada.' },
  dracolich: { name: 'Dracolich', Art: Dracolich, of: 'do dracolich', won: 'Você derrotou o dracolich!', lost: 'O dracolich venceu esta rodada.' },
  boneDragon: { name: 'Dragão de ossos', Art: BoneDragon, of: 'do dragão de ossos', won: 'Você desmontou o dragão de ossos!', lost: 'O dragão de ossos venceu esta rodada.' },
  kitsune: { name: 'Kitsune', Art: Kitsune, of: 'da kitsune', won: 'Você derrotou a kitsune!', lost: 'A kitsune venceu esta rodada.' },
  gashadokuro: { name: 'Gashadokuro', Art: Gashadokuro, of: 'do gashadokuro', won: 'Você derrotou o gashadokuro!', lost: 'O gashadokuro venceu esta rodada.' },
  ryu: { name: 'Ryū', Art: Ryu, of: 'do Ryū', won: 'Você derrotou o Ryū!', lost: 'O Ryū venceu esta rodada.' },
  bakeDanuki: { name: 'Bake-danuki', Art: BakeDanuki, of: 'do bake-danuki', won: 'Você derrotou o bake-danuki!', lost: 'O bake-danuki venceu esta rodada.' },
  oni: { name: 'Oni', Art: Oni, of: 'do oni', won: 'Você derrotou o oni!', lost: 'O oni venceu esta rodada.' },
  yukiOnna: { name: 'Yuki-onna', Art: YukiOnna, of: 'da yuki-onna', won: 'Você derrotou a yuki-onna!', lost: 'A yuki-onna venceu esta rodada.' },
  demonicDragon: { name: 'Dragão demoníaco', Art: DemonicDragon, of: 'do dragão demoníaco', won: 'Você derrotou o dragão demoníaco!', lost: 'O dragão demoníaco venceu esta rodada.' },
  tamamo: { name: 'Tamamo-no-Mae', Art: TamamoNoMae, of: 'da Tamamo-no-Mae', won: 'Você derrotou a Tamamo-no-Mae!', lost: 'A Tamamo-no-Mae venceu esta rodada.' },
  jorogumo: { name: 'Jorōgumo', Art: Jorogumo, of: 'da jorōgumo', won: 'Você derrotou a jorōgumo!', lost: 'A jorōgumo venceu esta rodada.' },
  nue: { name: 'Nue', Art: Nue, of: 'do nue', won: 'Você derrotou o nue!', lost: 'O nue venceu esta rodada.' },
}
type Creature = keyof typeof CREATURES

// Cada palavra é corrigida uma vez e cada erro cura a criatura: com 60% da lista em vida, vencê-la exige uns 80% de
// acertos; os corações (no mínimo três) acabam logo depois de 20% de erros.
const hpFor = (total: number) => Math.ceil(total * 0.6)
const livesFor = (total: number) => Math.max(3, Math.floor(total * 0.2) + 1)

/**
 * Batalha da lista de estudo: cada acerto tira um ponto de vida da criatura (dragão, dracolich, dragão de ossos, kitsune,
 * gashadokuro, Ryū, bake-danuki, oni, yuki-onna, Tamamo-no-Mae, dragão demoníaco, jorōgumo ou nue); cada erro devolve um ponto a ela e custa um
 * coração ao aluno. A correção vem do servidor; a batalha
 * repassa à criatura os itens acertados e errados (cards, de qualquer modalidade), que ela pode mostrar. A batalha
 * vive só no cliente e recomeça a cada rodada (lista nova). Perder não bloqueia o estudo.
 */
export function Battle({ round, total, results, cards }: {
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
  // Por ora as outras criaturas são só alternativas que o professor escolhe para avaliar;
  // o aluno sempre enfrenta o dragão.
  const { isEditor } = useAuth()
  const [creature, setCreature] = useState<Creature>('dragon')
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

  // Atalhos do professor para ver as faixas de dano e as reações da criatura: mexem só na vida dela, sem pontuar nem
  // tirar corações.
  const nudge = (delta: number) => {
    setHp(hp + delta)
    setEvent({ kind: delta < 0 ? 'hit' : 'attack', id: (event?.id ?? 0) + 1 })
  }

  const maxLives = livesFor(words)
  const { name, Art, of, won, lost } = CREATURES[creature]
  return (
    <div className="card stack battle">
      <div className="row">
        <strong>{name}</strong>
        <span className="spacer" />
        <span className="muted">{hp} / {max}</span>
      </div>
      <div className="hp" role="progressbar" aria-label={`Vida ${of}`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
        <div style={{ width: `${max > 0 ? (hp / max) * 100 : 0}%` }} />
      </div>
      <Art hp={hp} max={max} event={event} />
      <div className="row">
        <span className="hearts" role="img" aria-label={`${lives} de ${maxLives} corações`}>
          {Array.from({ length: maxLives }, (_, i) => <span key={i} className={i < lives ? '' : 'lost'}>♥</span>)}
        </span>
        {hp === 0 && <span className="ok">{won}</span>}
        {hp > 0 && lives === 0 && <span className="muted">{lost} Use "Refazer erradas" para treinar os erros.</span>}
      </div>
      {isEditor && (
        <fieldset className="creature-picker">
          {/* A lista fica recolhida, mostrando só a criatura atual; os controles de vida seguem sempre à mão. */}
          <details>
            <summary>Criatura: {name}</summary>
            <div className="row creatures">
              {(Object.keys(CREATURES) as Creature[]).map((c) => (
                <label key={c} className="inline">
                  <input type="radio" name="creature" checked={creature === c} onChange={() => setCreature(c)} /> {CREATURES[c].name}
                </label>
              ))}
            </div>
          </details>
          <div className="row">
            <label className="inline">
              Vida <input type="range" min={0} max={max} value={hp} onChange={(e) => setHp(Number(e.target.value))} />
            </label>
            <button type="button" onClick={() => nudge(-1)} disabled={hp === 0}>Dano</button>
            <button type="button" onClick={() => nudge(1)} disabled={hp === max}>Cura</button>
          </div>
        </fieldset>
      )}
    </div>
  )
}
