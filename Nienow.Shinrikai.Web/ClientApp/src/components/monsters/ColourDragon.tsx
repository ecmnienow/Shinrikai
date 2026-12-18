import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, at, blob, curveOf, DefsScope, dist, noise, num, polar, pt, samples, scoped, shade, STILL, useDef, useScope, type Pt } from '../battle/art'
import { DRAGON, Dragon, FRONT_LIMB, HIND_LIMB, NECK, SCALES, TAIL_HALF, TAIL_LEN, TAIL_REST, TORSO, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { MouthCorner } from './parts/MouthCorner'
import { BoughArt, boughs, FADE_FROM, FEVER_FROM, Gardner, GardnerDefs, Homestead, SHAKERS, tintOf, TINTS, Well, Witchfire, type Bough } from '../scenes/Gardner'

/*
 * Dragão da Cor (lore em lore.ts): a Cor que caiu do céu num meteorito, em 1882, na fazenda de Nahum Gardner, vestida
 * com o que ela secou. Sobre o dragão europeu (Dragon), o corpo é uma casca de cinza e de casca de árvore, cinzenta e
 * quebradiça como tudo o que a Cor toca, partida em placas (Crust); pelas frestas entre elas aparece a Cor por dentro,
 * que não está em espectro nenhum e por isso troca de tom sem parar (os dois tons de TINTS se alternam, colour-shimmer).
 * Os chifres e os espinhos são galhos secos do pomar, e cada ponta arde na Cor, como as árvores no conto; os olhos são
 * buracos com a Cor no fundo; a asa é uma película furta-cor, como bolha de sabão, sobre ossos de galho. Por dentro não
 * há carne: onde a casca esfarela, abre-se o oco cheio de Cor (Hollow), com os glóbulos que os professores acharam
 * dentro da pedra boiando nele; das feridas cai cinza.
 *
 * Degraus de dano: vinte e quatro por batalha. Do 0 ao 2 ele é a isca, o meteorito no quintal dos Gardner (ver
 * Meteorite); do 3 em diante anda pela fazenda seca (Gardner), e cada degrau esfarela uma coisa nova, sem repetir:
 *   3 racha o pescoço em três fendas e quebra uma ponta da galhada;
 *   4 esfarela o flanco até o oco, com um glóbulo boiando dentro;
 *   5 estoura a película da asa num furo e racha a cauda;
 *   6 racha a mandíbula e quebra os gravetos do pescoço;
 *   7 abre o peito: as costelas de galho e o coração, o glóbulo grande da pedra, batendo;
 *   8 esfarela a coxa de trás; dali em diante a cinza cai sem parar das feridas;
 *   9 brotam flores de cores erradas nas fendas do ombro e uma fenda corta o flanco;
 *  10 rasga a asa de comprido e esfarela a cauda;
 *  11 cai a placa do crânio e a órbita se alarga;
 *  12 a asa de lá cai (faixa 2) e a Cor fica febril: suga com mais força e queima mais forte;
 *  13 esfarela o pescoço até um glóbulo e quebra os gravetos do dorso;
 *  14 a barriga se parte de comprido, e os glóbulos saem boiando e estouram no ar;
 *  15 a coroa da galhada se esfarela, e o ninho velho preso nela cai;
 *  16 fura a asa de novo, racha a pata da frente, brotam flores na coxa e raízes da Cor descem dos pés para a terra;
 *  17 esfarela a mandíbula e racha a garupa;
 *  18 a cauda cai (faixa 3) e ele passa a se arrastar;
 *  19 a Cor empalidece e começa a ir embora: sobe em ciscos de cada oco, o olho se desdobra em franjas de cor e a
 *     primeira mancha seca (a Cor sai dali e a casca fica morta), uma por degrau até o 23;
 *  20 metade do focinho se esfarela;  21 o coração racha e a coxa de trás se esfarela;
 *  22 a película da asa se desfia e o olho escurece;  23 tudo pisca;
 *  24 (derrota) a Cor sobe para o céu numa coluna e a casca desmorona num monte de cinza.
 * A fazenda seca junto, no seu próprio cronograma (Gardner).
 */
const STEPS = 24
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair junto com os 87,5% dos outros (3 de 24).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Força da Cor no degrau n: cheia ao acordar, caindo até 0,2 no último degrau vivo; derrotado, nenhuma.
const vigorOf = (n: number) => (n >= STEPS ? 0 : n < LURE_STEPS ? 1 : 1 - ((n - LURE_STEPS) * 0.8) / (STEPS - 1 - LURE_STEPS))
// O que acontece no degrau from (0: nunca) já aconteceu no degrau n.
const gone = (from: number, n: number) => from > 0 && from <= n
// O que acaba de acontecer neste degrau entra com o tranco (colour-chip).
const chip = (from: number, n: number) => (from === n ? 'colour-chip' : undefined)
const tintAt = (n: number) => tintOf(Math.min(n, STEPS - 1))

const INK = '#08070A'
const CHAR = '#1E1C1C'
const ASH = '#9A968E'
const ASH_LIT = '#C8C4BA'
// A casca: cinza com um resto do pardo da casca de árvore, que some com o dano.
const SKIN = ['#6E665C', '#6A635A', '#66615A', '#5E5B57', '#4E4C4A']
const FAR = ['#4A453F', '#47433E', '#44413D', '#3E3C3A', '#323130']
const BELLY = ['#8C857A', '#878178', '#817C75', '#77746F', '#62605D']
// Canto da boca: a pele de dentro é a Cor apagada.
const LIP_FLESH = ['#3A2438', '#382236', '#34203A', '#2E1E32', '#221A26']

const vars = (v: Record<string, string | number>) => v as CSSProperties
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const origin = ([x, y]: Pt) => `${num(x)}px ${num(y)}px`
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]
// Fenda de a até b em k trechos que ziguezagueiam amp px, com galhos curtos nos cotovelos.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number, twigged = true) => {
  const pts = samples(k).map((u, j) => add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))
  const twigs = pts.slice(1, -1).filter((_, j) => j % 2 === 0).map((p, j) => `M${pt(p)}l${num((noise(seed + j * 7 + 40) - 0.5) * amp * 1.6)} ${num(amp * (0.4 + noise(seed + j * 7 + 41)))}`)
  return `M${pts.map(pt).join('L')}${twigged ? twigs.join('') : ''}`
}

// --- Pedaços animados: cinza, ciscos, glóbulos, flores ---

// Cinza caindo de at: três farelos que descem fall px e somem, cada um no seu tempo; mais grossa com o dano.
function Sift({ at: [x, y], seed, fall = 34, n }: { at: Pt; seed: number; fall?: number; n: number }) {
  if (STILL || n >= STEPS || n < 8) return null
  return (
    <g>
      {[0, 1, 2].map((k) => (
        <path key={k} className="colour-sift" d={`M${num(x + (noise(seed + k) - 0.5) * 4)} ${num(y)}l0.9 -0.5l0.5 0.9l-1 0.4Z`} fill={k % 2 ? ASH : ASH_LIT}
          style={vars({ '--d': `${num(-noise(seed + k + 5) * 2.4)}s`, '--fall': `${fall}px`, '--dx': `${num((noise(seed + k + 9) - 0.5) * 8)}px` })} />
      ))}
    </g>
  )
}

// Ciscos da Cor subindo de at (do FADE_FROM em diante ela vai embora por ali); count é quantos.
function Motes({ at: [x, y], seed, count = 3, n, always }: { at: Pt; seed: number; count?: number; n: number; always?: boolean }) {
  const t = tintAt(n)
  if (STILL || n >= STEPS || (!always && n < FADE_FROM)) return null
  return (
    <g>
      {Array.from({ length: count }, (_, k) => (
        <circle key={k} className="colour-mote" cx={num(x + (noise(seed + k) - 0.5) * 6)} cy={y} r={num(0.5 + noise(seed + k + 4) * 0.6)} fill={k % 2 ? t.a : t.b}
          style={vars({ '--d': `${num(-noise(seed + k + 8) * 3)}s`, '--dx': `${num((noise(seed + k + 12) - 0.5) * 14)}px` })} />
      ))}
    </g>
  )
}

/*
 * Glóbulo da Cor, como os que os professores acharam dentro da pedra: a esfera translúcida com os dois tons e o miolo
 * claro, o reflexo e a voluta por dentro, boiando devagar (colour-bob); burst: estourado, fica o anel que se desfaz.
 */
function Globe({ c: [x, y], r, n, seed, burst }: { c: Pt; r: number; n: number; seed: number; burst?: boolean }) {
  const def = useDef()
  const t = tintAt(n)
  if (burst) return <circle cx={x} cy={y} r={r} fill="none" stroke={t.core} strokeWidth={0.4} strokeDasharray="1 1.6" opacity={0.5} />
  return (
    <g className={STILL || n >= STEPS ? undefined : 'colour-bob'} style={vars({ '--d': `${num(-noise(seed) * 3)}s` })}>
      <circle cx={x} cy={y} r={r * 1.8} fill={def.url('colour-glow')} opacity={0.6 * vigorOf(n)} />
      <circle cx={x} cy={y} r={r} fill={def.url('colour-globe')} />
      <circle className={STILL ? undefined : 'colour-shimmer'} cx={x} cy={y} r={r} fill={def.url('colour-globe-b')} style={vars({ '--d': `${num(-noise(seed + 1) * 2)}s` })} />
      <path d={`M${num(x - r * 0.5)} ${num(y + r * 0.1)}q${num(r * 0.4)} ${num(-r * 0.6)} ${num(r * 0.9)} ${num(-r * 0.2)}q${num(r * 0.3)} ${num(r * 0.4)} ${num(-r * 0.2)} ${num(r * 0.6)}`} fill="none" stroke={t.core} strokeWidth={0.35} opacity={0.6} />
      <ellipse cx={num(x - r * 0.35)} cy={num(y - r * 0.4)} rx={num(r * 0.28)} ry={num(r * 0.16)} fill="#FFFFFF" opacity={0.8} />
    </g>
  )
}

/*
 * Flor de cor errada, como as que brotaram na fazenda no segundo ano: cinco pétalas nos dois tons da Cor e o miolo
 * claro, num talo curto que balança (colour-sway); nasce no degrau from (colour-open) e murcha no FADE_FROM.
 */
type Bloom = [Pt, number, number]
function Blooms({ list, n }: { list: Bloom[]; n: number }) {
  const t = tintAt(n)
  return (
    <g>
      {list.filter(([, , from]) => gone(from, n)).map(([[x, y], r, from], k) => {
        const wilt = n >= FADE_FROM
        return (
          <g key={k} className={from === n ? 'colour-open' : undefined} style={vars({ transformOrigin: origin([x, y + r * 2]) })}>
            <g className={STILL || wilt ? undefined : 'colour-sway'} style={vars({ transformOrigin: origin([x, y + r * 2]), '--d': `${-k * 0.7}s` })}>
              <path d={`M${x} ${num(y + r * 2)}q${num(r * 0.4)} ${num(-r)} 0 ${num(-r * 2)}`} fill="none" stroke={CHAR} strokeWidth={0.5} />
              {[0, 1, 2, 3, 4].map((j) => {
                const a = (j / 5) * 360 + k * 20
                return <ellipse key={j} cx={num(x + Math.cos((a * Math.PI) / 180) * r * 0.6)} cy={num(y + Math.sin((a * Math.PI) / 180) * r * 0.6 + (wilt ? r * 0.6 : 0))} rx={num(r * 0.6)} ry={num(r * 0.32)} transform={`rotate(${num(a)} ${num(x + Math.cos((a * Math.PI) / 180) * r * 0.6)} ${num(y + Math.sin((a * Math.PI) / 180) * r * 0.6 + (wilt ? r * 0.6 : 0))})`} fill={wilt ? ASH : j % 2 ? t.a : t.b} opacity={0.9} />
              })}
              <circle cx={x} cy={num(y + (wilt ? r * 0.6 : 0))} r={num(r * 0.3)} fill={wilt ? CHAR : t.core} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

// --- A casca: placas, frestas, ocos e fendas ---

/*
 * Placas da casca na caixa (x0, y0) a (x1, y1), como as da casca de um tronco velho: compridas (g e meio de largura
 * por g de altura), em fileiras desencontradas de meia placa, com os cantos tortos pelo ruído e o meio de cima e de
 * baixo saltado, e cada placa recuada um pouco para o centro, deixando a fresta por onde a Cor aparece. d é o
 * contorno; top, a borda de cima e da esquerda, acesa pela lua; tone, um dos três tons da casca.
 */
type Plate = { c: Pt; d: string; top: string; tone: number }
const plates = (x0: number, y0: number, x1: number, y1: number, g: number, seed: number, gap = 0.07): Plate[] => {
  const w = g * 1.5
  const corner = (i: number, j: number, shift: number): Pt => [x0 + (i - shift) * w + (noise(seed + i * 31 + j * 17 + shift * 7) - 0.5) * w * 0.4, y0 + j * g + (noise(seed + i * 13 + j * 29 + 5) - 0.5) * g * 0.5]
  const [cols, rows] = [Math.ceil((x1 - x0) / w) + 1, Math.ceil((y1 - y0) / g)]
  return Array.from({ length: cols * rows }, (_, k) => {
    const [i, j] = [k % cols, Math.floor(k / cols)]
    const shift = (j % 2) * 0.5
    const [a, b, e, f] = [corner(i, j, shift), corner(i + 1, j, shift), corner(i + 1, j + 1, shift), corner(i, j + 1, shift)]
    const q = [a, add(mid(a, b), [0, (noise(seed + k * 3 + 50) - 0.5) * g * 0.4]), b, e, add(mid(e, f), [0, (noise(seed + k * 3 + 51) - 0.5) * g * 0.4]), f]
    const c = mid(mid(a, e), mid(b, f))
    const p = q.map((v) => mid(v, c, gap))
    return { c, d: `M${p.map(pt).join('L')}Z`, top: `M${pt(p[5])}L${pt(p[0])}L${pt(p[1])}L${pt(p[2])}`, tone: Math.floor(noise(seed + k * 7 + 99) * 3) }
  })
}

/*
 * Oco onde a casca esfarelou: a elipse girada c, rx, ry, rot, aberta no degrau from e alargando um pouco a cada degrau
 * depois; globes são os glóbulos que boiam nele (deslocamento do centro e raio); ribs desenha as costelas de galho por
 * cima (o peito); heart, o glóbulo grande que bate.
 */
type Hollow = { c: Pt; rx: number; ry: number; rot: number; from: number; globes?: [Pt, number][]; ribs?: boolean; heart?: boolean }
const growOf = (h: Hollow, n: number) => Math.min(1.25, 1 + (n - h.from) * 0.025)
const inside = (p: Pt, h: Hollow, n: number) => {
  const g = growOf(h, n)
  const a = (-h.rot * Math.PI) / 180
  const [dx, dy] = [p[0] - h.c[0], p[1] - h.c[1]]
  const [x, y] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]
  return (x / (h.rx * g)) ** 2 + (y / (h.ry * g)) ** 2 < 1
}
// Mancha seca do FADE_FROM em diante: a Cor sai dali e a fresta escurece; o centro, o raio e o degrau.
type Drain = [Pt, number, number]

/*
 * As frestas acesas por baixo das placas: o fundo escuro, os dois tons da Cor se alternando por cima (colour-shimmer) e
 * as manchas secas, onde ela já foi embora. box é a caixa que a parte ocupa.
 */
function Seams({ box: [x, y, w, h], n, drains = [] }: { box: [number, number, number, number]; n: number; drains?: Drain[] }) {
  const def = useDef()
  const v = 0.35 + vigorOf(n) * 0.65
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={CHAR} />
      <rect x={x} y={y} width={w} height={h} fill={def.url('colour-seam-a')} opacity={0.5 * v} />
      <rect className={STILL ? undefined : 'colour-shimmer'} x={x} y={y} width={w} height={h} fill={def.url('colour-seam-b')} opacity={0.5 * v} style={vars({ '--d': `${num(-noise(x + y) * 3)}s` })} />
      {drains.filter(([, , from]) => gone(from, n)).map(([c, r, from], k) => <path key={k} className={chip(from, n)} d={blob(c, r * 1.3, r, 7000 + k * 13 + from, 0.7)} fill={CHAR} />)}
    </g>
  )
}

/*
 * A casca por cima das frestas: as placas que restam, em três tons, com a borda acesa e a sombra embaixo; as que caem
 * num oco somem, e no degrau em que ele abre caem rolando (colour-shed). far pinta com os tons do lado de lá; as de
 * centro abaixo de belly levam o tom claro da barriga; as que ficam em cima das manchas secas desbotam.
 */
function Crust({ list, holes = [], n, s, far, drains = [], belly = Infinity }: { list: Plate[]; holes?: Hollow[]; n: number; s: number; far?: boolean; drains?: Drain[]; belly?: number }) {
  const def = useDef()
  const kept = useMemo(() => list.filter((p) => !holes.some((h) => gone(h.from, n) && inside(p.c, h, n))), [list, holes, n])
  const shed = useMemo(() => list.filter((p) => holes.some((h) => h.from === n && inside(p.c, h, n))), [list, holes, n])
  const base = (far ? FAR : SKIN)[s]
  const paths = [0, 1, 2, 3, 4, 5].map((t) => kept.filter((p) => p.tone + (p.c[1] > belly ? 3 : 0) === t).map((p) => p.d).join(''))
  return (
    <g>
      {paths.map((d, t) => <path key={t} d={d} fill={shade(t < 3 ? base : BELLY[s], [1.16, 1, 0.84][t % 3])} />)}
      <path d={kept.map((p) => p.d).join('')} fill={def.url('colour-crust-form')} />
      <path d={kept.map((p) => p.top).join('')} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={far ? 0.06 : 0.16} />
      {drains.filter(([, , from]) => gone(from, n)).map(([c, r], k) => <path key={k} d={blob(c, r * 1.2, r * 0.9, 7100 + k, 0.6)} fill={ASH_LIT} opacity={0.18} />)}
      {!STILL && shed.length > 0 && [0, 1, 2].map((j) => (
        <path key={j} className="colour-shed" d={shed.filter((_, k) => k % 3 === j).map((p) => p.d).join('')} fill={shade(base, 0.95 + j * 0.08)} stroke={INK} strokeWidth={0.3}
          style={vars({ '--dx': `${(j - 1) * 6}px`, '--turn': `${(j - 1) * 24}deg`, '--d': `${j * 0.06}s` })} />
      ))}
    </g>
  )
}

// O oco: o fundo da Cor (os dois tons se alternando), a sombra da casca por cima, os glóbulos, as costelas e o coração.
function HollowArt({ h, n }: { h: Hollow; n: number }) {
  const def = useDef()
  if (!gone(h.from, n)) return null
  const g = growOf(h, n)
  const t = tintAt(n)
  const seed = Math.round(h.c[0] * 7 + h.c[1] * 3)
  const [rx, ry] = [h.rx * g * 1.05, h.ry * g * 1.05]
  const turn = (h.rot * Math.PI) / 180
  const local = ([x, y]: Pt): Pt => add(h.c, [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)])
  const clip = def.id(`colour-hollow-${seed}`)
  return (
    <g className={chip(h.from, n)}>
      <clipPath id={clip}><path d={blob(h.c, rx, ry, seed, 0.45, h.rot)} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={h.c[0] - rx - 2} y={h.c[1] - ry - 2} width={rx * 2 + 4} height={ry * 2 + 4} fill={def.url('colour-depth')} />
        <rect className={STILL ? undefined : 'colour-shimmer'} x={h.c[0] - rx - 2} y={h.c[1] - ry - 2} width={rx * 2 + 4} height={ry * 2 + 4} fill={def.url('colour-depth-b')} style={vars({ '--d': `${num(-noise(seed) * 3)}s` })} />
        <path d={blob(local([0, -ry * 0.55]), rx * 1.1, ry * 0.7, seed + 1, 0.4, h.rot)} fill={INK} opacity={0.5} />
        {(h.globes ?? []).map(([off, r], k) => <Globe key={k} c={local(off)} r={r} n={n} seed={seed + k * 5} />)}
        {h.ribs && [-0.5, -0.1, 0.3, 0.7].map((u, k) => {
          const [a, b] = [local([u * rx, -ry * 1.1]), local([u * rx + rx * 0.24, ry * 1.1])]
          const m = add(mid(a, b), [-rx * 0.3, 0])
          return (
            <g key={k}>
              <path d={`M${pt(a)}Q${pt(m)} ${pt(b)}`} fill="none" stroke={INK} strokeWidth={3.6} strokeLinecap="round" />
              <path d={`M${pt(a)}Q${pt(m)} ${pt(b)}`} fill="none" stroke={shade(SKIN[0], 0.9)} strokeWidth={2.4} strokeLinecap="round" />
              <path d={`M${pt(a)}Q${pt(m)} ${pt(b)}`} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.4} transform="translate(-0.6 -0.4)" />
            </g>
          )
        })}
      </g>
      {h.heart && <Heart c={h.c} r={Math.min(rx, ry) * 0.5} n={n} />}
      <path d={blob(h.c, rx, ry, seed, 0.45, h.rot)} fill="none" stroke={t.core} strokeWidth={0.5} opacity={0.4 * vigorOf(n)} />
      <Sift at={local([rx * 0.2, ry * 0.9])} seed={seed + 3} n={n} />
      <Motes at={h.c} seed={seed + 7} n={n} />
    </g>
  )
}

/*
 * O coração: o glóbulo grande da pedra, preso nas costelas de galho, batendo (colour-beat, mais devagar com o dano);
 * no HEART_CRACK racha e passa a vazar.
 */
const HEART_CRACK = 21
function Heart({ c, r, n }: { c: Pt; r: number; n: number }) {
  const t = tintAt(n)
  const cracked = gone(HEART_CRACK, n)
  return (
    <g className={STILL || n >= STEPS ? undefined : 'colour-beat'} style={vars({ transformOrigin: origin(c), '--t': `${num(0.8 + (1 - vigorOf(n)) * 1.2)}s` })}>
      <Globe c={c} r={r} n={n} seed={7300} />
      {cracked && (
        <g className={chip(HEART_CRACK, n)}>
          <path d={`${crack(add(c, [-r * 0.8, -r * 0.3]), add(c, [r * 0.6, r * 0.5]), 4, r * 0.3, 7310)}${crack(add(c, [0, -r * 0.9]), add(c, [r * 0.2, r * 0.2]), 3, r * 0.2, 7320)}`} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d={`M${pt(add(c, [r * 0.6, r * 0.5]))}q1 4 0 ${num(6 + (n - HEART_CRACK) * 2)}`} fill="none" stroke={t.a} strokeWidth={1} opacity={0.8} />
        </g>
      )}
    </g>
  )
}

/*
 * Fenda: a rachadura de a até b, larga e escura, com a Cor acesa no fundo e o halo dela vazando pelas beiras; da ponta
 * de baixo cai cinza.
 */
type Rent = { a: Pt; b: Pt; from: number; w?: number }
function Rents({ list, n }: { list: Rent[]; n: number }) {
  const t = tintAt(n)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {list.filter(({ from }) => gone(from, n)).map(({ a, b, from, w = 2 }, k) => {
        const d = crack(a, b, 6, 2.4, 7400 + k * 11 + from, false)
        const low = a[1] > b[1] ? a : b
        return (
          <g key={k} className={chip(from, n)}>
            <path d={d} stroke={k % 2 ? t.a : t.b} strokeWidth={w + 3} opacity={0.15 * vigorOf(n)} />
            <path d={d} stroke={INK} strokeWidth={w + 1} />
            <path d={d} stroke={k % 2 ? t.a : t.b} strokeWidth={w * 0.45} opacity={0.4 + 0.6 * vigorOf(n)} />
            <path d={d} stroke={t.core} strokeWidth={w * 0.15} opacity={0.7 * vigorOf(n)} />
            <Sift at={low} seed={7450 + k} n={n} />
          </g>
        )
      })}
    </g>
  )
}

// --- Galhos: chifres e gravetos ---

/*
 * Galhada de chifre: a haste curva de root até tip, com os galhos (tines) saindo dela em u (0 a 1 ao longo da haste),
 * cada um uma galhada miúda (boughs). Um galho quebra no degrau from: fica o toco partido, e o pedaço cai (colour-shed).
 * crown é o degrau em que a ponta da haste (de crownAt em diante) se esfarela, levando os galhos de cima.
 */
type Tine = { u: number; deg: number; len: number; depth: number; seed: number; from?: number }
type Antler = { root: Pt; bend: Pt; tip: Pt; w: number; tines: Tine[]; crown?: number; crownAt?: number }
const quad = (a: Pt, c: Pt, b: Pt, u: number): Pt => mid(mid(a, c, u), mid(c, b, u), u)
const tinesOf = (a: Antler) => a.tines.map((t) => ({ t, b: boughs(quad(a.root, a.bend, a.tip, t.u), t.deg, t.len, t.depth, t.seed, 26) }))

function AntlerArt({ a, shape, n, far }: { a: Antler; shape: { t: Tine; b: Bough }[]; n: number; far?: boolean }) {
  const t = tintAt(n)
  const bark = far ? FAR[2] : shade(SKIN[1], 0.92)
  const crowned = a.crown !== undefined && gone(a.crown, n)
  const top = crowned ? a.crownAt ?? 0.6 : 1
  const beam = (u: number) => quad(a.root, a.bend, a.tip, u)
  const lit = n < STEPS && !far
  const steps = samples(10).filter((u) => u <= top)
  const beamPath = `M${steps.map((u) => pt(beam(u))).join('L')}`
  return (
    <g>
      <path d={beamPath} fill="none" stroke={INK} strokeWidth={a.w + 1.2} strokeLinecap="round" />
      <path d={beamPath} fill="none" stroke={bark} strokeWidth={a.w} strokeLinecap="round" />
      {shape.filter(({ t: tine }) => tine.u <= top).map(({ t: tine, b }, k) => {
        const broken = gone(tine.from ?? 0, n)
        const root = beam(tine.u)
        return broken ? (
          <g key={k}>
            <path d={`M${pt(root)}L${pt(add(root, polar(3, tine.deg)))}l1 -1l-0.6 1.6`} fill="none" stroke={bark} strokeWidth={a.w * 0.6} strokeLinecap="round" />
            <circle cx={num(add(root, polar(3, tine.deg))[0])} cy={num(add(root, polar(3, tine.deg))[1])} r={a.w * 0.25} fill={t.a} opacity={0.7 * vigorOf(n)} />
            {tine.from === n && !STILL && <g className="colour-shed" style={vars({ '--dx': '-10px', '--turn': '-80deg' })}><BoughArt b={b} w={a.w * 0.62} bark={bark} /></g>}
          </g>
        ) : (
          <g key={k}>
            <BoughArt b={b} w={a.w * 0.62} bark={bark} lit={far ? undefined : ASH_LIT} />
            {lit && b.tips.map((p, j) => <Witchfire key={j} at={p} size={far ? 0.9 : 1.2} tint={t} k={k * 3 + j} />)}
          </g>
        )
      })}
      {!crowned && lit && <Witchfire at={a.tip} size={1.5} tint={t} k={9} />}
      {crowned && (
        <g className={chip(a.crown ?? 0, n)}>
          <path d={`M${pt(beam(top))}l1.6 -2l0.8 1.6l1.4 -1.4`} fill="none" stroke={bark} strokeWidth={a.w * 0.8} strokeLinecap="round" />
          <circle cx={num(beam(top)[0])} cy={num(beam(top)[1])} r={a.w * 0.4} fill={t.a} opacity={0.8 * vigorOf(n)} />
          <Motes at={beam(top)} seed={7500} n={n} always />
        </g>
      )}
      <path d={beamPath} fill="none" stroke={ASH_LIT} strokeWidth={a.w * 0.2} opacity={far ? 0.08 : 0.3} transform="translate(-0.6 -0.4)" />
      {/* As fendas da casca de árvore ao longo da haste. */}
      <path d={samples(5).slice(1, -1).filter((u) => u < top).map((u) => `M${pt(add(beam(u), [-a.w * 0.2, 0]))}l${num(a.w * 0.3)} ${num(-a.w * 0.9)}`).join('')} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.6} />
    </g>
  )
}

