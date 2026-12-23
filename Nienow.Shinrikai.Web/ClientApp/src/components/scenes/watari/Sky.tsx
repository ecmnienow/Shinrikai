import { noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { COLD, fade, H, tint, W } from './layout'

/*
 * Céu do fim do nono mês, sem lua: um teto baixo de estrato-cúmulos com a claridade fria vazando pelas frestas, dos
 * dois lados dela, e a garoa. A noite aperta a cada degrau e as frestas avermelham sobre o Lago de Sangue; na
 * libertação as nuvens se afastam para os lados, saem as estrelas e a primeira luz nasce atrás dos morros.
 */

// Frestas: centro, raios e força. Compridas e sem miolo aceso, senão a noite sem lua ganha uma lua atrás da nuvem. A de
// trás dela é a mais fraca, para o cabelo ainda se recortar.
const GAPS: [number, number, number, number, number][] = [
  [112, 56, 130, 19, 0.85], [204, 47, 110, 15, 0.85], [70, 97, 120, 14, 0.7], [246, 84, 96, 9, 0.6], [352, 101, 140, 17, 0.45],
  [470, 66, 112, 15, 0.8], [552, 57, 118, 18, 0.9], [626, 36, 96, 17, 0.75], [566, 108, 130, 14, 0.75],
]

// Nuvens: centro, meia largura, meia altura, gomos, semente e o lado para onde se afastam. Mais baixas, mais achatadas.
type Cloud = [x: number, y: number, rx: number, ry: number, lumps: number, seed: number]
const LEFT: Cloud[] = [[70, 8, 150, 22, 7, 11], [236, 22, 118, 24, 7, 23], [40, 66, 92, 17, 6, 37], [236, 74, 92, 15, 6, 41], [130, 86, 70, 8, 5, 59], [28, 116, 110, 9, 6, 67], [214, 112, 90, 7, 5, 73]]
const RIGHT: Cloud[] = [[420, 6, 150, 22, 7, 83], [600, 6, 120, 18, 6, 97], [366, 48, 104, 22, 7, 101], [648, 72, 86, 16, 6, 113], [452, 88, 84, 12, 6, 127], [566, 84, 62, 8, 5, 131], [404, 118, 110, 8, 6, 139], [630, 112, 90, 7, 5, 149]]
const lumpsOf = ([cx, cy, rx, ry, n, seed]: Cloud) => samples(n - 1).map((u, k) => {
  const bulk = Math.sqrt(1 - (u * 2 - 1) ** 2 * 0.8)
  return { x: cx + (u * 2 - 1) * rx * 0.8, y: cy - (bulk - 0.6) * ry * 0.7 + (noise(seed + k) - 0.5) * ry * 0.4, rx: (rx / n) * pick(seed + k + 20, 1.7, 2.6), ry: ry * bulk * pick(seed + k + 40, 0.75, 1.15) }
})

/** Cada gomo é pintado duas vezes, a luz um pouco acima da massa: sobra só a borda acesa, como nuvem contra a claridade. */
function Clouds({ list }: { list: Cloud[] }) {
  const def = useDef()
  return list.map((cloud) => {
    const lumps = lumpsOf(cloud)
    const [cx, cy, rx, ry] = cloud
    return (
      <g key={cloud[5]}>
        {lumps.map(({ x, y, rx, ry }, k) => <ellipse key={k} cx={num(x)} cy={num(y - ry * 0.3)} rx={num(rx)} ry={num(ry)} fill={def.url('sky-lit')} />)}
        {lumps.map(({ x, y, rx, ry }, k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} fill={def.url('sky-mass')} />)}
        <ellipse cx={cx} cy={cy + ry * 0.55} rx={rx * 1.1} ry={ry * 0.55} fill={def.url('sky-mass')} />
      </g>
    )
  })
}

const STARS = Array.from({ length: 230 }, (_, k): Pt => [noise(k + 40) * W, 4 + noise(k + 310) ** 1.3 * 128])
const dots = (from: number, to: number) => STARS.slice(from, to).map((p) => `M${pt(p)}h.01`).join('')

/** Garoa: riscos numa volta que se repete na altura, tombados pelo vento que vem dela. */
const SLANT = 46
const streaks = (n: number, long: number, seed: number) => samples(n).map((_, k) => {
  const len = pick(seed + k, 0.55, 1) * long
  return `M${num(noise(seed + k + 100) * (W + SLANT * 2))} ${num(noise(seed + k + 200) * H)}l${num(-len * SLANT / H)} ${num(len)}`
}).join('')
const RAIN: [string, number, number, number][] = [[streaks(210, 14, 1), 0.45, 0.4, 1.4], [streaks(80, 26, 501), 0.7, 0.34, 0.85]]

/** Em cada degrau: a cor dos riscos escurece sobre o sangue e a garoa para na libertação. */
export function Rain({ step, foul }: { step: number; foul: string }) {
  return (
    <g fill="none" strokeLinecap="round" style={{ ...fade([1, 1, 1, 1, 0.95, 0][step]), stroke: ['#C4D4E2', '#C4D4E2', '#B4BEC8', '#A09CA2', foul, foul][step], transition: 'stroke 2.2s, opacity 2.2s, visibility 2.2s' }}>
      {RAIN.map(([d, width, opacity, dur]) => (
        <g key={width} strokeWidth={width} opacity={opacity}>
          {!STILL && step < 5 && <animateTransform attributeName="transform" type="translate" from="0 0" to={`${-SLANT} ${H}`} dur={`${dur}s`} repeatCount="indefinite" />}
          <path d={d} />
          <path d={d} transform={`translate(${SLANT} ${-H})`} />
        </g>
      ))}
    </g>
  )
}

/** red: o quanto o céu devolve do vermelho do rio (zero na versão censurada, que só fecha o tempo). */
export function Sky({ step, red }: { step: number; red: number }) {
  const def = useDef()
  const freed = step === 5
  const part = (dx: number) => ({ ...fade(freed ? 0.34 : 1, 3), translate: freed ? `${dx}px -6px` : '0px 0px', transition: 'opacity 3s ease, translate 3s ease' })
  return (
    <g>
      <defs>
        <linearGradient id={def.id('sky-base')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={tint(['#0E151E', '#0D141C', '#0C1219', '#0B1017', red ? '#0D0D12' : '#0A0F15', '#0B1730'][step])} />
          <stop offset=".6" style={tint(['#26333F', '#23303B', '#202A34', '#1C242C', red ? '#21191E' : '#192027', '#24446A'][step])} />
          <stop offset="1" style={tint(['#4B5C69', '#475763', '#404D58', '#363F48', red ? '#3A2A2D' : '#2F373E', '#6F97B4'][step])} />
        </linearGradient>
        <radialGradient id={def.id('sky-gap')}>
          <stop offset="0" stopColor="#BCCEDD" stopOpacity={0.62} />
          <stop offset=".5" stopColor={COLD} stopOpacity={0.4} />
          <stop offset="1" stopColor="#7E95A8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('sky-gap-red')}>
          <stop offset="0" stopColor="#C8604E" stopOpacity={0.62} />
          <stop offset=".5" stopColor="#A83A34" stopOpacity={0.42} />
          <stop offset="1" stopColor="#6A1A1E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('sky-lit')}>
          <stop offset="0" style={tint(red > 0.4 ? '#B07A76' : '#9DB2C4')} stopOpacity={0.46} />
          <stop offset=".7" style={tint(red > 0.4 ? '#96605E' : '#7F96AA')} stopOpacity={0.26} />
          <stop offset="1" stopColor="#6C8295" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('sky-mass')}>
          <stop offset="0" style={tint(red > 0.4 ? '#1A161C' : '#18212B')} stopOpacity={0.95} />
          <stop offset=".62" style={tint(red > 0.4 ? '#231C23' : '#1C2732')} stopOpacity={0.8} />
          <stop offset="1" style={tint(red > 0.4 ? '#2C2028' : '#22303C')} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('sky-dawn')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E92B8" stopOpacity={0} />
          <stop offset=".55" stopColor="#8FBCD4" stopOpacity={0.5} />
          <stop offset="1" stopColor="#E3EEE8" stopOpacity={0.95} />
        </linearGradient>
        <radialGradient id={def.id('sky-sunrise')}>
          <stop offset="0" stopColor="#FFF3DA" stopOpacity={0.85} />
          <stop offset=".5" stopColor="#F3DCC0" stopOpacity={0.3} />
          <stop offset="1" stopColor="#D8DCD8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={190} fill={def.url('sky-base')} />
      <g style={fade(freed ? 1 : 0, 3)} stroke="#E6F0FA" strokeLinecap="round" fill="none">
        <path d={dots(0, 150)} strokeWidth={0.7} opacity={0.55} />
        <path d={dots(150, 208)} strokeWidth={1.1} opacity={0.75} />
        <path d={dots(208, 230)} strokeWidth={1.8} opacity={0.95} />
        <g stroke="none">
          <rect y={62} width={W} height={82} fill={def.url('sky-dawn')} />
          <ellipse cx={478} cy={134} rx={230} ry={52} fill={def.url('sky-sunrise')} />
        </g>
      </g>
      <g style={fade([1, 0.95, 0.82, 0.68, 0.5, 0.2][step])}>
        {GAPS.map(([x, y, rx, ry, k]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('sky-gap')} opacity={k} />)}
      </g>
      <g style={fade(red)}>
        {GAPS.map(([x, y, rx, ry, k]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('sky-gap-red')} opacity={k} />)}
      </g>
      <g>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="-9 0;9 0;-9 0" dur="70s" repeatCount="indefinite" />}
        <g style={part(-150)}><Clouds list={LEFT} /></g>
        <g style={part(150)}><Clouds list={RIGHT} /></g>
      </g>
    </g>
  )
}
