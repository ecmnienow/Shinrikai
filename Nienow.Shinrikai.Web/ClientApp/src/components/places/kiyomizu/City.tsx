import type { ReactElement } from 'react'
import { blob, noise, num, pt, samples, shade, useDef, type Pt } from '../../battle/art'
import { HORIZON, PALETTE, SNOW, SNOW_SHADE, on, type Season } from './layout'

/**
 * A bacia de Quioto vista do alto de Higashiyama, atrás e à esquerda do salão: quem olha do Okunoin para noroeste tem a
 * cidade inteira deitada lá embaixo, numa faixa estreita entre a mata do recinto e as montanhas do oeste.
 *
 * De trás para a frente: as serras em cinco planos azulados com a bruma entre eles (a serra de Tamba quase da cor do
 * céu, o maciço do Atago com o cume que manda em tudo, Nishiyama à esquerda, Arashiyama e o Ogura com o corte do Hozu
 * entre os dois, e os morrinhos de dentro da bacia); o chão da cidade; o rio Kamo com as pontes e a fileira de árvores;
 * e os prédios, das fileiras miudíssimas rente ao horizonte até o mar de telhas das machiya de Higashiyama e Gion, com
 * os marcos no meio (o pagode do Tō-ji, a estação e a Torre de Quioto, os dois Hongan-ji, o Sanjūsangen-dō, o museu, o
 * Kennin-ji, o bosque do Gosho e o pagode de Yasaka).
 *
 * Nada aqui anima. Cada estação troca a cor do ar, da luz e das copas e acende por opacidade o que é só dela: as
 * cerejeiras do Kamo e dos parques na primavera, os yuka de Pontochō no verão, o contraluz dourado e as janelas
 * cintilando no outono (a vista é para o poente), a neve nos telhados e nas serras no inverno.
 */

// Mistura duas cores #RRGGBB (t = 0 dá a, 1 dá b): a perspectiva aérea puxa cada plano para a cor do ar.
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// Ruído suave (interpolação cosseno entre os valores do noise a cada unidade): relevo contínuo, sem degraus.
const smooth = (x: number, seed: number) => {
  const i = Math.floor(x)
  const f = (1 - Math.cos((x - i) * Math.PI)) / 2
  return noise(seed * 131 + i) * (1 - f) + noise(seed * 131 + i + 1) * f
}
const smooth2 = (x: number, y: number, seed: number) => {
  const j = Math.floor(y)
  const f = (1 - Math.cos((y - j) * Math.PI)) / 2
  return smooth(x, seed + j * 1013) * (1 - f) + smooth(x, seed + (j + 1) * 1013) * f
}
// Oitavas somadas do ruído suave (cada uma com metade da amplitude e o dobro da frequência), normalizadas para 0..1.
const fbm = (x: number, seed: number, octaves = 4) =>
  Array.from({ length: octaves }, (_, k) => smooth(x * 2 ** k, seed + k * 97) / 2 ** k).reduce((a, b) => a + b) / (2 - 2 ** (1 - octaves))
// Corcova de um monte no perfil de uma serra: centro, meia largura e altura.
const bump = (x: number, cx: number, w: number, h: number) => h * Math.exp(-(((x - cx) / w) ** 2))

// Elipse fechada só com dois arcos: copa de árvore de longe, leve mesmo aos milhares.
const oval = ([x, y]: Pt, rx: number, ry: number) =>
  `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(2 * rx)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-2 * rx)} 0Z`
// Ponto (traço de comprimento quase nulo com ponta redonda): flores, janelas acesas, carros.
const dot = ([x, y]: Pt) => `M${num(x)} ${num(y)}h0.1`
// Retângulo a partir do canto de cima à esquerda: quase tudo numa cidade vista de longe.
const box = (x: number, y: number, w: number, h: number) => `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`
const pick = <T,>(list: T[], n: number) => list[Math.min(list.length - 1, Math.floor(n * list.length))]

// A parte vai de x = 0 a CITY_W; dali para a direita o salão e a mata do Otowa cobrem tudo.
const CITY_W = 700
// Peso da bruma em cada estação: a kasumi da primavera apaga mais, o ar lavado do verão menos.
const HAZE_WEIGHT = [1.05, 0.85, 1, 0.92]
const HAZE_SHOWN = [0.8, 0.5, 0.7, 0.6]
/*
 * Perspectiva aérea: quanto mais longe, mais a cor vai para a do ar entre a coisa e quem olha. O ar é a bruma da estação
 * puxada para o azul das serras: de longe os prédios não só clareiam, perdem saturação e esfriam.
 */
const AIR = PALETTE.haze.map((h, s) => mix(h, PALETTE.far[s], 0.4))
// A mata das serras vista de longe, antes do ar: verde-novo, verde fundo, ferrugem dos bordos e konara, cinza dos galhos.
const WOODS = ['#6E9278', '#3A7260', '#A8603C', '#848E9A']

/*
 * Serras do oeste, da mais longe à mais perto, cada uma com o seu perfil (y da cumeada em x):
 * 0. Tamba: só a silhueta, quase da cor do céu, que espia nos colos.
 * 1. O maciço do Atago (924 m), o mais alto em volta da bacia: o cume em corcova com o ombro do Jizō-yama à esquerda e
 *    o Ryūgatake à direita; depois a linha cai e sobe de novo em Kitayama (Sajikigatake), fugindo para trás do salão.
 * 2. Nishiyama, a muralha do oeste: Pompon-yama e Oshio-yama à esquerda, baixando para o Matsuo; à direita, as
 *    encostas de Takagamine.
 * 3. Arashiyama e o monte Ogura, com o corte do desfiladeiro do Hozu entre os dois; Matsuo-yama à esquerda; à direita o
 *    Kinugasa e o Hidari Daimonji.
 * 4. Os morrinhos de dentro da bacia, rente ao horizonte: as colinas de Mukō, as três corcovas de Narabigaoka e o
 *    Funaoka-yama.
 */
const PROFILES: ((x: number) => number)[] = [
  (x) => 238 - 16 * fbm(x / 170, 5) - bump(x, 90, 110, 6) - bump(x, 610, 150, 8),
  (x) => 250 - bump(x, 452, 58, 25) - bump(x, 447, 16, 8) - bump(x, 468, 9, 2.5) - bump(x, 396, 40, 13) - bump(x, 512, 50, 18) - bump(x, 640, 110, 20) - bump(x, 250, 120, 6) - 9 * fbm(x / 56, 7),
  (x) => 250 - bump(x, 62, 70, 27) - bump(x, 168, 62, 24) - bump(x, 112, 30, 6) - bump(x, 262, 48, 11) - bump(x, 620, 150, 13) - 8 * fbm(x / 44, 13),
  (x) => 256 - bump(x, 316, 30, 19) - bump(x, 374, 24, 13) - bump(x, 276, 30, 11) - bump(x, 218, 44, 8) - bump(x, 556, 50, 11) - bump(x, 648, 46, 14) + bump(x, 347, 7, 5) - 5 * fbm(x / 30, 23),
  (x) => 260.5 - bump(x, 118, 56, 4.5) - bump(x, 424, 9, 4) - bump(x, 438, 8, 5) - bump(x, 451, 7, 3.6) - bump(x, 520, 15, 4) - 2.6 * fbm(x / 20, 31),
]
const RANGE_XS = Array.from({ length: 181 }, (_, i) => -10 + i * 4)
const RANGES = PROFILES.map((f) => RANGE_XS.map((x): Pt => [x, f(x)]))
const RANGE_TOP = RANGES.map((r) => Math.min(...r.map(([, y]) => y)))
const RANGE_FOOT = RANGES.map((r) => Math.max(...r.map(([, y]) => y)))
// Cada plano só desce até onde o da frente já o cobre; o último entra um pouco por baixo do chão da cidade.
const RANGE_LOW = RANGES.map((_, k) => k < 4 ? RANGE_FOOT[k + 1] + 2 : HORIZON + 4)
const RANGE_D = RANGES.map((r, k) => `M${r.map(pt).join('L')}L${CITY_W + 10} ${num(RANGE_LOW[k])}L-10 ${num(RANGE_LOW[k])}Z`)
// Cor de cada plano: o azul das serras, cada vez menos tomado pelo céu e mais pela mata conforme chega perto.
const RANGE_COLOR = [0.66, 0.48, 0.32, 0.18, 0.08].map((sky, k) => PALETTE.far.map((far, s) => mix(mix(far, WOODS[s], k * 0.12), PALETTE.skyLow[s], sky)))

const extremes = (r: Pt[], sign: number) =>
  r.filter(([, y], i) => i > 3 && i < r.length - 4 && r.slice(i - 4, i + 5).every(([, v]) => sign * (y - v) <= 0))
const RANGE_PEAKS = RANGES.map((r) => extremes(r, 1))
const RANGE_SADDLES = RANGES.map((r) => extremes(r, -1))
// Dos cumes descem as cristas que pegam a luz; dos colos, as ravinas na sombra.
const RANGE_SPURS = RANGE_PEAKS.map((peaks, k) => peaks.map(([x, y], i) => [-1, 1].map((side) => {
  const dx = side * (12 + noise(i * 7 + k * 50 + side) * 16) * (0.5 + k * 0.16)
  const dy = Math.min(RANGE_LOW[k] - y - 1, (10 + noise(i * 5 + k * 50 + side) * 12) * (0.6 + k * 0.1))
  return `M${num(x + dx * 0.05)} ${num(y + 1)}Q${num(x + dx * 0.6)} ${num(y + dy * 0.2)} ${num(x + dx)} ${num(y + dy)}`
}).join('')).join(''))
const RANGE_GULLIES = RANGE_SADDLES.map((saddles, k) => saddles.map(([x, y], i) => {
  const len = Math.min(RANGE_LOW[k] - y - 1, (8 + noise(i * 3 + k * 70) * 12) * (0.6 + k * 0.1))
  return `M${num(x)} ${num(y + 1)}q${num((noise(i + k * 70) - 0.5) * 5)} ${num(len * 0.5)} ${num((noise(i * 2 + k * 70) - 0.5) * 8)} ${num(len)}`
}).join(''))
/*
 * Faces de cada monte: a encosta que desce do cume para a direita olha para o norte e fica na meia-sombra; a da
 * esquerda, voltada para o sul, pega o sol. Dois triângulos de borda curva por cume, quase transparentes, que dão
 * volume à silhueta sem desenhar a mata.
 */
const faces = (side: number) => RANGE_PEAKS.map((peaks, k) => peaks.map(([x, y], i) => {
  const dx = side * (14 + noise(i * 9 + k * 40 + side) * 18) * (0.6 + k * 0.12)
  const dy = Math.min(RANGE_LOW[k] - y, (12 + noise(i * 4 + k * 40 + side) * 12) * (0.7 + k * 0.08))
  return `M${num(x)} ${num(y + 0.6)}Q${num(x + dx * 0.55)} ${num(y + dy * 0.25)} ${num(x + dx)} ${num(y + dy)}L${num(x + dx * 0.12)} ${num(y + dy)}Q${num(x + dx * 0.2)} ${num(y + dy * 0.5)} ${num(x)} ${num(y + 0.6)}Z`
}).join(''))
const RANGE_SHADE = faces(1)
const RANGE_LIT = faces(-1)
// A luz do céu contorna a cumeada: um fio claro logo abaixo da silhueta, cortado aqui e ali.
const RANGE_CREST = RANGES.map((r) => r.map(([x, y], i) => `${i && noise(i * 1.9 + x) > 0.22 ? 'L' : 'M'}${num(x)} ${num(y + 0.8)}`).join(''))
// Orla de árvores miúdas nas cumeadas dos três planos mais perto: de longe, a mata só arrepia a silhueta.
const RANGE_FUZZ = PROFILES.map((f, k) => k < 2 ? '' : samples(Math.round((CITY_W + 20) / (4.6 - k))).map((u, i) => {
  const x = -10 + u * (CITY_W + 20)
  const h = (0.4 + noise(i * 3.7 + k) * 0.9) * (k - 1) * 0.42
  return `M${num(x - h * 0.5)} ${num(f(x) + 0.4)}L${num(x)} ${num(f(x) + 0.4 - h)}L${num(x + h * 0.5)} ${num(f(x) + 0.4)}Z`
}).join(''))
// Salpicos nas encostas dos três planos mais perto: as yamazakura da primavera, as manchas quentes do outono, a neve.
const RANGE_DOTS = [2, 3, 4].map((k) => Array.from({ length: 150 - k * 20 }, (_, i) => {
  const x = -10 + noise(i * 2.9 + k * 300) * (CITY_W + 20)
  return dot([x, PROFILES[k](x) + 1.5 + noise(i * 4.3 + k * 300) * (RANGE_LOW[k] - PROFILES[k](x) - 2.5)])
}).join(''))
// Neve dos cumes: mais funda onde a serra é mais alta (o Atago fica branco até o meio), a borda roída pelas ravinas.
const SNOW_DEPTH = [5, 12, 8, 5, 1.6]
const RANGE_SNOW = RANGES.map((r, k) => {
  const edge = r.map(([x, y], i): Pt => [x, y + 1 + ((RANGE_FOOT[k] - y) / (RANGE_FOOT[k] - RANGE_TOP[k])) * SNOW_DEPTH[k] + (noise(i * 1.3 + k * 9) - 0.3) * 2.4])
  return `M${r.map(pt).join('L')}L${edge.reverse().map(pt).join('L')}Z`
})
const RANGE_SNOW_STREAKS = RANGE_PEAKS.map((peaks, k) => peaks.map(([x, y], i) => [-1, 0, 1].map((side) => {
  const len = (4 + noise(i * 11 + side + k * 30) * 7) * (k === 1 ? 1.5 : 1)
  return `M${num(x + side * 4)} ${num(y + 3)}q${num(side * 1.6)} ${num(len * 0.5)} ${num(side * 3 + (noise(i + side) - 0.5) * 3)} ${num(len)}`
}).join('')).join(''))
/*
 * Talhões de sugi e hinoki plantados nas encostas (o Kitayama-sugi das toras polidas, os cedros de Nishiyama): manchas
 * mais escuras, de borda reta, riscadas de pé. Cada um: plano, x inicial e final, e quanto desce da cumeada.
 */
const PLANTATIONS: [number, number, number, number][] = [
  [2, 28, 58, 9], [2, 96, 128, 8], [2, 182, 212, 10], [2, 560, 610, 8], [2, 650, 690, 7],
  [3, 262, 284, 7], [3, 300, 322, 9], [3, 364, 384, 6], [3, 630, 664, 7],
]
const PLANTATION_D = PLANTATIONS.map(([k, x0, x1, depth]) => {
  const top = (x: number) => PROFILES[k](x) + 2
  const edge = samples(10).map((u): Pt => [lerp(x0, x1, u), top(lerp(x0, x1, u))])
  const low = samples(10).map((u): Pt => [lerp(x1, x0, u), top(lerp(x1, x0, u)) + depth * (0.6 + 0.4 * Math.sin(u * Math.PI))])
  return `M${[...edge, ...low].map(pt).join('L')}Z`
})
const PLANTATION_TICKS = PLANTATIONS.map(([k, x0, x1, depth], p) => Array.from({ length: Math.round((x1 - x0) / 2) }, (_, i) =>
  Array.from({ length: Math.round(depth / 2.4) }, (_, j) => {
    const x = x0 + i * 2 + 1
    const y = PROFILES[k](x) + 3.4 + j * 2.4 + noise(p * 97 + i * 7 + j) * 0.8
    return j * 2.4 < depth * (0.6 + 0.4 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI)) - 2 ? `M${num(x)} ${num(y)}v-1.1` : ''
  }).join('')).join(''))