/*
 * Gravetos secos espetados ao longo do dorso ou do pescoço, no lugar dos espinhos: cada um uma galhada miúda; os da
 * lista quebram no degrau dela (fica o toco), e a ponta dos inteiros arde fraca.
 */
type Twig = { root: Pt; deg: number; len: number; seed: number; from?: number }
const twigsOf = (list: Twig[]) => list.map((t) => ({ t, b: boughs(t.root, t.deg, t.len, 1, t.seed, 30) }))

function Twigs({ shape, n, far }: { shape: { t: Twig; b: Bough }[]; n: number; far?: boolean }) {
  const tint = tintAt(n)
  const bark = far ? FAR[3] : shade(SKIN[2], 0.9)
  return (
    <g>
      {shape.map(({ t, b }, k) => gone(t.from ?? 0, n) ? (
        <g key={k} className={chip(t.from ?? 0, n)}>
          <path d={`M${pt(t.root)}L${pt(add(t.root, polar(t.len * 0.3, t.deg)))}`} fill="none" stroke={bark} strokeWidth={1.4} strokeLinecap="round" />
          {t.from === n && !STILL && <g className="colour-shed" style={vars({ '--dx': `${(k % 3) * 4 - 4}px`, '--turn': `${(k % 2 ? 1 : -1) * 90}deg` })}><BoughArt b={b} w={1.4} bark={bark} /></g>}
        </g>
      ) : (
        <g key={k}>
          <BoughArt b={b} w={1.4} bark={bark} lit={far ? undefined : ASH_LIT} />
          {!far && n < STEPS && k % 2 === 0 && <Witchfire at={b.tips[0]} size={0.7} tint={tint} k={k} />}
        </g>
      ))}
    </g>
  )
}

// --- Defs ---

// Defs das peças, no começo das do Dragon (DragonLook.defs) e da isca; os tons da Cor do degrau n.
function Defs({ n = 0 }: { n?: number }) {
  const def = useDef()
  const t = tintAt(n)
  return (
    <defs>
      <linearGradient id={def.id('colour-crust-form')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={ASH_LIT} stopOpacity={0.2} />
        <stop offset=".4" stopColor={ASH_LIT} stopOpacity={0} />
        <stop offset=".75" stopColor={INK} stopOpacity={0.14} />
        <stop offset="1" stopColor={INK} stopOpacity={0.5} />
      </linearGradient>
      <radialGradient id={def.id('colour-glow')}>
        <stop offset="0" stopColor={t.core} stopOpacity={0.9} />
        <stop offset=".3" stopColor={t.a} stopOpacity={0.45} />
        <stop offset=".7" stopColor={t.b} stopOpacity={0.12} />
        <stop offset="1" stopColor={t.b} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('colour-globe')} cx=".4" cy=".35" r=".7">
        <stop offset="0" stopColor={t.core} />
        <stop offset=".35" stopColor={t.a} stopOpacity={0.9} />
        <stop offset=".8" stopColor={t.deep} stopOpacity={0.75} />
        <stop offset="1" stopColor={t.b} stopOpacity={0.9} />
      </radialGradient>
      <radialGradient id={def.id('colour-globe-b')} cx=".6" cy=".6" r=".7">
        <stop offset="0" stopColor={t.core} stopOpacity={0.6} />
        <stop offset=".4" stopColor={t.b} stopOpacity={0.85} />
        <stop offset=".85" stopColor={t.deep} stopOpacity={0.6} />
        <stop offset="1" stopColor={t.a} stopOpacity={0.9} />
      </radialGradient>
      <linearGradient id={def.id('colour-seam-a')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={t.a} />
        <stop offset=".35" stopColor={t.deep} />
        <stop offset=".6" stopColor={t.b} />
        <stop offset="1" stopColor={t.a} />
      </linearGradient>
      <linearGradient id={def.id('colour-seam-b')} x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={t.b} />
        <stop offset=".4" stopColor={t.a} />
        <stop offset=".7" stopColor={t.deep} />
        <stop offset="1" stopColor={t.b} />
      </linearGradient>
      <radialGradient id={def.id('colour-depth')} cx=".5" cy=".55" r=".6">
        <stop offset="0" stopColor={t.core} />
        <stop offset=".3" stopColor={t.a} />
        <stop offset=".75" stopColor={t.deep} />
        <stop offset="1" stopColor={INK} />
      </radialGradient>
      <radialGradient id={def.id('colour-depth-b')} cx=".45" cy=".5" r=".6">
        <stop offset="0" stopColor={t.core} stopOpacity={0.8} />
        <stop offset=".3" stopColor={t.b} />
        <stop offset=".75" stopColor={t.deep} stopOpacity={0.7} />
        <stop offset="1" stopColor={INK} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('colour-eye')} cx=".45" cy=".45" r=".6">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".25" stopColor={t.core} />
        <stop offset=".55" stopColor={t.a} />
        <stop offset="1" stopColor={t.deep} />
      </radialGradient>
      <radialGradient id={def.id('colour-eye-b')} cx=".55" cy=".5" r=".6">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".25" stopColor={t.core} />
        <stop offset=".55" stopColor={t.b} />
        <stop offset="1" stopColor={t.deep} />
      </radialGradient>
      {/* A película da asa: o furta-cor escuro de uma bolha de sabão contra a noite, e o brilho que corre por ela. */}
      <linearGradient id={def.id('colour-film')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3A3046" stopOpacity={0.92} />
        <stop offset=".25" stopColor="#2A3A44" stopOpacity={0.85} />
        <stop offset=".5" stopColor="#40324C" stopOpacity={0.8} />
        <stop offset=".75" stopColor="#2E4038" stopOpacity={0.85} />
        <stop offset="1" stopColor="#1E1A26" stopOpacity={0.95} />
      </linearGradient>
      <linearGradient id={def.id('colour-film-far')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#221C2A" />
        <stop offset=".5" stopColor="#1C2228" />
        <stop offset="1" stopColor="#100E14" />
      </linearGradient>
      <linearGradient id={def.id('colour-sheen')} x1="0" y1="0" x2="1" y2=".4">
        <stop offset="0" stopColor={t.a} stopOpacity={0} />
        <stop offset=".3" stopColor={t.a} stopOpacity={0.3} />
        <stop offset=".45" stopColor={t.core} stopOpacity={0.25} />
        <stop offset=".6" stopColor={t.b} stopOpacity={0.3} />
        <stop offset="1" stopColor={t.b} stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('colour-sheen-b')} x1="1" y1="0" x2="0" y2=".6">
        <stop offset="0" stopColor={t.b} stopOpacity={0} />
        <stop offset=".35" stopColor={t.b} stopOpacity={0.3} />
        <stop offset=".5" stopColor={t.core} stopOpacity={0.2} />
        <stop offset=".65" stopColor={t.a} stopOpacity={0.3} />
        <stop offset="1" stopColor={t.a} stopOpacity={0} />
      </linearGradient>
      {/* As faixas de cor da película, como as voltas que correm numa bolha. */}
      <pattern id={def.id('colour-swirl')} patternUnits="userSpaceOnUse" width={44} height={32}>
        {[0, 1, 2, 3].map((k) => (
          <path key={k} d={`M-4 ${6 + k * 7}q12 ${k % 2 ? -6 : 6} 24 0t24 0`} fill="none" stroke={k % 2 ? t.a : t.b} strokeWidth={1.6 - k * 0.2} opacity={0.14} />
        ))}
        <ellipse cx={30} cy={10} rx={6} ry={2.4} fill="none" stroke={t.core} strokeWidth={0.4} opacity={0.18} />
      </pattern>
      <linearGradient id={def.id('colour-column')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor={t.core} stopOpacity={0.95} />
        <stop offset=".15" stopColor={t.a} stopOpacity={0.7} />
        <stop offset=".5" stopColor={t.b} stopOpacity={0.4} />
        <stop offset="1" stopColor={t.a} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('colour-heap')} cx=".45" cy=".3" r=".75">
        <stop offset="0" stopColor={ASH_LIT} />
        <stop offset=".5" stopColor={ASH} />
        <stop offset="1" stopColor={CHAR} />
      </radialGradient>
      <radialGradient id={def.id('colour-puff')}>
        <stop offset="0" stopColor={ASH_LIT} stopOpacity={0.7} />
        <stop offset=".6" stopColor={ASH} stopOpacity={0.35} />
        <stop offset="1" stopColor={ASH} stopOpacity={0} />
      </radialGradient>
      {/* O cone do olhar, do olho (em cima, à direita) até o chão: forte na saída, quase sumindo embaixo. */}
      <linearGradient id={def.id('colour-cone')} x1="1" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={t.core} stopOpacity={0.8} />
        <stop offset=".3" stopColor={t.a} stopOpacity={0.6} />
        <stop offset=".75" stopColor={t.b} stopOpacity={0.4} />
        <stop offset="1" stopColor={t.b} stopOpacity={0.15} />
      </linearGradient>
    </defs>
  )
}

// --- Cabeça (nas coordenadas da cabeça do Dragon, antes de HEAD_FIT) ---

/*
 * A cabeça: a casca em placas miúdas sobre as frestas acesas, a galhada de lá (atrás da casca, que cobre a raiz dela) e
 * a de cá (por cima), o olho, a narina e, no sopro, a boca acesa. Ocos: a placa do crânio no HEAD_SKULL (com a órbita
 * alargando junto) e metade do focinho no SNOUT_FALL.
 */
const HEAD_SKULL = 11
const SNOUT_FALL = 20
const HEAD_PLATES = plates(130, 58, 300, 122, 6, 21000)
const HEAD_HOLES: Hollow[] = [
  { c: [264, 80], rx: 10, ry: 6.4, rot: -12, from: HEAD_SKULL, globes: [[[2, 1], 2.4]] },
  { c: [166, 100], rx: 17, ry: 8, rot: -6, from: SNOUT_FALL, globes: [[[-5, 1], 2.6], [[7, -1], 1.8]] },
]
const HEAD_DRAINS: Drain[] = [[[180, 96], 5, 22], [[256, 104], 4, 23]]
// A crista da sobrancelha, a dobra da bochecha e as fendas da casca de árvore no focinho.
const BROW = 'M214 80Q232 72 252 78'
const CHEEK = 'M262 112Q276 104 288 96'
const SNOUT_BARK = samples(7).map((u) => 150 + u * 100).map((x, k) => `M${num(x)} ${num(92 - (x - 150) * 0.08 + (k % 2) * 2)}l${num(-1 + noise(21050 + k) * 2)} ${num(8 + noise(21060 + k) * 6)}`).join('')

// As galhadas: a de lá (mais alta, atrás) e a de cá; o galho da frente da de cá quebra no degrau 3 e a coroa das duas
// se esfarela no ANTLER_CROWN.
const ANTLER_CROWN = 15
const ANTLERS: Antler[] = [
  {
    root: [276, 74], bend: [294, 46], tip: [322, 28], w: 4, crown: ANTLER_CROWN, crownAt: 0.5,
    tines: [{ u: 0.34, deg: -140, len: 13, depth: 2, seed: 21100 }, { u: 0.56, deg: -36, len: 12, depth: 2, seed: 21110 }, { u: 0.8, deg: -110, len: 10, depth: 1, seed: 21120 }],
  },
  {
    root: [258, 72], bend: [272, 40], tip: [300, 16], w: 5.2, crown: ANTLER_CROWN, crownAt: 0.55,
    tines: [
      { u: 0.28, deg: -152, len: 17, depth: 2, seed: 21130, from: 3 },
      { u: 0.46, deg: -44, len: 14, depth: 2, seed: 21140 },
      { u: 0.66, deg: -128, len: 13, depth: 2, seed: 21150 },
      { u: 0.86, deg: -62, len: 10, depth: 1, seed: 21160 },
    ],
  },
]
const ANTLER_SHAPES = ANTLERS.map(tinesOf)

/*
 * O ninho velho preso na forquilha da galhada, de onde os passarinhos fugiram (no conto, nenhum pousava mais na
 * fazenda): gravetos trançados e dois ovos cinzentos, maior que o de verdade para não sumir na cabeça encolhida; do
 * FEVER_FROM em diante um ovo racha e a Cor brilha dentro. Cai com a coroa da galhada, no ANTLER_CROWN.
 */
const NEST_AT = quad(ANTLERS[1].root, ANTLERS[1].bend, ANTLERS[1].tip, 0.46)
const NEST_WEAVE = Array.from({ length: 7 }, (_, k) => `M${num(NEST_AT[0] - 7 + noise(k + 21200) * 3)} ${num(NEST_AT[1] + 1 + (k % 3) * 1.2)}q${num(7 - k * 0.4)} ${num(2.4 + (k % 2))} ${num(13 - noise(k + 21210) * 3)} ${num(-1 - (k % 2) * 0.6)}`).join('')

function Nest({ n }: { n: number }) {
  const def = useDef()
  const t = tintAt(n)
  const [x, y] = NEST_AT
  const twig = shade(SKIN[2], 0.75)
  if (gone(ANTLER_CROWN, n) && (n !== ANTLER_CROWN || STILL)) return null
  const body = (
    <g transform={`translate(${x} ${y}) scale(1.7) translate(${-x} ${-y})`}>
      <path d={`M${x - 7.4} ${y}l-1.4 -1.6M${x + 7.4} ${y}l1.6 -1.2M${x - 4} ${y + 5}l-1 1.6`} fill="none" stroke={twig} strokeWidth={0.5} />
      <path d={`M${x - 7.4} ${y}Q${x - 6} ${y + 5.6} ${x} ${y + 5.8}Q${x + 6} ${y + 5.6} ${x + 7.4} ${y}Z`} fill={twig} stroke={INK} strokeWidth={0.5} />
      <path d={NEST_WEAVE} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.5} />
      <ellipse cx={x - 2} cy={y - 0.6} rx={2.2} ry={1.6} fill={ASH_LIT} stroke={INK} strokeWidth={0.3} />
      <ellipse cx={x + 2.4} cy={y - 0.4} rx={2} ry={1.5} fill={ASH} stroke={INK} strokeWidth={0.3} />
      {gone(FEVER_FROM, n) && (
        <g>
          <circle cx={x + 2.4} cy={y - 0.6} r={4} fill={def.url('colour-glow')} />
          <path d={`M${x + 1} ${y - 1}l1 0.8l0.8 -1l0.8 0.9l0.8 -0.7`} fill="none" stroke={t.core} strokeWidth={0.5} />
        </g>
      )}
    </g>
  )
  return gone(ANTLER_CROWN, n) ? <g className="colour-shed" style={vars({ '--dx': '-14px', '--turn': '-120deg' })}>{body}</g> : body
}

