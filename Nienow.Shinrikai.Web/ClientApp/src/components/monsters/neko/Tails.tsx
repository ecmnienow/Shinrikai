import { at, frame, noise, pt, samples, type Pt } from '../../battle/art'
import { ruff } from '../kitsune/fur'
import { FUR, FUR_FAR, INK, MOONLIGHT, tabby } from './coat'
import { Morph } from './Morph'

/*
 * Caudas: as duas nascem juntas da garupa (o rabo partido que faz da gata uma nekomata). Cada uma é um tubo felpudo que
 * ondula em volta da espinha (base), cada vez mais solta para a ponta; as mechas da borda se deitam para a ponta e estão
 * no próprio contorno, então acompanham a onda. Todos os quadros têm os mesmos comandos, para o SMIL interpolar.
 */
const PARTS = ['body', 'belly', 'rings', 'dark', 'light', 'rim'] as const
export type Part = (typeof PARTS)[number] | 'nick' | 'wound'
// Cada parte só é desenhada quando pedida: são centenas de pontos por quadro, e a sombra da isca usa só o contorno.
const LOCKS = 30
export function tail(base: Pt[], wave: number, phase: number, w0: number, w1: number): Record<Part, () => string> {
  // Grossa na raiz, ainda mais cheia no terço do meio e fechando no último quinto, como cauda de tigrada.
  const half = (t: number) => (w0 + (w1 - w0) * t) * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (1 - 0.52 * Math.max(0, (t - 0.8) / 0.2) ** 1.7)
  const sway = (t: number) => wave * 10 * t * t * Math.sin(2 * Math.PI * (1.1 * t - phase))
  const p = (t: number, side: number): Pt => {
    const u = Math.min(1, t)
    const [x, y] = at(base, u)
    const { nx, ny } = frame(base, u)
    const d = sway(u) + side * half(u)
    return [x + nx * d, y + ny * d]
  }
  // Além do osso, o pelo segue reto e afunila.
  const tip = (t: number, side: number): Pt => {
    const [x, y] = p(1, side * (1.04 - (t - 1) * 6.4))
    const { tx, ty } = frame(base, 1)
    return [x + tx * (t - 1) * 28 * half(1), y + ty * (t - 1) * 28 * half(1)]
  }
  const line = (list: number[], side: number) => list.map((t, i) => `${i ? 'L' : 'M'}${pt(p(t, side))}`).join('')
  const locks = (side: number, lift: number) => samples(LOCKS).slice(0, -2).map((t, i): [Pt, Pt, Pt] => {
    const r = noise(i * 3 + side * 50)
    return [p(t, side), p(t + 0.03, side * (1.02 + lift * (0.4 + r * 0.4))), p(t + 0.05 + r * 0.02, side * (1.03 + lift * (0.4 + r * 0.9)))]
  })
  // Uma borda vai da raiz à ponta e a outra volta; em cada mecha o fio sai rente e termina solto.
  const edge = (side: number, from: number) => locks(side, 0.3).slice(Math.round(from * LOCKS)).map(([a, b, c]) => (side < 0 ? `L${pt(a)}Q${pt(b)} ${pt(c)}` : `L${pt(c)}Q${pt(b)} ${pt(a)}`))
  // A ponta fecha num pincel: três mechas que passam do osso.
  const cap = [[1.02, -1], [1.05, -0.94], [1.085, -0.7], [1.07, -0.5], [1.14, 0.05], [1.08, 0.42], [1.09, 0.66], [1.05, 0.96], [1.02, 1]].map(([t, side]) => `L${pt(tip(t, side))}`).join('')
  // Anel do tigrado: arqueado em volta do tubo, com a margem de baixo desfeita em pontas de pelo.
  const ring = (t0: number, t1: number) => {
    const rows = samples(8).map((u) => u * 2 - 1)
    const bow = (v: number) => 0.02 * (1 - v * v)
    return `M${rows.map((v) => pt(p(t0 + bow(v), v * 1.06))).join('L')}L${[...rows].reverse().map((v, i) => pt(p(t1 + bow(v) + (i % 2 ? 0.024 : 0), v * 1.06))).join('L')}Z`
  }
  const hairs = (count: number, seed: number, reach: number) => Array.from({ length: count }, (_, i) => {
    const [t, side] = [(i + noise(seed + i)) / count, noise(seed + i + 60) * 1.7 - 0.85]
    return `M${pt(p(t, side))}L${pt(p(t + reach * (0.6 + noise(seed + i + 90) * 0.8), side * 0.92))}`
  }).join('')
  const nip = (t: number, seed: number) => `M${samples(9).slice(0, -1).map((u, i) => {
    const r = 0.7 + noise(i + seed) * 0.7
    return pt(p(t + 0.014 * r * Math.cos(u * 2 * Math.PI), -0.6 + 0.26 * r * Math.sin(u * 2 * Math.PI)))
  }).join('L')}Z`
  const inner = samples(16)
  return {
    body: () => `M${pt(p(0, 0))}${edge(-1, 0).join('')}${cap}${edge(1, 0).reverse().join('')}Z`,
    // A face de baixo, na sombra do próprio tubo.
    belly: () => `${line(inner, -1.02)}${[...inner].reverse().map((t) => `L${pt(p(t, -0.2 - 0.3 * Math.sin(t * 9)))}`).join('')}Z`,
    rings: () => samples(7).slice(0, -1).map((u) => ring(0.13 + u * 0.8, 0.185 + u * 0.79)).join('') + `M${pt(p(0.9, 0.9))}L${pt(p(0.92, 0.3))}L${pt(p(0.89, -0.3))}${edge(-1, 0.86).join('')}${cap}${edge(1, 0.86).reverse().join('')}Z`,
    dark: () => hairs(46, 210, 0.05),
    light: () => hairs(40, 310, 0.055),
    // Luar na borda de cima, que vem de trás.
    rim: () => locks(1, 0.32).map(([a, b, c]) => `M${pt(a)}Q${pt(b)} ${pt(c)}`).join(''),
    // Mordidas da briga, com o pelo empapado em volta (50% e 25%).
    nick: () => nip(0.36, 70),
    wound: () => nip(0.62, 90),
  }
}

