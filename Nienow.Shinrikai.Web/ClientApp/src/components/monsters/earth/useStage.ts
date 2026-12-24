import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { STILL } from '../../battle/art'
import { WIDTH } from '../../scenes/cavern/sheet'
import type { DragonEvent } from '../Dragon'
import { castOf } from './load'
import { createPainter, type Painter } from './paint'
import { LOWEST, resolution, spritesOf } from './sprites'
import { createWorld, type Fate, type News, type World } from './world'

/**
 * Leva a cena no relógio do svg e a pinta no canvas. Golpe, ataque e troca de estado entram no histórico do mundo na hora em que
 * chegam. Com movimento reduzido há um quadro por estado, já assentado.
 */
export function useStage(svg: RefObject<SVGSVGElement | null>, canvas: RefObject<HTMLCanvasElement | null>, fate: Fate, event: DragonEvent | null) {
  const { degree, lure, cornered, dead } = fate
  const world = useRef<World>()
  const painter = useRef<Painter>()
  const seen = useRef<number>()
  const strikes = useRef(0)
  /** Maior resolução que esta máquina aguenta: desce um quarto quando os quadros demoram. */
  const limit = useRef(Infinity)
  const fit = useRef<() => void>()
  const open = () => createWorld(castOf().pieces, (mark, at) => {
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
    fit.current = () => {
      const wanted = Math.min(limit.current, resolution(board.clientWidth, board.clientHeight))
      if (wanted === res) return
      res = wanted
      const { pieces } = castOf()
      painter.current = createPainter(board, pieces, spritesOf(castOf(), res))
      painter.current(world.current!)
    }
    fit.current()
    let wait = 0
    const observer = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = window.setTimeout(() => fit.current?.(), 200)
    })
    observer.observe(board)
    return () => {
      clearTimeout(wait)
      observer.disconnect()
    }
  }, [canvas])

  useEffect(() => {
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
        if ((time - since) / 90 > 24 && width > LOWEST * WIDTH) {
          limit.current = width / WIDTH - 0.25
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
  }, [svg, canvas])
}