// Os gravetos da bochecha, para trás, no lugar dos espinhos da nuca.
const CHEEK_TWIGS = twigsOf([{ root: [286, 98], deg: -8, len: 10, seed: 21170 }, { root: [290, 106], deg: 12, len: 8, seed: 21180 }, { root: [282, 90], deg: -30, len: 9, seed: 21190 }])

/*
 * O olho: o buraco fundo na casca, com a Cor no fundo em vez de olho, os dois tons se alternando, a voluta girando
 * devagar no meio (colour-spin) e o halo; alarga com a placa do crânio, ganha as franjas de cor do FADE_FROM em diante
 * (a Cor se desdobrando, como luz num prisma, colour-fringe) e escurece no EYE_DIM.
 */
const EYE: Pt = [233, 86]
const EYE_DIM = 22

function Eye({ n }: { n: number }) {
  const def = useDef()
  const t = tintAt(n)
  const r = gone(HEAD_SKULL, n) ? 7 : 5.6
  const dim = gone(EYE_DIM, n) || n >= STEPS
  const [x, y] = EYE
  return (
    <g>
      <path d={blob(EYE, r + 2.6, r * 0.8 + 2.2, 21200, 0.35)} fill={INK} />
      <path d={blob(EYE, r + 2.6, r * 0.8 + 2.2, 21200, 0.35)} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.3} transform="translate(-0.5 -0.6)" />
      {!dim && <ellipse cx={x} cy={y} rx={r * 2.6} ry={r * 2} fill={def.url('colour-glow')} opacity={0.5 * vigorOf(n)} />}
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.78} fill={def.url('colour-eye')} opacity={dim ? 0.3 : 1} />
      {!dim && <ellipse className={STILL ? undefined : 'colour-shimmer'} cx={x} cy={y} rx={r} ry={r * 0.78} fill={def.url('colour-eye-b')} style={vars({ '--d': '-0.7s' })} />}
      <g className={STILL || dim ? undefined : 'colour-spin'} style={vars({ transformOrigin: origin(EYE), '--t': '9s' })}>
        <path d={`M${x} ${y}q${num(r * 0.5)} ${num(-r * 0.4)} ${num(r * 0.7)} 0q${num(-r * 0.1)} ${num(r * 0.6)} ${num(-r * 0.8)} ${num(r * 0.5)}q${num(-r * 0.6)} ${num(-r * 0.2)} ${num(-r * 0.5)} ${num(-r * 0.8)}`} fill="none" stroke={dim ? ASH : t.core} strokeWidth={0.6} opacity={0.8} />
      </g>
      {gone(FADE_FROM, n) && !dim && [[-1.4, t.a], [1.4, t.b], [0, t.core]].map(([dx, c], k) => (
        <ellipse key={k} className={STILL ? undefined : 'colour-fringe'} cx={x + (dx as number)} cy={y} rx={r + 1.4 + k} ry={r * 0.78 + 1.2 + k} fill="none" stroke={c as string} strokeWidth={0.6}
          style={vars({ '--d': `${-k * 0.4}s` })} />
      ))}
      <ellipse cx={x - r * 0.35} cy={y - r * 0.35} rx={r * 0.3} ry={r * 0.16} fill="#FFFFFF" opacity={dim ? 0.2 : 0.7} />
      {/* A borda de cima da órbita, a casca que pende sobre o olho. */}
      <path d={`M${num(x - r - 3)} ${num(y - r * 0.5)}Q${x} ${num(y - r - 4)} ${num(x + r + 3)} ${num(y - r * 0.4)}L${num(x + r + 2)} ${num(y - r * 0.8)}Q${x} ${num(y - r - 6)} ${num(x - r - 2)} ${num(y - r * 0.9)}Z`} fill={SKIN[1]} stroke={INK} strokeWidth={0.5} />
    </g>
  )
}

function Head({ n, s, jaw }: { n: number; s: number; jaw: JawMotion }) {
  const def = useDef()
  const t = tintAt(n)
  const vigor = vigorOf(n)
  return (
    <g>
      <AntlerArt a={ANTLERS[0]} shape={ANTLER_SHAPES[0]} n={n} far />
      <g clipPath="url(#dragon-head-clip)">
        <Seams box={[128, 56, 174, 68]} n={n} drains={HEAD_DRAINS} />
        <Crust list={HEAD_PLATES} holes={HEAD_HOLES} n={n} s={s} drains={HEAD_DRAINS} />
        <path d={SNOUT_BARK} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.55} />
        <ellipse cx={190} cy={88} rx={34} ry={3} fill={ASH_LIT} opacity={0.1} />
        <ellipse cx={262} cy={106} rx={22} ry={9} fill={INK} opacity={0.25} />
      </g>
      {HEAD_HOLES.map((h, k) => <HollowArt key={k} h={h} n={n} />)}
      <path d={BROW} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={BROW} fill="none" stroke={shade(SKIN[s], 1.1)} strokeWidth={1.8} strokeLinecap="round" />
      <path d={BROW} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.4} transform="translate(0 -0.8)" />
      <path d={CHEEK} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.5} />
      <Eye n={n} />
      {/* A narina: uma fenda na casca, com a Cor no fundo, de onde sai o bafo dela. */}
      <path d="M144 96.5Q150 93 156 96.5Q150 99.8 144 96.5Z" fill={INK} />
      <path d="M146 96.4Q150 95 154 96.4" fill="none" stroke={t.a} strokeWidth={0.6} opacity={0.6 * vigor} />
      {n >= LURE_STEPS && <Motes at={[148, 94]} seed={21250} count={2} n={n} always />}
      <Twigs shape={CHEEK_TWIGS} n={n} />
      <AntlerArt a={ANTLERS[1]} shape={ANTLER_SHAPES[1]} n={n} />
      <Nest n={n} />
      {/* No sopro, o fundo da boca acende com a Cor. */}
      {vigor > 0 && (
        <g opacity={0}>
          {jaw.sync('opacity', '0', num(0.4 + vigor * 0.5))}
          <ellipse cx={220} cy={120} rx={40} ry={10} fill={def.url('colour-glow')} />
          <ellipse cx={220} cy={120} rx={14} ry={3} fill={t.core} opacity={0.6} />
        </g>
      )}
      {/* A beira do lábio de cima: a casca grossa e rachada, sem dentes de verdade, só lascas. */}
      <path d="M144 106Q150 112 184 114.6Q222 116.6 268 115.4" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M146 105Q152 110.6 184 113.2Q222 115.2 268 114" fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.3} />
      <path d={samples(9).map((u) => 156 + u * 104).map((x, k) => `M${num(x)} ${num(114 + (x - 156) * 0.012)}l${num(1 + (k % 2))} ${num(3 + noise(21260 + k) * 2.4)}l${num(1.4 + (k % 2))} ${num(-3 - noise(21270 + k) * 2)}`).join('')} fill={ASH} stroke={INK} strokeWidth={0.4} />
    </g>
  )
}

/*
 * A mandíbula: a casca, a fenda do JAW_CRACK e o oco do JAW_HOLE; do degrau 8 em diante, cai cinza do lábio de baixo.
 */
const JAW_CRACK = 6
const JAW_PLATES = plates(140, 108, 300, 146, 5.5, 21300)
const JAW_RENTS: Rent[] = [{ a: [194, 122], b: [228, 139], from: JAW_CRACK, w: 1.6 }]
const JAW_HOLES: Hollow[] = [{ c: [250, 128], rx: 9, ry: 5, rot: 4, from: 17, globes: [[[0, 0], 2]] }]
const JAW_DRAINS: Drain[] = [[[176, 124], 4, 21]]
const LIP_ASH: Pt[] = [[204, 135], [244, 138], [178, 130]]

function Jaw({ n, s }: { n: number; s: number }) {
  return (
    <g>
      <g clipPath="url(#dragon-jaw-clip)">
        <Seams box={[140, 108, 160, 38]} n={n} drains={JAW_DRAINS} />
        <Crust list={JAW_PLATES} holes={JAW_HOLES} n={n} s={s} drains={JAW_DRAINS} belly={130} />
        <path d="M160 123Q220 128 284 122" fill="none" stroke={ASH_LIT} strokeWidth={0.6} opacity={0.18} />
      </g>
      {JAW_HOLES.map((h, k) => <HollowArt key={k} h={h} n={n} />)}
      <Rents list={JAW_RENTS} n={n} />
      {LIP_ASH.map((p, k) => <Sift key={k} at={p} seed={21350 + k * 5} fall={20 + k * 6} n={n} />)}
    </g>
  )
}

// --- Pescoço (nas coordenadas do pescoço do Dragon) ---

/*
 * Pescoço: a casca em placas sobre as frestas, os gravetos pelo dorso (metade quebra no NECK_SNAP) e as três fendas do
 * degrau 3; o oco do NECK_HOLE, com o glóbulo, e a mancha seca do 20.
 */
const NECK_TOP = curveOf(NECK, 0)
const NECK_BELLY = curveOf(NECK, 3)
// Ponto do pescoço: t corre da base (0) à cabeça (1), u do dorso (0) à garganta (1).
const across = (t: number, u: number) => mid(at(NECK_TOP, t), at(NECK_BELLY, 1 - t), u)
const NECK_SNAP = 6
const NECK_PLATES = plates(240, 70, 392, 250, 7, 21400)
const NECK_RENTS: Rent[] = [
  { a: across(0.22, 0.3), b: across(0.28, 0.62), from: 3 },
  { a: across(0.3, 0.26), b: across(0.36, 0.58), from: 3 },
  { a: across(0.38, 0.34), b: across(0.44, 0.7), from: 3, w: 1.8 },
]
const NECK_HOLES: Hollow[] = [{ c: across(0.52, 0.48), rx: 8, ry: 5.6, rot: -42, from: 13, globes: [[[0, 0], 2.8]] }]
const NECK_DRAINS: Drain[] = [[across(0.3, 0.42), 6, 20]]
const NECK_TWIGS = twigsOf(samples(8).slice(1, -1).map((t, k) => ({ root: across(t, 0.04), deg: -60 - t * 30 + (noise(21450 + k) - 0.5) * 20, len: 7 + (1 - t) * 7, seed: 21460 + k, from: k % 2 ? NECK_SNAP : undefined })))
// As fendas da casca de árvore ao longo do pescoço, atravessadas como os anéis dele.
const NECK_BARK = samples(14).slice(1, -1).map((t, k) => crack(across(t, 0.1), across(t + 0.02, 0.9), 3, 1.6, 21480 + k * 5)).join('')

function Neck({ n, s }: { n: number; s: number }) {
  return (
    <g>
      <g clipPath="url(#dragon-neck-clip)">
        <Seams box={[238, 68, 156, 184]} n={n} drains={NECK_DRAINS} />
        <Crust list={NECK_PLATES} holes={NECK_HOLES} n={n} s={s} drains={NECK_DRAINS} />
        <path d={NECK_BARK} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.4} />
        <path d={`M${pt(across(0.05, 0.12))}Q${pt(across(0.5, 0.02))} ${pt(across(0.95, 0.15))}`} fill="none" stroke={ASH_LIT} strokeWidth={1.4} opacity={0.12} />
        <path d={`M${pt(across(0.1, 0.92))}Q${pt(across(0.5, 1))} ${pt(across(0.9, 0.9))}`} fill="none" stroke={INK} strokeWidth={4} opacity={0.3} />
      </g>
      {NECK_HOLES.map((h, k) => <HollowArt key={k} h={h} n={n} />)}
      <Rents list={NECK_RENTS} n={n} />
      <Twigs shape={NECK_TWIGS} n={n} />
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

/*
 * Tronco: a casca em placas grandes (claras na barriga), o veio da casca de árvore correndo ao comprido, os gravetos
 * pelo dorso (metade quebra no BACK_SNAP) e as feridas, em ordem: o oco do flanco (4), o peito aberto com as costelas
 * de galho e o coração (7), as flores do ombro e a fenda do flanco (9), o encaixe da asa de lá (12), a barriga partida,
 * de onde os glóbulos saem boiando (14), as fendas da garupa (17), o toco da cauda (18) e as manchas secas do 19 ao 23.
 */
const TORSO_PLATES = plates(326, 136, 554, 260, 8.5, 21500)
const BELLY_SPLIT = 14
const FAR_SOCKET = 12
const BACK_SNAP = 13
const HEART_HOLE: Hollow = { c: [422, 208], rx: 12, ry: 16, rot: 6, from: 7, ribs: true, heart: true }
const TORSO_HOLES: Hollow[] = [
  { c: [452, 172], rx: 10, ry: 7, rot: -10, from: 4, globes: [[[-3, 1], 3.2]] },
  HEART_HOLE,
  { c: [408, 152], rx: 11, ry: 5.5, rot: -6, from: FAR_SOCKET },
  { c: [424, 240], rx: 28, ry: 5.5, rot: -2, from: BELLY_SPLIT, globes: [[[-18, 0], 2.2], [[0, 1], 2.8], [[16, -1], 2]] },
]
const TORSO_RENTS: Rent[] = [{ a: [446, 190], b: [458, 228], from: 9 }, { a: [498, 164], b: [530, 184], from: 17, w: 2.6 }, { a: [516, 172], b: [538, 200], from: 17, w: 1.6 }]
const SHOULDER_BLOOMS: Bloom[] = [[[398, 186], 3.4, 9], [[410, 182], 3, 9], [[402, 198], 2.8, 9], [[390, 200], 2.4, 9], [[418, 190], 2.2, 9]]
const TORSO_DRAINS: Drain[] = [[[472, 158], 7, 19], [[514, 168], 6, 20], [[400, 198], 6, 21], [[440, 228], 6, 22], [[486, 148], 6, 23]]
const BACK_TWIGS = twigsOf([...samples(5).slice(1).map((u) => at(curveOf(TORSO, 0), u)), ...samples(6).slice(1, -1).map((u) => at(curveOf(TORSO, 1), u))]
  .map((p, k) => ({ root: add(p, [0, 2]), deg: -96 + k * 5 + (noise(21560 + k) - 0.5) * 24, len: 8 + noise(21570 + k) * 7, seed: 21580 + k, from: k % 2 ? BACK_SNAP : undefined })))
// O veio da casca de árvore, ao comprido do corpo, e as dobras do ombro.
const TORSO_BARK = [150, 162, 176, 190, 204, 218, 230].map((y, k) => crack([340 + k * 3, y + 6], [540 - k * 4, y - 4 + k], 9, 2.2, 21600 + k * 13)).join('')
const SHOULDER_FOLDS = 'M392 160Q384 190 396 222M404 158Q398 186 408 214M500 160Q508 188 498 220'
// De onde cai a cinza do ventre do degrau 8 em diante, uma a mais a cada três degraus.
const BELLY_SIFT: Pt[] = [[384, 248], [452, 244], [500, 240], [420, 246], [470, 244], [404, 250]]
const TAIL_ROOT = TAIL_REST[0]
const TAIL_FALL = 18
const STUMP_BONES = [boughs(add(TAIL_ROOT, [2, -6]), 6, 12, 1, 21620, 40), boughs(add(TAIL_ROOT, [2, 8]), 24, 10, 1, 21630, 36)]

/*
 * Os bichos que as flores erradas atraem, como os do conto, de cores e jeitos que não eram de bicho nenhum: cada um dá
 * voltas em torno de uma flor (colour-orbit), no seu raio e no seu tempo, batendo as asas (colour-flutter); somem quando
 * as flores murcham.
 */
const SWARM = SHOULDER_BLOOMS.slice(0, 3).flatMap(([c], j) => [0, 1].map((k): [Pt, number, number, number] => [c, 5 + noise(21770 + j * 2 + k) * 6, 2 + noise(21780 + j * 2 + k) * 3, noise(21790 + j * 2 + k) * 4]))

function Swarm({ n }: { n: number }) {
  const t = tintAt(n)
  if (STILL || !gone(SHOULDER_BLOOMS[0][2], n) || n >= FADE_FROM) return null
  return (
    <g>
      {SWARM.map(([[x, y], r, s, d], k) => (
        <g key={k} className="colour-orbit" style={vars({ transformOrigin: origin([x, y]), '--t': `${num(s)}s`, '--d': `${num(-d)}s` })}>
          <g transform={`translate(${num(x + r)} ${num(y - r * 0.3)})`}>
            <g className="colour-flutter" style={vars({ '--d': `${num(-d * 0.1)}s` })}>
              <ellipse cx={-0.8} cy={-0.5} rx={1.2} ry={0.5} fill={k % 2 ? t.a : t.b} opacity={0.75} transform="rotate(-30)" />
              <ellipse cx={0.8} cy={-0.5} rx={1.2} ry={0.5} fill={k % 2 ? t.b : t.a} opacity={0.75} transform="rotate(30)" />
            </g>
            <ellipse cx={0} cy={0} rx={0.9} ry={0.35} fill={CHAR} />
          </g>
        </g>
      ))}
    </g>
  )
}

/*
 * Os glóbulos que saem da barriga partida: cada um sobe boiando, incha e estoura num anel, e outro vem no lugar
 * (colour-float, cada um no seu tempo).
 */
const FLOATERS: [Pt, number, number][] = [[[408, 238], 2.4, 0], [[426, 240], 3, 1.3], [[442, 238], 2, 2.6]]

function Floaters({ n }: { n: number }) {
  const t = tintAt(n)
  if (STILL || n >= STEPS) return null
  return (
    <g>
      {FLOATERS.map(([c, r, d], k) => (
        <g key={k} className="colour-float" style={vars({ '--d': `${-d}s`, '--dx': `${(k - 1) * 10}px`, transformOrigin: origin(c) })}>
          <Globe c={c} r={r} n={n} seed={21640 + k} />
          <circle className="colour-pop" cx={c[0]} cy={c[1]} r={r * 1.6} fill="none" stroke={k % 2 ? t.a : t.b} strokeWidth={0.6} style={vars({ transformOrigin: origin(c) })} />
        </g>
      ))}
    </g>
  )
}

// O toco da cauda: o corte de casca, o oco da Cor e as pontas de galho partidas saindo dele, soltando cinza e ciscos.
function TailStump({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = TAIL_ROOT
  return (
    <g className={chip(TAIL_FALL, n)}>
      <path d={blob([x + 4, y + 2], 9, 27, 21650, 0.7, -28)} fill={CHAR} stroke={INK} strokeWidth={0.6} />
      <path d={blob([x + 4, y + 2], 7.4, 23, 21651, 0.5, -28)} fill={def.url('colour-depth')} />
      <path className={STILL ? undefined : 'colour-shimmer'} d={blob([x + 4, y + 2], 7.4, 23, 21651, 0.5, -28)} fill={def.url('colour-depth-b')} />
      {STUMP_BONES.map((b, k) => <BoughArt key={k} b={b} w={2.4} bark={shade(SKIN[3], 0.9)} lit={ASH_LIT} />)}
      <Sift at={[x + 6, y + 22]} seed={21660} n={n} fall={60} />
      <Sift at={[x + 2, y + 10]} seed={21665} n={n} fall={70} />
      <Motes at={[x + 4, y - 4]} seed={21670} count={3} n={n} always />
    </g>
  )
}

function Torso({ n, s }: { n: number; s: number }) {
  return (
    <g>
      <g clipPath="url(#dragon-torso-clip)">
        <Seams box={[324, 134, 232, 128]} n={n} drains={TORSO_DRAINS} />
        <Crust list={TORSO_PLATES} holes={TORSO_HOLES} n={n} s={s} drains={TORSO_DRAINS} belly={232} />
        <path d={TORSO_BARK} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.4} />
        <path d={SHOULDER_FOLDS} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.3} />
        <path d="M352 166Q430 142 520 160" fill="none" stroke={ASH_LIT} strokeWidth={3} opacity={0.08} />
        <path d="M344 238Q430 256 530 236" fill="none" stroke={INK} strokeWidth={6} opacity={0.25} />
      </g>
      {TORSO_HOLES.map((h, k) => <HollowArt key={k} h={h} n={n} />)}
      <Rents list={TORSO_RENTS} n={n} />
      <Blooms list={SHOULDER_BLOOMS} n={n} />
      <Swarm n={n} />
      <Twigs shape={BACK_TWIGS} n={n} />
      {gone(BELLY_SPLIT, n) && <Floaters n={n} />}
      {n >= 8 && BELLY_SIFT.slice(0, 1 + Math.floor((n - 8) / 3)).map((p, k) => <Sift key={k} at={p} seed={21680 + k * 5} fall={56} n={n} />)}
      {gone(TAIL_FALL, n) && <TailStump n={n} />}
    </g>
  )
}