// Sombras de nuvem paradas nas encostas (plano, centro, raios), mais marcadas no sol forte do verão.
const CLOUD_SHADOWS: [number, number, number, number, number][] = [[2, 84, 239, 40, 5], [2, 190, 241, 28, 4], [1, 470, 224, 30, 6], [3, 312, 247, 16, 3.5]]
const CLOUD_SHADOW_SHOWN = [0.05, 0.12, 0.04, 0]
// Faixas de bruma entre as serras (centro, raios e o plano que elas cobrem): a kasumi que deita nos vales.
const KASUMI: [number, number, number, number, number][] = [
  [120, 236, 170, 5, 0], [520, 238, 200, 6, 0],
  [300, 244, 150, 6, 1], [590, 246, 130, 5, 1], [440, 238, 90, 4, 1],
  [60, 250, 120, 5, 2], [250, 252, 110, 4, 2], [480, 252, 130, 5, 2],
  [347, 250, 22, 5, 3], [160, 258, 150, 4, 3], [560, 258, 140, 4, 3],
  [330, 262, 220, 4, 4], [60, 263, 110, 3.4, 4], [610, 262, 120, 4, 4],
]
/*
 * O Atago de perto: as cristas que descem da cumeada lado a lado (a de Kiyotaki à direita, a do Mizuo à esquerda), o
 * talho escuro do vale entre cada duas e a clareira do santuário no alto, um ponto claro logo abaixo do cume.
 */
const ATAGO: Pt = [450, PROFILES[1](450)]
const ATAGO_RIDGES = [[-62, 20, -8], [-40, 26, -5], [-19, 30, -2], [5, 31, 2], [25, 28, 5], [47, 22, 8]]
  .map(([dx, dy, bend]) => `M${num(ATAGO[0] + dx)} ${num(PROFILES[1](ATAGO[0] + dx) + 1.4)}q${num(bend * 0.2)} ${num(dy * 0.4)} ${num(bend)} ${num(dy * 0.8)}`).join('')
const ATAGO_VALLEYS = [[-51, 22], [-30, 27], [-7, 30], [15, 29], [36, 24]]
  .map(([dx, dy], i) => `M${num(ATAGO[0] + dx)} ${num(PROFILES[1](ATAGO[0] + dx) + 5)}q${num((noise(i + 80) - 0.5) * 6)} ${num(dy * 0.3)} ${num((noise(i + 90) - 0.5) * 8)} ${num(dy * 0.65)}`).join('')
// Arashiyama: as cerejeiras e os bordos plantados na encosta que desce para a ponte Togetsu-kyō, em manchas.
const ARASHI_PATCHES = Array.from({ length: 26 }, (_, i) => {
  const x = 290 + noise(i * 3.7 + 600) * 96
  return blob([x, PROFILES[3](x) + 3 + noise(i * 5.1 + 601) * 12], 2.4 + noise(i * 2.3 + 602) * 4, 1.2 + noise(i * 4.7 + 603) * 1.6, i * 13 + 604, 0.4)
}).join('')
/*
 * Linha de transmissão que cruza a cumeada de Nishiyama: as torres de treliça (um traço com as três cruzetas) e os cabos
 * em catenária de uma à outra. De tão longe é o único risco reto da serra.
 */
const PYLON_XS = [22, 66, 104, 146, 190, 232, 270]
const PYLONS = PYLON_XS.map((x) => {
  const y = PROFILES[2](x) + 0.6
  return `M${num(x)} ${num(y)}v-3.4M${num(x - 1.1)} ${num(y - 3)}h2.2M${num(x - 0.9)} ${num(y - 2.3)}h1.8M${num(x - 0.7)} ${num(y - 1.6)}h1.4M${num(x - 0.6)} ${num(y)}L${num(x)} ${num(y - 1.6)}L${num(x + 0.6)} ${num(y)}`
}).join('')
const PYLON_WIRES = PYLON_XS.slice(1).map((x, i) => {
  const [a, b] = [PROFILES[2](PYLON_XS[i]) - 2.4, PROFILES[2](x) - 2.4]
  return `M${num(PYLON_XS[i])} ${num(a)}Q${num((PYLON_XS[i] + x) / 2)} ${num((a + b) / 2 + 2.2)} ${num(x)} ${num(b)}`
}).join('')

