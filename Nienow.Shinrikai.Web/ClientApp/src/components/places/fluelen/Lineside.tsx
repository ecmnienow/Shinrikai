import { useEffect, useRef } from 'react'
import { num, pt, STILL } from '../../battle/art'
import { scale, SNOW, track, type Season } from './layout'
import { P } from './trainParts'

/*
 * O que fica à beira da linha e muda com os trens: os sinais de bloco do lado da vila, com o farol verde enquanto a
 * via está livre e o vermelho desde que a frente do trem passa até a cauda sair (as luzes seguem o mesmo ciclo dos
 * trens); as balizas amarelas entre os trilhos, que o trem lê ao passar; e os marcos de quilômetro brancos. Tudo em
 * perspectiva pela linha, como o resto da margem.
 */
const SIGNALS = [310, 700]
const BALISES = [285, 295, 675, 685]
const POSTS = [120, 480, 860]
// Placa de velocidade (o número em preto no fundo branco com a borda), placa de apito e a casinha de relés.
const SPEED = 560
const WHISTLE = 360
const HUT = 600
const SIDE = -3.2

// Lâmpadas acesas por intervalo de ocupação: vermelho dentro de [de, até), verde fora; tempos em segundos do ciclo.
function lamp(occupied: [number, number][], cycle: number, red: boolean): Keyframe[] {
  const keys = occupied.flatMap(([a, b]): Keyframe[] => [
    { offset: a / cycle, opacity: red ? 0 : 1 },
    { offset: (a + 0.05) / cycle, opacity: red ? 1 : 0 },
    { offset: b / cycle, opacity: red ? 1 : 0 },
    { offset: (b + 0.05) / cycle, opacity: red ? 0 : 1 },
  ])
  return [{ offset: 0, opacity: red ? 0 : 1 }, ...keys, { offset: 1, opacity: red ? 0 : 1 }]
}

function Signal({ q, s, lit }: { q: number; s: Season; lit: (red: boolean, q: number) => (g: SVGGElement | null) => void }) {
  const k = scale(q)
  const at = (side: number, up: number) => track(q, SIDE + side, up)
  const box = (s0: number, s1: number, u0: number, u1: number) => `M${pt(at(s0, u0))}L${pt(at(s1, u0))}L${pt(at(s1, u1))}L${pt(at(s0, u1))}Z`
  const [g, r] = [at(0, 4.55), at(0, 4.1)]
  return (
    <g>
      {/* A sombra do mastro no chão, curta: para antes do trilho, senão riscaria as rodas do trem que passa. */}
      <path d={`M${pt(at(0.1, 0))}L${pt(at(1.5, 0))}`} stroke="#0C120E" strokeWidth={Math.max(0.6, 2 * k)} opacity={0.3} />
      <path d={`M${pt(at(0.1, 0))}L${pt(at(0.1, 4.9))}`} stroke="#4A4E54" strokeWidth={Math.max(0.5, 1.6 * k)} />
      <path d={`M${pt(at(-0.4, 0.1))}L${pt(at(0.6, 0.1))}`} stroke="#3A3C40" strokeWidth={Math.max(0.6, 2 * k)} />
      {/* Escudo preto com a borda branca, os dois faróis com a pala e a placa do número embaixo. */}
      <path d={box(-0.35, 0.35, 3.8, 4.9)} fill="#F2F2EE" />
      <path d={box(-0.3, 0.3, 3.85, 4.85)} fill="#141416" />
      <path d={`M${pt(at(-0.22, 4.72))}L${pt(at(0.22, 4.72))}M${pt(at(-0.22, 4.27))}L${pt(at(0.22, 4.27))}`} stroke="#2A2A2C" strokeWidth={Math.max(0.4, 1.2 * k)} />
      <circle cx={g[0]} cy={g[1]} r={1.1 * k} fill="#0E2A16" />
      <circle cx={r[0]} cy={r[1]} r={1.1 * k} fill="#2A0E0E" />
      <g ref={lit(false, q)}>
        <circle cx={g[0]} cy={g[1]} r={3.2 * k} fill="#6AF29A" opacity={0.3} />
        <circle cx={g[0]} cy={g[1]} r={1.1 * k} fill="#B8FFD0" />
      </g>
      <g ref={lit(true, q)} opacity={0}>
        <circle cx={r[0]} cy={r[1]} r={3.2 * k} fill="#FF4A3A" opacity={0.3} />
        <circle cx={r[0]} cy={r[1]} r={1.1 * k} fill="#FFC8B8" />
      </g>
      <path d={box(-0.25, 0.25, 3.2, 3.6)} fill="#F2F2EE" />
      <path d={box(-0.25, 0.25, 3.33, 3.47)} fill="#C8202A" />
      {/* Caixa de cabos ao pé do mastro e, no inverno, a neve no alto do escudo. */}
      <path d={box(0.4, 1.0, 0, 0.6)} fill="#7A7E82" />
      {s === 3 && <path d={box(-0.36, 0.36, 4.9, 5.0)} fill={SNOW} />}
    </g>
  )
}

