import type { CSSProperties } from 'react'
import { at, noise, num, pt, samples, slice, useDef, type Pt } from '../../battle/art'
import { KAGARIBI, type Garden } from './layout'

/*
 * Canteiro de bambu à esquerda (take-dai): a kuretake na frente, a kawatake mais fina e apagada atrás, cercadas pela
 * cerca baixa de bambu, e o kagaribi aceso na areia. O luar vem do alto à esquerda: o lado esquerdo dos colmos, o alto
 * das travessas e as folhas de cima ficam claros; a fogueira, à direita, esquenta o lado direito do que está perto dela.
 */

// Colmo: cúbica do pé (y 252) até a ponta, que verga para a esquerda conforme o ruído.
const culmCurve = (x: number, k: number, top = 112, reach = 20): Pt[] => [
  [x, 252],
  [x + 2 - noise(k + 300) * 4, 200],
  [x + 4 - noise(k + 310) * 8, 160],
  [x + 6 - noise(k + 320) * 12, top + noise(k + 330) * reach],
]
const curvePath = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
// Nós: anel escuro com a crista clara logo acima; os entrenós encurtam para o alto.
const NODES = [0.07, 0.15, 0.24, 0.33, 0.42, 0.51, 0.59, 0.67, 0.74, 0.81, 0.87, 0.93]
const nodes = (c: Pt[], w: number) => NODES.map((t) => {
  const [x, y] = at(c, t)
  return `M${num(x - w)} ${num(y)}h${num(w * 2)}`
}).join('')

// Folha de bambu: lança estreita que pende do raminho, mais larga no primeiro terço.
const leaf = ([x, y]: Pt, deg: number, len: number, w: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const tip: Pt = [x + c * len, y + s * len]
  const m: Pt = [x + c * len * 0.35, y + s * len * 0.35]
  return `M${pt([x, y])}Q${num(m[0] - s * w)} ${num(m[1] + c * w)} ${pt(tip)}Q${num(m[0] + s * w)} ${num(m[1] - c * w)} ${pt([x, y])}Z`
}
// Raminhos alternados no terço de cima do colmo, cada um com um leque de folhas caídas para fora; a ponta do colmo
// termina num tufo. Tom: 0 sombra (de baixo e do lado de dentro), 1 meio-tom, 2 aceso pelo luar (de cima, à esquerda).
type Leaf = { d: string; tone: number }
const sprays = (c: Pt[], k: number, len = 12, w = 2): { twigs: string; leaves: Leaf[] } => {
  const points = [0.5, 0.58, 0.66, 0.73, 0.8, 0.86, 0.92, 1]
  const twigs: string[] = []
  const leaves: Leaf[] = []
  points.forEach((t, n) => {
    const base = at(c, t)
    const side = n % 2 ? 1 : -1
    const end: Pt = [base[0] + side * (9 + noise(k * 13 + n) * 7), base[1] - 3 + noise(k * 13 + n + 50) * 4]
    twigs.push(`M${pt(base)}Q${num((base[0] + end[0]) / 2)} ${num(base[1] - 4)} ${pt(end)}`)
    const count = t === 1 ? 6 : 4 + Math.round(noise(k * 13 + n + 90) * 2)
    samples(count - 1).forEach((u, i) => {
      // Do mais erguido ao mais caído, sempre para o lado do raminho.
      const droop = 20 + u * 70 + (noise(k * 31 + n * 7 + i) - 0.5) * 20
      const deg = side > 0 ? droop : 180 - droop
      const tone = droop < 40 && side < 0 ? 2 : droop > 70 || side > 0 && droop > 50 ? 0 : 1
      leaves.push({ d: leaf(end, deg, len * (0.8 + noise(k * 17 + n * 5 + i) * 0.4), w), tone })
    })
  })
  return { twigs: twigs.join(''), leaves }
}

