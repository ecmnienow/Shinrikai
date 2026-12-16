import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, blob, Censored, curveOf, frame, noise, num, polar, pt, samples, STILL, useDef, type Pt } from './art'
import { Cocytus, type IceEntry } from './Cocytus'
import { DRAGON, Dragon, Grain, HEAD_FIT, NECK, PLUMES, SCALES, TAIL_HALF, TAIL_LEN, TORSO, UPPER, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { Layer } from './Graveyard'
import { PATH, Purgatorio } from './Purgatorio'
import { CHEEK_FOLD, morph, WEB_FOLD } from './WindDragon'
import { cracks } from './Zirnitra'

/*
 * Abadom, o dragão caído. A lore junta três textos que falam do mesmo anjo:
 * - No Apocalipse, uma estrela cai do céu e recebe a chave do poço do abismo (9:1); do poço sobem os gafanhotos de rosto
 *   humano, coroa de ouro e cauda de escorpião, e o rei deles é o anjo do abismo, Abadom em hebraico e Apoliom em grego
 *   (9:3-11). Mais adiante, um anjo desce do céu com a chave do abismo e uma grande corrente e prende o dragão (20:1-3).
 * - Em hebraico, saraf é tanto o serafim de seis asas de Isaías (6:2) quanto a serpente ardente do deserto (Números
 *   21:6). O serafim e a serpente têm o mesmo nome: caído, ele virou dragão.
 * - Na Comédia de Dante, o fundo do inferno é o Cocito, o lago gelado onde o anjo caído fica preso até o peito, roendo
 *   um traidor e chorando sangue (Inferno XXXIV). De lá um caminho sobe à praia do Purgatório, onde o anjo da porta grava
 *   sete P na testa de quem entra (Purgatório IX), um P para cada pecado, e cada cornija do monte apaga um; no alto estão
 *   o muro de fogo, o Lete, que lava a lembrança do pecado, o Eunoé, que devolve a do bem, e o céu.
 *
 * A batalha é a volta dele. Começa negro, de focinho em sangue, com a coroa de chifres (a auréola que quebrou na
 * queda), crânios de condenados pendurados nos espinhos, a chave do abismo marcada a fogo no flanco e a nuvem de
 * gafanhotos em volta. Cada golpe racha a casca negra e deixa a luz passar. Ele sobe o caminho de Dante (Purgatorio):
 * lava o sangue no córrego da natural burella e no orvalho da praia, recebe os sete P na porta, apaga um P por cornija,
 * atravessa o fogo e sai emplumado, branco. No Paraíso Terrestre recupera a auréola e as outras quatro asas do serafim.
 * Derrotado, prostra-se no Empíreo como os anjos diante do trono (Ap 7:11), com as seis asas de Isaías (duas cobrindo o
 * rosto, duas os pés, duas abertas), e diante dele ficam a chave e a grande corrente, de ouro: agora ele é o anjo que
 * desce para prender o dragão.
 *
 * Vinte e oito degraus por batalha (ver o que cada um traz em PATH, HORNS_OUT e nos degraus abaixo); com menos pontos de
 * vida que degraus, um golpe pula degraus e o que eles trazem vem junto. 0 a 2: a isca, preso no gelo do Cocito (ver
 * Cocytus). 3 a 6: solto no Cocito, sanguinário. 7 a 9: a natural burella. 10 e 11: a praia. 12: a porta. 13 a 19: as
 * sete cornijas (a 19 é o fogo). 20 a 26: o Paraíso Terrestre. 27: a subida. 28 (derrota): o Empíreo.
 */
const STEPS = 28
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair perto dos 87,5% dos outros (3 de 28) e as faixas do Dragon nos 7, 14 e 21.
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Duração do gelo estourando (wake) ou se refazendo (sleep), a mesma das animações do Cocytus no index.css.
const WAKE_MS = 2800

// Chifres da coroa: o degrau em que cada um quebra (o último na porta, diante do anjo); na soberba caem os tocos.
const HORNS_OUT = [4, 5, 6, 7, 8, 9, 12]
const PRIDE = PATH.terraces
// Crânios pendurados nas correntes dos espinhos: o degrau em que cada corrente arrebenta.
const TROPHIES_OUT = [4, 6, 8]
// O córrego da burella lava as patas; o orvalho da praia, o rosto e o peito; na praia as fendas de fogo se fecham.
const WASHED_LEGS = PATH.burella
const WASHED_FACE = PATH.shore
const SEALED = PATH.shore + 1
// Saindo da burella ele torna a ver as estrelas: a primeira acende no olho.
const STAR = PATH.shore - 1
// Os pecados das cornijas, na ordem do monte: cada um apaga um P e o nome dele sobe do P (ver Moments).
const SINS = ['soberba', 'inveja', 'ira', 'preguiça', 'avareza', 'gula', 'luxúria']
const ENVY = PATH.terraces + 1
const WRATH = PATH.terraces + 2
const SLOTH = PATH.terraces + 3
const GREED = PATH.terraces + 4
const GLUTTONY = PATH.terraces + 5
// Paraíso Terrestre: o Lete lava a fuligem do fogo, o Eunoé emenda a ouro as cicatrizes, a auréola volta e, depois, as
// outras duas pares de asas do serafim.
const LETHE = PATH.eden
const EUNOE = PATH.eden + 1
const HALO = PATH.eden + 2
const UPPER_PAIR = PATH.eden + 3
const GLORY = PATH.eden + 4
const LOWER_PAIR = PATH.eden + 5
const MORNING = PATH.eden + 6

const vars = (v: Record<string, string | number>) => v as CSSProperties
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('')}`
// Cor no degrau n, passando aos poucos de uma chave [degrau, cor] à seguinte.
const ramp = (keys: [number, string][]) => (n: number) => {
  const k = keys.findIndex(([step]) => step > n)
  if (k === 0) return keys[0][1]
  if (k === -1) return keys[keys.length - 1][1]
  const [[a, from], [b, to]] = [keys[k - 1], keys[k]]
  return mix(from, to, (n - a) / (b - a))
}
// Gelo na isca, negro no abismo, cinza de penitência nas cornijas, marfim saindo do fogo e branco no alto.
const SKIN = ramp([[0, '#262A36'], [2, '#1E1A22'], [3, '#1A1112'], [9, '#1C1314'], [12, '#2B2526'], [13, '#3C3637'], [18, '#9A9493'], [19, '#E2DCD0'], [27, '#FAF7EF']])
const FAR = ramp([[0, '#10121A'], [3, '#0B0708'], [12, '#151112'], [18, '#4C4747'], [19, '#9C9AA2'], [27, '#C4C3CC']])
const BELLY = ramp([[0, '#363A48'], [3, '#3E1513'], [9, '#3A1816'], [12, '#3A302E'], [18, '#B4AA9E'], [19, '#EEE2C8'], [27, '#FFF4DA']])
const MEMBRANE = ramp([[0, '#262B3A'], [3, '#2C0B0D'], [9, '#2E0E10'], [12, '#2E2224'], [18, '#8A8282'], [19, '#E9E2D6'], [27, '#F7F3EA']])
const FAR_MEMBRANE = ramp([[0, '#151822'], [3, '#170506'], [12, '#1A1314'], [18, '#4E4848'], [19, '#A6A3AA'], [27, '#C9C7CF']])
const LIGHT = ramp([[0, '#B8D4FF'], [3, '#7A3430'], [9, '#7A3A34'], [12, '#8A7470'], [18, '#E0D8D0'], [19, '#FFF2D0']])
const five = (c: string) => [c, c, c, c, c]

const BLOOD = '#6E0A0A'
const GORE = '#A0140E'
const HELL = '#FF3A1A'
const GOLD = '#E8B848'
const GOLD_LIGHT = '#FFF1C0'
const HALO_GOLD = '#FFE08A'
const ASH = '#B8B2AE'
const FROST = '#D8ECFF'
const INK = '#2A2220'

// Olho: vermelho até a inveja, dourado depois e, perto do alto, quase branco.
const eyeOf = (n: number) => (n < ENVY ? ['#FFD8C8', '#FF2A12', '#4A0202'] : n < MORNING ? ['#FFFBE8', '#F2C24A', '#8A5A10'] : ['#FFFFFF', '#FFF2BC', '#C9A244'])
// Fogo do abismo até a ira; depois, fogo de glória.
const fireOf = (n: number) => (n < WRATH
  ? [['#FF4A1A', '#7A0808', '#140202'], ['#FFA060', '#D8200E', '#4A0606'], ['#FFE8B0', '#FF6A2A', '#A01208']]
  : [['#FFF4D0', '#FFD66A', '#D89A2A'], ['#FFFFFF', '#FFF0B8', '#FFCC50'], ['#FFFFFF', '#FFFFFF', '#FFF2C8']])

/*
 * Fendas de fogo do inferno, que ele traz desde a queda: geladas na isca, em brasa no abismo, esfriando na burella,
 * fechadas em cicatriz na praia, escondidas pelas penas ao sair do fogo e, depois do Eunoé, emendadas a ouro.
 */
type Heat = 'frost' | 'hot' | 'cool' | 'scar' | 'none' | 'gold'
const heatOf = (n: number): Heat => (n < LURE_STEPS ? 'frost' : n < PATH.burella + 1 ? 'hot' : n < SEALED ? 'cool' : n < PATH.fire ? 'scar' : n < EUNOE ? 'none' : 'gold')

function Fissure({ d, n, w = 1 }: { d: string; n: number; w?: number }) {
  const heat = heatOf(n)
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  if (heat === 'none') return null
  if (heat === 'frost') return <path d={d} {...line} stroke={FROST} strokeWidth={1.1 * w} opacity={0.55} />
  if (heat === 'scar') return <g {...line}><path d={d} stroke="#000000" strokeWidth={1.4 * w} opacity={0.3} /><path d={d} stroke="#FFFFFF" strokeWidth={0.4 * w} opacity={0.12} transform="translate(0.4 0.5)" /></g>
  const [halo, core, thread] = heat === 'gold' ? [HALO_GOLD, GOLD, '#FFFBEA'] : heat === 'hot' ? [HELL, '#E8240E', '#FFD0A0'] : ['#6A140C', '#9A2A16', '#D86A3A']
  return (
    <g className={heat === 'gold' ? undefined : 'abaddon-pulse'} {...line}>
      <path d={d} stroke={halo} strokeWidth={4 * w} opacity={heat === 'gold' ? 0.3 : 0.22} />
      <path d={d} stroke={core} strokeWidth={1.5 * w} />
      <path d={d} stroke={thread} strokeWidth={0.5 * w} />
    </g>
  )
}

/*
 * Rachaduras de luz: cada golpe abre uma na casca negra (from, o degrau), com a borda escura e a luz branca por dentro;
 * a do degrau atual entra estourando (abaddon-open). No fogo a casca queima inteira e elas somem com ela.
 */
type Crack = { from: number; d: string }
function Light({ list, n, w = 1 }: { list: Crack[]; n: number; w?: number }) {
  if (n >= PATH.fire) return null
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {list.filter(({ from }) => from <= n).map(({ from, d }) => (
        <g key={from} className={from === n ? 'abaddon-open' : undefined}>
          <path d={d} stroke="#050304" strokeWidth={2.6 * w} />
          <path className="abaddon-shine" d={d} stroke="#FFE9B0" strokeWidth={5 * w} opacity={0.22} />
          <path d={d} stroke="#FFFBEA" strokeWidth={1.1 * w} />
        </g>
      ))}
    </g>
  )
}

// Manchas de cinza nas cornijas: a casca vira cinza de penitência aos poucos, com a borda mais escura e lascas soltas.
type Patch = [Pt, number, number, number]
function Ash({ spots, n, seed }: { spots: Patch[]; n: number; seed: number }) {
  if (n < PATH.terraces || n >= PATH.fire) return null
  return (
    <g>
      {spots.filter(([, , , from]) => from <= n).map(([c, rx, ry, from], k) => (
        <g key={k} className={from === n ? 'abaddon-open' : undefined}>
          <path d={blob(c, rx + 1.2, ry + 1, seed + k * 7, 0.6)} fill="#1A1616" opacity={0.35} />
          <path d={blob(c, rx, ry, seed + k * 7, 0.6)} fill={ASH} opacity={0.55} />
          <path d={`M${pt(add(c, [-rx * 0.5, -ry * 0.2]))}l${num(rx * 0.3)} ${num(ry * 0.4)}l${num(rx * 0.35)} ${num(-ry * 0.3)}`} fill="none" stroke="#3A3434" strokeWidth={0.5} />
        </g>
      ))}
    </g>
  )
}

// Fuligem do fogo nas penas recém-saídas dele: some no Lete.
function Soot({ spots, n, seed }: { spots: Patch[]; n: number; seed: number }) {
  if (n !== PATH.fire) return null
  return <g>{spots.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, seed + k * 5, 0.7)} fill="#2A2422" opacity={0.3} />)}</g>
}

/** Fio de sangue pendendo de at, esticando e voltando devagar até a gota; parado quando live é falso. */
function Drip({ at: [x, y], len, seed, live = true, color = BLOOD }: { at: Pt; len: number; seed: number; live?: boolean; color?: string }) {
  const bend = (noise(seed) - 0.5) * 3
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={live && !STILL ? 'abaddon-drip' : undefined} style={vars({ '--t': `${num(2.4 + noise(seed + 1) * 2)}s` })}>
        <path d={`M-1.2 -1Q${num(bend - 0.4)} ${num(len * 0.6)} ${num(bend - 0.8)} ${len}A1.2 1.2 0 1 0 ${num(bend + 0.8)} ${len}Q${num(bend + 0.4)} ${num(len * 0.6)} 1.2 -1Z`} fill={color} />
        <path d={`M-0.4 0Q${num(bend - 0.2)} ${num(len * 0.5)} ${num(bend - 0.3)} ${num(len - 1)}`} fill="none" stroke="#FF8A70" strokeWidth={0.35} opacity={0.5} />
      </g>
    </g>
  )
}

/*
 * Pena de base p, apontando para deg (graus, 0 para trás), de comprimento len e meia largura w, curvando bend para a
 * normal: vexilo de ponta arredondada, mais largo do lado de fora, raque e barbas abrindo da raque para a ponta.
 */
const feather = (p: Pt, deg: number, len: number, w: number, bend = 0) => {
  const d = polar(1, deg)
  const P = (a: number, b: number) => pt(add(p, [d[0] * a * len - d[1] * (b * w + bend * a * a * len * 0.12), d[1] * a * len + d[0] * (b * w + bend * a * a * len * 0.12)]))
  return {
    vane: `M${P(0, -0.25)}C${P(0.2, -1)} ${P(0.65, -1.02)} ${P(0.9, -0.62)}Q${P(1.02, -0.3)} ${P(1, 0.05)}Q${P(0.96, 0.42)} ${P(0.8, 0.62)}C${P(0.55, 0.85)} ${P(0.18, 0.72)} ${P(0, 0.2)}Z`,
    shaft: `M${P(-0.05, 0)}Q${P(0.5, 0.06)} ${P(0.97, 0)}`,
    barbs: [0.25, 0.42, 0.59, 0.76].map((a) => `M${P(a, 0)}Q${P(a + 0.07, -0.5)} ${P(a + 0.15, -0.88)}M${P(a + 0.03, 0)}Q${P(a + 0.1, 0.5)} ${P(a + 0.17, 0.8)}`).join(''),
  }
}

// Pena do serafim: branca, com a sombra azulada junto à raque, as barbas finas e a raque de ouro.
function Plume({ f, fill = '#FBF8F0', shade = '#C8CCD8', shaft = GOLD, edge = '#8A8478' }: { f: ReturnType<typeof feather>; fill?: string; shade?: string; shaft?: string; edge?: string }) {
  return (
    <g>
      <path d={f.vane} fill={fill} stroke={edge} strokeWidth={0.45} strokeOpacity={0.7} />
      <path d={f.barbs} fill="none" stroke={shade} strokeWidth={0.4} opacity={0.7} />
      <path d={f.shaft} fill="none" stroke={shaft} strokeWidth={0.6} strokeLinecap="round" />
    </g>
  )
}

// Agita em volta de base, girando até amp graus e voltando, em dur segundos.
function Flutter({ base, amp, dur, delay = 0, children }: { base: Pt; amp: number; dur: number; delay?: number; children: ReactNode }) {
  return (
    <g>
      {amp > 0 && !STILL && <animateTransform attributeName="transform" type="rotate" values={[0, amp, -amp * 0.4, amp * 0.25, 0].map((a) => `${num(a)} ${pt(base)}`).join(';')} dur={`${num(dur)}s`} begin={`${num(-delay)}s`} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

// Ponto da borda de uma curva do contorno, d px para fora (normal) e a direção dela em graus.
const rim = (curve: Pt[], t: number, d = 0): [Pt, number] => {
  const { tx, ty, nx, ny } = frame(curve, t)
  return [add(at(curve, t), [nx * d, ny * d]), angleOf([0, 0], [tx, ty])]
}

// Degradês, no começo das defs do Dragon: as asas, desenhadas antes do tronco, já os usam.
const Defs = ({ n }: { n: number }) => (
  <defs>
    {/*
      * Escamas em meia-lua, em fiadas desencontradas, do tom da pele: o vinco mais escuro, a borda de baixo pegando a
      * luz. Na casca negra e na cinza; o fogo as queima com ela.
      */}
    <pattern id="abaddon-scales" patternUnits="userSpaceOnUse" width={9} height={7}>
      <path d="M0 7Q4.5 1 9 7M-4.5 3.5Q0 -2.5 4.5 3.5M4.5 3.5Q9 -2.5 13.5 3.5" fill="none" stroke={mix(SKIN(n), '#000000', 0.6)} strokeWidth={0.7} />
      <path d="M1.6 5.8Q4.5 2.6 7.4 5.8M-2.9 2.3Q0 -0.9 2.9 2.3" fill="none" stroke={mix(SKIN(n), '#FFFFFF', 0.16)} strokeWidth={0.35} />
    </pattern>
    {/* Escamas maiores e mais gastas para as patas e a cauda. */}
    <pattern id="abaddon-plates" patternUnits="userSpaceOnUse" width={12} height={8} patternTransform="rotate(-18)">
      <path d="M0 8Q6 0.5 12 8M-6 4Q0 -3.5 6 4M6 4Q12 -3.5 18 4" fill="none" stroke={mix(SKIN(n), '#000000', 0.55)} strokeWidth={0.8} />
      <path d="M2.4 6.6Q6 2.8 9.6 6.6" fill="none" stroke={mix(SKIN(n), '#FFFFFF', 0.14)} strokeWidth={0.4} />
    </pattern>
    <linearGradient id="abaddon-horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#5A4A50" />
      <stop offset=".5" stopColor="#1A1216" />
      <stop offset="1" stopColor="#050304" />
    </linearGradient>
    <linearGradient id="abaddon-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFF6D0" />
      <stop offset=".45" stopColor={GOLD} />
      <stop offset="1" stopColor="#8A5A14" />
    </linearGradient>
    <radialGradient id="abaddon-eyeglow">
      <stop offset="0" stopColor={HELL} stopOpacity={0.8} />
      <stop offset=".45" stopColor={HELL} stopOpacity={0.3} />
      <stop offset="1" stopColor="#5A0000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="abaddon-eyelight">
      <stop offset="0" stopColor="#FFF4C8" stopOpacity={0.85} />
      <stop offset=".45" stopColor={HALO_GOLD} stopOpacity={0.3} />
      <stop offset="1" stopColor={HALO_GOLD} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="abaddon-glow">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
      <stop offset=".35" stopColor={GOLD_LIGHT} stopOpacity={0.55} />
      <stop offset="1" stopColor={HALO_GOLD} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="abaddon-ember">
      <stop offset="0" stopColor="#FF7A3A" stopOpacity={0.7} />
      <stop offset=".5" stopColor="#C0180A" stopOpacity={0.3} />
      <stop offset="1" stopColor="#400000" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="abaddon-vapor">
      <stop offset="0" stopColor="#F4F8FF" stopOpacity={0.6} />
      <stop offset="1" stopColor="#F4F8FF" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="abaddon-smoke">
      <stop offset="0" stopColor="#141012" stopOpacity={0.8} />
      <stop offset=".6" stopColor="#201A1C" stopOpacity={0.35} />
      <stop offset="1" stopColor="#201A1C" stopOpacity={0} />
    </radialGradient>
    {/* Penas de voo: claras na raiz, com a ponta pegando um pouco de ouro e a sombra azulada perto do corpo. */}
    <radialGradient id="abaddon-flight" gradientUnits="userSpaceOnUse" cx="398" cy="166" r="230">
      <stop offset=".3" stopColor="#7A86A8" stopOpacity={0.28} />
      <stop offset=".75" stopColor="#FFFFFF" stopOpacity={0} />
      <stop offset="1" stopColor={HALO_GOLD} stopOpacity={0.35} />
    </radialGradient>
    <linearGradient id="abaddon-frost" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={FROST} stopOpacity={0.55} />
      <stop offset=".5" stopColor={FROST} stopOpacity={0.12} />
      <stop offset="1" stopColor={FROST} stopOpacity={0.4} />
    </linearGradient>
    {/* Madeira das lanças: clara em cima, escura embaixo. */}
    <linearGradient id="abaddon-shaft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#A8885A" />
      <stop offset=".5" stopColor="#6A5034" />
      <stop offset="1" stopColor="#2A1C10" />
    </linearGradient>
    <linearGradient id="abaddon-veins" gradientUnits="userSpaceOnUse" x1="340" y1="20" x2="560" y2="180">
      <stop offset="0" stopColor={HELL} stopOpacity={0.9} />
      <stop offset="1" stopColor="#7A0A06" stopOpacity={0.6} />
    </linearGradient>
  </defs>
)

// --- Cabeça (nas coordenadas dela, antes de encolher; ver HEAD_FIT do Dragon) ---

/*
 * Coroa de chifres: a auréola que quebrou na queda e endureceu em sete chifres negros, saindo do alto do crânio em
 * leque e deitados para trás, com anéis e a ponta lascada. Cada um quebra no seu degrau (HORNS_OUT) e fica o toco, que
 * cai na soberba (PRIDE) deixando só a marca.
 */
const CROWN = [[0.12, 14], [0.3, 20], [0.48, 24], [0.66, 22], [0.84, 18], [1.02, 14], [1.18, 10]].map(([t, len], k) => {
  const curve = t <= 1 ? curveOf(UPPER, 0) : curveOf(UPPER, 1)
  const [base, dir] = rim(curve, t <= 1 ? t : t - 1, -1)
  return { base, deg: dir + 90 + 34 - k * 3, len, w: 3.2 - k * 0.15 }
})
const crownHorn = ({ base: [x, y], deg, len, w }: (typeof CROWN)[number], broken: boolean) => {
  const l = broken ? len * 0.32 : len
  const d = polar(1, deg)
  // Curva para trás (para +x) e afina até a ponta; quebrado, a ponta vira serrilha.
  const P = (a: number, b: number): Pt => [x + d[0] * a * l - d[1] * b + a * a * l * 0.22, y + d[1] * a * l + d[0] * b]
  const tip = broken ? `L${pt(P(1, w * 0.4))}L${pt(P(0.86, w * 0.05))}L${pt(P(1.05, -w * 0.3))}` : `Q${pt(P(0.9, w * 0.25))} ${pt(P(1, 0))}`
  return {
    outline: `M${pt(P(0, w))}Q${pt(P(0.55, w * 0.8))} ${pt(P(0.85, w * 0.35))}${tip}Q${pt(P(0.6, -w * 0.6))} ${pt(P(0, -w))}Z`,
    rings: broken ? '' : [0.25, 0.45, 0.65].map((a) => `M${pt(P(a, w * (1 - a * 0.7)))}L${pt(P(a + 0.04, -w * (1 - a * 0.7)))}`).join(''),
    shine: `M${pt(P(0.08, -w * 0.5))}Q${pt(P(0.45, -w * 0.45))} ${pt(P(broken ? 0.9 : 0.8, -w * 0.15))}`,
    // O pedaço que cai ao quebrar: do toco à ponta, com a base em serrilha, e o meio dele, para girar em volta.
    piece: `M${pt(P(0.32, w * 0.8))}Q${pt(P(0.55, w * 0.8))} ${pt(P(0.85, w * 0.35))}Q${pt(P(0.9, w * 0.25))} ${pt(P(1, 0))}Q${pt(P(0.6, -w * 0.6))} ${pt(P(0.3, -w * 0.82))}L${pt(P(0.4, -w * 0.2))}L${pt(P(0.3, w * 0.3))}Z`,
    mid: P(0.62, 0),
  }
}
const CROWN_WHOLE = CROWN.map((h) => crownHorn(h, false))
const CROWN_BROKEN = CROWN.map((h) => crownHorn(h, true))

function Crown({ n }: { n: number }) {
  if (n >= PATH.fire) return null
  // Na soberba os tocos caem e fica a cicatriz de cada um, que o fogo depois apaga.
  if (n >= PRIDE) return <g>{CROWN.map(({ base }, k) => <path key={k} d={blob(base, 3, 1.6, 7100 + k, 0.5)} fill="#000000" opacity={0.3} />)}</g>
  const frozen = n < LURE_STEPS
  return (
    <g>
      {CROWN.map((_, k) => {
        const broken = HORNS_OUT[k] <= n
        const h = broken ? CROWN_BROKEN[k] : CROWN_WHOLE[k]
        return (
          <g key={k} className={HORNS_OUT[k] === n ? 'abaddon-snap' : undefined}>
            <path d={h.outline} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.6} strokeLinejoin="round" />
            <path d={h.rings} fill="none" stroke="#000000" strokeWidth={0.6} opacity={0.6} />
            <path d={h.shine} fill="none" stroke={frozen ? FROST : '#8A7A80'} strokeWidth={0.6} strokeLinecap="round" opacity={frozen ? 0.9 : 0.5} />
            {/* O toco recém-partido mostra a luz que havia dentro da auréola. */}
            {broken && !frozen && <circle className="abaddon-pulse" cx={num(CROWN[k].base[0] + polar(CROWN[k].len * 0.3, CROWN[k].deg)[0] + 1.5)} cy={num(CROWN[k].base[1] + polar(CROWN[k].len * 0.3, CROWN[k].deg)[1])} r={1.3} fill={GOLD_LIGHT} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Os sete P, um para cada pecado, que o anjo da porta grava com a ponta da espada (Purgatório IX, 112): ao longo do alto
 * do focinho, em brasa de ouro. Cada cornija apaga um, da soberba à luxúria, e o que acaba de sair sobe em luz.
 */
const P_GLYPH = 'M0 6V0H2.6Q4.4 0 4.4 1.7Q4.4 3.4 2.6 3.4H0'
const P_AT: Pt[] = [160, 169, 178, 187, 196, 205, 214].map((x) => [x, 94.5 - (x - 150) * 0.16 - Math.max(0, x - 190) * 0.12])

function Sevens({ n }: { n: number }) {
  if (n < PATH.gate || n > PATH.fire) return null
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {P_AT.map(([x, y], k) => {
        const out = PATH.terraces + k
        if (out < n) return null
        return (
          <g key={k} transform={`translate(${x - 2.2} ${y - 3})`} className={out === n ? 'abaddon-erase' : n === PATH.gate ? 'abaddon-open' : undefined}>
            <path d={P_GLYPH} stroke="#140A06" strokeWidth={1.7} />
            <path d={P_GLYPH} stroke={GOLD} strokeWidth={0.9} className="abaddon-pulse" />
          </g>
        )
      })}
    </g>
  )
}

const EYE: Pt = [233, 86.2]
const EYE_SLIT = 'M220 88 Q229 80.5 244 83.5 Q240 90.5 222 90Z'

/*
 * Olho: na isca, fechado sob a geada; no abismo, em brasa vermelha de pupila em fenda; saindo da burella acende nele
 * a primeira estrela; na inveja vira ouro de pupila redonda, e perto do alto, quase branco. Sereno, a pálpebra desce
 * um pouco. Derrotado, o Dragon o fecha.
 */
function Eye({ n }: { n: number }) {
  const skin = SKIN(n)
  if (n === 0) {
    return (
      <g>
        <path d={EYE_SLIT} fill={skin} />
        <path d="M220.5 88.6 Q232 91 243.5 84.5" fill="none" stroke={FROST} strokeWidth={1} strokeLinecap="round" opacity={0.8} />
        <path d="M224 89.5l-0.6 3M230 90.6l-0.4 3.6M237 89.4l0.2 3" stroke={FROST} strokeWidth={0.7} strokeLinecap="round" />
      </g>
    )
  }
  if (n >= STEPS) return null
  const [light, iris, deep] = eyeOf(n)
  const holy = n >= ENVY
  return (
    <g>
      <circle className="abaddon-pulse" cx={EYE[0]} cy={EYE[1]} r={holy ? 13 : 11} fill={holy ? 'url(#abaddon-eyelight)' : 'url(#abaddon-eyeglow)'} />
      <path d={EYE_SLIT} fill="#0A0405" />
      <ellipse cx={EYE[0]} cy={EYE[1]} rx={5.4} ry={4.1} fill={iris} />
      <ellipse cx={EYE[0] - 1} cy={EYE[1] - 1} rx={3} ry={2.2} fill={light} opacity={0.6} />
      <ellipse cx={EYE[0] + 1.2} cy={EYE[1] + 1} rx={4} ry={3} fill={deep} opacity={0.45} />
      {holy ? <circle cx={EYE[0] + 0.6} cy={EYE[1]} r={1.9} fill="#2A1A06" /> : <path d={`M${EYE[0] + 1} ${EYE[1] - 3.8}Q${EYE[0] - 0.4} ${EYE[1]} ${EYE[0] + 1} ${EYE[1] + 3.8}Q${EYE[0] + 2.4} ${EYE[1]} ${EYE[0] + 1} ${EYE[1] - 3.8}Z`} fill="#0A0000" />}
      {n >= STAR && <path className="abaddon-twinkle" d={`M${EYE[0] - 2} ${EYE[1] - 1.6}l0.5 1.1l1.1 0.5l-1.1 0.5l-0.5 1.1l-0.5 -1.1l-1.1 -0.5l1.1 -0.5Z`} fill="#FFFFFF" />}
      <circle cx={231} cy={84.4} r={0.9} fill="#FFFFFF" />
      {n >= EUNOE && <path d="M220 88 Q229 80.5 244 83.5 Q233 85 220 88Z" fill={skin} stroke={INK} strokeWidth={0.4} strokeOpacity={0.4} />}
    </g>
  )
}

// Sangue do focinho: manchas nos lábios e nas narinas, e as lágrimas de sangue do olho até a bochecha (Inferno
// XXXIV, 53); o orvalho da praia as lava.
const MUZZLE_BLOOD: [Pt, number, number][] = [[[156, 112], 9, 3.5], [[176, 114], 8, 3], [[150, 100], 4, 3], [[198, 115], 7, 2.4], [[222, 114], 6, 2]]
const TEARS = 'M233 91Q234 98 236 104Q238 110 241 114M229 91Q229 96 231 101'
const UPPER_DRIPS: [Pt, number][] = [[[168, 116], 7], [[190, 117], 9], [[214, 117], 6]]
// Restos entre os dentes: farrapo de pano e carne.
const GORE_BITS = 'M182 116Q184 121 181 125Q185 123 187 126Q188 121 186 116ZM203 116.5Q206 119 205 122Q208 120 209 116.5Z'

function Bloody({ n }: { n: number }) {
  const censored = useContext(Censored)
  if (n < LURE_STEPS || n >= WASHED_FACE) return null
  const live = n < STEPS
  return (
    <g>
      {MUZZLE_BLOOD.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 7200 + k * 5, 0.8)} fill={BLOOD} opacity={0.75} />)}
      <path d={TEARS} fill="none" stroke={BLOOD} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
      <path d={TEARS} fill="none" stroke={GORE} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      {!censored && <path d={GORE_BITS} fill="#5A1A14" stroke="#2A0806" strokeWidth={0.4} />}
      {!censored && UPPER_DRIPS.map(([at, len], k) => <Drip key={k} at={at} len={len} seed={7210 + k} live={live} />)}
    </g>
  )
}

// Fendas e rachaduras de luz da cabeça.
const HEAD_FIRE = cracks([[[250, 96], [282, 104], 7021], [[196, 104], [228, 108], 7031]])
const HEAD_LIGHT: Crack[] = [{ from: WASHED_FACE, d: cracks([[[176, 95], [202, 101], 7001]]) }, { from: WRATH, d: cracks([[[248, 100], [274, 110], 7011]]) }]
// Geada da isca no alto do crânio e do focinho, em cristais.
const RIME = samples(16).map((u, k): Pt => [150 + u * 136, 89 - Math.sin(u * Math.PI) * 18 + noise(k + 7300) * 3])

/*
 * Fumaça da narina: enxofre negro no abismo, que cessa na ira; dali em diante sai do focinho um hálito de luz.
 * Desenhada aqui, no lugar da do Dragon (escondida no index.css), para trocar de cor.
 */
function Breath({ n }: { n: number }) {
  if (STILL || n < LURE_STEPS || n >= STEPS) return null
  if (n < WRATH) {
    return <g>{[0, 1, 2, 3, 4].map((k) => <circle key={k} className="abaddon-smoke" cx={147 - (k % 2) * 2} cy={95} r={3 + (k % 3)} fill="url(#abaddon-smoke)" style={vars({ '--d': `${-k * 0.6}s` })} />)}</g>
  }
  return <g>{[0, 1, 2].map((k) => <circle key={k} className="abaddon-mote" cx={147} cy={95} r={1} fill={GOLD_LIGHT} style={vars({ '--d': `${-k * 1.1}s`, '--dx': `${-6 - k * 4}px`, '--dy': `${-14 - k * 5}px` })} />)}</g>
}

/*
 * Crista de plumas na nuca (base na borda do crânio, ângulo e tamanho) e as penas da sobrancelha e da bochecha, que ele
 * ganha ao sair do fogo; na glória a crista se abre inteira.
 */
const CREST = samples(6).map((u) => {
  const [base, dir] = rim(curveOf(UPPER, 0), 0.08 + u * 0.8, -2)
  return { base, deg: dir + 90 + 20 + u * 20, len: 40 - u * 16 }
})
const BROW_PLUMES: [Pt, number, number][] = [[[214, 79], -168, 12], [[224, 76], -172, 14], [[236, 74], -176, 15], [[248, 75], 178, 13]]
const CHEEK_PLUMES: [Pt, number, number][] = [[[286, 100], 30, 20], [[282, 108], 42, 22], [[276, 114], 54, 20], [[266, 117], 64, 16], [[262, 96], 20, 16]]

function Crest({ n }: { n: number }) {
  if (n < PATH.fire) return null
  const k = n >= GLORY ? 1 : 0.72
  return (
    <g>
      {CREST.map(({ base, deg, len }, j) => (
        <Flutter key={j} base={base} amp={n < STEPS ? 4 : 0} dur={2.6 + noise(j + 7400)} delay={noise(j + 7410) * 2}>
          <Plume f={feather(base, deg, len * k, 3.4, -1)} />
        </Flutter>
      ))}
      {CHEEK_PLUMES.map(([p, deg, len], j) => <Plume key={j} f={feather(p, deg, len, 3.6, 0.6)} fill={SKIN(n)} />)}
      {BROW_PLUMES.map(([p, deg, len], j) => <Plume key={j} f={feather(p, deg, len, 2.2, 0.8)} fill="#FFFFFF" />)}
    </g>
  )
}

/*
 * Auréola: volta fraca na nuvem do Paraíso Terrestre, como um anel de ouro inclinado sobre a cabeça, e na glória
 * ganha os raios; derrotado, no Empíreo, arde inteira.
 */
const HALO_C: Pt = [254, 40]
const RAYS = samples(24).slice(1).map((u) => {
  const a = u * 2 * Math.PI
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `M${pt(add(HALO_C, [c * 36, s * 12]))}L${pt(add(HALO_C, [c * (46 + (Math.round(u * 24) % 2) * 8), s * (16 + (Math.round(u * 24) % 2) * 3)]))}`
}).join('')

function Halo({ n }: { n: number }) {
  if (n < HALO) return null
  const full = n >= GLORY
  return (
    <g transform={`rotate(-10 ${pt(HALO_C)})`} opacity={n === HALO ? 0.45 : n === HALO + 1 ? 0.7 : 1} className={n === HALO ? 'abaddon-open' : undefined}>
      <ellipse cx={HALO_C[0]} cy={HALO_C[1]} rx={46} ry={18} fill="url(#abaddon-glow)" opacity={full ? 0.6 : 0.3} />
      {full && <path className="abaddon-rays" d={RAYS} stroke={GOLD_LIGHT} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />}
      <ellipse cx={HALO_C[0]} cy={HALO_C[1]} rx={32} ry={10} fill="none" stroke={GOLD} strokeWidth={3.2} />
      <ellipse cx={HALO_C[0]} cy={HALO_C[1]} rx={32} ry={10} fill="none" stroke={GOLD_LIGHT} strokeWidth={1.1} />
      <path d={`M${HALO_C[0] - 26} ${HALO_C[1] - 5.6}Q${HALO_C[0]} ${HALO_C[1] - 11.5} ${HALO_C[0] + 22} ${HALO_C[1] - 7.2}`} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
    </g>
  )
}

/*
 * Na isca as lágrimas de sangue congelaram no rosto (Inferno XXXIV, 53-54): o risco vermelho sob o gelo e, onde a gota
 * ia cair, pingentes cor-de-rosa. Censurado, o gelo fica limpo.
 */
const FROZEN_TEARS: [Pt, number][] = [[[231, 101], 7], [[236.4, 105], 11], [[241, 114], 14]]

function FrozenTears() {
  const censored = useContext(Censored)
  const blood = censored ? '#8AA8C8' : '#8A1A24'
  return (
    <g>
      <path d={TEARS} fill="none" stroke={blood} strokeWidth={1.5} strokeLinecap="round" opacity={0.65} />
      <path d={TEARS} fill="none" stroke={FROST} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} transform="translate(-0.4 -0.3)" />
      {FROZEN_TEARS.map(([[x, y], len], k) => (
        <g key={k}>
          <path d={`M${x - 1.7} ${y}L${num(x + 0.2)} ${y + len}L${x + 1.5} ${y}Z`} fill={censored ? '#D8ECFF' : '#C84858'} stroke="#E8F4FF" strokeWidth={0.4} opacity={0.85} />
          <path d={`M${x - 0.5} ${y + 1}L${num(x + 0.1)} ${y + len - 2}`} stroke="#FFFFFF" strokeWidth={0.35} opacity={0.8} />
        </g>
      ))}
    </g>
  )
}

/*
 * Presas do abismo por cima do lábio, compridas, lascadas e de ponta em sangue: na porta, diante do anjo, elas já estão
 * gastas; a ira as leva, e ficam os dentes do dragão.
 */
const FANGS: [Pt, number][] = [[[166, 115.6], 11], [[194, 117.2], 14], [[221, 116.8], 9]]
const fang = ([x, y]: Pt, len: number) => `M${num(x - 2.3)} ${y}Q${num(x - 1.7)} ${num(y + len * 0.6)} ${num(x + 0.7)} ${num(y + len)}Q${num(x + 1.5)} ${num(y + len * 0.5)} ${num(x + 2.1)} ${y}Z`

function Fangs({ n }: { n: number }) {
  if (n < LURE_STEPS || n >= WRATH) return null
  const k = n < PATH.gate ? 1 : 0.62
  const blood = n < WASHED_FACE
  return (
    <g>
      {FANGS.map(([p, len], j) => (
        <g key={j}>
          <path d={fang(p, len * k)} fill="#E4DCCC" stroke="#2A1E18" strokeWidth={0.5} />
          <path d={`M${num(p[0] - 1)} ${num(p[1] + 1)}Q${num(p[0] - 0.6)} ${num(p[1] + len * k * 0.6)} ${num(p[0] + 0.4)} ${num(p[1] + len * k * 0.9)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.6} />
          {/* A lasca na borda, de quando ele mordeu o gelo. */}
          <path d={`M${num(p[0] + 2.1)} ${num(p[1] + len * k * 0.3)}l-1.2 0.8l1 0.9`} fill="none" stroke="#2A1E18" strokeWidth={0.4} />
          {blood && <path d={`M${num(p[0] - 1.2)} ${num(p[1] + len * k * 0.62)}Q${num(p[0] + 0.4)} ${num(p[1] + len * k * 0.7)} ${num(p[0] + 1.6)} ${num(p[1] + len * k * 0.55)}L${num(p[0] + 0.7)} ${num(p[1] + len * k)}Z`} fill={GORE} opacity={0.85} />}
        </g>
      ))}
    </g>
  )
}

