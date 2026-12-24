import { useEffect, useRef, useState, type RefObject } from 'react'
import type { DragonEvent } from '../monsters/Dragon'
import type { Recording } from '../recordings'
import { audio, connect, filterOf, gainOf, loopOf, preload, sounding, useMuted } from '../sound'
import { stageOf } from './art'
import type { Creature } from './creatures'

/**
 * O que a partitura sabe da batalha. s é a faixa de dano (stageOf); strikes, quantos ataques a criatura deu desde que
 * apareceu, contados até no mudo, como fazem os desenhos que revezam os botes.
 */
export interface Scene {
  hp: number
  max: number
  s: number
  event: DragonEvent | null
  strikes: number
  censored: boolean
}
/** Toca daqui a at segundos; pan (-1 a 1) é de onde, no quadro, vem o elemento animado. */
export type Play = (at: number, pan: number, scene: Scene) => void
/**
 * Um som preso a uma animação: o alvo; quando, em fração da volta (a porcentagem do keyframe; em reverse, contada do
 * fim) ou, por uma função da duração dela, em segundos; como soa; e quantos segundos, no mínimo, separam dois toques (0,08), para os muitos
 * elementos com a mesma animação soarem como um.
 */
export type Cue = [target: string, when: number | ((dur: number) => number), play: Play, gap?: number]
/** Um som preso ao relógio do svg: a duração do ciclo e o instante nele, em segundos. */
export type Beat = [period: number, at: number, play: Play]
/** Camada contínua: uma gravação em laço, que fica por baixo e abaixa sozinha sob o duck. */
export type Bed = { file: Recording; gain: number; rate?: number; muffle?: number; pan?: number; wet?: number }
/**
 * Partitura de uma criatura e do cenário dela (scores/<chave da criatura>.ts, baixada com ela). Cada som se prende ao
 * relógio de quem o faz, sem o desenho saber: css, pelo nome dos keyframes; smil, por um seletor que acha o <animate> ou
 * uma marca data-sound (data-begin e data-period, em segundos); clock, pelo relógio do svg, para o que se move em
 * requestAnimationFrame. react ouve a vida mudar e cada golpe (hit) ou ataque novo; beds diz quais camadas soam
 * agora; loose são os sons soltos, sorteados com a média de segundos entre um e outro.
 */
export interface Score {
  /** Gravações que ela toca, baixadas de antemão: a que não chegou a tempo não soa. */
  files: Recording[]
  css?: Cue[]
  smil?: Cue[]
  clock?: Beat[]
  react?: (scene: Scene, was: Scene, event: DragonEvent | null) => void
  beds?: (scene: Scene) => Bed[]
  loose?: [every: number, play: Play][]
}

const SCORES = import.meta.glob<Score>('./scores/*.ts', { import: 'default' })

// O agendador acorda a cada TICK ms e agenda o que cai até LOOK segundos à frente. O que passou há mais de LATE (a aba
// escondida, um quadro longo) se perde: atrasado é pior que mudo. O que toca uma vez só espera mais (LATE_ONCE): é a revelação
// ou a derrota, que montam muita coisa e travam o próprio quadro.
const TICK = 100
const LOOK = 0.25
const LATE = 0.3
const LATE_ONCE = 1
// Silêncio: além de mudo, o contexto suspenso (sem gesto do usuário) guardaria os sons para soarem todos juntos depois.
const silent = () => document.hidden || !sounding()

/** Uma animação ouvida: now é o tempo dentro dela, em segundos; edge, até onde já foi agendada. */
type Track = { el: Element | null; cues: Cue[]; dur: () => number; turns: number; flips?: boolean; now: () => number; edge: number }

function cssTrack(a: Animation, el: Element, cues: Cue[]): Track {
  const { delay = 0, duration, iterations = 1, direction } = a.effect!.getTiming()
  const now = () => (a.currentTime === null ? NaN : (Number(a.currentTime) - delay) / 1000)
  // O laço que já vinha rodando (steadyLoops o prende ao começo da linha do tempo) segue daqui; o resto, do começo.
  return { el, cues, dur: () => Number(duration) / 1000, turns: iterations, flips: direction?.startsWith('alternate'), now, edge: iterations === Infinity && now() > LATE ? now() : -1 }
}