const KURETAKE = [34, 48, 58, 72, 86, 98, 112].map((x, k) => ({ x, k, c: culmCurve(x, k) }))
// Kawatake: colmos mais finos e baixos, atrás e à direita, no azul da distância.
const KAWATAKE = [120, 128, 137, 146, 152].map((x, k) => ({ x, k: k + 40, c: culmCurve(x, k + 40, 146, 14) }))
const growth = (list: typeof KURETAKE, len?: number, w?: number) => list.map(({ c, k }) => sprays(c, k, len, w))
const KURE_SPRAYS = growth(KURETAKE)
const KAWA_SPRAYS = growth(KAWATAKE, 9, 1.4)
const toneOf = (list: { leaves: Leaf[] }[], tone: number) => list.flatMap((g) => g.leaves).filter((l) => l.tone === tone).map((l) => l.d).join('')
// Massa escura atrás das folhas, para a copa ter fundo e não parecer recortada no céu.
const MASSES = KURETAKE.flatMap(({ c, k }) => [0.62, 0.8, 0.95].map((t, n): [number, number, number, number] => {
  const [x, y] = at(c, t)
  return [x + (noise(k * 5 + n + 600) - 0.5) * 8, y + 6, 12 - n * 2, 9 - n * 1.5]
}))
// Bainhas (takenokawa) secas presas aos nós de baixo dos colmos novos.
const SHEATHS = KURETAKE.filter((_, i) => i % 2 === 0).map(({ c }) => {
  const [x, y] = at(c, 0.07)
  return `M${num(x - 1.8)} ${num(y)}L${num(x + 1.6)} ${num(y)}L${num(x + 2.6)} ${num(y - 9)}Q${num(x + 1)} ${num(y - 6)} ${num(x - 1.8)} ${num(y)}Z`
}).join('')

// Cerca baixa de bambu (yotsume-gaki): três travessas, montantes cortados em bisel e as varas finas.
const FENCE_POSTS = [10, 44, 78, 112, 144]
const RAILS = [226, 240, 254]
const LATTICE = [18, 26, 34, 52, 60, 68, 86, 94, 102, 120, 128, 136]
const RAIL_NODES = RAILS.map((y, n) => samples(8).map((u) => `M${num(12 + u * 130 + n * 5)} ${y - 1.1}v2.2`).join('')).join('')
// Corda de fibra de palmeira (shuro-nawa) nos cruzamentos: as voltas em X, o nó e as pontas soltas em algumas.
const CROSSINGS = LATTICE.flatMap((x) => RAILS.map((y): Pt => [x, y]))
const TIES = CROSSINGS.map(([x, y]) => `M${x - 2} ${y - 2}L${x + 2} ${y + 2}M${x + 2} ${y - 2}L${x - 2} ${y + 2}`).join('')
const KNOTS = CROSSINGS.map(([x, y]) => `M${x - 0.8} ${y + 0.4}a0.9 0.8 0 1 0 1.6 0a0.9 0.8 0 1 0 -1.6 0Z`).join('')
const TAILS = CROSSINGS.filter((_, i) => i % 4 === 1).map(([x, y], i) => `M${x + 0.6} ${y + 1}q${num(0.6 + noise(i + 640))} 2 ${num(-0.4 + noise(i + 650))} 4.4M${x - 0.4} ${y + 1}q-0.6 2 0.3 3.6`).join('')
const DIAGONALS = 'M8 226L44 240M44 226L78 240M78 226L112 240M112 226L146 240'

// Kagaribi: três pernas de ferro cruzadas num anel, a cesta de barras que abrem em coroa e a lenha de pinho.
const K = KAGARIBI
const LEGS = `M${K - 13} 304L${K + 5} 252M${K + 13} 304L${K - 5} 252`
const BACK_LEG = `M${K + 1} 300L${K} 252`
const LEG_FEET = `M${K - 15} 304h4M${K + 11} 304h4M${K - 1} 300.4h3`
const BASKET = `M${K - 11} 236H${K + 11}L${K + 7} 252H${K - 7}Z`
// Barras: do anel de baixo até a boca, abrindo para fora, com a ponta virada em voluta.
const BARS = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => {
  const [bx, tx] = [K + u * 7, K + u * 13]
  return `M${num(bx)} 252L${num(tx)} 235q${num(u * 2.6)} -1.8 ${num(u * 1.2)} -3.6`
}).join('')
const HOOPS = `M${K - 9} 241H${K + 9}M${K - 8} 247H${K + 8}`
const RIM = `M${K - 12.5} 235.5H${K + 12.5}`
// Toras de pinho rachado empilhadas de través, as pontas acima da boca, e as brasas no fundo.
const LOGS: [Pt, Pt, number][] = [
  [[K - 10, 236], [K + 3, 226], 2.4], [[K + 10, 237], [K - 4, 225], 2.2], [[K - 6, 238], [K + 9, 229], 2],
  [[K + 2, 238], [K - 11, 230], 1.8], [[K - 2, 237], [K + 1, 223], 1.6],
]
const LOG_ENDS = LOGS.map(([, [x, y], r]) => `M${num(x - r * 0.6)} ${y}a${num(r * 0.6)} ${num(r * 0.5)} 0 1 0 ${num(r * 1.2)} 0a${num(r * 0.6)} ${num(r * 0.5)} 0 1 0 ${num(-r * 1.2)} 0Z`).join('')
// Faíscas paradas no ar quente acima da chama, subindo e derivando para a esquerda com a brisa.
const SPARKS: [number, number, number][] = [
  [K - 3, 204, 0.9], [K + 5, 198, 0.7], [K - 8, 192, 0.6], [K + 1, 186, 0.8], [K - 12, 180, 0.5], [K + 8, 188, 0.5],
  [K - 5, 172, 0.6], [K - 16, 168, 0.4], [K + 3, 176, 0.4], [K - 10, 160, 0.4], [K - 2, 212, 1], [K + 9, 208, 0.6],
]
// Calor que a fogueira joga no lado direito dos colmos e montantes mais próximos (x, força).
const WARM_POSTS: [number, number][] = [[144, 0.75], [112, 0.4]]

