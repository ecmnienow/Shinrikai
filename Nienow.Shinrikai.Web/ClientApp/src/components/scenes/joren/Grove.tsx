import type { ReactNode } from 'react'
import { add, angleOf, at, blob, frame, noise, num, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { BARK, CEDAR, join, line, MOSS, pick, poly, RANGE, soft, strip, W, type Joren } from './layout'
import { light } from './near'

/*
 * Os cedros (sugi) da clareira: dois na frente, com a casca em tiras, os contrafortes e a shimenawa, e três na névoa. No
 * alto da copa pendem os homens que ela enredou: na isca, vultos que passam por ninhos.
 *
 * O bosque fica à direita da lua, que lhe acende o lado esquerdo. Ele é desenhado no espelho (u = distância da borda direita
 * do quadro), para o strip, que acende a direita, servir também aqui.
 */
const MIRROR = `translate(${W} 0) scale(-1 1)`

// tip: onde o tronco acaba em ponta (os do fundo cabem inteiros no quadro).
type Bole = { u: number; w: number; foot: number; seed: number; tip?: number }
const MAIN: Bole = { u: 33, w: 27, foot: 301, seed: 3 }
const SECOND: Bole = { u: 90, w: 16, foot: 293, seed: 31 }
const BACK: (Bole & { far: number; tip: number })[] = [{ u: 122, w: 7, foot: 274, seed: 51, far: 1, tip: 26 }, { u: 63, w: 9, foot: 279, seed: 63, far: 0.4, tip: 10 }, { u: 6, w: 10, foot: 281, seed: 77, far: 0, tip: 0 }]

// Meia largura do tronco na altura y: reto até quase o chão, onde abre nos contrafortes.
const half = ({ w, foot, tip = -200 }: Bole, y: number) => (w * (0.36 + 0.13 * (y / foot)) + w * 0.62 * Math.exp((y - foot) / 10)) * Math.min(1, Math.max(0, (y - tip) / 90))
// Ponto da casca: v de -1 (sombra) a 1 (luz).
const skin = (b: Bole, v: number, y: number): Pt => [b.u + v * half(b, y) + Math.sin(y / 47 + b.seed) * b.w * 0.05, y]
const HEIGHTS = [-6, 14, 40, 90, 140, 190, 230, 256, 270, 280, 288, 295, 301]
const bole = (b: Bole) => {
  const ys = [b.tip ?? -8, ...HEIGHTS.map((y) => (y * b.foot) / 301).filter((y) => y > (b.tip ?? -8))]
  const foot = samples(8).slice(1, -1).map((t, k) => add(skin(b, 1 - 2 * t, b.foot), [0, (k % 2 ? 1.6 : -0.6) + noise(b.seed + k)]))
  return poly([...ys.map((y) => skin(b, 1, y)), ...foot, ...ys.map((y) => skin(b, -1, y)).reverse()])
}

/** Casca fibrosa: tiras compridas que afinam nas pontas, mais claras quanto mais viradas para a lua. */
const bark = (b: Bole, columns: number) => {
  const slivers = samples(columns).slice(1).flatMap((t, k) => {
    const v = 0.97 - t * 1.9 + 0.95 / columns
    return Array.from({ length: 6 }, (_, n) => {
      const seed = b.seed * 40 + k * 7 + n
      const y0 = -10 + (n + noise(seed) * 0.7) * (b.foot / 5.6)
      const y1 = Math.min(b.foot - 1, y0 + pick(seed + 300, 34, 66))
      const dv = pick(seed + 600, 0.5, 0.95) / columns
      const p = (s: number, f: number) => skin(b, v + s * dv, y0 + (y1 - y0) * f)
      return {
        tone: v > 0.42 ? 'lit' : v > -0.3 ? 'mid' : 'deep',
        body: `${line([p(0, 0), p(1, 0.12), p(0.9, 0.55), p(1.1, 0.86), p(0.2, 1), p(-1, 0.84), p(-0.8, 0.4), p(-0.9, 0.1)])}Z`,
        ridge: v > -0.55 ? line([p(0.2, 0.02), p(1, 0.12), p(0.9, 0.55), p(1.1, 0.86)]) : '',
      }
    })
  })
  const of = (tone: string) => slivers.filter((s) => s.tone === tone).map((s) => s.body).join('')
  return { deep: of('deep'), mid: of('mid'), lit: of('lit'), ridges: slivers.map((s) => s.ridge).join('') }
}
// A aresta que a lua pega de alto a baixo, quebrada pelas fibras que saltam.
const arris = (b: Bole) => samples(26).filter((t) => t * b.foot > (b.tip ?? -8)).map((t, k) => {
  const [y0, y1] = [t * b.foot - 4, t * b.foot + pick(b.seed + k + 70, 5, 11)]
  return poly([skin(b, 1, y0), skin(b, 1.02, (y0 + y1) / 2), skin(b, 1, y1), skin(b, pick(b.seed + k + 90, 0.72, 0.9), (y0 + y1) / 2)])
}).join('')


// Raízes que saem dos contrafortes e mergulham na terra.
const roots = (b: Bole, reach: [number, number, number][]) => join(reach.map(([v, dx, dy]) => {
  const a = skin(b, v, b.foot - 9)
  return strip([a, add(a, [dx * 0.24, 8]), add(a, [dx * 0.55, 7 + dy * 0.4]), add(a, [dx, 9 + dy])], b.w * 0.27, 0.9)
}))
const ROOTS = {
  main: roots(MAIN, [[1, 40, 2], [0.75, 24, 7], [0.2, 10, 11], [-0.5, -20, 9], [-0.9, -34, 3]]),
  second: roots(SECOND, [[1, 24, 1], [0.6, 15, 6], [-0.3, -8, 8], [-0.9, -21, 3]]),
}

/** Ramagem do sugi: cacho de agulhas serrilhado, que pende e vira a ponta. */
const spray = (p: Pt, deg: number, len: number, w: number, curl: number) => {
  const c: Pt[] = [p, add(p, polar(len * 0.35, deg)), add(p, polar(len * 0.75, deg + curl * 0.5)), add(p, polar(len, deg + curl))]
  const rows = [0.1, 0.26, 0.42, 0.58, 0.74, 0.88]
  const edge = (side: number) => rows.flatMap((t) => {
    const { nx, ny } = frame(c, t)
    const h = w * Math.sin(Math.PI * (0.2 + t * 0.72)) * side
    return [add(at(c, t), [nx * h * 0.7, ny * h * 0.7]), add(at(c, t + 0.12), [nx * h * 1.25, ny * h * 1.25])]
  })
  return { body: poly([p, ...edge(1), c[3], ...edge(-1).reverse()]), spine: `M${pt(at(c, 0.15))}Q${pt(at(c, 0.6))} ${pt(c[3])}` }
}
type Tone = { wood: string; dark: string; mid: string; lit: string; needles: string }
// Um andar da copa: os galhos dos dois lados e os curtos, de frente. O de baixo pende na sombra, o de cima acende.
const tier = (b: Bole, y: number, reach: number, size: number, seed: number): Tone => {
  const tone: Tone = { wood: '', dark: '', mid: '', lit: '', needles: '' }
  const put = (key: 'dark' | 'mid' | 'lit', s: ReturnType<typeof spray>) => {
    tone[key] += s.body
    if (key === 'lit') tone.needles += s.spine
  }
  ;[1, -1, 0.42, -0.36].forEach((dir, d) => {
    const r = reach * dir * pick(seed + d, 0.86, 1.12)
    const y0 = y + d * 1.5
    const c: Pt[] = [[b.u, y0], [b.u + r * 0.36, y0 - reach * 0.12], [b.u + r * 0.8, y0 + reach * 0.1], [b.u + r, y0 + reach * (Math.abs(dir) < 1 ? 0.62 : 0.4)]]
    tone.wood += strip(c, size * 0.17, 0.6).body
    tone.dark += blob(at(c, 0.55), Math.abs(r) * 0.42 + 2, size * 0.62, seed + d * 9, 0.4, angleOf(c[0], c[3]))
    samples(Math.max(3, Math.round(Math.abs(r) / 6))).slice(1).forEach((t, k) => {
      const [p, k0] = [at(c, t), seed + d * 60 + k * 5]
      const { tx, ty } = frame(c, t)
      const out = angleOf([0, 0], [tx, ty])
      const lean = (f: number, spread: number) => out + (90 - out) * f + (noise(k0 + spread) - 0.5) * spread
      const curl = dir > 0 ? -22 : 22
      put('dark', spray(add(p, [0, 1]), lean(0.92, 26), size * pick(k0 + 1, 0.95, 1.35), size * 0.26, curl))
      put('dark', spray(add(p, [-r * 0.06, 0]), lean(0.7, 40), size * pick(k0 + 2, 0.8, 1.15), size * 0.25, curl))
      put('mid', spray(p, lean(0.45, 34), size * pick(k0 + 3, 0.75, 1.05), size * 0.23, curl))
      put(dir > 0 || k % 3 === 0 ? 'lit' : 'mid', spray(add(p, [0, -1]), lean(dir > 0 ? 0.02 : 0.2, 40), size * pick(k0 + 4, 0.5, 0.8), size * 0.17, -curl * 0.4))
    })
  })
  return tone
}
const crown = (b: Bole, top: number, bottom: number, tiers: number, reach: [number, number], size: number) =>
  samples(tiers).map((t, k) => tier(b, top + (bottom - top) * t + noise(b.seed + k) * 5, reach[0] + (reach[1] - reach[0]) * t, size * (0.8 + t * 0.3), b.seed * 9 + k * 50)).reverse()
const CROWNS = { main: crown(MAIN, -12, 106, 7, [26, 52], 13), second: crown(SECOND, -4, 100, 7, [14, 34], 10) }
const BACK_CROWNS = BACK.map((b) => {
  const all = crown(b, b.tip + 6, 158 + b.far * 14, 10, [3, 22 - b.far * 4], 7)
  return { body: all.map((t) => t.dark + t.mid).join(''), lit: all.map((t) => t.lit).join('') }
})
// Tocos de galho seco no tronco nu, onde a copa já se desfez.
const SNAGS = join([
  strip([skin(MAIN, 0.8, 176), [54, 172], [60, 172], [66, 166]], 2.6, 0.7),
  strip([skin(MAIN, -0.8, 150), [16, 148], [10, 150], [5, 156]], 2.4, 0.7),
  strip([skin(SECOND, 0.8, 150), [102, 146], [107, 147], [113, 141]], 1.9, 0.5),
  strip([[107, 147], [109, 150], [110, 153], [111, 158]], 0.9, 0.3),
  strip([skin(SECOND, -0.8, 188), [80, 185], [76, 187], [73, 183]], 1.7, 0.5),
])

/** Musgo no pé: a manta que sobe pela casca e o pontilhado de luz nos tufos. */
const MOSS_PATCHES = [
  blob([MAIN.u + 8, 288], 9, 8, 210, 1) + blob([MAIN.u - 9, 292], 8, 5, 220, 1) + blob([MAIN.u - 4, 278], 5, 9, 226, 1) + blob([MAIN.u + 30, 302], 11, 2.6, 230, 0.6),
  blob([SECOND.u + 5, 283], 6, 6, 240, 1) + blob([SECOND.u - 8, 287], 7, 4, 250, 1) + blob([SECOND.u - 1, 272], 3, 7, 256, 0.8),
]
const moss = (b: Bole, n: number, seed: number) => Array.from({ length: n }, (_, k) => {
  const [x, y] = skin(b, pick(seed + k, -0.9, 0.95), b.foot - noise(seed + k + 40) ** 2 * 26)
  return `M${num(x)} ${num(y)}l${num(pick(seed + k + 80, -0.8, 0.8))} -1.5`
}).join('')
const MOSS_TIPS = moss(MAIN, 90, 500) + moss(SECOND, 50, 700)

/** Orelhas-de-pau no tronco e cogumelos no vão das raízes: [u, y, tamanho]. */
const SHELVES: [number, number, number][] = [[SECOND.u + 7.4, 232, 1], [SECOND.u + 7.6, 239, 0.75], [SECOND.u + 7, 226, 0.6], [MAIN.u - 12, 262, -0.9], [MAIN.u - 12.6, 255, -0.6]]
const CAPS: [number, number, number][] = [[62, 301, 1], [66.4, 302.4, 0.7], [58.6, 303, 0.8], [112, 292, 0.8], [115.4, 293.2, 0.55], [14, 303, 0.9]]
const Shelf = ({ at: [u, y, k], rim }: { at: [number, number, number]; rim: string }) => (
  <g transform={`translate(${num(u)} ${y}) scale(${k} ${Math.abs(k)})`}>
    <path d="M-2 0C2 -3.6 7 -3 8.4 -0.4C6 2.4 1 2.8 -2 2.2Z" fill="#5A4A44" />
    <path d="M-1 1.6C2 0.4 6 0.2 8.4 -0.4C6 2.4 1 2.8 -2 2.2Z" fill="#1A1312" />
    <path d="M-1 -1C2.6 -3.4 7 -3 8.4 -0.4M0.4 0C3 -1.6 5.4 -1.6 7 -0.6" fill="none" stroke={rim} strokeWidth={0.5} opacity={0.8} />
  </g>
)
const Cap = ({ at: [u, y, k], rim }: { at: [number, number, number]; rim: string }) => (
  <g transform={`translate(${u} ${y}) scale(${k})`}>
    <path d="M-0.8 0L-0.5 -5H0.7L1 0Z" fill="#8E8794" />
    <path d="M-3.4 -4.4C-3 -7.8 3 -8 3.6 -4.4Q0 -3.2 -3.4 -4.4Z" fill="#6A4238" />
    <path d="M-0.6 -7C1.4 -7.2 3.2 -6 3.6 -4.4" fill="none" stroke={rim} strokeWidth={0.6} />
    <path d="M-3.2 -4.3Q0 -3.2 3.5 -4.3" fill="none" stroke="#1B1012" strokeWidth={0.5} />
  </g>
)

/** Shimenawa: a corda grossa de palha torcida que dá a volta no tronco, mais cheia no meio e sumindo por trás nas pontas. */
const ROPE: Pt[] = [[MAIN.u - 14.6, 198], [MAIN.u - 5, 203], [MAIN.u + 5, 203], [MAIN.u + 14.6, 198]]
const girth = (t: number) => 3.2 + 1.7 * Math.sin(Math.PI * t)
const ropeAt = (t: number, v: number): Pt => {
  const { nx, ny } = frame(ROPE, t)
  return add(at(ROPE, t), [nx * v * girth(t), ny * v * girth(t)])
}
// Cada volta é um gomo deitado na diagonal, que salta da borda: v vai de 1 (embaixo) a -1 (em cima).
const TWISTS = samples(8).map((t, k) => {
  const p = (d: number, v: number) => ropeAt(0.05 + t * 0.9 + d, v)
  return {
    k,
    body: `M${pt(p(-0.1, 1.08))}C${pt(p(-0.13, 0.3))} ${pt(p(-0.02, -0.9))} ${pt(p(0.07, -1.12))}C${pt(p(0.13, -1.1))} ${pt(p(0.12, -0.3))} ${pt(p(0.06, 0.3))}C${pt(p(0.03, 0.8))} ${pt(p(-0.03, 1.2))} ${pt(p(-0.1, 1.08))}Z`,
    lit: `M${pt(p(-0.04, 0.1))}C${pt(p(-0.02, -0.6))} ${pt(p(0.03, -1))} ${pt(p(0.08, -1))}C${pt(p(0.09, -0.6))} ${pt(p(0.05, -0.1))} ${pt(p(-0.04, 0.1))}Z`,
    fibre: [-0.06, -0.02, 0.02].map((d) => `M${pt(p(d - 0.03, 0.9))}C${pt(p(d - 0.02, 0.2))} ${pt(p(d + 0.04, -0.5))} ${pt(p(d + 0.09, -0.9))}`).join(''),
  }
})
const ROPE_CAST = poly([...samples(8).map((t) => ropeAt(t, 0.6)), ...samples(8).map((t) => add(ropeAt(1 - t, 1), [-1, 4]))])
// Borlas de palha entre as tiras de papel, e os fiapos que escapam da corda.
const TASSELS = [0.32, 0.68].map((t) => {
  const [x, y] = ropeAt(t, 0.9)
  return { body: `M${num(x - 0.8)} ${num(y - 1)}L${num(x - 1.8)} ${num(y + 12)}L${num(x + 1.8)} ${num(y + 12)}L${num(x + 0.8)} ${num(y - 1)}Z`, straw: [-1.5, -0.7, 0.1, 0.9, 1.6].map((d) => `M${num(x + d * 0.3)} ${num(y)}L${num(x + d)} ${num(y + 11 + Math.abs(d * 7) % 2)}`).join(''), tie: `M${num(x - 1)} ${num(y + 2)}h2` }
})
const WISPS = [0.12, 0.3, 0.48, 0.66, 0.84].map((t, k) => `M${pt(ropeAt(t, k % 2 ? 1 : -1))}l${num(pick(k + 40, -2, 2))} ${k % 2 ? 2.2 : -2}`).join('')
/** Shide: a tira de papel cortada e dobrada que desce em degraus, uma dobra na luz e outra na sombra. */
const SHIDE = [0.16, 0.5, 0.84].map((t) => ropeAt(t, 0.85))
const fold = (n: number) => `M${num(1.6 - n * 1.3)} ${num(n * 5 - 0.6)}h-3.1l0.9 5.6h3.1Z`
const FOLDS = { lit: fold(0) + fold(2), shade: fold(1) + fold(3), crease: [1, 2, 3].map((n) => `M${num(1.6 - n * 1.3)} ${num(n * 5 - 0.6)}h-3.1`).join('') }

const Boles = ({ rim }: { rim: string }) => (
  <>
    {([['main', MAIN, 9, 1], ['second', SECOND, 6, 0]] as const).map(([name, b, columns, m]) => {
      const { deep, mid, lit, ridges } = bark(b, columns)
      return (
        <g key={name}>
          <path d={ROOTS[name].body} fill={BARK.dark} />
          <path d={bole(b)} fill="#0C0909" />
          <path d={deep} fill="#1D1619" />
          <path d={mid} fill={BARK.base} />
          <path d={lit} fill={BARK.lit} />
          <path d={bole(b)} fill="url(#joren-grove-round)" />
          <path d={ridges} fill="none" stroke={rim} strokeWidth={0.5} opacity={0.28} />
          <path d={arris(b)} fill={rim} opacity={0.42} />
          <path d={line(HEIGHTS.slice(0, 10).map((y) => skin(b, 0.97, y)))} fill="none" stroke={rim} strokeWidth={0.8} opacity={0.8} />
          <path d={ROOTS[name].lit} fill={rim} opacity={0.24} />
          <path d={MOSS_PATCHES[1 - m]} fill={MOSS.dark} opacity={0.6} />
        </g>
      )
    })}

    <path d={SNAGS.body} fill={BARK.dark} />
    <path d={SNAGS.lit} fill={rim} opacity={0.6} />
    <path d={MOSS_TIPS} stroke={MOSS.base} strokeWidth={0.8} strokeLinecap="round" />
    <path d={MOSS_TIPS} transform="translate(0.5 -0.7)" stroke={MOSS.lit} strokeWidth={0.4} strokeLinecap="round" opacity={0.7} />
    {SHELVES.map((s) => <Shelf key={s[1]} at={s} rim={rim} />)}
    {CAPS.map((c) => <Cap key={c[0]} at={c} rim={rim} />)}
  </>
)
const Crown = ({ tiers, rim, lit }: { tiers: Tone[]; rim: string; lit: string }) => tiers.map(({ wood, dark, mid, lit: top, needles }, k) => (
  <g key={k}>
    <path d={wood} fill={BARK.dark} />
    <path d={dark} fill={CEDAR.dark} />
    <path d={mid} fill={CEDAR.base} />
    <path d={top} fill={lit} />
    <path d={needles} fill="none" stroke={rim} strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
  </g>
))

/*
 * Casulos: o homem embrulhado em seda, pendurado pelo alto. A silhueta sai do perfil de meia largura (cabeça, ombro, quadril,
 * pés), e as voltas da seda seguem o mesmo perfil. Na isca só o vulto; quando ela se revela, a lua o acende.
 */
const PROFILE: [number, number][] = [[-1, 0.6], [0.4, 2.8], [2.6, 4.5], [5.4, 5], [8.4, 4.3], [10.6, 2.9], [12.2, 3.2], [14, 6.8], [16.6, 8.3], [21, 8.4], [27, 7.4], [31, 6.2], [35, 6.3], [40, 5.3], [44.6, 4.4], [49, 3.1], [53.6, 2.5], [56, 3.5], [58.4, 3.1], [60, 0.8]]
const body = (y: number) => {
  const k = Math.max(1, PROFILE.findIndex(([py]) => py >= y))
  const [[y0, w0], [y1, w1]] = [PROFILE[k - 1], PROFILE[k]]
  return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0)
}
const wrap = (v0: number, v1: number) => soft([...PROFILE.map(([y, w]): Pt => [w * v1, y]), ...PROFILE.map(([y, w]): Pt => [w * v0, y]).reverse()]) + 'Z'
const SHROUD = wrap(-1, 1)
// Voltas de seda que descem em diagonal, ora para um lado, ora para o outro, e se cruzam no peito e nas canelas.
const BANDS = samples(21).map((t, k) => {
  const [y0, tilt] = [1.6 + t * 52, k % 2 ? pick(k + 860, 2, 6) : -pick(k + 860, 0.5, 4)]
  const [a, b] = [Math.max(0, y0 - tilt / 2), Math.min(59, y0 + tilt / 2)]
  return `M${num(-body(a))} ${num(a)}Q${num(pick(k + 880, -2, 2))} ${num(y0 + pick(k + 870, 1.6, 3.4))} ${num(body(b))} ${num(b)}`
}).join('')
// Fios soltos que o vento repuxa, só do lado da sombra e nos pés.
const FUZZ = [16, 24, 37, 52].map((y, k) => `M${num(-body(y))} ${y}q${num(pick(k + 800, -3, -1.6))} 3 ${num(pick(k + 820, -2.4, 0))} ${num(pick(k + 840, 6, 12))}`).join('') + 'M-1 59Q-2 66 0 72M1.4 59Q3 64 1.6 69'
// O corpo por baixo da seda: o rosto afundado, os braços cruzados, os joelhos e a fenda entre as pernas.
const HOLLOWS = 'M-2.4 4.8Q-1.2 3.6 0 5M1.8 4.8Q3 3.8 3.8 5M0.6 8Q1.8 7.4 2.8 8M-7.2 18Q-3 25 4 22.6M7 18.6Q3 26.4 -5 27.4M-3 41.4Q-1.4 43 0 41.6M1 41.6Q2.6 43 3.8 41.4M0.3 33Q0.8 42 0.4 57'
const HANG = (len: number) => `M0 0L-1.6 ${num(-len)}M0 0L0.6 ${num(-len)}M0.8 0.4L3 ${num(-len * 0.9)}M-1.6 1Q-3.4 ${num(-len * 0.4)} -4.4 ${num(-len * 0.8)}`
const TEAR = 'M-2.6 1.2L4 0.6L5.4 5L4.2 11L6.8 14.4L8 21L5.2 28L1 24L-1.6 16.6L-3.8 10.4L-4.4 5Z'