// O orvalho da praia no focinho, com que Virgílio lavou o rosto de Dante (Purgatório I, 121-129): gotas que brilham.
const DEW_DROPS: Pt[] = [[158, 104], [172, 100], [186, 97], [204, 96], [222, 98], [246, 104], [260, 108], [178, 108], [214, 110]]

function Dew({ n }: { n: number }) {
  if (n < WASHED_FACE || n >= PATH.gate) return null
  return (
    <g>
      {DEW_DROPS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={1.2} ry={1.5} fill="#E8F4FF" opacity={0.55} />
          <circle className={k % 3 ? undefined : 'abaddon-twinkle'} cx={x - 0.4} cy={y - 0.5} r={0.45} fill="#FFFFFF" />
        </g>
      ))}
    </g>
  )
}

/*
 * A estrela da manhã na fronte (Is 14:12, "como caíste do céu, estrela da manhã, filha da alva"): no último degrau do
 * Paraíso Terrestre a estrela que caiu volta a acender, de oito pontas, sobre o olho.
 */
const STAR_AT: Pt = [262, 79]
const STAR_PATH = samples(16).slice(0, -1).map((u, k) => {
  const [x, y] = add(STAR_AT, polar(k % 2 ? 2 : k % 4 ? 5 : 7, u * 360 - 90))
  return `${k ? 'L' : 'M'}${num(x)} ${num(y)}`
}).join('') + 'Z'

function MorningStar({ n }: { n: number }) {
  if (n < MORNING) return null
  return (
    <g className={n === MORNING ? 'abaddon-open' : undefined}>
      <circle className="abaddon-pulse" cx={STAR_AT[0]} cy={STAR_AT[1]} r={12} fill="url(#abaddon-glow)" />
      <path d={STAR_PATH} fill="#FFFFFF" stroke={GOLD} strokeWidth={0.5} strokeLinejoin="round" />
      <circle cx={STAR_AT[0]} cy={STAR_AT[1]} r={1.4} fill={GOLD_LIGHT} />
    </g>
  )
}

/*
 * Espinhos de osso no canto da boca, onde o maxilar encontra a mandíbula, deitados para trás como uma gola (os mesmos
 * do Zirnitra): gelados na isca, de ponta em sangue no abismo, um deles quebrado na ira e cobertos de cinza nas
 * cornijas; no fogo caem com a casca, e no lugar deles nascem as plumas da bochecha (ver Crest).
 */
const CHEEK_SPIKES = ['M284 114Q300 117 316 124Q302 123 286 120Z', 'M280 120Q294 126 306 136Q292 131 278 126Z', 'M288 108Q304 108 320 112Q304 113 290 114Z']
const CHEEK_BROKEN = 'M280 120Q288 124 294 129L290 127.4L292 131Q285 128 278 126Z'
const CHEEK_TIPS = 'M312 122.4L316 124L311.6 123.6M302.4 131.6L306 136L301 132.6M316 110.8L320 112L315.6 112.6'
const CHEEK_SHINE = 'M288 115Q300 117.6 310 121.6M291 109.6Q303 109.6 314 111.4'

// A boca brilhando por dentro, como a do Zirnitra: fogo do abismo até a ira, luz depois.
const MOUTH_GLOW = 'M158 113.5Q206 117.5 256 116.2'

function CheekSpikes({ n }: { n: number }) {
  if (n >= PATH.fire) return null
  const frozen = n < LURE_STEPS
  const shapes = CHEEK_SPIKES.map((d, k) => (k === 1 && n >= WRATH ? CHEEK_BROKEN : d))
  return (
    <g>
      <path d={shapes.join('')} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.6} strokeLinejoin="round" />
      <path d={CHEEK_SHINE} fill="none" stroke={frozen ? FROST : '#8A7A80'} strokeWidth={0.6} strokeLinecap="round" opacity={frozen ? 0.9 : 0.45} />
      {frozen && <path d={CHEEK_TIPS} fill="none" stroke={FROST} strokeWidth={1.2} strokeLinecap="round" />}
      {n >= LURE_STEPS && n < WASHED_FACE && <path d={CHEEK_TIPS} fill="none" stroke={GORE} strokeWidth={1.4} strokeLinecap="round" />}
      {n >= PATH.terraces && <path d={shapes.join('')} fill={ASH} opacity={0.12 + (n - PATH.terraces) * 0.06} />}
      {n === WRATH && <path className="abaddon-snap" d={CHEEK_BROKEN} fill="none" stroke={GOLD_LIGHT} strokeWidth={0.5} opacity={0.7} />}
    </g>
  )
}

