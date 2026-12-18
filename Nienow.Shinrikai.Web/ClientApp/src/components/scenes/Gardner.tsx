import type { CSSProperties, ReactNode } from 'react'
import { add, blob, noise, num, polar, pt, samples, STILL, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * A fazenda de Nahum Gardner, nos morros a oeste de Arkham (lore em lore.ts), na noite em que a Cor foi embora, por onde
 * anda o dragão da Cor. Do fundo para a frente:
 *  - o céu da noite sem vento, com as nuvens baixas e paradas acesas por baixo pela Cor, a lua minguante e as estrelas
 *    (Sky); do degrau FADE_FROM em diante, algumas estrelas pegam a cor, uma por degrau, chamando-a de volta;
 *  - as serras cobertas de mata, com Arkham ao longe (os telhados de duas águas quebradas, as torres das igrejas e o
 *    Miskatonic brilhando no vale) e as luzes das fazendas vizinhas, que se apagam uma a uma (Hills);
 *  - a borda do mato que nenhum machado cortou, com as árvores que se mexem sem vento e, do WOODS_FROM em diante, a ponta
 *    de cada galho acesa (Woods);
 *  - a fazenda: a casa de frontão com a chaminé do meio, a água-furtada da Nabby, a ala da cozinha e o telheiro da lenha
 *    (Farmhouse), as moitas de lilás (Shrubs) e o cepo com o machado (Block); o poço de pedra com a picota, a vara de
 *    balanço do balde (Well); o celeiro com a cúpula (Barn), o chiqueiro (Hogs), o cocho (Trough), as vacas no pasto
 *    (Cows); o pomar (OrchardTree) e os muros de pedra solta (Walls);
 *  - mais perto, as macieiras grandes que arranham o céu, a charrete com o cavalo, a cerca de varas em zigue-zague, as
 *    abóboras enormes e amargas e os homens de lanterna que vieram com o Ammi (Near);
 *  - o chão da charneca, que acinzenta e racha, o riacho com os repolhos-gambás de cores erradas, as pedras e, junto do
 *    balde e da vara com que dragaram o poço, os ossos que saíram de lá (Ground); e, na frente, a névoa da Cor, a cinza
 *    que cai e, do FADE_FROM em diante, os ciscos de luz que sobem.
 * A luz é a da Cor (TINTS), que muda com o dragão: a cor sem nome até o degrau 11, febril do 12 ao 18 (quando ela
 * suga a terra com mais força) e pálida do 19 em diante, quando começa a ir embora. A fazenda seca junto (blightOf): a
 * madeira, a grama e as folhas acinzentam degrau a degrau, e várias coisas caem por degrau (n), sem repetir:
 *   3, 9, 15, 21: uma luz de fazenda vizinha se apaga;  3: o poço começa a brilhar, mais forte no 12 e em coluna no 19;
 *   4 e 18: uma macieira do pomar se desfaz em cinza;  15 e 21: uma das macieiras grandes;  5: o cavalo empina;
 *   10: ele foge e a charrete vira;  6: o telhado do celeiro cede;  14: o celeiro desaba;  7: as pontas dos galhos do
 *   pomar acendem;  8: um lanço do muro de pedra desmorona;  9: a água-furtada acende (a Nabby);  11: a chaminé cai;
 *   12: a charneca racha e as janelas acendem;  13: a vara do poço parte;  16: o mato acende;  17: o telhado da casa
 *   afunda;  20: a ala da cozinha desaba (e o machado cai do cepo);  16 e 22: uma vaca se desfaz em pó;  23: a boca
 *   do poço racha;  e os homens fogem, um a cada dois ou três degraus.
 * Derrotado (faixa 4), a Cor sobe para o céu e abre um furo redondo nas nuvens; a charneca fica cinza e parada.
 * Na isca, a fazenda saudável de junho de 1882 é desenhada com as mesmas peças (Farmhouse, Well, Barn, OrchardTree)
 * no lugar do meteorito (ver ColourDragon). As camadas correm em parallax (Layer).
 */
const W = 680
const STEPS = 24
const FARM = 258
const NEAR = 292
const INK = '#07060A'
const ASH = '#6E6B66'
const ASH_LIT = '#A8A49C'

/*
 * A Cor, que o dragão e a fazenda dividem (ColourDragon importa daqui): dois tons que se alternam sem parar (a e b, a
 * cor que não está no espectro), o miolo e o fundo. Sem nome até o degrau 11, febril do 12 ao 18 e pálida do 19 em
 * diante, quando ela começa a voltar para o céu.
 */
export type Tint = { a: string; b: string; core: string; deep: string }
export const TINTS: Tint[] = [
  { a: '#E27AF0', b: '#6FF2C6', core: '#FDF2FF', deep: '#2A1236' },
  { a: '#FF54C8', b: '#B6FF4E', core: '#FFFDEA', deep: '#36081F' },
  { a: '#CBB6FF', b: '#AEFFF0', core: '#FFFFFF', deep: '#12101C' },
]
export const FEVER_FROM = 12
export const FADE_FROM = 19
export const tintOf = (n: number) => TINTS[n >= FADE_FROM ? 2 : n >= FEVER_FROM ? 1 : 0]
// Quanto a fazenda já secou no degrau n (0 a 1): nada na isca, tudo na derrota.
export const blightOf = (n: number) => (n >= STEPS ? 1 : Math.max(0, Math.min(1, (n - 2) / 19)))
// Mistura das cores #RRGGBB a e b na fração f: o que acinzenta aos poucos.
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16))
export const tone = (a: string, b: string, f: number) => `#${rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * f).toString(16).padStart(2, '0')).join('')}`

const gone = (from: number, n: number) => from > 0 && from <= n
// O que acaba de cair neste degrau entra com o tranco (gardner-fall-in).
const fresh = (from: number, n: number) => (from === n ? 'gardner-fall-in' : undefined)
const vars = (v: Record<string, string | number>) => v as CSSProperties
const origin = ([x, y]: Pt) => `${num(x)}px ${num(y)}px`
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]
// Rachadura de a até b em k trechos que ziguezagueiam amp px.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number) => `M${samples(k).map((u, j) => pt(add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))).join('L')}`

/*
 * Galhada: o galho sai de root no ângulo deg (graus do SVG) com o comprimento len, torto, e se divide em dois a cada
 * nível até depth, cada vez mais curto. paths traz um traço por nível (do tronco às pontas), para cada um levar a sua
 * espessura; tips são as pontas, onde a Cor acende. Serve às árvores e aos chifres do dragão.
 */
export type Bough = { paths: string[]; tips: Pt[] }
export const boughs = (root: Pt, deg: number, len: number, depth: number, seed: number, spread = 28): Bough => {
  const paths = Array.from({ length: depth + 1 }, () => '')
  const tips: Pt[] = []
  const grow = (from: Pt, a: number, l: number, d: number, s: number) => {
    const bend = (noise(s) - 0.5) * 26
    const m = add(from, polar(l * 0.5, a + bend))
    const end = add(m, polar(l * 0.5, a - bend * 0.6))
    paths[depth - d] += `M${pt(from)}Q${pt(m)} ${pt(end)}`
    if (d === 0) {
      tips.push(end)
      return
    }
    const fork = spread * (0.7 + noise(s + 1) * 0.6)
    grow(end, a - fork, l * (0.62 + noise(s + 2) * 0.14), d - 1, s * 3 + 1)
    grow(end, a + fork * (0.6 + noise(s + 3) * 0.5), l * (0.58 + noise(s + 4) * 0.14), d - 1, s * 3 + 2)
  }
  grow(root, deg, len, depth, seed)
  return { paths, tips }
}
// A galhada desenhada: um traço por nível, da largura w no tronco afinando 40% por nível, com o lado aceso da lua.
export function BoughArt({ b, w, bark, lit }: { b: Bough; w: number; bark: string; lit?: string }) {
  return (
    <g fill="none" strokeLinecap="round">
      {b.paths.map((d, k) => <path key={k} d={d} stroke={bark} strokeWidth={num(Math.max(0.4, w * 0.6 ** k))} />)}
      {lit && b.paths.slice(0, 3).map((d, k) => <path key={k} d={d} stroke={lit} strokeWidth={num(Math.max(0.25, w * 0.6 ** k * 0.3))} opacity={0.35} transform="translate(-0.5 -0.5)" />)}
    </g>
  )
}

/*
 * O fogo da Cor na ponta de um galho, como no conto, em que cada ponta das árvores ardia: a chama em gota apontando
 * para cima, que tremula na base (gardner-flicker), com o halo; os tons da Cor se alternam de uma chama para a outra.
 */
