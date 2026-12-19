import type { CSSProperties, ReactNode } from 'react'
import { at, blob, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { H, on, PALETTE, SHORE, SNOW, SNOW_SHADE, W, type Season } from './layout'
import { LOW_CLOUDS } from './Sky'
import { cloud, limb, pad, pine, type Pad } from './trees'

/**
 * O Kyōko-chi, o "lago espelho" do Kinkaku-ji. PondSurface é a água em si, pintada antes do reflexo do fundo: a cor
 * da estação, o céu refletido mais claro perto de quem olha, as manchas de brisa e o leito com as plantas submersas.
 * Pond vem por cima do reflexo: as ondulações, os brilhos, a linha da margem norte, as ilhas e pedras com os próprios
 * reflexos (Ashiwara-jima, a ilha dos juncos; Kame-shima, a tartaruga; Tsuru-shima, o grou; as pedras doadas pelos
 * daimyō, Hosokawa-ishi, Hatakeyama-ishi e Akamatsu-ishi, e a Kuzan-hakkai-seki, a pedra dos nove montes e oito mares),
 * o que boia em cada estação e os bichos da água.
 *
 * O que fica dentro de um grupo espelhado não anima sem parar (o filtro de ondulação teria de ser refeito a cada
 * quadro): as garças ficam imóveis na pedra, como ficam de verdade, e só carpas, aves na água e círculos se movem.
 */

// Profundidade na vista: 0 na margem norte, 1 na borda de baixo, perto de quem olha.
const depth = (y: number) => (y - SHORE) / (H - SHORE)
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Curva suave pelos pontos (curvas Q com controle em cada ponto, passando pelos meios); aberta, começa no primeiro e
// termina no último.
const smooth = (p: Pt[], closed = false) => closed
  ? `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
  : `M${pt(p[0])}${p.slice(1, -1).map((q, i) => `Q${pt(q)} ${pt(i === p.length - 3 ? p[p.length - 1] : mid(q, p[i + 2]))}`).join('')}`
// Espelha em torno da linha d'água wl.
const flip = (wl: number) => `matrix(1 0 0 -1 0 ${2 * wl})`
// Altura da polilinha p (x crescente) em x.
const yAt = (p: Pt[], x: number) => {
  const i = Math.max(1, p.findIndex(([px]) => px >= x))
  const [[x0, y0], [x1, y1]] = [p[i - 1], p[i]]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}
// Elipse pequena como trecho de caminho, para juntar centenas (pétalas, pontinhos) num só d.
const dot = ([x, y]: Pt, rx: number, ry = rx) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0`

// Cores próprias do lago, por estação (primavera, verão, outono, inverno).
const WATER_MID = ['#5C7C78', '#386A68', '#58706A', '#5E6C72']
const WEED = ['#4C6C36', '#3C6430', '#5A5C34', '#34443E']
const SOIL = ['#4E4636', '#403C2E', '#504232', '#4A4844']
const REED = ['#8CBC58', '#5E923C', '#B8985A', '#A89C80']
const PLUME = ['#A8946E', '#A8946E', '#B89A72', '#C4B8A0']
const AZALEA = ['#5E8C40', '#3E6E30', '#6A7034', '#5A5440']
const LILY_LEAF = ['#7A6E3C', '#3E7232', '#8C8034', '#5C6A4A']
const RIPPLE_DARK = ['#1E3028', '#16281E', '#2A2C20', '#1C282E']
const GLINT = [0.75, 1, 0.8, 0.4]
// Quanto as ilhas e pedras se espelham: no inverno a água mais escura e a neve na superfície turvam o reflexo.
const MIRROR = [0.5, 0.55, 0.55, 0.4]

/*
 * A água. O degradê vai da cor funda junto à margem norte (à sombra da mata) à cor clara perto de quem olha; por cima,
 * o céu refletido: pálido onde o reflexo do horizonte cai logo abaixo das serras espelhadas, mais azul perto da borda
 * de baixo, que espelha o alto do céu.
 */
/*
 * Reflexo das nuvens de cada estação, tirado das próprias nuvens do céu e espelhado na linha d'água: de cabeça para baixo,
 * a base chata e mais escura no alto e as bolotas pendendo dela, borradas pela ondulação. Só as baixas (abaixo de y 140)
 * caem dentro do quadro; as que ficam atrás dos morros e do pavilhão somem sob o reflexo deles.
 */
const cloudReflection = ([cx, cy]: Pt, w: number, h: number, seed: number, lumps = 6) => ({
  base: `M${num(cx - w / 2)} ${num(cy)}Q${num(cx)} ${num(cy - h * 0.04)} ${num(cx + w / 2)} ${num(cy)}v${num(h * 0.16)}H${num(cx - w / 2)}Z`,
  body: Array.from({ length: lumps }, (_, k) => {
    const fall = Math.sin(((k + 0.5) / lumps) * Math.PI)
    const x = cx - w / 2 + ((k + 0.5) / lumps) * w + (noise(seed + k) - 0.5) * w * 0.1
    return blob([x, cy + h * (0.12 + fall * 0.38)], (w / lumps) * (0.62 + noise(seed + k + 7) * 0.3), h * (0.18 + fall * 0.36), seed + k * 3, 0.3)
  }).join(''),
})
const LOW = 140
const CLOUD_REFLECTIONS = [0, 1, 2, 3].map((k) => [
  ...LOW_CLOUDS.heaps.filter(({ box, shown }) => shown[k] && box[1] > LOW).map(({ box: [x, base, w, h], shown }, i) =>
    ({ ...cloudReflection([x, 2 * SHORE - base], w, h, 8100 + i * 10, Math.max(3, Math.round(w / 30))), a: shown[k] })),
  ...LOW_CLOUDS.bands.filter(({ box, shown }) => shown[k] && box[2] > LOW).map(({ box: [x0, x1, y, h], shown }, i) =>
    ({ ...cloudReflection([(x0 + x1) / 2, 2 * SHORE - y - h / 2], x1 - x0, h, 8300 + i * 10, Math.max(3, Math.round((x1 - x0) / 40))), a: shown[k] })),
  ...LOW_CLOUDS.puffs.filter(({ shown }) => shown[k]).map(({ items, shown }, i) => ({
    base: '',
    body: items.filter(([, y]) => y > LOW).map(([x, y, rx, ry], j) => blob([x, 2 * SHORE - y], rx, ry, 8600 + i * 500 + j, 0.2)).join(''),
    a: shown[k],
  })),
])
const CLOUD_TONE = [
  { body: '#FBEEF2', base: '#D8C8D4', on: 0.45 },
  { body: '#FFFFFF', base: '#B4C2D2', on: 0.6 },
  { body: '#FFF0D6', base: '#D8C0A0', on: 0.42 },
  { body: '#E6EAEE', base: '#A8B0BA', on: 0.4 },
]
// Cor do céu que a água devolve mais perto de quem olha: rosada na primavera, azul fundo no verão, dourada no outono e
// chumbo no inverno.
const SKY_TINT = ['#F2C2D0', '#2A62B2', '#F0B45C', '#4A545E']
const TINT_ON = [0.32, 0.32, 0.34, 0.38]

// Manchas de brisa (kazanami), onde o vento encrespa a água e ela devolve mais céu, e faixas lisas entre elas, que
// espelham mais escuro; todas mais finas e juntas ao longe.
const lanes = (seed: number, count: number, thick: number) => Array.from({ length: count }, (_, k) => {
  const y = SHORE + 8 + noise(seed + k * 3.1) ** 1.4 * 272
  const d = depth(y)
  return blob([noise(seed + k * 7.7) * W, y], (60 + d * 240) * (0.6 + noise(seed + k) * 0.8), (0.8 + d * 6) * thick, seed + k * 13, 0.45)
}).join('')
const BREEZE = lanes(400, 18, 1)
const BREEZE_FINE = lanes(500, 30, 0.4)
const SLICKS = lanes(600, 12, 0.7)
// Leito raso perto de quem olha: tufos de plantas submersas (kuromo) e os fios que a corrente deita.
const WEED_BEDS = Array.from({ length: 11 }, (_, k) => blob([500 + noise(k * 5 + 1) * 700, 664 + noise(k * 3 + 2) * 50], 26 + noise(k + 8) * 50, 3 + noise(k + 9) * 5, k * 17 + 600, 0.55)).join('')
const WEED_STRANDS = Array.from({ length: 56 }, (_, k) => {
  const x = 480 + noise(k * 2.3 + 70) * 700
  const y = 650 + noise(k * 4.1 + 71) * 66
  const l = 8 + noise(k + 72) * 20
  return `M${num(x)} ${num(y)}q${num(l * 0.25)} ${num(-1.2 - depth(y) * 1.4)} ${num(l * 0.5)} 0t${num(l * 0.5)} 0`
}).join('')
// Fios que a corrente fraca balança devagar.
const WEED_SWAY = Array.from({ length: 24 }, (_, k) => {
  const x = 520 + noise(k * 3.7 + 90) * 640
  const y = 664 + noise(k * 2.9 + 91) * 50
  const l = 10 + noise(k + 92) * 16
  return `M${num(x)} ${num(y)}q${num(l * 0.25)} -2 ${num(l * 0.5)} 0t${num(l * 0.5)} 0`
}).join('')
// Rede de luz (cáusticas) que a ondulação projeta no fundo raso nos dias claros de verão.
const CAUSTICS = Array.from({ length: 30 }, (_, k) => {
  const x = 540 + noise(k + 6700) * 620
  const y = 676 + noise(k + 6701) * 40
  return `M${num(x)} ${num(y)}l${num(4 + noise(k + 6702) * 5)} ${num(-1 - noise(k + 6703))}l${num(4 + noise(k + 6704) * 4)} ${num(1.6)}l${num(-2 - noise(k + 6705) * 3)} ${num(2)}Z`
}).join('')
// Perto da margem da frente o fundo raso aparece: a laje clara de areia e as pedras submersas.
const SHELF = 'M0 600Q280 640 572 676L600 720H0Z'
const SUNKEN_STONES = Array.from({ length: 18 }, (_, k) => {
  const x = noise(k + 6100) * 1060
  const y = x < 560 ? 622 + x * 0.11 - noise(k + 6101) * 16 : 688 + noise(k + 6101) * 28
  return blob([x, y], 4 + depth(y) * 10 * (0.5 + noise(k + 6102)), 1.4 + depth(y) * 3, 6110 + k, 0.4)
}).join('')
// Pólen de pinheiro (matsu no kafun), que no fim da primavera junta uma película amarelada nas águas paradas: rente à
// margem norte, no remanso atrás da Ashiwara-jima e diante dela.
const POLLEN = [
  ...Array.from({ length: 11 }, (_, k) => blob([20 + k * 36 + noise(k + 640) * 20, 437 + noise(k + 641) * 12], 20 + noise(k + 642) * 22, 0.9 + noise(k + 643) * 1.4, 650 + k, 0.5)),
  ...Array.from({ length: 7 }, (_, k) => blob([100 + k * 56 + noise(k + 660) * 16, 503 + noise(k + 661) * 6], 18 + noise(k + 662) * 16, 1.2 + noise(k + 663), 670 + k, 0.5)),
  ...Array.from({ length: 5 }, (_, k) => blob([920 + k * 44, 437 + noise(k + 680) * 6], 18, 0.9, 690 + k, 0.5)),
].join('')

export function PondSurface({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-pond-water')} x1="0" y1={SHORE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.waterTop[s]} />
          <stop offset="0.45" stopColor={WATER_MID[s]} />
          <stop offset="1" stopColor={PALETTE.waterLow[s]} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-sky')} x1="0" y1={SHORE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.skyLow[s]} stopOpacity={0} />
          <stop offset="0.4" stopColor={PALETTE.skyLow[s]} stopOpacity={0.4} />
          <stop offset="0.7" stopColor={PALETTE.skyLow[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.skyTop[s]} stopOpacity={0.5} />
        </linearGradient>
        {/* Reflexo do horizonte: a névoa logo acima das serras cai na água logo abaixo do reflexo delas. */}
        <linearGradient id={def.id('kk-pond-horizon')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
          <stop offset="0.5" stopColor={PALETTE.haze[s]} stopOpacity={0.35} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-shade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0C1612" stopOpacity={0.55} />
          <stop offset="1" stopColor="#0C1612" stopOpacity={0} />
        </linearGradient>
        {/* A laje de areia clareia aos poucos para a margem, sem borda marcada. */}
        <linearGradient id={def.id('kk-pond-shelf')} x1="286" y1="612" x2="300" y2="690" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8C8A6A" stopOpacity={0} />
          <stop offset="1" stopColor="#8C8A6A" stopOpacity={0.24} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-tint')} x1="0" y1={SHORE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0.3" stopColor={SKY_TINT[s]} stopOpacity={0} />
          <stop offset="0.75" stopColor={SKY_TINT[s]} stopOpacity={TINT_ON[s] * 0.6} />
          <stop offset="1" stopColor={SKY_TINT[s]} stopOpacity={TINT_ON[s]} />
        </linearGradient>
        <filter id={def.id('kk-pond-soft')} x="-0.1" y="-0.5" width="1.2" height="2">
          <feGaussianBlur stdDeviation="2.4 1.4" />
        </filter>
        <radialGradient id={def.id('kk-pond-glare')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-pond-water')} />
      <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-pond-sky')} />
      <rect y={548} width={W} height={110} fill={def.url('kk-pond-horizon')} />
      <path d={SLICKS} fill={PALETTE.waterTop[s]} opacity={0.35} />
      <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-pond-tint')} />
      <g filter={def.url('kk-pond-soft')}>
        {CLOUD_REFLECTIONS.map((clouds, k) => (
          <g key={k} opacity={on(s, k as Season) * CLOUD_TONE[k].on}>
            {clouds.map(({ base, body, a }, i) => (
              <g key={i} opacity={a}>
                <path d={body} fill={CLOUD_TONE[k].body} />
                <path d={base} fill={CLOUD_TONE[k].base} />
              </g>
            ))}
          </g>
        ))}
      </g>
      <path d={BREEZE} fill={PALETTE.skyLow[s]} opacity={0.3} />
      <path d={BREEZE_FINE} fill={PALETTE.haze[s]} opacity={0.4} />
      {/* O céu claro do sul, atrás de quem olha, acende a água mais perto. */}
      <ellipse cx={900} cy={700} rx={420} ry={60} fill={def.url('kk-pond-glare')} />
      <path d={WEED_BEDS} fill={WEED[s]} opacity={0.3} />
      <path d={WEED_STRANDS} fill="none" stroke={WEED[s]} strokeWidth={1.1} strokeLinecap="round" opacity={0.4} />
      <path className="kk-pond-sway" d={WEED_SWAY} fill="none" stroke={WEED[s]} strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
      <path d={SHELF} fill={def.url('kk-pond-shelf')} />
      <path d={CAUSTICS} fill="none" stroke="#F4F4D8" strokeWidth={0.5} opacity={on(s, 1) * 0.3} />
      <path d={SUNKEN_STONES} fill={shade(PALETTE.rock[s], 0.62)} opacity={0.3} />
      <path d={SUNKEN_LEAVES} fill="#4A3A26" opacity={on(s, 2, 3) * 0.35} />
      {/* A sombra da mata da margem norte sobre a água. */}
      <rect y={SHORE} width={W} height={22} fill={def.url('kk-pond-shade')} />
      <path d={POLLEN} fill="#D8C664" opacity={on(s, 0) * 0.45} />
      {/* Verão: a água morna e rasa esverdeia com as algas. Inverno: fria, parada e mais escura. */}
      <rect y={SHORE} width={W} height={H - SHORE} fill="#3C6E36" opacity={on(s, 1) * 0.14} />
      <rect y={SHORE} width={W} height={H - SHORE} fill="#16222A" opacity={on(s, 3) * 0.3} />
    </g>
  )
}

/*
 * Ondulações por cima do reflexo: traços curvos em fileiras, os escuros devolvendo a mata e os claros o céu. Ao longe
 * são curtos, finos e juntos; perto, compridos e espaçados. Duas camadas derivam devagar com a brisa.
 */
const ripples = (seed: number, d0: number, d1: number, rows: number, per: number) => Array.from({ length: rows }, (_, r) => {
  const d = d0 + (d1 - d0) * ((r + noise(seed + r)) / rows) ** 1.3
  const y = SHORE + 2 + d * (H - SHORE - 2)
  const len = 4 + d * 44
  const bow = 0.2 + d * 1.4
  return Array.from({ length: per }, (_, k) => {
    const i = seed + r * 53 + k * 7
    const l = len * (0.4 + noise(i) * 0.9)
    return `M${num(noise(i + 1) * (W + 60) - 30)} ${num(y + (noise(i + 2) - 0.5) * 2 * (1 + d * 3))}q${num(l / 2)} ${num(noise(i + 3) < 0.5 ? bow : -bow)} ${num(l)} 0`
  }).join('')
}).join('')
const RIPPLES = [
  { dark: ripples(10, 0, 0.3, 26, 22), light: ripples(15, 0, 0.3, 22, 18), width: 0.5 },
  { dark: ripples(20, 0.3, 0.65, 16, 14), light: ripples(25, 0.3, 0.65, 14, 12), width: 0.9 },
  { dark: ripples(30, 0.65, 1, 10, 9), light: ripples(35, 0.65, 1, 9, 8), width: 1.4 },
]
const DRIFT = [ripples(50, 0.12, 1, 14, 8), ripples(60, 0.2, 1, 12, 7)]

function Ripples({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round" opacity={[1, 0.9, 1, 0.55][s]}>
      {RIPPLES.map(({ dark, light, width }) => (
        <g key={width} strokeWidth={width}>
          <path d={dark} stroke={RIPPLE_DARK[s]} opacity={0.45} />
          <path d={light} stroke={PALETTE.skyLow[s]} opacity={0.4} />
        </g>
      ))}
      {DRIFT.map((d, k) => <path key={k} className={`kk-pond-ripple${k ? ' b' : ''}`} d={d} stroke={PALETTE.haze[s]} strokeWidth={0.8 + k * 0.3} />)}
    </g>
  )
}

/*
 * Linha de contato da margem norte: a sombra fina onde a margem encontra a água, o fio claro do menisco logo abaixo,
 * interrompido pelas pedras, e as marolinhas que lambem a beira.
 */
const CONTACT_DARK = Array.from({ length: 42 }, (_, k) => `M${num(k * 27 + noise(k + 900) * 10)} ${num(SHORE + 0.6 + noise(k + 901) * 1.2)}h${num(12 + noise(k + 902) * 22)}`).join('')
const CONTACT_LIT = Array.from({ length: 50 }, (_, k) => `M${num(k * 22.6 + noise(k + 910) * 12)} ${num(SHORE + 2.6 + noise(k + 911) * 1.4)}h${num(3 + noise(k + 912) * 10)}`).join('')
const LAPS = Array.from({ length: 36 }, (_, k) => {
  const x = noise(k + 920) * 1120
  const y = SHORE + 4 + noise(k + 921) * 7
  const l = 3 + noise(k + 922) * 5
  return `M${num(x)} ${num(y)}q${num(l / 2)} -0.8 ${num(l)} 0`
}).join('')

/*
 * Pé da margem norte, onde a mata encontra a água (fora do trecho do pavilhão): a faixa molhada e escura do barranco logo
 * acima da linha d'água e o fio aceso do musgo em cima dela; as pedras do pé em duas fileiras, as de trás menores e
 * apagadas pelo ar, as da frente maiores e com o alto aceso; e na água rasa diante delas a sombra recortada das copas,
 * com os pingos de sol que passam entre as folhas.
 */
const NORTH_SPANS: Pt[] = [[-10, 578], [892, 1100]]
const inNorth = (x: number) => NORTH_SPANS.some(([a, b]) => x > a && x < b)
const northRun = (step: number, y: (x: number, k: number) => number) => NORTH_SPANS.map(([a, b], j) =>
  `M${Array.from({ length: Math.round((b - a) / step) + 1 }, (_, k): Pt => [a + k * step, y(a + k * step, j * 300 + k)]).map(pt).join('L')}`).join('')
const NORTH_WET = NORTH_SPANS.map(([a, b], j) => {
  const n = Math.round((b - a) / 8)
  const top = Array.from({ length: n + 1 }, (_, k): Pt => [a + (k * (b - a)) / n, SHORE - 1.2 - noise(j * 300 + k + 10010) * 1.4])
  return `M${top.map(pt).join('L')}L${num(b)} ${SHORE}L${num(a)} ${SHORE}Z`
}).join('')
const NORTH_LIP = northRun(8, (_, k) => SHORE - 2.4 - noise(k + 10010) * 1.4)
const footStones = (n: number, seed: number, y: number, r0: number, r1: number) => Array.from({ length: n }, (_, k) => {
  const x = noise(seed + k * 3) * W
  return { at: [x, y + noise(seed + k * 3 + 1) * 0.8] as Pt, r: r0 + noise(seed + k * 3 + 2) * (r1 - r0) }
}).filter(({ at: [x] }) => inNorth(x))
const FOOT_BACK = footStones(70, 10100, SHORE - 0.4, 0.8, 1.8)
const FOOT_FRONT = footStones(46, 10400, SHORE + 1, 1.4, 3)
const stoneBody = (st: { at: Pt; r: number }[]) => st.map(({ at: [x, y], r }, k) => `M${num(x - r)} ${num(y)}Q${num(x - r * 0.8)} ${num(y - r * 0.8)} ${num(x + (noise(k + 10700) - 0.5) * r * 0.4)} ${num(y - r * 0.85)}Q${num(x + r * 0.9)} ${num(y - r * 0.7)} ${num(x + r)} ${num(y)}Z`).join('')
const NORTH_FOOT = {
  back: stoneBody(FOOT_BACK),
  front: stoneBody(FOOT_FRONT),
  lit: FOOT_FRONT.map(({ at: [x, y], r }) => `M${num(x - r * 0.7)} ${num(y - r * 0.45)}Q${num(x - r * 0.3)} ${num(y - r * 0.9)} ${num(x + r * 0.2)} ${num(y - r * 0.8)}`).join(''),
  mirror: FOOT_FRONT.map(({ at: [x, y], r }) => dot([x, y + r * 0.3], r * 0.85, r * 0.3)).join(''),
}
const CANOPY_SHADE = NORTH_SPANS.flatMap(([a, b], j) => Array.from({ length: Math.round((b - a) / 22) }, (_, k) => {
  const x = a + (k + noise(j * 300 + k + 10800)) * 22
  return blob([x, SHORE + 3 + noise(j * 300 + k + 10801) * 5], 12 + noise(j * 300 + k + 10802) * 16, 1.6 + noise(j * 300 + k + 10803) * 2.4, j * 300 + k + 10804, 0.45)
})).join('')
const SUN_PINHOLES = Array.from({ length: 60 }, (_, k): Pt => [noise(k + 10900) * W, SHORE + 3 + noise(k + 10901) * 7])
  .filter(([x]) => inNorth(x)).map((c, k) => dot(c, 0.8 + noise(k + 10902) * 1.6, 0.25 + noise(k + 10903) * 0.3)).join('')
const CANOPY_ON = [0.22, 0.3, 0.24, 0.08]

function NorthFoot({ s }: { s: Season }) {
  return (
    <g>
      <path d={CANOPY_SHADE} fill="#0A1410" opacity={CANOPY_ON[s]} />
      <path d={SUN_PINHOLES} fill={PALETTE.light[s]} opacity={CANOPY_ON[s] * 1.2} />
      <path d={NORTH_WET} fill="#1A1810" opacity={[0.45, 0.5, 0.45, 0.3][s]} />
      <path d={NORTH_LIP} fill="none" stroke={PALETTE.moss[s]} strokeWidth={0.5} opacity={0.6 - on(s, 3) * 0.3} />
      <path d={NORTH_FOOT.back} fill={shade(PALETTE.rock[s], 0.75)} />
      <path d={NORTH_FOOT.back} fill={PALETTE.haze[s]} opacity={0.3} />
      <path d={NORTH_FOOT.mirror} fill="#0A1410" opacity={0.3} />
      <path d={NORTH_FOOT.front} fill={shade(PALETTE.rock[s], 0.85)} />
      <path d={NORTH_FOOT.lit} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={0.5} />
      <path d={NORTH_FOOT.front} fill={SNOW} opacity={on(s, 3) * 0.55} transform="translate(0 -0.3)" />
    </g>
  )
}

function Contact({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={CONTACT_DARK} stroke="#0E1812" strokeWidth={1.3} opacity={0.5} />
      <path d={CONTACT_LIT} stroke={PALETTE.skyLow[s]} strokeWidth={0.6} opacity={0.55} />
      <path d={LAPS} stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={0.35} />
    </g>
  )
}

/*
 * Pedras. O contorno é meia elipse irregular sobre a linha d'água, o topo puxado para o lado por lean; o sol vem do sul,
 * de trás de quem olha, então a face da frente fica clara, o lado leste na sombra e a borda de cima pega luz. Por cima,
 * fendas, musgo nas partes altas, a faixa molhada rente à água e, no inverno, a capa de neve que afina pelos lados.
 */
type Rock = { at: Pt; w: number; h: number; lean: number; seed: number }
const outline = ({ at: [x, wl], w, h, lean, seed }: Rock) => Array.from({ length: 9 }, (_, i): Pt => {
  const up = Math.sin(Math.PI * (1 - i / 8))
  const k = 0.84 + noise(seed + i) * 0.3
  return [x + Math.cos(Math.PI * (1 - i / 8)) * (w / 2) * (i % 8 ? k : 1) + lean * h * up * up, wl - up * h * k]
})
const rockArt = (r: Rock) => {
  const p = outline(r)
  const { at: [x, wl], w, h, lean, seed } = r
  const top = p[4]
  return {
    body: `${smooth(p)}Z`,
    shade: `${smooth(p.slice(4))}L${num(x + w * 0.16)} ${num(wl)}Q${num(x + w * 0.04 + lean * h * 0.4)} ${num(wl - h * 0.5)} ${pt(top)}Z`,
    rim: smooth(p.slice(1, 6)),
    cracks: Array.from({ length: Math.max(1, Math.round(w / 10)) }, (_, k) => {
      const cx = x + (noise(seed + k * 5 + 50) - 0.5) * w * 0.6 + lean * h * 0.5
      return `M${num(cx)} ${num(wl - h * (0.6 + noise(seed + k + 51) * 0.3))}q${num((noise(seed + k + 52) - 0.5) * 3)} ${num(h * 0.2)} ${num((noise(seed + k + 53) - 0.5) * 4)} ${num(h * (0.3 + noise(seed + k + 54) * 0.25))}`
    }).join(''),
    moss: [0, 1].map((k) => blob([top[0] + (noise(seed + k + 60) - 0.5) * w * 0.4, top[1] + h * (0.12 + k * 0.1)], w * (0.14 + noise(seed + k + 61) * 0.1), h * 0.07 + 0.5, seed + k + 62, 0.6)).join(''),
    // Grão da pedra: pontinhos espalhados pela face.
    grain: Array.from({ length: Math.round((w * h) / 18) + 2 }, (_, k) => {
      const [px, py] = p[1 + Math.floor(noise(seed + k + 90) * 7)]
      const f = noise(seed + k + 91) * 0.85
      return dot([px + (x + lean * h * 0.4 - px) * f, py + (wl - py) * f * 0.9], 0.25 + noise(seed + k + 92) * 0.35, 0.2)
    }).join(''),
    // Liquens claros na face da frente, entre o topo e o meio da pedra.
    lichen: Array.from({ length: Math.round(w / 4) + 1 }, (_, k) => {
      const [px, py] = p[1 + Math.floor(noise(seed + k + 70) * 7)]
      const f = 0.25 + noise(seed + k + 71) * 0.5
      return dot([px + (x + lean * h * 0.5 - px) * f, py + (wl - h * 0.4 - py) * f], 0.4 + noise(seed + k + 72) * 0.6, 0.3 + noise(seed + k + 73) * 0.3)
    }).join(''),
    // Tufos de capim e samambaia miúda que brotam nas fendas do alto.
    tufts: [3, 5].map((j, k) => {
      const [px, py] = p[j]
      const [tx, ty] = [px + (x - px) * 0.2, py + h * 0.12]
      return noise(seed + k + 80) < 0.5 || h < 8 ? '' : `M${num(tx)} ${num(ty)}l-1.2 -2M${num(tx)} ${num(ty)}l0 -2.6M${num(tx)} ${num(ty)}l1.2 -2M${num(tx)} ${num(ty)}l2 -1`
    }).join(''),
    foot: `M${pt(p[0])}L${pt(p[8])}`,
    // Logo abaixo da pedra a água fica escura (a pedra corta o céu que ela espelharia) e devolve a base da pedra, curta,
    // de cabeça para baixo e cortada por um fio claro de ondinha.
    contact: dot([x + lean * h * 0.15, wl + 0.8 + h * 0.06], w * 0.58, 0.9 + h * 0.08),
    reflect: `${smooth(p.map(([px, py]): Pt => [px, wl + (wl - py) * 0.38]))}Z`,
    reflectCut: `M${num(x - w * 0.42)} ${num(wl + h * 0.2 + 0.4)}h${num(w * 0.3)}M${num(x + w * 0.05)} ${num(wl + h * 0.26 + 0.5)}h${num(w * 0.32)}`,
    // Menisco: o fio claro onde a água sobe um nada na pedra, logo abaixo da faixa molhada.
    meniscus: `M${num(p[0][0] - 1.5)} ${num(wl + 1.8)}q${num(w / 2 + 1.5)} ${num(0.5 + h * 0.02)} ${num(w + 3)} 0`,
    snow: smooth([
      ...p.slice(1, 8).map(([px, py]): Pt => [px, py - 1]),
      ...p.slice(1, 8).reverse().map(([px, py], j): Pt => [px, py + 0.6 + Math.min(h * 0.3, 3) * Math.sin((Math.PI * (j + 1)) / 8) ** 2 * (0.6 + noise(seed + j + 40) * 0.6)]),
    ], true),
  }
}
type RockArt = ReturnType<typeof rockArt>
// Várias pedras pintadas juntas, campo a campo.
const merge = (arts: RockArt[]) => Object.fromEntries(Object.keys(arts[0]).map((k) => [k, arts.map((a) => a[k as keyof RockArt]).join('')])) as RockArt

function Stone({ art, s }: { art: RockArt; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={art.body} fill={PALETTE.rock[s]} />
      <path d={art.body} fill={def.url('kk-pond-rock-volume')} />
      <path d={art.shade} fill={shade(PALETTE.rock[s], 0.68)} />
      <path d={art.cracks} fill="none" stroke={shade(PALETTE.rock[s], 0.48)} strokeWidth={0.6} strokeLinecap="round" />
      <path d={art.rim} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.9} opacity={0.4} />
      <path d={art.grain} fill={shade(PALETTE.rock[s], 0.55)} opacity={0.6} />
      <path d={art.lichen} fill="#C4CCAC" opacity={0.45} />
      <path d={art.moss} fill={PALETTE.moss[s]} opacity={0.85 - on(s, 3) * 0.4} />
      <path d={art.tufts} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.5} strokeLinecap="round" />
      <path d={art.reflect} fill={shade(PALETTE.rock[s], 0.5)} opacity={0.42} />
      <path d={art.reflectCut} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.35} strokeLinecap="round" opacity={0.5} />
      <path d={art.contact} fill="#0A1410" opacity={0.3} />
      <path d={art.foot} stroke="#16201C" strokeWidth={2.4} opacity={0.4} />
      <path d={art.meniscus} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} opacity={0.55} />
      <g opacity={on(s, 3)}>
        <path d={art.snow} fill={SNOW} />
        <path d={art.snow} fill="none" stroke={SNOW_SHADE} strokeWidth={0.5} />
      </g>
    </g>
  )
}