/*
 * Canto da boca, como o do dragão do vento: a bochecha esconde a fresta e, na frente dela, a membrana da comissura
 * estica quando a boca abre. A membrana conta a subida: congelada na isca; em carne viva no abismo, com fios de sangue
 * entre os lábios que esticam ao abrir; cinzenta nas cornijas; em brasa no fogo, onde a brasa do serafim toca os
 * lábios (Is 6:6-7); rosada e com brilho de ouro depois de purificada.
 */
const LIP_FLESH = ramp([[0, '#3A2A34'], [3, '#5A0A0C'], [9, '#6A1214'], [12, '#5A3634'], [18, '#7A5A56'], [19, '#E8642A'], [20, '#E09A98'], [27, '#F4CCC6']])
// Fios de sangue do lábio de cima à mandíbula, caindo para trás no meio.
const LIP_STRINGS: [Pt, Pt][] = [[[238, 116], [239, 120]], [[245, 116.3], [247, 120.6]], [[252, 116.2], [254, 120.5]]]
const lipString = ([p, q]: [Pt, Pt]) => `M${pt(p)}Q${pt([(p[0] + q[0]) / 2 + 3.4, (p[1] + q[1]) / 2 + 1])} ${pt(q)}`

function Lips({ n, jaw }: { n: number; jaw: JawMotion }) {
  const def = useDef()
  const censored = useContext(Censored)
  const [cheek, web] = [morph(CHEEK_FOLD, jaw), morph(WEB_FOLD, jaw)]
  const frozen = n < LURE_STEPS
  const raw = !frozen && n < WASHED_FACE
  const pure = n > PATH.fire
  return (
    <g>
      <clipPath id="abaddon-web">{web('outline', {})}</clipPath>
      {web('outline', { fill: LIP_FLESH(n), className: n === PATH.fire ? 'abaddon-pulse' : undefined })}
      <g clipPath="url(#abaddon-web)" fill="none">
        {web('wrinkles', { stroke: '#2A0606', strokeWidth: 0.6, opacity: raw ? 0.5 : 0.3 })}
        {web('wrinkles', { stroke: pure ? GOLD_LIGHT : '#F0A8A0', strokeWidth: 0.4, opacity: pure ? 0.45 : 0.25, transform: 'translate(0 0.7)' })}
        {web('wet', { stroke: frozen ? FROST : pure ? GOLD_LIGHT : '#FFFFFF', strokeWidth: 0.8, strokeLinecap: 'round', opacity: frozen || pure ? 0.8 : 0.5 })}
        {n >= PATH.terraces && n < PATH.fire && web('outline', { fill: ASH, opacity: 0.4 - (n - PATH.terraces) * 0.05 })}
        <rect width="680" height="330" fill={def.url('dragon-head-form')} />
      </g>
      {frozen && web('edge', { fill: 'none', stroke: FROST, strokeWidth: 0.7, strokeDasharray: '1.2 0.8' })}
      {raw && !censored && LIP_STRINGS.map((s, k) => (
        <g key={k} fill="none" strokeLinecap="round">
          <path d={lipString(s)} stroke="#D02A1E" strokeWidth={0.5 + k * 0.15}>{jaw.sync('d', lipString(s), lipString([s[0], jaw.open(s[1])]))}</path>
          <path d={lipString(s)} stroke="#FF9A88" strokeWidth={0.25} opacity={0.7} transform="translate(-0.3 0)">{jaw.sync('d', lipString(s), lipString([s[0], jaw.open(s[1])]))}</path>
        </g>
      ))}
      <clipPath id="abaddon-cheek">{cheek('outline', {})}</clipPath>
      {cheek('outline', { fill: SKIN(n) })}
      <Grain clip="abaddon-cheek" field={(n >= PATH.fire ? PLUMES : SCALES).head} form={def.url('dragon-head-form')} />
      <g clipPath="url(#abaddon-cheek)" fill="none">
        {cheek('crease', { stroke: '#050304', strokeWidth: 1.4, opacity: 0.45 })}
        {cheek('crease', { stroke: pure ? GOLD : '#8A7A80', strokeWidth: 0.6, opacity: 0.4, transform: 'translate(1.2 0)' })}
      </g>
      {cheek('edge', { fill: 'none', stroke: '#050304', strokeWidth: 0.9, strokeOpacity: 0.65 })}
    </g>
  )
}

// Prostrado, o par de cima nasce atrás da crista e se dobra para a frente sobre o olho e o focinho (Is 6:2).
const FACE_ROOT: Pt = [286, 80]

function FaceWings({ n }: { n: number }) {
  if (n < STEPS) return null
  return (
    <g>
      <Pinion root={add(FACE_ROOT, [6, -8])} deg={190} len={128} spread={26} open={1} n={n} far />
      <Pinion root={FACE_ROOT} deg={178} len={136} spread={30} open={1} n={n} />
    </g>
  )
}

function Head({ n, s, jaw }: { n: number; s: number; jaw: JawMotion }) {
  const frozen = n < LURE_STEPS
  return (
    <g>
      {frozen && <path d={RIME.map((p, k) => `M${pt(p)}l${num(-1.5 + noise(k + 7310) * 3)} ${num(-2 - noise(k + 7320) * 2)}m-1 1.4l2.4 0.4`).join('')} stroke={FROST} strokeWidth={0.7} strokeLinecap="round" />}
      {n >= LURE_STEPS && n < STEPS && <path className="abaddon-pulse" d={MOUTH_GLOW} fill="none" stroke={n < WRATH ? HELL : GOLD_LIGHT} strokeWidth={3} strokeLinecap="round" opacity={0.45} />}
      <Lips n={n} jaw={jaw} />
      <CheekSpikes n={n} />
      {frozen && <FrozenTears />}
      <Crown n={n} />
      <Fissure d={HEAD_FIRE} n={n} w={0.8} />
      <Light list={HEAD_LIGHT} n={n} w={0.8} />
      <Bloody n={n} />
      <SnoutScar n={n} />
      <Nostril n={n} />
      <Fangs n={n} />
      <Sevens n={n} />
      {/* O Dragon pinga sangue atrás do olho da faixa 2 em diante; aqui a pele cobre o pingo (o sangue dele é o de Bloody). */}
      {s >= 2 && <path d="M262 92 Q265.6 104 260 110 Q254 104 262 92Z" fill={SKIN(n)} />}
      <Crest n={n} />
      <Brow n={n} />
      <Eye n={n} />
      <Stitches n={n} />
      <Dew n={n} />
      <MorningStar n={n} />
      <Breath n={n} />
      <ColdBreath n={n} />
      <FaceWings n={n} />
      <Halo n={n} />
    </g>
  )
}

// Espinhos do queixo (base, comprimento), negros e com a ponta em sangue no abismo; as plumas da barba no lugar deles.
const CHIN = [[170, 128, 6], [184, 131, 8], [199, 134, 10], [215, 137, 11], [232, 139, 10], [249, 138, 8]]
const barb = ([x, y, len]: number[]) => `M${num(x - 2.6)} ${num(y - 0.6)}Q${num(x + len * 0.1)} ${num(y + len * 0.6)} ${num(x + len * 0.6)} ${num(y + len)}Q${num(x + len * 0.25)} ${num(y + len * 0.3)} ${num(x + 2.8)} ${num(y - 0.4)}Z`
const JAW_BLOOD: [Pt, number, number][] = [[[166, 124], 8, 3], [[190, 128], 9, 2.6], [[216, 131], 6, 2]]
const DROOL: [Pt, number][] = [[[176, 129], 13], [[204, 134], 17], [[230, 138], 10]]
// Baba de sangue congelada da isca: pingentes de gelo tingidos.
const ICICLES: [Pt, number][] = [[[172, 128], 16], [[188, 131], 24], [[204, 134], 20], [[222, 137], 13], [[244, 138], 9]]

/*
 * Solto no Cocito, o sangue que escorre da boca congela antes de pingar: pingentes vermelhos pendurados da barba de
 * espinhos, mais compridos a cada degrau no gelo; na burella o córrego os derrete. Censurado, ficam de gelo claro.
 */
const BLOOD_ICICLES = CHIN.slice(1).map(([x, y, len], k): [Pt, number] => [[x + len * 0.6, y + len], 3 + (k % 3) * 2])

function BloodIcicles({ n }: { n: number }) {
  const censored = useContext(Censored)
  if (n < LURE_STEPS || n >= PATH.burella) return null
  const grow = 1 + (n - LURE_STEPS) * 0.3
  return (
    <g>
      {BLOOD_ICICLES.map(([[x, y], len], k) => (
        <g key={k}>
          <path d={`M${num(x - 1.4)} ${num(y - 0.6)}L${num(x + 0.2)} ${num(y + len * grow)}L${num(x + 1.6)} ${num(y - 0.6)}Z`} fill={censored ? '#D8ECFF' : '#8A1A1A'} stroke={censored ? '#8AA8C8' : '#3A0606'} strokeWidth={0.4} />
          <path d={`M${num(x - 0.4)} ${num(y)}L${num(x + 0.1)} ${num(y + len * grow * 0.7)}`} stroke={FROST} strokeWidth={0.4} opacity={0.6} />
        </g>
      ))}
    </g>
  )
}

function Jaw({ n }: { n: number }) {
  const censored = useContext(Censored)
  const blood = n >= LURE_STEPS && n < WASHED_FACE
  return (
    <g>
      {n < PATH.fire && (
        <g>
          <path d={CHIN.map(barb).join('')} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.5} />
          {blood && <path d={CHIN.map(([x, y, len]) => `M${num(x + len * 0.42)} ${num(y + len * 0.72)}L${num(x + len * 0.6)} ${num(y + len)}`).join('')} stroke={GORE} strokeWidth={1.4} strokeLinecap="round" />}
        </g>
      )}
      {n < LURE_STEPS && ICICLES.map(([[x, y], len], k) => (
        <path key={k} d={`M${x - 2} ${y}L${x + 0.4} ${y + len}L${x + 2.2} ${y}Z`} fill={k % 2 ? '#E8F4FF' : '#E8C8D0'} stroke="#8AA8C8" strokeWidth={0.4} opacity={0.9} />
      ))}
      <BloodIcicles n={n} />
      {blood && JAW_BLOOD.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 7500 + k * 5, 0.7)} fill={BLOOD} opacity={0.7} />)}
      {blood && !censored && DROOL.map(([at, len], k) => <Drip key={k} at={at} len={len} seed={7510 + k} />)}
      {n >= PATH.fire && CHIN.map(([x, y, len], k) => <Plume key={k} f={feather([x, y - 2], 112 - k * 4, len * 1.6, 2.6, 0.6)} fill={k % 2 ? '#FFFFFF' : SKIN(n)} />)}
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

/*
 * Crânios de condenados pendurados em correntes nos espinhos da nuca, balançando: um crânio limpo, um com a mandíbula
 * solta e o cabelo ainda preso, e uma mão de ossos. Cada corrente arrebenta no seu degrau (TROPHIES_OUT).
 */
const TROPHIES = [0.28, 0.5, 0.72].map((t, k) => ({ anchor: rim(curveOf(NECK, 0), t, -2)[0], len: 20 + k * 6 }))
const links = ([x, y]: Pt, len: number) => samples(Math.round(len / 4)).slice(0, -1).map((u, k) => (k % 2
  ? `M${num(x - 1)} ${num(y + u * len)}h2v3.4h-2Z`
  : `M${num(x)} ${num(y + u * len - 0.4)}a1.6 2 0 1 0 0.01 0Z`)).join('')

function Skull({ at: [x, y], kind }: { at: Pt; kind: number }) {
  if (kind === 2) {
    // Mão de ossos: metacarpos e falanges abertos, pendurada pelo pulso.
    return (
      <g stroke="#3A322A" strokeWidth={0.4} fill="#D8CCB0">
        <path d={`M${x - 2} ${y}h4l1 6h-6Z`} />
        {[-2.6, -1, 0.6, 2.2].map((dx, k) => <path key={k} d={`M${num(x + dx - 0.6)} ${y + 6}l${num(dx * 0.3)} ${7 + (k % 2) * 2}h1.2l${num(-dx * 0.3)} ${-7 - (k % 2) * 2}Z`} />)}
        <path d={`M${x - 3} ${y + 3}l-3.4 4h1.2l3.2 -3Z`} />
      </g>
    )
  }
  return (
    <g>
      {kind === 1 && <path d={`M${x - 4} ${y + 1}q-2 8 -1 16M${x - 2} ${y + 2}q-1 7 1 15M${x + 3} ${y + 1}q2 6 1 13`} fill="none" stroke="#2A1A12" strokeWidth={0.9} strokeLinecap="round" />}
      <path d={`M${x - 4.6} ${y + 4}Q${x - 5} ${y - 1} ${x} ${y - 1.4}Q${x + 5} ${y - 1} ${x + 4.6} ${y + 4}L${x + 3} ${y + 7}H${x - 3}Z`} fill="#DCD0B4" stroke="#4A4032" strokeWidth={0.4} />
      <path d={`M${x - 3} ${y + 2.6}a1.3 1.5 0 1 0 0.01 0M${x + 3} ${y + 2.6}a1.3 1.5 0 1 0 0.01 0`} fill="#1A1410" />
      <path d={`M${x} ${y + 4.4}l-0.8 1.4h1.6Z`} fill="#1A1410" />
      <path d={`M${x - 2.6} ${y + 7}v1.2M${x - 1.3} ${y + 7}v1.2M${x} ${y + 7}v1.2M${x + 1.3} ${y + 7}v1.2M${x + 2.6} ${y + 7}v1.2`} stroke="#4A4032" strokeWidth={0.4} />
      {/* Mandíbula: presa no primeiro, pendendo torta no segundo. */}
      <path d={kind === 1 ? `M${x - 3} ${y + 9}l0.4 4.4h5.4l0.8 -3.6` : `M${x - 3} ${y + 8.4}q3 2.4 6 0`} fill="none" stroke="#DCD0B4" strokeWidth={1.2} strokeLinecap="round" />
      <path d={`M${x - 1} ${y - 0.4}l1.4 2l1 -0.6`} fill="none" stroke="#5A4A38" strokeWidth={0.4} />
    </g>
  )
}

function Trophies({ n }: { n: number }) {
  const censored = useContext(Censored)
  if (censored || n < LURE_STEPS || n >= Math.max(...TROPHIES_OUT)) return null
  return (
    <g>
      {TROPHIES.map(({ anchor, len }, k) => TROPHIES_OUT[k] > n && (
        <Flutter key={k} base={anchor} amp={n < STEPS ? 5 : 0} dur={1.6 + k * 0.3} delay={k * 0.5}>
          <path d={links(anchor, len)} fill="#3A3436" stroke="#141012" strokeWidth={0.5} />
          <Skull at={[anchor[0], anchor[1] + len + 1.4]} kind={k} />
          {k !== 2 && <Drip at={[anchor[0] + 1, anchor[1] + len + 9]} len={5 + k * 2} seed={7600 + k} />}
        </Flutter>
      ))}
    </g>
  )
}

// Rio de sangue que escorre da boca pela garganta, com a gota na ponta; o córrego da burella o lava.
const THROAT_BLOOD = ['M260 120Q266 140 280 156Q292 170 298 186', 'M270 116Q278 132 292 146Q304 158 312 176', 'M284 150Q290 164 288 178']
const NECK_FIRE = cracks([[[358, 186], [336, 160], 7601], [[322, 150], [304, 126], 7611]])
const NECK_LIGHT: Crack[] = [5, 11, SLOTH, GLUTTONY].map((from, k) => ({ from, d: cracks([[[[300, 334, 312, 290][k], [122, 170, 146, 112][k]], [[318, 350, 326, 300][k], [146, 192, 172, 130][k]], 7621 + k * 10]]) }))
const NECK_ASH: Patch[] = [[[318, 150], 8, 5, PRIDE], [[340, 176], 9, 5, WRATH], [[300, 128], 6, 4, GREED], [[356, 196], 7, 5, GLUTTONY]]
// Juba de plumas ao longo da nuca, deitadas para o corpo.
const MANE = samples(9).slice(1, -1).map((t) => {
  const [base, dir] = rim(curveOf(NECK, 0), t, -3)
  return { base, deg: dir + 160, len: 22 - t * 8 }
})

/*
 * O nome dele, "Abadom em hebraico e Apoliom em grego" (Ap 9:11), queimado ao longo do pescoço: gelado na isca, em
 * brasa no abismo, esfriando na subida e cicatriz nas cornijas; o fogo o leva com a casca. No Lete a lembrança do nome
 * sobe da água e se apaga, e no Eunoé volta o nome de antes da queda, saraf (Is 6:2), em ouro (ver Moments).
 */
const NAME_PATH = 'M286 124Q314 150 330 166Q346 182 362 200'
const NAME_LOW = 'M300 146Q322 168 336 182Q348 194 360 210'

function Names({ n }: { n: number }) {
  if (n >= PATH.fire) return null
  const heat = heatOf(n)
  const [fill, glow] = heat === 'frost' ? [FROST, 0] : heat === 'hot' ? ['#FFB080', 0.8] : heat === 'cool' ? ['#B8442A', 0.3] : ['#5A4A48', 0]
  const line = (id: string, text: string, size: number) => (
    <text fontSize={size} fontFamily="serif" fontWeight="bold" letterSpacing={1.6} fill={fill} stroke="#140404" strokeWidth={1.4} paintOrder="stroke" opacity={heat === 'scar' ? 0.55 : 0.95}>
      <textPath href={`#${id}`} startOffset="22%">{text}</textPath>
    </text>
  )
  return (
    <g>
      <defs>
        <path id="abaddon-name-high" d={NAME_PATH} />
        <path id="abaddon-name-low" d={NAME_LOW} />
      </defs>
      {glow > 0 && <path className="abaddon-pulse" d={`${NAME_PATH}${NAME_LOW}`} fill="none" stroke={HELL} strokeWidth={7} strokeLinecap="round" opacity={glow * 0.25} />}
      {line('abaddon-name-high', 'אבדון', 12)}
      {line('abaddon-name-low', 'ΑΠΟΛΛΥΩΝ', 8)}
    </g>
  )
}

function Neck({ n }: { n: number }) {
  return (
    <g>
      {scalesOf(n) > 0 && <rect x={240} y={70} width={160} height={180} fill="url(#abaddon-scales)" clipPath="url(#dragon-neck-clip)" opacity={scalesOf(n)} />}
      <Furnace n={n} />
      <Fissure d={NECK_FIRE} n={n} />
      <Light list={NECK_LIGHT} n={n} />
      <Vents n={n} />
      <Names n={n} />
      <Pins n={n} />
      {n >= LURE_STEPS && n < WASHED_LEGS && (
        <g fill="none" strokeLinecap="round">
          <path d={THROAT_BLOOD.join('')} stroke={BLOOD} strokeWidth={2.2} opacity={0.8} />
          <path d={THROAT_BLOOD.join('')} stroke={GORE} strokeWidth={0.7} opacity={0.6} />
        </g>
      )}
      <Ash spots={NECK_ASH} n={n} seed={7660} />
      <Soot spots={NECK_ASH} n={n} seed={7670} />
      {n >= PATH.fire && MANE.map(({ base, deg, len }, k) => (
        <Flutter key={k} base={base} amp={n < STEPS ? 3 : 0} dur={2.2 + noise(k + 7680)} delay={noise(k + 7690) * 2}>
          <Plume f={feather(base, deg, len, 3.8, 0.8)} fill={k % 2 ? '#FFFFFF' : SKIN(n)} />
        </Flutter>
      ))}
      <Glints list={NECK_GLINTS} n={n} />
      <Trophies n={n} />
    </g>
  )
}

/*
 * A chave do poço do abismo (Ap 9:1), marcada a fogo no flanco: argola, haste e palhetão, em brasa por dentro da
 * cicatriz alta. Na avareza o fogo dela apaga e fica a cicatriz; o fogo da última cornija a leva com a casca.
 */
const KEY = 'M0 6a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M12 6H46M36 6V14H46V6M41 6V11'
const KEY_AT = 'translate(400 198) rotate(10)'

function Brand({ n }: { n: number }) {
  if (n < LURE_STEPS || n >= PATH.fire) return null
  const hot = n < GREED
  return (
    <g transform={KEY_AT} fill="none" strokeLinecap="round" strokeLinejoin="round" className={n === GREED ? 'abaddon-open' : undefined}>
      <path d={KEY} stroke="#000000" strokeWidth={4.4} opacity={0.4} />
      <path d={KEY} stroke={hot ? '#3A0A08' : '#4A4040'} strokeWidth={3} />
      {hot ? <path className="abaddon-pulse" d={KEY} stroke={HELL} strokeWidth={1.2} /> : <path d={KEY} stroke="#8A8282" strokeWidth={0.6} opacity={0.6} />}
    </g>
  )
}

const TORSO_FIRE = cracks([[[346, 190], [368, 228], 7701], [[386, 222], [410, 236], 7711], [[472, 226], [502, 206], 7721], [[512, 186], [530, 222], 7731], [[430, 228], [458, 236], 7741]])
const TORSO_LIGHT: Crack[] = ([
  [4, [334, 176], [348, 206]], [6, [424, 186], [452, 194]], [STAR, [392, 184], [400, 210]], [PATH.gate, [398, 228], [424, 240]],
  [PRIDE, [530, 180], [544, 212]], [WRATH, [432, 226], [460, 238]], [GREED, [410, 214], [448, 204]], [GLUTTONY, [334, 212], [346, 232]],
] as [number, Pt, Pt][]).map(([from, a, b], k) => ({ from, d: cracks([[a, b, 7800 + k * 10]]) }))
const TORSO_ASH: Patch[] = [[[420, 200], 10, 6, PRIDE], [[446, 228], 9, 5, ENVY], [[340, 192], 7, 9, WRATH], [[532, 200], 6, 10, SLOTH], [[396, 214], 8, 6, GREED], [[452, 188], 9, 5, GLUTTONY]]
// Brasa da gula no ventre, entre as placas: apaga na sexta cornija.
const BELLY_EMBER = 'M388 240Q420 236 450 241Q476 245 504 241'

/*
 * Olho numa pena do serafim, "cheio de olhos ao redor e por dentro" (Ap 4:8; Ez 1:18): anel de ouro, íris clara e a
 * pupila; abrem na glória.
 */
