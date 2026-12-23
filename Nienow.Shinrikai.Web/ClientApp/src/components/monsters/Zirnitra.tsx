import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { blob, noise, num, pt, samples, STILL, type Pt } from '../battle/art'
import { DRAGON, Dragon, SCALES, TAIL_HALF, TAIL_LEN, type DragonEvent, type DragonLook } from './Dragon'
import { MouthCorner } from './parts/MouthCorner'
import { Rethra } from '../scenes/Rethra'

/*
 * Zirnitra (lenda em lore.ts). Desenhado sobre o mesmo dragão europeu
 * (Dragon), com outra aparência: pele negra arroxeada, ventre em brasa escura, membrana cor de sangue, olho e fogo
 * violeta. Por cima, o que o faz demoníaco: chifres de carneiro em espiral atrás dos chifres retos, chifre no focinho,
 * espinhos na sobrancelha, na bochecha e no queixo, fendas de fogo infernal na pele e as runas ᛉᛁᚱᚾᛁᛏᚱᚨ (ZIRNITRA)
 * acesas no flanco.
 *
 * Degraus de dano: vinte e quatro por batalha, para quase todo golpe mudar alguma coisa nele. Do 0 ao 2 ele é a isca,
 * o ídolo no altar, em três fases (ver Shrine); do 3 ao 23 anda, e a cada degrau abre-se um rasgo, apaga-se uma runa do
 * nome ou quebra-se um espinho ou o chifre, enquanto a bruxaria esfria; no 24 (derrota) apaga. Com menos pontos de vida
 * que degraus, um golpe pula degraus e o que eles trazem vem junto.
 */
const STEPS = 24
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair junto com os 87,5% dos outros (3 de 24).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Quanto as fendas, as runas, o peito e o olho ardem no degrau n: na isca, o que vaza pelas rachaduras do bronze
// (nada, boa parte, tudo); andando, esfria de 1 até 0,15; derrotado, apaga.
const glowOf = (n: number) => (n < LURE_STEPS ? [0, 0.65, 1][n] : n >= STEPS ? 0 : 1 - ((n - LURE_STEPS) * 0.85) / (STEPS - 1 - LURE_STEPS))

const BRONZE = '#8A6634'
const BRONZE_DARK = '#4A3418'
const BRONZE_LIGHT = '#D8B070'
const PATINA = '#4E8C74'
const HELL = '#B05CFF'
const HELL_CORE = '#F0D6FF'
const HELL_DEEP = '#5A0F80'
const ICHOR = '#7A1FD0'
const SKIN = ['#2E2833', '#2B2630', '#29242B', '#272226', '#211E21']
// Membrana do canto da boca, vinho-violeta e apagando conforme ele apanha; no ídolo, o canto é todo de bronze.
const LIP_FLESH = ['#6A1E4A', '#62204A', '#5A2246', '#4E2440', '#3E2234']
const IDOL_MOUTH = { skin: BRONZE, flesh: BRONZE_DARK, ink: BRONZE_DARK, shine: BRONZE_LIGHT, wet: BRONZE_LIGHT }

const vars = (v: Record<string, string | number>) => v as CSSProperties
const tone = (n: number) => (n === 0 ? 'o' : 'v')

/*
 * Fendas no couro, cada uma de a até b: uma linha quebrada que desvia para os lados ao acaso (seed), com um galho
 * saindo do meio para um dos lados.
 */
export const cracks = (list: [Pt, Pt, number][]) => list.map(([[ax, ay], [bx, by], seed]) => {
  const [len, n] = [Math.hypot(bx - ax, by - ay), 7]
  const [nx, ny] = [(ay - by) / len, (bx - ax) / len]
  const pts = samples(n).map((u, k): Pt => {
    const off = k === 0 || k === n ? 0 : (noise(seed + k) - 0.5) * len * 0.22
    return [ax + (bx - ax) * u + nx * off, ay + (by - ay) * u + ny * off]
  })
  const [mx, my] = pts[3]
  const side = noise(seed + 20) < 0.5 ? -1 : 1
  const branch: Pt = [mx + ((bx - ax) * 0.25 + nx * side * len * 0.3), my + ((by - ay) * 0.25 + ny * side * len * 0.3)]
  return `M${pts.map(pt).join('L')}M${pt(pts[3])}L${pt([(mx + branch[0]) / 2 + nx * side * 1.5, (my + branch[1]) / 2 + ny * side * 1.5])}L${pt(branch)}`
}).join('')

/** Risco de fogo infernal: o halo largo, o miolo violeta e o fio claro no meio, que pulsam juntos. */
function Seam({ d, glow, w = 1 }: { d: string; glow: number; w?: number }) {
  if (glow === 0) return <path d={d} fill="none" stroke="#120E14" strokeWidth={1.4 * w} strokeLinecap="round" strokeLinejoin="round" />
  return (
    <g opacity={glow}>
      <g className="zirnitra-pulse" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={HELL} strokeWidth={4 * w} opacity={0.25} />
        <path d={d} stroke={HELL} strokeWidth={1.6 * w} />
        <path d={d} stroke={HELL_CORE} strokeWidth={0.6 * w} />
      </g>
    </g>
  )
}

/** Risco entalhado no bronze do ídolo: a sombra do sulco e o fio de luz na borda de baixo. */
function Groove({ d, w = 1 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={BRONZE_DARK} strokeWidth={1.4 * w} />
      <path d={d} stroke={BRONZE_LIGHT} strokeWidth={0.5 * w} opacity={0.6} transform="translate(0.4 0.6)" />
    </g>
  )
}

// No ídolo, o sulco no bronze, com o fogo vazando por ele quando o bronze já racha; vivo, a fenda acesa.
const Mark = ({ d, n, w }: { d: string; n: number; w?: number }) => (n < LURE_STEPS
  ? <g><Groove d={d} w={w} />{n > 0 && <g className="zirnitra-crack-in"><Seam d={d} glow={glowOf(n)} w={w} /></g>}</g>
  : <Seam d={d} glow={glowOf(n)} w={w} />)

/** Fio de icor pendendo de at, esticando e voltando devagar, até a gota; parado na derrota. */
function Drip({ at: [x, y], len, seed, live }: { at: Pt; len: number; seed: number; live: boolean }) {
  const bend = (noise(seed) - 0.5) * 3
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={live ? 'zirnitra-drip' : undefined} style={vars({ '--t': `${num(2.6 + noise(seed + 1) * 2)}s` })}>
        <path d={`M-1.3 -1Q${num(bend - 0.4)} ${num(len * 0.6)} ${num(bend - 0.8)} ${len}A1.2 1.2 0 1 0 ${num(bend + 0.8)} ${len}Q${num(bend + 0.4)} ${num(len * 0.6)} 1.3 -1Z`} fill={ICHOR} />
        <path d={`M-0.4 0Q${num(bend - 0.2)} ${num(len * 0.5)} ${num(bend - 0.3)} ${num(len - 1)}`} fill="none" stroke={HELL_CORE} strokeWidth={0.4} opacity={0.7} />
      </g>
    </g>
  )
}

// Fenda de a até b, larga no meio e fina nas pontas, com a borda rasgada (a largura varia ao acaso de um ponto a
// outro); half é a meia largura no meio.
const slit = ([ax, ay]: Pt, [bx, by]: Pt, half: number, seed: number) => {
  const len = Math.hypot(bx - ax, by - ay)
  const [nx, ny] = [(ay - by) / len, (bx - ax) / len]
  const side = (dir: number) => samples(8).map((u, k): Pt => {
    const w = half * Math.sin(Math.PI * u) ** 1.3 * (0.6 + 0.8 * noise(seed + k + (dir > 0 ? 0 : 20)))
    return [ax + (bx - ax) * u + nx * w * dir, ay + (by - ay) * u + ny * w * dir]
  })
  return `M${side(1).map(pt).join('L')}L${side(-1).reverse().map(pt).join('L')}Z`
}
// Os riscos de um rasgo, cada um um trecho reto "Mx yLx y".
const slashes = (d: string) => [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].map((m): [Pt, Pt] => [[+m[1], +m[2]], [+m[3], +m[4]]])

/*
 * Rasgo de garra: o degrau em que abre (from), os riscos, de onde pende cada fio de icor (com o comprimento) e a meia
 * largura de cada risco (w). Cada risco é uma fenda: a borda escura do couro rasgado, a carne em brasa violeta por
 * dentro, o fio claro no fundo e uma escama solta pendurada na borda de baixo. O fio de icor cresce com o dano; o
 * rasgo do degrau atual entra estourando (zirnitra-tear). Derrotado, a brasa apaga.
 */
