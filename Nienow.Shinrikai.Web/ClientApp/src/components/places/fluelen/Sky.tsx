import type { CSSProperties, ReactNode } from 'react'
import { noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { H, PEAK, W, type Season } from './layout'

/**
 * Céu do Urnersee. O sol vem da esquerda, fora do quadro (as faces do Gitschen voltadas para a vila estão acesas): o canto
 * dele clareia, o azul fica mais fundo no alto à direita e clareia para o horizonte, e as nuvens recebem a luz pela esquerda
 * e por cima. A terra cobre o céu abaixo das cristas (y ~ 190 a 240 à esquerda, o cume do Gitschen em y 70), então o que
 * importa fica no alto. Poucas massas grandes por estação, e só a da vez é montada:
 * - primavera: céu lavado, o véu alto de gelo, mechas e dois cúmulos macios de bom tempo;
 * - verão: azul fundo, a torre de cúmulo que cresce atrás das cristas do Urirotstock, à direita, outra mais nova no vale do
 *   Reuss e um cúmulo solto;
 * - outono: ainda azul, o banco grande de cúmulos sobre o vale, à esquerda, uns poucos miúdos rente às cristas e os
 *   fiapos de cirro no alto;
 * - inverno: teto fechado cinza-azulado, de espessura desigual, com o clarão pálido do sol escondido e as faixas de nuvem
 *   de neve com as cortinas caindo sobre as serras.
 * Aves só acima das cristas, miúdas como a distância pede: os milhafres-pretos de março a agosto, os andorinhões no verão,
 * as gralhas-de-bico-amarelo junto ao cume, a águia-real e os pombos-torcazes migrando no outono, o par de corvos no
 * inverno. Fora do inverno, os parapentes que decolam da Eggberge.
 *
 * Toda nuvem é feita de elipses com degradê radial que apaga para fora: a borda sai macia sem filtro de desfoque, e o
 * volume vem de três demãos (a base sombreada, o corpo, a luz em cima à esquerda).
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties

// Horizonte para onde o céu clareia (um pouco acima da linha d'água).
const HZ = 340
const TOP = ['#4C84C8', '#2762B6', '#356CBA', '#46566E']
const MID = ['#82B0E0', '#5798D6', '#699CD6', '#64748C']
const LOW = ['#B8D6EE', '#9CC8EC', '#A4C8E8', '#8998AC']
const HORIZON = ['#DAE8F2', '#C6DEF0', '#CEE0EE', '#AAB6C4']
// Azul polarizado no alto à direita, longe do sol; o teto de inverno não tem.
const DEEP = ['#3C72BC', '#184EA2', '#2456A6', '#46566E']
const DEEP_A = [0.4, 0.7, 0.6, 0]
// Onde o sol está em cada estação (fora do quadro, menos no inverno, atrás do teto), a cor e o alcance da claridade.
const SUN: Pt[] = [[-80, -110], [-60, -160], [-150, 60], [190, 62]]
const GLOW = ['#FFFCF2', '#FFFFF8', '#FFF6E2', '#E6EAF0']
const GLOW_R = [640, 560, 600, 320]
const GLOW_A = [0.5, 0.4, 0.5, 0.4]
// Nuvens: a luz, o corpo e a base sombreada azul-acinzentada.
const LIT = ['#FFFFFF', '#FFFFFF', '#FFFDF6', '#CFD6DF']
const MIDTONE = ['#DCE6F4', '#D6E2F4', '#DAE2EE', '#9EA9B8']
const BASE = ['#8298BC', '#6E88B4', '#7488AC', '#56627A']

/* ------------------------------------------------------------- Nuvens ------------------------------------------------------------- */

// Bolota (centro, raio) e elipse esfumada ou caixa (x, y, rx, ry; na nuvem: x, base, largura, altura).
type Puff = [number, number, number]
type Box = [number, number, number, number]

// Elipses esfumadas a partir das bolotas: deslocadas (dx, dy) e esticadas (kx, ky), tudo em raios.
const soft = (ps: Puff[], dx: number, dy: number, kx: number, ky: number): Box[] => ps.map(([x, y, r]) => [x + dx * r, y + dy * r, r * kx, r * ky])
// Bolotas ao longo de uma faixa (x0, x1, y, altura), uma a cada step px, para as nuvens compridas e macias.
const along = ([x0, x1, y, h]: Box, step: number, seed: number): Puff[] => {
  const n = Math.max(1, Math.round((x1 - x0) / step))
  return Array.from({ length: n }, (_, k): Puff => {
    const u = (k + 0.5) / n
    return [x0 + (x1 - x0) * u + (noise(seed + k) - 0.5) * step * 0.6, y + (noise(seed + k * 3) - 0.5) * h * 0.4, h * (0.35 + Math.sin(u * Math.PI) ** 0.6 * 0.4) * (0.8 + noise(seed + k * 7) * 0.4)]
  })
}
/*
 * Cúmulo de base chata: bolotas grandes sentadas na base, mais altas no meio, e em cada uma as menores no arco de cima,
 * que recortam o contorno em couve-flor. Um banco é a soma de vários, pintados juntos para lerem como uma massa só.
 */
const sprout = ([x, y, r]: Puff, seed: number, n: number) => Array.from({ length: n }, (_, k): Puff => {
  const [dx, dy] = polar(r * (0.55 + noise(seed + k) * 0.35), -165 + (k * 150) / (n - 1) + (noise(seed + k + 50) - 0.5) * 26)
  return [x + dx, y + dy, r * (0.3 + noise(seed + k + 90) * 0.32)]
})
const cumulus = ([x, base, w, h]: Box, seed: number): Puff[] => {
  const n = Math.max(3, Math.round((w / h) * 1.7))
  return Array.from({ length: n }, (_, i) => {
    const u = ((i + 0.5) / n) * 2 - 1
    const r = h * (0.2 + (1 - u * u) ** 0.7 * 0.24) * (0.6 + noise(seed + i * 3) * 0.7)
    const c: Puff = [x + (u * w) / 2 + (noise(seed + i * 5) - 0.5) * r * 0.5, base - r * 0.85, r]
    const lumps = sprout(c, seed + i * 131, 5)
    // Só as bolotas grandes ganham a segunda leva de brotos: nas miúdas não se veria.
    return [c, ...lumps, ...(r > 28 ? lumps.flatMap((l, k) => sprout(l, seed + i * 131 + k * 17 + 7, 3)) : [])]
  }).flat()
}
const bank = (boxes: Box[], seed: number) => boxes.flatMap((b, i) => cumulus(b, seed + i * 41))

function SkyDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('fl-sky-dome')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={HZ}>
        <stop offset="0" stopColor={TOP[s]} />
        <stop offset=".42" stopColor={MID[s]} />
        <stop offset=".8" stopColor={LOW[s]} />
        <stop offset="1" stopColor={HORIZON[s]} />
      </linearGradient>
      <radialGradient id={def.id('fl-sky-deep')} gradientUnits="userSpaceOnUse" cx="1250" cy="-80" r="820">
        <stop offset="0" stopColor={DEEP[s]} stopOpacity={DEEP_A[s]} />
        <stop offset="1" stopColor={DEEP[s]} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={def.id('fl-sky-glow')} gradientUnits="userSpaceOnUse" cx={SUN[s][0]} cy={SUN[s][1]} r={GLOW_R[s]}>
        <stop offset="0" stopColor={GLOW[s]} stopOpacity={GLOW_A[s]} />
        <stop offset=".4" stopColor={GLOW[s]} stopOpacity={GLOW_A[s] * 0.4} />
        <stop offset="1" stopColor={GLOW[s]} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={def.id('fl-sky-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="200" x2="0" y2="380">
        <stop offset="0" stopColor={HORIZON[s]} stopOpacity="0" />
        <stop offset="1" stopColor={HORIZON[s]} stopOpacity=".6" />
      </linearGradient>
      <linearGradient id={def.id('fl-sky-streak')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E8ECF2" stopOpacity=".3" />
        <stop offset="1" stopColor="#E8ECF2" stopOpacity="0" />
      </linearGradient>
      {([['lit', LIT[s]], ['mid', MIDTONE[s]], ['base', BASE[s]], ['dark', '#3E4A5E']] as const).map(([name, color]) => (
        <radialGradient key={name} id={def.id(`fl-sky-soft-${name}`)}>
          <stop offset="0" stopColor={color} />
          <stop offset=".5" stopColor={color} stopOpacity=".85" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  )
}

// Elipses de borda esfumada: o degradê radial vale para a caixa de cada uma; giradas rot°.
function Soft({ items, fill, opacity, rot }: { items: Box[]; fill: string; opacity?: number; rot?: number }) {
  const def = useDef()
  return (
    <g fill={def.url(`fl-sky-soft-${fill}`)} opacity={opacity}>
      {items.map(([x, y, rx, ry], k) => (
        <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} transform={rot ? `rotate(${rot} ${num(x)} ${num(y)})` : undefined} />
      ))}
    </g>
  )
}

// Nuvem em demãos: a sombra que sobra embaixo de cada bolota, o corpo, a barriga sombreada (só nas bolotas grandes: nas
// miúdas virava pipoca) e a luz em cima à esquerda.
function Cloud({ ps, opacity }: { ps: Puff[]; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <Soft items={soft(ps, 0.1, 0.42, 1.24, 1)} fill="base" />
      <Soft items={soft(ps, 0, 0, 1.22, 1.1)} fill="mid" />
      <Soft items={soft(ps.filter(([, , r]) => r > 18), 0.16, 0.5, 0.95, 0.5)} fill="base" opacity={0.42} />
      <Soft items={soft(ps, -0.14, -0.2, 0.94, 0.82)} fill="lit" />
    </g>
  )
}

function Drift({ dx, dur, lag = 0, children }: { dx: number; dur: number; lag?: number; children: ReactNode }) {
  return <g className="fl-sky-drift" style={vars({ '--drift': `${dx}px`, '--dur': `${dur}s`, animationDelay: `${-lag}s` })}>{children}</g>
}

/* ----------------------------------------------------------- Primavera ----------------------------------------------------------- */

// Véu de cirrostrato: fibras de gelo esfumadas, deitadas e um pouco tortas pelo vento do alto, mais densas do lado do sol.
const VEIL_FIBERS = Array.from({ length: 36 }, (_, k): Box => {
  const y = 4 + noise(k + 1300) * 130
  const near = 1 - y / HZ
  return [-40 + noise(k + 1301) ** 1.4 * 1300, y, (60 + noise(k + 1302) * 200) * near, (3 + noise(k + 1303) * 6) * near]
})
// Estratos altos e ralos em mechas ("algodão desfiado"), com as caudas que o vento do alto penteia para leste.
const WISPS: Box[] = [[560, 860, 30, 14], [300, 520, 22, 10], [900, 1140, 96, 9]]
const WISP_PUFFS = WISPS.flatMap((b, i) => along(b, 9 + b[3] * 0.4, i * 31 + 1500))
const WISP_TAILS = WISPS.flatMap(([, x1, y, h], i) => Array.from({ length: 6 }, (_, k): Box => {
  const len = h * (1.6 + noise(i * 17 + k + 1550) * 2.4)
  return [x1 + len * (0.1 + k * 0.42), y - k * h * 0.07 + (noise(i * 19 + k + 1560) - 0.5) * h * 0.5, len, h * (0.2 - k * 0.026)]
}))
// Cúmulos (x, base, largura, altura): um maior à direita do Gitschen, outro sobre o vale, e um miúdo ao longe.
const SPRING_NEAR = bank([[1090, 150, 290, 92], [1010, 162, 150, 50]], 1411)
const SPRING_FAR = bank([[170, 170, 300, 84], [520, 176, 110, 28]], 1470)

function Spring() {
  return (
    <g>
      <Soft items={[[240, 50, 620, 90], [900, 30, 520, 60]]} fill="lit" opacity={0.22} />
      <Soft items={VEIL_FIBERS} fill="lit" opacity={0.16} rot={4} />
      <Drift dx={36} dur={58}>
        <Soft items={WISP_TAILS} fill="lit" opacity={0.36} rot={-3} />
        <Soft items={soft(WISP_PUFFS, 0, 0, 2.6, 1.1)} fill="lit" opacity={0.32} />
      </Drift>
      <Cloud ps={SPRING_FAR} opacity={0.92} />
      <Drift dx={30} dur={66}>
        <Cloud ps={SPRING_NEAR} />
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Verão ------------------------------------------------------------- */

/*
 * Cúmulo congesto das tardes de verão, que sobe por trás das cristas do Urirotstock, à direita: andares de cúmulo cada vez
 * mais estreitos, com a base escondida atrás das cristas; outra torre, mais nova e mais longe, no vale do Reuss, à
 * esquerda; e um cúmulo de bom tempo solto no azul.
 */
const TOWER = bank([[1100, 250, 420, 150], [1104, 176, 300, 120], [1112, 104, 200, 90], [1118, 50, 120, 56]], 2400)
const VALLEY_TOWER = bank([[260, 236, 320, 96], [250, 176, 200, 74], [244, 128, 120, 46]], 2500)
const SUMMER_FAIR = bank([[560, 84, 190, 54], [560, 196, 90, 22]], 2711)

function Summer() {
  return (
    <g>
      <Cloud ps={VALLEY_TOWER} opacity={0.94} />
      <Cloud ps={TOWER} />
      <Drift dx={34} dur={64}>
        <Cloud ps={SUMMER_FAIR} />
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Outono ------------------------------------------------------------- */

// Cirros (cabeça, comprimento, queda da cauda): fiapos esfumados que nascem juntos na cabeça, a oeste, e se alongam e
// caem para leste, cada vez mais ralos.
const CIRRUS = ([[[470, 30], 330, 12], [[880, 56], 280, 10], [[1030, 16], 230, 8]] as [Pt, number, number][]).flatMap(([[x, y], len, sag], i) => Array.from({ length: 9 }, (_, k): Box => {
  const u = noise(i * 41 + k + 3300)
  return [x + len * u, y + sag * u * u + (noise(i * 43 + k + 3310) - 0.5) * 14, len * (0.14 + u * 0.22), 2 + noise(i * 47 + k + 3320) * 3.4]
}))
// O banco grande de cúmulos sobre o vale do Reuss, à esquerda, com a base atrás das serras, e os miúdos rente às cristas.
const AUTUMN_BANK = bank([[60, 150, 330, 130], [250, 196, 460, 170], [470, 214, 240, 70]], 3100)
const AUTUMN_FAR = bank([[1050, 132, 170, 44], [1220, 166, 200, 58], [590, 150, 90, 22]], 3200)

function Autumn() {
  return (
    <g>
      <Drift dx={30} dur={48}>
        <Soft items={CIRRUS} fill="lit" opacity={0.42} rot={3} />
      </Drift>
      <Cloud ps={AUTUMN_FAR} opacity={0.92} />
      <Drift dx={22} dur={70}>
        <Cloud ps={AUTUMN_BANK} />
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Inverno ------------------------------------------------------------- */

// Teto fechado: massas largas e esfumadas, escuras e claras, grandes no alto (perto) e finas rente às serras (longe),
// que dão ao cinza a espessura desigual de um estrato de neve sem riscá-lo em fileiras.
const MASSES = Array.from({ length: 30 }, (_, k): Box => {
  const y = 6 + noise(k + 4801) ** 1.4 * 250
  const near = 1.15 - y / HZ
  return [noise(k + 4800) * W, y, (150 + noise(k + 4802) * 230) * near, (22 + noise(k + 4803) * 36) * near]
})
/*
 * Faixas de nuvem de neve, mais escuras e baixas que o teto, encostadas nas serras. Delas descem as cortinas de neve,
 * tortas pelo vento, que vão rareando até sumir.
 */
const SNOW_BANDS: Box[] = [[-80, 380, 150, 40], [800, 1340, 126, 36]]
const SNOW_PUFFS = SNOW_BANDS.flatMap((b, i) => along(b, 22, i * 71 + 4200))
const CURTAINS = SNOW_BANDS.flatMap(([x0, x1, y, h], i) => Array.from({ length: 3 }, (_, k) => ({
  x: x0 + (x1 - x0) * (0.12 + k * 0.3) + (noise(i * 7 + k + 4410) - 0.5) * 40, w: (x1 - x0) * (0.14 + noise(i * 5 + k + 4400) * 0.12), top: y + h * 0.2, drop: 250 - y,
})))
const CURTAIN_VEILS = CURTAINS.flatMap(({ x, w, top, drop }): Box[] => [[x + w / 2 - 6, top + drop * 0.3, w * 0.55, drop * 0.34], [x + w / 2 - 18, top + drop * 0.7, w * 0.5, drop * 0.3]])
const CURTAIN_STREAKS = CURTAINS.map(({ x, w, top, drop }, i) => Array.from({ length: 22 }, (_, k) => {
  const len = drop * (0.4 + noise(i * 61 + k + 4510) * 0.6)
  return `M${num(x + noise(i * 53 + k + 4500) * w)} ${num(top + 4 + noise(i * 59 + k + 4520) * 20)}q${num(-2)} ${num(len * 0.5)} ${num(-len * 0.2)} ${num(len)}`
}).join('')).join('')

function Winter() {
  const def = useDef()
  return (
    <g>
      <Soft items={MASSES.filter((_, k) => k % 3)} fill="dark" opacity={0.42} />
      <Soft items={MASSES.filter((_, k) => k % 3 === 0)} fill="lit" opacity={0.3} />
      {/* O sol atrás do teto: só o clarão leitoso, sem disco. */}
      <rect width={W} height={H} fill={def.url('fl-sky-glow')} />
      <Drift dx={-26} dur={60}>
        <g className="fl-sky-breathe" style={vars({ '--dur': '11s', '--low': 0.55 })}>
          <Soft items={CURTAIN_VEILS} fill="dark" opacity={0.26} rot={10} />
          <path d={CURTAIN_STREAKS} fill="none" stroke={def.url('fl-sky-streak')} strokeWidth={2.4} strokeLinecap="round" opacity={0.4} />
        </g>
        <Soft items={soft(SNOW_PUFFS, 0, 0, 2.2, 1.2)} fill="base" opacity={0.6} />
        <Soft items={soft(SNOW_PUFFS, 0.1, 0.4, 1.7, 0.9)} fill="dark" opacity={0.3} />
      </Drift>
    </g>
  )
}

/* -------------------------------------------------------------- Aves -------------------------------------------------------------- */

/*
 * Aves vistas de baixo, em coordenadas com a cabeça para +x e as asas ao longo de y; cada asa é desenhada uma vez para
 * cima (y < 0) e espelhada. Os dedos são as primárias abertas na ponta da asa: o que separa os planadores grandes.
 */
const mirror = (d: string) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${x} ${num(-Number(y))}`)
const both = (d: string) => d + mirror(d)
// Ponta de asa em dedos: do pulso (wx, wy) para fora, n primárias de comprimento decrescente.
const fingers = (wx: number, wy: number, n: number, len: number, back: number) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1)
  return `L${num(wx - t * back - len * 0.2)} ${num(wy - len * (1 - t * 0.35))}L${num(wx - (t + 0.5 / n) * back)} ${num(wy - len * (0.7 - t * 0.3))}`
}).join('')

// Milhafre-preto: asas longas de "mão" com seis dedos e a janela clara na base das primárias, cauda em forquilha rasa.
const KITE_WING = both(`M2 -1.4L0 -10${fingers(-1, -10, 6, 7, 7)}L-6 -1.6Z`)
const KITE_PANEL = both('M-1.6 -9L-5.6 -12L-7.4 -9.6L-6 -7Z')
const KITE_TAIL = 'M-6 -1.4L-15 -3.4L-13.2 0L-15 3.4L-6 1.4Z'
const KITE_BODY = 'M6.4 0C6 -1.2 4 -1.8 0 -1.8L-7 -1.1L-7 1.1L0 1.8C4 1.8 6 1.2 6.4 0Z'

// Águia-real jovem: asas largas e compridas, sete dedos, as manchas brancas na base das primárias e a cauda branca de
// barra preta; a cabeça dourada sai bem à frente.
const EAGLE_WING = both(`M3 -2L1 -16${fingers(0, -16, 7, 9, 9)}L-8 -2.4Z`)
const EAGLE_PATCH = both('M-2 -12L-6 -13L-6.6 -9L-3 -8.4Z')
const EAGLE_TAIL = 'M-7 -2.6L-17 -4L-18 0L-17 4L-7 2.6Z'
const EAGLE_BAND = 'M-14.6 -3.7L-17.2 -4L-18 0L-17.2 4L-14.6 3.7Z'
const EAGLE_BODY = 'M9 0C8.4 -1.6 6 -2.6 1 -2.8L-8 -2L-8 2L1 2.8C6 2.6 8.4 1.6 9 0Z'

// Gralha-de-bico-amarelo: preta e lustrosa, asas largas de cinco dedos, cauda longa e redonda, o bico amarelo e as
// patas vermelhas recolhidas sob a cauda.
const CHOUGH_WING = both(`M2 -1L1 -6${fingers(0.4, -6, 5, 3.4, 3.4)}L-3.4 -1Z`)
const CHOUGH_BODY = 'M4.6 0C4.2 -1 3 -1.3 0 -1.3L-4 -1L-4 1L0 1.3C3 1.3 4.2 1 4.6 0Z'
const CHOUGH_TAIL = 'M-3.6 -1L-9.4 -2.2Q-10.6 0 -9.4 2.2L-3.6 1Z'

// Andorinhão-preto: foice de asas finas e compridas, corpo charuto e cauda curta bifurcada; a garganta clara mal se vê.
const SWIFT_WING = both('M1.4 -0.6C0 -3 -2.6 -6 -7.4 -8.6C-5 -5.4 -3 -2.6 -1.6 -0.6Z')
const SWIFT_BODY = 'M3 0C2.6 -0.8 1.4 -1 0 -1L-3.4 -0.5L-5 -1.4L-4.4 0L-5 1.4L-3.4 0.5L0 1C1.4 1 2.6 0.8 3 0Z'

function Kite() {
  return (
    <g>
      <path d={KITE_WING} fill="#3E3028" />
      <path d={KITE_PANEL} fill="#8A7868" opacity={0.8} />
      <path d={KITE_TAIL} fill="#5A463A" />
      <path d={KITE_BODY} fill="#4A3A30" />
      <circle cx="5" cy="0" r="1" fill="#9A8676" />
    </g>
  )
}
function Eagle() {
  return (
    <g>
      <path d={EAGLE_WING} fill="#2E2420" />
      <path d={EAGLE_PATCH} fill="#F2EEE6" />
      <path d={EAGLE_TAIL} fill="#F2EEE6" />
      <path d={EAGLE_BAND} fill="#1E1816" />
      <path d={EAGLE_BODY} fill="#3A2C24" />
      <circle cx="7.6" cy="0" r="1.5" fill="#B0844A" />
    </g>
  )
}
export function Chough() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.45, animationDuration: '0.22s' })}>
        <path d={CHOUGH_WING} fill="#121216" />
        <path d={both('M0 -1.4L-0.6 -4.6')} stroke="#3A4050" strokeWidth={0.5} />
      </g>
      <path d={CHOUGH_TAIL} fill="#16161A" />
      <path d={CHOUGH_BODY} fill="#1A1A20" />
      <path d="M-3 -0.5L-5.6 -0.9M-3 0.5L-5.6 0.9" stroke="#D42A1E" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M4.4 -0.5L6.2 0L4.4 0.5Z" fill="#F2D21E" />
    </g>
  )
}
function Swift() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.5, animationDuration: '0.12s' })}>
        <path d={SWIFT_WING} fill="#1E1E22" />
      </g>
      <path d={SWIFT_BODY} fill="#26262A" />
      <circle cx="1.8" cy="0" r="0.5" fill="#B8B4AC" opacity={0.6} />
    </g>
  )
}

// Voo em círculo: x e y em vaivém senoidal defasados de um quarto; o corpo gira junto e as asas inclinam na curva.
type Circler = { c: Pt; r: number; dur: number; k: number; lag: number }
export function Circling({ b, children }: { b: Circler; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(b.c)})`}>
      <g className="fl-sky-orbit-x" style={vars({ '--r': `${b.r}px`, animationDuration: `${b.dur}s`, animationDelay: `${-b.lag}s` })}>
        <g className="fl-sky-orbit-y" style={vars({ '--r': `${num(b.r * 0.42)}px`, animationDuration: `${b.dur}s`, animationDelay: `${-b.lag - b.dur / 2}s` })}>
          <g className="fl-sky-turn" style={vars({ animationDuration: `${b.dur * 2}s`, animationDelay: `${-b.lag}s` })}>
            <g className="fl-sky-bank" transform={`scale(${num(b.k)})`} style={vars({ animationDelay: `${-b.lag}s` })}>
              {children}
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}
/*
 * As escalas seguem a distância: o milhafre da térmica da encosta de cá abre uns 16 px de asa, o do vale menos; a águia e
 * as gralhas, junto ao Gitschen, do outro lado do lago, são pouco mais que um risco.
 */
const KITES: Circler[] = [
  { c: [570, 112], r: 52, dur: 14, k: 0.46, lag: 0 },
  { c: [420, 156], r: 26, dur: 11, k: 0.28, lag: 4 },
]
const EAGLE: Circler = { c: [930, 96], r: 60, dur: 18, k: 0.2, lag: 3 }
const CHOUGHS: Circler[] = [
  { c: [PEAK[0] + 96, 78], r: 22, dur: 7, k: 0.26, lag: 0 },
  { c: [PEAK[0] + 190, 104], r: 16, dur: 6, k: 0.22, lag: 3.4 },
]
// Andorinhões em arcos rápidos, alto sobre a vila (os "Spyren" de maio a julho).
const SWIFTS = [0, 1, 2].map((i) => ({ y: 50 + noise(i + 420) * 90, dur: 6 + noise(i + 421) * 3, lag: i * 2.7 + noise(i + 422) * 2, k: 0.42 + noise(i + 423) * 0.16, dy: (noise(i + 424) - 0.5) * 80 }))

/*
 * Parapentes que decolam da Eggberge, acima da vila: a vela em arco com as células e a borda de ataque mais clara, o
 * feixe de linhas e o piloto na selete. Sobem em térmica em círculos largos, sem girar a vela (só o vaivém do orbit).
 */
const GLIDERS = [
  { c: [200, 152] as Pt, r: 44, dur: 24, lag: 0, k: 0.48, tone: '#E8402A', tip: '#F2C81E' },
  { c: [520, 128] as Pt, r: 28, dur: 20, lag: 7, k: 0.3, tone: '#2A6AD0', tip: '#F2F2EA' },
]
const CELLS = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * (1.1 + (i / 8) * 0.8)
  return `M${num(Math.cos(a) * 14)} ${num(Math.sin(a) * 6 - 14)}l${num(Math.cos(a) * -1.4)} ${num(2.4)}`
}).join('')

function Glider({ tone, tip }: { tone: string; tip: string }) {
  return (
    <g>
      <path d="M-15 -12Q-14 -21 0 -22Q14 -21 15 -12L12 -11Q12 -17 0 -18Q-12 -17 -12 -11Z" fill={tone} />
      <path d="M-15 -12L-12 -11L-11 -14L-14 -15ZM15 -12L12 -11L11 -14L14 -15Z" fill={tip} />
      <path d="M-14 -16Q-13 -21 0 -22Q13 -21 14 -16" stroke="#FFFFFF" strokeWidth={0.6} fill="none" opacity={0.5} />
      <path d="M-12 -11Q-12 -17 0 -18Q12 -17 12 -11Q8 -15 0 -15.4Q-8 -15 -12 -11Z" fill="#000000" opacity={0.22} />
      <path d={CELLS} stroke="#000000" strokeWidth={0.3} opacity={0.35} />
      <path d="M-12 -11L-0.8 0M-6 -13L-0.6 0M6 -13L0.6 0M12 -11L0.8 0" stroke="#3A3A3A" strokeWidth={0.3} opacity={0.7} />
      <path d="M-1.2 0h2.4l0.4 2.6h-3.2Z" fill="#2A2A30" />
      <circle cx="0" cy="-0.8" r="0.9" fill="#F2F2EA" />
    </g>
  )
}

// Corvos (Kolkraben) em par, no inverno, rentes às cristas: asa de dedos longos, cauda em cunha, bico forte.
const RAVEN_WING = both(`M2 -1.4L0.6 -9${fingers(-0.4, -9, 5, 5, 5)}L-4.6 -1.4Z`)
const RAVENS = [0, 1].map((i) => ({ y: 150 + i * 14, dy: -30 - i * 6, dur: 34, lag: i * 2.2, k: 0.42 - i * 0.05 }))

function Raven() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.5, animationDuration: '0.4s' })}>
        <path d={RAVEN_WING} fill="#101014" />
      </g>
      <path d="M-4.6 -1.2L-11 -3L-12.6 0L-11 3L-4.6 1.2Z" fill="#141418" />
      <path d="M7 0C6.6 -1.2 5 -1.8 1 -1.8L-5 -1.2L-5 1.2L1 1.8C5 1.8 6.6 1.2 7 0Z" fill="#16161C" />
      <path d="M6.6 -0.6L8.8 0L6.6 0.6Z" fill="#0A0A0C" />
    </g>
  )
}

/*
 * Pombos-torcazes (Ringeltauben) migrando vale do Reuss acima no outono, cada um a seu tempo: cinza azulado, a mancha
 * branca no pescoço e a barra branca atravessando a asa, que bate rápido e firme.
 */
const PIGEON_WING = both('M1.4 -0.8L0 -6.4L-2.4 -7.2L-3 -0.8Z')
const PIGEONS = [0, 1, 2, 3].map((i) => ({ y: 44 + i * 16 + noise(i + 540) * 10, dur: 26 + noise(i + 541) * 4, lag: i * 5.3 + noise(i + 542) * 2, k: 0.4 + noise(i + 543) * 0.1 }))

function Pigeon() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.35, animationDuration: '0.14s' })}>
        <path d={PIGEON_WING} fill="#8A92A0" />
        <path d={both('M0.2 -3.6L-2.6 -4')} stroke="#F4F4F0" strokeWidth={0.7} />
        <path d={both('M0 -6.4L-2.4 -7.2')} stroke="#3A3E46" strokeWidth={0.8} />
      </g>
      <path d="M-3 -0.9L-7 -1.2L-7 1.2L-3 0.9Z" fill="#6A7280" />
      <path d="M-6 -1.1L-7 -1.2L-7 1.2L-6 1.1Z" fill="#2A2E36" />
      <path d="M3.8 0C3.4 -1.2 2 -1.6 0 -1.6L-3.2 -1L-3.2 1L0 1.6C2 1.6 3.4 1.2 3.8 0Z" fill="#9AA2B0" />
      <path d="M2 -1.2L2.6 -1.4M2 1.2L2.6 1.4" stroke="#FFFFFF" strokeWidth={0.5} />
    </g>
  )
}