/*
 * Pinheiros-negros podados (kuromatsu) de trees.ts, em camadas pintadas de uma vez por grupo: a madeira, as almofadas
 * de agulhas, a sombra embaixo de cada uma, o lado de cima pego pela luz, os tufos de agulhas, os brotos novos
 * (midori) que despontam eretos na primavera e a neve que assenta por cima no inverno.
 */
type Tree = { trunk: string; branches: string; pads: Pad[] }
const mix = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
// Anéis do tronco lidos do contorno do limb (um lado ida, o outro volta): pares [esquerda, direita] da base à ponta.
const rings = (d: string) => d.split('M').filter(Boolean).map((part) => {
  const n = (part.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
  const p = Array.from({ length: n.length / 2 }, (_, i): Pt => [n[2 * i], n[2 * i + 1]])
  return Array.from({ length: p.length / 2 }, (_, i): [Pt, Pt] => p[i][0] < p[p.length - 1 - i][0] ? [p[i], p[p.length - 1 - i]] : [p[p.length - 1 - i], p[i]])
})
/*
 * Casca do kuromatsu em placas (kikkō, de casco de tartaruga): rachaduras atravessadas, alternando o lado, ligadas por
 * fendas no comprido; e a faixa de luz do lado esquerdo do tronco.
 */
const barkArt = (trees: Tree[]) => {
  const all = trees.flatMap((t) => rings(t.trunk))
  return {
    plates: all.flatMap((ring, r) => ring.slice(0, -1).flatMap(([l0, r0], i) => [0, 1, 2].map((j) => {
      const [l, rt] = [mix(l0, ring[i + 1][0], (j + 0.5) / 3), mix(r0, ring[i + 1][1], (j + 0.5) / 3)]
      if (Math.hypot(rt[0] - l[0], rt[1] - l[1]) < 1.8 || noise(r * 50 + i * 3 + j + 7450) < 0.3) return ''
      const f = noise(r * 50 + i * 3 + j + 7400) * 0.2
      const [a, b] = (i + j) % 2 ? [mix(l, rt, 0.12), mix(l, rt, 0.5 + f)] : [mix(l, rt, 0.45 - f), mix(l, rt, 0.88)]
      const [mx, my] = mix(a, b, 0.5)
      const c = 0.3 + noise(r * 50 + i * 3 + j + 7500) * 0.4
      return `M${pt(a)}Q${num(mx)} ${num(my + 0.8)} ${pt(b)}M${pt(mix(l, rt, c))}L${pt(mix(mix(l0, r0, c), mix(ring[i + 1][0], ring[i + 1][1], c), (j + 1) / 3))}`
    }))).join(''),
    lit: all.map((ring) => `M${ring.map(([l, rt]) => pt(mix(l, rt, 0.22))).join('L')}`).join(''),
  }
}
const pineLayers = (trees: Tree[]) => {
  const pads = trees.flatMap((t) => t.pads)
  return {
    wood: trees.map((t) => t.trunk + t.branches).join(''),
    bark: barkArt(trees),
    pads: pads.map((p) => pad(p.at, p.rx, p.ry, p.seed)).join(''),
    under: pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.7)} ${num(x + rx)} ${num(y)}Q${num(x)} ${num(y + ry * 0.1)} ${num(x - rx)} ${num(y)}Z`).join(''),
    lit: pads.map(({ at: [x, y], rx, ry, seed }) => pad([x - rx * 0.1, y - ry * 0.6], rx * 0.7, ry * 0.62, seed)).join(''),
    tufts: pads.map(({ at: [x, y], rx, ry, seed }) => Array.from({ length: Math.round(rx / 3) + 2 }, (_, k) => {
      const tx = x + (noise(seed + k * 5) - 0.5) * rx * 1.5
      const ty = y - ry * (0.2 + noise(seed + k * 9) * 0.9)
      return `M${num(tx)} ${num(ty)}l${num(-ry * 0.3)} ${num(ry * 0.45)}M${num(tx)} ${num(ty)}l${num(ry * 0.3)} ${num(ry * 0.45)}`
    }).join('')).join(''),
    candles: pads.map(({ at: [x, y], rx, ry, seed }) => Array.from({ length: 2 + Math.round(rx / 6) }, (_, k) =>
      `M${num(x + (noise(seed + k * 11) - 0.5) * rx * 1.2)} ${num(y - ry * (1 + noise(seed + k * 13) * 0.3))}v${num(-ry * 0.7)}`).join('')).join(''),
    snow: pads.map(({ at: [x, y], rx, ry, seed }) => pad([x, y - ry * 0.7], rx * 0.9, ry * 0.55, seed)).join(''),
    snowLine: pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx * 0.85)} ${num(y - ry * 0.6)}Q${num(x)} ${num(y - ry * 0.25)} ${num(x + rx * 0.85)} ${num(y - ry * 0.6)}`).join(''),
    // Barriga escura de cada almofada, onde a luz do alto não chega.
    belly: pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx * 0.95)} ${num(y - ry * 0.1)}Q${num(x)} ${num(y + ry * 0.6)} ${num(x + rx * 0.95)} ${num(y - ry * 0.1)}Q${num(x)} ${num(y - ry * 0.55)} ${num(x - rx * 0.95)} ${num(y - ry * 0.1)}Z`).join(''),
    // O alto das bolotas, onde o sol bate em cheio.
    crown: pads.map(({ at: [x, y], rx, ry, seed }) => pad([x - rx * 0.18, y - ry * 0.95], rx * 0.42, ry * 0.42, seed + 9)).join(''),
    // Agulhas soltas na borda: espetam para fora em leque no alto e pendem curtas embaixo.
    fringe: pads.map(({ at: [x, y], rx, ry, seed }) => {
      const n = Math.round(rx / 1.6) + 6
      const m = Math.round(rx / 3) + 1
      return Array.from({ length: n }, (_, k) => {
        const a = Math.PI * (1 + k / (n - 1))
        const l = ry * (0.35 + noise(seed + k * 3) * 0.3)
        return `M${num(x + Math.cos(a) * rx * 0.96)} ${num(y - ry * 0.3 + Math.sin(a) * ry * 1.05)}l${num(Math.cos(a) * l)} ${num(Math.sin(a) * l * 0.8)}`
      }).join('') + Array.from({ length: m }, (_, k) =>
        `M${num(x - rx * 0.8 + (k + noise(seed + k)) * ((rx * 1.6) / m))} ${num(y + ry * 0.15)}l${num((noise(seed + k + 5) - 0.5) * 1.2)} ${num(ry * 0.35)}`).join('')
    }).join(''),
    // Neve com corpo: os torrões que transbordam nas pontas, o brilho no alto e a sombra azulada embaixo da capa.
    snowDrips: pads.map(({ at: [x, y], rx, ry, seed }) => [-1, 1].map((side) => blob([x + side * rx * (0.78 + noise(seed + side + 20) * 0.12), y - ry * 0.45], rx * 0.14, ry * 0.32, seed + side + 30, 0.4)).join('')).join(''),
    snowLit: pads.map(({ at: [x, y], rx, ry, seed }) => pad([x - rx * 0.15, y - ry * 1.05], rx * 0.55, ry * 0.3, seed)).join(''),
    snowBelly: pads.map(({ at: [x, y], rx, ry }) => `M${num(x - rx * 0.88)} ${num(y - ry * 0.62)}Q${num(x)} ${num(y - ry * 0.2)} ${num(x + rx * 0.88)} ${num(y - ry * 0.62)}Q${num(x)} ${num(y - ry * 0.45)} ${num(x - rx * 0.88)} ${num(y - ry * 0.62)}Z`).join(''),
  }
}
type PineArt = ReturnType<typeof pineLayers>
// Sombra das almofadas no chão da ilha: o sol alto do sul joga cada uma um pouco para trás do pé dela. Só as que caem
// sobre a ilha; as de fora sombreiam a água (IslandShadows).
const padShade = (trees: Tree[], top: Pt[]) => trees.flatMap((t) => t.pads)
  .filter(({ at: [x] }) => x > top[0][0] + 6 && x < top[top.length - 1][0] - 6)
  .map(({ at: [x], rx, seed }) => blob([x + 3, yAt(top, x + 3) + 2.4], rx * 0.75, 1.6 + rx * 0.08, seed + 40, 0.35))
  .join('')

function Pines({ art, s, bark }: { art: PineArt; s: Season; bark?: string }) {
  return (
    <g>
      <path d={art.wood} fill={bark ?? PALETTE.bark[s]} />
      <path d={art.bark.lit} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.28} />
      <path d={art.bark.plates} fill="none" stroke={shade(bark ?? PALETTE.bark[s], 0.55)} strokeWidth={0.4} strokeLinecap="round" />
      <path d={art.pads} fill={PALETTE.pine[s]} />
      <path d={art.belly} fill="#0C1610" opacity={0.28} />
      <path d={art.under} fill="#101A14" opacity={0.35} />
      <path d={art.fringe} fill="none" stroke={shade(PALETTE.pine[s], 0.75)} strokeWidth={0.45} strokeLinecap="round" />
      <path d={art.lit} fill={PALETTE.pineLight[s]} opacity={0.5} />
      <path d={art.crown} fill={PALETTE.light[s]} opacity={0.3 - on(s, 3) * 0.15} />
      {/* No outono as agulhas velhas de dentro amarelam antes de cair (e o jardineiro as arranca no inverno). */}
      <path d={art.tufts} fill="none" stroke="#C8A646" strokeWidth={0.7} opacity={on(s, 2) * 0.7} />
      <path d={art.tufts} fill="none" stroke={shade(PALETTE.pine[s], 0.62)} strokeWidth={0.5} opacity={0.6} />
      <path d={art.candles} fill="none" stroke="#D6E296" strokeWidth={1} strokeLinecap="round" opacity={on(s, 0)} />
      <g opacity={on(s, 3)}>
        <path d={art.snow} fill={SNOW} />
        <path d={art.snowDrips} fill={SNOW} />
        <path d={art.snowBelly} fill={SNOW_SHADE} opacity={0.75} />
        <path d={art.snowLit} fill="#FFFFFF" opacity={0.85} />
        <path d={art.snowLine} fill="none" stroke={SNOW_SHADE} strokeWidth={0.6} />
      </g>
    </g>
  )
}

/*
 * Arbustos podados em bola (karikomi) de azaleia, que florescem em rosa no fim da primavera; e o bordo miúdo da ponta
 * da ilha, que fica vermelho no outono e sem folhas no inverno, com os galhos à mostra.
 */
type Bush = [number, number, number, number, number]
const shrubArt = (bushes: Bush[]) => ({
  body: bushes.map(([x, y, rx, ry, seed]) => cloud([x, y], rx, ry, seed, 6)).join(''),
  lit: bushes.map(([x, y, rx, ry, seed]) => cloud([x - rx * 0.15, y - ry * 0.35], rx * 0.6, ry * 0.5, seed + 1, 5)).join(''),
  snow: bushes.map(([x, y, rx, ry, seed]) => cloud([x, y - ry * 0.6], rx * 0.8, ry * 0.4, seed + 2, 5)).join(''),
  blooms: bushes.flatMap(([x, y, rx, ry, seed]) => Array.from({ length: Math.round(rx * 1.4) }, (_, k) => {
    const [dx, dy] = polar(rx * 0.85 * Math.sqrt(noise(seed + k * 3)), -180 * noise(seed + k * 7))
    return dot([x + dx, y + dy * (ry / rx) * 0.9], 0.9 + noise(seed + k) * 0.5, 0.7)
  })).join(''),
})
type ShrubArt = ReturnType<typeof shrubArt>

function Shrubs({ art, s }: { art: ShrubArt; s: Season }) {
  return (
    <g>
      <path d={art.body} fill={AZALEA[s]} />
      <path d={art.lit} fill={PALETTE.light[s]} opacity={0.18} />
      <path d={art.blooms} fill="#E2609A" opacity={on(s, 0)} />
      <path d={art.blooms} fill="#F4A0C2" opacity={on(s, 0) * 0.6} transform="translate(-0.4 -0.5)" />
      <path d={art.snow} fill={SNOW} opacity={on(s, 3)} />
    </g>
  )
}

/*
 * Juncos (ashi), que dão nome à Ashiwara-jima: hastes, folhas em fita que pendem para um lado e as panículas de
 * sementes do outono e do inverno, com a neve nelas. Na primavera os velhos já foram cortados: sobram tocos e os
 * brotos verdes que saem da água.
 */
const reedArt = (x0: number, x1: number, base: number, h: number, count: number, seed: number) => {
  const art = { stems: '', blades: '', plumes: '', snow: '', shoots: '', stubs: '' }
  for (let k = 0; k < count; k++) {
    const x = x0 + (x1 - x0) * noise(seed + k)
    const y = base + noise(seed + k * 3) * 2.4
    const hh = h * (0.55 + noise(seed + k * 5) * 0.55)
    const bend = (noise(seed + k * 7) - 0.35) * hh * 0.3
    const dir = noise(seed + k * 9) < 0.6 ? 1 : -1
    const top: Pt = [x + bend, y - hh]
    art.stems += `M${num(x)} ${num(y)}Q${num(x + bend * 0.15)} ${num(y - hh * 0.6)} ${pt(top)}`
    for (const t of [0.3, 0.55]) {
      const l = hh * (0.35 + noise(seed + k + t * 10) * 0.2)
      art.blades += `M${num(x + bend * t * t)} ${num(y - hh * t)}q${num(dir * l * 0.5)} ${num(-l * 0.35)} ${num(dir * l)} ${num(l * 0.15)}`
    }
    art.plumes += `M${pt(top)}c${num(dir * 1.5)} 0 ${num(dir * 3)} 1.6 ${num(dir * 3.4)} 4.6M${pt(top)}c${num(dir * 0.8)} 0.6 ${num(dir * 1.6)} 2.4 ${num(dir * 1.6)} 5.4M${pt(top)}l${num(-dir * 0.4)} 3`
    art.snow += `M${num(top[0] - 0.6)} ${num(top[1] + 0.6)}l${num(dir * 2.4)} 0.6`
    art.shoots += `M${num(x)} ${num(y)}l${num(bend * 0.2)} ${num(-hh * (0.25 + noise(seed + k * 11) * 0.15))}`
    art.stubs += `M${num(x + 0.8)} ${num(y)}v${num(-1.4 - noise(seed + k * 13) * 2)}`
  }
  return art
}
type ReedArt = ReturnType<typeof reedArt>

function Reeds({ art, s }: { art: ReedArt; s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <g opacity={1 - on(s, 0)}>
        <path d={art.stems} stroke={REED[s]} strokeWidth={0.7} />
        <path d={art.blades} stroke={shade(REED[s], 0.82)} strokeWidth={1} />
        <path d={art.plumes} stroke={PLUME[s]} strokeWidth={0.8} opacity={on(s, 2, 3)} />
        <path d={art.snow} stroke={SNOW} strokeWidth={1.2} opacity={on(s, 3)} />
      </g>
      <path d={art.stubs} stroke="#9A8A64" strokeWidth={0.8} opacity={on(s, 0)} />
      <path d={art.shoots} stroke={REED[0]} strokeWidth={0.9} opacity={on(s, 0)} />
    </g>
  )
}

// Ponto sorteado numa faixa de terra, entre as polilinhas top e edge (x crescente), de x0 a x1.
const bandPoint = (top: Pt[], edge: Pt[], x0: number, x1: number, i: number): Pt => {
  const x = x0 + noise(i * 1.7) * (x1 - x0)
  const y0 = yAt(top, x)
  return [x, y0 + 0.8 + (yAt(edge, x) - y0 - 0.8) * noise(i * 2.3)]
}
// Pontinhos de capim e musgo espalhados na faixa, em dois tons.
const speckles = (top: Pt[], edge: Pt[], x0: number, x1: number, count: number, seed: number) => [0, 1].map((tone) => Array.from({ length: count }, (_, k) => {
  const i = seed + tone * 1000 + k
  return `M${pt(bandPoint(top, edge, x0, x1, i))}l${num(0.6 + noise(i * 3.1))} ${num(-0.6 - noise(i * 4.3))}`
}).join(''))
// O que cai no chão da ilha: pétalas na primavera, folhas no outono.
const litter = (top: Pt[], edge: Pt[], x0: number, x1: number, count: number, seed: number) =>
  Array.from({ length: count }, (_, k) => dot(bandPoint(top, edge, x0, x1, seed + k), 0.7 + noise(seed + k * 3) * 0.6, 0.4)).join('')
// Neve do chão da ilha em manto, com as falhas onde o musgo aparece e a borda da frente recortada.
const snowCover = (top: Pt[], edge: Pt[], seed: number) => ({
  cover: `${smooth(top.map(([x, y]): Pt => [x, y - 1.2]))}${[...edge].reverse().map(([x, y], k) => `L${num(x)} ${num(y + 0.4 - noise(seed + k) * 1.6)}`).join('')}Z`,
  holes: Array.from({ length: Math.round((edge[edge.length - 1][0] - edge[0][0]) / 18) }, (_, k) => blob(bandPoint(top, edge, edge[0][0] + 6, edge[edge.length - 1][0] - 6, seed + k * 5), 2 + noise(seed + k) * 4, 0.6 + noise(seed + k + 1) * 0.8, seed + k, 0.5)).join(''),
})
// Almofadas de musgo (koke) com o lado de cima claro e a sombrinha embaixo, que dão relevo ao chão das ilhas.
const cushions = (top: Pt[], edge: Pt[], x0: number, x1: number, count: number, seed: number) => {
  const all = Array.from({ length: count }, (_, k) => ({ at: bandPoint(top, edge, x0, x1, seed + k * 7), r: 1.6 + noise(seed + k) * 3 }))
  return {
    body: all.map(({ at, r }, k) => blob(at, r, r * 0.42, seed + k, 0.4)).join(''),
    lit: all.map(({ at: [x, y], r }) => `M${num(x - r * 0.7)} ${num(y - r * 0.12)}q${num(r * 0.7)} ${num(-r * 0.4)} ${num(r * 1.4)} 0`).join(''),
  }
}
// Face de terra entre o chão e a água: veios da terra e pontas de raiz que aparecem nela.
// Rente à água, a franja de alga (aonori) que a água lambe e, no inverno, os pingentes de gelo (tsurara) que descem da
// beira do musgo.
const faceArt = (edge: Pt[], water: Pt[], seed: number) => {
  const [x0, x1] = [edge[0][0] + 4, edge[edge.length - 1][0] - 4]
  const up = [...water].reverse()
  const along = (count: number, salt: number, draw: (x: number, top: number, low: number, i: number) => string) =>
    Array.from({ length: count }, (_, k) => {
      const i = seed + salt + k * 3
      const x = x0 + ((k + noise(i)) / count) * (x1 - x0)
      return draw(x, yAt(edge, x), yAt(up, x), i)
    }).join('')
  const n = Math.round((x1 - x0) / 8)
  return {
    lines: along(n, 0, (x, top, low, i) => noise(i + 2) < 0.55
      ? `M${num(x)} ${num(top + (low - top) * (0.3 + noise(i + 1) * 0.4))}h${num(3 + noise(i + 3) * 5)}`
      : `M${num(x)} ${num(top + 0.5)}q1 1.5 0.4 ${num(Math.min(2.5 + noise(i + 3) * 2, low - top - 0.5))}`),
    algae: along(n * 3, 500, (x, top, low, i) => `M${num(x)} ${num(low - Math.min(1.2 + noise(i) * 2.2, (low - top) * 0.7))}l${num((noise(i + 1) - 0.5) * 1.4)} ${num(Math.min(1.2 + noise(i) * 2.2, (low - top) * 0.7))}`),
    icicles: along(n * 2, 900, (x, top, low, i) => {
      const l = Math.min(1 + noise(i) * 3, (low - top) * 0.55)
      const w = 0.5 + noise(i + 1) * 0.6
      return `M${num(x - w)} ${num(top)}L${num(x + (noise(i + 2) - 0.5) * 0.5)} ${num(top + l)}L${num(x + w)} ${num(top)}Z`
    }),
  }
}
const ALGAE = ['#5E8A3A', '#4E7A2E', '#6E6A36', '#4A5444']

function FaceDetail({ art, s }: { art: ReturnType<typeof faceArt>; s: Season }) {
  return (
    <g>
      <path d={art.lines} fill="none" stroke={shade(SOIL[s], 0.65)} strokeWidth={0.5} strokeLinecap="round" />
      <path d={art.algae} fill="none" stroke={ALGAE[s]} strokeWidth={0.7} strokeLinecap="round" opacity={0.85 - on(s, 3) * 0.5} />
      <path d={art.icicles} fill="#E6F0F4" opacity={on(s, 3) * 0.95} />
    </g>
  )
}
// Raízes expostas (nebari) que se abrem do pé de cada tronco sobre o musgo.
const roots = (bases: Pt[], seed: number) => bases.map(([x, y], b) => [-1, -0.4, 0.5, 1].map((dir, k) => {
  const l = 4 + noise(seed + b * 9 + k) * 6
  return `M${num(x)} ${num(y - 1)}q${num(dir * l * 0.4)} 0.4 ${num(dir * l)} ${num(1.2 + noise(seed + b + k) * 1.4)}`
}).join('')).join('')
// Samambaias (shida) em tufos rente às pedras: folhas em arco com os folíolos.
const ferns = (spots: Pt[], seed: number) => spots.map(([x, y], f) => [-1, -0.5, 0.4, 1].map((dir, k) => {
  const l = 3 + noise(seed + f * 7 + k) * 3
  const tip: Pt = [x + dir * l, y - l * (0.6 + noise(seed + f + k) * 0.4)]
  const pinnae = [0.35, 0.6, 0.85].map((t) => `M${num(x + dir * l * t)} ${num(y - l * t * 0.9)}l${num(dir * 1)} ${num(0.6)}M${num(x + dir * l * t)} ${num(y - l * t * 0.9)}l${num(-dir * 0.4)} -1`).join('')
  return `M${num(x)} ${num(y)}Q${num(x + dir * l * 0.3)} ${num(tip[1])} ${pt(tip)}${pinnae}`
}).join('')).join('')

/*
 * Ashiwara-jima, a "ilha da campina de juncos": a maior do lago, baixa e comprida, à esquerda do pavilhão. A terra
 * coberta de musgo, com um lombo no meio, os pinheiros-negros podados em camadas sobre as raízes expostas, o mais da
 * direita debruçado sobre a água e escorado por uma muleta de madeira; arbustos de azaleia podados em bola, um bordo
 * miúdo na ponta, samambaias, a margem de pedras e os juncos nas pontas e na frente.
 */
const ASHI_WL = 495
const ASHI_TOP: Pt[] = [[76, 495], [84, 490], [96, 486], [112, 482], [132, 479], [156, 476], [182, 474], [204, 472.5], [226, 473], [250, 471.5], [274, 470], [300, 469.5], [324, 470.5], [348, 472], [372, 474.5], [396, 476], [418, 477], [440, 479], [460, 482.5], [478, 487], [494, 491], [504, 495]]
const ASHI_EDGE: Pt[] = [[80, 494], [96, 490.5], [124, 488.5], [160, 487.6], [200, 486.4], [240, 486.8], [280, 485.6], [320, 486.2], [360, 487], [400, 487.8], [440, 488.6], [472, 490.6], [500, 494.4]]
const ASHI_WATER: Pt[] = [[504, 495], [480, 497], [440, 496.4], [400, 497.4], [340, 498], [280, 497], [220, 498.2], [160, 497.2], [110, 496.4], [76, 495]]
const ASHI_WATER_UP = [...ASHI_WATER].reverse()
const waterBack = (p: Pt[]) => `${p.map((q) => `L${pt(q)}`).join('')}Z`
const ASHI_LAND = `${smooth(ASHI_TOP)}${waterBack(ASHI_WATER)}`
const ASHI_FACE = `${smooth(ASHI_EDGE)}${waterBack(ASHI_WATER)}`
// Musgo que desce da borda pela face, em línguas entre as pedras.
const ASHI_DRAPES = Array.from({ length: 16 }, (_, k) => {
  const x = 92 + k * 25 + noise(k + 860) * 12
  const y = yAt(ASHI_EDGE, x)
  const w = 4 + noise(k + 861) * 6
  return `M${num(x - w)} ${num(y - 0.6)}Q${num(x - w * 0.4)} ${num(y + 3 + noise(k + 862) * 4)} ${num(x)} ${num(y + 2 + noise(k + 863) * 4)}Q${num(x + w * 0.5)} ${num(y + 2)} ${num(x + w)} ${num(y - 0.6)}Z`
}).join('')
const ASHI_PINE_BASES: Pt[] = [[128, 486], [196, 483], [234, 482], [262, 481], [318, 482], [380, 484], [446, 487]]
// Sombra que os pinheiros jogam no chão da ilha, à frente dos troncos (o sol vem do sul, mas alto).
const ASHI_SHADOWS = ASHI_PINE_BASES.map(([x, y], k) => blob([x + 4, y + 0.6], 12 + noise(k + 830) * 16, 1.8, 820 + k, 0.4)).join('')
const ASHI_ROOTS = roots(ASHI_PINE_BASES, 870)
const ASHI_SNOW = snowCover(ASHI_TOP, ASHI_EDGE, 880)
const [ASHI_MOSS_LIGHT, ASHI_MOSS_DARK] = speckles(ASHI_TOP, ASHI_EDGE, 90, 492, 180, 300)
const ASHI_CUSHIONS = cushions(ASHI_TOP, ASHI_EDGE, 96, 486, 46, 1900)
const ASHI_FACE_ART = faceArt(ASHI_EDGE, ASHI_WATER, 1950)
// Almofadas de musgo mais vivas, onde bate sol entre os pinheiros.
const ASHI_MOSS_MOUNDS = Array.from({ length: 14 }, (_, k) => blob(bandPoint(ASHI_TOP, ASHI_EDGE, 100, 480, 890 + k * 3), 5 + noise(k + 891) * 8, 1.4 + noise(k + 892) * 1.2, 893 + k, 0.5)).join('')
const ASHI_PETALS = litter(ASHI_TOP, ASHI_EDGE, 96, 490, 70, 900)
const ASHI_FALLEN = litter(ASHI_TOP, ASHI_EDGE, 96, 490, 60, 960)
const ASHI_FERNS = ferns([[118, 489.4], [206, 487.4], [298, 486.6], [392, 488.4], [458, 490.6], [170, 488]], 1020)
// Pedras da beira (gogan-ishigumi) que seguram a terra: uma fileira recuada na face e a da frente na água, com
// falhas onde o musgo desce até a água e blocos maiores de tempos em tempos; e os blocos no chão da ilha.
const edgeStones = (count: number, seed: number, wl: (x: number) => number, scale: number) => merge(Array.from({ length: count }, (_, k) => {
  const i = seed + k * 9
  const x = 86 + ((k + noise(i) * 0.7) / count) * 414
  const big = noise(i + 1) < 0.18
  return { x, big, keep: noise(i + 2) > 0.16, i }
}).filter((st) => st.keep).map(({ x, big, i }) => rockArt({
  at: [x, wl(x) + noise(i + 3) * 1.2],
  w: (big ? 11 + noise(i + 4) * 8 : 4 + noise(i + 4) * 7) * scale,
  h: (big ? 6 + noise(i + 5) * 4 : 2.6 + noise(i + 5) * 3) * scale,
  lean: (noise(i + 6) - 0.5) * 0.5,
  seed: i,
})))
const ASHI_STONES_BACK = edgeStones(30, 1040, (x) => yAt(ASHI_EDGE, x) + 4, 0.8)
const ASHI_STONES = edgeStones(34, 850, (x) => yAt(ASHI_WATER_UP, x) - 0.2, 1)
const ASHI_BOULDERS = merge([
  rockArt({ at: [150, 484.4], w: 14, h: 7, lean: 0.1, seed: 1101 }),
  rockArt({ at: [236, 481.4], w: 9, h: 5, lean: -0.1, seed: 1111 }),
  rockArt({ at: [350, 481], w: 16, h: 8, lean: 0.15, seed: 1121 }),
  rockArt({ at: [424, 484.6], w: 8, h: 4, lean: 0, seed: 1131 }),
  rockArt({ at: [286, 480.6], w: 7, h: 3.4, lean: 0.2, seed: 1141 }),
])
const ASHI_TREES = ASHI_PINE_BASES.map((base, k) => pine(base, [78, 112, 42, 92, 120, 84, 66][k], [-0.35, 0.15, -0.2, -0.1, 0.25, 0.4, 0.75][k], [11, 23, 71, 37, 41, 53, 67][k], [5, 6, 3, 5, 6, 5, 4][k]))
const ASHI_PINES = pineLayers(ASHI_TREES)
const ASHI_PAD_SHADE = padShade(ASHI_TREES, ASHI_TOP)
// Muleta (tsue) de madeira sob o pinheiro que se debruça sobre a água, com a forquilha e a amarra de corda.
const ASHI_CRUTCH = 'M482 496.4L472 457.6M469.4 458.4l2.6 -0.8l2.4 1M470.4 461.4l3.6 -0.6'
const ASHI_SHRUBS = shrubArt([[160, 485, 14, 6, 1201], [288, 481, 16, 7, 1211], [412, 485, 13, 6, 1221], [100, 489.6, 9, 4.5, 1231], [228, 483, 8, 4, 1241], [352, 483, 9, 4, 1251], [254, 485.6, 6, 3, 1261]])
const ASHI_REEDS = [
  reedArt(66, 104, 495.4, 30, 30, 1301),
  reedArt(140, 196, 497.6, 22, 24, 1331),
  reedArt(330, 362, 498.4, 18, 14, 1361),
  reedArt(470, 512, 496, 24, 22, 1391),
]
// Bordo miúdo (momiji) na ponta leste da ilha: copa de folhas finas e os galhos que aparecem quando elas caem.
const MAPLE_CROWN = cloud([478, 476], 12, 8, 1401, 7)
const MAPLE_LIT = cloud([475, 473], 8, 5, 1402, 5)
const MAPLE_TWIGS = [
  limb([[480, 489], [479, 484], [478, 480], [476, 472]], 1.2, 0.5),
  limb([[479, 484], [474, 481], [470, 478], [467, 475]], 0.7, 0.3),
  limb([[479, 483], [484, 480], [488, 477], [490, 473]], 0.7, 0.3),
].join('')
const MAPLE_SPRIGS = Array.from({ length: 14 }, (_, k) => {
  const [dx, dy] = polar(5 + noise(k + 1410) * 7, -170 + k * 12)
  return `M${num(478 + dx * 0.5)} ${num(477 + dy * 0.4)}l${num(dx * 0.6)} ${num(dy * 0.5)}`
}).join('')

// Chão de ilha: terra com musgo, as manchas de sol e de sombra, o que cai nela em cada estação e a neve.
function Ground({ land, light, dark, cushion, mounds, petals, fallen, s }: { land: string; light: string; dark: string; cushion: ReturnType<typeof cushions>; mounds?: string; petals?: string; fallen?: string; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={land} fill={PALETTE.moss[s]} />
      <path d={land} fill={def.url('kk-pond-ground-depth')} />
      {mounds && <path d={mounds} fill={PALETTE.grass[s]} opacity={0.45} />}
      <path d={cushion.body} transform="translate(0.5 0.5)" fill="#14200E" opacity={0.25} />
      <path d={cushion.body} fill={shade(PALETTE.moss[s], 1.12)} />
      <path d={cushion.lit} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.5} opacity={0.9} />
      <path d={dark} fill="none" stroke={shade(PALETTE.moss[s], 0.7)} strokeWidth={0.7} />
      <path d={light} fill="none" stroke={PALETTE.grass[s]} strokeWidth={0.6} opacity={0.8} />
      {petals && <path d={petals} fill="#F4CCD8" opacity={on(s, 0)} />}
      {fallen && <path d={fallen} fill={PALETTE.maple[2]} opacity={on(s, 2) * 0.8} />}
    </g>
  )
}

function Ashiwara({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g id={def.id('kk-pond-ashiwara')}>
      <Ground land={ASHI_LAND} light={ASHI_MOSS_LIGHT} dark={ASHI_MOSS_DARK} cushion={ASHI_CUSHIONS} mounds={ASHI_MOSS_MOUNDS} petals={ASHI_PETALS} fallen={ASHI_FALLEN} s={s} />
      <path d={ASHI_SHADOWS} fill="#1A2418" opacity={0.3} />
      <Stone art={ASHI_BOULDERS} s={s} />
      <path d={MAPLE_TWIGS} fill={PALETTE.bark[s]} />
      <path d={MAPLE_SPRIGS} fill="none" stroke={PALETTE.bark[s]} strokeWidth={0.4} opacity={on(s, 3)} />
      <g opacity={1 - on(s, 3) * 0.85}>
        <path d={MAPLE_CROWN} fill={PALETTE.maple[s]} />
        <path d={MAPLE_LIT} fill={PALETTE.mapleLight[s]} opacity={0.6} />
      </g>
      <path d={ASHI_ROOTS} fill="none" stroke={PALETTE.bark[s]} strokeWidth={1.1} strokeLinecap="round" />
      <path d={ASHI_PAD_SHADE} fill="#0E1A0C" opacity={0.24 - on(s, 3) * 0.14} />
      <Pines art={ASHI_PINES} s={s} />
      <path d={ASHI_CRUTCH} fill="none" stroke="#8A7656" strokeWidth={1.3} strokeLinecap="round" />
      <Shrubs art={ASHI_SHRUBS} s={s} />
      <g opacity={on(s, 3)}>
        <path d={ASHI_SNOW.cover} fill={SNOW} />
        <path d={ASHI_SNOW.holes} fill={shade(PALETTE.moss[3], 0.8)} />
        <path d={ASHI_PAD_SHADE} fill={SNOW_SHADE} opacity={0.8} />
        <path d={ASHI_CUSHIONS.lit} fill="none" stroke={SNOW_SHADE} strokeWidth={0.6} />
      </g>
      <path d={ASHI_FACE} fill={SOIL[s]} />
      <FaceDetail art={ASHI_FACE_ART} s={s} />
      <path d={ASHI_DRAPES} fill={shade(PALETTE.moss[s], 0.8)} />
      <Stone art={ASHI_STONES_BACK} s={s} />
      <path d={ASHI_FERNS} fill="none" stroke={shade(AZALEA[s], 1.15)} strokeWidth={0.5} strokeLinecap="round" opacity={1 - on(s, 3) * 0.5} />
      <Stone art={ASHI_STONES} s={s} />
      {ASHI_REEDS.map((r, k) => <Reeds key={k} art={r} s={s} />)}
      <Waders birds={KOSAGI} s={s} />
      <path d={WEB} fill="none" stroke="#F4F6F8" strokeWidth={0.2} opacity={on(s, 2) * 0.7} />
      <path d={WEB_DEW} fill="#FFFFFF" opacity={on(s, 2) * 0.9} />
    </g>
  )
}

/*
 * Kame-shima, a ilha da tartaruga, símbolo de vida longa: o monte baixo com a pedra grande do casco no alto, a
 * "cabeça" de pedra que sai da água para leste no pescoço esticado, as nadadeiras e o rabo em pedras chatas rente à
 * água, e um pinheiro baixo que se espalha para o lado do lago.
 */
const KAME_WL = 540
const KAME_TOP: Pt[] = [[464, 541], [470, 533], [482, 526], [496, 521], [512, 519], [528, 520], [542, 525], [552, 533], [558, 541]]
const KAME_EDGE: Pt[] = [[466, 541], [474, 538], [486, 535.5], [500, 534], [516, 533.5], [532, 534.5], [546, 536.5], [556, 541]]
const KAME_WATER: Pt[] = [[558, 541], [540, 542.4], [516, 541.6], [492, 542.6], [464, 541]]
const KAME_LAND = `${smooth(KAME_TOP)}${waterBack(KAME_WATER)}`
const KAME_FACE = `${smooth(KAME_EDGE)}${waterBack(KAME_WATER)}`
const KAME_SNOW = snowCover(KAME_TOP, KAME_EDGE, 1530)
const [KAME_MOSS_LIGHT, KAME_MOSS_DARK] = speckles(KAME_TOP, KAME_EDGE, 470, 554, 50, 1500)
const KAME_CUSHIONS = cushions(KAME_TOP, KAME_EDGE, 472, 552, 12, 1590)
const KAME_FACE_ART = faceArt(KAME_EDGE, KAME_WATER, 1595)
const KAME_PETALS = litter(KAME_TOP, KAME_EDGE, 472, 552, 16, 1540)
const KAME_FALLEN = litter(KAME_TOP, KAME_EDGE, 472, 552, 14, 1560)
const KAME_SHELL = rockArt({ at: [508, 531], w: 32, h: 12, lean: 0.05, seed: 811 })
// Placas do casco: as juntas que o tempo abriu na pedra lembram as do casco da tartaruga.
const KAME_SCUTES = 'M496 527.4q6 -2.6 12 -2.8q6 0.2 11 2.4M500 523.4l-2 4M508 521.2v3.6M516 522l2 3.4M503 527l-1 3.4M514 526.8l1.4 3.2'
const KAME_STONES = merge([
  rockArt({ at: [466, 541.6], w: 8, h: 3.4, lean: -0.3, seed: 831 }),
  rockArt({ at: [486, 542.6], w: 13, h: 4, lean: -0.2, seed: 841 }),
  rockArt({ at: [512, 542], w: 7, h: 2.6, lean: 0, seed: 845 }),
  rockArt({ at: [538, 543], w: 12, h: 4, lean: 0.2, seed: 851 }),
  rockArt({ at: [560, 541.4], w: 14, h: 7, lean: 0.55, seed: 861 }),
  rockArt({ at: [569, 538.6], w: 9, h: 6.5, lean: 0.3, seed: 871 }),
])
const KAME_TREE = pine([514, 521], 64, -0.6, 81, 5)
const KAME_PINE = pineLayers([KAME_TREE])
const KAME_PAD_SHADE = padShade([KAME_TREE], KAME_TOP)
const KAME_ROOTS = roots([[514, 521]], 1570)
const KAME_SHRUBS = shrubArt([[532, 525, 8, 4, 1511], [484, 530, 6, 3, 1521]])
const KAME_FERNS = ferns([[478, 536], [526, 534.6], [548, 537]], 1580)

function Kame({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g id={def.id('kk-pond-kame')}>
      <Ground land={KAME_LAND} light={KAME_MOSS_LIGHT} dark={KAME_MOSS_DARK} cushion={KAME_CUSHIONS} petals={KAME_PETALS} fallen={KAME_FALLEN} s={s} />
      <Stone art={KAME_SHELL} s={s} />
      <path d={KAME_SCUTES} fill="none" stroke={shade(PALETTE.rock[s], 0.5)} strokeWidth={0.6} strokeLinecap="round" />
      <path d={KAME_ROOTS} fill="none" stroke={PALETTE.bark[s]} strokeWidth={1} strokeLinecap="round" />
      <path d={KAME_PAD_SHADE} fill="#0E1A0C" opacity={0.24 - on(s, 3) * 0.14} />
      <Pines art={KAME_PINE} s={s} />
      <Shrubs art={KAME_SHRUBS} s={s} />
      <g opacity={on(s, 3)}>
        <path d={KAME_SNOW.cover} fill={SNOW} />
        <path d={KAME_SNOW.holes} fill={shade(PALETTE.moss[3], 0.8)} />
        <path d={KAME_PAD_SHADE} fill={SNOW_SHADE} opacity={0.8} />
        <path d={KAME_CUSHIONS.lit} fill="none" stroke={SNOW_SHADE} strokeWidth={0.6} />
      </g>
      <path d={KAME_FACE} fill={SOIL[s]} />
      <FaceDetail art={KAME_FACE_ART} s={s} />
      <path d={KAME_FERNS} fill="none" stroke={shade(AZALEA[s], 1.15)} strokeWidth={0.5} strokeLinecap="round" opacity={1 - on(s, 3) * 0.5} />
      <Stone art={KAME_STONES} s={s} />
      {/* Olho e boca riscados na pedra da cabeça. */}
      <path d="M571.4 534.4h0.8M573 536.8q-1 0.6 -2.4 0.4" fill="none" stroke={shade(PALETTE.rock[s], 0.45)} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

/*
 * Tsuru-shima, a ilha do grou, par da tartaruga: o pinheiro que sobe do morrinho, se deita e se estica rente à água
 * para oeste como o pescoço de um grou em voo, as almofadas de agulhas em camadas como as penas, escorado por dois
 * bambus; as pedras eretas do lado leste são as asas, e um pinheiro menor, de pé, fica atrás delas. Num junco da ponta
 * pousa uma libélula: a azul-acinzentada (shiokara-tonbo) no verão, a vermelha (aka-tonbo) no outono.
 */
const TSURU_WL = 478
const TSURU_TOP: Pt[] = [[934, 479], [944, 473], [958, 469], [976, 466.5], [996, 465.5], [1016, 466], [1034, 468], [1048, 471.5], [1062, 479]]
const TSURU_EDGE: Pt[] = [[936, 479], [944, 476.5], [960, 474.5], [990, 473.5], [1020, 474], [1044, 475.5], [1060, 479]]
const TSURU_WATER: Pt[] = [[1062, 479], [1040, 480.2], [1010, 479.6], [980, 480.4], [950, 479.6], [934, 479]]
const TSURU_LAND = `${smooth(TSURU_TOP)}${waterBack(TSURU_WATER)}`
const TSURU_FACE = `${smooth(TSURU_EDGE)}${waterBack(TSURU_WATER)}`
const TSURU_SNOW = snowCover(TSURU_TOP, TSURU_EDGE, 1730)
const [TSURU_MOSS_LIGHT, TSURU_MOSS_DARK] = speckles(TSURU_TOP, TSURU_EDGE, 940, 1058, 60, 1600)
const TSURU_CUSHIONS = cushions(TSURU_TOP, TSURU_EDGE, 942, 1056, 16, 1790)
const TSURU_FACE_ART = faceArt(TSURU_EDGE, TSURU_WATER, 1795)
const TSURU_PETALS = litter(TSURU_TOP, TSURU_EDGE, 942, 1056, 20, 1740)
const TSURU_FALLEN = litter(TSURU_TOP, TSURU_EDGE, 942, 1056, 18, 1760)
// O tronco em dois trechos: sobe torcido do chão e depois se deita, afinando, até a "cabeça".
const NECK: Pt[][] = [
  [[1016, 470], [1014, 458], [1006, 449], [990, 446]],
  [[990, 446], [970, 443], [948, 441], [924, 430]],
]
const CRANE_PADS = ([[0, 0.15, 8, -14, 13], [0, 0.85, 3, -9, 15], [1, 0.22, -1, 7, 12], [1, 0.4, 1, -8, 16], [1, 0.6, -2, 6, 12], [1, 0.76, 0, -7, 14], [1, 0.9, -1, 5, 10], [1, 1, -9, -3, 12]] as const).map(([c, t, dx, dy, rx], k): Pad => {
  const from = at(NECK[c], t)
  return { from, at: [from[0] + dx, from[1] + dy], rx, ry: rx * 0.4, seed: 1700 + k }
})
const CRANE: Tree = {
  trunk: limb(NECK[0], 3.6, 2.5) + limb(NECK[1], 2.5, 1),
  branches: CRANE_PADS.map(({ from, at: end }) => limb([from, mid(from, end), mid(from, end), end], 1.1, 0.4)).join(''),
  pads: CRANE_PADS,
}
// Placas da casca no tronco deitado, que pegam luz por cima.
const CRANE_BARK = [0.2, 0.45, 0.7].map((t) => {
  const [x, y] = at(NECK[1], t)
  return `M${num(x - 3)} ${num(y - 1.6)}q3 -1 6 0`
}).join('')
const TSURU_TREES = [pine([1046, 471], 48, 0.3, 93, 4), CRANE]
const TSURU_PINES = pineLayers(TSURU_TREES)
const TSURU_PAD_SHADE = padShade(TSURU_TREES, TSURU_TOP)
const TSURU_ROOTS = roots([[1016, 470], [1046, 471]], 1770)
const TSURU_STONES = merge([
  rockArt({ at: [1046, 476.5], w: 11, h: 17, lean: 0.15, seed: 1611 }),
  rockArt({ at: [1031, 477], w: 9, h: 10, lean: -0.1, seed: 1621 }),
  rockArt({ at: [956, 479.4], w: 14, h: 5, lean: -0.2, seed: 1631 }),
  rockArt({ at: [990, 480], w: 16, h: 5, lean: 0.1, seed: 1641 }),
  rockArt({ at: [1060, 479.4], w: 8, h: 4, lean: 0.3, seed: 1651 }),
  rockArt({ at: [940, 479.6], w: 7, h: 3, lean: -0.2, seed: 1661 }),
  rockArt({ at: [1008, 479.8], w: 6, h: 2.6, lean: 0, seed: 1665 }),
])
const TSURU_SHRUBS = shrubArt([[972, 469, 9, 4.5, 1671], [1022, 470, 7, 3.5, 1681]])
const TSURU_REEDS = reedArt(924, 948, 479.6, 16, 14, 1691)
// Escoras de bambu sob o pescoço comprido, com os nós e a amarra no alto.
const CRANE_PROP = 'M966 480.6L963 443.6M960.6 444.4l2.4 -0.8l2.2 0.8M984 480.6L983 447M981 447.6h4'
const CRANE_PROP_NODES = 'M963.8 470h1.4M963.4 460h1.4M963.2 451h1.4M983.6 470h1.4M983.4 459h1.4'
// Junco do pouso da libélula e a libélula, de asas abertas para baixo e o abdome comprido na horizontal.
const PERCH = 'M929 480Q927.6 470 929.4 461'
const DRAGONFLY_WINGS = 'M929.4 460.6l-3.4 2.6l1 0.4ZM929.4 460.6l-2.6 3.4l1 0.2ZM930.4 460.6l3.4 2.6l-1 0.4ZM930.4 460.6l2.6 3.4l-1 0.2Z'
const DRAGONFLY_COLOR = ['#7A98B4', '#7A98B4', '#D23A1E', '#7A98B4']

function Tsuru({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g id={def.id('kk-pond-tsuru')}>
      <Ground land={TSURU_LAND} light={TSURU_MOSS_LIGHT} dark={TSURU_MOSS_DARK} cushion={TSURU_CUSHIONS} petals={TSURU_PETALS} fallen={TSURU_FALLEN} s={s} />
      <g fill="none" strokeLinecap="round">
        <path d={CRANE_PROP} stroke="#A08C5A" strokeWidth={1.1} />
        <path d={CRANE_PROP_NODES} stroke="#6E5E3A" strokeWidth={0.5} />
      </g>
      <path d={TSURU_ROOTS} fill="none" stroke={PALETTE.bark[s]} strokeWidth={1} strokeLinecap="round" />
      <path d={TSURU_PAD_SHADE} fill="#0E1A0C" opacity={0.24 - on(s, 3) * 0.14} />
      <Pines art={TSURU_PINES} s={s} />
      <path d={CRANE_BARK} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={0.35} />
      <Shrubs art={TSURU_SHRUBS} s={s} />
      <g opacity={on(s, 3)}>
        <path d={TSURU_SNOW.cover} fill={SNOW} />
        <path d={TSURU_SNOW.holes} fill={shade(PALETTE.moss[3], 0.8)} />
        <path d={TSURU_PAD_SHADE} fill={SNOW_SHADE} opacity={0.8} />
        <path d={TSURU_CUSHIONS.lit} fill="none" stroke={SNOW_SHADE} strokeWidth={0.6} />
      </g>
      <path d={TSURU_FACE} fill={SOIL[s]} />
      <FaceDetail art={TSURU_FACE_ART} s={s} />
      <Stone art={TSURU_STONES} s={s} />
      <Reeds art={TSURU_REEDS} s={s} />
      <path d={PERCH} fill="none" stroke={REED[s]} strokeWidth={0.7} opacity={1 - on(s, 0)} />
      <g opacity={on(s, 1, 2)}>
        <path d={DRAGONFLY_WINGS} fill="#E8F0F4" opacity={0.6} />
        <path d="M930.6 460.2h8.6" stroke={DRAGONFLY_COLOR[s]} strokeWidth={0.8} strokeLinecap="round" />
        <circle cx={929.8} cy={460.2} r={0.9} fill={shade(DRAGONFLY_COLOR[s], 0.7)} />
        <circle cx={928.8} cy={460} r={0.6} fill="#3A2A20" />
      </g>
    </g>
  )
}

/*
 * As pedras soltas no lago. As nomeadas foram doadas por senhores de terra do tempo dos Ashikaga e levam o nome deles;
 * a Kuzan-hakkai-seki, trazida da China, é a montanha sagrada do centro do mundo, cheia de furos e sulcos; a Hosokawa e
 * a Akamatsu têm pinheirinhos em cima. Duas pedras chatas servem de poleiro: a da frente da Ashiwara, onde as
 * tartarugas tomam sol, e a do leste, onde as garças esperam o peixe.
 */
const ROCKS = {
  kuzan: { at: [900, 446], w: 12, h: 23, lean: -0.08, seed: 701 },
  hatakeyama: { at: [985, 452], w: 28, h: 13, lean: 0.1, seed: 711 },
  hosokawa: { at: [540, 470], w: 22, h: 21, lean: -0.15, seed: 721 },
  akamatsu: { at: [1085, 505], w: 32, h: 20, lean: 0.2, seed: 731 },
  turtle: { at: [404, 515], w: 38, h: 7, lean: 0.05, seed: 741 },
  heron: { at: [1168, 550], w: 30, h: 9, lean: -0.05, seed: 751 },
} satisfies Record<string, Rock>
const ROCK_ART = Object.fromEntries(Object.entries(ROCKS).map(([k, r]) => [k, rockArt(r)])) as Record<keyof typeof ROCKS, RockArt>
const SMALL_ROCKS: Rock[] = [
  { at: [912, 472], w: 12, h: 5, lean: 0.2, seed: 761 },
  { at: [1120, 470], w: 18, h: 8, lean: -0.1, seed: 771 },
  { at: [252, 508], w: 9, h: 4, lean: 0.1, seed: 781 },
  { at: [142, 512], w: 12, h: 5, lean: -0.2, seed: 791 },
  { at: [1058, 532], w: 10, h: 4, lean: 0.3, seed: 801 },
  { at: [574, 553], w: 11, h: 5, lean: 0.2, seed: 811 },
  { at: [1192, 520], w: 9, h: 4, lean: -0.2, seed: 821 },
  { at: [470, 458], w: 10, h: 5, lean: 0, seed: 831 },
  { at: [446, 560], w: 14, h: 4, lean: 0.1, seed: 881 },
  { at: [1140, 604], w: 12, h: 5, lean: -0.2, seed: 891 },
  { at: [912, 540], w: 9, h: 3.4, lean: 0.2, seed: 901 },
  { at: [36, 506], w: 16, h: 6, lean: -0.1, seed: 911 },
]
const SMALL_ART = SMALL_ROCKS.map(rockArt)
// Furos e sulcos da Kuzan-hakkai-seki, a pedra porosa erodida pela água, e o veio claro que desce por ela.
const KUZAN_PITS = Array.from({ length: 9 }, (_, k) => blob([895 + noise(k + 720) * 9, 428 + noise(k + 721) * 15], 0.6 + noise(k + 722) * 0.8, 0.5 + noise(k + 723) * 1, 730 + k, 0.4)).join('')
const KUZAN_GROOVES = 'M898 425q-1.4 6 0.4 12q1.6 4 0.6 8M902.6 428q1 5 -0.4 9M895 432q-1 4 0.6 9'
const HOSOKAWA_PINE = pineLayers([pine([537, 452], 36, -0.45, 101, 4)])
const AKAMATSU_PINE = pineLayers([pine([1090, 488], 54, 0.5, 107, 5)])

// Grupo espelhável com a pedra e o que estiver em cima dela.
function RockGroup({ name, art, s, children }: { name: string; art: RockArt; s: Season; children?: ReactNode }) {
  const def = useDef()
  return (
    <g id={def.id(`kk-pond-${name}`)}>
      <Stone art={art} s={s} />
      {children}
    </g>
  )
}

// Pedras atrás da Tsuru-shima e da Ashiwara-jima (mais longe), pintadas antes delas.
function FarRocks({ s }: { s: Season }) {
  return (
    <g>
      <RockGroup name="kuzan" art={ROCK_ART.kuzan} s={s}>
        <path d={KUZAN_PITS} fill={shade(PALETTE.rock[s], 0.4)} />
        <path d={KUZAN_GROOVES} fill="none" stroke={shade(PALETTE.rock[s], 0.55)} strokeWidth={0.7} strokeLinecap="round" />
        <path d="M899.6 426q1.4 8 -0.6 18" fill="none" stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={0.5} />
      </RockGroup>
      <RockGroup name="hatakeyama" art={ROCK_ART.hatakeyama} s={s} />
      <RockGroup name="hosokawa" art={ROCK_ART.hosokawa} s={s}>
        <Pines art={HOSOKAWA_PINE} s={s} />
      </RockGroup>
      <RockGroup name="small0" art={SMALL_ART[0]} s={s} />
      <RockGroup name="small1" art={SMALL_ART[1]} s={s}>
        <Cormorant s={s} />
      </RockGroup>
      <RockGroup name="small7" art={SMALL_ART[7]} s={s}>
        <Kingfisher />
      </RockGroup>
    </g>
  )
}

/*
 * Martim-pescador (kawasemi), a "joia que voa", que mora o ano todo no lago: pousado na pedrinha diante da ponta da
 * Ashiwara-jima, imóvel, de costas azul-turquesa com a risca celeste, peito ferrugem, garganta branca, bico comprido de
 * lança e patinhas vermelhas, olhando a água.
 */
function Kingfisher() {
  return (
    <g transform="translate(470.6 453.4) scale(0.9)">
      <path d="M2.4 -1.6L5.4 1.6L4.2 2L1.6 -0.4Z" fill="#1C5E8A" />
      <path d="M-2 -4.2C0 -5.2 2.6 -4.2 3.2 -1.6C3.2 -0.6 2 0 0.4 0C-1 0 -2.4 -1.4 -2 -4.2Z" fill="#1E7EAC" />
      <path d="M-0.4 -4.4C1 -3.8 2 -2.8 2.6 -1.4" fill="none" stroke="#6CD8F2" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M0.4 -3.2l0.6 0.4M1 -2.4l0.6 0.4M0.2 -2l0.6 0.4" stroke="#4AB0D8" strokeWidth={0.35} />
      <path d="M-2.4 -3C-3 -1.6 -2.4 -0.2 -0.8 0.2C0.4 0.4 1.2 0 1.4 -0.6C0 -0.6 -1.2 -1.6 -2.4 -3Z" fill="#E07A2C" />
      <circle cx={-2.2} cy={-4.8} r={1.9} fill="#1E7EAC" />
      <path d="M-3.6 -4.6C-2.8 -4 -1.8 -4 -0.8 -4.6C-1.6 -3.6 -2.8 -3.6 -3.6 -4.6Z" fill="#E07A2C" />
      <path d="M-3.6 -3.8C-3 -3.2 -2.4 -3.2 -1.8 -3.6" fill="none" stroke="#F4F2EC" strokeWidth={0.5} />
      <path d="M-0.8 -5.2l0.8 0.6" stroke="#F4F2EC" strokeWidth={0.5} />
      <path d="M-3.8 -5L-8.6 -4.5L-3.8 -4.1Z" fill="#1A1A1A" />
      <circle cx={-2.8} cy={-5.2} r={0.4} fill="#0A0A0A" />
      <path d="M-1 0v0.9M0.2 0v0.9" stroke="#D04030" strokeWidth={0.5} />
    </g>
  )
}

// Pedras entre a Ashiwara-jima e a Kame-shima, com o poleiro das tartarugas.
function NearRocks({ s }: { s: Season }) {
  return (
    <g>
      <RockGroup name="akamatsu" art={ROCK_ART.akamatsu} s={s}>
        {/* Pinheiro-vermelho (akamatsu), o que dá nome à pedra: a casca do alto descasca em lâminas alaranjadas. */}
        <Pines art={AKAMATSU_PINE} s={s} bark={['#9A5A3C', '#9A5A3C', '#A0603E', '#7E5444'][s]} />
      </RockGroup>
      {SMALL_ART.slice(2, 5).map((art, k) => <RockGroup key={k} name={`small${k + 2}`} art={art} s={s} />)}
      <RockGroup name="small6" art={SMALL_ART[6]} s={s} />
      <RockGroup name="small11" art={SMALL_ART[11]} s={s} />
      <RockGroup name="turtle" art={ROCK_ART.turtle} s={s}>
        <Turtles s={s} />
      </RockGroup>
    </g>
  )
}

/*
 * Tartarugas de lago (ishigame e kusagame) tomando sol na pedra no verão, de pescoço esticado e patas abertas, uma
 * por cima da outra, como fazem.
 */
const TURTLES: [number, number, number][] = [[390, 509.4, 1], [404, 508.6, -0.85], [422, 509.8, 0.75], [395, 505.6, 0.6]]
function Turtles({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {TURTLES.map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k} ${Math.abs(k)})`}>
          <path d="M-5.4 0l-2 1.4M4.4 0l2 1.2M-3 0.4l-1 1.4M2.6 0.4l1 1.4" stroke="#3A3A2A" strokeWidth={0.9} strokeLinecap="round" />
          <path d="M-6 0.2C-6 -3.4 -3.2 -5.2 0 -5.2C3.2 -5.2 6 -3.4 6 0.2Z" fill="#3E3C2C" />
          <path d="M-4.2 -3.6Q0 -5.6 4.2 -3.6M-2 -5L-1.6 -0.2M2 -5L1.6 -0.2M-5.6 -1.4H5.6" fill="none" stroke="#5E5A42" strokeWidth={0.4} />
          <path d="M-4.4 -4C-2 -5 2 -5 4 -4" fill="none" stroke={PALETTE.light[s]} strokeWidth={0.6} opacity={0.6} />
          <path d="M5.4 -1C7 -2 8.4 -3.8 10 -3.8C11 -3.8 11.4 -3 10.8 -2.4C9.6 -1.6 7.8 -0.6 6 0Z" fill="#4A4834" />
          <path d="M8.6 -3.2l2 -0.6" stroke="#C8A440" strokeWidth={0.5} />
          <circle cx={10} cy={-3.4} r={0.35} fill="#10100C" />
          <path d="M-6 0.2l-2.6 0.6" stroke="#3A3A2A" strokeWidth={0.7} />
        </g>
      ))}
    </g>
  )
}