/*
 * Asa: a membrana é uma película furta-cor, escura como uma bolha de sabão contra a noite, com as voltas de cor
 * correndo por ela (colour-swirl) e o brilho que atravessa de uma ponta à outra (colour-shimmer); os ossos são galhos
 * secos, com o fio da Cor por dentro. O dano estoura a película em furos (RIPS), de beira enrolada e acesa como a de uma
 * bolha estourada, e em rasgões (SLASHES); no WING_SHRED ela se desfia toda. Tudo em frações da caixa da membrana.
 */
const WING_SHRED = 22
const RIPS: [number, number, number, number, number][] = [[0.56, 0.5, 0.08, 0.07, 5], [0.78, 0.36, 0.06, 0.08, 16], [0.34, 0.7, 0.06, 0.05, WING_SHRED], [0.7, 0.64, 0.05, 0.04, WING_SHRED], [0.46, 0.3, 0.04, 0.05, WING_SHRED]]
const SLASHES: [Pt, Pt, number, number][] = [[[0.26, 0.36], [0.56, 0.66], 0.024, 10], [[0.6, 0.72], [0.88, 0.52], 0.02, WING_SHRED], [[0.2, 0.5], [0.4, 0.84], 0.016, WING_SHRED]]
// Rasgão de a até b (em 0 a 100) de meia-largura w: a lente torta, com a borda serrilhada.
const slash = (a: Pt, b: Pt, w: number, seed: number) => {
  const len = dist(a, b)
  const [nx, ny] = [(a[1] - b[1]) / len, (b[0] - a[0]) / len]
  const side = (d: number) => samples(8).map((u, k) => {
    const bulge = Math.sin(u * Math.PI) * w * (0.7 + noise(seed + k + (d > 0 ? 0 : 20)) * 0.6) * d
    return pt(add(mid(a, b, u), [nx * bulge, ny * bulge]))
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
// As abas enroladas na beira de um furo (em 0 a 100): pontas de película viradas para fora.
const flaps = ([x, y]: Pt, rx: number, ry: number, seed: number) => [0, 1, 2, 3, 4].map((k) => {
  const a = (k / 5) * Math.PI * 2 + noise(seed + k)
  const root: Pt = [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
  return `M${pt(root)}l${num(Math.cos(a + 0.4) * rx * 0.5)} ${num(Math.sin(a + 0.4) * ry * 0.5)}l${num(-Math.cos(a) * rx * 0.3)} ${num(-Math.sin(a) * ry * 0.3)}Z`
}).join('')

function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const def = useDef()
  const t = tintAt(n)
  const clip = `url(#${id}-clip)`
  const rips = RIPS.filter(([, , , , from]) => from <= n)
  const slashes = SLASHES.filter(([, , , from]) => from <= n)
  const shred = gone(WING_SHRED, n)
  return (
    <g>
      <use href={`#${id}-membrane`} fill={def.url(far ? 'colour-film-far' : 'colour-film')} fillRule="evenodd" opacity={shred ? 0.7 : 1} />
      <use href={`#${id}-membrane`} fill={def.url('colour-swirl')} fillRule="evenodd" opacity={far ? 0.4 : vigorOf(n) * 0.6 + 0.4} />
      {!far && <use href={`#${id}-membrane`} fill={def.url('colour-sheen-b')} fillRule="evenodd" opacity={0.6} />}
      {!far && <use className={STILL ? undefined : 'colour-shimmer'} href={`#${id}-membrane`} fill={def.url('colour-sheen')} fillRule="evenodd" style={vars({ '--d': '-1.1s', '--t': '3.4s' })} />}
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={4.4} opacity={0.75} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={far ? FAR[2] : shade(SKIN[1], 0.95)} strokeWidth={2.8} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={0.6} strokeDasharray="1.4 3 0.6 4" opacity={0.6} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={far ? 0.1 : 0.3} clipPath={clip} transform="translate(-0.6 -0.6)" />
      <g opacity={vigorOf(n) * (far ? 0.25 : 0.55)}>
        <use href={`#${id}-veins`} fill="none" stroke={t.a} strokeWidth={0.6} clipPath={clip} />
      </g>
      {rips.length + slashes.length > 0 && (
        <>
          <defs>
            <pattern id={`${id}-rips`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              <g transform="scale(.01)">
                {rips.map(([x, y, rx, ry, from], k) => (
                  <g key={k}>
                    <path d={blob([x * 100, y * 100], rx * 136, ry * 136, 21700 + k, 0.9)} fill={k % 2 ? t.b : t.a} opacity={0.7} />
                    <path d={blob([x * 100, y * 100], rx * 118, ry * 118, 21705 + k, 0.9)} fill="#3A3046" />
                    <path d={blob([x * 100, y * 100], rx * 100, ry * 100, 21710 + k, 0.9)} fill="#0A0810" />
                    <path d={flaps([x * 100, y * 100], rx * 112, ry * 112, 21715 + k + from)} fill="#4A3C58" stroke={t.core} strokeWidth={0.15} />
                  </g>
                ))}
                {slashes.map(([a, b, w, from], k) => (
                  <g key={k}>
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 160, 21720 + k + from)} fill={k % 2 ? t.a : t.b} opacity={0.6} />
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 130, 21725 + k + from)} fill="#3A3046" />
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 100, 21730 + k + from)} fill="#0A0810" />
                  </g>
                ))}
                {/* Desfiada: os fiapos de película pendendo da beira de baixo. */}
                {shred && Array.from({ length: 9 }, (_, k) => (
                  <path key={k} d={`M${num(14 + k * 9)} ${num(88 - (k % 3) * 4)}l1.4 ${num(6 + noise(21740 + k) * 8)}l1.6 ${num(-5 - noise(21750 + k) * 6)}Z`} fill="#0A0810" />
                ))}
              </g>
            </pattern>
          </defs>
          <use href={`#${id}-membrane`} fill={`url(#${id}-rips)`} fillRule="evenodd" />
        </>
      )}
    </g>
  )
}

/*
 * Patas: na coxa (nas coordenadas de repouso da pata), a casca em placas, o veio atravessado; feridas: o oco da coxa de
 * trás (8), a fenda da pata da frente e as flores da coxa (16), e a coxa de trás esfarelando (21).
 */
type Kind = 'front' | 'hind'
const limbOf = (kind: Kind) => (kind === 'hind' ? HIND_LIMB : FRONT_LIMB)
type Box = [number, number, number, number]
// A caixa em volta dos ossos k e k + 1 da pata, com a meia-largura dela de folga.
const boneBox = (kind: Kind, k: number, pad = 1.3): Box => {
  const { rest, half } = limbOf(kind)
  const [a, b] = [rest[k], rest[k + 1]]
  const w = half[k] * pad
  return [Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.abs(a[0] - b[0]) + w * 2, Math.abs(a[1] - b[1]) + w * 2]
}
const platesIn = ([x, y, w, h]: Box, g: number, seed: number) => plates(x, y, x + w, y + h, g, seed)
const THIGH_BOX = { front: boneBox('front', 0), hind: boneBox('hind', 0) }
const THIGH_PLATES = { front: platesIn(THIGH_BOX.front, 6, 21800), hind: platesIn(THIGH_BOX.hind, 7.5, 21850) }
const thighBark = (kind: Kind) => {
  const { rest, half } = limbOf(kind)
  return samples(6).slice(1, -1).map((u, k) => {
    const c = mid(rest[0], rest[1], u)
    return crack(add(c, [-half[0], -2]), add(c, [half[0], -1]), 4, 1.4, 21900 + k * 7 + (kind === 'hind' ? 50 : 0))
  }).join('')
}
const THIGH_BARK = { front: thighBark('front'), hind: thighBark('hind') }
const HIND_CRUMBLE = 21
const LEG_HOLES: Record<Kind, Hollow[]> = {
  front: [],
  hind: [{ c: [480, 234], rx: 6, ry: 9, rot: 22, from: 8, globes: [[[0, 1], 2.4]] }, { c: [502, 214], rx: 10, ry: 13, rot: 30, from: HIND_CRUMBLE, globes: [[[2, -3], 2.8], [[-2, 5], 1.8]] }],
}
const LEG_RENTS: Record<Kind, Rent[]> = { front: [{ a: [362, 208], b: [372, 240], from: 16 }], hind: [] }
const LEG_BLOOMS: Record<Kind, Bloom[]> = { front: [], hind: [[[508, 210], 2.4, 16], [[516, 224], 2, 16], [[498, 202], 1.8, 16], [[490, 222], 1.6, 16]] }
const LEG_DRAINS: Record<Kind, Drain[]> = { front: [[[362, 206], 5, 21]], hind: [[[500, 240], 6, 20], [[476, 206], 5, 23]] }

function Limb({ kind, n, s }: { kind: Kind; n: number; s: number }) {
  return (
    <g>
      <Seams box={THIGH_BOX[kind]} n={n} drains={LEG_DRAINS[kind]} />
      <Crust list={THIGH_PLATES[kind]} holes={LEG_HOLES[kind]} n={n} s={s} drains={LEG_DRAINS[kind]} />
      <path d={THIGH_BARK[kind]} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.45} />
      {LEG_HOLES[kind].map((h, k) => <HollowArt key={k} h={h} n={n} />)}
      <Rents list={LEG_RENTS[kind]} n={n} />
      <Blooms list={LEG_BLOOMS[kind]} n={n} />
    </g>
  )
}

/*
 * Canela (k 1) e metatarso (k 2), nas coordenadas de repouso da pata: a casca em placas miúdas e o veio; do ROOTS_FROM
 * em diante, as raízes da Cor descem do pé para a terra, finas e acesas, balançando (colour-sway).
 */
const ROOTS_FROM = 16
const shinOf = (kind: Kind, k: number) => {
  const { rest, half } = limbOf(kind)
  const box = boneBox(kind, k)
  return {
    box,
    plates: platesIn(box, Math.max(3.4, half[k] * 0.55), 21950 + k * 31 + (kind === 'hind' ? 100 : 0)),
    bark: samples(4).slice(1, -1).map((u, j) => {
      const c = mid(rest[k], rest[k + 1], u)
      return crack(add(c, [-half[k] * 1.1, -1]), add(c, [half[k] * 1.1, 0]), 3, 1, 22000 + k * 9 + j)
    }).join(''),
    roots: [0, 1, 2].map((j) => boughs(add(rest[3], [(j - 1) * half[3] * 0.6, half[3] * 0.4]), 90 + (j - 1) * 24, 10 + j * 2, 1, 22050 + j * 7 + k, 34)),
  }
}
const SHINS = { front: [1, 2].map((k) => shinOf('front', k)), hind: [1, 2].map((k) => shinOf('hind', k)) }

function Shin({ kind, k, n, s }: { kind: Kind; k: number; n: number; s: number }) {
  const t = tintAt(n)
  const { box, plates: list, bark, roots } = SHINS[kind][k - 1]
  return (
    <g>
      <Seams box={box} n={n} />
      <Crust list={list} n={n} s={s} />
      <path d={bark} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.45} />
      {k === 2 && gone(ROOTS_FROM, n) && n < STEPS && roots.map((b, j) => (
        <g key={j} className={STILL ? chip(ROOTS_FROM, n) : 'colour-sway'} style={vars({ transformOrigin: origin(add(limbOf(kind).rest[3], [0, 4])), '--d': `${-j * 0.8}s` })}>
          <BoughArt b={b} w={1.2} bark={t.deep} />
          <BoughArt b={b} w={0.5} bark={j % 2 ? t.a : t.b} />
        </g>
      ))}
    </g>
  )
}

/*
 * Vértebra k da cauda (o desenho fica no recorte da pele dela): a casca em placas, que afinam até a ponta, e os
 * gravetos no dorso das três primeiras; leva a fenda do 5 (k 1), o oco do 10 (k 3) e a mancha seca do 19 (k 2).
 */
const TAIL_PLATES = TAIL_LEN.map((len, k) => plates(-1, -TAIL_HALF[k] - 2, len + 1, TAIL_HALF[k] + 2, Math.max(3, TAIL_HALF[k] * 0.5), 22100 + k * 37))
const TAIL_RENTS: Record<number, Rent[]> = { 1: [{ a: [TAIL_LEN[1] * 0.3, -TAIL_HALF[1] * 0.6], b: [TAIL_LEN[1] * 0.65, TAIL_HALF[1] * 0.5], from: 5 }] }
const TAIL_HOLES: Record<number, Hollow[]> = { 3: [{ c: [TAIL_LEN[3] * 0.5, 0], rx: TAIL_LEN[3] * 0.3, ry: TAIL_HALF[3] * 0.45, rot: 0, from: 10, globes: [[[0, 0], TAIL_HALF[3] * 0.25]] }] }
const TAIL_DRAINS: Record<number, Drain[]> = { 2: [[[TAIL_LEN[2] * 0.5, -TAIL_HALF[2] * 0.2], TAIL_HALF[2] * 0.4, 19]] }
const TAIL_TWIGS = [0, 1, 2].map((k) => twigsOf([0.3, 0.75].map((u, j) => ({ root: [TAIL_LEN[k] * u, -TAIL_HALF[k] + 1] as Pt, deg: -100 + j * 14, len: 5 + TAIL_HALF[k] * 0.3, seed: 22200 + k * 7 + j }))))

function TailPiece({ k, s, n }: { k: number; s: number; n: number }) {
  const [len, h] = [TAIL_LEN[k], TAIL_HALF[k]]
  const holes = TAIL_HOLES[k] ?? []
  return (
    <g>
      <Seams box={[-2, -h - 3, len + 4, h * 2 + 6]} n={n} drains={TAIL_DRAINS[k]} />
      <Crust list={TAIL_PLATES[k]} holes={holes} n={n} s={s} drains={TAIL_DRAINS[k]} belly={h * 0.5} />
      <path d={crack([0, -h * 0.3], [len, -h * 0.2], 4, h * 0.12, 22150 + k)} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.4} />
      {holes.map((hole, j) => <HollowArt key={j} h={hole} n={n} />)}
      <Rents list={TAIL_RENTS[k] ?? []} n={n} />
      {k < 3 && <Twigs shape={TAIL_TWIGS[k]} n={n} />}
    </g>
  )
}

// --- Golpes, ataques e o chão ---

/*
 * Cada golpe do aluno acerta uma das três feridas mais novas (HITS, nas coordenadas do dragão): o ponto acende, abre
 * um anel, a cinza sobe numa nuvem, lascas da casca voam girando e a Cor espirra em faíscas dos dois tons; febril, um
 * glóbulo voa junto; pálida, os ciscos sobem do ponto. Um ataque dele sim, outro não (o outro é o olhar), ele suga: a
 * vida verde do chão diante dele (folhas, capim) voa até a boca, o chão acinzenta num anel que se espalha, os anéis da
 * Cor saem da cabeça e, com o peito aberto, o coração dá um clarão.
 */
// Um ponto da cabeça nas coordenadas do dragão (pela HEAD_FIT).
const fit = ([x, y]: Pt): Pt => [272 + (x - 284) * 0.72, 92 + (y - 104) * 0.72]
const FACE_AT: Pt = fit([200, 112])
const HITS: [number, Pt][] = [
  [3, across(0.3, 0.45)], [4, [452, 172]], [5, add(TAIL_REST[1], [8, -2])], [6, fit([212, 130])], [7, HEART_HOLE.c], [8, [480, 234]],
  [9, [452, 208]], [10, add(TAIL_REST[3], [10, -2])], [11, fit([264, 80])], [12, [408, 152]], [13, across(0.52, 0.48)], [14, [424, 240]],
  [15, fit([286, 40])], [16, [368, 224]], [17, [516, 176]], [18, TAIL_ROOT], [19, [472, 158]], [20, fit([166, 100])], [21, [502, 214]],
  [22, [440, 228]], [23, [486, 148]],
]
const SPLASH = Array.from({ length: 16 }, (_, k) => [((k / 16) * 2 + noise(k + 22200) * 0.3) * Math.PI, 14 + noise(k + 22210) * 26])
const CHIPS = Array.from({ length: 5 }, (_, k) => [-Math.PI * (0.15 + noise(k + 22240) * 0.7), 26 + noise(k + 22250) * 34, (noise(k + 22260) - 0.5) * 720, 2.4 + noise(k + 22270) * 2.6])
// De onde ele suga, no chão diante dele: o ponto e o atraso.
const SUCKED = Array.from({ length: 12 }, (_, k): [Pt, number] => [[20 + noise(k + 22280) * 200, 250 + noise(k + 22290) * 64], noise(k + 22295) * 0.5])
const REACH: Pt[] = [[70, 300], [130, 312], [40, 280], [170, 296]]
/*
 * O outro ataque, um sim, um não: o olhar da Cor, que no conto prendia quem chegava perto. Do olho sai um cone de luz
 * nos dois tons até o chão diante dele, onde as voltas dela giram (colour-whirl); os passarinhos que passavam por ali
 * caem cinzentos, girando, e o capim acinzenta.
 */
const GAZE_AT = fit(EYE)
const GAZE_TO: Pt = [96, 304]
const STRUCK: [Pt, number, number][] = [[[60, 150], 40, 200], [[104, 128], -20, -160], [[36, 186], 30, 240], [[136, 160], -36, -220]]

