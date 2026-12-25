import type { CSSProperties } from 'react'
import { noise, num, pt, useDef, type Pt } from '../../battle/art'
import { on, SEASONS, type Season } from './layout'

/**
 * O ar do vale: a névoa que sobe da mata encharcada e escorre pelas grotas; as pétalas soltas de yamazakura na primavera; a
 * folha avulsa do outono; e, no inverno, a garoa do vento noroeste com o arco-íris largo e baixo do sol do meio-dia.
 */
const secs = (duration: number, delay: number) => ({ animationDuration: `${num(duration)}s`, animationDelay: `${num(delay)}s` })
// Bancos de névoa: [x, y, rx, ry, deriva em px, duração, força por estação].
const BANKS: [number, number, number, number, number, number, number[]][] = [
  [760, 292, 190, 22, 46, 46, [1, 0.8, 0.35, 0.8]], [900, 322, 230, 26, -60, 58, [0.9, 0.55, 0.2, 0.7]], [1110, 296, 190, 22, 50, 64, [0.7, 0.45, 0, 0.6]],
  [820, 404, 170, 24, 40, 50, [0.8, 0.5, 0.15, 0.5]], [330, 216, 220, 26, 60, 70, [0.6, 0.35, 0, 0.6]], [130, 420, 230, 34, -50, 76, [0.45, 0.25, 0, 0.35]],
]
// Sobre o verde escuro, a névoa da cor do ar no poente vira fumaça parda: ela é sempre quase branca, só tingida pela hora.
const INK = ['#EDF3F5', '#EFE4EE', '#F4ECDC', '#E0E7EC']
// Farrapos que se soltam da mata depois da chuva e sobem devagar, deitados no rumo da grota: [x, y, tamanho, duração, giro].
const WISPS: [number, number, number, number, number][] = [[318, 366, 0.9, 26, 9], [604, 306, 0.7, 31, 12], [846, 372, 0.8, 28, 4], [1096, 420, 1, 34, -8], [1004, 262, 0.6, 30, -5], [128, 292, 0.9, 37, 7]]
const wisp = (seed: number) => Array.from({ length: 7 }, (_, k) => {
  const [x, y, rx, ry] = [(noise(seed + k) - 0.5) * 90 + k * 7, (noise(seed + k + 10) - 0.5) * 22, 46 + noise(seed + k + 20) * 50, 9 + noise(seed + k + 30) * 9]
  return <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} />
})
type Drop = { x: number; y: number; dur: number; lag: number; dx: number; size: number; k: number }
const drops = (n: number, seed: number, x0: number, x1: number): Drop[] => Array.from({ length: n }, (_, k) => {
  const v = (i: number) => noise(seed + k * 9 + i)
  return { x: x0 + v(0) * (x1 - x0), y: 60 + v(1) * 260, dur: 15 + v(2) * 11, lag: -v(3) * 26, dx: -120 - v(4) * 160, size: 0.8 + v(5) * 0.6, k }
})
const FALLS: Partial<Record<Season, { list: Drop[]; inks: string[]; d: string }>> = {
  0: { list: drops(14, 3100, 300, 1240), inks: ['#FBE4EA', '#F4C8D6', '#FFF4F4'], d: 'M0 -3.4C2 -2.6 2.6 0.4 0.6 3L0 2.2L-0.6 3C-2.6 0.4 -2 -2.6 0 -3.4Z' },
  2: { list: drops(8, 3300, 420, 1260), inks: ['#C49A3C', '#8E7A34', '#A8622E'], d: 'M0 -5.4C2.4 -3 2.4 1.6 0 5C-2.4 1.6 -2.4 -3 0 -5.4Z' },
}
// Garoa: traços finos numa telha de 720 px de altura, desenhada duas vezes para o laço não ter emenda. Cada camada vai em duas
// metades: inteira, ela passa do tamanho que o Firefox aceita no compositor, e a cena é repintada a cada quadro.
const RAIN = [0, 1].flatMap((part) => {
  const line = Array.from({ length: 110 }, (_, k): Pt => [noise(3600 + k * 2 + part * 500) * 1420, noise(3601 + k * 2 + part * 500) * 720])
  return [0, 1].map((half) => ({
    part,
    d: [-720, 0].map((dy) => line.filter(([x]) => (x < 710) === (half === 0)).map(([x, y]) => `M${pt([x, y + dy])}l${part ? '-3 15' : '-4.4 22'}`).join('')).join(''),
  }))
})
/*
 * Arco-íris: o raio é de 42 graus em volta do ponto oposto ao sol; com o sol de inverno a uns 36 graus de altura, só a
 * calota de cima passa do horizonte, larga e baixa, na frente das duas encostas.
 */