// Pausado (a isca que congela o corpo), o svg não tem hora: o que viria a seguir nele não vai acontecer.
const timeOf = (svg?: SVGSVGElement | null) => (svg == null || svg.animationsPaused() ? NaN : svg.getCurrentTime())

function smilTrack(el: SVGElement, cues: Cue[]): Track {
  const svg = el.ownerSVGElement!
  const animate = el instanceof SVGAnimationElement ? el : null
  // Sem intervalo em curso (begin="indefinite"), getStartTime lança.
  const start = () => {
    try {
      return animate ? animate.getStartTime() : Number(el.dataset.begin)
    } catch {
      return NaN
    }
  }
  const now = () => timeOf(svg) - start()
  const turns = animate && el.getAttribute('repeatCount') !== 'indefinite' ? Number(el.getAttribute('repeatCount') ?? 1) : Infinity
  return { el, cues, dur: () => animate?.getSimpleDuration() ?? Number(el.dataset.period), turns, now, edge: turns === Infinity && now() > LATE ? now() : -1 }
}

function openBed(c: AudioContext, { file, pan, wet, rate = 1 }: Bed) {
  const out = gainOf(0)
  const cut = filterOf(c, 'lowpass', 20000)
  cut.connect(out)
  connect(out, pan, wet, true)
  const loop = loopOf(c, file, cut)
  loop.rate.value = rate
  return {
    set({ gain, rate = 1, muffle = 20000 }: Bed) {
      out.gain.setTargetAtTime(gain, c.currentTime, 0.7)
      loop.rate.setTargetAtTime(rate, c.currentTime, 0.7)
      cut.frequency.setTargetAtTime(muffle, c.currentTime, 0.7)
    },
    stop() {
      out.gain.setTargetAtTime(0, c.currentTime, 0.4)
      loop.stop(c.currentTime + 2)
    },
  }
}