type Tear = { from: number; d: string; drips: [Pt, number][]; w?: number }
const tears = (list: Tear[], n: number, seed: number) => list.filter(({ from }) => from <= n).map(({ from, d, drips, w = 1.9 }, k) => {
  const live = n < STEPS
  return (
    <g key={k} className={from === n ? 'zirnitra-tear' : undefined}>
      {slashes(d).map(([a, b], j) => {
        const s = seed + k * 31 + j * 7
        const [tx, ty] = [b[0] - a[0], b[1] - a[1]]
        const len = Math.hypot(tx, ty)
        const flap: Pt = [a[0] + tx * 0.45 + (ty / len) * w * 1.5, a[1] + ty * 0.45 - (tx / len) * w * 1.5]
        return (
          <g key={j}>
            <path d={slit(a, b, w * 1.25, s)} fill="#0A060C" />
            <path className={live ? 'zirnitra-pulse' : undefined} d={slit(a, b, w, s + 40)} fill={live ? 'url(#zirnitra-wound)' : ICHOR} opacity={live ? undefined : 0.45} />
            <path d={slit(a, b, w * 0.22, s + 80)} fill={HELL_CORE} opacity={glowOf(n)} />
            <path d={`M${pt(flap)}l${num(tx * 0.16)} ${num(ty * 0.16)}l${num((-ty / len) * 2.8)} ${num((tx / len) * 2.8)}Z`} fill={SKIN[0]} stroke="#4A3A50" strokeWidth={0.4} />
          </g>
        )
      })}
      {drips.map(([at, len], j) => <Drip key={j} at={at} len={len * (1 + 0.04 * (n - from))} seed={seed + k * 5 + j} live={live} />)}
    </g>
  )
})

/*
 * Bronze descascado na última fase da isca: a placa caiu e mostra a pele negra por baixo, com a borda do bronze
 * partida e o violeta ardendo na emenda.
 */
const Peeled = ({ spots, seed }: { spots: [Pt, number, number][]; seed: number }) => (
  <g className="zirnitra-crack-in">
    {spots.map(([c, rx, ry], k) => (
      <g key={k}>
        <path d={blob(c, rx + 1.6, ry + 1.4, seed + k * 7, 0.7)} fill={BRONZE_DARK} />
        <path d={blob(c, rx, ry, seed + k * 7, 0.7)} fill={SKIN[0]} stroke={HELL} strokeWidth={0.9} className="zirnitra-pulse" />
      </g>
    ))}
  </g>
)

const Patina = ({ spots, seed }: { spots: [Pt, number, number][]; seed: number }) => (
  <g>
    {spots.map(([c, rx, ry], k) => <path key={k} d={blob(c, rx, ry, seed + k * 7, 0.6)} fill={PATINA} opacity={0.45} />)}
    {spots.map(([[x, y], , ry], k) => <path key={`r${k}`} d={`M${x} ${y + ry}q1 6 -1 ${10 + k * 2}`} stroke={PATINA} strokeWidth={1.2} opacity={0.35} fill="none" />)}
  </g>
)

// Espinho deitado para trás, nascendo em (x, y) com o comprimento len e a direção dir (1 para cima, -1 para baixo);
// quebrado, sobra o toco com a ponta partida.
const spike = ([x, y, len]: number[], dir: number, broken: boolean) => {
  const l = broken ? len * 0.35 : len
  const tip = broken ? `L${num(x + l * 0.5)} ${num(y - dir * l * 0.8)}L${num(x + l * 0.2)} ${num(y - dir * l)}` : `Q${num(x + len * 0.15)} ${num(y - dir * len * 0.6)} ${num(x + len * 0.55)} ${num(y - dir * len)}`
  return `M${num(x - 2.4)} ${num(y + dir * 0.6)}${tip}Q${num(x + l * 0.2)} ${num(y - dir * l * 0.3)} ${num(x + 2.6)} ${num(y + dir * 0.4)}Z`
}

// --- Cabeça (nas coordenadas dela, antes de encolher; ver HEAD_FIT) ---

/*
 * Chifre de carneiro: uma espiral que nasce atrás do olho, sobe, dá a volta por trás da cabeça, desce pela bochecha e
 * fecha a ponta para dentro, afinando; os anéis grossos atravessam o chifre e o lado de fora pega a luz. Racha nos
 * degraus RAM_CRACKS e no RAM_BREAK perde a ponta da volta.
 */
const RAM_C: Pt = [300, 98]
const RAM = samples(30).map((u, k) => {
  const a = ((-150 + 350 * u) * Math.PI) / 180
  const r = 22 - 13 * u
  const w = 15 - 11 * u
  const [cx, cy] = [RAM_C[0] + r * Math.cos(a), RAM_C[1] + r * Math.sin(a)]
  // As cristas do chifre: o lado de fora sobe e desce a cada anel.
  const ridge = w / 2 + (k % 2 ? 0.5 + 0.06 * w : 0)
  return { out: [cx + ridge * Math.cos(a), cy + ridge * Math.sin(a)] as Pt, in: [cx - (w / 2) * Math.cos(a), cy - (w / 2) * Math.sin(a)] as Pt, mid: [cx, cy] as Pt, a }
})
const ramOf = (ram: typeof RAM, broken: boolean) => {
  const end = ram[ram.length - 1]
  const jag = broken ? `L${pt([end.mid[0] + Math.sin(end.a) * 2, end.mid[1] - Math.cos(end.a) * 2])}` : ''
  return {
    outline: `M${ram.map((p) => pt(p.out)).join('L')}${jag}L${[...ram].reverse().map((p) => pt(p.in)).join('L')}Z`,
    // A raiz, junto ao crânio, é mais escura e gasta.
    root: `M${ram.slice(0, 8).map((p) => pt(p.out)).join('L')}L${ram.slice(0, 8).reverse().map((p) => pt(p.in)).join('L')}Z`,
    rings: ram.slice(1, -2).filter((_, k) => k % 2 === 0).map((p) => `M${pt(p.out)}Q${pt([p.mid[0] - Math.sin(p.a) * 1.6, p.mid[1] + Math.cos(p.a) * 1.6])} ${pt(p.in)}`).join(''),
    // Sombra no lado de dentro da volta, onde a espiral se encosta nela mesma.
    shade: `M${ram.slice(0, -1).map((p) => pt([p.in[0] + Math.cos(p.a) * 1.6, p.in[1] + Math.sin(p.a) * 1.6])).join('L')}`,
  }
}
const RAM_WHOLE = ramOf(RAM, false)
const RAM_BROKEN = ramOf(RAM.slice(0, 23), true)
const RAM_SHINE = `M${RAM.slice(2, 19).map((p) => pt([p.out[0] - Math.cos(p.a) * 1.2, p.out[1] - Math.sin(p.a) * 1.2])).join('L')}`
const RAM_CRACKS: [number, string][] = [[9, 'M309 80L313 87L310 92L315 99'], [15, 'M288 76L294 80L292 86L297 90']]
const RAM_BREAK = 21

// Espinhos da sobrancelha (base e comprimento) e o degrau em que cada um quebra (0: nunca).
const BROW = [[216, 81, 5, 0], [227, 76.5, 7, 0], [239, 74, 8.5, 18], [251, 75, 9, 0], [262, 78, 7.5, 6]]
// Chifres do focinho; o menor cai no NOSE_LOST.
const NOSE_HORN = 'M153 91Q155 81 161 72Q162 80 171 87Z'
const NOSE_SMALL = 'M176 87.5Q178 80 183 75.5Q183.5 81 188 85.5Z'
const NOSE_LOST = 14
const NOSE_SHINE = 'M155 88Q157 80 160 75M178 85Q180 80 182 77'
// Espinhos de osso na bochecha, saindo por baixo do chifre de carneiro e deitados para trás, como uma gola.
const CHEEK_SPIKES = 'M284 114Q300 117 316 124Q302 123 286 120ZM280 120Q294 126 306 136Q292 131 278 126ZM288 108Q304 108 320 112Q304 113 290 114Z'

// Fendas de fogo na cara: na bochecha, atrás da narina e ao longo da boca, que brilha por dentro.
const HEAD_SEAMS = cracks([[[246, 96], [284, 101], 9001], [[200, 103], [234, 108], 9011], [[166, 96], [190, 99], 9021]])
const MOUTH_GLOW = 'M158 113.5Q206 117.5 256 116.2'
const HEAD_TEARS: Tear[] = [{ from: 19, d: 'M168 90L182 104M176 88L190 101', drips: [[[182, 104], 5]], w: 1.2 }]
const HEAD_PEEL: [Pt, number, number][] = [[[204, 96], 8, 4], [[262, 102], 6, 4]]

// Barba de espinhos sob a mandíbula (base, comprimento e o degrau em que quebra), e a fenda ao longo dela.
const CHIN = [[168, 128, 5, 0], [181, 131, 7, 0], [196, 134.5, 9, 0], [213, 137.5, 11, 12], [231, 139, 12, 0], [249, 138, 10, 22]]
const JAW_SEAM = 'M172 125.5Q212 131 252 130.5'

const EYE: Pt = [233, 86.2]
const EYE_SLIT = 'M220 88 Q229 80.5 244 83.5 Q240 90.5 222 90Z'
const LID_LINE = 'M220.5 88.6 Q232 91 243.5 84.5'
// O olho cansa: pálpebra pela metade a partir deste degrau.
const EYE_HEAVY = 18