/*
 * Garça-real (aosagi) na primavera e no outono, cinzenta, de pescoço branco riscado de preto e a crista negra; e a
 * garça-branca (daisagi) no verão, toda branca, de bico escuro na época da cria. Ambas paradas na pedra do leste,
 * olhando a água, com o mesmo corpo de garça (Ardea) e as cores trocadas.
 */
type Wader = { at: Pt; seasons: Season[]; k: number; body: string; wing: string; neck: string; crest: string; crestOn: number; bill: string; legs: string; feet: string; streak: number; wading?: boolean }
const HERONS: Wader[] = [
  { at: [1164, 542.6], seasons: [0, 2], k: 0.9, body: '#8C949C', wing: '#6A727C', neck: '#E6E8E6', crest: '#1C1E22', crestOn: 1, bill: '#D8B040', legs: '#8A7A50', feet: '#8A7A50', streak: 1 },
  { at: [1164, 542.6], seasons: [1], k: 1, body: '#F6F6F2', wing: '#E0E2DE', neck: '#F6F6F2', crest: '#F6F6F2', crestOn: 0, bill: '#2A2A26', legs: '#1E1E1C', feet: '#1E1E1C', streak: 0 },
]
// Garça-pequena (kosagi) do verão, de dedos amarelos e as duas plumas na nuca, pescando a pé no raso junto aos juncos.
const KOSAGI: Wader[] = [{ at: [114, 504.4], seasons: [1], k: 0.7, body: '#F6F6F2', wing: '#E4E6E2', neck: '#F6F6F2', crest: '#F6F6F2', crestOn: 1, bill: '#1E1E1C', legs: '#1E1E1C', feet: '#E8C830', streak: 0, wading: true }]

