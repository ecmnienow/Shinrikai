import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { add, blob, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { H, on, RIVER, SNOW, SNOW_SHADE, W, type Season } from './layout'

/**
 * Camada da frente do Sagano Torokko: o ar da garganta do Hozu em cada estação e o que flutua e cai nele. A luz (o tom
 * do ar, o ofuscamento do verão, a bruma kasumi nas serras do fundo, o véu da neve ao longe e a vinheta) fica sempre
 * montada e troca por opacidade e cor; as partículas, caras de animar, só existem na estação atual e, durante a
 * transição, na que sai.
 *
 * Primavera: pétalas da yamazakura, mais pálidas que as da somei-yoshino, em três profundidades e em rajadas, a névoa
 * rala do rio, o martim-pescador levando peixe ao ninho, as borboletas e o pólen. Verão: os raios do sol alto entre as
 * árvores das encostas, o borrifo branco das corredeiras, as shiokara-tombo patrulhando a água, as haguro-tombo de asas
 * negras na sombra da margem, o martim-pescador e os mosquitinhos no sol. Outono: a kawagiri de Kameoka deitada no rio
 * e subindo pelas encostas, os raios dourados com a poeira acesa, as folhas de bordo, de cerejeira e de carvalho
 * caindo, as sementes aladas, as aka-tombo e as asagi-madara de passagem. Inverno: a neve úmida em três profundidades
 * levada pelo vento, os cristais, as rajadas, a névoa de vapor que sobe da água e o martim-pescador azul contra a neve.
 *
 * A ponte e o trem ficam no meio do quadro, contra o V claro do vale: a luz rareia numa faixa sobre a linha (mask
 * sg-weather-band) e os raios também no V (sg-weather-rays); o que é grande e perto cai só pelas beiradas.
 */

const vars = (o: Record<string, string | number>) => o as CSSProperties
const range = (seed: number, [a, b]: Pt) => a + (b - a) * noise(seed)
// Ponto local de um desenho em escala k, girado deg graus e posto em c.
const place = (c: Pt, k: number, deg: number) => ([x, y]: Pt): Pt => add(c, add(polar(x * k, deg), polar(y * k, deg + 90)))
// Contorno de trechos locais (o primeiro é o M; de um ponto, L; de três, C) levado para a cena por map.
const trace = (segs: Pt[][], map: (p: Pt) => Pt) =>
  `${segs.map((s, i) => `${i ? (s.length === 3 ? 'C' : 'L') : 'M'}${s.map((p) => pt(map(p))).join(' ')}`).join('')}Z`
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
// Brilho de quatro pontas, do sol na água e na neve.
const sparkle = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y - r)}L${num(x + r * 0.16)} ${num(y - r * 0.16)}L${num(x + r)} ${num(y)}L${num(x + r * 0.16)} ${num(y + r * 0.16)}` +
  `L${num(x)} ${num(y + r)}L${num(x - r * 0.16)} ${num(y + r * 0.16)}L${num(x - r)} ${num(y)}L${num(x - r * 0.16)} ${num(y - r * 0.16)}Z`

// Ponto dentro do contorno do rio (par-ímpar), para que brilho, borrifo e vapor caiam na água e não na pedra.
function inWater([x, y]: Pt) {
  let inside = false
  RIVER.forEach((a, i) => {
    const b = RIVER[(i + 1) % RIVER.length]
    if (a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) inside = !inside
  })
  return inside
}
// Ponto sorteado na água entre as alturas y0 e y1 (a faixa tem que cruzar o rio, senão não para).
const onWater = (seed: number, y0: number, y1: number): Pt => {
  for (let k = seed; ; k += 2) {
    const p: Pt = [noise(k) * W, y0 + noise(k + 1) * (y1 - y0)]
    if (inWater(p)) return p
  }
}

/*
 * Lençol de partículas que cai sem emenda: cada uma se repete um período (drift, H) acima e o grupo desce esse período
 * por volta, então o último quadro é igual ao primeiro. As de fora do quadro na largura cobrem a deriva do vento.
 */
const sheet = (n: number, seed: number, drift: number, mark: (p: Pt, i: number) => string) =>
  Array.from({ length: n }, (_, i) => {
    const p: Pt = [-Math.abs(drift) + noise(seed + i * 2) * (W + 2 * Math.abs(drift)), noise(seed + i * 2 + 1) * H]
    return mark(p, i) + mark([p[0] - drift, p[1] - H], i)
  }).join('')

function Sheet({ drift, dur, sway, children }: { drift: number; dur: number; sway: number; children: ReactNode }) {
  return (
    <g className="sg-weather-sway" style={vars({ '--sway': `${sway}px`, animationDuration: `${num(dur / 5)}s` })}>
      <g className="sg-weather-sheet" style={vars({ '--dx': `${drift}px`, animationDuration: `${dur}s` })}>{children}</g>
    </g>
  )
}

/*
 * Partícula solta: o grupo de fora desce com o vento, o do meio balança de lado e a forma gira e vira no ar (spin 0 para
 * a que não gira, como o floco redondo). xs prende a partida a uma coluna: as grandes e perto caem só pelas beiradas,
 * longe da ponte e do trem.
 */
type Fall = { x: number; y: number; dx: number; dur: number; sway: number; swayT: number; spin: number; flip: number; lag: number }
type FallRange = { dur: Pt; dx: Pt; sway: Pt; swayT: Pt; spin: Pt; flip: Pt; xs?: Pt }
const falls = (n: number, seed: number, o: FallRange) => Array.from({ length: n }, (_, i): Fall => {
  const k = seed + i * 11
  const dx = range(k, o.dx)
  const dur = range(k + 3, o.dur)
  return {
    x: o.xs ? range(k + 1, o.xs) : -Math.max(dx, 0) + noise(k + 1) * (W + Math.abs(dx)),
    y: noise(k + 2) * H,
    dx,
    dur,
    sway: range(k + 4, o.sway),
    swayT: range(k + 5, o.swayT),
    spin: range(k + 6, o.spin) * (noise(k + 7) < 0.5 ? -1 : 1),
    flip: range(k + 8, o.flip),
    lag: -noise(k + 9) * dur,
  }
})
// As duas beiradas, para as partículas grandes: a da esquerda, sobre o túnel e a rocha, e a da direita, além da estação.
const edges = (n: number, seed: number, o: FallRange, left: Pt, right: Pt) =>
  [...falls(Math.ceil(n / 2), seed, { ...o, xs: left }), ...falls(Math.floor(n / 2), seed + 500, { ...o, xs: right })]

function Faller({ f, children }: { f: Fall; children: ReactNode }) {
  const lag = `${num(f.lag)}s`
  return (
    <g className="sg-weather-fall" style={vars({ '--from': `${num(-f.y - 70)}px`, '--to': `${num(H + 70 - f.y)}px`, '--dx': `${num(f.dx)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: lag })}>
      <g className="sg-weather-sway" style={vars({ '--sway': `${num(f.sway)}px`, animationDuration: `${num(f.swayT)}s`, animationDelay: lag })}>
        {f.spin === 0 ? children : (
          <g className="sg-weather-tumble" style={{ animationDuration: `${num(Math.abs(f.spin))}s, ${num(f.flip)}s`, animationDirection: `${f.spin < 0 ? 'reverse' : 'normal'}, alternate`, animationDelay: lag }}>
            {children}
          </g>
        )}
      </g>
    </g>
  )
}

/* ---------------------------------------------------------------- Luz ---------------------------------------------------------------- */

// Tom do ar por estação (topo, meio, base, cor e opacidade): leitoso e rosado na primavera, claro em cima e com a
// sombra funda no fundo da garganta no verão, dourado de tarde no outono, frio e baixo no inverno.
const WASH: [string, number][][] = [
  [['#FFE6EE', 0.12], ['#F6F0F4', 0.05], ['#E6E2EA', 0.08]],
  [['#FFFBE0', 0.15], ['#FFFFFF', 0], ['#082418', 0.14]],
  [['#FFC870', 0.16], ['#FFB45C', 0.07], ['#3E1A0A', 0.13]],
  [['#DCE6F4', 0.18], ['#D8E2EE', 0.1], ['#B8C4D4', 0.12]],
]
// Vinheta: a garganta fecha as bordas; mais funda com a luz dura do verão e a baixa do outono.
const VIGNETTE: [string, number][] = [['#463440', 0.18], ['#06180E', 0.34], ['#341606', 0.28], ['#36424E', 0.2]]
// Kasumi, a bruma da primavera deitada nas serras do fundo (no V, acima e abaixo da ponte) e nas encostas altas.
const KASUMI: [number, number, number, number][] = [
  [640, 206, 300, 20], [500, 236, 220, 14], [800, 228, 200, 14], [640, 362, 280, 16], [610, 420, 320, 14], [120, 150, 220, 18],
  [1160, 140, 200, 16], [300, 300, 150, 14], [980, 300, 140, 12],
]