function Eye({ n }: { n: number }) {
  if (n === 0 || n === 1) {
    // O ídolo, de olhos fechados no bronze; na segunda fase a pálpebra racha e o violeta vaza pela fresta.
    return (
      <g>
        <path d={EYE_SLIT} fill={BRONZE} />
        <path d={LID_LINE} fill="none" stroke={BRONZE_DARK} strokeWidth={1.3} strokeLinecap="round" />
        {n === 1 && <g className="zirnitra-crack-in"><Seam d={LID_LINE} glow={1} w={0.9} /></g>}
      </g>
    )
  }
  if (n >= STEPS) return null
  return (
    <g className={n === 2 ? 'zirnitra-crack-in' : undefined}>
      <g opacity={n === 2 ? 1 : glowOf(n)}><circle className="zirnitra-pulse" cx={EYE[0]} cy={EYE[1]} r={n === 2 ? 15 : 11} fill="url(#zirnitra-eyeglow)" /></g>
      <ellipse cx={EYE[0]} cy={EYE[1]} rx={5.4} ry={4.1} fill="url(#zirnitra-iris)" />
      <path d={`M${EYE[0] + 1} ${EYE[1] - 3.8}Q${EYE[0] - 0.4} ${EYE[1]} ${EYE[0] + 1} ${EYE[1] + 3.8}Q${EYE[0] + 2.4} ${EYE[1]} ${EYE[0] + 1} ${EYE[1] - 3.8}Z`} fill="#0A020E" />
      <circle cx={231} cy={84.4} r={0.9} fill="#FFF0FF" />
      {n >= EYE_HEAVY && <path d="M220 88 Q229 80.5 244 83.5 Q236 88 220 88Z" fill={SKIN[3]} />}
    </g>
  )
}

function Head({ n, s }: { n: number; s: number }) {
  const idol = n < LURE_STEPS
  const [fill, edge, light] = idol ? ['url(#zirnitra-bronze)', BRONZE_DARK, BRONZE_LIGHT] : ['url(#zirnitra-horn)', '#08060A', '#A89CB8']
  const ram = n >= RAM_BREAK ? RAM_BROKEN : RAM_WHOLE
  return (
    <g>
      <path d={CHEEK_SPIKES} fill={fill} stroke={edge} strokeWidth={0.6} />
      <path d={ram.outline} fill={fill} stroke={edge} strokeWidth={0.8} strokeLinejoin="round" />
      <path d={ram.root} fill="#08060A" opacity={0.3} />
      <path d={ram.shade} fill="none" stroke={idol ? BRONZE_DARK : '#1A1218'} strokeWidth={3} strokeLinejoin="round" opacity={0.6} />
      <path d={ram.rings} fill="none" stroke={idol ? BRONZE_DARK : '#0A080C'} strokeWidth={0.7} opacity={0.75} />
      <path d={RAM_SHINE} fill="none" stroke={light} strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />
      {RAM_CRACKS.filter(([from]) => from <= n).map(([from, d]) => <path key={from} className={from === n ? 'zirnitra-tear' : undefined} d={d} fill="none" stroke="#050406" strokeWidth={1} strokeLinejoin="round" />)}
      <path d={BROW.map(([x, y, len, at]) => spike([x, y, len], 1, at > 0 && at <= n)).join('')} fill={fill} stroke={edge} strokeWidth={0.6} />
      <path d={n < NOSE_LOST ? NOSE_HORN + NOSE_SMALL : NOSE_HORN} fill={fill} stroke={edge} strokeWidth={0.6} />
      <path d={NOSE_SHINE} fill="none" stroke={light} strokeWidth={0.6} opacity={0.5} />
      <Mark d={HEAD_SEAMS} n={n} w={0.8} />
      {/* A primeira runa do nome, gravada na testa; no ídolo é só entalhe até rachar. */}
      <g transform="translate(195 85.5) scale(0.8)"><Mark d={GLYPHS.z} n={n} w={1.1} /></g>
      {/* Brasa violeta na narina, de onde sai a fumaça. */}
      {!idol && n < STEPS && <g opacity={glowOf(n)}><ellipse className="zirnitra-pulse" cx={150.5} cy={94.6} rx={2.2} ry={1.4} fill={HELL} /></g>}
      {n === 2 && <Peeled spots={HEAD_PEEL} seed={9150} />}
      {!idol && n < STEPS && <g opacity={glowOf(n) * 0.6}><path className="zirnitra-pulse" d={MOUTH_GLOW} fill="none" stroke={HELL} strokeWidth={3} strokeLinecap="round" /></g>}
      {tears(HEAD_TEARS, n, 9160)}
      {/* O Dragon pinga sangue vermelho atrás do olho da faixa 2 em diante; aqui ele vira icor, por cima. */}
      {s >= 2 && <path d="M262 92 Q265 104 260 109 Q255 104 262 92Z" fill={ICHOR} stroke={HELL_DEEP} strokeWidth={0.5} />}
      <Eye n={n} />
    </g>
  )
}