function Waders({ birds, s }: { birds: Wader[]; s: Season }) {
  return (
    <g>
      {birds.map((b) => (
        <g key={b.body + b.at[0]} transform={`translate(${b.at[0]} ${b.at[1]}) scale(${b.k})`} opacity={on(s, ...b.seasons)}>
          {b.wading && <path d="M-4 0.2a3 0.8 0 1 0 6 0a3 0.8 0 1 0 -6 0M0 0.4a3.6 0.9 0 1 0 7.2 0a3.6 0.9 0 1 0 -7.2 0" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} />}
          <path d="M-0.6 0L-1 -11M2 0L1.4 -11" fill="none" stroke={b.legs} strokeWidth={0.9} strokeLinecap="round" />
          <path d={b.wading ? '' : 'M-0.6 0h-2.4M2 0h2.2'} fill="none" stroke={b.feet} strokeWidth={0.9} strokeLinecap="round" />
          <path d="M-4 -18C-4 -22 0 -24 5 -22.5C9 -21 12 -16 12.6 -12.6C10 -11.4 6 -11 2 -11.6C-1 -12.4 -4 -14.6 -4 -18Z" fill={b.body} />
          <path d="M0 -21C4 -22 9 -19 12.2 -13C8 -13.6 4 -15 1 -17.4Z" fill={b.wing} />
          <path d="M3 -14.4c2 0.6 5 1 8 1.2M4 -16.4c2 0.8 4 1.6 7 2" fill="none" stroke={shade(b.wing, 0.8)} strokeWidth={0.4} />
          <path d="M-3.6 -15.6q1 3 3 4.4M-2.6 -14q0.6 2 2 3" fill="none" stroke={b.neck} strokeWidth={0.5} />
          <path d="M-4 -18C-6 -20 -5.6 -23 -4.2 -25C-2.8 -26.8 -3.4 -28.6 -4.2 -29.6L-2 -30.4C-0.8 -28.4 -0.6 -26 -1.6 -24C-2.6 -22.4 -2.4 -20 -0.8 -18.4Z" fill={b.neck} />
          <path d="M-4.6 -21.6l0.6 2M-4.2 -24.4l0.3 1.6M-4.8 -19.4l0.5 1.4" fill="none" stroke="#2A2C30" strokeWidth={0.5} opacity={b.streak} />
          <ellipse cx={-3} cy={-30.6} rx={2.4} ry={1.8} fill={b.neck} />
          <path d="M-4.4 -31.6C-2 -32.4 0 -31.8 2.2 -30.6C0.6 -30.8 -1.6 -30.8 -3.8 -30.8ZM-1 -31.2C2 -31.6 5 -30.2 7.4 -28.6" fill={b.crest} stroke={b.crest} strokeWidth={0.4} opacity={b.crestOn} />
          <path d="M-5 -30.8L-11.6 -29.8L-5 -29.4Z" fill={b.bill} />
          <circle cx={-4} cy={-30.8} r={0.5} fill="#E8D040" />
          <circle cx={-4} cy={-30.8} r={0.22} fill="#101010" />
        </g>
      ))}
    </g>
  )
}

/*
 * Reflexos das ilhas e pedras: cada grupo espelhado em torno da própria linha d'água, todos sob um filtro de ondulação
 * só, e mais apagados que o original.
 */
const MIRRORS: [string, number][] = [
  ['kuzan', 446], ['hatakeyama', 452], ['hosokawa', 470], ['small0', 472], ['small1', 470], ['small7', 458],
  ['tsuru', TSURU_WL], ['ashiwara', ASHI_WL], ['akamatsu', 505], ['small2', 508], ['small3', 512], ['small6', 520],
  ['turtle', 515], ['small4', 532], ['kame', KAME_WL], ['heron', 550], ['small5', 553],
  ['small8', 560], ['small9', 604], ['small10', 540], ['small11', 506],
]
function Mirrors({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g filter={def.url('kk-ripple')} opacity={MIRROR[s]}>
      {MIRRORS.map(([id, wl]) => <use key={id} href={`#${def.id(`kk-pond-${id}`)}`} transform={flip(wl)} />)}
    </g>
  )
}

// Pedrinhas mais perto de quem olha, pintadas depois da Kame-shima.
function FrontRocks({ s }: { s: Season }) {
  return (
    <g>
      {[5, 8, 9, 10].map((k) => <RockGroup key={k} name={`small${k}`} art={SMALL_ART[k]} s={s} />)}
    </g>
  )
}

// Pedra do leste com as garças; no inverno ficam só as pegadas da garça-real na neve da pedra.
const HERON_TRACKS = [[1156, 542.4], [1161.4, 541.8], [1167, 541.6], [1172.6, 541.9], [1178, 542.6]].map(([x, y], k) =>
  `M${x} ${y}l${k % 2 ? -1.4 : -1.2} -0.4M${x} ${y}l0.2 -0.7M${x} ${y}l1.3 -0.4M${x} ${y}l-0.2 0.5`).join('')
function HeronRock({ s }: { s: Season }) {
  return (
    <RockGroup name="heron" art={ROCK_ART.heron} s={s}>
      <Waders birds={HERONS} s={s} />
      <path d={HERON_TRACKS} fill="none" stroke="#7A8898" strokeWidth={0.4} strokeLinecap="round" opacity={on(s, 3)} />
    </RockGroup>
  )
}

/*
 * Gelo fino (usugōri) do inverno nas bordas abrigadas: rente à margem norte, à sombra da mata; no remanso atrás da
 * Ashiwara-jima, onde o vento não chega; em volta dos juncos da ponta oeste; e junto às margens da frente e do leste.
 * A placa é translúcida, com a borda clara, as rachaduras finas e a neve que assentou em manchas.
 */
// Faixa de gelo ao longo de a até b, com a água à esquerda de quem anda de a para b; a largura varia e some nas pontas.
const iceBand = (a: Pt, b: Pt, width: number, seed: number) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy)
  const inward = (t: number, w: number): Pt => [a[0] + dx * t + (dy / len) * w, a[1] + dy * t - (dx / len) * w]
  const edge = Array.from({ length: 13 }, (_, k) => inward(1 - k / 12, width * (0.35 + noise(seed + k) * 0.9) * Math.sin(Math.PI * (0.04 + 0.92 * (1 - k / 12)))))
  return {
    sheet: `M${pt(a)}L${pt(b)}${smooth(edge).replace('M', 'L')}Z`,
    edge: smooth(edge),
    cracks: Array.from({ length: Math.round(len / 30) }, (_, k) => {
      const i = seed + k * 7 + 100
      const [x, y] = inward(0.1 + noise(i) * 0.8, width * noise(i + 1) * 0.45)
      return `M${num(x)} ${num(y)}l${num((noise(i + 2) - 0.5) * 8)} ${num((noise(i + 3) - 0.5) * 2)}l${num((noise(i + 4) - 0.5) * 6)} ${num((noise(i + 5) - 0.5) * 2)}`
    }).join(''),
    // Folhas do outono presas no gelo.
    frozen: Array.from({ length: Math.round(len / 22) }, (_, k) => {
      const i = seed + k * 3 + 500
      return dot(inward(0.06 + noise(i) * 0.88, width * noise(i + 1) * 0.4), 1.2 + noise(i + 2), 0.6)
    }).join(''),
    dusting: Array.from({ length: Math.round(len / 14) }, (_, k) => {
      const i = seed + k * 5 + 300
      return blob(inward(0.05 + noise(i) * 0.9, width * noise(i + 1) * 0.35), 2 + noise(i + 2) * 5, 0.5 + noise(i + 3) * 0.8, i, 0.5)
    }).join(''),
  }
}
const ICE = [
  iceBand([384, 432], [0, 432], 26, 2100),
  iceBand([1132, 432], [900, 432], 9, 2200),
  iceBand([150, 499], [62, 496], 8, 2300),
  iceBand([0, 652], [572, 712], 22, 2400),
  iceBand([1302, 604], [1150, 432], 22, 2500),
]
const ICE_SHEETS = ICE.map((b) => b.sheet).join('')
const ICE_EDGES = ICE.map((b) => b.edge).join('')
const ICE_CRACKS = ICE.map((b) => b.cracks).join('')
const ICE_DUSTING = ICE.map((b) => b.dusting).join('')
const ICE_FROZEN = ICE.map((b) => b.frozen).join('')
// Colares de gelo em volta das pedras da beira, onde a água fica mais parada.
const ICE_COLLARS = [...SMALL_ROCKS.slice(2, 4), ROCKS.turtle, ROCKS.heron].map(({ at: [x, wl], w }) => dot([x, wl + 1.2], w * 0.75, 2.2)).join('')