function Light({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('sg-weather-wash')} x1="0" y1="0" x2="0" y2="1">
          {WASH[s].map(([color, alpha], i) => <stop key={i} offset={i / 2} stopColor={color} stopOpacity={alpha} />)}
        </linearGradient>
        <radialGradient id={def.id('sg-weather-glare')} cx="0.66" cy="0" r="0.75">
          <stop offset="0" stopColor="#FFFFF4" stopOpacity={0.7} />
          <stop offset="0.4" stopColor="#FFF8D8" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFF8D8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('sg-weather-haze')}>
          <stop offset="0" stopColor={['#FBEFF4', '#F4F8FA', '#FCEAD4', '#F2F6FA'][s]} stopOpacity={0.46} />
          <stop offset="0.6" stopColor={['#F6EAF0', '#F4F8FA', '#FCEAD4', '#F2F6FA'][s]} stopOpacity={0.16} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('sg-weather-veil')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SNOW} stopOpacity={0} />
          <stop offset="0.3" stopColor={SNOW} stopOpacity={0.36} />
          <stop offset="0.75" stopColor="#E6ECF4" stopOpacity={0.5} />
          <stop offset="0.9" stopColor="#E6ECF4" stopOpacity={0.26} />
          <stop offset="1" stopColor="#E6ECF4" stopOpacity={0} />
        </linearGradient>
        {/* Faixa da linha (do topo da treliça ao estrado): o trem está perto e não desbota com a bruma do vale. */}
        <linearGradient id={def.id('sg-weather-band-fade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity={0} />
          <stop offset="0.36" stopColor="#000000" stopOpacity={0.62} />
          <stop offset="0.66" stopColor="#000000" stopOpacity={0.62} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('sg-weather-v-fade')}>
          <stop offset="0" stopColor="#000000" stopOpacity={0.9} />
          <stop offset="0.6" stopColor="#000000" stopOpacity={0.55} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <mask id={def.id('sg-weather-band')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          <rect y={226} width={W} height={118} fill={def.url('sg-weather-band-fade')} />
        </mask>
        {/* Os raios também rareiam no V claro atrás da ponte, contra o qual a treliça e o trem se recortam. */}
        <mask id={def.id('sg-weather-rays')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          <rect y={226} width={W} height={118} fill={def.url('sg-weather-band-fade')} />
          <ellipse cx={640} cy={250} rx={360} ry={120} fill={def.url('sg-weather-v-fade')} />
        </mask>
      </defs>
      <rect width={W} height={H} fill={def.url('sg-weather-wash')} />
      <g mask={def.url('sg-weather-band')}>
        {/* Sol alto do verão e o brilho mais brando da primavera: o céu estoura acima das cristas. */}
        <rect width={W} height={H * 0.6} fill={def.url('sg-weather-glare')} opacity={[0.32, 0.72, 0.18, 0.08][s]} />
        <g opacity={on(s, 0) * 0.6 + on(s, 2) * 0.2}>
          {KASUMI.map(([cx, cy, rx, ry]) => <ellipse key={`${cx} ${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('sg-weather-haze')} />)}
        </g>
        {/* Véu da neve que cai ao longe: apaga as serras do fundo do vale, acima e abaixo da ponte. */}
        <rect y={120} width={W} height={360} fill={def.url('sg-weather-veil')} opacity={on(s, 3)} />
      </g>
    </g>
  )
}

function Vignette({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('sg-weather-vignette')} cx="0.5" cy="0.42" r="0.76">
          <stop offset="0.55" stopColor={VIGNETTE[s][0]} stopOpacity={0} />
          <stop offset="1" stopColor={VIGNETTE[s][0]} stopOpacity={VIGNETTE[s][1]} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('sg-weather-vignette')} />
    </g>
  )
}

/* --------------------------------------------------------- Raios e névoa ---------------------------------------------------------- */

/*
 * Raios de sol que entram na garganta por cima das cristas, varando as copas: x no alto, largura e o desvio até o pé do
 * quadro (o sol do verão, alto, quase a prumo; o do outono, baixo e oblíquo). Cada um é feito de três faixas sobrepostas,
 * da larga e fraca à estreita, para a borda sair macia sem filtro.
 */
type Ray = [number, number]
const ray = (x: number, w: number, k: number, slope: number) =>
  `M${num(x - w * k)} -20L${num(x + w * k)} -20L${num(x + slope + w * 1.8 * k)} ${H}L${num(x + slope - w * 1.8 * k)} ${H}Z`
// Poeira e pólen que acendem dentro dos raios, fora da faixa da linha.
const motes = (rays: Ray[], slope: number, seed: number) => [0, 1].map((g) => Array.from({ length: 14 }, (_, i) => {
  const [x, w] = rays[(i + g * 3) % rays.length]
  const t = 0.08 + noise(seed + g * 40 + i) * 0.62
  const y = -20 + (H + 20) * t
  return y > 220 && y < 350 ? '' : dot([x + slope * t + (noise(seed + g * 40 + i + 1) - 0.5) * w * 1.6, y], 0.6 + noise(seed + g * 40 + i + 2) * 0.7)
}).join(''))

function Rays({ rays, slope, fill, alpha }: { rays: Ray[]; slope: number; fill: string; alpha: number }) {
  const def = useDef()
  return (
    <g mask={def.url('sg-weather-rays')}>
      {rays.map(([x, w], k) => (
        <g key={x} className="sg-weather-ray" style={{ animationDuration: `${num(7 + noise(k + 2800) * 5)}s`, animationDelay: `${-k * 2}s` }}>
          {[1, 0.6, 0.3].map((f) => <path key={f} d={ray(x, w, f, slope)} fill={fill} opacity={alpha} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * Kawagiri, a névoa do rio de Kameoka: o ar frio da madrugada sobre a água mais morna faz um mar de névoa que enche o vale
 * e desce pela garganta. Bancos deitados sobre a água, finos ao fundo (sob a ponte) e grossos perto, que derivam devagar
 * rio abaixo; fiapos agarrados às encostas que sobem e se desfazem.
 */
const FOG_BANKS: [number, number, number, number][] = [
  [640, 462, 260, 9], [470, 468, 180, 8], [820, 470, 200, 8], [300, 492, 240, 14], [980, 498, 240, 14], [620, 512, 320, 13],
  [140, 556, 280, 20], [1110, 566, 260, 20], [640, 590, 400, 18], [380, 650, 360, 22], [940, 660, 340, 22],
]
const FOG_SHAPES = FOG_BANKS.map(([x, y, rx, ry], i) => blob([x, y], rx, ry * 1.8, 6000 + i * 13, 0.35))
// Estrias claras dentro dos bancos: a névoa deita em lâminas.
const FOG_STREAKS = FOG_BANKS.map(([x, y, rx, ry], i) =>
  `M${num(x - rx * 0.7)} ${num(y + (noise(i + 6200) - 0.5) * ry)}q${num(rx * 0.35)} ${num(-ry * 0.3)} ${num(rx * 0.7)} 0t${num(rx * 0.7)} 0`).join('')
// Fiapos das encostas: x, y, raios e a inclinação da encosta; os de cima ficam nas copas acima das bocas dos túneis.
const WISPS: [number, number, number, number, number][] = [
  [60, 392, 100, 26, -18], [200, 430, 120, 22, -12], [110, 196, 110, 28, -24], [40, 126, 90, 22, -28], [300, 380, 80, 18, -8],
  [1200, 400, 110, 26, 16], [1060, 440, 130, 22, 10], [1170, 190, 120, 28, 22], [1250, 120, 90, 22, 26], [960, 384, 90, 18, 6],
]

function Kawagiri({ tag, color, alpha, wisps }: { tag: string; color: string; alpha: number; wisps: number }) {
  const def = useDef()
  return (
    <g opacity={alpha} mask={def.url('sg-weather-band')}>
      <defs>
        <radialGradient id={def.id(`sg-weather-fog-${tag}`)}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="0.4" stopColor={color} stopOpacity={0.44} />
          <stop offset="0.75" stopColor={color} stopOpacity={0.16} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g className="sg-weather-drift" style={vars({ '--dx': '-40px', animationDuration: '34s' })}>
        {FOG_SHAPES.filter((_, i) => i % 2 === 0).map((d, i) => <path key={i} d={d} fill={def.url(`sg-weather-fog-${tag}`)} />)}
      </g>
      <g className="sg-weather-drift" style={vars({ '--dx': '52px', animationDuration: '27s', animationDelay: '-9s' })}>
        {FOG_SHAPES.filter((_, i) => i % 2 === 1).map((d, i) => <path key={i} d={d} fill={def.url(`sg-weather-fog-${tag}`)} />)}
        <path d={FOG_STREAKS} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.12} strokeLinecap="round" />
      </g>
      {WISPS.slice(0, wisps).map(([x, y, rx, ry, tilt], i) => (
        <ellipse
          key={i}
          className="sg-weather-rise"
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          transform={`rotate(${tilt} ${x} ${y})`}
          fill={def.url(`sg-weather-fog-${tag}`)}
          style={vars({ '--dx': `${tilt > 0 ? -24 : 24}px`, '--dy': `${-30 - noise(i + 6300) * 30}px`, animationDuration: `${num(18 + noise(i + 6301) * 14)}s`, animationDelay: `${num(-noise(i + 6302) * 30)}s` })}
        />
      ))}
    </g>
  )
}

/* ------------------------------------------------------------ Primavera ------------------------------------------------------------- */

// Pétala da yamazakura, de altura 1, com a base embaixo: mais redonda e de entalhe mais raso que a da somei-yoshino.
const PETAL: Pt[][] = [[[0, 0.5]], [[-0.48, 0.3], [-0.54, -0.3], [-0.16, -0.5]], [[0, -0.44]], [[0.16, -0.5]], [[0.54, -0.3], [0.48, 0.3], [0, 0.5]]]
const petal = (c: Pt, size: number, deg = 0) => trace(PETAL, place(c, size, deg))
// Nervuras que saem da base, só nas pétalas grandes.
const petalVeins = (c: Pt, size: number) =>
  [-0.22, 0, 0.22].map((x) => `M${pt(add(c, [0, size * 0.44]))}Q${pt(add(c, [x * size * 0.6, 0]))} ${pt(add(c, [x * size, -size * 0.36]))}`).join('')

const FAR_PETALS = [
  { d: sheet(64, 100, 220, (p, i) => petal(p, 1.8 + noise(i + 150) * 1.2, noise(i + 151) * 360)), drift: 220, dur: 32, sway: 14 },
  { d: sheet(50, 300, 280, (p, i) => petal(p, 2.6 + noise(i + 350) * 1.4, noise(i + 351) * 360)), drift: 280, dur: 25, sway: 20 },
]
const PETAL_FALLS = falls(34, 500, { dur: [11, 18], dx: [220, 380], sway: [14, 34], swayT: [2.6, 4.6], spin: [2.4, 6], flip: [0.8, 1.8] })
const NEAR_PETAL_FALLS = edges(6, 700, { dur: [7, 10], dx: [60, 140], sway: [24, 44], swayT: [3, 5], spin: [4, 8], flip: [1.2, 2.2] }, [-60, 110], [1170, 1290])
// Pétalas que já tocaram o rio e descem com a correnteza, girando devagar.
const AFLOAT = Array.from({ length: 3 }, (_, g) => Array.from({ length: 9 }, (_, i) => {
  const k = 7000 + g * 40 + i * 3
  const p = onWater(k, 480, 700)
  return petal(p, 2 + (p[1] - 470) * 0.012, noise(k + 1) * 360)
}).join(''))

// Rajada de hanafubuki: uma nuvem de pétalas que desce do bosque da encosta e atravessa o quadro de tempos em tempos.
const GUST: Pt[] = Array.from({ length: 40 }, (_, i): Pt => {
  const t = noise(i + 900)
  return [t * 560, 80 + t * 160 + (noise(i + 901) - 0.5) * 150]
})
const GUST_PETALS = GUST.map((p, i) => petal(p, 2 + noise(i + 902) * 2.2, noise(i + 903) * 360)).join('')

// Pólen e a penugem das sementes no ar, mais denso sobre a água iluminada.
const POLLEN = [0, 1].map((g) => Array.from({ length: 20 }, (_, i) => {
  const k = 5100 + g * 50 + i * 3
  const y = 80 + noise(k + 1) * 600
  return y > 220 && y < 340 ? '' : dot([noise(k) * W, y], 0.5 + noise(k + 2) * 0.6)
}).join(''))

// Voo rente à água: entra por um lado, desce, quase toca o rio e sai pelo outro; o resto da volta fica fora do quadro.
type Dash = { a: Pt; b: Pt; c: Pt; ra: number; rb: number; rc: number; dur: number; lag: number }
const dashStyle = ({ a, b, c, ra, rb, rc, dur, lag }: Dash) => vars({
  '--a': `${a[0]}px ${a[1]}px`,
  '--b': `${b[0]}px ${b[1]}px`,
  '--c': `${c[0]}px ${c[1]}px`,
  '--ra': `${ra}deg`,
  '--rb': `${rb}deg`,
  '--rc': `${rc}deg`,
  animationDuration: `${dur}s`,
  animationDelay: `${lag}s`,
})
// O martim-pescador, que cria nos barrancos do Hozu na primavera, corta o rio levando peixe para o ninho.
const KINGFISHER_SPRING: Dash = { a: [-50, 600], b: [560, 572], c: [1350, 540], ra: 6, rb: -2, rc: -5, dur: 14, lag: -3 }

// Borboleta-branca (monshiro-chō) em par sobre a margem da frente e a ageha da primavera, menor e mais clara.
const PIERIS: [Pt, number][] = [[[150, 600], 0.7], [[190, 624], 0.64]]

function Spring() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.22 })}>
      <defs>
        <linearGradient id={def.id('sg-weather-petal')} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#E4B0BE" />
          <stop offset="0.4" stopColor="#F6E0E6" />
          <stop offset="1" stopColor="#FFF8FA" />
        </linearGradient>
        <radialGradient id={def.id('sg-weather-petal-soft')} cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#FFF4F6" stopOpacity={0.9} />
          <stop offset="0.6" stopColor="#F4DCE2" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F4DCE2" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Kawagiri tag="spring" color="#F6F2F4" alpha={0.42} wisps={6} />
      {AFLOAT.map((d, k) => (
        <g key={k} className="sg-weather-drift" style={vars({ '--dx': `${-30 - k * 16}px`, animationDuration: `${20 + k * 6}s`, animationDelay: `${-k * 5}s` })}>
          <path d={d} fill="#F6E6EA" opacity={0.85} />
        </g>
      ))}
      {FAR_PETALS.map(({ d, drift, dur, sway }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={k ? '#F4DEE4' : '#F2E6EA'} opacity={k ? 0.9 : 0.7} />
        </Sheet>
      ))}
      {POLLEN.map((d, k) => (
        <path key={k} className="sg-weather-mote" d={d} fill="#F2E08A" style={{ animationDuration: `${11 + k * 5}s`, animationDelay: `${-k * 4}s` }} />
      ))}
      <g className="sg-weather-dash" style={dashStyle(KINGFISHER_SPRING)}>
        <Kingfisher k={1.15} fish />
      </g>
      {PIERIS.map(([at, k], i) => (
        <g key={i} className="sg-weather-flutter" style={vars({ '--a': `${at[0]}px ${at[1]}px`, '--b': `${at[0] + 130}px ${at[1] - 36}px`, '--c': `${at[0] + 50}px ${at[1] + 30}px`, animationDuration: `${11 + i * 1.4}s`, animationDelay: `${-i * 0.7}s` })}>
          <Butterfly kind={PIERIDAE} k={k} beat={0.16 + i * 0.03} />
        </g>
      ))}
      <g className="sg-weather-flutter" style={vars({ '--a': '1150px 600px', '--b': '1230px 650px', '--c': '1090px 670px', animationDuration: '16s', animationDelay: '-5s' })}>
        <Butterfly kind={AGEHA} k={0.85} beat={0.22} />
      </g>
      {PETAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={petal([f.x, f.y], 4.2 + noise(i + 600) * 2.4)} fill={def.url('sg-weather-petal')} stroke="#E0B4C0" strokeWidth={0.3} />
        </Faller>
      ))}
      <g className="sg-weather-gust" style={vars({ '--from': '-760px -100px', '--to': '1460px 240px', animationDuration: '17s', animationDelay: '-4s' })}>
        <path d={GUST_PETALS} fill="#F6E2E8" opacity={0.92} />
      </g>
      {NEAR_PETAL_FALLS.map((f, i) => {
        const size = 12 + noise(i + 720) * 7
        return (
          <Faller key={i} f={f}>
            <path d={petal([f.x, f.y], size)} fill={def.url('sg-weather-petal-soft')} stroke="#FAE4EA" strokeWidth={3} strokeOpacity={0.18} />
            <path d={petalVeins([f.x, f.y], size)} fill="none" stroke="#EEC4D0" strokeWidth={0.6} strokeOpacity={0.4} />
          </Faller>
        )
      })}
    </g>
  )
}

/* -------------------------------------------------------------- Insetos -------------------------------------------------------------- */

/*
 * Libélula de lado e um pouco de cima, virada para +x, com o corpo de ~15 px: a cabeça de olhos enormes, o tórax de
 * faixas, o abdome de dez segmentos e as quatro asas de vidro com a mancha escura (pterostigma) perto da ponta; as do
 * lado de cá encurtadas pela perspectiva.
 */
const DF = {
  abdomen: 'M-0.8 -0.8C-4 -1 -9 -0.72 -13.4 -0.5Q-14.4 0 -13.4 0.5C-9 0.72 -4 1 -0.8 0.8Z',
  tip: 'M-10.2 -0.64C-11.4 -0.6 -12.6 -0.54 -13.4 -0.5Q-14.4 0 -13.4 0.5C-12.6 0.54 -11.4 0.6 -10.2 0.64Z',
  rings: [-2.4, -3.8, -5.2, -6.6, -8, -9.4, -10.8, -12.2].map((x) => `M${x} -0.78V0.78`).join(''),
  appendages: 'M-14.2 -0.2l-1.4 -0.5M-14.2 0.2l-1.4 0.5',
  thorax: 'M-1.4 0C-1.4 -1.7 0.2 -2.3 1.8 -1.9C3 -1.5 3.2 1.5 1.8 1.9C0.2 2.3 -1.4 1.7 -1.4 0Z',
  stripes: 'M-0.6 -1.4L1.2 1.7M0.6 -1.9L2.4 1.2',
  legs: 'M0.4 1.8l-0.4 1.4l-0.8 0.4M1.4 1.9l0.2 1.4l-0.6 0.6M2.4 1.6l0.8 1.2l-0.2 0.6',
  fore: 'M1.6 -0.8C2.4 -4 2 -8.6 0.8 -11.4C0.2 -12.4 -1 -12.2 -1.2 -11C-1 -7.6 -0.4 -3.8 0.6 -0.8Z',
  hind: 'M0.2 -0.8C0.2 -4.4 -1.4 -9 -3.2 -11C-4 -11.8 -5.2 -11.2 -5 -10C-4.6 -6.8 -2.6 -3 -0.6 -0.8Z',
  veins: 'M1.5 -1C2.1 -4.4 1.7 -8.6 0.6 -11.2M0.4 -1.2C-0.6 -4.4 -2.2 -8.4 -3.6 -10.8M1 -5.6L0 -5.4M-0.6 -5.2L-1.8 -5',
  stigma: 'M0.8 -10L0.1 -11.3M-3.3 -9.9L-4.1 -10.9',
}
type DragonflyKind = { body: string; tip: string; thorax: string; stripe: string; eye: string; wing: string; stigma: string }
// Shiokara-tombo macho, azul-cinza empoado com a ponta preta; a fêmea, a mugiwara-tombo cor de palha de faixas pretas;
// a aka-tombo do outono, vermelha, de asas com a base âmbar.
const SHIOKARA: DragonflyKind = { body: '#9AB4CA', tip: '#1E2228', thorax: '#2E3436', stripe: '#141618', eye: '#3E8AA4', wing: '#E8F2F8', stigma: '#1A1A1A' }
const MUGIWARA: DragonflyKind = { body: '#D8B860', tip: '#2A2418', thorax: '#B8984A', stripe: '#2A2418', eye: '#7A8A5A', wing: '#F2F2E4', stigma: '#3A2A18' }
const AKA: DragonflyKind = { body: '#C8301E', tip: '#9A2418', thorax: '#8A4A2E', stripe: '#3A2216', eye: '#8A2A1E', wing: '#F6EEE0', stigma: '#6A2A1A' }

function Dragonfly({ kind, k }: { kind: DragonflyKind; k: number }) {
  const wings = (
    <g className="sg-weather-whir">
      <path d={`${DF.fore}${DF.hind}`} fill={kind.wing} fillOpacity={0.32} stroke="#5A6A70" strokeWidth={0.12} />
      <path d={DF.veins} fill="none" stroke="#6A7478" strokeWidth={0.12} strokeOpacity={0.7} />
      <path d={DF.stigma} stroke={kind.stigma} strokeWidth={0.5} />
    </g>
  )
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <g transform="scale(1 -0.4)" opacity={0.85}>{wings}</g>
      <path d={DF.abdomen} fill={kind.body} />
      <path d={DF.tip} fill={kind.tip} />
      <path d={`${DF.rings}${DF.appendages}`} stroke={kind.tip} strokeWidth={0.16} strokeOpacity={0.35} />
      <path d={DF.legs} fill="none" stroke="#1A1A1A" strokeWidth={0.22} />
      <path d={DF.thorax} fill={kind.thorax} />
      <path d={DF.stripes} stroke={kind.stripe} strokeWidth={0.4} />
      <circle cx={3.9} cy={-0.5} r={1.5} fill={kind.eye} />
      <circle cx={4} cy={0.9} r={1.2} fill={shade(kind.eye, 0.8)} />
      <circle cx={4.4} cy={-0.9} r={0.4} fill="#FFFFFF" opacity={0.7} />
      <g transform="scale(1 0.56)">{wings}</g>
    </g>
  )
}

/*
 * Haguro-tombo (Atrocalopteryx atrata), a donzelinha dos rios de mata: corpo fino de ~24 px, verde-metálico no macho, e
 * quatro asas negras sem pterostigma, que ela abre e fecha devagar como uma borboleta, voando aos solavancos na sombra.
 */
const HAGURO_WING = 'M0 0C-1.4 -4.6 -4.8 -9.6 -8.6 -11.2C-10.2 -11.8 -11 -10.6 -10 -9.2C-7.4 -5.8 -3.6 -2.4 -0.8 0.4Z'

function Haguro({ k }: { k: number }) {
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <g transform="translate(0.4 -1.2)">
        <g className="sg-weather-clap">
          <path d={HAGURO_WING} fill="#16120F" fillOpacity={0.9} />
          <path d={HAGURO_WING} transform="rotate(14)" fill="#221C18" fillOpacity={0.75} />
          <path d="M-0.6 -0.6C-2.6 -4.6 -5.4 -8.4 -8.6 -10.2" fill="none" stroke="#3A3430" strokeWidth={0.2} />
        </g>
      </g>
      <path d="M-1 -0.5L-22 -0.34Q-23 0 -22 0.34L-1 0.5Z" fill="#1A5850" />
      <path d="M-1.2 -0.36L-21.6 -0.22" stroke="#5AC0A8" strokeWidth={0.22} strokeOpacity={0.8} />
      <path d="M-22.4 -0.2l-1.2 -0.5M-22.4 0.2l-1.2 0.5" stroke="#10201E" strokeWidth={0.2} />
      <ellipse cx={1} rx={2.2} ry={1.5} fill="#1C4A44" />
      <path d="M0 0.4C0.6 0.2 1.6 0.2 2.6 0.4" stroke="#62C8B0" strokeWidth={0.3} strokeOpacity={0.7} />
      <path d="M0.4 1.4l-0.4 1.6l-0.6 0.4M1.4 1.4l0.2 1.6M2.2 1.2l0.8 1.4" fill="none" stroke="#141414" strokeWidth={0.2} />
      <circle cx={3.6} cy={-0.2} r={1.2} fill="#14302E" />
      <circle cx={3.9} cy={-0.5} r={0.35} fill="#9AC8C0" opacity={0.7} />
    </g>
  )
}

// Patrulha de território: paira em A, dispara para B, paira, dispara para C, volta; vira para onde vai antes do arranque.
type Patrol = { a: Pt; b: Pt; c: Pt; k: number; dur: number; lag: number }
const face = (from: Pt, to: Pt) => (to[0] < from[0] ? -1 : 1)
const patrolStyle = ({ a, b, c, dur, lag }: Patrol) => vars({
  '--a': `${a[0]}px ${a[1]}px`,
  '--b': `${b[0]}px ${b[1]}px`,
  '--c': `${c[0]}px ${c[1]}px`,
  '--f1': face(a, b),
  '--f2': face(b, c),
  '--f3': face(c, a),
  animationDuration: `${dur}s`,
  animationDelay: `${lag}s`,
})

function Patroller({ p, hover = 0.7, children }: { p: Patrol; hover?: number; children: ReactNode }) {
  return (
    <g className="sg-weather-patrol" style={patrolStyle(p)}>
      <g className="sg-weather-hover" style={{ animationDuration: `${num(hover * (1 + noise(p.a[0]) * 0.8))}s` }}>
        {children}
      </g>
    </g>
  )
}

/*
 * Borboleta vista de cima, de corpo em pé, com as asas do lado direito desenhadas e espelhadas: a anterior triangular e a
 * posterior redonda, com a cauda nas ageha. Bate as asas encolhendo-as para o corpo.
 */
const FORE = 'M0.6 -2.6C3 -6.6 8 -10.6 12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4C8 -0.4 4 0.2 0.8 0.4Z'
const HIND_TAILED = 'M0.8 0.2C4.2 0 8.8 0.8 10 3.4C10.4 5.6 9 7.6 6.8 8.6L6.6 13L5.2 9.2C3.6 9.6 2 8.2 1.1 5.8C0.6 3.8 0.4 1.8 0.8 0.2Z'
const HIND_ROUND = 'M0.8 0.2C4.2 0 8.4 0.8 9.6 3.2C10.2 5.4 8.4 7.8 5.6 8.6C3.4 9 1.8 7.8 1.1 5.8C0.6 3.8 0.4 1.8 0.8 0.2Z'
const WING_VEINS = 'M1 -0.4L11.4 -2.4M1 -0.8L12.2 -5.8M0.8 -1.6L11.8 -9.2M0.7 -2.2L6 -8.8M1 0.6L9.4 2.8M1 1L8.4 6.4M1 1.4L5.4 8.4M0.9 1.8L2.6 7.4'
type ButterflyKind = { wing: string; ink: string; tailed: boolean; marks: string; lunules: string; lunule: string; spots: string; spot: string; eye: string; veins?: number }
// Ageha (Papilio xuthus): amarelo-creme de listras pretas na anterior, borda preta com lúnulas amarelas, faixa preta com
// manchas azuis e o olho alaranjado junto da cauda.
const AGEHA: ButterflyKind = {
  wing: '#F2E6A4',
  ink: '#1C1A18',
  tailed: true,
  marks: 'M0.8 -1.4L4.6 -6.8L5.8 -6.2L1.6 -0.6ZM12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4L9.4 -1.2C10.6 -4.2 11 -7.6 10.6 -10.6Z' +
    'M2.6 -2.4L7.4 -8.6L8.2 -8.2L3.4 -2.2ZM4.4 -1.8L8.8 -8L9.4 -7.6L5.2 -1.5ZM10 3.4C10.4 5.6 9 7.6 6.8 8.6L6.6 13L5.2 9.2' +
    'C3.6 9.6 2 8.2 1.1 5.8L3 5.4C3.6 7 5 7.6 6.4 7C8 6.2 8.8 4.8 8.6 3.2ZM0.8 0.2C2 0.2 3 0.6 3.4 1.4L1.4 3.2Z',
  lunules: [[11.6, -9.4], [12, -7.2], [11.8, -5], [11, -2.8], [8.8, 4.2], [7.6, 6.4], [5.4, 8.2]].map(([x, y]) => dot([x, y], 0.42)).join(''),
  lunule: '#F2E6A4',
  spots: [[7.4, 6.2], [5.8, 7.6], [4, 7.6]].map(([x, y]) => dot([x, y], 0.5)).join(''),
  spot: '#5C86C8',
  eye: '#E0702C',
}
// Kuro-ageha: veludo negro com o brilho verde-azulado nas nervuras e as lúnulas vermelhas na borda da posterior; a
// borboleta das matas úmidas da garganta.
const KURO: ButterflyKind = {
  wing: '#1E1C22',
  ink: '#0C0A0E',
  tailed: true,
  marks: 'M12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4L10.4 -1.4C11.6 -4.2 12 -7.6 11.8 -10.6Z',
  lunules: [[9, 4.6], [7.6, 6.8], [5.6, 8.4]].map(([x, y]) => dot([x, y], 0.5)).join(''),
  lunule: '#B8302A',
  spots: 'M1.4 0.6C3 0.4 5 0.6 6.4 1.2L5.8 1.8C4.4 1.4 2.8 1.2 1.4 1.4Z',
  spot: '#D8D2C4',
  eye: '#B8302A',
}
// Monshiro-chō: branca de pontas cinza-escuras e duas pintas pretas na anterior.
const PIERIDAE: ButterflyKind = {
  wing: '#F6F4EA',
  ink: '#4A4A48',
  tailed: false,
  marks: 'M12.8 -11C13.4 -9.4 13.2 -8 12.6 -6.8C11.4 -7.6 10.4 -9 10.2 -10.6Z',
  lunules: '',
  lunule: '#F6F4EA',
  spots: `${dot([7.4, -5.6], 0.7)}${dot([7.8, -2.6], 0.6)}`,
  spot: '#2E2E2C',
  eye: '#F6F4EA',
}
// Asagi-madara (Parantica sita), a migrante que cruza as serras de Quioto no outono rumo ao sul: asas azul-claras
// translúcidas de nervuras negras grossas, a ponta da anterior negra com pintas brancas e a borda da posterior castanha.
const ASAGI: ButterflyKind = {
  wing: '#C4E2EA',
  ink: '#1E1A1A',
  tailed: false,
  marks: 'M12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4L8.4 -1C9.8 -4.2 10.4 -7.4 9.8 -10.4ZM0.6 -2.6C3 -6.6 8 -10.6 12.8 -11L12.2 -9.8C8 -9.2 3.6 -6 1.4 -2.2Z',
  lunules: [[11.4, -9], [11.8, -6.8], [11.4, -4.4], [10.6, -2.6], [10, -8.2]].map(([x, y]) => dot([x, y], 0.45)).join(''),
  lunule: '#F4F4EE',
  spots: 'M9.6 3.2C10.2 5.4 8.4 7.8 5.6 8.6C3.4 9 1.8 7.8 1.1 5.8L2.6 5.4C3.2 6.8 4.4 7.4 5.6 7.2C7.6 6.6 8.8 5 8.4 3.2Z',
  spot: '#8A3E22',
  eye: '#C4E2EA',
  veins: 0.55,
}

function Butterfly({ kind, k, beat }: { kind: ButterflyKind; k: number; beat: number }) {
  const side = (
    <>
      <path d={`${FORE}${kind.tailed ? HIND_TAILED : HIND_ROUND}`} fill={kind.wing} />
      <path d={kind.marks} fill={kind.ink} />
      <path d={WING_VEINS} fill="none" stroke={kind.ink} strokeWidth={kind.veins ?? 0.22} strokeOpacity={0.6} />
      <path d={kind.lunules} fill={kind.lunule} />
      <path d={kind.spots} fill={kind.spot} />
      {kind.tailed && <circle cx={2.4} cy={7.4} r={0.8} fill={kind.eye} />}
      {kind.tailed && <circle cx={2.5} cy={7.5} r={0.3} fill={kind.ink} />}
    </>
  )
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <g className="sg-weather-bob" style={{ animationDuration: `${num(beat * 2)}s` }}>
        <g className="sg-weather-beat" style={{ animationDuration: `${beat}s` }}>
          {side}
          <g transform="scale(-1 1)">{side}</g>
        </g>
        <path d="M0 -3.4C0.8 -3.4 0.8 -1 0.6 2C0.5 4.4 0.3 6 0 6.6C-0.3 6 -0.5 4.4 -0.6 2C-0.8 -1 -0.8 -3.4 0 -3.4Z" fill="#1E1A16" />
        <circle cy={-3.9} r={0.8} fill="#1E1A16" />
        <path d="M-0.3 -4.4C-1 -6.4 -1.8 -8 -2.6 -9M0.3 -4.4C1 -6.4 1.8 -8 2.6 -9" fill="none" stroke="#1E1A16" strokeWidth={0.22} />
        <path d={`${dot([-2.6, -9], 0.35)}${dot([2.6, -9], 0.35)}`} fill="#1E1A16" />
      </g>
    </g>
  )
}

/*
 * Martim-pescador (kawasemi) de lado, virado para +x, com ~20 px: o dorso azul-cobalto com a lista turquesa que brilha,
 * o peito laranja, a garganta branca, o bico de punhal e a cauda curta. Voa reto e baixo sobre o rio, num risco; na
 * primavera leva no bico um peixinho (oikawa) atravessado.
 */
function Kingfisher({ k, fish }: { k: number; fish?: boolean }) {
  return (
    <g className="place-day" transform={`scale(${k})`}>
      {fish && (
        <g transform="translate(12 -0.6) rotate(84)">
          <path d="M-3.6 0C-2 -1.1 1 -1.2 3 -0.4L4.4 -1.2L4.2 1.2L3 0.4C1 1.2 -2 1.1 -3.6 0Z" fill="#B8C4C0" />
          <path d="M-3 0.3C-1 0.8 1 0.7 2.8 0.3" fill="none" stroke="#E07858" strokeWidth={0.4} />
          <circle cx={-2.6} cy={-0.2} r={0.3} fill="#141414" />
        </g>
      )}
      <path d="M-7 -0.6L-11.6 -1.4L-11.8 0.6L-7 1Z" fill="#1A4E7A" />
      <path d="M-8 0C-6 -2.6 -1 -3.6 3 -3.2C5 -3 6.4 -1.6 6.6 0C6 1.8 3 3 -1 3C-4 3 -6.6 1.6 -8 0Z" fill="#1C78A8" />
      <path d="M-7.4 0.6C-5 1.4 -2 1.6 1 1.4C3.6 1.2 5.6 0.6 6.6 0C6 1.8 3 3 -1 3C-4 3 -6.4 1.8 -7.4 0.6Z" fill="#E07A30" />
      <path d="M-7 -1C-3.6 -2.6 0 -3 3.6 -2.8" fill="none" stroke="#56D4EA" strokeWidth={0.9} strokeLinecap="round" />
      <circle cx={5.2} cy={-1.4} r={3} fill="#1A5E8E" />
      <path d="M3.6 -1C4.6 -0.4 6 -0.4 7.4 -0.8L7.2 0.4C5.8 0.8 4.4 0.6 3.4 0Z" fill="#E88A3A" />
      <path d="M4.8 0.6C5.8 1 6.9 0.9 7.6 0.4C7.3 1.4 6.2 1.9 5.2 1.6C4.9 1.3 4.8 1 4.8 0.6Z" fill="#F6F0E6" />
      <path d="M7.6 -1.6L14.6 -0.6L7.8 0.4Z" fill="#141210" />
      <circle cx={6.2} cy={-2} r={0.6} fill="#0A0A0A" />
      <circle cx={6.4} cy={-2.2} r={0.2} fill="#FFFFFF" />
      <path d="M0.6 2.8l0.4 1M1.8 2.8l0.2 1" stroke="#C83A2A" strokeWidth={0.5} />
      <g transform="translate(0 -2)">
        <g className="sg-weather-whir" style={{ animationDuration: '0.05s' }}>
          <path d="M1 0C-1.6 -5 -5.4 -8 -8.6 -8.2C-7.8 -5 -4.8 -1.8 -1.6 0.4Z" fill="#1E6A9A" />
          <path d="M-0.6 -1C-2.6 -3.6 -5 -5.6 -7.4 -6.6" fill="none" stroke="#3EB4D4" strokeWidth={0.4} />
        </g>
      </g>
    </g>
  )
}

/* --------------------------------------------------------------- Verão --------------------------------------------------------------- */

// Sol alto do verão: raios quase a prumo que varam as copas das duas encostas.
const SUMMER_RAYS: Ray[] = [[90, 40], [250, 56], [1050, 44], [1180, 70], [1310, 50]]
const SUMMER_SLOPE = -170
const SUMMER_MOTES = motes(SUMMER_RAYS, SUMMER_SLOPE, 2900)

/*
 * Corredeiras: nas pedras de água mais branca do leito (ROCKS de River), fora do canal dos barcos, o borrifo salta e cai
 * e a névoa fina paira; as de perto maiores, a laje grande do meio com borrifo dos dois lados. Ponto e escala.
 */
const RAPIDS: [Pt, number][] = [
  [[516, 466], 0.55], [[800, 468], 0.6], [[790, 496], 0.9], [[1004, 511], 1.1], [[1112, 526], 0.9], [[858, 546], 1.4], [[956, 544], 1.4],
  [[962, 644], 1.3], [[330, 501], 0.8],
]
// Gotas do borrifo de cada corredeira em três turmas, que saltam uma depois da outra.
const SPRAY = RAPIDS.map(([c, k], r) => [0, 1, 2].map((g) => Array.from({ length: 8 }, (_, i) => {
  const j = 6400 + r * 50 + g * 12 + i
  return dot(add(c, [(noise(j) - 0.5) * 60 * k, -noise(j + 1) * 6 * k]), (0.4 + noise(j + 2) * 0.6) * k)
}).join('')))

// Brilhos do sol alto na água, estrelas de quatro pontas que acendem e apagam em quatro turnos, mais nas corredeiras.
const GLINTS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 9 }, (_, i) => {
  const k = 1100 + g * 40 + i * 3
  const p = i < 3 ? add(RAPIDS[(g * 3 + i) % RAPIDS.length][0], [(noise(k) - 0.5) * 50, (noise(k + 1) - 0.5) * 8]) : onWater(k, 470, 710)
  return sparkle(p, 1.4 + (p[1] - 460) * 0.016)
}).join(''))
// Riscos de luz que tremem com as glints, deitados como o sol na marola.
const GLINT_STREAKS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 9 }, (_, i) => {
  const p = onWater(1300 + g * 40 + i * 3, 478, 700)
  return `M${pt(p)}h${num(4 + (p[1] - 470) * 0.06)}`
}).join(''))

// Nuvem de mosquitinhos (ka-bashira) dançando num raio de sol: três turmas que tremem em ritmos diferentes.
const midges = (c: Pt, seed: number) => Array.from({ length: 3 }, (_, g) => Array.from({ length: 7 }, (_, i) => {
  const k = seed + g * 10 + i
  return dot(add(c, [(noise(k) - 0.5) * 24, (noise(k + 1) - 0.5) * 46]), 0.5 + noise(k + 2) * 0.3)
}).join(''))
const MIDGES = [midges([214, 440], 1500), midges([1118, 452], 1560)]

const SHIOKARA_PATROLS: [Patrol, DragonflyKind][] = [
  [{ a: [560, 560], b: [690, 528], c: [610, 600], k: 1, dur: 9, lag: -2 }, SHIOKARA],
  [{ a: [880, 600], b: [990, 566], c: [920, 640], k: 1.1, dur: 11, lag: -7 }, MUGIWARA],
  [{ a: [300, 600], b: [190, 636], c: [360, 664], k: 1.2, dur: 13, lag: -4 }, SHIOKARA],
  [{ a: [760, 488], b: [830, 500], c: [700, 484], k: 0.55, dur: 10, lag: -1 }, SHIOKARA],
]
// As haguro-tombo ficam na sombra das margens, rente às pedras da frente.
const HAGURO_PATROLS: Patrol[] = [
  { a: [90, 560], b: [170, 530], c: [60, 610], k: 1, dur: 15, lag: -3 },
  { a: [1180, 540], b: [1110, 520], c: [1210, 590], k: 0.9, dur: 17, lag: -9 },
  { a: [960, 520], b: [1030, 506], c: [990, 548], k: 0.6, dur: 14, lag: -6 },
]
// O martim-pescador corta o rio de um lado ao outro, baixo, uma vez por volta.
const KINGFISHER_SUMMER: Dash = { a: [-50, 540], b: [620, 556], c: [1350, 520], ra: 4, rb: 0, rc: -4, dur: 15, lag: -6 }

function Summer() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('sg-weather-ray-summer')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFCEC" stopOpacity={1} />
          <stop offset="0.6" stopColor="#FFF6D8" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFF6D8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('sg-weather-spray')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.7} />
          <stop offset="0.6" stopColor="#F4FAF8" stopOpacity={0.25} />
          <stop offset="1" stopColor="#F4FAF8" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Rays rays={SUMMER_RAYS} slope={SUMMER_SLOPE} fill={def.url('sg-weather-ray-summer')} alpha={0.07} />
      {SUMMER_MOTES.map((d, k) => (
        <path key={k} className="sg-weather-mote" d={d} fill="#FFFAE0" style={{ animationDuration: `${9 + k * 4}s`, animationDelay: `${-k * 3}s` }} />
      ))}
      {RAPIDS.map(([[x, y], k], r) => (
        <g key={r}>
          <ellipse className="sg-weather-breathe" cx={x} cy={y - 4 * k} rx={44 * k} ry={9 * k} fill={def.url('sg-weather-spray')} style={{ animationDuration: `${num(3 + noise(r + 6500) * 2)}s`, animationDelay: `${-r}s` }} />
          {SPRAY[r].map((d, g) => (
            <path key={g} className="sg-weather-spray" d={d} fill="#FFFFFF" style={vars({ '--dx': `${num((noise(r * 3 + g + 6600) - 0.5) * 8 * k)}px`, '--dy': `${num(-8 * k)}px`, animationDuration: `${num(1.4 + noise(r * 3 + g + 6601) * 0.8)}s`, animationDelay: `${num(-g * 0.5 - r * 0.3)}s` })} />
          ))}
        </g>
      ))}
      {GLINTS.map((d, k) => (
        <g key={k} className="sg-weather-glint" style={{ animationDuration: `${num(2.6 + k * 0.35)}s`, animationDelay: `${num(-k * 0.9)}s` }}>
          <path d={GLINT_STREAKS[k]} stroke="#FFFFF4" strokeWidth={0.6} strokeLinecap="round" strokeOpacity={0.45} />
          <path d={d} fill="#FFFFF6" />
        </g>
      ))}
      {MIDGES.map((cloud, c) => (
        <g key={c} className="sg-weather-bob" style={{ animationDuration: `${4.4 + c}s` }}>
          {cloud.map((d, k) => <path key={k} className="sg-weather-midge" d={d} fill="#2A2C24" opacity={0.7} style={{ animationDuration: `${0.5 + k * 0.23}s` }} />)}
        </g>
      ))}
      {HAGURO_PATROLS.map((p, i) => <Patroller key={i} p={p} hover={1.4}><Haguro k={p.k} /></Patroller>)}
      {SHIOKARA_PATROLS.map(([p, kind], i) => <Patroller key={i} p={p}><Dragonfly kind={kind} k={p.k} /></Patroller>)}
      <g className="sg-weather-dash" style={dashStyle(KINGFISHER_SUMMER)}>
        <Kingfisher k={1} />
      </g>
      <g className="sg-weather-flutter" style={vars({ '--a': '1170px 610px', '--b': '1240px 560px', '--c': '1100px 650px', animationDuration: '15s', animationDelay: '-6s' })}>
        <Butterfly kind={KURO} k={0.8} beat={0.26} />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Outono -------------------------------------------------------------- */

/*
 * Folha de iroha-momiji, de raio 1 e o pecíolo para baixo: sete lobos fundos e pontudos (os dois de baixo pequenos),
 * de borda serrilhada dupla, as nervuras saindo da base até cada ponta.
 */
const LOBES: Pt[] = [[-202, 0.42], [-166, 0.74], [-128, 0.94], [-90, 1], [-52, 0.94], [-14, 0.74], [22, 0.42]]
const BASE = polar(0.12, 90)
const SINUSES = [BASE, ...LOBES.slice(1).map(([a], k) => polar(0.3, (a + LOBES[k][0]) / 2)), BASE]
// Borda de um lobo entre o seio e a ponta: barriga lanceolada para fora do eixo e os dentes alternados.
const lobeEdge = (from: Pt, tip: Pt, a: number, len: number, teeth: number) => Array.from({ length: teeth * 2 }, (_, i): Pt => {
  const f = (i + 1) / (teeth * 2 + 1)
  const q: Pt = [from[0] + (tip[0] - from[0]) * f, from[1] + (tip[1] - from[1]) * f]
  const u = polar(1, a)
  const along = q[0] * u[0] + q[1] * u[1]
  const side: Pt = [q[0] - u[0] * along, q[1] - u[1] * along]
  const out = len * (0.09 * Math.sin(Math.PI * f) + (i % 2 ? 0.04 : 0)) / (Math.hypot(...side) || 1)
  return [q[0] + side[0] * out, q[1] + side[1] * out]
})
const maple = (c: Pt, r: number, deg: number, teeth = 3) => {
  const map = place(c, r, deg)
  const outline = LOBES.flatMap(([a, len], k): Pt[] => {
    const tip = polar(len, a)
    return [SINUSES[k], ...lobeEdge(SINUSES[k], tip, a, len, teeth), tip, ...lobeEdge(SINUSES[k + 1], tip, a, len, teeth).reverse()]
  })
  return {
    blade: `M${outline.map((p) => pt(map(p))).join('L')}Z`,
    veins: LOBES.map(([a, len]) => `M${pt(map([0, 0.04]))}L${pt(map(polar(len * 0.86, a)))}`).join(''),
    stem: `M${pt(map(BASE))}Q${pt(map([0.02, 0.4]))} ${pt(map([0.1, 0.66]))}`,
  }
}
// O "túnel de bordos" da linha no outono: carmim, vermelho, laranja, amarelo e as que viram aos poucos.
const MAPLE_COLORS = ['#C8281A', '#B0201C', '#9E1C22', '#E0502A', '#EE7A28', '#E8A830', '#D63A1E']

// Folha de yamazakura no outono, oval de ponta comprida e serrilhada, laranja-avermelhada com manchas.
const SAKURA_LEAF: Pt[][] = [[[0, 0.62]], [[-0.36, 0.4], [-0.42, -0.2], [-0.04, -0.62]], [[0, -0.74]], [[0.04, -0.62]], [[0.42, -0.2], [0.36, 0.4], [0, 0.62]]]
const sakuraLeaf = (c: Pt, r: number) => ({
  blade: trace(SAKURA_LEAF, place(c, r, 0)),
  veins: `M${pt(add(c, [0, r * 0.62]))}L${pt(add(c, [0, -r * 0.66]))}` +
    [-0.3, -0.05, 0.2].map((y) => `M${pt(add(c, [0, y * r]))}l${num(-r * 0.3)} ${num(-r * 0.22)}M${pt(add(c, [0, y * r]))}l${num(r * 0.3)} ${num(-r * 0.22)}`).join(''),
  stem: `M${pt(add(c, [0, r * 0.62]))}l${num(r * 0.06)} ${num(r * 0.36)}`,
})

/*
 * Folha de konara (o carvalho das matas secundárias das encostas), obovada, de base estreita e borda de dentes largos e
 * curvos, que seca castanho-dourada: de cada lado, cinco dentes que crescem para a ponta larga.
 */
const OAK_SIDE: Pt[] = [[0.1, 0.5], [0.16, 0.34], [0.2, 0.36], [0.24, 0.16], [0.29, 0.18], [0.32, -0.04], [0.37, -0.02], [0.36, -0.26], [0.4, -0.24], [0.32, -0.48], [0.12, -0.62]]
const oakLeaf = (c: Pt, r: number) => {
  const map = place(c, r, 0)
  return {
    blade: `M${pt(map([0, 0.56]))}${OAK_SIDE.map((p) => `L${pt(map(p))}`).join('')}L${pt(map([0, -0.66]))}` +
      `${[...OAK_SIDE].reverse().map(([x, y]) => `L${pt(map([-x, y]))}`).join('')}Z`,
    veins: `M${pt(map([0, 0.7]))}L${pt(map([0, -0.6]))}` + [0.28, 0.06, -0.16, -0.38].map((y) => `M${pt(map([0, y + 0.06]))}L${pt(map([0.3, y]))}M${pt(map([0, y + 0.06]))}L${pt(map([-0.3, y]))}`).join(''),
  }
}
const OAK_COLORS = ['#A8742E', '#8E5E2A', '#C08A3A', '#7A5230']

// Sementes aladas do bordo (sâmaras em par, em V), que descem girando como hélices.
const samara = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y)}C${num(x - r * 0.2)} ${num(y - r * 0.5)} ${num(x - r * 0.9)} ${num(y - r * 0.8)} ${num(x - r * 1.1)} ${num(y - r * 0.5)}` +
  `C${num(x - r * 1)} ${num(y - r * 0.2)} ${num(x - r * 0.4)} ${num(y)} ${num(x)} ${num(y)}` +
  `C${num(x + r * 0.2)} ${num(y - r * 0.5)} ${num(x + r * 0.9)} ${num(y - r * 0.8)} ${num(x + r * 1.1)} ${num(y - r * 0.5)}` +
  `C${num(x + r * 1)} ${num(y - r * 0.2)} ${num(x + r * 0.4)} ${num(y)} ${num(x)} ${num(y)}Z`

const FAR_LEAVES = [0, 1, 2].map((c) => ({
  d: sheet(18, 2000 + c * 100, 160, (p, i) => maple(p, 2 + noise(i + c * 30 + 2050) * 1.4, noise(i + c * 30 + 2051) * 360, 0).blade),
  color: ['#B8341E', '#DA6A2A', '#D8A23A'][c],
}))
const LEAF_FALLS = falls(18, 2200, { dur: [12, 19], dx: [100, 240], sway: [24, 52], swayT: [3.2, 5.6], spin: [3, 7], flip: [1.4, 2.8] })
const SAKURA_FALLS = falls(5, 2400, { dur: [11, 16], dx: [80, 180], sway: [20, 40], swayT: [3, 5], spin: [4, 7], flip: [1.6, 2.6] })
const OAK_FALLS = falls(6, 2450, { dur: [10, 15], dx: [60, 160], sway: [16, 34], swayT: [2.8, 4.4], spin: [3, 6], flip: [1.2, 2.2] })
const SAMARA_FALLS = falls(10, 2500, { dur: [9, 13], dx: [60, 140], sway: [6, 12], swayT: [2, 3], spin: [0.5, 0.8], flip: [0.6, 0.9] })
const NEAR_LEAF_FALLS = edges(4, 2600, { dur: [7, 10], dx: [40, 120], sway: [30, 60], swayT: [3.6, 5.4], spin: [5, 9], flip: [1.8, 3] }, [-80, 100], [1180, 1300])
// Folhas que já caíram no rio e descem com ele.
const LEAVES_AFLOAT = [0, 1, 2].map((g) => Array.from({ length: 6 }, (_, i) => {
  const p = onWater(7200 + g * 40 + i * 3, 480, 710)
  return maple(p, 2.4 + (p[1] - 470) * 0.016, noise(7300 + g * 10 + i) * 360, 0).blade
}).join(''))

// Sol baixo da tarde de outono, que entra oblíquo pela crista da direita e acende a névoa.
const AUTUMN_RAYS: Ray[] = [[200, 46], [360, 70], [1030, 54], [1160, 90], [1300, 60], [1440, 80]]
const AUTUMN_SLOPE = -480
const AUTUMN_MOTES = motes(AUTUMN_RAYS, AUTUMN_SLOPE, 2700)

// Aka-tombo em enxame frouxo: no ar das encostas, acima das bocas dos túneis, sob a ponte e sobre a água.
const AKA_PATROLS: Patrol[] = [
  { a: [80, 150], b: [150, 120], c: [60, 190], k: 0.7, dur: 14, lag: -3 },
  { a: [1150, 170], b: [1210, 140], c: [1100, 196], k: 0.66, dur: 12, lag: -8 },
  { a: [520, 380], b: [580, 364], c: [480, 404], k: 0.45, dur: 15, lag: -5 },
  { a: [760, 396], b: [700, 410], c: [800, 372], k: 0.42, dur: 13, lag: -11 },
  { a: [300, 470], b: [360, 444], c: [250, 490], k: 0.8, dur: 16, lag: -1 },
  { a: [1060, 470], b: [1000, 446], c: [1110, 500], k: 0.85, dur: 11, lag: -6 },
  { a: [180, 260], b: [130, 236], c: [210, 214], k: 0.5, dur: 12, lag: -4 },
]
// Casal em tandem: o macho segura a fêmea pela nuca e ela toca a água com a ponta do abdome para soltar os ovos,
// deixando um anel a cada toque, longe do canal dos barcos.
const DIPS: Pt[] = [[840, 590], [920, 572], [1000, 598]]
const DIP_S = 9
// Ponta do abdome da fêmea em relação ao casal, e quanto o casal desce a cada toque.
const EGG_TIP: Pt = [-26.5, 17.3]
const DIP_DEPTH = 9

// Fios de teia que viajam no ar do outono e acendem quando cruzam o sol, fora da faixa da linha.
const GOSSAMER = Array.from({ length: 8 }, (_, i): [string, number] => {
  const k = 5400 + i * 7
  const len = 40 + noise(k + 2) * 60
  const y = i % 2 ? 100 + noise(k + 1) * 110 : 360 + noise(k + 1) * 160
  return [`M${num(noise(k) * W)} ${num(y)}c${num(len * 0.3)} ${num(-6 - noise(k + 3) * 8)} ${num(len * 0.6)} 8 ${num(len)} ${num(-4 + noise(k + 4) * 8)}`, 30 + noise(k + 5) * 40]
})

function Autumn() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': -1 })}>
      <defs>
        <linearGradient id={def.id('sg-weather-ray-autumn')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD890" stopOpacity={1} />
          <stop offset="0.55" stopColor="#FFC870" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('sg-weather-turning')} cx="0.5" cy="0.7" r="0.7">
          <stop offset="0" stopColor="#E8B030" />
          <stop offset="0.5" stopColor="#E86A26" />
          <stop offset="1" stopColor="#C42A1C" />
        </radialGradient>
      </defs>
      <Kawagiri tag="autumn" color="#F8F0E4" alpha={0.9} wisps={10} />
      <Rays rays={AUTUMN_RAYS} slope={AUTUMN_SLOPE} fill={def.url('sg-weather-ray-autumn')} alpha={0.075} />
      {AUTUMN_MOTES.map((d, k) => (
        <path key={k} className="sg-weather-mote" d={d} fill="#FFF0C0" style={{ animationDuration: `${9 + k * 4}s`, animationDelay: `${-k * 3}s` }} />
      ))}
      {GOSSAMER.map(([d, dx], k) => (
        <g key={k} className="sg-weather-drift" style={vars({ '--dx': `${num(dx)}px`, animationDuration: `${17 + k * 3}s`, animationDelay: `${-k * 4}s` })}>
          <path className="sg-weather-silk" d={d} fill="none" stroke="#FFF6DC" strokeWidth={0.45} style={{ animationDuration: `${num(2.4 + noise(k + 5450) * 2)}s`, animationDelay: `${-k}s` }} />
        </g>
      ))}
      {LEAVES_AFLOAT.map((d, k) => (
        <g key={k} className="sg-weather-drift" style={vars({ '--dx': `${-26 - k * 14}px`, animationDuration: `${18 + k * 5}s`, animationDelay: `${-k * 6}s` })}>
          <path d={d} fill={['#B83220', '#D8642A', '#C89236'][k]} opacity={0.85} />
        </g>
      ))}
      {FAR_LEAVES.map(({ d, color }, k) => (
        <Sheet key={k} drift={160} dur={34 - k * 4} sway={18}>
          <path d={d} fill={color} opacity={0.8} />
        </Sheet>
      ))}
      {AKA_PATROLS.map((p, i) => <Patroller key={i} p={p}><Dragonfly kind={AKA} k={p.k} /></Patroller>)}
      {DIPS.map(([x, y], k) => (
        <ellipse key={x} className="sg-weather-ring" cx={x + EGG_TIP[0]} cy={y + EGG_TIP[1] + DIP_DEPTH} rx={6} ry={1.6} fill="none" stroke="#E8ECE4" strokeWidth={0.6} style={{ animationDuration: `${DIP_S}s`, animationDelay: `${-((DIP_S - k * 3) % DIP_S)}s` }} />
      ))}
      <g className="sg-weather-dip" style={vars({ ...Object.fromEntries(DIPS.flatMap(([x, y], k) => [[`--x${k + 1}`, `${x}px`], [`--y${k + 1}`, `${y}px`]])), '--depth': `${DIP_DEPTH}px`, animationDuration: `${DIP_S}s` })}>
        <g transform="rotate(-24)">
          <Dragonfly kind={AKA} k={0.95} />
        </g>
        <g transform="translate(-12.5 5.6) rotate(-40) translate(-5 0)">
          <Dragonfly kind={{ ...AKA, body: '#C89A4A', tip: '#7A5A2A', thorax: '#9A7A48' }} k={0.92} />
        </g>
      </g>
      <g className="sg-weather-flutter" style={vars({ '--a': '1080px 110px', '--b': '1220px 70px', '--c': '1150px 180px', animationDuration: '21s', animationDelay: '-7s' })}>
        <Butterfly kind={ASAGI} k={0.8} beat={0.5} />
      </g>
      <g className="sg-weather-flutter" style={vars({ '--a': '60px 520px', '--b': '200px 470px', '--c': '130px 600px', animationDuration: '18s', animationDelay: '-2s' })}>
        <Butterfly kind={ASAGI} k={0.95} beat={0.46} />
      </g>
      {SAMARA_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={samara([f.x, f.y], 5)} fill="#B88A58" fillOpacity={0.85} stroke="#7A5A34" strokeWidth={0.3} />
          <path d={`${dot([f.x - 0.8, f.y - 0.3], 0.9)}${dot([f.x + 0.8, f.y - 0.3], 0.9)}`} fill="#6A4628" />
        </Faller>
      ))}
      {OAK_FALLS.map((f, i) => {
        const leaf = oakLeaf([f.x, f.y], 9 + noise(i + 2460) * 3)
        const color = OAK_COLORS[i % OAK_COLORS.length]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} stroke={shade(color, 0.7)} strokeWidth={0.3} />
            <path d={leaf.veins} fill="none" stroke={shade(color, 1.3)} strokeWidth={0.3} strokeOpacity={0.8} />
          </Faller>
        )
      })}
      {SAKURA_FALLS.map((f, i) => {
        const leaf = sakuraLeaf([f.x, f.y], 8 + noise(i + 2410) * 3)
        const color = ['#D8642A', '#C8442A', '#E0902E', '#B85A30', '#D07A2C'][i]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} stroke={shade(color, 0.7)} strokeWidth={0.3} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.25)} strokeWidth={0.3} />
            <path d={dot([f.x - 1.4, f.y + 1], 0.9) + dot([f.x + 1.6, f.y - 1.6], 0.6)} fill={shade(color, 0.6)} opacity={0.6} />
          </Faller>
        )
      })}
      {LEAF_FALLS.map((f, i) => {
        const leaf = maple([f.x, f.y], 7 + noise(i + 2210) * 4, 0)
        const color = MAPLE_COLORS[i % MAPLE_COLORS.length]
        const fill = i % 4 === 3 ? def.url('sg-weather-turning') : color
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={fill} stroke={shade(color, 0.72)} strokeWidth={0.25} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.3)} strokeWidth={0.35} strokeOpacity={0.8} />
          </Faller>
        )
      })}
      {NEAR_LEAF_FALLS.map((f, i) => {
        const leaf = maple([f.x, f.y], 20 + noise(i + 2610) * 8, 0, 4)
        const color = ['#C02A1C', '#E2622A', '#D8A030', '#A81E20'][i]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} fillOpacity={0.85} stroke={color} strokeWidth={3} strokeOpacity={0.25} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.35)} strokeWidth={0.8} strokeOpacity={0.6} />
          </Faller>
        )
      })}
    </g>
  )
}