/** O que o rasgo mostra: a caveira de lado, o chapéu de junco que ficou na cabeça e o braço de osso que escapou. */
const Remains = ({ rim }: { rim: string }) => (
  <g>
    <path d={TEAR} fill="#07070C" />
    <path d="M1.4 15.4C4.6 15.2 6 16.4 6.2 18.4M0.6 18.4C4 18 6 19.4 6 21.4M0.8 21.4C3.6 21 5 22.4 5 24.2" fill="none" stroke="#A79E86" strokeWidth={1} strokeLinecap="round" />
    <path d="M5.8 15.6L9.4 23.6L8.6 32.4" fill="none" stroke="#C9C0A4" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9.6 24.6L9.9 31.8" fill="none" stroke="#8E8672" strokeWidth={0.8} strokeLinecap="round" />
    <path d="M8.6 32.4L6.8 35.4L6.6 38.6M8.7 32.6L8.1 36.4L8.3 40M9 32.6L9.5 36.6L9.8 40.2M9.4 32.4L11 36L11.6 39M9.6 32L12 33.6L12.8 35.8" fill="none" stroke="#D8CFB2" strokeWidth={0.65} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-3.4 5.4C-3.8 1 -1 -1.4 2 -1C5.2 -0.6 6.4 2.2 5.4 5L5 7L3.8 7.6L3.4 10.6L-0.6 10.8L-1.6 8C-2.8 7.4 -3.2 6.6 -3.4 5.4Z" fill="#B9B097" />
    <path d="M1.6 -1C5.2 -0.6 6.4 2.2 5.4 5L5 7L3.8 7.6L3.4 10.6L2 10.7C3 7 3.6 3 1.6 -1Z" fill="#EFE6CB" />
    <path d="M-1.6 4.2C-1.4 2.8 0.8 2.8 1 4.2C1.2 5.8 0.2 6.4 -0.6 6.2C-1.4 6 -1.7 5.2 -1.6 4.2ZM2.6 4.2C2.8 3 4.6 3 4.8 4.2C4.9 5.4 4.2 6 3.6 5.9C2.9 5.8 2.5 5 2.6 4.2ZM1.8 5.8L1.2 7.6L2.4 7.6Z" fill="#0B0A0E" />
    <path d="M-1 8.6H3.6M0 8.6V10.6M1 8.6V10.7M2 8.6V10.6M2.9 8.6V10.4" stroke="#4A4438" strokeWidth={0.4} />
    <g transform="rotate(-13 1 0)">
      <path d="M-8.6 2.4L0.6 -5.4L10.4 2.2Q1 5 -8.6 2.4Z" fill="#7C6440" />
      <path d="M0.6 -5.4L10.4 2.2Q6.6 3.3 3 3.5Z" fill="#D9B87A" />
      <path d="M0.6 -5.4L-5.6 3M0.6 -5.4L-2 3.6M0.6 -5.4L1.6 3.7M0.6 -5.4L5.2 3.4M-2 -3.2Q1 -2.2 3.6 -3.1M-4.6 -1Q1 0.8 6.4 -0.9M-6.8 0.9Q1 3 8.6 0.9" fill="none" stroke="#3F3020" strokeWidth={0.35} />
      <path d="M0.6 -5.4L10.4 2.2" stroke={rim} strokeWidth={0.5} />
    </g>
    {/* A seda rasgada, repuxada para fora nas beiradas. */}
    <path d="M4.2 11L7.8 11.6L6.8 14.4M8 21L11 22.4L7.2 24.6M-3.8 10.4L-1 13.4L-3 13.6M1 24L3.6 27.6L0.2 30M5.2 28Q8 33 6.6 41M1 24Q2.4 31 1 36" fill="none" stroke="#D8D0BC" strokeWidth={0.7} strokeLinejoin="round" />
  </g>
)