function Ice({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 3)}>
      <path d={ICE_SHEETS} fill="#DCE6EE" opacity={0.5} />
      <path d={ICE_COLLARS} fill="#DCE6EE" opacity={0.5} />
      <path d={SLUSH} fill="#E4EAF0" opacity={0.65} />
      <path d={ICE_FROZEN} fill="#8A4A2C" opacity={0.45} />
      <path d={ICE_DUSTING} fill={SNOW} opacity={0.7} />
      <path d={ICE_CRACKS} fill="none" stroke="#8EA2B2" strokeWidth={0.4} />
      <path d={ICE_EDGES} fill="none" stroke="#5A6A78" strokeWidth={0.7} opacity={0.5} transform="translate(0 0.9)" />
      <path d={ICE_EDGES} fill="none" stroke="#F6FAFE" strokeWidth={0.8} opacity={0.8} />
    </g>
  )
}

/*
 * Nenúfares (suiren) em touceiras fora do reflexo do pavilhão: as folhas redondas recortadas por um V até o centro,
 * achatadas pela perspectiva, com as nervuras e a borda da frente pega pela luz; as novas, avermelhadas, entre as
 * velhas. Brotam na primavera, florescem no verão (brancas e rosadas, abertas em taça com o miolo amarelo, e os botões
 * fechados) e amarelam no outono; no inverno somem para o fundo.
 */
type Lily = { at: Pt; r: number; rot: number; young: boolean }
const LILY_CLUSTERS: [number, number, number, number][] = [[170, 540, 80, 20], [300, 566, 60, 13], [1010, 546, 70, 16], [1100, 604, 60, 13], [960, 620, 50, 10], [520, 606, 40, 8], [214, 614, 50, 10], [1170, 590, 30, 6]]
const LILIES = LILY_CLUSTERS.flatMap(([cx, cy, spread, n], c) => Array.from({ length: n }, (_, k): Lily => {
  const i = c * 100 + k + 2000
  const y = cy + (noise(i) - 0.5) * spread * 0.3
  return { at: [cx + (noise(i + 1) - 0.5) * spread, y], r: (3.4 + depth(y) * 11) * (0.7 + noise(i + 2) * 0.5), rot: noise(i + 3) * 360, young: noise(i + 4) < 0.3 }
}))
const lilyPoint = ({ at: [x, y], r, rot }: Lily, a: number, k = 1): Pt => {
  const [dx, dy] = polar(r * k, rot + a)
  return [x + dx, y + dy * 0.34]
}
const lilyPad = (l: Lily) => `M${pt(l.at)}L${pt(lilyPoint(l, 10))}A${num(l.r)} ${num(l.r * 0.34)} 0 1 1 ${pt(lilyPoint(l, -10))}Z`
const LILY_OLD = LILIES.filter((l) => !l.young).map(lilyPad).join('')
const LILY_YOUNG = LILIES.filter((l) => l.young).map(lilyPad).join('')
const LILY_VEINS = LILIES.map((l) => [70, 130, 180, 230, 290].map((a) => `M${pt(l.at)}L${pt(lilyPoint(l, a, 0.85))}`).join('')).join('')
const LILY_RIMS = LILIES.map((l) => {
  const [x, y] = l.at
  return `M${num(x - l.r * 0.9)} ${num(y + l.r * 0.1)}Q${num(x)} ${num(y + l.r * 0.5)} ${num(x + l.r * 0.9)} ${num(y + l.r * 0.1)}`
}).join('')
// As folhas mais perto mostram a espessura na borda da frente, e a água sobe um anel fino em volta delas.
const NEAR_LILIES = LILIES.filter((l) => depth(l.at[1]) > 0.35)
const LILY_THICK = NEAR_LILIES.map((l) => {
  const [x, y] = l.at
  const t = 0.3 + depth(y) * 0.7
  return `M${num(x - l.r * 0.98)} ${num(y)}Q${num(x)} ${num(y + l.r * 0.68)} ${num(x + l.r * 0.98)} ${num(y)}L${num(x + l.r * 0.98)} ${num(y + t)}Q${num(x)} ${num(y + l.r * 0.68 + t)} ${num(x - l.r * 0.98)} ${num(y + t)}Z`
}).join('')
const LILY_MENISCUS = NEAR_LILIES.map((l) => dot([l.at[0], l.at[1] + 0.6], l.r * 1.12, l.r * 0.4)).join('')
// Sombra fina que cada folha faz na água, logo abaixo da borda da frente.
const LILY_SHADOWS = LILIES.map((l) => dot([l.at[0], l.at[1] + l.r * 0.3], l.r * 0.9, l.r * 0.12)).join('')
const petal = (a: number, len: number) => `M0 0Q${pt(polar(len * 0.55, a - 108))} ${pt(polar(len, a - 90))}Q${pt(polar(len * 0.55, a - 72))} 0 0Z`
const LILY_BACK = [-50, -25, 0, 25, 50].map((a) => petal(a, 4.6)).join('')
const LILY_FRONT = [-80, -54, -22, 22, 54, 80].map((a) => petal(a, 4)).join('')
const LILY_BUD = 'M0 0Q-1.6 -2.6 0 -5.4Q1.6 -2.6 0 0Z'
const LILY_TONES = [
  { back: '#E6E2DA', front: '#FBF9F4', line: '#D8D2C8' },
  { back: '#DC7698', front: '#F4AAC2', line: '#C8607E' },
]
const LILY_FLOWERS = LILIES.filter((_, k) => k % 3 === 1).map((l, k) => ({ at: lilyPoint(l, 200, 0.35), k: l.r / 5.4, tone: LILY_TONES[k % 3 === 2 ? 1 : 0], bud: k % 4 === 3 }))
const LILY_LEAF_ON = [0.55, 1, 0.8, 0]
// Manchas de ferrugem nas folhas que amarelam no outono.
const LILY_SPOTS = LILIES.filter((_, k) => k % 2 === 0).map((l, k) => dot(lilyPoint(l, 40 + k * 67, 0.55), l.r * 0.12, l.r * 0.05)).join('')
// Folhas novas da primavera, ainda enroladas como charutos, saindo da água entre as velhas.
const LILY_ROLLS = LILIES.filter((_, k) => k % 3 === 0).map((l) => lilyPoint(l, 260, 1.2))

function Lilies({ s }: { s: Season }) {
  return (
    <g>
      <g opacity={LILY_LEAF_ON[s]}>
        <path d={LILY_SHADOWS} fill="#0E1A14" opacity={0.3} />
        <path d={LILY_MENISCUS} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.35} opacity={0.45} />
        <path d={LILY_THICK} fill={shade(LILY_LEAF[s], 0.55)} />
        <path d={LILY_OLD} fill={LILY_LEAF[s]} />
        <path d={LILY_YOUNG} fill={['#8A5034', '#5E8A3A', '#9A7834', '#5C6A4A'][s]} />
        <path d={LILY_VEINS} fill="none" stroke={shade(LILY_LEAF[s], 0.7)} strokeWidth={0.35} />
        <path d={LILY_RIMS} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.5} opacity={0.45} />
        <path d={LILY_SPOTS} fill="#6A4A22" opacity={on(s, 2) * 0.6} />
      </g>
      <g opacity={on(s, 0)}>
        {LILY_ROLLS.map(([x, y]) => <path key={`${x} ${y}`} d={LILY_BUD} transform={`translate(${num(x)} ${num(y)}) scale(0.7 1)`} fill="#7A5A34" stroke="#5E8A3A" strokeWidth={0.3} />)}
      </g>
      <g opacity={on(s, 1)}>
        {LILY_FLOWERS.map(({ at: [x, y], k, tone, bud }) => (
          <g key={`r${x} ${y}`} transform={`translate(${num(x)} ${num(y + 1.2 * k)}) scale(${num(k)} ${num(-k * 0.8)})`} opacity={0.3}>
            <path d={bud ? LILY_BUD : LILY_BACK} fill={tone.back} />
          </g>
        ))}
        {LILY_FLOWERS.map(({ at: [x, y], k, tone, bud }) => (
          <g key={`${x} ${y}`} transform={`translate(${num(x)} ${num(y)}) scale(${num(k)})`}>
            {bud ? (
              <path d={LILY_BUD} fill={tone.front} stroke={tone.line} strokeWidth={0.3} />
            ) : (
              <>
                <ellipse cy={0.4} rx={4.6} ry={0.9} fill="#0E1A14" opacity={0.25} />
                <path d={LILY_BACK} fill={tone.back} stroke={tone.line} strokeWidth={0.2} />
                <ellipse cy={-1.4} rx={1.7} ry={0.8} fill="#F0C43C" />
                <path d={LILY_FRONT} fill={tone.front} stroke={tone.line} strokeWidth={0.2} />
              </>
            )}
          </g>
        ))}
        <path d={LILY_DEW} fill="#FFFFFF" opacity={0.8} />
        <Frog at={LILIES[36].at} />
      </g>
    </g>
  )
}

// Gotas d'água paradas nas folhas no verão, que pegam o sol.
const LILY_DEW = LILIES.filter((_, k) => k % 4 === 0).map((l) => dot(lilyPoint(l, 120 + noise(l.rot) * 120, 0.5), 0.35, 0.25)).join('')

// Rã (tonosama-gaeru) de verão sentada numa folha de nenúfar: verde com as manchas escuras e a risca clara nas costas.
function Frog({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(0.9)`}>
      <ellipse cy={0.3} rx={3.6} ry={0.6} fill="#0E1A14" opacity={0.3} />
      <path d="M-2.6 0C-3.8 -0.6 -4.6 0.4 -3 0.8H0Z" fill="#4A7A2C" />
      <path d="M-3 0C-3.4 -1.6 -2 -3 0 -3.2C1.6 -3.4 3 -2.6 3.4 -1.4L3.6 0Z" fill="#6A9A3A" />
      <path d="M-2 -2.6C0 -3.1 2 -2.7 3 -1.9" fill="none" stroke="#B4D070" strokeWidth={0.4} />
      <path d={[[-1.4, -1.6], [0.4, -2], [1.6, -1.2], [-0.4, -0.8]].map((p) => dot(p as Pt, 0.4, 0.3)).join('')} fill="#2E4A20" />
      <circle cx={2.4} cy={-2.6} r={0.7} fill="#C8B040" />
      <circle cx={2.5} cy={-2.6} r={0.3} fill="#101008" />
      <path d="M3.4 -1.2H1.6M2.6 0l0.6 0.6" stroke="#2E4A20" strokeWidth={0.3} />
    </g>
  )
}

/*
 * Primavera: as pétalas de cerejeira que caem da margem se juntam em "balsas de flor" (hanaikada), faixas compridas
 * que derivam devagar e se acumulam rente às margens; outras boiam soltas pelo lago.
 */
const RAFTS: [number, number, number, number][] = [[210, 556, 120, 9], [985, 502, 80, 5], [740, 708, 130, 8], [1062, 568, 70, 7], [372, 610, 90, 8], [940, 652, 60, 7], [250, 452, 150, 7], [1020, 444, 100, 4], [470, 438, 80, 3], [1150, 640, 60, 6]]
const RAFT_ART = RAFTS.map(([cx, cy, len, thick], r) => {
  const petals = Array.from({ length: Math.round((len * thick) / 4) }, (_, k) => {
    const i = r * 500 + k + 3000
    const u = noise(i) * 2 - 1
    const y = cy + Math.sin(u * 3 + r) * thick * 0.6 + (noise(i + 1) - 0.5) * thick * (1 - u * u) * 1.6
    const rx = 0.6 + depth(y) * 1.6
    return { d: dot([cx + (u * len) / 2, y], rx, rx * 0.45), deep: noise(i + 2) < 0.35 }
  })
  return { pale: petals.filter((p) => !p.deep).map((p) => p.d).join(''), deep: petals.filter((p) => p.deep).map((p) => p.d).join('') }
})
const LOOSE_PETALS = Array.from({ length: 140 }, (_, k) => {
  const y = SHORE + 6 + noise(k + 3500) ** 0.8 * 280
  const rx = 0.5 + depth(y) * 1.5
  return dot([noise(k + 3501) * W, y], rx, rx * 0.45)
}).join('')

function Petals({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0)}>
      <path d={LOOSE_PETALS} fill="#F6D8E0" opacity={0.85} />
      <path d={WINDROW_PETALS} fill="#F2CCD8" />
      {RAFT_ART.map(({ pale, deep }, k) => (
        <g key={k} className="kk-pond-float" style={{ '--dx': `${k % 2 ? 10 : -12}px`, animationDuration: `${40 + k * 4}s`, animationDelay: `${-k * 7}s` } as CSSProperties}>
          <path d={pale} fill="#F8DCE4" />
          <path d={deep} fill="#EEB4C6" />
        </g>
      ))}
    </g>
  )
}

/*
 * Outono: folhas de bordo (iroha-momiji, de sete pontas, vermelhas, laranja e as já secas) e de ginkgo (leque amarelo)
 * boiando, mais juntas onde a água para: rente à margem norte, diante da Ashiwara-jima e nas margens da frente e do
 * leste; algumas derivam.
 */
const mapleLeaf = ([x, y]: Pt, r: number, rot: number) => `M${Array.from({ length: 14 }, (_, k) => {
  const [dx, dy] = polar(k % 2 ? r * 0.32 : r * (0.62 + 0.38 * Math.cos((k / 2) * ((2 * Math.PI) / 7))), rot + k * (360 / 14))
  return pt([x + dx, y + dy * 0.5])
}).join('L')}Z`
const ginkgoLeaf = ([x, y]: Pt, r: number, rot: number) => {
  const p = (a: number, k: number): Pt => {
    const [dx, dy] = polar(r * k, rot + a)
    return [x + dx, y + dy * 0.5]
  }
  return `M${num(x)} ${num(y)}L${pt(p(-50, 1))}Q${pt(p(-25, 1.14))} ${pt(p(-5, 1.02))}L${pt(p(0, 0.78))}L${pt(p(5, 1.02))}Q${pt(p(25, 1.14))} ${pt(p(50, 1))}Z`
}
const stem = ([x, y]: Pt, r: number, rot: number) => {
  const [dx, dy] = polar(r * 0.7, rot + 180)
  return `M${num(x)} ${num(y)}l${num(dx)} ${num(dy * 0.5)}`
}
const LEAF_ZONES: ((u: number, v: number) => Pt)[] = [
  (u, v) => [u * 1120, SHORE + 2 + v * 10],
  (u, v) => [90 + u * 420, 499 + v * 16],
  (u, v) => [u * 570, 634 + u * 58 - v * 18],
  (u, v) => [1124 + u * 150 - v * 18, 438 + u * 164],
  (u, v) => [u * W, SHORE + 40 + v * 260],
]
const LEAVES = Array.from({ length: 170 }, (_, k) => {
  const i = k * 7 + 4000
  const at = LEAF_ZONES[k % 5](noise(i), noise(i + 1))
  return { at, r: 1.4 + depth(at[1]) * 4.5, rot: noise(i + 2) * 360, kind: Math.floor(noise(i + 3) * 4) }
})
const leafOf = ({ at, r, rot, kind }: (typeof LEAVES)[number]) => (kind === 2 ? ginkgoLeaf(at, r, rot) : mapleLeaf(at, r, rot))
const LEAF_COLORS = ['#C8321C', '#E8742A', '#F2C02E', '#9A6236']
const LEAF_PATHS = LEAF_COLORS.map((_, c) => LEAVES.filter((l) => l.kind === c).map(leafOf).join(''))
const LEAF_STEMS = LEAVES.map((l) => stem(l.at, l.r, l.rot)).join('')
// Folhas que já afundaram, escuras no leito raso perto de quem olha, do outono ao inverno.
const SUNKEN_LEAVES = Array.from({ length: 40 }, (_, k) => {
  const x = 500 + noise(k + 6600) * 700
  const y = 660 + noise(k + 6601) * 56
  return mapleLeaf([x, y], 2 + depth(y) * 3, noise(k + 6602) * 360)
}).join('')
// Fukiyose: o vento do norte empurra o que boia contra a beira sul das ilhas, e ali se junta uma faixa compacta de
// folhas no outono e de pétalas na primavera.
const windrow = (water: Pt[], n: number, seed: number) => {
  const up = [...water].reverse()
  return Array.from({ length: n }, (_, k): (typeof LEAVES)[number] => {
    const x = up[0][0] + 2 + noise(seed + k) * (up[up.length - 1][0] - up[0][0] - 4)
    const y = yAt(up, x) + 1 + noise(seed + k + 1) ** 2 * 6
    return { at: [x, y], r: 1.2 + depth(y) * 3, rot: noise(seed + k + 2) * 360, kind: Math.floor(noise(seed + k + 3) * 4) }
  })
}
const WINDROWS = [...windrow(ASHI_WATER, 80, 7800), ...windrow(KAME_WATER, 18, 7900), ...windrow(TSURU_WATER, 26, 7950)]
const WINDROW_LEAVES = LEAF_COLORS.map((_, c) => WINDROWS.filter((l) => l.kind === c).map(leafOf).join(''))
const WINDROW_PETALS = WINDROWS.map(({ at, r }) => dot(at, r * 0.55, r * 0.24)).join('')
const DRIFTERS = [[640, 560, 4, 30, 0], [820, 610, 5, 140, 2], [700, 660, 6, 250, 1], [880, 520, 3.4, 80, 0], [610, 480, 2.6, 200, 2], [760, 470, 2.4, 320, 3], [430, 660, 5, 10, 1], [1000, 680, 6, 170, 0]] as const

function Leaves({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 2)}>
      <path d={LEAF_STEMS} fill="none" stroke="#6A3A1C" strokeWidth={0.4} />
      {LEAF_PATHS.map((d, c) => <path key={c} d={d} fill={LEAF_COLORS[c]} />)}
      {WINDROW_LEAVES.map((d, c) => <path key={`w${c}`} d={d} fill={shade(LEAF_COLORS[c], 0.88)} />)}
      {DRIFTERS.map(([x, y, r, rot, kind], k) => (
        <g key={k} className="kk-pond-float" style={{ '--dx': `${k % 2 ? 16 : -14}px`, animationDuration: `${34 + k * 5}s`, animationDelay: `${-k * 6}s` } as CSSProperties}>
          <path d={kind === 2 ? ginkgoLeaf([x, y], r, rot) : mapleLeaf([x, y], r, rot)} fill={LEAF_COLORS[kind]} />
          <path d={stem([x, y], r, rot)} stroke="#6A3A1C" strokeWidth={0.5} />
        </g>
      ))}
    </g>
  )
}

/*
 * Carpas (koi) logo abaixo da superfície, vistas de cima e de longe, achatadas: kohaku (branca com manchas vermelhas),
 * yamabuki (dourada), magoi (a preta, a carpa comum), shōwa (preta com vermelho e branco) e asagi (azul-acinzentada de
 * escamas em rede, barriga laranja). Nadam devagar de um lado a outro e somem no fundo; no inverno ficam paradas no
 * fundo e não aparecem.
 */
const KOI_BODY = 'M13 0C12 -2.6 8 -4 2 -4C-4 -4 -9 -2.4 -12 -0.6L-12 0.6C-9 2.4 -4 4 2 4C8 4 12 2.6 13 0Z'
const KOI_FINS = 'M5 -3.4l-3.4 -3.6l-1.2 3.2ZM5 3.4l-3.4 3.6l-1.2 -3.2ZM-6 -2.8l-3 -1.6l0.4 2.2ZM-6 2.8l-3 1.6l0.4 -2.2Z'
const KOI_TAIL = 'M0 0C-3 -1 -5 -3.6 -8.4 -5.4C-7.2 -2 -7.2 2 -8.4 5.4C-5 3.6 -3 1 0 0Z'
const KOI_KINDS = {
  kohaku: { body: '#F2EEE6', spot: '#D8401E', fin: '#F6EEE6', marks: blob([6, -0.4], 3.6, 2, 1, 0.4) + blob([-3, 0.6], 4, 2.2, 2, 0.4) },
  yamabuki: { body: '#E8A838', spot: '#F6D070', fin: '#F2C25A', marks: 'M10 0C6 -1 0 -1.2 -8 -0.4C0 -0.2 6 -0.2 10 0Z' },
  magoi: { body: '#2E2C26', spot: '#5C5236', fin: '#3A3630', marks: 'M10 0C6 -0.8 0 -1 -8 -0.3C0 -0.1 6 -0.1 10 0Z' },
  showa: { body: '#F0E8DE', spot: '#1C1A18', fin: '#2A2622', marks: blob([4, 1], 3.6, 2.2, 5, 0.5) + blob([-5, -0.8], 3, 2, 6, 0.5) + blob([10, 0.4], 1.6, 1.6, 7, 0.4) },
  asagi: { body: '#7A90A2', spot: '#E07A3A', fin: '#E8904A', marks: 'M8 -2.8C4 -3.6 0 -3.8 -6 -2.6M8 2.8C4 3.6 0 3.8 -6 2.6' },
  tancho: { body: '#F4F0EA', spot: '#D43A20', fin: '#F6EEE6', marks: dot([9.2, 0], 1.9, 1.7) },
}
const KOI: { kind: keyof typeof KOI_KINDS; at: Pt; dir: number; k: number; dx: number; dy: number; dur: number; delay: number }[] = [
  { kind: 'kohaku', at: [596, 622], dir: 1, k: 1.15, dx: 360, dy: -16, dur: 62, delay: -18 },
  { kind: 'yamabuki', at: [1050, 652], dir: -1, k: 1.3, dx: 400, dy: 12, dur: 70, delay: -47 },
  { kind: 'magoi', at: [210, 590], dir: 1, k: 1, dx: 300, dy: 18, dur: 55, delay: -6 },
  { kind: 'showa', at: [990, 702], dir: -1, k: 1.4, dx: 330, dy: -6, dur: 66, delay: -30 },
  { kind: 'asagi', at: [700, 562], dir: 1, k: 0.9, dx: 330, dy: 10, dur: 60, delay: -40 },
  { kind: 'kohaku', at: [1080, 592], dir: -1, k: 0.85, dx: 260, dy: -20, dur: 50, delay: -12 },
  { kind: 'magoi', at: [860, 690], dir: -1, k: 1.2, dx: 280, dy: 8, dur: 74, delay: -60 },
  { kind: 'tancho', at: [620, 668], dir: 1, k: 1.05, dx: 320, dy: -10, dur: 68, delay: -52 },
]

function Koi({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 1, 2) * 0.7}>
      {KOI.map(({ kind, at: [x, y], dir, k, dx, dy, dur, delay }, i) => {
        const c = KOI_KINDS[kind]
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${dir * k} ${k * 0.5})`}>
            <g className="kk-pond-swim" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDuration: `${dur}s`, animationDelay: `${delay}s` } as CSSProperties}>
              {/* A sombra no fundo, deitada para o norte (a carpa nada a meia água). */}
              <path d={KOI_BODY} transform={`translate(${dir * 3} -9)`} fill="#0A1410" opacity={0.28} />
              <path d={KOI_FINS} fill={c.fin} opacity={0.7} />
              <g transform="translate(-12 0)">
                <path className="kk-pond-tail" style={{ animationDelay: `${-i * 0.37}s` }} d={KOI_TAIL} fill={c.fin} opacity={0.8} />
              </g>
              <path d={KOI_BODY} fill={c.body} />
              <path d={c.marks} fill={kind === 'asagi' ? 'none' : c.spot} stroke={kind === 'asagi' ? '#B8C8D4' : 'none'} strokeWidth={0.6} />
              <path d="M12 -1.4l0.6 0.4M12 1.4l0.6 -0.4M12.8 -1l1.6 -1M12.8 1l1.6 1" stroke="#1A1814" strokeWidth={0.4} />
              <path d="M9 0H-7" stroke={shade(c.body, 0.78)} strokeWidth={0.9} opacity={0.6} />
              <path d="M8 -2.6C4 -3.4 -2 -3.4 -7 -1.8" fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.3} />
              <path d={KOI_BODY} fill={BODY[s]} opacity={0.32} />
            </g>
          </g>
        )
      })}
    </g>
  )
}