function Over({ n, event, s }: { n: number; event: DragonEvent | null; s: number }) {
  const def = useDef()
  if (STILL || n >= STEPS || n < LURE_STEPS || event === null) return null
  const t = tintAt(n)
  if (event.kind === 'attack' && event.id % 2) {
    return (
      <g key={event.id}>
        <ellipse className="colour-blight" cx={GAZE_TO[0]} cy={GAZE_TO[1] + 2} rx={70} ry={10} fill={ASH} opacity={0.5} />
        <path className="colour-gaze" d={`M${pt(GAZE_AT)}L${pt(add(GAZE_TO, [-50, 0]))}Q${pt(add(GAZE_TO, [0, 12]))} ${pt(add(GAZE_TO, [50, 4]))}Z`} fill={def.url('colour-cone')} style={vars({ transformOrigin: origin(GAZE_AT) })} />
        <path className="colour-gaze" d={`M${pt(GAZE_AT)}L${pt(add(GAZE_TO, [-8, 2]))}L${pt(add(GAZE_TO, [8, 3]))}Z`} fill={t.core} opacity={0.25} style={vars({ transformOrigin: origin(GAZE_AT), animationDelay: '0.1s' })} />
        <circle className="colour-flare" cx={GAZE_AT[0]} cy={GAZE_AT[1]} r={8} fill={def.url('colour-glow')} style={vars({ transformOrigin: origin(GAZE_AT) })} />
        {/* As voltas no chão: anéis tracejados girando, achatados no chão pelo grupo de fora. */}
        <g transform={`translate(${pt(GAZE_TO)}) scale(1 0.22)`}>
          {[0, 1, 2].map((k) => (
            <circle key={k} className="colour-whirl" r={16 + k * 14} fill="none" stroke={k % 2 ? t.a : t.b} strokeWidth={2.4 - k * 0.5} strokeDasharray={`${8 + k * 4} ${5 + k * 2}`} style={vars({ animationDelay: `${num(0.15 + k * 0.12)}s` })} />
          ))}
        </g>
        {STRUCK.map(([[x, y], dx, turn], k) => (
          <g key={k} className="colour-fling" style={vars({ '--dx': `${dx}px`, '--dy': `${num(GAZE_TO[1] - y - 4)}px`, '--turn': `${turn}deg`, transformOrigin: origin([x, y]), animationDelay: `${num(0.2 + k * 0.08)}s` })}>
            <path d={`M${x - 4} ${y}q2 -2.4 4 0q2 -2.4 4 0`} fill="none" stroke={ASH_LIT} strokeWidth={0.9} strokeLinecap="round" />
            <ellipse cx={x} cy={y + 0.4} rx={1.4} ry={0.8} fill={ASH} />
          </g>
        ))}
      </g>
    )
  }
  if (event.kind === 'attack') {
    return (
      <g key={event.id}>
        <ellipse className="colour-blight" cx={110} cy={306} rx={110} ry={14} fill={ASH} opacity={0.5} />
        {[0, 1].map((k) => <ellipse key={k} className="colour-wither" cx={110} cy={306} rx={60} ry={8} fill="none" stroke={k ? ASH_LIT : CHAR} strokeWidth={1.4} style={vars({ animationDelay: `${k * 0.15}s` })} />)}
        {/* Os fios da Cor descendo da boca até o chão, por onde ela puxa. */}
        {REACH.map((p, k) => (
          <path key={k} className="colour-reach" d={`M${pt(FACE_AT)}Q${pt(add(mid(FACE_AT, p), [-20 + k * 8, 30]))} ${pt(p)}`} fill="none" stroke={k % 2 ? t.a : t.b} strokeWidth={1.2 - k * 0.15} strokeLinecap="round"
            style={vars({ animationDelay: `${num(k * 0.06)}s`, transformOrigin: origin(FACE_AT) })} />
        ))}
        {SUCKED.map(([[x, y], d], k) => (
          <path key={k} className="colour-drain" d={k % 3 ? `M${num(x)} ${num(y)}q2 -3 5 -1q-2 3 -5 1Z` : `M${num(x)} ${num(y)}l0.6 -5l0.8 5Z`} fill={k % 4 ? '#6E9A3A' : '#A8C060'}
            style={vars({ animationDelay: `${num(0.2 + d)}s`, '--dx': `${num(FACE_AT[0] - x)}px`, '--dy': `${num(FACE_AT[1] - y)}px` })} />
        ))}
        {[0, 1, 2, 3].map((k) => (
          <ellipse key={k} className="colour-psy" cx={FACE_AT[0] - 6} cy={FACE_AT[1]} rx={12} ry={18} fill="none" stroke={k % 2 ? t.a : t.b} strokeWidth={1.6 - k * 0.2}
            style={vars({ animationDelay: `${num(k * 0.12)}s`, transformOrigin: origin(FACE_AT) })} />
        ))}
        {gone(HEART_HOLE.from, n) && <circle className="colour-flare" cx={HEART_HOLE.c[0]} cy={HEART_HOLE.c[1]} r={18} fill={def.url('colour-glow')} style={vars({ transformOrigin: origin(HEART_HOLE.c) })} />}
      </g>
    )
  }
  const open = HITS.filter(([from]) => from <= n)
  const [, [hx, hy]] = open[open.length - 1 - (event.id % Math.min(3, open.length))]
  return (
    <g key={event.id}>
      <circle className="colour-strike" cx={hx} cy={hy} r={14} fill={t.a} opacity={0.35} />
      {[0, 1, 2].map((k) => (
        <circle key={k} className="colour-dust" cx={hx} cy={hy} r={6 + k * 3} fill={def.url('colour-puff')} style={vars({ '--dx': `${(k - 1) * 12}px`, '--dy': `${-10 - k * 6}px`, animationDelay: `${k * 0.05}s` })} />
      ))}
      <circle className="colour-ring" cx={hx} cy={hy} r={6} fill="none" stroke={t.core} strokeWidth={1.4} />
      <circle className="colour-ring" cx={hx} cy={hy} r={9} fill="none" stroke={event.id % 2 ? t.b : t.a} strokeWidth={0.8} style={vars({ animationDelay: '0.08s' })} />
      {SPLASH.map(([a, r], k) => (
        <circle key={k} className="colour-spark" cx={hx} cy={hy} r={k % 3 ? 0.9 : 1.3} fill={k % 4 === 0 ? t.core : k % 2 ? t.a : t.b}
          style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r + 10)}px` })} />
      ))}
      {CHIPS.map(([a, d, turn, size], k) => (
        <g key={k} className="colour-fling" style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d + 46)}px`, '--turn': `${num(turn)}deg`, transformOrigin: origin([hx, hy]) })}>
          <path d={`M${num(hx - size)} ${num(hy - size * 0.6)}L${num(hx + size)} ${num(hy - size * 0.8)}L${num(hx + size * 0.7)} ${num(hy + size * 0.7)}L${num(hx - size * 0.8)} ${num(hy + size * 0.5)}Z`} fill={shade(SKIN[s], 1 + (k % 3) * 0.1)} stroke={INK} strokeWidth={0.4} />
          <path d={`M${num(hx - size)} ${num(hy - size * 0.6)}L${num(hx + size)} ${num(hy - size * 0.8)}`} stroke={ASH_LIT} strokeWidth={0.4} opacity={0.5} />
        </g>
      ))}
      {n >= FEVER_FROM && (
        <g className="colour-fling" style={vars({ '--dx': '-24px', '--dy': '30px', '--turn': '0deg', transformOrigin: origin([hx, hy]) })}>
          <Globe c={[hx, hy]} r={2.6} n={n} seed={22300} />
        </g>
      )}
      {n >= FADE_FROM && [0, 1, 2, 3, 4].map((k) => (
        <circle key={k} className="colour-burst" cx={hx} cy={hy} r={0.8} fill={k % 2 ? t.a : t.b} style={vars({ '--dx': `${(k - 2) * 7}px`, '--dy': `${-30 - k * 6}px`, animationDelay: `${num(k * 0.06)}s` })} />
      ))}
    </g>
  )
}

/*
 * No chão (nas coordenadas da tela): a roda de capim seco em volta dele, que cresce a cada degrau, com os tufos mortos
 * tombados (DEAD_TUFTS); a cinza que ele larga, dois montinhos por degrau (ASHES); as pegadas onde o capim secou
 * (cinzentas, mais largas com o dano); o que caiu dele (as pontas da galhada, os gravetos, as placas grandes) e, do
 * ROOTS_FROM em diante, as raízes da Cor rachando a terra por baixo dele. Derrotado, a Cor sobe numa coluna para o
 * céu, levando os glóbulos, e a casca desmorona num monte de cinza, numa nuvem.
 */
const ASHES = Array.from({ length: 42 }, (_, k): [Pt, number, number] => [[270 + noise(k + 22400) * 300, 306 + noise(k + 22410) * 14], 1.6 + noise(k + 22420) * 2.6, LURE_STEPS + Math.floor(k / 2)])
const DEAD_TUFTS = Array.from({ length: 30 }, (_, k): [Pt, number] => [[240 + noise(k + 22700) * 360, 304 + noise(k + 22710) * 16], 2 + noise(k + 22720) * 3])
const PRINTS: Pt[] = [[FRONT_LIMB.claws[1][0] - 20, 308], [FRONT_LIMB.claws[1][0] - 6, 309], [HIND_LIMB.claws[1][0] - 20, 308], [HIND_LIMB.claws[1][0] - 4, 309]]
type Fallen = { from: number; at: Pt; turn: number; kind: 'tine' | 'twig' | 'plate' }
const FALLEN: Fallen[] = [
  { from: 3, at: [148, 310], turn: 168, kind: 'tine' }, { from: 6, at: [226, 313], turn: 12, kind: 'twig' }, { from: 6, at: [252, 316], turn: 190, kind: 'twig' },
  { from: 11, at: [262, 315], turn: -8, kind: 'plate' }, { from: 13, at: [468, 316], turn: 170, kind: 'twig' }, { from: 13, at: [520, 314], turn: 8, kind: 'twig' },
  { from: 15, at: [176, 315], turn: 180, kind: 'tine' }, { from: 15, at: [118, 317], turn: 6, kind: 'tine' }, { from: 20, at: [196, 317], turn: 4, kind: 'plate' },
]
const FALLEN_SHAPES = { tine: boughs([0, 0], 0, 16, 2, 22450, 26), twig: boughs([0, 0], 0, 10, 1, 22460, 30) }
const FALLEN_PLATE = plates(-9, -4, 9, 3, 4.5, 22470)
const ROOT_CRACKS = PRINTS.flatMap((p, k) => [crack(p, add(p, [(k % 2 ? 1 : -1) * 34, 10]), 6, 3, 22480 + k * 7), crack(add(p, [4, 2]), add(p, [(k % 2 ? -1 : 1) * 18, 16]), 4, 2, 22490 + k * 7)]).join('')
const COLUMN_X = 420
const RISING = Array.from({ length: 16 }, (_, k): [number, number, number] => [COLUMN_X + (noise(k + 22500) - 0.5) * 50, noise(k + 22510) * 4, 0.6 + noise(k + 22520) * 1.4])
const CLOUD = Array.from({ length: 12 }, (_, k): [Pt, number, number] => [[330 + noise(k + 22530) * 200, 230 + noise(k + 22540) * 70], 20 + noise(k + 22550) * 26, noise(k + 22560) * 0.6])
const SCRAPS = Array.from({ length: 12 }, (_, k): [number, number, number, number] => [-Math.PI * noise(k + 22570) * 1.2 - 0.1, 60 + noise(k + 22580) * 120, (noise(k + 22590) - 0.5) * 900, 3 + noise(k + 22600) * 4])
const ASCENDING: [number, number, number][] = [[COLUMN_X - 8, 2.8, 0], [COLUMN_X + 10, 2.2, 1.4], [COLUMN_X - 2, 3.4, 2.6], [COLUMN_X + 4, 1.8, 3.6]]
const HEAP = `M300 314Q330 286 380 280Q420 262 452 276Q500 280 548 314Z`

function FallenPiece({ f, n, s }: { f: Fallen; n: number; s: number }) {
  const t = tintAt(n)
  const [x, y] = f.at
  return (
    <g className={chip(f.from, n)} transform={`translate(${x} ${y}) rotate(${f.turn})`}>
      <ellipse cx={0} cy={2} rx={f.kind === 'plate' ? 10 : 12} ry={1.6} fill={INK} opacity={0.4} transform={`rotate(${-f.turn})`} />
      {f.kind === 'plate' ? (
        <g>
          {FALLEN_PLATE.map((p, k) => <path key={k} d={p.d} fill={shade(SKIN[s], [1.1, 1, 0.88][p.tone])} stroke={INK} strokeWidth={0.3} />)}
          <path d={FALLEN_PLATE.map((p) => p.top).join('')} fill="none" stroke={ASH_LIT} strokeWidth={0.3} opacity={0.4} />
        </g>
      ) : (
        <BoughArt b={FALLEN_SHAPES[f.kind]} w={f.kind === 'tine' ? 3 : 1.4} bark={shade(SKIN[2], 0.85)} lit={ASH_LIT} />
      )}
      {/* O que caiu ainda brilha um pouco da Cor na ponta partida, e apaga dois degraus depois. */}
      {n - f.from < 2 && n < STEPS && <circle cx={0} cy={0} r={1.4} fill={t.a} opacity={0.7} />}
    </g>
  )
}