/* -------------------------------------------------------------- Inverno -------------------------------------------------------------- */

// Neve úmida e graúda de Quioto (botan-yuki), que o vento rio abaixo leva para a esquerda. Ao longe, poeira fina; no
// meio, flocos; perto, chumaços grandes e borrados, só pelas beiradas.
const FAR_SNOW = [
  { d: sheet(150, 3000, -60, (p, i) => dot(p, 0.6 + noise(i + 3050) * 0.6)), drift: -60, dur: 46, sway: 10, alpha: 0.75 },
  { d: sheet(130, 3200, -40, (p, i) => dot(p, 0.5 + noise(i + 3250) * 0.5)), drift: -40, dur: 58, sway: 8, alpha: 0.65 },
]
const MID_SNOW = [
  { d: sheet(110, 3400, -150, (p, i) => dot(p, 1.4 + noise(i + 3450) * 0.9)), drift: -150, dur: 24, sway: 22, alpha: 0.85 },
  { d: sheet(80, 3600, -190, (p, i) => dot(p, 1.7 + noise(i + 3650) * 1.1)), drift: -190, dur: 19, sway: 28, alpha: 0.9 },
]
const NEAR_SNOW_FALLS = edges(14, 3800, { dur: [7, 11], dx: [-120, -40], sway: [24, 50], swayT: [3, 5], spin: [0, 0], flip: [1, 1] }, [40, 200], [1230, 1330])