/*
 * As carpas que sobem rente à tona na frente, perto de quem olha, onde o reflexo escuro da mata deixa ver através da
 * água: maiores, de cores vivas, com as nadadeiras transparentes abrindo e o rastro em V que o focinho risca na película.
 * Vão em turma, devagar, umas por cima do ouro refletido. No inverno ficam paradas no fundo e não sobem.
 */
const SURFACE_KOI: { kind: keyof typeof KOI_KINDS; at: Pt; dir: number; k: number; dx: number; dy: number; dur: number; delay: number }[] = [
  { kind: 'kohaku', at: [430, 664], dir: 1, k: 2, dx: 120, dy: -8, dur: 46, delay: -10 },
  { kind: 'yamabuki', at: [800, 690], dir: -1, k: 2.2, dx: 130, dy: 6, dur: 54, delay: -30 },
  { kind: 'showa', at: [470, 700], dir: 1, k: 2.4, dx: 120, dy: -10, dur: 58, delay: -44 },
  { kind: 'tancho', at: [540, 650], dir: 1, k: 1.8, dx: 130, dy: 12, dur: 42, delay: -22 },
  { kind: 'magoi', at: [860, 672], dir: -1, k: 2.3, dx: 120, dy: -8, dur: 50, delay: -4 },
  { kind: 'asagi', at: [760, 646], dir: -1, k: 1.7, dx: 140, dy: 10, dur: 48, delay: -36 },
  { kind: 'kohaku', at: [600, 704], dir: 1, k: 2.6, dx: 100, dy: -6, dur: 62, delay: -52 },
]
// Rastro em V atrás do focinho e as duas marolinhas que ele empurra dos lados.
const KOI_WAKE = 'M15 0L-18 -7M15 0L-18 7M6 -5.6q-4 -1 -9 -1.6M6 5.6q-4 1 -9 1.6'
// Nadadeiras peitorais em leque, com as varetas, e a dorsal riscando o lombo.
const KOI_PECTORAL = 'M5 -3.6C3 -6 0 -8.4 -2.6 -8.6C-1.6 -6.4 -0.6 -4.6 0.6 -3.4ZM5 3.6C3 6 0 8.4 -2.6 8.6C-1.6 6.4 -0.6 4.6 0.6 3.4Z'
const KOI_RAYS = 'M4 -4L0 -7.6M3 -3.8L-1.2 -7M4 4L0 7.6M3 3.8L-1.2 7'
// De perto a carpa é rombuda: cabeça redonda, lombo largo, cauda mole que ondula, quase transparente.
const KOI_ROUND = 'M13.4 0C13.4 -3.2 10.6 -5 4 -5.2C-3 -5.2 -9 -3 -12 -0.9L-12 0.9C-9 3 -3 5.2 4 5.2C10.6 5 13.4 3.2 13.4 0Z'
const KOI_VEIL = 'M0 0C-3 -1.4 -6.4 -4.6 -10 -6C-8.6 -3.2 -8.2 -1.2 -9 0C-8.2 1.2 -8.6 3.2 -10 6C-6.4 4.6 -3 1.4 0 0Z'

function SurfaceKoi({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 1, 2) * 0.9} strokeLinecap="round">
      {SURFACE_KOI.map(({ kind, at: [x, y], dir, k, dx, dy, dur, delay }, i) => {
        const c = KOI_KINDS[kind]
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${dir * k} ${k * 0.55})`}>
            <g className="kk-pond-swim" style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDuration: `${dur}s`, animationDelay: `${delay}s` } as CSSProperties}>
              <path d={KOI_WAKE} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} opacity={0.35} />
              <path d={KOI_PECTORAL} fill={c.fin} opacity={0.45} />
              <path d={KOI_RAYS} fill="none" stroke={shade(c.fin, 0.8)} strokeWidth={0.25} opacity={0.6} />
              <g transform="translate(-12 0)">
                <path className="kk-pond-tail" style={{ animationDelay: `${-i * 0.29}s` }} d={KOI_VEIL} fill={c.fin} opacity={0.55} />
              </g>
              <path d={KOI_ROUND} fill={c.body} />
              <path d="M12 -2.4C8 -4.4 0 -4.6 -9 -2.2L-9 -1C0 -2.6 8 -2.4 12 -1Z" fill={shade(c.body, 0.8)} opacity={0.4} />
              <path d={c.marks} fill={kind === 'asagi' ? 'none' : c.spot} stroke={kind === 'asagi' ? '#B8C8D4' : 'none'} strokeWidth={0.6} />
              <path d="M10 0H-9" stroke={shade(c.body, 0.7)} strokeWidth={0.8} opacity={0.55} />
              <path d="M8 -2.6C4 -3.4 -2 -3.4 -7 -1.8" fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.45} />
              <path d="M10.4 -2.2a0.6 0.6 0 1 0 0.01 0M10.4 2.2a0.6 0.6 0 1 0 0.01 0" fill="#141210" opacity={0.8} />
            </g>
          </g>
        )
      })}
    </g>
  )
}
/*
 * Círculos na água: os dos amenbō (percevejos-d'água), pequenos e frequentes, com o bicho no meio sobre as covinhas
 * que as patas fazem na película, e os largos e espaçados das carpas que sobem para pegar algo na tona.
 */
const STRIDERS: Pt[] = [[296, 532], [352, 524], [988, 562], [1004, 556], [1150, 626], [700, 706], [1070, 622]]
const RISES: Pt[] = [[760, 604], [430, 584], [1062, 522], [864, 690], [214, 602], [640, 560]]
const STRIDER = 'M-1.6 0h3.2M-0.6 0l-3 -1.2M-0.6 0l-3 1.2M0.4 0l3.2 -1.6M0.4 0l3.2 1.6M1.2 0l1.4 -0.6M1.2 0l1.4 0.6'
const DIMPLES = [[-3.6, -1.2], [-3.6, 1.2], [3.6, -1.6], [3.6, 1.6], [2.6, -0.6], [2.6, 0.6]].map(([x, y]) => dot([x, y], 0.6, 0.25)).join('')

function Rings({ s }: { s: Season }) {
  return (
    <g fill="none" opacity={on(s, 0, 1, 2)}>
      {STRIDERS.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`} className={k % 3 ? undefined : 'kk-pond-skate'} style={{ animationDelay: `${-k * 2}s` }}>
          {[0, 1].map((j) => (
            <ellipse key={j} className="kk-pond-ring" style={{ animationDelay: `${-(k * 0.7 + j * 1.6)}s` }} rx={9} ry={2.6} stroke={PALETTE.skyLow[s]} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
          ))}
          <path d={DIMPLES} fill={PALETTE.light[s]} opacity={0.5} />
          <path d={STRIDER} stroke="#2A322C" strokeWidth={0.28} opacity={0.8} strokeLinecap="round" />
        </g>
      ))}
      {RISES.map(([x, y], k) => {
        const r = 10 + depth(y) * 22
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            {[0, 1, 2].map((j) => (
              <ellipse key={j} className="kk-pond-rise" style={{ animationDelay: `${-(k * 2.3) + j * 0.6}s` }} rx={r} ry={r * 0.26} stroke={PALETTE.skyLow[s]} strokeWidth={0.9 - j * 0.2} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Mergulhão (kaitsuburi), a ave de Shiga que mora o ano todo nos lagos de Quioto: bolinha de penas sem rabo, de pescoço
 * castanho no verão e pálido no inverno, com a mancha clara no canto do bico. Boia, mergulha e volta à tona mais
 * adiante, deixando um círculo.
 */
const GREBE_BODY = ['#4A3C30', '#3A2E26', '#5A4836', '#7A6650']
const GREBE_NECK = ['#8C3E26', '#94401E', '#7A5236', '#A89276']

function Grebe({ s }: { s: Season }) {
  return (
    <g transform="translate(968 606)">
      <g className="kk-pond-dive">
        <ellipse cy={0.8} rx={6.4} ry={1.2} fill="#0E1A14" opacity={0.3} />
        <path d="M-5.6 0C-6.6 -1.4 -6.2 -3.6 -4.4 -4.4C-2.4 -5.4 0.6 -5 2.6 -4.4L5 0Z" fill={GREBE_BODY[s]} />
        <path d="M-5.6 -2.4C-6.4 -3.4 -6.2 -4.6 -5.2 -4.8C-4.6 -4 -4.6 -3 -5.6 -2.4Z" fill={shade(GREBE_BODY[s], 1.3)} />
        <path d="M2.2 -4.2C2.4 -5.8 3.2 -7.6 4.8 -7.8C6.2 -8 7.2 -7 7 -5.6C6.8 -4.2 6 -2.6 5 0L2.6 -2Z" fill={GREBE_NECK[s]} />
        <path d="M3.6 -7.6C4.4 -8.6 6.4 -8.6 7 -7.2C6.2 -7.4 5 -7.4 3.6 -7.6Z" fill={GREBE_BODY[s]} />
        <path d="M6.8 -6.6L9 -6.2L6.8 -5.6Z" fill="#1E1C18" />
        <circle cx={6.9} cy={-6.1} r={0.45} fill="#F0E070" opacity={1 - on(s, 3) * 0.6} />
        <circle cx={5.8} cy={-6.9} r={0.4} fill="#E8D88A" />
        <path d="M-5 0.2H4.6" stroke={PALETTE.skyLow[s]} strokeWidth={0.6} opacity={0.6} />
      </g>
      <ellipse className="kk-pond-dive-ring" rx={8} ry={2} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      {/* No verão, os filhotes listrados de preto e branco esperam boiando enquanto a mãe mergulha. */}
      <g opacity={on(s, 1)}>
        {[[-10, 1.4, 0], [-15, 0.6, 1.1]].map(([x, y, delay]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="kk-pond-bob" style={{ animationDelay: `${-delay}s` }}>
              <path d="M-2.4 0C-2.8 -1.4 -1.6 -2.4 0 -2.4C0.8 -2.4 1.2 -3.4 2 -3.6C2.8 -3.8 3.4 -3.2 3.2 -2.4C3 -1.6 2.6 -0.6 2.2 0Z" fill="#3A302A" />
              <path d="M1.4 -3.4l1.2 0.4M1.2 -2.6l1.6 0.6M-1.6 -1.8h2" stroke="#E8E2D4" strokeWidth={0.3} />
              <path d="M3.2 -2.8l0.9 0.2l-0.9 0.4Z" fill="#E8D88A" />
            </g>
          </g>
        ))}
      </g>
    </g>
  )
}

/*
 * Patos-mandarim (oshidori) no inverno, sempre em casal, símbolo de amor fiel: o macho com as "velas" laranja nas
 * costas, a faixa branca larga atrás do olho, as suíças laranja e o bico vermelho; a fêmea cinza-parda de óculos
 * brancos. Derivam devagar, deixando o V da esteira.
 */
// Corpo e cabeça de pato de perfil, de frente para a esquerda: os da fêmea do mandarim e os da marreca.
const DUCK_BODY = 'M-6 0C-7 -2.4 -6 -4.4 -3 -4.8C0 -5.2 4 -4.8 6 -3C6.8 -2 6.8 -1 6.4 0Z'
const DUCK_HEAD = 'M-4.8 -4.4C-6.4 -5 -7.2 -6.6 -6.8 -8.2C-6.2 -9.8 -4.2 -10.2 -2.8 -9.4C-1.4 -8.6 -1 -7 -1.6 -5.6C-2 -4.6 -3.2 -4.2 -4.8 -4.4Z'
const MANDARINS: [number, number, number][] = [[286, 552, 1], [1048, 598, -1], [130, 612, 1]]

function Mandarins({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={on(s, 3)}>
      {MANDARINS.map(([x, y, dir], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${dir * (0.9 + depth(y) * 0.5)} ${0.9 + depth(y) * 0.5})`}>
          <g className="kk-pond-float" style={{ '--dx': `${-10 - k * 3}px`, animationDuration: `${26 + k * 6}s`, animationDelay: `${-k * 9}s` } as CSSProperties}>
            <path d="M6 0.4L22 -1.6M6 0.8L22 3.4M18 0.2L30 -0.6M18 1.2L30 2.6" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} opacity={0.6} />
            {/* Reflexo do casal, com as velas laranja tremendo na água. */}
            <use href={`#${def.id(`kk-pond-mandarin${k}`)}`} transform="matrix(1 0 0 -0.7 0 0.4)" opacity={0.35} />
            <use href={`#${def.id(`kk-pond-mandarin${k}f`)}`} transform="matrix(1 0 0 -0.7 0 2.4)" opacity={0.35} />
            <g id={def.id(`kk-pond-mandarin${k}`)}>
              <ellipse cy={1.2} rx={6.6} ry={1.3} fill="#0E1A14" opacity={0.3} />
              <path d="M-6 0C-7 -2 -6 -4 -3 -4.6L3 -4.6C5.6 -4.6 7 -2.6 6.6 0Z" fill="#C89A5A" />
              <path d="M-2 -2.6C0 -3 3 -3 5.6 -2.2M-1 -1.4C1 -1.8 3 -1.6 5 -1" fill="none" stroke="#8A6034" strokeWidth={0.3} />
              <path d="M-6 0C-7 -2 -6.4 -4 -4.4 -4.6C-3.6 -3 -3.6 -1.4 -4 0Z" fill="#6A3A4C" />
              <path d="M-3.4 -4l0.4 3.4M-2.6 -4.2l0.4 3.4" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-3 -4.1l0.4 3.4" stroke="#1A1614" strokeWidth={0.3} />
              <path d="M-3.6 -4.6C-1 -5.4 3 -5.4 6.4 -3.4L5 -2.4C2 -3.6 -1 -3.8 -3.6 -4.6Z" fill="#4A4434" />
              <path d="M0.6 -4.6C0.4 -7 1.8 -8.6 3.2 -8.4C3 -7 3.2 -5.8 4 -4.4Z" fill="#E07A2A" />
              <path d="M1.4 -5C1.4 -6.4 2.2 -7.6 3 -7.8" fill="none" stroke="#F4B060" strokeWidth={0.3} />
              <path d="M-5 -4.6C-6.6 -5 -7.6 -6.8 -7 -8.6C-6.4 -10.2 -4.2 -10.8 -2.6 -9.8C-1 -9 -0.4 -7.4 -1 -6C-0.8 -4.8 -2 -4.4 -5 -4.6Z" fill="#6A5A3C" />
              <path d="M-2.6 -9.8C-0.6 -9.6 0.6 -8.4 1 -7C-0.4 -7.4 -1.4 -7.6 -1.6 -7.2Z" fill="#3E5A4A" />
              <path d="M-6.2 -8.4C-4.6 -8.8 -2.6 -8.4 -0.8 -7.2C-2.4 -7.6 -4.4 -7.8 -6 -7.8Z" fill="#F4F2EC" />
              <path d="M-6.8 -7.4C-6 -6 -4.6 -5 -3 -4.8C-4.6 -5.6 -5.6 -6.4 -6 -7.4Z" fill="#E89040" />
              <path d="M-7.2 -7.6L-9.4 -7L-7 -6.6Z" fill="#D23A2A" />
              <circle cx={-6} cy={-8.1} r={0.4} fill="#1A1410" />
            </g>
            <g id={def.id(`kk-pond-mandarin${k}f`)} transform="translate(11 1.4) scale(0.92)">
              <ellipse cy={1.2} rx={6.4} ry={1.3} fill="#0E1A14" opacity={0.3} />
              <path d={DUCK_BODY} fill="#7A7266" />
              <path d="M-4 -2.4h0.6M-2 -3h0.6M0 -2.2h0.6M2 -3h0.6M1 -1.2h0.6M-1.4 -1h0.6" stroke="#D2C8B4" strokeWidth={0.5} strokeLinecap="round" />
              <path d={DUCK_HEAD} fill="#8A8478" />
              <path d="M-2.8 -9.4C-1.2 -9.2 -0.4 -8.2 -0.2 -7C-1 -7.4 -1.6 -7.6 -1.8 -7.4Z" fill="#6E685C" />
              <circle cx={-5.6} cy={-7.8} r={0.9} fill="none" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-4.8 -7.6C-3.8 -7.4 -2.6 -7.2 -1.8 -6.6" fill="none" stroke="#F4F2EC" strokeWidth={0.4} />
              <path d="M-6.9 -7.4L-9 -6.9L-6.8 -6.4Z" fill="#6A6058" />
              <circle cx={-5.6} cy={-7.8} r={0.35} fill="#1A1410" />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Brilhos do sol na água: traços curtos em cinco grupos que acendem em tempos diferentes, onde a água devolve o céu
 * aberto, mais perto de quem olha.
 */
const GLINTS = Array.from({ length: 5 }, (_, g) => Array.from({ length: 24 }, (_, k) => {
  const i = g * 100 + k + 5000
  const y = 556 + noise(i) ** 0.8 * 160
  return `M${num(520 + noise(i + 2) * 640)} ${num(y)}h${num(1.5 + depth(y) * 6 * noise(i + 1))}`
}).join(''))

function Glints({ s }: { s: Season }) {
  return (
    <g fill="none" stroke={PALETTE.light[s]} strokeLinecap="round" opacity={GLINT[s]}>
      {GLINTS.map((d, k) => <path key={k} className="kk-pond-glint" style={{ animationDelay: `${-k * 0.72}s` }} d={d} strokeWidth={0.9} />)}
    </g>
  )
}

/*
 * Marolas que a brisa empurra contra as ilhas e pedras: fios paralelos à linha d'água, uns px abaixo dela, partidos e
 * mais fracos à medida que se afastam da beira.
 */
const LAP_OFFSETS = [2.4, 5.2, 8.6]
const islandLaps = (water: Pt[], seed: number, off: number, r: number) => water.slice(0, -1).map((p, k) => {
  if (noise(seed + r * 50 + k) < 0.3) return ''
  const q = water[k + 1]
  return `M${num(p[0] + 2)} ${num(p[1] + off)}Q${num((p[0] + q[0]) / 2)} ${num((p[1] + q[1]) / 2 + off + 0.8)} ${num(q[0] - 2)} ${num(q[1] + off)}`
}).join('')
const rockLaps = (rocks: Rock[], off: number) => rocks.map(({ at: [x, wl], w }) => `M${num(x - w / 2 - 2 - off)} ${num(wl + off)}q${num(w / 2 + 2 + off)} ${num(0.6 + off * 0.3)} ${num(w + 4 + off * 2)} 0`).join('')
const SHORE_LAPS = LAP_OFFSETS.map((off, r) => [
  islandLaps(ASHI_WATER, 6200, off, r),
  islandLaps(KAME_WATER, 6300, off, r),
  islandLaps(TSURU_WATER, 6400, off, r),
  rockLaps([...Object.values(ROCKS), ...SMALL_ROCKS], off * 0.8),
].join(''))

function ShoreLaps({ s }: { s: Season }) {
  return (
    <g fill="none" stroke={PALETTE.skyLow[s]} strokeLinecap="round">
      {SHORE_LAPS.map((d, k) => <path key={k} d={d} strokeWidth={0.6 - k * 0.1} opacity={0.5 - k * 0.14} />)}
    </g>
  )
}

/*
 * Lentilha-d'água (ukikusa), que no verão forra de verde-claro os cantos parados: rente à margem norte, no remanso atrás
 * da Ashiwara-jima, diante dela, junto à Kame-shima e na margem leste. Começa a aparecer no fim da primavera.
 */
const DUCKWEED_PATCHES: [number, number, number, number, number][] = [[190, 440, 150, 6, 260], [300, 503, 130, 4, 120], [1080, 440, 50, 4, 60], [1176, 496, 16, 10, 50], [470, 549, 40, 4, 50], [60, 520, 40, 8, 60], [1000, 487, 50, 3, 40]]
const DUCKWEED = [0, 1].map((tone) => DUCKWEED_PATCHES.flatMap(([cx, cy, rx, ry, n], p) => Array.from({ length: n / 2 }, (_, k) => {
  const i = p * 1000 + k * 2 + tone + 6500
  const [dx, dy] = polar(Math.sqrt(noise(i)), noise(i + 1) * 360)
  const r = 0.5 + depth(cy) * 0.8 + noise(i + 2) * 0.4
  return dot([cx + dx * rx, cy + dy * ry], r, r * 0.45)
})).join(''))
const DUCKWEED_ON = [0.35, 1, 0.5, 0]

function Duckweed({ s }: { s: Season }) {
  return (
    <g opacity={DUCKWEED_ON[s]}>
      <path d={DUCKWEED[0]} fill="#7AA83A" />
      <path d={DUCKWEED[1]} fill="#A8CC5A" />
    </g>
  )
}

/*
 * O que boia o ano todo e o vento junta nas beiras: as agulhas do pinheiro-negro, que caem aos pares e boiam em V, e
 * gravetos.
 */
const NEEDLES = Array.from({ length: 90 }, (_, k) => {
  const i = k * 5 + 6800
  const [x, y] = LEAF_ZONES[k % 4](noise(i), noise(i + 1))
  const l = 1.4 + depth(y) * 3
  const a = noise(i + 2) * 360
  const [ax, ay] = polar(l, a)
  const [bx, by] = polar(l, a + 20 + noise(i + 3) * 20)
  return `M${num(x + ax)} ${num(y + ay * 0.4)}L${num(x)} ${num(y)}L${num(x + bx)} ${num(y + by * 0.4)}`
}).join('')
const TWIGS = Array.from({ length: 12 }, (_, k) => {
  const i = k * 7 + 6900
  const [x, y] = LEAF_ZONES[k % 5](noise(i), noise(i + 1))
  const l = 4 + depth(y) * 10
  return `M${num(x)} ${num(y)}l${num(l)} ${num((noise(i + 2) - 0.5) * 2)}M${num(x + l * 0.6)} ${num(y)}l${num(l * 0.25)} ${num(-l * 0.1)}`
}).join('')

// Inverno: a neve que escorrega dos galhos vira papas de gelo boiando rente às margens.
const SLUSH = Array.from({ length: 26 }, (_, k) => {
  const [x, y] = LEAF_ZONES[[0, 2, 3][k % 3]](noise(k + 7800), noise(k + 7801))
  return blob([x, y], 3 + depth(y) * 8 * (0.5 + noise(k + 7802)), 0.8 + depth(y) * 1.6, 7810 + k, 0.5)
}).join('')

function Debris({ s }: { s: Season }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={NEEDLES} stroke="#5A4A30" strokeWidth={0.35} opacity={0.6} />
      <path d={TWIGS} stroke={PALETTE.bark[s]} strokeWidth={0.6} opacity={0.6} />
    </g>
  )
}

/*
 * Cardumes de peixinhos (motsugo) logo abaixo da tona na água rasa, que vão e voltam juntos; da primavera ao outono.
 */
const SCHOOLS: Pt[] = [[340, 604], [1006, 690], [150, 560]]
const SCHOOL = Array.from({ length: 16 }, (_, k) => dot([(noise(k + 7000) - 0.5) * 34, (noise(k + 7001) - 0.5) * 6], 1.2 + noise(k + 7002) * 0.4, 0.32)).join('')

function Schools({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 1, 2) * 0.55}>
      {SCHOOLS.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${0.8 + depth(y) * 0.6})`}>
          <path className="kk-pond-float" style={{ '--dx': `${18 + k * 6}px`, animationDuration: `${16 + k * 5}s`, animationDelay: `${-k * 4}s` } as CSSProperties} d={SCHOOL} fill="#A8B8B0" />
        </g>
      ))}
    </g>
  )
}

/*
 * Marrecas (kogamo) que chegam no fim do outono, um bando pequeno junto à margem da frente: o macho cinza de cabeça
 * castanha com a máscara verde contornada de creme, a risca branca no flanco e o triângulo amarelo do rabo; as fêmeas
 * pardas, pintalgadas.
 */
const TEAL: [number, number, boolean][] = [[394, 638, true], [412, 644, false], [374, 646, false], [430, 636, true]]

function Teal({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={on(s, 2)}>
      {TEAL.map(([x, y, male], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${k % 2 ? -0.9 : 0.9} 0.9)`}>
          <g className="kk-pond-float" style={{ '--dx': `${6 + k * 2}px`, animationDuration: `${22 + k * 5}s`, animationDelay: `${-k * 7}s` } as CSSProperties}>
            <ellipse cy={1.2} rx={6.4} ry={1.2} fill="#0E1A14" opacity={0.3} />
            <path d="M6 0.4L16 -1M6 0.8L16 2.6" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.45} opacity={0.5} />
            <use href={`#${def.id(`kk-pond-teal${k}`)}`} transform="matrix(1 0 0 -0.7 0 0.4)" opacity={0.35} />
            <g id={def.id(`kk-pond-teal${k}`)}>
            <path d={DUCK_BODY} fill={male ? '#8E8E8A' : '#8A7258'} />
            <path d={DUCK_HEAD} fill={male ? '#7A3A20' : '#7E6850'} />
            {male ? (
              <>
                <path d="M-6.2 -7.8C-4.6 -8.6 -2.6 -8.2 -1.4 -6.6C-2.8 -6.6 -4.6 -6.8 -6 -7.2Z" fill="#2E6A4A" />
                <path d="M-6.2 -7.8C-4.6 -8.6 -2.6 -8.2 -1.4 -6.6" fill="none" stroke="#E8DCB0" strokeWidth={0.3} />
                <path d="M-4 -2.6H3.4" stroke="#F2F0EA" strokeWidth={0.5} />
                <path d="M-3 -1.4h6M-2 -3.6h5" stroke="#6E6E6A" strokeWidth={0.25} />
                <path d="M4.4 -2.6L6.4 -1.4L6 0H4.4Z" fill="#E8C850" />
              </>
            ) : (
              <path d="M-3 -2.4h0.8M-1 -3.2h0.8M1 -2.2h0.8M3 -3h0.8M0 -1.2h0.8M-6.4 -7.4l2.6 0.6" stroke="#4A3A28" strokeWidth={0.5} strokeLinecap="round" />
            )}
            <path d="M-6.9 -7.4L-9 -6.9L-6.8 -6.4Z" fill="#2A2824" />
            <circle cx={-5.6} cy={-7.8} r={0.35} fill="#1A1410" />
            </g>
          </g>
        </g>
      ))}
      {/* Uma fêmea de rabo para cima, catando no fundo, só o traseiro e os pés laranja fora d'água. */}
      <g transform="translate(450 650) scale(0.9)">
        <g className="kk-pond-bob">
          <ellipse cy={0.6} rx={4} ry={1} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} />
          <path d="M-3.4 0C-3.4 -2 -1.6 -4 0.6 -5.2L2.6 -6.4C3.4 -4.4 3.8 -2 3.4 0Z" fill="#8A7258" />
          <path d="M0.6 -5.2l2.4 -3.4l0.6 2.2ZM-1 -3.6h0.8M1 -2.6h0.8M-2 -1.4h0.8" fill="#5A4A36" stroke="#4A3A28" strokeWidth={0.4} />
          <path d="M-1.4 -4.2l-1.4 -2.2l1.2 0.2ZM1.6 -4.6l0.4 -2.6l0.8 1Z" fill="#D88A3A" />
        </g>
      </g>
    </g>
  )
}

/*
 * Karugamo, a marreca de bico preto com a ponta amarela que mora o ano todo em Quioto, no fim da primavera atravessa o
 * lago com a fila de patinhos amarelo-pardos atrás.
 */
const DUCKLINGS = [10, 16, 21.4, 27, 33.6]

function Karugamo({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0)} transform="translate(440 574)">
      <g className="kk-pond-swim" style={{ '--dx': '-190px', '--dy': '6px', animationDuration: '80s', animationDelay: '-24s' } as CSSProperties}>
        <path d="M6 0.4L40 -2M6 0.8L40 4" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.45} opacity={0.5} />
        <ellipse cy={1.2} rx={6.6} ry={1.3} fill="#0E1A14" opacity={0.3} />
        <path d={DUCK_BODY} fill="#5E5040" />
        <path d="M-3 -3.4q1 0.6 2 0M0 -3.8q1 0.6 2 0M3 -3.4q1 0.6 2 0M-1.6 -2q1 0.6 2 0M1.6 -2q1 0.6 2 0" fill="none" stroke="#B8A27E" strokeWidth={0.35} />
        <path d="M3.4 -3.6l2.4 0.6" stroke="#3A5A8A" strokeWidth={0.6} />
        <path d={DUCK_HEAD} fill="#C8B896" />
        <path d="M-6.6 -8.6C-5 -10 -3 -10 -1.6 -8.8L-2 -8C-3.4 -8.8 -5 -8.8 -6.4 -8Z" fill="#3E3428" />
        <path d="M-6.6 -7.2L-2 -6.8" stroke="#4A3E30" strokeWidth={0.5} />
        <path d="M-6.9 -7.4L-9.2 -6.9L-6.8 -6.4Z" fill="#1E1E1C" />
        <path d="M-8.6 -7.1l-0.6 0.2l0.6 0.2Z" fill="#E8C830" />
        <circle cx={-5.4} cy={-7.8} r={0.35} fill="#1A1410" />
        {DUCKLINGS.map((x, k) => (
          <g key={x} transform={`translate(${x} ${(k % 2) * 0.6})`}>
            <g className="kk-pond-bob" style={{ animationDelay: `${-k * 0.5}s` }}>
              <path d="M-2.2 0C-2.6 -1.2 -1.6 -2.2 0 -2.2C0.6 -2.2 1 -3.2 1.8 -3.2C2.6 -3.2 2.8 -2.4 2.6 -1.8C2.4 -1 2 -0.4 1.6 0Z" fill="#B8984E" transform="scale(-1 1)" />
              <path d="M-1.8 -3.2C-1 -3.4 -0.4 -3 -0.2 -2.4M0.4 -2l1.4 0.2" fill="none" stroke="#5A4426" strokeWidth={0.4} />
              <path d="M-2.6 -2.6l-0.9 0.2l0.9 0.3Z" fill="#3A3020" />
            </g>
          </g>
        ))}
      </g>
    </g>
  )
}

