import type { CSSProperties, ReactNode } from 'react'
import { add, blob, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { H, PEAK, W, type Season } from './layout'

/**
 * Céu do Urnersee. O sol vem da esquerda, fora do quadro (as faces do Gitschen voltadas para a vila estão acesas): alto
 * na primavera e no verão, baixo no outono, escondido atrás do teto no inverno. O canto dele clareia, o azul fica mais
 * fundo no alto à direita, e as nuvens recebem a luz pela esquerda e por cima. A terra cobre o céu abaixo das cristas
 * (y ~ 190 a 240 à esquerda, o cume do Gitschen em y 70), então o que importa fica no alto. Só a estação da vez é montada:
 * - primavera: céu lavado, o véu de cirrostrato com o arco do halo de 22°, mechas altas e os cúmulos macios de bom tempo,
 *   grandes no alto e miúdos rente às cristas;
 * - verão: azul fundo, o cúmulo congesto que cresce atrás das cristas do Urirotstock com o capuz e a pancada embaixo, uma
 *   torre mais nova no vale do Reuss, os cúmulos de bom tempo e o rastro velho de um avião;
 * - outono: o föhn de Uri na luz baixa e dourada: céu limpo, cirros, a pilha de lentes parada sobre o Gitschen, os "peixes
 *   do föhn" soltos, os farrapos do rotor e a muralha do föhn (Föhnmauer) deitada nas cristas do sul, à esquerda;
 * - inverno: teto baixo de estratocúmulos em rolos que convergem para o horizonte, o clarão do sol escondido e as faixas
 *   de nuvem de neve com as cortinas caindo sobre as serras.
 * Aves só acima das cristas, miúdas como a distância pede: os milhafres-pretos de março a agosto, os andorinhões no verão,
 * as gralhas-de-bico-amarelo junto ao cume, a águia-real e os pombos-torcazes migrando no outono, o par de corvos no
 * inverno. Fora do inverno, os parapentes que decolam da Eggberge.
 *
 * Nuvens de contorno firme (cúmulos, lentes) são caminhos; as macias (véus, mechas, teto, neve, bruma) são elipses com
 * degradê radial que apaga para fora, o que esfuma a borda sem filtro de desfoque.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties

// Horizonte para onde as camadas de nuvem convergem em perspectiva (um pouco acima da linha d'água).
const HZ = 340
const TOP = ['#5B8FD0', '#2C6CC0', '#4470B8', '#5C6A80']
const MID = ['#9DC0E6', '#69A4DC', '#8EABD2', '#7C889B']
const LOW = ['#D5E6F4', '#BCDAF0', '#EBD9BE', '#A3ADBC']
const HORIZON = ['#EEF1EE', '#DDEAF0', '#FBDDA6', '#C9D0DA']
// Azul polarizado no alto à direita, longe do sol; o teto de inverno não tem.
const DEEP = ['#4C80C6', '#1F58A8', '#2E569E', '#8C9AB0']
const DEEP_A = [0.4, 0.7, 0.65, 0]
// Onde o sol está em cada estação (fora do quadro, menos no inverno, atrás do teto), a cor e o alcance da claridade.
const SUN: Pt[] = [[-80, -110], [-60, -160], [-150, 90], [190, 62]]
const GLOW = ['#FFF8EC', '#FFFFF6', '#FFD79A', '#FBF7EE']
const GLOW_R = [720, 640, 820, 300]
const GLOW_A = [0.75, 0.55, 0.9, 0.6]
// Nuvens: a luz, o meio-tom, a sombra das dobras e a base (brancas, creme e malva na luz baixa do outono, cinza no inverno).
const LIT = ['#FFFFFF', '#FFFFFF', '#FFF0CC', '#E6EAF0']
const MIDTONE = ['#EEF2F8', '#EAF0F8', '#F6D2A4', '#BCC2CC']
const SHADE = ['#98AACB', '#8AA2C8', '#A88A9C', '#858D99']
const BASE = ['#7C90B4', '#6680AA', '#856E88', '#626A76']

/* ------------------------------------------------------------- Nuvens ------------------------------------------------------------- */

// Bolota (centro, raio) e elipse esfumada ou faixa (x, y, rx, ry ou x0, x1, y, altura).
type Puff = [number, number, number]
type Box = [number, number, number, number]
type Volume = { body: string; folds: Box[]; lights: Box[]; creases: string; crests: string; belly: Box[]; base: string }

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Contorno fechado e macio pelos pontos: cada um vira o controle de uma quadrática entre os meios dos vizinhos.
const smooth = (p: Pt[]) => `M${pt(mid(p[p.length - 1], p[0]))}${p.map((q, i) => `Q${pt(q)} ${pt(mid(q, p[(i + 1) % p.length]))}`).join('')}Z`
// Lente de base chata (base de cúmulo, capuz): corda de largura w em y, barriga h para cima. Todos os contornos de nuvem
// giram no mesmo sentido: com a regra nonzero, sentidos opostos abririam buracos onde se cruzam.
const lens = (x: number, y: number, w: number, h: number) =>
  `M${num(x + w / 2)} ${num(y)}Q${num(x)} ${num(y + h * 0.35)} ${num(x - w / 2)} ${num(y)}Q${num(x)} ${num(y - h)} ${num(x + w / 2)} ${num(y)}Z`
const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 0 1 ${num(x + rx)} ${num(y)}Z`
// Bolota deslocada (dx, dy em raios) e escalada por k; as miúdas são elipses, o contorno irregular não se veria.
const bubble = ([x, y, r]: Puff, k: number, dx: number, dy: number, seed: number) =>
  r * k < 11 ? oval(x + dx * r, y + dy * r, r * k, r * k * 0.88) : blob([x + dx * r, y + dy * r], r * k, r * k * 0.88, seed, 0.18)
// Elipses esfumadas a partir das bolotas: deslocadas (dx, dy) e esticadas (kx, ky), tudo em raios.
const soft = (ps: Puff[], dx: number, dy: number, kx: number, ky: number): Box[] => ps.map(([x, y, r]) => [x + dx * r, y + dy * r, r * kx, r * ky])
// Fatia de luz que sai de from no ângulo a, com meia abertura w graus.
const wedge = (from: Pt, a: number, w: number, len: number) => `M${pt(from)}L${pt(add(from, polar(len, a - w)))}L${pt(add(from, polar(len, a + w)))}Z`
// Faixa comprida de x0 a x1 em torno de y, com altura h no meio, afinando nas pontas; rag deixa as bordas rasgadas.
const strip = ([x0, x1, y, h]: Box, seed: number, rag = 0.5, n = 12) => {
  const edge = (k: number) => Array.from({ length: n + 1 }, (_, i): Pt => {
    const u = i / n
    return [x0 + (x1 - x0) * u, y + k * (h / 2) * Math.sin(u * Math.PI) ** 0.5 * (1 - rag / 2 + noise(seed + i * 2 + k) * rag)]
  })
  return smooth([...edge(-1), ...edge(1).reverse()])
}
// Bolotas ao longo de uma faixa (x0, x1, y, altura), uma a cada step px, para as nuvens compridas e macias.
const along = ([x0, x1, y, h]: Box, step: number, seed: number): Puff[] => {
  const n = Math.max(1, Math.round((x1 - x0) / step))
  return Array.from({ length: n }, (_, k): Puff => {
    const u = (k + 0.5) / n
    return [x0 + (x1 - x0) * u + (noise(seed + k) - 0.5) * step * 0.6, y + (noise(seed + k * 3) - 0.5) * h * 0.4, h * (0.35 + Math.sin(u * Math.PI) ** 0.6 * 0.4) * (0.8 + noise(seed + k * 7) * 0.4)]
  })
}

/*
 * Volume de uma nuvem de bolotas com a luz pela esquerda e por cima: o contorno firme do corpo e, por dentro, tudo
 * esfumado, para o volume ler como massa e não como pipoca: a sombra embaixo à direita de cada bolota maior, a luz em
 * cima à esquerda e, se a base for chata (flat: centro, base e largura), a lente que a apara e a escurece.
 */
const volume = (ps: Puff[], seed: number, flat?: [number, number, number]): Volume => {
  const big = ps.filter(([, , r]) => r > 6)
  // Só as bolotas grandes (torres, cúmulos de perto) ganham dobra e crista de borda firme: nas miúdas virava pipoca.
  const huge = ps.map((p, k): [Puff, number] => [p, k]).filter(([[, , r]]) => r > 13)
  return {
    body: ps.map((p, k) => bubble(p, 1, 0, 0, seed + k)).join('') + (flat ? lens(flat[0], flat[1], flat[2] * 0.66, ps[0][2] * 0.7) : ''),
    folds: soft(big, 0.3, 0.38, 0.95, 0.85),
    lights: soft(big, -0.24, -0.3, 0.85, 0.75),
    creases: huge.map(([p, k]) => bubble(p, 0.66, 0.3, 0.34, seed + k + 300)).join(''),
    crests: huge.map(([p, k]) => bubble(p, 0.56, -0.26, -0.3, seed + k + 600)).join(''),
    belly: flat ? soft(ps.filter(([, y, r]) => y + r > flat[1] - 5), 0.1, 0.3, 1.25, 0.62) : [],
    base: flat ? lens(flat[0], flat[1], flat[2] * 0.56, ps[0][2] * 0.6) : '',
  }
}
/*
 * Cúmulo de base chata em (x, base), largura w e altura h: colunas de bolotas desiguais, mais altas no meio, onde o ruído
 * ergue torres; a de baixo de cada coluna encosta na base e as de cima vão sendo levadas pelo vento do oeste.
 */
const heap = ([x, base, w, h]: Box, seed: number) => {
  const cols = Math.max(3, Math.round((w / h) * 2.6))
  const step = w / cols
  return Array.from({ length: cols }, (_, i) => {
    const u = ((i + 0.5) / cols) * 2 - 1
    const r = step * (0.6 + noise(seed + i * 3) * 0.22)
    const top = Math.max(r * 1.6, h * (1 - u * u) ** 0.6 * (0.6 + noise(seed + i) * 0.5))
    const rows = Math.max(1, Math.round((top - r * 2) / (r * 0.8)) + 1)
    return Array.from({ length: rows }, (_, k): Puff => [x + (u * w) / 2 + (noise(seed + i * 7 + k) - 0.5) * step * 0.5 + k * r * 0.12, base - r * (1 - k * 0.07) - k * r * 0.8, r * (1 - k * 0.07)])
  }).flat()
}
const cumuli = (boxes: Box[], seed: number) => boxes.map((b, i) => {
  const ps = heap(b, i * 41 + seed)
  return { v: volume(ps, i * 59 + seed, [b[0], b[1], b[2]]), blur: soft(ps.filter((_, k) => k % 2 === 0), 0, 0.3, 1.9, 1.3), foot: soft(ps.filter(([, y, r]) => y + r > b[1] - 8), 0, 0.7, 1.6, 0.8) }
})
// Andares de uma torre (x0, x1, y, raio): bolotas lado a lado em cada andar, tortas pelo ruído e mais altas no meio dele.
const tiers = (list: Box[], seed: number) => list.flatMap(([x0, x1, y, r], j) => {
  const n = Math.max(1, Math.round((x1 - x0) / (r * 1.15)))
  return Array.from({ length: n }, (_, k): Puff => {
    const u = (k + 0.5) / n
    return [x0 + (x1 - x0) * u + (noise(seed + j * 13 + k) - 0.5) * r * 0.5, y + (noise(seed + j * 17 + k) - 0.5) * r * 0.5 - Math.sin(u * Math.PI) * r * 0.35, r * (0.84 + noise(seed + j * 19 + k) * 0.34)]
  })
})
// Couve-flor das torres: bolotas menores no arco de cima de cada bolota acima de below, que recortam o contorno.
const crown = (core: Puff[], seed: number, below: number) => volume([...core, ...core.filter(([, y]) => y < below).flatMap(([x, y, r], i) => Array.from({ length: 4 }, (_, k): Puff => {
  const [dx, dy] = polar(r * 0.82, -168 + 50 * k + (noise(seed + i * 13 + k) - 0.5) * 24)
  return [x + dx, y + dy, r * (0.28 + noise(seed + i * 13 + k * 3) * 0.16)]
}))], seed)

// Degradês radiais das elipses esfumadas, por nome: cheio no meio, apagando para fora.
const SOFT_FILLS = (s: Season): [string, string][] => [
  ['lit', LIT[s]], ['mid', MIDTONE[s]], ['shade', SHADE[s]], ['base', BASE[s]], ['haze', HORIZON[s]], ['gold', '#FFD27A'], ['belly', '#5A6578'], ['rim', '#DDE3EA'], ['snow', '#4E5868'],
]

function SkyDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('fl-sky-dome')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={HZ}>
        <stop offset="0" stopColor={TOP[s]} />
        <stop offset=".4" stopColor={MID[s]} />
        <stop offset=".78" stopColor={LOW[s]} />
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
      {/* Outono: o ouro do sol baixo deitado no horizonte, mais forte do lado dele. */}
      <radialGradient id={def.id('fl-sky-blush')} gradientUnits="userSpaceOnUse" cx="-60" cy="270" r="1100" gradientTransform="translate(-60 270) scale(1 .3) translate(60 -270)">
        <stop offset="0" stopColor="#FFC670" stopOpacity=".85" />
        <stop offset=".5" stopColor="#F6B07A" stopOpacity=".4" />
        <stop offset="1" stopColor="#F0A07A" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={def.id('fl-sky-haze')} gradientUnits="userSpaceOnUse" x1="0" y1="130" x2="0" y2="380">
        <stop offset="0" stopColor={HORIZON[s]} stopOpacity="0" />
        <stop offset=".6" stopColor={HORIZON[s]} stopOpacity=".45" />
        <stop offset="1" stopColor={HORIZON[s]} stopOpacity=".9" />
      </linearGradient>
      <radialGradient id={def.id('fl-sky-ray')} gradientUnits="userSpaceOnUse" cx={SUN[s][0]} cy={SUN[s][1]} r="900">
        <stop offset="0" stopColor={GLOW[s]} stopOpacity=".16" />
        <stop offset=".4" stopColor={GLOW[s]} stopOpacity=".07" />
        <stop offset="1" stopColor={GLOW[s]} stopOpacity="0" />
      </radialGradient>
      {/* Nuvens: o corpo aceso em cima à esquerda e sombreado embaixo à direita, a luz que apaga, a base escura. */}
      <linearGradient id={def.id('fl-sky-cloud')} x1=".15" y1="0" x2=".85" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      <linearGradient id={def.id('fl-sky-base')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BASE[s]} stopOpacity="0" />
        <stop offset="1" stopColor={BASE[s]} stopOpacity=".65" />
      </linearGradient>
      {/* Capuz e lentes: lisos, apagando nas pontas. */}
      <linearGradient id={def.id('fl-sky-cap')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} stopOpacity="0" />
        <stop offset=".5" stopColor={LIT[s]} stopOpacity=".85" />
        <stop offset="1" stopColor={LIT[s]} stopOpacity="0" />
      </linearGradient>
      <linearGradient id={def.id('fl-sky-lens')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".5" stopColor={MIDTONE[s]} />
        <stop offset="1" stopColor={SHADE[s]} />
      </linearGradient>
      {/* Fibras de cirro: cheias na cabeça (esquerda), apagando para a cauda. */}
      <linearGradient id={def.id('fl-sky-fiber')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".45" stopColor={LIT[s]} stopOpacity=".55" />
        <stop offset="1" stopColor={LIT[s]} stopOpacity="0" />
      </linearGradient>
      <linearGradient id={def.id('fl-sky-shower')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5E7498" stopOpacity=".55" />
        <stop offset="1" stopColor="#5E7498" stopOpacity="0" />
      </linearGradient>
      {/* Muralha do föhn: o topo aceso, o corpo creme e o pé que se desfaz no ar que desce. */}
      <linearGradient id={def.id('fl-sky-wall')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={LIT[s]} />
        <stop offset=".35" stopColor={MIDTONE[s]} />
        <stop offset=".8" stopColor={SHADE[s]} stopOpacity=".85" />
        <stop offset="1" stopColor={SHADE[s]} stopOpacity=".3" />
      </linearGradient>
      {/* Rolo do teto de inverno: a borda de trás some no claro, a barriga escurece embaixo. */}
      <linearGradient id={def.id('fl-sky-roll')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#B4BCC8" stopOpacity="0" />
        <stop offset=".35" stopColor="#98A2B0" stopOpacity=".7" />
        <stop offset=".7" stopColor="#6C778A" stopOpacity=".8" />
        <stop offset="1" stopColor="#5E697C" stopOpacity=".15" />
      </linearGradient>
      <linearGradient id={def.id('fl-sky-streak')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E8ECF2" stopOpacity=".3" />
        <stop offset="1" stopColor="#E8ECF2" stopOpacity="0" />
      </linearGradient>
      {SOFT_FILLS(s).map(([name, color]) => (
        <radialGradient key={name} id={def.id(`fl-sky-soft-${name}`)}>
          <stop offset="0" stopColor={color} />
          <stop offset=".5" stopColor={color} stopOpacity=".75" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>
  )
}

// Pinta um volume: corpo em degradê, sombras das dobras, luz das cristas e, se tiver, a base escura.
function Mass({ v, s }: { v: Volume; s: Season }) {
  const def = useDef()
  return (
    <g>
      <path d={v.body} fill={def.url('fl-sky-cloud')} />
      <path d={v.creases} fill={SHADE[s]} opacity={0.3} />
      <Soft items={v.folds} fill="shade" opacity={0.7} />
      <path d={v.crests} fill={LIT[s]} opacity={0.5} />
      <Soft items={v.lights} fill="lit" opacity={0.9} />
      <Soft items={v.belly} fill="base" opacity={0.75} />
      {v.base && <path d={v.base} fill={def.url('fl-sky-base')} />}
    </g>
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

function Drift({ dx, dur, lag = 0, children }: { dx: number; dur: number; lag?: number; children: ReactNode }) {
  return <g className="fl-sky-drift" style={vars({ '--drift': `${dx}px`, '--dur': `${dur}s`, animationDelay: `${-lag}s` })}>{children}</g>
}

// Raios do sol no céu: cada um em três larguras empilhadas, a mais estreita no meio, para a borda sair macia.
const rays = (s: Season, list: [number, number][]) => [1, 0.6, 0.28].map((f) => list.map(([a, w]) => wedge(SUN[s], a, w * f, 1000)).join(''))
function Rays({ paths }: { paths: string[] }) {
  const def = useDef()
  return (
    <g className="place-day">
      <g className="fl-sky-breathe" style={vars({ '--dur': '14s', '--low': 0.45 })}>
        {paths.map((d, k) => <path key={k} d={d} fill={def.url('fl-sky-ray')} />)}
      </g>
    </g>
  )
}

/* ----------------------------------------------------------- Primavera ----------------------------------------------------------- */

// Véu de cirrostrato: fibras de gelo esfumadas, deitadas e um pouco tortas pelo vento do alto, mais densas do lado do sol.
const VEIL_FIBERS = Array.from({ length: 44 }, (_, k): Box => {
  const y = 4 + noise(k + 1300) * 130
  const near = 1 - y / HZ
  return [-40 + noise(k + 1301) ** 1.4 * 1300, y, (60 + noise(k + 1302) * 200) * near, (3 + noise(k + 1303) * 6) * near]
})
// Halo de 22°: o anel que os cristais do véu acendem em volta do sol, vermelho por dentro e azulado por fora; com o sol
// fora do quadro, só um arco dele cruza o canto de cima à esquerda.
const HALO_R = 330
const HALO_RINGS: [number, string, number, number][] = [[-5, '#F2B8A0', 5, 0.16], [0, '#FFF8E8', 7, 0.24], [7, '#D6E4F6', 9, 0.14], [18, '#FFFFFF', 26, 0.06]]
/*
 * Cúmulos de bom tempo (x, base, largura, altura): as bases alinham no nível de condensação, que em perspectiva desce
 * para o horizonte; perto (no alto da tela) grandes, longe miúdos e achatados rente às cristas. Os três primeiros derivam.
 */
const SPRING_BOXES: Box[] = [
  [170, 124, 250, 78], [1100, 104, 210, 66], [470, 66, 150, 44],
  [50, 178, 110, 30], [300, 188, 90, 22], [1010, 154, 100, 28], [1220, 164, 90, 22], [410, 200, 60, 13], [940, 60, 110, 32],
]
const SPRING_CUMULI = cumuli(SPRING_BOXES, 1411)
// Estratos altos e ralos em mechas ("algodão desfiado"), com as caudas que o vento do alto penteia para leste.
const WISPS: Box[] = [[560, 860, 30, 14], [-20, 240, 44, 13], [300, 520, 22, 10], [900, 1140, 116, 9]]
const WISP_PUFFS = WISPS.flatMap((b, i) => along(b, 9 + b[3] * 0.4, i * 31 + 1500))
const WISP_TAILS = WISPS.flatMap(([, x1, y, h], i) => Array.from({ length: 6 }, (_, k): Box => {
  const len = h * (1.6 + noise(i * 17 + k + 1550) * 2.4)
  return [x1 + len * (0.1 + k * 0.42), y - k * h * 0.07 + (noise(i * 19 + k + 1560) - 0.5) * h * 0.5, len, h * (0.2 - k * 0.026)]
}))

function Spring() {
  return (
    <g>
      <Soft items={[[240, 50, 620, 90], [900, 30, 520, 60]]} fill="lit" opacity={0.3} />
      <Soft items={VEIL_FIBERS} fill="lit" opacity={0.32} rot={4} />
      <g fill="none">
        {HALO_RINGS.map(([dr, color, width, opacity], k) => <circle key={k} cx={SUN[0][0]} cy={SUN[0][1]} r={HALO_R + dr} stroke={color} strokeWidth={width} opacity={opacity} />)}
      </g>
      <Drift dx={36} dur={58}>
        <Soft items={WISP_TAILS} fill="lit" opacity={0.4} rot={-3} />
        <Soft items={soft(WISP_PUFFS, 0.2, 0.5, 2.6, 1)} fill="shade" opacity={0.16} />
        <Soft items={soft(WISP_PUFFS, 0, 0, 2.6, 1.1)} fill="lit" opacity={0.5} />
      </Drift>
      {SPRING_CUMULI.slice(3).map(({ v, blur }, k) => (
        <g key={k}>
          <Soft items={blur} fill="lit" opacity={0.45} />
          <Mass v={v} s={0} />
        </g>
      ))}
      <Drift dx={30} dur={66}>
        {SPRING_CUMULI.slice(0, 3).map(({ v, blur, foot }, k) => (
          <g key={k}>
            <Soft items={blur} fill="lit" opacity={0.45} />
            <Mass v={v} s={0} />
            <Soft items={foot} fill="mid" opacity={0.7} />
          </g>
        ))}
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Verão ------------------------------------------------------------- */

/*
 * Cúmulo congesto das tardes de verão, que sobe por trás das cristas do Urirotstock, à direita, e se debruça com o vento
 * do alto. Andares (x0, x1, y, raio) de baixo (a base fica escondida atrás das cristas) para cima; e uma torre mais nova,
 * menor e mais longe, no vale do Reuss, à esquerda.
 */
const TOWER = crown(tiers([[950, 1310, 216, 40], [984, 1296, 180, 40], [1026, 1284, 144, 38], [1062, 1264, 110, 34], [1094, 1238, 80, 29], [1118, 1214, 54, 23]], 2400), 2400, 130)
// O topo que ainda cresce incha devagar (CSS), preso pelo pé.
const TOWER_TOP = crown(tiers([[1128, 1206, 40, 19], [1144, 1192, 24, 14]], 2440), 2440, 100)
const VALLEY_TOWER = crown(tiers([[-50, 150, 216, 27], [-36, 128, 190, 25], [-20, 106, 166, 21], [-4, 88, 146, 16]], 2500), 2500, 170)
// O capuz (pileus): um arco liso por cima do topo que ainda empurra.
const PILEUS = 'M1106 20Q1168 -22 1230 20Q1168 -4 1106 20Z'
// Sombra larga no flanco direito das torres, longe da luz.
const FLANKS: Box[] = [[1262, 190, 70, 64], [1236, 124, 44, 46], [1210, 70, 26, 30], [120, 196, 30, 36], [96, 150, 18, 22]]
/*
 * Pancada da tarde: a cortina de chuva que o congesto despeja, torta pelo vento (o arco-íris que ela acende fica na camada
 * do clima, na frente das montanhas).
 */
const SHOWER = Array.from({ length: 30 }, (_, k) => {
  const len = 60 + noise(k + 2631) * 70
  return `M${num(1020 + noise(k + 2630) * 220)} ${num(214 + noise(k + 2632) * 10)}q${num(-2)} ${num(len * 0.5)} ${num(-len * 0.24)} ${num(len)}`
}).join('')
// Cúmulos de bom tempo: os três primeiros, de perto, derivam; os miúdos alinham as bases rente às serras do fundo.
const SUMMER_BOXES: Box[] = [
  [330, 104, 190, 62], [640, 56, 130, 40], [900, 124, 100, 32],
  [250, 178, 84, 26], [440, 206, 70, 16], [540, 216, 56, 12], [330, 200, 56, 14], [1010, 44, 90, 28],
]
const SUMMER_CUMULI = cumuli(SUMMER_BOXES, 2711)
// Fiapos (fractus) que se soltam das bases dos cúmulos de perto.
const FRACTUS = ([[226, 102, 30, 5], [438, 101, 24, 4], [570, 54, 22, 3], [712, 55, 18, 3]] as Box[]).map(([x, y, w, h], i) => strip([x - w / 2, x + w / 2, y, h], i * 23 + 2801, 0.8, 6)).join('')
// Rastro velho de avião: a faixa que um jato deixou há meia hora, já larga e desfeita em nós pelo vento.
const TRAIL = Array.from({ length: 40 }, (_, k): Box => [200 + k * 12, 40 - k * 0.66 + Math.sin(k * 0.9) * 1.2 + (noise(k + 3600) - 0.5) * 1.6, 16 + noise(k + 3601) * 8, 2.4 + Math.abs(Math.sin(k * 0.5)) * 2])

function Summer() {
  const def = useDef()
  return (
    <g>
      <Soft items={TRAIL} fill="lit" opacity={0.3} rot={-3} />
      <Mass v={VALLEY_TOWER} s={1} />
      <g className="fl-sky-breathe" style={vars({ '--dur': '9s', '--low': 0.5 })}>
        <Soft items={[[1120, 262, 130, 56], [1080, 300, 100, 40]]} fill="shade" opacity={0.55} rot={12} />
        <path d={SHOWER} fill="none" stroke={def.url('fl-sky-shower')} strokeWidth={1.2} strokeLinecap="round" />
      </g>
      <path d={PILEUS} fill={def.url('fl-sky-cap')} />
      <Mass v={TOWER} s={1} />
      <g className="fl-sky-swell" style={vars({ transformOrigin: '1168px 60px' })}>
        <Mass v={TOWER_TOP} s={1} />
      </g>
      <Soft items={FLANKS} fill="shade" opacity={0.5} />
      {SUMMER_CUMULI.slice(3).map(({ v }, k) => <Mass key={k} v={v} s={1} />)}
      <Drift dx={34} dur={64}>
        {SUMMER_CUMULI.slice(0, 3).map(({ v }, k) => <Mass key={k} v={v} s={1} />)}
        <path d={FRACTUS} fill={MIDTONE[1]} opacity={0.6} />
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Outono ------------------------------------------------------------- */

// Cirros em rabo de galo (cabeça, comprimento, queda da cauda): as fibras nascem juntas na cabeça, a oeste, e a cauda de
// cristais que caem fica para trás e para baixo, abrindo em leque.
const CIRRI: [Pt, number, number][] = [[[60, 26], 300, 14], [[380, 12], 320, 10], [[900, 22], 280, 12], [[220, 74], 200, 16], [[1060, 60], 190, 9]]
const CIRRUS = CIRRI.map(([[x, y], len, sag], i) => ({
  fibers: Array.from({ length: 10 }, (_, k) => {
    const reach = len * (0.5 + noise(i * 41 + k + 3300) * 0.5)
    const [x0, y0] = [x + noise(i * 43 + k + 3310) * len * 0.35, y + (k - 4.5) * 1.5 + noise(i * 47 + k + 3320) * 3]
    return `M${num(x0)} ${num(y0)}Q${num(x0 + reach * 0.5)} ${num(y0 - sag * 0.3 + (k - 4.5) * 1.2)} ${num(x0 + reach)} ${num(y0 + sag + (k - 4.5) * 2.6)}`
  }).join(''),
  wisps: [0.1, 0.35, 0.6].map((u, k): Box => [x + len * u, y + sag * u * u, len * (0.12 + k * 0.07), 3.4 + k * 2.2]),
}))
/*
 * Föhn: a onda do vento fica presa à montanha, então as lentes (altocúmulos lenticulares) não andam, só respiram. Cada
 * prato (x, y, rx, ry) é uma lente lisa, acesa por cima e de barriga malva, com as pontas que se desfazem no ar; empilhados
 * sobre o Gitschen com uma fresta de céu entre eles, e os "peixes do föhn" soltos, longe do cume.
 */
const almond = ([x, y, rx, ry]: Box) =>
  `M${num(x - rx)} ${num(y)}C${num(x - rx * 0.6)} ${num(y - ry)} ${num(x + rx * 0.5)} ${num(y - ry * 1.1)} ${num(x + rx)} ${num(y)}C${num(x + rx * 0.6)} ${num(y + ry * 0.5)} ${num(x - rx * 0.6)} ${num(y + ry * 0.5)} ${num(x - rx)} ${num(y)}Z`
const LENSES: Box[] = [
  [PEAK[0] + 44, 46, 170, 13], [PEAK[0] + 36, 30, 130, 10], [PEAK[0] + 30, 17, 94, 8], [PEAK[0] + 26, 7, 56, 5],
  [300, 70, 120, 8], [430, 42, 60, 5], [1150, 74, 96, 7], [1020, 32, 70, 5],
]
// Farrapos do rotor: pedaços rasgados que correm embaixo das lentes, na turbulência.
const ROTOR = Array.from({ length: 6 }, (_, i): Box => [PEAK[0] - 120 + i * 60 + noise(i + 330) * 30, 96 + noise(i + 331) * 20, 20 + noise(i + 332) * 22, 5 + noise(i + 333) * 4])
/*
 * Muralha do föhn: o banco de nuvem que o vento do sul empurra por cima das cristas do vale do Reuss. Um banco liso e
 * comprido deitado nelas, de topo penteado em ondas baixas e aceso pelo sol; o pé fica atrás das cristas (os fiapos que
 * descem o lado de cá estão no clima).
 */
const WALL: Box[] = [[-160, 520, 204, 96], [-140, 360, 186, 60], [120, 470, 212, 50]]
const WALL_PATHS = WALL.map((b, i) => strip(b, i * 23 + 3403, 0.35, 18))
const WALL_CREST = WALL.flatMap(([x0, x1, y, h], i) => along([x0 + 40, x1 - 60, y - h * 0.36, h * 0.5], 30, i * 37 + 3450))
const AUTUMN_RAYS = rays(2, [[-34, 3], [-22, 2], [-9, 3.6], [4, 2.2], [15, 3]])

function Autumn() {
  const def = useDef()
  return (
    <g>
      <Rays paths={AUTUMN_RAYS} />
      <Drift dx={30} dur={48}>
        {CIRRUS.map(({ fibers, wisps }, k) => (
          <g key={k}>
            <Soft items={wisps} fill="lit" opacity={0.35} rot={3} />
            <g fill="none" stroke={def.url('fl-sky-fiber')} strokeLinecap="round">
              <path d={fibers} strokeWidth={3.4} opacity={0.22} />
              <path d={fibers} strokeWidth={1} opacity={0.4} />
            </g>
          </g>
        ))}
      </Drift>
      <g className="fl-sky-breathe" style={vars({ '--dur': '9s', '--low': 0.8 })}>
        <Soft items={LENSES.map(([x, y, rx, ry]) => [x, y - ry * 0.2, rx * 1.2, ry * 1.7])} fill="lit" opacity={0.4} />
        {LENSES.map((b, k) => <path key={k} d={almond(b)} fill={def.url('fl-sky-lens')} opacity={0.92} />)}
        <Soft items={LENSES.map(([x, y, rx, ry]) => [x + rx * 0.1, y + ry * 0.2, rx * 0.8, ry * 0.5])} fill="shade" opacity={0.5} />
        <Soft items={LENSES.map(([x, y, rx, ry]) => [x - rx * 0.12, y - ry * 0.5, rx * 0.74, ry * 0.5])} fill="lit" />
        <Soft items={LENSES.flatMap(([x, y, rx, ry]): Box[] => [[x - rx, y, rx * 0.3, ry * 0.7], [x + rx, y, rx * 0.34, ry * 0.7]])} fill="mid" opacity={0.8} />
      </g>
      <Drift dx={60} dur={11}>
        <Soft items={ROTOR} fill="mid" opacity={0.7} />
      </Drift>
      <Soft items={soft(WALL_CREST, 0, 0.2, 2.4, 1.5)} fill="mid" opacity={0.6} />
      {WALL_PATHS.map((d, k) => <path key={k} d={d} fill={def.url('fl-sky-wall')} />)}
      <Drift dx={16} dur={22}>
        <Soft items={soft(WALL_CREST, 0.2, 0.5, 1.7, 0.7)} fill="shade" opacity={0.35} />
        <Soft items={soft(WALL_CREST, 0, 0, 1.7, 0.8)} fill="mid" opacity={0.9} />
        <Soft items={soft(WALL_CREST, -0.2, -0.3, 1.2, 0.45)} fill="lit" />
      </Drift>
    </g>
  )
}

/* ------------------------------------------------------------- Inverno ------------------------------------------------------------- */

/*
 * Teto de estratocúmulos visto de baixo: rolos compridos e rasgados em fileiras que convergem para o horizonte, grossos no
 * alto (perto) e finos rente às serras (longe). De baixo se vê a barriga deles, escura, e entre um e outro a claridade que
 * passa. Os de longe vão primeiro: a barriga dos de perto pende por cima deles. Das barrigas maiores pendem as bolsas mais
 * escuras, carregadas de neve; em volta do clarão do sol os rolos afinam.
 */
const ROLLS = (() => {
  const rolls: string[] = []
  const sacks: Box[] = []
  const rims: Box[] = []
  for (let j = 21; j >= -1; j--) {
    const d = 1 + j * 0.2
    const y = HZ + 6 - 300 / d
    const len = 230 / d
    const h = 58 / d
    for (let x = -len * 0.6 + noise(j * 3.7 + 4000) * len * 0.4; x < W + len * 0.4; x += len * (0.5 + noise(j * 37 + x) * 0.4)) {
      const l = len * (0.7 + noise(j * 17 + x) * 0.6)
      const cy = y + (noise(j * 23 + x) - 0.5) * h * 1.2
      const t = h * (0.8 + noise(j * 19 + x) * 0.5) * Math.min(1, 0.45 + Math.hypot(x + l / 2 - SUN[3][0], (cy - SUN[3][1]) * 3) / 260)
      rolls.push(strip([x, x + l, cy, t], j * 97 + Math.round(x), 0.55, 10))
      if (noise(j * 29 + x) < 0.55) rims.push([x + l * 0.45, cy - t * 0.38, l * 0.28, t * 0.14])
      if (j < 9 && noise(j * 31 + x) < 0.5) sacks.push([x + l * (0.3 + noise(j * 41 + x) * 0.4), cy + t * 0.3, l * 0.16, t * 0.3])
    }
  }
  return { rolls, sacks, rims }
})()
// Massas largas e esfumadas, claras e escuras, por cima dos rolos: fundem as fileiras num teto só, de espessura desigual.
const MASSES = Array.from({ length: 16 }, (_, k): Box => [noise(k + 4800) * W, 10 + noise(k + 4801) ** 1.5 * 230, 170 + noise(k + 4802) * 190, 28 + noise(k + 4803) * 40])
/*
 * Faixas de nuvem de neve, mais escuras e baixas que o teto, de barriga rasgada, encostadas nas serras. Delas descem as
 * cortinas de neve, tortas pelo vento, que vão rareando até sumir.
 */
const SNOW_BANDS: Box[] = [[-80, 380, 150, 34], [800, 1340, 126, 30], [360, 700, 104, 20]]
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
      {ROLLS.rolls.map((d, k) => <path key={k} d={d} fill={def.url('fl-sky-roll')} />)}
      <Soft items={ROLLS.sacks} fill="belly" opacity={0.4} />
      <Soft items={ROLLS.rims} fill="rim" opacity={0.4} />
      <Soft items={MASSES.filter((_, k) => k % 2 === 0)} fill="belly" opacity={0.4} />
      <Soft items={MASSES.filter((_, k) => k % 2)} fill="rim" opacity={0.22} />
      {/* O sol atrás do teto: o clarão leitoso e o disco pálido, que mal fura o véu. */}
      <rect width={W} height={H} fill={def.url('fl-sky-glow')} opacity={0.7} />
      <circle cx={SUN[3][0]} cy={SUN[3][1]} r="26" fill={def.url('fl-sky-soft-rim')} />
      <circle cx={SUN[3][0]} cy={SUN[3][1]} r="8" fill="#FFFDF4" opacity={0.7} />
      <Soft items={[[SUN[3][0] - 10, SUN[3][1] + 3, 60, 8], [SUN[3][0] + 34, SUN[3][1] - 5, 44, 6]]} fill="rim" opacity={0.6} />
      <Drift dx={-26} dur={60}>
        <g className="fl-sky-breathe" style={vars({ '--dur': '11s', '--low': 0.55 })}>
          <Soft items={CURTAIN_VEILS} fill="snow" opacity={0.3} rot={10} />
          <path d={CURTAIN_STREAKS} fill="none" stroke={def.url('fl-sky-streak')} strokeWidth={2.4} strokeLinecap="round" opacity={0.5} />
        </g>
        <Soft items={soft(SNOW_PUFFS, 0, 0, 2.2, 1.2)} fill="snow" opacity={0.5} />
        <Soft items={soft(SNOW_PUFFS, 0.1, 0.4, 1.5, 0.6)} fill="belly" opacity={0.5} />
        <Soft items={soft(SNOW_PUFFS, -0.2, -0.5, 1.4, 0.5)} fill="rim" opacity={0.3} />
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
      {s === 2 && <rect width={W} height={H} fill={def.url('fl-sky-blush')} />}
      {s === 0 && <Spring />}
      {s === 1 && <Summer />}
      {s === 2 && <Autumn />}
      {s === 3 && <Winter />}
      {/* Bruma de distância por cima das nuvens baixas, rente às serras. */}
      <rect y="130" width={W} height="250" fill={def.url('fl-sky-haze')} opacity={s === 1 ? 0.6 : 0.85} />
      <Birds s={s} />
    </g>
  )
}