// [u, y do alto, tamanho, fio, período]; o primeiro é o que rasga.
const COCOONS: [number, number, number, number, number][] = [[58, 72, 1.04, 34, 7.4], [11, 86, 0.98, 40, 8.6], [102, 60, 0.62, 30, 6.6]]
const Cocoon = ({ at: [u, y, k, len, dur], lure, rim, children }: { at: (typeof COCOONS)[number]; lure: boolean; rim: string; children?: ReactNode }) => (
  <g transform={`translate(${u} ${y - len})`}>
    <g>
      {!STILL && <animateTransform attributeName="transform" type="rotate" values="-1.6;1.9;-1.6" keyTimes="0;0.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur={`${dur}s`} repeatCount="indefinite" />}
      <g transform={`translate(0 ${len}) scale(${k})`}>
        <path d={HANG(len / k)} fill="none" stroke="url(#joren-grove-hang)" strokeWidth={0.5} />
        <path d={SHROUD} fill="#151A22" />
        <path d={BANDS} fill="none" stroke="#2B313D" strokeWidth={1.1} />
        {/* A lua chega nele quando o disfarce cai. */}
        <g style={{ opacity: lure ? 0 : 1, transition: 'opacity 1.8s 0.6s' }}>
          <path d={SHROUD} fill="url(#joren-grove-silk)" />
          <path d={HOLLOWS} fill="none" stroke="#2A2C42" strokeWidth={1.6} strokeLinecap="round" opacity={0.55} />
          <path d={BANDS} fill="none" stroke="#3E3E56" strokeWidth={0.55} opacity={0.75} />
          <path d={BANDS} transform="translate(0.3 -0.7)" fill="none" stroke="#FFF9E8" strokeWidth={0.3} opacity={0.55} />
          <path d={wrap(-1, -0.45)} fill="#10132A" opacity={0.45} />
          <path d={FUZZ} fill="none" stroke="#C9C4BC" strokeWidth={0.35} opacity={0.7} />
          <path d={wrap(0.86, 1)} fill={rim} opacity={0.9} />
          {children}
        </g>
      </g>
    </g>
  </g>
)

export const Grove = ({ s, lure, dawn }: Joren) => {
  const { rim, haze } = light(dawn)
  return (
    <g transform={MIRROR}>
      <Still name={`joren-grove-${dawn}`} box={[0, -4, 160, 330]}>
        {BACK.map((b, k) => (
          <g key={b.u} opacity={0.94 - b.far * 0.3}>
            <path d={bole(b)} fill={RANGE.wood} />
            <path d={arris(b)} fill={haze} opacity={0.4} />
            <path d={BACK_CROWNS[k].body} fill={dawn ? '#4A4358' : '#27314A'} />
            <path d={BACK_CROWNS[k].lit} fill={dawn ? '#A9756A' : '#4C5C7C'} />
          </g>
        ))}
        <ellipse cx={42} cy={248} rx={112} ry={56} fill={`url(#joren-grove-haze${dawn ? '-dawn' : ''})`} />
        <Boles rim={rim} />
        <Crown tiers={CROWNS.second} rim={rim} lit={dawn ? '#6B6A4C' : CEDAR.lit} />
        <Crown tiers={CROWNS.main} rim={rim} lit={dawn ? '#6B6A4C' : CEDAR.lit} />
        {/* Shimenawa em volta do cedro grande, com a sombra dela na casca. */}
        <path d={ROPE_CAST} fill="#050406" opacity={0.65} />
        {TASSELS.map(({ body: d, straw, tie }) => (
          <g key={d}>
            <path d={d} fill="#6E5B38" />
            <path d={straw} stroke="#B9A26E" strokeWidth={0.4} />
            <path d={tie} stroke="#3A2E1C" strokeWidth={0.9} />
          </g>
        ))}
        {TWISTS.map(({ k, body: d, lit, fibre }) => (
          <g key={k}>
            <path d={d} fill={k < 3 ? '#54452C' : '#8E774A'} stroke="#1E160E" strokeWidth={0.6} />
            <path d={lit} fill={k < 3 ? '#80693F' : '#E2CB94'} />
            <path d={fibre} fill="none" stroke="#5A4828" strokeWidth={0.3} />
          </g>
        ))}
        <path d={WISPS} stroke="#B39A66" strokeWidth={0.4} />
      </Still>
      {SHIDE.map(([x, y], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
          <g>
            {!STILL && <animateTransform attributeName="transform" type="rotate" values="-5;6;-2;4;-5" dur={`${4.2 + k * 0.5}s`} begin={`${-k * 0.9}s`} repeatCount="indefinite" />}
            <path d={FOLDS.shade} fill={dawn ? '#E8CDB8' : '#BCC4DE'} />
            <path d={FOLDS.lit} fill={dawn ? '#FFF1DC' : '#E8ECF8'} />
            <path d={FOLDS.crease} stroke="#5A6080" strokeWidth={0.35} />
          </g>
        </g>
      ))}
      {COCOONS.map((c, k) => <Cocoon key={k} at={c} lure={lure} rim={rim}>{k === 0 && s >= 2 && <Remains rim={rim} />}</Cocoon>)}
    </g>
  )
}

const HAZE = (id: string, color: string) => (
  <radialGradient id={id}>
    <stop offset="0" stopColor={color} stopOpacity={0.4} />
    <stop offset=".6" stopColor={color} stopOpacity={0.2} />
    <stop offset="1" stopColor={color} stopOpacity={0} />
  </radialGradient>
)
export const GROVE_DEFS = (
  <>
    {HAZE('joren-grove-haze', light(false).haze)}
    {HAZE('joren-grove-haze-dawn', light(true).haze)}
    {/* Volume do tronco: a caixa inclui os contrafortes, então o fuste ocupa do quarto ao terceiro quarto. */}
    <linearGradient id="joren-grove-round">
      <stop offset=".24" stopColor="#05060C" stopOpacity={0.8} />
      <stop offset=".45" stopColor="#05060C" stopOpacity={0.5} />
      <stop offset=".62" stopColor="#05060C" stopOpacity={0.05} />
      <stop offset=".76" stopColor="#8E9CC0" stopOpacity={0.25} />
    </linearGradient>
    <linearGradient id="joren-grove-silk">
      <stop offset="0" stopColor="#23263C" />
      <stop offset=".42" stopColor="#5E5E78" />
      <stop offset=".74" stopColor="#B4AFB4" />
      <stop offset="1" stopColor="#F3EBD6" />
    </linearGradient>
    <linearGradient id="joren-grove-hang" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8C8CA0" stopOpacity={0} />
      <stop offset="1" stopColor="#8C8CA0" stopOpacity={0.8} />
    </linearGradient>
  </>
)