function Ground({ n, s }: { n: number; s: number }) {
  const def = useDef()
  if (n < LURE_STEPS) return null
  const t = tintAt(n)
  const wide = 1 + (n - LURE_STEPS) * 0.05
  const litter = (
    <g>
      <ellipse cx={420} cy={311} rx={num(120 + (n - LURE_STEPS) * 7)} ry={num(8 + (n - LURE_STEPS) * 0.4)} fill={ASH} opacity={0.18} />
      {DEAD_TUFTS.slice(0, 6 + Math.min(n, STEPS - 1)).map(([[x, y], h], k) => (
        <path key={k} d={`M${num(x)} ${num(y)}q-1 ${num(-h * 0.5)} -3 ${num(-h * 0.6)}M${num(x + 1)} ${num(y)}q1 ${num(-h * 0.6)} 3.4 ${num(-h * 0.5)}`} fill="none" stroke={ASH_LIT} strokeWidth={0.5} opacity={0.6} />
      ))}
      {PRINTS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={num(12 * wide)} ry={1.8} fill={ASH} opacity={0.6} />
          <ellipse cx={x - 3} cy={y - 0.4} rx={num(6 * wide)} ry={0.5} fill={ASH_LIT} opacity={0.4} />
        </g>
      ))}
      {ASHES.filter(([, , from]) => from <= n && from < STEPS).map(([[x, y], r, from], k) => (
        <g key={k} className={chip(from, n)}>
          <path d={`M${num(x - r * 1.4)} ${num(y)}Q${num(x)} ${num(y - r * 1.1)} ${num(x + r * 1.4)} ${num(y)}Z`} fill={ASH} />
          <path d={`M${num(x - r * 0.8)} ${num(y - r * 0.3)}Q${num(x - r * 0.2)} ${num(y - r * 0.8)} ${num(x + r * 0.4)} ${num(y - r * 0.6)}`} fill="none" stroke={ASH_LIT} strokeWidth={0.4} opacity={0.6} />
          <circle cx={x + r * 1.8} cy={y - 0.3} r={r * 0.26} fill={ASH} />
          {n - from < 2 && <circle cx={x} cy={y - r * 0.4} r={0.6} fill={tintOf(from).a} opacity={0.8} />}
        </g>
      ))}
      {FALLEN.filter(({ from }) => gone(from, n)).map((f, k) => <FallenPiece key={k} f={f} n={n} s={s} />)}
      {gone(ROOTS_FROM, n) && (
        <g className={chip(ROOTS_FROM, n)}>
          <path d={ROOT_CRACKS} fill="none" stroke={INK} strokeWidth={1.6} />
          <path className={STILL ? undefined : 'colour-shimmer'} d={ROOT_CRACKS} fill="none" stroke={t.a} strokeWidth={0.6} opacity={n < STEPS ? 0.4 + vigorOf(n) * 0.5 : 0.1} />
        </g>
      )}
    </g>
  )
  if (n < STEPS) return <svg overflow="visible">{litter}</svg>
  return (
    <svg overflow="visible">
      {litter}
      <rect className="colour-column" x={COLUMN_X - 30} y={-10} width={60} height={322} fill={def.url('colour-column')} />
      <rect className="colour-column" x={COLUMN_X - 4} y={-10} width={8} height={322} fill={t.core} opacity={0.5} style={vars({ animationDelay: '0.2s' })} />
      {!STILL && RISING.map(([x, d, r], k) => <circle key={k} className="colour-rise" cx={num(x)} cy={300} r={num(r)} fill={k % 3 ? t.core : k % 2 ? t.a : t.b} style={vars({ '--d': `${num(-d)}s` })} />)}
      {!STILL && ASCENDING.map(([x, r, d], k) => (
        <g key={k} className="colour-ascend" style={vars({ '--d': `${-d}s` })}>
          <Globe c={[x, 260]} r={r} n={STEPS - 1} seed={22610 + k} />
        </g>
      ))}
      <g className="colour-collapse">
        {CLOUD.map(([[x, y], r, d], k) => <circle key={k} className="colour-cloud" cx={num(x)} cy={num(y)} r={num(r)} fill={def.url('colour-puff')} style={vars({ '--d': `${num(d)}s` })} />)}
        {SCRAPS.map(([a, d, turn, size], k) => (
          <path key={k} className="colour-fling" d={`M${num(COLUMN_X - size)} 220L${num(COLUMN_X + size)} ${num(220 - size * 0.4)}L${num(COLUMN_X + size * 0.6)} ${num(220 + size * 0.7)}Z`} fill={shade(SKIN[4], 1 + (k % 3) * 0.12)} stroke={INK} strokeWidth={0.4}
            style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d * 0.7 + 80)}px`, '--turn': `${num(turn)}deg`, transformOrigin: `${COLUMN_X}px 220px` })} />
        ))}
        <ellipse className="colour-shock" cx={COLUMN_X} cy={220} rx={120} ry={80} fill="none" stroke={t.core} strokeWidth={2} />
      </g>
      {/* A casca vira um monte de cinza onde ele caiu, com uma última faísca de Cor apagando dentro. */}
      <g className="colour-heap" style={vars({ transformOrigin: '424px 314px' })}>
        <path d={HEAP} fill={def.url('colour-heap')} />
        <path d="M330 300Q380 284 420 280Q460 280 500 296" fill="none" stroke={ASH_LIT} strokeWidth={0.6} opacity={0.5} />
        {Array.from({ length: 14 }, (_, k) => <circle key={k} cx={num(320 + noise(k + 22620) * 220)} cy={num(300 + noise(k + 22630) * 12)} r={num(0.8 + noise(k + 22640) * 1.6)} fill={k % 2 ? ASH : CHAR} />)}
        {FALLEN.slice(0, 4).map((f, k) => <FallenPiece key={k} f={{ ...f, at: [340 + k * 44, 298 + (k % 2) * 6], from: 1 }} n={n} s={4} />)}
        <circle className={STILL ? undefined : 'colour-ember'} cx={422} cy={288} r={2} fill={t.a} />
      </g>
    </svg>
  )
}

// O sopro, nos tons da Cor do degrau: o de fora, o do meio e o miolo.
const BREATH = TINTS.map((t) => [[t.a, shade(t.a, 0.55), t.deep], [t.core, t.b, shade(t.b, 0.5)], ['#FFFFFF', t.core, t.a]])

const lookOf = (n: number, wake = false): DragonLook => {
  const t = tintAt(n)
  return {
    ...DRAGON,
    name: 'Dragão da Cor',
    // Seco e quebradiço: a passada é curta e dura, o pé mal sai do chão.
    step: { lift: 8, push: 0.5, reach: 0.9 },
    skin: SKIN,
    far: FAR,
    belly: BELLY,
    membrane: ['#2E2838', '#2C2636', '#2A2532', '#26232C', '#1E1C22'],
    farMembrane: ['#1A1620', '#19151E', '#18141C', '#151318', '#100F12'],
    eye: [t.core, t.a, t.deep],
    fire: BREATH[TINTS.indexOf(t)],
    ember: [t.core, t.a, t.b],
    light: '#D8D2E4',
    hornless: true,
    nod: 1.6,
    // A asa de lá cai na faixa 2 (degrau 12) e a cauda na 3 (18), quando ele passa a se arrastar.
    detach: { farWing: 2, tail: 3 },
    crawl: 3,
    defs: <Defs n={n} />,
    scene: (_, speed) => <Gardner speed={speed} n={n} wake={wake} />,
    mouth: (s, jaw) => <MouthCorner jaw={jaw} skin={SKIN[s]} field={SCALES.head} flesh={LIP_FLESH[s]} ink={INK} shine={ASH_LIT} wet={t.a} />,
    head: (s, jaw) => <Head n={n} s={s} jaw={jaw} />,
    jaw: (s) => <Jaw n={n} s={s} />,
    torso: (s) => <Torso n={n} s={s} />,
    neck: (s) => <Neck n={n} s={s} />,
    limb: (kind, s) => <Limb kind={kind} n={n} s={s} />,
    shin: (kind, k, s) => <Shin kind={kind} k={k} n={n} s={s} />,
    tail: (k, s) => <TailPiece k={k} s={s} n={n} />,
    wing: (id, far) => <Wing id={id} far={far} n={n} />,
    over: (s, event) => <Over n={n} event={event} s={s} />,
    ground: (s) => <Ground n={n} s={s} />,
  }
}

// --- A isca: o meteorito no quintal dos Gardner ---

/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): o quintal de Nahum Gardner num fim de tarde de
 * junho de 1882, verde e farto (a casa, o celeiro, o pomar e o poço, as mesmas peças do cenário, Homestead e Well),
 * e na grama da frente a cratera rasa com a pedra que caiu do céu, ainda quente. Os três professores da Universidade
 * Miskatonic vieram de charrete ver a pedra: um bate nela com o martelo, um segura o béquer, o terceiro anota, e o
 * caixote deles com os vidros e o espectroscópio fica ao lado (Kit); Nahum olha de lanterna na mão, o cachorro dele late
 * para a pedra, e a família espia da casa (Family). A pedra é ele, ainda dentro dela. Cada golpe é uma fase:
 *  0. o sol se põe atrás do morro, a pedra solta vapor e brilha no laranja do calor, os pássaros passam, as galinhas
 *     ciscam, o Thaddeus puxa o balde do poço e os pequenos brincam de arco;
 *  1. a pedra encolheu (como no conto, ela diminuía a olhos vistos), o martelo lascou a beira e dentro aparece o
 *     glóbulo da Cor; o béquer pega a cor, o espectroscópio mostra as faixas sem nome, o poço começa a brilhar e o
 *     Thaddeus se debruça nele, o cachorro recua latindo e a noite cai;
 *  2. a tempestade: nuvens pesadas, chuva, poças, e os raios caem na pedra um atrás do outro (no conto, caíram seis na
 *     ravina); a pedra, já pequena, pulsa na Cor, os homens se encolhem, a família se fecha em casa, o cavalo empina e
 *     tudo treme.
 * Ao sair da isca (wake), em WAKE_MS:
 *  1. o último raio cai na pedra, que estoura em cacos num clarão da Cor e tudo treme (0–0,8 s);
 *  2. a Cor corre pela grama da cratera até o poço e desce por ele, e o poço explode numa coluna dela (0,8–1,6 s);
 *  3. o quintal se apaga e por trás dele aparece a fazenda seca, enquanto o corpo dele sobe do poço, inchando e se
 *     esticando até o tamanho dele (cosmic-ooze, 1–3,4 s), e os homens fogem;
 *  4. o urro: ele ergue a cabeça, abre as asas e solta da cabeça os anéis da Cor (3,6–5,2 s).
 * Curado de volta (sleep), o quintal volta e o cobre.
 */
const WAKE_MS = 5200
type Entry = 'still' | 'wake' | 'sleep'
// O poço do cenário, de onde ele sai, e a pedra, na grama da frente.
const ORIGIN: Pt = [300, 246]
const STONE_AT: Pt = [470, 300]
const STONE_R = [22, 16, 11]
const ROAR = 3.6
const ROAR_AT: Pt = add(FACE_AT, [-24, 0])
const STAGE = vars({ '--ox': `${ORIGIN[0]}px`, '--oy': `${ORIGIN[1]}px`, '--roar': `${ROAR}s`, '--wake': `${WAKE_MS}ms` })
const LURE_TINT = TINTS[0]
// Visível ou não. Nas classes meteor-sky, meteor-ease e meteor-pose a troca é suave (ver o CSS), e o oculto deixa de
// ser pintado no fim dela (visibility), para não gastar com a chuva e os bichos que não estão em cena.
const shown = (on: boolean) => ({ opacity: on ? 1 : 0, visibility: on ? 'visible' : 'hidden' }) as const
const SUN: Pt = [604, 214]
const BLUSH = ['#F6C27A', '#8A6A9A']
const HILLS_FAR = `M0 214${samples(24).map((u, k) => `L${num(u * 680)} ${num(196 - Math.sin(u * 7 + 1) * 10 - noise(k + 23000) * 8)}`).join('')}L680 240H0Z`
const HILLS_NEAR = `M0 236${samples(20).map((u, k) => `L${num(u * 680)} ${num(222 - Math.sin(u * 5 + 3) * 8 - noise(k + 23010) * 6)}`).join('')}L680 250H0Z`
const LAWN = `M0 256${samples(20).map((u, k) => `L${num(u * 680)} ${num(256 + noise(k + 23020) * 3)}`).join('')}L680 330H0Z`
const TUFTS = Array.from({ length: 46 }, (_, k): [Pt, number] => [[noise(k + 23030) * 680, 262 + noise(k + 23040) * 66], 3 + noise(k + 23050) * 4])
const DAISIES = Array.from({ length: 30 }, (_, k): Pt => [noise(k + 23060) * 680, 268 + noise(k + 23070) * 58])
const PINK_CLOUDS: [Pt, number, number][] = [[[120, 70], 90, 6], [[330, 46], 120, 5], [[520, 90], 100, 7], [[640, 60], 70, 4], [[230, 120], 80, 4]]
const STORM = Array.from({ length: 14 }, (_, k): [Pt, number, number] => [[noise(k + 23080) * 720 - 20, 20 + noise(k + 23090) * 70], 50 + noise(k + 23100) * 60, 18 + noise(k + 23110) * 16])
const RAIN = Array.from({ length: 70 }, (_, k): [Pt, number] => [[noise(k + 23120) * 760 - 40, noise(k + 23130) * 330], noise(k + 23140) * 0.8])
const DUSK_STARS = Array.from({ length: 24 }, (_, k): [Pt, number] => [[noise(k + 23150) * 680, noise(k + 23160) * 110], 0.3 + noise(k + 23170) * 0.6])
const FIREFLIES = Array.from({ length: 14 }, (_, k): [Pt, number] => [[40 + noise(k + 23180) * 600, 200 + noise(k + 23190) * 100], noise(k + 23200) * 5])
const BIRDS: [Pt, number][] = [[[80, 100], 0], [[96, 94], 0.2], [[110, 104], 0.35], [[70, 90], 0.5], [[124, 96], 0.6]]
// O raio: do meio das nuvens, em zigue-zague, até a pedra.
const BOLT = `M520 30${([[506, 70], [522, 96], [498, 140], [512, 170], [484, 222], [492, 250], [470, STONE_AT[1] - 8]] as Pt[]).map((p) => `L${pt(p)}`).join('')}`
const BOLT_FORK = 'M498 140L478 164L482 180M512 170L530 196'
// A Cor correndo da cratera até o poço, pela grama.
const FLOW = `M${pt(STONE_AT)}Q430 286 400 282T340 270T${ORIGIN[0] + 4} ${ORIGIN[1] + 8}`
const SHARDS = Array.from({ length: 26 }, (_, k) => {
  const a = -Math.PI * (0.05 + noise(k + 23210) * 0.9)
  const d = 40 + noise(k + 23220) * 120
  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8 + 30, turn: (noise(k + 23230) - 0.5) * 900, size: 2 + noise(k + 23240) * 4, d: noise(k + 23250) * 0.15 }
})
// Os buracos de polegar da crosta de fusão da pedra, em frações do raio: x, y e tamanho.
const THUMBS: [number, number, number][] = [[-0.4, -0.3, 0.22], [0.2, -0.45, 0.18], [0.45, 0.1, 0.2], [-0.1, 0.2, 0.24], [-0.55, 0.25, 0.14], [0.15, -0.05, 0.12]]

// Os gradientes da isca: os três céus, o sol, a grama, os morros, o calor da pedra, a pedra, o clarão e a lanterna.
function MeteorDefs() {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('meteor-sky-0')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3A6E" />
        <stop offset=".45" stopColor="#8A6A8E" />
        <stop offset=".72" stopColor="#E6926A" />
        <stop offset="1" stopColor="#F8D488" />
      </linearGradient>
      <linearGradient id={def.id('meteor-sky-1')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0C1230" />
        <stop offset=".5" stopColor="#2E2A4E" />
        <stop offset=".8" stopColor="#6A4A5E" />
        <stop offset="1" stopColor="#A2665A" />
      </linearGradient>
      <linearGradient id={def.id('meteor-sky-2')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0A0C12" />
        <stop offset=".5" stopColor="#1C2028" />
        <stop offset="1" stopColor="#2E3238" />
      </linearGradient>
      <radialGradient id={def.id('meteor-sun')}>
        <stop offset="0" stopColor="#FFF4C8" />
        <stop offset=".25" stopColor="#FFD27A" stopOpacity={0.8} />
        <stop offset=".6" stopColor="#F49A5A" stopOpacity={0.25} />
        <stop offset="1" stopColor="#F49A5A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('meteor-grass')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5A7A34" />
        <stop offset=".5" stopColor="#3E5A26" />
        <stop offset="1" stopColor="#24361A" />
      </linearGradient>
      <linearGradient id={def.id('meteor-hill-far')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4A5A6A" />
        <stop offset="1" stopColor="#36463E" />
      </linearGradient>
      <linearGradient id={def.id('meteor-hill-near')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A5434" />
        <stop offset="1" stopColor="#2A3E26" />
      </linearGradient>
      <radialGradient id={def.id('meteor-hot')}>
        <stop offset="0" stopColor="#FFE6A0" stopOpacity={0.9} />
        <stop offset=".35" stopColor="#FF9A4A" stopOpacity={0.5} />
        <stop offset="1" stopColor="#C8401A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('meteor-stone')} cx=".38" cy=".32" r=".75">
        <stop offset="0" stopColor="#8A8070" />
        <stop offset=".45" stopColor="#5A5248" />
        <stop offset=".85" stopColor="#2E2A26" />
        <stop offset="1" stopColor="#1A1816" />
      </radialGradient>
      <radialGradient id={def.id('meteor-flash')}>
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".25" stopColor={LURE_TINT.core} stopOpacity={0.9} />
        <stop offset=".55" stopColor={LURE_TINT.a} stopOpacity={0.45} />
        <stop offset="1" stopColor={LURE_TINT.b} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('meteor-lantern')}>
        <stop offset="0" stopColor="#FFE6A0" stopOpacity={0.7} />
        <stop offset=".4" stopColor="#E8A040" stopOpacity={0.2} />
        <stop offset="1" stopColor="#E8A040" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('meteor-dusk')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#1A1830" stopOpacity={0.3} />
        <stop offset=".7" stopColor="#E88A5A" stopOpacity={0.08} />
        <stop offset="1" stopColor="#F8B06A" stopOpacity={0.22} />
      </linearGradient>
    </defs>
  )
}

/*
 * Um homem de 1882, de pé no chão em (0, 0) e virado para a esquerda: as calças, o casaco (o fraque comprido dos
 * professores ou a camisa de suspensório do fazendeiro, de barba, ou sem barba nos meninos, boy), a cabeça e o chapéu
 * (coco, cartola, palha ou o boné dos meninos); kneel o põe de joelhos. children vai por cima, nas coordenadas do
 * tronco: os braços e o que eles seguram.
 */
type Hat = 'bowler' | 'top' | 'straw' | 'cap'
const HATS: Record<Hat, string> = {
  bowler: 'M-4.2 -31.6H3.8M-2.8 -31.6Q-3 -35.8 -0.2 -36Q2.8 -35.8 2.6 -31.6Z',
  top: 'M-4.4 -31.6H4M-2.6 -31.6V-39H2.4V-31.6Z',
  straw: 'M-6 -31.4Q0 -33 6 -31.4Q0 -30.4 -6 -31.4ZM-2.6 -31.8Q-2.6 -35 0 -35.2Q2.6 -35 2.6 -31.8Z',
  cap: 'M-3.4 -31.4Q-3.4 -34.6 0 -34.8Q3.4 -34.6 3.4 -31.4ZM-3.4 -31.6L-6.4 -31Q-5 -32.6 -3.4 -32.4Z',
}

function Man({ at: [x, y], size = 1, hat, coat, farmer, boy, kneel, children }: { at: Pt; size?: number; hat: Hat; coat: string; farmer?: boolean; boy?: boolean; kneel?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx={0} cy={0.6} rx={7} ry={1.4} fill={INK} opacity={0.3} />
      {kneel ? (
        <path d="M-6 0L-6.4 -2.4L-1 -3L0.6 -12H4.4L4.8 -4L2.6 0ZM-6.6 0L-7.4 -1.6L-5 -1Z" fill="#1E1A18" />
      ) : (
        <path d="M-3.2 0L-2.6 -14H2.6L3.2 0H1.2L0 -11L-1.2 0Z" fill={farmer ? '#3A3428' : '#1E1A18'} />
      )}
      <g transform={kneel ? 'translate(1.6 9)' : undefined}>
        {farmer ? (
          <g>
            <path d="M-4.4 -13Q-5 -22 -3.6 -26.4H3.6Q5 -22 4.4 -13Z" fill={coat} />
            <path d="M-2.4 -26.4L-1.6 -13M2.4 -26.4L1.6 -13" stroke="#3A2A1A" strokeWidth={0.7} />
          </g>
        ) : (
          <g>
            <path d="M-5 -10Q-5.8 -20 -4 -26.4H4Q5.8 -20 5 -10L3 -8.6H-3Z" fill={coat} />
            <path d="M-1 -26.4L0 -19L1 -26.4" fill="#E8E0D0" />
            <path d="M0 -19V-10" stroke={INK} strokeWidth={0.4} opacity={0.6} />
          </g>
        )}
        <circle cx={0} cy={-29} r={3.2} fill="#D8B49A" />
        <path d="M-3.2 -29.4Q-3.4 -27 -2 -26.4" fill="none" stroke="#8A6A50" strokeWidth={0.5} />
        {farmer && !boy && <path d="M-3 -28Q-3 -24.4 0 -24Q2.4 -24.6 2.6 -27Z" fill="#6A5A48" />}
        <path d={HATS[hat]} fill={hat === 'straw' ? '#C8A86A' : hat === 'cap' ? '#3A3A44' : '#141210'} stroke={hat === 'straw' ? '#8A6A3A' : '#141210'} strokeWidth={0.6} />
        {children}
      </g>
    </g>
  )
}

/*
 * A pedra na cratera: a crosta de fusão escura com os buracos de polegar, quente na fase 0 e com a beira lascada e o
 * glóbulo à mostra do 1 em diante. Desenhada no tamanho da fase 0 e encolhida pela escala, que passa devagar de uma fase
 * à outra (no conto, ela diminuía a olhos vistos); o calor apaga e a Cor acende no mesmo tempo.
 */
function Stone({ phase, waking }: { phase: number; waking: boolean }) {
  const def = useDef()
  const r = STONE_R[0]
  const [x, y] = STONE_AT
  const shape = blob([x, y - r * 0.5], r, r * 0.7, 23300, 0.4)
  const notch: Pt = [x - r * 0.45, y - r * 0.75]
  return (
    <g className={waking ? 'meteor-gone' : undefined}>
      <g className="meteor-ease" style={{ scale: STONE_R[phase] / r, transformOrigin: origin(STONE_AT) }}>
        <circle className="meteor-sky" cx={x} cy={y - r * 0.4} r={r * 2.4} fill={def.url('meteor-hot')} style={shown(phase === 0)} />
        <g className="meteor-sky" style={{ opacity: [0, 0.5, 0.9][phase] }}>
          <circle className={STILL ? undefined : 'colour-shimmer'} cx={x} cy={y - r * 0.4} r={r * 2.6} fill={def.url('colour-glow')} />
        </g>
        <path d={shape} fill={def.url('meteor-stone')} stroke="#0E0C0A" strokeWidth={0.8} />
        {THUMBS.map(([u, v, w], k) => <ellipse key={k} cx={num(x + u * r)} cy={num(y - r * 0.5 + v * r * 0.7)} rx={num(w * r)} ry={num(w * r * 0.7)} fill="#1E1A16" opacity={0.5} />)}
        {['#FFB04A', LURE_TINT.a].map((c, k) => (
          <path key={k} className="meteor-sky" d={`${crack([x - r * 0.6, y - r * 0.5], [x + r * 0.3, y - r * 0.1], 4, r * 0.1, 23310)}${crack([x + r * 0.1, y - r * 1.1], [x + r * 0.5, y - r * 0.3], 3, r * 0.08, 23320)}`} fill="none" stroke={c} strokeWidth={0.6} style={{ opacity: (phase > 0) === (k > 0) ? 0.85 : 0 }} />
        ))}
        <path d={`M${num(x - r * 0.8)} ${num(y - r * 0.8)}Q${num(x - r * 0.2)} ${num(y - r * 1.2)} ${num(x + r * 0.5)} ${num(y - r * 0.95)}`} fill="none" stroke="#C8B8A0" strokeWidth={0.7} opacity={0.4} />
        <path className="meteor-sky" d={shape} fill="#FF7A2A" style={{ opacity: phase === 0 ? 0.18 : 0 }} />
        <g className="meteor-pose" style={shown(phase > 0)}>
          <path d={blob(notch, r * 0.42, r * 0.34, 23330, 0.5)} fill={INK} />
          <Globe c={notch} r={r * 0.26} n={0} seed={23340} />
        </g>
        {/* O vapor da pedra quente e, depois, as faíscas da Cor dançando em cima dela. */}
        {!STILL && (
          <g>
            <g className="meteor-sky" style={shown(phase === 0)}>
              {[0, 1, 2, 3].map((k) => <ellipse key={k} className="meteor-steam" cx={x - 6 + k * 4} cy={y - r} rx={4} ry={3} fill="#E8E0D8" opacity={0.4} style={vars({ '--d': `${-k * 0.7}s`, '--dx': `${(k - 1.5) * 6}px` })} />)}
            </g>
            <g className="meteor-sky" style={shown(phase > 0)}>
              {[0, 1, 2, 3, 4].map((k) => <circle key={k} className="meteor-glint" cx={x - 8 + k * 4} cy={y - r - 2} r={0.9} fill={k % 2 ? LURE_TINT.a : LURE_TINT.b} style={vars({ '--d': `${-k * 0.5}s`, '--dx': `${(k - 2) * 4}px` })} />)}
            </g>
          </g>
        )}
      </g>
    </g>
  )
}

// A cratera rasa: a terra revirada e queimada em volta, os torrões jogados, a grama chamuscada e a fumaça rasteira.
function Crater({ phase }: { phase: number }) {
  const [x, y] = STONE_AT
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx={58} ry={11} fill="#2A2418" opacity={0.6} />
      <ellipse cx={x} cy={y + 1} rx={44} ry={8} fill="#3A2E1E" />
      <ellipse cx={x} cy={y + 1.6} rx={34} ry={5.6} fill="#1A140E" />
      <path d={`M${x - 44} ${y + 1}Q${x - 30} ${y - 6} ${x - 8} ${y - 5}Q${x + 20} ${y - 7} ${x + 44} ${y}`} fill="none" stroke="#5A4A30" strokeWidth={2.4} strokeLinecap="round" />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2
        const c: Pt = [x + Math.cos(a) * (50 + noise(k + 23350) * 14), y + 2 + Math.sin(a) * (9 + noise(k + 23360) * 4)]
        return <path key={k} d={blob(c, 2 + noise(k + 23370) * 2, 1.2 + noise(k + 23380), 23390 + k, 0.5)} fill={k % 2 ? '#4A3A24' : '#2E2418'} />
      })}
      {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M${num(x - 60 + k * 13)} ${num(y + 6 + (k % 3) * 2)}l1 -4l1 4l1 -3l0.6 3`} fill="none" stroke="#1A1810" strokeWidth={0.8} />)}
      <ellipse className="meteor-sky" cx={x + 10} cy={y - 2} rx={40} ry={4} fill="#C8C0B0" style={{ opacity: phase < 2 ? 0.12 : 0 }} />
    </g>
  )
}

/*
 * As pessoas: os três professores (o que bate na pedra, de joelhos, o do béquer e o que anota) e Nahum de lanterna,
 * com o cachorro; na fase 2 se encolhem, e no despertar fogem, cada um no seu tempo (meteor-flee). Ninguém pula de uma
 * pose para a outra: as duas poses ficam desenhadas e se cruzam (meteor-pose), e quem muda de lugar anda até lá
 * (meteor-ease), um pouco depois do golpe, como quem reage a ele.
 */
const PROFS: { at: Pt; hat: Hat; coat: string; dx: number }[] = [
  { at: [436, 304], hat: 'bowler', coat: '#2A2420', dx: 120 },
  { at: [512, 306], hat: 'top', coat: '#1E1E24', dx: 160 },
  { at: [548, 312], hat: 'bowler', coat: '#3A3028', dx: 140 },
]
const NAHUM: Pt = [372, 310]
const DOG: Pt = [408, 316]
const flee = (waking: boolean, dx: number, d: number) => (waking ? { className: 'meteor-flee', style: vars({ '--dx': `${dx}px`, '--d': `${d}s` }) } : {})