function Ocellus({ at: [x, y], r = 1.8 }: { at: Pt; r?: number }) {
  return (
    <g className={STILL ? undefined : 'abaddon-blink'} style={vars({ animationDelay: `${num(-noise(Math.round(x * 7 + y)) * 5)}s` })}>
      <ellipse cx={num(x)} cy={num(y)} rx={r} ry={r * 0.7} fill="#FFF8E0" stroke={GOLD} strokeWidth={0.5} />
      <circle cx={num(x)} cy={num(y)} r={r * 0.4} fill="#2A1A0A" />
      <circle cx={num(x - r * 0.2)} cy={num(y - r * 0.2)} r={r * 0.15} fill="#FFFFFF" />
    </g>
  )
}

/*
 * Par de asas do serafim (Is 6:2), de penas: rêmiges abrindo em leque da raiz para deg, com as coberteiras por cima e
 * a de lá atrás, mais escura. Entram encolhidas e abrem; batem devagar.
 */
function Pinion({ root, deg, len, spread, open, n, far }: { root: Pt; deg: number; len: number; spread: number; open: number; n: number; far?: boolean }) {
  const fill = far ? '#C9C7CF' : '#FFFFFF'
  const shade = far ? '#9A98A6' : '#C8CCD8'
  const quills = samples(8).map((u) => [deg + spread * open * (u - 0.5), len * open * (0.62 + 0.38 * Math.sin(u * Math.PI * 0.9 + 0.3))])
  return (
    <Flutter base={root} amp={n < STEPS ? 6 : 2} dur={far ? 3.4 : 3} delay={far ? 0.6 : 0}>
      {quills.map(([d, l], k) => <Plume key={k} f={feather(root, d, l, 4.6, 0.6)} fill={fill} shade={shade} edge={far ? '#6A6872' : '#8A8478'} />)}
      {n >= GLORY && !far && quills.map(([d, l], k) => <Ocellus key={`o${k}`} at={add(root, polar(l * 0.74, d))} r={1.6} />)}
      {quills.filter((_, k) => k % 2 === 0).map(([d, l], k) => <Plume key={`c${k}`} f={feather(root, d + 4, l * 0.5, 4.2, 0.4)} fill={fill} shade={shade} />)}
      <path d={blob(root, 7, 5, far ? 7950 : 7960, 0.3, deg)} fill={far ? '#B8B6C0' : SKIN(n)} stroke="#8A8478" strokeWidth={0.4} />
    </Flutter>
  )
}

/*
 * Poses dos dois pares a mais: o de cima nasce na cernelha e se ergue para a frente; o de baixo nasce na anca e desce
 * para trás. Prostrado, o de baixo cobre os pés e o de cima passa para a cabeça, cobrindo o rosto (FaceWings): com as
 * asas grandes abertas, são as seis de Isaías.
 */
const UPPER_PINION = { root: [372, 160] as Pt, deg: -118, len: 66, spread: 64 }
const LOWER_PINION = { root: [520, 200] as Pt, deg: 52, len: 62, spread: 56 }
const PROSTRATE_LOWER = { root: [520, 200] as Pt, deg: 118, len: 96, spread: 36 }

function Seraph({ n }: { n: number }) {
  if (n < UPPER_PAIR) return null
  const prostrate = n >= STEPS
  const lower = prostrate ? PROSTRATE_LOWER : LOWER_PINION
  // Cada par entra encolhido no degrau em que nasce e abre no seguinte.
  const open = (from: number) => (n === from ? 0.7 : 1)
  return (
    <g>
      {!prostrate && (
        <g className={n === UPPER_PAIR ? 'abaddon-sprout' : undefined}>
          <Pinion {...UPPER_PINION} root={add(UPPER_PINION.root, [10, -5])} open={open(UPPER_PAIR)} n={n} far />
          <Pinion {...UPPER_PINION} open={open(UPPER_PAIR)} n={n} />
        </g>
      )}
      {n >= LOWER_PAIR && (
        <g className={n === LOWER_PAIR ? 'abaddon-sprout' : undefined}>
          <Pinion {...lower} root={add(lower.root, [10, -5])} open={open(LOWER_PAIR)} n={n} far />
          <Pinion {...lower} open={open(LOWER_PAIR)} n={n} />
        </g>
      )}
    </g>
  )
}

/*
 * Gelo do Cocito ainda grudado nele depois de sair da isca: lascas de gelo no dorso, nas patas e na cauda, com o
 * pingo de água do degelo. No primeiro degrau solto estão todas; no segundo, as menores já derreteram e as outras
 * encolheram; no terceiro, nada.
 */
type Chunk = [Pt, number, number]
const chunk = ([x, y]: Pt, w: number, h: number, seed: number) => {
  const j = (k: number) => (noise(seed + k) - 0.5) * w * 0.3
  return `M${num(x - w)} ${num(y + 1.5)}L${num(x - w * 0.75 + j(0))} ${num(y - h * 0.55)}L${num(x - w * 0.2 + j(1))} ${num(y - h)}L${num(x + w * 0.15)} ${num(y - h * 0.45)}L${num(x + w * 0.55 + j(2))} ${num(y - h * 0.8)}L${num(x + w)} ${num(y + 1.5)}Z`
}
const BACK_ICE: Chunk[] = [0.18, 0.46, 0.78].map((t, k): Chunk => [rim(curveOf(TORSO, 0), t, 1)[0], 9 - k, 7 + k * 2]).concat([0.3, 0.7].map((t, k): Chunk => [rim(curveOf(TORSO, 1), t, 1)[0], 8 + k * 2, 9 - k * 2]))

function Thaw({ chunks, n, seed, crust = false }: { chunks: Chunk[]; n: number; seed: number; crust?: boolean }) {
  if (n < LURE_STEPS || n >= LURE_STEPS + 2) return null
  const late = n > LURE_STEPS
  // Nas patas o gelo é crosta colada à pele, translúcida, com os cristais riscados por cima.
  if (crust) {
    return (
      <g>
        {chunks.map(([p, w, h], k) => (late && k % 2 ? null : (
          <g key={k}>
            <path d={blob(p, w * (late ? 0.6 : 1), h * (late ? 0.5 : 0.7), seed + k * 5, 0.7)} fill="#B8D4F0" opacity={0.4} />
            <path d={`M${num(p[0] - w * 0.6)} ${num(p[1])}l${num(w * 0.3)} ${num(-h * 0.3)}l${num(w * 0.3)} ${num(h * 0.25)}l${num(w * 0.4)} ${num(-h * 0.3)}`} fill="none" stroke="#F4FAFF" strokeWidth={0.5} opacity={0.8} />
            {late && <Drip at={[p[0], p[1] + h * 0.3]} len={4 + (k % 3) * 2} seed={seed + k} color="#A8C8E8" />}
          </g>
        )))}
      </g>
    )
  }
  return (
    <g>
      {chunks.map(([p, w, h], k) => (late && k % 2 ? null : (
        <g key={k}>
          <path d={chunk(p, w * (late ? 0.6 : 1), h * (late ? 0.55 : 1), seed + k * 5)} fill="#C8DCF0" stroke="#F4FAFF" strokeWidth={0.5} opacity={0.82} />
          <path d={`M${num(p[0] - w * 0.4)} ${num(p[1] - 1)}L${num(p[0] - w * 0.15)} ${num(p[1] - h * (late ? 0.4 : 0.75))}`} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} />
          {late && <Drip at={[p[0] + 1, p[1] + 1.5]} len={4 + (k % 3) * 2} seed={seed + k} color="#A8C8E8" />}
        </g>
      )))}
    </g>
  )
}

/*
 * A gula: na sexta cornija ele jejua como as almas magras de lá (Purgatório XXIII, 22-36) e as costelas aparecem
 * sob a pele, com a barriga funda; no degrau seguinte o corpo se refaz.
 */
const RIBS = samples(7).slice(1, -1).map((u) => {
  const x = 372 + u * 120
  return `M${num(x)} ${num(158 + Math.sin(u * Math.PI) * -4)}Q${num(x + 10)} ${num(196)} ${num(x + 4 + u * 6)} ${num(236 - Math.sin(u * Math.PI) * 4)}`
}).join('')

function Ribs({ n }: { n: number }) {
  if (n !== GLUTTONY) return null
  return (
    <g fill="none" strokeLinecap="round" clipPath="url(#dragon-torso-clip)">
      <path d={RIBS} stroke="#000000" strokeWidth={4} opacity={0.14} transform="translate(2 1)" />
      <path d={RIBS} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.2} />
      <path d="M380 242Q430 226 490 236" stroke="#000000" strokeWidth={6} opacity={0.12} />
    </g>
  )
}

/*
 * Canhões de pena nascendo da cinza nas cornijas: a bainha escura e cheia de sangue, com a ponta branca da pena
 * abrindo, mais a cada pecado deixado (a muda que o fogo completa). Ao longo da nuca, onde nasce a juba.
 */
const PINS = samples(14).slice(1, -1).map((t, k) => {
  const [base, dir] = rim(curveOf(NECK, 0), t, -2)
  return { base, deg: dir + 150 + (noise(k + 7950) - 0.5) * 30, len: 5 + noise(k + 7960) * 4, from: PATH.terraces + (k % 6) }
})

function Pins({ n }: { n: number }) {
  if (n < PATH.terraces || n >= PATH.fire) return null
  return (
    <g strokeLinecap="round">
      {PINS.filter(({ from }) => from <= n).map(({ base, deg, len }, k) => {
        const tip = add(base, polar(len, deg))
        const open = add(base, polar(len * 1.3, deg))
        return (
          <g key={k}>
            <path d={`M${pt(base)}L${pt(tip)}`} stroke="#3A2A2E" strokeWidth={1.8} />
            <path d={`M${pt(base)}L${pt(add(base, polar(len * 0.6, deg)))}`} stroke="#6A2A2A" strokeWidth={0.7} opacity={0.7} />
            <path d={`M${pt(tip)}L${pt(open)}`} stroke="#F4F0E8" strokeWidth={2.2} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Escamas negras que se soltam do lombo e caem devagar nas cornijas, cada vez mais (a casca que o fogo vai levar):
 * de onde, a deriva, a duração e o adiantamento.
 */
const SHED = Array.from({ length: 10 }, (_, k) => [350 + noise(k + 9200) * 190, 150 + noise(k + 9210) * 50, (noise(k + 9220) - 0.5) * 50, 4 + noise(k + 9230) * 3, noise(k + 9240) * 6, noise(k + 9250) * 360])
const shedBy = (n: number) => (n < PATH.terraces || n >= PATH.fire ? 0 : 3 + (n - PATH.terraces))

// Escamas (ver abaddon-scales) do abismo até as cornijas, apagando com a cinza; o fogo as leva.
const scalesOf = (n: number) => (n < LURE_STEPS || n >= PATH.fire ? 0 : n < PATH.terraces ? 0.35 : 0.35 - (n - PATH.terraces + 1) * 0.045)

function Torso({ n }: { n: number }) {
  const frozen = n < LURE_STEPS
  return (
    <g>
      {scalesOf(n) > 0 && <rect x={320} y={130} width={240} height={130} fill="url(#abaddon-scales)" clipPath="url(#dragon-torso-clip)" opacity={scalesOf(n)} />}
      <Ribs n={n} />
      {frozen && <rect x={320} y={140} width={240} height={120} fill="url(#abaddon-frost)" clipPath="url(#dragon-torso-clip)" />}
      {n >= LURE_STEPS && n < GLUTTONY && (
        <g clipPath="url(#dragon-torso-clip)">
          <ellipse className="abaddon-pulse" cx={440} cy={240} rx={70} ry={16} fill="url(#abaddon-ember)" />
          <Fissure d={BELLY_EMBER} n={Math.min(n, PATH.burella)} w={1.2} />
        </g>
      )}
      <Fissure d={TORSO_FIRE} n={n} />
      <Brand n={n} />
      <Lily n={n} />
      <Pods n={n} />
      <Light list={TORSO_LIGHT} n={n} />
      {n >= LURE_STEPS && n < WASHED_FACE && (
        <g>
          {([[[342, 214], 7, 10], [[352, 236], 6, 4], [[388, 244], 9, 3]] as [Pt, number, number][]).map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, 7900 + k * 5, 0.8)} fill={BLOOD} opacity={0.6} />)}
        </g>
      )}
      <Ash spots={TORSO_ASH} n={n} seed={7920} />
      <Soot spots={TORSO_ASH} n={n} seed={7930} />
      <Thaw chunks={BACK_ICE} n={n} seed={7940} />
      <Spears n={n} />
      <Seraph n={n} />
      <Glints list={TORSO_GLINTS} n={n} />
      <Burden n={n} />
    </g>
  )
}

// Patas: fendas, rachaduras de luz, sangue que o córrego da burella lava, cinza e, emplumado, tufos no cotovelo e no
// jarrete; no abismo, esporões de osso negro no cotovelo e atrás da coxa.
const LIMB_FIRE = { front: cracks([[[364, 198], [372, 228], 7971]]), hind: cracks([[[492, 204], [506, 238], 7981]]) }
const LIMB_LIGHT: Record<'front' | 'hind', Crack[]> = {
  front: [{ from: WASHED_LEGS, d: cracks([[[360, 206], [368, 232], 7991]]) }],
  hind: [{ from: WASHED_LEGS + 1, d: cracks([[[500, 214], [512, 240], 8001]]) }, { from: SLOTH, d: cracks([[[480, 200], [488, 224], 8011]]) }],
}
const LIMB_ASH: Record<'front' | 'hind', Patch[]> = { front: [[[370, 214], 6, 8, SLOTH]], hind: [[[500, 222], 8, 9, ENVY], [[516, 206], 5, 6, GLUTTONY]] }
const SPURS = { front: 'M378 236Q392 232 400 220Q394 238 382 246Z', hind: 'M518 204Q534 196 544 182Q538 202 526 214ZM514 222Q528 224 536 214Q530 228 518 232Z' }
const TUFTS: Record<'front' | 'hind', [Pt, number, number][]> = { front: [[[380, 238], 70, 14], [[378, 244], 84, 12]], hind: [[[520, 206], 40, 16], [[516, 214], 58, 14], [[512, 222], 74, 12]] }
// Gelo do Cocito no ombro, na coxa e nas canelas (ver Thaw).
const LIMB_ICE: Record<'front' | 'hind', Chunk[]> = { front: [[[362, 200], 7, 6], [[376, 226], 5, 5]], hind: [[[492, 202], 9, 7], [[512, 216], 6, 5]] }
const SHIN_ICE: Record<'front' | 'hind', Chunk[]> = { front: [[[370, 256], 5, 5], [[364, 270], 4, 4]], hind: [[[480, 256], 6, 5], [[496, 264], 5, 4]] }

function Limb({ kind, n }: { kind: 'front' | 'hind'; n: number }) {
  return (
    <g>
      {n < PATH.fire && <path d={SPURS[kind]} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.5} />}
      <Fissure d={LIMB_FIRE[kind]} n={n} />
      <Light list={LIMB_LIGHT[kind]} n={n} />
      <Ash spots={LIMB_ASH[kind]} n={n} seed={kind === 'hind' ? 8020 : 8030} />
      {n >= PATH.fire && TUFTS[kind].map(([p, deg, len], k) => <Plume key={k} f={feather(p, deg, len, 3, 0.5)} fill={k % 2 ? '#FFFFFF' : SKIN(n)} />)}
      <Thaw chunks={LIMB_ICE[kind]} n={n} seed={kind === 'hind' ? 8034 : 8038} crust />
    </g>
  )
}

// Canela (k 1) e metatarso (k 2) nas coordenadas de repouso da pata: sangue até a burella, cinza e o ouro do Eunoé.
const SHIN_BLOOD: Record<'front' | 'hind', [Pt, number, number][][]> = {
  front: [[], [[[368, 262], 4, 9], [[362, 276], 3, 5]], [[[350, 290], 6, 3]]],
  hind: [[], [[[486, 260], 8, 4], [[500, 266], 4, 3]], [[[504, 284], 3, 7]]],
}
const SHIN_FIRE = { front: ['', cracks([[[371, 252], [362, 278], 8041]]), ''], hind: ['', cracks([[[474, 254], [502, 268], 8051]]), ''] }

function Shin({ kind, k, n }: { kind: 'front' | 'hind'; k: number; n: number }) {
  return (
    <g>
      {SHIN_FIRE[kind][k] && <Fissure d={SHIN_FIRE[kind][k]} n={n} w={0.8} />}
      {n >= LURE_STEPS && n < WASHED_LEGS && SHIN_BLOOD[kind][k].map(([c, rx, ry], j) => <path key={j} d={blob(c, rx, ry, 8060 + k * 9 + j, 0.8)} fill={BLOOD} opacity={0.7} />)}
      {n === WASHED_LEGS && SHIN_BLOOD[kind][k].map(([c, rx, ry], j) => <path key={j} className="abaddon-wash" d={blob(c, rx, ry, 8060 + k * 9 + j, 0.8)} fill={BLOOD} />)}
      {k === 2 && <Spats kind={kind} n={n} />}
      {k === 1 && <Thaw chunks={SHIN_ICE[kind]} n={n} seed={kind === 'hind' ? 8070 : 8076} crust />}
      {/* Saindo do córrego da burella, as canelas ainda molhadas, escorrendo. */}
      {k === 1 && n >= WASHED_LEGS && n < WASHED_LEGS + 2 && <path d={kind === 'hind' ? 'M478 254Q486 262 498 266' : 'M368 254Q366 266 362 276'} fill="none" stroke="#C8DCF0" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />}
    </g>
  )
}

/*
 * Cauda, por vértebra (x ao longo do osso, y de cima para a barriga): a fenda de fogo descendo pelo dorso, as
 * rachaduras de luz e a cinza.
 */
const TAIL_FIRE = TAIL_LEN.map((len, k) => cracks([[[0, -TAIL_HALF[k] * 0.35], [len, -TAIL_HALF[k + 1] * 0.35], 8100 + k]]))
const TAIL_LIGHT: Record<number, Crack[]> = {
  1: [{ from: WASHED_LEGS + 1, d: cracks([[[4, -6], [20, 8], 8150]]) }],
  3: [{ from: ENVY, d: cracks([[[3, -5], [16, 5], 8160]]) }],
  6: [{ from: GREED, d: cracks([[[2, -3], [10, 3], 8170]]) }],
}
const TAIL_ASH: Record<number, Patch[]> = { 2: [[[10, 0], 7, 4, WRATH]], 4: [[[8, 0], 6, 3, GLUTTONY]] }

/*
 * Espinhos de osso negro no dorso da cauda (vértebra, onde, tamanho e o degrau em que quebra): vão quebrando na subida
 * da burella até a praia, como os chifres da coroa, e fica o toco.
 */
const TAIL_SPIKES: [number, number, number, number][] = [[1, 0.5, 9, PATH.burella], [2, 0.5, 8, PATH.burella + 1], [3, 0.5, 7, PATH.burella + 2], [4, 0.5, 6, PATH.shore], [5, 0.5, 5, PATH.shore + 1]]
const spike = (x: number, y: number, h: number) => `M${num(x - h * 0.45)} ${num(y + 1)}Q${num(x - h * 0.1)} ${num(y - h * 0.5)} ${num(x + h * 0.35)} ${num(y - h)}Q${num(x + h * 0.15)} ${num(y - h * 0.4)} ${num(x + h * 0.45)} ${num(y + 1)}Z`

/*
 * O ferrão de escorpião na ponta da cauda, como o dos gafanhotos de que ele é rei (Ap 9:10): segmentos curvando por
 * cima, a agulha voltada para a frente e a gota de veneno pendendo dela. Quebra na praia, quando os gafanhotos se vão,
 * e fica o toco.
 */
const STINGER_OUT = PATH.shore
const STING = (len: number, h: number) => {
  const segs = [[0.55, 0], [0.75, -0.8], [0.85, -1.8], [0.75, -2.7], [0.55, -3.2]].map(([u, v]): Pt => [len * u, -h + v * h * 1.2])
  return { segs, tip: add(segs[segs.length - 1], [-8, 2]) }
}

function Stinger({ len, h, n }: { len: number; h: number; n: number }) {
  if (n < LURE_STEPS || n >= PATH.fire) return null
  const { segs, tip } = STING(len, h)
  if (n >= STINGER_OUT) return <path className={n === STINGER_OUT ? 'abaddon-snap' : undefined} d={spike(segs[0][0], segs[0][1] + 1, 6)} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.5} />
  return (
    <g className={STILL ? undefined : 'abaddon-sting'}>
      {segs.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(4.6 - k * 0.5)} ry={num(3.6 - k * 0.4)} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.5} />)}
      <path d={`M${pt(add(segs[4], [-2, -1.6]))}Q${pt(add(tip, [2, -4]))} ${pt(tip)}Q${pt(add(tip, [4, -1]))} ${pt(add(segs[4], [-1, 2]))}Z`} fill="#1A1216" stroke="#050304" strokeWidth={0.5} />
      <path d={`M${pt(add(segs[4], [-1.6, -0.6]))}Q${pt(add(tip, [3, -2.6]))} ${pt(add(tip, [0.6, -0.4]))}`} fill="none" stroke="#8A7A80" strokeWidth={0.4} />
      <Drip at={add(tip, [0.4, 0.6])} len={5} seed={8190} color="#A8C040" />
    </g>
  )
}

function Vertebra({ k, n }: { k: number; n: number }) {
  if (k >= TAIL_LEN.length - 1) return <Stinger len={TAIL_LEN[k]} h={TAIL_HALF[k]} n={n} />
  return (
    <g>
      {n >= LURE_STEPS && n < PATH.fire && TAIL_SPIKES.filter(([j]) => j === k).map(([, u, h, out], j) => (
        <path key={j} className={out === n ? 'abaddon-snap' : undefined} d={spike(TAIL_LEN[k] * u, -TAIL_HALF[k] * 0.9, out <= n ? h * 0.35 : h)} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.5} />
      ))}
      <Rag k={k} n={n} />
      <Fissure d={TAIL_FIRE[k]} n={n} w={0.5 + TAIL_HALF[k] / 40} />
      <Light list={TAIL_LIGHT[k] ?? []} n={n} w={0.8} />
      <Ash spots={TAIL_ASH[k] ?? []} n={n} seed={8180 + k} />
    </g>
  )
}

// Leque de plumas na ponta da cauda, no lugar da lâmina (ângulo, tamanho), e as duas rêmiges compridas de ouro no meio.
const FAN: [number, number][] = [[-48, 30], [-32, 38], [-16, 44], [0, 48], [16, 44], [32, 38], [48, 30]]

