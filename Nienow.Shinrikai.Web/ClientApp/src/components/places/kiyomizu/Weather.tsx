import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { add, blob, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { H, HILL_LINE, lineAt, on, OTOWA, P, SNOW, SNOW_SHADE, VALLEY_LINE, W, type Season } from './layout'

/**
 * Camada da frente do Kiyomizu-dera: o ar do monte Otowa em cada estação e o que flutua e cai nele, por cima da cena
 * toda. A luz (o tom do ar, o ofuscamento, a bruma deitada na bacia de Quioto e no vale Kinunkei, o véu da neve ao longe
 * e a vinheta) fica sempre montada e troca por opacidade e cor; as partículas, caras de animar, só existem na estação
 * atual e, durante a transição, na que sai.
 *
 * Primavera: pétalas da somei-yoshino (o templo tem umas 1500 cerejeiras) em três profundidades e em rajadas de
 * hanafubuki, as flores inteiras que os pardais derrubam, a bruma leve do vale, as borboletas, as mamangavas pairando e
 * o pólen na luz. Verão: os raios do sol alto, o ofuscamento, o ar quente que treme sobre a cumeeira e a cidade, as
 * libélulas, as cigarras cruzando de uma árvore a outra, as colunas de mosquitinhos e o véu de uma pancada (yūdachi) ao
 * longe sobre a bacia. Outono: a luz dourada do fim da tarde vinda do oeste (fundo esquerdo) em leque, com a poeira
 * acesa, as folhas de bordo, de cerejeira e de ginkgo caindo, as aka-tombo, os fios de teia e a névoa do vale. Inverno:
 * a neve em três profundidades levada pelo vento, os cristais, as rajadas, a fumaça de neve que o vento arranca da
 * cumeeira, o pó de diamante e o hálito de névoa que sobe do vale.
 *
 * O salão e o palco enchem o meio do quadro e a cascata fica ao pé deles: a luz parada rareia ali por mask
 * (kz-weather-thin); o que se move não pode ficar debaixo de mask, então a bruma, os raios e os bichos são postos fora
 * dessa zona (overHall) e o que é grande e perto cai só pelas beiradas.
 */

const vars = (o: Record<string, string | number>) => o as CSSProperties
const range = (seed: number, [a, b]: Pt) => a + (b - a) * noise(seed)
// Ponto local de um desenho em escala k, girado deg graus e posto em c.
const place = (c: Pt, k: number, deg: number) => ([x, y]: Pt): Pt => add(c, add(polar(x * k, deg), polar(y * k, deg + 90)))
// Contorno de trechos locais (o primeiro é o M; de um ponto, L; de três, C) levado para a cena por map.
const trace = (segs: Pt[][], map: (p: Pt) => Pt) =>
  `${segs.map((s, i) => `${i ? (s.length === 3 ? 'C' : 'L') : 'M'}${s.map((p) => pt(map(p))).join(' ')}`).join('')}Z`
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
// Brilho de quatro pontas: o sol nas janelas da cidade e no pó de diamante.
const sparkle = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y - r)}L${num(x + r * 0.16)} ${num(y - r * 0.16)}L${num(x + r)} ${num(y)}L${num(x + r * 0.16)} ${num(y + r * 0.16)}` +
  `L${num(x)} ${num(y + r)}L${num(x - r * 0.16)} ${num(y + r * 0.16)}L${num(x - r)} ${num(y)}L${num(x - r * 0.16)} ${num(y - r * 0.16)}Z`

// Zona do salão com o palco e da clareira da cascata, onde nada de luz ou bruma em movimento deve cair.
const overHall = ([x, y]: Pt) => (x > 380 && x < 1060 && y > 90 && y < 600) || (x > OTOWA.x0 && x < OTOWA.x1 && y >= 600 && y < OTOWA.y1)
// Ponto sorteado no quadro, fora da zona do salão.
const openAir = (seed: number, y0 = 0, y1 = H): Pt => {
  for (let k = seed; ; k += 2) {
    const p: Pt = [noise(k) * W, y0 + noise(k + 1) * (y1 - y0)]
    if (!overHall(p)) return p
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
    <g className="kz-weather-sway" style={vars({ '--sway': `${sway}px`, animationDuration: `${num(dur / 5)}s` })}>
      <g className="kz-weather-sheet" style={vars({ '--dx': `${drift}px`, animationDuration: `${dur}s` })}>{children}</g>
    </g>
  )
}

/*
 * Partícula solta: o grupo de fora desce com o vento, o do meio balança de lado e a forma gira e vira no ar (spin 0 para
 * a que não gira, como o floco redondo). xs prende a partida a uma coluna: as grandes e perto caem só pelas beiradas,
 * longe do salão.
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
// As duas beiradas, para as partículas grandes: a da esquerda, sobre a cidade e o vale, e a da direita, sobre a mata.
const edges = (n: number, seed: number, o: FallRange, left: Pt, right: Pt) =>
  [...falls(Math.ceil(n / 2), seed, { ...o, xs: left }), ...falls(Math.floor(n / 2), seed + 500, { ...o, xs: right })]

function Faller({ f, children }: { f: Fall; children: ReactNode }) {
  const lag = `${num(f.lag)}s`
  return (
    <g className="kz-weather-fall" style={vars({ '--from': `${num(-f.y - 70)}px`, '--to': `${num(H + 70 - f.y)}px`, '--dx': `${num(f.dx)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: lag })}>
      <g className="kz-weather-sway" style={vars({ '--sway': `${num(f.sway)}px`, animationDuration: `${num(f.swayT)}s`, animationDelay: lag })}>
        {f.spin === 0 ? children : (
          <g className="kz-weather-tumble" style={{ animationDuration: `${num(Math.abs(f.spin))}s, ${num(f.flip)}s`, animationDirection: `${f.spin < 0 ? 'reverse' : 'normal'}, alternate`, animationDelay: lag }}>
            {children}
          </g>
        )}
      </g>
    </g>
  )
}

/* ---------------------------------------------------------------- Luz ---------------------------------------------------------------- */

// Tom do ar por estação (topo, meio, base, cor e opacidade): leitoso e rosado na primavera, estourado em cima e com a
// sombra verde no fundo do vale no verão, dourado de fim de tarde no outono, frio e fechado no inverno.
const WASH: [string, number][][] = [
  [['#FFE4EC', 0.13], ['#F8EEF2', 0.05], ['#DCD6E4', 0.09]],
  [['#FFFCE4', 0.14], ['#FFFFFF', 0], ['#0A2A1A', 0.15]],
  [['#FFC46A', 0.17], ['#FFB25A', 0.08], ['#42200E', 0.15]],
  [['#DAE4F2', 0.2], ['#D6E0EC', 0.11], ['#B4C0D2', 0.14]],
]
// Vinheta: as copas do primeiro plano fecham as bordas; mais funda com a luz dura do verão e a rasante do outono.
const VIGNETTE: [string, number][] = [['#4A3644', 0.18], ['#081C12', 0.32], ['#38180A', 0.3], ['#343E4C', 0.22]]
// Sol alto (acima e atrás de quem olha, um pouco à esquerda) e sol do fim da tarde, baixo sobre as montanhas do oeste.
const GLARE_HIGH = [0.3, 0.7, 0.08, 0.07]
const GLARE_WEST: [string, number][] = [['#FFF0DC', 0.12], ['#FFFBE6', 0.1], ['#FFC864', 0.8], ['#EEF2FA', 0.16]]
const HAZE_COLOR = ['#FBEEF3', '#F6FAFA', '#FCE6CC', '#F0F4FA']
/*
 * Bruma parada, por estação (cx, cy, rx, ry e a opacidade em cada uma): a kasumi deitada na bacia de Quioto e no pé das
 * montanhas do oeste (no verão é a névoa de calor do horizonte), a do vale Kinunkei dos dois lados do palco e a que
 * agarra na mata do Otowa, à direita.
 */
const HAZE: [number, number, number, number, number[]][] = [
  [260, 262, 380, 13, [0.45, 0.55, 0.4, 0.7]],
  [40, 278, 190, 16, [0.5, 0.6, 0.45, 0.75]],
  [150, 302, 300, 24, [0.7, 0.4, 0.6, 0.85]],
  [330, 324, 200, 16, [0.55, 0.22, 0.5, 0.7]],
  [160, 520, 320, 40, [0.5, 0.06, 0.6, 0.6]],
  [420, 664, 360, 44, [0.42, 0.05, 0.55, 0.5]],
  [60, 660, 240, 50, [0.36, 0.04, 0.5, 0.5]],
  [1140, 560, 260, 44, [0.4, 0.05, 0.5, 0.52]],
  [1010, 694, 300, 34, [0.36, 0.04, 0.46, 0.46]],
  [1190, 112, 220, 30, [0.32, 0.03, 0.3, 0.62]],
  [1080, 66, 200, 20, [0.24, 0.02, 0.22, 0.5]],
  [1240, 300, 160, 46, [0.26, 0.03, 0.34, 0.5]],
]