function Folk({ phase, waking }: { phase: number; waking: boolean }) {
  const def = useDef()
  const cower = phase === 2 || waking
  const [a, b, c] = PROFS
  return (
    <g>
      {/* O do martelo, de joelhos junto da pedra: bate na fase 0, recua na 1 e se levanta encolhido na 2. */}
      <g {...flee(waking, a.dx, 0.9)}>
        <g className="meteor-ease" style={{ translate: phase > 0 ? '-8px 0' : '0 0' }}>
          <g className="meteor-pose" style={shown(!cower)}>
            <Man at={a.at} size={1.05} hat={a.hat} coat={a.coat} kneel>
              <g className={phase === 0 && !STILL ? 'meteor-tap' : undefined} style={vars({ transformOrigin: '3px -23px' })}>
                <path d="M3 -23L12 -18" stroke={a.coat} strokeWidth={2.2} strokeLinecap="round" />
                <path d="M12 -18L16 -14M14.4 -15.6L17.4 -18.4L18.6 -17.2L15.6 -14.4Z" stroke="#4A3A2A" strokeWidth={0.8} fill="#6A6A6E" />
              </g>
            </Man>
          </g>
          <g className="meteor-pose" style={shown(cower)}>
            <Man at={a.at} size={1.05} hat={a.hat} coat={a.coat}>
              <path d="M-4 -24Q-6 -32 -2 -34M4 -24Q6 -32 2 -34" fill="none" stroke={a.coat} strokeWidth={2.2} strokeLinecap="round" />
            </Man>
          </g>
        </g>
      </g>
      {/* O do béquer: na fase 1 o vidro pega a cor e brilha. */}
      <g {...flee(waking, b.dx, 1.05)}>
        <Man at={b.at} hat={b.hat} coat={b.coat}>
          <g className="meteor-pose" style={shown(!cower)}>
            <path d="M-3 -24Q-8 -22 -10 -26" fill="none" stroke={b.coat} strokeWidth={2} strokeLinecap="round" />
            <path d="M-12 -32V-26.6Q-12 -25.4 -10.6 -25.4H-9.2Q-8 -25.4 -8 -26.6V-32Z" fill="#C8E0E8" opacity={0.5} stroke="#E8F4F8" strokeWidth={0.4} />
            <g className="meteor-sky" style={shown(phase === 1)}>
              <circle cx={-10} cy={-28} r={6} fill={def.url('colour-glow')} />
              <rect className={STILL ? undefined : 'colour-shimmer'} x={-11.6} y={-29} width={3.2} height={3.4} fill={LURE_TINT.a} opacity={0.9} />
            </g>
          </g>
          <path className="meteor-pose" d="M-3 -25Q-8 -24 -9 -18M3 -25Q-2 -20 -5 -18" fill="none" stroke={b.coat} strokeWidth={2} strokeLinecap="round" style={shown(cower)} />
        </Man>
      </g>
      {/* O que anota, de caderno aberto. */}
      <g {...flee(waking, c.dx, 1.2)}>
        <Man at={c.at} size={0.95} hat={c.hat} coat={c.coat}>
          <path d="M-7 -21h5v4h-5Z" fill="#E8E0C8" stroke="#6A5A40" strokeWidth={0.4} />
          <path d="M-6 -19.6h3M-6 -18.4h2.4" stroke="#6A5A40" strokeWidth={0.3} />
          <g className={STILL ? undefined : 'meteor-write'} style={vars({ transformOrigin: '2px -24px' })}>
            <path d="M2 -24Q-2 -20 -4 -19" fill="none" stroke={c.coat} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        </Man>
      </g>
      {/* Nahum, de lanterna, de barba e chapéu de palha; encolhido, ergue a lanterna à altura do rosto. */}
      <g {...flee(waking, -90, 1.1)}>
        <Man at={NAHUM} size={1.08} hat="straw" coat="#7A6A54" farmer>
          <path className="meteor-pose" d="M-3 -25Q-2 -32 -1 -33.6M3 -25Q4 -31 2 -33.6" fill="none" stroke="#7A6A54" strokeWidth={2} strokeLinecap="round" style={shown(cower)} />
          <path className="meteor-pose" d="M3 -24Q6 -18 8 -16" fill="none" stroke="#7A6A54" strokeWidth={2} strokeLinecap="round" style={shown(!cower)} />
          <g className="meteor-ease" style={{ translate: cower ? '-14px -6px' : '0 0' }}>
            <g className={STILL ? undefined : 'meteor-swing'} style={vars({ transformOrigin: '8px -16px' })}>
              <circle cx={8} cy={-9} r={14} fill={def.url('meteor-lantern')} />
              <path d="M8 -16v3" stroke="#2A2418" strokeWidth={0.5} />
              <rect x={5.8} y={-13} width={4.4} height={6} rx={1} fill="#FFE08A" stroke="#2A2214" strokeWidth={0.7} />
            </g>
          </g>
        </Man>
      </g>
      {/* O cachorro: late para a pedra nas fases 0 e 1 (recuando na 1), se encolhe na 2. */}
      <g {...flee(waking, -140, 0.85)}>
        <g className="meteor-ease" style={{ translate: phase > 0 ? '-14px 0' : '0 0' }}>
          <g transform={`translate(${pt(DOG)})`}>
            <path className="meteor-pose" d="M-8 0Q-8 -6 -2 -6Q6 -6 8 -2Q9 0 6 0Z" fill="#5A3E26" style={shown(cower)} />
            <g className="meteor-pose" style={shown(!cower)}>
              <path d="M-8 0L-7 -7Q-4 -9 4 -9Q8 -9 9 -11L12 -12L13 -9Q12 -6 9 -6L8 0H6L5 -5H-4L-5 0Z" fill="#5A3E26" />
              <path d="M-7 -7Q-10 -9 -11 -6" fill="none" stroke="#5A3E26" strokeWidth={1.2} strokeLinecap="round" />
              <circle cx={11} cy={-10} r={0.5} fill={INK} />
              {!STILL && [0, 1, 2].map((k) => <path key={k} className="meteor-bark" d={`M${15 + k * 3} -12q1 1 0 2`} fill="none" stroke="#E8E0D0" strokeWidth={0.6} style={vars({ '--d': `${k * 0.1}s` })} />)}
            </g>
          </g>
        </g>
      </g>
    </g>
  )
}

// A charrete dos professores na estrada, com o cavalo; na fase 2 o cavalo empina com os raios.
function Buggy({ phase }: { phase: number }) {
  return (
    <g transform="translate(70 290)">
      <ellipse cx={20} cy={18} rx={40} ry={2.4} fill={INK} opacity={0.25} />
      <path d="M14 4H40L42 -6H16Z" fill="#1A1410" stroke="#0A0806" strokeWidth={0.6} />
      <path d="M16 -6Q22 -20 42 -18L42 -6Z" fill="#14100C" />
      {[20, 38].map((x) => (
        <g key={x}>
          <circle cx={x} cy={10} r={8} fill="none" stroke="#2A2014" strokeWidth={1.2} />
          <path d={`M${x - 8} 10H${x + 8}M${x} 2V18M${x - 5.6} 4.4L${x + 5.6} 15.6M${x + 5.6} 4.4L${x - 5.6} 15.6`} stroke="#2A2014" strokeWidth={0.5} />
        </g>
      ))}
      <path d="M14 0L-6 -2" stroke="#2A2014" strokeWidth={0.8} />
      <g className={phase === 2 && !STILL ? 'meteor-rear' : undefined} style={vars({ transformOrigin: '-10px 18px' })}>
        <path d="M-30 -10Q-22 -16 -8 -12Q-4 -10 -4 -4L-6 18H-8L-9 2L-24 2L-26 18H-28L-28 0Q-32 -4 -30 -10Z" fill="#4A2E1A" />
        <path d="M-28 -8Q-34 -18 -38 -20L-42 -16Q-40 -12 -36 -12Q-34 -8 -30 -6Z" fill="#4A2E1A" />
        <path d="M-36 -20Q-32 -18 -30 -12" fill="none" stroke="#2A1A0E" strokeWidth={1.4} />
        <path d="M-4 -8Q2 -4 0 4" fill="none" stroke="#2A1A0E" strokeWidth={1.4} strokeLinecap="round" />
      </g>
    </g>
  )
}

/*
 * A Nabby, mulher do Nahum, de pé em (0, 0) e virada para a direita: o vestido comprido, o avental, a gola branca e o
 * coque; lamp põe o lampião aceso na mão dela, e sem ele ela faz sombra nos olhos com a mão, olhando a pedra.
 */
function Woman({ at: [x, y], size, lamp }: { at: Pt; size: number; lamp?: boolean }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx={0} cy={0.6} rx={7} ry={1.4} fill={INK} opacity={0.3} />
      <path d="M-6 0Q-5 -10 -3.4 -16H3.4Q5 -10 6 0Z" fill="#3A3048" />
      <path d="M-2.4 -15Q-3 -6 -2 0H2.6Q3.2 -6 2.6 -15Z" fill="#E8E0D0" opacity={0.9} />
      <path d="M-3.6 -15.6Q-4 -22 -3 -26H3Q4 -22 3.6 -15.6Z" fill="#3A3048" />
      <path d="M-3.6 -16H3.6" stroke="#E8E0D0" strokeWidth={0.8} />
      <path d="M-2.4 -26L0 -24.2L2.4 -26" fill="none" stroke="#E8E0D0" strokeWidth={0.7} />
      <circle cx={0} cy={-29} r={3} fill="#D8B49A" />
      <path d="M-3 -29.4Q-3 -32.6 0 -32.6Q3 -32.6 3 -29.6Q1 -31 -3 -29.4Z" fill="#5A4030" />
      <circle cx={-2.8} cy={-30.6} r={1.5} fill="#5A4030" />
      {lamp ? (
        <g>
          <circle cx={7} cy={-16} r={14} fill={def.url('meteor-lantern')} />
          <path d="M3 -24Q6 -20 7 -18" fill="none" stroke="#3A3048" strokeWidth={1.8} strokeLinecap="round" />
          <path d="M5.6 -18h2.8l0.6 -1.6h-4Z" fill="#6A5A3A" />
          <path d="M5.8 -19.6Q5.4 -23 7 -24Q8.6 -23 8.2 -19.6Z" fill="#FFE8A8" opacity={0.85} stroke="#E8E0D0" strokeWidth={0.3} />
          <path d="M6.4 -18h1.2v2h-1.2Z" fill="#2A2214" />
        </g>
      ) : (
        <path d="M3 -24Q5 -28 2.6 -30.6" fill="none" stroke="#3A3048" strokeWidth={1.8} strokeLinecap="round" />
      )}
    </g>
  )
}

/*
 * A família do Nahum na casa: a Nabby na porta (de dia olhando a pedra, de noite com o lampião); o Thaddeus, o mais
 * velho, no poço, que na fase 0 puxa o balde e na 1 se debruça na boca dele, com a luz da Cor no rosto (no conto foi o
 * primeiro a enlouquecer, depois de ir ao poço); e os pequenos, o Merwin e o Zenas, com o arco na grama (0) e junto da
 * mãe (1). Na tempestade (2) todos estão dentro de casa, e só se vê o lampião nas janelas, com as duas cabecinhas.
 */
const THADDEUS: Pt = [322, 259]
const LIT_WINS: [number, number][] = [[88, 230], [120, 230], [88, 206]]
// Os pequenos junto da porta (fase 1); away é onde brincam na fase 0, e arms os braços da fase 0 e os da 1.
const BOYS: { at: Pt; size: number; coat: string; away: string; arms: [string, string] }[] = [
  { at: [180, 260], size: 0.5, coat: '#6A7A8A', away: '34px 10px', arms: ['M3 -24Q8 -20 10 -14', 'M-3 -24Q-6 -18 -7 -14'] },
  { at: [187, 261], size: 0.44, coat: '#8A5A4A', away: '49px 11px', arms: ['M-3 -24Q-8 -22 -10 -26M3 -24Q6 -18 8 -16', 'M-3 -24Q-6 -18 -8 -16'] },
]

function Family({ phase, storm }: { phase: number; storm: boolean }) {
  const def = useDef()
  return (
    <g>
      <g className="meteor-sky" style={shown(phase > 0)}>
        {LIT_WINS.map(([x, y], k) => (
          <g key={k}>
            <rect x={x} y={y} width={10} height={14} fill="#F0B860" opacity={0.55} />
            <circle cx={x + 5} cy={y + 8} r={10} fill={def.url('meteor-lantern')} />
          </g>
        ))}
      </g>
      <g className="meteor-sky" fill="#1A1210" style={shown(storm)}>
        <path d="M91 244v-3.6q0 -2 2 -2q2 0 2 2v3.6Z" />
        <circle cx={93} cy={237.4} r={1.9} />
        <path d="M123 244v-3q0 -1.8 1.8 -1.8q1.8 0 1.8 1.8v3Z" />
        <circle cx={124.8} cy={238} r={1.7} />
      </g>
      {/* A Nabby na porta: acende o lampião quando escurece e entra na tempestade. */}
      <g className="meteor-ease" style={{ ...shown(!storm), translate: storm ? '-3px -1px' : '0 0' }}>
        <g className="meteor-pose" style={shown(phase === 0)}><Woman at={[169, 256]} size={0.66} /></g>
        <g className="meteor-pose" style={shown(phase > 0)}><Woman at={[169, 256]} size={0.66} lamp /></g>
      </g>
      {/* O Thaddeus no poço: puxa o balde (0), se debruça na boca acesa (1) e volta para casa na tempestade. */}
      <g className="meteor-ease" style={{ ...shown(!storm), translate: storm ? '-70px -2px' : '0 0' }}>
        <g className="meteor-ease" style={{ rotate: phase === 1 ? '-14deg' : '0deg', transformOrigin: origin(THADDEUS) }}>
          <Man at={THADDEUS} size={0.62} hat="straw" coat="#8A7A5A" farmer boy>
            <path className="meteor-pose" d="M-3 -24Q-6 -30 -9 -34M3 -24Q-2 -30 -8 -35" fill="none" stroke="#8A7A5A" strokeWidth={2} strokeLinecap="round" style={shown(phase !== 1)} />
            <path className="meteor-pose" d="M-3 -24Q-8 -20 -10 -14M3 -24Q-3 -18 -8 -13" fill="none" stroke="#8A7A5A" strokeWidth={2} strokeLinecap="round" style={shown(phase === 1)} />
          </Man>
        </g>
        <g className="meteor-sky" style={shown(phase === 1)}>
          <circle className={STILL ? undefined : 'colour-shimmer'} cx={THADDEUS[0] - 10} cy={THADDEUS[1] - 16} r={7} fill={def.url('colour-glow')} />
        </g>
      </g>
      {/* O Merwin e o Zenas: brincam de arco na grama (0), correm para junto da mãe quando escurece (1) e entram (2). */}
      <g className="meteor-pose">
        <circle className="meteor-pose" cx={222} cy={265} r={5} fill="none" stroke="#6A4A2A" strokeWidth={0.9} style={shown(phase === 0)} />
        <ellipse className="meteor-pose" cx={220} cy={270} rx={5} ry={1.2} fill="none" stroke="#6A4A2A" strokeWidth={0.9} style={shown(phase > 0)} />
      </g>
      {BOYS.map(({ at, size, coat, away, arms }, j) => (
        <g key={j} className="meteor-ease" style={{ ...shown(!storm), translate: phase === 0 ? away : storm ? '-10px -4px' : '0 0' }}>
          <Man at={at} size={size} hat="cap" coat={coat} farmer boy>
            {arms.map((d, k) => <path key={k} className="meteor-pose" d={d} fill="none" stroke={coat} strokeWidth={2.2} strokeLinecap="round" style={shown((phase === 0) === (k === 0))} />)}
            {j === 0 && <path className="meteor-pose" d="M10 -14L14 -4" stroke="#4A3A26" strokeWidth={0.8} style={shown(phase === 0)} />}
          </Man>
        </g>
      ))}
    </g>
  )
}

/*
 * O equipamento dos professores ao lado da cratera: o caixote de tábuas com os vidros de amostra, o martelo e o cinzel
 * encostados nele, e o espectroscópio no tripé de latão, apontado para a pedra. De dia (0) o pedaço lascado está no
 * vidro do meio; de noite (1) o lampião fica em cima do caixote, o pedaço encolheu e brilha (no conto, ele sumiu do
 * béquer), e o cartão do espectroscópio mostra as faixas que não estão em espectro nenhum; na tempestade (2) a lona
 * cobre o caixote, amarrada com corda.
 */
const KIT: Pt = [594, 318]
const BANDS = ['#C83A2A', '#E8A03A', '#E8E04A', '#4AA84A', '#3A6AC8', '#6A3AA8']

function Kit({ phase, storm }: { phase: number; storm: boolean }) {
  const def = useDef()
  const [x, y] = KIT
  return (
    <g>
      <ellipse cx={x + 12} cy={y + 0.8} rx={30} ry={2} fill={INK} opacity={0.3} />
      {/* O martelo e o cinzel encostados no caixote. */}
      <path d={`M${x - 14} ${y}L${x - 18} ${y - 12}`} stroke="#5A4028" strokeWidth={1} strokeLinecap="round" />
      <path d={`M${x - 20.4} ${y - 12.6}l4.6 -1.6l0.6 1.6l-4.6 1.6Z`} fill="#6A6A6E" stroke={INK} strokeWidth={0.3} />
      <path d={`M${x - 13} ${y}l-1.4 -8`} stroke="#8A8A90" strokeWidth={0.9} />
      <path d={`M${x - 12} ${y}V${y - 12}H${x + 12}V${y}Z`} fill="#6A4E30" stroke="#2A1E12" strokeWidth={0.6} />
      <path d={`M${x - 12} ${y - 6}H${x + 12}M${x - 4} ${y - 12}V${y}M${x + 4} ${y - 12}V${y}`} stroke="#3A2A18" strokeWidth={0.4} />
      <path d={`M${x + 12} ${y}V${y - 12}L${x + 15} ${y - 15}V${y - 3}Z`} fill="#4A3622" stroke="#2A1E12" strokeWidth={0.5} />
      <path d={`M${x - 12} ${y - 12}L${x - 9} ${y - 15}H${x + 15}L${x + 12} ${y - 12}Z`} fill="#8A6A44" stroke="#2A1E12" strokeWidth={0.5} />
      {/* A lona desce sobre o caixote quando a chuva chega, cobrindo os vidros e o lampião. */}
      <g className="meteor-sky" style={shown(!storm)}>
        {[-6, 0, 6].map((dx, k) => (
          <g key={k}>
            <path d={`M${x + dx - 1.6} ${y - 13.6}v-4.4h3.2v4.4Z`} fill="#C8E0E8" opacity={0.45} stroke="#E8F4F8" strokeWidth={0.3} />
            <path d={`M${x + dx - 1.8} ${y - 18}h3.6v-1h-3.6Z`} fill="#3A3028" />
          </g>
        ))}
        <path className="meteor-sky" d={`M${x - 1} ${y - 14}l0.6 -2l1.4 0.4l0.2 1.6Z`} fill="#3A342C" style={shown(phase === 0)} />
        <g className="meteor-sky" style={shown(phase > 0)}>
          <circle cx={x} cy={y - 15} r={3} fill={def.url('colour-glow')} />
          <circle className={STILL ? undefined : 'colour-shimmer'} cx={x} cy={y - 14.6} r={0.8} fill={LURE_TINT.a} />
        </g>
        <g className="meteor-sky" style={shown(phase === 1)}>
          <circle cx={x + 9} cy={y - 20} r={16} fill={def.url('meteor-lantern')} />
          <path d={`M${x + 7} ${y - 15}h4v-1h-4ZM${x + 7.4} ${y - 16}v-5h3.2v5ZM${x + 7} ${y - 21}h4l-2 -1.6Z`} fill="#2A2214" />
          <path d={`M${x + 7.8} ${y - 16.4}v-4.2h2.4v4.2Z`} fill="#FFE08A" />
        </g>
      </g>
      <g className="meteor-ease" style={{ ...shown(storm), translate: storm ? '0 0' : '0 -8px' }}>
        <path d={`M${x - 14} ${y - 3}Q${x - 13} ${y - 15} ${x - 8} ${y - 17}H${x + 16}Q${x + 17} ${y - 8} ${x + 15} ${y - 1}Q${x} ${y + 1} ${x - 14} ${y - 3}Z`} fill="#3A4236" stroke="#1A1E18" strokeWidth={0.6} />
        <path d={`M${x - 12} ${y - 9}Q${x} ${y - 7} ${x + 16} ${y - 10}M${x - 6} ${y - 16}Q${x - 4} ${y - 8} ${x - 6} ${y - 1}`} fill="none" stroke="#C8B890" strokeWidth={0.5} />
        <path d={`M${x - 10} ${y - 15}Q${x} ${y - 16} ${x + 12} ${y - 15}`} fill="none" stroke="#8A9A88" strokeWidth={0.4} opacity={0.5} />
      </g>
      {/* O espectroscópio: o tripé, o tubo de latão com a ocular, e o cartão preso na ponta com as faixas que ele viu. */}
      <path d={`M${x + 30} ${y - 17}L${x + 24} ${y}M${x + 30} ${y - 17}L${x + 31} ${y + 1}M${x + 30} ${y - 17}L${x + 37} ${y}`} stroke="#8A6A2A" strokeWidth={0.8} />
      <path d={`M${x + 22} ${y - 20.6}L${x + 38} ${y - 18}L${x + 38} ${y - 15.6}L${x + 22} ${y - 18.2}Z`} fill="#B8923A" stroke="#4A3A16" strokeWidth={0.4} />
      <path d={`M${x + 38} ${y - 18.4}h2.4v3.2h-2.4Z`} fill="#2A2214" />
      <path d={`M${x + 20} ${y - 21}l2 0.4v3l-2 -0.4Z`} fill="#8A6A2A" />
      <path d={`M${x + 24} ${y - 20}L${x + 37} ${y - 17.8}`} stroke="#F0D080" strokeWidth={0.3} opacity={0.6} />
      <g className="meteor-sky" style={shown(phase === 1)}>
        <g>
          <path d={`M${x + 41} ${y - 28}h12v6h-12Z`} fill="#F0ECE0" stroke="#4A3A16" strokeWidth={0.3} />
          {BANDS.map((c, k) => <rect key={k} x={x + 41.6 + k * 1.4} y={y - 27.4} width={1} height={4.8} fill={c} opacity={0.75} />)}
          <rect className={STILL ? undefined : 'colour-shimmer'} x={x + 50.2} y={y - 27.4} width={1.6} height={4.8} fill={LURE_TINT.a} />
          <rect x={x + 50.2} y={y - 27.4} width={1.6} height={4.8} fill={LURE_TINT.b} opacity={0.5} />
          <path d={`M${x + 46} ${y - 22}L${x + 40} ${y - 17.6}`} stroke="#4A3A16" strokeWidth={0.4} />
        </g>
      </g>
    </g>
  )
}

