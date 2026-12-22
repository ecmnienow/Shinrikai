import { add, angleOf, num, polar, pt, samples, STILL, type Pt } from '../../../../battle/art'
import { go } from '../../../parts/Mech'
import { lerp, oval } from '../../../parts/Skeleton'
import type { Mark } from '../../nigoki/ink'
import { line, path } from '../armor/kit'
import type { Plating } from '../armor/kit'

/*
 * Sistemas internos do Sangōki: os do primeiro dragão cibernético, um a um, redesenhados na estética deste. O material diz o que
 * cada um leva: azul aceso, a refrigeração; malha de aço, o óleo sob pressão, e borracha fosca, o retorno dele; violeta, os dados;
 * barra escura com marcas âmbar, a energia.
 */

/** Marca da armadura ou SVG pronto, para o que se mexe. */
export type Art = Mark | string
/** art recebe o degrau: carga, rotação e fluxo mudam com as falhas. opens é o degrau em que o que o cobre começa a abrir. */
export type System = Omit<Plating, 'marks' | 'surge'> & { art: (n: number) => Art[]; opens?: number; far?: boolean; spark?: boolean }

// ——— Falhas em cadeia, nos degraus do primeiro (ver CyberDragon) ———
/** Sem a bomba, a pressão se perde e o líquido para. */
export const BURST = 15
/** Sem os tanques, o reator apaga e só a bateria sustenta o resto. */
export const DARK = 18
/** A bateria cai. */
export const DRAINED = 19
export const chargeOf = (n: number) => (n < BURST ? 1 : n < DARK ? 0.55 : n < DRAINED ? 0.2 : 0.12)