export function Witchfire({ at: [x, y], size, tint, k }: { at: Pt; size: number; tint: Tint; k: number }) {
  const s = size
  return (
    <g>
      <circle cx={num(x)} cy={num(y - s)} r={num(s * 2.4)} fill={k % 2 ? tint.a : tint.b} opacity={0.18} />
      <g className={STILL ? undefined : 'gardner-flicker'} style={vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(k * 7 + 3) * 1.4)}s`, '--t': `${num(0.5 + noise(k * 7 + 4) * 0.5)}s` })}>
        <path d={`M${num(x)} ${num(y)}q${num(-s)} ${num(-s * 0.4)} ${num(-s * 0.4)} ${num(-s * 1.6)}q${num(s * 0.3)} ${num(-s * 0.6)} ${num(s * 0.4)} ${num(-s * 1.8)}q${num(s * 0.2)} ${num(s * 1.2)} ${num(s * 0.4)} ${num(s * 1.8)}q${num(s * 0.6)} ${num(s * 1.2)} ${num(-s * 0.4)} ${num(s * 1.6)}Z`} fill={k % 2 ? tint.a : tint.b} opacity={0.85} />
        <path d={`M${num(x)} ${num(y - s * 0.2)}q${num(-s * 0.4)} ${num(-s * 0.4)} 0 ${num(-s * 1.4)}q${num(s * 0.4)} ${num(s * 1)} 0 ${num(s * 1.4)}Z`} fill={tint.core} />
      </g>
    </g>
  )
}

// --- Céu ---

const STARS = Array.from({ length: 96 }, (_, k): [number, number, number, number] => [noise(k + 2100) * W, noise(k + 2110) * 150, 0.3 + noise(k + 2120) * 0.8, 0.3 + noise(k + 2130) * 0.6])
// Estrelas que pegam a cor, uma por degrau do FADE_FROM em diante: as irmãs dela, chamando-a de volta.
const CALLERS: [Pt, number][] = [[[120, 34], 19], [[262, 22], 20], [[512, 30], 21], [[380, 14], 22], [[646, 78], 23]]
const MOON: Pt = [598, 46]
const MOON_SHADE = `M${MOON[0] + 2} ${MOON[1] - 13}A13 13 0 0 1 ${MOON[0] + 2} ${MOON[1] + 13}A9 13 0 0 0 ${MOON[0] + 2} ${MOON[1] - 13}Z`
const CRATERS: [number, number, number][] = [[-5, -4, 2.4], [-2, 5, 1.8], [-8, 3, 1.2], [1, -7, 1.4]]
// Nuvens baixas e paradas (a noite não tem vento): o centro, a largura, a altura e a semente.
const CLOUDS: [Pt, number, number, number][] = [[[90, 62], 150, 22, 1], [[300, 40], 180, 18, 2], [[470, 78], 210, 24, 3], [[650, 50], 120, 16, 4], [[210, 106], 170, 14, 5], [[560, 122], 150, 12, 6], [[370, 128], 120, 10, 7]]
const cloud = ([cx, cy]: Pt, w: number, h: number, seed: number) =>
  Array.from({ length: 7 }, (_, k) => blob([cx + (k / 6 - 0.5) * w * 0.8, cy + (noise(seed * 40 + k) - 0.5) * h * 0.6 - Math.sin((k / 6) * Math.PI) * h * 0.4], w * (0.16 + noise(seed * 40 + k + 9) * 0.08), h * (0.5 + noise(seed * 40 + k + 18) * 0.3), seed * 40 + k, 0.4)).join('')
const CLOUD_PATHS = CLOUDS.map(([c, w, h, seed]) => cloud(c, w, h, seed))
// Os clarões febris dentro das nuvens (do FEVER_FROM em diante), como relâmpagos de calor, mas na cor: centro e atraso.
const FLARES: [Pt, number][] = [[[110, 60], 0], [[480, 74], 1.3], [[300, 38], 2.1], [[230, 104], 0.7]]
// Onde a Cor furou as nuvens ao subir, na derrota: em cima do dragão.
const HOLE: Pt = [420, 74]
const HOLE_STARS = Array.from({ length: 14 }, (_, k): Pt => add(HOLE, [(noise(k + 2200) - 0.5) * 70, (noise(k + 2210) - 0.5) * 40]))

function Sky({ n, tint, glow, lost }: { n: number; tint: Tint; glow: number; lost: boolean }) {
  const def = useDef()
  return (
    <g>
      <rect width={W} height={330} fill={def.url('gardner-sky')} />
      {/* O clarão da Cor sobre a fazenda, por baixo, que cresce com ela e some quando ela vai embora. */}
      <rect width={W} height={240} fill={def.url('gardner-cast')} opacity={glow} />
      {STARS.map(([x, y, r, o], k) => (
        <circle key={k} className={STILL || k % 3 ? undefined : 'gardner-twinkle'} cx={num(x)} cy={num(y)} r={num(r)} fill="#E4E0EC" opacity={o} style={vars({ '--d': `${num(-noise(k + 2140) * 4)}s` })} />
      ))}
      {CALLERS.filter(([, from]) => gone(from, n)).map(([[x, y], from], k) => (
        <g key={k} className={fresh(from, n)}>
          <circle cx={x} cy={y} r={7} fill={k % 2 ? tint.a : tint.b} opacity={0.25} />
          <path className={STILL ? undefined : 'gardner-pulse'} d={`M${x} ${y - 5}L${x + 1} ${y - 1}L${x + 5} ${y}L${x + 1} ${y + 1}L${x} ${y + 5}L${x - 1} ${y + 1}L${x - 5} ${y}L${x - 1} ${y - 1}Z`} fill={tint.core} style={vars({ transformOrigin: origin([x, y]), '--d': `${-k * 0.4}s` })} />
        </g>
      ))}
      {/* A lua minguante, apagada pela névoa, com os mares e o lado escuro. */}
      <circle cx={MOON[0]} cy={MOON[1]} r={34} fill={def.url('gardner-moon-halo')} />
      <circle cx={MOON[0]} cy={MOON[1]} r={13} fill="#C8C4B4" opacity={0.85} />
      {CRATERS.map(([dx, dy, r], k) => <circle key={k} cx={MOON[0] + dx} cy={MOON[1] + dy} r={r} fill="#9A968A" opacity={0.6} />)}
      <path d={MOON_SHADE} fill="#0A0810" opacity={0.85} />
      {CLOUD_PATHS.map((d, k) => (
        <g key={k} className={STILL ? undefined : 'gardner-cloud'} style={vars({ '--d': `${-k * 9}s` })}>
          <path d={d} fill={k % 2 ? tint.a : tint.b} opacity={0.15 + glow * 0.45} transform="translate(0 2.6)" />
          <path d={d} fill={def.url('gardner-cloud')} />
          <path d={d} fill="#0A0810" opacity={0.25} transform="translate(0 -3)" />
        </g>
      ))}
      {n >= FEVER_FROM && !lost && !STILL && FLARES.map(([[x, y], d], k) => (
        <ellipse key={k} className="gardner-flare" cx={x} cy={y} rx={40} ry={14} fill={def.url('gardner-glow')} style={vars({ '--d': `${-d}s` })} />
      ))}
      {lost && (
        <g className="gardner-hole">
          <ellipse cx={HOLE[0]} cy={HOLE[1]} rx={46} ry={28} fill="#0A0A14" />
          {HOLE_STARS.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.6} fill="#FFFFFF" opacity={0.8} />)}
          <ellipse cx={HOLE[0]} cy={HOLE[1]} rx={46} ry={28} fill="none" stroke={tint.core} strokeWidth={2.4} opacity={0.5} />
          <ellipse cx={HOLE[0]} cy={HOLE[1]} rx={52} ry={32} fill="none" stroke={tint.a} strokeWidth={4} opacity={0.2} />
          <ellipse className={STILL ? undefined : 'gardner-ripple'} cx={HOLE[0]} cy={HOLE[1]} rx={50} ry={30} fill="none" stroke={tint.b} strokeWidth={1.2} style={vars({ transformOrigin: origin(HOLE) })} />
        </g>
      )}
    </g>
  )
}

// --- Serras e Arkham ---

// Serra de x 0 a W, fechada por baixo até y 330, com as pontas na mesma altura (a emenda das cópias não aparece) e a
// franja de copas por cima: bicos de pinheiro e cocurutos.
const range = (y: number, amp: number, seed: number, step = 6) => {
  const k = W / step
  const top = samples(k).map((u, i): Pt => [u * W, y - Math.sin(u * Math.PI * 2 + seed) * amp - Math.sin(u * Math.PI * 6 + seed * 2) * amp * 0.3 - (i === 0 || i === k ? 0 : noise(seed * 50 + i) * 4 + (i % 3 === 0 ? 3 : 0))])
  return `M0 330L${top.map(pt).join('L')}L${W} 330Z`
}
const RANGE_FAR = range(170, 14, 1.3)
const RANGE_MID = range(188, 10, 2.6, 5)
const RANGE_NEAR = range(206, 7, 4.1, 4)
// Arkham no vale: telhados de duas águas quebradas (gambrel), as torres das igrejas e as janelas acesas.
const ARKHAM = 470
const GAMBRELS: [number, number, number][] = [[0, 8, 7], [9, 10, 9], [21, 7, 6], [30, 12, 8], [44, 9, 7], [55, 8, 10], [66, 11, 7], [79, 7, 6]]
const gambrel = (x: number, w: number, h: number) => {
  const [b, x0] = [196, ARKHAM + x]
  return `M${x0} ${b}V${b - h}L${num(x0 + w * 0.15)} ${num(b - h - 3)}L${num(x0 + w * 0.5)} ${num(b - h - 5)}L${num(x0 + w * 0.85)} ${num(b - h - 3)}L${x0 + w} ${b - h}V${b}Z`
}
const ARKHAM_ROOFS = GAMBRELS.map(([x, w, h]) => gambrel(x, w, h)).join('')
const STEEPLES: [number, number][] = [[ARKHAM + 18, 34], [ARKHAM + 60, 28]]
const ARKHAM_LIGHTS = Array.from({ length: 12 }, (_, k): Pt => [ARKHAM + 3 + noise(k + 2300) * 84, 186 + noise(k + 2310) * 8])
const RIVER = `M${ARKHAM - 60} 204Q${ARKHAM - 20} 198 ${ARKHAM + 10} 201T${ARKHAM + 90} 199T${ARKHAM + 160} 203`
// As luzes das fazendas vizinhas nos morros, que se apagam uma a uma: ninguém mais quer ver o lugar dos Gardner.
const NEIGHBOURS: [Pt, number][] = [[[60, 178], 3], [[214, 186], 9], [[352, 176], 15], [[628, 190], 21]]

function Hills({ n, tint, glow }: { n: number; tint: Tint; glow: number }) {
  const def = useDef()
  return (
    <g>
      <path d={RANGE_FAR} fill={def.url('gardner-hill-far')} />
      <path d={RANGE_FAR} fill={tint.a} opacity={glow * 0.08} />
      <path d={ARKHAM_ROOFS} fill="#0E0C14" />
      {STEEPLES.map(([x, h], k) => (
        <g key={k}>
          <path d={`M${x - 3} 196V${196 - h * 0.55}H${x + 3}V196Z`} fill="#0E0C14" />
          <path d={`M${x - 3} ${196 - h * 0.55}L${x} ${196 - h}L${x + 3} ${196 - h * 0.55}Z`} fill="#0E0C14" />
          <path d={`M${x - 1.2} ${num(196 - h * 0.45)}h2.4v2.4h-2.4Z`} fill="#3A3428" />
        </g>
      ))}
      {ARKHAM_LIGHTS.map(([x, y], k) => <rect key={k} className={STILL || k % 4 ? undefined : 'gardner-twinkle'} x={num(x)} y={num(y)} width={0.9} height={0.9} fill="#E8C87A" opacity={0.6} style={vars({ '--d': `${-k * 0.7}s`, '--t': '5s' })} />)}
      <path d={RANGE_MID} fill={def.url('gardner-hill-mid')} />
      <path d={RIVER} fill="none" stroke="#8A88A0" strokeWidth={1.2} opacity={0.35} />
      <path d={RIVER} fill="none" stroke={tint.b} strokeWidth={0.5} opacity={glow * 0.3} />
      {NEIGHBOURS.map(([[x, y], from], k) => !gone(from, n) && (
        <g key={k}>
          <circle cx={x} cy={y} r={4} fill="#E8B060" opacity={0.15} />
          <rect x={x - 0.8} y={y - 0.8} width={1.6} height={1.6} fill="#F0C878" />
        </g>
      ))}
      {NEIGHBOURS.filter(([, from]) => from === n).map(([[x, y]], k) => <circle key={k} className="gardner-out" cx={x} cy={y} r={3} fill="#F0C878" />)}
      <path d={RANGE_NEAR} fill={def.url('gardner-hill-near')} />
    </g>
  )
}

// --- O mato ---

/*
 * A borda do mato atrás da fazenda: pinheiros escuros em camadas e árvores peladas de galhos tortos. As peladas se mexem
 * sem vento (gardner-claw), como no conto, e do WOODS_FROM em diante cada ponta acende. Na isca (leafy), o mato de junho:
 * as copas cheias nas pontas, os pinheiros verdes e o lado do poente aceso.
 */
const WOODS_FROM = 16
const WOODS = 234
type Wild = { x: number; h: number; pine: boolean; seed: number }
const WILDS: Wild[] = Array.from({ length: 30 }, (_, k) => ({ x: k * (W / 30) + noise(k + 2400) * 14, h: 26 + noise(k + 2410) * 30, pine: noise(k + 2420) > 0.45, seed: 2430 + k }))
const pine = ({ x, h }: Wild) => [0, 1, 2, 3].map((k) => {
  const [top, w] = [WOODS - h + k * h * 0.2, h * (0.14 + k * 0.07)]
  return `M${num(x)} ${num(top)}L${num(x + w)} ${num(top + h * 0.32)}L${num(x - w)} ${num(top + h * 0.32)}Z`
}).join('') + `M${num(x - 1.2)} ${WOODS}V${num(WOODS - h * 0.2)}h2.4V${WOODS}Z`
const BARE = WILDS.filter((t) => !t.pine).map((t) => ({ t, b: boughs([t.x, WOODS - t.h * 0.35], -90 + (noise(t.seed) - 0.5) * 16, t.h * 0.62, 3, t.seed, 26) }))
const PINES = WILDS.filter((t) => t.pine).map(pine).join('')
const WOODS_FLOOR = `M0 ${WOODS - 2}${samples(16).map((u, k) => `L${num(u * W)} ${num(WOODS - 2 - (k === 0 || k === 16 ? 0 : noise(k + 2480) * 4))}`).join('')}L${W} 330H0Z`

// As copas de junho: um tufo em cada ponta, de raio pela altura da árvore, que se juntam numa copa só.
const CANOPIES = BARE.map(({ t, b }) => b.tips.map((p, j): [Pt, number, number] => [add(p, [0, 2]), t.h * (0.09 + noise(t.seed + j + 30) * 0.05), t.seed * 7 + j]))

function Woods({ n, tint, leafy }: { n: number; tint: Tint; leafy?: boolean }) {
  const lit = gone(WOODS_FROM, n) && n < STEPS
  const bark = leafy ? '#1E1A16' : '#0E0C12'
  return (
    <g>
      <path d={WOODS_FLOOR} fill={leafy ? '#1A2216' : '#0A090E'} />
      <path d={PINES} fill={leafy ? '#18241C' : '#0C0B12'} />
      {leafy && <path d={PINES} fill="#F8B06A" opacity={0.06} transform="translate(0.8 0)" />}
      {BARE.map(({ t, b }, k) => (
        <g key={k}>
          <path d={`M${num(t.x - 1.6)} ${WOODS}Q${num(t.x - 0.6)} ${num(WOODS - t.h * 0.2)} ${num(t.x)} ${num(WOODS - t.h * 0.36)}Q${num(t.x + 0.6)} ${num(WOODS - t.h * 0.2)} ${num(t.x + 1.6)} ${WOODS}Z`} fill={bark} />
          <g className={STILL || leafy || n < 3 ? undefined : 'gardner-claw'} style={vars({ transformOrigin: origin([t.x, WOODS - t.h * 0.35]), '--d': `${num(-noise(t.seed + 1) * 3)}s`, '--a': `${num(1.5 + noise(t.seed + 2) * 2)}deg` })}>
            <BoughArt b={b} w={1.6} bark={bark} />
            {leafy && CANOPIES[k].map(([c, r, seed], j) => (
              <g key={j}>
                <path d={blob(c, r * 1.3, r, seed, 0.55)} fill={j % 2 ? '#24361E' : '#2C4024'} />
                <path d={blob(add(c, [r * 0.3, -r * 0.3]), r * 0.7, r * 0.5, seed + 1, 0.5)} fill="#5A6A34" opacity={0.45} />
              </g>
            ))}
            {lit && b.tips.filter((_, j) => j % 3 === 0).map((p, j) => <Witchfire key={j} at={p} size={0.7} tint={tint} k={k + j} />)}
          </g>
        </g>
      ))}
      {lit && <rect className={fresh(WOODS_FROM, n)} y={WOODS - 60} width={W} height={60} fill={tint.a} opacity={0.06} />}
    </g>
  )
}

// --- A casa ---

/*
 * A casa dos Gardner, vista de quina: a empena da frente (o frontão), com a água-furtada da Nabby no alto, as janelas de
 * seis por seis vidros e as tábuas de costado; a parede do lado, com a porta e o telhado comprido por cima; a chaminé
 * grande no meio do telhado; a ala da cozinha nos fundos, mais baixa, e o telheiro da lenha. A madeira acinzenta com
 * blight. A água-furtada acende no ATTIC (a Nabby trancada lá em cima), as outras janelas no LIT_FROM, a chaminé cai no
 * CHIMNEY_FALL, o telhado afunda no ROOF_CAVE e a ala desaba no ELL_FALL.
 */
const ATTIC = 9
const LIT_FROM = 12
const CHIMNEY_FALL = 11
const ROOF_CAVE = 17
const ELL_FALL = 20
const FRONT: Pt[] = [[80, 258], [80, 200], [109, 166], [138, 200], [138, 258]]
const SIDE: Pt[] = [[138, 200], [200, 195], [200, 253], [138, 258]]
const ROOF: Pt[] = [[105, 163], [142, 203], [204, 198], [168, 159]]
const ROOF_SAGGED: Pt[] = [[105, 163], [142, 203], [204, 198], [168, 159], [150, 166], [134, 171]]
const RIDGE = 'M105 163L168 159'
// As tábuas de costado: na frente, retas; do lado, seguindo a parede que recua.
const CLAPS_FRONT = samples(19).slice(1).map((u) => `M80 ${num(200 + u * 58)}H138`).join('')
const CLAPS_SIDE = samples(19).slice(1).map((u) => `M138 ${num(200 + u * 58)}L200 ${num(195 + u * 58)}`).join('')
const SHINGLES = samples(9).slice(1, -1).map((u) => {
  const [a, b] = [mid(ROOF[0], ROOF[1], u), mid(ROOF[3], ROOF[2], u)]
  return `M${pt(a)}L${pt(b)}`
}).join('')
const SHINGLE_TICKS = samples(9).slice(1, -1).flatMap((u, j) => samples(14).slice(1, -1).map((v) => {
  const p = mid(mid(ROOF[0], ROOF[1], u), mid(ROOF[3], ROOF[2], u), v + (j % 2) * 0.03)
  return `M${pt(p)}l1.4 -3.6`
})).join('')
const CHIMNEY: Pt[] = [[132, 162], [132, 142], [144, 141], [144, 161]]
const CHIMNEY_STUB: Pt[] = [[132, 162], [132, 153], [135, 151], [138, 154], [141, 150], [144, 152], [144, 161]]
const BRICKS = [146, 150, 154, 158].map((y, k) => `M132 ${y}H144M${135 + (k % 2) * 3} ${y}v4M${141 - (k % 2) * 3} ${y}v4`).join('')
const FALLEN_BRICKS: [Pt, number][] = [[[150, 170], 20], [[158, 178], -30], [[176, 186], 50], [[188, 194], 10], [[164, 250], 80], [[172, 256], -20]]
const ROOF_HOLE = 'M140 178Q150 172 164 176Q172 184 164 190Q150 194 142 188Q136 184 140 178Z'
const RAFTERS = 'M142 180L156 168M150 186L164 172M158 190L170 176M144 186L138 196'
// Janela: o caixilho, a vidraça escura (ou acesa) e os pinázios de seis por seis; skew inclina a do lado.
type Win = [number, number, number, number, number]
const WINS: Win[] = [[88, 206, 10, 14, 0], [120, 206, 10, 14, 0], [88, 230, 10, 14, 0], [120, 230, 10, 14, 0], [148, 210, 9, 13, -0.08], [184, 207, 9, 13, -0.08], [148, 232, 9, 13, -0.08], [184, 229, 9, 13, -0.08]]
const ATTIC_WIN: Win = [104, 180, 10, 10, 0]
const DOOR: Pt[] = [[164, 256], [164, 228], [174, 227], [174, 255]]
const ELL: Pt[] = [[200, 216], [242, 213], [242, 252], [200, 254]]
const ELL_ROOF: Pt[] = [[196, 218], [206, 200], [242, 198], [246, 215]]
const SHED: Pt[] = [[242, 230], [266, 228], [266, 251], [242, 252]]
const LOGS = Array.from({ length: 12 }, (_, k): Pt => [246 + (k % 4) * 5 + (Math.floor(k / 4) % 2) * 2.4, 248 - Math.floor(k / 4) * 4.6])

function Window({ w: [x, y, wd, h, skew], glass, glow }: { w: Win; glass: string; glow?: string }) {
  const tl: Pt = [x, y]
  const p = (u: number, v: number): Pt => [x + u * wd, y + v * h + u * wd * skew * 10]
  const frame = poly([p(0, 0), p(1, 0), p(1, 1), p(0, 1)])
  return (
    <g>
      <path d={frame} fill={glass} stroke="#16121A" strokeWidth={1.4} />
      {glow && <path d={frame} fill={glow} opacity={0.7} />}
      <path d={`M${pt(p(0.5, 0))}L${pt(p(0.5, 1))}M${pt(p(0, 0.5))}L${pt(p(1, 0.5))}M${pt(p(0.25, 0))}L${pt(p(0.25, 1))}M${pt(p(0.75, 0))}L${pt(p(0.75, 1))}`} stroke="#16121A" strokeWidth={0.5} />
      <path d={`M${pt(add(tl, [-1, -1.6]))}L${pt(add(p(1, 0), [1, -1.6]))}`} stroke="#16121A" strokeWidth={1.2} />
      <path d={`M${pt(add(p(0, 1), [-1, 1.2]))}L${pt(add(p(1, 1), [1, 1.2]))}`} stroke="#16121A" strokeWidth={1} />
    </g>
  )
}

export function Farmhouse({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const def = useDef()
  const wood = tone('#56463A', ASH, blight)
  const side = tone('#40342C', '#55524E', blight)
  const roof = tone('#2C2622', '#4A4844', blight)
  const brick = tone('#5A2E24', '#5C5854', blight)
  const glass = tone('#14161E', '#1C1A20', blight)
  const caved = gone(ROOF_CAVE, n)
  const attic = gone(ATTIC, n) && n < STEPS
  return (
    <g>
      {/* O telheiro da lenha e a ala da cozinha, nos fundos. */}
      <path d={poly(SHED)} fill={side} stroke={INK} strokeWidth={0.6} />
      <path d="M242 232L266 229L266 236L242 238Z" fill="#0A080C" opacity={0.8} />
      {LOGS.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={2.1} fill={tone('#6A5440', ASH_LIT, blight)} stroke={INK} strokeWidth={0.4} />)}
      <path d="M240 231L268 227L268 225L240 229Z" fill={roof} />
      <g className={gone(ELL_FALL, n) ? fresh(ELL_FALL, n) : undefined} transform={gone(ELL_FALL, n) ? 'rotate(9 242 252) translate(0 14) scale(1 0.7)' : undefined}>
        <path d={poly(ELL)} fill={side} stroke={INK} strokeWidth={0.6} />
        <path d={samples(10).slice(1).map((u) => `M200 ${num(216 + u * 38)}L242 ${num(213 + u * 39)}`).join('')} stroke={INK} strokeWidth={0.4} opacity={0.4} />
        <Window w={[212, 224, 9, 11, -0.06]} glass={glass} glow={gone(LIT_FROM, n) && n < STEPS ? def.url('gardner-window') : undefined} />
        <path d={poly(ELL_ROOF)} fill={roof} stroke={INK} strokeWidth={0.6} />
        <path d="M206 200L242 198" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.3} />
        <path d="M222 200V191h5V199Z" fill={brick} stroke={INK} strokeWidth={0.4} />
      </g>
      {gone(ELL_FALL, n) && <path className={fresh(ELL_FALL, n)} d="M198 254L246 252L240 246L222 248L206 244Z" fill={roof} stroke={INK} strokeWidth={0.5} />}
      {/* A parede do lado, com a porta e as janelas. */}
      <path d={poly(SIDE)} fill={side} stroke={INK} strokeWidth={0.7} />
      <path d={CLAPS_SIDE} stroke={INK} strokeWidth={0.45} opacity={0.45} />
      <path d={poly(DOOR)} fill="#120E10" stroke={INK} strokeWidth={0.8} />
      {n >= LIT_FROM && n < STEPS && <path d="M165 255L165 229L168 228L168 255Z" fill={tint.a} opacity={0.5} />}
      <path d="M162 227L176 225.6" stroke={wood} strokeWidth={2} />
      <path d="M161 258L177 256.4L178 259L160 260Z" fill={tone('#4A4844', ASH, blight)} />
      {/* A frente, com as janelas, o frontão e a água-furtada. */}
      <path d={poly(FRONT)} fill={wood} stroke={INK} strokeWidth={0.7} />
      <path d={CLAPS_FRONT} stroke={INK} strokeWidth={0.45} opacity={0.4} />
      <path d={CLAPS_FRONT} stroke={ASH_LIT} strokeWidth={0.3} opacity={0.15} transform="translate(0 0.8)" />
      <path d="M80 200L109 166L138 200" fill="none" stroke={tone('#6A5A4A', ASH_LIT, blight)} strokeWidth={2.2} strokeLinejoin="round" />
      {WINS.map((w, k) => <Window key={k} w={w} glass={glass} glow={gone(LIT_FROM, n) && n < STEPS && k % 3 !== 1 ? def.url('gardner-window') : undefined} />)}
      <Window w={ATTIC_WIN} glass={glass} glow={attic ? def.url('gardner-window') : undefined} />
      {attic && (
        <g className={fresh(ATTIC, n)}>
          <circle className={STILL ? undefined : 'gardner-pulse'} cx={109} cy={185} r={14} fill={def.url('gardner-glow')} style={vars({ transformOrigin: '109px 185px' })} />
          {/* A sombra dela passando na água-furtada, de um lado para o outro. */}
          <path className={STILL ? undefined : 'gardner-pace'} d="M106 190v-6q0 -2.4 1.6 -2.4q1.6 0 1.6 2.4v6Z" fill="#0A0610" opacity={0.85} />
        </g>
      )}
      {/* O telhado comprido, com as fiadas de telhas de madeira e a cumeeira. */}
      <path d={poly(caved ? ROOF_SAGGED : ROOF)} fill={roof} stroke={INK} strokeWidth={0.7} />
      <g clipPath={def.url('gardner-roof-clip')}>
        <clipPath id={def.id('gardner-roof-clip')}><path d={poly(caved ? ROOF_SAGGED : ROOF)} /></clipPath>
        <path d={SHINGLES} stroke={INK} strokeWidth={0.6} opacity={0.5} />
        <path d={SHINGLE_TICKS} stroke={INK} strokeWidth={0.35} opacity={0.4} />
        <path d={SHINGLES} stroke={ASH_LIT} strokeWidth={0.3} opacity={0.12} transform="translate(0 -0.8)" />
      </g>
      <path d={RIDGE} stroke={ASH_LIT} strokeWidth={0.8} opacity={0.3} />
      {caved && (
        <g className={fresh(ROOF_CAVE, n)}>
          <path d={ROOF_HOLE} fill="#08060C" />
          <path d={ROOF_HOLE} fill={tint.a} opacity={0.35} />
          <path d={RAFTERS} stroke={tone('#4A3A2E', ASH, blight)} strokeWidth={1.4} strokeLinecap="round" />
          {n < STEPS && <circle className={STILL ? undefined : 'gardner-pulse'} cx={152} cy={182} r={10} fill={def.url('gardner-glow')} style={vars({ transformOrigin: '152px 182px', '--d': '-0.6s' })} />}
        </g>
      )}
      {/* A chaminé grande do meio, de tijolo, que cai no CHIMNEY_FALL. */}
      <path d={poly(gone(CHIMNEY_FALL, n) ? CHIMNEY_STUB : CHIMNEY)} fill={brick} stroke={INK} strokeWidth={0.6} />
      {!gone(CHIMNEY_FALL, n) && <path d={BRICKS} stroke={INK} strokeWidth={0.35} opacity={0.5} />}
      {!gone(CHIMNEY_FALL, n) && <path d="M130.5 142h15v-2.4h-15Z" fill={tone('#4A2620', '#4E4A46', blight)} stroke={INK} strokeWidth={0.4} />}
      {gone(CHIMNEY_FALL, n) && FALLEN_BRICKS.map(([[x, y], turn], k) => (
        <path key={k} className={fresh(CHIMNEY_FALL, n)} d={`M${x - 2.4} ${y - 1.2}h4.8v2.4h-4.8Z`} fill={brick} stroke={INK} strokeWidth={0.35} transform={`rotate(${turn} ${x} ${y})`} />
      ))}
      <path d="M78 258H140L200 253" fill="none" stroke={INK} strokeWidth={1.2} opacity={0.6} />
    </g>
  )
}

// --- O celeiro ---

/*
 * O celeiro, de quina como a casa: a frente de tábuas em pé com as portas grandes de correr e a do palheiro, o lado e o
 * telhado com a cúpula de ventilação. O telhado cede no BARN_SAG e o celeiro desaba no BARN_FALL: a cumeeira parte, o
 * lado tomba, a cúpula cai no chão e as tábuas se espalham.
 */
const BARN_SAG = 6
const BARN_FALL = 14
const BARN_FRONT: Pt[] = [[478, 258], [478, 204], [535, 164], [592, 204], [592, 258]]
const BARN_SIDE: Pt[] = [[592, 204], [644, 198], [644, 254], [592, 258]]
const BARN_ROOF: Pt[] = [[531, 161], [597, 207], [648, 201], [584, 156]]
const BARN_ROOF_SAG: Pt[] = [[531, 161], [597, 207], [648, 201], [584, 156], [566, 164], [550, 166]]
const BARN_WRECK: Pt[] = [[478, 258], [478, 214], [502, 196], [512, 204], [522, 186], [534, 196], [546, 190], [560, 206], [574, 202], [592, 216], [592, 258]]
const BARN_BOARDS = samples(16).slice(1, -1).map((u) => `M${num(478 + u * 114)} ${num(Math.max(204 - (1 - Math.abs(u - 0.5) * 2) * 40, 160))}V258`).join('')
const BARN_DOORS = 'M508 258V214H535V258ZM535 258V214H562V258Z'
const BARN_BRACES = 'M508 214L535 258M535 214L508 258M535 214L562 258M562 214L535 258'
const LOFT = 'M527 198V182H543V198Z'
const CUPOLA = 'M552 158V146H566V156Z'
const CUPOLA_ROOF = 'M550 147L559 138L568 147Z'
const PLANKS: [Pt, number, number][] = [[[600, 256], 40, 30], [[612, 254], -20, 22], [[630, 257], 10, 34], [[586, 252], 60, 18]]

export function Barn({ n, blight }: { n: number; blight: number }) {
  const def = useDef()
  const red = tone('#4A2420', ASH, blight)
  const dark = tone('#341A18', '#4E4C48', blight)
  const roof = tone('#2A2626', '#484642', blight)
  const fallen = gone(BARN_FALL, n)
  return (
    <g>
      {!fallen && <path d={poly(BARN_SIDE)} fill={dark} stroke={INK} strokeWidth={0.7} />}
      {!fallen && <path d={samples(10).slice(1, -1).map((u) => `M${num(592 + u * 52)} ${num(204 - u * 6)}V${num(258 - u * 4)}`).join('')} stroke={INK} strokeWidth={0.4} opacity={0.5} />}
      {!fallen && (
        <g className={fresh(BARN_SAG, n)}>
          <path d={poly(gone(BARN_SAG, n) ? BARN_ROOF_SAG : BARN_ROOF)} fill={roof} stroke={INK} strokeWidth={0.7} />
          <path d="M531 161L584 156" stroke={ASH_LIT} strokeWidth={0.7} opacity={0.3} />
          <path d={CUPOLA} fill={red} stroke={INK} strokeWidth={0.5} />
          <path d="M555 154v-5h3v5ZM560 154v-5h3v5Z" fill="#0A080C" />
          <path d={CUPOLA_ROOF} fill={roof} stroke={INK} strokeWidth={0.5} />
          <path d="M559 138V132M556 133h6" stroke={tone('#6A5A3A', ASH_LIT, blight)} strokeWidth={0.6} />
          <Vane n={n} blight={blight} />
        </g>
      )}
      <path d={poly(fallen ? BARN_WRECK : BARN_FRONT)} fill={red} stroke={INK} strokeWidth={0.7} className={fresh(BARN_FALL, n)} />
      <g clipPath={def.url('gardner-barn-clip')}>
        <clipPath id={def.id('gardner-barn-clip')}><path d={poly(fallen ? BARN_WRECK : BARN_FRONT)} /></clipPath>
        <path d={BARN_BOARDS} stroke={INK} strokeWidth={0.5} opacity={0.5} />
        <path d={BARN_BOARDS} stroke={ASH_LIT} strokeWidth={0.25} opacity={0.12} transform="translate(0.8 0)" />
      </g>
      {!fallen && <path d="M478 204L535 164L592 204" fill="none" stroke={tone('#8A7A6A', ASH_LIT, blight)} strokeWidth={1.6} strokeLinejoin="round" opacity={0.7} />}
      <path d={BARN_DOORS} fill={dark} stroke={INK} strokeWidth={0.7} />
      <path d={BARN_BRACES} stroke={tone('#8A7A6A', ASH_LIT, blight)} strokeWidth={1} opacity={0.6} />
      <path d="M504 212H566" stroke={INK} strokeWidth={1.4} />
      {!fallen && <path d={LOFT} fill="#0A080C" stroke={tone('#8A7A6A', ASH_LIT, blight)} strokeWidth={0.8} />}
      {!fallen && <path d="M531 196q2 -6 5 -3q3 -4 4 3" fill="none" stroke={tone('#8A7A40', ASH, blight)} strokeWidth={0.8} />}
      {fallen && (
        <g className={fresh(BARN_FALL, n)}>
          <path d="M590 258L650 256L644 244L620 240L600 246Z" fill={roof} stroke={INK} strokeWidth={0.6} />
          <g transform="translate(626 246) rotate(-28)">
            <path d="M-7 4V-8H7V2Z" fill={red} stroke={INK} strokeWidth={0.5} />
            <path d="M-9 -7L0 -16L9 -7Z" fill={roof} stroke={INK} strokeWidth={0.5} />
          </g>
          {PLANKS.map(([[x, y], turn, len], k) => <path key={k} d={`M${x} ${y}h${len}v2.6h${-len}Z`} fill={k % 2 ? red : dark} stroke={INK} strokeWidth={0.4} transform={`rotate(${turn} ${x} ${y})`} />)}
          <path d="M486 236L520 196M560 206L588 238" stroke={tone('#5A4A3A', ASH, blight)} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

// --- O poço ---

/*
 * O poço da frente, onde a Cor se escondeu: o bocal de pedra seca com a boca escura e a picota, a vara de balanço do
 * balde (a ponta do balde no alto, o contrapeso de pedra embaixo), presa na forquilha do esteio. Do degrau 3 em diante a
 * boca brilha, mais no LIT_FROM; do FADE_FROM em diante sobe dela a coluna da Cor. A vara parte no SWEEP_SNAP e o bocal
 * racha no CURB_CRACK. Exportado: na isca, o poço de junho de 1882, ainda limpo.
 */
const SWEEP_SNAP = 13
const CURB_CRACK = 23
export const WELL: Pt = [300, 246]
const CURB = 'M286 246V258Q300 262 314 258V246Z'
const CURB_STONES = Array.from({ length: 14 }, (_, k): [Pt, number] => [[288.5 + (k % 5) * 5.6 + (Math.floor(k / 5) % 2) * 2.8, 249 + Math.floor(k / 5) * 3.8], 2.4 + noise(k + 2500) * 0.6])
const SWEEP_POST = 'M334 258L336 200L332 194M336 200L340 194'
const SWEEP_TIP: Pt = [276, 178]
const SWEEP_PIVOT: Pt = [336, 197]
const SWEEP_BUTT: Pt = [380, 214]
const CURB_CRACK_PATH = crack([296, 244], [302, 260], 4, 3, 2520)

export function Well({ n, blight, tint, rope = true }: { n: number; blight: number; tint: Tint; rope?: boolean }) {
  const def = useDef()
  const stone = tone('#4A4844', '#6A6864', blight)
  const wood = tone('#4A3A2A', ASH, blight)
  const snapped = gone(SWEEP_SNAP, n)
  const glow = n >= 3 && n < STEPS ? (n >= LIT_FROM ? 1 : 0.5) : 0
  return (
    <g>
      {gone(FADE_FROM, n) && n < STEPS && (
        <g className={fresh(FADE_FROM, n)}>
          <path className={STILL ? undefined : 'gardner-beam'} d="M292 246L282 -10H318L308 246Z" fill={def.url('gardner-beam')} style={vars({ transformOrigin: '300px 246px' })} />
          {!STILL && [0, 1, 2, 3, 4].map((k) => <circle key={k} className="gardner-ascend" cx={296 + k * 2} cy={240} r={1.4} fill={k % 2 ? tint.a : tint.b} style={vars({ '--d': `${-k * 0.6}s` })} />)}
        </g>
      )}
      {/* O esteio com a forquilha e a vara de balanço, inteira ou partida. */}
      <path d={SWEEP_POST} fill="none" stroke={wood} strokeWidth={3} strokeLinecap="round" />
      <path d={SWEEP_POST} fill="none" stroke={ASH_LIT} strokeWidth={0.6} opacity={0.2} transform="translate(-0.8 0)" />
      {!snapped ? (
        <g>
          <path d={`M${pt(SWEEP_TIP)}L${pt(SWEEP_BUTT)}`} stroke={wood} strokeWidth={2.2} strokeLinecap="round" />
          {rope && <path d={`M${pt(SWEEP_TIP)}Q${SWEEP_TIP[0] + 4} 210 ${WELL[0] - 4} 232`} fill="none" stroke="#1A1612" strokeWidth={0.6} />}
          {rope && <path d={`M${WELL[0] - 8} 232h8l-1 7h-6Z`} fill={wood} stroke={INK} strokeWidth={0.5} />}
          <path d={`M${SWEEP_BUTT[0] - 3} ${SWEEP_BUTT[1]}q3 -5 8 -2q2 5 -3 7q-5 0 -5 -5Z`} fill={stone} stroke={INK} strokeWidth={0.5} />
        </g>
      ) : (
        <g className={fresh(SWEEP_SNAP, n)}>
          <path d={`M${pt(SWEEP_PIVOT)}L${pt(SWEEP_BUTT)}`} stroke={wood} strokeWidth={2.2} strokeLinecap="round" />
          <path d={`M${SWEEP_BUTT[0] - 3} ${SWEEP_BUTT[1]}q3 -5 8 -2q2 5 -3 7q-5 0 -5 -5Z`} fill={stone} stroke={INK} strokeWidth={0.5} />
          <path d={`M${pt(SWEEP_PIVOT)}l-6 2l2 -4l-4 -1`} fill="none" stroke={wood} strokeWidth={1.6} strokeLinecap="round" />
          <path d="M260 262L324 258" stroke={wood} strokeWidth={2} strokeLinecap="round" />
          <path d="M318 262h8l-1 6h-6Z" fill={wood} stroke={INK} strokeWidth={0.5} transform="rotate(30 322 264)" />
        </g>
      )}
      {/* O bocal de pedra seca. */}
      <path d={CURB} fill={stone} stroke={INK} strokeWidth={0.7} />
      {CURB_STONES.map(([[x, y], r], k) => <path key={k} d={blob([x, y], r, r * 0.7, 2530 + k, 0.4)} fill={k % 3 ? tone('#56544E', '#7A7872', blight) : tone('#3E3C38', '#5E5C58', blight)} stroke={INK} strokeWidth={0.35} />)}
      <ellipse cx={WELL[0]} cy={WELL[1]} rx={14} ry={3.6} fill={stone} stroke={INK} strokeWidth={0.6} />
      <ellipse cx={WELL[0]} cy={WELL[1]} rx={10.5} ry={2.4} fill="#050408" />
      {glow > 0 && (
        <g>
          <ellipse cx={WELL[0]} cy={WELL[1]} rx={10.5} ry={2.4} fill={tint.a} opacity={0.5 * glow} />
          <ellipse className={STILL ? undefined : 'gardner-pulse'} cx={WELL[0]} cy={WELL[1] - 6} rx={22} ry={14} fill={def.url('gardner-glow')} opacity={glow} style={vars({ transformOrigin: origin(WELL) })} />
        </g>
      )}
      {gone(CURB_CRACK, n) && (
        <g className={fresh(CURB_CRACK, n)}>
          <path d={CURB_CRACK_PATH} fill="none" stroke={INK} strokeWidth={1.4} />
          <path d={CURB_CRACK_PATH} fill="none" stroke={tint.a} strokeWidth={0.5} />
          <path d={blob([318, 262], 3, 2, 2540)} fill={stone} stroke={INK} strokeWidth={0.4} />
          <path d={blob([282, 263], 2.6, 1.8, 2541)} fill={stone} stroke={INK} strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

// --- Os muros de pedra ---

// Os muros de pedra solta da Nova Inglaterra, entre os campos: cada lanço de x0 a x1; o lanço do WALL_FALL desmorona.
const WALL_FALL = 8
const WALL_RUNS: [number, number][] = [[0, 70], [232, 282], [344, 470], [602, 680]]
const wallStones = ([x0, x1]: [number, number], seed: number) => Array.from({ length: Math.floor((x1 - x0) / 5) * 3 }, (_, k): [Pt, number] => {
  const row = k % 3
  return [[x0 + Math.floor(k / 3) * 5 + (row % 2) * 2.5 + (noise(seed + k) - 0.5) * 1.6, FARM - 2 - row * 3.4], 2.4 + noise(seed + k + 300) * 1.2]
})
const WALLS = WALL_RUNS.map((run, k) => wallStones(run, 2600 + k * 500))

function Walls({ n, blight }: { n: number; blight: number }) {
  const [a, b] = [tone('#3A3A36', '#5E5C58', blight), tone('#4E4C46', '#74726C', blight)]
  return (
    <g>
      {WALLS.map((stones, k) => {
        const down = k === 2 && gone(WALL_FALL, n)
        return (
          <g key={k} className={down ? fresh(WALL_FALL, n) : undefined}>
            {stones.filter((_, j) => !down || j % 3 === 0 || noise(2900 + j) > 0.6).map(([[x, y], r], j) => {
              const fall = down && j % 3 !== 0
              return <path key={j} d={blob([x + (fall ? (noise(j + 2950) - 0.5) * 10 : 0), fall ? FARM + 1 : y], r, r * 0.66, 2700 + k * 100 + j, 0.5)} fill={j % 2 ? a : b} stroke={INK} strokeWidth={0.35} />
            })}
          </g>
        )
      })}
    </g>
  )
}

// --- As macieiras ---

/*
 * Macieira do pomar (exportada para a isca): o tronco nodoso que se alarga no pé, a forquilha baixa e três galhadas
 * tortas. Na isca (leafy), copa verde de junho com as maçãs miúdas; no cenário, as folhas cinzentas que restam, cada vez
 * menos com o blight, e os galhos que arranham o céu sem vento (gardner-claw); do degrau tips em diante, cada ponta
 * acende. No fall, a árvore se desfaz em cinza: fica o toco partido, os galhos caídos e o monte de pó.
 */
export type Tree = { at: Pt; h: number; seed: number; fall?: number; tips?: number }
const treeShape = ({ at: [x, y], h, seed }: Tree) => {
  const fork: Pt = [x + (noise(seed) - 0.5) * h * 0.1, y - h * 0.36]
  const limbs = [-128, -92, -54].map((deg, k) => boughs(fork, deg + (noise(seed + k) - 0.5) * 14, h * (0.42 + noise(seed + k + 4) * 0.12), 3, seed * 10 + k, 24))
  const trunk = `M${num(x - h * 0.1)} ${y}Q${num(x - h * 0.04)} ${num(y - h * 0.08)} ${num(x - h * 0.05)} ${num(y - h * 0.2)}Q${num(fork[0] - h * 0.07)} ${num(fork[1] + h * 0.06)} ${num(fork[0] - h * 0.03)} ${num(fork[1])}L${num(fork[0] + h * 0.03)} ${num(fork[1])}Q${num(fork[0] + h * 0.06)} ${num(fork[1] + h * 0.08)} ${num(x + h * 0.05)} ${num(y - h * 0.2)}Q${num(x + h * 0.05)} ${num(y - h * 0.08)} ${num(x + h * 0.11)} ${y}Z`
  const tips = limbs.flatMap((b) => b.tips)
  const clumps = tips.filter((_, k) => k % 2 === 0).map((p, k): [Pt, number] => [add(p, [0, 2]), h * (0.08 + noise(seed + k + 20) * 0.05)])
  return { fork, limbs, trunk, tips, clumps }
}
const shapes = new Map<Tree, ReturnType<typeof treeShape>>()
const shapeOf = (t: Tree) => shapes.get(t) ?? shapes.set(t, treeShape(t)).get(t)!

export function OrchardTree({ t, n, blight, tint, leafy }: { t: Tree; n: number; blight: number; tint: Tint; leafy?: boolean }) {
  const { fork, limbs, trunk, tips, clumps } = shapeOf(t)
  const [x, y] = t.at
  const bark = tone('#2E241C', '#5A5854', blight)
  const w = t.h * 0.06
  if (gone(t.fall ?? 0, n)) {
    return (
      <g className={fresh(t.fall ?? 0, n)}>
        <path d={`M${num(x - w * 1.6)} ${y}L${num(x - w)} ${num(y - t.h * 0.22)}L${num(x - w * 0.2)} ${num(y - t.h * 0.18)}L${num(x + w * 0.4)} ${num(y - t.h * 0.26)}L${num(x + w)} ${num(y - t.h * 0.16)}L${num(x + w * 1.7)} ${y}Z`} fill={tone('#5A5854', ASH_LIT, 0.3)} stroke={INK} strokeWidth={0.5} />
        <path d={blob([x + t.h * 0.1, y + 1], t.h * 0.34, t.h * 0.06, t.seed + 50, 0.5)} fill={ASH_LIT} opacity={0.7} />
        <g transform={`rotate(84 ${x} ${y}) translate(${num(-t.h * 0.08)} ${num(-t.h * 0.02)})`} opacity={0.8}>
          <BoughArt b={limbs[1]} w={w * 0.8} bark={ASH} />
        </g>
        {t.fall === n && !STILL && [0, 1, 2, 3].map((k) => <circle key={k} className="gardner-dust" cx={x + (k - 1.5) * t.h * 0.12} cy={y - t.h * 0.3} r={t.h * 0.12} fill={ASH_LIT} style={vars({ '--d': `${k * 0.1}s` })} />)}
      </g>
    )
  }
  const lit = !leafy && t.tips !== undefined && gone(t.tips, n) && n < STEPS
  const leaves = leafy ? 1 : Math.max(0, 1 - blight * 1.4)
  return (
    <g>
      <path d={trunk} fill={bark} stroke={INK} strokeWidth={0.5} />
      <path d={`M${num(x - t.h * 0.02)} ${num(y - t.h * 0.04)}Q${num(x - t.h * 0.04)} ${num(y - t.h * 0.2)} ${num(fork[0] - t.h * 0.01)} ${num(fork[1] + 2)}`} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.2} />
      <g className={STILL || leafy || n < 3 ? undefined : 'gardner-claw'} style={vars({ transformOrigin: origin(fork), '--d': `${num(-noise(t.seed + 7) * 3)}s`, '--a': `${num(1.5 + blight * 2.5)}deg` })}>
        {limbs.map((b, k) => <BoughArt key={k} b={b} w={w} bark={bark} lit={ASH_LIT} />)}
        {leaves > 0 && clumps.map(([c, r], k) => (
          <path key={k} d={blob(c, r * (0.6 + leaves * 0.6), r * (0.5 + leaves * 0.4), t.seed + k * 3, 0.6)} fill={leafy ? (k % 2 ? '#2E4A26' : '#36562C') : tone('#2E3A26', '#62605A', blight)} opacity={leafy ? 0.95 : 0.4 + leaves * 0.5} />
        ))}
        {leafy && clumps.filter((_, k) => k % 3 === 1).map(([[cx, cy]], k) => <circle key={k} cx={num(cx + 2)} cy={num(cy + 2)} r={1.2} fill="#8AA040" />)}
        {lit && tips.filter((_, k) => k % 2 === 0).map((p, k) => <Witchfire key={k} at={p} size={0.9 + t.h * 0.006} tint={tint} k={t.seed + k} />)}
      </g>
    </g>
  )
}

// O pomar, atrás do poço, e as duas macieiras grandes de perto: onde ficam, a altura, a semente, o degrau em que se
// desfazem e o degrau em que as pontas acendem (TIPS_FROM).
const TIPS_FROM = 7
export const ORCHARD: Tree[] = [
  { at: [28, FARM], h: 46, seed: 11, fall: 4, tips: TIPS_FROM },
  { at: [352, FARM - 1], h: 52, seed: 13, tips: TIPS_FROM },
  { at: [392, FARM], h: 44, seed: 17, fall: 18, tips: TIPS_FROM },
  { at: [430, FARM - 1], h: 50, seed: 19, tips: TIPS_FROM },
  { at: [462, FARM], h: 40, seed: 23, tips: TIPS_FROM },
]
const BIG_TREES: Tree[] = [{ at: [44, NEAR], h: 128, seed: 31, fall: 21, tips: TIPS_FROM }, { at: [616, NEAR], h: 118, seed: 37, fall: 15, tips: TIPS_FROM }]

// --- Perto: a charrete, os homens, a cerca e as abóboras ---

/*
 * A charrete do Ammi com o cavalo atrelado, virado para a esquerda: o corpo, o pescoço e a cabeça com o antolho, as
 * quatro patas, a cauda e os varais até o banco da charrete, de capota dobrada e rodas altas de raios. No HORSE_REAR o
 * cavalo empina e relincha (gardner-rear), de cabeça jogando; no HORSE_BOLT ele foge, arrebenta os varais e a charrete
 * fica tombada, com a roda de cima girando no ar.
 */
const HORSE_REAR = 5
const HORSE_BOLT = 10
const HOOVES: Pt = [212, NEAR]
const HORSE_BODY = 'M178 258Q180 248 196 248Q214 246 222 252Q228 258 224 266Q218 272 200 272Q184 272 180 266Z'
const HORSE_NECK = 'M184 256Q176 246 172 236Q170 230 174 228Q180 230 186 240Q192 248 194 252Z'
const HORSE_HEAD = 'M174 228Q168 226 160 232Q156 236 158 239Q162 240 168 237Q172 236 176 234Z'
const HORSE_LEGS = 'M184 268L182 290h3l2 -20ZM192 270L194 291h3l-1 -21ZM212 270L210 291h3l3 -21ZM220 266L222 290h3l-1 -24Z'
const HORSE_TAIL = 'M224 256Q234 260 232 276Q228 268 222 262Z'
const MANE = 'M176 230Q180 238 186 246M178 232Q184 240 190 248M174 234l-3 4M180 240l-3 5'
const BUGGY_WHEEL: Pt = [262, 276]
const SPOKES = samples(12).slice(0, 12).map((u) => {
  const a = u * Math.PI * 2
  return `M${pt(BUGGY_WHEEL)}l${num(Math.cos(a) * 14)} ${num(Math.sin(a) * 14)}`
}).join('')

function Buggy({ n, blight }: { n: number; blight: number }) {
  const wood = tone('#2A1E16', '#4E4C48', blight)
  const bolted = gone(HORSE_BOLT, n)
  const rearing = gone(HORSE_REAR, n) && !bolted
  const wheel = (
    <g>
      <circle cx={BUGGY_WHEEL[0]} cy={BUGGY_WHEEL[1]} r={15} fill="none" stroke={wood} strokeWidth={2} />
      <path d={SPOKES} stroke={wood} strokeWidth={0.8} />
      <circle cx={BUGGY_WHEEL[0]} cy={BUGGY_WHEEL[1]} r={2} fill={wood} />
    </g>
  )
  return (
    <g>
      <g transform={bolted ? `rotate(-74 290 ${NEAR})` : undefined} className={fresh(HORSE_BOLT, n)}>
        <circle cx={BUGGY_WHEEL[0] + 10} cy={BUGGY_WHEEL[1] - 3} r={14} fill="none" stroke={wood} strokeWidth={1.4} opacity={0.6} />
        <path d="M236 262H286V250Q286 244 280 244H244Q236 244 236 252Z" fill={wood} stroke={INK} strokeWidth={0.6} />
        <path d="M244 244Q248 224 272 222Q286 224 288 244" fill="none" stroke={wood} strokeWidth={1.6} />
        <path d="M246 244Q252 230 270 228M256 244V226M266 244V223" fill="none" stroke={wood} strokeWidth={0.6} opacity={0.7} />
        <path d="M240 250H282" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.3} />
        {!bolted && <path d="M236 258L198 258M236 254L192 254" stroke={wood} strokeWidth={1.2} />}
        {bolted ? <g className={STILL ? undefined : 'gardner-spin'} style={vars({ transformOrigin: origin(BUGGY_WHEEL) })}>{wheel}</g> : wheel}
      </g>
      {bolted && <path d="M200 262l-14 4M206 266l-10 -6" stroke={wood} strokeWidth={1.2} strokeLinecap="round" />}
      {!bolted && (
        <g transform={rearing ? `rotate(-18 ${pt(HOOVES)})` : undefined}>
          <g className={rearing && !STILL ? 'gardner-rear' : undefined} style={vars({ transformOrigin: origin(HOOVES) })}>
            <path d={HORSE_TAIL} fill="#100C0A" />
            <path d={HORSE_LEGS} fill="#140F0C" />
            <path d={HORSE_BODY} fill="#1C1410" stroke={INK} strokeWidth={0.5} />
            <path d={HORSE_NECK} fill="#1C1410" />
            <g className={rearing && !STILL ? 'gardner-toss' : undefined} style={vars({ transformOrigin: '176px 232px' })}>
              <path d={HORSE_HEAD} fill="#1C1410" stroke={INK} strokeWidth={0.4} />
              <path d="M170 230l4 -6l1 5Z" fill="#1C1410" />
              <path d="M168 231h4v3h-4Z" fill="#050404" />
              <circle cx={167} cy={232.6} r={0.7} fill={rearing ? '#E8E0D0' : '#3A3028'} />
              <path d="M160 236q-2 0 -2 2" fill="none" stroke="#050404" strokeWidth={0.6} />
            </g>
            <path d={MANE} fill="none" stroke="#0A0806" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M182 252Q200 246 220 252" fill="none" stroke="#6A5A4A" strokeWidth={0.5} opacity={0.4} />
            <path d="M186 250L188 270M186 256Q200 258 214 256" fill="none" stroke="#2A1A10" strokeWidth={1} />
          </g>
        </g>
      )}
      {bolted && n === HORSE_BOLT && !STILL && (
        <g className="gardner-bolt">
          <path d={HORSE_BODY} fill="#1C1410" />
          <path d={HORSE_NECK} fill="#1C1410" />
          <path d={HORSE_HEAD} fill="#1C1410" />
          <path d={HORSE_LEGS} fill="#140F0C" />
        </g>
      )}
    </g>
  )
}

/*
 * Os homens que vieram com o Ammi (o detetive, o legista, o médico e o veterinário, mais dois): de sobretudo e chapéu,
 * cada um com a lanterna, cujo halo balança (gardner-lantern). Um a um, eles fogem: no degrau from o homem corre para a
 * esquerda e some (gardner-flee); o Ammi é o último.
 */
type Man = { at: Pt; from: number; size: number; hat: number }
const MEN: Man[] = [
  { at: [302, NEAR], from: 6, size: 1, hat: 0 }, { at: [318, NEAR + 1], from: 8, size: 1.05, hat: 1 }, { at: [338, NEAR], from: 11, size: 0.95, hat: 0 },
  { at: [520, NEAR], from: 14, size: 1, hat: 1 }, { at: [540, NEAR + 1], from: 16, size: 1.05, hat: 0 }, { at: [560, NEAR], from: 18, size: 1.1, hat: 2 },
]

function ManArt({ m, k }: { m: Man; k: number }) {
  const def = useDef()
  const [x, y] = m.at
  const s = m.size
  const hats = [`M${num(x - 3.6 * s)} ${num(y - 27 * s)}h${num(7.2 * s)}v-1h${num(-1.6 * s)}v${num(-3 * s)}h${num(-4 * s)}v${num(3 * s)}h${num(-1.6 * s)}Z`, `M${num(x - 4 * s)} ${num(y - 27 * s)}q${num(4 * s)} ${num(-1.4 * s)} ${num(8 * s)} 0q${num(-1 * s)} ${num(-4 * s)} ${num(-4 * s)} ${num(-4 * s)}q${num(-3 * s)} 0 ${num(-4 * s)} ${num(4 * s)}Z`, `M${num(x - 4.4 * s)} ${num(y - 27 * s)}h${num(8.8 * s)}l${num(-2 * s)} ${num(-2.6 * s)}h${num(-4.8 * s)}Z`]
  return (
    <g>
      <path d={`M${num(x - 2.4 * s)} ${y}l${num(0.6 * s)} ${num(-10 * s)}h${num(1.4 * s)}l${num(-0.4 * s)} ${num(10 * s)}ZM${num(x + 0.6 * s)} ${y}l${num(0.2 * s)} ${num(-10 * s)}h${num(1.4 * s)}l${num(0.6 * s)} ${num(10 * s)}Z`} fill="#0A080A" />
      <path d={`M${num(x - 4.4 * s)} ${num(y - 8 * s)}L${num(x - 3.4 * s)} ${num(y - 21 * s)}Q${x} ${num(y - 23.6 * s)} ${num(x + 3.4 * s)} ${num(y - 21 * s)}L${num(x + 4.6 * s)} ${num(y - 8 * s)}Z`} fill="#100C10" />
      <circle cx={x} cy={num(y - 24.6 * s)} r={num(2.6 * s)} fill="#14100E" />
      <path d={hats[m.hat]} fill="#08060A" />
      <path d={`M${num(x - 3.4 * s)} ${num(y - 20 * s)}L${num(x - 6 * s)} ${num(y - 13 * s)}`} stroke="#100C10" strokeWidth={num(1.6 * s)} strokeLinecap="round" />
      <g className={STILL ? undefined : 'gardner-lantern'} style={vars({ transformOrigin: origin([x - 6 * s, y - 13 * s]), '--d': `${-k * 0.5}s` })}>
        <circle cx={num(x - 6 * s)} cy={num(y - 9 * s)} r={num(13 * s)} fill={def.url('gardner-lamp')} />
        <path d={`M${num(x - 7.6 * s)} ${num(y - 11 * s)}h${num(3.2 * s)}v${num(4 * s)}h${num(-3.2 * s)}Z`} fill="#FFDC8A" stroke="#1A140C" strokeWidth={0.5} />
        <path d={`M${num(x - 6 * s)} ${num(y - 13 * s)}v${num(2 * s)}`} stroke="#1A140C" strokeWidth={0.5} />
        {/* As mariposas rodando a luz da lanterna. */}
        {!STILL && [0, 1].map((j) => (
          <g key={j} className="gardner-moth" style={vars({ transformOrigin: origin([x - 6 * s, y - 9 * s]), '--d': `${num(-j * 0.9 - k * 0.3)}s` })}>
            <path d={`M${num(x - 6 * s + 5 + j * 2)} ${num(y - 10 * s)}l-1 -0.8l1 0.3l1 -0.3Z`} fill="#C8B898" />
          </g>
        ))}
      </g>
      <path d={`M${num(x - 4 * s)} ${num(y - 20 * s)}Q${x} ${num(y - 22 * s)} ${num(x + 3 * s)} ${num(y - 20 * s)}`} fill="none" stroke="#E8C080" strokeWidth={0.4} opacity={0.4} />
    </g>
  )
}

function Men({ n }: { n: number }) {
  return (
    <g>
      {MEN.map((m, k) => {
        if (gone(m.from, n) && m.from !== n) return null
        if (m.from === n) {
          return STILL ? null : (
            <g key={k} className="gardner-flee">
              <ManArt m={m} k={k} />
            </g>
          )
        }
        return <ManArt key={k} m={m} k={k} />
      })}
    </g>
  )
}

/*
 * A cerca de varas em zigue-zague, sem prego: os mourões cruzados alternando para trás e para a frente e três varas em
 * cada lanço; o vão da charrete fica aberto.
 */
const RAILS = Array.from({ length: 31 }, (_, k): Pt => [k * 22 + 4, NEAR - 4 + (k % 2) * 5])
const RAIL_PATHS = RAILS.slice(0, -1).filter(([x]) => x < 140 || x > 300).map((p, k) => [0, 1, 2].map((j) => `M${pt(add(p, [0, -4 - j * 4]))}L${pt(add(RAILS[RAILS.indexOf(p) + 1], [0, -4 - j * 4 + (k % 2 ? 0.6 : -0.6)]))}`).join('')).join('')
const POSTS = RAILS.filter(([x]) => x < 160 || x > 300).map(([x, y]) => `M${num(x - 1)} ${y}L${num(x - 3)} ${num(y - 18)}M${num(x + 1)} ${y}L${num(x + 3)} ${num(y - 18)}`).join('')
// Abóboras enormes, de gomos fundos, que ninguém comeu: amargas; a que racha no HEATH_FROM mostra o miolo aceso.
const HEATH_FROM = 12
const PUMPKINS: [Pt, number][] = [[[96, NEAR - 1], 8], [[118, NEAR], 6], [[468, NEAR - 1], 9], [[492, NEAR], 5.4]]

function Near({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const rail = tone('#3A2E24', '#6A6864', blight)
  return (
    <g>
      <path d={`M0 ${NEAR - 6}Q170 ${NEAR - 10} 340 ${NEAR - 6}T${W} ${NEAR - 6}V330H0Z`} fill={tone('#14180E', '#26241F', blight)} />
      {BIG_TREES.map((t, k) => <OrchardTree key={k} t={t} n={n} blight={blight} tint={tint} />)}
      <path d={POSTS} stroke={rail} strokeWidth={1.6} strokeLinecap="round" />
      <path d={RAIL_PATHS} stroke={rail} strokeWidth={1.4} strokeLinecap="round" />
      <path d={RAIL_PATHS} stroke={ASH_LIT} strokeWidth={0.3} opacity={0.2} transform="translate(0 -0.6)" />
      <Buggy n={n} blight={blight} />
      <Barrel blight={blight} />
      <Gate n={n} blight={blight} />
      {PUMPKINS.map(([[x, y], r], k) => {
        const split = k === 2 && gone(HEATH_FROM, n)
        const skin = tone('#8A4A16', '#7A766C', blight)
        return (
          <g key={k}>
            <ellipse cx={x} cy={y - r * 0.7} rx={r * 1.3} ry={r * 0.8} fill={skin} stroke={INK} strokeWidth={0.5} />
            <path d={`M${num(x - r * 0.5)} ${num(y - r * 1.4)}Q${num(x - r * 0.7)} ${num(y - r * 0.7)} ${num(x - r * 0.5)} ${num(y)}M${num(x + r * 0.5)} ${num(y - r * 1.4)}Q${num(x + r * 0.7)} ${num(y - r * 0.7)} ${num(x + r * 0.5)} ${num(y)}M${x} ${num(y - r * 1.5)}V${y}`} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
            <path d={`M${x} ${num(y - r * 1.5)}q1 -2 3 -2.4`} fill="none" stroke={tone('#3A4A1E', ASH, blight)} strokeWidth={1.2} />
            {split && (
              <g className={fresh(HEATH_FROM, n)}>
                <path d={`M${num(x - r * 0.9)} ${num(y - r)}L${num(x - r * 0.2)} ${num(y - r * 0.6)}L${num(x + r * 0.3)} ${num(y - r * 1.1)}L${num(x + r)} ${num(y - r * 0.7)}L${num(x + r * 0.4)} ${num(y - r * 0.2)}L${num(x - r * 0.4)} ${num(y - r * 0.3)}Z`} fill="#0A0608" />
                <path d={`M${num(x - r * 0.6)} ${num(y - r * 0.7)}L${num(x + r * 0.6)} ${num(y - r * 0.6)}`} stroke={tint.a} strokeWidth={1.2} opacity={0.7} />
              </g>
            )}
          </g>
        )
      })}
      <Men n={n} />
      <Leaves n={n} blight={blight} />
    </g>
  )
}

/*
 * A porteira de varas no vão da cerca, presa no mourão da direita: abre e fecha sozinha, devagar, sem vento
 * (gardner-gate, que estreita o painel na dobradiça), do degrau 3 em diante.
 */
const HINGE: Pt = [300, NEAR - 2]

function Gate({ n, blight }: { n: number; blight: number }) {
  const rail = tone('#3A2E24', '#6A6864', blight)
  return (
    <g>
      <path d={`M${HINGE[0] + 1} ${NEAR}V${NEAR - 22}`} stroke={rail} strokeWidth={2.4} strokeLinecap="round" />
      <g className={STILL || n < 3 || n >= STEPS ? undefined : 'gardner-gate'} style={vars({ transformOrigin: origin(HINGE) })}>
        <path d={`M${HINGE[0]} ${HINGE[1] - 2}H${HINGE[0] - 24}M${HINGE[0]} ${HINGE[1] - 9}H${HINGE[0] - 24}M${HINGE[0]} ${HINGE[1] - 16}H${HINGE[0] - 24}M${HINGE[0] - 24} ${HINGE[1]}V${HINGE[1] - 18}M${HINGE[0]} ${HINGE[1] - 2}L${HINGE[0] - 24} ${HINGE[1] - 16}`} stroke={rail} strokeWidth={1.3} strokeLinecap="round" />
        <path d={`M${HINGE[0] - 1} ${HINGE[1] - 4}v-2M${HINGE[0] - 1} ${HINGE[1] - 14}v-2`} stroke="#1A1410" strokeWidth={1.4} />
      </g>
    </g>
  )
}

/*
 * As folhas cinzentas caindo das macieiras grandes, retas, sem vento, girando devagar (gardner-leaf); mais folhas
 * quanto mais a árvore secou, e nenhuma depois que ela se desfez.
 */
const LEAVES = BIG_TREES.map((t) => shapeOf(t).tips.filter((_, k) => k % 3 === 1).map((p, k): [Pt, number] => [p, noise(t.seed + k + 60) * 6]))

function Leaves({ n, blight }: { n: number; blight: number }) {
  if (STILL || n < 3 || n >= STEPS) return null
  return (
    <g>
      {LEAVES.map((list, j) => !gone(BIG_TREES[j].fall ?? 0, n) && list.slice(0, Math.ceil(list.length * blight)).map(([[x, y], d], k) => (
        <path key={`${j}-${k}`} className="gardner-leaf" d={`M${num(x)} ${num(y)}q1.6 -1.4 3 0q-1.4 1.4 -3 0Z`} fill={tone('#5A6A3A', ASH_LIT, blight)} style={vars({ '--d': `${num(-d)}s`, '--fall': `${num(NEAR - y)}px`, transformOrigin: origin([x + 1.5, y]) })} />
      )))}
    </g>
  )
}

// --- O chão da charneca ---

/*
 * O chão da frente: a terra que acinzenta (a charneca maldita cresce do poço para fora, cobrindo o chão com blight), as
 * touceiras de capim, cada uma secando num degrau, as pedras, o riacho com os repolhos-gambás de cores erradas e, junto
 * do balde virado e da vara com que dragaram o poço, os ossos que saíram dele (o crânio de um veado com a galhada, as
 * costelas, o de um cão). Do HEATH_FROM em diante a terra racha, com a Cor no fundo das fendas.
 */
const GROUND = `M0 300${samples(12).map((u, k) => `L${num(u * W)} ${num(300 - (k === 0 || k === 12 ? 0 : noise(k + 3000) * 4))}`).join('')}L${W} 330H0Z`
const TUFTS = Array.from({ length: 44 }, (_, k): [Pt, number, number] => [[noise(k + 3010) * W, 303 + noise(k + 3020) * 24], 4 + noise(k + 3030) * 6, 3 + ((k * 7) % 20)])
const tuft = ([x, y]: Pt, h: number, seed: number) => [-0.5, -0.2, 0, 0.25, 0.5].map((a, j) => `M${num(x + a * 3)} ${num(y)}q${num(a * 4 + (noise(seed + j) - 0.5) * 2)} ${num(-h * 0.6)} ${num(a * 7)} ${num(-h * (0.7 + noise(seed + j + 5) * 0.4))}`).join('')
const PEBBLES = Array.from({ length: 12 }, (_, k): [Pt, number] => [[noise(k + 3100) * W, 306 + noise(k + 3110) * 20], 1.4 + noise(k + 3120) * 2.4])
const FISSURES = [crack([120, 304], [190, 324], 6, 4, 3200), crack([360, 306], [420, 322], 5, 4, 3210), crack([560, 302], [640, 318], 6, 4, 3220), crack([250, 310], [300, 328], 4, 3, 3230), crack([470, 314], [520, 306], 4, 3, 3240)].join('')
const BROOK = 'M0 312Q40 306 90 310T190 308T260 312L260 316Q200 312 150 316T60 314T0 318Z'
const CABBAGES: [Pt, number, number][] = [[[24, 311], 6, -20], [[70, 309], 7, 10], [[118, 312], 5, -10], [[168, 310], 7, 20], [[214, 312], 6, 0], [[248, 313], 5, -30]]
const RIBS = [0, 1, 2, 3, 4].map((k) => `M${520 + k * 4} 318q2 -8 8 -9`).join('')

function Ground({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const def = useDef()
  const grass = (k: number) => tone('#2E4022', '#7A766E', Math.max(blight * 0.6, gone(TUFTS[k][2], n) ? 1 : 0))
  return (
    <g>
      <path d={GROUND} fill={def.url('gardner-ground')} />
      <path d={GROUND} fill={def.url('gardner-heath')} opacity={blight} />
      {gone(HEATH_FROM, n) && (
        <g className={fresh(HEATH_FROM, n)}>
          <path d={FISSURES} fill="none" stroke="#0A080C" strokeWidth={1.6} strokeLinejoin="round" />
          {n < STEPS && <path className={STILL ? undefined : 'gardner-pulse'} d={FISSURES} fill="none" stroke={tint.a} strokeWidth={0.5} opacity={0.7} />}
        </g>
      )}
      <path d={BROOK} fill="#0A0C12" />
      <path d="M10 313Q60 309 110 312M140 311Q190 308 240 313" fill="none" stroke="#7A8098" strokeWidth={0.5} opacity={0.3} />
      {n >= 3 && <path d={BROOK} fill={tint.b} opacity={0.12 * (n < STEPS ? 1 : 0.3)} />}
      {CABBAGES.map(([[x, y], s, turn], k) => {
        const hue = n >= 3 && n < STEPS ? (k % 2 ? tint.a : tint.b) : '#4A6A30'
        return (
          <g key={k} transform={`rotate(${turn} ${x} ${y})`}>
            <path d={`M${x} ${y}q${num(-s)} ${num(-s * 0.6)} ${num(-s * 0.6)} ${num(-s * 1.8)}q${num(s * 0.6)} ${num(s * 0.4)} ${num(s * 0.6)} ${num(s * 1.8)}Z`} fill={tone('#2E4A22', '#6A6862', blight)} stroke={INK} strokeWidth={0.4} />
            <path d={`M${x} ${y}q${num(s)} ${num(-s * 0.5)} ${num(s * 0.8)} ${num(-s * 1.6)}q${num(-s * 0.7)} ${num(s * 0.4)} ${num(-s * 0.8)} ${num(s * 1.6)}Z`} fill={tone('#34522A', '#74726A', blight)} stroke={INK} strokeWidth={0.4} />
            <path d={`M${x} ${y}q${num(-s * 0.3)} ${num(-s * 0.8)} 0 ${num(-s * 1.3)}q${num(s * 0.3)} ${num(s * 0.5)} 0 ${num(s * 1.3)}Z`} fill={hue} opacity={0.75} />
          </g>
        )
      })}
      {PEBBLES.map(([[x, y], r], k) => <path key={k} d={blob([x, y], r, r * 0.6, 3130 + k, 0.4)} fill={tone('#3A3834', '#6A6862', blight)} stroke={INK} strokeWidth={0.3} />)}
      {TUFTS.map(([p, h, from], k) => <path key={k} d={tuft(p, h, 3300 + k * 9)} fill="none" stroke={grass(k)} strokeWidth={0.8} strokeLinecap="round" className={from === n ? 'gardner-fall-in' : undefined} />)}
      {/* O que saiu do poço: o balde virado, a vara de dragar e os ossos. */}
      <path d="M470 318L600 308" stroke={tone('#3A2E22', ASH, blight)} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M470 322l10 -10l6 6l-10 8Z" fill={tone('#3A2E22', ASH, blight)} stroke={INK} strokeWidth={0.5} />
      <path d="M454 320h12l2 -9h-16Z" fill={tone('#4A3A2A', ASH, blight)} stroke={INK} strokeWidth={0.5} transform="rotate(-70 460 316)" />
      <path d="M508 322q-6 -2 -6 -6q2 -4 8 -4q4 2 4 6q-2 4 -6 4Z" fill="#C8C2B0" stroke={INK} strokeWidth={0.5} />
      <path d="M506 316l-1 -1M510 316l1 -1" stroke={INK} strokeWidth={0.8} />
      <path d="M504 312q-4 -6 -10 -8M500 308l-4 -1M512 312q4 -6 10 -8M516 308l4 -2M496 306l-2 -4" fill="none" stroke="#B8B2A0" strokeWidth={0.9} strokeLinecap="round" />
      <path d={RIBS} fill="none" stroke="#B8B2A0" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M518 318h26" stroke="#B8B2A0" strokeWidth={1} />
      <path d="M552 322q-4 0 -4 -3q2 -3 7 -2l4 2q-1 3 -7 3Z" fill="#B8B2A0" stroke={INK} strokeWidth={0.4} />
      {n >= 3 && n < STEPS && <ellipse className={STILL ? undefined : 'gardner-pulse'} cx={486} cy={322} rx={18} ry={3} fill={tint.a} opacity={0.25} style={vars({ transformOrigin: '486px 322px' })} />}
    </g>
  )
}

// --- Na frente: névoa, cinza e ciscos ---

const FOG = [0, 1, 2]
const ASHFALL = Array.from({ length: 30 }, (_, k): [number, number, number] => [noise(k + 3400) * W, noise(k + 3410) * 8, 0.6 + noise(k + 3420) * 1])
const SPARKS = Array.from({ length: 22 }, (_, k): [number, number, number] => [noise(k + 3430) * W, 260 + noise(k + 3440) * 60, noise(k + 3450) * 5])

function Mist({ n, tint, fog }: { n: number; tint: Tint; fog: number }) {
  const def = useDef()
  return (
    <g>
      {FOG.map((k) => <rect key={k} className={STILL ? undefined : 'gardner-drift'} x={-160 + k * 260} y={262 + k * 18} width={500} height={34} fill={def.url('gardner-mist')} opacity={fog} style={vars({ '--d': `${-k * 8}s` })} />)}
      {/* A cinza dos que já secaram, caindo devagar, cada vez mais. */}
      {!STILL && n >= 8 && ASHFALL.slice(0, Math.min(30, (n - 6) * 2)).map(([x, d, r], k) => <circle key={k} className="gardner-ash" cx={num(x)} cy={-4} r={num(r)} fill={ASH_LIT} opacity={0.6} style={vars({ '--d': `${num(-d)}s` })} />)}
      {/* Do FADE_FROM em diante, a Cor já se desprende de tudo e sobe. */}
      {!STILL && gone(FADE_FROM, n) && n < STEPS && SPARKS.map(([x, y, d], k) => <circle key={k} className="gardner-ascend" cx={num(x)} cy={num(y)} r={0.9} fill={k % 2 ? tint.a : tint.b} style={vars({ '--d': `${num(-d)}s` })} />)}
    </g>
  )
}

// No degrau que derruba algo grande, o dragão treme a fazenda (ColourDragon); pó e gravetos caem do alto.
export const SHAKERS = [7, 11, 14, 15, 17, 18, 20, 21, 23]
const DEBRIS = Array.from({ length: 10 }, (_, k): [number, number, number] => [40 + noise(k + 3500) * 600, (noise(k + 3510) - 0.5) * 180, 2 + noise(k + 3520) * 4])

function Debris({ n }: { n: number }) {
  if (STILL || !SHAKERS.includes(n)) return null
  return (
    <g key={n}>
      {DEBRIS.map(([x, turn, len], k) => <path key={k} className="gardner-debris" d={`M${num(x)} 120l${num(len)} ${num(len * 0.3)}`} stroke={k % 2 ? ASH : '#2A2420'} strokeWidth={1} strokeLinecap="round" style={vars({ '--turn': `${num(turn)}deg`, '--d': `${num(k * 0.05)}s` })} />)}
    </g>
  )
}

// --- O campo, a horta e as miudezas da fazenda ---

/*
 * O campo da fazenda (a camada do meio): a borda do pasto contra o mato, a estrada velha de Arkham com os sulcos das
 * rodas, a horta atrás do pomar, com o milho seco e torto (o que cresceu demais e amargou), e o arado largado no campo.
 */
const FIELD = `M0 240${samples(14).map((u, k) => `L${num(u * W)} ${num(240 - (k === 0 || k === 14 ? 0 : noise(k + 3600) * 5))}`).join('')}L${W} 300H0Z`
const ROAD = `M0 262Q170 258 340 263T${W} 262L${W} 272Q510 268 340 273T0 272Z`
const RUTS = `M0 266Q170 262 340 267T${W} 266M0 269Q170 265 340 270T${W} 269`
const CORN = Array.from({ length: 24 }, (_, k): [Pt, number, number] => [[336 + (k % 12) * 11 + Math.floor(k / 12) * 5, 246 + Math.floor(k / 12) * 5], 12 + noise(k + 3610) * 8, (noise(k + 3620) - 0.5) * 30])
const PLOUGH = 'M414 262L436 254L440 256L420 264ZM436 254L452 246M440 256L456 250M418 264q-4 2 -6 -1'

function Fields({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const def = useDef()
  return (
    <g>
      <path d={FIELD} fill={def.url('gardner-field')} />
      <path d={FIELD} fill={tone('#1A2214', '#3E3C38', 1)} opacity={blight * 0.85} />
      <path d={ROAD} fill={tone('#2A2620', '#4A4844', blight)} />
      <path d={RUTS} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.5} />
      <path d={RUTS} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.15} transform="translate(0 -1)" />
      {CORN.map(([[x, y], h, bend], k) => {
        const dry = tone('#4A5A2A', '#7A766C', Math.max(blight, gone(3 + (k % 18), n) ? 0.9 : 0))
        return (
          <g key={k} transform={`rotate(${num(bend * (0.3 + blight))} ${x} ${y})`}>
            <path d={`M${num(x)} ${y}q-1 ${num(-h * 0.5)} 0.5 ${num(-h)}`} fill="none" stroke={dry} strokeWidth={0.9} />
            <path d={`M${num(x)} ${num(y - h * 0.4)}q-4 1 -6 5M${num(x + 0.3)} ${num(y - h * 0.65)}q4 0 6 5M${num(x + 0.4)} ${num(y - h * 0.85)}q-3 -1 -4 3`} fill="none" stroke={dry} strokeWidth={0.6} />
            {k % 4 === 0 && <path d={`M${num(x + 0.6)} ${num(y - h * 0.5)}q2.4 -1 2 -5q-2 1 -2 5Z`} fill={n >= LIT_FROM && n < STEPS ? tint.a : tone('#8A7A3A', ASH_LIT, blight)} opacity={0.8} />}
          </g>
        )
      })}
      <path d={PLOUGH} fill={tone('#3A2A1E', ASH, blight)} stroke={INK} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

/*
 * O varal da Nabby entre a macieira e a quina da casa: os lençóis e o vestido pendurados, murchos, parados (a noite não
 * tem vento) e acinzentando; no LIT_FROM a Cor passa por eles, e um cai no chão no ROOF_CAVE.
 */
const LINE = 'M36 222Q56 228 78 224'
const SHEETS: [number, number, number][] = [[42, 18, 0], [56, 14, 1], [68, 10, 2]]

function Clothesline({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const cloth = tone('#C8C0A8', '#8A8680', blight)
  return (
    <g>
      <path d="M36 258V218M34 218h4" stroke={tone('#3A2E22', ASH, blight)} strokeWidth={1.6} />
      <path d={LINE} fill="none" stroke="#2A2620" strokeWidth={0.5} />
      {SHEETS.map(([x, h, kind], k) => {
        const y = 222 + (x - 36) * 0.12 + (x > 56 ? -(x - 56) * 0.2 : 0)
        if (k === 0 && gone(ROOF_CAVE, n)) return <path key={k} className={fresh(ROOF_CAVE, n)} d={`M${x - 6} 258q8 -4 18 0q-8 2 -18 0Z`} fill={cloth} stroke={INK} strokeWidth={0.4} />
        const d = kind === 2
          ? `M${x} ${num(y)}h6l2 4l-1 3l3 ${h - 4}h-14l3 ${-h + 4}l-1 -3Z`
          : `M${x} ${num(y)}h${kind ? 10 : 12}v${h}q${kind ? -5 : -6} 2 ${kind ? -10 : -12} 0Z`
        return (
          <g key={k}>
            <path d={d} fill={kind === 2 ? tone('#3A4A6A', '#6A6864', blight) : cloth} stroke={INK} strokeWidth={0.4} />
            {n >= LIT_FROM && n < STEPS && <path d={d} fill={k % 2 ? tint.a : tint.b} opacity={0.2} />}
            <path d={`M${x + 1} ${num(y)}l0.6 2M${x + (kind ? 8 : 10)} ${num(y)}l0.6 2`} stroke="#2A2620" strokeWidth={0.6} />
          </g>
        )
      })}
    </g>
  )
}

// O rebolo de amolar e a roda de carroça encostada no telheiro.
function Grindstone({ blight }: { blight: number }) {
  const wood = tone('#3A2E22', ASH, blight)
  return (
    <g>
      <path d="M272 258l3 -12M284 258l-3 -12M273 252h10" stroke={wood} strokeWidth={1.2} />
      <circle cx={278} cy={244} r={6} fill={tone('#5A5650', '#7A7872', blight)} stroke={INK} strokeWidth={0.5} />
      <circle cx={278} cy={244} r={1.2} fill={INK} />
      <path d="M278 244l7 -3l1 2" fill="none" stroke={wood} strokeWidth={0.8} />
      <circle cx={232} cy={252} r={7} fill="none" stroke={wood} strokeWidth={1.2} />
      <path d={samples(8).slice(0, 8).map((u) => `M232 252l${num(Math.cos(u * Math.PI * 2) * 7)} ${num(Math.sin(u * Math.PI * 2) * 7)}`).join('')} stroke={wood} strokeWidth={0.5} />
    </g>
  )
}

/*
 * O galo do cata-vento na cúpula do celeiro: gira sem vento (gardner-vane, que vira o perfil), do degrau 3 em diante.
 */
function Vane({ n, blight }: { n: number; blight: number }) {
  return (
    <g className={STILL || n < 3 || n >= STEPS ? undefined : 'gardner-vane'} style={vars({ transformOrigin: '559px 130px' })}>
      <path d="M554 130q1 -4 4 -4l1 -2l1 2q3 0 3 3l3 -2q-1 4 -4 4h-6Z" fill={tone('#5A4A2A', ASH, blight)} stroke={INK} strokeWidth={0.3} />
      <path d="M552 131h14" stroke={tone('#5A4A2A', ASH, blight)} strokeWidth={0.4} />
    </g>
  )
}

/*
 * Os fogos da Cor que vagam sobre a charneca, do degrau 3 em diante, cada um no seu caminho (gardner-wisp): o que restou
 * dela solto no ar, como a luz que o conto vê dançar sobre o poço.
 */
const WISPS: [Pt, number, number, number][] = [[[120, 250], 30, -10, 0], [[262, 236], -20, -16, 1.4], [[410, 244], 24, -8, 2.6], [[540, 240], -26, -12, 0.8], [[640, 252], 18, -14, 3.1], [[350, 226], -14, -20, 2]]

function Wisps({ n, tint }: { n: number; tint: Tint }) {
  const def = useDef()
  if (STILL || n < 3 || n >= STEPS) return null
  return (
    <g>
      {WISPS.slice(0, 2 + Math.floor(n / 5)).map(([[x, y], dx, dy, d], k) => (
        <g key={k} className="gardner-wisp" style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--d': `${-d}s` })}>
          <circle cx={x} cy={y} r={6} fill={def.url('gardner-glow')} />
          <circle cx={x} cy={y} r={1.2} fill={k % 2 ? tint.a : tint.b} />
        </g>
      ))}
    </g>
  )
}

/*
 * As veias da Cor por baixo da charneca, sugando a terra: riscos de luz que se ramificam pelo chão, um a mais por degrau
 * do 3 em diante, pulsando; na derrota, apagam e ficam as cicatrizes cinzentas.
 */
const VEINS = Array.from({ length: 21 }, (_, k) => {
  const [x, y] = [noise(k + 3700) * W, 304 + noise(k + 3710) * 22]
  const a = (noise(k + 3720) - 0.5) * 0.6
  const len = 30 + noise(k + 3730) * 40
  const end: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len * 0.3]
  const twig = add(mid([x, y], end, 0.5), [(noise(k + 3740) - 0.5) * 20, 4 + noise(k + 3750) * 4])
  return { d: `${crack([x, y], end, 5, 3, 3760 + k * 7)}M${pt(mid([x, y], end, 0.5))}L${pt(twig)}`, from: 3 + k }
})

function Veins({ n, tint }: { n: number; tint: Tint }) {
  return (
    <g fill="none" strokeLinecap="round">
      {VEINS.filter(({ from }) => from <= n).map(({ d, from }, k) => (
        <g key={k} className={fresh(from, n)}>
          <path d={d} stroke="#0A080C" strokeWidth={1.4} opacity={0.6} />
          {n < STEPS && <path className={STILL ? undefined : 'gardner-pulse'} d={d} stroke={k % 2 ? tint.a : tint.b} strokeWidth={0.6} opacity={0.8} style={vars({ '--d': `${-k * 0.3}s` })} />}
          {n >= STEPS && <path d={d} stroke={ASH_LIT} strokeWidth={0.5} opacity={0.4} />}
        </g>
      ))}
    </g>
  )
}

// O marco de granito na beira da estrada: seis milhas até Arkham.
function Milestone({ blight }: { blight: number }) {
  return (
    <g>
      <path d={`M140 ${NEAR}V${NEAR - 18}Q146 ${NEAR - 23} 152 ${NEAR - 18}V${NEAR}Z`} fill={tone('#4A4A48', '#6E6C68', blight)} stroke={INK} strokeWidth={0.6} />
      <path d={`M141 ${NEAR - 17}Q146 ${NEAR - 21} 150 ${NEAR - 17}`} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.4} />
      <text x={146} y={NEAR - 11} fontSize={3} textAnchor="middle" fill="#1A1A18" fontFamily="serif">ARKHAM</text>
      <text x={146} y={NEAR - 6} fontSize={3.4} textAnchor="middle" fill="#1A1A18" fontFamily="serif">VI MI</text>
    </g>
  )
}

/*
 * Ao acordar (wake), o poço estoura em luz: a coluna sobe de uma vez, o anel corre pelo chão e os ciscos se espalham;
 * por cima dela, a isca some e o dragão sai do poço (ver ColourDragon).
 */
function WellBurst({ tint }: { tint: Tint }) {
  const def = useDef()
  const [x, y] = WELL
  return (
    <g>
      <path className="gardner-geyser" d={`M${x - 10} ${y}L${x - 30} -10H${x + 30}L${x + 10} ${y}Z`} fill={def.url('gardner-beam')} style={vars({ transformOrigin: origin(WELL) })} />
      <ellipse className="gardner-ring" cx={x} cy={y + 4} rx={30} ry={6} fill="none" stroke={tint.core} strokeWidth={1.6} style={vars({ transformOrigin: origin([x, y + 4]) })} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
        <circle key={k} className="gardner-spark" cx={x} cy={y - 4} r={1.4} fill={k % 2 ? tint.a : tint.b} style={vars({ '--dx': `${num(Math.cos(k * 0.8 - 2.8) * 40)}px`, '--dy': `${num(Math.sin(k * 0.8 - 2.8) * 30 - 10)}px`, '--d': `${num(0.9 + k * 0.03)}s` })} />
      ))}
    </g>
  )
}

/*
 * O chiqueiro na frente do celeiro: as tábuas baixas, o cocho e os porcos, que no conto foram ficando cinzentos e
 * quebradiços e se desfizeram antes de morrer. Cada um se esfarela num degrau (HOGS): fica um monte de pó cinzento com
 * a forma dele, e o pó sobe no degrau em que acontece.
 */
const HOGS: [Pt, number, number][] = [[[612, 259], 1, 12], [[636, 260], -1, 19]]
const HOG_BODY = 'M-10 0Q-11 -7 -3 -8Q6 -9 10 -5Q12 -1 9 1Q0 3 -8 2Z'
const HOG_LEGS = 'M-7 1.5l-0.4 3.4h1.4l0.4 -3.2ZM-3 2l0.2 3h1.4l-0.2 -3ZM4 2l0.2 3h1.4l-0.2 -3ZM7 1.5l0.6 3.4h1.4l-0.6 -3.4Z'
const HOG_HEAD = 'M-10 -4Q-15 -4 -16 -1Q-15 1 -10 1Z'

function Hogs({ n, blight }: { n: number; blight: number }) {
  const wood = tone('#3A2E22', ASH, blight)
  return (
    <g>
      <path d="M596 264V252M640 262V250M618 264V251" stroke={wood} strokeWidth={1.4} />
      <path d="M596 255L640 253M596 260L640 258" stroke={wood} strokeWidth={1.2} />
      <path d="M622 264h12l-1 -3h-10Z" fill={wood} stroke={INK} strokeWidth={0.4} />
      {HOGS.map(([[x, y], dir, from], k) => {
        if (gone(from, n)) {
          return (
            <g key={k} className={fresh(from, n)}>
              <path d={blob([x, y + 2], 11, 3, 3800 + k, 0.6)} fill={ASH_LIT} stroke={ASH} strokeWidth={0.4} />
              <path d={`M${x - 4} ${y}l2 -2l2 1M${x + 3} ${y + 1}l2 -3`} fill="none" stroke={ASH} strokeWidth={0.5} />
              {from === n && !STILL && [0, 1, 2].map((j) => <circle key={j} className="gardner-dust" cx={x + (j - 1) * 6} cy={y - 3} r={5} fill={ASH_LIT} style={vars({ '--d': `${j * 0.12}s` })} />)}
            </g>
          )
        }
        const skin = tone('#9A7468', '#8A8680', Math.min(1, blight * 1.3))
        return (
          <g key={k} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
            <path d={HOG_LEGS} fill={tone('#6A5048', '#6A6864', blight)} />
            <path d={HOG_BODY} fill={skin} stroke={INK} strokeWidth={0.4} />
            <path d={HOG_HEAD} fill={skin} stroke={INK} strokeWidth={0.4} />
            <path d="M-16 -2.6v2.4" stroke={INK} strokeWidth={0.6} />
            <path d="M-10 -4.4l1.4 -2.6l1 2.8Z" fill={skin} stroke={INK} strokeWidth={0.3} />
            <circle cx={-12.4} cy={-2.4} r={0.4} fill={INK} />
            <path d="M10 -4q3 -1 2 2" fill="none" stroke={skin} strokeWidth={0.6} />
            {blight > 0.3 && <path d={`M-4 -7l2 2l-1 2M3 -8l1 3M6 -6l-2 3`} fill="none" stroke={ASH} strokeWidth={0.5} opacity={blight} />}
          </g>
        )
      })}
    </g>
  )
}

// O monte de feno na beira do campo, com a vara no meio; acinzenta e afunda no HEATH_FROM.
function Haystack({ n, blight }: { n: number; blight: number }) {
  const hay = tone('#6A5A2A', '#7A7670', blight)
  const sunk = gone(HEATH_FROM, n)
  return (
    <g className={fresh(HEATH_FROM, n)}>
      <path d="M664 230V214" stroke={tone('#3A2E22', ASH, blight)} strokeWidth={1.2} />
      <path d={sunk ? 'M646 258Q648 240 664 236Q680 240 682 258Z' : 'M648 258Q648 232 664 224Q680 232 680 258Z'} fill={hay} stroke={INK} strokeWidth={0.5} />
      <path d={sunk ? 'M652 252Q664 244 676 252M650 246Q664 238 678 246' : 'M652 250Q664 240 676 250M650 242Q664 232 678 242M656 234Q664 228 672 234'} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.4} />
      <path d={sunk ? 'M652 240Q658 236 664 236' : 'M652 236Q658 228 664 226'} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.25} />
    </g>
  )
}

/*
 * O espantalho da horta, de paletó velho e chapéu caído, com a palha saindo das mangas: no ATTIC a cabeça vira para o
 * lado de lá (ninguém a virou), e do LIT_FROM em diante os olhos de botão acendem na Cor.
 */
function Scarecrow({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const coat = tone('#2A2A3A', '#5E5C58', blight)
  const straw = tone('#8A7A3A', ASH_LIT, blight)
  const turned = gone(ATTIC, n)
  return (
    <g>
      <path d="M470 258V214M458 224H482" stroke={tone('#3A2E22', ASH, blight)} strokeWidth={1.4} />
      <path d="M462 222H478L480 240L472 244L464 240Z" fill={coat} stroke={INK} strokeWidth={0.4} />
      <path d="M462 222L456 228M478 222L484 228" stroke={coat} strokeWidth={3.4} strokeLinecap="round" />
      <path d="M455 228l-3 3M456 229l-2 4M484 228l3 3M484 229l1 4M466 244l-1 4M474 244l1 4" stroke={straw} strokeWidth={0.6} />
      <g transform={turned ? 'translate(940 0) scale(-1 1)' : undefined} className={fresh(ATTIC, n)}>
        <circle cx={470} cy={216} r={4.6} fill={tone('#A89A70', '#8A8680', blight)} stroke={INK} strokeWidth={0.4} />
        <path d="M463 213h14l-3 -4h-8Z" fill={tone('#2A2018', '#4A4844', blight)} stroke={INK} strokeWidth={0.3} />
        <circle cx={468.4} cy={216} r={0.8} fill={n >= LIT_FROM && n < STEPS ? tint.a : INK} />
        <circle cx={471.8} cy={216.2} r={0.8} fill={n >= LIT_FROM && n < STEPS ? tint.b : INK} />
        <path d="M467.6 219q2.4 1 4.8 0" fill="none" stroke={INK} strokeWidth={0.4} />
      </g>
    </g>
  )
}

/*
 * A cova que o meteorito deixou no chão, perto do poço, depois que o raio o levou: a terra queimada em volta, a crosta
 * vidrada que brilha e, no fundo, os farelos da Cor que ainda piscam (até a derrota).
 */
const PIT: Pt = [604, 318]
const PIT_GLASS = Array.from({ length: 9 }, (_, k): Pt => add(PIT, [(noise(k + 3900) - 0.5) * 36, (noise(k + 3910) - 0.5) * 5]))

function Crater({ n, tint }: { n: number; tint: Tint }) {
  return (
    <g>
      <ellipse cx={PIT[0]} cy={PIT[1]} rx={26} ry={6} fill="#14100E" opacity={0.8} />
      <ellipse cx={PIT[0]} cy={PIT[1] - 0.6} rx={20} ry={4.2} fill="#060406" />
      <path d={`M${PIT[0] - 26} ${PIT[1]}Q${PIT[0]} ${PIT[1] - 9} ${PIT[0] + 26} ${PIT[1]}`} fill="none" stroke="#3A3430" strokeWidth={1.4} />
      {PIT_GLASS.map(([x, y], k) => <path key={k} d={`M${num(x)} ${num(y)}l1.6 -1l1 1.4l-1.8 0.6Z`} fill="#8A8498" opacity={0.6} />)}
      {n >= 3 && n < STEPS && [0, 1, 2].map((k) => <circle key={k} className={STILL ? undefined : 'gardner-twinkle'} cx={PIT[0] + (k - 1) * 7} cy={PIT[1] - 1} r={0.8} fill={k % 2 ? tint.a : tint.b} style={vars({ '--d': `${-k * 0.5}s`, '--t': '1.6s' })} />)}
    </g>
  )
}

/*
 * O barril das maçãs do primeiro outono, enormes e amargas, que ninguém comeu: transbordando, cada vez mais cinzentas,
 * algumas rachadas.
 */
const APPLES: [Pt, number][] = [[[68, NEAR - 18], 4.2], [[76, NEAR - 19], 4.6], [[72, NEAR - 22], 4], [[84, NEAR - 2], 3.6], [[62, NEAR - 1], 3.2]]

function Barrel({ blight }: { blight: number }) {
  const wood = tone('#3A2A1E', ASH, blight)
  return (
    <g>
      <path d={`M62 ${NEAR}Q60 ${NEAR - 8} 62 ${NEAR - 16}H82Q84 ${NEAR - 8} 82 ${NEAR}Z`} fill={wood} stroke={INK} strokeWidth={0.5} />
      <path d={`M61 ${NEAR - 4}H83M61 ${NEAR - 12}H83`} stroke="#1A1410" strokeWidth={1.2} />
      {APPLES.map(([[x, y], r], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={r} fill={tone('#7A2A1A', '#7A7670', blight)} stroke={INK} strokeWidth={0.4} />
          <path d={`M${x} ${num(y - r)}q0.6 -1.6 1.6 -2`} fill="none" stroke="#2A1A10" strokeWidth={0.5} />
          {k % 2 === 0 && <path d={`M${num(x - r * 0.5)} ${num(y - r * 0.2)}l${num(r * 0.4)} ${num(r * 0.3)}l${num(r * 0.3)} ${num(-r * 0.4)}`} fill="none" stroke={INK} strokeWidth={0.5} opacity={blight} />}
          <ellipse cx={num(x - r * 0.35)} cy={num(y - r * 0.35)} rx={num(r * 0.3)} ry={num(r * 0.18)} fill="#FFFFFF" opacity={0.15} />
        </g>
      ))}
    </g>
  )
}

/*
 * Na derrota, o rastro da Cor subindo do chão até o furo das nuvens, ainda aceso, e o brilho que cai dele devagar,
 * apagando: ela foi para onde veio.
 */
const GLITTER = Array.from({ length: 16 }, (_, k): [number, number, number] => [HOLE[0] + (noise(k + 3950) - 0.5) * 30, 90 + noise(k + 3960) * 150, noise(k + 3970) * 4])

function Ascent({ tint }: { tint: Tint }) {
  const def = useDef()
  return (
    <g className="gardner-ascent">
      <path d={`M${HOLE[0] - 6} 300L${HOLE[0] - 2} ${HOLE[1]}H${HOLE[0] + 2}L${HOLE[0] + 6} 300Z`} fill={def.url('gardner-beam')} opacity={0.6} />
      <path d={`M${HOLE[0]} 300V${HOLE[1]}`} stroke={tint.core} strokeWidth={0.6} opacity={0.5} />
      {!STILL && GLITTER.map(([x, y, d], k) => <circle key={k} className="gardner-glitter" cx={num(x)} cy={num(y)} r={0.8} fill={k % 2 ? tint.a : tint.b} style={vars({ '--d': `${num(-d)}s` })} />)}
    </g>
  )
}

/*
 * As duas vacas no pasto atrás do muro, de malhas pretas e brancas, que no conto davam leite ruim e foram ficando
 * cinzentas e secas: pastam de cabeça baixa (gardner-graze) e o rabo espanta as moscas que não há (gardner-swish).
 * Com o dano o pelo acinzenta e as costelas aparecem; cada uma deita e se desfaz em pó no seu degrau (COWS).
 */
const COWS: [Pt, number, number][] = [[[404, 252], 1, 16], [[446, 254], -1, 22]]
const COW_BODY = 'M-13 -4Q-14 -12 -6 -13Q4 -14 11 -12Q15 -10 14 -4Q13 0 8 0H-9Q-13 0 -13 -4Z'
const COW_LEGS = 'M-10 -1l-0.6 7h1.8l0.4 -7ZM-6 -1l0.2 7h1.8l-0.2 -7ZM6 -1l-0.2 7h1.8l0.2 -7ZM10 -1l0.6 7h1.8l-0.6 -7Z'
const COW_HEAD = 'M-13 -10Q-17 -11 -19 -7Q-20 -3 -18 -2Q-15 -2 -14 -5Z'
const COW_SPOTS = 'M-4 -13Q-2 -8 3 -9Q6 -12 4 -13.6ZM8 -12Q7 -7 11 -6Q13 -9 12 -11.6ZM-11 -8Q-9 -4 -6 -6Q-7 -10 -9 -11Z'
const COW_RIBS = 'M-4 -10q1 4 0 8M-1 -10q1 4 0 8M2 -10q1 4 0 8'

function Cows({ n, blight }: { n: number; blight: number }) {
  return (
    <g>
      {COWS.map(([[x, y], dir, from], k) => {
        if (gone(from, n)) {
          return (
            <g key={k} className={fresh(from, n)}>
              <path d={blob([x, y + 4], 15, 3.4, 4100 + k, 0.6)} fill={ASH_LIT} stroke={ASH} strokeWidth={0.4} />
              <path d={`M${x - 8 * dir} ${y + 2}q${-4 * dir} -2 ${-7 * dir} 0M${x + 4} ${y + 3}l3 -2l2 2`} fill="none" stroke={ASH} strokeWidth={0.6} />
              {from === n && !STILL && [0, 1, 2, 3].map((j) => <circle key={j} className="gardner-dust" cx={x + (j - 1.5) * 7} cy={y - 2} r={6} fill={ASH_LIT} style={vars({ '--d': `${j * 0.1}s` })} />)}
            </g>
          )
        }
        const hide = tone('#E8E2D4', '#8A8680', Math.min(1, blight * 1.4))
        const spots = tone('#1E1A18', '#4A4844', blight)
        return (
          <g key={k} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
            <path d={COW_LEGS} fill={hide} stroke={INK} strokeWidth={0.3} />
            <path d={COW_BODY} fill={hide} stroke={INK} strokeWidth={0.45} />
            <path d={COW_SPOTS} fill={spots} />
            {blight > 0.35 && <path d={COW_RIBS} fill="none" stroke={INK} strokeWidth={0.4} opacity={blight * 0.7} />}
            <path d="M4 -1Q5 2 7 1" fill={tone('#D8A8A0', '#8A8680', blight)} />
            <g className={STILL ? undefined : 'gardner-graze'} style={vars({ transformOrigin: '-13px -9px', '--d': `${-k * 1.7}s` })}>
              <path d={COW_HEAD} fill={hide} stroke={INK} strokeWidth={0.45} />
              <path d="M-14 -10.4l-1 -2.4M-16 -10.6l-0.2 -2.6" stroke={tone('#C8B890', ASH_LIT, blight)} strokeWidth={0.6} />
              <circle cx={-16} cy={-8} r={0.4} fill={INK} />
              <path d="M-19.4 -4.4Q-18 -2 -17 -2.6" fill="none" stroke={INK} strokeWidth={0.4} />
            </g>
            <g className={STILL ? undefined : 'gardner-swish'} style={vars({ transformOrigin: '13px -10px', '--d': `${-k * 0.9}s` })}>
              <path d="M13 -10Q16 -6 15 2" fill="none" stroke={hide} strokeWidth={0.7} />
              <path d="M14.4 1l1 2.4l0.6 -2.6Z" fill={spots} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

/*
 * O cepo de rachar lenha na frente do telheiro, com o machado cravado e as lascas em volta: a madeira acinzenta com
 * blight, e no ELL_FALL, quando a ala desaba, o machado cai do cepo.
 */
const CHIPS = Array.from({ length: 9 }, (_, k): [Pt, number] => [[248 + noise(k + 4200) * 22, 262 + noise(k + 4210) * 4], (noise(k + 4220) - 0.5) * 120])

function Block({ n, blight }: { n: number; blight: number }) {
  const wood = tone('#5A4634', ASH, blight)
  const fell = gone(ELL_FALL, n)
  return (
    <g>
      {CHIPS.map(([[x, y], turn], k) => <path key={k} d={`M${num(x - 1.4)} ${num(y)}h2.8l-0.6 0.9h-1.8Z`} fill={tone('#A88A64', ASH_LIT, blight)} transform={`rotate(${num(turn)} ${num(x)} ${num(y)})`} />)}
      <path d="M252 264V256Q258 254 264 256V264Z" fill={wood} stroke={INK} strokeWidth={0.5} />
      <ellipse cx={258} cy={256} rx={6} ry={1.6} fill={tone('#8A7050', ASH_LIT, blight)} stroke={INK} strokeWidth={0.4} />
      <path d="M255 256.4a3 0.8 0 1 0 6 0" fill="none" stroke={INK} strokeWidth={0.25} opacity={0.5} />
      <g className={fell ? fresh(ELL_FALL, n) : undefined} transform={fell ? 'translate(10 8) rotate(78 258 256)' : undefined}>
        <path d="M257 256L262 244" stroke={tone('#7A5A3A', ASH, blight)} strokeWidth={1.1} strokeLinecap="round" />
        <path d="M255.4 257.4L257.8 253.2L260.4 255.2L258 258Z" fill={tone('#6A6A6E', '#8A8884', blight)} stroke={INK} strokeWidth={0.35} />
      </g>
    </g>
  )
}

/*
 * As moitas de lilás junto da casa, que na isca estão em flor e no cenário vão perdendo as folhas e acinzentando; do
 * TIPS_FROM em diante algumas pontas pegam a Cor, flores erradas como as do conto.
 */
const SHRUBS: [Pt, number, number][] = [[[76, 258], 11, 4300], [[142, 259], 8, 4310], [[206, 256], 7, 4320]]

function Shrubs({ n, blight, tint, leafy }: { n: number; blight: number; tint: Tint; leafy?: boolean }) {
  const leaves = leafy ? 1 : Math.max(0, 1 - blight * 1.2)
  return (
    <g>
      {SHRUBS.map(([[x, y], r, seed], k) => (
        <g key={k}>
          <path d={blob([x, y - r * 0.5], r, r * 0.6, seed, 0.6)} fill={leafy ? '#2A4424' : tone('#1A2418', '#4E4C48', blight)} opacity={0.5 + leaves * 0.5} />
          <path d={`M${x} ${y}l-3 ${num(-r * 0.8)}M${x} ${y}l1 ${num(-r)}M${x} ${y}l4 ${num(-r * 0.7)}`} fill="none" stroke={tone('#2E241C', ASH, blight)} strokeWidth={0.6} opacity={1.2 - leaves} />
          {leafy && [0, 1, 2, 3].map((j) => <ellipse key={j} cx={num(x - r * 0.6 + j * r * 0.4)} cy={num(y - r * (0.7 + noise(seed + j) * 0.4))} rx={1.4} ry={2.2} fill={j % 2 ? '#B48AD0' : '#9A70C0'} />)}
          {!leafy && gone(TIPS_FROM, n) && n < STEPS && [0, 1].map((j) => <circle key={j} cx={num(x - r * 0.4 + j * r * 0.8)} cy={num(y - r * 0.9)} r={1} fill={j % 2 ? tint.a : tint.b} opacity={0.8} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * O cocho dos bichos na frente do celeiro, de tábuas, cheio com a água do poço: a água pega a Cor do degrau 3 em diante
 * (como a do poço, que no conto ficou ruim), brilha forte do LIT_FROM e seca no FADE_FROM, deixando a crosta cinzenta
 * rachada no fundo; a madeira acinzenta com blight e uma tábua solta cai no BARN_FALL.
 */
const TROUGH: Pt = [568, 262]

function Trough({ n, blight, tint }: { n: number; blight: number; tint: Tint }) {
  const def = useDef()
  const wood = tone('#5A4030', ASH, blight)
  const [x, y] = TROUGH
  const dry = n >= FADE_FROM
  return (
    <g>
      <ellipse cx={x} cy={y + 1} rx={15} ry={1.6} fill={INK} opacity={0.35} />
      <path d={`M${x - 12} ${y}V${y - 5}H${x + 12}V${y}Z`} fill={wood} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 12} ${y - 2.6}H${x + 12}M${x - 10} ${y}v2.4M${x + 10} ${y}v2.4`} stroke={INK} strokeWidth={0.5} />
      <ellipse cx={x} cy={y - 5} rx={12} ry={1.6} fill={dry ? ASH : n >= 3 ? tint.deep : '#1E2A30'} stroke={INK} strokeWidth={0.4} />
      {n >= 3 && !dry && <ellipse cx={x} cy={y - 5} rx={10.6} ry={1.1} fill={n >= LIT_FROM ? tint.a : tint.b} opacity={n >= LIT_FROM ? 0.7 : 0.35} />}
      {n >= LIT_FROM && !dry && <circle className={STILL ? undefined : 'gardner-pulse'} cx={x} cy={y - 6} r={12} fill={def.url('gardner-glow')} style={vars({ transformOrigin: origin([x, y - 6]) })} />}
      {dry && <path className={fresh(FADE_FROM, n)} d={`M${x - 8} ${y - 5}l3 0.6l2 -0.8l3 0.7M${x + 1} ${y - 5.2}l3 0.4l3 -0.6`} fill="none" stroke={INK} strokeWidth={0.4} />}
      {gone(BARN_FALL, n) ? (
        <path className={fresh(BARN_FALL, n)} d={`M${x + 8} ${y + 2}l12 -1l0.4 1.6l-12 1Z`} fill={wood} stroke={INK} strokeWidth={0.4} />
      ) : (
        <path d={`M${x + 12} ${y - 5}l6 -6l1 1l-6 6Z`} fill={wood} stroke={INK} strokeWidth={0.4} />
      )}
    </g>
  )
}