function TailFan({ n }: { n: number }) {
  const spread = n >= MORNING ? 1 : n >= LETHE ? 0.85 : 0.6
  const amp = n < STEPS ? 5 : 0
  return (
    <g>
      {[-6, 8].map((deg, k) => (
        <Flutter key={k} base={[0, 0]} amp={amp * 1.4} dur={1.8 + k * 0.4} delay={k * 0.5}>
          <Plume f={feather([-4, 0], deg * spread, 70 + k * 10, 3.6, k ? -1.2 : 1.2)} fill={GOLD_LIGHT} shade="#D8B060" shaft={GOLD} />
        </Flutter>
      ))}
      {FAN.map(([deg, len], k) => (
        <Flutter key={k} base={[0, 0]} amp={amp} dur={1.4 + noise(k + 8200) * 0.6} delay={noise(k + 8210)}>
          <Plume f={feather([-6, 0], deg * spread, len, 5, deg > 0 ? 0.6 : -0.6)} fill={k % 2 ? '#FFFFFF' : SKIN(n)} />
        </Flutter>
      ))}
      {[-40, -14, 14, 40].map((deg, k) => <Plume key={k} f={feather([-12, 0], deg * spread, 16, 4, 0)} fill={SKIN(n)} />)}
    </g>
  )
}

/*
 * Furos da membrana (centro em fração da caixa da asa, para acompanhar a batida, e os raios), da queda: a preguiça
 * os fecha, e antes disso vão encolhendo pelas cornijas.
 */
const HOLES: [number, number, number, number][] = [[0.6, 0.52, 0.034, 0.03], [0.42, 0.74, 0.026, 0.024], [0.8, 0.32, 0.022, 0.026]]
// Talhos da queda na membrana (de onde, para onde, em fração da caixa), costurados de pele mais clara ao fechar.
const SLASHES: [Pt, Pt][] = [[[0.3, 0.4], [0.5, 0.62]], [[0.66, 0.2], [0.72, 0.42]], [[0.5, 0.82], [0.66, 0.9]]]