function Light({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kz-weather-wash')} x1="0" y1="0" x2="0" y2="1">
          {WASH[s].map(([color, alpha], i) => <stop key={i} offset={i / 2} stopColor={color} stopOpacity={alpha} />)}
        </linearGradient>
        <radialGradient id={def.id('kz-weather-glare-high')} cx="0.3" cy="-0.04" r="0.8">
          <stop offset="0" stopColor="#FFFFF4" stopOpacity={0.72} />
          <stop offset="0.4" stopColor="#FFF8D8" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFF8D8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-weather-glare-west')} cx="-0.06" cy="0.3" r="0.78">
          <stop offset="0" stopColor={GLARE_WEST[s][0]} stopOpacity={0.62} />
          <stop offset="0.35" stopColor={GLARE_WEST[s][0]} stopOpacity={0.26} />
          <stop offset="1" stopColor={GLARE_WEST[s][0]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-weather-haze')}>
          <stop offset="0" stopColor={HAZE_COLOR[s]} stopOpacity={0.5} />
          <stop offset="0.6" stopColor={HAZE_COLOR[s]} stopOpacity={0.18} />
          <stop offset="1" stopColor={HAZE_COLOR[s]} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('kz-weather-veil')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SNOW} stopOpacity={0} />
          <stop offset="0.3" stopColor={SNOW} stopOpacity={0.4} />
          <stop offset="0.62" stopColor="#E6ECF4" stopOpacity={0.52} />
          <stop offset="0.86" stopColor="#E6ECF4" stopOpacity={0.22} />
          <stop offset="1" stopColor="#E6ECF4" stopOpacity={0} />
        </linearGradient>
        {/* O salão, o palco e a cascata estão perto de quem olha: a luz e a bruma rareiam em volta deles, sem borda. */}
        <radialGradient id={def.id('kz-weather-thin-fade')}>
          <stop offset="0" stopColor="#000000" stopOpacity={0.78} />
          <stop offset="0.42" stopColor="#000000" stopOpacity={0.64} />
          <stop offset="0.74" stopColor="#000000" stopOpacity={0.26} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <mask id={def.id('kz-weather-thin')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          <ellipse cx={722} cy={348} rx={560} ry={420} fill={def.url('kz-weather-thin-fade')} />
          <ellipse cx={(OTOWA.x0 + OTOWA.x1) / 2} cy={(OTOWA.y0 + OTOWA.y1) / 2} rx={210} ry={120} fill={def.url('kz-weather-thin-fade')} />
        </mask>
      </defs>
      <g mask={def.url('kz-weather-thin')}>
        <rect width={W} height={H} fill={def.url('kz-weather-wash')} />
        {/* Sol alto do verão e o brilho mais brando da primavera: o céu estoura por cima da mata do Otowa. */}
        <rect width={W} height={H * 0.62} fill={def.url('kz-weather-glare-high')} opacity={GLARE_HIGH[s]} />
        {/* Sol baixo do outono sobre as montanhas do oeste: a bacia inteira fica contra a luz. */}
        <rect width={W * 0.8} height={H} fill={def.url('kz-weather-glare-west')} opacity={GLARE_WEST[s][1]} />
        {HAZE.map(([cx, cy, rx, ry, alpha]) => <ellipse key={`${cx} ${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-weather-haze')} opacity={alpha[s]} />)}
        {/* Véu da neve que cai ao longe: apaga a bacia, as montanhas do oeste e o alto da mata. */}
        <rect y={110} width={W} height={400} fill={def.url('kz-weather-veil')} opacity={on(s, 3)} />
      </g>
    </g>
  )
}

function Vignette({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('kz-weather-vignette')} cx="0.52" cy="0.44" r="0.78">
          <stop offset="0.56" stopColor={VIGNETTE[s][0]} stopOpacity={0} />
          <stop offset="1" stopColor={VIGNETTE[s][0]} stopOpacity={VIGNETTE[s][1]} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('kz-weather-vignette')} />
    </g>
  )
}

/* --------------------------------------------------------- Raios e bruma ---------------------------------------------------------- */

/*
 * Raios do sol alto que varam as copas do primeiro plano, só pelas beiradas (x no alto, largura; slope é o desvio até o
 * pé do quadro). Cada um é feito de três faixas sobrepostas, da larga e fraca à estreita, para a borda sair macia sem
 * filtro, e some antes do chão pelo degradê.
 */
type Shaft = [number, number]
const shaft = ([x, w]: Shaft, k: number, slope: number) =>
  `M${num(x - w * k)} -20L${num(x + w * k)} -20L${num(x + slope + w * 1.8 * k)} ${H}L${num(x + slope - w * 1.8 * k)} ${H}Z`
const shaftMotes = (shafts: Shaft[], slope: number, seed: number) => [0, 1].map((g) => Array.from({ length: 16 }, (_, i) => {
  const [x, w] = shafts[(i + g * 2) % shafts.length]
  const t = 0.08 + noise(seed + g * 40 + i) * 0.62
  return dot([x + slope * t + (noise(seed + g * 40 + i + 1) - 0.5) * w * 1.6, -20 + (H + 20) * t], 0.6 + noise(seed + g * 40 + i + 2) * 0.7)
}).join(''))

/*
 * Raios do sol do fim da tarde, que nasce fora do quadro, à esquerda e acima (SUN_WEST), e abre em leque sobre a bacia:
 * ângulo, meia abertura e se é comprido. Os de 12 a 45 graus dariam no salão, então são curtos e morrem sobre a cidade e
 * o recinto (degradê radial de raio BEAM_SHORT); os de cima passam pelo céu e os de baixo pelo vale, por baixo do palco.
 */
type Beam = [number, number, boolean]
const SUN_WEST: Pt = [-300, -60]
const BEAM_SHORT = 720
const BEAM_LONG = 1150
const beam = ([a, w, long]: Beam, k: number) => {
  const len = long ? BEAM_LONG : BEAM_SHORT
  return `M${pt(SUN_WEST)}L${pt(add(SUN_WEST, polar(len, a - w * k)))}L${pt(add(SUN_WEST, polar(len, a + w * k)))}Z`
}
const beamMotes = (beams: Beam[], seed: number) => [0, 1].map((g) => Array.from({ length: 22 }, (_, i) => {
  const [a, w, long] = beams[(i + g * 3) % beams.length]
  const p = add(SUN_WEST, polar((long ? BEAM_LONG : BEAM_SHORT) * (0.44 + noise(seed + g * 50 + i) * 0.46), a + (noise(seed + g * 50 + i + 1) - 0.5) * w * 1.6))
  return overHall(p) ? '' : dot(p, 0.6 + noise(seed + g * 50 + i + 2) * 0.8)
}).join(''))

function Rays({ shapes, fills, alpha }: { shapes: string[][]; fills: string[]; alpha: number }) {
  return (
    <g>
      {shapes.map((layers, k) => (
        <g key={k} className="kz-weather-ray" style={{ animationDuration: `${num(7 + noise(k + 2800) * 5)}s`, animationDelay: `${-k * 2}s` }}>
          {layers.map((d, i) => <path key={i} d={d} fill={fills[k]} opacity={alpha} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * Bruma do vale Kinunkei: bancos deitados nas copas abaixo do palco, dos dois lados (x, quanto abaixo da VALLEY_LINE e os
 * raios), que derivam devagar com o vento, e fiapos que sobem do vale e da mata do Otowa e se desfazem. Tudo fora da zona
 * do salão, porque se move e não pode ir debaixo da mask.
 */
const FOG_BANKS: [number, number, number, number][] = [
  [60, 44, 220, 15], [230, 72, 260, 17], [120, 150, 300, 22], [330, 172, 270, 21], [470, 130, 190, 16], [300, 240, 380, 26],
  [1010, 156, 210, 17], [1150, 92, 200, 18], [1240, 62, 160, 15], [1070, 190, 300, 23], [1210, 210, 240, 24],
]
const FOG_SHAPES = FOG_BANKS.map(([x, dy, rx, ry], i) => blob([x, lineAt(VALLEY_LINE, x) + dy], rx, ry * 1.8, 6000 + i * 13, 0.35))
// Estrias claras dentro dos bancos: a bruma deita em lâminas.
const FOG_STREAKS = FOG_BANKS.map(([x, dy, rx, ry], i) =>
  `M${num(x - rx * 0.7)} ${num(lineAt(VALLEY_LINE, x) + dy + (noise(i + 6200) - 0.5) * ry)}q${num(rx * 0.35)} ${num(-ry * 0.3)} ${num(rx * 0.7)} 0t${num(rx * 0.7)} 0`).join('')
// Fiapos: x, y, raios e a inclinação da encosta; os últimos ficam na mata do Otowa, abaixo da HILL_LINE.
const WISPS: [number, number, number, number, number][] = [
  [90, 474, 110, 24, -8], [250, 506, 120, 22, 10], [180, 606, 130, 26, 6], [330, 640, 110, 22, 12], [60, 560, 90, 22, -4],
  [1120, 506, 110, 24, -16], [1220, 452, 100, 22, -20], [1150, 640, 120, 24, -8],
  [1180, lineAt(HILL_LINE, 1180) + 70, 110, 24, -14], [1250, lineAt(HILL_LINE, 1250) + 130, 90, 22, -16], [1110, lineAt(HILL_LINE, 1110) + 60, 90, 18, -14],
]

function Mist({ tag, color, alpha, wisps }: { tag: string; color: string; alpha: number; wisps: number }) {
  const def = useDef()
  return (
    <g opacity={alpha}>
      <defs>
        <radialGradient id={def.id(`kz-weather-fog-${tag}`)}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="0.4" stopColor={color} stopOpacity={0.44} />
          <stop offset="0.75" stopColor={color} stopOpacity={0.16} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g className="kz-weather-drift" style={vars({ '--dx': '-36px', animationDuration: '36s' })}>
        {FOG_SHAPES.filter((_, i) => i % 2 === 0).map((d, i) => <path key={i} d={d} fill={def.url(`kz-weather-fog-${tag}`)} />)}
      </g>
      <g className="kz-weather-drift" style={vars({ '--dx': '44px', animationDuration: '29s', animationDelay: '-9s' })}>
        {FOG_SHAPES.filter((_, i) => i % 2 === 1).map((d, i) => <path key={i} d={d} fill={def.url(`kz-weather-fog-${tag}`)} />)}
        <path d={FOG_STREAKS} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.12} strokeLinecap="round" />
      </g>
      {WISPS.slice(0, wisps).map(([x, y, rx, ry, tilt], i) => (
        <ellipse
          key={i}
          className="kz-weather-rise"
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          transform={`rotate(${tilt} ${x} ${num(y)})`}
          fill={def.url(`kz-weather-fog-${tag}`)}
          style={vars({ '--dx': `${tilt > 0 ? -22 : 22}px`, '--dy': `${num(-30 - noise(i + 6300) * 30)}px`, animationDuration: `${num(18 + noise(i + 6301) * 14)}s`, animationDelay: `${num(-noise(i + 6302) * 30)}s` })}
        />
      ))}
    </g>
  )
}

/* -------------------------------------------------------------- Insetos -------------------------------------------------------------- */

/*
 * Libélula de lado e um pouco de cima, virada para +x, com o corpo de ~16 px: a cabeça de olhos enormes, o tórax de
 * faixas, o abdome de dez segmentos com os cercos na ponta e as quatro asas de vidro com o nó no meio da borda e a mancha
 * escura (pterostigma) perto da ponta; as do lado de cá encurtadas pela perspectiva.
 */
const TOMBO = {
  abdomen: 'M-1 -0.9C-4.6 -1 -9.6 -0.7 -14 -0.46Q-15.2 0 -14 0.46C-9.6 0.7 -4.6 1 -1 0.9Z',
  tail: 'M-10.8 -0.62C-12 -0.58 -13.2 -0.5 -14 -0.46Q-15.2 0 -14 0.46C-13.2 0.5 -12 0.58 -10.8 0.62Z',
  rings: [-2.6, -4.2, -5.8, -7.4, -9, -10.6, -12.2, -13.4].map((x) => `M${x} -0.8V0.8`).join(''),
  cerci: 'M-14.8 -0.2l-1.3 -0.5M-14.8 0.2l-1.3 0.5',
  thorax: 'M-1.6 0C-1.6 -1.9 0.2 -2.5 2 -2C3.3 -1.6 3.4 1.6 2 2C0.2 2.5 -1.6 1.9 -1.6 0Z',
  bands: 'M-0.7 -1.5L1.1 1.9M0.7 -2L2.5 1.3',
  legs: 'M0.4 1.9l-0.5 1.5l-0.8 0.4M1.5 2l0.2 1.5l-0.7 0.6M2.5 1.7l0.9 1.3l-0.2 0.6',
  fore: 'M1.8 -0.9C2.7 -4.4 2.3 -9.2 1 -12.2C0.3 -13.3 -1 -13 -1.2 -11.8C-1 -8.2 -0.4 -4.2 0.7 -0.9Z',
  hind: 'M0.2 -0.9C0.3 -4.8 -1.4 -9.6 -3.4 -11.8C-4.3 -12.6 -5.6 -12 -5.4 -10.7C-4.9 -7.3 -2.8 -3.3 -0.7 -0.9Z',
  veins: 'M1.7 -1.1C2.3 -4.8 1.9 -9.2 0.7 -12M0.4 -1.3C-0.6 -4.8 -2.3 -9 -3.8 -11.6M1.1 -6L0 -5.8M-0.6 -5.6L-1.9 -5.4M1.6 -8.6L0.5 -8.6M-1.9 -8.4L-3 -8',
  nodus: 'M2.3 -6.2L1.6 -6.4M-0.9 -6L-1.6 -6.4',
  stigma: 'M0.9 -10.8L0.2 -12.1M-3.5 -10.6L-4.3 -11.7',
}
type TomboKind = { body: string; tail: string; ring: string; ringW: number; thorax: string; band: string; eye: string; wing: string; stigma: string }
// Shiokara-tombo macho, azul-cinza empoado de ponta preta.
const SHIOKARA: TomboKind = { body: '#9CB6CC', tail: '#1E2228', ring: '#1E2228', ringW: 0.16, thorax: '#2E3436', band: '#141618', eye: '#3E8AA4', wing: '#E8F2F8', stigma: '#1A1A1A' }
// Oni-yanma, a maior do Japão: preta de anéis amarelos e olhos verde-esmeralda que se tocam; patrulha em linha reta.
const ONIYANMA: TomboKind = { body: '#17170F', tail: '#17170F', ring: '#F2D23A', ringW: 0.62, thorax: '#1C1C14', band: '#F2D23A', eye: '#3EA85A', wing: '#EEF4F0', stigma: '#201A12' }
// Usubaki-tombo, a migrante cor de palha-alaranjada que enche o céu do verão em enxames e nunca pousa.
const USUBAKI: TomboKind = { body: '#DCA24A', tail: '#8A5A26', ring: '#6A4420', ringW: 0.18, thorax: '#C8A05A', band: '#7A5A30', eye: '#A85A3A', wing: '#F6F0DC', stigma: '#B8703A' }
// Aka-tombo (aki-akane) do outono: vermelha, de asas com a base âmbar; desce das montanhas quando esfria.
const AKA: TomboKind = { body: '#CC2E1C', tail: '#9A2216', ring: '#7A1C12', ringW: 0.16, thorax: '#8A4A2E', band: '#3A2216', eye: '#8E2A1E', wing: '#F6EEE0', stigma: '#6A2A1A' }

function Dragonfly({ kind, k }: { kind: TomboKind; k: number }) {
  const wings = (
    <g className="kz-weather-whir">
      <path d={`${TOMBO.fore}${TOMBO.hind}`} fill={kind.wing} fillOpacity={0.32} stroke="#5A6A70" strokeWidth={0.12} />
      <path d={`${TOMBO.veins}${TOMBO.nodus}`} fill="none" stroke="#6A7478" strokeWidth={0.12} strokeOpacity={0.7} />
      <path d={TOMBO.stigma} stroke={kind.stigma} strokeWidth={0.5} />
    </g>
  )
  return (
    <g transform={`scale(${k})`}>
      <g transform="scale(1 -0.4)" opacity={0.85}>{wings}</g>
      <path d={TOMBO.abdomen} fill={kind.body} />
      <path d={TOMBO.tail} fill={kind.tail} />
      <path d={TOMBO.rings} stroke={kind.ring} strokeWidth={kind.ringW} strokeOpacity={kind.ringW > 0.3 ? 0.95 : 0.4} />
      <path d={TOMBO.cerci} stroke={kind.tail} strokeWidth={0.18} />
      <path d={TOMBO.legs} fill="none" stroke="#1A1A1A" strokeWidth={0.22} />
      <path d={TOMBO.thorax} fill={kind.thorax} />
      <path d={TOMBO.bands} stroke={kind.band} strokeWidth={0.42} />
      <circle cx={4.1} cy={-0.5} r={1.55} fill={kind.eye} />
      <circle cx={4.2} cy={0.9} r={1.25} fill={shade(kind.eye, 0.8)} />
      <circle cx={4.6} cy={-0.9} r={0.4} fill="#FFFFFF" opacity={0.7} />
      <g transform="scale(1 0.56)">{wings}</g>
    </g>
  )
}

/*
 * Cigarra em voo, vista de cima e virada para +x, com ~14 px: a cabeça larga de olhos nos cantos e os três ocelos
 * vermelhos, o pronoto, o mesonoto com a marca em W, o abdome curto de anéis e as asas abertas para trás num borrão, a
 * anterior comprida e a posterior curta. Voa pesada e reta de um tronco a outro.
 */
const SEMI = {
  body: 'M-7 0C-6 -2 -2.4 -3 1.6 -2.9C3.4 -2.8 4.4 -2.4 4.6 -1.6L4.6 1.6C4.4 2.4 3.4 2.8 1.6 2.9C-2.4 3 -6 2 -7 0Z',
  head: 'M4.4 -2.5C5.6 -2.5 6.6 -1.4 6.6 0C6.6 1.4 5.6 2.5 4.4 2.5Z',
  pronotum: 'M2.7 -2.8C3.3 -1 3.3 1 2.7 2.8M3.6 -2.6C4 -0.9 4 0.9 3.6 2.6',
  notum: 'M-0.4 -1.7L1.1 -0.6L0.3 0L1.1 0.6L-0.4 1.7',
  tergites: [-1.6, -2.8, -4, -5.2].map((x) => `M${x} ${num(-2.9 - x * 0.34)}Q${num(x - 0.5)} 0 ${x} ${num(2.9 + x * 0.34)}`).join(''),
  fore: 'M2.4 -2.4C1.4 -6.4 -3.6 -12.6 -9.6 -14.6C-11 -14.8 -11.4 -13.6 -10.6 -12.2C-8 -8 -3.6 -3.6 0.4 -2Z',
  hind: 'M0.6 -2.2C-1 -5 -4.4 -8.6 -7.6 -9.4C-8.4 -8.6 -7.4 -6.4 -5.4 -4.2C-3.6 -2.8 -1.6 -2 -0.4 -1.9Z',
  veins: 'M2 -2.6C0.6 -6.4 -4 -11.6 -9.4 -14M1 -2.4C-1.6 -6 -5.4 -10 -10 -12.6M-2.4 -6.6L-4.4 -5M-5.6 -10.2L-7.4 -8.6M-0.2 -2.4C-2 -4.6 -4.6 -7.2 -7.2 -8.8',
}
type SemiKind = { body: string; mark: string; wing: string; wingAlpha: number; vein: string; eye: string }
// Abura-zemi: castanha, de asas opacas cor de óleo queimado, raras entre as cigarras.
const ABURA: SemiKind = { body: '#3A2A1E', mark: '#9A7440', wing: '#7A4A26', wingAlpha: 0.82, vein: '#3E2412', eye: '#1A1410' }
// Minmin-zemi: preta e verde-clara, de asas de vidro.
const MINMIN: SemiKind = { body: '#1E2A22', mark: '#6EC08A', wing: '#EAF4EE', wingAlpha: 0.3, vein: '#3E6A52', eye: '#4A7A5A' }
// Kuma-zemi: a grande cigarra preta que domina as manhãs de Quioto, de asas claras com as nervuras verdes na base.
const KUMA: SemiKind = { body: '#141414', mark: '#C8782A', wing: '#F0F4EE', wingAlpha: 0.28, vein: '#5A8A4A', eye: '#2A2A2A' }

function Cicada({ kind, k }: { kind: SemiKind; k: number }) {
  const wings = (
    <g className="kz-weather-whir" style={{ animationDuration: '0.05s' }}>
      <path d={SEMI.hind} fill={kind.wing} fillOpacity={kind.wingAlpha * 0.8} />
      <path d={SEMI.fore} fill={kind.wing} fillOpacity={kind.wingAlpha} stroke={kind.vein} strokeWidth={0.16} />
      <path d={SEMI.veins} fill="none" stroke={kind.vein} strokeWidth={0.2} strokeOpacity={0.8} />
    </g>
  )
  return (
    <g transform={`scale(${k})`}>
      {wings}
      <g transform="scale(1 -1)">{wings}</g>
      <path d={SEMI.body} fill={kind.body} />
      <path d={SEMI.tergites} fill="none" stroke={shade(kind.body, 1.9)} strokeWidth={0.22} strokeOpacity={0.7} />
      <path d={SEMI.head} fill={shade(kind.body, 0.8)} />
      <path d={SEMI.pronotum} fill="none" stroke={kind.mark} strokeWidth={0.34} strokeOpacity={0.8} />
      <path d={SEMI.notum} fill="none" stroke={kind.mark} strokeWidth={0.4} strokeLinejoin="round" />
      <path d={`${dot([5, -2.6], 0.75)}${dot([5, 2.6], 0.75)}`} fill={kind.eye} />
      <path d={`${dot([5.7, 0], 0.22)}${dot([5.3, -0.5], 0.22)}${dot([5.3, 0.5], 0.22)}`} fill="#C8362A" />
      <path d="M6.5 -0.5l1.2 -0.7M6.5 0.5l1.2 0.7" stroke={kind.body} strokeWidth={0.16} />
    </g>
  )
}

/*
 * Kumabachi (Xylocopa appendiculata), a mamangava-carpinteira da primavera: o abdome preto e lustroso, o tórax de pelo
 * amarelo, a cabeça preta (o macho tem um triângulo creme na cara) e as asas fuliginosas de reflexo violeta. O macho
 * paira parado no ar guardando o território e dispara atrás de tudo o que passa.
 */
function Kumabachi({ k }: { k: number }) {
  return (
    <g transform={`scale(${k})`}>
      <path d="M-0.4 2.2l-1 2.4l-1 0.4M1.4 2.4l-0.2 2.6l-0.9 0.6M3 2l0.8 2.2l-0.4 0.8" fill="none" stroke="#14110E" strokeWidth={0.5} strokeLinecap="round" />
      <ellipse cx={-3.4} cy={0.2} rx={4.2} ry={3.4} fill="#16130F" />
      <path d="M-6.4 -1.4C-5 -2.8 -2.8 -3 -1 -2.4M-5.4 1.2C-4 2.4 -2.4 2.6 -1 2.2" fill="none" stroke="#4E4A56" strokeWidth={0.4} strokeOpacity={0.7} strokeLinecap="round" />
      <path d="M-4.6 -3V3.3M-2.6 -3.3V3.5" stroke="#000000" strokeWidth={0.2} strokeOpacity={0.5} />
      <circle cx={1.4} cy={-0.3} r={3} fill="#E0B030" />
      <path d="M-0.8 -2l-0.9 -0.9M0.4 -3l-0.4 -1.1M2 -3.2l0.3 -1.1M3.6 -2.2l0.9 -0.8M-1.2 0.6l-1 0.5M0.2 2.4l-0.4 1M2.4 2.4l0.4 1" stroke="#F0CC5A" strokeWidth={0.4} strokeLinecap="round" />
      <path d="M0.2 -1.4C1 -0.4 2 -0.2 3 -0.8" fill="none" stroke="#B8882A" strokeWidth={0.5} strokeOpacity={0.7} />
      <circle cx={4.9} cy={0.2} r={1.9} fill="#14110E" />
      <path d="M5.8 -0.2L6.7 0.6L5.8 1.2Z" fill="#EEE2B4" />
      <circle cx={5.3} cy={-0.5} r={0.6} fill="#3A3640" />
      <path d="M5.8 -1.2C6.6 -2.2 7.4 -2.4 8 -2M5.6 -1.4C6 -2.6 6.8 -3.2 7.6 -3" fill="none" stroke="#14110E" strokeWidth={0.26} />
      <g transform="translate(1 -2.4)">
        <g className="kz-weather-whir" style={{ animationDuration: '0.04s' }}>
          <path d="M0 0C-2.6 -4 -7 -6.4 -10.4 -6C-10.6 -4 -7 -0.8 -2 0.8Z" fill="#4A3A5E" fillOpacity={0.45} />
          <path d="M-0.6 0.4C-2.6 -1.6 -5.4 -2.6 -7.6 -2.2C-7.2 -0.8 -4.4 0.6 -1.6 1.2Z" fill="#5A4A6E" fillOpacity={0.4} />
          <path d="M-0.4 -0.2C-3.2 -3 -6.6 -4.8 -9.8 -5.4" fill="none" stroke="#8A7AA8" strokeWidth={0.22} strokeOpacity={0.7} />
        </g>
      </g>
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
    <g className="kz-weather-patrol" style={patrolStyle(p)}>
      <g className="kz-weather-hover" style={{ animationDuration: `${num(hover * (1 + noise(p.a[0]) * 0.8))}s` }}>
        {children}
      </g>
    </g>
  )
}

// Voo de passagem: entra por uma beirada, faz a curva em B e sai por outra; o resto da volta fica fora do quadro.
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

/*
 * Borboleta vista de cima, de corpo em pé, com as asas do lado direito desenhadas e espelhadas: a anterior triangular e a
 * posterior redonda (com a cauda nas ageha; estreitas e pontudas na aosuji). Bate as asas encolhendo-as para o corpo.
 */
const FORE = 'M0.5 -2.4C2.8 -6.8 7.6 -10.8 12.4 -11.4C13.4 -8.8 12.8 -4.8 10.8 -1.6C7.6 -0.4 3.8 0.2 0.7 0.5Z'
const FORE_NARROW = 'M0.5 -2.2C2.4 -6.6 6.4 -11.4 11 -13C11.6 -9.6 10 -4.6 7.4 -1.4C5 -0.4 2.6 0.2 0.7 0.5Z'
const HIND_ROUND = 'M0.7 0.3C4 0 8.2 0.9 9.4 3.4C10 5.6 8.2 8 5.4 8.8C3.2 9.2 1.7 7.9 1 5.9C0.5 3.9 0.4 1.9 0.7 0.3Z'
const HIND_TAILED = 'M0.7 0.3C4 0 8.6 0.9 9.8 3.6C10.2 5.8 8.8 7.8 6.6 8.8L6.5 13.2L5 9.4C3.4 9.8 1.9 8.3 1 5.9C0.5 3.9 0.4 1.9 0.7 0.3Z'
const HIND_NARROW = 'M0.7 0.3C3 0.2 6 1 7 3.6C7.4 6.2 6 8.8 4.2 10.2C2.8 10 1.6 8 1 5.9C0.5 3.9 0.4 1.9 0.7 0.3Z'
const WING_VEINS = 'M0.9 -0.4L11 -2.6M0.9 -0.8L11.8 -6M0.7 -1.6L11.4 -9.4M0.6 -2.2L5.8 -9M0.9 0.6L9.2 3M0.9 1L8.2 6.6M0.9 1.4L5.2 8.6M0.8 1.8L2.5 7.6'
type ButterflyKind = { fore: string; hind: string; wing: string; ink: string; marks: string; band: string; bandColor: string; spots: string; spotColor: string; veins: number }
// Monshiro-chō: branca de ponta cinza-escura e duas pintas pretas na anterior.
const MONSHIRO: ButterflyKind = {
  fore: FORE,
  hind: HIND_ROUND,
  wing: '#F7F5EC',
  ink: '#55554F',
  marks: 'M12.4 -11.4C13.1 -9.8 12.9 -8.4 12.3 -7.2C11.1 -8 10.1 -9.4 9.9 -11Z',
  band: 'M0.8 -1.8C2 -3.4 3.2 -4.6 4.4 -5.4L3.2 -2.2Z',
  bandColor: '#C8C8BE',
  spots: `${dot([7.2, -5.8], 0.7)}${dot([7.6, -2.8], 0.6)}${dot([5.6, 1.2], 0.45)}`,
  spotColor: '#2E2E2C',
  veins: 0.18,
}
// Ki-chō: amarelo-limão com a borda preta larga na ponta da anterior e fina na posterior.
const KICHO: ButterflyKind = {
  fore: FORE,
  hind: HIND_ROUND,
  wing: '#F2D94A',
  ink: '#3A3022',
  marks: 'M12.4 -11.4C13.4 -8.8 12.8 -4.8 10.8 -1.6L9.8 -1.9C11.3 -4.6 11.7 -7.6 11.3 -9.4C10.2 -10 8.8 -10 7.6 -9.6C9.2 -10.8 10.8 -11.3 12.4 -11.4Z' +
    'M9.4 3.4C10 5.6 8.2 8 5.4 8.8L5.2 8.3C7.6 7.4 9 5.4 8.9 3.5Z',
  band: '',
  bandColor: '#F2D94A',
  spots: `${dot([6.4, -5.4], 0.3)}${dot([4.6, 3.6], 0.3)}`,
  spotColor: '#8A6A2A',
  veins: 0.16,
}
// Ageha (Papilio xuthus): creme de listras pretas na anterior, borda preta com lúnulas, faixa azul e o olho alaranjado
// junto da cauda.
const AGEHA: ButterflyKind = {
  fore: FORE,
  hind: HIND_TAILED,
  wing: '#F1E5A0',
  ink: '#1B1917',
  marks: 'M0.7 -1.4L4.4 -7L5.6 -6.4L1.5 -0.6ZM12.4 -11.4C13.4 -8.8 12.8 -4.8 10.8 -1.6L9 -1.4C10.2 -4.4 10.6 -7.8 10.2 -11Z' +
    'M2.5 -2.4L7.2 -8.8L8 -8.4L3.3 -2.2ZM4.2 -1.8L8.6 -8.2L9.2 -7.8L5 -1.5ZM9.8 3.6C10.2 5.8 8.8 7.8 6.6 8.8L6.5 13.2L5 9.4' +
    'C3.4 9.8 1.9 8.3 1 5.9L2.9 5.5C3.5 7.1 4.9 7.7 6.3 7.1C7.9 6.3 8.7 4.9 8.5 3.3ZM0.7 0.3C1.9 0.3 2.9 0.7 3.3 1.5L1.3 3.3Z',
  band: [[7.3, 6.3], [5.7, 7.7], [3.9, 7.7]].map(([x, y]) => dot([x, y], 0.5)).join(''),
  bandColor: '#5C86C8',
  spots: `${[[11.2, -9.6], [11.6, -7.4], [11.4, -5.2], [10.6, -3], [8.7, 4.3], [7.5, 6.6]].map(([x, y]) => dot([x, y], 0.42)).join('')}${dot([2.3, 7.5], 0.8)}`,
  spotColor: '#E8A04A',
  veins: 0.22,
}
// Aosuji-ageha: preta, estreita e veloz, com a faixa turquesa translúcida atravessando as duas asas; cria nas canforeiras
// dos templos e não para quieta.
const AOSUJI: ButterflyKind = {
  fore: FORE_NARROW,
  hind: HIND_NARROW,
  wing: '#15171C',
  ink: '#0A0B0E',
  marks: '',
  band: 'M1 -0.6L2.6 -2.6L4 -2L2.6 0ZM4.4 -3L5.8 -5L7 -4.4L5.6 -2.4ZM7.2 -5.6L8.4 -7.4L9.4 -6.8L8.2 -5ZM9.4 -8L10.2 -9.4L10.9 -9L10.2 -7.6Z' +
    'M1.2 0.8C2.6 0.8 4 1.4 4.6 2.8L3.4 6.4L2 6Z',
  bandColor: '#52D6D0',
  spots: [[6.4, 6.2], [5.4, 7.8], [4.4, 9]].map(([x, y]) => dot([x, y], 0.4)).join(''),
  spotColor: '#C8362A',
  veins: 0.14,
}

function Butterfly({ kind, k, beat }: { kind: ButterflyKind; k: number; beat: number }) {
  const side = (
    <>
      <path d={`${kind.fore}${kind.hind}`} fill={kind.wing} />
      <path d={kind.marks} fill={kind.ink} />
      <path d={WING_VEINS} fill="none" stroke={kind.ink} strokeWidth={kind.veins} strokeOpacity={0.6} />
      <path d={kind.band} fill={kind.bandColor} />
      <path d={kind.spots} fill={kind.spotColor} />
    </>
  )
  return (
    <g transform={`scale(${k})`}>
      <g className="kz-weather-bob" style={{ animationDuration: `${num(beat * 2)}s` }}>
        <g className="kz-weather-beat" style={{ animationDuration: `${beat}s` }}>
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

// Borboleta que vagueia entre três pontos.
type Wander = { kind: ButterflyKind; a: Pt; b: Pt; c: Pt; k: number; beat: number; dur: number; lag: number }

function Wanderer({ w }: { w: Wander }) {
  return (
    <g className="kz-weather-flutter" style={vars({ '--a': `${w.a[0]}px ${w.a[1]}px`, '--b': `${w.b[0]}px ${w.b[1]}px`, '--c': `${w.c[0]}px ${w.c[1]}px`, animationDuration: `${w.dur}s`, animationDelay: `${w.lag}s` })}>
      <Butterfly kind={w.kind} k={w.k} beat={w.beat} />
    </g>
  )
}

/* ------------------------------------------------------------ Primavera ------------------------------------------------------------- */

// Pétala da somei-yoshino, de altura 1, com a unha (a base estreita) embaixo e o entalhe fundo em V na ponta larga.
const PETAL: Pt[][] = [
  [[0, 0.5]], [[-0.2, 0.38], [-0.6, -0.06], [-0.34, -0.4]], [[-0.26, -0.5], [-0.12, -0.52], [-0.06, -0.46]], [[0, -0.34]], [[0.06, -0.46]],
  [[0.12, -0.52], [0.26, -0.5], [0.34, -0.4]], [[0.6, -0.06], [0.2, 0.38], [0, 0.5]],
]
const petal = (c: Pt, size: number, deg = 0) => trace(PETAL, place(c, size, deg))
// Nervuras que saem da unha, só nas pétalas grandes.
const petalVeins = (c: Pt, size: number) =>
  [-0.26, -0.1, 0.1, 0.26].map((x) => `M${pt(add(c, [0, size * 0.44]))}Q${pt(add(c, [x * size * 0.7, 0]))} ${pt(add(c, [x * size, -size * 0.36]))}`).join('')
/*
 * Flor inteira, de cinco pétalas: os pardais (e os piscos) cortam a flor pelo cálice para beber o néctar e ela desce
 * girando como um pião, em vez de se desfazer em pétalas. Raio r; o miolo é mais rosado e os estames têm a antera amarela.
 */
const blossom = (c: Pt, r: number) => {
  const turn = noise(c[0] + c[1]) * 72
  return {
    petals: [0, 72, 144, 216, 288].map((a) => petal(add(c, polar(r * 0.52, a + turn)), r, a + turn + 90)).join(''),
    heart: dot(c, r * 0.24),
    stamens: Array.from({ length: 9 }, (_, i) => `M${pt(c)}L${pt(add(c, polar(r * 0.34, i * 40 + turn)))}`).join(''),
    anthers: Array.from({ length: 9 }, (_, i) => dot(add(c, polar(r * 0.36, i * 40 + turn)), r * 0.05)).join(''),
  }
}

// Ao longe e no meio, lençóis; o vento da primavera desce do Otowa (da direita) para a bacia.
const FAR_PETALS = [
  { d: sheet(150, 100, -160, (p, i) => petal(p, 1.7 + noise(i + 150) * 1, noise(i + 151) * 360)), drift: -160, dur: 40, sway: 12, fill: '#F2E8EC', alpha: 0.62 },
  { d: sheet(120, 300, -220, (p, i) => petal(p, 2.4 + noise(i + 350) * 1.4, noise(i + 351) * 360)), drift: -220, dur: 31, sway: 16, fill: '#F6E2E8', alpha: 0.78 },
  { d: sheet(90, 420, -290, (p, i) => petal(p, 3.4 + noise(i + 450) * 1.8, noise(i + 451) * 360)), drift: -290, dur: 24, sway: 22, fill: '#F8DCE4', alpha: 0.9 },
]
const PETAL_FALLS = falls(46, 500, { dur: [11, 18], dx: [-380, -200], sway: [14, 34], swayT: [2.6, 4.6], spin: [2.4, 6], flip: [0.8, 1.8] })
const BLOSSOM_FALLS = falls(6, 620, { dur: [8, 12], dx: [-150, -60], sway: [5, 12], swayT: [2, 3.4], spin: [0.9, 1.6], flip: [3, 5] })
const NEAR_PETAL_FALLS = edges(8, 700, { dur: [7, 10], dx: [-150, -50], sway: [24, 44], swayT: [3, 5], spin: [4, 8], flip: [1.2, 2.2] }, [10, 190], [1180, 1380])

/*
 * Hanafubuki, a "nevasca de flores": quando o vento bate nas copas, uma nuvem de pétalas se solta de uma vez e atravessa o
 * quadro. Duas nuvens, a alta que sai das cerejeiras do Otowa e a baixa que varre o vale por baixo do palco, em tempos
 * diferentes; a nuvem é mais cerrada na frente (onde o vento a empurra) e se esgarça para trás.
 */
const gustCloud = (n: number, seed: number, len: number, mark: (p: Pt, i: number) => string) => Array.from({ length: n }, (_, i) => {
  const t = noise(seed + i * 3) ** 1.6
  return mark([t * len, (noise(seed + i * 3 + 1) - 0.5) * (60 + t * 170) + t * 60], i)
}).join('')
const PETAL_GUSTS = [
  { d: gustCloud(64, 900, 620, (p, i) => petal(p, 2 + noise(i + 930) * 2.2, noise(i + 931) * 360)), from: '1400px -20px', to: '-800px 250px', dur: 17, lag: -4, fill: '#F8E4EA' },
  { d: gustCloud(52, 1000, 540, (p, i) => petal(p, 2.6 + noise(i + 1030) * 2.6, noise(i + 1031) * 360)), from: '1380px 560px', to: '-760px 690px', dur: 23, lag: -15, fill: '#F6DCE4' },
]

// Pólen dos cedros e das cerejeiras boiando na luz, fora da zona do salão.
const POLLEN = [0, 1, 2].map((g) => Array.from({ length: 18 }, (_, i) => dot(openAir(5100 + g * 60 + i * 3, 60, 700), 0.5 + noise(5102 + g * 60 + i * 3) * 0.6)).join(''))

// Borboletas da primavera, nas beiradas e sobre as copas do vale; as mamangavas guardam um ponto do ar junto das flores.
const SPRING_WANDERS: Wander[] = [
  { kind: MONSHIRO, a: [150, 600], b: [280, 564], c: [200, 630], k: 0.7, beat: 0.16, dur: 11, lag: 0 },
  { kind: MONSHIRO, a: [190, 624], b: [320, 588], c: [240, 654], k: 0.64, beat: 0.19, dur: 12.4, lag: -0.7 },
  { kind: KICHO, a: [1150, 520], b: [1230, 470], c: [1100, 560], k: 0.6, beat: 0.2, dur: 14, lag: -5 },
  { kind: KICHO, a: [60, 420], b: [140, 396], c: [30, 460], k: 0.45, beat: 0.18, dur: 13, lag: -8 },
  { kind: AGEHA, a: [1180, 640], b: [1250, 690], c: [1110, 680], k: 0.85, beat: 0.22, dur: 16, lag: -5 },
  { kind: AGEHA, a: [420, 650], b: [540, 690], c: [330, 700], k: 0.6, beat: 0.24, dur: 18, lag: -11 },
]
const KUMABACHI_PATROLS: Patrol[] = [
  { a: [250, 436], b: [300, 420], c: [210, 470], k: 0.8, dur: 12, lag: -2 },
  { a: [1200, 384], b: [1150, 420], c: [1240, 350], k: 0.9, dur: 15, lag: -9 },
  { a: [110, 660], b: [200, 690], c: [60, 620], k: 1.3, dur: 13, lag: -6 },
]

function Spring() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.22 })}>
      <defs>
        <linearGradient id={def.id('kz-weather-petal')} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#E89AB4" />
          <stop offset="0.3" stopColor="#F8DCE6" />
          <stop offset="1" stopColor="#FFF8FA" />
        </linearGradient>
        <radialGradient id={def.id('kz-weather-petal-soft')} cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#FFF4F7" stopOpacity={0.92} />
          <stop offset="0.6" stopColor="#F6D8E2" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F6D8E2" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Mist tag="spring" color="#F8F0F4" alpha={0.42} wisps={6} />
      {FAR_PETALS.map(({ d, drift, dur, sway, fill, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={fill} opacity={alpha} />
        </Sheet>
      ))}
      {POLLEN.map((d, k) => (
        <path key={k} className="kz-weather-mote" d={d} fill="#F2E08A" style={{ animationDuration: `${11 + k * 4}s`, animationDelay: `${-k * 4}s` }} />
      ))}
      <g className="place-day">
        {KUMABACHI_PATROLS.map((p, i) => <Patroller key={i} p={p} hover={0.5}><Kumabachi k={p.k} /></Patroller>)}
        {SPRING_WANDERS.map((w, i) => <Wanderer key={i} w={w} />)}
      </g>
      {PETAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={petal([f.x, f.y], 5 + noise(i + 600) * 3.4)} fill={def.url('kz-weather-petal')} stroke="#E4B0C0" strokeWidth={0.3} />
        </Faller>
      ))}
      {BLOSSOM_FALLS.map((f, i) => {
        const flower = blossom([f.x, f.y], 5 + noise(i + 640) * 2)
        return (
          <Faller key={i} f={f}>
            <path d={flower.petals} fill={def.url('kz-weather-petal')} stroke="#E0A8BA" strokeWidth={0.3} />
            <path d={flower.heart} fill="#E07A9A" opacity={0.75} />
            <path d={flower.stamens} stroke="#F8E8EC" strokeWidth={0.3} />
            <path d={flower.anthers} fill="#E8C24A" />
          </Faller>
        )
      })}
      {PETAL_GUSTS.map(({ d, from, to, dur, lag, fill }, k) => (
        <g key={k} className="kz-weather-gust" style={vars({ '--from': from, '--to': to, animationDuration: `${dur}s`, animationDelay: `${lag}s` })}>
          <path d={d} fill={fill} opacity={0.92} />
        </g>
      ))}
      {NEAR_PETAL_FALLS.map((f, i) => {
        const size = 12 + noise(i + 720) * 8
        return (
          <Faller key={i} f={f}>
            <path d={petal([f.x, f.y], size)} fill={def.url('kz-weather-petal-soft')} stroke="#FAE0E8" strokeWidth={3} strokeOpacity={0.18} />
            <path d={petalVeins([f.x, f.y], size)} fill="none" stroke="#EEBCCC" strokeWidth={0.6} strokeOpacity={0.4} />
          </Faller>
        )
      })}
    </g>
  )
}

/* --------------------------------------------------------------- Verão --------------------------------------------------------------- */

// Sol alto do verão: raios quase a prumo que varam as copas do primeiro plano, só nas beiradas.
const SUMMER_SHAFTS: Shaft[] = [[60, 40], [185, 56], [280, 32], [1132, 44], [1236, 60]]
const SUMMER_SLOPE = 46
const SUMMER_RAYS = SUMMER_SHAFTS.map((r) => [1, 0.6, 0.3].map((k) => shaft(r, k, SUMMER_SLOPE)))
const SUMMER_MOTES = shaftMotes(SUMMER_SHAFTS, SUMMER_SLOPE, 2900)

/*
 * Kagerō, o ar quente que treme: fiapos ondulados deitados logo acima da cumeeira do salão (o hinoki escuro ferve ao sol),
 * sobre os telhados da cidade e sobre o terraço. Só sugerido: linhas claras e finas que escorregam de lado.
 */
const wave = ([x, y]: Pt, len: number, amp: number) => `M${pt([x, y])}q${num(len / 8)} ${num(-amp)} ${num(len / 4)} 0t${num(len / 4)} 0t${num(len / 4)} 0t${num(len / 4)} 0`
const RIDGE_HEAT = [0, 1, 2].map((g) => Array.from({ length: 7 }, (_, i) => {
  const [x, y] = P(1 + i * 5 + noise(1700 + g * 20 + i) * 3, 22, 18)
  return wave([x - 20, y - 8 - g * 7 - noise(1701 + g * 20 + i) * 5], 40 + noise(1702 + g * 20 + i) * 20, 1.6 + g * 0.5)
}).join(''))
const CITY_HEAT = [0, 1, 2].map((g) => Array.from({ length: 8 }, (_, i) =>
  wave([noise(1800 + g * 20 + i) * 330, 268 + noise(1801 + g * 20 + i) * 56], 36 + noise(1802 + g * 20 + i) * 30, 1.2 + noise(1803 + g * 20 + i))).join(''))

// Reflexos do sol nas janelas e nos telhados de zinco da cidade, em quatro turnos; fora da coluna do pagode.
const CITY_GLINTS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 6 }, (_, i) => {
  const k = 1100 + g * 40 + i * 3
  const x = noise(k) * 300
  return sparkle([x < 170 ? x : x + 110, 272 + noise(k + 1) * 50], 1.6 + noise(k + 2) * 1.8)
}).join(''))

// Nuvem de mosquitinhos (ka-bashira) dançando num raio de sol: três turmas que tremem em ritmos diferentes.
const midges = (c: Pt, seed: number) => Array.from({ length: 3 }, (_, g) => Array.from({ length: 8 }, (_, i) => {
  const k = seed + g * 10 + i
  return dot(add(c, [(noise(k) - 0.5) * 24, (noise(k + 1) - 0.5) * 50]), 0.5 + noise(k + 2) * 0.3)
}).join(''))
const MIDGES = [midges([232, 520], 1500), midges([1168, 470], 1560), midges([96, 380], 1620)]

/*
 * Yūdachi, a pancada de fim de tarde do verão: ao longe, sobre a bacia, uma nuvem de barriga escura solta o véu da chuva,
 * inclinado pelo vento, que não chega ao chão por igual; de vez em quando um clarão por dentro. Fica à esquerda do
 * pagode, que está muito mais perto e não pode ser coberto.
 */
const RAIN = { x0: -30, x1: 150, top: 170, foot: 312, lean: -34 }
// Três faixas sobrepostas, da larga à estreita, para a borda do véu sair macia.
const RAIN_VEIL = [0, 22, 46].map((inset) =>
  `M${RAIN.x0 + inset} ${RAIN.top}L${RAIN.x1 - inset} ${RAIN.top}L${RAIN.x1 - inset + RAIN.lean} ${RAIN.foot}L${RAIN.x0 + inset + RAIN.lean} ${RAIN.foot}Z`)
const RAIN_STREAKS = [0, 1].map((g) => Array.from({ length: 16 }, (_, i) => {
  const x = RAIN.x0 + 6 + noise(2300 + g * 40 + i) * (RAIN.x1 - RAIN.x0 - 12)
  const t0 = noise(2301 + g * 40 + i) * 0.5
  const t1 = t0 + 0.25 + noise(2302 + g * 40 + i) * 0.3
  return `M${num(x + RAIN.lean * t0)} ${num(RAIN.top + (RAIN.foot - RAIN.top) * t0)}L${num(x + RAIN.lean * t1)} ${num(RAIN.top + (RAIN.foot - RAIN.top) * t1)}`
}).join(''))
const RAIN_CLOUD = [blob([62, 170], 110, 20, 2400, 0.3), blob([10, 158], 70, 18, 2420, 0.34), blob([118, 160], 60, 15, 2440, 0.3)]

// Libélulas do verão: a oni-yanma patrulha o caminho do vale em linha reta, as shiokara guardam um ponto e o enxame de
// usubaki-tombo enche o ar alto, sobre as copas e contra o céu da bacia.
const SUMMER_PATROLS: [Patrol, TomboKind][] = [
  [{ a: [120, 560], b: [340, 604], c: [200, 664], k: 1.5, dur: 12, lag: -2 }, ONIYANMA],
  [{ a: [1140, 566], b: [1230, 530], c: [1170, 620], k: 1.1, dur: 11, lag: -7 }, SHIOKARA],
  [{ a: [300, 660], b: [440, 690], c: [360, 640], k: 0.9, dur: 13, lag: -4 }, SHIOKARA],
  [{ a: [60, 400], b: [150, 380], c: [100, 430], k: 0.5, dur: 9, lag: -1 }, USUBAKI],
  [{ a: [230, 372], b: [300, 400], c: [180, 410], k: 0.46, dur: 10, lag: -5 }, USUBAKI],
  [{ a: [320, 250], b: [250, 230], c: [350, 214], k: 0.4, dur: 11, lag: -8 }, USUBAKI],
  [{ a: [40, 200], b: [120, 176], c: [80, 232], k: 0.42, dur: 12, lag: -3 }, USUBAKI],
  [{ a: [1160, 340], b: [1230, 310], c: [1120, 372], k: 0.5, dur: 10, lag: -6 }, USUBAKI],
  [{ a: [1240, 420], b: [1180, 446], c: [1260, 380], k: 0.56, dur: 9, lag: -2 }, USUBAKI],
]
// Cigarras que largam um tronco e cruzam o ar até outro: pelas beiradas e por baixo do palco, sobre o vale.
const CICADAS: [Dash, SemiKind, number][] = [
  [{ a: [-40, 420], b: [200, 520], c: [330, 770], ra: 20, rb: 40, rc: 70, dur: 13, lag: -2 }, KUMA, 1.3],
  [{ a: [1320, 300], b: [1180, 430], c: [1100, 770], ra: 140, rb: 120, rc: 100, dur: 17, lag: -9 }, ABURA, 1.2],
  [{ a: [-30, 610], b: [330, 640], c: [640, 770], ra: 4, rb: 10, rc: 36, dur: 19, lag: -13 }, MINMIN, 0.8],
  [{ a: [370, -30], b: [200, 130], c: [-40, 250], ra: 150, rb: 150, rc: 160, dur: 23, lag: -6 }, ABURA, 0.6],
]
const SUMMER_WANDERS: Wander[] = [
  { kind: AOSUJI, a: [1170, 610], b: [1250, 540], c: [1100, 660], k: 0.8, beat: 0.12, dur: 9, lag: -6 },
  { kind: AOSUJI, a: [90, 500], b: [230, 470], c: [150, 560], k: 0.6, beat: 0.11, dur: 8, lag: -2 },
  { kind: AGEHA, a: [470, 680], b: [600, 700], c: [380, 650], k: 0.7, beat: 0.24, dur: 17, lag: -10 },
]

function Summer() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kz-weather-ray-summer')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFCEC" stopOpacity={1} />
          <stop offset="0.6" stopColor="#FFF6D8" stopOpacity={0.4} />
          <stop offset="1" stopColor="#FFF6D8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kz-weather-dazzle')}>
          <stop offset="0" stopColor="#FFFFF6" stopOpacity={0.5} />
          <stop offset="0.5" stopColor="#FFFBE0" stopOpacity={0.16} />
          <stop offset="1" stopColor="#FFFBE0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('kz-weather-rain')} gradientUnits="userSpaceOnUse" x1="0" y1={RAIN.top} x2="0" y2={RAIN.foot}>
          <stop offset="0" stopColor="#566676" stopOpacity={0.5} />
          <stop offset="0.5" stopColor="#6E7E90" stopOpacity={0.34} />
          <stop offset="1" stopColor="#8A98A8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kz-weather-cloud')}>
          <stop offset="0" stopColor="#4E5C6C" stopOpacity={0.6} />
          <stop offset="0.7" stopColor="#5E6C7C" stopOpacity={0.3} />
          <stop offset="1" stopColor="#5E6C7C" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g className="kz-weather-drift" style={vars({ '--dx': '14px', animationDuration: '48s' })}>
        {RAIN_VEIL.map((d, k) => <path key={k} d={d} fill={def.url('kz-weather-rain')} opacity={0.45} />)}
        {RAIN_STREAKS.map((d, k) => (
          <path key={k} className="kz-weather-breathe" d={d} fill="none" stroke="#DCE6EE" strokeWidth={0.7} strokeOpacity={0.3} style={{ animationDuration: `${1.3 + k * 0.5}s`, animationDelay: `${-k * 0.6}s` }} />
        ))}
        {RAIN_CLOUD.map((d, k) => <path key={k} d={d} fill={def.url('kz-weather-cloud')} />)}
        <ellipse className="kz-weather-flash" cx={70} cy={166} rx={64} ry={14} fill="#F4F6FF" fillOpacity={0.7} style={{ animationDuration: '13s', animationDelay: '-5s' }} />
      </g>
      {/* Ofuscamento: o sol estourado nas folhas das beiradas de cima, que pulsa com o vento nas copas. */}
      {[[150, 40, 190, 90], [1190, 30, 170, 80], [330, 6, 120, 50]].map(([cx, cy, rx, ry], k) => (
        <ellipse key={cx} className="kz-weather-breathe" cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-weather-dazzle')} style={{ animationDuration: `${3.4 + k * 1.3}s`, animationDelay: `${-k * 1.1}s` }} />
      ))}
      <Rays shapes={SUMMER_RAYS} fills={SUMMER_RAYS.map(() => def.url('kz-weather-ray-summer'))} alpha={0.075} />
      {SUMMER_MOTES.map((d, k) => (
        <path key={k} className="kz-weather-mote" d={d} fill="#FFFAE0" style={{ animationDuration: `${9 + k * 4}s`, animationDelay: `${-k * 3}s` }} />
      ))}
      {RIDGE_HEAT.map((d, k) => (
        <path key={k} className="kz-weather-shimmer" d={d} fill="none" stroke="#FFFFF4" strokeWidth={1.1} strokeOpacity={0.2} strokeLinecap="round" style={{ animationDuration: `${num(1.1 + k * 0.37)}s`, animationDelay: `${num(-k * 0.5)}s` }} />
      ))}
      {CITY_HEAT.map((d, k) => (
        <path key={k} className="kz-weather-shimmer" d={d} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeOpacity={0.28} strokeLinecap="round" style={{ animationDuration: `${num(1.4 + k * 0.43)}s`, animationDelay: `${num(-k * 0.7)}s` }} />
      ))}
      {CITY_GLINTS.map((d, k) => (
        <path key={k} className="kz-weather-glint" d={d} fill="#FFFFF6" style={{ animationDuration: `${num(3.1 + k * 0.6)}s`, animationDelay: `${num(-k * 1.3)}s` }} />
      ))}
      {MIDGES.map((cloud, c) => (
        <g key={c} className="kz-weather-bob" style={{ animationDuration: `${4.4 + c}s` }}>
          {cloud.map((d, k) => <path key={k} className="kz-weather-midge" d={d} fill="#FFF6C8" opacity={0.85} style={{ animationDuration: `${0.5 + k * 0.23}s` }} />)}
        </g>
      ))}
      <g className="place-day">
        {SUMMER_PATROLS.map(([p, kind], i) => <Patroller key={i} p={p}><Dragonfly kind={kind} k={p.k} /></Patroller>)}
        {SUMMER_WANDERS.map((w, i) => <Wanderer key={i} w={w} />)}
        {CICADAS.map(([d, kind, k], i) => (
          <g key={i} className="kz-weather-dash" style={dashStyle(d)}>
            <Cicada kind={kind} k={k} />
          </g>
        ))}
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Outono -------------------------------------------------------------- */

/*
 * Folha de iroha-momiji, de raio 1 e o pecíolo para baixo: sete lobos fundos e pontudos (os dois de baixo pequenos), de
 * borda serrilhada, com as nervuras saindo da base até cada ponta. Cada lobo é uma lança: estreita no seio, bojuda a um
 * terço e afilada até a ponta, com os dentes alternando para fora.
 */
const LOBES: Pt[] = [[-204, 0.4], [-168, 0.72], [-129, 0.93], [-90, 1], [-51, 0.93], [-12, 0.72], [24, 0.4]]
const LEAF_BASE = polar(0.1, 90)
const SINUSES = [LEAF_BASE, ...LOBES.slice(1).map(([a], k) => polar(0.27, (a + LOBES[k][0]) / 2)), LEAF_BASE]
const lobeSide = ([a, len]: Pt, sign: number, teeth: number) => Array.from({ length: teeth * 2 + 1 }, (_, i): Pt => {
  // Sem dentes (as folhas miúdas dos lençóis) sobra só o bojo do lobo.
  const f = teeth ? 0.34 + (0.6 * i) / (teeth * 2) : 0.5
  return add(polar(len * f, a), polar(sign * len * (0.19 * Math.sin(Math.PI * f) ** 1.3 + (i % 2 ? 0.035 : 0)), a + 90))
})
const maple = (c: Pt, r: number, deg: number, teeth = 3) => {
  const map = place(c, r, deg)
  const outline = LOBES.flatMap((lobe, k): Pt[] => [SINUSES[k], ...lobeSide(lobe, -1, teeth), polar(lobe[1], lobe[0]), ...lobeSide(lobe, 1, teeth).reverse()])
  return {
    blade: `M${outline.map((p) => pt(map(p))).join('L')}Z`,
    veins: LOBES.map(([a, len]) => `M${pt(map([0, 0.04]))}L${pt(map(polar(len * 0.88, a)))}`).join(''),
    stem: `M${pt(map(LEAF_BASE))}Q${pt(map([0.02, 0.42]))} ${pt(map([0.12, 0.7]))}`,
  }
}
// O vale Kinunkei em novembro: carmim, vermelho, laranja, ouro e as folhas que ainda estão virando.
const MAPLE_COLORS = ['#C8281A', '#B0201C', '#9E1C22', '#E0502A', '#EE7A28', '#E8A830', '#D63A1E']

// Folha de cerejeira no outono, oval de ponta comprida, laranja-avermelhada com manchas escuras.
const SAKURA_LEAF: Pt[][] = [[[0, 0.6]], [[-0.38, 0.4], [-0.44, -0.18], [-0.05, -0.6]], [[0, -0.76]], [[0.05, -0.6]], [[0.44, -0.18], [0.38, 0.4], [0, 0.6]]]
const sakuraLeaf = (c: Pt, r: number) => ({
  blade: trace(SAKURA_LEAF, place(c, r, 0)),
  veins: `M${pt(add(c, [0, r * 0.6]))}L${pt(add(c, [0, -r * 0.68]))}` +
    [-0.34, -0.1, 0.14, 0.36].map((y) => `M${pt(add(c, [0, y * r]))}l${num(-r * 0.3)} ${num(-r * 0.2)}M${pt(add(c, [0, y * r]))}l${num(r * 0.3)} ${num(-r * 0.2)}`).join(''),
  stem: `M${pt(add(c, [0, r * 0.6]))}l${num(r * 0.06)} ${num(r * 0.36)}`,
  blots: dot(add(c, [-r * 0.16, r * 0.12]), r * 0.1) + dot(add(c, [r * 0.18, -r * 0.2]), r * 0.07) + dot(add(c, [r * 0.06, r * 0.34]), r * 0.05),
})
const SAKURA_COLORS = ['#D8642A', '#C8442A', '#E0902E', '#B85A30', '#D07A2C', '#C0382A']

/*
 * Folha de ginkgo (ichō), de raio 1: o leque de borda ondulada com o entalhe no meio, as nervuras paralelas que abrem da
 * base sem se cruzar e o pecíolo comprido. Amarelo-ouro inteiro, sem meio-termo.
 */
const FAN_APEX: Pt = [0, 0.34]
const FAN_RIM = Array.from({ length: 17 }, (_, i): Pt => add(FAN_APEX, polar(i === 8 ? 0.56 : 0.9 + 0.08 * Math.sin(i * 2.4) + (i % 2 ? 0.03 : 0), -158 + (136 * i) / 16)))
const ginkgo = (c: Pt, r: number, deg = 0) => {
  const map = place(c, r, deg)
  return {
    blade: `M${pt(map(FAN_APEX))}${FAN_RIM.map((p) => `L${pt(map(p))}`).join('')}Z`,
    veins: FAN_RIM.filter((_, i) => i % 2 === 1).map((p) => `M${pt(map(FAN_APEX))}L${pt(map([FAN_APEX[0] + (p[0] - FAN_APEX[0]) * 0.92, FAN_APEX[1] + (p[1] - FAN_APEX[1]) * 0.92]))}`).join(''),
    stem: `M${pt(map(FAN_APEX))}Q${pt(map([0.02, 0.7]))} ${pt(map([0.1, 1]))}`,
  }
}
const GINKGO_COLORS = ['#F0C830', '#E8B828', '#F4D648', '#DCA826']

// Ao longe, lençóis das três folhas; o vento do oeste as leva para a direita, para dentro do monte.
const FAR_LEAVES = [
  { d: sheet(30, 2000, 170, (p, i) => maple(p, 2 + noise(i + 2050) * 1.4, noise(i + 2051) * 360, 0).blade), color: '#B8341E', dur: 36 },
  { d: sheet(26, 2100, 170, (p, i) => maple(p, 2.2 + noise(i + 2150) * 1.5, noise(i + 2151) * 360, 0).blade), color: '#DA6A2A', dur: 32 },
  { d: sheet(22, 2160, 170, (p, i) => ginkgo(p, 2.2 + noise(i + 2190) * 1.4, noise(i + 2191) * 360).blade), color: '#E8BE34', dur: 28 },
  { d: sheet(18, 2230, 170, (p, i) => trace(SAKURA_LEAF, place(p, 3 + noise(i + 2260) * 1.6, noise(i + 2261) * 360))), color: '#CC6A2C', dur: 30 },
]
const LEAF_FALLS = falls(20, 2200, { dur: [12, 19], dx: [100, 240], sway: [24, 52], swayT: [3.2, 5.6], spin: [3, 7], flip: [1.4, 2.8] })
const SAKURA_FALLS = falls(6, 2400, { dur: [11, 16], dx: [80, 180], sway: [20, 40], swayT: [3, 5], spin: [4, 7], flip: [1.6, 2.6] })
const GINKGO_FALLS = falls(9, 2450, { dur: [10, 15], dx: [60, 160], sway: [16, 34], swayT: [2.4, 4], spin: [2.4, 5], flip: [1, 2] })
const NEAR_LEAF_FALLS = edges(6, 2600, { dur: [7, 10], dx: [40, 120], sway: [30, 60], swayT: [3.6, 5.4], spin: [5, 9], flip: [1.8, 3] }, [-110, 130], [1130, 1280])

// Kogarashi, o primeiro vento seco do fim do outono: arranca uma revoada de folhas das copas do vale e a leva para o monte.
const LEAF_GUSTS = [0, 1, 2].map((c) => gustCloud(16, 2700 + c * 60, 520, (p, i) =>
  c === 2 ? ginkgo(p, 3 + noise(i + 2760) * 2.4, noise(i + 2761) * 360).blade : maple(p, 3 + noise(i + c * 30 + 2730) * 2.6, noise(i + c * 30 + 2731) * 360, 1).blade))

// Sol baixo do fim da tarde: o leque que sai de SUN_WEST, com os raios curtos sobre a bacia e os compridos no céu e no vale.
const AUTUMN_BEAMS: Beam[] = [
  [3.5, 1.3, true], [8, 0.9, true], [14.5, 1.5, false], [20.5, 1, false], [26.5, 1.9, false], [32.5, 1.1, false], [38.5, 1.7, false],
  [48.6, 1.3, true], [54, 2.1, true], [60.5, 1.5, true], [66, 1.1, true],
]
const AUTUMN_RAYS = AUTUMN_BEAMS.map((b) => [1, 0.6, 0.3].map((k) => beam(b, k)))
const AUTUMN_MOTES = beamMotes(AUTUMN_BEAMS, 2800)

// Aka-tombo em enxame frouxo: contra o céu da bacia, sobre as copas do vale e pelas beiradas, as de perto maiores.
const AKA_PATROLS: Patrol[] = [
  { a: [80, 150], b: [150, 120], c: [60, 190], k: 0.6, dur: 14, lag: -3 },
  { a: [300, 110], b: [240, 80], c: [340, 150], k: 0.5, dur: 12, lag: -8 },
  { a: [180, 240], b: [130, 216], c: [210, 196], k: 0.44, dur: 12, lag: -4 },
  { a: [60, 420], b: [140, 396], c: [30, 450], k: 0.7, dur: 15, lag: -5 },
  { a: [300, 470], b: [360, 500], c: [250, 510], k: 0.8, dur: 16, lag: -1 },
  { a: [150, 620], b: [260, 650], c: [90, 670], k: 1.3, dur: 13, lag: -11 },
  { a: [1150, 170], b: [1210, 140], c: [1100, 60], k: 0.6, dur: 12, lag: -8 },
  { a: [1160, 470], b: [1100, 500], c: [1220, 440], k: 0.85, dur: 11, lag: -6 },
  { a: [1200, 640], b: [1120, 670], c: [1250, 600], k: 1.2, dur: 14, lag: -2 },
  { a: [520, 660], b: [600, 690], c: [460, 700], k: 0.7, dur: 13, lag: -9 },
]

// Fios de teia das aranhas que viajam no ar do outono e só aparecem quando cruzam o sol, fora da zona do salão.
const GOSSAMER = Array.from({ length: 9 }, (_, i): [string, number] => {
  const k = 5400 + i * 7
  const len = 40 + noise(k + 2) * 60
  const [x, y] = openAir(k + 10, 80, 680)
  return [`M${num(x)} ${num(y)}c${num(len * 0.3)} ${num(-6 - noise(k + 3) * 8)} ${num(len * 0.6)} 8 ${num(len)} ${num(-4 + noise(k + 4) * 8)}`, 30 + noise(k + 5) * 40]
})

const AUTUMN_WANDERS: Wander[] = [
  { kind: KICHO, a: [1140, 660], b: [1230, 620], c: [1090, 700], k: 0.6, beat: 0.2, dur: 13, lag: -4 },
]

function Autumn() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': -1 })}>
      <defs>
        {[BEAM_SHORT, BEAM_LONG].map((r) => (
          <radialGradient key={r} id={def.id(`kz-weather-beam-${r}`)} gradientUnits="userSpaceOnUse" cx={SUN_WEST[0]} cy={SUN_WEST[1]} r={r}>
            <stop offset="0.3" stopColor="#FFDC96" stopOpacity={1} />
            <stop offset="0.66" stopColor="#FFC870" stopOpacity={0.5} />
            <stop offset="1" stopColor="#FFC060" stopOpacity={0} />
          </radialGradient>
        ))}
        <radialGradient id={def.id('kz-weather-turning')} cx="0.5" cy="0.7" r="0.7">
          <stop offset="0" stopColor="#E8B030" />
          <stop offset="0.5" stopColor="#E86A26" />
          <stop offset="1" stopColor="#C42A1C" />
        </radialGradient>
        <radialGradient id={def.id('kz-weather-ginkgo')} cx="0.5" cy="1" r="1">
          <stop offset="0" stopColor="#C8C040" />
          <stop offset="0.4" stopColor="#F0CC34" />
          <stop offset="1" stopColor="#F6DC58" />
        </radialGradient>
      </defs>
      <Mist tag="autumn" color="#FAECD8" alpha={0.7} wisps={9} />
      <Rays shapes={AUTUMN_RAYS} fills={AUTUMN_BEAMS.map(([, , long]) => def.url(`kz-weather-beam-${long ? BEAM_LONG : BEAM_SHORT}`))} alpha={0.085} />
      {AUTUMN_MOTES.map((d, k) => (
        <path key={k} className="kz-weather-mote" d={d} fill="#FFF0C0" style={{ animationDuration: `${9 + k * 4}s`, animationDelay: `${-k * 3}s` }} />
      ))}
      {GOSSAMER.map(([d, dx], k) => (
        <g key={k} className="kz-weather-drift" style={vars({ '--dx': `${num(dx)}px`, animationDuration: `${17 + k * 3}s`, animationDelay: `${-k * 4}s` })}>
          <path className="kz-weather-silk" d={d} fill="none" stroke="#FFF6DC" strokeWidth={0.45} style={{ animationDuration: `${num(2.4 + noise(k + 5450) * 2)}s`, animationDelay: `${-k}s` }} />
        </g>
      ))}
      {FAR_LEAVES.map(({ d, color, dur }, k) => (
        <Sheet key={k} drift={170} dur={dur} sway={18}>
          <path d={d} fill={color} opacity={0.82} />
        </Sheet>
      ))}
      <g className="place-day">
        {AKA_PATROLS.map((p, i) => <Patroller key={i} p={p}><Dragonfly kind={AKA} k={p.k} /></Patroller>)}
        {AUTUMN_WANDERS.map((w, i) => <Wanderer key={i} w={w} />)}
      </g>
      {GINKGO_FALLS.map((f, i) => {
        const leaf = ginkgo([f.x, f.y], 6 + noise(i + 2460) * 3)
        const color = GINKGO_COLORS[i % GINKGO_COLORS.length]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={i % 3 ? color : def.url('kz-weather-ginkgo')} stroke={shade(color, 0.72)} strokeWidth={0.3} strokeLinejoin="round" />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 0.8)} strokeWidth={0.28} strokeOpacity={0.7} />
          </Faller>
        )
      })}
      {SAKURA_FALLS.map((f, i) => {
        const leaf = sakuraLeaf([f.x, f.y], 8 + noise(i + 2410) * 3)
        const color = SAKURA_COLORS[i % SAKURA_COLORS.length]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} stroke={shade(color, 0.7)} strokeWidth={0.3} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.25)} strokeWidth={0.3} />
            <path d={leaf.blots} fill={shade(color, 0.6)} opacity={0.6} />
          </Faller>
        )
      })}
      {LEAF_FALLS.map((f, i) => {
        const leaf = maple([f.x, f.y], 7 + noise(i + 2210) * 4, 0)
        const color = MAPLE_COLORS[i % MAPLE_COLORS.length]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={i % 4 === 3 ? def.url('kz-weather-turning') : color} stroke={shade(color, 0.72)} strokeWidth={0.25} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.3)} strokeWidth={0.35} strokeOpacity={0.8} />
          </Faller>
        )
      })}
      <g className="kz-weather-gust" style={vars({ '--from': '-640px 470px', '--to': '1500px 300px', animationDuration: '19s', animationDelay: '-7s' })}>
        {LEAF_GUSTS.map((d, k) => <path key={k} d={d} fill={['#C22E1C', '#E0662A', '#EEC83A'][k]} opacity={0.92} />)}
      </g>
      {NEAR_LEAF_FALLS.map((f, i) => {
        const big = 20 + noise(i + 2610) * 8
        const leaf = i % 3 === 2 ? ginkgo([f.x, f.y], big * 0.8) : maple([f.x, f.y], big, 0, 4)
        const color = ['#C02A1C', '#E2622A', '#E8C030', '#A81E20', '#D8442A', '#F0CC3C'][i]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} fillOpacity={0.85} stroke={color} strokeWidth={3} strokeOpacity={0.25} strokeLinejoin="round" />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.35)} strokeWidth={0.8} strokeOpacity={0.6} />
          </Faller>
        )
      })}
    </g>
  )
}

/* -------------------------------------------------------------- Inverno -------------------------------------------------------------- */

// Neve úmida e graúda de Quioto (botan-yuki), que o vento do noroeste traz por cima da bacia e leva para o monte, à
// direita. Ao longe, poeira fina; no meio, flocos; perto, chumaços grandes e borrados, só pelas beiradas.
const FAR_SNOW = [
  { d: sheet(170, 3000, 70, (p, i) => dot(p, 0.6 + noise(i + 3050) * 0.6)), drift: 70, dur: 46, sway: 10, alpha: 0.75 },
  { d: sheet(150, 3200, 46, (p, i) => dot(p, 0.5 + noise(i + 3250) * 0.5)), drift: 46, dur: 58, sway: 8, alpha: 0.65 },
]
const MID_SNOW = [
  { d: sheet(120, 3400, 160, (p, i) => dot(p, 1.4 + noise(i + 3450) * 0.9)), drift: 160, dur: 24, sway: 22, alpha: 0.85 },
  { d: sheet(90, 3600, 210, (p, i) => dot(p, 1.7 + noise(i + 3650) * 1.1)), drift: 210, dur: 19, sway: 28, alpha: 0.9 },
]
const NEAR_SNOW_FALLS = edges(16, 3800, { dur: [7, 11], dx: [40, 130], sway: [24, 50], swayT: [3, 5], spin: [0, 0], flip: [1, 1] }, [-130, 110], [1090, 1250])

/*
 * Cristais que chegam inteiros e giram devagar ao cair, de raio r: a dendrita estelar de seis braços com dois pares de
 * ramas e a placa setorial, um hexágono com os seis setores marcados e as pontas alargadas.
 */
const dendrite = (c: Pt, r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60
  const twig = (f: number, len: number) => {
    const b = add(c, polar(r * f, a))
    return `M${pt(b)}L${pt(add(b, polar(len, a - 52)))}M${pt(b)}L${pt(add(b, polar(len, a + 52)))}`
  }
  return `M${pt(c)}L${pt(add(c, polar(r, a)))}${twig(0.42, r * 0.34)}${twig(0.7, r * 0.24)}${twig(0.9, r * 0.12)}`
}).join('')
const plate = (c: Pt, r: number) => {
  const hex = (k: number, turn = 0) => `M${Array.from({ length: 6 }, (_, i) => pt(add(c, polar(r * k, i * 60 + turn)))).join('L')}Z`
  const spokes = Array.from({ length: 6 }, (_, i) => `M${pt(add(c, polar(r * 0.3, i * 60 + 30)))}L${pt(add(c, polar(r * 0.62, i * 60 + 30)))}L${pt(add(c, polar(r, i * 60)))}`).join('')
  return `${hex(0.62, 30)}${hex(0.3, 30)}${spokes}`
}
const CRYSTAL_FALLS = falls(9, 3900, { dur: [13, 17], dx: [100, 170], sway: [14, 26], swayT: [3, 5], spin: [8, 14], flip: [3, 5] })

// Rajadas que varrem a neve fina na diagonal, da bacia para o monte: uma alta, que passa por cima do telhado, e uma
// baixa pelo vale.
const SNOW_GUSTS = [
  { d: gustCloud(70, 4100, 640, (p, i) => dot(p, 0.7 + noise(i + 4130) * 1.2)), from: '-700px -30px', to: '1420px 190px', dur: 21, lag: -12 },
  { d: gustCloud(56, 4200, 560, (p, i) => dot(p, 0.9 + noise(i + 4230) * 1.4)), from: '-640px 500px', to: '1400px 650px', dur: 27, lag: -4 },
]

// Yuki-kemuri, a fumaça de neve: o vento arranca o pó solto da cumeeira e dos espigões do telhado e o leva num fiapo.
const RIDGE_SMOKE = [1, 9, 18, 27, 35].map((w, i) => ({ p: P(w, 22, 18), rx: 30 + noise(i + 4300) * 14, dur: 6 + noise(i + 4301) * 5, lag: -noise(i + 4302) * 9 }))
// Hálito do vale: o ar mais morno das copas e da água da cascata sobe em fiapos pelas beiradas do palco.
const BREATH = Array.from({ length: 16 }, (_, i) => {
  const x = i % 2 ? 20 + noise(7600 + i) * 400 : 1080 + noise(7600 + i) * 190
  const y = lineAt(VALLEY_LINE, x) + 30 + noise(7601 + i) * 170
  return { x, y, rx: 26 + noise(7602 + i) * 30, ry: 12 + noise(7603 + i) * 10, dy: -30 - noise(7604 + i) * 26, dur: 9 + noise(7605 + i) * 7, lag: -noise(7606 + i) * 14 }
})
// Pó de diamante: quando o sol fura as nuvens, os cristais mais finos acendem e apagam no ar, em quatro turnos.
const DIAMOND_DUST = Array.from({ length: 4 }, (_, g) => Array.from({ length: 7 }, (_, i) => sparkle(openAir(4400 + g * 40 + i * 3, 40, 690), 1.4 + noise(4402 + g * 40 + i * 3) * 2)).join(''))

function Winter() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.6 })}>
      <defs>
        <radialGradient id={def.id('kz-weather-flake')}>
          <stop offset="0" stopColor={SNOW} stopOpacity={0.95} />
          <stop offset="0.5" stopColor={SNOW} stopOpacity={0.6} />
          <stop offset="1" stopColor={SNOW_SHADE} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-weather-breath')}>
          <stop offset="0" stopColor="#F2F6FA" stopOpacity={0.4} />
          <stop offset="0.6" stopColor="#EEF2F6" stopOpacity={0.16} />
          <stop offset="1" stopColor="#EEF2F6" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Mist tag="winter" color="#EEF2F8" alpha={0.72} wisps={11} />
      {BREATH.map(({ x, y, rx, ry, dy, dur, lag }, i) => (
        <ellipse key={i} className="kz-weather-rise" cx={x} cy={y} rx={rx} ry={ry} fill={def.url('kz-weather-breath')} style={vars({ '--dx': `${num(8 + noise(i + 7800) * 10)}px`, '--dy': `${num(dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })} />
      ))}
      {FAR_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      {RIDGE_SMOKE.map(({ p, rx, dur, lag }, i) => (
        <ellipse key={i} className="kz-weather-rise" cx={p[0] + rx * 0.7} cy={p[1] - 5} rx={rx} ry={6} transform={`rotate(-8 ${pt(p)})`} fill={def.url('kz-weather-breath')} style={vars({ '--dx': `${num(rx * 1.6)}px`, '--dy': '-12px', animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })} />
      ))}
      {MID_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      {DIAMOND_DUST.map((d, k) => (
        <path key={k} className="kz-weather-glint" d={d} fill="#FFFFFF" style={{ animationDuration: `${num(3.4 + k * 0.7)}s`, animationDelay: `${num(-k * 1.1)}s` }} />
      ))}
      {SNOW_GUSTS.map(({ d, from, to, dur, lag }, k) => (
        <g key={k} className="kz-weather-gust" style={vars({ '--from': from, '--to': to, animationDuration: `${dur}s`, animationDelay: `${lag}s` })}>
          <path d={d} fill={SNOW} opacity={0.75} />
        </g>
      ))}
      {CRYSTAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={(i % 3 === 2 ? plate : dendrite)([f.x, f.y], 3.2 + noise(i + 3910) * 1.8)} fill="none" stroke={SNOW} strokeWidth={0.5} strokeLinecap="round" strokeLinejoin="round" />
        </Faller>
      ))}
      {NEAR_SNOW_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <ellipse cx={f.x} cy={f.y} rx={5 + noise(i + 3810) * 6} ry={4.6 + noise(i + 3811) * 5} fill={def.url('kz-weather-flake')} />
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
    <g className={fadeIn ? 'kz-weather-in' : undefined} opacity={shown ? 1 : 0}>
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
    <g className="kz-weather" pointerEvents="none">
      <g className="place-day"><Light s={s} /></g>
      {(leaving == null || leaving === s ? [s] : [leaving, s]).map((k) => <Layer key={k} k={k} shown={k === s} fade={born.current} />)}
      <Vignette s={s} />
    </g>
  )
}