function Jaw({ n }: { n: number }) {
  const idol = n < LURE_STEPS
  return (
    <g>
      <path d={CHIN.map(([x, y, len, at]) => spike([x, y, len], -1, at > 0 && at <= n)).join('')} fill={idol ? 'url(#zirnitra-bronze)' : 'url(#zirnitra-horn)'} stroke={idol ? BRONZE_DARK : '#08060A'} strokeWidth={0.6} />
      <Mark d={JAW_SEAM} n={n} w={0.8} />
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

// Runas do nome, cada uma numa caixa de 6 por 12: ᛉ ᛁ ᚱ ᚾ ᛁ ᛏ ᚱ ᚨ.
const GLYPHS: Record<string, string> = {
  z: 'M3 0V12M3 4L0 0M3 4L6 0',
  i: 'M3 0V12',
  r: 'M1 12V0L5 3L1 6L5 12',
  n: 'M3 0V12M1 4L5 8',
  t: 'M3 0V12M0 3L3 0L6 3',
  a: 'M1 12V0L5 3M1 4L5 7',
}
const NAME = [...'zirnitra'].map((c) => GLYPHS[c])
// O nome corre pelo flanco, abaixo da asa, seguindo a curva do corpo; andando, apaga uma letra a cada dois degraus,
// da primeira à última (do 7 ao 21), e a partir do RUNE_SLASH um golpe o atravessa.
const runeOut = (k: number) => 7 + 2 * k
const RUNE_SLASH = 12
const runes = (draw: (d: string, k: number) => ReactNode) => NAME.map((d, k) => {
  const x = 410 + k * 11
  return <g key={k} transform={`translate(${x} ${num(198 + 0.004 * (x - 455) ** 2)}) rotate(${num((x - 455) * 0.12)} 3 6)`}>{draw(d, k)}</g>
})

// Costelas que a brasa do peito acende por dentro do couro, do dorso ao ventre.
const RIBS = [384, 402, 420, 438, 456].map((x, k) => `M${x} ${176 + k}Q${x - 16} ${206 + k} ${x - 6} ${236 - k}`).join('')
// Rede de fendas no couro: no peito, na espádua, no flanco e na anca.
const TORSO_SEAMS = cracks([[[346, 188], [368, 230], 9031], [[384, 222], [410, 236], 9041], [[470, 226], [502, 204], 9051], [[512, 184], [530, 224], 9061], [[428, 230], [456, 235], 9071]])
const NECK_SEAMS = cracks([[[358, 188], [336, 160], 9081], [[322, 152], [304, 126], 9091], [[296, 122], [284, 102], 9101]])
const LIMB_SEAMS = { hind: cracks([[[492, 204], [506, 238], 9111]]), front: cracks([[[364, 198], [372, 228], 9121]]) }
// Espinhos de osso atrás da coxa e na ponta do cotovelo, com o degrau em que cada um quebra (0: nunca).
const LIMB_SPURS: Record<'hind' | 'front', [string, number][]> = {
  hind: [['M518 204Q532 198 540 186Q534 202 524 214Z', 0], ['M512 222Q524 222 532 214Q526 226 516 230Z', 20]],
  front: [['M378 236Q390 232 398 222Q392 238 382 246Z', 0]],
}

// Rasgos, cada um no seu degrau, espalhados para o corpo inteiro ir se abrindo.
const TORSO_TEARS: Tear[] = [
  { from: 5, d: 'M450 192L462 214M458 188L470 210M466 186L476 204', drips: [[[462, 214], 10], [[470, 210], 7]] },
  { from: 8, d: 'M356 184L366 204M364 180L374 198', drips: [[[366, 204], 9]] },
  { from: 11, d: 'M508 212L518 232M516 208L526 226M524 206L532 220', drips: [[[518, 232], 11], [[526, 226], 8]] },
  { from: 14, d: 'M420 222L428 238M428 220L436 236', drips: [[[428, 238], 8]] },
  { from: 17, d: 'M392 170L402 190M400 168L410 186', drips: [[[402, 190], 7]] },
  { from: 20, d: 'M484 176L494 196M492 174L502 192M500 172L508 188', drips: [[[494, 196], 9], [[502, 192], 6]] },
]
const NECK_TEARS: Tear[] = [
  { from: 4, d: 'M294 138L310 156M303 134L319 152', drips: [[[310, 156], 8]] },
  { from: 13, d: 'M330 172L344 190M338 168L352 186', drips: [[[344, 190], 7]] },
]
const LIMB_TEARS: Record<'hind' | 'front', Tear[]> = {
  hind: [{ from: 10, d: 'M500 218L508 236M507 214L515 230', drips: [[[508, 236], 8]], w: 1.6 }],
  front: [{ from: 16, d: 'M368 214L374 232M375 212L380 228', drips: [[[374, 232], 7]], w: 1.6 }],
}

// Canela (k 1) e metatarso (k 2), nas coordenadas de repouso da pata: as fendas e o rasgo que abre na canela.
const SHIN_SEAMS: Record<'hind' | 'front', string[]> = {
  front: ['', cracks([[[371, 252], [362, 278], 9131]]), cracks([[[356, 285], [347, 292], 9141]])],
  hind: ['', cracks([[[474, 254], [502, 268], 9151]]), cracks([[[507, 274], [504, 289], 9161]])],
}
const SHIN_TEARS: Record<'hind' | 'front', Tear[]> = {
  front: [{ from: 13, d: 'M364 256L372 266M361 262L368 272', drips: [[[372, 266], 6]], w: 1.4 }],
  hind: [{ from: 19, d: 'M480 252L488 266M488 252L495 264', drips: [[[488, 266], 6]], w: 1.4 }],
}

/*
 * Cauda, por vértebra (x ao longo do osso, y de cima para a barriga): a fenda de fogo que desce pelo dorso, de uma
 * vértebra à outra e afinando até a lâmina, e os rasgos que abrem nos degraus.
 */
const TAIL_SEAMS = TAIL_LEN.map((len, k) => cracks([[[0, -TAIL_HALF[k] * 0.35], [len, -TAIL_HALF[k + 1] * 0.35], 9400 + k]]))
const TAIL_TEARS: Record<number, Tear[]> = {
  2: [{ from: 6, d: 'M4 -14L13 4M11 -16L20 0', drips: [[[13, 4], 7]], w: 1.6 }],
  5: [{ from: 15, d: 'M3 -9L10 3M9 -10L15 1', drips: [[[10, 3], 6]], w: 1.3 }],
  7: [{ from: 22, d: 'M3 -6L9 2', drips: [[[9, 2], 5]], w: 1 }],
}

// Placas de verdete no bronze do ídolo, onde a chuva escorre, e o bronze que descasca na última fase da isca.
const PATINA_SPOTS: [Pt, number, number][] = [[[378, 170], 10, 5], [[446, 160], 14, 4], [[512, 178], 9, 6], [[402, 232], 12, 4], [[490, 234], 10, 3]]
const NECK_PATINA: [Pt, number, number][] = [[[330, 160], 8, 4], [[300, 128], 6, 3]]
const TORSO_PEEL: [Pt, number, number][] = [[[420, 186], 13, 7], [[488, 210], 10, 7], [[364, 212], 9, 8], [[526, 196], 6, 9]]
const NECK_PEEL: [Pt, number, number][] = [[[322, 166], 8, 5], [[296, 132], 5, 4]]

// Degradês das peças, no começo das defs do Dragon (DragonLook.defs): as asas, desenhadas antes do tronco, já os usam.
const Defs = () => (
  <defs>
    <linearGradient id="zirnitra-horn" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#CFC4B4" />
      <stop offset=".45" stopColor="#7A6E68" />
      <stop offset="1" stopColor="#2A2028" />
    </linearGradient>
    <linearGradient id="zirnitra-bronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={BRONZE_LIGHT} />
      <stop offset=".5" stopColor={BRONZE} />
      <stop offset="1" stopColor={BRONZE_DARK} />
    </linearGradient>
    <radialGradient id="zirnitra-eyeglow">
      <stop offset="0" stopColor={HELL} stopOpacity={0.8} />
      <stop offset=".45" stopColor={HELL} stopOpacity={0.3} />
      <stop offset="1" stopColor={HELL_DEEP} stopOpacity={0} />
    </radialGradient>
    <radialGradient id="zirnitra-iris" cx=".45" cy=".4">
      <stop offset="0" stopColor="#FFE6FF" />
      <stop offset=".45" stopColor="#D24CFF" />
      <stop offset="1" stopColor={HELL_DEEP} />
    </radialGradient>
    <radialGradient id="zirnitra-core" cx=".5" cy=".6">
      <stop offset="0" stopColor="#E06AFF" stopOpacity={0.55} />
      <stop offset=".5" stopColor="#8A1FD0" stopOpacity={0.25} />
      <stop offset="1" stopColor={HELL_DEEP} stopOpacity={0} />
    </radialGradient>
    {/* Sombra da membrana: escura junto ao braço e ao corpo (embaixo, à esquerda da caixa da asa), aberta na ponta. */}
    <linearGradient id="zirnitra-wing-shade" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stopColor="#08040A" stopOpacity={0.55} />
      <stop offset=".55" stopColor="#08040A" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="zirnitra-membrane" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".35" stopColor={HELL} stopOpacity={0} />
      <stop offset="1" stopColor={HELL} stopOpacity={0.3} />
    </linearGradient>
    <linearGradient id="zirnitra-verdigris" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={PATINA} stopOpacity={0.35} />
      <stop offset=".6" stopColor={PATINA} stopOpacity={0} />
    </linearGradient>
    {/* Carne aberta do rasgo: em brasa no fundo, escurecendo para as bordas (o gradiente segue cada fenda). */}
    <radialGradient id="zirnitra-wound" gradientUnits="objectBoundingBox" r=".6">
      <stop offset="0" stopColor={HELL} />
      <stop offset=".55" stopColor={ICHOR} />
      <stop offset="1" stopColor={HELL_DEEP} />
    </radialGradient>
    <radialGradient id="zirnitra-pool">
      <stop offset="0" stopColor={HELL} stopOpacity={0.6} />
      <stop offset=".6" stopColor={ICHOR} stopOpacity={0.4} />
      <stop offset="1" stopColor={HELL_DEEP} stopOpacity={0} />
    </radialGradient>
  </defs>
)

/**
 * Tronco: o fogo do peito pulsando por baixo das escamas, a rede de fendas, as runas do nome e os rasgos que escorrem
 * icor. No ídolo, as fendas e as runas são sulcos no bronze e o verdete escorre das costas; na segunda fase o fogo vaza
 * pelos sulcos, e na terceira o bronze descasca e as runas acendem.
 */
function Torso({ n }: { n: number }) {
  const idol = n < LURE_STEPS
  const glow = glowOf(n)
  return (
    <g>
      {glow > 0 && (
        <g clipPath="url(#dragon-torso-clip)" opacity={glow}>
          <ellipse className="zirnitra-pulse" cx={372} cy={214} rx={44} ry={30} fill="url(#zirnitra-core)" />
        </g>
      )}
      {glow > 0 && (
        <g clipPath="url(#dragon-torso-clip)" opacity={glow * 0.5}>
          <path className="zirnitra-pulse" d={RIBS} fill="none" stroke={HELL} strokeWidth={4} strokeLinecap="round" opacity={0.35} />
        </g>
      )}
      <Mark d={TORSO_SEAMS} n={n} />
      {idol && <Patina spots={PATINA_SPOTS} seed={9100} />}
      {n === 2 && <Peeled spots={TORSO_PEEL} seed={9130} />}
      {runes((d, k) => (idol ? <Mark d={d} n={n} w={0.9} /> : <Seam d={d} glow={n < runeOut(k) ? glow : 0} />))}
      {tears([{ from: RUNE_SLASH, d: 'M404 216L500 194', drips: [], w: 1.1 }], n, 9250)}
      {tears(TORSO_TEARS, n, 9200)}
    </g>
  )
}

function Neck({ n }: { n: number }) {
  return (
    <g>
      <Mark d={NECK_SEAMS} n={n} />
      {n < LURE_STEPS && <Patina spots={NECK_PATINA} seed={9300} />}
      {n === 2 && <Peeled spots={NECK_PEEL} seed={9320} />}
      {tears(NECK_TEARS, n, 9310)}
    </g>
  )
}

function Limb({ kind, n }: { kind: 'front' | 'hind'; n: number }) {
  const idol = n < LURE_STEPS
  return (
    <g>
      <path d={LIMB_SPURS[kind].filter(([, at]) => at === 0 || at > n).map(([d]) => d).join('')} fill={idol ? 'url(#zirnitra-bronze)' : 'url(#zirnitra-horn)'} stroke={idol ? BRONZE_DARK : '#08060A'} strokeWidth={0.6} />
      <Mark d={LIMB_SEAMS[kind]} n={n} />
      {tears(LIMB_TEARS[kind], n, kind === 'hind' ? 9330 : 9340)}
    </g>
  )
}

/**
 * Asa: as nervuras acesas de violeta e o brilho infernal subindo da borda de trás da membrana, seguindo a batida (as
 * formas de id), cada vez mais apagados; a de lá, mais ainda. No ídolo, o verdete escorre da borda de ataque, e as
 * nervuras acendem por baixo do bronze quando ele racha.
 */
/*
 * Queimaduras de bruxaria na membrana: centro (em fração da caixa da asa, para acompanhar a batida, que deforma a
 * membrana), raios e o degrau em que abrem. Cada uma é couro carbonizado com a borda em brasa violeta; com o dano
 * crescem e, abertas há tempo, o miolo vira um furo para a noite.
 */
const BURNS: [number, number, number, number, number][] = [[0.62, 0.5, 0.032, 0.03, 7], [0.4, 0.72, 0.026, 0.026, 12], [0.78, 0.3, 0.024, 0.026, 17], [0.55, 0.82, 0.03, 0.024, 21]]

function Burns({ id, n }: { id: string; n: number }) {
  const open = BURNS.filter(([, , , , from]) => from <= n)
  if (open.length === 0) return null
  return (
    <>
      <defs>
        <pattern id={`${id}-burns`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          {/* Em centésimos da caixa, porque num arredonda a uma casa. */}
          {open.map(([x, y, rx, ry, from]) => {
            const [at, w, h]: [Pt, number, number] = [[x * 100, y * 100], rx * 100 * (1 + 0.05 * (n - from)), ry * 100 * (1 + 0.05 * (n - from))]
            return (
              <g key={from} transform="scale(.01)">
                <path d={blob(at, w * 1.5, h * 1.5, 9900 + from, 0.6)} fill="#120A14" opacity={0.4} />
                <path d={blob(at, w, h, 9910 + from, 0.6)} fill={n < STEPS ? HELL : '#3A2040'} />
                <path d={blob(at, w * 0.72, h * 0.72, 9920 + from, 0.7)} fill="#08060A" />
              </g>
            )
          })}
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${id}-burns)`} fillRule="evenodd" />
    </>
  )
}

/*
 * Asa: a sombra que escurece a membrana junto ao braço, a borda grossa do couro e, por dentro dela, a bruxaria que
 * se acumula na beira recortada; as nervuras acesas e as queimaduras. No ídolo, a membrana é chapa de bronze fundida:
 * nervuras em relevo e a beira polida pegando a luz, até o violeta vazar por elas.
 */
/*
 * Ladrilho da pele da membrana, em centésimos da caixa da asa (para esticar com a batida): manchas mais escuras e mais
 * claras, como couro de morcego, e capilares finos ramificando entre as nervuras.
 */
const SKIN_TILE = 50
const MOTTLE = Array.from({ length: 22 }, (_, k): [Pt, number, boolean] => [[noise(k + 9500) * SKIN_TILE, noise(k + 9510) * SKIN_TILE], 1.5 + noise(k + 9520) * 4, k % 3 === 0])
// Cada capilar é uma veia ondulada que afina, com dois ramos saindo dela para lados opostos.
const CAPILLARIES = Array.from({ length: 12 }, (_, k) => {
  const [x, y] = [noise(k + 9530) * SKIN_TILE, noise(k + 9540) * SKIN_TILE]
  const a = noise(k + 9550) * Math.PI
  const len = 8 + noise(k + 9560) * 10
  const at = (u: number, side = 0): Pt => [x + Math.cos(a) * len * u - Math.sin(a) * side, y + Math.sin(a) * len * u + Math.cos(a) * side]
  const bend = (noise(k + 9570) - 0.5) * 6
  return `M${pt(at(0))}C${pt(at(0.33, bend))} ${pt(at(0.66, -bend))} ${pt(at(1, bend * 0.3))}M${pt(at(0.4, bend * 0.4))}Q${pt(at(0.55, 3))} ${pt(at(0.7, 5))}M${pt(at(0.6, -bend * 0.4))}Q${pt(at(0.72, -2.5))} ${pt(at(0.85, -4))}`
}).join('')
// Distâncias da beira (em unidades do desenho) em que a membrana franze, acompanhando o recorte.
const FOLDS = [7, 16, 28]

/*
 * A textura da membrana viva: a pele manchada com capilares, as dobras rasas que correm paralelas à beira recortada e a
 * pele repuxada junto às nervuras (sombra larga dos dois lados de cada uma), para a membrana ceder entre os ossos.
 */
function MembraneSkin({ id }: { id: string }) {
  const clip = `url(#${id}-clip)`
  return (
    <>
      <defs>
        <pattern id={`${id}-skin`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={SKIN_TILE / 100} height={SKIN_TILE / 100}>
          <g transform="scale(.01)">
            {MOTTLE.map(([c, r, light], k) => <path key={k} d={blob(c, r * 1.4, r, 9580 + k, 0.5)} fill={light ? '#C08AB0' : '#08040A'} opacity={light ? 0.08 : 0.16} />)}
            <path d={CAPILLARIES} fill="none" stroke="#1A0610" strokeWidth={0.35} strokeLinecap="round" opacity={0.4} />
          </g>
        </pattern>
        <mask id={`${id}-folds`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={1100} height={700}>
          {FOLDS.map((w) => (
            <g key={w}>
              <use href={`#${id}-membrane`} fill="none" stroke="#FFFFFF" strokeWidth={w * 2 + 1.4} />
              <use href={`#${id}-membrane`} fill="none" stroke="#000000" strokeWidth={w * 2} />
            </g>
          ))}
        </mask>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${id}-skin)`} fillRule="evenodd" />
      <g clipPath={clip}>
        <rect x={-200} y={-200} width={1100} height={700} fill="#0A0408" opacity={0.5} mask={`url(#${id}-folds)`} />
      </g>
      <use href={`#${id}-veins`} fill="none" stroke="#0A0408" strokeWidth={8} opacity={0.18} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke="#0A0408" strokeWidth={3.4} opacity={0.25} clipPath={clip} />
    </>
  )
}

function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const glow = glowOf(n)
  const clip = `url(#${id}-clip)`
  const veins = (
    <>
      <use href={`#${id}-veins`} fill="none" stroke={HELL} strokeWidth={2.2} opacity={0.25} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={HELL_CORE} strokeWidth={0.5} opacity={0.6} clipPath={clip} />
    </>
  )
  if (n < LURE_STEPS) {
    return (
      <g>
        <use href={`#${id}-membrane`} fill="url(#zirnitra-verdigris)" fillRule="evenodd" />
        <use href={`#${id}-veins`} fill="none" stroke={BRONZE_DARK} strokeWidth={1.8} opacity={0.55} clipPath={clip} />
        <use href={`#${id}-veins`} fill="none" stroke={BRONZE_LIGHT} strokeWidth={0.5} opacity={0.5} clipPath={clip} />
        <use href={`#${id}-membrane`} fill="none" stroke={BRONZE_LIGHT} strokeWidth={2.4} opacity={0.35} clipPath={clip} />
        {n > 0 && <g className="zirnitra-crack-in" opacity={glow * (far ? 0.5 : 1)}>{veins}</g>}
      </g>
    )
  }
  return (
    <g>
      <MembraneSkin id={id} />
      <use href={`#${id}-membrane`} fill="url(#zirnitra-wing-shade)" fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill="none" stroke="#0C080E" strokeWidth={4} opacity={0.55} clipPath={clip} />
      <Burns id={id} n={n} />
      <g opacity={(far ? 0.5 : 1) * (0.35 + 0.65 * glow)}>
        <use href={`#${id}-membrane`} fill="url(#zirnitra-membrane)" fillRule="evenodd" />
        <g opacity={0.45}><use className={n < STEPS ? 'zirnitra-pulse' : undefined} href={`#${id}-membrane`} fill="none" stroke={HELL} strokeWidth={2.2} clipPath={clip} /></g>
        {veins}
      </g>
    </g>
  )
}

// Ao atacar, o círculo de feitiçaria acende no chão sob ele: dois anéis, os raios entre eles e o nome escrito duas
// vezes em volta, achatado pela perspectiva. No ataque cresce e apaga (zirnitra-sigil); no altar fica aceso.
const SIGIL: Pt = [400, 306]
const SIGIL_RUNES = [...NAME, ...NAME].map((d, k): [number, number, string] => {
  const a = (k / 16) * 2 * Math.PI
  return [SIGIL[0] + 109 * Math.cos(a) - 2, SIGIL[1] + 12.5 * Math.sin(a) - 2.7, d]
})
const SIGIL_SPOKES = samples(16).slice(1).map((u) => {
  const a = (u + 1 / 32) * 2 * Math.PI
  return `M${pt([SIGIL[0] + 96 * Math.cos(a), SIGIL[1] + 10.5 * Math.sin(a)])}L${pt([SIGIL[0] + 122 * Math.cos(a), SIGIL[1] + 14.6 * Math.sin(a)])}`
}).join('')

function Sigil({ className, at = SIGIL }: { className: string; at?: Pt }) {
  return (
    <g transform={`translate(${num(at[0] - SIGIL[0])} ${num(at[1] - SIGIL[1])})`}>
      <g className={className} fill="none" strokeLinecap="round">
        <ellipse cx={SIGIL[0]} cy={SIGIL[1]} rx={130} ry={17} fill="url(#zirnitra-pool)" stroke="none" />
        <ellipse cx={SIGIL[0]} cy={SIGIL[1]} rx={124} ry={15} stroke={HELL} strokeWidth={1.4} />
        <ellipse cx={SIGIL[0]} cy={SIGIL[1]} rx={94} ry={10} stroke={HELL_CORE} strokeWidth={0.8} strokeDasharray="6 3" />
        <path d={SIGIL_SPOKES} stroke={HELL} strokeWidth={0.6} opacity={0.7} />
        {SIGIL_RUNES.map(([x, y, d], k) => <path key={k} d={d} transform={`translate(${num(x)} ${num(y)}) scale(0.6 0.45)`} stroke={HELL_CORE} strokeWidth={1.4} />)}
      </g>
    </g>
  )
}

/*
 * Por cima de tudo, refeito a cada golpe ou ataque: a fumaça da bruxaria subindo das costas (já na última fase da
 * isca, e rareando com o dano), o icor pingando dos rasgos até o chão, a cada golpe do aluno um estouro de faíscas
 * violeta saindo do rasgo mais novo (ou do peito, se ainda não há) e, a cada ataque dele, o círculo de runas no chão.
 */
const WISPS = Array.from({ length: 10 }, (_, k) => [372 + noise(k + 9400) * 160, 150 + noise(k + 9410) * 16, 3 + noise(k + 9420) * 4, -10 - noise(k + 9430) * 20, 34 + noise(k + 9440) * 30, 2.8 + noise(k + 9450) * 2, noise(k + 9460) * 4])
const SPARKS = Array.from({ length: 12 }, (_, k) => [((k / 12) * 2 + noise(k + 9500) * 0.3) * Math.PI, 14 + noise(k + 9510) * 22])

function Over({ n, event }: { n: number; event: DragonEvent | null }) {
  if (STILL || n >= STEPS || n < 2) return null
  const drops = TORSO_TEARS.filter(({ from }) => from <= n).flatMap(({ from, drips }) => drips.map(([at, len]): [Pt, number] => [at, len * (1 + 0.04 * (n - from))]))
  const [hx, hy] = drops.length ? drops[drops.length - 1][0] : [372, 214]
  return (
    <g>
      {WISPS.slice(0, Math.round(10 * glowOf(n))).map(([x, y, r, dx, dy, dur, delay], k) => (
        <circle key={k} className="zirnitra-wisp" cx={num(x)} cy={num(y)} r={num(r)} fill={k % 3 ? '#2A1A38' : '#5A2A8A'} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(-dy)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(-delay)}s` })} />
      ))}
      {drops.map(([[x, y], len], k) => (
        <ellipse key={k} className="zirnitra-fall" cx={x} cy={y + len + 1} rx={1.1} ry={1.6} fill={HELL} style={vars({ '--dy': `${num(305 - y - len)}px`, animationDuration: `${num(2.4 + noise(k + 9600) * 2)}s`, animationDelay: `${num(noise(k + 9610) * 2)}s` })} />
      ))}
      {event?.kind === 'attack' && n >= LURE_STEPS && <Sigil key={event.id} className="zirnitra-sigil" />}
      {event?.kind === 'hit' && n >= LURE_STEPS && SPARKS.map(([a, r], k) => (
        <circle key={`${event.id}-${k}`} className="zirnitra-spark" cx={hx} cy={hy} r={1.4} fill={k % 2 ? HELL_CORE : HELL} style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r)}px` })} />
      ))}
    </g>
  )
}

// Derrotado: poças de icor ainda mornas e chamas violeta morrendo no chão, num svg interno (o CSS da derrota desce
// todo g filho direto do desenho).
const POOLS: [Pt, number][] = [[[180, 309], 14], [[318, 310], 9], [[436, 310], 20], [[548, 309], 12]]
const EMBERS: Pt[] = [[210, 308], [372, 309], [480, 308], [600, 309]]

function Ground({ n }: { n: number }) {
  if (n < STEPS) return null
  return (
    <svg overflow="visible">
      {POOLS.map(([[x, y], r], k) => (
        <g key={k}>
          <path d={blob([x, y], r, r * 0.2, 9700 + k * 7, 0.4)} fill={ICHOR} stroke="#2A0848" strokeWidth={0.6} opacity={0.8} />
          <ellipse cx={x} cy={y} rx={r * 1.3} ry={r * 0.35} fill="url(#zirnitra-pool)" className="zirnitra-pulse" />
        </g>
      ))}
      {EMBERS.map(([x, y], k) => (
        <path key={k} className="zirnitra-dying" d={`M${x - 3} ${y}Q${x - 2} ${y - 5} ${x} ${y - 9}Q${x + 2} ${y - 5} ${x + 3} ${y}Z`} fill={HELL} style={vars({ animationDelay: `${num(noise(k + 9800) * 3)}s` })} />
      ))}
    </svg>
  )
}

// Aparência no degrau n: na isca (n < 3), o ídolo de bronze; andando, o dragão negro.
const lookOf = (n: number): DragonLook => ({
  ...DRAGON,
  name: 'Zirnitra',
  step: { lift: 10, push: 0.4, reach: 1.4 },
  skin: SKIN,
  far: ['#16131A', '#151218', '#141116', '#131013', '#100E10'],
  belly: ['#5A2420', '#55231F', '#4D2421', '#432422', '#382220'],
  membrane: ['#3D1016', '#3A1016', '#351417', '#2E1718', '#261616'],
  farMembrane: ['#24090D', '#22090D', '#1F0B0D', '#1A0D0E', '#150D0E'],
  eye: ['#FFE6FF', '#D24CFF', HELL_DEEP],
  fire: [['#C07CFF', '#7A1FD0', '#2A0548'], ['#F0D6FF', HELL, '#7A1FD0'], ['#FFFFFF', '#F4E2FF', '#C07CFF']],
  ember: ['#F0C8FF', HELL, HELL_DEEP],
  light: '#C9B2E8',
  ...(n < LURE_STEPS && {
    skin: Array(5).fill(BRONZE),
    far: Array(5).fill(BRONZE_DARK),
    belly: Array(5).fill('#A88048'),
    membrane: Array(5).fill('#7A5830'),
    farMembrane: Array(5).fill('#4A3418'),
    eye: [BRONZE_LIGHT, BRONZE, BRONZE_DARK],
    light: '#F4DCA4',
  }),
  defs: <Defs />,
  scene: (s, speed) => <Rethra s={s} speed={speed} calm={n === 0} />,
  mouth: (s, jaw) => <MouthCorner jaw={jaw} field={SCALES.head} {...(n < LURE_STEPS ? IDOL_MOUTH : { skin: SKIN[s], flesh: LIP_FLESH[s], ink: '#08060A', shine: '#A89CB8', wet: HELL })} />,
  head: (s) => <Head n={n} s={s} />,
  jaw: () => <Jaw n={n} />,
  torso: () => <Torso n={n} />,
  neck: () => <Neck n={n} />,
  limb: (kind) => <Limb kind={kind} n={n} />,
  shin: (kind, k) => <g><Mark d={SHIN_SEAMS[kind][k]} n={n} w={0.8} />{k === 1 && tears(SHIN_TEARS[kind], n, kind === 'hind' ? 9350 : 9360)}</g>,
  tail: (k) => k < TAIL_LEN.length - 1 && <g><Mark d={TAIL_SEAMS[k]} n={n} w={0.5 + TAIL_HALF[k] / 40} />{tears(TAIL_TEARS[k] ?? [], n, 9420 + k * 9)}</g>,
  wing: (id, far) => <Wing id={id} far={far} n={n} />,
  over: (_, event) => <Over n={n} event={event} />,
  ground: () => <Ground n={n} />,
})

/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): ele é o ídolo de bronze do templo, erguido sobre o
 * altar de pedra (o corpo sobe ALTAR_RISE, no Zirnitra.css), entre dois braseiros, com os sacerdotes ajoelhados, as velas
 * e as oferendas. É o próprio Dragon com a aparência de bronze, parado no primeiro quadro. Cada golpe é uma fase:
 *  0. intacto, de olhos fechados; as velas e os braseiros ardem laranja e as fogueiras de Rethra também;
 *  1. o bronze racha: o violeta vaza pelos sulcos, pela pálpebra e pelas nervuras das asas, o altar racha, as chamas
 *     viram violeta, a bruxaria tinge o céu e os sacerdotes recuam assustados;
 *  2. o bronze descasca até a pele negra, o olho abre aceso, as runas acendem, a fumaça sobe das costas, o círculo de
 *     runas arde diante do altar, os braseiros rugem e os sacerdotes fugiram.
 * Cada fase entra com o chão tremendo e poeira saindo do altar. Ao sair da isca (wake) as velas se apagam, as lascas
 * de bronze saltam, um clarão estoura no olho, o bronze escurece até a pele, ele salta do altar e o altar se despedaça.
 * Curado de volta (sleep), o santuário volta e ele sobe de novo ao altar.
 */
