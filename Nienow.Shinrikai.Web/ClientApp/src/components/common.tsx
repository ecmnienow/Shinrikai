import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LEVELS, type Jlpt } from '../api/types'
import { useAuth } from '../auth/AuthContext'

export function PageTitle({ children, help }: { children: ReactNode; help?: ReactNode }) {
  return (
    <div className="page-title">
      <h1>{children}</h1>
      {help}
    </div>
  )
}

/**
 * Quadros por segundo que a página desenha, contados por requestAnimationFrame a cada meio segundo. Mede o ritmo da
 * thread principal, onde corre o SVG animado; o que o compositor anima sozinho (transform, opacity) pode ir mais liso.
 */
export function FpsMeter() {
  const [fps, setFps] = useState<number | null>(null)
  useEffect(() => {
    let frame = 0
    let frames = 0
    let start = performance.now()
    const tick = (now: number) => {
      frames++
      if (now - start >= 500) {
        setFps(Math.round((frames * 1000) / (now - start)))
        frames = 0
        start = now
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <span className="muted fps" title="Quadros por segundo das animações">{fps ?? '–'} fps</span>
}

/** Radios "Nenhum / N5 … N1" usados nos cadastros ("Nível aconselhado"). */
/** Texto puro com a notação de furigana do original, 漢字「かんじ」, desenhada como <ruby> (exercícios). */
export function RubyText({ text }: { text: string }) {
  return <>{text.split(/([一-龠]+「[ぁ-ゔァ-ヴー々〆〤]+」)/).map((part, i) => {
    const open = part.indexOf('「')
    return i % 2 ? <ruby key={i}>{part.slice(0, open)}<rt>{part.slice(open + 1, -1)}</rt></ruby> : part
  })}</>
}

export function LevelRadios({ value, onChange, name }: { value: Jlpt; onChange: (level: Jlpt) => void; name: string }) {
  return (
    <div className="row" role="radiogroup">
      {(['None', ...LEVELS] as Jlpt[]).map((l) => (
        <label key={l} className="inline">
          <input type="radio" name={name} checked={value === l} onChange={() => onChange(l)} /> {l === 'None' ? 'Nenhum' : l}
        </label>
      ))}
    </div>
  )
}

/** Campo de arquivo com o nome escolhido ou "[Imagem]"/"[Audio]" quando já existe no banco. */
export function FileField({ label, accept, file, existing, existingLabel, onChange }: {
  label: string
  accept: string
  file: File | null
  existing: boolean
  existingLabel: string
  onChange: (f: File | null) => void
}) {
  return (
    <label>
      {label}
      <div className="row">
        <input type="file" accept={accept} onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        <span className="muted">{file ? file.name : existing ? existingLabel : ''}</span>
      </div>
    </label>
  )
}

/** Atalho "✎" para o cadastro, visível só para professores e administradores. */
export function EditLink({ to, label, className = 'icon edit' }: { to: string; label: string; className?: string }) {
  const { isEditor } = useAuth()
  return isEditor ? <Link className={className} to={to} title="Editar" aria-label={label}>✎</Link> : null
}

/** Toca um áudio (PlayAUdio do dicionário). */
export function playAudio(url: string) {
  new Audio(url).play().catch(() => {})
}

/** Embaralha (ShuffleElements do site.js). */
export function shuffle<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