// Serras do oeste: cada plano com o degradê que clareia para a bruma do vale, as faces, as cristas e as ravinas, os
// talhões de cedro, os salpicos da estação, a neve e as faixas de bruma entre um e outro.
function FarRanges({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {RANGES.map((_, k) => (
        <g key={k}>
          <path d={RANGE_D[k]} fill={def.url(`kz-city-range${k}`)} />
          <path d={RANGE_SHADE[k]} fill={shade(RANGE_COLOR[k][s], 0.8)} opacity={0.2 + k * 0.03} />
          <path d={RANGE_LIT[k]} fill={mix(RANGE_COLOR[k][s], PALETTE.light[s], 0.5)} opacity={0.16 + on(s, 2) * 0.08} />
          <path d={RANGE_CREST[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], PALETTE.light[s], 0.6)} strokeWidth={0.9 - k * 0.1} opacity={0.4 + on(s, 2) * 0.35} />
          <path d={RANGE_FUZZ[k]} fill={RANGE_COLOR[k][s]} />
          <path d={RANGE_SPURS[k]} fill="none" stroke={mix(RANGE_COLOR[k][s], PALETTE.light[s], 0.45)} strokeWidth={0.6 + k * 0.15} strokeLinecap="round" opacity={0.3} />
          <path d={RANGE_GULLIES[k]} fill="none" stroke={shade(RANGE_COLOR[k][s], 0.8)} strokeWidth={0.6 + k * 0.15} strokeLinecap="round" opacity={0.32} />
          {k === 1 && (
            <g fill="none" strokeLinecap="round">
              <path d={ATAGO_RIDGES} stroke={mix(RANGE_COLOR[1][s], PALETTE.light[s], 0.5)} strokeWidth={0.9} opacity={0.4} />
              <path d={ATAGO_VALLEYS} stroke={shade(RANGE_COLOR[1][s], 0.78)} strokeWidth={1.3} opacity={0.3} />
              <path d={dot([ATAGO[0] + 1.5, ATAGO[1] + 2.6])} stroke={mix(PALETTE.light[s], RANGE_COLOR[1][s], 0.3)} strokeWidth={1.3} opacity={0.7} />
            </g>
          )}
          {PLANTATIONS.map(([layer], p) => layer === k && (
            <g key={p}>
              <path d={PLANTATION_D[p]} fill={shade(RANGE_COLOR[k][s], 0.9)} opacity={0.4} />
              <path d={PLANTATION_TICKS[p]} fill="none" stroke={shade(RANGE_COLOR[k][s], 0.8)} strokeWidth={0.4} opacity={0.3} />
            </g>
          ))}
          {k === 2 && (
            <g fill="none" stroke={shade(RANGE_COLOR[2][s], 0.62)} strokeLinecap="round">
              <path d={PYLONS} strokeWidth={0.4} opacity={0.8} />
              <path d={PYLON_WIRES} strokeWidth={0.2} opacity={0.6} />
            </g>
          )}
          {k === 3 && (
            <g>
              <path d={ARASHI_PATCHES} fill={mix('#FBE0E8', RANGE_COLOR[3][s], 0.35)} opacity={on(s, 0) * 0.8} />
              <path d={ARASHI_PATCHES} fill={mix('#D8502A', RANGE_COLOR[3][s], 0.4)} opacity={on(s, 2) * 0.75} />
            </g>
          )}
          {k > 1 && (
            <g fill="none" strokeLinecap="round">
              <path d={RANGE_DOTS[k - 2]} stroke={mix('#FFF0F4', RANGE_COLOR[k][s], 0.4)} strokeWidth={0.8} opacity={on(s, 0) * 0.7} />
              <path d={RANGE_DOTS[k - 2]} stroke={mix('#E0772E', RANGE_COLOR[k][s], 0.4)} strokeWidth={1.3} opacity={on(s, 2) * 0.75} />
              <path d={RANGE_DOTS[k - 2]} stroke={mix(SNOW, RANGE_COLOR[k][s], 0.25)} strokeWidth={1.2} opacity={on(s, 3) * 0.8} />
            </g>
          )}
          <path d={RANGE_SNOW[k]} fill={mix(SNOW, RANGE_COLOR[k][s], 0.1 + k * 0.08)} opacity={on(s, 3) * (0.95 - k * 0.1)} />
          <path d={RANGE_SNOW_STREAKS[k]} fill="none" stroke={mix(SNOW, RANGE_COLOR[k][s], 0.2)} strokeWidth={1} strokeLinecap="round" opacity={on(s, 3) * (0.85 - k * 0.12)} />
          {CLOUD_SHADOWS.filter(([layer]) => layer === k).map(([, cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-city-shadow')} opacity={CLOUD_SHADOW_SHOWN[s] * 2.4} />)}
          {KASUMI.filter(([, , , , layer]) => layer === k).map(([cx, cy, rx, ry]) => (
            <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-city-kasumi')} opacity={HAZE_SHOWN[s]} />
          ))}
        </g>
      ))}
      {/* O poente de outono atrás de Nishiyama: o clarão dourado que deixa as serras em contraluz. */}
      <ellipse cx="170" cy="232" rx="300" ry="54" fill={def.url('kz-city-glow')} opacity={on(s, 2)} />
    </g>
  )
}

/*
 * Geografia da bacia, em metros a partir do Hondō (e para leste, n para norte; a cidade toda tem e negativo). Quem olha
 * está 85 m acima do chão da bacia: um ponto a d metros cai DROP / d abaixo da linha dos olhos (EYE), e a escala ali é
 * (y - EYE) / 85 px por metro. Na horizontal a tela anda 7,3 px por grau de rumo, com a Torre de Quioto (rumo 251°, a
 * oeste-sudoeste) em x = 110: o oeste exato cai em x = 249, e é para lá que fogem as ruas leste-oeste do tabuleiro de
 * Heian-kyō, como num ponto de fuga. As ruas norte-sul viram arcos quase deitados, finos demais para aparecer.
 */
const EYE = 255
const DROP = 64855
const azimuth = (x: number) => ((251 + (x - 110) / 7.3) * Math.PI) / 180
const project = (e: number, n: number): Pt => [110 + ((((Math.atan2(e, n) * 180) / Math.PI + 360) % 360) - 251) * 7.3, EYE + DROP / Math.hypot(e, n)]
const unproject = (x: number, y: number): Pt => [(DROP / (y - EYE)) * Math.sin(azimuth(x)), (DROP / (y - EYE)) * Math.cos(azimuth(x))]
const scaleAt = (y: number) => (y - EYE) / 85
// y na tela, em x, de uma linha norte-sul que passa a e metros (uma avenida, uma margem do rio).
const meridianY = (e: number, x: number) => EYE + (DROP * Math.abs(Math.sin(azimuth(x)))) / Math.abs(e)
// Quanto o ar toma da cor de uma coisa cujo pé está em y: quase nada nos telhados de perto, mais da metade no horizonte.
const hazeAt = (y: number, s: Season) => (0.05 + 0.6 * clamp(1 - (y - HORIZON) / 100) ** 1.5) * HAZE_WEIGHT[s]
const tintAt = (y: number, s: Season) => (c: string, k = 1) => mix(c, AIR[s], clamp(hazeAt(y, s) * k))

/*
 * Ruas leste-oeste que abrem um vão entre os prédios (n e meia largura, em metros): Jūjō, Kujō, Shichijō, Gojō (a
 * Rota 1, a mais larga, que sobe até o pé do Kiyomizu), Shijō, Oike, Marutamachi e Imadegawa, e por último o leito dos
 * trilhos da JR, que passa pela estação. Entre elas, as vielas do
 * tabuleiro a cada 110 m, que só se veem de perto.
 */
const PARALLELS: [number, number][] = [[-2700, 10], [-1800, 10], [-800, 10], [120, 13], [980, 10], [1750, 14], [2500, 10], [3400, 9], [-1050, 16]]
const GOJO = 120
// Avenidas norte-sul (e): não aparecem como vão, mas é ao longo delas que os prédios altos se enfileiram.
const MERIDIANS = [-1750, -2400, -3050, -3900]
const nearAvenue = (e: number, n: number, margin: number) =>
  PARALLELS.some(([p, hw]) => Math.abs(n - p) < hw + margin) || MERIDIANS.some((m) => Math.abs(e - m) < 14 + margin)
const streetAt = (e: number, n: number) =>
  PARALLELS.some(([p, hw]) => Math.abs(n - p) < hw) || (Math.hypot(e, n) < 1700 && Math.abs((((n % 110) + 110) % 110) - 55) > 51.6)
// Distâncias (e) ao longo de uma rua leste-oeste, do pé de Higashiyama ao outro lado da bacia, em passo geométrico.
const STREET_ES = samples(26).map((u) => -565 * (9000 / 565) ** u)
const STREET_D = PARALLELS.map(([p, hw]) =>
  `M${STREET_ES.map((e) => pt(project(e, p - hw))).join('L')}L${[...STREET_ES].reverse().map((e) => pt(project(e, p + hw))).join('L')}Z`)
// Gojō-dōri: a faixa central tracejada e as calçadas claras de cada lado.
const GOJO_LINES = [-11.5, 0, 11.5].map((off) => `M${STREET_ES.map((e) => pt(project(e, GOJO + off))).join('L')}`)
/*
 * Trânsito parado na Gojō: carros (um ponto cada, em três cores) nas duas mãos e os ônibus verde-claros da cidade, um
 * traço curto. Mais juntos perto dos cruzamentos.
 */
const CARS = [0, 1, 2].map((c) => Array.from({ length: 16 }, (_, i) => {
  const e = -590 - noise(i * 3.3 + c * 71) ** 1.6 * 2600
  return dot(project(e, GOJO + pick([-8, -4.5, 4.5, 8], noise(i * 5.7 + c * 73))))
}).join(''))
const BUSES = [-640, -830, -1240, -1900].map((e, i) => `M${pt(project(e, GOJO + (i % 2 ? 7 : -7)))}L${pt(project(e - 11, GOJO + (i % 2 ? 7 : -7)))}`).join('')

/*
 * Rio Kamo: corre de norte (direita, fugindo para o horizonte) a sul, entre Higashiyama e o centro. As margens de capim
 * (kasenjiki) por fora, a água por dentro; de tão raso, tem bancos de cascalho no meio e uma soleira de pedra a cada
 * poucas centenas de metros, onde a água embranquece.
 */
const RIVER = { bankW: -1500, waterW: -1462, waterE: -1352, bankE: -1312 }
const RIVER_XS = samples(72).map((u) => -10 + u * (CITY_W + 20))
const along = (e: number) => RIVER_XS.map((x): Pt => [x, meridianY(e, x)])
const strip = (e0: number, e1: number) => `M${along(e0).map(pt).join('L')}L${along(e1).reverse().map(pt).join('L')}Z`
const RIVER_BANK_D = strip(RIVER.bankW, RIVER.bankE)
const RIVER_WATER_D = strip(RIVER.waterW, RIVER.waterE)
// O caminho de terra batida das duas margens, onde se corre e se passeia.
const RIVER_PATHS = [RIVER.bankW + 14, RIVER.bankE - 14].map((e) => `M${along(e).map(pt).join('L')}`).join('')
// O céu refletido no meio da correnteza, em trechos.
const RIVER_SHEEN = `M${along(-1418).map(pt).join('L')}`
const RIVER_SHADE = `M${along(RIVER.waterE - 8).map(pt).join('L')}`
const SANDBARS = Array.from({ length: 22 }, (_, i) => {
  const x = 6 + i * 31 + noise(i * 3.9 + 40) * 18
  return oval([x, meridianY(-1380 - noise(i * 2.7 + 41) * 60, x)], 3 + noise(i * 5.1 + 42) * 5, 0.5 + noise(i * 1.7 + 43) * 0.3)
})
const SANDBAR_D = SANDBARS.join('')
const SANDBAR_GRASS = SANDBARS.filter((_, i) => i % 2 === 0).join('')
const WEIRS = Array.from({ length: 24 }, (_, i) => {
  const x = 12 + i * 28 + noise(i * 6.1 + 50) * 14
  return `M${num(x - 0.5)} ${num(meridianY(RIVER.waterW, x) + 0.2)}L${num(x + 0.5)} ${num(meridianY(RIVER.waterE, x) - 0.2)}`
}).join('')
/*
 * Pontes do Kamo, de sul a norte (n): Shiokōji, Shichijō, Shōmen, Gojō, Matsubara, Donguri, Shijō, Sanjō, Oike, Nijō e
 * Marutamachi. Vistas quase de topo, cada uma é um traço curto de margem a margem, com a sombra na água e os pilares.
 */
const BRIDGES = [-1000, -800, -480, GOJO, 500, 720, 980, 1400, 1750, 2150, 2500]
const BRIDGE_ENDS = BRIDGES.map((n): [Pt, Pt] => [project(RIVER.bankW + 4, n), project(RIVER.bankE - 4, n)])
const BRIDGE_DECK = BRIDGE_ENDS.map(([a, b]) => `M${pt(a)}L${pt(b)}`).join('')
const BRIDGE_SHADOW = BRIDGE_ENDS.map(([a, b]) => `M${num(a[0] + 0.9)} ${num(a[1] + 0.5)}L${num(b[0] + 0.9)} ${num(b[1] + 0.5)}`).join('')
const BRIDGE_PIERS = BRIDGE_ENDS.map(([a, b]) => [0.3, 0.5, 0.7].map((t) => `M${num(lerp(a[0], b[0], t))} ${num(lerp(a[1], b[1], t) + 0.3)}v0.9`).join('')).join('')
// A Gojō-ōhashi e a Shichijō-ōhashi têm os giboshi de bronze nos corrimões: um ponto em cada cabeceira.
const BRIDGE_POSTS = BRIDGE_ENDS.filter((_, i) => i === 1 || i === 3).map(([a, b]) => dot(a) + dot(b)).join('')
/*
 * Nōryō-yuka: os estrados de madeira que os restaurantes de Pontochō armam sobre o canal Misosogi, na margem oeste, de
 * maio a setembro. De longe, uma fileira de tabuleiros cor de palha entre a Nijō e a Gojō, cada um com a lanterna.
 */
const YUKA_NS = Array.from({ length: 22 }, (_, i) => 160 + i * 88 + noise(i * 3.1 + 60) * 30)
const YUKA = YUKA_NS.map((n) => {
  const [x, y] = project(RIVER.bankW - 4, n)
  return box(x - 0.9, y - 0.5, 1.8, 0.7)
}).join('')
const YUKA_LANTERNS = YUKA_NS.map((n) => dot(project(RIVER.bankW - 6, n + 4))).join('')

// Onde ficam os marcos (x e o pé, em px): os prédios comuns deixam o lugar deles livre.
const TOJI = { x: 24, base: 272.5 }
const STATION = { x0: 40, x1: 92, base: 281.5 }
const TOWER = { x: 104, base: 281.5 }
const HIGASHI = { x: 152, base: 281.5 }
const NISHI = { x: 179, base: 276.5 }
const SANJUSANGENDO = { x0: 0, x1: 29, base: 299.5 }
const MUSEUM = { x: 62, base: 308 }
const KENNINJI = { x: 316, base: 306 }
const YASAKA = { x: 346, base: 345 }
const GOSHO = { x0: 338, x1: 452, base: 276 }
const OKURA = { x: 372, base: 284 }
const NTT = { x: 292, base: 279 }
const KEEP: [number, number, number, number][] = [
  [TOJI.x - 9, 270.4, TOJI.x + 9, 273.4], [STATION.x0 - 2, 277.5, STATION.x1 + 2, 282.8], [TOWER.x - 8, 277.5, TOWER.x + 8, 283],
  [HIGASHI.x - 34, 278.6, HIGASHI.x + 18, 283.2], [NISHI.x - 22, 274.6, NISHI.x + 12, 277.4],
  [SANJUSANGENDO.x0 - 4, 296.5, SANJUSANGENDO.x1 + 3, 301], [MUSEUM.x - 20, 304.5, MUSEUM.x + 20, 310],
  [KENNINJI.x - 12, 302.5, KENNINJI.x + 12, 307.5], [YASAKA.x - 7, YASAKA.base - 7, YASAKA.x + 7, YASAKA.base + 2.5], [OKURA.x - 4, 282, OKURA.x + 4, 285],
  [GOSHO.x0 + 44, 272.8, GOSHO.x0 + 86, GOSHO.base + 0.4], [NTT.x - 3, 277.5, NTT.x + 3, 280],
]
/*
 * Bosques (centro, raios e o tipo de mata): dentro deles só nasce árvore. 0: recinto de templo, de pinheiros, cânforas
 * e cedros; 1: parque e jardim, com muita cerejeira; 2: os ginkgos dos Hongan-ji, ouro no outono; 3: mata mista do
 * Gosho e dos jardins de bordo de Higashiyama.
 */
const GROVES: [number, number, number, number, number][] = [
  [TOJI.x, 272.3, 13, 1.4, 0], [64, 276.7, 11, 1.1, 1], [HIGASHI.x - 6, 281.8, 27, 1.9, 2], [171, 285.3, 8, 1.5, 1], [NISHI.x - 5, 276.5, 18, 1.3, 2],
  [14, 300.6, 19, 2.4, 0], [MUSEUM.x, 309.2, 26, 3.2, 1], [106, 312, 14, 3, 0], [26, 322, 22, 5, 3], [86, 327, 16, 4, 0],
  [KENNINJI.x, 306, 17, 4, 0], [395, 273.4, 58, 2.7, 3], [300, 273.7, 13, 1.2, 1], [372, 342, 16, 7, 3], [330, 364, 70, 8, 1],
  [232, 290, 6, 1.6, 0], [128, 300, 7, 2, 0], [268, 312, 6, 2.4, 1], [150, 322, 9, 3, 0], [58, 290, 6, 1.4, 1], [340, 288, 7, 1.4, 0], [410, 292, 8, 1.6, 1],
  [560, 300, 30, 5, 3], [620, 284, 24, 3, 0], [500, 320, 22, 6, 1],
]
// Pátios de escola (canto de cima à esquerda, largura e fundo): o saibro claro, a pista oval e o prédio comprido atrás.
const GROUNDS: [number, number, number, number][] = [[120, 292.6, 9, 1.5], [296, 295, 11, 1.7], [142, 308.6, 14, 2.6], [34, 289.4, 8, 1.3], [258, 331, 15, 4.2], [196, 300.5, 11, 2]]
const GROVE_GROUND = GROVES.map(([cx, cy, rx, ry], i) => blob([cx, cy], rx * 1.06, ry * 1.2, i * 17 + 3, 0.2)).join('')
const GROUND_D = GROUNDS.map(([x, y, w, d]) => box(x, y, w, d)).join('')
const GROUND_TRACKS = GROUNDS.map(([x, y, w, d]) => oval([x + w * 0.5, y + d * 0.52], w * 0.34, d * 0.3)).join('')
/*
 * O chão entre os prédios muda de bairro para bairro: manchas largas e quase transparentes, mais claras onde há mais
 * concreto e asfalto novo, mais escuras onde a telha velha domina.
 */
const DISTRICTS = [0, 1].map((tone) => Array.from({ length: 16 }, (_, i) => {
  const y = HORIZON + 6 + noise(i * 2.3 + tone * 90) ** 1.4 * 100
  return blob([noise(i * 4.9 + tone * 91) * CITY_W, y], (30 + noise(i * 3.7 + tone * 92) * 50) * (0.5 + scaleAt(y) * 0.5), 1.5 + scaleAt(y) * 7, i * 23 + tone * 93, 0.4)
}).join(''))

// O chão da bacia: o cinza das ruas, as manchas dos bairros, o verde debaixo dos bosques, os pátios, as avenidas com o
// trânsito e o rio com as margens, as soleiras, os bancos de cascalho e as pontes.
function Ground({ s }: { s: Season }) {
  const def = useDef()
  const far = tintAt(280, s)
  const mid = tintAt(300, s)
  return (
    <g>
      <rect x="-10" y={HORIZON - 1} width={CITY_W + 20} height="116" fill={def.url('kz-city-ground')} />
      <path d={DISTRICTS[0]} fill={mid(PALETTE.city[s])} opacity={0.28} />
      <path d={DISTRICTS[1]} fill={mid(PALETTE.shadow[s])} opacity={0.16} />
      <path d={GROVE_GROUND} fill={mid(shade(PALETTE.moss[s], 0.62))} opacity={0.85} />
      <path d={GROVE_GROUND} fill={mid(SNOW_SHADE)} opacity={on(s, 3) * 0.6} />
      <path d={GROUND_D} fill={mid(['#D2C4A2', '#CFC29C', '#D8BE8E', '#E4E6E8'][s])} />
      <path d={GROUND_TRACKS} fill="none" stroke={mid('#F4F0E4')} strokeWidth={0.3} opacity={0.7 - on(s, 3) * 0.5} />
      {STREET_D.map((d, k) => <path key={k} d={d} fill={mid(mix('#8E9096', PALETTE.city[s], 0.3))} opacity={0.9} />)}
      <path d={STREET_D[3]} fill={mid(SNOW_SHADE)} opacity={on(s, 3) * 0.35} />
      <path d={STREET_D[8]} fill={far(mix('#7A6A5C', PALETTE.stoneDark[s], 0.5))} opacity={0.8} />
      <path d={RAILS} fill="none" stroke={far('#C8C4BC')} strokeWidth={0.25} opacity={0.7} />
      <path d={SHINKANSEN} fill="none" stroke={far('#F6F6F2', 0.6)} strokeWidth={1} />
      <path d={SHINKANSEN} fill="none" stroke={far('#2E5AA8', 0.6)} strokeWidth={0.25} />
      <g fill="none">
        <path d={GOJO_LINES[1]} stroke={mid('#F2EEDC')} strokeWidth={0.35} strokeDasharray="2 2.4" opacity={0.7} />
        <path d={GOJO_LINES[0] + GOJO_LINES[2]} stroke={mid(PALETTE.plaster[s])} strokeWidth={0.5} opacity={0.5} />
        <g strokeLinecap="round" strokeWidth={1.1}>
          {CARS.map((d, c) => <path key={c} d={d} stroke={mid(['#F4F4F0', '#2E3238', '#B8322A'][c], 0.6)} />)}
        </g>
        <path d={BUSES} stroke={mid('#A8D0A0', 0.6)} strokeWidth={1.3} />
      </g>
      <path d={RIVER_BANK_D} fill={mid(mix(PALETTE.grass[s], PALETTE.stone[s], 0.3))} />
      <path d={RIVER_BANK_D} fill={mid(SNOW)} opacity={on(s, 3) * 0.7} />
      <path d={RIVER_PATHS} fill="none" stroke={mid('#D6CCB4')} strokeWidth={0.35} opacity={0.6} />
      <path d={RIVER_WATER_D} fill={def.url('kz-city-water')} />
      <path d={RIVER_SHADE} fill="none" stroke={mid(PALETTE.shadow[s])} strokeWidth={0.7} opacity={0.25} />
      <path d={SANDBAR_D} fill={mid(mix(PALETTE.stone[s], PALETTE.plaster[s], 0.5))} />
      <path d={SANDBAR_GRASS} fill={mid(PALETTE.grass[s])} opacity={0.7 - on(s, 3) * 0.7} />
      <path d={SANDBAR_GRASS} fill={mid(SNOW)} opacity={on(s, 3) * 0.8} />
      <path d={RIVER_SHEEN} fill="none" stroke={mid(PALETTE.light[s], 0.4)} strokeWidth={0.5} strokeDasharray="5 3 11 4 2 6" opacity={0.5 + on(s, 2) * 0.4} />
      {/* O sol do poente na água, no outono: o rio vira um risco de ouro. */}
      <path d={RIVER_SHEEN} fill="none" stroke="#FFD890" strokeWidth={0.9} strokeDasharray="9 2 3 5" opacity={on(s, 2) * 0.55} />
      <path d={WEIRS} fill="none" stroke={mid(PALETTE.foam[s], 0.5)} strokeWidth={0.6} opacity={0.85} />
      <path d={YUKA} fill={far('#D8B878', 0.5)} opacity={on(s, 1)} />
      <path d={YUKA_LANTERNS} fill="none" stroke="#E86A3A" strokeWidth={0.6} strokeLinecap="round" opacity={on(s, 1) * 0.9} />
      <g fill="none">
        <path d={BRIDGE_SHADOW} stroke={mid(PALETTE.shadow[s])} strokeWidth={1} opacity={0.35} />
        <path d={BRIDGE_PIERS} stroke={mid(PALETTE.stoneDark[s])} strokeWidth={0.5} />
        <path d={BRIDGE_DECK} stroke={mid(PALETTE.stone[s])} strokeWidth={1.5} />
        <path d={BRIDGE_DECK} stroke={mid(mix(PALETTE.plaster[s], SNOW, on(s, 3)))} strokeWidth={0.8} />
        <path d={BRIDGE_POSTS} stroke={mid('#4E6A5A')} strokeWidth={0.9} strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * Cores das paredes, antes do ar: 0 reboco branco e concreto pintado; 1 concreto claro; 2 concreto cinza; 3 azulejo bege
 * das "mansões"; 4 azulejo castanho dos prédios dos anos 80; 5 madeira escurecida das machiya (o bengara-gōshi).
 */
const WALL = [
  PALETTE.plaster,
  PALETTE.city,
  PALETTE.city.map((c) => shade(c, 0.82)),
  ['#D8C4A4', '#D2C29E', '#DCB684', '#CCC4B4'],
  ['#B08E74', '#A68870', '#B48058', '#A09088'],
  PALETTE.wood,
]
// Telhados: 0 kawara cinza-prata (ibushi-gawara); 1 kawara velha, quase preta; 2 chapa de zinco azulada; 3 cobre e telha castanha.
const ROOF = [
  PALETTE.cityRoof,
  PALETTE.cityRoof.map((c) => shade(c, 0.74)),
  ['#7A8CA0', '#6C86A2', '#8A8A94', '#9AA6B4'],
  ['#8A6250', '#845C46', '#92583A', '#86685C'],
]
// Copas: 0 pinheiro; 1 folhosa perene (cânfora, shii); 2 cerejeira; 3 bordo; 4 ginkgo; 5 cedro.
const TREE = [PALETTE.pine, PALETTE.broadleaf, PALETTE.sakura, PALETTE.maple, PALETTE.mapleGold, PALETTE.cedar]
const GROVE_TREES = [[0, 0, 5, 1, 1, 3], [2, 2, 2, 1, 0, 3], [4, 4, 4, 1, 0], [1, 1, 0, 0, 2, 3, 3, 5]]
const STREET_TREES = [1, 1, 2, 4, 0, 3]
// Placas e letreiros de cobertura, e os noren das portas: vermelho, azul-anil, verde, amarelo.
const SIGN = ['#C8382C', '#2E4E8E', '#3E8A5A', '#E8C23A']
const [GAP, BOX, TILE, GABLE, TALL, TREES, CHIMNEY] = [-1, 0, 1, 2, 3, 4, 5]

/*
 * Fileiras de prédios, do horizonte para cá: cada uma é um arco à mesma distância de quem olha, e o passo entre elas
 * cresce com a escala (de longe, um pixel; de perto, o bastante para o telhado de trás aparecer por cima do da frente).
 */
const ROW_YS: number[] = []
for (let y = HORIZON + 1; y < 372; y += Math.max(1.05, 3 * scaleAt(y))) ROW_YS.push(y)
/*
 * Faixas de pintura. Dentro de uma faixa os prédios são agrupados por cor, e não por distância: longe isso não se nota
 * (são duas ou três fileiras de caixinhas), mas de perto a parede de trás pintaria por cima da da frente; por isso, a
 * partir de y = 299,5, cada fileira é uma faixa. Os marcos entram entre duas faixas, na distância deles.
 */
const BAND_EDGES = [HORIZON, 265, 268, 270.5, 272.5, 274.5, 276.5, 279, 281.5, 284, 287, 290, 293, 296, 299.5, ...ROW_YS.filter((y) => y > 299.5).slice(1)]
const bandOf = (y: number) => Math.max(0, BAND_EDGES.filter((edge) => edge <= y + 0.001).length - 1)
// A faixa depois da qual se pinta um marco com o pé em y: a última com fileiras atrás dele.
const after = (y: number) => bandOf(y - 0.01)

type Lot = { x: number; y: number; w: number; h: number; kind: number; tone: number; roof: number; band: number; n: number }

/*
 * O que há num ponto da cidade (x, y na tela; k é a escala ali; n, a semente): vão de rua, de rio ou de marco; árvore,
 * dentro de um bosque; senão um prédio, sorteado pelo bairro. O centro (em volta da Karasuma, entre a Shichijō e a
 * Oike) é de caixas de concreto, com os prédios altos ao longo das avenidas (em Quioto, alto é 31 m; 45 nas avenidas
 * largas); o resto é casa de telha, e ao pé de Higashiyama quase só machiya. Medidas em metros, viradas px pela escala.
 */
const lotAt = (x: number, y: number, k: number, n: number, band: number): Lot => {
  const [e, north] = unproject(x, y)
  const r = noise(n * 3.1 + 7)
  // Do lado de cá do rio os prédios não passam da margem: o Kamo continua à vista.
  const river = e > RIVER.bankE && e < RIVER.bankE + 320 ? Math.max(1.4, y - meridianY(RIVER.bankE, x) + 0.6) : 99
  // Nem tapam os marcos: diante de cada um, a altura fica abaixo do beiral dele.
  const cap = Math.min(river, ...KEEP.filter(([x0, , x1, y1]) => x > x0 - 3 && x < x1 + 3 && y >= y1 && y < y1 + 16).map(([, , , y1]) => y - y1 + 2.4))
  const lot = (kind: number, w: number, h: number, tone = 0, roof = 0): Lot => ({ x, y, w: Math.max(kind === TREES ? 2.2 : 1.4, w * k), h: Math.min(cap, Math.max(kind === TREES ? 2.4 : 1.2, h * k)), kind, tone, roof, band, n })
  if (streetAt(e, north) || (e > RIVER.bankW - 26 && e < RIVER.bankE + 18)) return lot(GAP, 4, 0)
  if (KEEP.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1) || GROUNDS.some(([gx, gy, gw, gd]) => x > gx - 1 && x < gx + gw && y > gy - 0.4 && y < gy + gd + 0.4)) return lot(GAP, 4, 0)
  const grove = GROVES.find(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1)
  if (grove) return lot(TREES, 5 + r * 5, 6 + noise(n + 1) * 5, pick(GROVE_TREES[grove[4]], noise(n * 5.3)))
  if (r > 0.962) return lot(TREES, 5 + noise(n + 1) * 6, 6 + noise(n + 2) * 5, pick(STREET_TREES, noise(n * 5.3)))
  // Estacionamento de moedas ou terreno vago: um dente na fileira.
  if (r > 0.94) return lot(GAP, 6 + noise(n + 1) * 8, 0)
  const urban = clamp(Math.exp(-(((e + 2300) / 1000) ** 2) - ((north - 300) / 1700) ** 2) + (smooth2(e / 260, north / 260, 9) - 0.5) * 0.6)
  const avenue = nearAvenue(e, north, 40)
  if (e < -1600 && r < 0.012 + urban * 0.06 + (avenue ? 0.07 : 0)) return lot(TALL, 14 + noise(n + 1) * 14, 26 + noise(n + 2) ** 2 * 19, pick([0, 1, 1, 2, 3, 4], noise(n + 3)))
  if (r < 0.1 + urban * 0.62 + (avenue ? 0.2 : 0)) return lot(BOX, 6 + noise(n + 1) ** 2 * 15, 6.5 + noise(n + 2) ** 2 * (e > -1500 ? 4 : 6 + urban * 17), pick([0, 0, 1, 1, 2, 3, 3, 4], noise(n + 3)))
  // Kura (o depósito caiado, de empena para a rua) e as casas de empena.
  if (r < 0.22 + urban * 0.62 + (avenue ? 0.2 : 0)) return lot(GABLE, 5 + noise(n + 1) * 3.5, 7.6 + noise(n + 2) * 1.6, pick([0, 0, 0, 3, 5], noise(n + 3)), pick([0, 1, 1], noise(n + 4)))
  return lot(TILE, 5.5 + noise(n + 1) * 6.5, noise(n + 2) < 0.68 ? 8.6 : 6, pick([5, 5, 5, 0, 3, 3, 1], noise(n + 3)), pick([0, 0, 0, 1, 1, 2, 3], noise(n + 4)))
}
const CITY_LOTS = ROW_YS.flatMap((rowY, r) => {
  const k = scaleAt(rowY)
  const lots: Lot[] = []
  for (let x = -8 - noise(r * 7.7) * 6, i = 0; x < CITY_W + 6; i++) {
    const n = r * 431.3 + i * 1.37
    const lot = lotAt(x, rowY + (noise(n + 0.5) - 0.5) * Math.min(1, k), k, n, bandOf(rowY))
    if (lot.kind !== GAP) lots.push(lot)
    x += lot.w + (noise(n + 9) < 0.22 ? 1.1 * k : 0.12 * k)
  }
  return lots
})
/*
 * Árvores do Kamo: na margem de lá, a fileira cerrada (cerejeiras, salgueiros e keyaki ao longo de Pontochō e da
 * Kiyamachi); na de cá, a da Kawabata-dōri, mais rala e mais baixa para a água aparecer entre as copas.
 */
const RIVER_TREES = [[RIVER.bankW - 16, 0.92, 8], [RIVER.bankE + 8, 0.5, 5.5]].flatMap(([e, fill, size], row) =>
  Array.from({ length: 300 }, (_, i) => i).filter((i) => noise(i * 3.7 + row * 200) < fill).map((i): Lot => {
    const x = -8 + i * 2.4 + noise(i * 1.9 + row * 201) * 1.6
    const y = meridianY(e, x)
    const w = size * (0.7 + noise(i * 2.3 + row * 202) * 0.6) * scaleAt(y)
    return { x, y, w, h: w * 1.1, kind: TREES, tone: pick([2, 2, 2, 1, 4, 2, 1], noise(i * 4.1 + row * 203)), roof: 0, band: bandOf(y), n: i * 7.1 + row * 204 }
  }))
// Ginkgos das calçadas da Gojō, dos dois lados, até onde a avenida some entre os prédios.
const GOJO_TREES = [-17, 17].flatMap((off) => Array.from({ length: 46 }, (_, i): Lot => {
  const [x, y] = project(-585 - i * 26 - noise(i * 2.1 + off) * 9, GOJO + off)
  const w = (3 + noise(i * 3.3 + off) * 1.6) * scaleAt(y)
  return { x: x - w / 2, y, w, h: w * 1.5, kind: TREES, tone: 4, roof: 0, band: bandOf(y), n: i * 9.3 + off }
}))
// Prédio de cada escola, comprido e de três andares, no fundo do pátio.
const SCHOOLS = GROUNDS.map(([x, y, w], i): Lot => ({ x: x + w * 0.05, y: y + 0.2, w: w * 0.9, h: 11 * scaleAt(y), kind: BOX, tone: 1, roof: 0, band: bandOf(y), n: i * 31.7 + 400 }))
/*
 * Chaminés dos sentō (as casas de banho de bairro): tubos altos de concreto, de 18 a 23 m, que ainda furam o mar de
 * telhas aqui e ali; e, mais grossas, as das tinturarias de yūzen e das fábricas de saquê.
 */
const CHIMNEYS = Array.from({ length: 30 }, (_, i): Lot => {
  const y = 289 + noise(i * 3.1 + 500) * 62
  const k = scaleAt(y)
  return { x: 8 + noise(i * 7.3 + 501) * (CITY_W - 16), y, w: (0.9 + noise(i * 2.9 + 502) * 0.8) * k, h: (18 + noise(i * 5.7 + 503) * 5) * k, kind: CHIMNEY, tone: i % 3, roof: 0, band: bandOf(y), n: i * 13.3 + 504 }
}).filter(({ x, y }) => !KEEP.some(([x0, y0, x1, y1]) => x > x0 - 2 && x < x1 + 2 && y > y0 - 1 && y < y1 + 3))
const CHIMNEY_SMOKE = CHIMNEYS.filter((_, i) => i % 2 === 0).map(({ x, y, w, h, n }) =>
  [0, 1, 2].map((j) => blob([x + w / 2 - (j + 1) * 1.4 * scaleAt(y) * 2, y - h - 0.6 - j * 0.9 * scaleAt(y) * 1.6], (1 + j * 0.8) * scaleAt(y) * 1.5, (0.6 + j * 0.35) * scaleAt(y) * 1.4, n + j, 0.4)).join('')).join('')

// Os caminhos de uma faixa, por cor e por camada; o que a faixa não tem fica vazio e não vira elemento.
const sink = (y: number) => ({
  y,
  wall: WALL.map(() => ''), roof: ROOF.map(() => ''), tree: TREE.map(() => ''), sign: SIGN.map(() => ''),
  side: '', top: '', win: '', pane: '', eave: '', ridge: '', tiles: '', sheen: '', rake: '', timber: '', mast: '', wire: '',
  treeLight: '', treeShade: '', bloom: '', snow: '', snowLine: '', glint: '',
})
type Band = ReturnType<typeof sink>
const BANDS = BAND_EDGES.map((edge, b) => sink(((BAND_EDGES[b + 1] ?? 372) + edge) / 2))

/*
 * Machiya de beiral para a rua (hirairi), a casa comum de Quioto: de cima se vê sobretudo o pano de telha, do beiral à
 * cumeeira; debaixo dele a parede de madeira, com a janela de treliça do sobrado (mushiko-mado), o telhadinho entre os
 * dois andares (hisashi) e a porta. As fiadas de telha só se riscam de perto.
 */
const drawTile = (b: Band, { x, y, w, h, tone, roof, n }: Lot, k: number) => {
  const hr = Math.min(h * 0.42, 2.5 * k)
  const [top, eave, ov, skew] = [y - h, y - h + hr, 0.55 * k, 0.5 * k]
  b.wall[tone] += box(x, eave, w, h - hr)
  b.roof[roof] += `M${num(x - ov)} ${num(eave)}L${num(x + skew)} ${num(top)}h${num(w - 2 * skew)}L${num(x + w + ov)} ${num(eave)}Z`
  b.ridge += `M${num(x + skew - 0.3)} ${num(top)}h${num(w - 2 * skew + 0.6)}`
  b.eave += `M${num(x - ov)} ${num(eave + 0.35 * k)}h${num(w + 2 * ov)}`
  b.sheen += `M${num(x + skew + 0.4)} ${num(top + hr * 0.3)}h${num((w - 2 * skew) * (0.35 + noise(n + 2) * 0.5))}`
  b.snow += `M${num(x - ov * 0.5)} ${num(eave - 0.25 * k)}L${num(x + skew)} ${num(top - 0.2)}h${num(w - 2 * skew)}L${num(x + w + ov * 0.5)} ${num(eave - 0.25 * k)}Z`
  if (k > 0.7) {
    const count = Math.round(w / (1.15 * k))
    for (let j = 1; j < count; j++) b.tiles += `M${num(x - ov + (j / count) * (w + 2 * ov))} ${num(eave - 0.2)}L${num(x + skew + (j / count) * (w - 2 * skew))} ${num(top + 0.3)}`
  }
  if (h - hr > 5.4 * k) {
    const mid = eave + (h - hr) * 0.5
    b.roof[roof] += `M${num(x - ov * 0.8)} ${num(mid + 0.9 * k)}L${num(x)} ${num(mid)}h${num(w)}L${num(x + w + ov * 0.8)} ${num(mid + 0.9 * k)}Z`
    b.eave += `M${num(x)} ${num(mid + 1.2 * k)}h${num(w)}`
    b.pane += box(x + w * 0.16, eave + (h - hr) * 0.13, w * 0.68, (h - hr) * 0.2)
  }
  b.pane += box(x + w * (0.1 + noise(n + 4) * 0.45), y - 2 * k, Math.min(w * 0.3, 1.6 * k), 2 * k)
  if (noise(n + 12) < 0.07) b.sign[Math.floor(noise(n + 13) * 4)] += box(x + w * (0.1 + noise(n + 4) * 0.45), y - 2 * k, Math.min(w * 0.3, 1.6 * k), 0.8 * k)
  // Antena de TV (yagi) espetada na cumeeira.
  if (k > 0.75 && noise(n + 6) < 0.2) {
    const ax = x + w * (0.25 + noise(n + 7) * 0.5)
    b.mast += `M${num(ax)} ${num(top)}v${num(-2.6 * k)}M${num(ax - 0.9 * k)} ${num(top - 2.3 * k)}h${num(1.8 * k)}M${num(ax - 0.6 * k)} ${num(top - 1.7 * k)}h${num(1.2 * k)}`
  }
  // Poste de luz na calçada, com a cruzeta e o transformador, e os fios até a casa vizinha.
  if (k > 0.75 && noise(n + 8) < 0.16) {
    b.mast += `M${num(x - 0.7 * k)} ${num(y)}v${num(-8.4 * k)}M${num(x - 1.6 * k)} ${num(y - 7.8 * k)}h${num(1.8 * k)}M${num(x - 1.1 * k)} ${num(y - 6.6 * k)}v${num(0.9 * k)}`
    b.wire += [7.8, 7.1].map((at) => `M${num(x - 0.7 * k)} ${num(y - at * k)}q${num(w * 0.6)} ${num(1.1 * k)} ${num(w * 1.2 + 2 * k)} ${num(0.2 * k)}`).join('')
  }
  if (noise(n + 11) < 0.12) b.glint += dot([x + w * (0.2 + noise(n + 14) * 0.6), eave + (h - hr) * 0.24])
}

/*
 * Casa de empena para a rua (tsumairi) e kura: a parede sobe em bico até a cumeeira, com as tábuas do beiral
 * (hafu) riscando os dois lados, a viga de amarração, o pilar do meio e a janelinha debaixo do bico.
 */
const drawGable = (b: Band, { x, y, w, h, tone, n }: Lot, k: number) => {
  const hg = Math.min(h * 0.32, 2.3 * k)
  const ov = 0.5 * k
  b.wall[tone] += `M${num(x)} ${num(y)}v${num(hg - h)}L${num(x + w / 2)} ${num(y - h)}L${num(x + w)} ${num(y - h + hg)}V${num(y)}Z`
  b.rake += `M${num(x - ov)} ${num(y - h + hg + 0.5 * k)}L${num(x + w / 2)} ${num(y - h - 0.3 * k)}L${num(x + w + ov)} ${num(y - h + hg + 0.5 * k)}`
  b.snowLine += `M${num(x - ov)} ${num(y - h + hg)}L${num(x + w / 2)} ${num(y - h - 0.7 * k)}L${num(x + w + ov)} ${num(y - h + hg)}`
  b.timber += `M${num(x)} ${num(y - h + hg)}h${num(w)}M${num(x + w / 2)} ${num(y - h + 0.6 * k)}V${num(y - h + hg)}`
  b.pane += box(x + w / 2 - 0.5 * k, y - h + hg + 0.6 * k, k, 1.1 * k)
  if (tone === 0) b.timber += `M${num(x)} ${num(y - 1.4 * k)}h${num(w)}`
  if (noise(n + 11) < 0.08) b.glint += dot([x + w / 2, y - h + hg + 1.2 * k])
}

/*
 * Prédio de concreto: a fachada com as janelas em fita (um traço por andar, que o tracejado da faixa pica em janelas), a
 * face norte na sombra, a laje, e em cima dela o que toda cobertura tem: a casa de máquinas do elevador, a caixa-d'água
 * nos pés de ferro, a antena, o letreiro. Os altos ganham o recuo do último andar.
 */
const drawBox = (b: Band, { x, y, w, h, kind, tone, n }: Lot, k: number) => {
  const sw = Math.min(w * 0.26, 0.8 + 1.6 * k)
  const th = Math.max(0.5, 0.9 * k)
  const top = y - h - th
  b.wall[tone] += box(x, y - h, w, h)
  b.side += box(x + w - sw, y - h, sw, h)
  b.top += box(x - 0.1, top, w + 0.2, th)
  for (let fy = y - h + 1.5 * k; fy < y - 1.4 * k; fy += 3.2 * k) b.win += `M${num(x + 0.5 * k)} ${num(fy)}h${num(w - sw - 0.9 * k)}`
  if (kind === TALL) {
    b.wall[tone] += box(x + w * 0.18, top - 2.6 * k, w * 0.64, 2.6 * k)
    b.top += box(x + w * 0.18, top - 2.6 * k - th * 0.7, w * 0.64, th * 0.7)
    b.mast += `M${num(x + w * 0.4)} ${num(top - 2.6 * k)}v${num(-(3 + noise(n + 9) * 5) * k)}`
  } else if (noise(n + 6) < 0.3) {
    b.wall[tone === 2 ? 1 : 2] += box(x + w * (0.12 + noise(n + 7) * 0.4), top - 1.8 * k, Math.min(w * 0.34, 3.4 * k), 1.8 * k)
  } else if (noise(n + 6) < 0.48) {
    const tx = x + w * (0.15 + noise(n + 7) * 0.5)
    b.wall[1] += box(tx, top - 1.7 * k, 1.3 * k, 1.1 * k)
    b.mast += `M${num(tx + 0.2 * k)} ${num(top)}v${num(-0.6 * k)}M${num(tx + 1.1 * k)} ${num(top)}v${num(-0.6 * k)}`
  }
  if (noise(n + 8) < 0.14) b.mast += `M${num(x + w * 0.72)} ${num(top)}v${num(-(2 + noise(n + 9) * 3.5) * k)}`
  if (w > 4 * k && noise(n + 12) < 0.035) {
    b.sign[Math.floor(noise(n + 13) * 4)] += box(x + w * 0.15, top - 2.6 * k, w * 0.7, 1.9 * k)
    b.mast += `M${num(x + w * 0.25)} ${num(top)}v${num(-0.8 * k)}M${num(x + w * 0.75)} ${num(top)}v${num(-0.8 * k)}`
  }
  if (noise(n + 11) < 0.3) b.glint += dot([x + (w - sw) * (0.15 + noise(n + 14) * 0.7), y - h * (0.2 + noise(n + 15) * 0.65)])
}

/*
 * Desenha um lote na faixa dele. De longe (escala abaixo de 0,42) tudo vira caixinha: a casa de telha é a parede clara
 * com o telhado escuro em cima, o prédio é o retângulo com a face na sombra, e a neve é um fio no alto de cada um.
 */
const draw = (lot: Lot) => {
  const { x, y, w, h, kind, tone, roof, n } = lot
  const b = BANDS[lot.band]
  const k = scaleAt(y)
  if (kind === TREES) {
    // Copa em cacho: a bolota do meio e, de perto, duas menores nos ombros; pinheiro e cedro sobem em flecha.
    const spire = tone === 0 || tone === 5
    b.tree[tone] += spire ? `M${num(x)} ${num(y)}Q${num(x + w * 0.3)} ${num(y - h * 0.7)} ${num(x + w / 2)} ${num(y - h * 1.1)}Q${num(x + w * 0.7)} ${num(y - h * 0.7)} ${num(x + w)} ${num(y)}Z` : oval([x + w / 2, y - h * 0.52], w * 0.5, h * 0.5)
    if (k > 0.45 && !spire) {
      b.tree[tone] += oval([x + w * 0.2, y - h * 0.36], w * 0.3, h * 0.3) + oval([x + w * 0.82, y - h * 0.4], w * 0.28, h * 0.3)
      b.treeShade += `M${num(x + w * 0.93)} ${num(y - h * 0.72)}A${num(w * 0.5)} ${num(h * 0.5)} 0 0 1 ${num(x + w * 0.2)} ${num(y - h * 0.1)}Q${num(x + w * 0.74)} ${num(y - h * 0.2)} ${num(x + w * 0.93)} ${num(y - h * 0.72)}Z`
      b.timber += `M${num(x + w / 2)} ${num(y - h * 0.1)}v${num(h * 0.14)}`
    }
    if (k > 0.3) b.treeLight += spire ? `M${num(x + w * 0.5)} ${num(y - h * 1.05)}L${num(x + w * 0.2)} ${num(y - h * 0.3)}L${num(x + w * 0.44)} ${num(y - h * 0.5)}Z` : oval([x + w * 0.38, y - h * 0.72], w * 0.26, h * 0.22)
    if (tone === 2) b.bloom += oval([x + w * 0.44, y - h * 0.64], w * 0.36, h * 0.32) + (k > 0.45 ? oval([x + w * 0.2, y - h * 0.42], w * 0.2, h * 0.18) : '')
    if (noise(n + 5) < 0.55) b.snow += oval([x + w / 2, y - h * (spire ? 0.95 : 0.86)], w * (spire ? 0.2 : 0.36), h * 0.2)
  } else if (kind === CHIMNEY) {
    // Tubo que afina para cima, com o anel da boca e a faixa pintada.
    b.wall[tone === 0 ? 2 : 1] += `M${num(x)} ${num(y)}L${num(x + w * 0.2)} ${num(y - h)}h${num(w * 0.6)}L${num(x + w)} ${num(y)}Z`
    b.side += `M${num(x + w * 0.62)} ${num(y)}L${num(x + w * 0.58)} ${num(y - h)}h${num(w * 0.22)}L${num(x + w)} ${num(y)}Z`
    b.sign[tone === 1 ? 0 : 1] += box(x + w * 0.18, y - h * 0.93, w * 0.64, h * 0.06)
    b.top += box(x + w * 0.12, y - h - 0.3, w * 0.76, 0.5)
  } else if (k < 0.42) {
    if (kind === TILE || kind === GABLE) {
      b.wall[tone] += box(x, y - h * 0.5, w, h * 0.5)
      b.roof[roof] += box(x - 0.15, y - h, w + 0.3, h * 0.52)
    } else {
      b.wall[tone] += box(x, y - h, w, h)
      if (w > 2.2) b.side += box(x + w * 0.74, y - h, w * 0.26, h)
      if (h > 4.5) for (let fy = y - h + 0.9; fy < y - 0.6; fy += Math.max(1, 3.2 * k)) b.win += `M${num(x + 0.3)} ${num(fy)}h${num(w * 0.7)}`
      if (kind === TALL && noise(n + 8) < 0.5) b.mast += `M${num(x + w * 0.4)} ${num(y - h)}v${num(-(3 + noise(n + 9) * 5) * k)}`
    }
    b.snowLine += `M${num(x)} ${num(y - h)}h${num(w)}`
    if (noise(n + 11) < 0.12) b.glint += dot([x + w * 0.5, y - h * 0.6])
  } else if (kind === TILE) drawTile(b, lot, k)
  else if (kind === GABLE) drawGable(b, lot, k)
  else drawBox(b, lot, k)
}
for (const lot of [...CITY_LOTS, ...RIVER_TREES, ...GOJO_TREES, ...SCHOOLS, ...CHIMNEYS]) draw(lot)

/*
 * Uma faixa de prédios, puxada para a cor do ar pela distância. Por baixo as paredes, a face na sombra, a laje e as
 * janelas; por cima os telhados com a sombra do beiral, as fiadas, a cumeeira e o brilho da telha (forte no contraluz
 * do outono); depois as copas, os mastros e fios, as placas, e o que é da estação: a flor, a neve, as janelas acesas.
 */
function Row({ s, band }: { s: Season; band: Band }) {
  const tint = tintAt(band.y, s)
  const k = scaleAt(band.y)
  const shadow = tint(PALETTE.shadow[s])
  return (
    <g>
      {band.wall.map((d, t) => d && <path key={t} d={d} fill={tint(WALL[t][s])} />)}
      {band.side && <path d={band.side} fill={shadow} opacity={0.24 + on(s, 2) * 0.08} />}
      {band.top && <path d={band.top} fill={tint(mix(PALETTE.city[s], SNOW, on(s, 3) * 0.85), 0.8)} />}
      {band.win && <path d={band.win} fill="none" stroke={tint(mix(PALETTE.shadow[s], '#5A7088', 0.45))} strokeWidth={Math.max(0.45, 1.3 * k)} strokeDasharray={`${num(Math.max(0.6, 1.5 * k))} ${num(Math.max(0.5, 1.1 * k))}`} opacity={0.55} />}
      {band.timber && <path d={band.timber} fill="none" stroke={tint(PALETTE.woodDark[s])} strokeWidth={0.35 * k} opacity={0.8} />}
      {band.pane && <path d={band.pane} fill={tint(PALETTE.woodDark[s])} opacity={0.85} />}
      {band.roof.map((d, t) => d && <path key={t} d={d} fill={tint(ROOF[t][s])} />)}
      {band.eave && <path d={band.eave} fill="none" stroke={shadow} strokeWidth={0.7 * k} opacity={0.5} />}
      {band.tiles && <path d={band.tiles} fill="none" stroke={shadow} strokeWidth={0.25 * k} opacity={0.3 - on(s, 3) * 0.3} />}
      {band.ridge && <path d={band.ridge} fill="none" stroke={tint(shade(PALETTE.cityRoof[s], 0.62))} strokeWidth={0.8 * k} strokeLinecap="round" />}
      {band.rake && <path d={band.rake} fill="none" stroke={tint(ROOF[1][s])} strokeWidth={1.1 * k} strokeLinejoin="round" />}
      {band.sheen && <path d={band.sheen} fill="none" stroke={tint(PALETTE.light[s], 0.6)} strokeWidth={0.5 * k} strokeLinecap="round" opacity={[0.22, 0.34, 0.6, 0][s]} />}
      {band.tree.map((d, t) => d && <path key={t} d={d} fill={tint(TREE[t][s])} />)}
      {band.treeShade && <path d={band.treeShade} fill={shadow} opacity={0.24} />}
      {band.treeLight && <path d={band.treeLight} fill={tint(PALETTE.light[s], 0.6)} opacity={0.22} />}
      {band.bloom && <path d={band.bloom} fill={tint(PALETTE.sakuraLight[0], 0.7)} opacity={on(s, 0) * 0.9} />}
      {band.mast && <path d={band.mast} fill="none" stroke={tint(PALETTE.stoneDark[s])} strokeWidth={Math.max(0.25, 0.3 * k)} />}
      {band.wire && <path d={band.wire} fill="none" stroke={shadow} strokeWidth={0.18} opacity={0.6} />}
      {band.sign.map((d, t) => d && <path key={t} d={d} fill={tint(mix(SIGN[t], PALETTE.city[s], 0.25), 1.3)} />)}
      {band.snow && <path d={band.snow} fill={tint(mix(SNOW, SNOW_SHADE, 0.12 + 0.2 * noise(band.y)), 0.7)} opacity={on(s, 3) * 0.9} />}
      {band.snowLine && <path d={band.snowLine} fill="none" stroke={tint(SNOW, 0.7)} strokeWidth={Math.max(0.5, 0.9 * k)} strokeLinejoin="round" opacity={on(s, 3) * 0.9} />}
      {band.glint && <path d={band.glint} fill="none" stroke="#FFB24A" strokeWidth={Math.max(0.7, 1.2 * k)} strokeLinecap="round" opacity={on(s, 2) * 0.95} />}
    </g>
  )
}

/*
 * Salões de templo vistos de longe, cada um [x do eixo, pé, largura, altura, saia]: o telhado irimoya de telha, com os
 * dois panos caindo em curva e as empenas no alto; o corpo de madeira e reboco na sombra do beiral, com os pilares; e,
 * nos grandes (com saia), o mokoshi, o telhado de baixo que dobra a silhueta. Os caminhos de todos saem juntos.
 */
const halls = (specs: [number, number, number, number, boolean?][]) => {
  const parts = specs.map(([x, base, w, h, skirt]) => {
    const [top, eave, low] = [base - h, base - h * (skirt ? 0.5 : 0.36), base - h * 0.14]
    const rise = eave - top
    const upper = `M${num(x - w / 2)} ${num(eave)}Q${num(x - w * 0.38)} ${num(eave - rise * 0.25)} ${num(x - w * 0.3)} ${num(top + rise * 0.3)}L${num(x - w * 0.27)} ${num(top)}H${num(x + w * 0.27)}L${num(x + w * 0.3)} ${num(top + rise * 0.3)}Q${num(x + w * 0.38)} ${num(eave - rise * 0.25)} ${num(x + w / 2)} ${num(eave)}Z`
    const lower = `M${num(x - w * 0.58)} ${num(low)}Q${num(x - w * 0.49)} ${num(low - h * 0.06)} ${num(x - w * 0.43)} ${num(low - h * 0.17)}H${num(x + w * 0.43)}Q${num(x + w * 0.49)} ${num(low - h * 0.06)} ${num(x + w * 0.58)} ${num(low)}Z`
    return {
      body: box(x - w * 0.4, eave - 0.2, w * 0.8, base - eave + 0.2) + (skirt ? box(x - w * 0.47, low - 0.1, w * 0.94, base - low + 0.1) : ''),
      roof: upper + (skirt ? lower : ''),
      // Empenas do irimoya: o triângulo de reboco e treliça de cada lado, debaixo da ponta da cumeeira.
      gables: [-1, 1].map((side) => `M${num(x + side * w * 0.27)} ${num(top + 0.2)}L${num(x + side * w * 0.3)} ${num(top + rise * 0.3)}L${num(x + side * w * 0.2)} ${num(top + rise * 0.3)}Z`).join(''),
      ridge: `M${num(x - w * 0.28)} ${num(top)}h${num(w * 0.56)}`,
      tiles: samples(Math.max(4, Math.round(w / 1.5))).map((u) => `M${num(x - w * 0.26 + u * w * 0.52)} ${num(top + 0.3)}L${num(x - w * 0.47 + u * w * 0.94)} ${num(eave - 0.2)}`).join(''),
      shadow: box(x - w * 0.4, eave - 0.1, w * 0.8, (skirt ? low - h * 0.17 - eave : base - eave) * 0.5) + (skirt ? box(x - w * 0.47, low, w * 0.94, (base - low) * 0.45) : ''),
      cols: samples(Math.max(3, Math.round(w / 2.6))).map((u) => `M${num(x - w * (skirt ? 0.47 : 0.4) + u * w * (skirt ? 0.94 : 0.8))} ${num(skirt ? low : eave)}V${num(base)}`).join(''),
      sheen: `M${num(x - w * 0.24)} ${num(top + rise * 0.28)}h${num(w * 0.32)}`,
    }
  })
  const join = (key: keyof (typeof parts)[number]) => parts.map((p) => p[key]).join('')
  return { body: join('body'), roof: join('roof'), gables: join('gables'), ridge: join('ridge'), tiles: join('tiles'), shadow: join('shadow'), cols: join('cols'), sheen: join('sheen') }
}
type HallPaths = ReturnType<typeof halls>

// Salões de um templo no ar da distância deles (y): corpo, sombra do beiral, pilares, telhado, fiadas, empenas,
// cumeeira, o brilho da telha e a neve. roof troca a telha por casca de hinoki ou cobre.
function Halls({ s, paths, y, roof = ROOF[1] }: { s: Season; paths: HallPaths; y: number; roof?: string[] }) {
  const tint = tintAt(y, s)
  return (
    <g>
      <path d={paths.body} fill={tint(mix(PALETTE.plaster[s], PALETTE.wood[s], 0.5))} />
      <path d={paths.shadow} fill={tint(PALETTE.shadow[s])} opacity={0.55} />
      <path d={paths.cols} fill="none" stroke={tint(PALETTE.woodDark[s])} strokeWidth={0.35} opacity={0.8} />
      <path d={paths.roof} fill={tint(roof[s])} />
      <path d={paths.tiles} fill="none" stroke={tint(PALETTE.shadow[s])} strokeWidth={0.2} opacity={0.3} />
      <path d={paths.gables} fill={tint(PALETTE.plaster[s])} opacity={0.75} />
      <path d={paths.roof} fill={tint(SNOW, 0.6)} opacity={on(s, 3) * 0.9} />
      <path d={paths.ridge} fill="none" stroke={tint(shade(roof[s], 0.6))} strokeWidth={0.8} strokeLinecap="round" />
      <path d={paths.sheen} fill="none" stroke={tint(PALETTE.light[s], 0.6)} strokeWidth={0.5} strokeLinecap="round" opacity={[0.3, 0.4, 0.7, 0][s]} />
    </g>
  )
}

/*
 * Pagode de cinco andares (gojū-no-tō) de eixo em x e pé em base, com a unidade u em px: cada andar com 8,2 u, o corpo
 * afinando e os beirais encolhendo para cima. Por andar: o corpo de três vãos (a porta no meio, os painéis de reboco
 * com a janela de ripas dos lados), a faixa dos kumimono na sombra do beiral, o telhado de pontas arrebitadas e, do
 * segundo andar para cima, o kōran. No alto, o sōrin: a base (roban), os nove anéis (kurin), a chama (suien) e a joia.
 */
const pagoda = (x: number, base: number, u: number) => {
  const levels = Array.from({ length: 5 }, (_, i) => ({ i, y: base - i * 8.2 * u, bw: (9.2 - i * 0.75) * u, rw: (11.6 - i * 0.85) * u }))
  const apex = base - 42.6 * u
  // Contorno do telhado: da ponta esquerda sobe em curva até o corpo do andar de cima (ou até o bico, no último), desce
  // do outro lado, e volta por baixo do beiral.
  const roofOf = ({ i, y, bw, rw }: (typeof levels)[number], lift = 0) => {
    const eave = y - 5.2 * u - lift
    const [nb, up] = i === 4 ? [0.6 * u, 4.6 * u] : [bw / 2 - 0.1 * u, 2.9 * u]
    return `M${num(x - rw)} ${num(eave - 0.9 * u)}Q${num(x - rw * 0.7)} ${num(eave + 0.1 * u)} ${num(x - nb)} ${num(eave - up)}H${num(x + nb)}Q${num(x + rw * 0.7)} ${num(eave + 0.1 * u)} ${num(x + rw)} ${num(eave - 0.9 * u)}` +
      `Q${num(x + rw * 0.82)} ${num(eave + 0.5 * u)} ${num(x + rw * 0.6)} ${num(eave + 0.7 * u)}H${num(x - rw * 0.6)}Q${num(x - rw * 0.82)} ${num(eave + 0.5 * u)} ${num(x - rw)} ${num(eave - 0.9 * u)}Z`
  }
  return {
    apex,
    base: box(x - 6.2 * u, base - 0.6 * u, 12.4 * u, 1 * u),
    body: levels.map(({ y, bw }) => box(x - bw / 2, y - 5.6 * u, bw, 5.6 * u)).join(''),
    door: levels.map(({ y, bw }) => box(x - bw * 0.14, y - 3.5 * u, bw * 0.28, 2.7 * u)).join(''),
    panel: levels.map(({ y, bw }) => [-0.42, 0.22].map((k) => box(x + bw * k, y - 3.4 * u, bw * 0.2, 1.7 * u)).join('')).join(''),
    slats: levels.map(({ y, bw }) => [-0.42, 0.22].map((k) => [0.25, 0.5, 0.75].map((t) => `M${num(x + bw * (k + 0.2 * t))} ${num(y - 3.4 * u)}v${num(1.7 * u)}`).join('')).join('')).join(''),
    posts: levels.map(({ y, bw }) => [-0.5, -0.17, 0.17, 0.5].map((k) => `M${num(x + bw * k)} ${num(y - 4.5 * u)}V${num(y - 0.8 * u)}`).join('')).join(''),
    under: levels.map(({ y, bw }) => box(x - bw / 2 - 0.5 * u, y - 4.6 * u, bw + u, 1.1 * u)).join(''),
    brackets: levels.map(({ y, bw }) => `M${num(x - bw / 2 - 0.3 * u)} ${num(y - 4 * u)}h${num(bw + 0.6 * u)}`).join(''),
    rail: levels.slice(1).map(({ y, bw }) => `M${num(x - bw / 2 - 1.1 * u)} ${num(y - 1.2 * u)}h${num(bw + 2.2 * u)}M${num(x - bw / 2 - 1.1 * u)} ${num(y - 0.6 * u)}h${num(bw + 2.2 * u)}`).join(''),
    roofs: levels.map((l) => roofOf(l)).join(''),
    // Sombra do lado norte de cada telhado e o fio de luz na borda do beiral.
    shade: levels.map(({ i, y, rw }) => `M${num(x + rw * 0.25)} ${num(y - (i === 4 ? 8.4 : 7.6) * u)}L${num(x + rw)} ${num(y - 6.1 * u)}L${num(x + rw * 0.6)} ${num(y - 4.5 * u)}H${num(x + rw * 0.25)}Z`).join(''),
    edge: levels.map(({ y, rw }) => `M${num(x - rw * 0.6)} ${num(y - 4.5 * u)}h${num(rw * 1.2)}`).join(''),
    snow: levels.map((l) => roofOf(l, 0.5 * u)).join(''),
    roban: box(x - 0.9 * u, apex - 0.9 * u, 1.8 * u, 1.1 * u),
    sorin: `M${num(x)} ${num(apex)}v${num(-10.4 * u)}`,
    rings: Array.from({ length: 9 }, (_, j) => `M${num(x - (1.3 - j * 0.08) * u)} ${num(apex - 2 * u - j * 0.72 * u)}h${num((2.6 - j * 0.16) * u)}`).join(''),
    suien: `M${num(x)} ${num(apex - 8.4 * u)}q${num(1.2 * u)} ${num(-0.8 * u)} 0 ${num(-2.2 * u)}q${num(-1.2 * u)} ${num(1.4 * u)} 0 ${num(2.2 * u)}Z`,
  }
}
type PagodaPaths = ReturnType<typeof pagoda>

// Pagode no ar da distância dele, de madeira escura sem pintura (a do Yasaka nunca foi pintada; a do Tō-ji escureceu).
function Pagoda({ s, p, y, u }: { s: Season; p: PagodaPaths; y: number; u: number }) {
  const tint = tintAt(y, s)
  const dark = tint(PALETTE.woodDark[s])
  return (
    <g>
      <path d={p.base} fill={tint(PALETTE.stone[s])} />
      <path d={p.body} fill={tint(mix(PALETTE.wood[s], PALETTE.woodDark[s], 0.45))} />
      <path d={p.panel} fill={tint(mix(PALETTE.plaster[s], PALETTE.wood[s], 0.3))} />
      <path d={p.slats} fill="none" stroke={dark} strokeWidth={0.25 * u} />
      <path d={p.door} fill={dark} />
      <path d={p.posts} fill="none" stroke={dark} strokeWidth={0.4 * u} />
      <path d={p.under} fill={tint(PALETTE.shadow[s])} opacity={0.75} />
      <path d={p.brackets} fill="none" stroke={tint(PALETTE.woodLight[s])} strokeWidth={0.5 * u} strokeDasharray={`${num(0.6 * u)} ${num(0.5 * u)}`} opacity={0.6} />
      <path d={p.rail} fill="none" stroke={tint(PALETTE.wood[s])} strokeWidth={0.3 * u} />
      <path d={p.roofs} fill={tint(ROOF[1][s])} />
      <path d={p.shade} fill={tint(PALETTE.shadow[s])} opacity={0.3} />
      <path d={p.snow} fill={tint(SNOW, 0.5)} opacity={on(s, 3) * 0.92} />
      <path d={p.edge} fill="none" stroke={tint(mix(ROOF[0][s], PALETTE.light[s], 0.4))} strokeWidth={0.35 * u} opacity={0.8} />
      <path d={p.roban} fill={tint('#4A5A52')} />
      <g fill="none" stroke={tint('#3E4A46')} strokeLinecap="round">
        <path d={p.sorin} strokeWidth={0.45 * u} />
        <path d={p.rings} strokeWidth={0.4 * u} />
      </g>
      <path d={p.suien} fill={tint('#5A6A5E')} />
      {/* O contraluz do poente pega só as pontas dos beirais do lado sul. */}
      <path d={p.edge} fill="none" stroke="#FFC878" strokeWidth={0.5 * u} strokeDasharray={`${num(3 * u)} 99`} opacity={on(s, 2) * 0.8} />
    </g>
  )
}

/*
 * Tō-ji, lá longe à esquerda: o pagode de cinco andares mais alto do Japão (55 m), que por séculos foi o que se via
 * primeiro ao chegar a Quioto, com o Kondō e o Kōdō ao lado, afundados no bosque.
 */
const TOJI_PAGODA = pagoda(TOJI.x, TOJI.base, 0.27)
const TOJI_HALLS = halls([[TOJI.x - 11, TOJI.base + 0.1, 9, 4.6, true], [TOJI.x - 19, TOJI.base, 7, 3.6]])
function Toji({ s }: { s: Season }) {
  return (
    <g>
      <Halls s={s} paths={TOJI_HALLS} y={TOJI.base} />
      <Pagoda s={s} p={TOJI_PAGODA} y={TOJI.base} u={0.27} />
    </g>
  )
}

/*
 * Higashi Hongan-ji: o Goei-dō, um dos maiores prédios de madeira do mundo (76 m de frente, 38 de altura), com o
 * Amida-dō à esquerda ligado pelo corredor, o portão Goei-dō-mon de dois andares na frente e o muro caiado sobre o fosso.
 * Nishi Hongan-ji fica atrás e à direita, menor pela distância: Goei-dō, Amida-dō e o ginkgo velho do pátio.
 */
const HIGASHI_HALLS = halls([[HIGASHI.x - 22, HIGASHI.base, 19, 11, true], [HIGASHI.x, HIGASHI.base, 30, 14, true], [HIGASHI.x + 7, HIGASHI.base + 1.9, 9, 7.2, true]])
const HIGASHI_CORRIDOR = box(HIGASHI.x - 14, HIGASHI.base - 3.2, 4, 3.2)
const HIGASHI_WALL = `M${HIGASHI.x - 34} ${HIGASHI.base + 1.7}H${HIGASHI.x + 2}M${HIGASHI.x + 12} ${HIGASHI.base + 1.7}H${HIGASHI.x + 18}`
const NISHI_HALLS = halls([[NISHI.x - 14, NISHI.base, 14, 8, true], [NISHI.x + 2, NISHI.base, 19, 9.5, true]])
const NISHI_GINKGO = blob([NISHI.x - 6, NISHI.base - 1.3], 3.4, 1.7, 77, 0.3)
function Higashi({ s }: { s: Season }) {
  const tint = tintAt(HIGASHI.base, s)
  return (
    <g>
      <path d={HIGASHI_CORRIDOR} fill={tint(PALETTE.wood[s])} />
      <path d={box(HIGASHI.x - 14.4, HIGASHI.base - 3.8, 4.8, 0.8)} fill={tint(mix(ROOF[1][s], SNOW, on(s, 3) * 0.8))} />
      <Halls s={s} paths={HIGASHI_HALLS} y={HIGASHI.base} />
      <path d={HIGASHI_WALL} fill="none" stroke={tint(PALETTE.plaster[s])} strokeWidth={0.7} />
      <path d={HIGASHI_WALL} fill="none" stroke={tint(ROOF[1][s])} strokeWidth={0.3} transform="translate(0 -0.45)" />
    </g>
  )
}
function Nishi({ s }: { s: Season }) {
  const tint = tintAt(NISHI.base, s)
  return (
    <g>
      <Halls s={s} paths={NISHI_HALLS} y={NISHI.base} />
      <path d={NISHI_GINKGO} fill={tint(PALETTE.mapleGold[s])} />
      <path d={NISHI_GINKGO} fill={tint(SNOW)} opacity={on(s, 3) * 0.4} />
    </g>
  )
}

/*
 * Estação de Quioto (1997): o bloco comprido de vidro e aço de 470 m, com o lado da Isetan mais alto, o hotel na outra
 * ponta e o vão do átrio no meio, coberto pela treliça em arco. Atrás passam os trilhos; o Shinkansen parado é o traço
 * branco de faixa azul que sai para oeste.
 */
const STATION_TOP = STATION.base - 11
const STATION_D = box(STATION.x0, STATION_TOP, STATION.x1 - STATION.x0, 11) + box(STATION.x0, STATION_TOP - 1.8, 13, 2) + box(STATION.x1 - 14, STATION_TOP - 1, 14, 1.2)
const STATION_ATRIUM = `M${STATION.x0 + 16} ${STATION.base - 4}V${STATION_TOP + 0.4}Q${STATION.x0 + 26} ${STATION_TOP - 2.4} ${STATION.x0 + 36} ${STATION_TOP + 0.4}V${STATION.base - 4}Z`
const STATION_ARCH = [0, 1.2, 2.4].map((d) => `M${STATION.x0 + 16} ${num(STATION_TOP + 0.4 + d)}Q${STATION.x0 + 26} ${num(STATION_TOP - 2.4 + d)} ${STATION.x0 + 36} ${num(STATION_TOP + 0.4 + d)}`).join('')
const STATION_FLOORS = Array.from({ length: 7 }, (_, i) => `M${STATION.x0 + 0.4} ${num(STATION_TOP + 1 + i * 1.45)}H${STATION.x0 + 15.6}M${STATION.x0 + 36.4} ${num(STATION_TOP + 1 + i * 1.45)}H${STATION.x1 - 0.4}`).join('')
const STATION_RIBS = Array.from({ length: 26 }, (_, i) => `M${STATION.x0 + 2 * i + 1} ${num(STATION_TOP + (i < 7 ? -1.6 : 0.2))}V${STATION.base}`).join('')
const STATION_UNITS = [3, 8, 41, 45, 49].map((dx, i) => box(STATION.x0 + dx, STATION_TOP - (dx < 13 ? 2.7 : dx > 38 ? 1.8 : 0.8), 2.2 + (i % 2), 0.9)).join('')
const RAILS = [-1058, -1042].map((n) => `M${STREET_ES.map((e) => pt(project(e, n))).join('L')}`).join('')
const SHINKANSEN = `M${pt(project(-3240, -1058))}L${pt(project(-3640, -1058))}`
function Station({ s }: { s: Season }) {
  const tint = tintAt(STATION.base, s)
  return (
    <g>
      <path d={STATION_D} fill={tint(mix('#7E8894', PALETTE.city[s], 0.3))} />
      <path d={STATION_ATRIUM} fill={tint(mix('#A8C0D4', PALETTE.skyLow[s], 0.4))} />
      <g fill="none">
        <path d={STATION_ARCH} stroke={tint('#E8ECF0')} strokeWidth={0.3} opacity={0.8} />
        <path d={STATION_FLOORS} stroke={tint(mix('#B8CCDC', PALETTE.skyLow[s], 0.3))} strokeWidth={0.55} strokeDasharray="1.3 0.5" opacity={0.75} />
        <path d={STATION_RIBS} stroke={tint(PALETTE.shadow[s])} strokeWidth={0.2} opacity={0.35} />
      </g>
      <path d={STATION_UNITS} fill={tint(PALETTE.city[s])} />
      <path d={box(STATION.x1 - 4, STATION_TOP - 1, 4, 12)} fill={tint(PALETTE.shadow[s])} opacity={0.3} />
      <path d={box(STATION.x0, STATION_TOP - 2.2, STATION.x1 - STATION.x0, 0.5)} fill={tint(SNOW, 0.6)} opacity={on(s, 3) * 0.9} />
      <path d={STATION_FLOORS} fill="none" stroke="#FFB24A" strokeWidth={0.5} strokeDasharray="0.6 6.3 0.6 3.1" opacity={on(s, 2) * 0.9} />
    </g>
  )
}

/*
 * Torre de Quioto (1964, 131 m): em cima do prédio de nove andares, o fuste branco em casca (sem treliça nenhuma, feito
 * um farol ou uma vela japonesa) que abre embaixo numa saia e em cima no mirante, com o anel laranja-avermelhado; depois
 * o segundo mirante, menor, e a agulha. É a coisa mais alta da cidade e a única que fura a linha das serras.
 */
const TOWER_BUILDING = box(TOWER.x - 7, TOWER.base - 9, 14, 9)
const TOWER_FLOORS = Array.from({ length: 6 }, (_, i) => `M${TOWER.x - 6.6} ${num(TOWER.base - 8.2 + i * 1.4)}h10.4`).join('')
const TOWER_SHAFT = `M${TOWER.x - 3.8} ${TOWER.base - 9}Q${TOWER.x - 1.8} ${TOWER.base - 11} ${TOWER.x - 1.5} ${TOWER.base - 15.5}L${TOWER.x - 1} ${TOWER.base - 30.5}h2L${TOWER.x + 1.5} ${TOWER.base - 15.5}Q${TOWER.x + 1.8} ${TOWER.base - 11} ${TOWER.x + 3.8} ${TOWER.base - 9}Z`
const TOWER_SHAFT_SHADE = `M${TOWER.x + 0.3} ${TOWER.base - 30.5}h0.7L${TOWER.x + 1.5} ${TOWER.base - 15.5}Q${TOWER.x + 1.8} ${TOWER.base - 11} ${TOWER.x + 3.8} ${TOWER.base - 9}h-2.6Q${TOWER.x + 0.5} ${TOWER.base - 12} ${TOWER.x + 0.5} ${TOWER.base - 15.5}Z`
const TOWER_BANDS = [13, 17, 21, 25, 28].map((h) => `M${num(TOWER.x - 1.5 + (h - 13) * 0.03)} ${TOWER.base - h}h${num(3 - (h - 13) * 0.06)}`).join('')
const TOWER_FLARE = `M${TOWER.x - 1} ${TOWER.base - 30.5}L${TOWER.x - 4.3} ${TOWER.base - 33.2}h8.6L${TOWER.x + 1} ${TOWER.base - 30.5}Z`
const TOWER_RING = box(TOWER.x - 4.7, TOWER.base - 34.8, 9.4, 1.7)
const TOWER_WINDOWS = box(TOWER.x - 4.3, TOWER.base - 35.9, 8.6, 1.1)
const TOWER_DOME = `M${TOWER.x - 4.4} ${TOWER.base - 35.9}Q${TOWER.x - 3.2} ${TOWER.base - 37.9} ${TOWER.x - 1.7} ${TOWER.base - 38.3}h3.4Q${TOWER.x + 3.2} ${TOWER.base - 37.9} ${TOWER.x + 4.4} ${TOWER.base - 35.9}Z`
const TOWER_UPPER = box(TOWER.x - 1.7, TOWER.base - 40, 3.4, 1.8)
const TOWER_UPPER_RING = box(TOWER.x - 2.1, TOWER.base - 40.5, 4.2, 0.6)
const TOWER_SPIRE = `M${TOWER.x} ${TOWER.base - 40.5}v-6.6`
function Tower({ s }: { s: Season }) {
  const tint = tintAt(TOWER.base, s)
  const white = tint(mix('#F6F4EE', PALETTE.light[s], 0.3), 0.7)
  const red = tint('#E8552C', 0.55)
  return (
    <g>
      <path d={TOWER_BUILDING} fill={tint(PALETTE.plaster[s])} />
      <path d={box(TOWER.x + 4, TOWER.base - 9, 3, 9)} fill={tint(PALETTE.shadow[s])} opacity={0.25} />
      <path d={TOWER_FLOORS} fill="none" stroke={tint(mix(PALETTE.shadow[s], '#5A7088', 0.45))} strokeWidth={0.6} strokeDasharray="1 0.5" opacity={0.6} />
      <path d={TOWER_SHAFT + TOWER_FLARE + TOWER_DOME + TOWER_UPPER} fill={white} />
      <path d={TOWER_SHAFT_SHADE} fill={tint(PALETTE.shadow[s])} opacity={0.22 + on(s, 2) * 0.12} />
      <path d={TOWER_BANDS} fill="none" stroke={tint(PALETTE.shadow[s])} strokeWidth={0.2} opacity={0.35} />
      <path d={TOWER_RING + TOWER_UPPER_RING} fill={red} />
      <path d={TOWER_WINDOWS} fill={tint('#3A4658', 0.7)} />
      <path d={box(TOWER.x + 1.6, TOWER.base - 35.9, 3.1, 2.8)} fill={tint(PALETTE.shadow[s])} opacity={0.2} />
      <path d={TOWER_SPIRE} fill="none" stroke={white} strokeWidth={0.6} />
      <path d={TOWER_SPIRE} fill="none" stroke={red} strokeWidth={0.6} strokeDasharray="1.1 1.1" />
      <path d={dot([TOWER.x, TOWER.base - 47.2])} fill="none" stroke="#FF5A3A" strokeWidth={0.9} strokeLinecap="round" opacity={0.9} />
      <path d={box(TOWER.x - 4.4, TOWER.base - 38.6, 8.8, 0.5) + box(TOWER.x - 7, TOWER.base - 9.5, 14, 0.6)} fill={tint(SNOW, 0.5)} opacity={on(s, 3)} />
      {/* As janelas do mirante viradas para o poente acendem no outono. */}
      <path d={`M${TOWER.x - 4} ${TOWER.base - 35.4}h3.4`} fill="none" stroke="#FFC060" strokeWidth={0.6} opacity={on(s, 2) * 0.9} />
    </g>
  )
}

/*
 * Sanjūsangen-dō, bem à esquerda: o salão de madeira mais comprido do Japão, 120 m e trinta e três vãos entre pilares
 * (são eles que dão o nome), de telhado baixo e contínuo, com o alpendre no meio da frente e o muro vermelhão do sul.
 */
const SANJU = { x: SANJUSANGENDO.x0, w: SANJUSANGENDO.x1 - SANJUSANGENDO.x0, base: SANJUSANGENDO.base }
const SANJU_BODY = box(SANJU.x, SANJU.base - 3.2, SANJU.w, 3.2)
const SANJU_ROOF = `M${SANJU.x - 2.4} ${SANJU.base - 3}Q${SANJU.x - 0.8} ${SANJU.base - 4.4} ${SANJU.x + 1} ${SANJU.base - 6.4}H${SANJU.x + SANJU.w - 1}Q${SANJU.x + SANJU.w + 0.8} ${SANJU.base - 4.4} ${SANJU.x + SANJU.w + 2.4} ${SANJU.base - 3}Z` +
  `M${SANJU.x + SANJU.w / 2 - 4} ${SANJU.base - 1.6}L${SANJU.x + SANJU.w / 2 - 2.6} ${SANJU.base - 3.2}h5.2L${SANJU.x + SANJU.w / 2 + 4} ${SANJU.base - 1.6}Z`
const SANJU_BAYS = Array.from({ length: 34 }, (_, i) => `M${num(SANJU.x + (i / 33) * SANJU.w)} ${SANJU.base - 3}V${SANJU.base}`).join('')
const SANJU_TILES = samples(24).map((u) => `M${num(SANJU.x + 1 + u * (SANJU.w - 2))} ${SANJU.base - 6.2}L${num(SANJU.x - 2 + u * (SANJU.w + 4))} ${SANJU.base - 3.2}`).join('')
function Sanjusangendo({ s }: { s: Season }) {
  const tint = tintAt(SANJU.base, s)
  return (
    <g>
      <path d={SANJU_BODY} fill={tint(PALETTE.plaster[s])} />
      <path d={box(SANJU.x, SANJU.base - 3.2, SANJU.w, 1.2)} fill={tint(PALETTE.shadow[s])} opacity={0.55} />
      <path d={SANJU_BAYS} fill="none" stroke={tint(PALETTE.woodDark[s])} strokeWidth={0.3} />
      <path d={SANJU_ROOF} fill={tint(ROOF[1][s])} />
      <path d={SANJU_TILES} fill="none" stroke={tint(PALETTE.shadow[s])} strokeWidth={0.2} opacity={0.3} />
      <path d={SANJU_ROOF} fill={tint(SNOW, 0.6)} opacity={on(s, 3) * 0.9} />
      <path d={`M${SANJU.x + 0.8} ${SANJU.base - 6.4}h${SANJU.w - 1.6}`} fill="none" stroke={tint(shade(ROOF[1][s], 0.6))} strokeWidth={0.8} strokeLinecap="round" />
      <path d={`M${SANJU.x + 3} ${SANJU.base - 5.4}h${SANJU.w * 0.5}`} fill="none" stroke={tint(PALETTE.light[s], 0.6)} strokeWidth={0.5} opacity={[0.3, 0.4, 0.7, 0][s]} />
      <path d={`M${SANJU.x - 4} ${SANJU.base + 1.2}h13`} fill="none" stroke={tint(PALETTE.vermilion[s])} strokeWidth={0.9} />
      <path d={`M${SANJU.x - 4} ${SANJU.base + 0.6}h13`} fill="none" stroke={tint(ROOF[1][s])} strokeWidth={0.4} />
    </g>
  )
}

/*
 * Museu Nacional de Quioto: o Meiji Kotokan (1895), de tijolo vermelho e cantaria branca à francesa, com a mansarda de
 * ardósia, o pavilhão central de cúpula e frontão e os dois pavilhões das pontas; ao lado, a ala nova, baixa e de vidro,
 * e na frente o gramado com o espelho-d'água.
 */
const MUSEUM_BODY = box(MUSEUM.x - 16, MUSEUM.base - 4.4, 32, 4.4)
const MUSEUM_MANSARD = `M${MUSEUM.x - 16.4} ${MUSEUM.base - 4.3}l1-1.7h30.8l1 1.7Z` +
  [-13.5, 0, 13.5].map((dx) => `M${MUSEUM.x + dx - (dx ? 2.6 : 4)} ${MUSEUM.base - 4.4}Q${MUSEUM.x + dx - (dx ? 2 : 3)} ${MUSEUM.base - (dx ? 7.2 : 8.6)} ${MUSEUM.x + dx} ${MUSEUM.base - (dx ? 7.6 : 9.2)}Q${MUSEUM.x + dx + (dx ? 2 : 3)} ${MUSEUM.base - (dx ? 7.2 : 8.6)} ${MUSEUM.x + dx + (dx ? 2.6 : 4)} ${MUSEUM.base - 4.4}Z`).join('')
const MUSEUM_TRIM = `M${MUSEUM.x - 16} ${MUSEUM.base - 4.3}h32M${MUSEUM.x - 16} ${MUSEUM.base - 0.5}h32` + Array.from({ length: 17 }, (_, i) => `M${MUSEUM.x - 16 + i * 2} ${MUSEUM.base - 4.2}v3.8`).join('')
const MUSEUM_PEDIMENT = `M${MUSEUM.x - 3.2} ${MUSEUM.base - 4.4}L${MUSEUM.x} ${MUSEUM.base - 6.4}L${MUSEUM.x + 3.2} ${MUSEUM.base - 4.4}Z`
const MUSEUM_WINDOWS = `M${MUSEUM.x - 15} ${MUSEUM.base - 2.6}h30`
const MUSEUM_WING = box(MUSEUM.x - 34, MUSEUM.base - 2.8, 15, 3)
function Museum({ s }: { s: Season }) {
  const tint = tintAt(MUSEUM.base, s)
  return (
    <g>
      <ellipse cx={MUSEUM.x} cy={MUSEUM.base + 1.4} rx="15" ry="1.5" fill={tint(mix(PALETTE.grass[s], SNOW, on(s, 3) * 0.8))} />
      <ellipse cx={MUSEUM.x} cy={MUSEUM.base + 1.5} rx="3.4" ry="0.5" fill={tint(PALETTE.water[s])} />
      <path d={MUSEUM_WING} fill={tint(PALETTE.city[s])} />
      <path d={`M${MUSEUM.x - 33.6} ${MUSEUM.base - 1.4}h14.2`} fill="none" stroke={tint('#5A7088')} strokeWidth={1.3} opacity={0.6} />
      <path d={MUSEUM_BODY} fill={tint(['#A8553E', '#A2503A', '#AE5434', '#9A5A4A'][s])} />
      <path d={MUSEUM_WINDOWS} fill="none" stroke={tint(PALETTE.shadow[s])} strokeWidth={1.3} strokeDasharray="0.9 1.1" opacity={0.6} />
      <path d={MUSEUM_TRIM} fill="none" stroke={tint(PALETTE.plaster[s])} strokeWidth={0.3} opacity={0.85} />
      <path d={MUSEUM_MANSARD} fill={tint(mix('#5E6A76', PALETTE.cityRoof[s], 0.4))} />
      <path d={MUSEUM_PEDIMENT} fill={tint(PALETTE.plaster[s])} />
      <path d={MUSEUM_MANSARD} fill={tint(SNOW, 0.6)} opacity={on(s, 3) * 0.85} />
    </g>
  )
}

/*
 * Kennin-ji, o templo zen mais antigo de Quioto, no meio de Gion: o Hattō de dois telhados, o Sanmon à esquerda e o
 * Hōjō de telhado de cobre à direita, entre os pinheiros.
 */
const KENNINJI_HALLS = halls([[KENNINJI.x - 13, KENNINJI.base + 0.6, 9, 6.5, true], [KENNINJI.x, KENNINJI.base, 17, 11, true]])
const KENNINJI_HOJO = halls([[KENNINJI.x + 13, KENNINJI.base + 0.4, 12, 6]])
function Kenninji({ s }: { s: Season }) {
  return (
    <g>
      <Halls s={s} paths={KENNINJI_HALLS} y={KENNINJI.base} />
      <Halls s={s} paths={KENNINJI_HOJO} y={KENNINJI.base} roof={['#6E9484', '#62907E', '#7C8C74', '#8A9C98']} />
    </g>
  )
}

/*
 * Kyōto Gosho, o palácio imperial: de longe é a mancha de mata do Gyoen, e dela só saem o telhado de casca de hinoki do
 * Shishinden, o muro ocre de cinco riscas brancas (tsuijibei) com o portão Kenrei-mon, e a faixa clara do cascalho.
 */
const GOSHO_HALLS = halls([[GOSHO.x0 + 62, GOSHO.base - 1, 12, 4.8], [GOSHO.x0 + 78, GOSHO.base - 1.2, 7, 3.4], [GOSHO.x0 + 50, GOSHO.base - 0.1, 5, 2.6]])
const GOSHO_WALL = `M${GOSHO.x0 + 34} ${GOSHO.base - 0.2}h56`
function Gosho({ s }: { s: Season }) {
  const tint = tintAt(GOSHO.base, s)
  return (
    <g>
      <path d={box(GOSHO.x0, GOSHO.base, GOSHO.x1 - GOSHO.x0, 0.8)} fill={tint(mix('#E4DCC8', SNOW, on(s, 3)))} />
      <path d={GOSHO_WALL} fill="none" stroke={tint('#D8C49A')} strokeWidth={0.8} />
      <path d={GOSHO_WALL} fill="none" stroke={tint(ROOF[1][s])} strokeWidth={0.3} transform="translate(0 -0.5)" />
      <Halls s={s} paths={GOSHO_HALLS} y={GOSHO.base} roof={PALETTE.roof} />
    </g>
  )
}

/*
 * Os poucos prédios que passam do gabarito: o Hotel Okura (60 m, o mais alto do centro, de coroa castanha) e a torre de
 * micro-ondas da NTT, a treliça vermelha e branca com os pratos das antenas em cima do prédio da companhia.
 */
const OKURA_D = box(OKURA.x - 3.4, OKURA.base - 19, 6.8, 19)
const OKURA_FLOORS = Array.from({ length: 15 }, (_, i) => `M${OKURA.x - 3} ${num(OKURA.base - 17 + i * 1.15)}h4.4`).join('')
const NTT_LEGS = `M${NTT.x - 1.6} ${NTT.base - 4}L${NTT.x - 0.4} ${NTT.base - 17}M${NTT.x + 1.6} ${NTT.base - 4}L${NTT.x + 0.4} ${NTT.base - 17}M${NTT.x} ${NTT.base - 17}v-3.4`
const NTT_BRACES = Array.from({ length: 6 }, (_, i) => {
  const [y0, y1, w0, w1] = [NTT.base - 4 - i * 2.2, NTT.base - 6.2 - i * 2.2, 1.6 - i * 0.2, 1.4 - i * 0.2]
  return `M${num(NTT.x - w0)} ${num(y0)}L${num(NTT.x + w1)} ${num(y1)}M${num(NTT.x + w0)} ${num(y0)}L${num(NTT.x - w1)} ${num(y1)}M${num(NTT.x - w1)} ${num(y1)}h${num(2 * w1)}`
}).join('')
const NTT_DISHES = [[-1.4, 10.6], [1.3, 12.8], [-1, 15]].map(([dx, h]) => oval([NTT.x + dx, NTT.base - h], 0.7, 0.7)).join('')
function Highrise({ s }: { s: Season }) {
  const tint = tintAt(OKURA.base, s)
  return (
    <g>
      <path d={OKURA_D} fill={tint(WALL[3][s])} />
      <path d={box(OKURA.x + 1.6, OKURA.base - 19, 1.8, 19)} fill={tint(PALETTE.shadow[s])} opacity={0.28} />
      <path d={OKURA_FLOORS} fill="none" stroke={tint(mix(PALETTE.shadow[s], '#5A7088', 0.45))} strokeWidth={0.5} strokeDasharray="0.7 0.4" opacity={0.6} />
      <path d={box(OKURA.x - 3.8, OKURA.base - 20.6, 7.6, 1.8)} fill={tint(mix(WALL[4][s], SNOW, on(s, 3) * 0.7))} />
      <path d={OKURA_FLOORS} fill="none" stroke="#FFB24A" strokeWidth={0.45} strokeDasharray="0.5 2.6 0.5 1.5" opacity={on(s, 2) * 0.9} />
    </g>
  )
}
function Antenna({ s }: { s: Season }) {
  const tint = tintAt(NTT.base, s)
  return (
    <g>
      <path d={box(NTT.x - 3, NTT.base - 4, 6, 4)} fill={tint(WALL[2][s])} />
      <path d={box(NTT.x - 3, NTT.base - 4.5, 6, 0.6)} fill={tint(mix(PALETTE.city[s], SNOW, on(s, 3) * 0.8))} />
      <g fill="none">
        <path d={NTT_LEGS + NTT_BRACES} stroke={tint('#F2F0EA', 0.7)} strokeWidth={0.35} />
        <path d={NTT_LEGS} stroke={tint('#D8442C', 0.6)} strokeWidth={0.4} strokeDasharray="2.2 2.2" />
      </g>
      <path d={NTT_DISHES} fill={tint('#F2F0EA', 0.7)} />
    </g>
  )
}

/*
 * Miudezas do horizonte: a chaminé listrada de vermelho e branco do centro de incineração do sul, a rotunda em leque do
 * depósito de locomotivas de Umekōji e a torre de canto (sumi-yagura) caiada do castelo de Nijō sobre o fosso.
 */
const STACK = `M5 268.6L5.5 254.5h1.2L7.2 268.6Z`
const ROUNDHOUSE = `M56 277.4Q64 275.2 72 277.4L71 278.2Q64 276.4 57 278.2Z`
const NIJO_TURRET = box(304.6, 272.3, 2.4, 1.5)
const NIJO_ROOFS = `M304 272.4l1.2-1h2l1.2 1ZM304.2 273.2h3.2`
const NIJO_MOAT = `M290 274.5h22`
function Minor({ s }: { s: Season }) {
  const tint = tintAt(272, s)
  return (
    <g>
      <path d={box(1, 266.4, 9, 2.4)} fill={tint(WALL[1][s])} />
      <path d={STACK} fill={tint('#F2F0EA')} />
      <path d="M6.1 254.5V268.6" fill="none" stroke={tint('#D8442C', 0.7)} strokeWidth={1.3} strokeDasharray="1.6 1.9" />
      <path d={blob([3, 252.4], 3.4, 1.1, 5, 0.4) + blob([-1.5, 250.6], 4, 1.3, 9, 0.4)} fill={tint(PALETTE.plaster[s])} opacity={0.4} />
      <path d={ROUNDHOUSE} fill={tint(ROOF[2][s])} />
      <path d="M57 278.3Q64 276.5 71 278.3" fill="none" stroke={tint(PALETTE.shadow[s])} strokeWidth={0.5} strokeDasharray="0.7 0.5" opacity={0.6} />
      <path d={NIJO_MOAT} fill="none" stroke={tint(PALETTE.water[s])} strokeWidth={0.5} />
      <path d={NIJO_TURRET} fill={tint(PALETTE.plaster[s])} />
      <path d={NIJO_ROOFS} fill={tint(ROOF[1][s])} stroke={tint(ROOF[1][s])} strokeWidth={0.3} />
    </g>
  )
}

/*
 * Pagode de Yasaka (Hōkan-ji, 46 m), o marco de Higashiyama: os cinco andares de madeira escura, sem pintura, saindo do
 * mar de telhas no fim da ladeira. Em volta, as casas de chá da Yasaka-dōri, que já são da malha da cidade.
 */
const YASAKA_PAGODA = pagoda(YASAKA.x, YASAKA.base, 1)
const Yasaka = ({ s }: { s: Season }) => <Pagoda s={s} p={YASAKA_PAGODA} y={YASAKA.base} u={1} />

// Cada marco entra depois da faixa que tem as fileiras de trás dele; as da frente pintam por cima do pé.
const MARKS: [number, (props: { s: Season }) => ReactElement][] = [
  [after(272), Minor], [after(TOJI.base), Toji], [after(NISHI.base), Nishi], [after(GOSHO.base), Gosho], [after(NTT.base), Antenna],
  [after(STATION.base), Station], [after(TOWER.base), Tower], [after(HIGASHI.base), Higashi], [after(OKURA.base), Highrise],
  [after(SANJU.base), Sanjusangendo], [after(KENNINJI.base), Kenninji], [after(MUSEUM.base), Museum], [after(YASAKA.base), Yasaka],
]

// Bancos de bruma parados sobre o rio e nos baixios da cidade (centro, raios): a névoa da manhã de primavera e de inverno.
const MIST_BANKS: [number, number, number, number][] = [[80, 297, 90, 3], [250, 300.5, 80, 2.6], [372, 297, 60, 2.6], [170, 284, 120, 2.4], [420, 280, 110, 2.2], [600, 290, 100, 3]]
const MIST_SHOWN = [0.5, 0.12, 0.3, 0.5]
// Sombras de nuvem sobre os telhados e, na primavera e no outono, as manchas de sol entre elas.
const CITY_SHADOWS: [number, number, number, number][] = [[120, 318, 90, 9], [330, 300, 80, 5], [560, 326, 100, 10]]
const SUN_PATCHES: [number, number, number, number][] = [[240, 326, 80, 8], [60, 300, 70, 4], [420, 310, 70, 6]]

// O ar por cima de tudo: a faixa de bruma do horizonte, os bancos sobre o rio, as sombras de nuvem, a fumaça das chaminés
// e, no outono, o ouro do poente deitado sobre a cidade inteira.
function Air({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      {CITY_SHADOWS.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-city-shadow')} opacity={CLOUD_SHADOW_SHOWN[s] * 2.2} />)}
      {SUN_PATCHES.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-city-sun')} opacity={[0.5, 0.3, 0.7, 0.2][s]} />)}
      <path d={CHIMNEY_SMOKE} fill={PALETTE.plaster[s]} opacity={[0.3, 0.2, 0.3, 0.5][s]} />
      <rect x="-10" y={HORIZON - 8} width={CITY_W + 20} height="56" fill={def.url('kz-city-haze')} />
      {MIST_BANKS.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kz-city-kasumi')} opacity={MIST_SHOWN[s]} />)}
      <rect x="-10" y={HORIZON - 30} width={CITY_W + 20} height="140" fill={def.url('kz-city-gold')} opacity={on(s, 2)} />
      <rect x="-10" y={HORIZON} width={CITY_W + 20} height="110" fill={SNOW} opacity={on(s, 3) * 0.08} />
    </g>
  )
}

// A bacia de Quioto e as montanhas do oeste, de trás para a frente.
export function City({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        {RANGES.map((_, k) => (
          <linearGradient key={k} id={def.id(`kz-city-range${k}`)} gradientUnits="userSpaceOnUse" x1="0" y1={num(RANGE_TOP[k])} x2="0" y2={num(RANGE_LOW[k])}>
            <stop offset="0" stopColor={RANGE_COLOR[k][s]} />
            <stop offset=".4" stopColor={RANGE_COLOR[k][s]} />
            <stop offset="1" stopColor={mix(RANGE_COLOR[k][s], PALETTE.haze[s], 0.7)} />
          </linearGradient>
        ))}
        <radialGradient id={def.id('kz-city-kasumi')}>
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0.9} />
          <stop offset=".6" stopColor={PALETTE.haze[s]} stopOpacity={0.45} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-city-glow')}>
          <stop offset="0" stopColor="#FFE2A0" stopOpacity={0.6} />
          <stop offset=".5" stopColor="#FFC878" stopOpacity={0.25} />
          <stop offset="1" stopColor="#FFC878" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-city-shadow')}>
          <stop offset="0" stopColor={PALETTE.shadow[s]} stopOpacity={0.6} />
          <stop offset="1" stopColor={PALETTE.shadow[s]} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kz-city-sun')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.3} />
          <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity={0} />
        </radialGradient>
        {/* Chão da cidade: tomado pelo ar no horizonte, e de perto o cinza sombreado das ruas entre as casas. */}
        <linearGradient id={def.id('kz-city-ground')} gradientUnits="userSpaceOnUse" x1="0" y1={HORIZON} x2="0" y2="372">
          <stop offset="0" stopColor={mix(PALETTE.city[s], AIR[s], 0.7)} />
          <stop offset=".3" stopColor={mix(mix(PALETTE.cityRoof[s], PALETTE.shadow[s], 0.25), AIR[s], 0.4)} />
          <stop offset="1" stopColor={mix(mix(PALETTE.cityRoof[s], PALETTE.shadow[s], 0.5), SNOW_SHADE, on(s, 3) * 0.45)} />
        </linearGradient>
        <linearGradient id={def.id('kz-city-water')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={CITY_W} y2="0">
          <stop offset="0" stopColor={mix(PALETTE.water[s], AIR[s], 0.35)} />
          <stop offset=".4" stopColor={mix(PALETTE.water[s], PALETTE.skyLow[s], 0.3)} />
          <stop offset="1" stopColor={mix(PALETTE.water[s], AIR[s], 0.6)} />
        </linearGradient>
        <linearGradient id={def.id('kz-city-haze')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity={0} />
          <stop offset=".22" stopColor={PALETTE.haze[s]} stopOpacity={HAZE_SHOWN[s] * 0.6} />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('kz-city-gold')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD08A" stopOpacity={0} />
          <stop offset=".25" stopColor="#FFC878" stopOpacity={0.3} />
          <stop offset="1" stopColor="#FFB060" stopOpacity={0.04} />
        </linearGradient>
      </defs>
      <FarRanges s={s} />
      <Ground s={s} />
      {BANDS.map((band, b) => (
        <g key={b}>
          <Row s={s} band={band} />
          {MARKS.filter(([at]) => at === b).map(([, Mark], i) => <Mark key={i} s={s} />)}
        </g>
      ))}
      <Air s={s} />
    </g>
  )
}