// Cristais de seis braços com as ramas, que giram devagar ao cair: os raros que chegam inteiros.
const crystal = ([x, y]: Pt, r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60
  const tip = add([x, y], polar(r, a))
  const branch = (f: number, len: number) => {
    const b = add([x, y], polar(r * f, a))
    return `M${pt(b)}L${pt(add(b, polar(len, a - 50)))}M${pt(b)}L${pt(add(b, polar(len, a + 50)))}`
  }
  return `M${num(x)} ${num(y)}L${pt(tip)}${branch(0.5, r * 0.32)}${branch(0.75, r * 0.22)}`
}).join('')
const CRYSTAL_FALLS = falls(6, 3900, { dur: [13, 17], dx: [-160, -100], sway: [14, 26], swayT: [3, 5], spin: [8, 14], flip: [3, 5] })

// Rajada que desce a garganta, levanta a neve fina e a varre na diagonal, da direita para a esquerda.
const SNOW_GUST: Pt[] = Array.from({ length: 56 }, (_, i): Pt => {
  const t = noise(i + 4100)
  return [t * 620, 140 + t * 150 + (noise(i + 4101) - 0.5) * 150]
})
const SNOW_GUST_D = SNOW_GUST.map((p, i) => dot(p, 0.7 + noise(i + 4102) * 1.2)).join('')

