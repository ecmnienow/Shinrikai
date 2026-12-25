import { useLayoutEffect, useRef, type RefObject } from 'react'
import { STILL } from '../../battle/art'
import type { DragonEvent } from '../Dragon'

/** O que a batalha diz da criatura: o degrau de dano, se ainda é isca, se está quase morta e se caiu. */
export interface Fate { degree: number; lure: boolean; cornered: boolean; dead: boolean }
export interface News { at: number; fate: Fate; event?: DragonEvent['kind']; strike: number }
/** A simulação: tell lhe conta o que mudou, run a leva até um instante. */
interface World { tell(news: News): void; run(t: number): void }
/** Pinta o mundo; dispose devolve o que tomou da placa de vídeo. */
export type Painter<W> = ((world: W) => void) & { dispose?: () => void }
/**
 * Uma criatura pintada em canvas: o tamanho da cena; a resolução das folhas para um tamanho na tela, a das que estão assadas e como
 * assar outras; o mundo; e o pintor, que usa as que houver.
 */
export interface Stage<W extends World> {
  width: number
  lowest: number
  resolution(width: number, height: number): number
  baked(): number
  bake(res: number): Promise<void>
  open(announce: (mark: string, at: number) => void): W
  painter(board: HTMLCanvasElement): Painter<W>
}

/**
 * Leva a cena no relógio do svg e a pinta no canvas. Golpe, ataque e troca de estado entram no histórico do mundo na hora em que
 * chegam. Com movimento reduzido há um quadro por estado, já assentado.
 */
export function useStage<W extends World>(svg: RefObject<SVGSVGElement | null>, canvas: RefObject<HTMLCanvasElement | null>, stage: Stage<W>, fate: Fate, event: DragonEvent | null) {
  const { degree, lure, cornered, dead } = fate
  const world = useRef<W>()
  const painter = useRef<Painter<W>>()
  const seen = useRef<number>()
  const strikes = useRef(0)
  /** Maior resolução que esta máquina aguenta: desce um quarto quando os quadros demoram. */
  const limit = useRef(Infinity)
  const fit = useRef<() => void>()
  const open = () => stage.open((mark, at) => {
    const el = svg.current?.querySelector<SVGElement>(`[data-mark=${mark}]`)
    if (el) el.dataset.begin = at.toFixed(3)
  })

  useLayoutEffect(() => {
    const now = svg.current!.getCurrentTime()
    const news: News = { at: now, fate: { degree, lure, cornered, dead }, strike: strikes.current }
    if (event && event.id !== seen.current) {
      news.event = event.kind
      if (event.kind === 'attack') strikes.current++
    }
    seen.current = event?.id
    if (STILL || world.current == null) world.current = open()
    else world.current.run(now)
    world.current.tell(news)
    if (STILL) painter.current?.(world.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [degree, lure, cornered, dead, event])

  useLayoutEffect(() => {
    const board = canvas.current!
    let res = 0
    const show = () => {
      painter.current?.dispose?.()
      painter.current = stage.painter(board)
      painter.current(world.current!)
    }
    fit.current = () => {
      const wanted = Math.min(limit.current, stage.resolution(board.clientWidth, board.clientHeight))
      if (wanted === res) return
      res = wanted
      if (painter.current == null || stage.baked() === wanted) show()
      // Enquanto as folhas novas assam, segue o pintor que já está na tela.
      if (stage.baked() !== wanted) void stage.bake(wanted).then(() => res === wanted && show())
    }
    fit.current()
    // A placa de vídeo pode tomar o contexto de volta; quando o devolve, tudo o que estava nela se perdeu.
    const keep = (e: Event) => e.preventDefault()
    board.addEventListener('webglcontextlost', keep)
    board.addEventListener('webglcontextrestored', show)
    let wait = 0
    const observer = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = window.setTimeout(() => fit.current?.(), 200)
    })
    observer.observe(board)
    return () => {
      res = -1
      clearTimeout(wait)
      observer.disconnect()
      board.removeEventListener('webglcontextlost', keep)
      board.removeEventListener('webglcontextrestored', show)
      painter.current?.dispose?.()
      painter.current = undefined
    }
  }, [canvas, stage])

  // De layout, para o laço parar antes de o React soltar o svg e o canvas.
  useLayoutEffect(() => {
    if (STILL) return
    let last = NaN
    let frame = 0
    let since = 0
    let before = 0
    let painted = 0
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      // Um vão maior é a montagem ou a aba escondida: a conta recomeça.
      if (time - before > 100) painted = 0
      before = time
      if (painted === 0) since = time
      if (++painted > 90) {
        const { width } = canvas.current!
        if ((time - since) / 90 > 24 && width > stage.lowest * stage.width) {
          limit.current = width / stage.width - 0.25
          fit.current?.()
        }
        painted = 0
      }
      const now = svg.current!.getCurrentTime()
      if (now === last) return
      last = now
      world.current!.run(now)
      painter.current!(world.current!)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [svg, canvas, stage])
}