export function Lineside({ s, occupied, cycle }: { s: Season; occupied: (q: number) => [number, number][]; cycle: number }) {
  const lamps = useRef<{ g: SVGGElement; red: boolean; q: number }[]>([])
  useEffect(() => {
    if (STILL) return
    const anims = lamps.current.map(({ g, red, q }) => g.animate(lamp(occupied(q), cycle, red), { duration: cycle * 1000, iterations: Infinity }))
    return () => anims.forEach((a) => a.cancel())
  }, [occupied, cycle])
  lamps.current = []
  const lit = (red: boolean, q: number) => (g: SVGGElement | null) => {
    if (g != null) lamps.current.push({ g, red, q })
  }
  return (
    <g>
      {SIGNALS.map((q) => <Signal key={q} q={q} s={s} lit={lit} />)}
      <Board q={SPEED} up={2.6} w={0.45} h={0.7} fill="#F2F2EE" edge="#1A1A1C" mark="#1A1A1C" s={s} />
      <Board q={WHISTLE} up={1.8} w={0.35} h={0.45} fill="#F2F2EE" edge="#C8202A" mark="#1A1A1C" s={s} />
      <Hut q={HUT} s={s} />
      {POSTS.map((q) => {
        const k = scale(q)
        const [a, b] = [track(q, -2.6, 0), track(q, -2.6, 1.1)]
        return (
          <g key={q}>
            <path d={`M${pt(a)}L${pt(b)}`} stroke="#F2F2EE" strokeWidth={Math.max(0.6, 2.2 * k)} />
            <path d={`M${num(b[0])} ${num(b[1] + 1.2 * k)}h${num(-0.8 * k)}M${num(b[0])} ${num(b[1] + 2.6 * k)}h${num(0.8 * k)}`} stroke="#1A1A1C" strokeWidth={Math.max(0.2, 0.5 * k)} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Placa na beira da linha, num poste fino, com a borda e a marca do meio (o número da velocidade ou o P do apito,
 * simplificados em traços); a neve assenta no alto no inverno.
 */
function Board({ q, up, w, h, fill, edge, mark, s }: { q: number; up: number; w: number; h: number; fill: string; edge: string; mark: string; s: Season }) {
  const k = scale(q)
  const at = (side: number, u: number) => track(q, -2.9 + side, u)
  const box = (s0: number, s1: number, u0: number, u1: number) => `M${pt(at(s0, u0))}L${pt(at(s1, u0))}L${pt(at(s1, u1))}L${pt(at(s0, u1))}Z`
  return (
    <g>
      <path d={`M${pt(at(0, 0))}L${pt(at(0, up))}`} stroke="#7A7E82" strokeWidth={Math.max(0.4, 1 * k)} />
      <path d={box(-w, w, up, up + h)} fill={edge} />
      <path d={box(-w + 0.07, w - 0.07, up + 0.07, up + h - 0.07)} fill={fill} />
      <path d={`M${pt(at(-w * 0.4, up + h * 0.25))}L${pt(at(-w * 0.4, up + h * 0.75))}M${pt(at(w * 0.1, up + h * 0.25))}L${pt(at(w * 0.1, up + h * 0.75))}L${pt(at(w * 0.45, up + h * 0.75))}`} stroke={mark} strokeWidth={Math.max(0.25, 0.7 * k)} fill="none" />
      {s === 3 && <path d={box(-w, w, up + h, up + h + 0.08)} fill={SNOW} />}
    </g>
  )
}

/*
 * Casinha de relés de concreto ao lado da linha, com a porta de chapa, a grade de ventilação, o telhado de uma água e
 * a calha de cabos que sai dela e corre rente aos trilhos.
 */
function Hut({ q, s }: { q: number; s: Season }) {
  const at = (a: number, side: number, u: number) => track(q + a, side, u)
  const quad = (p: [number, number, number][]) => `M${p.map(([a, sd, u]) => pt(at(a, sd, u))).join('L')}Z`
  return (
    <g>
      <path d={quad([[0, -6.8, 0.02], [14, -6.8, 0.02], [14, -4.8, 0.02], [0, -4.8, 0.02]])} fill="#000000" opacity={0.12} />
      <path d={quad([[0, -6.6, 0], [14, -6.6, 0], [14, -6.6, 2.4], [0, -6.6, 2.4]])} fill="#B8B4AC" />
      <path d={quad([[0, -6.6, 0], [0, -5, 0], [0, -5, 2.2], [0, -6.6, 2.4]])} fill="#D0CCC4" />
      <path d={quad([[-0.5, -6.8, 2.45], [14.5, -6.8, 2.45], [14.5, -4.8, 2.2], [-0.5, -4.8, 2.2]])} fill={s === 3 ? SNOW : '#6A6A6E'} />
      <path d={quad([[3, -6.61, 0.1], [7, -6.61, 0.1], [7, -6.61, 2.0], [3, -6.61, 2.0]])} fill="#5A6A7A" />
      <path d={quad([[9, -6.61, 1.5], [12, -6.61, 1.5], [12, -6.61, 2.0], [9, -6.61, 2.0]])} fill="#4A4C50" />
      <path d={quad([[-200, -2.4, 0.02], [200, -2.4, 0.02], [200, -2.0, 0.02], [-200, -2.0, 0.02]])} fill="#A8A49C" />
      <path d={quad([[-200, -2.4, 0.02], [200, -2.4, 0.02], [200, -2.4, 0.12], [-200, -2.4, 0.12]])} fill="#8A867E" />
      {s === 3 && <path d={quad([[-200, -2.4, 0.13], [200, -2.4, 0.13], [200, -2.0, 0.12], [-200, -2.0, 0.12]])} fill={SNOW} />}
    </g>
  )
}

// Balizas entre os trilhos: caixas amarelas baixas, por baixo do trem.
export function Balises() {
  return (
    <g>
      {BALISES.map((q) => {
        const [a, b, c, d] = [track(q - 2, -0.35, 0.05), track(q - 2, 0.35, 0.05), track(q + 2, 0.35, 0.05), track(q + 2, -0.35, 0.05)]
        return <P key={q} d={`M${pt(a)}L${pt(b)}L${pt(c)}L${pt(d)}Z`} fill="#E8C020" stroke="#8A7010" strokeWidth={0.3} />
      })}
    </g>
  )
}