const WAKE_MS = 2600
type Entry = 'still' | 'wake' | 'sleep'

// Altar diante das patas: o tampo, as duas fiadas de blocos (de x a x), os degraus e as rachaduras de cada fase.
const ALTAR_TOP = 282
const ALTAR: [number, number] = [238, 514]
const ROWS: [number, number, number[]][] = [[ALTAR_TOP + 3, 297, [238, 300, 372, 440, 514]], [297, 310, [238, 268, 336, 410, 470, 514]]]
const BLOCKS = ROWS.flatMap(([y0, y1, xs]) => xs.slice(1).map((x1, k): [number, number, number, number] => [xs[k], y0, x1, y1]))
const ALTAR_CRACKS = [cracks([[[300, 285], [318, 310], 9850]]), cracks([[[440, 285], [424, 310], 9860], [[372, 286], [392, 298], 9870]])]
// Velas (x, altura) nos degraus, tigelas de oferenda, braseiros e sacerdotes (x, e para que lado olham).
const CANDLES = [[262, 9], [276, 6], [300, 8], [452, 7], [470, 10], [486, 6]]
const BOWLS = [330, 420]
const BRAZIERS = [176, 576]
const PRIESTS: [number, number][] = [[206, 1], [548, -1]]
// Lascas de bronze que saltam do corpo ao acordar: de onde (já com o corpo erguido e 24 px para a esquerda; tronco,
// cabeça e pescoço, asa), para onde e o giro; as da asa são as maiores.
const FLAKES = Array.from({ length: 50 }, (_, k) => {
  const [x, y] = k < 22 ? [310 + noise(k + 9900) * 210, 124 + noise(k + 9910) * 80] : k < 34 ? [210 + noise(k + 9900) * 110, 44 + noise(k + 9910) * 70] : [350 + noise(k + 9900) * 180, 12 + noise(k + 9910) * 100]
  return [x, y, (noise(k + 9920) - 0.5) * 90, 305 - y + noise(k + 9930) * 6, (noise(k + 9940) - 0.5) * 540, (k < 34 ? 1.6 : 2.6) + noise(k + 9950) * 3]
})
// Onde ele cai ao saltar do altar: as fendas de luz que o baque abre no chão, para os lados.
const LANDING: Pt = [400, 312]
const RIFTS = cracks([[LANDING, [300, 318], 9880], [LANDING, [506, 320], 9885], [LANDING, [356, 326], 9890], [LANDING, [452, 327], 9895]])
// Narina do ídolo na tela, como o IDOL_EYE: na última fase ele já respira bruxaria pelo bronze.
const IDOL_NOSE: Pt = [152, 59]
// Lascas já caídas sobre o tampo do altar na última fase.
const FALLEN = Array.from({ length: 12 }, (_, k): Pt => [250 + noise(k + 9970) * 250, ALTAR_TOP - 0.5 - noise(k + 9980) * 1.5])
// Olho do ídolo na tela: o da cabeça (233, 86) passado por HEAD_FIT, pelos 24 px do corpo e pela altura do altar.
const IDOL_EYE: Pt = [211, 53]