// Travessia reta do quadro, da direita para a esquerda (as aves são desenhadas com a cabeça para +x, daí o espelho).
function Westward({ b, children }: { b: { y: number; dy?: number; dur: number; lag: number; k: number }; children: ReactNode }) {
  return (
    <g className="fl-sky-cross" style={vars({ '--from': `${W + 30}px ${num(b.y)}px`, '--to': `-40px ${num(b.y + (b.dy ?? -30))}px`, animationDuration: `${num(b.dur)}s`, animationDelay: `${num(-b.lag)}s` })}>
      <g transform={`scale(${num(-b.k)} ${num(b.k)})`}>{children}</g>
    </g>
  )
}

function Birds({ s }: { s: Season }) {
  return (
    <g className="place-day">
      {s < 2 && KITES.slice(0, s + 1).map((b, i) => <Circling key={i} b={b}><Kite /></Circling>)}
      {s === 2 && <Circling b={EAGLE}><Eagle /></Circling>}
      {s !== 3 && CHOUGHS.map((b, i) => <Circling key={`c${i}`} b={b}><Chough /></Circling>)}
      {s !== 3 && GLIDERS.slice(0, s === 1 ? 2 : 1).map((g, i) => (
        <g key={`g${i}`} transform={`translate(${pt(g.c)}) scale(${g.k})`}>
          <g className="fl-sky-orbit-x" style={vars({ '--r': `${g.r}px`, animationDuration: `${g.dur}s`, animationDelay: `${-g.lag}s` })}>
            <g className="fl-sky-orbit-y" style={vars({ '--r': `${num(g.r * 0.3)}px`, animationDuration: `${g.dur}s`, animationDelay: `${-g.lag - g.dur / 2}s` })}>
              <Glider tone={g.tone} tip={g.tip} />
            </g>
          </g>
        </g>
      ))}
      {s === 2 && PIGEONS.map((b, i) => <Westward key={`p${i}`} b={b}><Pigeon /></Westward>)}
      {s === 3 && RAVENS.map((b, i) => <Westward key={`r${i}`} b={b}><Raven /></Westward>)}
      {s === 1 && SWIFTS.map((b, i) => (
        <g key={`s${i}`} className="fl-sky-cross" style={vars({ '--from': `-40px ${num(b.y)}px`, '--to': `${W + 40}px ${num(b.y + b.dy)}px`, animationDuration: `${num(b.dur)}s`, animationDelay: `${num(-b.lag)}s` })}>
          <g transform={`rotate(${num((Math.atan2(b.dy, W + 80) * 180) / Math.PI)}) scale(${num(b.k)})`}>
            <Swift />
          </g>
        </g>
      ))}
    </g>
  )
}

/* -------------------------------------------------------------- Céu -------------------------------------------------------------- */

export function Sky({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <SkyDefs s={s} />
      {/* Abóbada: o degradê da estação, o azul fundo no alto à direita e a claridade em volta do sol. */}
      <rect width={W} height={H} fill={def.url('fl-sky-dome')} />
      <rect width={W} height={H} fill={def.url('fl-sky-deep')} />
      {s !== 3 && <rect width={W} height={H} fill={def.url('fl-sky-glow')} />}
      {s === 0 && <Spring />}
      {s === 1 && <Summer />}
      {s === 2 && <Autumn />}
      {s === 3 && <Winter />}
      {/* Perspectiva aérea rente às serras do fundo do vale. */}
      <rect y="200" width={W} height="180" fill={def.url('fl-sky-haze')} />
      <Birds s={s} />
    </g>
  )
}