// --- Defs ---

export function GardnerDefs({ tint }: { tint: Tint }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('gardner-sky')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#05040A" />
        <stop offset=".45" stopColor="#100C1A" />
        <stop offset=".75" stopColor="#1E1826" />
        <stop offset="1" stopColor="#302A32" />
      </linearGradient>
      <radialGradient id={def.id('gardner-cast')} cx=".5" cy="1" r=".8">
        <stop offset="0" stopColor={tint.a} stopOpacity={0.35} />
        <stop offset=".45" stopColor={tint.b} stopOpacity={0.12} />
        <stop offset="1" stopColor={tint.deep} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('gardner-moon-halo')}>
        <stop offset="0" stopColor="#C8C4B4" stopOpacity={0.3} />
        <stop offset=".4" stopColor="#8A8698" stopOpacity={0.1} />
        <stop offset="1" stopColor="#8A8698" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('gardner-cloud')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A2632" />
        <stop offset=".6" stopColor="#16121E" />
        <stop offset="1" stopColor="#0E0A14" />
      </linearGradient>
      <radialGradient id={def.id('gardner-glow')}>
        <stop offset="0" stopColor={tint.core} stopOpacity={0.7} />
        <stop offset=".3" stopColor={tint.a} stopOpacity={0.35} />
        <stop offset=".7" stopColor={tint.b} stopOpacity={0.1} />
        <stop offset="1" stopColor={tint.b} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('gardner-hill-far')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1A1824" />
        <stop offset="1" stopColor="#0E0C14" />
      </linearGradient>
      <linearGradient id={def.id('gardner-hill-mid')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#14121C" />
        <stop offset="1" stopColor="#0A0810" />
      </linearGradient>
      <linearGradient id={def.id('gardner-hill-near')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#100E16" />
        <stop offset="1" stopColor="#08060C" />
      </linearGradient>
      <linearGradient id={def.id('gardner-window')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={tint.core} />
        <stop offset=".5" stopColor={tint.a} />
        <stop offset="1" stopColor={tint.b} />
      </linearGradient>
      <linearGradient id={def.id('gardner-beam')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor={tint.core} stopOpacity={0.9} />
        <stop offset=".2" stopColor={tint.a} stopOpacity={0.55} />
        <stop offset=".6" stopColor={tint.b} stopOpacity={0.25} />
        <stop offset="1" stopColor={tint.b} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('gardner-lamp')}>
        <stop offset="0" stopColor="#FFE6A0" stopOpacity={0.6} />
        <stop offset=".35" stopColor="#E8A040" stopOpacity={0.2} />
        <stop offset="1" stopColor="#E8A040" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('gardner-field')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#141A10" />
        <stop offset="1" stopColor="#1E2416" />
      </linearGradient>
      <linearGradient id={def.id('gardner-ground')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1E2418" />
        <stop offset=".5" stopColor="#181C14" />
        <stop offset="1" stopColor="#0E100C" />
      </linearGradient>
      <linearGradient id={def.id('gardner-heath')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6A6862" />
        <stop offset=".6" stopColor="#4A4844" />
        <stop offset="1" stopColor="#2A2826" />
      </linearGradient>
      <linearGradient id={def.id('gardner-mist')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={tint.b} stopOpacity={0} />
        <stop offset=".5" stopColor={tint.a} stopOpacity={0.14} />
        <stop offset="1" stopColor={tint.b} stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

// --- O cenário ---

// A fazenda na camada do meio: o campo e a horta, os muros, o pomar, o celeiro, o varal, a casa, o rebolo, o poço e os
// fogos soltos; ao acordar, o poço estoura.
function Farm({ n, blight, tint, wake }: { n: number; blight: number; tint: Tint; wake: boolean }) {
  return (
    <g>
      <Fields n={n} blight={blight} tint={tint} />
      <Cows n={n} blight={blight} />
      <Walls n={n} blight={blight} />
      <Haystack n={n} blight={blight} />
      {ORCHARD.map((t, k) => <OrchardTree key={k} t={t} n={n} blight={blight} tint={tint} />)}
      <Barn n={n} blight={blight} />
      <Hogs n={n} blight={blight} />
      <Trough n={n} blight={blight} tint={tint} />
      <Scarecrow n={n} blight={blight} tint={tint} />
      <Clothesline n={n} blight={blight} tint={tint} />
      <Farmhouse n={n} blight={blight} tint={tint} />
      <Shrubs n={n} blight={blight} tint={tint} />
      <Block n={n} blight={blight} />
      <Grindstone blight={blight} />
      <Well n={n} blight={blight} tint={tint} />
      {wake && <WellBurst tint={tint} />}
      <Wisps n={n} tint={tint} />
    </g>
  )
}

/**
 * O cenário do dragão da Cor: a fazenda dos Gardner na noite em que a Cor foi embora (ver o topo). n é o degrau de dano
 * do dragão (0 a 24, a derrota); speed, a velocidade do chão; wake, o instante em que ele sai do poço.
 */
export function Gardner({ speed, n, wake = false }: { speed: number; n: number; wake?: boolean }) {
  const lost = n >= STEPS
  const tint = tintOf(Math.min(n, STEPS - 1))
  const blight = blightOf(n)
  const glow = lost ? 0.04 : Math.min(1, 0.3 + n * 0.035) * (n >= FADE_FROM ? 0.75 : 1)
  const fog = lost ? 0.25 : Math.min(0.9, 0.35 + n * 0.022)
  return (
    <svg overflow="hidden">
      <GardnerDefs tint={tint} />
      <Sky n={n} tint={tint} glow={glow} lost={lost} />
      <Layer speed={speed} factor={0.05}>
        <Hills n={n} tint={tint} glow={glow} />
      </Layer>
      <Layer speed={speed} factor={0.1}>
        <Woods n={n} tint={tint} />
      </Layer>
      <Layer speed={speed} factor={0.2}>
        <Farm n={n} blight={blight} tint={tint} wake={wake} />
      </Layer>
      <Layer speed={speed} factor={0.4}>
        <Near n={n} blight={blight} tint={tint} />
        <Milestone blight={blight} />
      </Layer>
      <Layer speed={speed} factor={1}>
        <Ground n={n} blight={blight} tint={tint} />
        <Crater n={n} tint={tint} />
        <Veins n={n} tint={tint} />
      </Layer>
      {lost && <Ascent tint={tint} />}
      <Mist n={n} tint={tint} fog={fog} />
      <Debris n={n} />
    </svg>
  )
}

// Para a isca: o pano de fundo dela é o mesmo campo, ainda verde (ver ColourDragon).
export function Homestead({ tint, children }: { tint: Tint; children?: ReactNode }) {
  return (
    <g>
      <Woods n={0} tint={tint} leafy />
      <Fields n={0} blight={0} tint={tint} />
      <Cows n={0} blight={0} />
      <Walls n={0} blight={0} />
      {ORCHARD.slice(1).map((t, k) => <OrchardTree key={k} t={t} n={0} blight={0} tint={tint} leafy />)}
      <Barn n={0} blight={0} />
      <Trough n={0} blight={0} tint={tint} />
      <Clothesline n={0} blight={0} tint={tint} />
      <Farmhouse n={0} blight={0} tint={tint} />
      <Shrubs n={0} blight={0} tint={tint} leafy />
      <Block n={0} blight={0} />
      <Grindstone blight={0} />
      {children}
    </g>
  )
}
