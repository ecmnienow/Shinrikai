import type { ReactNode } from 'react'
import { Suspense, useEffect, useRef, useState } from 'react'
import LINES from 'virtual:place-lines'
import { FpsMeter, PageTitle } from '../../components/common'
import { Modal } from '../../components/Dialogs'
import { SEASON_MS, SEASONS, type Season } from '../../components/places/season'
import { PLACES, type Place } from '../../components/places/places'

/** "?" com a história do lugar e a paisagem. */
function AboutButton({ place }: { place: Place }) {
  const [open, setOpen] = useState(false)
  const { name, history, landscape } = PLACES[place]
  return (
    <>
      <button type="button" className="icon help" title="Sobre o lugar" aria-label={`Sobre ${name}`} onClick={() => setOpen(true)}>?</button>
      {open && (
        <Modal title={name} onClose={() => setOpen(false)} wide>
          <div className="lore">
            <h4>A história</h4>
            <p>{history}</p>
            <h4>A paisagem</h4>
            <p>{landscape}</p>
          </div>
        </Modal>
      )}
    </>
  )
}

/*
 * Palco do desenho com o botão de tela cheia no canto: ele aparece quando o mouse se mexe (ou o dedo toca) sobre o
 * desenho e some depois de IDLE_MS parado. Fora da tela cheia mostra o quadrado grande, de cantos para fora, que
 * maximiza; dentro dela, o pequeno, de cantos para dentro, que volta ao normal. Esc e o duplo clique também alternam.
 */
const IDLE_MS = 2500
const ENTER = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'
const EXIT = 'M9 4v5H4M15 4v5h5M20 15h-5v5M9 20v-5H4'

function Stage({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const idle = useRef(0)
  const [full, setFull] = useState(false)
  const [awake, setAwake] = useState(false)
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      clearTimeout(idle.current)
    }
  }, [])
  const wake = () => {
    setAwake(true)
    clearTimeout(idle.current)
    idle.current = window.setTimeout(() => setAwake(false), IDLE_MS)
  }
  const toggle = () => (full ? document.exitFullscreen() : stage.current?.requestFullscreen())
  const label = full ? 'Sair da tela cheia' : 'Tela cheia'
  return (
    <div ref={stage} className={awake ? 'place-art awake' : 'place-art'} onPointerMove={wake} onPointerDown={wake} onPointerLeave={() => setAwake(false)} onDoubleClick={toggle}>
      {children}
      <button type="button" className="place-full" title={label} aria-label={label} onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={full ? EXIT : ENTER} /></svg>
      </button>
    </div>
  )
}

// Cada lugar de dia, na primavera, gerado por `npm run thumbnails` (scripts/thumbnails.mjs).
const THUMBNAILS = import.meta.glob<string>('../../assets/places/*.webp', { eager: true, query: '?url', import: 'default' })

/** Miniatura: só a imagem, para o lugar do palco ser o único desenho montado na página. */
function PlaceThumb({ place, active, onSelect }: { place: Place; active: boolean; onSelect: () => void }) {
  const src = THUMBNAILS[`../../assets/places/${place}.webp`]
  return (
    <div className={`card creature-card ${active ? 'selected' : ''}`}>
      <button type="button" className="stack" aria-pressed={active} onClick={onSelect}>
        <strong>{PLACES[place].name}</strong>
        {src == null ? <span className="censored-art">Sem miniatura: rode npm run thumbnails.</span> : <img src={src} alt="" draggable={false} />}
        <span className="muted creature-lines" title="Linhas de código, sem a base que os lugares compartilham">
          Cenário: {LINES[place].toLocaleString('pt-BR')} linhas
        </span>
      </button>
    </div>
  )
}

/** O lugar escolhido numa estação; passando as estações, cada uma fica SEASON_MS e a troca é a transição do desenho. */
export function PlacesPage() {
  const places = Object.keys(PLACES) as Place[]
  const [selected, setSelected] = useState(places[0])
  const [season, setSeason] = useState<Season>(0)
  const [cycle, setCycle] = useState(true)
  useEffect(() => {
    if (!cycle) return
    const timer = setInterval(() => setSeason((s) => ((s + 1) % 4) as Season), SEASON_MS)
    return () => clearInterval(timer)
  }, [cycle])
  const choose = (s: Season) => {
    setSeason(s)
    setCycle(false)
  }
  // O palco fica no topo: escolhido lá embaixo, o lugar só aparece se a página subir até ele.
  const select = (p: Place) => {
    setSelected(p)
    window.scrollTo(0, 0)
  }
  const { name, local, Art } = PLACES[selected]
  return (
    <main className="stack">
      <PageTitle>Lugares ({places.length})</PageTitle>
      <section className="card stack place-stage">
        <div className="row">
          <strong>{name}</strong>
          <span className="muted">{local}</span>
          <AboutButton place={selected} />
          <span className="spacer" />
          <div className="row seasons" role="group" aria-label="Estação">
            {SEASONS.map((label, k) => <button key={label} type="button" aria-pressed={season === k} onClick={() => choose(k as Season)}>{label}</button>)}
          </div>
          <label className="inline">
            <input type="checkbox" checked={cycle} onChange={(e) => setCycle(e.target.checked)} /> Passar as estações
          </label>
          <FpsMeter />
        </div>
        {/* Em tela cheia vai só o desenho, centrado no preto, e as estações seguem passando. */}
        <Stage>
          <Suspense fallback={<p className="notice">Carregando…</p>}>
            <Art key={selected} season={season} />
          </Suspense>
        </Stage>
      </section>
      <div className="grid2">
        {places.map((p) => <PlaceThumb key={p} place={p} active={p === selected} onSelect={() => select(p)} />)}
      </div>
    </main>
  )
}