/*
 * Na primavera e no verão uma tartaruga atravessa o lago com só a cabeça fora d'água, de pescoço riscado de amarelo
 * (kusagame), abrindo o V da esteira.
 */
function SwimmingTurtle({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 1)} transform="translate(1000 586)">
      <g className="kk-pond-swim" style={{ '--dx': '-90px', '--dy': '14px', animationDuration: '48s', animationDelay: '-20s' } as CSSProperties}>
        <path d="M2 0.4L16 -1.6M2 0.6L16 2.8M10 0.4L24 -0.4M10 0.8L24 2" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.45} opacity={0.6} />
        <ellipse cy={0.3} rx={3.2} ry={0.8} fill="none" stroke={PALETTE.light[s]} strokeWidth={0.4} opacity={0.6} />
        <path d="M-2.6 0C-2.8 -1.4 -1.8 -2.6 -0.4 -2.6C0.8 -2.6 1.6 -1.8 1.6 -0.6L1.8 0Z" fill="#4A4834" />
        <path d="M-1.6 -1.2h2.6M-0.8 -0.4h2.2" stroke="#C8B040" strokeWidth={0.35} />
        <circle cx={-1.6} cy={-1.9} r={0.35} fill="#101008" />
      </g>
    </g>
  )
}

/*
 * Biguá (kawau) no inverno, pousado na pedra perto da margem leste com as asas abertas para secar, como fazem depois
 * de mergulhar: preto de reflexo bronzeado, a face branca, a pele amarela no bico em gancho.
 */
function Cormorant({ s }: { s: Season }) {
  return (
    <g transform="translate(1121 462.4) scale(0.85)" opacity={on(s, 3)}>
      <path d="M-1 -6C-4 -9 -9 -12 -13 -11C-12 -9 -11 -6 -12 -3C-9 -3.6 -5 -4 -1.4 -3.4ZM1 -6C4 -9 9 -12 13 -11C12 -9 11 -6 12 -3C9 -3.6 5 -4 1.4 -3.4Z" fill="#1E2220" />
      <path d="M-12 -9l2 1.6M-12 -6.6l2.4 1M-11.6 -4.4l2.6 0.6M12 -9l-2 1.6M12 -6.6l-2.4 1M11.6 -4.4l-2.6 0.6" stroke="#4A4E44" strokeWidth={0.4} />
      <path d="M-2.2 0C-2.6 -3 -2.2 -7 0 -8C2.2 -7 2.6 -3 2.2 0Z" fill="#242824" />
      <path d="M-1.2 -7.6C-1.4 -9.4 -0.6 -11 0.6 -11.4C1.6 -11.6 2.2 -10.8 1.8 -10C1.2 -9 0.8 -8.4 1 -7.4Z" fill="#242824" />
      <path d="M1.6 -10.8L4.2 -10.2L4 -9.6L1.8 -9.8Z" fill="#3A3A30" />
      <path d="M1 -10.2C1.6 -9.8 2 -9.4 2.2 -9" fill="none" stroke="#E8C040" strokeWidth={0.5} />
      <path d="M0.2 -9.8C0.6 -9.2 0.8 -8.6 0.6 -8" fill="none" stroke="#F2F0EA" strokeWidth={0.5} />
      <circle cx={1} cy={-10.6} r={0.3} fill="#3AA070" />
      <path d="M-1 0l-0.6 1.2M1 0l0.6 1.2" stroke="#1A1C1A" strokeWidth={0.6} />
      <path d="M-11.6 -10.4C-8 -10.6 -4 -8 -1.4 -5.6" fill="none" stroke="#6A6A52" strokeWidth={0.4} opacity={0.6} />
    </g>
  )
}

// Teia entre os juncos da ponta leste da Ashiwara-jima, que o orvalho das manhãs de outono deixa à mostra.
const WEB_C: Pt = [492, 482]
const WEB = [
  ...Array.from({ length: 9 }, (_, k) => {
    const [dx, dy] = polar(5.6, k * 40 + 10)
    return `M${pt(WEB_C)}l${num(dx)} ${num(dy * 0.8)}`
  }),
  ...[1.6, 2.8, 4, 5].map((r) => `M${Array.from({ length: 10 }, (_, k) => {
    const [dx, dy] = polar(r, k * 40 + 10)
    return pt([WEB_C[0] + dx, WEB_C[1] + dy * 0.8])
  }).join('L')}`),
].join('')
const WEB_DEW = Array.from({ length: 12 }, (_, k) => {
  const [dx, dy] = polar(1.6 + (k % 4) * 1.2, k * 40 + 30)
  return dot([WEB_C[0] + dx, WEB_C[1] + dy * 0.8], 0.25)
}).join('')

/*
 * Besouros-girinos (mizusumashi) no verão: pontinhos pretos que rodam em círculos rápidos rente à beira, cada um com o
 * anelzinho que abre na água.
 */
const WHIRLS: [number, number, number][] = [[240, 506, 5], [1150, 476, 4], [520, 552, 3]]

/*
 * Libélulas pondo ovos: batem a ponta do abdome na água, sobem e batem de novo, e cada toque abre um círculo. No verão,
 * a shiokara-tonbo azul-acinzentada sozinha; no outono, a aka-tonbo vermelha em tandem, o macho segurando a fêmea pela
 * nuca enquanto ela bate.
 */
const DIPPERS: [Pt, number, number][] = [[[402, 612], 1, 0], [[760, 676], 1, 2.1], [[1060, 590], 1, 1.2], [[248, 652], 2, 0.4], [[700, 618], 2, 1.5], [[1012, 664], 2, 0.9], [[1180, 702], 2, 2.6]]
const DRAGONFLY = {
  body: 'M0 0l-1.6 -3.2l-0.4 -5.2',
  wings: `${blob([-3.2, -6.4], 3.4, 0.9, 7610, 0.1)}${blob([1.2, -6.6], 3.4, 0.9, 7611, 0.1)}${blob([-2.6, -5.4], 2.8, 0.8, 7612, 0.1)}${blob([1.4, -5.6], 2.8, 0.8, 7613, 0.1)}`,
}

function Dippers({ s }: { s: Season }) {
  return (
    <g>
      {DIPPERS.map(([[x, y], kind, delay], k) => {
        const tone = kind === 1 ? '#6A8AA8' : '#C4321E'
        const sc = 0.7 + depth(y) * 0.6
        return (
          <g key={k} opacity={on(s, kind as Season)} className="kk-pond-float" style={{ '--dx': `${num(10 + noise(k + 7620) * 20)}px`, animationDuration: `${num(18 + noise(k + 7621) * 14)}s` } as CSSProperties}>
            <ellipse className="kk-pond-ring" cx={x} cy={y} rx={7 * sc} ry={2.2 * sc} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} style={{ animationDuration: '1.6s', animationDelay: `${-delay}s` }} />
            <g transform={`translate(${x} ${y}) scale(${num(sc)})`}>
              <g className="kk-pond-dip" style={{ animationDelay: `${-delay}s` }}>
                {/* No tandem, o macho vai na frente, preso à nuca dela, e repete o mergulho junto. */}
                {kind === 2 && <path d="M-2 -8.4l2.8 -3l0.6 -5.6" fill="none" stroke={tone} strokeWidth={1} strokeLinecap="round" />}
                {kind === 2 && <path d={DRAGONFLY.wings} transform="translate(2.6 -8.6)" fill="#E8EEF2" opacity={0.5} />}
                <path d={DRAGONFLY.wings} fill="#E8EEF2" opacity={0.55} />
                <path d={DRAGONFLY.body} fill="none" stroke={tone} strokeWidth={1.1} strokeLinecap="round" />
                <circle cx={-2} cy={-8.6} r={0.9} fill={kind === 1 ? '#2A3A4A' : '#8A2414'} />
              </g>
            </g>
          </g>
        )
      })}
    </g>
  )
}

/*
 * Girinos (otamajakushi) da primavera na água rasa da margem de cá: bandos que derivam devagar sobre o fundo, cada um
 * abanando o rabo.
 */
const TADPOLES = [[150, 672, 9], [300, 690, 12], [460, 704, 7], [92, 640, 6]].flatMap(([cx, cy, n], b) =>
  Array.from({ length: n }, (_, k): [Pt, number, number] => [[cx + (noise(b * 20 + k + 7700) - 0.5) * 34, cy + (noise(b * 20 + k + 7701) - 0.5) * 12], -30 + noise(b * 20 + k + 7702) * 240, b]))