// Chama de três línguas sobre (0, 0), nas cores de Rethra (o laranja dos sacerdotes ou o violeta da bruxaria).
function Flame({ k, tint, seed }: { k: number; tint: 'o' | 'v'; seed: number }) {
  return (
    <g transform={`scale(${num(k)})`}>
      <ellipse cy={-7} rx={18} ry={13} fill={`url(#rethra-glow-${tint})`} />
      {[[18, 6], [12, 4], [7, 2.2]].map(([h, w], j) => (
        <path key={j} d={`M${-w} 0C${-w} ${num(-h * 0.4)} ${num(-w * 0.3)} ${num(-h * 0.7)} 0 ${-h}C${num(w * 0.5)} ${num(-h * 0.6)} ${w} ${num(-h * 0.35)} ${w} 0Z`} fill={`url(#rethra-fire-${tint}-${j})`}>
          {!STILL && <animateTransform attributeName="transform" type="scale" values={`1 1;${num(1.1 - j * 0.05)} 0.8;0.9 ${num(1.2 + noise(seed + j) * 0.2)};1 1`} dur={`${num(0.35 + noise(seed + j + 10) * 0.3)}s`} repeatCount="indefinite" />}
        </path>
      ))}
    </g>
  )
}

/** Braseiro de ferro em tripé, com o fogo na bacia; na última fase ruge, mais alto. */
function Brazier({ x, phase, seed }: { x: number; phase: number; seed: number }) {
  return (
    <g className="zirnitra-brazier">
      <path d={`M${x - 10} 314L${x - 3} 266M${x + 10} 314L${x + 3} 266M${x} 316L${x} 266`} stroke="#1A1614" strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M${x - 14} 262Q${x} 274 ${x + 14} 262Z`} fill="#26201E" stroke="#0A0808" strokeWidth={0.6} />
      <path d={`M${x - 14} 262h28`} stroke="#4A403A" strokeWidth={1.2} />
      <path d={`M${x - 8} 264l-2 4M${x + 8} 264l2 4`} stroke="#4A403A" strokeWidth={0.8} />
      <g transform={`translate(${x} 262)`}><Flame k={[0.9, 1.1, 1.5][phase]} tint={tone(phase)} seed={seed} /></g>
    </g>
  )
}

/*
 * Sacerdote de capuz, com a base em (x, 314), olhando para dir: na primeira fase ajoelhado, de braços erguidos para o
 * ídolo; na segunda recua, caído para trás com o braço sobre o rosto.
 */
function Priest({ x, dir, phase }: { x: number; dir: number; phase: number }) {
  const recoil = phase === 1
  return (
    <g transform={`translate(${x} 314) scale(${dir} 1)`}>
      <g className={recoil ? 'zirnitra-recoil' : undefined} transform={recoil ? 'rotate(-18 -8 0)' : undefined}>
        <path d="M-12 0Q-14 -12 -6 -18Q-2 -24 4 -22Q9 -18 8 -10L13 0Z" fill="#3A2226" stroke="#0A0608" strokeWidth={0.5} />
        <path d="M-2 -22Q2 -32 8 -28Q11 -24 7 -20Q3 -20 -2 -22Z" fill="#4A2A2E" stroke="#0A0608" strokeWidth={0.5} />
        {/* Contraluz do braseiro, que fica atrás deles, nas costas do manto e do capuz. */}
        <path d="M-12 0Q-14 -12 -6 -18Q-2 -24 -1 -26Q2 -32 8 -28" fill="none" stroke={phase ? HELL : '#E08A3A'} strokeWidth={0.8} opacity={0.6} />
        <path d="M6 -26l2 1" stroke="#C8A080" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
        <path d={recoil ? 'M4 -18Q10 -24 9 -30' : 'M4 -18Q10 -26 14 -34M2 -17Q7 -27 9 -36'} fill="none" stroke="#3A2226" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M-12 0h25" stroke="#050406" strokeWidth={0.8} />
      </g>
    </g>
  )
}

function Altar({ phase }: { phase: number }) {
  return (
    <g>
      {/* Degraus de pedra, as fiadas de blocos (que voam ao despedaçar) e o tampo. */}
      <path d={`M262 310H490V316H262ZM276 316H476V322H276Z`} fill="#2A2630" stroke="#121016" strokeWidth={0.6} />
      {/* Cada bloco com a aresta de cima clara, a de baixo na sombra, lascas e poros na pedra; na fiada de baixo, a
          faixa de dentes de lobo entalhada. O que está dentro do bloco voa junto quando ele se solta. */}
      {BLOCKS.map(([x0, y0, x1, y1], k) => (
        <g key={k} className="zirnitra-block" style={vars({ '--dx': `${num(((x0 + x1) / 2 - 376) * 0.25)}px`, '--dy': `${num(18 + noise(k + 9840) * 10)}px`, '--turn': `${num((noise(k + 9845) - 0.5) * 70)}deg` })}>
          <path d={`M${x0 + 1} ${y0}H${x1 - 1}L${x1} ${y0 + 1}V${y1 - 1}L${x1 - 1} ${y1}H${x0 + 1}L${x0} ${y1 - 1}V${y0 + 1}Z`} fill={k % 3 ? '#34303A' : '#2E2A34'} stroke="#121016" strokeWidth={0.7} />
          <path d={`M${x0 + 2} ${y0 + 1.1}H${x1 - 2}`} stroke="#6A6474" strokeWidth={0.7} opacity={0.5} />
          <path d={`M${x0 + 2} ${y1 - 1}H${x1 - 2}`} stroke="#0E0C12" strokeWidth={1.2} opacity={0.7} />
          {[0, 1, 2].map((j) => <circle key={j} cx={num(x0 + 5 + noise(k * 7 + j + 9860) * (x1 - x0 - 10))} cy={num(y0 + 3 + noise(k * 7 + j + 9870) * (y1 - y0 - 6))} r={num(0.5 + noise(k * 7 + j + 9880) * 0.7)} fill="#1A1820" />)}
          <path d={`M${x1 - 1} ${y0 + 1}l-3 2.4l1.2 2.2`} fill="none" stroke="#1A1820" strokeWidth={0.6} />
          {y0 === 297 && <path d={`M${x0 + 3} 301${samples(Math.round((x1 - x0 - 6) / 6)).slice(1).map((u, j) => `L${num(x0 + 3 + u * (x1 - x0 - 6))} ${j % 2 ? 301 : 306}`).join('')}`} fill="none" stroke="#16141A" strokeWidth={1.1} strokeLinejoin="round" />}
        </g>
      ))}
      {/* Luz dos braseiros nas faces laterais: laranja no ídolo intacto, violeta depois. */}
      {[[ALTAR[0], 1], [ALTAR[1], -1]].map(([x, dir]) => <path key={x} d={`M${x + dir * 0.6} ${ALTAR_TOP + 4}V309`} stroke={phase ? HELL : '#E08A3A'} strokeWidth={1.4} opacity={0.55} />)}
      <path className="zirnitra-block" d={`M${ALTAR[0] - 8} ${ALTAR_TOP + 3}L${ALTAR[0] - 4} ${ALTAR_TOP - 3}H${ALTAR[1] + 4}L${ALTAR[1] + 8} ${ALTAR_TOP + 3}Z`} fill="#4A4552" stroke="#121016" strokeWidth={0.7} style={vars({ '--dx': '0px', '--dy': '24px', '--turn': '4deg' })} />
      <path d={`M${ALTAR[0] - 4} ${ALTAR_TOP - 2.4}H${ALTAR[1] + 4}`} stroke="#7A7484" strokeWidth={0.8} opacity={0.6} />
      {/* O nome entalhado na fiada de cima, grande; aceso a partir da segunda fase. */}
      {NAME.map((d, k) => (
        <g key={k} transform={`translate(${334 + k * 11} 286) scale(0.85 0.8)`}>
          {phase === 0 ? <path d={d} fill="none" stroke="#121016" strokeWidth={1.6} strokeLinecap="round" /> : <g className="zirnitra-crack-in"><Seam d={d} glow={phase / 2} w={1.2} /></g>}
        </g>
      ))}
      {/* Crânios de auroque nas quinas, de chifres abertos. */}
      {ALTAR.map((x) => (
        <g key={x} transform={`translate(${x} 300)`}>
          <path d="M-5 -6Q0 -11 5 -6L3 4Q0 7 -3 4Z" fill="#C8BCA2" stroke="#5A5040" strokeWidth={0.5} />
          <path d="M-2.6 -3h1.6M1 -3h1.6M-1 3h2" stroke="#1A1612" strokeWidth={1.2} strokeLinecap="round" />
          {[-1, 1].map((side) => <path key={side} d={`M${side * 4} -7Q${side * 14} -8 ${side * 15} -18Q${side * 12} -11 ${side * 3} -9Z`} fill="#B8AC92" stroke="#5A5040" strokeWidth={0.5} />)}
        </g>
      ))}
      {ALTAR_CRACKS.slice(0, phase).map((d, k) => <g key={k} className="zirnitra-crack-in"><Seam d={d} glow={1} w={0.9} /></g>)}
      {phase === 2 && FALLEN.map(([x, y], k) => <path key={k} d={`M${num(x - 2)} ${num(y)}l2 -1.6l2.4 1.2l-1 0.8Z`} fill={k % 4 ? BRONZE : PATINA} stroke={BRONZE_DARK} strokeWidth={0.3} />)}
    </g>
  )
}

function Shrine({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const label = ['de pé, intacto', 'com o bronze rachando', 'com o bronze descascando e o olho aceso'][phase]
  return (
    <svg className={`dragon zirnitra-shrine zirnitra-${entry}`} viewBox="0 0 680 330" role="img" aria-label={`Zirnitra como ídolo de bronze sobre o altar de Rethra, ${label}, com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="zirnitra-candle">
          <stop offset="0" stopColor="#FFD27A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FF8A2A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="zirnitra-candle-v">
          <stop offset="0" stopColor="#E0A8FF" stopOpacity={0.55} />
          <stop offset="1" stopColor={HELL} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="zirnitra-flash">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".25" stopColor={HELL_CORE} stopOpacity={0.9} />
          <stop offset=".6" stopColor={HELL} stopOpacity={0.5} />
          <stop offset="1" stopColor={HELL_DEEP} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="zirnitra-dust">
          <stop offset="0" stopColor="#8A8094" stopOpacity={0.7} />
          <stop offset="1" stopColor="#8A8094" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse className="zirnitra-lamp" cx={376} cy={296} rx={260} ry={44} fill={phase ? 'url(#zirnitra-candle-v)' : 'url(#zirnitra-candle)'} opacity={0.5} />
      {phase === 2 && <Sigil className="zirnitra-sigil-lit" at={[376, 323]} />}
      <g className="zirnitra-altar"><Altar phase={phase} /></g>
      {BOWLS.map((x, k) => (
        <g key={x}>
          <path d={`M${x - 8} 312Q${x - 7} 320 ${x} 320Q${x + 7} 320 ${x + 8} 312Z`} fill="#5A3A26" stroke="#2A1A10" strokeWidth={0.6} />
          <ellipse cx={x} cy={312} rx={8} ry={1.8} fill={k ? '#B89A50' : '#7A1414'} stroke="#2A1A10" strokeWidth={0.4} />
        </g>
      ))}
      <g transform="translate(376 320)">
        <path d="M-12 0Q-14 -6 -6 -8L10 -6Q14 -3 12 0Z" fill="#C8BCA2" stroke="#5A5040" strokeWidth={0.5} />
        <path d="M-6 -4h2M2 -4h5" stroke="#1A1612" strokeWidth={1.2} strokeLinecap="round" />
      </g>
      {CANDLES.map(([x, h], k) => (
        <g key={x}>
          <path d={`M${x - 2} 316V${316 - h}Q${x} ${315 - h} ${x + 2} ${316 - h}V316Z`} fill="#E4D8B8" stroke="#8A7A5A" strokeWidth={0.4} />
          <path d={`M${x} ${316 - h}v-1.6`} stroke="#1A1410" strokeWidth={0.5} />
          <g className="zirnitra-wick" transform={`translate(${x} ${314.4 - h})`}>
            <circle r={7} fill={phase ? 'url(#zirnitra-candle-v)' : 'url(#zirnitra-candle)'} />
            <path d="M0 0Q-1.8 -2.6 0 -6.5Q1.8 -2.6 0 0Z" fill={phase ? '#D8A8FF' : '#FFC85A'}>
              {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;0.85 1.2;1.05 0.9;1 1" dur={`${num(0.5 + noise(k + 9990) * 0.4)}s`} repeatCount="indefinite" />}
            </path>
          </g>
          <circle className="zirnitra-snuff" cx={x} cy={310 - h} r={2.4} fill="#6A6070" style={vars({ animationDelay: `${num(noise(k + 9995) * 0.3)}s` })} />
        </g>
      ))}
      {BRAZIERS.map((x, k) => <Brazier key={x} x={x} phase={phase} seed={9990 + k * 3} />)}
      {phase < 2 && PRIESTS.map(([x, dir]) => <Priest key={x} x={x} dir={dir} phase={phase} />)}
      {/* Cada fase entra com o chão tremendo: poeira saindo da base e do tampo do altar. */}
      {phase > 0 && entry === 'still' && (
        <g key={phase}>
          {samples(9).map((u, k) => (
            <circle key={k} className="zirnitra-dust" cx={num(ALTAR[0] + u * (ALTAR[1] - ALTAR[0]))} cy={k % 2 ? ALTAR_TOP : 310} r={6} fill="url(#zirnitra-dust)" style={vars({ '--dx': `${num((u - 0.5) * 30)}px`, '--d': `${num(noise(k + 9960) * 0.3)}s` })} />
          ))}
        </g>
      )}
      <g className="zirnitra-crack">
        {FLAKES.map(([x, y, dx, dy, turn, r], k) => (
          <path key={k} className="zirnitra-flake" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r)}L${num(x + r * 1.2)} ${num(y + r * 0.4)}L${num(x - r * 0.2)} ${num(y + r)}Z`} fill={k % 4 ? BRONZE : PATINA} stroke={BRONZE_DARK} strokeWidth={0.3}
            style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(0.2 + noise(k + 9960) * 0.4)}s` })} />
        ))}
      </g>
      <circle className="zirnitra-flash" cx={IDOL_EYE[0]} cy={IDOL_EYE[1]} r={40} fill="url(#zirnitra-flash)" />
      {phase === 2 && entry === 'still' && [0, 1, 2].map((k) => (
        <circle key={k} className="zirnitra-breath" cx={IDOL_NOSE[0]} cy={IDOL_NOSE[1]} r={3} fill={HELL} style={vars({ '--d': `${-k * 0.8}s` })} />
      ))}
      {/* O baque dele no chão ao saltar do altar: a onda de choque e as fendas de luz. */}
      <ellipse className="zirnitra-shock" cx={LANDING[0]} cy={LANDING[1]} rx={50} ry={7} fill="none" stroke={HELL} strokeWidth={2} />
      <g className="zirnitra-rift"><Seam d={RIFTS} glow={1} w={0.9} /></g>
    </svg>
  )
}