function Holes({ id, n }: { id: string; n: number }) {
  if (n < LURE_STEPS || n >= SLOTH) return null
  const k = n < PATH.terraces ? 1 : 1 - (n - PATH.terraces + 1) * 0.3
  return (
    <>
      <defs>
        <pattern id={`${id}-holes`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          {HOLES.map(([x, y, rx, ry], j) => (
            <g key={j} transform="scale(.01)">
              <path d={blob([x * 100, y * 100], rx * 140 * k, ry * 140 * k, 8300 + j, 0.6)} fill="#3A0A08" opacity={0.5} />
              <path d={blob([x * 100, y * 100], rx * 100 * k, ry * 100 * k, 8310 + j, 0.6)} fill="#050304" />
            </g>
          ))}
          {SLASHES.map(([[x0, y0], [x1, y1]], j) => (
            <g key={`s${j}`} transform="scale(.01)" fill="none" strokeLinecap="round">
              <path d={`M${x0 * 100} ${y0 * 100}Q${num((x0 + x1) * 50 + 2)} ${num((y0 + y1) * 50 - 2)} ${x1 * 100} ${y1 * 100}`} stroke={k < 1 ? '#5A4A48' : '#050304'} strokeWidth={k < 1 ? 0.5 : 0.9} />
              {k < 1 && <path d={samples(5).map((u) => `M${num(x0 * 100 + (x1 - x0) * 100 * u - 0.8)} ${num(y0 * 100 + (y1 - y0) * 100 * u - 0.8)}l1.6 1.6`).join('')} stroke="#3A2E2C" strokeWidth={0.3} />}
            </g>
          ))}
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${id}-holes)`} fillRule="evenodd" />
    </>
  )
}

/*
 * Asa: na isca, coberta de geada, a membrana embaçada e a borda em cristais; no abismo, morcego negro de nervuras em
 * sangue aceso, que esfriam na subida; nas cornijas a cinza sobe da raiz e as nervuras acendem em luz. Emplumada,
 * rêmiges brancas pegando ouro na ponta, coberteiras de marfim e raques de ouro; com fuligem ao sair do fogo.
 */
function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const clip = `url(#${id}-clip)`
  if (n >= PATH.fire) {
    return (
      <g opacity={far ? 0.92 : 1}>
        <use href={`#${id}-plumes`} fill={far ? '#C2C0CA' : '#FBF9F3'} stroke="#7A7468" strokeWidth={0.5} strokeOpacity={0.7} />
        <use href={`#${id}-plumes`} fill="url(#abaddon-flight)" />
        <use href={`#${id}-coverts`} fill={far ? '#B4B2BC' : SKIN(n)} stroke="#8A8478" strokeWidth={0.5} strokeOpacity={0.7} />
        <use href={`#${id}-quills`} fill="none" stroke={GOLD} strokeWidth={0.6} strokeLinecap="round" opacity={far ? 0.4 : 0.8} />
        {n === PATH.fire && <use href={`#${id}-plumes`} fill="#1A1412" opacity={0.28} />}
        {!far && <WingDrops id={id} n={n} />}
        {n >= MORNING && <use className="abaddon-pulse" href={`#${id}-plumes`} fill="none" stroke={GOLD_LIGHT} strokeWidth={1.4} opacity={0.5} />}
      </g>
    )
  }
  if (n < LURE_STEPS) {
    return (
      <g>
        <use href={`#${id}-membrane`} fill="url(#abaddon-frost)" fillRule="evenodd" />
        <use href={`#${id}-veins`} fill="none" stroke={FROST} strokeWidth={0.8} opacity={0.5} clipPath={clip} />
        <use href={`#${id}-membrane`} fill="none" stroke={FROST} strokeWidth={2.4} strokeDasharray="1.4 2.2" opacity={0.75} clipPath={clip} />
      </g>
    )
  }
  const hot = n < SEALED
  const ash = Math.max(0, n - PATH.terraces + 1) / 7
  return (
    <g>
      <use href={`#${id}-membrane`} fill="none" stroke="#050304" strokeWidth={4} opacity={0.5} clipPath={clip} />
      {/* Recém-solto do gelo, a borda da asa ainda tem cristais, que derretem no degrau seguinte. */}
      {n < LURE_STEPS + 2 && <use href={`#${id}-membrane`} fill="none" stroke={FROST} strokeWidth={2} strokeDasharray="1.2 3" opacity={n === LURE_STEPS ? 0.55 : 0.25} clipPath={clip} />}
      <Holes id={id} n={n} />
      <Capillaries id={id} n={n} />
      {ash > 0 && <use href={`#${id}-membrane`} fill={ASH} fillRule="evenodd" opacity={ash * 0.45} />}
      <g opacity={far ? 0.5 : 1}>
        {hot && <use className="abaddon-pulse" href={`#${id}-veins`} fill="none" stroke="url(#abaddon-veins)" strokeWidth={2.4} opacity={0.4} clipPath={clip} />}
        <use href={`#${id}-veins`} fill="none" stroke={hot ? HELL : '#5A1A14'} strokeWidth={0.7} opacity={hot ? 0.8 : 0.6} clipPath={clip} />
        {ash > 0 && <use className="abaddon-shine" href={`#${id}-veins`} fill="none" stroke={GOLD_LIGHT} strokeWidth={1.2} opacity={ash} clipPath={clip} />}
      </g>
    </g>
  )
}

// --- Por cima de tudo, refeito a cada golpe ou ataque ---

// Ponto da cabeça (nas coordenadas dela) no desenho do dragão parado, para o que nasce nela e voa fora dela.
const toBody = ([x, y]: Pt): Pt => [272 + 0.72 * (x - 284), 92 + 0.72 * (y - 104)]
// Começo de um risco "Mx y...", para as faíscas saírem da rachadura mais nova.
const startOf = (d: string): Pt => {
  const [, x, y] = /M(-?[\d.]+) (-?[\d.]+)/.exec(d) ?? ['', '400', '200']
  return [Number(x), Number(y)]
}

/*
 * Gafanhoto do abismo (Ap 9:7-10), voltado para +x. O que o separa de uma mosca é a silhueta de gafanhoto: corpo
 * comprido, a pata traseira de salto esticada para trás sob o corpo e as asas longas (a de fora estreita e couraçada, a de
 * dentro em leque, batendo como carros de guerra). Por cima disso, o que João viu: cabeça comprida de cavalo de
 * guerra com rosto de homem e dentes de leão, coroa de ouro, cabelo de mulher solto para trás, couraça de ferro e a
 * cauda de escorpião erguida sobre o dorso, com o ferrão.
 */
const LOCUST_BODY = '#6E5232'
const LOCUST_LIGHT = '#A07E4A'
const LOCUST_DARK = '#24160C'

function Locust() {
  return (
    <g>
      <g className="abaddon-buzz">
        <path d="M0 -2Q-6 -11.4 -14.6 -8.4Q-12.4 -5.2 -9 -3.6Q-5 -2.4 0 -2Z" fill="#D8A860" opacity={0.32} />
        <path d="M0 -2L-13.8 -8M0 -2L-12 -5.6M0 -2L-9 -3.6" fill="none" stroke="#5A3A18" strokeWidth={0.25} opacity={0.6} />
        <path d="M1.2 -2Q-6 -6.4 -15.4 -5Q-8 -3 1.2 -1.2Z" fill={LOCUST_BODY} stroke={LOCUST_DARK} strokeWidth={0.3} opacity={0.9} />
        <path d="M0 -1.9Q-6 -4.4 -13 -4.6" fill="none" stroke={LOCUST_LIGHT} strokeWidth={0.3} />
      </g>
      <path d="M-0.4 1.4Q-4 2 -6.8 2.8L-10.8 5.2" fill="none" stroke={LOCUST_DARK} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-12 0.6Q-17 0 -17.4 -4.6Q-17.4 -8.8 -13.8 -9.6" fill="none" stroke={LOCUST_DARK} strokeWidth={2} strokeLinecap="round" />
      <path d="M-12 0.6Q-17 0 -17.4 -4.6Q-17.4 -8.8 -13.8 -9.6" fill="none" stroke={LOCUST_LIGHT} strokeWidth={1.1} strokeDasharray="1.5 0.7" />
      <path d="M-14.2 -10.4Q-11.8 -11.4 -10.8 -9.4Q-12.4 -9.8 -13.4 -8.6Z" fill="#E8D8A8" stroke={LOCUST_DARK} strokeWidth={0.25} />
      <circle cx={-10.6} cy={-9} r={0.45} fill={GORE} />
      <path d="M-1 -1.6Q-7 -2.2 -12.2 -0.4Q-12.8 0.6 -12.2 1.2Q-7 2.6 -1 1.9Z" fill={LOCUST_BODY} stroke={LOCUST_DARK} strokeWidth={0.4} />
      <path d="M-3.4 -1.9Q-3.8 0 -3.4 2.2M-5.6 -1.9Q-6 0 -5.6 2.3M-7.8 -1.6Q-8.2 0.2 -7.8 2.1M-10 -1Q-10.3 0.4 -10 1.7" fill="none" stroke={LOCUST_DARK} strokeWidth={0.3} />
      <path d="M2.2 1.6l1 2.4l1.1 0.4M0.6 1.8l-0.4 2.6l-1.1 0.6" fill="none" stroke={LOCUST_DARK} strokeWidth={0.45} strokeLinecap="round" />
      <path d="M1 0.8Q-3 1 -8.4 3Q-8.8 4 -7.8 4.3Q-3 3.4 0.6 2.4Z" fill={LOCUST_LIGHT} stroke={LOCUST_DARK} strokeWidth={0.35} />
      <path d="M-1 1.4l-0.8 1M-3 1.8l-0.8 1M-5 2.4l-0.7 0.9" stroke={LOCUST_BODY} strokeWidth={0.3} />
      <path d="M-8.2 3.8L-12.8 6.6l-1.3 -0.1" fill="none" stroke="#A8442A" strokeWidth={0.65} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-9.4 4.4l0.3 0.8M-10.6 5.1l0.3 0.8M-11.8 5.8l0.3 0.8" stroke="#E8D8A8" strokeWidth={0.3} />
      <path d="M-1.6 -2.2Q1 -3.4 3.4 -2.4Q4 0 3.2 2Q0.6 2.8 -1.6 2Q-2.4 0 -1.6 -2.2Z" fill="#5C5C66" stroke="#1A1A20" strokeWidth={0.4} />
      <path d="M-0.3 -2.7Q0.1 0 -0.3 2.4M1.5 -2.9Q1.9 0 1.5 2.5" fill="none" stroke="#A8A8B4" strokeWidth={0.35} />
      <path d="M5 -3Q1 -4.4 -2.8 -2.8Q-0.6 -2.4 1.4 -1.9Q0 -0.6 -1.8 0.2Q2 0.2 4 -0.6Z" fill="#3A2216" />
      <path d="M6 -2.8Q7 -6.2 10.4 -7.2M6.6 -2.6Q8.4 -5.2 11.2 -5.6" fill="none" stroke={LOCUST_DARK} strokeWidth={0.35} strokeLinecap="round" />
      <path d="M3.2 -2.6Q6.6 -3.8 8.6 -1.4Q9.8 0.6 8.8 2.2Q6.8 3 3.4 2Z" fill={LOCUST_BODY} stroke={LOCUST_DARK} strokeWidth={0.4} />
      <ellipse cx={7.6} cy={0} rx={1.9} ry={2.2} fill="#D8B8A0" />
      <path d="M7.4 -0.8h0.6M8.4 -0.8h0.6" stroke="#2A1810" strokeWidth={0.4} strokeLinecap="round" />
      <path d="M7.2 1.2l0.3 0.9l0.3 -0.9l0.3 0.9l0.3 -0.9l0.3 0.9l0.3 -0.9Z" fill="#F4ECDC" stroke="#3A2018" strokeWidth={0.15} />
      <path d="M5.4 -2.6l0.3 -1.9l0.7 1l0.6 -1.7l0.6 1.5l0.7 -1.3l0.3 2.1Z" fill={GOLD} stroke="#8A6018" strokeWidth={0.2} />
    </g>
  )
}

// Órbitas dos gafanhotos em volta dele: centro, raios, inclinação, duração, adiantamento e sentido; somem até a praia.
const SWARM = Array.from({ length: 16 }, (_, k) => {
  const [cx, cy] = [380 + noise(k + 8400) * 60, 120 + noise(k + 8410) * 70]
  const [rx, ry] = [140 + noise(k + 8420) * 120, 40 + noise(k + 8430) * 50]
  const sweep = k % 3 === 0 ? 0 : 1
  return { d: `M${num(cx - rx)} ${num(cy)}A${num(rx)} ${num(ry)} 0 1 ${sweep} ${num(cx + rx)} ${num(cy)}A${num(rx)} ${num(ry)} 0 1 ${sweep} ${num(cx - rx)} ${num(cy)}`, dur: 4 + noise(k + 8440) * 4, delay: noise(k + 8450) * 8, tilt: (noise(k + 8460) - 0.5) * 30, cx, cy }
})
const SWARM_BY = (n: number) => (n < LURE_STEPS || n >= WASHED_FACE ? 0 : Math.round(16 * (1 - (n - LURE_STEPS) / (WASHED_FACE - LURE_STEPS))) + 2)

// Gotas que caem da boca até o chão, cinza que se desprende do corpo, penas que descem e luz que sobe.
const MOUTH_DROPS = [[176, 129], [204, 134], [168, 116]].map((p) => toBody(p as Pt))
const ASH_FALL = Array.from({ length: 14 }, (_, k) => [340 + noise(k + 8500) * 200, 150 + noise(k + 8510) * 90, (noise(k + 8520) - 0.5) * 40, 3 + noise(k + 8530) * 3, noise(k + 8540) * 5])
const DRIFT = Array.from({ length: 7 }, (_, k) => [300 + noise(k + 8550) * 280, 40 + noise(k + 8560) * 80, (noise(k + 8570) - 0.5) * 70, 6 + noise(k + 8580) * 4, noise(k + 8590) * 8, noise(k + 8595) * 360])
const MOTES = Array.from({ length: 12 }, (_, k) => [320 + noise(k + 8600) * 240, 200 + noise(k + 8610) * 100, (noise(k + 8620) - 0.5) * 30, 60 + noise(k + 8630) * 80, 3 + noise(k + 8640) * 3, noise(k + 8650) * 5])
// Casca queimada que estoura do corpo no muro de fogo: de onde, para onde e o giro.
const CINDERS = Array.from({ length: 36 }, (_, k) => {
  const [x, y] = [330 + noise(k + 8700) * 220, 140 + noise(k + 8710) * 110]
  const a = noise(k + 8720) * 2 * Math.PI
  return [x, y, Math.cos(a) * (30 + noise(k + 8730) * 60), Math.sin(a) * 40 - 30, (noise(k + 8740) - 0.5) * 400, 2 + noise(k + 8750) * 3]
})
const SPARKS = Array.from({ length: 12 }, (_, k) => [((k / 12) * 2 + noise(k + 8760) * 0.3) * Math.PI, 14 + noise(k + 8770) * 22])

// Onde a mudança de cada degrau acontece, para o clarão da purificação sair dali.
const purgeAt = (n: number): [Pt, number] => {
  if (HORNS_OUT.includes(n) && n !== PATH.gate) return [toBody(CROWN[HORNS_OUT.indexOf(n)].base), 16]
  if (n === PATH.gate) return [toBody([187, 86]), 34]
  if (n > PATH.gate && n < PATH.fire) return [toBody(P_AT[n - PATH.terraces]), 18]
  if (n === PATH.fire) return [[430, 190], 140]
  if (n === HALO || n === GLORY) return [toBody(HALO_C), 40]
  if (n === UPPER_PAIR) return [UPPER_PINION.root, 40]
  if (n === LOWER_PAIR) return [LOWER_PINION.root, 40]
  return [[430, 196], 60]
}

// Onde as fendas de fogo do tronco começam: de lá sai a fumaça da ira e, quando elas se fecham na praia, o vapor.
const FISSURE_AT: Pt[] = [[346, 190], [386, 222], [472, 226], [512, 186], [430, 228]]
// Patas no chão (no desenho do dragão parado), para a poeira da corrida.
const FEET: Pt[] = [[318, 305], [462, 306]]
// Gotas da água da burella ou do Lete pingando da barriga, do peito e da borda da asa.
const WET_DROPS: Pt[] = [[352, 240], [396, 248], [440, 244], [486, 240], [520, 232], [430, 160], [470, 120]]
// O arame com que os olhos da inveja são costurados (Purgatório XIII, 70-72), arrebentado em pedaços.
const WIRE = samples(4).slice(0, -1).map((u, k) => `M${num(EYE[0] - 10 + u * 22)} ${num(EYE[1] + 3 - k)}l2 -1.6l2 1.6l2 -1.6l2 1.6`)
// Distância até o chão, nas coordenadas da cabeça (HEAD_FIT encolhe 0,72 a partir de 272, 92).
const headDrop = ([x, y]: Pt): Pt => [-20 - (x - 230) * 0.2, (300 - 92) / 0.72 + 104 - y]

// A boca, no desenho do dragão parado.
const MOUTH = toBody([160, 114])

/*
 * A pedra da soberba (Purgatório X, 115-120): na primeira cornija ele anda curvado sob ela, apoiada na cernelha, e ela
 * rola das costas quando ele chega à inveja (ver Moments).
 */
const BURDEN_AT: Pt = [368, 150]
const BURDEN = blob(BURDEN_AT, 22, 15, 9300, 0.35)

function Burden({ n }: { n: number }) {
  if (n !== PRIDE) return null
  return (
    <g>
      <path d={BURDEN} fill="#8A8278" stroke="#3A3430" strokeWidth={0.8} />
      <path d={blob(add(BURDEN_AT, [-6, -5]), 9, 5, 9310, 0.4)} fill="#A8A096" opacity={0.6} />
      <path d={cracks([[add(BURDEN_AT, [-14, 2]), add(BURDEN_AT, [10, 8]), 9320]])} fill="none" stroke="#3A3430" strokeWidth={0.6} />
      <ellipse cx={BURDEN_AT[0]} cy={BURDEN_AT[1] + 14} rx={20} ry={3} fill="#000000" opacity={0.25} />
    </g>
  )
}

/*
 * O fruto da árvore da gula (Purgatório XXII, 130-138), que cai do alto diante da boca dele e rola: ele não come, e a
 * água que desce da rocha pinga por cima.
 */
const FRUIT_FALL: Pt = [150, 60]

/*
 * A subida (Paraíso I, 61-63, 91-93): na última faixa antes do céu as nuvens passam por ele de baixo para cima, uma
 * coluna de luz o leva e as penas que soltam ficam para trás, caindo.
 */
const UPDRAFT = Array.from({ length: 9 }, (_, k) => [300 + noise(k + 9400) * 300, 330 + noise(k + 9410) * 40, 18 + noise(k + 9420) * 24, 1.6 + noise(k + 9430) * 1.4, noise(k + 9440) * 3])

function Updraft({ n }: { n: number }) {
  if (n !== PATH.ascent) return null
  return (
    <g>
      <path d="M330 330L380 0H500L560 330Z" fill="url(#abaddon-glow)" opacity={0.3} />
      {UPDRAFT.map(([x, y, rx, dur, delay], k) => (
        <ellipse key={k} className="abaddon-updraft" cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(rx * 0.3)} fill="#FFFFFF" opacity={0.6} style={vars({ animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
    </g>
  )
}

/*
 * A estrela que caiu volta a subir (Ap 9:1, ao contrário): no último degrau da praia um risco de luz sai das costas
 * dele e sobe pelo céu, antes da porta.
 */
function RisingStar() {
  return (
    <g className="abaddon-climb">
      <path d="M0 0L-3 14L0 10L3 14Z" fill={GOLD_LIGHT} transform="translate(450 150)" />
      <path d="M450 150V230" stroke={GOLD_LIGHT} strokeWidth={1.2} strokeLinecap="round" opacity={0.5} />
      <circle cx={450} cy={150} r={4} fill="url(#abaddon-glow)" />
    </g>
  )
}

/*
 * Na inveja ele anda de olhos costurados com arame, como os invejosos (Purgatório XIII, 70-72): a pálpebra fechada sobre
 * o olho e os pontos atravessando. O arame arrebenta ao chegar à ira (ver Moments).
 */
function Stitches({ n }: { n: number }) {
  if (n !== ENVY) return null
  return (
    <g>
      <path d={EYE_SLIT} fill={SKIN(n)} stroke={INK} strokeWidth={0.5} />
      <path d={samples(6).slice(1, -1).map((u) => `M${num(222 + u * 20)} ${num(83 - u * 2)}l1 6`).join('')} stroke="#B8BCC4" strokeWidth={0.7} strokeLinecap="round" />
      <path d="M221 88.6Q232 91 243 84.6" fill="none" stroke={INK} strokeWidth={0.8} />
    </g>
  )
}

/*
 * As duas chaves do anjo da porta, a de ouro e a de prata (Purgatório IX, 117-126), aparecendo sobre ele e girando
 * na fechadura do ar: a do abismo é uma só; a do perdão são duas.
 */
const KEYS_AT: Pt = [300, 70]

function GateKeys() {
  return (
    <g className="abaddon-keys" transform={`translate(${KEYS_AT[0]} ${KEYS_AT[1]})`}>
      {[[GOLD, -24], ['#D8DCE4', 24]].map(([color, deg], k) => (
        <g key={k} transform={`rotate(${deg})`}>
          <path d="M-3 -16a4 4 0 1 0 6 0a4 4 0 1 0 -6 0M0 -12V12M0 6h4M0 10h3" fill="none" stroke={color as string} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      ))}
      <circle r={16} fill="url(#abaddon-glow)" opacity={0.6} />
    </g>
  )
}

/*
 * Matelda mergulha a cabeça dele no Lete (Purgatório XXXI, 100-102): o anel de água em volta do focinho e a água
 * escorrendo dele quando ele a levanta.
 */
function Dunk() {
  return (
    <g>
      <ellipse className="abaddon-splash" cx={MOUTH[0] + 10} cy={MOUTH[1] - 4} rx={26} ry={8} fill="none" stroke="#B8E0F8" strokeWidth={1.6} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <ellipse key={k} className="abaddon-fall" cx={MOUTH[0] + k * 6} cy={MOUTH[1] - 6 + (k % 2) * 4} rx={0.9} ry={1.6} fill="#B8E0F8" style={vars({ '--dy': `${num(300 - MOUTH[1])}px`, animationDelay: `${k * 0.15}s` })} />
      ))}
    </g>
  )
}

/*
 * O hálito no frio do Cocito, que condensa: nuvens brancas saindo do focinho por cima da fumaça de enxofre, até ele
 * deixar o gelo.
 */
function ColdBreath({ n }: { n: number }) {
  if (STILL || n < LURE_STEPS || n >= PATH.burella) return null
  return <g>{[0, 1, 2].map((k) => <ellipse key={k} className="abaddon-frostbreath" cx={142} cy={100} rx={5} ry={3} fill="#E8F4FF" opacity={0.5} style={vars({ animationDelay: `${-k * 1.2}s` })} />)}</g>
}

/*
 * Gafanhotos saindo do poço quando ele ataca no abismo (Ap 9:2-3): sobem da fumaça e se espalham.
 */
const BROOD = Array.from({ length: 6 }, (_, k) => [(noise(k + 9500) - 0.5) * 160, -60 - noise(k + 9510) * 90, k * 0.07])

function Brood() {
  return (
    <g>
      {BROOD.map(([dx, dy, delay], k) => (
        <g key={k} className="abaddon-brood" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${num(delay)}s` })}>
          <g transform={`translate(${PIT[0]} ${PIT[1] - 6}) rotate(${dx > 0 ? -40 : -140})`}><Locust /></g>
        </g>
      ))}
    </g>
  )
}

/*
 * Na preguiça ele corre, como as almas da quarta cornija que gritam "depressa, depressa" (Purgatório XVIII, 103):
 * riscos de vento atrás dele, do lombo às patas, enquanto o degrau dura.
 */
const RUSH: [number, number, number][] = [[150, 80, 0], [176, 110, 0.3], [204, 60, 0.6], [232, 96, 0.15], [262, 70, 0.45], [288, 50, 0.75]]

function Rush({ n }: { n: number }) {
  if (n !== SLOTH) return null
  return <g>{RUSH.map(([y, len, delay], k) => <path key={k} className="abaddon-rush" d={`M590 ${y}h${len}`} stroke="#F0E8D8" strokeWidth={1.2} strokeLinecap="round" opacity={0.7} style={vars({ animationDelay: `${-delay}s` })} />)}</g>
}

/*
 * A auréola que volta (HALO): desce do alto do céu girando até pousar sobre a cabeça, onde Halo a desenha.
 */
function HaloDescent() {
  const [x, y] = toBody(HALO_C)
  return (
    <g className="abaddon-descend" style={vars({ '--dy': `${num(-y - 40)}px` })}>
      <ellipse cx={x} cy={y} rx={26} ry={8} fill="none" stroke={HALO_GOLD} strokeWidth={2.4} />
      <ellipse cx={x} cy={y} rx={34} ry={12} fill="url(#abaddon-glow)" opacity={0.6} />
    </g>
  )
}

/*
 * Na glória, os umbrais tremem com o clamor e a casa se enche de fumaça (Is 6:4): incenso dourado subindo à volta
 * dele, com o tremor do covil (abaddon-lair.quake).
 */
const GLORY_SMOKE: Pt[] = [[300, 150], [360, 120], [440, 110], [520, 130], [580, 170], [340, 200], [500, 210]]

/*
 * O que acontece ao chegar ao degrau, uma vez: o pedaço do chifre que cai girando, a corrente que arrebenta com o
 * crânio, os tocos da coroa caindo na soberba, o risco de luz da espada do anjo marcando os P na porta, o nome do
 * pecado subindo do P apagado, o arame dos olhos ao sair da inveja, a fumaça da ira deixando as fendas, a poeira da corrida da
 * preguiça e o vapor da chave esfriando na avareza; e, enquanto o degrau dura, a água pingando dele ao sair da burella
 * e do Lete, e o vapor das fendas se fechando na praia. Com mais de um degrau por golpe, só o do último.
 */
function Moments({ n }: { n: number }) {
  const censored = useContext(Censored)
  const horn = n < PRIDE ? HORNS_OUT.indexOf(n) : -1
  const trophy = TROPHIES_OUT.indexOf(n)
  const sin = n - PATH.terraces
  const wet = (n >= WASHED_LEGS && n < WASHED_LEGS + 2) || n === LETHE
  return (
    <g>
      {horn >= 0 && (
        <g transform={HEAD_FIT}>
          <g className="abaddon-drop" style={vars({ '--dx': `${num(headDrop(CROWN_WHOLE[horn].mid)[0])}px`, '--dy': `${num(headDrop(CROWN_WHOLE[horn].mid)[1])}px`, '--turn': `${200 + horn * 40}deg`, transformOrigin: `${num(CROWN_WHOLE[horn].mid[0])}px ${num(CROWN_WHOLE[horn].mid[1])}px` })}>
            <path d={CROWN_WHOLE[horn].piece} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.6} strokeLinejoin="round" />
            <path d={CROWN_WHOLE[horn].rings} fill="none" stroke="#000000" strokeWidth={0.6} opacity={0.6} />
          </g>
        </g>
      )}
      {n === PRIDE && (
        <g transform={HEAD_FIT}>
          {CROWN.map(({ base }, k) => (
            <g key={k} className="abaddon-drop" style={vars({ '--dx': `${num(headDrop(base)[0])}px`, '--dy': `${num(headDrop(base)[1])}px`, '--turn': `${120 + k * 50}deg`, transformOrigin: `${num(base[0])}px ${num(base[1])}px`, animationDelay: `${k * 0.12}s` })}>
              <path d={CROWN_BROKEN[k].outline} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.6} />
            </g>
          ))}
        </g>
      )}
      {trophy >= 0 && !censored && (
        <g className="abaddon-drop" style={vars({ '--dx': `${-6 - trophy * 4}px`, '--dy': `${num(300 - TROPHIES[trophy].anchor[1] - TROPHIES[trophy].len)}px`, '--turn': `${trophy % 2 ? 160 : -140}deg`, transformOrigin: `${num(TROPHIES[trophy].anchor[0])}px ${num(TROPHIES[trophy].anchor[1] + TROPHIES[trophy].len)}px` })}>
          <path d={links(TROPHIES[trophy].anchor, TROPHIES[trophy].len)} fill="#3A3436" stroke="#141012" strokeWidth={0.5} />
          <Skull at={[TROPHIES[trophy].anchor[0], TROPHIES[trophy].anchor[1] + TROPHIES[trophy].len + 1.4]} kind={trophy} />
        </g>
      )}
      {n === PATH.gate && (
        <g transform={HEAD_FIT}>
          <circle className="abaddon-sword" cx={P_AT[0][0]} cy={P_AT[0][1]} r={3} fill="url(#abaddon-glow)" style={vars({ '--dx': `${num(P_AT[6][0] - P_AT[0][0])}px`, '--dy': `${num(P_AT[6][1] - P_AT[0][1])}px` })} />
        </g>
      )}
      {sin >= 0 && sin < SINS.length && (
        <text className="abaddon-sin" x={num(toBody(P_AT[sin])[0])} y={num(toBody(P_AT[sin])[1] - 8)} textAnchor="middle" fontSize={9} fontStyle="italic" fontFamily="serif" fill={GOLD_LIGHT} stroke="#3A2A10" strokeWidth={0.3}>
          {SINS[sin]}
        </text>
      )}
      {n === WRATH && (
        <g transform={HEAD_FIT}>
          {WIRE.map((d, k) => <path key={k} className="abaddon-fall" d={d} fill="none" stroke="#B8BCC4" strokeWidth={0.8} strokeLinecap="round" style={vars({ '--dy': `${num(headDrop(EYE)[1])}px`, animationDuration: `${1.4 + k * 0.3}s`, animationIterationCount: '1', animationFillMode: 'forwards' })} />)}
        </g>
      )}
      {n === WRATH && FISSURE_AT.map(([x, y], k) => <circle key={k} className="abaddon-exorcise" cx={x} cy={y} r={7} fill="url(#abaddon-smoke)" style={vars({ animationDelay: `${k * 0.18}s` })} />)}
      {n === SEALED && FISSURE_AT.map(([x, y], k) => <circle key={k} className="abaddon-steam" cx={x} cy={y} r={5} fill="url(#abaddon-vapor)" style={vars({ '--d': `${-k * 0.5}s` })} />)}
      {n === SLOTH && FEET.map(([x, y], k) => [0, 1, 2].map((j) => <ellipse key={`${k}-${j}`} className="abaddon-dust" cx={x + j * 6} cy={y - 2} rx={6} ry={3} fill="#B8AE9E" style={vars({ animationDelay: `${-(k * 0.4 + j * 0.25)}s` })} />))}
      {n === GREED && [0, 1, 2, 3].map((k) => <circle key={k} className="abaddon-steam" cx={404 + k * 12} cy={200 + k * 2} r={4} fill="url(#abaddon-vapor)" style={vars({ '--d': `${-k * 0.4}s` })} />)}
      {/* Is 6:6-7: um serafim toca os lábios dele com uma brasa tirada do altar, com uma tenaz; assim a culpa é tirada. */}
      {n === PATH.fire && (
        <g className="abaddon-tongs" style={vars({ '--dx': `${num(MOUTH[0] - 120)}px`, '--dy': `${num(MOUTH[1] + 40)}px` })}>
          <g transform="translate(120 -40)">
            <path d="M0 0L-30 -70M4 0L-20 -72" fill="none" stroke="#B88A2A" strokeWidth={1.6} strokeLinecap="round" />
            <path d="M-30 -70Q-26 -78 -20 -72" fill="none" stroke="#B88A2A" strokeWidth={1.6} />
            <circle cx={2} cy={2} r={3.6} fill="#FF8A2A" />
            <circle className="abaddon-pulse" cx={2} cy={2} r={2} fill="#FFE8A0" />
          </g>
        </g>
      )}
      {n === PATH.fire && <circle className="abaddon-touch" cx={MOUTH[0]} cy={MOUTH[1]} r={10} fill="url(#abaddon-glow)" />}
      {/* No Lete a lembrança sobe da água e se desfaz: o nome do abismo e a sombra do que ele fez; no Eunoé volta o nome de antes. */}
      {n === LETHE && (
        <g>
          <text className="abaddon-memory" x={330} y={170} textAnchor="middle" fontSize={10} fontFamily="serif" fill="#3A2A2A">אבדון</text>
          {[0, 1, 2, 3, 4].map((k) => <circle key={k} className="abaddon-memory" cx={350 + k * 40} cy={250 - (k % 2) * 20} r={8} fill="#2A2224" opacity={0.5} style={vars({ animationDelay: `${0.3 + k * 0.2}s` })} />)}
        </g>
      )}
      {n === EUNOE && <text className="abaddon-sin" x={330} y={160} textAnchor="middle" fontSize={11} fontFamily="serif" fill={GOLD} stroke="#5A3A10" strokeWidth={0.3}>שָׂרָף</text>}
      {n === ENVY && (
        <g className="abaddon-roll" style={vars({ transformOrigin: `${BURDEN_AT[0]}px ${BURDEN_AT[1]}px` })}>
          <path d={BURDEN} fill="#8A8278" stroke="#3A3430" strokeWidth={0.8} />
        </g>
      )}
      {n === GLUTTONY && (
        <g>
          <g className="abaddon-fruit" style={vars({ '--dy': `${num(300 - FRUIT_FALL[1])}px` })}>
            <circle cx={FRUIT_FALL[0]} cy={FRUIT_FALL[1]} r={4} fill="#D8A040" stroke="#7A5010" strokeWidth={0.5} />
            <path d={`M${FRUIT_FALL[0]} ${FRUIT_FALL[1] - 4}q1 -3 4 -3`} fill="none" stroke="#4A6A2A" strokeWidth={0.8} />
          </g>
          {[0, 1, 2, 3].map((k) => <ellipse key={k} className="abaddon-fall" cx={FRUIT_FALL[0] + 14 + k * 4} cy={FRUIT_FALL[1]} rx={0.8} ry={1.4} fill="#B8E0F8" style={vars({ '--dy': `${num(300 - FRUIT_FALL[1])}px`, animationDelay: `${k * 0.4}s` })} />)}
        </g>
      )}
      {n === STAR && <RisingStar />}
      {n === PATH.gate && <GateKeys />}
      {n === HALO && <HaloDescent />}
      {n === EUNOE && [0, 1, 2, 3].map((k) => <ellipse key={`e${k}`} className="abaddon-fall" cx={MOUTH[0] + 4 + k * 5} cy={MOUTH[1] + 4} rx={0.9} ry={1.6} fill={GOLD} style={vars({ '--dy': `${num(300 - MOUTH[1])}px`, animationDelay: `${k * 0.3}s` })} />)}
      {n === GLORY && GLORY_SMOKE.map(([x, y], k) => <circle key={`g${k}`} className="abaddon-steam" cx={x} cy={y} r={9} fill="url(#abaddon-glow)" style={vars({ '--d': `${-k * 0.4}s` })} />)}
      {n === LETHE && <Dunk />}
      {wet && WET_DROPS.map(([x, y], k) => (
        <ellipse key={k} className="abaddon-fall" cx={x} cy={y} rx={0.9} ry={1.5} fill={n === LETHE ? '#B8E0F8' : '#8AAAD0'} style={vars({ '--dy': `${num(304 - y)}px`, animationDuration: `${num(1.2 + noise(k + 8820) * 1.2)}s`, animationDelay: `${num(noise(k + 8830) * 2)}s` })} />
      ))}
    </g>
  )
}

function Over({ n, event }: { n: number; event: DragonEvent | null }) {
  const censored = useContext(Censored)
  if (STILL || n >= STEPS || n < LURE_STEPS) return null
  const fallen = n < PATH.terraces
  const lit = TORSO_LIGHT.filter(({ from }) => from <= n)
  const [hx, hy] = n >= PATH.fire ? [372, 200] : lit.length ? startOf(lit[lit.length - 1].d) : [372, 214]
  const [flash, r] = purgeAt(n)
  return (
    <g>
      <Updraft n={n} />
      <Rush n={n} />
      {SWARM.slice(0, SWARM_BY(n)).map(({ d, dur, delay, tilt, cx, cy }, k) => (
        <g key={k} transform={`rotate(${num(tilt)} ${num(cx)} ${num(cy)})`}>
          <g>
            <animateMotion path={d} dur={`${num(dur)}s`} begin={`${num(-delay)}s`} rotate="auto" repeatCount="indefinite" />
            <Locust />
          </g>
        </g>
      ))}
      {!censored && n < WASHED_FACE && MOUTH_DROPS.map(([x, y], k) => (
        <ellipse key={k} className="abaddon-fall" cx={x} cy={y + 8} rx={1.1} ry={1.7} fill={GORE} style={vars({ '--dy': `${num(300 - y)}px`, animationDuration: `${num(2.2 + noise(k + 8800) * 1.6)}s`, animationDelay: `${num(noise(k + 8810) * 2)}s` })} />
      ))}
      {n >= PATH.terraces && n < PATH.fire && ASH_FALL.slice(0, 2 * (n - PATH.terraces + 1)).map(([x, y, dx, dur, delay], k) => (
        <path key={k} className="abaddon-ashfall" d={`M${num(x)} ${num(y)}l2 -1l1.4 1.6l-2 1Z`} fill={k % 3 ? ASH : '#6A6464'} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(305 - y)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      {SHED.slice(0, shedBy(n)).map(([x, y, dx, dur, delay, turn], k) => (
        <path key={`shed${k}`} className="abaddon-ashfall" d={`M${num(x)} ${num(y)}q2 -2 4 0q-2 2 -4 0Z`} fill="#141012" stroke="#4A3E40" strokeWidth={0.3} transform={`rotate(${num(turn)} ${num(x)} ${num(y)})`} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(305 - y)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      {n === PATH.fire && (
        <g key="cinders">
          {CINDERS.map(([x, y, dx, dy, turn, size], k) => (
            <path key={k} className="abaddon-cinder" d={`M${num(x - size)} ${num(y)}L${num(x)} ${num(y - size)}L${num(x + size)} ${num(y + size * 0.3)}L${num(x)} ${num(y + size)}Z`} fill={k % 4 ? '#1A1412' : '#FF7A2A'}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(noise(k + 8780) * 0.5)}s` })} />
          ))}
        </g>
      )}
      {n > PATH.fire && DRIFT.map(([x, y, dx, dur, delay, turn], k) => (
        <g key={k} className="abaddon-drift" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(300 - y)}px`, '--turn': `${num(turn)}deg`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })}>
          <Plume f={feather([x, y], 70, 9, 2, 0.6)} />
        </g>
      ))}
      {n > PATH.fire && MOTES.map(([x, y, dx, dy, dur, delay], k) => (
        <circle key={k} className="abaddon-rise" cx={num(x)} cy={num(y)} r={num(0.7 + noise(k + 8660) * 0.8)} fill={k % 2 ? GOLD_LIGHT : '#FFFFFF'} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(-dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      <Moments key={`moment-${n}`} n={n} />
      {/* Clarão do degrau: a purificação saindo de onde ele mudou. */}
      {n > LURE_STEPS && <circle key={`purge-${n}`} className="abaddon-purge" cx={flash[0]} cy={flash[1]} r={r} fill="url(#abaddon-glow)" />}
      {event?.kind === 'hit' && (
        <g key={`hit-${event.id}`}>
          {fallen && !censored && SPARKS.slice(0, 6).map(([a, d], k) => <circle key={`b${k}`} className="abaddon-spark" cx={hx} cy={hy} r={1.6} fill={BLOOD} style={vars({ '--dx': `${num(Math.cos(a) * d * 0.7)}px`, '--dy': `${num(Math.sin(a) * d * 0.4 + 10)}px` })} />)}
          {/* O que o golpe arranca dele: lascas de escama negra no abismo, nuvem de cinza nas cornijas e penas soltas no alto. */}
          {n < PATH.terraces && SPARKS.slice(6).map(([a, d], k) => <path key={`c${k}`} className="abaddon-chip" d={`M${num(hx - 2)} ${num(hy)}l2 -1.6l2 1.6l-2 1.6Z`} fill="#0A0606" stroke="#5A3A36" strokeWidth={0.3} style={vars({ '--dx': `${num(Math.cos(a) * d * 1.2)}px`, '--dy': `${num(Math.sin(a) * d + 24)}px`, '--turn': `${k * 90 + 120}deg` })} />)}
          {n >= PATH.terraces && n < PATH.fire && [0, 1, 2].map((k) => <circle key={`a${k}`} className="abaddon-puff" cx={hx + (k - 1) * 6} cy={hy} r={6} fill={ASH} opacity={0.6} style={vars({ animationDelay: `${k * 0.05}s` })} />)}
          {n > PATH.fire && SPARKS.slice(0, 4).map(([a, d], k) => (
            <g key={`f${k}`} className="abaddon-chip" style={vars({ '--dx': `${num(Math.cos(a) * d * 1.4)}px`, '--dy': `${num(Math.sin(a) * d + 30)}px`, '--turn': `${k * 70 + 40}deg` })}>
              <Plume f={feather([hx, hy], a * 57, 8, 1.8, 0.4)} />
            </g>
          ))}
          {n >= LETHE && n < PATH.ascent && SPARKS.slice(0, 5).map(([a, d], k) => <ellipse key={`w${k}`} className="abaddon-spark" cx={hx} cy={hy} rx={0.9} ry={1.5} fill="#B8E0F8" style={vars({ '--dx': `${num(Math.cos(a) * d * 0.8)}px`, '--dy': `${num(Math.sin(a) * d * 0.5 + 16)}px` })} />)}
          {n >= PATH.fire && <circle className="abaddon-ring" cx={hx} cy={hy} r={18} fill="none" stroke={GOLD_LIGHT} strokeWidth={1.6} />}
          {SPARKS.map(([a, d], k) => <circle key={k} className="abaddon-spark" cx={hx} cy={hy} r={1.3} fill={k % 2 ? '#FFFBEA' : fallen ? HELL : GOLD} style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d)}px` })} />)}
        </g>
      )}
      {event?.kind === 'attack' && <Strike key={`atk-${event.id}`} n={n} />}
    </g>
  )
}

/*
 * Ataque, conforme o trecho: no abismo o poço se abre sob ele, com a onda vermelha no chão e a fumaça subindo; na
 * burella o rugido solta pedras do teto da gruta; na praia a asa levanta uma onda de espuma; nas cornijas, o anel de
 * fumaça da ira; no fogo, as chamas saltam do corpo; emplumado, as sete trombetas (Ap 8:2): sete raios de luz abrindo
 * da auréola.
 */
const PIT: Pt = [420, 308]
const ROCKS = Array.from({ length: 9 }, (_, k) => [200 + noise(k + 8920) * 360, 3 + noise(k + 8930) * 4, (noise(k + 8940) - 0.5) * 300, k * 0.06])
const TONGUES = samples(9).map((u, k): [Pt, number] => [[350 + u * 180, 150 + Math.sin(u * Math.PI) * -10 + noise(k + 8950) * 20], 14 + noise(k + 8960) * 14])