function Tadpoles({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0) * 0.8}>
      {[0, 1, 2, 3].map((b) => (
        <g key={b} className="kk-pond-float" style={{ '--dx': `${num(6 + b * 3)}px`, animationDuration: `${num(22 + b * 7)}s` } as CSSProperties}>
          {TADPOLES.filter(([, , band]) => band === b).map(([[x, y], angle], k) => (
            <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(angle)}) scale(${num(0.8 + depth(y) * 0.5)})`}>
              <path className="kk-pond-tail" d="M0 0q2.4 0.8 4.6 -0.3" fill="none" stroke="#2A2620" strokeWidth={0.6} strokeLinecap="round" style={{ animationDuration: `${num(0.5 + noise(k + b * 20 + 7703) * 0.5)}s` }} />
              <ellipse rx={1.4} ry={1.05} fill="#2A2620" />
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

function Whirligigs({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 1)}>
      {WHIRLS.map(([x, y, n], w) => (
        <g key={w} transform={`translate(${x} ${y}) scale(1 0.35)`}>
          {Array.from({ length: n }, (_, k) => (
            <g key={k} className="kk-pond-whirl" style={{ animationDuration: `${2 + noise(w * 10 + k + 7100) * 2.4}s`, animationDirection: k % 2 ? 'reverse' : 'normal', animationDelay: `${-k * 0.7}s` }}>
              <ellipse cx={3 + noise(w * 10 + k + 7110) * 7} rx={2.2} ry={2.2} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.3} vectorEffect="non-scaling-stroke" />
              <ellipse cx={3 + noise(w * 10 + k + 7110) * 7} rx={0.8} ry={1.6} fill="#141614" />
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

// Flocos de neve que caem na água escura e somem: pontinhos brancos que acendem e se apagam em quatro turnos.
const MELT = Array.from({ length: 4 }, (_, g) => Array.from({ length: 30 }, (_, k) => {
  const i = g * 100 + k + 7200
  const y = SHORE + 20 + noise(i) ** 0.7 * 268
  return dot([noise(i + 1) * W, y], 0.5 + depth(y) * 1.2, 0.3 + depth(y) * 0.5)
}).join(''))

function Melt({ s }: { s: Season }) {
  return (
    <g fill={SNOW} opacity={on(s, 3)}>
      {MELT.map((d, k) => <path key={k} className="kk-pond-melt" style={{ animationDelay: `${-k * 1.1}s` }} d={d} />)}
    </g>
  )
}

/*
 * Rajada que atravessa o lago: uma mancha de água encrespada (traços curtos e escuros, mais miúdos nas bordas) que
 * entra por um lado, corre e se desfaz; no inverno, mais rara e fraca.
 */
const GUST = Array.from({ length: 70 }, (_, k) => {
  const [dx, dy] = polar(Math.sqrt(noise(k + 7400)), noise(k + 7401) * 360)
  const l = 3 + (1 - Math.hypot(dx, dy)) * 6
  return `M${num(dx * 90)} ${num(dy * 14)}q${num(l / 2)} -0.8 ${num(l)} 0`
}).join('')
const GUST_ON = [0.5, 0.35, 0.55, 0.25]

function Gust({ s }: { s: Season }) {
  return (
    <g transform="translate(0 600)" opacity={GUST_ON[s]}>
      <path className="kk-pond-gust" d={GUST} fill="none" stroke={RIPPLE_DARK[s]} strokeWidth={0.8} strokeLinecap="round" />
      <path className="kk-pond-gust" d={GUST} transform="translate(3 1.2)" fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

/*
 * Bolhas do lodo que sobem do fundo raso na água morna e estouram na tona, deixando um anelzinho.
 */
const BUBBLES: Pt[] = [[620, 690], [700, 676], [1040, 640], [180, 588], [880, 712], [470, 612]]

function Bubbles({ s }: { s: Season }) {
  return (
    <g fill="none" opacity={on(s, 0, 1)}>
      {BUBBLES.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <circle className="kk-pond-pop" style={{ animationDelay: `${-k * 1.7}s` }} r={0.8} fill={PALETTE.light[s]} />
          <ellipse className="kk-pond-rise" style={{ animationDelay: `${-k * 1.7 - 0.1}s`, animationDuration: '9s' }} rx={6} ry={1.6} stroke={PALETTE.skyLow[s]} strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </g>
  )
}

/*
 * Garça-real que atravessa o lago voando baixo, devagar, de pescoço recolhido em S, pernas esticadas para trás e as
 * asas largas de pontas negras batendo fundo; passa de tempos em tempos na primavera e no outono.
 */
function HeronFlight({ s }: { s: Season }) {
  return (
    <g opacity={on(s, 0, 2)} transform="translate(-40 476)">
      <g className="kk-pond-fly">
        <g transform="scale(0.9)">
          <path className="kk-pond-flap" d="M1 -1C-2 -9 -9 -14 -15 -13C-11 -9 -6 -4 -2 0Z" fill="#5E666E" />
          <path d="M-10 0C-6 -2.4 4 -2.6 8 -1C10 -0.2 10 1 8 1.4C4 2.2 -6 2 -10 0Z" fill="#8C949C" />
          <path d="M-10 0.4L-21 1.4M-10 0.8L-21 2.2" stroke="#8A7A50" strokeWidth={0.7} strokeLinecap="round" />
          <path d="M7 -1C8.4 -3.4 11.4 -3.6 12.6 -1.8C13 -0.6 12 0.6 10 0.6C8.8 0.6 7.6 0.2 7 -1Z" fill="#E6E8E6" />
          <path d="M9.6 -3C11 -3.4 12.6 -2.8 13 -2.2" fill="none" stroke="#1C1E22" strokeWidth={0.6} />
          <path d="M12.6 -2L18.6 -1.2L12.6 -0.8Z" fill="#D8B040" />
          <circle cx={12} cy={-1.9} r={0.3} fill="#101010" />
          <g className="kk-pond-flap">
            <path d="M0 0C-3 -10 -10 -16 -18 -16C-12 -10 -7 -4 -3 0.6Z" fill="#7A828C" />
            <path d="M-18 -16C-14 -12 -11 -9 -9 -6.4L-12 -8.6C-14 -11 -16 -13.4 -18 -16Z" fill="#22262A" />
          </g>
        </g>
      </g>
    </g>
  )
}

/*
 * O que a brisa empurra contra as ilhas e acumula na beira delas: pétalas na primavera, folhas de bordo no outono.
 */
const RIM_POINTS = [ASHI_WATER, KAME_WATER, TSURU_WATER].flatMap((water, w) => Array.from({ length: Math.round((water[0][0] - water[water.length - 1][0]) / 3) }, (_, k): Pt => {
  const i = w * 1000 + k + 7600
  const x = water[water.length - 1][0] + noise(i) * (water[0][0] - water[water.length - 1][0])
  return [x, yAt([...water].reverse(), x) + 0.8 + noise(i + 1) ** 2 * 6]
}))
const RIM_PETALS = RIM_POINTS.map((p) => dot(p, 0.9 + depth(p[1]) * 1.2, 0.45 + depth(p[1]) * 0.5)).join('')
const RIM_LEAVES = RIM_POINTS.filter((_, k) => k % 3 === 0).map((p, k) => mapleLeaf(p, 1.6 + depth(p[1]) * 3, k * 47)).join('')

function RimLitter({ s }: { s: Season }) {
  return (
    <g>
      <path d={RIM_PETALS} fill="#F6D4DE" opacity={on(s, 0) * 0.9} />
      <path d={RIM_LEAVES} fill={LEAF_COLORS[0]} opacity={on(s, 2) * 0.85} />
    </g>
  )
}

/*
 * Sombras das ilhas e pedras na água. O sol do sul joga a sombra de cada uma para o norte: uma faixa escura logo atrás
 * delas, que aparece entre os troncos e nas pontas; e a beira de cada uma escurece a água rente a ela, onde a margem
 * corta a luz do céu. No inverno, de céu fechado, quase somem.
 */
const behind = (top: Pt[], lift: number) => `${smooth(top.map(([x, y]): Pt => [x + 5, y - lift]))}${[...top].reverse().map((p) => `L${pt(p)}`).join('')}Z`
const underbank = (water: Pt[]) => `M${water.map(pt).join('L')}${[...water].reverse().map(([x, y]) => `L${num(x)} ${num(y + 2.6)}`).join('')}Z`
const ALL_ROCKS = [...Object.values(ROCKS), ...SMALL_ROCKS]
const CAST_SHADOWS = [
  behind(ASHI_TOP, 12),
  behind(KAME_TOP, 7),
  behind(TSURU_TOP, 9),
  ...ALL_ROCKS.map(({ at: [x, wl], w, h }) => dot([x + 3, wl - h * 0.45], w * 0.6, h * 0.45)),
].join('')
const UNDERBANKS = [
  underbank(ASHI_WATER),
  underbank(KAME_WATER),
  underbank(TSURU_WATER),
  ...ALL_ROCKS.map(({ at: [x, wl], w }) => dot([x, wl + 1.3], w * 0.55, 1.3)),
].join('')
const SHADOW_ON = [0.3, 0.34, 0.3, 0.12]

function IslandShadows({ s }: { s: Season }) {
  return (
    <g fill="#0A1410">
      <path d={CAST_SHADOWS} opacity={SHADOW_ON[s]} />
      <path d={UNDERBANKS} opacity={SHADOW_ON[s] * 0.9} />
    </g>
  )
}

/*
 * Linha d'água das margens. O reflexo começa colado na terra e com o mesmo tom dela, e assim não se via onde uma
 * acaba e o outro começa. Bem na beira a água rasante devolve um fio de céu, que separa a terra do reflexo; logo abaixo
 * dele o reflexo começa escuro, porque o que se espelha ali é o lado de baixo do barranco, na sombra, e clareia em
 * poucos px. A faixa é mais funda nas ilhas da frente, mais perto de quem olha.
 */
const EDGE_SHADE = [0.55, 0.6, 0.55, 0.32]
const SKIM = [0.85, 0.9, 0.85, 0.7]
const shoreBand = (water: Pt[], deep: number) => `M${water.map(pt).join('L')}${[...water].reverse().map(([x, y]) => `L${num(x)} ${num(y + deep)}`).join('')}Z`
const skim = (water: Pt[]) => `M${water.map(([x, y]) => pt([x, y + 0.6])).join('L')}`
const ISLAND_BANDS = [shoreBand(ASHI_WATER, 16), shoreBand(KAME_WATER, 15), shoreBand(TSURU_WATER, 10)]
const ROCK_BANDS = ALL_ROCKS.map(({ at: [x, wl], w }) => `M${num(x - w * 0.55)} ${num(wl)}Q${num(x)} ${num(wl + 4 + w * 0.2)} ${num(x + w * 0.55)} ${num(wl)}Z`).join('')
const ISLAND_SKIM = [ASHI_WATER, KAME_WATER, TSURU_WATER].map(skim).join('')
const ROCK_SKIM = ALL_ROCKS.map(({ at: [x, wl], w }) => `M${num(x - w * 0.5)} ${num(wl + 0.5)}h${num(w)}`).join('')

function Waterline({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-pond-edge-north')} x1="0" y1={SHORE} x2="0" y2={SHORE + 22} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A1410" stopOpacity={EDGE_SHADE[s]} />
          <stop offset="0.35" stopColor="#0A1410" stopOpacity={EDGE_SHADE[s] * 0.55} />
          <stop offset="1" stopColor="#0A1410" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-edge')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A1410" stopOpacity={EDGE_SHADE[s]} />
          <stop offset="0.4" stopColor="#0A1410" stopOpacity={EDGE_SHADE[s] * 0.5} />
          <stop offset="1" stopColor="#0A1410" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect y={SHORE} width={W} height={22} fill={def.url('kk-pond-edge-north')} />
      {ISLAND_BANDS.map((d, k) => <path key={k} d={d} fill={def.url('kk-pond-edge')} />)}
      <path d={ROCK_BANDS} fill={def.url('kk-pond-edge')} />
      <g fill="none" stroke={PALETTE.skyLow[s]} strokeLinecap="round" opacity={SKIM[s]}>
        <path d={`M0 ${SHORE + 0.7}H${W}`} strokeWidth={1.1} strokeDasharray="46 2 18 3 70 2 30 4" />
        <path d={ISLAND_SKIM} strokeWidth={1.2} />
        <path d={ROCK_SKIM} strokeWidth={0.7} />
      </g>
    </g>
  )
}

/*
 * Névoa rente à água. Na primavera, a bruma (harugasumi) branca-rosada; no outono, a névoa das manhãs frias (asagiri)
 * que se arrasta em faixas e se enrosca nas ilhas; no inverno, além das faixas, o vapor (kearashi) que sobe da água,
 * mais morna que o ar, em fiapos que crescem e somem.
 */
const WISPS = Array.from({ length: 11 }, (_, k): [Pt, number, number] => {
  const y = 446 + noise(k + 9100) * 70 + (k % 3) * 14
  return [[noise(k + 9101) * W, y], 90 + noise(k + 9102) * 160 * depth(y + 60), 3 + depth(y) * 6]
})
const STEAM = Array.from({ length: 16 }, (_, k): Pt => {
  const y = 470 + noise(k + 9200) * 210
  return [noise(k + 9201) * W, y]
}).filter(([x, y]) => x < 590 || x > 890 || y > 560)
const MIST_TONE = ['#F6E8EE', '#FFFFFF', '#F4EEE4', '#EEF2F4']
const MIST_ON = [0.4, 0, 0.75, 0.6]

function Mist({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g opacity={MIST_ON[s]}>
      <defs>
        <radialGradient id={def.id('kk-pond-mist')}>
          <stop offset="0" stopColor={MIST_TONE[s]} stopOpacity={0.8} />
          <stop offset="0.6" stopColor={MIST_TONE[s]} stopOpacity={0.35} />
          <stop offset="1" stopColor={MIST_TONE[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      {WISPS.map(([[x, y], rx, ry], k) => (
        <ellipse key={k} className="kk-pond-mist" cx={x} cy={y} rx={rx} ry={ry} fill={def.url('kk-pond-mist')}
          style={{ '--dx': `${num(12 + noise(k + 9103) * 30)}px`, animationDuration: `${num(38 + noise(k + 9104) * 30)}s`, animationDelay: `${num(-noise(k + 9105) * 60)}s` } as CSSProperties} />
      ))}
      <g opacity={on(s, 3)}>
        {STEAM.map(([x, y], k) => (
          <ellipse key={k} className="kk-pond-steam" cx={x} cy={y - 4 * depth(y)} rx={3 + depth(y) * 7} ry={2 + depth(y) * 5} fill={def.url('kk-pond-mist')}
            style={{ animationDuration: `${num(7 + noise(k + 9202) * 6)}s`, animationDelay: `${num(-noise(k + 9203) * 12)}s` }} />
        ))}
      </g>
    </g>
  )
}

/*
 * Profundidade da água (Fresnel). Ao longe a vista rasa faz a água espelhar quase tudo e clarear com o céu; perto de quem
 * olha ela espelha menos e fica transparente: o reflexo esmaece sob o tom do corpo d'água e aparece o fundo raso, com o
 * lodo, a areia em ondinhas, as pedras, o kuromo, os rastros dos caramujos (tanishi) e as sombras que as folhas e as
 * pedras deitam lá embaixo. O fundo vem em três faixas, cada vez mais nítidas para a frente.
 */
const BODY = ['#2C4A3E', '#1C4236', '#3A4232', '#263840']
const SILT_LIGHT = ['#7A7252', '#6A6A4C', '#7A6A4C', '#6C6C64']
// Quanto do fundo aparece: o verão turva com as algas, o outono e o inverno frios deixam a água limpa.
const CLARITY = [0.8, 0.62, 0.9, 1]
// O fundo vem em três faixas (os traços engrossam de uma para a outra); a nitidez cresce por uma máscara em degradê
// única, para as bordas das faixas não virarem emendas retas no lago.
const BED_BANDS: [number, number][] = [[566, 612], [612, 662], [662, 722]]
// Pedras e as sombras ficam fora da parte do fundo que a margem da frente esconde (abaixo dela à esquerda).
const underFront = (x: number, y: number) => x < 600 && y > 632 + x * 0.12
const bedSpot = (y0: number, y1: number, seed: number, k: number): Pt => [noise(seed + k * 3) * W, y0 + noise(seed + k * 3 + 1) * (y1 - y0)]
const bed = ([y0, y1]: [number, number], seed: number) => {
  const spots = (n: number, s0: number) => Array.from({ length: n }, (_, k) => bedSpot(y0, y1, s0, k)).filter(([x, y]) => !underFront(x, y))
  const stones = spots(Math.round((y1 - y0) / 4), seed + 40).map(([x, y], k) => ({ at: [x, y] as Pt, r: (2 + depth(y) * 11) * (0.5 + noise(seed + k + 41)) }))
  const weeds = spots(16, seed + 80).map(([x, y], k) => {
    const h = (5 + depth(y) * 16) * (0.6 + noise(seed + k + 81) * 0.7)
    return { at: [x, y] as Pt, h, lean: (noise(seed + k + 82) - 0.5) * h * 0.6 }
  })
  return {
    silt: spots(14, seed).map(([x, y], k) => blob([x, y], (14 + depth(y) * 60) * (0.5 + noise(seed + k + 2)), 1 + depth(y) * 4, seed + k * 7, 0.5)).join(''),
    sand: spots(10, seed + 20).map(([x, y], k) => blob([x, y], (10 + depth(y) * 40) * (0.5 + noise(seed + k + 22)), 0.8 + depth(y) * 2.6, seed + k * 7 + 23, 0.4)).join(''),
    // Ondinhas de areia que a corrente fraca desenha: traços curtos e paralelos, mais largos perto.
    ripples: spots(18, seed + 60).map(([x, y]) => {
      const d = depth(y)
      const l = 6 + d * 18
      return Array.from({ length: 3 }, (_, j) => `M${num(x + j * 0.6)} ${num(y + j * (1 + d * 2.4))}q${num(l / 2)} ${num(-0.6 - d)} ${num(l)} 0`).join('')
    }).join(''),
    stones: stones.map(({ at, r }, k) => blob(at, r, r * 0.42, seed + k * 5 + 43, 0.35)).join(''),
    // O alto de cada pedra pega a luz que entra; a de trás (para o norte) é a sombra que ela deita no fundo.
    stoneLit: stones.map(({ at: [x, y], r }, k) => blob([x - r * 0.25, y - r * 0.16], r * 0.55, r * 0.16, seed + k * 5 + 44, 0.3)).join(''),
    stoneShadow: stones.map(({ at: [x, y], r }) => dot([x + r * 0.5, y - r * 0.34], r * 1.05, r * 0.3)).join(''),
    // Kuromo: hastes que sobem do fundo encurtadas pela vista rasa, com os verticilos de folhinhas em pares.
    weed: weeds.map(({ at: [x, y], h, lean }) => `M${num(x)} ${num(y)}q${num(lean * 0.3)} ${num(-h * 0.6)} ${num(lean)} ${num(-h)}`).join(''),
    whorls: weeds.map(({ at: [x, y], h, lean }) => {
      const w = 0.8 + depth(y) * 2
      return Array.from({ length: Math.max(2, Math.round(h / 4)) }, (_, j) => {
        const t = (j + 0.6) / Math.max(2, Math.round(h / 4))
        const [wx, wy] = [x + lean * t * t, y - h * t]
        return `M${num(wx - w)} ${num(wy + w * 0.3)}L${num(wx)} ${num(wy)}L${num(wx + w)} ${num(wy + w * 0.3)}`
      }).join('')
    }).join(''),
    // Rastros dos caramujos no lodo, com o caramujo na ponta de alguns.
    trails: spots(6, seed + 100).map(([x, y], k) => {
      const l = 10 + depth(y) * 30
      return `M${num(x)} ${num(y)}q${num(l * 0.3)} ${num(-1.4)} ${num(l * 0.5)} ${num(0.4)}t${num(l * 0.5)} ${num(noise(seed + k + 101) - 0.5)}`
    }).join(''),
    snails: spots(6, seed + 100).filter((_, k) => k % 2 === 0).map(([x, y]) => dot([x + 10 + depth(y) * 30, y + 0.4], 0.6 + depth(y) * 1.4, 0.4 + depth(y))).join(''),
  }
}
const BED = BED_BANDS.map((b, k) => bed(b, 9400 + k * 200))
// Galho afundado perto da frente, com o limo nos ramos.
const SUNKEN_BRANCH = 'M640 700Q700 688 780 694Q820 697 860 690M700 691q8 -6 20 -8M760 694q10 6 22 6M812 694q6 -7 18 -9'
const SUNKEN_BRANCH_LIT = 'M642 698.6Q700 686.6 780 692.6Q820 695.6 858 688.6'
// Sombra no fundo das folhas de nenúfar mais perto, deitada para o norte e um pouco à direita (o sol vem de trás de quem
// olha), mais longe da folha quanto mais funda a água.
const LILY_BED_SHADOWS = LILIES.filter((l) => l.at[1] > 560).map((l) => dot([l.at[0] + l.r * 0.5, l.at[1] - l.r * 0.6], l.r * 1.1, l.r * 0.3)).join('')
// Brilho rasante ao longe: riscas finíssimas e juntas junto à margem norte, onde a água espelha mais.
const SHEEN = Array.from({ length: 16 }, (_, r) => {
  const y = SHORE + 3 + r ** 1.5 * 0.9
  return Array.from({ length: 26 }, (_, k) => {
    const i = 9800 + r * 40 + k
    return `M${num(noise(i) * W)} ${num(y + noise(i + 1) * 0.8)}h${num(2 + noise(i + 2) * (4 + r))}`
  }).join('')
}).join('')
// Marolas largas perto de quem olha: a crista clara e o vale escuro, compridos e espaçados.
const SWELLS = Array.from({ length: 9 }, (_, k): Pt => [noise(k + 9901) * 900 + 40, 640 + k * 9 + noise(k + 9900) * 6]).filter(([x, y]) => !underFront(x, y)).map(([x, y], k) => {
  const l = 120 + noise(k + 9902) * 200
  return { crest: `M${num(x)} ${num(y)}q${num(l / 2)} -2.6 ${num(l)} 0`, trough: `M${num(x + 6)} ${num(y + 2.4)}q${num(l / 2)} -2 ${num(l - 12)} 0` }
})

/*
 * Raios d'água: com o sol atrás de quem olha, a luz que entra na água limpa parece sair do ponto em volta da sombra da
 * própria cabeça (o ponto antissolar), em fachos que se abrem para a frente e somem na fundura. Partículas suspensas
 * (o pó do lodo e o plâncton), graúdas e desfocadas perto, miúdas ao longe, dão corpo à água entre a superfície e o fundo.
 */
const RAY_FROM: Pt = [820, 560]
const RAYS = Array.from({ length: 11 }, (_, k) => {
  const x = 380 + k * 82 + (noise(k + 9980) - 0.5) * 30
  const w = 8 + noise(k + 9981) * 16
  return `M${pt(RAY_FROM)}L${num(x - w)} ${H}L${num(x + w)} ${H}Z`
}).join('')
const RAY_ON = [0.7, 1, 0.8, 0.15]
const SPECKS = [0, 1].map((tone) => Array.from({ length: 70 }, (_, k) => {
  const i = 9990 + tone * 200 + k * 2
  const y = 590 + noise(i) ** 0.7 * 130
  const x = noise(i + 1) * W
  return underFront(x, y) ? '' : dot([x, y], 0.3 + depth(y) * 1.2, 0.2 + depth(y) * 0.7)
}).join(''))

function Depths({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-pond-body')} x1="0" y1={SHORE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor={BODY[s]} stopOpacity={0} />
          <stop offset="0.75" stopColor={BODY[s]} stopOpacity={0.38} />
          <stop offset="1" stopColor={BODY[s]} stopOpacity={0.68} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-sheen')} x1="0" y1={SHORE} x2="0" y2={SHORE + 60} gradientUnits="userSpaceOnUse">
          {/* Nasce transparente na linha d'água: com a borda opaca, o brilho marcava uma faixa clara rente à margem. */}
          <stop offset="0" stopColor={PALETTE.skyLow[s]} stopOpacity={0} />
          <stop offset="0.35" stopColor={PALETTE.skyLow[s]} stopOpacity={0.1} />
          <stop offset="1" stopColor={PALETTE.skyLow[s]} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kk-pond-ray')} x1="0" y1={RAY_FROM[1]} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="0.5" stopColor={PALETTE.light[s]} stopOpacity={0.05} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0.13} />
        </linearGradient>
        {/* Terra das ilhas: o lado de trás, mais longe, clareia no ar; a beira de frente, de onde a terra cai na água, escurece. */}
        <linearGradient id={def.id('kk-pond-ground-depth')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0.28} />
          <stop offset="0.45" stopColor={PALETTE.haze[s]} stopOpacity={0} />
          <stop offset="0.8" stopColor="#0A1410" stopOpacity={0} />
          <stop offset="1" stopColor="#0A1410" stopOpacity={0.22} />
        </linearGradient>
        {/* Volume das pedras do lago, como as da margem: luz no alto à esquerda, escuro embaixo à direita. */}
        <radialGradient id={def.id('kk-pond-rock-volume')} cx="0.32" cy="0.2" r="0.95">
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.22} />
          <stop offset="0.45" stopColor={PALETTE.light[s]} stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </radialGradient>
        <linearGradient id={def.id('kk-pond-bed-fade')} x1="0" y1="560" x2="0" y2="722" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity={0.4} />
          <stop offset="0.65" stopColor="#FFFFFF" stopOpacity={0.75} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={1} />
        </linearGradient>
        <mask id={def.id('kk-pond-bed-mask')} maskUnits="userSpaceOnUse" x="0" y="540" width={W} height="190">
          <rect y="540" width={W} height="190" fill={def.url('kk-pond-bed-fade')} />
        </mask>
        <filter id={def.id('kk-pond-bed-soft')} x="-0.05" y="-0.3" width="1.1" height="1.6">
          <feGaussianBlur stdDeviation="1.2 0.6" />
        </filter>
      </defs>
      <rect y={SHORE} width={W} height={60} fill={def.url('kk-pond-sheen')} />
      <path d={SHEEN} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.3} opacity={0.5} />
      <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-pond-body')} />
      <g mask={def.url('kk-pond-bed-mask')} opacity={CLARITY[s]}>
      {BED.map((b, k) => (
        <g key={k}>
          <path d={b.silt} fill={SOIL[s]} opacity={0.75} />
          <path d={b.sand} fill={SILT_LIGHT[s]} opacity={0.55} />
          <path d={b.ripples} fill="none" stroke={SILT_LIGHT[s]} strokeWidth={0.4 + k * 0.3} opacity={0.4} />
          <path d={b.trails} fill="none" stroke={shade(SOIL[s], 0.6)} strokeWidth={0.3 + k * 0.25} opacity={0.6} />
          <g filter={def.url('kk-pond-bed-soft')}>
            <path d={b.stoneShadow} fill="#0A1410" opacity={0.45} />
          </g>
          <path d={b.stones} fill={shade(PALETTE.rock[s], 0.5)} stroke={shade(PALETTE.rock[s], 0.3)} strokeWidth={0.3} />
          <path d={b.stoneLit} fill={shade(PALETTE.rock[s], 1.1)} opacity={0.75} />
          <path d={b.snails} fill="#3A3226" />
          <path d={b.weed} fill="none" stroke={WEED[s]} strokeWidth={0.4 + k * 0.35} strokeLinecap="round" opacity={on(s, 0, 1, 2) * 0.9 + on(s, 3) * 0.4} />
          <path d={b.whorls} fill="none" stroke={shade(WEED[s], 1.25)} strokeWidth={0.25 + k * 0.2} strokeLinecap="round" opacity={on(s, 0, 1, 2) * 0.8 + on(s, 3) * 0.3} />
        </g>
      ))}
      </g>
      <g opacity={CLARITY[s] * 0.8}>
        <path d={SUNKEN_BRANCH} fill="none" stroke="#2E281E" strokeWidth={2.2} strokeLinecap="round" />
        <path d={SUNKEN_BRANCH_LIT} fill="none" stroke={shade(SOIL[s], 1.6)} strokeWidth={0.5} opacity={0.6} />
        <path d={SUNKEN_BRANCH} fill="none" stroke={WEED[s]} strokeWidth={0.8} strokeDasharray="3 5" opacity={0.6} />
      </g>
      <g filter={def.url('kk-pond-bed-soft')} opacity={LILY_LEAF_ON[s] * CLARITY[s]}>
        <path d={LILY_BED_SHADOWS} fill="#0A1410" opacity={0.35} />
      </g>
      <path d={RAYS} fill={def.url('kk-pond-ray')} opacity={RAY_ON[s] * CLARITY[s]} />
      <g opacity={CLARITY[s] * 0.5}>
        <path d={SPECKS[0]} fill={SILT_LIGHT[s]} />
        <path d={SPECKS[1]} fill={shade(SOIL[s], 0.8)} />
      </g>
      {/* As marolas largas de perto, por cima do fundo. */}
      <g fill="none" strokeLinecap="round" opacity={[0.8, 0.7, 0.8, 0.4][s]}>
        <path d={SWELLS.map((w) => w.trough).join('')} stroke={RIPPLE_DARK[s]} strokeWidth={2} opacity={0.22} />
        <path d={SWELLS.map((w) => w.crest).join('')} stroke={PALETTE.skyLow[s]} strokeWidth={1.4} opacity={0.3} />
      </g>
    </g>
  )
}

/*
 * A parte das ilhas e pedras debaixo d'água, vista através dela: o talude submerso de cada ilha, mais escuro e esverdeado
 * logo abaixo da linha d'água, com pedras soltas no pé, e o volume de cada pedra que continua para baixo, apagando-se.
 * Mais visível quanto mais perto de quem olha.
 */
const slope = (water: Pt[], d: number) => `M${water.map(pt).join('L')}${[...water].reverse().map(([x, y], k) => `L${num(x)} ${num(y + d * (0.7 + noise(k + 9950) * 0.6))}`).join('')}Z`
const ISLAND_SLOPES = [[ASHI_WATER, 7], [KAME_WATER, 8], [TSURU_WATER, 5]] as const
const SLOPE_STONES = ISLAND_SLOPES.flatMap(([water, d], w) => Array.from({ length: Math.round((water[0][0] - water[water.length - 1][0]) / 9) }, (_, k) => {
  const x = water[water.length - 1][0] + 4 + noise(w * 100 + k + 9960) * (water[0][0] - water[water.length - 1][0] - 8)
  const y = yAt([...water].reverse(), x) + 1.5 + noise(w * 100 + k + 9961) * d * 0.8
  return blob([x, y], 1.2 + noise(w * 100 + k + 9962) * 2.2, 0.6 + noise(w * 100 + k + 9963), w * 100 + k + 9964, 0.4)
})).join('')
const SUBMERGED = ALL_ROCKS.map(({ at: [x, wl], w, h, lean }) =>
  `M${num(x - w / 2)} ${num(wl)}Q${num(x - w * 0.42 + lean * h * 0.2)} ${num(wl + h * 0.45 + 1)} ${num(x + lean * h * 0.1)} ${num(wl + h * 0.5 + 1)}Q${num(x + w * 0.48)} ${num(wl + h * 0.4 + 1)} ${num(x + w / 2)} ${num(wl)}Z`).join('')
const SUBMERGED_LIT = ALL_ROCKS.map(({ at: [x, wl], w, h }) => `M${num(x - w * 0.44)} ${num(wl + 1.6)}q${num(w * 0.3)} ${num(h * 0.12 + 0.6)} ${num(w * 0.6)} 0`).join('')

/*
 * Zonas de profundidade. O meio do lago é o mais fundo e escurece por baixo do reflexo; em volta das ilhas o talude raso
 * clareia numa auréola de areia. Na frente de cada pedra a água faz anéis que se abrem, maiores e mais espaçados perto
 * de quem olha.
 */
const SHALLOW_HALOS = ISLAND_SLOPES.map(([water, d]) => `M${water.map(([x, y]) => pt([x, y + d + 1])).join('L')}${[...water].reverse().map(([x, y], k) => `L${num(x)} ${num(y + d * 2.2 + noise(k + 9970) * 3)}`).join('')}Z`).join('')
const ROCK_RINGS = ALL_ROCKS.map(({ at: [x, wl], w }) => {
  const d = depth(wl)
  return [1, 2].map((j) => {
    const rx = w * (0.62 + j * 0.2) + j * d * 6
    return `M${num(x - rx)} ${num(wl + 0.6)}Q${num(x)} ${num(wl + 0.6 + (1.2 + d * 4) * j)} ${num(x + rx)} ${num(wl + 0.6)}`
  }).join('')
}).join('')

function Zones({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('kk-pond-deep')} gradientUnits="userSpaceOnUse" cx="760" cy="600" r="420" gradientTransform="matrix(1 0 0 0.26 0 444)">
          <stop offset="0" stopColor={BODY[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={BODY[s]} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect y={SHORE} width={W} height={H - SHORE} fill={def.url('kk-pond-deep')} />
      <path d={SHALLOW_HALOS} fill={SILT_LIGHT[s]} opacity={0.16 * CLARITY[s]} />
      <path d={ROCK_RINGS} fill="none" stroke={PALETTE.skyLow[s]} strokeWidth={0.4} strokeLinecap="round" opacity={[0.35, 0.4, 0.35, 0.2][s]} />
    </g>
  )
}

/*
 * Ar entre quem olha e o fundo do lago: um véu da cor da névoa sobre a faixa da margem norte, que deixa a Tsuru-shima e
 * as pedras do fundo mais claras e menos contrastadas que a Ashiwara-jima e a Kame-shima, pintadas depois dele. Começa
 * transparente na linha d'água: com a borda já opaca, cortava a margem e o pé do pavilhão numa faixa clara.
 */
const AIR = [0.16, 0.12, 0.18, 0.22]

function Air({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-pond-air')} x1="0" y1={SHORE} x2="0" y2={SHORE + 64} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
          <stop offset="0.3" stopColor={PALETTE.haze[s]} stopOpacity={AIR[s]} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect y={SHORE} width={W} height={64} fill={def.url('kk-pond-air')} />
    </g>
  )
}

function Submerged({ s }: { s: Season }) {
  return (
    <g opacity={CLARITY[s]}>
      {ISLAND_SLOPES.map(([water, d], k) => <path key={k} d={slope(water, d)} fill={BODY[s]} opacity={0.55} />)}
      <path d={SLOPE_STONES} fill={shade(PALETTE.rock[s], 0.6)} opacity={0.5} />
      <path d={SUBMERGED} fill={shade(PALETTE.rock[s], 0.5)} opacity={0.4} />
      <path d={SUBMERGED} fill={BODY[s]} opacity={0.35} />
      <path d={SUBMERGED_LIT} fill="none" stroke={shade(PALETTE.rock[s], 0.9)} strokeWidth={0.5} opacity={0.35} />
    </g>
  )
}

export function Pond({ s }: { s: Season }) {
  return (
    <g>
      <Depths s={s} />
      <Koi s={s} />
      <Schools s={s} />
      <Mirrors s={s} />
      <Submerged s={s} />
      <Zones s={s} />
      <IslandShadows s={s} />
      <Waterline s={s} />
      <SurfaceKoi s={s} />
      <Ripples s={s} />
      <ShoreLaps s={s} />
      <Contact s={s} />
      <NorthFoot s={s} />
      <Ice s={s} />
      <Duckweed s={s} />
      <Debris s={s} />
      <Lilies s={s} />
      <Petals s={s} />
      <Leaves s={s} />
      <RimLitter s={s} />
      <Gust s={s} />
      <Mist s={s} />
      <FarRocks s={s} />
      <Tsuru s={s} />
      <Air s={s} />
      <Ashiwara s={s} />
      <NearRocks s={s} />
      <Kame s={s} />
      <FrontRocks s={s} />
      <HeronRock s={s} />
      <Rings s={s} />
      <Bubbles s={s} />
      <Whirligigs s={s} />
      <Tadpoles s={s} />
      <Dippers s={s} />
      <Melt s={s} />
      <Grebe s={s} />
      <SwimmingTurtle s={s} />
      <Karugamo s={s} />
      <Mandarins s={s} />
      <Teal s={s} />
      <Glints s={s} />
      <HeronFlight s={s} />
    </g>
  )
}
