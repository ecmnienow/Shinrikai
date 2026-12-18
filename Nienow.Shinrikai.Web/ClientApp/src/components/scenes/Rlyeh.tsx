import type { CSSProperties } from 'react'
import { add, blob, noise, num, pt, samples, STILL, useDef, type Pt } from '../battle/art'
import { Layer } from './Graveyard'

/**
 * R'lyeh, a cidade-cadáver que sobe do Pacífico Sul quando as estrelas se alinham (lore em lore.ts), por onde anda o
 * dragão cósmico. Do fundo para a frente:
 *  - o céu da noite, com o campo de estrelas, a faixa da Via Láctea, a lua deformada pelo miasma e, no alto, o
 *    alinhamento: sete estrelas em arco, ligadas por um fio pálido, que derramam a luz sobre a cidadela (ALIGN);
 *  - o mar até o horizonte, com o iate Alert, que se aproxima a cada golpe (Yacht);
 *  - a silhueta da cidade ao longe: torres ciclópicas de ângulos errados, inclinadas para lados que não combinam, e a
 *    cidadela coroada pelo monólito no alto (Skyline);
 *  - a fachada da tumba com a porta colossal, que se abre em diagonal, sem se saber se cai como alçapão ou como porta de
 *    porão, com o baixo-relevo do polvo-dragão (Tomb); ao lado, o ângulo agudo que se porta como obtuso (Angle) e a
 *    escada que sobe e desce ao mesmo tempo (Stair);
 *  - blocos de pedra verde e lodosa, entalhados com hieróglifos, colunas tortas e algas pendentes (Blocks);
 *  - a praia de lama e limo, com as poças que refletem as estrelas, conchas, estrelas-do-mar, peixes mortos, o bote do
 *    Alert encalhado e os respiros de gás verde (Shore); e, na frente, a névoa e os ciscos de luz que sobem.
 * A luz é a do icor do dragão (ICHORS), que muda com ele: verde até o degrau 11, violeta (as estrelas sangram por
 * dentro dele) do 12 ao 18 e branca, a luz do vazio, do 19 em diante. A cidade afunda junto com ele, várias coisas por
 * degrau (n), sem repetir:
 *   6, 9, 12, 15, 18, 21: uma estrela do alinhamento sai do lugar, e a luz sobre a cidadela enfraquece; na derrota sai a última;
 *   7, 13, 19: uma torre ao longe tomba, perde a ponta ou afunda;  10: o monólito da cidadela racha;  16: a coroa cai;
 *   22: a cidadela afunda;  5: a porta da tumba racha;  11: a laje dela parte;  20: ela despenca;
 *   8: o ângulo impossível se torce;  17: ele parte;  4 e 14: um bloco entalhado tomba;  9 e 23: uma coluna cai;
 *   3, 8, 13, 18, 23: um respiro de gás estoura na lama;  12: as auroras do miasma acendem;
 *   6, 12, 18: um tentáculo colossal sobe do mar ao longe (Lurkers), e no 6 as aves que rondam a cidade fogem;
 *   e a cada degrau, do 3 em diante, o iate chega mais perto, o mar sobe, um caco de pedra cai e, do 19 em diante, uma
 *   estrela comum apaga (o vazio come o céu).
 * Derrotado (faixa 4), as estrelas já não estão certas: a cidade afunda, o mar a cobre, o miasma se abre e o iate foge.
 * Na isca (lure), o pântano do dragão cobre tudo; ao acordar (wake), a porta da tumba se escancara em luz.
 * As camadas correm em parallax (Layer).
 */
const W = 680
const HORIZON = 176
const STEPS = 24
const INK = '#05080A'
const STONE = '#2E3B33'
const STONE_LIT = '#6E8A74'
const STONE_DARK = '#141C17'
const SLIME = '#3E5A2A'
const MUD = '#1A2016'

/*
 * O icor do dragão, que ele e a cidade dividem (CosmicDragon importa daqui): verde até o degrau 11, violeta do 12 ao 18
 * (as estrelas sangram por dentro dele) e a luz branca e fria do vazio do 19 em diante.
 */
export type Ichor = { life: string; core: string; deep: string }
export const ICHORS: Ichor[] = [
  { life: '#9CF05A', core: '#EAFFC8', deep: '#16300A' },
  { life: '#B48CFF', core: '#F2E8FF', deep: '#201040' },
  { life: '#D6E2FF', core: '#FFFFFF', deep: '#05070F' },
]
export const STARS_FROM = 12
export const VOID_FROM = 19
export const ichorOf = (n: number) => ICHORS[n >= VOID_FROM ? 2 : n >= STARS_FROM ? 1 : 0]

// Luz da cidade por faixa (0 a 4); quanto o mar já subiu por faixa, em px.
const LIGHT = [1, 0.85, 0.7, 0.55, 0.25]
const TIDE = [0, 3, 7, 12, 30]
const gone = (from: number, n: number) => from > 0 && from <= n
// O que acaba de cair neste degrau entra com o tranco (rlyeh-fall-in).
const fresh = (from: number, n: number) => (from === n ? 'rlyeh-fall-in' : undefined)

const vars = (v: Record<string, string | number>) => v as CSSProperties
const origin = ([x, y]: Pt) => `${num(x)}px ${num(y)}px`
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]
const poly = (pts: Pt[]) => `M${pts.map(pt).join('L')}Z`
// Rachadura de a até b em k trechos que ziguezagueiam amp px, com galhos curtos nos cotovelos.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number) => {
  const pts = samples(k).map((u, j) => add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))
  const twigs = pts.slice(1, -1).filter((_, j) => j % 2 === 0).map((p, j) => `M${pt(p)}l${num((noise(seed + j * 7 + 40) - 0.5) * amp * 2)} ${num(amp * (0.4 + noise(seed + j * 7 + 41)))}`)
  return `M${pts.map(pt).join('L')}${twigs.join('')}`
}
// Borda serrilhada de x0 a x1 em torno da altura y: o topo partido de uma torre, a borda da lama.
const jagged = (x0: number, x1: number, y: number, amp: number, seed: number, k = 8) => samples(k).map((u, j) => pt([x0 + (x1 - x0) * u, y + (j === 0 || j === k ? 0 : (noise(seed + j) - 0.3) * amp)])).join('L')

/*
 * Hieróglifos de R'lyeh, nenhum de alfabeto conhecido: cada glifo é um punhado de traços (ganchos, olhos, espirais e
 * tentáculos) sorteado pelo ruído, numa célula de lado size, a partir do canto (x, y).
 */
const glyph = ([x, y]: Pt, size: number, seed: number) => {
  const r = (k: number) => noise(seed + k)
  const s = size
  const strokes = [
    `M${num(x + s * 0.2)} ${num(y + s * 0.1)}q${num(s * 0.5 * r(1))} ${num(s * 0.3)} 0 ${num(s * 0.8)}`,
    `M${num(x + s * 0.1)} ${num(y + s * 0.5)}h${num(s * (0.4 + r(2) * 0.5))}`,
    `M${num(x + s * 0.7)} ${num(y + s * 0.2)}a${num(s * 0.18)} ${num(s * 0.18)} 0 1 1 -0.1 0.1`,
    `M${num(x + s * 0.5)} ${num(y + s * 0.6)}q${num(s * 0.3)} ${num(s * 0.1)} ${num(s * 0.2)} ${num(s * 0.35)}q${num(-s * 0.1)} ${num(s * 0.1)} ${num(-s * 0.2)} 0`,
    `M${num(x + s * 0.15)} ${num(y + s * 0.85)}l${num(s * 0.25)} ${num(-s * 0.25)}l${num(s * 0.25)} ${num(s * 0.25)}`,
    `M${num(x + s * 0.8)} ${num(y + s * 0.55)}v${num(s * 0.4)}`,
  ]
  return strokes.filter((_, k) => r(k + 10) > 0.42).join('')
}
// Friso de glifos: count células de lado size em fila, a partir de (x, y), na direção (dx, dy) por célula.
const frieze = (start: Pt, count: number, size: number, step: Pt, seed: number) => Array.from({ length: count }, (_, k) => glyph(add(start, [step[0] * k, step[1] * k]), size, seed + k * 17)).join('')

// --- Céu ---

/*
 * Estrelas comuns: posição, raio e brilho. Do degrau VOID_FROM em diante, o vazio as come uma a uma, na ordem da lista
 * (FADE_EVERY por degrau); umas cintilam.
 */
const STARS = Array.from({ length: 120 }, (_, k): [number, number, number, number] => [noise(k + 300) * W, noise(k + 310) * (HORIZON - 14), 0.35 + noise(k + 320) * 0.9, 0.35 + noise(k + 330) * 0.65])
const FADE_EVERY = 14
/*
 * O alinhamento: sete estrelas em arco sobre a cidadela, ligadas por um fio pálido. Cada uma sai do lugar no degrau
 * from, derivando drift px; a luz que elas derramam sobre a cidadela enfraquece a cada uma que sai.
 */
const ALIGN: { at: Pt; r: number; from: number; drift: Pt }[] = [
  { at: [312, 34], r: 2.2, from: 9, drift: [-40, 22] },
  { at: [356, 26], r: 2.6, from: 15, drift: [-18, 40] },
  { at: [402, 21], r: 3, from: 21, drift: [30, 34] },
  { at: [448, 19], r: 3.6, from: STEPS, drift: [6, 46] },
  { at: [494, 21], r: 3, from: 6, drift: [44, 18] },
  { at: [540, 26], r: 2.6, from: 18, drift: [20, -14] },
  { at: [584, 34], r: 2.2, from: 12, drift: [48, 10] },
]
const ALIGN_LINE = `M${ALIGN.map(({ at }) => pt(at)).join('L')}`
// A Via Láctea: a faixa de nuvem de estrelas cruzando o céu na diagonal, com os rasgos escuros da poeira.
const MILKY = 'M-20 120Q160 60 340 70Q520 80 700 10L700 50Q520 118 340 106Q160 96 -20 150Z'
const MILKY_DUST = 'M60 110Q160 82 260 86Q300 92 330 84M380 90Q460 88 540 66Q600 50 660 40M180 96Q220 92 240 98'
const MILKY_MOTES = Array.from({ length: 90 }, (_, k): [number, number, number] => {
  const x = noise(k + 400) * 720 - 20
  const band = 120 - (x + 20) * 0.155 + (noise(k + 410) - 0.5) * 36 - Math.sin((x / 720) * Math.PI) * 30
  return [x, band, 0.25 + noise(k + 420) * 0.45]
})
// Faixas de miasma: centro, raios e atraso do vaivém.
const MIASMA: [Pt, number, number, number][] = [[[120, 120], 200, 16, 0], [[420, 140], 260, 14, 3], [[600, 98], 180, 12, 6], [[260, 80], 220, 10, 1.5]]
/*
 * Auroras do miasma, do degrau STARS_FROM em diante: cortinas de luz que pendem do alto e ondulam, na cor do icor;
 * cada uma acende num degrau.
 */
const AURORA: [number, number, number, number][] = [[140, 90, 12, 0], [300, 110, 13, 1.2], [520, 80, 15, 2.1], [640, 100, 17, 0.6]]
const curtain = (x: number, h: number, seed: number) => {
  const tops = samples(8).map((u): Pt => [x - 60 + u * 120, 10 + Math.sin(u * Math.PI * 2 + seed) * 6])
  const bottoms = [...tops].reverse().map(([px, py], k): Pt => [px + (noise(seed + k) - 0.5) * 10, py + h * (0.6 + noise(seed + k + 10) * 0.4)])
  return `M${tops.map(pt).join('L')}L${bottoms.map(pt).join('L')}Z`
}