/** Toca a partitura da criatura desenhada dentro de stage, no mesmo quadro das animações dela. */
export function useScore(stage: RefObject<HTMLElement | null>, creature: Creature | null, state: Omit<Scene, 's' | 'strikes'>) {
  const muted = useMuted()
  const [score, setScore] = useState<Score | null>(null)
  const live = useRef<Scene>({ ...state, s: stageOf(state.hp, state.max), strikes: 0 })

  useEffect(() => {
    let current = true
    setScore(null)
    live.current.strikes = 0
    SCORES[`./scores/${creature}.ts`]?.().then((s) => current && setScore(s))
    return () => {
      current = false
    }
  }, [creature])

  useEffect(() => {
    const was = live.current
    const event = state.event !== was.event ? state.event : null
    live.current = { ...state, s: stageOf(state.hp, state.max), strikes: was.strikes + (event?.kind === 'attack' ? 1 : 0) }
    if (!silent()) score?.react?.(live.current, was, event)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hp, state.max, state.event, state.censored])

  useEffect(() => {
    const root = stage.current
    if (score == null || muted || root == null) return
    score.files.forEach(preload)

    const panOf = (el: Element) => {
      const [box, room] = [el.getBoundingClientRect(), root.getBoundingClientRect()]
      return box.width + box.height > 0 ? ((box.left + box.width / 2 - room.left) / room.width) * 2 - 1 : 0
    }
    const heard = new Map<Cue, number>()
    const advance = (track: Track) => {
      const [now, dur] = [track.now(), track.dur()]
      if (!(dur > 0) || isNaN(now)) return
      // O relógio voltou (svg novo, laço reiniciado): recomeça daqui.
      if (track.edge > now + LOOK * 2) track.edge = now - LATE
      const [from, to] = [Math.max(track.edge, now - (track.turns === Infinity ? LATE : LATE_ONCE)), now + LOOK]
      track.edge = to
      track.cues.forEach((cue) => {
        const [, when, play, gap = 0.08] = cue
        const mark = typeof when === 'number' ? when * dur : when(dur)
        for (let turn = Math.max(0, Math.floor(from / dur) - 1); turn < track.turns && turn * dur <= to; turn++) {
          const t = turn * dur + (track.flips && turn % 2 === 1 ? dur - mark : mark)
          if (t <= from || t > to) continue
          const at = performance.now() / 1000 + t - now
          if (Math.abs(at - (heard.get(cue) ?? -Infinity)) < gap) continue
          const pan = track.el ? panOf(track.el) : 0
          // A paisagem que rola tem duas cópias: a que está fora do quadro cala, sem gastar a vez da que está dentro.
          if (track.turns === Infinity && Math.abs(pan) > 1.1) continue
          heard.set(cue, at)
          play(Math.max(0, t - now), Math.max(-1, Math.min(1, pan)), live.current)
        }
      })
    }

    const named = new Map<string, Cue[]>()
    score.css?.forEach((cue) => named.set(cue[0], [...(named.get(cue[0]) ?? []), cue]))
    const running = new Map<Animation, Track>()
    const listen = (a: Animation) => {
      const cues = a instanceof CSSAnimation && named.get(a.animationName)
      const el = (a.effect as KeyframeEffect | null)?.target
      if (!cues || !el || running.has(a)) return
      const track = cssTrack(a, el, cues)
      running.set(a, track)
      if (!silent()) advance(track)
    }
    const start = (e: AnimationEvent) => named.has(e.animationName) && (e.target as Element).getAnimations().forEach(listen)
    root.addEventListener('animationstart', start)
    root.getAnimations({ subtree: true }).forEach(listen)

    // O SMIL não avisa quando começa: as marcas são relidas quando o desenho muda.
    const marks = new Map<Element, Track>()
    let stale = true
    const observer = new MutationObserver(() => (stale = true))
    if (score.smil) observer.observe(root, { childList: true, subtree: true })
    const read = () => {
      stale = false
      marks.forEach((_, el) => el.isConnected || marks.delete(el))
      const found = new Map<SVGElement, Cue[]>()
      score.smil!.forEach((cue) => root.querySelectorAll<SVGElement>(cue[0]).forEach((el) => found.set(el, [...(found.get(el) ?? []), cue])))
      found.forEach((cues, el) => marks.has(el) || marks.set(el, smilTrack(el, cues)))
    }
    const clock = () => timeOf(root.querySelector('svg'))
    const beats = (score.clock ?? []).map(([period, at, play]): Track => ({ el: null, cues: [['', () => at, play]], dur: () => period, turns: Infinity, now: clock, edge: clock() }))

    // pan e wet só valem ao abrir: a camada que muda de lugar é outra, que entra enquanto a antiga some.
    const keyOf = ({ file, pan, wet }: Bed) => `${file} ${pan} ${wet}`
    const beds = new Map<string, ReturnType<typeof openBed>>()
    let mixed: Scene | null = null
    const mix = (c: AudioContext) => {
      mixed = live.current
      const wanted = score.beds?.(mixed) ?? []
      beds.forEach((bed, key) => {
        if (wanted.some((w) => keyOf(w) === key)) return
        bed.stop()
        beds.delete(key)
      })
      wanted.forEach((w) => {
        const bed = beds.get(keyOf(w)) ?? openBed(c, w)
        beds.set(keyOf(w), bed)
        bed.set(w)
      })
    }

    const id = setInterval(() => {
      if (silent()) return
      if (mixed !== live.current) {
        mix(audio()!)
        // A faixa nova muda a duração (--cycle) da mesma animação. Só aqui: ler getTiming a cada tique recalcula o estilo.
        running.forEach((track, a) => running.set(a, { ...cssTrack(a, track.el!, track.cues), edge: track.edge }))
      }
      running.forEach((track, a) => {
        if (a.currentTime === null || !track.el!.isConnected) running.delete(a)
        else advance(track)
      })
      if (score.smil && stale) read()
      marks.forEach(advance)
      beats.forEach(advance)
      score.loose?.forEach(([every, play]) => Math.random() < TICK / 1000 / every && play(Math.random() * 0.1, 0, live.current))
    }, TICK)
    return () => {
      clearInterval(id)
      observer.disconnect()
      root.removeEventListener('animationstart', start)
      beds.forEach((bed) => bed.stop())
    }
  }, [stage, score, muted])
}