/**
 * Zirnitra (dragão demoníaco): o dragão europeu com a aparência de dragão negro (ver o topo), andando pelo
 * bosque de Rethra (Rethra). Como o dragão vermelho, se degrada pelas faixas do Dragon, e por cima delas cada degrau
 * traz o seu: os rasgos que escorrem icor violeta se abrem pelo corpo, pescoço, patas e focinho; o nome no flanco apaga
 * letra a letra e um golpe o atravessa; os espinhos da sobrancelha, do queixo e da coxa quebram, o chifre menor do
 * focinho cai e o chifre de carneiro racha e perde a ponta; a pálpebra pesa; a bruxaria esfria (fendas, peito, olho,
 * asas e a fumaça das costas). Cada golpe do aluno faz estourar faíscas do rasgo mais novo, e cada ataque dele acende o
 * círculo de runas no chão. Derrotado, apaga, e ficam no chão poças de icor e chamas morrendo.
 */
export function Zirnitra(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const lure = n < LURE_STEPS
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const idol = lure && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau até o santuário cobri-lo.
  const look = useMemo(() => lookOf(idol ? n : Math.max(n, LURE_STEPS)), [idol, n])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (idol) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [idol])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`zirnitra-lair ${entry}${idol ? ' idol' : ''}`}>
      <Dragon {...props} look={look} />
      {(lure || entry === 'wake') && <Shrine hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
    </div>
  )
}