function Sky({ n, light, ichor, lost }: { n: number; light: number; ichor: Ichor; lost: boolean }) {
  const def = useDef()
  const eaten = n >= VOID_FROM && n < STEPS ? (n - VOID_FROM + 1) * FADE_EVERY : 0
  const aligned = ALIGN.filter(({ from }) => !gone(from, n)).length
  return (
    <g>
      <rect width={W} height={HORIZON + 4} fill={def.url('rlyeh-sky')} />
      <rect width={W} height={HORIZON + 4} fill={def.url('rlyeh-sky-glow')} opacity={0.25 + light * 0.4} />
      <path d={MILKY} fill={def.url('rlyeh-milky')} opacity={0.55} />
      <path d={MILKY_DUST} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" opacity={0.45} />
      {MILKY_MOTES.map(([x, y, r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill="#DCE6F0" opacity={0.5} />)}
      {/* As estrelas comuns: as que o vazio já comeu ficam só como um ponto escuro. */}
      {STARS.map(([x, y, r, b], k) => (k < eaten ? (
        <circle key={k} className={k >= eaten - FADE_EVERY ? 'rlyeh-gutter' : undefined} cx={num(x)} cy={num(y)} r={num(r * 1.4)} fill={INK} />
      ) : (
        <circle key={k} className={k % 7 === 0 && !STILL ? 'rlyeh-twinkle' : undefined} cx={num(x)} cy={num(y)} r={num(r)} fill="#F2F6FF" opacity={b} style={vars({ '--d': `${num(-noise(k + 340) * 4)}s` })} />
      )))}
      {/* A lua, deformada pelo miasma: achatada, torta, com o halo esverdeado e as manchas. */}
      <g transform="translate(118 58) rotate(-18) scale(1 0.78)">
        <circle r={34} fill={def.url('rlyeh-moon-halo')} opacity={lost ? 0.4 : 0.8} />
        <circle r={15} fill="#D8DCC4" />
        <path d="M-6 -15A15 15 0 0 1 6 14.6A11 15 0 0 0 -6 -15Z" fill={INK} opacity={0.55} />
        <path d={blob([-4, 3], 3.4, 2.6, 510, 0.5)} fill="#9AA090" opacity={0.6} />
        <path d={blob([-8, -5], 2.2, 1.6, 512, 0.5)} fill="#9AA090" opacity={0.5} />
        <path d={blob([2, -8], 1.8, 1.2, 514, 0.5)} fill="#9AA090" opacity={0.4} />
        {!lost && <ellipse rx={22} ry={4} fill={ichor.life} opacity={0.18} transform="rotate(30)" />}
      </g>
      {MIASMA.map(([c, rx, ry, d], k) => (
        <ellipse key={k} className="rlyeh-drift" cx={c[0]} cy={c[1]} rx={rx} ry={ry} fill={def.url('rlyeh-miasma')} opacity={lost ? 0.15 : 0.5} style={vars({ '--d': `${-d}s` })} />
      ))}
      {n >= STARS_FROM && !lost && AURORA.filter((_, k) => STARS_FROM + k * 2 <= n).map(([x, h, seed, d], k) => (
        <g key={k} className={STARS_FROM + k * 2 === n ? 'rlyeh-glow-in' : undefined}>
          <path className="rlyeh-aurora" d={curtain(x, h, seed)} fill={def.url('rlyeh-aurora')} style={vars({ '--d': `${-d}s` })} />
        </g>
      ))}
      {/* O alinhamento: o fio entre as estrelas (some quando a primeira sai) e as sete estrelas, as que saíram já à deriva. */}
      <path d={ALIGN_LINE} fill="none" stroke={ichor.core} strokeWidth={0.6} strokeDasharray="1 3" opacity={aligned === 7 ? 0.6 : 0} className="rlyeh-fade" />
      {ALIGN.map(({ at, r, from, drift }, k) => {
        const off = gone(from, n)
        return (
          <g key={k} className={off ? (from === n ? 'rlyeh-astray' : undefined) : undefined} style={off ? vars({ translate: `${drift[0]}px ${drift[1]}px`, '--dx': `${drift[0]}px`, '--dy': `${drift[1]}px` }) : undefined}>
            <circle cx={at[0]} cy={at[1]} r={r * 4.4} fill={def.url('rlyeh-star-glow')} opacity={off ? 0.25 : 0.8} />
            <path d={`M${num(at[0] - r * 2.6)} ${at[1]}H${num(at[0] + r * 2.6)}M${at[0]} ${num(at[1] - r * 2.6)}V${num(at[1] + r * 2.6)}`} stroke="#FFFFFF" strokeWidth={0.5} opacity={off ? 0.3 : 0.85} />
            <circle className={off ? undefined : 'rlyeh-throb'} cx={at[0]} cy={at[1]} r={r} fill={off ? '#C8CCD8' : '#FFFFFF'} style={vars({ '--d': `${-k * 0.3}s` })} />
          </g>
        )
      })}
    </g>
  )
}

// --- Mar e o iate ---

/*
 * O Alert, o iate armado de Dunedin que os sectários tripulavam e Johansen tomou: o casco escuro, a proa de beque, o
 * gurupés, os dois mastros, a chaminé com o vapor e a bandeira; a fumaça sobe e deita com o vento. Aparece no degrau 3 lá
 * no horizonte e vem chegando, maior a cada golpe; derrotado, foge para a esquerda.
 */
const yachtAt = (n: number): [Pt, number] => {
  if (n >= STEPS) return [[40, HORIZON + 18], 0.9]
  const u = Math.max(0, n - 3) / (STEPS - 4)
  return [[188 - u * 80, HORIZON + 4 + u * 26], 0.35 + u * 0.75]
}

function Yacht({ n, ichor }: { n: number; ichor: Ichor }) {
  const def = useDef()
  if (n < 3) return null
  const [[x, y], k] = yachtAt(n)
  return (
    <g className={n >= STEPS ? 'rlyeh-flee' : 'rlyeh-move'} style={vars({ translate: `${num(x)}px ${num(y)}px`, scale: num(k) })}>
      <g className="rlyeh-rock">
        {/* O rastro de espuma e o reflexo no mar. */}
        <path d="M18 2Q40 4 70 3" fill="none" stroke="#C8D8D0" strokeWidth={0.8} opacity={0.35} />
        <path d="M-24 3h46" stroke={ichor.life} strokeWidth={0.5} opacity={0.15} />
        <path d="M-26 -2L-30 -8L28 -8Q32 -4 30 0Q0 4 -22 2Z" fill="#0E1212" stroke={INK} strokeWidth={0.5} />
        <path d="M-28 -7.4L28 -7.4" stroke="#8A9A92" strokeWidth={0.5} opacity={0.6} />
        <path d="M-20 -8h22v-4h-22Z" fill="#2A3230" stroke={INK} strokeWidth={0.4} />
        {[-17, -12, -7, -2].map((px) => <rect key={px} x={px} y={-11} width={2} height={1.6} fill="#E8D48A" opacity={0.7} />)}
        <path d="M-30 -8L-46 -13" stroke="#3A4240" strokeWidth={0.8} />
        <path d="M-16 -12V-40M10 -8V-36" stroke="#3A4240" strokeWidth={0.9} />
        <path d="M-16 -38L-46 -13M-16 -38L10 -36M10 -35L28 -9" fill="none" stroke="#3A4240" strokeWidth={0.3} />
        <path d="M-16 -36L-4 -30M10 -34l12 4" stroke="#3A4240" strokeWidth={0.5} />
        <path d="M10 -36l6 2l-6 2Z" fill="#7A2A22" />
        <rect x={-3} y={-20} width={4} height={10} fill="#1E2222" stroke={INK} strokeWidth={0.4} />
        <rect x={-3} y={-20} width={4} height={2} fill="#6E2A22" />
        {!STILL && [0, 1, 2].map((j) => <circle key={j} className="rlyeh-smoke" cx={-1} cy={-22} r={2.4} fill="#4A504E" opacity={0.6} style={vars({ '--d': `${-j * 1.1}s` })} />)}
      </g>
      <path d="M-30 4Q0 8 30 4" fill="none" stroke={def.url('rlyeh-glint')} strokeWidth={1.2} opacity={0.4} />
    </g>
  )
}

// Ondulação do mar: linhas de crista em fileiras, mais juntas perto do horizonte.
const SWELL = Array.from({ length: 18 }, (_, k) => {
  const y = HORIZON + 3 + Math.pow(k / 17, 1.6) * 110
  const x = noise(k + 600) * W
  const len = 40 + (k / 17) * 140
  return `M${num(x - len / 2)} ${num(y)}q${num(len / 4)} -1.4 ${num(len / 2)} 0t${num(len / 2)} 0`
}).join('')
// O brilho da lua no mar, abaixo dela: traços curtos em coluna.
const GLITTER = Array.from({ length: 22 }, (_, k): [number, number, number] => [118 + (noise(k + 620) - 0.5) * (10 + k * 3), HORIZON + 4 + k * 4.6, 3 + noise(k + 630) * 8])
// Bolhas que estouram no mar, uma a mais a cada degrau: x, y, atraso.
const SEA_BUBBLES = Array.from({ length: 24 }, (_, k): [number, number, number] => [noise(k + 640) * 240, HORIZON + 12 + noise(k + 650) * 90, noise(k + 660) * 3])

function Sea({ n, ichor, lost }: { n: number; ichor: Ichor; lost: boolean }) {
  const def = useDef()
  return (
    <g>
      <rect y={HORIZON} width={W} height={330 - HORIZON} fill={def.url('rlyeh-sea')} />
      <path d={`M0 ${HORIZON}H${W}`} stroke="#8AA096" strokeWidth={0.6} opacity={0.5} />
      <path d={SWELL} fill="none" stroke="#6E8A80" strokeWidth={0.6} opacity={0.4} />
      <path d={SWELL} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.5} transform="translate(2 1.4)" />
      {GLITTER.map(([x, y, w], k) => <path key={k} className={STILL ? undefined : 'rlyeh-twinkle'} d={`M${num(x - w / 2)} ${num(y)}h${num(w)}`} stroke="#D8DCC4" strokeWidth={0.7} opacity={0.5} style={vars({ '--d': `${num(-noise(k + 640) * 3)}s` })} />)}
      {/* O reflexo do alinhamento no mar: a coluna pálida, enquanto as estrelas estão certas. */}
      {!lost && <rect x={430} y={HORIZON} width={36} height={80} fill={def.url('rlyeh-beam-sea')} opacity={0.25 + 0.5 * (ALIGN.filter(({ from }) => !gone(from, n)).length / 7)} className="rlyeh-fade" />}
      {!STILL && SEA_BUBBLES.slice(0, Math.max(0, Math.min(n, STEPS) - 2)).map(([x, y, d], k) => (
        <g key={k}>
          <circle className="rlyeh-bubble" cx={num(x)} cy={num(y)} r={1.4 + (k % 3) * 0.5} fill="none" stroke={ichor.life} strokeWidth={0.5} style={vars({ '--d': `${num(-d)}s` })} />
          <ellipse className="rlyeh-ring" cx={num(x)} cy={num(y + 1)} rx={4} ry={1} fill="none" stroke="#8AA096" strokeWidth={0.4} style={vars({ '--d': `${num(-d)}s` })} />
        </g>
      ))}
    </g>
  )
}

/*
 * Os que esperam no mar: tentáculos colossais que sobem da água entre o horizonte e a praia, um novo nos degraus 6, 12
 * e 18, e ficam balançando devagar, escuros contra o céu, com as ventosas acesas pelo icor; na derrota afundam. Cada
 * um: o pé na água (x, y), a altura, para que lado enverga (bend), a largura no pé e o degrau em que sobe.
 */
const LURKERS: [number, number, number, number, number, number][] = [[34, HORIZON + 22, 74, 1, 9, 6], [262, HORIZON + 8, 44, -1, 5, 12], [654, HORIZON + 30, 92, -1, 11, 18]]
// O contorno do tentáculo, do pé ao alto, enrolando na ponta para o lado de bend, e as ventosas pelo lado de dentro.
const lurker = (h: number, bend: number, w: number) => {
  const spine: Pt[] = samples(10).map((u) => [bend * Math.sin(u * 2.2) * h * 0.32 * u, -h * u + Math.pow(u, 4) * h * 0.18])
  const edge = (side: number) => spine.map(([x, y], k) => pt([x + side * w * (1 - k / 11), y]))
  return {
    body: `M${edge(-1).join('L')}Q${pt(add(spine[10], [bend * w * 1.6, -w]))} ${edge(1).reverse().join('L')}Z`,
    suckers: spine.slice(2, 9).map(([x, y], k) => [x - bend * w * (0.7 - k * 0.07), y] as Pt),
  }
}

function Lurkers({ n, ichor }: { n: number; ichor: Ichor }) {
  const def = useDef()
  const lost = n >= STEPS
  return (
    <g>
      {LURKERS.filter(([, , , , , from]) => gone(from, n)).map(([x, y, h, bend, w, from], k) => {
        const { body, suckers } = lurker(h, bend, w)
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <g className={lost ? 'rlyeh-sink deep' : from === n ? 'rlyeh-rise' : undefined}>
              <g className={STILL ? undefined : 'rlyeh-sway'} style={vars({ '--a': `${bend * 3}deg`, '--d': `${-k * 2.2}s`, transformOrigin: '0px 0px' })}>
                <path d={body} fill="#0A1210" stroke={INK} strokeWidth={0.6} />
                <path d={body} fill={def.url('rlyeh-far-stone')} opacity={0.4} />
                {suckers.map(([sx, sy], j) => <circle key={j} cx={num(sx)} cy={num(sy)} r={num(w * 0.22 * (1 - j * 0.08))} fill={ichor.life} opacity={0.35} />)}
                {/* A água do mar escorrendo dele em gotas, da curva de cima até o pé. */}
                {!STILL && !lost && suckers.filter((_, j) => j % 2 === 0).map(([sx, sy], j) => (
                  <circle key={j} className="rlyeh-sift" cx={num(sx + bend * w * 0.9)} cy={num(sy)} r={0.7} fill="#9AB8AC"
                    style={vars({ '--fall': `${num(-sy)}px`, '--d': `${num(-noise(k * 7 + j + 1300) * 2)}s` })} />
                ))}
                <path d={`M${suckers.map(([sx, sy]) => pt([sx + bend * w * 0.8, sy])).join('L')}`} fill="none" stroke="#8AA096" strokeWidth={0.4} opacity={0.35} />
              </g>
            </g>
            <ellipse cx={0} cy={1} rx={w * 2.4} ry={1.6} fill="none" stroke="#8AA096" strokeWidth={0.5} opacity={0.5} />
            {/* A espuma no pé, com o anel que corre pela água a cada balanço. */}
            <path d={`M${num(-w * 1.6)} 0q${num(w * 0.8)} -2 ${num(w * 1.6)} -0.6q${num(w * 0.8)} -1.4 ${num(w * 1.6)} 0.6`} fill="none" stroke="#D8E4DC" strokeWidth={0.7} opacity={0.6} />
            {!STILL && <ellipse className="rlyeh-ring" cx={0} cy={1} rx={w * 2.4} ry={1.6} fill="none" stroke="#C8D8D0" strokeWidth={0.4} style={vars({ '--d': `${-k * 0.9}s` })} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * As aves do mar que rondam a cidade, girando alto em volta de um ponto; no degrau 6, quando o primeiro tentáculo sobe
 * do mar, fogem todas para longe e não voltam.
 */
const BIRDS: [number, number, number][] = [[0, 30, 0], [1.3, 42, 0.6], [2.6, 24, 1.2], [3.9, 36, 1.8], [5.2, 48, 2.4]]
const ROOST: Pt = [180, 60]

function Birds({ n }: { n: number }) {
  if (n > 6) return null
  return (
    <g className={n === 6 ? 'rlyeh-scatter' : undefined}>
      {BIRDS.map(([a, r, d], k) => (
        <g key={k} className={STILL ? undefined : 'rlyeh-wheel'} style={vars({ transformOrigin: origin(ROOST), '--d': `${-d}s` })}>
          <path d={`M${num(ROOST[0] + Math.cos(a) * r - 4)} ${num(ROOST[1] + Math.sin(a) * r * 0.4)}q2 -2.4 4 0q2 -2.4 4 0`} fill="none" stroke="#0A0E0C" strokeWidth={0.9} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

// --- A cidade ao longe ---

/*
 * Torres ciclópicas no horizonte: o pé (x), a largura, a altura, quanto o topo se desloca para o lado (lean), a
 * inclinação do topo em px (slant, de um canto ao outro), o feitio do alto e o que acontece com ela e quando (o degrau
 * from): tomba ('topple', gira em volta do pé e cai na água), perde a ponta ('snap') ou afunda ('sink'). Nenhuma tem os
 * lados paralelos nem o alto no esquadro: os ângulos da cidade estão todos errados.
 */
type Tower = { x: number; w: number; h: number; lean: number; slant: number; top: 'flat' | 'spire' | 'stepped'; fate?: 'topple' | 'snap' | 'sink'; from?: number }
const TOWERS: Tower[] = [
  { x: 214, w: 26, h: 70, lean: 8, slant: -6, top: 'stepped' },
  { x: 250, w: 18, h: 96, lean: -10, slant: 5, top: 'spire', fate: 'topple', from: 7 },
  { x: 290, w: 34, h: 58, lean: 4, slant: 8, top: 'flat' },
  { x: 334, w: 22, h: 84, lean: 12, slant: -4, top: 'stepped', fate: 'snap', from: 13 },
  { x: 372, w: 30, h: 64, lean: -6, slant: 6, top: 'flat' },
  { x: 548, w: 28, h: 92, lean: -14, slant: 7, top: 'spire', fate: 'sink', from: 19 },
  { x: 590, w: 36, h: 66, lean: 6, slant: -8, top: 'stepped' },
  { x: 638, w: 20, h: 104, lean: 10, slant: 4, top: 'spire' },
  { x: 666, w: 30, h: 50, lean: -4, slant: 5, top: 'flat' },
]
const BASE = HORIZON + 10
// Os cantos da torre: pé esquerdo, pé direito, alto direito e alto esquerdo, e o alto conforme o feitio.
const towerShape = ({ x, w, h, lean, slant, top }: Tower, cut = 1) => {
  const hh = h * cut
  const [a, b]: Pt[] = [[x - w / 2, BASE], [x + w / 2, BASE]]
  const c: Pt = [x + w * 0.38 + lean * cut, BASE - hh + slant / 2]
  const d: Pt = [x - w * 0.42 + lean * cut, BASE - hh - slant / 2]
  if (cut < 1) return `M${pt(a)}L${pt(b)}L${pt(c)}L${jagged(c[0], d[0], (c[1] + d[1]) / 2, 6, x)}L${pt(d)}Z`
  if (top === 'spire') return `M${pt(a)}L${pt(b)}L${pt(c)}L${pt(add(mid(c, d), [lean * 0.4, -h * 0.32]))}L${pt(d)}Z`
  if (top === 'stepped') {
    const m = mid(c, d)
    return `M${pt(a)}L${pt(b)}L${pt(c)}L${pt(add(c, [-w * 0.14, -6]))}L${pt(add(m, [w * 0.12, -6]))}L${pt(add(m, [w * 0.08, -13]))}L${pt(add(m, [-w * 0.16, -11]))}L${pt(add(d, [w * 0.1, -5]))}L${pt(d)}Z`
  }
  return `M${pt(a)}L${pt(b)}L${pt(c)}L${pt(d)}Z`
}
// Faixas de terraço atravessando a torre, cada uma inclinada para um lado (nenhuma paralela à de baixo).
const terraces = ({ x, w, h, lean }: Tower, seed: number) => samples(4).slice(1, -1).map((u) => {
  const y = BASE - h * u
  const tilt = (noise(seed + u * 10) - 0.5) * 8
  return `M${num(x - w * 0.5 + lean * u)} ${num(y - tilt)}L${num(x + w * 0.42 + lean * u)} ${num(y + tilt)}`
}).join('')
// Escorridos de limo descendo das bordas dos terraços.
const ooze = ({ x, w, h, lean }: Tower, seed: number) => Array.from({ length: 5 }, (_, k) => {
  const u = 0.15 + noise(seed + k) * 0.7
  const px = x - w * 0.4 + noise(seed + k + 5) * w * 0.8 + lean * u
  const py = BASE - h * u
  return `M${num(px)} ${num(py)}q0.6 ${num(4 + noise(seed + k + 9) * 6)} 0 ${num(8 + noise(seed + k + 9) * 10)}`
}).join('')

function TowerArt({ t, k, n, ichor, glow }: { t: Tower; k: number; n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  const fell = t.fate !== undefined && gone(t.from ?? 0, n)
  const cut = fell && t.fate === 'snap' ? 0.62 : 1
  const pose = !fell ? undefined : t.fate === 'topple' ? vars({ rotate: '-28deg', translate: '-6px 30px', transformOrigin: `${t.x - t.w / 2}px ${BASE}px` }) : t.fate === 'sink' ? vars({ translate: '0 46px' }) : undefined
  return (
    <g>
      <g className={fell && t.from === n ? (t.fate === 'snap' ? 'rlyeh-fall-in' : 'rlyeh-collapse') : undefined} style={pose}>
        <path d={towerShape(t, cut)} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
        <path d={terraces(t, k * 31)} fill="none" stroke={INK} strokeWidth={1} opacity={0.6} />
        <path d={terraces(t, k * 31)} fill="none" stroke={STONE_LIT} strokeWidth={0.4} opacity={0.3} transform="translate(0 -1)" />
        <path d={ooze(t, k * 13)} fill="none" stroke={SLIME} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
        {/* As frestas acesas por dentro, na luz do icor. */}
        <path d={`M${num(t.x - 2 + t.lean * 0.3)} ${num(BASE - t.h * 0.3)}l1 -7M${num(t.x + 5 + t.lean * 0.6)} ${num(BASE - t.h * 0.6)}l-1 -5`} stroke={ichor.life} strokeWidth={1.2} strokeLinecap="round" opacity={glow * 0.8} className="rlyeh-throb" style={vars({ '--d': `${-k * 0.7}s` })} />
      </g>
      {/* A ponta partida cai na água ao lado do pé, com a espuma. */}
      {fell && t.fate === 'snap' && (
        <g className={fresh(t.from ?? 0, n)}>
          <path d={poly([[t.x + t.w * 0.6, BASE + 2], [t.x + t.w * 1.4, BASE - 4], [t.x + t.w * 1.6, BASE + 3]])} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.5} />
          <ellipse cx={t.x + t.w * 1.1} cy={BASE + 3} rx={t.w * 0.8} ry={1.6} fill="#A8B8B0" opacity={0.35} />
        </g>
      )}
      {fell && t.from === n && !STILL && <ellipse className="rlyeh-splash" cx={t.x} cy={BASE} rx={t.w} ry={10} fill={def.url('rlyeh-spray')} />}
    </g>
  )
}

/*
 * A cidadela no alto: o morro de blocos, a muralha em talude com os portais, e o monólito que a coroa, alto e torto,
 * onde a luz do alinhamento cai. O monólito racha (CROWN_CRACK), a coroa cai (CROWN_FALL) e a cidadela inteira afunda
 * (CITADEL_SINK).
 */
const CROWN_CRACK = 10
const CROWN_FALL = 16
const CITADEL_SINK = 22
const CITADEL: Pt = [470, 60]
const HILL = `M386 ${BASE}L404 150L430 128L446 104L494 98L512 120L534 140L556 ${BASE}Z`
const HILL_BLOCKS = Array.from({ length: 16 }, (_, k): [Pt, number, number, number] => {
  const x = 400 + noise(k + 700) * 150
  const y = 112 + noise(k + 710) * (BASE - 120) * (1 - Math.abs(x - 470) / 140)
  return [[x, y], 8 + noise(k + 720) * 10, 4 + noise(k + 730) * 4, (noise(k + 740) - 0.5) * 16]
})
const RAMPART = 'M430 128L438 86L504 80L512 120Z'
const PORTALS: Pt[] = [[452, 112], [474, 108], [494, 110]]
const CROWN = 'M458 82L462 36L478 26L486 80Z'
const CROWN_STUB = `M458 82L460 62L${jagged(460, 482, 58, 6, 760, 5)}L486 80Z`
const CROWN_CRACK_PATH = crack([470, 30], [474, 78], 6, 4, 770)

function Citadel({ n, ichor, glow, aligned }: { n: number; ichor: Ichor; glow: number; aligned: number }) {
  const def = useDef()
  const sunk = gone(CITADEL_SINK, n)
  return (
    <g className={sunk && CITADEL_SINK === n ? 'rlyeh-collapse' : undefined} style={sunk ? vars({ translate: '0 40px' }) : undefined}>
      {/* A luz do alinhamento, em cone, mais fraca a cada estrela que sai. */}
      <path className="rlyeh-fade" d={`M${CITADEL[0] - 6} 0L${CITADEL[0] + 6} 0L${CITADEL[0] + 22} 88L${CITADEL[0] - 22} 88Z`} fill={def.url('rlyeh-beam')} style={{ opacity: (aligned / 7) * 0.8 }} />
      <path d={HILL} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
      {HILL_BLOCKS.map(([[x, y], w, h, rot], k) => <rect key={k} x={num(x - w / 2)} y={num(y - h / 2)} width={num(w)} height={num(h)} transform={`rotate(${num(rot)} ${num(x)} ${num(y)})`} fill={STONE_DARK} stroke={INK} strokeWidth={0.4} opacity={0.8} />)}
      <path d={RAMPART} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
      <path d={frieze([440, 90], 6, 9, [10.4, -0.4], 780)} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.7} />
      {PORTALS.map(([x, y], k) => (
        <g key={k}>
          <path d={`M${x - 4} ${y}L${x - 3} ${y - 12}L${x + 4} ${y - 13}L${x + 5} ${y}Z`} fill={INK} />
          <path d={`M${x - 3} ${y}L${x - 2} ${y - 9}L${x + 3} ${y - 10}L${x + 4} ${y}Z`} fill={ichor.life} opacity={glow * 0.5} className="rlyeh-throb" style={vars({ '--d': `${-k * 0.9}s` })} />
        </g>
      ))}
      {!gone(CROWN_FALL, n) ? (
        <g>
          <path d={CROWN} fill={def.url('rlyeh-crown')} stroke={INK} strokeWidth={0.7} />
          <path d="M463 70L466 40M470 74L472 34" fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
          <path d={frieze([463, 44], 4, 6, [0.6, 8], 790)} fill="none" stroke={ichor.life} strokeWidth={0.5} opacity={glow * (aligned / 7)} />
          {gone(CROWN_CRACK, n) && (
            <g className={fresh(CROWN_CRACK, n)}>
              <path d={CROWN_CRACK_PATH} fill="none" stroke={INK} strokeWidth={1.6} />
              <path d={CROWN_CRACK_PATH} fill="none" stroke={ichor.life} strokeWidth={0.5} opacity={glow} />
            </g>
          )}
        </g>
      ) : (
        <g>
          <path d={CROWN_STUB} fill={def.url('rlyeh-crown')} stroke={INK} strokeWidth={0.7} />
          {/* A coroa caída, deitada na encosta. */}
          <g className={fresh(CROWN_FALL, n)} transform="translate(520 122) rotate(64)">
            <path d="M-4 0L-2 -24L8 -30L12 0Z" fill={def.url('rlyeh-crown')} stroke={INK} strokeWidth={0.6} />
          </g>
        </g>
      )}
    </g>
  )
}

/*
 * A silhueta da cidade: as torres, a cidadela e, ao pé de tudo, a linha d'água com a espuma batendo nos blocos.
 * Derrotado, afunda inteira (rlyeh-sink).
 */
function Skyline({ n, ichor, glow, lost }: { n: number; ichor: Ichor; glow: number; lost: boolean }) {
  const aligned = ALIGN.filter(({ from }) => !gone(from, n)).length
  return (
    <g className={lost ? 'rlyeh-sink' : undefined}>
      {TOWERS.slice(0, 5).map((t, k) => <TowerArt key={k} t={t} k={k} n={n} ichor={ichor} glow={glow} />)}
      <Citadel n={n} ichor={ichor} glow={glow} aligned={aligned} />
      {TOWERS.slice(5).map((t, k) => <TowerArt key={k} t={t} k={k + 5} n={n} ichor={ichor} glow={glow} />)}
      <path d={`M200 ${BASE}Q${W / 2} ${BASE - 2} ${W + 20} ${BASE}`} fill="none" stroke="#B8C8C0" strokeWidth={0.8} strokeDasharray="6 4 2 5" opacity={0.4} />
    </g>
  )
}

// --- A tumba, o ângulo e a escada ---

/*
 * A fachada da tumba: dois pilares ciclópicos de blocos desencontrados, o lintel que não assenta reto em nenhum dos
 * dois e, entre eles, a porta colossal, uma laje lisa com o baixo-relevo do polvo-dragão (a cabeça de tentáculos, o
 * corpo escamoso agachado e as asas estreitas) entalhado. Fechada, está calçada de lodo; aberta (do despertar em
 * diante), a laje gira em diagonal na quina de cima, sem se saber se cai como alçapão ou como porta de porão, e o vão
 * mostra o escuro de dentro, sem fundo, com estrelas, e a baba verde que escorre pela soleira. A laje racha no
 * DOOR_CRACK, parte no DOOR_SPLIT e despenca no DOOR_FALL, ficando em pedaços diante da tumba.
 */
const DOOR_CRACK = 5
const DOOR_SPLIT = 11
const DOOR_FALL = 20
const DOOR = 'M352 140L428 134L432 262L348 266Z'
const DOOR_OPEN = 'M352 140L428 134L446 196L372 206Z'
const GAP = 'M352 140L428 134L432 262L348 266Z'
const PILLARS: Pt[][] = [
  [[318, 268], [322, 118], [350, 114], [350, 268]],
  [[430, 266], [430, 110], [462, 114], [466, 266]],
]
const LINTEL = 'M306 120L476 98L480 120L310 134Z'
// Os blocos dos pilares: as juntas tortas, cada uma de um ângulo.
const JOINTS = PILLARS.map(([a, b, c, d], k) => samples(7).slice(1, -1).map((u) => {
  const [l, r] = [mid(a, b, u), mid(d, c, u)]
  const tilt = (noise(800 + k * 9 + u * 7) - 0.5) * 6
  return `M${num(l[0])} ${num(l[1] + tilt)}L${num(r[0])} ${num(r[1] - tilt)}`
}).join('')).join('')
/*
 * O baixo-relevo, nas coordenadas da porta fechada: a cabeça bulbosa inclinada, os tentáculos do rosto descendo até as
 * patas, o corpo agachado com os joelhos altos, as garras na borda e as asas estreitas atrás; os sulcos (escuros) e as
 * arestas (acesas).
 */
const RELIEF_GROOVES = [
  'M378 176Q372 158 386 150Q402 146 408 160Q410 172 400 178',
  'M380 178Q378 192 376 204M386 180Q386 196 384 210M392 180Q394 196 392 208M398 178Q402 190 402 202',
  'M402 178Q414 186 414 204Q414 224 404 236Q390 244 376 238Q366 232 368 220',
  'M370 218Q362 214 360 226Q362 234 372 234M402 222Q412 218 414 230Q410 238 400 236',
  'M406 172Q424 156 420 140M410 180Q428 172 426 150',
  'M366 244L360 252M374 246L370 254M396 246L400 254M404 244L410 252',
]
const RELIEF_LIT = ['M380 152Q392 146 404 152', 'M404 182Q412 190 412 204', 'M408 170Q420 160 418 146']
// O que sai da porta aberta: os fios de baba da soleira e as estrelas do escuro lá dentro.
const SILL_SLIME = [[356, 262], [372, 264], [392, 262], [410, 260], [426, 258]] as Pt[]
const VOID_STARS = Array.from({ length: 26 }, (_, k): [number, number, number] => [356 + noise(k + 820) * 70, 146 + noise(k + 830) * 112, 0.3 + noise(k + 840) * 0.7])
const DOOR_CRACK_PATH = crack([384, 138], [398, 264], 9, 6, 850)
const SLAB_PIECES: [Pt[], number, Pt][] = [
  [[[340, 286], [380, 280], [386, 292], [342, 296]], -6, [362, 288]],
  [[[392, 288], [436, 282], [444, 296], [396, 300]], 8, [418, 292]],
  [[[322, 292], [338, 290], [340, 298], [324, 300]], 20, [331, 295]],
]

function Tomb({ n, ichor, glow, open, wake }: { n: number; ichor: Ichor; glow: number; open: boolean; wake: boolean }) {
  const def = useDef()
  const fallen = gone(DOOR_FALL, n)
  const split = gone(DOOR_SPLIT, n)
  return (
    <g>
      {/* O vão: o escuro sem fundo, as estrelas de dentro e o bafo verde que sai. */}
      <path d={GAP} fill={def.url('rlyeh-void')} />
      {open && (
        <g className={wake ? 'rlyeh-burst-open' : undefined}>
          <Descent ichor={ichor} glow={glow} />
          {VOID_STARS.map(([x, y, r], k) => <circle key={k} className={k % 3 ? undefined : 'rlyeh-twinkle'} cx={num(x)} cy={num(y)} r={num(r)} fill="#E8ECFF" style={vars({ '--d': `${num(-noise(k + 845) * 3)}s` })} />)}
          <ellipse className="rlyeh-throb" cx={390} cy={232} rx={38} ry={28} fill={def.url('rlyeh-door-glow')} opacity={glow} />
          {!STILL && [0, 1, 2, 3].map((k) => <ellipse key={k} className="rlyeh-reek" cx={380 + k * 10} cy={250} rx={10} ry={6} fill={ichor.life} opacity={0.18} style={vars({ '--d': `${-k * 0.8}s` })} />)}
        </g>
      )}
      {PILLARS.map((p, k) => (
        <g key={k}>
          <path d={poly(p)} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.8} />
          <path d={`M${pt(mid(p[0], p[1], 0.05))}L${pt(mid(p[0], p[1], 0.95))}`} stroke={STONE_LIT} strokeWidth={1} opacity={0.35} />
        </g>
      ))}
      <path d={JOINTS} fill="none" stroke={INK} strokeWidth={1.1} opacity={0.7} />
      <path d={frieze([322, 150], 10, 7, [0.4, 11], 860)} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <path d={frieze([440, 140], 10, 8, [0.4, 11.5], 870)} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <path d={frieze([440, 140], 10, 8, [0.4, 11.5], 870)} fill="none" stroke={ichor.life} strokeWidth={0.4} opacity={glow * 0.6} className="rlyeh-throb" />
      <path d={LINTEL} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.8} />
      <path d={frieze([318, 121], 15, 7, [10.8, -1.4], 880)} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.7} />
      <path d="M308 121L476 99" stroke={STONE_LIT} strokeWidth={0.8} opacity={0.4} />
      {/* A laje: fechada no vão ou aberta em diagonal; com o dano, rachada, partida e por fim no chão, em pedaços. */}
      {!fallen && (
        <g className={wake && open ? 'rlyeh-swing' : undefined} style={vars({ transformOrigin: '390px 137px' })}>
          <path d={open ? DOOR_OPEN : DOOR} fill={def.url('rlyeh-slab')} stroke={INK} strokeWidth={0.9} />
          {!open && (
            <g>
              <path d={RELIEF_GROOVES.join('')} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={0.75} />
              <path d={RELIEF_LIT.join('')} fill="none" stroke={STONE_LIT} strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />
              <path d="M350 250Q390 244 432 248L432 262L348 266Z" fill={SLIME} opacity={0.6} />
            </g>
          )}
          {open && <path d="M356 146L424 141L440 192L376 200Z" fill="none" stroke={INK} strokeWidth={1.2} strokeDasharray="5 3" opacity={0.5} />}
          {gone(DOOR_CRACK, n) && (
            <g className={fresh(DOOR_CRACK, n)}>
              <path d={open ? crack([386, 138], [412, 200], 6, 4, 852) : DOOR_CRACK_PATH} fill="none" stroke={INK} strokeWidth={2} />
              <path d={open ? crack([386, 138], [412, 200], 6, 4, 852) : DOOR_CRACK_PATH} fill="none" stroke={ichor.life} strokeWidth={0.6} opacity={glow} />
            </g>
          )}
          {split && <path className={fresh(DOOR_SPLIT, n)} d={open ? 'M398 136L404 150L400 164L414 199L446 196L428 134Z' : 'M392 137L398 170L392 200L404 264L432 262L428 134Z'} fill={INK} opacity={0.6} />}
        </g>
      )}
      {fallen && SLAB_PIECES.map(([p, turn, c], k) => (
        <g key={k} className={fresh(DOOR_FALL, n)} transform={`rotate(${turn} ${pt(c)})`}>
          <path d={poly(p)} fill={def.url('rlyeh-slab')} stroke={INK} strokeWidth={0.8} />
          <path d={`M${pt(p[0])}L${pt(p[1])}`} stroke={STONE_LIT} strokeWidth={0.6} opacity={0.4} />
        </g>
      ))}
      {fallen && DOOR_FALL === n && !STILL && <ellipse className="rlyeh-splash" cx={390} cy={290} rx={60} ry={14} fill={def.url('rlyeh-dust')} />}
      {/* A baba que vaza pela soleira desde que a porta abriu, mais comprida a cada degrau. */}
      {open && SILL_SLIME.map(([x, y], k) => (
        <path key={k} d={`M${x - 2} ${y}q-1 ${num(6 + Math.min(n, STEPS) * 0.6)} 2 ${num(8 + Math.min(n, STEPS) * 0.8 + k)}q3 -2 2 ${num(-8 - Math.min(n, STEPS) * 0.8 - k)}Z`} fill={SLIME} stroke={ichor.life} strokeWidth={0.4} strokeOpacity={glow * 0.5} />
      ))}
    </g>
  )
}

/*
 * O ângulo: dois paredões que se encontram numa aresta, com o topo e a face da esquerda recuando para lados que não
 * combinam, de modo que a quina é aguda vista por cima e obtusa vista de lado. Na fenda funda da quina, onde a pedra
 * engoliu um dos marinheiros de Johansen, brilha alguma coisa. No ANGLE_TWIST a fenda se abre e as faces se torcem
 * (giram para lados opostos); no ANGLE_BREAK o paredão de cima parte.
 */
const ANGLE_TWIST = 8
const ANGLE_BREAK = 17
const FACE_L = 'M548 270L540 150L590 128L596 262Z'
const FACE_R = 'M596 262L590 128L654 156L650 272Z'
const CAP = 'M540 150L578 118L640 132L654 156L590 128Z'
const CAP_BROKEN = `M540 150L578 118L604 122L${jagged(604, 624, 136, 8, 890, 4)}L654 156L590 128Z`
const CREVICE = 'M590 134Q594 200 596 258L599 258Q597 196 593 132Z'

function Angle({ n, ichor, glow }: { n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  const twisted = gone(ANGLE_TWIST, n)
  const broken = gone(ANGLE_BREAK, n)
  return (
    <g>
      <g className={twisted && ANGLE_TWIST === n ? 'rlyeh-twist' : undefined} style={twisted ? vars({ rotate: '-2deg', transformOrigin: '548px 270px' }) : undefined}>
        <path d={FACE_L} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.8} />
        <path d={frieze([548, 168], 7, 9, [0.2, 13], 900)} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      </g>
      <g className={twisted && ANGLE_TWIST === n ? 'rlyeh-twist' : undefined} style={twisted ? vars({ rotate: '2.5deg', transformOrigin: '650px 272px' }) : undefined}>
        <path d={FACE_R} fill={def.url('rlyeh-stone-dark')} stroke={INK} strokeWidth={0.8} />
        {[0.25, 0.5, 0.75].map((u) => <path key={u} d={`M${num(593 + u * 2)} ${num(130 + u * 132)}L${num(652 - u * 2)} ${num(158 + u * 114)}`} stroke={INK} strokeWidth={0.8} opacity={0.5} />)}
      </g>
      <path d={broken ? CAP_BROKEN : CAP} fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.8} className={broken ? fresh(ANGLE_BREAK, n) : undefined} />
      {broken && <path className={fresh(ANGLE_BREAK, n)} d="M612 296L632 284L646 294L626 302Z" fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.6} />}
      <path d={CREVICE} fill={INK} transform={twisted ? 'scale(1.8 1) translate(-264 0)' : undefined} />
      <path className="rlyeh-throb" d="M592 220Q594 236 596 250" stroke={ichor.life} strokeWidth={twisted ? 1.4 : 0.7} opacity={glow * 0.8} />
      {/* O que ficou da vítima na boca da fenda: o boné e um sapato. */}
      <path d="M598 262q3 -3 7 -1l1 2h-8Z" fill="#2A2A2A" stroke={INK} strokeWidth={0.4} />
      <path d="M588 266q2 -2 6 -1q1 2 -1 3h-5Z" fill="#3A2A1E" stroke={INK} strokeWidth={0.4} />
    </g>
  )
}

/*
 * A escada que não fecha: o lance de cima sobe para a direita e o de baixo, para a esquerda, e os dois se ligam nas
 * duas pontas pelo mesmo patamar. Degraus grandes demais para pé humano.
 */
const STAIR_TOP = Array.from({ length: 6 }, (_, k): Pt => [60 + k * 18, 200 - k * 9])
const STAIR_LOW = Array.from({ length: 6 }, (_, k): Pt => [168 - k * 18, 236 - k * 7])
const steps = (list: Pt[], dir: number) => list.map(([x, y]) => `M${x} ${y}h${dir * 18}v8h${-dir * 18}Z`).join('')

function Stair({ glow, ichor }: { glow: number; ichor: Ichor }) {
  const def = useDef()
  return (
    <g>
      <path d="M52 272L52 196L190 150L194 264Z" fill={def.url('rlyeh-stone-dark')} stroke={INK} strokeWidth={0.8} />
      <path d={steps(STAIR_TOP, 1)} fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.6} />
      <path d={steps(STAIR_LOW, -1)} fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.6} />
      {STAIR_TOP.map(([x, y], k) => <path key={k} d={`M${x} ${y + 8}v${num(28 - k * 2)}`} stroke={INK} strokeWidth={0.6} opacity={0.5} />)}
      <path d="M168 154L196 148L196 160L168 166Z" fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.6} />
      <path d="M42 200L60 196L60 208L42 212Z" fill={def.url('rlyeh-cap')} stroke={INK} strokeWidth={0.6} />
      <path d={frieze([70, 238], 8, 8, [14, -4], 910)} fill="none" stroke={ichor.life} strokeWidth={0.5} opacity={glow * 0.4} className="rlyeh-throb" />
      <path d="M56 270Q120 262 192 262" fill="none" stroke={SLIME} strokeWidth={4} opacity={0.6} />
    </g>
  )
}

// --- Blocos, colunas e algas ---

/*
 * Blocos de pedra verde-negra entre a tumba e a praia, cada um de feitio torto: os quatro cantos, a face entalhada com
 * glifos e o degrau em que tomba (from, 0: nunca), caindo para o lado de fall (graus) em volta do canto de baixo.
 */
type Block = { pts: Pt[]; from: number; fall: number; seed: number }
const BLOCKS: Block[] = [
  { pts: [[200, 288], [204, 236], [250, 230], [252, 286]], from: 4, fall: -70, seed: 920 },
  { pts: [[262, 290], [258, 250], [296, 246], [300, 288]], from: 0, fall: 0, seed: 930 },
  { pts: [[476, 290], [480, 226], [520, 234], [516, 292]], from: 14, fall: 64, seed: 940 },
  { pts: [[16, 292], [12, 244], [48, 238], [52, 290]], from: 0, fall: 0, seed: 950 },
  { pts: [[660, 292], [664, 246], [698, 240], [702, 292]], from: 0, fall: 0, seed: 960 },
]
/*
 * Colunas tortas, de tambores desencontrados: o pé, a altura, a inclinação e o degrau em que caem (os tambores ficam
 * espalhados no chão, cada um rolado).
 */
type Column = { x: number; h: number; lean: number; from: number }
const COLUMNS: Column[] = [{ x: 186, h: 120, lean: 10, from: 9 }, { x: 532, h: 140, lean: -14, from: 23 }, { x: 304, h: 100, lean: 6, from: 0 }]
const DRUM = 14
const drums = ({ x, h, lean }: Column) => Array.from({ length: Math.floor(h / DRUM) }, (_, k): [Pt, number] => [[x + (lean * k * DRUM) / h + (noise(x + k) - 0.5) * 3, 290 - k * DRUM - DRUM / 2], (noise(x + k + 50) - 0.5) * 8])

function Blocks({ n, ichor, glow }: { n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  return (
    <g>
      {COLUMNS.map((c, k) => {
        const fell = gone(c.from, n)
        const list = drums(c)
        return (
          <g key={k}>
            {!fell ? list.map(([[x, y], rot], j) => (
              <g key={j} transform={`rotate(${num(rot)} ${num(x)} ${num(y)})`}>
                <path d={`M${num(x - 9)} ${num(y - DRUM / 2)}h18l1 ${DRUM}h-20Z`} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.6} />
                <path d={`M${num(x - 6)} ${num(y - 5)}v10M${num(x)} ${num(y - 5)}v10M${num(x + 6)} ${num(y - 5)}v10`} stroke={INK} strokeWidth={0.6} opacity={0.5} />
              </g>
            )) : list.slice(0, 4).map(([[x], rot], j) => (
              <g key={j} className={fresh(c.from, n)} transform={`translate(${num(x + (j - 1.5) * 26 + (noise(c.x + j) - 0.5) * 10)} ${num(296 - (j % 2) * 3)}) rotate(${num(rot * 6 + 80)})`}>
                <path d={`M-9 ${-DRUM / 2}h18l1 ${DRUM}h-20Z`} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.6} />
                <ellipse cx={0} cy={0} rx={3} ry={5} fill={STONE_DARK} opacity={0.6} />
              </g>
            ))}
            {fell && <path className={fresh(c.from, n)} d={`M${c.x - 10} 292L${c.x - 9} ${292 - DRUM * 1.5}L${jagged(c.x - 9, c.x + 10, 292 - DRUM * 1.7, 6, c.x, 4)}L${c.x + 11} 292Z`} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.6} />}
            {fell && c.from === n && !STILL && <ellipse className="rlyeh-splash" cx={c.x + 30} cy={292} rx={50} ry={12} fill={def.url('rlyeh-dust')} />}
          </g>
        )
      })}
      {BLOCKS.map(({ pts, from, fall, seed }, k) => {
        const fell = gone(from, n)
        const pivot = fall < 0 ? pts[0] : pts[3]
        return (
          <g key={k} className={fell && from === n ? 'rlyeh-topple' : undefined} style={fell ? vars({ rotate: `${fall}deg`, transformOrigin: `${pivot[0]}px ${pivot[1]}px`, '--a': `${fall}deg` }) : undefined}>
            <path d={poly(pts)} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.8} />
            <path d={`M${pt(pts[1])}L${pt(pts[2])}`} stroke={STONE_LIT} strokeWidth={0.9} opacity={0.4} />
            <path d={frieze(add(pts[1], [5, 6]), 3, 10, [12, -1], seed)} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
            <path d={frieze(add(pts[1], [5, 22]), 3, 10, [12, -1], seed + 60)} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.7} />
            <path d={frieze(add(pts[1], [5, 22]), 3, 10, [12, -1], seed + 60)} fill="none" stroke={ichor.life} strokeWidth={0.4} opacity={glow * (n < 12 ? 0.6 : 0.25)} className="rlyeh-throb" style={vars({ '--d': `${-k * 0.6}s` })} />
            <path d={`M${pt(mid(pts[1], pts[2], 0.2))}q1 12 -1 ${num(20 + noise(seed) * 16)}M${pt(mid(pts[1], pts[2], 0.7))}q-1 10 1 ${num(14 + noise(seed + 1) * 12)}`} fill="none" stroke={SLIME} strokeWidth={2} strokeLinecap="round" opacity={0.8} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Algas e limo pendurados dos blocos, das colunas e do lintel: fitas de laminária balançando devagar, com a ponta
 * mais clara; cada uma tem o ponto de onde pende, o comprimento e a largura.
 */
const KELP: [Pt, number, number][] = [
  [[310, 132], 30, 3], [[330, 130], 22, 2.4], [[452, 116], 36, 3.4], [[470, 114], 26, 2.6], [[208, 238], 24, 2.6],
  [[240, 232], 30, 3], [[488, 230], 22, 2.4], [[510, 236], 28, 2.8], [[548, 152], 34, 3.2], [[562, 146], 20, 2.2],
  [[640, 152], 26, 2.6], [[100, 194], 22, 2.2], [[150, 176], 30, 2.8], [[30, 244], 18, 2],
]
const frond = ([x, y]: Pt, len: number, w: number, seed: number) => {
  const pts = samples(6).map((u): Pt => [x + Math.sin(u * 3 + seed) * 3 * u, y + u * len])
  const side = (d: number) => pts.map(([px, py], k) => pt([px + d * w * (1 - k / 7) * (0.6 + noise(seed + k) * 0.6), py]))
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}

function Kelp({ n }: { n: number }) {
  return (
    <g>
      {KELP.map(([p, len, w], k) => (
        <g key={k} className="rlyeh-sway" style={vars({ transformOrigin: `${p[0]}px ${p[1]}px`, '--d': `${num(-noise(k + 970) * 4)}s`, '--a': `${num(3 + noise(k + 980) * 5)}deg` })}>
          <path d={frond(p, len + Math.min(n, STEPS) * 0.3, w, k * 7)} fill="#2A4220" stroke={INK} strokeWidth={0.4} opacity={0.9} />
          <path d={`M${pt(p)}q1 ${num(len * 0.5)} -1 ${num(len)}`} fill="none" stroke="#6E8A40" strokeWidth={0.5} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

// --- A praia ---

/*
 * A praia de lama e limo onde ele anda: a lama escura com os sulcos da maré, a faixa de limo verde, poças que refletem
 * as estrelas (e o alinhamento, enquanto está certo), conchas, estrelas-do-mar, peixes mortos de olho branco, o bote do
 * Alert encalhado de lado com os remos, a corda, as pedras e as rachaduras que se espalham a cada degrau. O mar sobe com
 * a faixa (TIDE), alagando a praia em lençóis rasos que avançam e recuam.
 */
const POOLS: [Pt, number, number][] = [[[90, 306], 30, 4], [[250, 314], 22, 3], [[420, 304], 34, 4], [[590, 312], 26, 3.4], [[660, 302], 18, 2.4]]
const SHELLS: [Pt, number, number][] = Array.from({ length: 14 }, (_, k) => [[noise(k + 1000) * W, 300 + noise(k + 1010) * 26], 1.6 + noise(k + 1020) * 2, (noise(k + 1030) - 0.5) * 120])
const STARFISH: [Pt, number, number][] = [[[140, 318], 5, 10], [[470, 322], 4, -20], [[620, 318], 5.5, 30]]
const FISH: [Pt, number, number][] = [[[60, 320], 9, -10], [[352, 322], 8, 170], [[560, 324], 10, 8], [[226, 304], 7, 190]]
const star5 = ([x, y]: Pt, r: number) => `M${samples(10).slice(0, 10).map((u, k) => pt([x + Math.cos(u * Math.PI * 2 - Math.PI / 2) * (k % 2 ? r * 0.42 : r), y + Math.sin(u * Math.PI * 2 - Math.PI / 2) * (k % 2 ? r * 0.42 : r) * 0.6])).join('L')}Z`
// As rachaduras da lama: uma a mais a cada degrau, do 3 em diante.
const MUD_CRACKS = Array.from({ length: 21 }, (_, k) => {
  const a: Pt = [noise(k + 1040) * W, 296 + noise(k + 1050) * 12]
  return crack(a, add(a, [(noise(k + 1060) - 0.5) * 70, 6 + noise(k + 1070) * 20]), 5, 4, 1080 + k * 5)
})
// Lençóis da maré: a franja de espuma de cada um avança e recua (rlyeh-wash).
const WASH = [[40, 0], [300, 1.7], [520, 3.1]] as [number, number][]

function Shore({ n, ichor, glow, tide, aligned }: { n: number; ichor: Ichor; glow: number; tide: number; aligned: number }) {
  const def = useDef()
  const cracks = MUD_CRACKS.slice(0, Math.max(0, Math.min(n, STEPS) - 2))
  return (
    <g>
      <path d={`M-10 330V286Q80 280 170 288Q260 294 350 286Q450 278 560 288Q630 294 690 284V330Z`} fill={def.url('rlyeh-mud')} />
      <path d="M-10 288Q80 282 170 290Q260 296 350 288Q450 280 560 290Q630 296 690 286" fill="none" stroke={SLIME} strokeWidth={5} opacity={0.7} />
      <path d="M-10 287Q80 281 170 289Q260 295 350 287Q450 279 560 289Q630 295 690 285" fill="none" stroke="#7A9A50" strokeWidth={0.7} opacity={0.5} />
      {samples(14).slice(1, -1).map((u, k) => <path key={k} d={`M${num(u * W - 30)} ${num(300 + (k % 3) * 8)}q30 -3 60 0`} fill="none" stroke={INK} strokeWidth={1} opacity={0.35} />)}
      {POOLS.map(([[x, y], rx, ry], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={def.url('rlyeh-pool')} stroke={SLIME} strokeWidth={1} />
          {[0, 1, 2].map((j) => <circle key={j} cx={num(x + (noise(k * 5 + j + 1090) - 0.5) * rx * 1.4)} cy={num(y + (noise(k * 5 + j + 1095) - 0.5) * ry)} r={0.5} fill="#F2F6FF" opacity={0.7} />)}
          {aligned > 0 && <ellipse cx={x - rx * 0.2} cy={y} rx={rx * 0.3} ry={0.6} fill={ichor.core} opacity={0.4 * (aligned / 7)} className="rlyeh-throb" />}
        </g>
      ))}
      {cracks.map((d, k) => (
        <g key={k} className={k === cracks.length - 1 ? fresh(k + 3, n) : undefined}>
          <path d={d} fill="none" stroke={INK} strokeWidth={1.2} />
          {n < STEPS && <path d={d} fill="none" stroke={ichor.life} strokeWidth={0.4} opacity={glow * 0.6} />}
        </g>
      ))}
      {SHELLS.map(([[x, y], r, rot], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(rot)})`}>
          <path d={`M${num(-r)} 0Q0 ${num(-r * 1.6)} ${num(r)} 0Z`} fill="#8A8A78" stroke={INK} strokeWidth={0.3} />
          <path d={`M0 0L${num(-r * 0.5)} ${num(-r * 0.8)}M0 0V${num(-r)}M0 0L${num(r * 0.5)} ${num(-r * 0.8)}`} stroke={INK} strokeWidth={0.25} />
        </g>
      ))}
      {STARFISH.map(([p, r, rot], k) => <path key={k} d={star5(p, r)} transform={`rotate(${rot} ${pt(p)})`} fill="#8A4A3A" stroke={INK} strokeWidth={0.4} />)}
      {FISH.map(([[x, y], len, rot], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <path d={`M${-len} 0Q0 ${num(-len * 0.45)} ${len} 0Q0 ${num(len * 0.4)} ${-len} 0ZM${len} 0l${num(len * 0.4)} ${num(-len * 0.3)}v${num(len * 0.6)}Z`} fill="#5E6A6A" stroke={INK} strokeWidth={0.4} />
          <circle cx={num(-len * 0.6)} cy={-0.6} r={1} fill="#E8E8E0" />
          <path d={`M${num(-len * 0.3)} -2v4M0 -2.4v4.8M${num(len * 0.3)} -2v4`} stroke={INK} strokeWidth={0.3} opacity={0.6} />
        </g>
      ))}
      {/* O bote do Alert, encalhado de lado, com os remos largados e a amarra na lama. */}
      <g transform="translate(28 300) rotate(-12)">
        <path d="M-30 0Q-26 10 0 12Q26 10 32 -2Q0 2 -30 0Z" fill="#3A2E22" stroke={INK} strokeWidth={0.6} />
        <path d="M-30 0Q0 2 32 -2" fill="none" stroke="#6E5A40" strokeWidth={1} />
        <path d="M-22 2v8M-8 2.6v9M6 2.4v9M20 0.6v8" stroke={INK} strokeWidth={0.5} opacity={0.6} />
        <path d="M-10 -4L30 -16M0 4L44 -4" stroke="#6E5A40" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M30 -16l6 -2l1 3l-6 2ZM44 -4l7 -1v3l-7 1Z" fill="#6E5A40" />
      </g>
      <path d="M58 304Q90 312 120 306Q150 300 170 310" fill="none" stroke="#8A7A5A" strokeWidth={0.9} strokeDasharray="2 1" />
      {/* O mar subindo: os lençóis rasos com a franja de espuma que avança e recua. */}
      {tide > 0 && (
        <g>
          <rect y={330 - tide} width={W} height={tide} fill={def.url('rlyeh-flood')} />
          {WASH.map(([x, d], k) => (
            <g key={k} className="rlyeh-wash" style={vars({ '--d': `${-d}s` })}>
              <path d={`M${x - 120} ${330 - tide}q60 -3 120 0t120 0`} fill="none" stroke="#C8D8D0" strokeWidth={1} opacity={0.5} />
            </g>
          ))}
        </g>
      )}
    </g>
  )
}

/*
 * Respiros de gás na lama: um estoura em cada degrau de VENTS, abrindo a cratera de bordas de lodo que dali em diante
 * borbulha e solta o gás verde, que sobe e se espalha.
 */
const VENTS: [Pt, number][] = [[[120, 300], 3], [[402, 296], 8], [[250, 302], 13], [[612, 300], 18], [[520, 306], 23]]

function Vents({ n, ichor }: { n: number; ichor: Ichor }) {
  const def = useDef()
  return (
    <g>
      {VENTS.filter(([, from]) => gone(from, n)).map(([[x, y], from], k) => (
        <g key={k} className={fresh(from, n)}>
          <ellipse cx={x} cy={y} rx={10} ry={3} fill={INK} />
          <path d={`M${x - 11} ${y}q4 -5 11 -4q7 -1 11 4`} fill="none" stroke={SLIME} strokeWidth={2} />
          <ellipse cx={x} cy={y - 0.4} rx={5} ry={1.2} fill={ichor.life} opacity={0.5} className="rlyeh-throb" />
          {!STILL && n < STEPS && [0, 1, 2].map((j) => <circle key={j} className="rlyeh-gas" cx={x} cy={y - 2} r={4} fill={def.url('rlyeh-gas')} style={vars({ '--d': `${num(-j * 1.2 - k * 0.4)}s`, '--dx': `${num((noise(k * 3 + j + 1100) - 0.5) * 40)}px` })} />)}
          {from === n && !STILL && <ellipse className="rlyeh-splash" cx={x} cy={y - 10} rx={18} ry={20} fill={def.url('rlyeh-gas')} />}
        </g>
      ))}
    </g>
  )
}

// --- Portais, caranguejos e o que cai ---

/*
 * Os portais do meio, entre a cidade ao longe e a tumba: trílitos ciclópicos, dois esteios e a verga, cada um tombado
 * para um lado e com a verga atravessada num ângulo que não fecha; por dentro, o céu. Um desaba no GATE_FALL; do
 * STARS_FROM em diante, as vergas acendem os glifos a cada pulso do alinhamento.
 */
const GATE_FALL = 15
const GATES: { x: number; w: number; h: number; tilt: number; seed: number; from: number }[] = [
  { x: 120, w: 46, h: 78, tilt: -6, seed: 1110, from: 0 },
  { x: 236, w: 38, h: 64, tilt: 8, seed: 1120, from: GATE_FALL },
  { x: 610, w: 50, h: 86, tilt: 4, seed: 1130, from: 0 },
]

function Gates({ n, ichor, glow }: { n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  return (
    <g opacity={0.85}>
      {GATES.map(({ x, w, h, tilt, seed, from }, k) => {
        const fell = gone(from, n)
        const y = BASE + 40
        return (
          <g key={k} className={fell && from === n ? 'rlyeh-collapse' : undefined} transform={`rotate(${tilt} ${x} ${y})`}>
            {!fell ? (
              <g>
                <path d={`M${x - w / 2} ${y}L${x - w / 2 + 2} ${y - h}L${x - w / 2 + 12} ${y - h}L${x - w / 2 + 11} ${y}Z`} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
                <path d={`M${x + w / 2 - 10} ${y}L${x + w / 2 - 12} ${y - h + 4}L${x + w / 2} ${y - h + 2}L${x + w / 2 + 1} ${y}Z`} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
                <path d={`M${x - w / 2 - 6} ${y - h + 2}L${x + w / 2 + 8} ${y - h - 6}L${x + w / 2 + 8} ${y - h + 4}L${x - w / 2 - 6} ${y - h + 10}Z`} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
                <path d={frieze([x - w / 2, y - h - 1], 5, 6, [w / 5, -1.6], seed)} fill="none" stroke={n >= STARS_FROM ? ichor.life : INK} strokeWidth={0.5} opacity={n >= STARS_FROM ? glow * 0.8 : 0.6} className={n >= STARS_FROM ? 'rlyeh-throb' : undefined} />
              </g>
            ) : (
              <g className={fresh(from, n)}>
                <path d={`M${x - w / 2} ${y}L${x - w / 2 + 2} ${y - h * 0.4}L${x - w / 2 + 12} ${y - h * 0.5}L${x - w / 2 + 11} ${y}Z`} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
                <path d={`M${x - w / 2 + 6} ${y - 2}L${x + w / 2 + 14} ${y - 12}L${x + w / 2 + 16} ${y - 4}L${x - w / 2 + 8} ${y + 4}Z`} fill={def.url('rlyeh-far-stone')} stroke={INK} strokeWidth={0.6} />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Caranguejos andando de lado pela lama, de vaivém (rlyeh-scuttle), e que somem nas tocas quando a cidade começa a
 * afundar (TIDE da faixa 3).
 */
const CRABS: [Pt, number, number][] = [[[180, 312], 22, 0], [[456, 318], 30, 1.4], [[640, 314], 18, 2.6]]
const crabLegs = [-1, 1].map((side) => [0, 1, 2].map((k) => `M${side * 2.6} ${k * 1.2 - 0.6}l${side * 2.2} -1.6l${side * 1} 2.6`).join('')).join('')

function Crabs({ s }: { s: number }) {
  if (s >= 3) return null
  return (
    <g>
      {CRABS.map(([[x, y], reach, d], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g className="rlyeh-scuttle" style={vars({ '--dx': `${reach}px`, '--d': `${-d}s` })}>
            <path d={crabLegs} fill="none" stroke="#6A2A1E" strokeWidth={0.6} />
            <ellipse rx={3.4} ry={2.2} fill="#8A3A26" stroke={INK} strokeWidth={0.4} />
            <path d="M-3 -1.6l-2 -2.4l1 -1l1.6 1.4ZM3 -1.6l2 -2.4l-1 -1l-1.6 1.4Z" fill="#8A3A26" stroke={INK} strokeWidth={0.3} />
            <circle cx={-1} cy={-2.2} r={0.5} fill={INK} />
            <circle cx={1} cy={-2.2} r={0.5} fill={INK} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * O que cai a cada golpe: um caco de pedra despenca do alto em algum ponto e quebra no chão, com o pó; no degrau em que
 * algo grande cai, a cidade treme (Over usa SHAKERS).
 */
export const SHAKERS = [4, 7, 9, 13, 14, 15, 16, 19, 20, 22, 23]
const FALLING = Array.from({ length: STEPS }, (_, k): [number, number, number] => [60 + noise(k + 1140) * 560, (noise(k + 1150) - 0.5) * 540, 3 + noise(k + 1160) * 5])

function Falling({ n }: { n: number }) {
  if (STILL || n < 3 || n >= STEPS) return null
  const [x, turn, r] = FALLING[n]
  return (
    <g key={n}>
      <path className="rlyeh-drop" d={`M${num(x - r)} -6L${num(x)} ${num(-6 - r)}L${num(x + r * 1.2)} -4L${num(x + r * 0.2)} ${num(-6 + r)}Z`} fill={STONE} stroke={INK} strokeWidth={0.5} style={vars({ '--turn': `${num(turn)}deg` })} />
      <ellipse className="rlyeh-puff" cx={x} cy={300} rx={14} ry={5} fill="#5A6A5E" />
    </g>
  )
}

// Névoa baixa sobre a lama e ciscos de luz que sobem, na cor do icor; centro, raio e atraso.
const MIST: [Pt, number, number][] = [[[90, 296], 120, 0], [[330, 300], 160, 3], [[560, 294], 140, 6], [[700, 298], 100, 1.5]]
const MOTES = Array.from({ length: 22 }, (_, k): [number, number, number] => [noise(k + 1170) * W, 260 + noise(k + 1180) * 60, noise(k + 1190) * 6])

function Mist({ n, ichor, fog }: { n: number; ichor: Ichor; fog: number }) {
  const def = useDef()
  return (
    <g>
      <g className="rlyeh-fade" style={{ opacity: fog }}>
        {MIST.map(([c, rx, d], k) => <ellipse key={k} className="rlyeh-mist" cx={c[0]} cy={c[1]} rx={rx} ry={rx * 0.16} fill={def.url('rlyeh-mist')} style={vars({ '--d': `${-d}s` })} />)}
      </g>
      {!STILL && n < STEPS && MOTES.map(([x, y, d], k) => <circle key={k} className="rlyeh-mote" cx={num(x)} cy={num(y)} r={0.8 + (k % 3) * 0.3} fill={ichor.core} style={vars({ '--d': `${num(-d)}s` })} />)}
    </g>
  )
}

/*
 * Ao acordar, a porta da tumba estoura aberta: o clarão do icor no vão, a onda que corre pelo chão e os jorros de baba
 * para os lados, enquanto ele se espreme para fora.
 */
function Burst({ ichor }: { ichor: Ichor }) {
  const def = useDef()
  if (STILL) return null
  return (
    <g className="rlyeh-wake">
      <ellipse className="rlyeh-door-flash" cx={390} cy={200} rx={70} ry={90} fill={def.url('rlyeh-door-glow')} />
      <ellipse className="rlyeh-shock" cx={390} cy={290} rx={90} ry={10} fill="none" stroke={ichor.life} strokeWidth={2} />
      {Array.from({ length: 12 }, (_, k) => (
        <circle key={k} className="rlyeh-spew" cx={390} cy={240} r={2 + (k % 3)} fill={k % 2 ? ichor.life : '#2A4A1A'} style={vars({ '--dx': `${num(Math.cos((k / 12) * Math.PI) * 90 * (k % 2 ? 1 : -1))}px`, '--dy': `${num(30 + noise(k + 1200) * 40)}px`, '--d': `${num(0.4 + noise(k + 1210) * 0.4)}s` })} />
      ))}
    </g>
  )
}

// --- As grandes imagens de pedra ---

/*
 * As grandes imagens de pedra da cidade: duas cabeças colossais meio enterradas na lama, do mesmo feitio do dragão (o
 * crânio bulboso de polvo inclinado e a barba de tentáculos de pedra descendo até o chão), com as órbitas em fenda que
 * acendem na luz do icor. A da esquerda racha a cara no STATUE_CRACK e perde um tentáculo; a da direita tomba de lado e
 * afunda no STATUE_FALL.
 */
const STATUE_CRACK = 6
const STATUE_FALL = 21
type Statue = { at: Pt; k: number; flip: boolean }
const STATUES: Statue[] = [{ at: [150, 286], k: 0.9, flip: false }, { at: [470, 290], k: 0.75, flip: true }]
// A cabeça, com o queixo em (0, 0): o crânio inclinado para a frente, a órbita e os tentáculos de pedra da barba.
const STATUE_HEAD = 'M-28 -18Q-34 -52 -12 -74Q14 -92 38 -76Q56 -60 50 -34Q46 -16 32 -8Q10 -2 -28 -18Z'
const STATUE_WRINKLES = 'M-20 -50Q0 -66 30 -60M-16 -36Q4 -50 36 -44M-8 -24Q12 -34 40 -28'
const STATUE_EYE = 'M-14 -30Q-6 -36 4 -32Q-4 -28 -14 -30Z'
const STATUE_FEELERS = [-24, -16, -8, 0, 8].map((x, k) => `M${x} ${-14 + k}q${-3 + (k % 2) * 6} 8 ${-2 + k} 14q-2 4 1 6`).join('')
const STATUE_CRACK_PATH = crack([-4, -84], [6, -10], 6, 5, 1220)

function Statues({ n, ichor, glow }: { n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  return (
    <g>
      {STATUES.map(({ at: [x, y], k, flip }, j) => {
        const fell = j === 1 && gone(STATUE_FALL, n)
        const cracked = j === 0 && gone(STATUE_CRACK, n)
        return (
          <g key={j} transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
            <g className={fell && STATUE_FALL === n ? 'rlyeh-collapse' : undefined} style={fell ? vars({ rotate: '-38deg', translate: '-10px 28px', transformOrigin: '0px 0px' }) : undefined}>
              <path d={STATUE_HEAD} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={1} />
              <path d={STATUE_WRINKLES} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.6} />
              <path d={STATUE_WRINKLES} fill="none" stroke={STONE_LIT} strokeWidth={0.5} opacity={0.35} transform="translate(0 -1.2)" />
              <path d={STATUE_EYE} fill={INK} />
              <path className="rlyeh-throb" d={STATUE_EYE} fill={ichor.life} opacity={glow * 0.7} transform="scale(0.7) translate(-2 -12)" style={vars({ '--d': `${-j * 1.3}s` })} />
              <path d={cracked ? STATUE_FEELERS.split('M').slice(0, 4).join('M') : STATUE_FEELERS} fill="none" stroke={STONE_DARK} strokeWidth={6} strokeLinecap="round" />
              <path d={cracked ? STATUE_FEELERS.split('M').slice(0, 4).join('M') : STATUE_FEELERS} fill="none" stroke={STONE} strokeWidth={4.4} strokeLinecap="round" />
              <path d={cracked ? STATUE_FEELERS.split('M').slice(0, 4).join('M') : STATUE_FEELERS} fill="none" stroke={STONE_LIT} strokeWidth={0.8} strokeLinecap="round" opacity={0.35} transform="translate(-1 -0.6)" />
              <path d="M-30 -40Q-20 -30 -26 -18M44 -50Q50 -40 46 -30" fill="none" stroke={SLIME} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
              {cracked && (
                <g className={fresh(STATUE_CRACK, n)}>
                  <path d={STATUE_CRACK_PATH} fill="none" stroke={INK} strokeWidth={2.4} />
                  <path d={STATUE_CRACK_PATH} fill="none" stroke={ichor.life} strokeWidth={0.7} opacity={glow} />
                  {/* O tentáculo de pedra que caiu, deitado ao pé. */}
                  <path d="M10 6q10 -2 18 2q6 3 12 0" fill="none" stroke={STONE} strokeWidth={4.4} strokeLinecap="round" />
                </g>
              )}
            </g>
            <path d="M-46 0Q0 -6 56 0Q0 8 -46 0Z" fill={MUD} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Estelas à beira d'água, com a fórmula do culto em glifos descendo a face (Ph'nglui mglw'nafh...); do STARS_FROM em
 * diante os glifos acendem, e uma estela tomba a cada STELA_FALL.
 */
const STELAE: [number, number, number, number][] = [[70, 56, -4, 10], [356, 48, 5, 18], [652, 60, 3, 0]]

function Stelae({ n, ichor, glow }: { n: number; ichor: Ichor; glow: number }) {
  const def = useDef()
  return (
    <g>
      {STELAE.map(([x, h, tilt, from], k) => {
        const fell = gone(from, n)
        return (
          <g key={k} className={fell && from === n ? 'rlyeh-topple' : undefined} style={vars({ rotate: `${fell ? 82 : tilt}deg`, transformOrigin: `${x}px 300px`, '--a': '82deg' })}>
            <path d={`M${x - 7} 300L${x - 6} ${300 - h}Q${x} ${296 - h - 6} ${x + 7} ${300 - h}L${x + 8} 300Z`} fill={def.url('rlyeh-stone')} stroke={INK} strokeWidth={0.7} />
            <path d={frieze([x - 4, 304 - h], Math.floor(h / 9), 8, [0, 8.4], 1230 + k * 40)} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.75} />
            {n >= STARS_FROM && n < STEPS && <path className="rlyeh-throb" d={frieze([x - 4, 304 - h], Math.floor(h / 9), 8, [0, 8.4], 1230 + k * 40)} fill="none" stroke={ichor.life} strokeWidth={0.5} opacity={glow} style={vars({ '--d': `${-k * 0.5}s` })} />}
            <path d={`M${x - 6} 292Q${x} 288 ${x + 8} 292`} fill="none" stroke={SLIME} strokeWidth={3} opacity={0.7} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Anêmonas nas poças: tufos de tentáculos curtos que se abrem e fecham (rlyeh-anemone), pálidos e meio acesos; fecham
 * de vez quando o vazio chega.
 */
const ANEMONES: Pt[] = [[78, 304], [102, 307], [410, 302], [432, 305], [600, 310]]
const ANEMONE = Array.from({ length: 9 }, (_, k) => {
  const a = -Math.PI * (0.1 + (k / 8) * 0.8)
  return `M0 0q${num(Math.cos(a) * 2)} ${num(Math.sin(a) * 3)} ${num(Math.cos(a) * 4.4)} ${num(Math.sin(a) * 4.4)}`
}).join('')

function Anemones({ n, ichor }: { n: number; ichor: Ichor }) {
  const shut = n >= VOID_FROM
  return (
    <g>
      {ANEMONES.map(([x, y], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g className={shut ? undefined : 'rlyeh-anemone'} style={shut ? vars({ scale: '0.3 0.4' }) : vars({ '--d': `${num(-noise(k + 1260) * 3)}s` })}>
            <path d={ANEMONE} fill="none" stroke="#C8A8B8" strokeWidth={0.8} strokeLinecap="round" />
            <path d={ANEMONE} fill="none" stroke={ichor.life} strokeWidth={0.3} opacity={0.6} strokeLinecap="round" />
          </g>
          <ellipse rx={2.2} ry={1} fill="#7A4A5A" />
        </g>
      ))}
    </g>
  )
}

/*
 * Os rasgos do céu, do VOID_FROM em diante: o vazio come o céu em fendas compridas de borda acesa, uma a mais por
 * degrau, que se alargam devagar; por dentro, o negro sem fundo com as estrelas erradas.
 */
const RIFTS: [Pt, Pt, number][] = [[[60, 30], [200, 60], 1290], [[520, 50], [660, 18], 1300], [[260, 110], [380, 80], 1310], [[600, 120], [500, 140], 1320], [[30, 100], [120, 140], 1330]]
const rift = ([a, b, seed]: [Pt, Pt, number], w: number) => {
  const pts = samples(8).map((u, j) => add(mid(a, b, u), j === 0 || j === 8 ? [0, 0] : jitter(seed + j, 10)))
  const side = (d: number) => pts.map((p, j) => pt(add(p, [0, d * w * Math.sin((j / 8) * Math.PI)])))
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}

function SkyRifts({ n, ichor }: { n: number; ichor: Ichor }) {
  const def = useDef()
  if (n < VOID_FROM || n >= STEPS) return null
  return (
    <g>
      {RIFTS.slice(0, n - VOID_FROM + 1).map((r, k) => {
        const w = 3 + (n - VOID_FROM - k) * 1.6
        return (
          <g key={k} className={VOID_FROM + k === n ? 'rlyeh-glow-in' : undefined}>
            <path d={rift(r, w + 2)} fill={ichor.life} opacity={0.35} />
            <path d={rift(r, w)} fill={def.url('rlyeh-void')} stroke={ichor.core} strokeWidth={0.5} />
            {[0.3, 0.5, 0.7].map((u) => <circle key={u} cx={num(mid(r[0], r[1], u)[0])} cy={num(mid(r[0], r[1], u)[1])} r={0.6} fill="#FFE8E0" />)}
          </g>
        )
      })}
    </g>
  )
}

// Ondas batendo nos blocos da beira, com o borrifo que sobe e cai: ponto e atraso.
const SPRAY: [Pt, number][] = [[[24, 288], 0], [[250, 286], 1.3], [[480, 290], 2.2], [[668, 288], 0.7]]

function Spray({ s }: { s: number }) {
  const def = useDef()
  if (STILL) return null
  return (
    <g>
      {SPRAY.map(([[x, y], d], k) => (
        <g key={k}>
          {[0, 1, 2].map((j) => <circle key={j} className="rlyeh-spray" cx={x + (j - 1) * 5} cy={y} r={3 + j} fill={def.url('rlyeh-spray')} style={vars({ '--d': `${num(-d - j * 0.15)}s`, '--dy': `${-14 - s * 6 - j * 4}px` })} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * Derrotado, onde a cidade afundou: os anéis de espuma que se abrem no mar, as bolhas grandes estourando e os destroços
 * boiando (tábuas, algas e o limo).
 */
const WHIRL: [Pt, number, number][] = [[[430, HORIZON + 14], 120, 0], [[300, HORIZON + 30], 80, 1.4], [[560, HORIZON + 24], 90, 2.6]]
const FLOTSAM: [Pt, number][] = [[[220, HORIZON + 40], -6], [[380, HORIZON + 60], 10], [[520, HORIZON + 52], -14], [[620, HORIZON + 70], 4]]

function Whirl() {
  return (
    <g>
      {WHIRL.map(([[x, y], r, d], k) => (
        <g key={k}>
          {[0, 1, 2].map((j) => <ellipse key={j} className="rlyeh-whirl" cx={x} cy={y} rx={r * (0.4 + j * 0.3)} ry={r * (0.05 + j * 0.03)} fill="none" stroke="#C8D8D0" strokeWidth={0.8} style={vars({ '--d': `${num(-d - j * 0.9)}s` })} />)}
        </g>
      ))}
      {FLOTSAM.map(([[x, y], rot], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${rot})`}>
          <g className="rlyeh-rock">
            <path d="M-10 0h20v2h-20Z" fill="#3A2E22" stroke={INK} strokeWidth={0.3} />
            <path d="M-6 2q2 4 -1 7M4 2q-1 3 2 6" fill="none" stroke="#2A4220" strokeWidth={1} />
          </g>
        </g>
      ))}
    </g>
  )
}

function RlyehDefs({ ichor }: { ichor: Ichor }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('rlyeh-sky')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#03050A" />
        <stop offset=".5" stopColor="#0A1418" />
        <stop offset=".85" stopColor="#14241E" />
        <stop offset="1" stopColor="#24382C" />
      </linearGradient>
      <radialGradient id={def.id('rlyeh-sky-glow')} cx=".66" cy=".1" r=".7">
        <stop offset="0" stopColor={ichor.life} stopOpacity={0.4} />
        <stop offset=".5" stopColor={ichor.deep} stopOpacity={0.2} />
        <stop offset="1" stopColor={ichor.deep} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('rlyeh-milky')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8A9AB8" stopOpacity={0} />
        <stop offset=".5" stopColor="#B8C4D8" stopOpacity={0.35} />
        <stop offset="1" stopColor="#8A9AB8" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('rlyeh-moon-halo')}>
        <stop offset=".35" stopColor="#C8E0A8" stopOpacity={0.5} />
        <stop offset=".6" stopColor="#6E9A5A" stopOpacity={0.2} />
        <stop offset="1" stopColor="#2A4A2A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('rlyeh-miasma')}>
        <stop offset="0" stopColor="#4A6A3A" stopOpacity={0.45} />
        <stop offset="1" stopColor="#2A3A22" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('rlyeh-aurora')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={ichor.core} stopOpacity={0} />
        <stop offset=".3" stopColor={ichor.life} stopOpacity={0.35} />
        <stop offset="1" stopColor={ichor.deep} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('rlyeh-star-glow')}>
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.8} />
        <stop offset=".3" stopColor={ichor.life} stopOpacity={0.35} />
        <stop offset="1" stopColor={ichor.deep} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('rlyeh-glint')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#D8DCC4" stopOpacity={0} />
        <stop offset=".5" stopColor="#D8DCC4" />
        <stop offset="1" stopColor="#D8DCC4" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-sea')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24342E" />
        <stop offset=".3" stopColor="#14201C" />
        <stop offset="1" stopColor="#060A08" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-beam-sea')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={ichor.life} stopOpacity={0.6} />
        <stop offset="1" stopColor={ichor.life} stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-beam')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={ichor.core} stopOpacity={0} />
        <stop offset=".4" stopColor={ichor.core} stopOpacity={0.35} />
        <stop offset="1" stopColor={ichor.life} stopOpacity={0.55} />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-far-stone')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2E3E36" />
        <stop offset=".5" stopColor="#1A2620" />
        <stop offset="1" stopColor="#0C1210" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-crown')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#5A7062" />
        <stop offset=".5" stopColor="#2E3E36" />
        <stop offset="1" stopColor="#101814" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-stone')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4E6656" />
        <stop offset=".4" stopColor={STONE} />
        <stop offset="1" stopColor={STONE_DARK} />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-stone-dark')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2A3830" />
        <stop offset="1" stopColor="#080C0A" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-cap')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7A967E" />
        <stop offset="1" stopColor="#3A4C40" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-slab')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#5A7262" />
        <stop offset=".55" stopColor="#34463A" />
        <stop offset="1" stopColor="#18221C" />
      </linearGradient>
      <radialGradient id={def.id('rlyeh-void')} cx=".5" cy=".6" r=".7">
        <stop offset="0" stopColor={ichor.deep} />
        <stop offset=".6" stopColor="#020308" />
        <stop offset="1" stopColor="#000000" />
      </radialGradient>
      <radialGradient id={def.id('rlyeh-door-glow')}>
        <stop offset="0" stopColor={ichor.core} stopOpacity={0.8} />
        <stop offset=".4" stopColor={ichor.life} stopOpacity={0.45} />
        <stop offset="1" stopColor={ichor.deep} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('rlyeh-dust')}>
        <stop offset="0" stopColor="#7A8A7E" stopOpacity={0.7} />
        <stop offset="1" stopColor="#4A5A4E" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('rlyeh-spray')}>
        <stop offset="0" stopColor="#E0ECE6" stopOpacity={0.7} />
        <stop offset="1" stopColor="#A8B8B0" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('rlyeh-mud')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3424" />
        <stop offset=".3" stopColor={MUD} />
        <stop offset="1" stopColor="#080A06" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-pool')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0A1418" />
        <stop offset="1" stopColor="#24342E" />
      </linearGradient>
      <linearGradient id={def.id('rlyeh-flood')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A524A" stopOpacity={0.75} />
        <stop offset="1" stopColor="#0A1412" stopOpacity={0.9} />
      </linearGradient>
      <radialGradient id={def.id('rlyeh-gas')}>
        <stop offset="0" stopColor={ichor.life} stopOpacity={0.4} />
        <stop offset=".6" stopColor="#4A6A3A" stopOpacity={0.2} />
        <stop offset="1" stopColor="#2A3A22" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('rlyeh-mist')}>
        <stop offset="0" stopColor="#8AA090" stopOpacity={0.45} />
        <stop offset="1" stopColor="#4A5A4E" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

/**
 * R'lyeh (ver o topo): s é a faixa de vida do Dragon, speed a velocidade do chão (0 parado), n o degrau de dano do
 * dragão cósmico (0 a 24); na isca, o pântano a cobre; ao acordar (wake), a porta da tumba estoura aberta.
 */
export function Rlyeh({ s, speed, n, wake = false }: { s: number; speed: number; n: number; wake?: boolean }) {
  const lost = n >= STEPS
  const ichor = ichorOf(Math.min(n, STEPS - 1))
  const light = LIGHT[s]
  const glow = lost ? 0.1 : light
  const open = wake || n >= 3
  const aligned = ALIGN.filter(({ from }) => !gone(from, n)).length
  const tide = lost ? TIDE[4] : Math.max(0, n - 3) * 0.6 + TIDE[s]
  const fog = lost ? 0.25 : Math.min(0.85, 0.3 + n * 0.022)
  return (
    <svg overflow="hidden">
      <RlyehDefs ichor={ichor} />
      <Sky n={n} light={light} ichor={ichor} lost={lost} />
      <SkyRifts n={n} ichor={ichor} />
      <Meteor n={n} />
      <Sea n={n} ichor={ichor} lost={lost} />
      <Lurkers n={n} ichor={ichor} />
      <Birds n={n} />
      <Yacht n={n} ichor={ichor} />
      {lost && <Whirl />}
      <Layer speed={speed} factor={0.05}>
        <Skyline n={n} ichor={ichor} glow={glow} lost={lost} />
        <Watchers n={n} ichor={ichor} />
      </Layer>
      <Layer speed={speed} factor={0.1}>
        <g className={lost ? 'rlyeh-sink' : undefined}>
          <Gates n={n} ichor={ichor} glow={glow} />
        </g>
      </Layer>
      <Layer speed={speed} factor={0.2}>
        <g className={lost ? 'rlyeh-sink deep' : undefined}>
          <Stair glow={glow} ichor={ichor} />
          <Tomb n={n} ichor={ichor} glow={glow} open={open} wake={wake} />
          <Angle n={n} ichor={ichor} glow={glow} />
          <StarMap n={n} ichor={ichor} />
          <Barnacles on="tomb" />
          <Seal ichor={ichor} aligned={lost ? 0 : aligned} />
          <Kelp n={n} />
          <Glisten />
          <Crew n={n} />
        </g>
        <Trickle n={n} />
        {wake && <Burst ichor={ichor} />}
      </Layer>
      <Layer speed={speed} factor={0.4}>
        <g className={lost ? 'rlyeh-sink deep' : undefined}>
          <Statues n={n} ichor={ichor} glow={glow} />
          <Blocks n={n} ichor={ichor} glow={glow} />
          <Barnacles on="blocks" />
        </g>
      </Layer>
      <Layer speed={speed} factor={1}>
        <Shore n={n} ichor={ichor} glow={glow} tide={tide} aligned={lost ? 0 : aligned} />
        <Breakers tide={tide} />
        <Plankton n={n} ichor={ichor} tide={tide} />
        <Stelae n={n} ichor={ichor} glow={glow} />
        <Anemones n={n} ichor={ichor} />
        <Crabs s={s} />
        <Vents n={n} ichor={ichor} />
        <Spray s={s} />
      </Layer>
      <Falling n={n} />
      <Mist n={n} ichor={ichor} fog={fog} />
    </svg>
  )
}

// --- Os que estão vendo ---

/*
 * A tripulação de Johansen, miúda na encosta, fugindo para o bote: cada marinheiro corre (rlyeh-run, o corpo e as
 * pernas em tesoura) e some num degrau (gone), um a cada três; Parker, o primeiro, some na quina do ângulo. Do degrau 18
 * em diante não resta nenhum.
 */
const CREW: [Pt, number, number][] = [[[600, 262], 3, 0.9], [[268, 276], 6, 1], [[214, 280], 9, 0.95], [[150, 284], 12, 1.05], [[96, 288], 15, 1], [[74, 290], 18, 0.9]]
const SAILOR_BODY = 'M0 -9q1.4 0 1.6 1.6q0 1.6 -1.6 1.8q-1.6 -0.2 -1.6 -1.8q0.2 -1.6 1.6 -1.6ZM-1.6 -5.4h3.2l0.6 5h-4.4Z'

function Crew({ n }: { n: number }) {
  return (
    <g>
      {CREW.map(([[x, y], from, k], j) => {
        if (gone(from, n)) return null
        return (
          <g key={j} transform={`translate(${x} ${y}) scale(${k})`}>
            <g className={STILL ? undefined : 'rlyeh-run'} style={vars({ '--d': `${-j * 0.13}s` })}>
              <path d={SAILOR_BODY} fill="#1A1E20" />
              <path d="M-1 -0.6l-2 4M1 -0.6l2 4" stroke="#1A1E20" strokeWidth={1.1} strokeLinecap="round" className={STILL ? undefined : 'rlyeh-legs'} />
              <path d="M-1.4 -5l-2.4 3M1.4 -5l2.6 -2" stroke="#1A1E20" strokeWidth={0.9} strokeLinecap="round" />
              <path d="M-1.8 -9.4h3.6v-0.8h-3.6Z" fill="#2E3A44" />
            </g>
          </g>
        )
      })}
    </g>
  )
}

/*
 * Olhos nas frestas das torres e dos portais, do STARS_FROM em diante: pares de pontos acesos que aparecem, piscam e
 * somem, a cada degrau mais (as coisas lá dentro acordando com ele).
 */
const WATCHERS: Pt[] = [[236, 132], [298, 142], [352, 128], [566, 120], [612, 140], [452, 112], [384, 150], [650, 112], [260, 150], [594, 156]]

function Watchers({ n, ichor }: { n: number; ichor: Ichor }) {
  if (n < STARS_FROM || n >= STEPS) return null
  return (
    <g>
      {WATCHERS.slice(0, n - STARS_FROM + 2).map(([x, y], k) => (
        <g key={k} className="rlyeh-blink" style={vars({ '--d': `${num(-noise(k + 1340) * 5)}s`, transformOrigin: `${x}px ${y}px` })}>
          <ellipse cx={x - 1.6} cy={y} rx={0.9} ry={0.5} fill={ichor.core} />
          <ellipse cx={x + 1.6} cy={y} rx={0.9} ry={0.5} fill={ichor.core} />
        </g>
      ))}
    </g>
  )
}

/*
 * O mapa das estrelas entalhado na face do ângulo: o arco das sete estrelas (o mesmo do céu) em furos na pedra, com os
 * raios que descem delas a uma cidade entalhada em baixo. Cada furo acende enquanto a estrela dele está no lugar.
 */
const STAR_MAP: Pt[] = ALIGN.map(({ at: [x, y] }) => [552 + (x - 312) * 0.12, 214 + (y - 19) * 0.6])

function StarMap({ n, ichor }: { n: number; ichor: Ichor }) {
  return (
    <g>
      <path d="M548 206L586 200L588 252L550 256Z" fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
      <path d={`M${STAR_MAP.map(pt).join('L')}`} fill="none" stroke={INK} strokeWidth={0.6} strokeDasharray="1 1.4" />
      <path d="M554 250l4 -10l4 10l3 -14l3 14l4 -8l4 8" fill="none" stroke={INK} strokeWidth={0.8} />
      <path d="M570 222L566 236M570 222L574 236" stroke={INK} strokeWidth={0.4} opacity={0.6} />
      {STAR_MAP.map(([x, y], k) => (
        <g key={k}>
          <circle cx={num(x)} cy={num(y)} r={1.2} fill={INK} />
          {!gone(ALIGN[k].from, n) && <circle className="rlyeh-throb" cx={num(x)} cy={num(y)} r={0.8} fill={ichor.core} style={vars({ '--d': `${-k * 0.3}s` })} />}
        </g>
      ))}
    </g>
  )
}

/*
 * O brilho do limo correndo pela pedra molhada: reflexos compridos que escorrem devagar pelas faces dos pilares, dos
 * blocos e do ângulo (rlyeh-glisten).
 */
const GLISTEN: [Pt, number][] = [[[326, 140], 60], [[346, 180], 40], [[440, 130], 70], [[458, 200], 40], [[556, 160], 50], [[600, 150], 60], [[214, 240], 30], [[490, 236], 36]]

function Glisten() {
  if (STILL) return null
  return (
    <g>
      {GLISTEN.map(([[x, y], len], k) => (
        <path key={k} className="rlyeh-glisten" d={`M${x} ${y}q1 ${num(len * 0.5)} -0.6 ${len}`} fill="none" stroke="#C8E0B8" strokeWidth={0.9} strokeLinecap="round" style={vars({ '--d': `${num(-noise(k + 1350) * 5)}s` })} />
      ))}
    </g>
  )
}

/*
 * A arrebentação na beira da praia: as franjas de espuma que chegam e voltam, cada uma no seu tempo, mais altas quando o
 * mar sobe.
 */
const BREAKERS: [number, number, number][] = [[60, 0, 80], [230, 1.1, 110], [420, 2.4, 90], [600, 0.6, 120]]

function Breakers({ tide }: { tide: number }) {
  if (STILL) return null
  return (
    <g>
      {BREAKERS.map(([x, d, len], k) => (
        <g key={k} className="rlyeh-break" style={vars({ '--d': `${-d}s` })}>
          <path d={`M${x - len / 2} ${num(284 - tide * 0.4)}q${len / 4} -3 ${len / 2} 0t${len / 2} 0`} fill="none" stroke="#C8D8D0" strokeWidth={1.2} opacity={0.6} />
          <path d={`M${x - len / 2 + 8} ${num(286 - tide * 0.4)}q${len / 4} -2 ${len / 2 - 8} 0`} fill="none" stroke="#8AA096" strokeWidth={0.6} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/*
 * Poeira e areia escorrendo das frestas do lintel e dos pilares: no degrau em que algo grande cai (SHAKERS), os fios
 * caem grossos por um tempo; da laje partida (DOOR_SPLIT) em diante, um fio fino não para mais.
 */
const TRICKLES: Pt[] = [[322, 130], [356, 126], [404, 120], [446, 114], [470, 112]]

function Trickle({ n }: { n: number }) {
  if (STILL || n >= STEPS) return null
  const shaken = SHAKERS.includes(n)
  const steady = gone(DOOR_SPLIT, n)
  if (!shaken && !steady) return null
  return (
    <g>
      {TRICKLES.filter((_, k) => shaken || k % 2 === 0).map(([x, y], k) => (
        <g key={k}>
          {[0, 1, 2, 3].map((j) => <circle key={j} className="rlyeh-sift" cx={x + (j % 2) * 0.8} cy={y} r={shaken ? 0.9 : 0.5} fill="#8A9A8A" style={vars({ '--d': `${num(-j * 0.25 - k * 0.4)}s`, '--fall': `${num(286 - y)}px` })} />)}
        </g>
      ))}
    </g>
  )
}

/*
 * O plâncton aceso na arrebentação: pontos de luz na cor do icor, que acendem quando a onda quebra e apagam; some
 * quando o vazio chega.
 */
const PLANKTON = Array.from({ length: 30 }, (_, k): [number, number, number] => [noise(k + 1360) * W, 280 + noise(k + 1370) * 10, noise(k + 1380) * 4])

function Plankton({ n, ichor, tide }: { n: number; ichor: Ichor; tide: number }) {
  if (STILL || n >= VOID_FROM) return null
  return (
    <g>
      {PLANKTON.map(([x, y, d], k) => <circle key={k} className="rlyeh-plankton" cx={num(x)} cy={num(y - tide * 0.4)} r={0.6 + (k % 3) * 0.2} fill={ichor.life} style={vars({ '--d': `${num(-d)}s` })} />)}
    </g>
  )
}

/*
 * O selo no lintel: a estrela de sete pontas entalhada no meio dele, onde a luz do alinhamento bate; acende mais quanto
 * mais estrelas estão no lugar e apaga quando a última sai.
 */
const SEAL: Pt = [392, 112]
const SEAL_PATH = `M${samples(14).slice(0, 14).map((u, k) => pt(add(SEAL, [Math.cos(u * Math.PI * 2 - Math.PI / 2) * (k % 2 ? 3.4 : 8), Math.sin(u * Math.PI * 2 - Math.PI / 2) * (k % 2 ? 3.4 : 8) * 0.7]))).join('L')}Z`

function Seal({ ichor, aligned }: { ichor: Ichor; aligned: number }) {
  return (
    <g>
      <path d={SEAL_PATH} fill={INK} opacity={0.7} transform="translate(0.8 0.8)" />
      <path d={SEAL_PATH} fill={STONE_DARK} stroke={STONE_LIT} strokeWidth={0.4} />
      {aligned > 0 && <path className="rlyeh-throb" d={SEAL_PATH} fill={ichor.core} opacity={aligned / 7} />}
      <circle cx={SEAL[0]} cy={SEAL[1]} r={1.4} fill={INK} />
    </g>
  )
}

/*
 * No degrau em que uma estrela do alinhamento sai do lugar, um risco de luz cruza o céu a partir dela (rlyeh-meteor),
 * como se a ordem do céu se desfizesse.
 */
function Meteor({ n }: { n: number }) {
  const star = ALIGN.find(({ from }) => from === n && n < STEPS)
  if (STILL || star === undefined) return null
  const [x, y] = star.at
  const [dx, dy] = star.drift
  return (
    <g key={n}>
      <path className="rlyeh-meteor" d={`M${x} ${y}l${num(dx * 2.4)} ${num(dy * 2.4)}`} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" pathLength={1} />
      <circle className="rlyeh-door-flash" cx={x} cy={y} r={10} fill="#FFFFFF" opacity={0.6} />
    </g>
  )
}

/*
 * Cracas e conchas grudadas no pé dos blocos, dos pilares e do ângulo, onde o mar batia: cones curtos com a boca
 * escura, em cachos.
 */
const cluster = (spots: Pt[], seed: number) => spots.flatMap(([x, y], k) => Array.from({ length: 4 }, (_, j): [number, number, number] => [x + (noise(seed + k * 7 + j) - 0.5) * 12, y - noise(seed + k * 7 + j + 10) * 6, 1 + noise(seed + k * 7 + j + 20) * 1.2]))
// Nos pilares da tumba e no ângulo, e nos blocos e colunas da frente (cada grupo na sua camada).
const BARNACLES = { tomb: cluster([[322, 262], [344, 266], [436, 262], [462, 264], [552, 266], [640, 268]], 1400), blocks: cluster([[206, 282], [250, 280], [480, 286], [512, 288], [20, 288], [690, 288]], 1440) }

function Barnacles({ on }: { on: keyof typeof BARNACLES }) {
  return (
    <g>
      {BARNACLES[on].map(([x, y, r], k) => (
        <g key={k}>
          <path d={`M${num(x - r)} ${num(y)}L${num(x - r * 0.4)} ${num(y - r * 1.3)}H${num(x + r * 0.4)}L${num(x + r)} ${num(y)}Z`} fill="#7A8270" stroke={INK} strokeWidth={0.3} />
          <ellipse cx={num(x)} cy={num(y - r * 1.3)} rx={num(r * 0.4)} ry={0.4} fill={INK} />
        </g>
      ))}
    </g>
  )
}

/*
 * Pela porta aberta, a descida: os degraus de pedra que afundam no escuro de dentro, cada um mais estreito e apagado,
 * molhados da baba que sobe deles.
 */
const DESCENT = Array.from({ length: 7 }, (_, k): [number, number, number] => [390 + k * 1.2, 260 - k * 9, 34 - k * 4])

function Descent({ ichor, glow }: { ichor: Ichor; glow: number }) {
  return (
    <g>
      {DESCENT.map(([x, y, w], k) => (
        <g key={k} opacity={1 - k * 0.13}>
          <path d={`M${num(x - w)} ${y}h${w * 2}l-2 4h${-w * 2 + 4}Z`} fill={STONE_DARK} stroke={INK} strokeWidth={0.4} />
          <path d={`M${num(x - w)} ${y}h${w * 2}`} stroke={ichor.life} strokeWidth={0.4} opacity={glow * 0.5} />
        </g>
      ))}
    </g>
  )
}