/** Kuretake e kawatake, a cerca de bambu e o kagaribi, que o primeiro golpe de vento apaga. */
export function Grove({ g }: { g: Garden }) {
  const def = useDef()
  const { s, lit, wind } = g
  return (
    <g>
      <defs>
        <linearGradient id={def.id('garden-post')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#B6A06C" />
          <stop offset=".35" stopColor="#8E7A4E" />
          <stop offset="1" stopColor="#4E4028" />
        </linearGradient>
        <linearGradient id={def.id('garden-flame-deep')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#C8401E" />
          <stop offset=".5" stopColor="#E8702A" stopOpacity={0.9} />
          <stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('garden-heat')}>
          <stop offset="0" stopColor="#B8A8A0" stopOpacity={0.22} />
          <stop offset="1" stopColor="#B8A8A0" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* Kuretake e, atrás, a kawatake, balançando juntas com o vento. */}
      <g className="garden-bamboo" style={{ '--sway': wind ? '3deg' : '1deg' } as CSSProperties}>
        <g opacity={0.72}>
          {KAWATAKE.map(({ x, c }) => <path key={x} d={curvePath(c)} fill="none" stroke="#3A5048" strokeWidth={2} strokeLinecap="round" />)}
          <path d={KAWATAKE.map(({ c }) => nodes(c, 1.1)).join('')} stroke="#22322C" strokeWidth={0.6} />
          <path d={KAWA_SPRAYS.map((g) => g.twigs).join('')} fill="none" stroke="#2E443A" strokeWidth={0.5} />
          <path d={toneOf(KAWA_SPRAYS, 0) + toneOf(KAWA_SPRAYS, 1)} fill="#2A3E38" />
          <path d={toneOf(KAWA_SPRAYS, 2)} fill="#4A6660" />
        </g>
        {MASSES.map(([x, y, rx, ry], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={rx} ry={ry} fill="#18281C" opacity={0.45} />)}
        <path d={toneOf(KURE_SPRAYS, 0)} fill="#1E3322" />
        {KURETAKE.map(({ x, c }) => (
          <g key={x}>
            <path d={curvePath(c)} fill="none" stroke="#24382A" strokeWidth={3.8} strokeLinecap="round" />
            <path d={curvePath(c)} fill="none" stroke="#3E5A3A" strokeWidth={2.8} strokeLinecap="round" />
            {/* Lado do luar: um fio claro deslocado para a esquerda, que some para o alto entre as folhas. */}
            <path d={curvePath(slice(c, 0.02, 0.78))} fill="none" stroke="#8FB07A" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} transform="translate(-.8 0)" />
            <path d={curvePath(slice(c, 0.02, 0.9))} fill="none" stroke="#1A2A1C" strokeWidth={0.7} opacity={0.6} transform="translate(1 0)" />
          </g>
        ))}
        <path d={KURETAKE.map(({ c }) => nodes(c, 2)).join('')} stroke="#1E2E1E" strokeWidth={1} />
        <path d={KURETAKE.map(({ c }) => nodes(c, 1.6)).join('')} stroke="#A6C28A" strokeWidth={0.45} opacity={0.6} transform="translate(-.3 -.9)" />
        <path d={SHEATHS} fill="#8A7A56" stroke="#5A4A30" strokeWidth={0.3} opacity={0.85} />
        <path d={KURE_SPRAYS.map((g) => g.twigs).join('')} fill="none" stroke="#2E4430" strokeWidth={0.7} strokeLinecap="round" />
        <path d={toneOf(KURE_SPRAYS, 1)} fill="#2F4A30" />
        <path d={toneOf(KURE_SPRAYS, 2)} fill="#55774E" />
        <path d={toneOf(KURE_SPRAYS, 2)} fill="none" stroke="#9AB88A" strokeWidth={0.3} opacity={0.5} />
        {/* Calor da fogueira no lado direito dos colmos mais perto dela. */}
        {lit && KURETAKE.slice(-3).map(({ x, c }) => (
          <path key={x} d={curvePath(slice(c, 0.02, 0.55))} fill="none" stroke="#FFB45A" strokeWidth={0.7} strokeLinecap="round" opacity={num(0.15 + (x - 80) / 80)} transform="translate(1.3 0)" />
        ))}
      </g>

      {/* Cerca: travessas com o alto ao luar e os nós, varas finas, montantes de bisel, diagonais e as amarras de corda. */}
      <path d={LATTICE.map((x) => `M${x} 221V263`).join('')} fill="none" stroke="#7A6844" strokeWidth={1.3} />
      <path d={LATTICE.map((x) => `M${x - 0.4} 221V263`).join('')} fill="none" stroke="#C6B282" strokeWidth={0.35} opacity={0.6} />
      <path d={LATTICE.map((x) => `M${x - 0.6} 221H${x + 0.6}`).join('')} stroke="#3A2E1E" strokeWidth={1} />
      <path d={DIAGONALS} stroke="#5A4A30" strokeWidth={0.9} opacity={0.8} />
      <path d={RAILS.map((y) => `M8 ${y}H146`).join('')} fill="none" stroke="#8C7A50" strokeWidth={2.4} />
      <path d={RAILS.map((y) => `M8 ${y - 0.8}H146`).join('')} fill="none" stroke="#D2C08E" strokeWidth={0.6} opacity={0.75} />
      <path d={RAILS.map((y) => `M8 ${y + 1}H146`).join('')} fill="none" stroke="#4A3C24" strokeWidth={0.5} opacity={0.7} />
      <path d={RAIL_NODES} stroke="#4A3C24" strokeWidth={0.6} />
      {FENCE_POSTS.map((x) => (
        <g key={x}>
          <rect x={x - 2.6} y="218" width="5.2" height="46" fill={def.url('garden-post')} />
          <path d={`M${x - 2.6} 218L${x + 2.6} 215.4V218Z`} fill="#4E4028" />
          <ellipse cx={x} cy="216.7" rx="2.7" ry="1.2" transform={`rotate(-26 ${x} 216.7)`} fill="#D6C496" />
          <ellipse cx={x} cy="216.8" rx="1.7" ry="0.6" transform={`rotate(-26 ${x} 216.8)`} fill="#3A2E1E" />
          <path d={`M${x - 2.6} 232h5.2M${x - 2.6} 249h5.2`} stroke="#4E4028" strokeWidth={0.8} />
          <path d={`M${x - 2.6} 231.2h5.2M${x - 2.6} 248.2h5.2`} stroke="#D6C496" strokeWidth={0.4} opacity={0.6} />
        </g>
      ))}
      <path d={TIES} stroke="#1E1612" strokeWidth={1} />
      <path d={KNOTS} fill="#2A1E16" />
      <path d={TAILS} fill="none" stroke="#2A1E16" strokeWidth={0.5} strokeLinecap="round" />
      <path d={FENCE_POSTS.map((x) => `M${x - 2.6} 238l5.2 2.4M${x - 2.6} 240.4l5.2 -2.4`).join('')} stroke="#1E1612" strokeWidth={0.8} />
      {lit && WARM_POSTS.map(([x, k]) => <path key={x} d={`M${x + 2.2} 216V263`} stroke="#FFB45A" strokeWidth={0.9} opacity={k} />)}
      {lit && <path d="M120 226H146M126 240H146M132 254H146" stroke="#FFB45A" strokeWidth={0.5} opacity={0.45} transform="translate(0 -.9)" />}

      {/* Kagaribi: pernas cruzadas no anel, a cesta, a lenha de pinho e a chama; apagado, brasa, tições e fumaça. */}
      <path d={BACK_LEG} stroke="#1A1614" strokeWidth={1.6} />
      <path d={LEGS} stroke="#2A2422" strokeWidth={2} strokeLinecap="round" />
      <path d={LEGS} stroke="#8A8296" strokeWidth={0.5} opacity={0.5} transform="translate(-.8 0)" />
      <path d={LEG_FEET} stroke="#2A2422" strokeWidth={1.4} strokeLinecap="round" />
      <rect x={K - 4.2} y="264.4" width="8.4" height="3.2" rx="1" fill="#3A3230" stroke="#1A1614" strokeWidth={0.5} />
      <path d={`M${K - 1.6} 252V265`} stroke="#2A2422" strokeWidth={1.6} />
      {lit && <path d={`M${K + 5} 252L${K - 6} 284M${K - 5} 252L${K + 1} 270`} stroke="#FF9A3A" strokeWidth={0.6} opacity={0.6} />}
      <path d={BASKET} fill="#1C1816" />
      {lit && <path d={`M${K - 10} 237H${K + 10}L${K + 7} 250H${K - 7}Z`} fill="#C8401E" opacity={0.55} />}
      {lit && <path d={`M${K - 8} 240H${K + 8}L${K + 6} 248H${K - 6}Z`} fill="#FFB24A" opacity={0.6} />}
      <path d={BARS} fill="none" stroke="#2A2422" strokeWidth={1.2} strokeLinecap="round" />
      <path d={HOOPS} stroke="#3A322E" strokeWidth={1.1} />
      <path d={RIM} stroke="#2A2422" strokeWidth={1.6} strokeLinecap="round" />
      <path d={`${HOOPS}${RIM}`} stroke={lit ? '#FFB45A' : '#8A8296'} strokeWidth={0.4} opacity={lit ? 0.7 : 0.35} transform="translate(0 -.7)" />
      <path d={`M${K - 7} 252H${K + 7}`} stroke="#3A322E" strokeWidth={1.4} />
      {lit ? (
        <g filter={def.url('garden-soft-glow')}>
          <circle cx={K} cy="226" r="34" fill={def.url('garden-glow')} className="garden-glow" />
          <ellipse cx={K - 3} cy="186" rx="10" ry="26" fill={def.url('garden-heat')} />
          {LOGS.map(([a, b, r], k) => <path key={k} d={`M${pt(a)}L${pt(b)}`} stroke="#3A2618" strokeWidth={r} strokeLinecap="round" />)}
          {LOGS.map(([a, b], k) => <path key={k} d={`M${pt(a)}L${pt(b)}`} stroke="#FF8A2A" strokeWidth={0.5} opacity={0.8} transform="translate(0 -.8)" />)}
          <path d={LOG_ENDS} fill="#FFC45A" />
          <path className="tamamo-flicker" d={`M${K - 12} 236C${K - 13} 224 ${K - 6} 218 ${K - 6} 204C${K} 214 ${K + 2} 210 ${K + 4} 200C${K + 8} 212 ${K + 13} 222 ${K + 12} 236Z`} fill={def.url('garden-flame-deep')} opacity={0.75} />
          <path className="tamamo-flicker" d={`M${K - 9} 238C${K - 10} 226 ${K - 3} 222 ${K - 2} 208C${K + 4} 218 ${K + 10} 224 ${K + 9} 238Z`} fill="#F2A93B" />
          <path className="tamamo-flicker" d={`M${K - 5} 238C${K - 5} 230 ${K} 226 ${K + 1} 218C${K + 4} 226 ${K + 6} 230 ${K + 5} 238Z`} fill="#FFE29A" />
          <path d={`M${K - 2.4} 237C${K - 2.6} 233 ${K} 230 ${K + 0.6} 226C${K + 2} 230 ${K + 3} 233 ${K + 2.6} 237Z`} fill="#FFFBEA" />
          <g className="garden-glow">
            {SPARKS.map(([x, y, r], k) => <circle key={k} cx={x} cy={y} r={r} fill={k % 3 ? '#FFC45A' : '#FFF1B0'} />)}
          </g>
        </g>
      ) : (
        <g>
          {LOGS.slice(0, 3).map(([a, b, r], k) => <path key={k} d={`M${pt(a)}L${num(b[0] * 0.6 + a[0] * 0.4)} ${num(b[1] * 0.6 + a[1] * 0.4 + 4)}`} stroke="#1A1210" strokeWidth={r} strokeLinecap="round" />)}
          <path d={`M${K - 8} 237Q${K} 232 ${K + 8} 237`} fill="none" stroke="#C2481E" strokeWidth={2} opacity={s < 3 ? 0.8 : 0.3} />
          {s < 3 && <path d={`M${K - 5} 236.4h2M${K + 1} 235.4h1.6M${K + 5} 236.6h1.4`} stroke="#FF8A3A" strokeWidth={1} strokeLinecap="round" opacity={s < 2 ? 0.9 : 0.5} />}
          <path d={`M${K - 9} 236.6Q${K} 233.6 ${K + 9} 236.6`} fill="none" stroke="#8C8890" strokeWidth={0.6} opacity={0.6} transform="translate(0 -1.4)" />
          {[0, 1, 2].map((k) => <circle key={k} className="garden-smoke" cx={K} cy="228" r="10" fill={def.url('garden-smoke')} style={{ animationDelay: `${-k * 1.4}s` }} />)}
        </g>
      )}
    </g>
  )
}