const [BOW_X, BOW_Y, BOW_R] = [770, 1010, 770]
const BOW: [number, string, number][] = [
  [0.945, '#8A6CD8', 0], [0.952, '#8A6CD8', 0.5], [0.96, '#4E8CE0', 0.55], [0.969, '#5CC488', 0.55], [0.978, '#F2E070', 0.6], [0.987, '#F29A4C', 0.55], [0.995, '#E4584C', 0.5], [1, '#E4584C', 0],
]

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {SEASONS.map((_, k) => (
          <radialGradient key={k} id={def.id(`yk-mist-${k}`)}>
            <stop offset="0" stopColor={INK[k]} stopOpacity="0.6" />
            <stop offset="0.5" stopColor={INK[k]} stopOpacity="0.26" />
            <stop offset="1" stopColor={INK[k]} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id={def.id('yk-bow')} gradientUnits="userSpaceOnUse" cx={BOW_X} cy={BOW_Y} r={BOW_R}>
          {BOW.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}
        </radialGradient>
        <linearGradient id={def.id('yk-bow-fade')} gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="1280" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.22" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="0.75" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.5" />
        </linearGradient>
        <mask id={def.id('yk-bow-mask')} maskUnits="userSpaceOnUse" x="0" y="200" width="1280" height="460">
          <rect y="200" width="1280" height="460" fill={def.url('yk-bow-fade')} />
        </mask>
      </defs>
      {([0, 1, 2, 3] as Season[]).filter((k) => k === s || k === prev).map((k) => (
        <g key={k} className="yakushima-air" opacity={on(s, k)}>
          <g fill={def.url(`yk-mist-${k}`)}>
            {BANKS.map(([x, y, rx, ry, dx, dur, o], i) => o[k] > 0 && (
              <g key={i} opacity={o[k]}>
                <ellipse className="yakushima-mist" style={{ '--dx': `${dx}px`, ...secs(dur, -i * 11) } as CSSProperties} cx={x} cy={y} rx={rx} ry={ry} />
              </g>
            ))}
            {k !== 2 && WISPS.map(([x, y, size, dur, turn], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
                <g className="yakushima-wisp" style={secs(dur, -i * 7)}>{wisp(4000 + i * 41)}</g>
              </g>
            ))}
          </g>
          {k === 3 && (
            <g>
              <g mask={def.url('yk-bow-mask')}>
                <circle className="yakushima-bow place-day" cx={BOW_X} cy={BOW_Y} r={BOW_R} fill={def.url('yk-bow')} />
              </g>
              <g fill="none" stroke="#E8EEF4" strokeLinecap="round">
                {RAIN.map(({ part, d }, i) => <path key={i} className="yakushima-rain" style={secs(1.5 + part * 0.6, 0)} d={d} strokeWidth={0.8 - part * 0.25} opacity={0.34 - part * 0.1} />)}
              </g>
            </g>
          )}
          {FALLS[k]?.list.map(({ x, y, dur, lag, dx, size, k: i }) => (
            <g key={i} transform={`translate(${num(x)} ${num(y)}) scale(${num(size)})`}>
              <g className="yakushima-fall" style={{ '--dx': `${num(dx)}px`, ...secs(dur, lag) } as CSSProperties}>
                <path className="yakushima-spin" style={secs(3 + noise(i) * 3, -i)} d={FALLS[k]!.d} fill={FALLS[k]!.inks[i % 3]} />
              </g>
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}
