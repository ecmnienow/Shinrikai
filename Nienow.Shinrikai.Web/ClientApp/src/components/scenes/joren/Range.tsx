import { blob, noise, num, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { line, pick, poly, RANGE, SUN, W, type Joren } from './layout'

/*
 * A serra de Amagi, vulcão velho e redondo, em três planos que clareiam com a distância: cada morro tem o contorno, os
 * espigões que descem do alto com a face da lua acesa e a outra na sombra, e a neblina no vale entre ele e o seguinte.
 * A encosta da frente é de sugi plantado, em fileiras de copas pontudas, com talhões de mata solta e um ou outro bordo já
 * vermelho. No colo da crista (SUN) nasce o sol da derrota.
 */
type Hill = [x: number, y: number, left: number, right: number, seed: number]
const slopeOf = ([x, y, l, r, seed]: Hill, foot: number, side: -1 | 1) => samples(18).map((t, k): Pt => {
  const rough = k === 0 || k === 18 ? 0 : (noise(seed + k * 3 + side) - 0.5) * (foot - y) * 0.05
  // Convexo no alto e côncavo no pé, com um ombro de largura própria em cada lado.
  const fall = 0.42 * t + 0.58 * t * t * (3 - 2 * t) + Math.sin(t * 7 + seed + side) * 0.035 * Math.sin(Math.PI * t)
  return [x + side * t * (side < 0 ? l : r), y + (foot - y) * fall + rough]
})
/** Morro: contorno e espigões, cada um com uma cunha de luz à direita e outra de sombra à esquerda. */
const hill = (h: Hill, foot: number) => {
  const [x, y, , , seed] = h
  const [left, right] = [slopeOf(h, foot, -1), slopeOf(h, foot, 1)]
  const spurs = [...left.slice(1, 16).filter((_, k) => k % 2 === 0), left[0], ...right.slice(1, 16).filter((_, k) => k % 2 === 0)].map((from, k) => {
    const deep = (foot - from[1]) * pick(seed + k + 60, 0.6, 1)
    const spine = samples(7).map((t, i): Pt => [from[0] + (from[0] - x) * 0.42 * t + (i === 0 ? 0 : (noise(seed + k * 9 + i + 80) - 0.5) * deep * 0.1), from[1] + deep * t + (i === 0 ? 0.6 : 0)])
    const open = (s: number, w: number) => poly([...spine, ...spine.slice(1).reverse().map(([a, b], i): Pt => [a + s * w * Math.sin(Math.PI * (0.94 - i * 0.12)) ** 0.8 * pick(seed + k * 9 + i + 140, 0.65, 1.2), b + 1])])
    return { lit: open(1, (foot - y) * pick(seed + k + 100, 0.1, 0.2)), dark: open(-1, (foot - y) * pick(seed + k + 120, 0.12, 0.22)) }
  })
  return { body: poly([...left.slice().reverse(), ...right.slice(1)]), lit: spurs.map((s) => s.lit).join(''), dark: spurs.map((s) => s.dark).join(''), crest: line([left[3], left[2], left[1], ...right.slice(0, 13)]) }
}
const plane = (foot: number, hills: Hill[]) => hills.map((h) => hill(h, foot))
const FAR = plane(214, [[236, 124, 150, 150, 31], [668, 118, 160, 110, 47], [318, 118, 130, 130, 53], [392, 107, 150, 128, 61], [574, 114, 128, 150, 83]])
const MIDDLE = plane(238, [[286, 150, 150, 170, 211], [640, 148, 150, 120, 257], [540, 164, 120, 130, 233], [410, 168, 130, 130, 281]])

// Encosta da frente: altura da crista em x.
const crest = (x: number) => 192 + 9 * Math.sin(x / 71 + 1.2) + 4 * Math.sin(x / 23) - 12 * Math.exp(-(((x - 640) / 70) ** 2)) - 7 * Math.exp(-(((x - 262) / 46) ** 2))

/** Sugi visto de longe: três saias de galho e a metade da lua acesa. */
const sugi = (x: number, y: number, h: number, seed: number) => {
  const w = h * pick(seed, 0.2, 0.3)
  const edge = (s: number): Pt[] => [[0.5, 0.6], [0.3, 0.58], [0.8, 0.3], [0.54, 0.28], [1, 0]].map(([a, b], k) => [x + s * w * a * pick(seed + k + s, 0.85, 1.15), y - h * b])
  return { body: poly([[x, y - h], ...edge(1), ...edge(-1).reverse()]), lit: poly([[x, y - h], ...edge(1), [x + w * 0.24, y], [x + w * 0.14, y - h * 0.3]]) }
}
/** Copa redonda da mata solta: três moitas irregulares, com a luz na parte de cima de cada uma. */
const round = (x: number, y: number, r: number, seed: number) => {
  const puffs = [[-0.6, -0.3, 0.7], [0.5, -0.4, 0.75], [0, -0.85, 0.8]].map(([a, b, k], i): [Pt, number, number] => [[x + a * r, y + b * r], r * k * pick(seed + i, 0.8, 1.2), seed + i * 13])
  return {
    body: puffs.map(([c, k, n]) => blob(c, k, k * 0.86, n, 0.5)).join(''),
    lit: puffs.map(([[a, b], k, n]) => blob([a + k * 0.26, b - k * 0.3], k * 0.58, k * 0.42, n + 5, 0.7)).join(''),
  }
}
const ROWS = 9
const rowAt = (x: number, row: number) => crest(x) + 6 + (262 - crest(x)) * (row / ROWS)
type Tree = { body: string; lit: string; kind: 'sugi' | 'round' | 'maple' }
const FOREST = Array.from({ length: ROWS }, (_, row): Tree[] => {
  const size = 9 + row * 1.6
  return Array.from({ length: Math.round(W / (size * 0.31)) }, (_, k) => {
    const s = 3000 + row * 400 + k
    const x = (k + noise(s) * 0.9) * size * 0.31
    const y = rowAt(x, row) + noise(s + 0.5) * 6
    // Talhões: o ruído de baixa frequência decide onde acaba o plantado e começa a mata solta.
    const wild = Math.sin(x / 31 + row * 0.7) + Math.sin(x / 13 - row * 0.4) * 0.6 > 0.8
    const kind = !wild ? 'sugi' : noise(s + 0.7) < 0.12 ? 'maple' : 'round'
    return { kind, ...(wild ? round(x, y, size * (noise(s + 0.7) < 0.12 ? 0.24 : pick(s + 0.9, 0.3, 0.48)), s) : sugi(x, y, size * pick(s + 0.9, 0.7, 1.35), s)) }
  })
})
// Chão de cada fileira, que cobre o pé da de trás.
const GROUND = Array.from({ length: ROWS }, (_, row) => `M0 330${samples(68).map((u) => `L${num(u * W)} ${num(rowAt(u * W, row) - (row ? 1 : 6))}`).join('')}V330Z`)

// Neblina deitada nos vales: centro, raios e força; as três últimas derivam.
const FOG: [number, number, number, number, number][] = [[300, 178, 190, 17, 0.6], [560, 184, 170, 16, 0.55], [470, 176, 110, 12, 0.5], [420, 222, 230, 17, 0.42], [640, 236, 170, 16, 0.4]]
const DRIFT: [number, number, number, number, number, number, number][] = [[330, 190, 150, 9, 0.6, 44, 37], [560, 196, 130, 8, 0.5, -38, 43], [400, 240, 190, 11, 0.45, 52, 53]]

type Palette = { far: string; mid: string; near: string[]; lit: string; shine: number; tree: string; maple: [string, string]; id: 'night' | 'day' }
const NIGHT: Palette = { far: RANGE.far, mid: RANGE.mid, near: ['#454C70', '#3F4767', '#39425F', '#343D56', '#2F384E', '#2A3346', '#262E3F', '#212938'], lit: RANGE.lit, shine: 0.34, tree: '#8FA0BE', maple: ['#46324E', '#744C5E'], id: 'night' }
const DAY: Palette = { far: '#A98CA6', mid: '#806E92', near: ['#6E6484', '#645C7A', '#5A5570', '#514E66', '#48485C', '#404252', '#383C49', '#313640'], lit: '#FFD7A6', shine: 0.36, tree: '#E9B48E', maple: ['#7A4C58', '#BE7762'], id: 'day' }

const pickKind = (row: Tree[], kind: Tree['kind'], part: 'body' | 'lit') => row.filter((t) => t.kind === kind).map((t) => t[part]).join('')

function Mountains({ look: { far, mid, near, lit, shine, tree, maple, id } }: { look: Palette }) {
  const fog = `url(#joren-range-fog-${id})`
  return (
    <Still name={`joren-range-${id}`} box={[0, 90, W, 178]}>
      {([[FAR, far, 0.6], [MIDDLE, mid, 1]] as const).map(([hills, fill, k], i) => (
        <g key={fill}>
          {hills.map((h, j) => (
            <g key={j}>
              <path d={h.body} fill={fill} />
              <path d={h.dark} fill={near[7]} opacity={0.17 * k} />
              <path d={h.lit} fill={`url(#joren-range-lit-${id})`} opacity={shine * k} />
              <path d={h.crest} fill="none" stroke={lit} strokeWidth={0.6} strokeLinejoin="round" opacity={0.6 * k} />
            </g>
          ))}
          {FOG.slice(i * 3, i * 3 + 3).map(([x, y, rx, ry, o]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={fog} opacity={o} />)}
        </g>
      ))}
      {FOREST.map((row, k) => (
        <g key={k}>
          <path d={GROUND[k]} fill={near[Math.min(k, 7)]} />
          {(['sugi', 'round', 'maple'] as const).map((kind) => (
            <g key={kind}>
              <path d={pickKind(row, kind, 'body')} fill={kind === 'maple' ? maple[0] : near[Math.min(kind === 'round' ? k + 2 : k + 1, 7)]} />
              <path d={pickKind(row, kind, 'lit')} fill={kind === 'maple' ? maple[1] : tree} opacity={kind === 'maple' ? 0.75 : 0.24} />
            </g>
          ))}
          {k % 3 === 1 && <ellipse cx={240 + k * 70} cy={crest(240 + k * 70) + k * 8 + 6} rx={190} ry={9} fill={fog} opacity={0.34} />}
        </g>
      ))}
      <rect y={206} width={W} height={62} fill={`url(#joren-range-floor-${id})`} />
    </Still>
  )
}

const tones = (id: string, lit: string, fog: string) => (
  <>
    <linearGradient id={`joren-range-lit-${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="106" x2="0" y2="226">
      <stop offset="0" stopColor={lit} />
      <stop offset="1" stopColor={lit} stopOpacity={0} />
    </linearGradient>
    <radialGradient id={`joren-range-fog-${id}`}>
      <stop offset="0" stopColor={fog} stopOpacity={0.9} />
      <stop offset=".5" stopColor={fog} stopOpacity={0.42} />
      <stop offset="1" stopColor={fog} stopOpacity={0} />
    </radialGradient>
    <linearGradient id={`joren-range-floor-${id}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={fog} stopOpacity={0} />
      <stop offset=".8" stopColor={fog} stopOpacity={0.4} />
      <stop offset="1" stopColor={fog} stopOpacity={0.5} />
    </linearGradient>
  </>
)
export const RANGE_DEFS = (
  <>
    {tones('night', RANGE.lit, '#A9ABCB')}
    {tones('day', '#FFD7A6', '#F6CFB2')}
    <radialGradient id="joren-range-sun" gradientUnits="userSpaceOnUse" cx={SUN[0]} cy={SUN[1]} r="130">
      <stop offset="0" stopColor="#FFF0C0" stopOpacity={0.75} />
      <stop offset=".4" stopColor="#FFC98A" stopOpacity={0.26} />
      <stop offset="1" stopColor="#FFC98A" stopOpacity={0} />
    </radialGradient>
  </>
)

export function Range({ dawn }: Joren) {
  return (
    <g>
      <Mountains look={NIGHT} />
      {/* A luz do sol transborda pela crista. */}
      {dawn && (
        <g className="joren-dawn">
          <Mountains look={DAY} />
          <circle cx={SUN[0]} cy={SUN[1]} r={130} fill="url(#joren-range-sun)" />
        </g>
      )}
      {DRIFT.map(([x, y, rx, ry, o, far, dur]) => (
        <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={`url(#joren-range-fog-${dawn ? 'day' : 'night'})`} opacity={o}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={`${-far} 0;${far} 0;${-far} 0`} dur={`${dur}s`} repeatCount="indefinite" />}
        </ellipse>
      ))}
    </g>
  )
}