const TAIL_A_UP: Pt[] = [[372, 224], [408, 214], [432, 160], [410, 118]]
const TAIL_B_UP: Pt[] = [[372, 228], [418, 236], [458, 200], [452, 150]]
// Caídas no chão, a gata exausta (25%), e esticadas na derrota.
const TAIL_A_DROOP: Pt[] = [[372, 224], [400, 238], [414, 272], [448, 296]]
const TAIL_B_DROOP: Pt[] = [[372, 228], [408, 248], [438, 284], [480, 298]]
// Ondulação por faixa: soltas no começo, cansadas depois.
const WAVE = [1, 0.75, 0.5]
export const TAIL_FRAMES = 16
const THICK = [6.6, 5.4] as const
const TAILS = WAVE.map((wave) => [TAIL_A_UP, TAIL_B_UP].map((base, k) => samples(TAIL_FRAMES).map((u) => tail(base, wave, u + k * 0.45, ...THICK))))
const DROOP = [tail(TAIL_A_DROOP, 0, 0, ...THICK), tail(TAIL_B_DROOP, 0, 0, ...THICK)]
// Na derrota o corpo gira deitado de costas: desenhadas descendo da garupa, elas ficam estiradas no chão para trás.
const DEAD = [tail([[372, 224], [378, 258], [370, 290], [378, 330]], 0, 0, ...THICK), tail([[372, 228], [366, 262], [376, 300], [370, 340]], 0, 0, ...THICK)]
const drawn = new Map<string, string[]>()
/** Os quadros de uma parte da cauda k na faixa s, calculados na primeira vez em que a faixa aparece. */
export function film(s: number, k: number, part: Part) {
  const key = `${s} ${k} ${part}`
  const frames = drawn.get(key) ?? (s < 3 ? TAILS[s][k] : [(s === 4 ? DEAD : DROOP)[k]]).map((quad) => quad[part]())
  drawn.set(key, frames)
  return frames
}
/** Adianta as caudas de uma faixa: calculadas no golpe que a traz, elas seguram o quadro dele. */
export const warmTails = (s: number) => [0, 1].forEach((k) => PARTS.forEach((part) => film(s, k, part)))

// O tufo que esconde a forquilha, e a costura do pelo onde a cauda se divide em duas.
const ROOT = ruff([[364, 212], [374, 212], [382, 222], [378, 236]], 26, (t) => 20 + t * 50, () => 9, 81, 0.6, 5)
const SEAM = 'M370 222Q376 225 382 226'

function One({ k, s, dur }: { k: number; s: number; dur?: number }) {
  const fur = tabby(k ? FUR_FAR[s] : FUR[s])
  return (
    <g className={`neko-tail neko-tail-${k}`}>
      <Morph frames={film(s, k, 'body')} dur={dur} fill={fur.skin} />
      <Morph frames={film(s, k, 'light')} dur={dur} fill="none" stroke={fur.light} strokeWidth={0.9} strokeLinecap="round" />
      <Morph frames={film(s, k, 'rings')} dur={dur} fill={INK.skin} opacity={k ? 0.8 : 0.88} />
      <Morph frames={film(s, k, 'dark')} dur={dur} fill="none" stroke={INK.dark} strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
      <Morph frames={film(s, k, 'belly')} dur={dur} fill="#120A06" opacity={0.3} />
      <Morph frames={film(s, k, 'rim')} dur={dur} fill="none" stroke={MOONLIGHT} strokeWidth={0.6} strokeLinecap="round" opacity={s < 3 ? 0.42 - k * 0.14 : 0.16} />
      {k === 0 && [0, 1].filter((i) => s >= 2 + i).map((i) => <Morph key={i} frames={film(s, k, i ? 'wound' : 'nick')} dur={dur} fill="#4A1610" stroke="#1E0A08" strokeWidth={1.2} opacity={0.75} />)}
    </g>
  )
}

export function Tails({ s, dur }: { s: number; dur?: number }) {
  const fur = tabby(FUR[s])
  return (
    <g className="neko-tails">
      <g className="neko-split"><One k={1} s={s} dur={dur} /></g>
      <One k={0} s={s} dur={dur} />
      <path d={ROOT.shade} fill={fur.deep} opacity={0.6} />
      <path d={ROOT.fill} fill={fur.dark} />
      <path d={ROOT.glint} fill={fur.light} opacity={0.7} />
      <path className="neko-seam-glow" d={SEAM} fill="none" stroke="#E8FFB0" strokeWidth={2} strokeLinecap="round" />
    </g>
  )
}