function Strike({ n }: { n: number }) {
  if (n > PATH.fire) {
    const [x, y] = toBody(HALO_C)
    return (
      <g className="abaddon-trumpets">
        {[-150, -130, -110, -90, -70, -50, -30].map((deg, k) => <path key={k} d={`M${num(x)} ${num(y)}L${pt(add([x, y], polar(170, deg - 4)))}L${pt(add([x, y], polar(170, deg + 4)))}Z`} fill="url(#abaddon-glow)" opacity={0.7} />)}
        {/* Na ponta de cada raio, a trombeta de um dos sete anjos: o tubo e a campana abrindo para fora. */}
        {[-150, -130, -110, -90, -70, -50, -30].map((deg, k) => (
          <g key={`t${k}`} transform={`translate(${pt(add([x, y], polar(120, deg)))}) rotate(${deg})`}>
            <path d="M-10 -0.8H6L12 -4V4L6 0.8H-10Z" fill={GOLD} stroke="#8A6A10" strokeWidth={0.4} />
            <path d="M-10 -0.8V0.8" stroke={GOLD_LIGHT} strokeWidth={1.4} />
          </g>
        ))}
      </g>
    )
  }
  if (n === PATH.fire) {
    return (
      <g>
        {TONGUES.map(([[x, y], h], k) => (
          <path key={k} className="abaddon-flare-up" d={`M${num(x - 5)} ${num(y)}Q${num(x - 6)} ${num(y - h * 0.6)} ${num(x)} ${num(y - h)}Q${num(x + 6)} ${num(y - h * 0.6)} ${num(x + 5)} ${num(y)}Z`} fill={k % 2 ? '#FFB038' : '#FF7A1E'} style={vars({ animationDelay: `${k * 0.05}s` })} />
        ))}
      </g>
    )
  }
  if (n >= PATH.terraces) return <ellipse className="abaddon-smokering" cx={PIT[0]} cy={PIT[1] - 30} rx={90} ry={22} fill="none" stroke="#3A3436" strokeWidth={8} opacity={0.5} />
  if (n >= PATH.shore) {
    return (
      <g>
        <path className="abaddon-wave" d="M300 308Q340 280 380 300Q420 274 470 298Q510 280 560 306" fill="none" stroke="#F8FCFF" strokeWidth={3} strokeLinecap="round" />
        {samples(8).map((u, k) => <circle key={k} className="abaddon-spark" cx={num(300 + u * 260)} cy={300} r={1.6} fill="#E8F4FF" style={vars({ '--dx': `${num((u - 0.5) * 30)}px`, '--dy': `${num(-20 - noise(k + 8970) * 30)}px` })} />)}
      </g>
    )
  }
  if (n >= PATH.burella) {
    return (
      <g>
        {ROCKS.map(([x, r, turn, delay], k) => (
          <path key={k} className="abaddon-rock" d={blob([x, -10], r, r * 0.8, 8980 + k, 0.5)} fill="#2A2630" stroke="#0A080C" strokeWidth={0.5} style={vars({ '--turn': `${num(turn)}deg`, animationDelay: `${num(delay)}s` })} />
        ))}
        <ellipse className="abaddon-shock" cx={PIT[0]} cy={PIT[1]} rx={70} ry={6} fill="none" stroke="#6A8AB0" strokeWidth={1.6} />
      </g>
    )
  }
  return (
    <g>
      <ellipse className="abaddon-shock" cx={PIT[0]} cy={PIT[1]} rx={60} ry={8} fill="none" stroke={HELL} strokeWidth={2} />
      <path className="abaddon-open" d={cracks([[PIT, [340, 316], 8900], [PIT, [500, 318], 8910]])} fill="none" stroke={HELL} strokeWidth={1.4} strokeLinecap="round" />
      <Brood />
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} className="abaddon-plume" cx={PIT[0] - 40 + k * 20} cy={PIT[1]} r={8} fill="url(#abaddon-smoke)" style={vars({ '--d': `${k * 0.08}s` })} />)}
    </g>
  )
}

/*
 * Derrotado, no Empíreo: diante dele, no chão de luz, a chave do abismo e a grande corrente, agora de ouro (Ap 20:1),
 * e plumas caídas; num svg interno (o CSS da derrota desce todo g filho direto do desenho).
 */
const CHAIN = samples(22).map((u, k): [Pt, number] => {
  const a = u * 5.2
  return [[118 + u * 120 + Math.cos(a) * 14, 314 + Math.sin(a) * 4], k % 2 ? 0 : 90]
})

/*
 * A coroa de chifres, que ele perdeu na subida, jogada diante do trono como as coroas dos anciãos (Ap 4:10), já sem
 * cor de osso queimado; e o poço do abismo fechado com o selo (Ap 20:3), para onde a corrente desce.
 */
const CAST_CROWN = samples(8).slice(0, -1).map((u) => u * 180 - 180)

function CastCrown() {
  return (
    <g transform="translate(120 310)">
      <ellipse rx={16} ry={4} fill="none" stroke="#E8E0D0" strokeWidth={2.4} />
      {CAST_CROWN.map((deg, k) => {
        const [x, y] = [Math.cos((deg * Math.PI) / 180) * 16, Math.sin((deg * Math.PI) / 180) * 4]
        const h = 6 + (k % 3) * 2
        return <path key={k} d={`M${num(x - 1.6)} ${num(y)}Q${num(x - 1)} ${num(y - h * 0.6)} ${num(x + 1.4)} ${num(y - h)}Q${num(x + 0.6)} ${num(y - h * 0.4)} ${num(x + 1.6)} ${num(y)}Z`} fill="#F4ECDC" stroke="#A89A80" strokeWidth={0.4} />
      })}
      <path d="M-14 -1Q0 2 14 -1" fill="none" stroke={GOLD} strokeWidth={0.6} opacity={0.7} />
    </g>
  )
}

function Seal() {
  return (
    <g transform="translate(36 316)">
      <ellipse rx={26} ry={6} fill="#D8CCB0" stroke="#8A7A5A" strokeWidth={0.8} />
      <ellipse rx={20} ry={4.2} fill="none" stroke="#A89A7A" strokeWidth={0.5} />
      <circle cy={-0.6} r={4} fill="#B8282A" stroke="#7A1010" strokeWidth={0.5} />
      <path d="M-2 -0.6h4M0 -2.6v4" stroke={GOLD_LIGHT} strokeWidth={0.6} strokeLinecap="round" />
      <path d="M24 -2Q40 -8 60 -6" fill="none" stroke={GOLD} strokeWidth={1.2} strokeDasharray="3 1.6" />
    </g>
  )
}

// O "Santo, santo, santo" que os serafins clamam um ao outro (Is 6:3; Ap 4:8), subindo em letras de luz sobre ele.
const SANCTUS = ['Sanctus', 'Sanctus', 'Sanctus']

