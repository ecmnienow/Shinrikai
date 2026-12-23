import { blob, noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { join, pick, strip, tufts } from '../graveyard/layout'
import { DAWN } from './layout'
import { type Near, Smoke } from './ShrineKit'
import { leaf, MOONLIT, RISING, STONE } from './ShrineShapes'
import { Milestone } from './RoadMarker'
import { Verge } from './Verge'

/*
 * Estrada de terra batida, olhada de cima: a lua fica atrás da cena, então a beira de baixo de cada sulco e o alto de
 * cada pedra acendem, e as sombras vêm para a esquerda e para quem olha. As patas dela pisam em y 300.
 */

const EARTH = 'M-2 289C80 286 160 291 250 289C340 287 440 289 508 291C556 293.6 588 297 616 297C648 297 668 295 684 293V332H-2Z'

// Sulcos das rodas (altura, espessura): faixa sinuosa, funda em cima e com a borda de baixo no luar.
const wave = (y: number, seed: number) => (x: number) => y + Math.sin(x * 0.011 + seed) * 1.6 + (noise(Math.round(x / 24) + seed * 50) - 0.5) * 1.3
const along = (f: (x: number) => number, from = -4, to = 684) => samples(28).map((u): Pt => { const x = from + u * (to - from); return [x, f(x)] })
const smooth = (pts: Pt[]) => pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${num((pts[i][0] + p[0]) / 2)} ${num((pts[i][1] + p[1]) / 2)}`).join('')
const RUTS = ([[299.4, 1.7, 1], [315.4, 2.7, 4]] as const).map(([y, w, seed]) => {
  const [top, bottom] = [along(wave(y, seed)), along((x) => wave(y, seed)(x) + w * pick(Math.round(x / 24) + seed * 9, 0.7, 1.3))]
  return { bed: `M${pt(top[0])}${smooth(top)}L${pt(bottom[28])}${smooth([...bottom].reverse())}Z`, lip: `M${pt(bottom[0])}${smooth(bottom)}` }
})

// Textura da terra: riscos rasos, claros e escuros, que se deitam na direção da estrada.
const scratches = (seed: number, n: number) => samples(n).map((_, i) => {
  const y = 292 + noise(seed + i + 200) ** 0.8 * 34
  return `M${num(noise(seed + i) * 680)} ${num(y)}q${num(pick(seed + i + 400, 3, 9))} ${num(pick(seed + i + 500, -0.6, 0.6))} ${num(pick(seed + i + 400, 6, 18))} 0`
}).join('')
const GRAVEL = samples(46).map((_, i): [number, number, number] => [noise(i + 610) * 680, 294 + noise(i + 640) * 30, 0.4 + noise(i + 670) ** 3 * 1.3])
// Manchas largas de terra úmida e de terra seca.
const mottles = (seed: number) => samples(13).map((_, i) => blob([noise(seed + i) * 680, pick(seed + i + 30, 294, 320)], pick(seed + i + 60, 14, 44), pick(seed + i + 90, 1.2, 3.4), seed + i * 3, 0.6)).join('')
// Capim da faixa do meio, que as rodas não pisam: moitas desiguais, com falhas.
const STRIP = samples(30).map((u, i): [number, number, number] => [u * 690 - 6 + pick(i + 720, -11, 11), pick(i + 740, 307, 311), noise(i + 760)]).filter(([, , gap]) => gap > 0.22)
const meadow = (h: number, seed: number) => STRIP.map(([x, y, k], i) => tufts(x - 8 * k, x + 8 * k, y, Math.ceil(k * 4), h * (0.5 + k * 0.7), seed + i * 17)).join('')
const pebble = (dx: number, dy: number, kx: number, ky: number) => GRAVEL.map(([x, y, r]) => `M${num(x + dx - r * kx)} ${num(y + dy)}a${num(r * kx)} ${num(r * ky)} 0 1 0 ${num(r * kx * 2)} 0a${num(r * kx)} ${num(r * ky)} 0 1 0 ${num(-r * kx * 2)} 0Z`).join('')

// Pedras maiores: x, y, meia largura e altura; o topo é uma faceta clara.
const ROCKS = [[24, 306, 5, 3.6], [58, 324, 7, 4.6], [204, 311, 3.6, 2.6], [236, 325, 5, 3.4], [528, 303, 4.2, 3], [556, 325, 6, 4], [600, 319, 3.6, 2.6], [672, 309, 5, 3.6]]
const rocks = (part: 'body' | 'lit' | 'shadow') => ROCKS.map(([x, y, w, h]) => ({
  body: `M${x - w} ${y}L${num(x - w * 0.7)} ${num(y - h * 0.7)}L${num(x - w * 0.1)} ${num(y - h)}L${num(x + w * 0.6)} ${num(y - h * 0.8)}L${x + w} ${num(y - h * 0.1)}L${num(x + w * 0.4)} ${num(y + h * 0.2)}Z`,
  lit: `M${num(x - w * 0.7)} ${num(y - h * 0.7)}L${num(x - w * 0.1)} ${num(y - h)}L${num(x + w * 0.6)} ${num(y - h * 0.8)}L${x + w} ${num(y - h * 0.1)}L${num(x + w * 0.2)} ${num(y - h * 0.5)}Z`,
  shadow: `M${num(x - w * 2.4)} ${num(y + h * 0.5)}Q${x - w} ${num(y - h * 0.3)} ${x + w} ${y}Q${x} ${num(y + h * 0.7)} ${num(x - w * 2.4)} ${num(y + h * 0.5)}Z`,
})[part]).join('')

// Poças: centro e raios; ficam nos sulcos, fora de baixo da criatura.
const POOLS = [[50, 315.6, 26, 2.8], [186, 317, 30, 3], [566, 317, 30, 3.2], [650, 318, 18, 2.2]]
const POOL = POOLS.map(([x, y, rx, ry], i) => blob([x, y], rx, ry, i * 13 + 3, 0.34)).join('')
const RIPPLES = POOLS.map(([x, y, rx, ry]) => `M${num(x - rx * 0.6)} ${num(y - ry * 0.3)}h${num(rx * 0.5)}M${num(x - rx * 0.1)} ${num(y + ry * 0.3)}h${num(rx * 0.7)}M${num(x + rx * 0.2)} ${num(y - ry * 0.5)}h${num(rx * 0.3)}`).join('')

const FALLEN = samples(17).map((_, i) => ({ p: [i % 2 ? pick(i + 5, 4, 240) : pick(i + 5, 520, 676), pick(i + 45, 296, 322)] as Pt, deg: noise(i + 85) * 360, len: pick(i + 95, 3, 5) }))
const leaves = (tone: number) => FALLEN.filter((_, i) => i % 3 === tone).map(({ p, deg, len }) => leaf(p, deg, len, 1.1)).join('')

// Lajes do acesso, do portal até a estrada.
const PAVING = [[597, 628, 297.2, 299], [594, 632, 299.6, 301.8], [590, 637, 302.4, 305]].map(([a, b, y0, y1], i) => {
  const cut = a + (b - a) * pick(i + 3, 0.36, 0.66)
  return `M${a} ${y1}L${a + 1} ${y0}H${num(cut - 0.5)}L${num(cut - 0.7)} ${y1}ZM${num(cut + 0.5)} ${y0}H${b - 1}L${b} ${y1}H${num(cut + 0.4)}Z`
}).join('')

// Barranco da frente: a borda comida pela chuva, as raízes que ela descobriu e o capim que pende.
const LEDGE = 'M-2 324C30 322 60 326 96 324.6C140 323 170 327 220 325.4C290 323 350 327 420 325.6C490 324 530 327 580 325C620 323 650 325.6 684 324V332H-2Z'
const ROOTS = join([[34, 1], [122, -1], [214, 1], [572, -1], [640, 1]].map(([x, k]) => strip([[x, 323.6], [x + 6 * k, 327], [x + 15 * k, 326], [x + 26 * k, 331]], 2, 0.5)))

/** Marcas do fogo dela na terra: a mancha queimada, a cinza e as brasas, uma a mais por faixa de vida. */
const BURNS: [number, number, number, number][] = [[196, 304, 24, 3.2], [158, 311, 20, 3], [224, 321, 25, 3.2]]
const Burn = ({ of: [x, y, rx, ry], i, cold }: { of: [number, number, number, number]; i: number; cold: boolean }) => {
  const spots = samples(8).map((u, j): Pt => [x + (u - 0.5) * rx * 1.5, y + (noise(i * 20 + j) - 0.5) * ry * 1.3])
  return (
    <g>
      <path d={blob([x, y], rx * 1.12, ry * 1.2, i * 7 + 20, 0.5)} fill="#0A0A14" opacity={0.5} />
      <path d={blob([x, y], rx * 0.86, ry * 0.86, i * 7 + 60, 0.6)} fill="#08070E" opacity={0.85} />
      <path d={spots.map((p, j) => blob(p, pick(i + j, 1.4, 3.6), pick(i + j + 9, 0.4, 0.9), j * 5 + i, 0.5)).join('')} fill="#77798C" opacity={0.7} />
      <path d={tufts(x - rx, x + rx, y - ry * 0.6, 6, 4, i * 31 + 7)} stroke="#050509" strokeWidth={0.7} fill="none" />
      {!cold && (
        <g className="inari-ember" style={{ animationDelay: `${-i * 0.8}s` }}>
          <ellipse cx={x} cy={y} rx={rx * 0.9} ry={ry * 1.3} fill="#F0642A" opacity={0.16} />
          <path d={spots.filter((_, j) => j % 2 === 0).map((p, j) => blob([p[0] + 1.6, p[1] + 0.4], pick(j + i, 0.8, 1.7), 0.5, j + i, 0.4)).join('')} fill="#FF8A3C" />
          <path d={spots.filter((_, j) => j % 4 === 0).map(([a, b]) => `M${num(a + 1)} ${num(b + 0.3)}h1.4`).join('')} stroke="#FFE3A8" strokeWidth={0.5} strokeLinecap="round" />
        </g>
      )}
      {cold && i < 2 && <Smoke at={[x, y]} k={1.3} />}
    </g>
  )
}

const GROUND = (
  <g>
    <path d={mottles(800)} fill="#16151F" opacity={0.22} />
    <path d={mottles(900)} fill="#8A8799" opacity={0.1} />
    <path d={scratches(0, 80)} fill="none" stroke="#14131F" strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
    <path d={scratches(1000, 70)} fill="none" stroke="#8B8CA4" strokeWidth={0.35} strokeLinecap="round" opacity={0.4} />
    {RUTS.map(({ bed, lip }) => (
      <g key={lip}>
        <path d={bed} fill="#15141F" opacity={0.72} />
        <path d={lip} fill="none" stroke="#A3A6C0" strokeWidth={0.7} opacity={0.42} />
      </g>
    ))}
    <path d={STRIP.map(([x, y, k], i) => blob([x, y + 0.2], 12 * k, 1.5, i * 5 + 11, 0.6)).join('')} fill="#171D2A" opacity={0.7} />
    <path d={meadow(4.6, 501)} fill="none" stroke="#1C2636" strokeWidth={0.8} strokeLinecap="round" />
    <path d={meadow(3.8, 1601)} fill="none" stroke="#64799C" strokeWidth={0.4} strokeLinecap="round" opacity={0.65} />
    <path d={PAVING} fill="#4E5774" />
    <path d={PAVING} transform="translate(0 -0.5)" fill="none" stroke="#97A5CA" strokeWidth={0.35} opacity={0.7} />
    <path d={pebble(-0.7, 0.4, 1.2, 0.6)} fill="#0C0C16" opacity={0.6} />
    <path d={pebble(0, 0, 1, 0.5)} fill="#5C5D72" />
    <path d={pebble(0.15, -0.25, 0.6, 0.22)} fill="#9AA0BA" />
    <path d={rocks('shadow')} fill="#07070F" opacity={0.6} />
    <path d={rocks('body')} fill="#3C4258" />
    <path d={rocks('lit')} fill="#94A0C0" />
    {['#5A3A26', '#6E5A2C', '#3E2C2A'].map((c, i) => <path key={c} d={leaves(i)} fill={c} />)}
  </g>
)

/** Estrada de terra, com o barranco de trás, o marco e as marcas da luta. */
export function Road({ s, event }: Near) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('inari-road-earth')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A5768" />
          <stop offset=".4" stopColor="#403D4C" />
          <stop offset="1" stopColor="#1C1B28" />
        </linearGradient>
        <linearGradient id={def.id('inari-road-pool')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1B2750" />
          <stop offset="1" stopColor="#7E94CC" />
        </linearGradient>
        <linearGradient id={def.id('inari-road-sun')}>
          <stop offset="0" stopColor="#FFB878" stopOpacity={0.5} />
          <stop offset=".6" stopColor="#E89A78" stopOpacity={0.3} />
          <stop offset="1" stopColor="#B07A86" stopOpacity={0.22} />
        </linearGradient>
        <radialGradient id={def.id('inari-road-lamp')}>
          <stop offset="0" stopColor="#F09A4A" stopOpacity={0.4} />
          <stop offset="1" stopColor="#F09A4A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Verge s={s} />
      <path d={EARTH} fill={def.url('inari-road-earth')} />
      {GROUND}
      <path d={POOL} transform="translate(0 -0.6)" fill="#0A0C18" />
      <path d={POOL} fill={def.url('inari-road-pool')} />
      <path className="inari-dawn" d={POOL} fill="#FFC8A4" opacity={DAWN[s] * 0.75} />
      <path d={RIPPLES} stroke="#D6E0FF" strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
      <path className="inari-dawn" d="M560 315.4c2.6 -1.4 6 -1.2 8 0.2c-2.4 -0.6 -5.4 -0.6 -8 -0.2ZM558 317.4h11M561 318.6h6" fill="#F6F3DC" stroke="#F6F3DC" strokeWidth={0.5} strokeLinecap="round" opacity={(1 - DAWN[s]) * (0.95 - s * 0.25)} />
      <ellipse className="inari-dawn" cx={606} cy={302} rx={76} ry={12} fill={def.url('inari-road-lamp')} opacity={[1, 0.8, 0.55, 0.3, 0][s]} />
      {BURNS.slice(0, s).map((b, i) => <Burn key={i} of={b} i={i} cold={s === 4} />)}
      <path d={LEDGE} fill="#0E0E1A" />
      <path d="M-2 324C30 322 60 326 96 324.6C140 323 170 327 220 325.4C290 323 350 327 420 325.6C490 324 530 327 580 325C620 323 650 325.6 684 324" fill="none" stroke={MOONLIT} strokeWidth={0.5} opacity={0.3} />
      <path d={ROOTS.body} fill="#2C2630" />
      <path d={ROOTS.lit} fill={STONE.cut} opacity={0.6} />
      <path className="inari-dawn" d={EARTH} fill={def.url('inari-road-sun')} opacity={DAWN[s]} />
      <path className="inari-dawn" d={`${RUTS[0].lip}${RUTS[1].lip}`} fill="none" stroke={RISING} strokeWidth={0.7} opacity={DAWN[s] * 0.5} />
      {/* Ao amanhecer a névoa do arrozal transborda para a estrada. */}
      {s === 4 && <g className="inari-morning">{[[90, 287, 170, 9], [330, 289, 210, 7], [560, 293, 120, 6]].map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('inari-shrinehill-dew')} />)}</g>}
      <Milestone s={s} event={event} />
    </g>
  )
}
