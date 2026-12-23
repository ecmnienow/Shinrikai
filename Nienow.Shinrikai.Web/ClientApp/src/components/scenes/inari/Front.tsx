import { add, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { DAWN } from './layout'
import { leaf, MOONLIT, RISING } from './ShrineShapes'
import { Lilies, Susuki } from './Verge'
import { lily, tussock } from './VergePlants'

/*
 * Primeiro plano, por cima da criatura: quase em contraluz, só com a beirada no luar. Emoldura os dois cantos de baixo;
 * no meio da estrada (x de 300 a 540), onde as patas pisam, não há nada.
 */

// Folíolo de kudzu: largo, de ponta curta. Devolve o contorno, a metade voltada para a lua e as nervuras.
type Leaflet = { body: string; half: string; veins: string }
const leaflet = (p: Pt, deg: number, r: number): Leaflet => {
  const on = (along: number, across: number) => add(add(p, polar(r * along, deg)), polar(r * across, deg + 90))
  const [tip, base] = [on(1.12, 0), pt(p)]
  const edge = (side: number) => `C${pt(on(0.02, 0.42 * side))} ${pt(on(0.42, 0.66 * side))} ${pt(on(0.72, 0.36 * side))}Q${pt(on(0.94, 0.16 * side))} ${pt(tip)}`
  const back = (side: number) => `Q${pt(on(0.94, 0.16 * side))} ${pt(on(0.72, 0.36 * side))}C${pt(on(0.42, 0.66 * side))} ${pt(on(0.02, 0.42 * side))} ${base}`
  // A metade acesa é a que olha para cima e para a direita.
  const up = Math.sin(((deg + 90) * Math.PI) / 180) - Math.cos(((deg + 90) * Math.PI) / 180) < 0 ? 1 : -1
  return {
    body: `M${base}${edge(1)}${back(-1)}Z`,
    half: `M${base}${edge(up)}L${base}Z`,
    veins: `M${base}L${pt(on(1, 0))}${[0.22, 0.42, 0.62].flatMap((u) => [-1, 1].map((v) => `M${pt(on(u, 0))}Q${pt(on(u + 0.12, 0.16 * v))} ${pt(on(u + 0.2, 0.34 * (1.2 - u * 0.6) * v))}`)).join('')}`,
  }
}
// A folha composta são três folíolos; rot é para onde aponta o do meio.
const KUDZU = ([
  [4, 322, 15, -60], [22, 330, 14, -112], [40, 325, 13, -38], [58, 333, 14, -96], [78, 328, 12, -58], [98, 334, 11, -120], [118, 331, 10, -52], [142, 335, 10, -98], [168, 333, 8, -60], [196, 336, 8, -110],
  [586, 336, 8, -70], [604, 332, 10, -120], [622, 335, 11, -62], [640, 328, 11, -104], [658, 333, 14, -58], [672, 322, 13, -128], [684, 332, 15, -92],
] as const).map(([x, y, r, rot], i) => {
  const parts = [-74, 74, 0].map((off) => leaflet(add([x, y], polar(off ? 0 : r * 0.34, rot)), rot + off + pick(i * 3 + off, -12, 12), r * (off ? 0.86 : 1)))
  return { deep: i % 3 === 0, body: parts.map((l) => l.body).join(''), half: parts.map((l) => l.half).join(''), veins: parts.map((l) => l.veins).join('') }
})
const kudzu = (deep: boolean, part: keyof Leaflet) => KUDZU.filter((k) => k.deep === deep).map((k) => k[part]).join('')
const VINES = 'M-4 320C20 334 44 318 70 328S130 326 160 332S200 330 232 338M690 314C674 332 656 322 640 332S606 326 580 338M-2 306C6 312 12 322 26 326M684 308C676 314 670 320 660 326'
// Gavinhas soltas nas pontas dos ramos.
const TENDRILS = 'M232 338C238 330 246 330 244 335C242 338 238 335 241 332M580 338C572 330 566 331 568 335C570 338 574 335 571 332M96 330C100 320 108 318 108 323C108 326 104 325 105 322'

// Flor de kudzu: o cacho em pé, com as flores abrindo de baixo para cima, do púrpura ao botão escuro.
const RACEMES = ([[50, 324, 21, -96], [130, 330, 14, -84], [648, 326, 15, -98]] as const).map(([x, y, h, deg], n) => samples(8).flatMap((u, i) => [-1, 1].map((side) => {
  const p = add(add([x, y], polar(h * (0.22 + u * 0.78), deg)), polar(side * (1 - u) * h * 0.13, deg + 90))
  const r = h * 0.075 * (1.25 - u * 0.8)
  return { open: u < 0.62, d: `M${pt(p)}Q${pt(add(p, polar(r * 1.6, deg + side * 60)))} ${pt(add(p, polar(r * 2, deg + side * 100 + pick(n * 20 + i, -14, 14))))}Q${pt(add(p, polar(r * 1.3, deg + side * 150)))} ${pt(p)}Z` }
})))
const petals = (open: boolean) => RACEMES.flat().filter((f) => f.open === open).map((f) => f.d).join('')

const LEFT_LILIES = ([[66, 336, 45], [80, 338, 38], [90, 336, 30]] as const).map(([x, y, h], i) => lily([x, y], h, 1.25, 300 + i * 23))
const RIGHT_LILIES = ([[676, 336, 36], [664, 338, 27]] as const).map(([x, y, h], i) => lily([x, y], h, 1.05, 400 + i * 19))

const INK = { blade: '#0A1020', rim: '#8FA5D8', plume: '#5B668C', silk: '#EEF2FF' }
const NEAR_SUSUKI = [
  { at: [8, 340] as Pt, h: 132, of: tussock(132, 13, 4, 3) },
  { at: [44, 344] as Pt, h: 92, of: tussock(92, 11, 3, 51) },
  { at: [692, 342] as Pt, h: 60, of: tussock(60, 11, 3, 77, -1) },
]
// Capim da beira de baixo: lâminas curtas, mais ralas perto do meio da estrada.
const GRASS = samples(70).map((u, i) => {
  const x = i % 3 ? 92 + u * 206 * pick(i + 3, 0.7, 1) : 584 + u * 62
  return leaf([x, 333], -90 + pick(i + 90, -42, 42), pick(i + 190, 7, 16), pick(i + 290, 0.5, 1))
})
// Orvalho da manhã, nas pontas das folhas.
const DEW: [number, number, number][] = [[17, 308, 1.2], [31, 316, 0.9], [49, 317, 1.1], [71, 322, 1], [90, 318, 0.8], [112, 324, 1], [150, 327, 0.8], [600, 325, 0.9], [629, 326, 1], [654, 321, 1.1], [667, 312, 1]]

/** Moldura da frente: susuki, kudzu e higanbana nos cantos, e a beira escura da estrada. */
export function Front({ s }: { s: number }) {
  const def = useDef()
  return (
    <g className="inari-front">
      <defs>
        <linearGradient id={def.id('inari-front-edge')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070A16" stopOpacity={0} />
          <stop offset="1" stopColor="#070A16" stopOpacity={0.8} />
        </linearGradient>
      </defs>
      <path d="M0 316H680V330H0Z" fill={def.url('inari-front-edge')} />
      {NEAR_SUSUKI.map((b) => <Susuki key={b.h} {...b} ink={INK} s={s} />)}
      <Lilies list={LEFT_LILIES} k={1.25} s={s} />
      <Lilies list={RIGHT_LILIES} k={1.05} s={s} />
      <path d={GRASS.join('')} fill="#080C1A" />
      <path d={GRASS.filter((_, i) => i % 3 === 0).join('')} transform="translate(0.5 0.4)" fill={MOONLIT} opacity={0.16} />
      <path d={VINES} fill="none" stroke="#0A0F1E" strokeWidth={1.6} strokeLinecap="round" />
      <path d={TENDRILS} fill="none" stroke="#3A4B70" strokeWidth={0.6} strokeLinecap="round" />
      {[true, false].map((deep) => (
        <g key={String(deep)}>
          <path d={kudzu(deep, 'body')} fill={deep ? '#090E1C' : '#0F182B'} />
          <path d={kudzu(deep, 'half')} fill={deep ? '#14203A' : '#213355'} />
          <path d={kudzu(deep, 'veins')} fill="none" stroke={deep ? '#2B3D63' : '#5A72A4'} strokeWidth={0.4} />
        </g>
      ))}
      <path d={petals(true)} fill="#7A3A86" />
      <path d={petals(false)} fill="#4A2458" />
      <path className="inari-dawn" d={kudzu(false, 'body') + kudzu(true, 'body')} fill="#4F5A36" opacity={DAWN[s] * 0.6} />
      <path className="inari-dawn" d={kudzu(false, 'veins')} fill="none" stroke={RISING} strokeWidth={0.4} opacity={DAWN[s] * 0.35} />
      <g className="inari-dawn" opacity={DAWN[s]}>
        {DEW.map(([x, y, r]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${r})`}>
            <path d="M0 -1.5C0.9 -0.5 1.1 0.1 1.1 0.5A1.1 1.1 0 0 1 -1.1 0.5C-1.1 0.1 -0.9 -0.5 0 -1.5Z" fill="#FFE6CC" opacity={0.75} />
            <circle cx={-0.35} cy={0.3} r={0.35} fill="#FFFFFF" />
          </g>
        ))}
      </g>
    </g>
  )
}