function Ground({ n }: { n: number }) {
  if (n < STEPS) return null
  return (
    <svg overflow="visible">
      <ellipse className="abaddon-pulse" cx={300} cy={314} rx={240} ry={12} fill="url(#abaddon-glow)" opacity={0.6} />
      {CHAIN.map(([[x, y], turn], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={turn ? 4.2 : 1.6} ry={turn ? 1.6 : 2.6} fill="none" stroke={k % 3 ? GOLD : '#B88A2A'} strokeWidth={1.2} />)}
      <g transform="translate(236 306) rotate(-4) scale(1.3)">
        <path d={KEY} fill="none" stroke="#6A4A10" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
        <path d={KEY} fill="none" stroke="url(#abaddon-gold)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2 4a4.2 4.2 0 0 1 7 -2M14 5H44" fill="none" stroke="#FFFBEA" strokeWidth={0.5} strokeLinecap="round" />
      </g>
      {[[190, 314, 160], [372, 316, 20], [452, 313, 200], [560, 315, 340]].map(([x, y, deg], k) => <Plume key={k} f={feather([x, y], deg, 12, 2.4, 0.5)} />)}
      <CastCrown />
      <Seal />
      {!STILL && SANCTUS.map((word, k) => (
        <text key={k} className="abaddon-sanctus" x={250 + k * 90} y={120 - k * 14} textAnchor="middle" fill={GOLD} fontSize={11} fontStyle="italic" fontFamily="serif" style={vars({ animationDelay: `${k * 1.2}s` })}>{word}</text>
      ))}
    </svg>
  )
}

/*
 * Pegadas que ele deixa, correndo para trás com o chão (Layer na velocidade dele) e só atrás das patas da frente: de
 * sangue no Cocito, molhadas da burella à praia, de cinza nas cornijas, queimadas no fogo e, no Paraíso Terrestre, as
 * flores que brotam onde ele pisou. Na porta e no alto, nenhuma.
 */
type Print = 'blood' | 'wet' | 'ash' | 'burnt' | 'bloom'
const printOf = (n: number): Print | null => {
  if (n < LURE_STEPS || n === PATH.gate || n >= PATH.ascent) return null
  if (n < PATH.burella) return 'blood'
  if (n < PATH.gate) return 'wet'
  if (n < PATH.fire) return 'ash'
  return n === PATH.fire ? 'burnt' : 'bloom'
}
const PRINTS = samples(8).slice(0, -1).map((u, k): Pt => [u * 680 + 14, 308 + (k % 2) * 6])
const BLOOMS = ['#F0A0C0', '#FFFFFF', '#F8D860', '#C0A0F0']

function Paw({ kind, k }: { kind: Print; k: number }) {
  if (kind === 'bloom') {
    return (
      <g>
        <path d="M0 0Q-1 -4 1 -7" fill="none" stroke="#4A8A3A" strokeWidth={0.8} />
        {[0, 72, 144, 216, 288].map((deg) => <ellipse key={deg} cx={1} cy={-9} rx={1.6} ry={0.9} fill={BLOOMS[k % 4]} transform={`rotate(${deg} 1 -7.6)`} />)}
        <circle cx={1} cy={-7.6} r={0.9} fill={GOLD} />
        <path d="M-6 1Q-3 -2 0 1M2 1Q5 -2 8 1" fill="#5A9A44" />
      </g>
    )
  }
  const [fill, opacity] = kind === 'blood' ? [BLOOD, 0.7] : kind === 'wet' ? ['#2A3A4A', 0.35] : kind === 'ash' ? [ASH, 0.55] : ['#140C08', 0.6]
  return (
    <g fill={fill} opacity={opacity}>
      <ellipse cx={1} cy={0} rx={4.2} ry={1.7} />
      {[[-5.4, -1.4], [-5.8, 0.4], [-5, 2]].map(([x, y], j) => <ellipse key={j} cx={x} cy={y} rx={1.5} ry={0.7} />)}
      {kind === 'burnt' && <circle className="abaddon-pulse" cx={0} cy={0} r={0.8} fill="#FF7A2A" />}
    </g>
  )
}

/*
 * No gelo do Cocito, debaixo dele, o reflexo não é o dragão: é o serafim que ele foi, de seis asas e auréola, de
 * cabeça para baixo e tremendo no gelo. Some quando ele sai do lago e volta na água do Lete e do Eunoé, dourado, quando
 * o reflexo e ele já são o mesmo.
 */
const SERAPH_WINGS: [number, number, number][] = [[-70, 34, 20], [-20, 46, 26], [30, 30, 18]]

function Reflection({ n }: { n: number }) {
  const river = n === LETHE || n === EUNOE
  if (!river && (n < LURE_STEPS || n >= PATH.burella)) return null
  const ink = river ? GOLD_LIGHT : '#E8F4FF'
  const fan = (deg: number, len: number, side: number) => samples(5).map((u, k) => {
    const d = deg + (u - 0.5) * 30
    const [x, y] = polar(len * (0.7 + 0.3 * Math.sin(u * Math.PI)), d)
    return <path key={k} d={`M0 0Q${num(x * 0.5 - y * 0.1)} ${num(y * 0.5 + x * 0.1)} ${num(x * side)} ${num(y)}`} fill="none" stroke={ink} strokeWidth={3 - u} strokeLinecap="round" />
  })
  return (
    <svg overflow="visible">
      <defs>
        <clipPath id="abaddon-mirror"><rect x={0} y={300} width={680} height={30} /></clipPath>
      </defs>
      <g clipPath="url(#abaddon-mirror)">
        <g className={STILL ? undefined : 'abaddon-mirror'}>
        <g opacity={river ? 0.4 : 0.22 + (n - LURE_STEPS) * 0.04} transform="translate(420 300) scale(1 -1)">
          <path d="M-14 -2Q-16 -30 0 -40Q16 -30 14 -2Z" fill={ink} />
          <circle cx={0} cy={-46} r={6} fill={ink} />
          <ellipse cx={0} cy={-56} rx={8} ry={2.2} fill="none" stroke={HALO_GOLD} strokeWidth={1.2} />
          {SERAPH_WINGS.map(([deg, len, w], k) => (
            <g key={k} transform={`translate(0 ${-30 + k * 10})`} strokeWidth={w / 10}>
              {fan(deg - 90, len, 1)}
              {fan(-deg - 90, len, -1)}
            </g>
          ))}
        </g>
        </g>
      </g>
    </svg>
  )
}

/*
 * As rodas de Ezequiel (Ez 1:15-21; 10:12), que andam junto dos querubins para onde o espírito vai: roda dentro de
 * roda, de aros altos cheios de olhos. Aparecem atrás dele na glória, girando devagar enquanto ele anda.
 */
const WHEELS: [Pt, number][] = [[[250, 236], 30], [[600, 220], 24]]

function Wheels({ n }: { n: number }) {
  if (n < GLORY || n >= STEPS) return null
  return (
    <svg overflow="visible">
      {WHEELS.map(([[x, y], r], k) => (
        <g key={k} className="abaddon-in" opacity={0.75}>
          <circle cx={x} cy={y} r={r * 1.5} fill="url(#abaddon-glow)" opacity={0.5} />
          <g className={STILL ? undefined : 'abaddon-wheel'} style={vars({ transformOrigin: `${x}px ${y}px`, animationDirection: k ? 'reverse' : 'normal' })}>
            <ellipse cx={x} cy={y} rx={r} ry={r} fill="none" stroke={GOLD} strokeWidth={2.2} />
            <ellipse cx={x} cy={y} rx={r * 0.34} ry={r} fill="none" stroke={GOLD} strokeWidth={1.6} />
            {samples(13).slice(0, -1).map((u, j) => <Ocellus key={j} at={[x + Math.cos(u * 2 * Math.PI) * r, y + Math.sin(u * 2 * Math.PI) * r]} r={2} />)}
            {samples(7).slice(0, -1).map((u, j) => <Ocellus key={`i${j}`} at={[x + Math.cos(u * 2 * Math.PI) * r * 0.34, y + Math.sin(u * 2 * Math.PI) * r]} r={1.4} />)}
          </g>
        </g>
      ))}
    </svg>
  )
}

function Trail({ n, speed }: { n: number; speed: number }) {
  const censored = useContext(Censored)
  const kind = printOf(n)
  if (kind === null || (kind === 'blood' && censored)) return null
  return (
    <svg overflow="hidden">
      <defs>
        <clipPath id="abaddon-trail"><rect x={290} y={294} width={400} height={36} /></clipPath>
      </defs>
      <g clipPath="url(#abaddon-trail)">
        <Layer speed={speed} factor={1}>
          {PRINTS.map(([x, y], k) => <g key={k} transform={`translate(${num(x)} ${y})`}><Paw kind={kind} k={k} /></g>)}
        </Layer>
      </g>
    </svg>
  )
}

/* --- Lanças da guerra no céu, ovos do enxame, cicatrizes, sobrancelha, pés e o ouro do fim --- */

/*
 * As lanças da guerra no céu (Ap 12:7-9): três hastes partidas da hoste de Miguel, cravadas no dorso desde a queda.
 * Cada uma sai num degrau (puxada para cima, sumindo) e deixa a ferida aberta, que vira crosta e cicatriz com o resto
 * da pele até o fogo levar a casca; no Eunoé o lugar dela volta como um veio de ouro.
 */
const SPEARS: { at: Pt; deg: number; len: number; out: number; seed: number }[] = [
  { at: [400, 198], deg: -40, len: 56, out: PATH.burella + 1, seed: 9600 },
  { at: [452, 190], deg: -58, len: 46, out: PATH.gate, seed: 9610 },
  { at: [540, 182], deg: -28, len: 40, out: ENVY, seed: 9620 },
]
// Haste partida ao longo de x a partir da ferida: a ponta quebrada em lascas, os veios da madeira e as fibras soltas.
const shaft = (len: number) => `M0 -1.8L${len} -1.5L${len + 3.4} -3.2L${len + 1.2} -0.4L${len + 4.6} 0.6L${len + 1.4} 1.2L${len + 2.6} 2.6L${len - 1} 1.8L0 2Z`
const splinters = (len: number) => `M${len} -1.2l5 -2.6M${len + 0.6} 0.4l5.4 0.2M${len} 1.4l3.8 2.4M${len + 1.6} -0.8l2.6 -3.4`
const grain = (len: number) => `M3 -0.6H${num(len * 0.7)}M8 0.6H${len - 2}M${num(len * 0.3)} 1.2H${num(len * 0.8)}M${num(len * 0.15)} -1.1H${num(len * 0.45)}`
// Nós da madeira ao longo da haste (fração do comprimento).
const KNOTS = [0.22, 0.68]

function Spear({ at, deg, len, out, n }: { at: Pt; deg: number; len: number; out: number; n: number }) {
  if (n > out) return null
  const frozen = n < LURE_STEPS
  const mark = len * 0.55
  return (
    <g className={n === out ? 'abaddon-pull' : undefined}>
      <g transform={`translate(${pt(at)}) rotate(${deg})`}>
        <path d={shaft(len)} fill="#000000" opacity={0.35} transform="translate(1.2 1.6)" />
        <path d={shaft(len)} fill="url(#abaddon-shaft)" stroke="#1A1008" strokeWidth={0.5} />
        <path d={grain(len)} fill="none" stroke="#3A2A18" strokeWidth={0.4} />
        {KNOTS.map((u) => <ellipse key={u} cx={num(len * u)} cy={0.2} rx={1.6} ry={0.9} fill="#3A2A18" stroke="#6A5236" strokeWidth={0.3} />)}
        <path d={`M2 -1.2H${len - 2}`} stroke="#C8A878" strokeWidth={0.5} opacity={0.6} />
        <path d={splinters(len)} stroke="#8A6A40" strokeWidth={0.6} strokeLinecap="round" />
        {/* A cruz da hoste, entalhada na haste, com o ouro gasto. */}
        <path d={`M${num(mark)} -1.6v3.4M${num(mark - 1.4)} -0.2h2.8`} stroke="#4A3414" strokeWidth={1} />
        <path d={`M${num(mark)} -1.6v3.4M${num(mark - 1.4)} -0.2h2.8`} stroke={GOLD} strokeWidth={0.5} />
        {frozen && <path d={`M4 -2H${len - 4}M6 2.2H${len - 8}`} stroke={FROST} strokeWidth={0.9} strokeDasharray="3 2" opacity={0.8} />}
        {frozen && <path d={`M${num(len * 0.4)} 2l-0.6 4M${num(len * 0.6)} 1.8l0.2 3`} stroke={FROST} strokeWidth={0.7} strokeLinecap="round" />}
      </g>
    </g>
  )
}

function Wound({ at: [x, y], seed, n, out }: { at: Pt; seed: number; n: number; out: number }) {
  const censored = useContext(Censored)
  if (n >= PATH.fire && n < EUNOE) return null
  if (n >= EUNOE) {
    const seam = `M${x - 7} ${y + 1}q4 -3 7 -1t7 0`
    return (
      <g fill="none" strokeLinecap="round">
        <path d={seam} stroke={GOLD} strokeWidth={1.6} />
        <path d={seam} stroke={GOLD_LIGHT} strokeWidth={0.5} />
        <path d={`M${x - 2} ${y - 1}l-2 -4M${x + 3} ${y}l3 -3`} stroke={GOLD} strokeWidth={0.7} />
      </g>
    )
  }
  // Fora a lança, a ferida sangra três degraus e fecha em cicatriz com a pele.
  if (n >= out + 3) {
    return (
      <g>
        <path d={blob([x, y], 6, 2.2, seed, 0.5)} fill="#4A3A38" />
        <path d={`M${x - 5} ${y - 0.6}q5 -1.6 10 0`} fill="none" stroke="#8A7A76" strokeWidth={0.6} opacity={0.7} />
        <path d={`M${x - 3} ${y - 2}v3.4M${x} ${y - 2.4}v4M${x + 3} ${y - 2}v3.4`} stroke="#2A1E1C" strokeWidth={0.4} opacity={0.6} />
      </g>
    )
  }
  const open = n >= out
  return (
    <g>
      <path d={blob([x, y], 9, 5.6, seed + 3, 0.5)} fill={n < LURE_STEPS ? '#5A6A80' : censored ? '#2A1E20' : BLOOD} opacity={0.7} />
      <path d={blob([x, y], 6.4, 3.6, seed, 0.6)} fill="#14060A" />
      {open && !censored && <path d={blob([x, y + 0.4], 4, 1.8, seed + 6, 0.5)} fill={GORE} opacity={0.8} />}
      {open && n < out + 2 && !censored && <Drip at={[x + 1, y + 3]} len={10} seed={seed + 8} live={n < STEPS} />}
    </g>
  )
}

function Spears({ n }: { n: number }) {
  return (
    <g>
      {SPEARS.map((s) => <Wound key={s.seed} at={s.at} seed={s.seed} n={n} out={s.out} />)}
      {SPEARS.map((s) => <Spear key={s.seed} {...s} n={n} />)}
    </g>
  )
}

/*
 * As ootecas do enxame (Ap 9:3): os gafanhotos dele saem do próprio couro, de vagens de ovos grudadas no flanco, com
 * as veias inchadas em volta e os furos de onde já saíram. Geladas na isca; a água da praia as lava.
 */
const PODS = Array.from({ length: 9 }, (_, k): [Pt, number, number] => [[486 + (k % 3) * 11 + noise(k + 9640) * 5, 212 + Math.floor(k / 3) * 9 + noise(k + 9645) * 4], -30 + noise(k + 9650) * 60, 3.4 + noise(k + 9655) * 1.4])
const POD_VEINS = Array.from({ length: 8 }, (_, k) => {
  const a = (k / 8) * 2 * Math.PI + noise(k + 9660)
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `M${num(498 + c * 16)} ${num(222 + s * 12)}q${num(c * 6 + s * 3)} ${num(s * 6 - c * 3)} ${num(c * 12)} ${num(s * 10)}`
}).join('')

function Pods({ n }: { n: number }) {
  if (n >= WASHED_FACE + 1) return null
  const frozen = n < LURE_STEPS
  return (
    <g className={n === WASHED_FACE ? 'abaddon-wash' : undefined}>
      <path d={blob([498, 222], 22, 15, 9670, 0.4)} fill={frozen ? '#3A4250' : '#2A0C0C'} opacity={0.55} />
      <path d={POD_VEINS} fill="none" stroke={frozen ? '#6A7A90' : '#5A0A0A'} strokeWidth={1} strokeLinecap="round" />
      <path d={POD_VEINS} fill="none" stroke={frozen ? FROST : HELL} strokeWidth={0.3} opacity={0.5} />
      {PODS.map(([[x, y], deg, len], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(deg)})`}>
          <ellipse rx={len} ry={len * 0.42} fill={frozen ? '#8A98AC' : '#7A5A2E'} stroke="#1A0C04" strokeWidth={0.4} />
          <path d={`M${num(-len * 0.7)} -0.4Q0 ${num(-len * 0.4)} ${num(len * 0.7)} -0.4`} fill="none" stroke={frozen ? '#FFFFFF' : '#C8A060'} strokeWidth={0.4} opacity={0.8} />
          {k % 3 === 1 && <ellipse cx={num(len * 0.5)} rx={0.9} ry={0.6} fill="#0A0404" />}
          {!frozen && k % 2 === 0 && <circle className="abaddon-pulse" cx={num(-len * 0.2)} cy={0.4} r={0.5} fill={HELL} style={vars({ animationDelay: `${-k * 0.3}s` })} />}
        </g>
      ))}
    </g>
  )
}

// Cicatriz do focinho, do golpe da espada de Miguel na queda: geada, brasa, carne, cicatriz e, no Eunoé, ouro.
const SNOUT_SCAR = 'M168 93Q177 98 186 102Q193 105 198 110'
const SNOUT_STITCH = samples(6).slice(1, -1).map((u) => {
  const [x, y] = [168 + u * 30, 93 + u * 16]
  return `M${num(x - 1.4)} ${num(y + 2)}l2.8 -4`
}).join('')

function SnoutScar({ n }: { n: number }) {
  const heat = heatOf(n)
  if (heat === 'none') return null
  const line = (stroke: string, w: number, o = 1) => <path d={SNOUT_SCAR} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" opacity={o} />
  return (
    <g>
      {heat === 'frost' && <>{line('#0A0A10', 2.2)}{line(FROST, 0.6, 0.8)}</>}
      {heat === 'hot' && <>{line('#14060A', 2.6)}<path className="abaddon-pulse" d={SNOUT_SCAR} fill="none" stroke={HELL} strokeWidth={1} strokeLinecap="round" /></>}
      {heat === 'cool' && <>{line('#2A0A0A', 2.4)}{line('#7A2A20', 0.8)}</>}
      {heat === 'scar' && <>{line('#3A3030', 2)}{line('#8A7E7A', 0.6, 0.7)}<path d={SNOUT_STITCH} stroke="#1A1414" strokeWidth={0.4} opacity={0.5} /></>}
      {heat === 'gold' && <>{line(GOLD, 1.4)}{line(GOLD_LIGHT, 0.4)}</>}
    </g>
  )
}

/*
 * A arcada da sobrancelha do caído, de osso negro, com os espinhos curtos virados para trás e o vinco fundo de cima;
 * o fogo a leva com a casca e no lugar ficam as plumas da sobrancelha do serafim (ver Crest).
 */
const BROW = 'M212 84Q222 74 236 73Q248 73 254 79Q244 77 234 78Q222 80 214 86Z'
const BROW_SPIKES = [[224, 76, -150], [234, 74, -165], [244, 74.6, 178], [251, 77, 160]].map(([x, y, deg]) => {
  const d = polar(5, deg)
  return `M${num(x - 1.4)} ${num(y)}L${num(x + d[0])} ${num(y + d[1] - 1.6)}L${num(x + 1.4)} ${num(y + 0.4)}Z`
}).join('')

function Brow({ n }: { n: number }) {
  if (n >= PATH.fire) return null
  return (
    <g>
      <path d={BROW} fill="#000000" opacity={0.35} transform="translate(0.6 1.4)" />
      <path d={BROW} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.4} />
      <path d={BROW_SPIKES} fill="url(#abaddon-horn)" stroke="#050304" strokeWidth={0.3} />
      <path d="M216 81Q226 75 238 75" fill="none" stroke="#7A6A70" strokeWidth={0.5} opacity={0.6} />
      <path d="M220 82Q230 78 242 78" fill="none" stroke="#000000" strokeWidth={0.8} opacity={0.5} />
      {n < LURE_STEPS && <path d="M214 84Q226 74 248 76" fill="none" stroke={FROST} strokeWidth={1} strokeDasharray="2 1.4" opacity={0.8} />}
      {n >= LURE_STEPS && n < WASHED_FACE && <path d="M226 80.6q1 3 0 5M238 78.6q1.2 3.4 0.4 6" fill="none" stroke={BLOOD} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />}
    </g>
  )
}

/*
 * Metatarso (k 2): no abismo, escudos córneos negros como os de ave de rapina, cada um com a borda clara; emplumado,
 * calças de penas brancas sobre o pé, e no Eunoé a ponta delas em ouro.
 */
const SCUTES: Record<'front' | 'hind', Pt[]> = {
  front: samples(5).map((u): Pt => [356 - u * 6, 282 + u * 12]),
  hind: samples(5).map((u): Pt => [506 - u * 2, 276 + u * 14]),
}
const SPATS: Record<'front' | 'hind', [Pt, number, number][]> = {
  front: [[[358, 280], 100, 14], [[354, 284], 112, 12], [[352, 288], 124, 10]],
  hind: [[[508, 274], 96, 15], [[505, 279], 108, 13], [[503, 284], 120, 11]],
}

function Spats({ kind, n }: { kind: 'front' | 'hind'; n: number }) {
  if (n < PATH.fire) {
    return (
      <g>
        {SCUTES[kind].map(([x, y], j) => (
          <g key={j}>
            <path d={`M${num(x - 3.4)} ${num(y + 1.6)}Q${num(x)} ${num(y - 2.4)} ${num(x + 3.4)} ${num(y + 1.6)}Q${num(x)} ${num(y + 0.4)} ${num(x - 3.4)} ${num(y + 1.6)}Z`} fill="#0E0A0C" />
            <path d={`M${num(x - 2.8)} ${num(y + 0.8)}Q${num(x)} ${num(y - 1.8)} ${num(x + 2.8)} ${num(y + 0.8)}`} fill="none" stroke="#6A5A60" strokeWidth={0.35} />
          </g>
        ))}
        {n < LURE_STEPS && <path d={SCUTES[kind].map(([x, y]) => `M${num(x - 2)} ${num(y)}h4`).join('')} stroke={FROST} strokeWidth={0.6} opacity={0.8} />}
      </g>
    )
  }
  return (
    <g>
      {SPATS[kind].map(([p, deg, len], j) => (
        <Plume key={j} f={feather(p, deg, len, 3, 0.4)} fill={j % 2 ? '#FFFFFF' : SKIN(n)} shaft={n >= EUNOE ? GOLD : '#C8C0B8'} />
      ))}
    </g>
  )
}

/*
 * No Eunoé a chave do abismo, que o fogo levou com a casca, volta no mesmo lugar como o lírio de Gabriel (Lc 1:26-38),
 * de ouro: três pétalas, os estames e a haste com duas folhas; brilha mais na glória.
 */
const LILY = 'M0 0Q-6 -6 -4 -14Q-1 -10 0 -6Q1 -10 4 -14Q6 -6 0 0ZM0 -2Q-2 -10 0 -18Q2 -10 0 -2Z'

function Lily({ n }: { n: number }) {
  if (n < EUNOE) return null
  return (
    <g transform="translate(404 214) rotate(8)" className={n === EUNOE ? 'abaddon-open' : undefined}>
      {n >= GLORY && <circle cy={-8} r={14} fill="url(#abaddon-glow)" opacity={0.6} />}
      <path d="M0 0V14M0 8Q-6 6 -8 10Q-4 12 0 10M0 11Q5 9 8 12Q4 14 0 13" fill="none" stroke={GOLD} strokeWidth={0.8} strokeLinecap="round" />
      <path d={LILY} fill="url(#abaddon-gold)" stroke="#8A5A14" strokeWidth={0.4} />
      <path d="M0 -3l-1.6 -5M0 -3l1.6 -5M0 -3V-9" stroke="#8A5A14" strokeWidth={0.35} />
      {[[-1.6, -8], [1.6, -8], [0, -9.4]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.5} fill={GOLD_LIGHT} />)}
    </g>
  )
}

/*
 * As escamas brancas pegando a luz depois do Eunoé: lampejos de quatro pontas acendendo e apagando no corpo e no
 * pescoço, mais na glória.
 */
const TORSO_GLINTS = Array.from({ length: 12 }, (_, k): Pt => [340 + noise(k + 9700) * 200, 160 + noise(k + 9705) * 80])
const NECK_GLINTS = Array.from({ length: 6 }, (_, k): Pt => [278 + noise(k + 9710) * 70, 118 + noise(k + 9715) * 70])
const glint = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}Q${num(x)} ${num(y)} ${num(x)} ${num(y - r)}Q${num(x)} ${num(y)} ${num(x + r)} ${num(y)}Q${num(x)} ${num(y)} ${num(x)} ${num(y + r)}Q${num(x)} ${num(y)} ${num(x - r)} ${num(y)}Z`

function Glints({ list, n }: { list: Pt[]; n: number }) {
  if (n < EUNOE || STILL) return null
  const shown = n >= GLORY ? list : list.filter((_, k) => k % 2 === 0)
  return (
    <g>
      {shown.map((p, k) => <path key={k} className="abaddon-twinkle" d={glint(p, 2.4 + (k % 3) * 0.6)} fill="#FFFFFF" style={vars({ animationDelay: `${num(-noise(k + 9720) * 1.8)}s` })} />)}
    </g>
  )
}

/*
 * A fumaça do poço do abismo (Ap 9:2) saindo pelos respiros da nuca: rolos escuros subindo, com a brasa no fundo de
 * cada respiro, que esfria na subida; a praia fecha os respiros.
 */
const VENTS = samples(5).slice(1, -1).map((t) => rim(curveOf(NECK, 0), 0.3 + t * 0.5, -1)[0])

function Vents({ n }: { n: number }) {
  if (n < LURE_STEPS || n >= SEALED) return null
  const hot = heatOf(n) === 'hot'
  return (
    <g>
      {VENTS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={num(x)} cy={num(y)} rx={3.4} ry={1.6} fill="#0A0406" />
          <ellipse className={hot ? 'abaddon-pulse' : undefined} cx={num(x)} cy={num(y + 0.2)} rx={2} ry={0.8} fill={hot ? HELL : '#5A2A20'} />
          <path d={`M${num(x - 3.6)} ${num(y + 0.4)}Q${num(x)} ${num(y - 1.8)} ${num(x + 3.6)} ${num(y + 0.4)}`} fill="none" stroke="#4A3A3E" strokeWidth={0.5} />
          {!STILL && [0, 1, 2].map((j) => (
            <circle key={j} className="abaddon-fume" cx={num(x)} cy={num(y - 2)} r={4 + j} fill="url(#abaddon-smoke)" style={vars({ animationDelay: `${num(-(k * 0.7 + j * 1.1))}s` })} />
          ))}
        </g>
      ))}
    </g>
  )
}

/*
 * A fornalha da garganta: no abismo o fogo de dentro aparece pela pele fina do papo, com as veias em volta, e pulsa
 * com a respiração; esfria em brasa e apaga na praia. No Eunoé a garganta acende de novo, em ouro, para o Sanctus.
 */
const CROP = 'M262 128Q276 140 288 158Q296 172 300 186Q290 178 280 164Q268 148 262 128Z'
const CROP_VEINS = 'M266 134q6 4 8 12M272 142q5 2 6 10M280 154q4 3 4 10M286 164q3 4 2 10M270 138q-2 6 2 12M276 150q-3 4 0 9'

function Furnace({ n }: { n: number }) {
  const heat = heatOf(n)
  const gold = n >= EUNOE
  if (!gold && heat !== 'hot' && heat !== 'cool') return null
  const [glow, vein] = gold ? [GOLD_LIGHT, GOLD] : heat === 'hot' ? [HELL, '#5A0A0A'] : ['#8A2A18', '#3A1010']
  return (
    <g>
      <path className="abaddon-pulse" d={CROP} fill={glow} opacity={gold ? 0.35 : heat === 'hot' ? 0.45 : 0.25} />
      <path d={CROP} fill="none" stroke={glow} strokeWidth={3} opacity={0.15} />
      <path d={CROP_VEINS} fill="none" stroke={vein} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
      {heat === 'hot' && <path d={CROP_VEINS} fill="none" stroke="#FFB080" strokeWidth={0.3} strokeLinecap="round" opacity={0.6} />}
    </g>
  )
}

/*
 * Trapos dos mantos dos traidores do Cocito presos nos espinhos da cauda, arrastados desde o gelo: rasgados, com a
 * geada na isca, e caindo junto com os espinhos que ele perde na burella.
 */
const RAGS: Record<number, [number, number]> = { 1: [0.46, 14], 2: [0.52, 11], 3: [0.44, 9] }
const rag = (x: number, y: number, len: number) => `M${num(x - 2)} ${num(y)}L${num(x + 2.4)} ${num(y)}L${num(x + 3)} ${num(y + len * 0.6)}L${num(x + 1.6)} ${num(y + len * 0.5)}L${num(x + 1.2)} ${num(y + len)}L${num(x - 0.4)} ${num(y + len * 0.7)}L${num(x - 1.4)} ${num(y + len * 0.85)}L${num(x - 2.2)} ${num(y + len * 0.4)}Z`

function Rag({ k, n }: { k: number; n: number }) {
  const at = RAGS[k]
  const out = TAIL_SPIKES.find(([j]) => j === k)?.[3] ?? 0
  if (!at || n > out) return null
  const [x, y] = [TAIL_LEN[k] * at[0], -TAIL_HALF[k] * 0.85]
  return (
    <g className={n === out ? 'abaddon-erase' : undefined}>
      <path d={rag(x, y, at[1])} fill="#3A3438" stroke="#14100E" strokeWidth={0.4} />
      <path d={`M${num(x - 0.6)} ${num(y + 1)}l0.2 ${num(at[1] * 0.5)}M${num(x + 1.2)} ${num(y + 1)}l0.4 ${num(at[1] * 0.4)}`} stroke="#5A5258" strokeWidth={0.35} />
      {n < LURE_STEPS && <path d={`M${num(x - 2)} ${num(y + 0.6)}h4.4`} stroke={FROST} strokeWidth={0.8} />}
    </g>
  )
}

/*
 * Os capilares da membrana entre as nervuras, finos e ramificados (na caixa da asa, de 0 a 100): em sangue aceso no
 * abismo, escuros ao esfriar e, nas cornijas, enchendo de luz junto com as nervuras até o fogo.
 */
const CAPILLARIES = Array.from({ length: 34 }, (_, k) => {
  const [x, y] = [8 + noise(k + 8400) * 84, 8 + noise(k + 8405) * 84]
  const a = noise(k + 8410) * 2 * Math.PI
  const [dx, dy] = [Math.cos(a) * 7, Math.sin(a) * 7]
  return `M${num(x)} ${num(y)}q${num(dx * 0.5 - dy * 0.3)} ${num(dy * 0.5 + dx * 0.3)} ${num(dx)} ${num(dy)}l${num(dx * 0.4 + dy * 0.3)} ${num(dy * 0.4 - dx * 0.3)}m${num(-dx * 0.4 - dy * 0.3)} ${num(-dy * 0.4 + dx * 0.3)}l${num(dx * 0.4 - dy * 0.3)} ${num(dy * 0.4 + dx * 0.3)}`
}).join('')

function Capillaries({ id, n }: { id: string; n: number }) {
  if (n < LURE_STEPS || n >= PATH.fire) return null
  const lit = n >= PATH.terraces
  return (
    <>
      <defs>
        <pattern id={`${id}-capillaries`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          <path transform="scale(.01)" d={CAPILLARIES} fill="none" stroke={n < SEALED ? HELL : lit ? GOLD_LIGHT : '#4A1410'} strokeWidth={0.18} strokeLinecap="round" />
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${id}-capillaries)`} fillRule="evenodd" opacity={lit ? (n - PATH.terraces + 1) / 7 : 0.7} />
    </>
  )
}

// Gotas do Lete e do Eunoé presas nas penas da asa depois do banho (na caixa da asa), com o brilho de ouro na borda.
const WING_DROPS = Array.from({ length: 16 }, (_, k): Pt => [10 + noise(k + 8440) * 80, 30 + noise(k + 8445) * 60])

function WingDrops({ id, n }: { id: string; n: number }) {
  if (n < LETHE || n >= GLORY) return null
  return (
    <>
      <defs>
        <pattern id={`${id}-drops`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          {WING_DROPS.map(([x, y], k) => (
            <g key={k} transform="scale(.01)">
              <ellipse cx={x} cy={y} rx={0.7} ry={0.9} fill="#E8F4FF" stroke={GOLD} strokeWidth={0.12} />
              <circle cx={x - 0.2} cy={y - 0.3} r={0.2} fill="#FFFFFF" />
            </g>
          ))}
        </pattern>
      </defs>
      <use href={`#${id}-plumes`} fill={`url(#${id}-drops)`} />
    </>
  )
}

/*
 * A narina: aberta e de borda córnea no abismo, com a brasa no fundo e a fuligem em volta, gelada na isca; esfria com
 * a casca, e no serafim fica uma fenda clara de onde sai o hálito de luz (ver Breath).
 */
const NOSTRIL = 'M147 98Q151 94.6 156 96.4Q154 100 149 100.4Z'

function Nostril({ n }: { n: number }) {
  const heat = heatOf(n)
  if (n >= PATH.fire) {
    return <path d="M148 98.6Q152 96.4 155.4 97.4" fill="none" stroke={n >= EUNOE ? GOLD : '#8A8486'} strokeWidth={0.8} strokeLinecap="round" />
  }
  return (
    <g>
      {heat !== 'frost' && <path d={blob([152, 98], 6, 3.4, 9740, 0.5)} fill="#0A0606" opacity={0.35} />}
      <path d={NOSTRIL} fill="#060304" stroke="#3A2E32" strokeWidth={0.6} />
      {heat === 'hot' && <path className="abaddon-pulse" d={blob([151.6, 98.2], 2, 1, 9745, 0.4)} fill={HELL} />}
      {heat === 'cool' && <path d={blob([151.6, 98.2], 1.6, 0.8, 9745, 0.4)} fill="#6A1A10" />}
      {heat === 'frost' && <path d="M147.4 98.4Q151 95.6 155.6 96.8M149 100.6l-0.4 2.4M153 99.6l0.2 2" fill="none" stroke={FROST} strokeWidth={0.6} strokeLinecap="round" />}
      <path d="M147.6 97.4Q151.4 94.8 155.8 96" fill="none" stroke="#7A6A70" strokeWidth={0.4} opacity={0.7} />
    </g>
  )
}

// Aparência no degrau n: as cores da subida e cada camada do que o degrau traz; emplumado a partir do fogo.
const lookOf = (n: number): DragonLook => ({
  ...DRAGON,
  name: 'Abadom',
  step: { lift: 10, push: 0.4, reach: 1.4 },
  skin: five(SKIN(n)),
  far: five(FAR(n)),
  belly: five(BELLY(n)),
  membrane: five(MEMBRANE(n)),
  farMembrane: five(FAR_MEMBRANE(n)),
  eye: eyeOf(n),
  fire: fireOf(n),
  ember: n < WRATH ? ['#FF8A5A', HELL, '#5A0000'] : ['#FFFFFF', GOLD_LIGHT, GOLD],
  light: LIGHT(n),
  // A asa não rasga como a do dragão ferido: os furos dela são da queda (Holes) e fecham.
  tornFrom: 5,
  tongue: false,
  defs: <Defs n={n} />,
  scene: (_, speed) => <><Purgatorio speed={speed} n={n} /><Wheels n={n} /><Reflection n={n} /><Trail n={n} speed={speed} /></>,
  head: (s, jaw) => <Head n={n} s={s} jaw={jaw} />,
  jaw: () => <Jaw n={n} />,
  torso: () => <Torso n={n} />,
  neck: () => <Neck n={n} />,
  limb: (kind) => <Limb kind={kind} n={n} />,
  shin: (kind, k) => <Shin kind={kind} k={k} n={n} />,
  tail: (k) => <Vertebra k={k} n={n} />,
  wing: (id, far) => <Wing id={id} far={far} n={n} />,
  over: (_, event) => <Over n={n} event={event} />,
  ground: () => <Ground n={n} />,
  ...(n >= PATH.fire && { plumage: () => <TailFan n={n} />, wingBand: (s: number) => Math.min(s, 2) }),
})

/**
 * Abadom (dragão caído): o dragão europeu como o anjo do abismo que volta a ser serafim (ver o topo), subindo do Cocito
 * ao Empíreo (Purgatorio). Na isca está preso no gelo (Cocytus), parado no primeiro quadro; ao sair dela (wake) o gelo
 * estoura e ele anda dali, e curado de volta (sleep) o gelo se refaz sobre ele. Cada degrau traz o seu: chifre da coroa
 * quebrado, corrente arrebentada, rachadura de luz, sangue lavado, P apagado, pecado deixado na cornija, penas, auréola e
 * asas; o clarão de cada um sai de onde ele mudou. Cada golpe do aluno solta faíscas da rachadura mais nova (de sangue
 * no abismo, de luz emplumado), e cada ataque dele abre o poço sob ele, solta a fumaça da ira ou toca as sete trombetas.
 */
export function Abaddon({ censored = false, ...props }: { hp: number; max: number; event: DragonEvent | null; censored?: boolean }) {
  const n = stepOf(props.hp, props.max)
  const lure = n < LURE_STEPS
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<IceEntry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const frozen = lure && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau solto até o gelo cobri-lo.
  const look = useMemo(() => lookOf(frozen ? n : Math.max(n, LURE_STEPS)), [frozen, n])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (frozen) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [frozen])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <Censored.Provider value={censored}>
      <div ref={box} className={`abaddon-lair ${entry}${frozen ? ' frozen' : ''} ${n < PATH.fire ? 'fallen' : 'risen'}${n === GREED || n === GLORY ? ' quake' : ''}${n === PATH.ascent ? ' ascent' : ''}`}>
        <Dragon {...props} look={look} />
        {(lure || entry === 'wake') && <Cocytus hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
      </div>
    </Censored.Provider>
  )
}