// ——— Linhas ———
const stroke = (d: string, color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${num(w)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
/** Tubo do líquido: a camisa escura, o fluido aceso e o reflexo que corre com ele até a ruptura. */
export const coolant = (d: string, w: number, n: number, seconds = 0.9) => {
  const live = n < BURST
  const flow = live && !STILL ? `<animate attributeName="stroke-dashoffset" values="0;-9" dur="${seconds}s" repeatCount="indefinite"/>` : ''
  return stroke(d, '#17171C', w + 1.5) + stroke(d, '#12316F', w + 0.4) + stroke(d, live ? '#2F9CFF' : '#1B3A6B', w * 0.8)
    + `<path d="${d}" fill="none" stroke="#DDF7FF" stroke-width="${num(w * 0.36)}" stroke-dasharray="2.4 6.6" stroke-linecap="round" opacity="${live ? 0.95 : 0.2}">${flow}</path>`
}
/** Mangueira de pressão, em malha de aço. */
export const steel = (d: string, w: number) => stroke(d, '#17171C', w + 1.2) + stroke(d, '#8D8692', w) + `<path d="${d}" fill="none" stroke="#F3EFF6" stroke-width="${num(w * 0.55)}" stroke-dasharray=".7 .8" opacity=".8"/>`
/** Mangueira de retorno, em borracha. */
export const rubber = (d: string, w: number) => stroke(d, '#0E0F14', w + 1.1) + stroke(d, '#3E3B45', w) + stroke(d, '#7C7682', w * 0.22, 'opacity=".8"')
/** Mangueira sanfonada. */
export const ribbed = (d: string, w: number) => stroke(d, '#17171C', w + 1.3) + stroke(d, '#4B4752', w) + `<path d="${d}" fill="none" stroke="#BDB6C1" stroke-width="${num(w)}" stroke-dasharray=".7 1.5"/>` + stroke(d, '#F3EFF6', w * 0.12, 'opacity=".5"')
/** Barra de energia, com as marcas de alta tensão. */
export const power = (d: string, w: number) => stroke(d, '#17171C', w + 1.2) + stroke(d, '#57535F', w) + `<path d="${d}" fill="none" stroke="#E3AF31" stroke-width="${num(w * 0.6)}" stroke-dasharray="1.3 5.4"/>` + stroke(d, '#C9C2CF', w * 0.2, 'opacity=".8"')
/** Feixe de fibras de dados: uma linha por fibra. */
export const fibres = (ds: string[]) => stroke(ds.join(''), '#17171C', 1.7) + stroke(ds.join(''), '#7E83B4', 0.75) + stroke(ds.join(''), '#C9D2FF', 0.22)
/** Cabo de aço trançado. */
export const rope = (d: string, w: number) => stroke(d, '#17171C', w + 1) + stroke(d, '#A8A2AE', w) + `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${num(w * 0.45)}" stroke-dasharray=".8 .8" opacity=".8"/>`
/** Caminho que passa pelos pontos em curva. */
export const through = (ps: Pt[]) => `M${pt(ps[0])}${ps.slice(1, -1).map((p, i) => `Q${pt(p)} ${pt(i === ps.length - 3 ? ps[ps.length - 1] : lerp(p, ps[i + 2], 0.5))}`).join('')}`

// ——— Peças ———
export const led = (...ps: Pt[]): Mark => ['led', ps.map((p) => `${pt(p)} .6`).join(' ')]
export const bolts = (ps: Pt[], r = 0.55): Mark => ['bolt', ps.map((p) => `${pt(p)} ${r}`).join(' ')]
/** Caixa vedada de centro c, chanfrada, com a tampa clara recuada; dark: só a carcaça. */
export const box = ([x, y]: Pt, w: number, h: number, tone: 'panel' | 'mid' | 'gun' = 'mid'): Mark[] => {
  const shape = (grow: number, cut: number): Pt[] => {
    const [a, b] = [w / 2 + grow, h / 2 + grow]
    return [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut], [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]].map(([dx, dy]): Pt => [x + dx, y + dy])
  }
  const [out, inner] = [shape(0, 1.8), shape(-1.3, 1.3)]
  return [['ink', path(shape(1, 2.2))], [tone, path(out)], ['gun', path(inner)], ['rim', line([out[7], out[0], out[1]])], ['edge', line([out[3], out[4], out[5]])]]
}
/** Aletas de dissipação entre x0 e x1. */
export const fins = (x0: number, x1: number, y: number, h: number, count: number): Mark[] => {
  const xs = samples(count - 1).map((u) => x0 + (x1 - x0) * u)
  return [['deep', xs.map((x) => `M${num(x)} ${num(y)}h1.1v${num(h)}h-1.1Z`).join('')], ['edge', xs.map((x) => `M${num(x + 1.3)} ${num(y)}v${num(h)}`).join('')]]
}
/** Janela acesa, cheia até level (0 a 1) de baixo para cima. */
export const gauge = (x: number, y: number, w: number, h: number, level: number): Mark[] => [
  ['ink', `M${num(x - 0.6)} ${num(y - 0.6)}h${num(w + 1.2)}v${num(h + 1.2)}h${num(-w - 1.2)}Z`], ['navy', `M${x} ${y}h${w}v${h}h${-w}Z`],
  ['azure', `M${x} ${num(y + h * (1 - level))}h${w}v${num(h * level)}h${-w}Z`], ['ice', `M${num(x + w * 0.16)} ${num(y + h * (1 - level) + 0.5)}h${num(w * 0.24)}v${num(Math.max(0.3, h * level - 1))}h${num(-w * 0.24)}Z`],
]
/** Letreiro gravado na chapa. */
export const label = ([x, y]: Pt, text: string, size = 2.4, deg = 0) => `<text x="${num(x)}" y="${num(y)}" text-anchor="middle" font-size="${size}" font-weight="700" letter-spacing=".3" fill="#E3DEE8" transform="rotate(${deg} ${num(x)} ${num(y)})">${text}</text>`
export const cog = (c: Pt, r: number, teeth = 10) => path(Array.from({ length: teeth * 4 }, (_, k) => add(c, polar(k % 4 < 2 ? r : r * 0.8, ((k + 0.5) * 90) / teeth))))
const spinning = ([x, y]: Pt, seconds: number, body: string) => `<g>${STILL || !seconds ? '' : `<animateTransform attributeName="transform" type="rotate" values="0 ${num(x)} ${num(y)};360 ${num(x)} ${num(y)}" dur="${seconds}s" repeatCount="indefinite"/>`}${body}</g>`
/** Rotor de pás curvas numa carcaça redonda; seconds por volta, 0 parado. */
export const rotor = (c: Pt, r: number, seconds: number): Art[] => {
  const vane = (a: number) => `M${pt(add(c, polar(r * 0.3, a)))}Q${pt(add(c, polar(r * 0.66, a + 6)))} ${pt(add(c, polar(r * 0.8, a + 42)))}`
  return [
    ['ink', oval(c, r + 1)], ['panel', oval(c, r)], ['deep', oval(c, r * 0.86)],
    spinning(c, seconds, `<path d="${[0, 60, 120, 180, 240, 300].map(vane).join('')}" fill="none" stroke="#C9C2CF" stroke-width="${num(r * 0.17)}" stroke-linecap="round"/><path d="${[30, 150, 270].map(vane).join('')}" fill="none" stroke="#45BEFF" stroke-width="${num(r * 0.12)}" stroke-linecap="round"/>`),
    ['mid', oval(c, r * 0.3)], ['azure', oval(c, r * 0.15)],
  ]
}
/** Engrenagem que gira em volta de c. */
export const turningCog = (c: Pt, r: number, seconds: number, teeth = 10) => spinning(c, seconds, `<path d="${cog(c, r + 0.9, teeth)}" fill="#17171C"/><path d="${cog(c, r, teeth)}" fill="#8D8692"/><path d="${oval(c, r * 0.6)}" fill="#35323B"/><path d="${[0, 60, 120].map((a) => `M${pt(add(c, polar(r * 0.56, a)))}L${pt(add(c, polar(r * 0.56, a + 180)))}`).join('')}" stroke="#A8A2AE" stroke-width="${num(r * 0.12)}"/>`)
/** Braçadeira atravessada numa linha que corre no sentido deg. */
export const clamp = (c: Pt, deg: number, half: number): Mark[] => {
  const ps = [go(c, deg, -1.2, -half), go(c, deg, 1.2, -half), go(c, deg, 1.2, half), go(c, deg, -1.2, half)]
  return [['ink', path(ps.map((p) => go(p, angleOf(c, p), 0.7)))], ['panel', path(ps)], ['edge', line([ps[0], ps[3]])], ['bolt', `${pt(c)} .45`]]
}
/** Amortecedor de a até b: a camisa, a haste e os dois olhais. */
export const damper = (a: Pt, b: Pt, r: number): Mark[] => {
  const deg = angleOf(a, b)
  const m = lerp(a, b, 0.56)
  const bar = (p: Pt, q: Pt, w: number) => path([go(p, deg, 0, -w), go(q, deg, 0, -w), go(q, deg, 0, w), go(p, deg, 0, w)])
  return [
    ['ink', bar(a, go(m, deg, 1.4), r + 0.9) + bar(m, b, r * 0.45 + 0.8)], ['bone', bar(m, b, r * 0.45)], ['mid', bar(a, m, r)], ['panel', bar(a, m, r * 0.42)], ['mid', bar(go(m, deg, -0.8), go(m, deg, 1.2), r * 1.14)],
    ['edge', line([go(a, deg, 1, -r * 0.8), go(m, deg, -1, -r * 0.8)])], ['ink', oval(a, r * 0.95) + oval(b, r * 0.8)], bolts([a, b], Number((r * 0.5).toFixed(2))),
  ]
}
/** Garrafa de pressão de a até b: o corpo claro abaulado, as cintas e a válvula na ponta. */
export const bottle = (a: Pt, b: Pt, r: number): Mark[] => {
  const deg = angleOf(a, b)
  const f = (u: number, s: number) => go(lerp(a, b, u), deg, 0, s)
  const hull = (k: number) => `M${pt(f(0.14, -r * k))}L${pt(f(0.86, -r * k))}Q${pt(f(1 + 0.03 * k, -r * k))} ${pt(f(1 + 0.03 * k, 0))}Q${pt(f(1 + 0.03 * k, r * k))} ${pt(f(0.86, r * k))}L${pt(f(0.14, r * k))}Q${pt(f(-0.03 * k, r * k))} ${pt(f(-0.03 * k, 0))}Q${pt(f(-0.03 * k, -r * k))} ${pt(f(0.14, -r * k))}Z`
  const band = (u: number) => path([f(u, -r), f(u + 0.07, -r), f(u + 0.07, r), f(u, r)])
  return [
    ['ink', hull(1.24)], ['panel', hull(1)], ['shade', path([f(0.05, 0), f(0.95, 0), f(0.9, r * 0.9), f(0.1, r * 0.9)])], ['gun', band(0.2) + band(0.72)], ['edge', line([f(0.2, -r), f(0.2, r)]) + line([f(0.72, -r), f(0.72, r)])], ['rim', line([f(0.12, -r * 0.72), f(0.88, -r * 0.72)])],
    ['ink', path([f(1, -1.6), f(1.14, -1.6), f(1.14, 1.6), f(1, 1.6)])], ['mid', path([f(1.01, -1), f(1.12, -1), f(1.12, 1), f(1.01, 1)])],
  ]
}