/*
 * As galinhas do Nahum ciscando no gramado na fase 0 (meteor-peck, cada uma no seu tempo), com o galo de rabo
 * comprido; de noite já foram para o poleiro.
 */
const HENS: [Pt, number, boolean][] = [[[502, 270], 0, false], [[520, 275], 0.7, false], [[538, 268], 1.4, true], [[562, 273], 0.3, false], [[580, 270], 1.1, false]]

function Hens() {
  return (
    <g>
      {HENS.map(([[x, y], d, cock], k) => (
        <g key={k} transform={`translate(${x} ${y})${k % 2 ? ' scale(-1 1)' : ''}`}>
          <ellipse cx={0} cy={0.4} rx={4} ry={0.8} fill={INK} opacity={0.25} />
          <path d="M-1 0V-2.4M1 0V-2.4" stroke="#C8962A" strokeWidth={0.4} />
          <g className={STILL ? undefined : 'meteor-peck'} style={vars({ transformOrigin: '0px -2px', '--d': `${-d}s` })}>
            <path d={cock ? 'M-4 -4Q-4 -7 -1 -7Q2 -7 3 -9Q6 -11 6 -6Q5 -2 1 -2H-2Q-4 -2 -4 -4Z' : 'M-4 -4Q-4 -6.6 -1 -6.6Q2 -6.6 3 -7.6Q5 -8 4.6 -5Q4 -2 1 -2H-2Q-4 -2 -4 -4Z'} fill={cock ? '#8A3A1A' : k % 3 ? '#C8B898' : '#8A6A4A'} stroke="#2A1E12" strokeWidth={0.3} />
            {cock && <path d="M3 -9Q7 -13 8 -8M3.6 -8Q8 -10 7.4 -5" fill="none" stroke="#2A5A3A" strokeWidth={0.8} strokeLinecap="round" />}
            <circle cx={-3.6} cy={-6.6} r={1.4} fill={cock ? '#8A3A1A' : k % 3 ? '#C8B898' : '#8A6A4A'} />
            <path d="M-4.4 -7.8l0.4 -1l0.6 0.6l0.4 -0.8l0.4 1" fill="#C82A1A" />
            <path d="M-5 -6.6l-1.2 0.4l1.2 0.3Z" fill="#E8B03A" />
            <circle cx={-3.8} cy={-6.9} r={0.25} fill={INK} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Os morcegos que saem do celeiro quando a noite cai (fase 1), voando em laços pelo quintal (meteor-bat) e batendo as
// asas (colour-flutter).
const BATS: [Pt, number][] = [[[540, 150], 0], [[566, 172], 1.4], [[604, 138], 2.6], [[516, 182], 3.8]]

function Bats() {
  if (STILL) return null
  return (
    <g>
      {BATS.map(([[x, y], d], k) => (
        <g key={k} className="meteor-bat" style={vars({ '--d': `${-d}s` })}>
          <g transform={`translate(${x} ${y})`}>
            <path className="colour-flutter" d="M-5 0q1.4 -2.2 3 -0.4q0.8 -1.4 2 0q1.2 -1.4 2 0q1.6 -1.8 3 0.4q-2.4 0.6 -5 1.4q-2.6 -0.8 -5 -1.4Z" fill="#0E0C12" style={vars({ '--d': `${num(-d * 0.1)}s` })} />
          </g>
        </g>
      ))}
    </g>
  )
}

// Na tempestade, as folhas do caderno do professor que anota voando com o vento, uma atrás da outra (meteor-page).
const PAGES: [number, number, number, number][] = [[140, -60, 300, 0], [180, -40, -260, 1], [120, -80, 400, 2]]

function Pages() {
  if (STILL) return null
  const [x, y] = PROFS[2].at
  return (
    <g>
      {PAGES.map(([dx, dy, turn, d], k) => (
        <path key={k} className="meteor-page" d={`M${x - 6} ${y - 20}h4v5h-4Z`} fill="#E8E0C8" stroke="#6A5A40" strokeWidth={0.3}
          style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${turn}deg`, '--d': `${-d}s`, transformOrigin: origin([x - 4, y - 18]) })} />
      ))}
    </g>
  )
}

// As poças da tempestade no gramado, que acendem com os clarões dos raios.
const PUDDLES: [Pt, number][] = [[[250, 300], 14], [[330, 318], 18], [[600, 300], 12], [[140, 312], 10]]

function Puddles() {
  return (
    <g>
      {PUDDLES.map(([[x, y], r], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.16} fill="#1E2632" opacity={0.85} />
          <path d={`M${x - r * 0.6} ${y - r * 0.04}h${num(r * 0.5)}`} stroke="#8A96A8" strokeWidth={0.4} opacity={0.5} />
          {!STILL && <ellipse className="meteor-flash" cx={x} cy={y} rx={r} ry={r * 0.16} fill="#E8F0FF" />}
        </g>
      ))}
    </g>
  )
}

// O céu da isca: o pôr do sol com as nuvens rosadas e os pássaros (0), a primeira noite com as estrelas (1) e a
// tempestade, com os clarões dos raios (2).
function LureSky({ phase, storm }: { phase: number; storm: boolean }) {
  const def = useDef()
  return (
    <g>
      {[0, 1, 2].map((k) => <rect key={k} className="meteor-sky" width={680} height={330} fill={def.url(`meteor-sky-${k}`)} style={shown(k <= (storm ? 2 : phase))} />)}
      <g className="meteor-sky" style={shown(phase === 1 && !storm)}>
        {DUSK_STARS.map(([[x, y], r], k) => <circle key={k} className={STILL ? undefined : 'gardner-twinkle'} cx={num(x)} cy={num(y)} r={num(r)} fill="#F0ECE0" opacity={0.7} style={vars({ '--d': `${num(-noise(k + 23400) * 4)}s` })} />)}
        <circle cx={150} cy={60} r={1.6} fill="#FFF8E0" />
      </g>
      {/* O sol desce atrás do morro enquanto escurece. */}
      <g className="meteor-ease" style={{ ...shown(phase === 0 && !storm), translate: phase === 0 ? '0 0' : '0 40px' }}>
        <g>
          {/* Os raios do sol baixo, abrindo em leque por trás do morro. */}
          {[2, 14, 28, 44, 60].map((a, k) => <path key={k} d={`M${pt(SUN)}L${pt(add(SUN, polar(520, 180 + a - 4)))}L${pt(add(SUN, polar(520, 180 + a + 4)))}Z`} fill="#FFE0A0" opacity={0.07} />)}
          <circle cx={SUN[0]} cy={SUN[1]} r={70} fill={def.url('meteor-sun')} />
          <circle cx={SUN[0]} cy={SUN[1]} r={14} fill="#FFE8A8" />
          {PINK_CLOUDS.map(([[x, y], w, h], k) => (
            <g key={k} className={STILL ? undefined : 'meteor-cloud'} style={vars({ '--d': `${-k * 6}s` })}>
              <path d={blob([x, y], w / 2, h, 23410 + k, 0.4)} fill={BLUSH[k % 2]} opacity={0.55} />
              <path d={`M${x - w * 0.4} ${y + h * 0.5}Q${x} ${y + h} ${x + w * 0.4} ${y + h * 0.5}`} fill="none" stroke="#FFD8A0" strokeWidth={1} opacity={0.6} />
            </g>
          ))}
          {!STILL && BIRDS.map(([[x, y], d], k) => (
            <path key={k} className="meteor-birds" d={`M${x - 3} ${y}q1.5 -1.6 3 0q1.5 -1.6 3 0`} fill="none" stroke="#2A2430" strokeWidth={0.7} style={vars({ '--d': `${-d}s` })} />
          ))}
        </g>
      </g>
      <g className="meteor-sky" style={shown(storm)}>
        <g>
          {!STILL && <rect className="meteor-flash" width={680} height={330} fill="#D8E0F0" />}
          {STORM.map(([[x, y], w, h], k) => (
            <path key={k} className={STILL ? undefined : 'meteor-cloud'} d={blob([x, y], w, h, 23420 + k, 0.45)} fill={k % 3 ? '#14161C' : '#22262E'} opacity={0.92} style={vars({ '--d': `${-k * 3}s` })} />
          ))}
          {STORM.slice(0, 6).map(([[x, y], w, h], k) => <path key={k} d={`M${num(x - w * 0.6)} ${num(y + h * 0.6)}Q${x} ${num(y + h * 1.1)} ${num(x + w * 0.6)} ${num(y + h * 0.6)}`} fill="none" stroke="#5A6070" strokeWidth={1} opacity={0.4} />)}
        </g>
      </g>
      <path className="meteor-sky" d={HILLS_FAR} fill={def.url('meteor-hill-far')} style={{ opacity: storm ? 0.5 : 0.9 }} />
      <path className="meteor-sky" d={HILLS_NEAR} fill={def.url('meteor-hill-near')} style={{ opacity: storm ? 0.6 : 1 }} />
      <path className="meteor-sky" d={HILLS_FAR} fill="#F8B06A" style={{ opacity: phase === 0 && !storm ? 0.12 : 0 }} />
    </g>
  )
}

// O gramado da frente: a grama que balança, as margaridas, a cerca de varas e o caminho de terra até a porta.
function Lawn({ phase, storm }: { phase: number; storm: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={LAWN} fill={def.url('meteor-grass')} />
      <path className="meteor-sky" d={LAWN} fill="#0A0C12" style={{ opacity: storm ? 0.35 : 0 }} />
      <path d="M176 258Q200 280 160 330H220Q236 290 196 258Z" fill="#6A5A3A" opacity={0.5} />
      {TUFTS.map(([[x, y], h], k) => (
        <g key={k} className={STILL ? undefined : 'meteor-grass'} style={vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(k + 23430) * 3)}s` })}>
          <path d={`M${num(x - 2)} ${num(y)}q0.6 ${num(-h * 0.6)} -1 ${num(-h)}M${num(x)} ${num(y)}q0.4 ${num(-h * 0.7)} 1 ${num(-h * 1.2)}M${num(x + 2)} ${num(y)}q0.2 ${num(-h * 0.5)} 2 ${num(-h * 0.9)}`} fill="none" stroke={k % 3 ? '#2E4A1E' : '#6A8A3A'} strokeWidth={0.7} />
        </g>
      ))}
      <g className="meteor-sky" style={{ opacity: storm ? 0 : phase ? 0.5 : 0.85 }}>
        {DAISIES.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.9} fill={k % 4 ? '#F0ECE0' : '#F0D060'} />)}
      </g>
      <path d="M0 270L40 266L80 270L120 266M0 278L40 274L80 278L120 274" stroke="#4A3A26" strokeWidth={1.4} fill="none" />
      {[0, 40, 80, 120].map((x) => <path key={x} d={`M${x} 262V284`} stroke="#3A2A1A" strokeWidth={2} />)}
    </g>
  )
}

// O despertar: o último raio, o clarão, os cacos da pedra, a Cor correndo até o poço, a coluna dela e os anéis do urro.
function Awakening() {
  const def = useDef()
  const [sx, sy] = STONE_AT
  return (
    <g>
      <path className="meteor-final" d={`${BOLT}${BOLT_FORK}`} fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinejoin="round" />
      <circle className="meteor-blast" cx={sx} cy={sy - 10} r={120} fill={def.url('meteor-flash')} />
      <ellipse className="meteor-shock" cx={sx} cy={sy - 6} rx={90} ry={34} fill="none" stroke={LURE_TINT.a} strokeWidth={2.4} />
      {SHARDS.map(({ dx, dy, turn, size, d }, k) => (
        <path key={k} className="meteor-shard" d={`M${num(sx - size)} ${num(sy - 10)}L${num(sx)} ${num(sy - 10 - size * 0.7)}L${num(sx + size * 1.2)} ${num(sy - 9.8)}L${num(sx)} ${num(sy - 10 + size * 0.8)}Z`} fill={k % 4 ? '#3A342C' : LURE_TINT.a} stroke="#0E0C0A" strokeWidth={0.4}
          style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(d)}s`, transformOrigin: origin([sx, sy - 10]) })} />
      ))}
      <path className="meteor-flow" d={FLOW} pathLength={1} fill="none" stroke={LURE_TINT.a} strokeWidth={5} strokeLinecap="round" opacity={0.5} />
      <path className="meteor-flow" d={FLOW} pathLength={1} fill="none" stroke={LURE_TINT.core} strokeWidth={1.6} strokeLinecap="round" />
      <rect className="meteor-geyser" x={ORIGIN[0] - 14} y={-10} width={28} height={ORIGIN[1] + 12} fill={def.url('colour-column')} style={vars({ transformOrigin: origin([ORIGIN[0], ORIGIN[1] + 2]) })} />
      {[0, 1, 2].map((k) => (
        <ellipse key={k} className="meteor-ring" cx={ORIGIN[0]} cy={ORIGIN[1] + 2} rx={30} ry={8} fill="none" stroke={k % 2 ? LURE_TINT.b : LURE_TINT.a} strokeWidth={1.6} style={vars({ '--d': `${num(1.1 + k * 0.18)}s` })} />
      ))}
      {[0, 1, 2, 3].map((k) => (
        <ellipse key={k} className="colour-psy roar" cx={ROAR_AT[0] - 6} cy={ROAR_AT[1]} rx={14} ry={22} fill="none" stroke={k % 2 ? LURE_TINT.b : LURE_TINT.a} strokeWidth={2 - k * 0.3}
          style={vars({ animationDelay: `calc(var(--roar) + ${num(0.2 + k * 0.16)}s)`, transformOrigin: origin(ROAR_AT) })} />
      ))}
    </g>
  )
}

function Meteorite({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const scope = useScope()
  const def = scoped(scope)
  const label = ['com os professores batendo na pedra ainda quente ao pôr do sol', 'com a pedra lascada mostrando o glóbulo da Cor e o poço começando a brilhar', 'com a tempestade e os raios caindo na pedra'][phase]
  const waking = entry === 'wake'
  const storm = phase === 2 || waking
  const [sx, sy] = STONE_AT
  return (
    <DefsScope.Provider value={scope}>
      <svg className={`dragon meteor meteor-${entry} phase-${phase}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão da Cor adormecido no meteorito do quintal dos Gardner, ${label}, com ${hp} de ${max} pontos de vida`}>
        <MeteorDefs />
        <GardnerDefs tint={LURE_TINT} />
        <Defs />
        <g className="meteor-fade">
          <g className={waking ? 'meteor-quake hard' : storm ? 'meteor-quake' : undefined}>
            <LureSky phase={phase} storm={storm} />
            <Homestead tint={LURE_TINT}>
              <Well n={0} blight={0} tint={LURE_TINT} />
              {/* O poço acende devagar: o mesmo poço, com o brilho, por cima. */}
              <g className="meteor-sky" style={shown(phase > 0)}>
                <Well n={3} blight={0} tint={LURE_TINT} />
              </g>
            </Homestead>
            <rect width={680} height={330} fill={def.url('meteor-dusk')} />
            <rect className="meteor-sky" width={680} height={330} fill="#0A0C1E" style={{ opacity: [0, 0.28, 0.42][storm ? 2 : phase] }} />
            <Lawn phase={phase} storm={storm} />
            <Family phase={phase} storm={storm} />
            {/* As galinhas vão para o poleiro ao escurecer, as poças se formam e os morcegos saem e somem na chuva. */}
            <g className="meteor-ease" style={{ ...shown(phase === 0), translate: phase === 0 ? '0 0' : '36px -8px' }}>
              <Hens />
            </g>
            <g className="meteor-sky" style={shown(storm)}>
              <Puddles />
            </g>
            <g className="meteor-sky" style={shown(phase === 1 && !storm)}>
              <Bats />
            </g>
            <Buggy phase={phase} />
            <Crater phase={phase} />
            <Kit phase={phase} storm={storm} />
            <Stone phase={phase} waking={waking} />
            <Folk phase={phase} waking={waking} />
            <g className="meteor-sky" style={shown(storm && !waking)}>
              <Pages />
            </g>
            {/* Os vaga-lumes: alguns no lusco-fusco, mais de noite; a chuva apaga todos. */}
            {!STILL && [0, 1].map((j) => (
              <g key={j} className="meteor-sky" style={shown(!storm && phase >= j)}>
                {FIREFLIES.slice(j * 8, 8 + j * 6).map(([[x, y], d], k) => <circle key={k} className="meteor-firefly" cx={num(x)} cy={num(y)} r={0.9} fill="#E8F08A" style={vars({ '--d': `${num(-d)}s` })} />)}
              </g>
            ))}
            {!STILL && (
              <g className="meteor-sky" style={shown(storm)}>
                {RAIN.map(([[x, y], d], k) => <path key={k} className="meteor-rain" d={`M${num(x)} ${num(y)}l-3 9`} stroke="#A8B4C8" strokeWidth={0.5} opacity={0.5} style={vars({ '--d': `${num(-d)}s` })} />)}
                <g className="meteor-bolt">
                  <path d={`${BOLT}${BOLT_FORK}`} fill="none" stroke={LURE_TINT.a} strokeWidth={4} opacity={0.4} strokeLinejoin="round" />
                  <path d={`${BOLT}${BOLT_FORK}`} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinejoin="round" />
                  <circle cx={sx} cy={sy - 10} r={30} fill={def.url('meteor-flash')} />
                </g>
              </g>
            )}
          </g>
        </g>
        {waking && <Awakening />}
      </svg>
    </DefsScope.Provider>
  )
}

/**
 * Dragão da Cor: a Cor que caiu do céu vestida com a casca do que ela secou (ver o topo), andando pela fazenda dos
 * Gardner, que seca junto (Gardner). Cada degrau de dano faz uma coisa nova no corpo (a lista está no topo): a casca
 * racha em fendas acesas e esfarela em ocos cheios da Cor, com os glóbulos boiando; a galhada e os gravetos quebram e
 * caem no chão; brotam flores de cores erradas; o peito se abre no coração; a asa de película estoura e se desfia; a
 * asa de lá e a cauda caem; e a Cor passa de sem nome a febril e a pálida, indo embora em ciscos. Cada golpe do aluno
 * levanta cinza e lascas de uma das feridas mais novas, e nos degraus em que algo grande cai na fazenda tudo treme
 * (SHAKERS); cada ataque dele suga o verde do chão. Derrotado, a Cor sobe numa coluna para o céu e a casca desmorona.
 */
export function ColourDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const lured = n < LURE_STEPS
  const [was, setWas] = useState(lured)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lured) {
    setWas(lured)
    setEntry(STILL ? 'still' : lured ? 'sleep' : 'wake')
  }
  const walled = lured && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau até o quintal cobri-lo.
  const look = useMemo(() => lookOf(walled ? n : Math.max(n, LURE_STEPS), entry === 'wake'), [walled, n, entry])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (walled) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [walled])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  // Dois nomes para o mesmo tremor, alternando a cada golpe, para ele recomeçar mesmo em dois degraus seguidos.
  const quake = props.event?.kind === 'hit' && SHAKERS.includes(n) ? ` quake-${props.event.id % 2}` : ''
  return (
    <div ref={box} className={`colour-lair ${entry}${walled ? ' walled' : ''}${n >= STEPS ? ' lost' : ''}${quake}`} style={STAGE}>
      <Dragon {...props} look={look} />
      {(lured || entry === 'wake') && <Meteorite hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
    </div>
  )
}