// Kearashi: a água do rio, mais morna que o ar da manhã de inverno, fumega em fiapos que sobem e somem.
const STEAM = Array.from({ length: 22 }, (_, i) => {
  const p = onWater(7600 + i * 3, 470, 690)
  const k = 0.6 + (p[1] - 460) * 0.008
  return { p, rx: 14 * k, ry: 12 * k, dy: -24 * k, dur: 7 + noise(7700 + i) * 6, lag: -noise(7701 + i) * 12 }
})
// O martim-pescador sobe o rio contra o vento, azul e laranja contra a neve.
const KINGFISHER_WINTER: Dash = { a: [1350, 506], b: [700, 530], c: [-60, 500], ra: -4, rb: 0, rc: 4, dur: 19, lag: -12 }

function Winter() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.6 })}>
      <defs>
        <radialGradient id={def.id('sg-weather-flake')}>
          <stop offset="0" stopColor={SNOW} stopOpacity={0.95} />
          <stop offset="0.5" stopColor={SNOW} stopOpacity={0.6} />
          <stop offset="1" stopColor={SNOW_SHADE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('sg-weather-steam')}>
          <stop offset="0" stopColor="#F2F6FA" stopOpacity={0.34} />
          <stop offset="0.6" stopColor="#EEF2F6" stopOpacity={0.14} />
          <stop offset="1" stopColor="#EEF2F6" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Kawagiri tag="winter" color="#EEF2F6" alpha={0.75} wisps={8} />
      {STEAM.map(({ p, rx, ry, dy, dur, lag }, i) => (
        <ellipse key={i} className="sg-weather-rise" cx={p[0]} cy={p[1] - ry} rx={rx} ry={ry} fill={def.url('sg-weather-steam')} style={vars({ '--dx': `${num(-6 - noise(i + 7800) * 8)}px`, '--dy': `${num(dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })} />
      ))}
      {FAR_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      <g className="sg-weather-dash" style={dashStyle(KINGFISHER_WINTER)}>
        <g transform="scale(-1 1)">
          <Kingfisher k={1} />
        </g>
      </g>
      {MID_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      <g className="sg-weather-gust" style={vars({ '--from': '1380px -40px', '--to': '-780px 180px', animationDuration: '21s', animationDelay: '-12s' })}>
        <path d={SNOW_GUST_D} fill={SNOW} opacity={0.75} />
      </g>
      {CRYSTAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={crystal([f.x, f.y], 3.2 + noise(i + 3910) * 1.6)} fill="none" stroke={SNOW} strokeWidth={0.5} strokeLinecap="round" />
        </Faller>
      ))}
      {NEAR_SNOW_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <ellipse cx={f.x} cy={f.y} rx={5 + noise(i + 3810) * 6} ry={4.6 + noise(i + 3811) * 5} fill={def.url('sg-weather-flake')} />
        </Faller>
      ))}
    </g>
  )
}

/* -------------------------------------------------------------- Camadas -------------------------------------------------------------- */

const SCENES: ComponentType[] = [Spring, Summer, Autumn, Winter]

// Camada de uma estação: entra com fade ao montar (menos na primeira pintura) e sai por opacidade.
function Layer({ k, shown, fade }: { k: Season; shown: boolean; fade: boolean }) {
  const [fadeIn] = useState(fade)
  const Scene = SCENES[k]
  return (
    <g className={fadeIn ? 'sg-weather-in' : undefined} opacity={shown ? 1 : 0}>
      <Scene />
    </g>
  )
}

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  // A raiz só passa prev depois do efeito dela; até lá a estação que sai vem do último s visto, senão ela desmontaria e
  // voltaria num quadro.
  const last = useRef(s)
  const born = useRef(false)
  useEffect(() => {
    last.current = s
    born.current = true
  }, [s])
  const leaving = prev ?? (last.current === s ? null : last.current)
  return (
    <g className="sg-weather" pointerEvents="none">
      <g className="place-day"><Light s={s} /></g>
      {(leaving == null || leaving === s ? [s] : [leaving, s]).map((k) => <Layer key={k} k={k} shown={k === s} fade={born.current} />)}
      <Vignette s={s} />
    </g>
  )
}
