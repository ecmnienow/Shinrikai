import { memo, useEffect, useRef, type CSSProperties } from 'react'
import { num, useDef, type Pt } from '../../battle/art'
import { Butterfly, Canary, Ibis, Lapwing, Swallow } from './Birds'
import { BELL, BELL_INKS, lamp } from './built'
import { Couple } from './Couple'
import { at } from './draw'
import { Inks } from './Inks'
import { chimneyTop, g3, HOUSES, LAMPS, px, road, type Season } from './layout'
import { Mate, MateBench } from './mate/Mate'
import { YardLife } from './yard/Yard'

/**
 * O que vive entre a terra e o parreiral. O sino e a fumaça das chaminés seguem de noite; o casal, as aves e as
 * borboletas são do dia.
 */
const secs = (duration: number, delay = 0) => ({ animationDuration: `${num(duration)}s`, animationDelay: `${num(delay)}s` })

function Smoke({ s }: { s: Season }) {
  const { id, url } = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={id('cx-smoke')}>
          <stop offset="0" stopColor="#F4F2EE" stopOpacity="0.8" />
          <stop offset="0.6" stopColor="#E4E4E4" stopOpacity="0.35" />
          <stop offset="1" stopColor="#E4E4E4" stopOpacity="0" />
        </radialGradient>
      </defs>
      {HOUSES.filter((h) => h.chimney != null).flatMap((h, j) => Array.from({ length: 7 }, (_, k) => (
        <g key={`${j}-${k}`} transform={`translate(${at(chimneyTop(h))})`} opacity={s === 3 ? 0.95 : 0.55}>
          <circle className="cx-smoke" style={secs(9.8, -k * 1.4 - j * 0.6)} r={9 + (k % 3) * 2} fill={url('cx-smoke')} />
        </g>
      )))}
    </g>
  )
}

// Do lado de lá do parreiral até a rua, e por ela até a porta da igrejinha.
const WALK: Pt[] = [[7, 23.2], [4, 23], [1.6, 23], [-0.6, 23.6], ...Array.from({ length: 9 }, (_, i) => road(0.46 + i * 0.065)), [-7.9, 44.6]]
function Stroll({ s }: { s: Season }) {
  const walker = useRef<SVGGElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lengths = WALK.map((p, i) => (i === 0 ? 0 : Math.hypot(p[0] - WALK[i - 1][0], p[1] - WALK[i - 1][1])))
    const total = lengths.reduce((a, b) => a + b)
    let gone = 0
    const keys = WALK.map(([x, z], i) => {
      gone += lengths[i]
      const [a, b] = g3(x, z)
      return { offset: (gone / total) * 0.94, transform: `translate(${num(a)}px, ${num(b)}px) scale(${(px(z) * 0.017).toFixed(3)})`, opacity: 1 }
    })
    const walk = walker.current?.animate([...keys, { ...keys[keys.length - 1], offset: 1, opacity: 0 }], { duration: 46000, iterations: Infinity })
    return () => walk?.cancel()
  }, [])
  const [x, y] = g3(...road(0.6))
  return <g ref={walker} transform={`translate(${num(x)} ${num(y)}) scale(${(px(road(0.6)[1]) * 0.017).toFixed(3)})`}><Couple s={s} /></g>
}

const LAPWINGS: [Pt, number, number][] = [[g3(-9.2, 21.5), 1, 1], [g3(-5.2, 25.5), 0.85, -1]]
// Canários à cata de migalha, à esquerda do banco.
const CANARIES: [Pt, number, number][] = [[g3(-8.3, 18.4), 0.84, 1], [g3(-7.5, 20.2), 0.76, -1]]
/** Travessias do céu: altura, escala, duração e atraso de cada ave. */
const IBISES = [[118, 0.72, 34, -4], [142, 0.62, 34, -4.9]]
const SWALLOWS = [[196, 0.9, 19, -2], [150, 0.7, 23, -11], [232, 0.8, 27, -19]]

export const Life = memo(({ s }: { s: Season }) => (
  <g>
    <g transform={`translate(${at(BELL)})`}><g className="cx-bell"><Inks of={BELL_INKS} /></g></g>
    {s > 1 && <Smoke s={s} />}
    <YardLife s={s} />
    <MateBench />
    <g className="place-day">
      {s > 1
        ? IBISES.map(([y, k, dur, lag]) => <g key={y} transform={`translate(-60 ${y})`}><g className="cx-cross" style={secs(dur, lag)}><g transform={`scale(${k})`}><Ibis lag={lag * 0.3} /></g></g></g>)
        : SWALLOWS.map(([y, k, dur, lag]) => <g key={y} transform={`translate(-60 ${y})`}><g className="cx-swoop" style={secs(dur, lag)}><g transform={`scale(${k})`}><Swallow /></g></g></g>)}
      <Stroll s={s} />
      {s < 3 && LAPWINGS.map(([p, k, dir], i) => (
        <g key={i} transform={`translate(${at(p)}) scale(${k * dir} ${k})`}><g className="cx-run" style={secs(17 + i * 4, -i * 6)}><Lapwing lag={-i * 2.3} /></g></g>
      ))}
      {s < 3 && CANARIES.map(([p, k, dir], i) => <g key={i} transform={`translate(${at(p)}) scale(${k * dir} ${k})`}><Canary lag={-1.3 * i} /></g>)}
      <Mate s={s} />
    </g>
    {/* O lampião da frente fica entre o casal e quem olha. */}
    <Inks of={lamp(LAMPS[2])} />
  </g>
))

const FLIGHTS: [Pt, string, string, number][] = [[[142, 596], '#F0962E', '#3A2018', 21], [[338, 676], '#F6E27A', '#7A6A2A', 27]]
/** As borboletas do canteiro, na frente das flores. */
export const Butterflies = () => (
  <g className="place-day">
    {FLIGHTS.map(([p, ink, edge, dur]) => (
      <g key={ink} transform={`translate(${at(p)})`}><g className="cx-flutter" style={{ animationDuration: `${dur}s` } as CSSProperties}><g transform="rotate(18) scale(0.85)"><Butterfly ink={ink} edge={edge} /></g></g></g>
    ))}
  </g>
)
