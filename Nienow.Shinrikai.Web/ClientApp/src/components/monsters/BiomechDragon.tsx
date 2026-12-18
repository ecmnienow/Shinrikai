import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { add, at, blob, curveOf, DefsScope, dist, frame, noise, num, pt, samples, scoped, slice, STILL, useDef, useScope, type Pt } from '../battle/art'
import { BiomechNave, FLUIDS, fluidOf, RED_FROM, SOUR_FROM } from '../scenes/BiomechNave'
import { DRAGON, Dragon, DragonHead, FRONT_LIMB, HeadDefs, HIND_LIMB, NECK, SCALES, TAIL_HALF, TAIL_LEN, TAIL_REST, TORSO, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { MouthCorner } from './parts/MouthCorner'

/*
 * Dragão biomecânico (lore em lore.ts), à maneira das pinturas biomecânicas de H. R. Giger: carne, osso e máquina
 * fundidos numa peça só, quase monocromática, molhada e nervurada. O crânio é uma caveira alongada de órbitas fundas, com
 * a gengiva exposta cheia de dentes de agulha, a crista de vértebras e as mangueiras corrugadas saindo da nuca para o
 * pescoço; o pescoço é um tubo sanfonado com a coluna exposta por cima; no flanco as costelas saltam em relevo, pistões
 * movem as coxas e as chaminés da garupa soltam vapor; as nervuras da asa são tubos. Por dentro corre o fluido vital, uma
 * luz fria e pálida; as feridas vertem óleo negro. Desenhado sobre o dragão europeu (Dragon), com uma bainha lisa e
 * brilhante por cima das escamas.
 *
 * Degraus de dano: vinte e quatro por batalha. Do 0 ao 2 ele é a isca, um relevo fundido na parede da nave (ver Wall);
 * do 3 em diante anda, e cada degrau arrebenta uma coisa nova, sem repetir, de modo que o corpo vai se desmontando:
 *   3 corta o pescoço em três talhos e trinca a lente da órbita;
 *   4 rasga o flanco e um estilhaço da nave crava no ventre;
 *   5 rompe a mangueira do peito (jorra) e corta o flanco;
 *   6 rasga a asa e o pescoço;
 *   7 racha o queixo, rompe a mangueira e corta a coxa de trás;
 *   8 quebra o pistão da frente e a bainha da coxa cai, soltando faíscas; ele começa a babar;
 *   9 rompe a mangueira do pescoço e arranca a bainha dele, mostrando a coluna e os cabos; um estilhaço na coxa;
 *  10 arranca o painel do flanco, que fica pendurado;
 *  11 rompe a mangueira da nuca e racha o crânio;
 *  12 a asa de lá cai (faixa 2) e o fluido azeda em âmbar; daí em diante a corrosão come a bainha, uma mancha por degrau;
 *  13 a chaminé cai, e o pescoço e o peito levam novos cortes;
 *  14 quebra o pistão de trás e a bainha da coxa cai;
 *  15 abre o peito e mostra a bomba do coração;
 *  16 rasga a cauda e a asa de novo, e um estilhaço crava na nuca;
 *  17 rompe a outra mangueira do pescoço, que fumega, e corta a garupa;
 *  18 a cauda cai (faixa 3) e ele passa a se arrastar;
 *  19 o crânio se abre, mostrando os gânglios, e o fluido fica vermelho; a órbita pisca; corta a coxa da frente;
 *  20 metade dos dentes quebra e um estilhaço crava no ventre;
 *  21 a bainha do queixo cai, mostrando os tendões, e o peito leva o último corte;
 *  22 e 23 tudo vaza, fumega e solta faísca, e a bomba do coração engasga; no 24 (derrota) para de vez.
 * Entre esses, as lâminas da coluna partem, os rasgos se multiplicam e o óleo escorre cada vez mais pelo corpo. A
 * nave se desmancha junto, no seu próprio cronograma (BiomechNave).
 */
const STEPS = 24
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair junto com os 87,5% dos outros (3 de 24).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Carga do fluido no degrau n: cheia ao acordar, caindo até 0,15 no último degrau vivo; derrotado, nenhuma.
const chargeOf = (n: number) => (n >= STEPS ? 0 : n < LURE_STEPS ? 1 : 1 - ((n - LURE_STEPS) * 0.85) / (STEPS - 1 - LURE_STEPS))
// O que se parte no degrau from (0: nunca) já se partiu no degrau n.
const gone = (from: number, n: number) => from > 0 && from <= n
// O que acaba de se partir neste degrau entra com o tranco (bio-chip).
const chip = (from: number, n: number) => (from === n ? 'bio-chip' : undefined)

/*
 * O fluido vital (fluidOf, do BiomechNave, que divide a cor com a nave) muda de cor com o dano: verde-água até o degrau 11,
 * âmbar doente do 12 ao 18 (quando a asa de lá cai) e vermelho do 19 em diante, quando o crânio se abre. Tudo o que
 * brilha por dentro dele usa a cor do degrau; a isca fica no verde-água (LIFE).
 */
const LIFE = FLUIDS[0].life
const LIFE_CORE = FLUIDS[0].core
const LIFE_DEEP = FLUIDS[0].deep
const OIL = '#050707'
const OIL_SHEEN = '#8A9A98'
const BONE = '#9A988C'
const BONE_DARK = '#2E2D28'
const METAL = '#6E7676'
const METAL_LIT = '#D6E0DE'
const INK = '#080A0A'
const SKIN = ['#4E5553', '#4A5150', '#444A49', '#3C4140', '#303434']
const FAR = ['#353A39', '#333837', '#2F3332', '#2A2D2D', '#212424']
// O avesso da bainha arrancada: a carne de dentro, escura e fibrosa.
const UNDERSIDE = '#1E1A1A'
const FIBER = '#4A3E3A'
// Canto da boca: a membrana é carne escura e molhada, quase negra.
const LIP_FLESH = ['#2A2624', '#282523', '#252322', '#211F1F', '#1A1919']
const SMOKE = '#2A2E2E'

const vars = (v: Record<string, string | number>) => v as CSSProperties
const degOf = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const origin = ([x, y]: Pt) => `${num(x)}px ${num(y)}px`
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]

// --- Geometria comum ---

// Ponto da cúbica c com a tangente (tx, ty) e a normal (nx, ny), de t0 a t1 em n trechos.
type Node = { p: Pt; tx: number; ty: number; nx: number; ny: number }
const nodeAt = (c: Pt[], t: number): Node => ({ p: at(c, t), ...frame(c, t) })
const track = (c: Pt[], n: number, t0 = 0, t1 = 1) => samples(n).map((u) => nodeAt(c, t0 + (t1 - t0) * u))
const off = ({ p, nx, ny }: Node, d: number): Pt => [p[0] + nx * d, p[1] + ny * d]
const slide = (q: Node, d: number): Node => ({ ...q, p: [q.p[0] + q.tx * d, q.p[1] + q.ty * d] })
const arc = (c: Pt[], t0 = 0, t1 = 1) => {
  const ps = track(c, 16, t0, t1).map(({ p }) => p)
  return ps.slice(1).reduce((sum, q, k) => sum + dist(ps[k], q), 0)
}
// Faixa ao longo da cúbica c, da largura w0 (de cada lado) a w1: costela, lâmina, osso de dedo.
const ribbon = (c: Pt[], w0: number, w1: number, t0 = 0, t1 = 1) => {
  const nodes = track(c, 12, t0, t1)
  const w = (k: number) => w0 + ((w1 - w0) * k) / 12
  return `M${nodes.map((q, k) => pt(off(q, w(k)))).join('L')}L${nodes.map((q, k) => pt(off(q, -w(k)))).reverse().join('L')}Z`
}
// Linha ao longo da cúbica c, deslocada d para o lado da normal: o fio aceso de uma costela, a sombra de um cabo.
const lineAlong = (c: Pt[], d = 0, t0 = 0, t1 = 1) => `M${track(c, 12, t0, t1).map((q) => pt(off(q, d))).join('L')}`
// Faixa reta de a até b com a meia-largura w: o cilindro de um pistão, a haste, uma chaminé.
const bar = (a: Pt, b: Pt, w: number) => {
  const len = dist(a, b)
  const [nx, ny] = [((a[1] - b[1]) / len) * w, ((b[0] - a[0]) / len) * w]
  return `M${pt([a[0] + nx, a[1] + ny])}L${pt([b[0] + nx, b[1] + ny])}L${pt([b[0] - nx, b[1] - ny])}L${pt([a[0] - nx, a[1] - ny])}Z`
}
// Colar de metal atravessando o tubo de raio r no ponto q: a braçadeira que o prende.
const band = (q: Node, r: number) => {
  const [w, h] = [0.7 + r * 0.3, r * 1.22]
  const corner = (a: number, b: number) => pt(add(q.p, [q.tx * a + q.nx * b, q.ty * a + q.ny * b]))
  return `M${corner(-w, h)}L${corner(w, h)}L${corner(w, -h)}L${corner(-w, -h)}Z`
}
// Rachadura de a até b em k trechos que ziguezagueiam amp px, com galhos curtos nos cotovelos.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number) => {
  const pts = samples(k).map((u, j) => add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))
  const twigs = pts.slice(1, -1).filter((_, j) => j % 2 === 0).map((p, j) => `M${pt(p)}l${num((noise(seed + j * 7 + 40) - 0.5) * amp * 1.6)} ${num(amp * (0.4 + noise(seed + j * 7 + 41)))}`)
  return `M${pts.map(pt).join('L')}${twigs.join('')}`
}

/*
 * Mangueira corrugada ao longo da cúbica c com o raio r, até cut: o contorno ondulado da sanfona (alternando cheio e
 * estreito), os sulcos escuros nos estreitos, as cristas claras nos cheios, o brilho molhado no lado da luz (do alto à
 * esquerda) e o eixo, por onde corre o fluido.
 */
const hose = (c: Pt[], r: number, cut = 1) => {
  const nodes = track(c, 2 * Math.max(3, Math.round(arc(c, 0, cut) / (r * 1.25))), 0, cut)
  const w = (k: number) => (k % 2 ? r * 0.84 : r)
  const half = nodes[nodes.length >> 1]
  const lit = -0.4 * half.nx - half.ny > 0 ? 1 : -1
  const ring = (q: Node) => `M${pt(off(q, r))}Q${pt(off(slide(q, r * 0.8), 0))} ${pt(off(q, -r))}`
  return {
    body: `M${nodes.map((q, k) => pt(off(q, w(k)))).join('L')}L${nodes.map((q, k) => pt(off(q, -w(k)))).reverse().join('L')}Z`,
    grooves: nodes.filter((_, k) => k % 2).map(ring).join(''),
    ridges: nodes.filter((_, k) => k % 2 === 0).slice(1, -1).map((q) => ring(slide(q, -r * 0.2))).join(''),
    shine: `M${nodes.map((q) => pt(off(q, r * 0.5 * lit))).join('L')}`,
    core: `M${nodes.map((q) => pt(q.p)).join('L')}`,
    start: nodes[0],
    end: nodes[nodes.length - 1],
  }
}
/* Mangueira: o traçado c, o raio, o degrau em que se rompe (0: nunca), até onde fica ao romper e as braçadeiras do meio. */
type Tube = { c: Pt[]; r: number; from?: number; cut?: number; clamps?: number[] }

// --- Pedaços animados: gota, jorro, faísca, fumaça ---

// Gota de óleo nascendo em at e caindo fall px, no atraso d.
function Drip({ at: [x, y], d = 0, fall = 36, r = 1.3 }: { at: Pt; d?: number; fall?: number; r?: number }) {
  return <path className="bio-drip" d={`M${num(x)} ${num(y)}q${num(-r)} ${num(r * 1.8)} 0 ${num(r * 2.6)}q${num(r)} ${num(-0.8 * r)} 0 ${num(-r * 2.6)}Z`} fill={OIL} style={vars({ '--d': `${num(d)}s`, '--fall': `${fall}px` })} />
}

/*
 * Jorro de óleo de um tubo rompido: gotas saindo da boca em at na direção (dx, dy), em arco (a gravidade puxa para
 * baixo), em pulsos como de uma bomba; uma em cada três leva o brilho do fluido. force (0 a 1) encurta o arco com a
 * carga que sobra.
 */
function Spurt({ at: [x, y], dir: [dx, dy], force, seed, n }: { at: Pt; dir: Pt; force: number; seed: number; n: number }) {
  const { life } = fluidOf(n)
  if (STILL || force <= 0) return null
  return (
    <g>
      {Array.from({ length: 7 }, (_, k) => {
        const reach = (14 + noise(seed + k) * 18) * force
        const r = 0.9 + noise(seed + k + 10) * 1.1
        return (
          <circle key={k} className="bio-jet" cx={x} cy={y} r={r} fill={k % 3 ? OIL : life} opacity={k % 3 ? 1 : 0.8}
            style={vars({ '--dx': `${num(dx * reach)}px`, '--dy': `${num(dy * reach + 10 + reach * 0.5)}px`, '--d': `${num(-(k / 7) * 1.1)}s` })} />
        )
      })}
    </g>
  )
}

// Faíscas de um mecanismo partido em at: riscos claros que piscam e saltam, cada um no seu tempo.
function Sparks({ at: [x, y], seed, count = 5, spread = 10 }: { at: Pt; seed: number; count?: number; spread?: number }) {
  if (STILL) return null
  return (
    <g>
      {Array.from({ length: count }, (_, k) => {
        const a = -Math.PI * (0.15 + noise(seed + k) * 0.7)
        const len = 2 + noise(seed + k + 20) * 3
        return (
          <path key={k} className="bio-zap" d={`M${num(x)} ${num(y)}l${num(Math.cos(a) * len)} ${num(Math.sin(a) * len)}`} stroke={k % 2 ? '#FFFFFF' : METAL_LIT} strokeWidth={0.7} strokeLinecap="round"
            style={vars({ '--dx': `${num(Math.cos(a) * spread)}px`, '--dy': `${num(Math.sin(a) * spread + 6)}px`, '--d': `${num(-noise(seed + k + 40) * 2.4)}s` })} />
        )
      })}
    </g>
  )
}

// Fumaça escura saindo de uma ferida em at: bolhas que sobem, crescem e somem; thick (0 a 1) é quanto fumega.
function Fume({ at: [x, y], seed, thick }: { at: Pt; seed: number; thick: number }) {
  if (STILL || thick <= 0) return null
  return (
    <g>
      {[0, 1, 2].map((k) => (
        <circle key={k} className="bio-steam" cx={x} cy={y} r={2.6 + thick * 1.6} fill={SMOKE} opacity={0.3 + thick * 0.4}
          style={vars({ '--d': `${num(-k * 0.9 - noise(seed) * 2)}s`, '--dx': `${num(6 + noise(seed + k) * 8)}px`, '--dy': `${num(-24 - thick * 20)}px` })} />
      ))}
    </g>
  )
}

/*
 * Óleo escorrendo pela bainha: o fio negro de at para baixo com o comprimento len, que engrossa embaixo, a gota na ponta
 * e o brilho prateado ao longo; curva bend px para o lado no caminho.
 */
const streak = ([x, y]: Pt, len: number, bend: number) => ({
  body: `M${num(x - 0.9)} ${num(y)}Q${num(x - 1.2 + bend)} ${num(y + len * 0.6)} ${num(x - 1.4 + bend)} ${num(y + len)}Q${num(x + bend)} ${num(y + len + 2.6)} ${num(x + 1.4 + bend)} ${num(y + len)}Q${num(x + 1.2 + bend)} ${num(y + len * 0.6)} ${num(x + 0.9)} ${num(y)}Z`,
  shine: `M${num(x - 0.3)} ${num(y + 1)}Q${num(x - 0.4 + bend)} ${num(y + len * 0.6)} ${num(x - 0.5 + bend)} ${num(y + len - 1)}`,
})
// Escorrido: o ponto de partida, o comprimento no degrau em que nasce, o desvio e o degrau (cresce 1,2 px a cada degrau).
type Run = [Pt, number, number, number]
function Runs({ list, n }: { list: Run[]; n: number }) {
  return (
    <g>
      {list.filter(([, , , from]) => from <= n).map(([p, len, bend, from], k) => {
        const s = streak(p, len + (n - from) * 1.2, bend)
        return (
          <g key={k} className={chip(from, n)}>
            <path d={s.body} fill={OIL} opacity={0.92} />
            <path d={s.shine} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.5} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Mangueira desenhada: o tubo de borracha, a sanfona, o brilho e o fluido tremeluzindo por dentro (some com a carga),
 * entre duas braçadeiras. Rompida, sobra o pedaço até cut com a boca aberta do tubo: dentro, o fluido ainda acende; da
 * borda pinga o óleo, e nos três degraus depois de romper ela ainda jorra.
 */
function Hose({ tube: { c, r, from = 0, cut = 0.5, clamps = [] }, n, far = false, seed = 0 }: { tube: Tube; n: number; far?: boolean; seed?: number }) {
  const def = useDef()
  const torn = gone(from, n)
  const h = hose(c, r, torn ? cut : 1)
  const charge = chargeOf(n)
  const { life } = fluidOf(n)
  const { p, tx, ty } = h.end
  return (
    <g className={torn ? chip(from, n) : undefined}>
      <path d={h.body} fill={def.url(far ? 'bio-hose-far' : 'bio-hose')} stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
      <path d={h.grooves} fill="none" stroke={INK} strokeWidth={Math.max(0.45, r * 0.28)} opacity={0.65} />
      <path d={h.ridges} fill="none" stroke={METAL_LIT} strokeWidth={Math.max(0.3, r * 0.12)} opacity={far ? 0.12 : 0.3} />
      <path d={h.shine} fill="none" stroke={METAL_LIT} strokeWidth={r * 0.22} strokeLinecap="round" opacity={far ? 0.12 : 0.32} />
      {charge > 0 && (
        <g opacity={charge * (far ? 0.2 : 0.35)}>
          <path className="bio-flow" d={h.core} fill="none" stroke={life} strokeWidth={r * 0.3} strokeLinecap="round" style={vars({ '--d': `${num(-noise(seed) * 2)}s` })} />
        </g>
      )}
      <path d={[h.start, ...clamps.filter((t) => !torn || t < cut).map((t) => nodeAt(c, t)), ...(torn ? [] : [h.end])].map((q) => band(q, r)).join('')} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
      {torn && (
        <g>
          {/* A boca rasgada: a borracha esfiapada em volta, o furo escuro e o fluido no fundo. */}
          <path d={blob(p, r * 0.75, r * 1.35, seed + 50, 0.7, degOf(tx, ty))} fill={UNDERSIDE} stroke={INK} strokeWidth={0.4} />
          <ellipse cx={p[0]} cy={p[1]} rx={r * 0.45} ry={r * 1.05} transform={`rotate(${num(degOf(tx, ty))} ${pt(p)})`} fill={OIL} stroke={METAL} strokeWidth={0.6} />
          {charge > 0 && <g opacity={charge}><ellipse className="bio-pulse" cx={p[0]} cy={p[1]} rx={r * 0.25} ry={r * 0.6} transform={`rotate(${num(degOf(tx, ty))} ${pt(p)})`} fill={life} /></g>}
          {n - from < 3 && n < STEPS ? <Spurt at={p} dir={[tx, ty]} force={charge} seed={seed + 60} n={n} /> : <Drip at={[p[0], p[1] + r * 0.6]} d={-noise(seed + 3) * 2} r={Math.min(1.4, r * 0.45)} />}
        </g>
      )}
    </g>
  )
}

/*
 * Vértebra no sistema dela: x ao longo da coluna (comprimento l), -y para fora do corpo. O corpo de osso em ampulheta
 * (altura h) e o processo espinhoso, uma lâmina curva que sai para fora com a altura s e deita para lean (em frações de l).
 */
const vertebra = (l: number, h: number, s: number, lean: number) => ({
  body: `M${num(-l * 0.44)} ${num(-h / 2)}Q0 ${num(-h * 0.28)} ${num(l * 0.44)} ${num(-h / 2)}L${num(l * 0.48)} ${num(h / 2)}Q0 ${num(h * 0.3)} ${num(-l * 0.48)} ${num(h / 2)}Z`,
  blade: `M${num(-l * 0.32)} ${num(-h * 0.4)}Q${num(l * (lean * 0.3 - 0.2))} ${num(-h / 2 - s * 0.7)} ${num(l * lean)} ${num(-h / 2 - s)}Q${num(l * (lean * 0.5 + 0.05))} ${num(-h / 2 - s * 0.35)} ${num(l * 0.34)} ${num(-h * 0.4)}Z`,
  lit: `M${num(-l * 0.4)} ${num(-h * 0.42)}Q0 ${num(-h * 0.24)} ${num(l * 0.4)} ${num(-h * 0.42)}`,
})
// O toco lascado de uma lâmina partida: a base da lâmina terminando em bico serrilhado.
const stubOf = (l: number, h: number) => `M${num(-l * 0.32)} ${num(-h * 0.4)}L${num(-l * 0.18)} ${num(-h / 2 - 3.2)}L${num(-l * 0.04)} ${num(-h / 2 - 1.6)}L${num(l * 0.1)} ${num(-h / 2 - 3.8)}L${num(l * 0.2)} ${num(-h / 2 - 1.2)}L${num(l * 0.34)} ${num(-h * 0.4)}Z`

/*
 * Coluna exposta: n vértebras ao longo da cúbica c (de t0 a t1), viradas para fora pelo lado out (±1, o da normal ou o
 * oposto). breaks diz o degrau em que cada lâmina se parte (0: nunca); partida, sobra o toco lascado com o miolo escuro.
 */
function Spine({ c, n, h, s, lean, out, t0 = 0, t1 = 1, breaks = [], step = 0, tone = 'bio-bone' }: { c: Pt[]; n: number; h: number; s: number; lean: number; out: number; t0?: number; t1?: number; breaks?: number[]; step?: number; tone?: string }) {
  const def = useDef()
  const l = arc(c, t0, t1) / n
  const whole = vertebra(l, h, s, lean)
  const stub = stubOf(l, h)
  return (
    <g>
      {track(c, n * 2, t0, t1).filter((_, k) => k % 2).map(({ p, tx, ty }, k) => {
        const broken = gone(breaks[k] ?? 0, step)
        return (
          <g key={k} transform={`translate(${pt(p)}) rotate(${num(degOf(tx, ty))}) scale(1 ${out})`}>
            <path className={broken ? chip(breaks[k], step) : undefined} d={broken ? stub : whole.blade} fill={def.url(tone)} stroke={INK} strokeWidth={0.5} strokeLinejoin="round" />
            {broken && <ellipse cx={0} cy={num(-h / 2 - 1.4)} rx={l * 0.12} ry={0.9} fill={UNDERSIDE} />}
            <path d={whole.body} fill={def.url(tone)} stroke={INK} strokeWidth={0.55} />
            <path d={whole.lit} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.45} />
            <ellipse rx={l * 0.12} ry={h * 0.16} fill={INK} opacity={0.7} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Rasgo na bainha: o centro, os raios, o giro e o degrau em que abre. Por dentro, a cavidade escura com os tubos da
 * máquina atravessando, acesos pelo fluido que pulsa no fundo; na borda de cima, o lábio rasgado da bainha, levantado e
 * mostrando o avesso; da borda de baixo escorre o óleo, mais comprido com o dano, e pinga. Cresce um pouco a cada
 * degrau depois de abrir, até 40% maior.
 */
type Rent = [Pt, number, number, number, number]
function Rents({ list, n, seed }: { list: Rent[]; n: number; seed: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  const { life } = fluidOf(n)
  return (
    <g>
      {list.filter(([, , , , from]) => from <= n).map(([c, rx0, ry0, rot, from], k) => {
        const s = seed + k * 17
        const grow = 1 + Math.min(0.4, (n - from) * 0.05)
        const [rx, ry] = [rx0 * grow, ry0 * grow]
        const id = def.id(`bio-rent-${seed}-${k}`)
        const rim = blob(c, rx, ry, s + 2, 0.8, rot)
        const low: Pt = [c[0] + Math.sin((rot * Math.PI) / 180) * -ry * 0.8, c[1] + ry * 0.85]
        const run = 4 + (n - from) * 1.1
        return (
          <g key={k} className={chip(from, n)}>
            <path d={blob(c, rx * 1.35, ry * 1.25, s, 0.6, rot)} fill={INK} opacity={0.45} />
            <path d={blob(c, rx * 1.15, ry * 1.1, s + 1, 0.9, rot)} fill={UNDERSIDE} />
            <clipPath id={id}><path d={rim} /></clipPath>
            <path d={rim} fill={def.url('bio-cavity')} />
            <g clipPath={`url(#${id})`}>
              {charge > 0 && <g opacity={charge}><ellipse className="bio-pulse" cx={c[0]} cy={c[1]} rx={rx * 0.9} ry={ry * 0.9} fill={def.url('bio-glow')} style={vars({ '--d': `${num(-noise(s) * 2)}s` })} /></g>}
              {[-0.5, 0, 0.5].map((j) => (
                <g key={j} transform={`rotate(${rot} ${pt(c)})`}>
                  <path d={`M${num(c[0] - rx * 1.2)} ${num(c[1] + j * ry)}Q${num(c[0])} ${num(c[1] + j * ry - ry * 0.25)} ${num(c[0] + rx * 1.2)} ${num(c[1] + j * ry)}`} fill="none" stroke={BONE_DARK} strokeWidth={ry * 0.18} />
                  <path d={`M${num(c[0] - rx * 1.2)} ${num(c[1] + j * ry - ry * 0.06)}Q${num(c[0])} ${num(c[1] + j * ry - ry * 0.31)} ${num(c[0] + rx * 1.2)} ${num(c[1] + j * ry - ry * 0.06)}`} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.4} />
                </g>
              ))}
              <path d={`M${num(c[0] - rx)} ${num(c[1] + ry * 0.2)}Q${num(c[0])} ${num(c[1] + ry * 0.7)} ${num(c[0] + rx)} ${num(c[1] - ry * 0.1)}`} transform={`rotate(${rot} ${pt(c)})`} fill="none" stroke={life} strokeWidth={0.6} opacity={charge * 0.8} />
            </g>
            <path d={rim} fill="none" stroke={INK} strokeWidth={0.9} />
            <path d={`M${num(c[0] - rx)} ${num(c[1] - ry * 0.4)}Q${num(c[0])} ${num(c[1] - ry * 1.15)} ${num(c[0] + rx)} ${num(c[1] - ry * 0.4)}`} transform={`rotate(${rot} ${pt(c)})`} fill="none" stroke={METAL_LIT} strokeWidth={0.6} opacity={0.4} />
            <path d={`M${num(low[0] - 1.1)} ${num(low[1])}Q${num(low[0] - 1.3)} ${num(low[1] + run * 0.7)} ${num(low[0])} ${num(low[1] + run)}Q${num(low[0] + 1.3)} ${num(low[1] + run * 0.7)} ${num(low[0] + 1.1)} ${num(low[1])}Z`} fill={OIL} />
            <path d={`M${num(low[0] - 0.4)} ${num(low[1] + 1)}L${num(low[0] - 0.4)} ${num(low[1] + run * 0.8)}`} stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.6} />
            {n < STEPS && <Drip at={[low[0], low[1] + run]} d={-noise(s + 5) * 2.2} />}
          </g>
        )
      })}
    </g>
  )
}

// Bainha lisa por cima das escamas, no recorte da parte: a cor da pele quase opaca e o degradê molhado de volume.
const Sheath = ({ clip, fill, form, box }: { clip: string; fill: string; form: string; box: [number, number, number, number] }) => (
  <g clipPath={`url(#${clip})`}>
    <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill={fill} opacity={0.78} />
    <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill={form} />
  </g>
)

/*
 * Aba da bainha arrancada, pendurada pela borda de cima (hinge, girada turn graus) e balançando (bio-sway): o pedaço de
 * pele w por h mostra o avesso escuro e fibroso, com a borda de fora (skin) enrolada num lado, os rasgos da ponta
 * esfiapados e o óleo pingando dela. Entra com o tranco no degrau em que cai.
 */
function Flap({ hinge, w, h, turn, skin, seed, from, n }: { hinge: Pt; w: number; h: number; turn: number; skin: string; seed: number; from: number; n: number }) {
  const def = useDef()
  const ragged = samples(6).map((u): Pt => [w * 0.42 - u * w * 0.88, h * (0.82 + noise(seed + Math.round(u * 6)) * 0.3)])
  const shape = `M${num(-w / 2)} 0L${num(w / 2)} 0Q${num(w * 0.58)} ${num(h * 0.45)} ${pt(ragged[0])}L${ragged.slice(1).map(pt).join('L')}Q${num(-w * 0.62)} ${num(h * 0.4)} ${num(-w / 2)} 0Z`
  const fibers = samples(7).slice(1, -1).map((u) => `M${num(-w / 2 + u * w)} 1.5Q${num(-w / 2 + u * w + (noise(seed + u * 9) - 0.5) * 4)} ${num(h * 0.4)} ${num(-w * 0.45 + u * w * 0.88)} ${num(h * 0.78)}`).join('')
  const curl = `M${num(-w / 2)} 0Q${num(-w * 0.62)} ${num(h * 0.4)} ${pt(ragged[ragged.length - 1])}L${num(ragged[ragged.length - 1][0] + 2.4)} ${num(ragged[ragged.length - 1][1] - 3)}Q${num(-w * 0.48)} ${num(h * 0.4)} ${num(-w / 2 + 2.6)} 0Z`
  const tip = ragged[2]
  return (
    <g className={chip(from, n)} transform={`translate(${pt(hinge)}) rotate(${turn})`}>
      <g className="bio-sway" style={vars({ '--d': `${num(-noise(seed) * 3)}s`, '--a': `${num(3 + noise(seed + 1) * 4)}deg` })}>
        <path d={shape} fill={INK} opacity={0.5} transform="translate(1.6 1.2)" />
        <path d={shape} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
        <path d={fibers} fill="none" stroke={FIBER} strokeWidth={0.7} opacity={0.8} />
        <path d={fibers} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.7} transform="translate(0.9 0.4)" />
        <path d={curl} fill={skin} stroke={INK} strokeWidth={0.4} />
        <path d={curl} fill={def.url('bio-tail')} opacity={0.8} />
        <path d={`M${num(-w / 2 + 1)} 0.6H${num(w / 2 - 1)}`} stroke={METAL_LIT} strokeWidth={0.6} opacity={0.35} />
        {n < STEPS && <Drip at={tip} d={-noise(seed + 2) * 2} fall={30} r={1.1} />}
      </g>
    </g>
  )
}

/*
 * Brecha grande: um pedaço inteiro da bainha arrancado, com a máquina à mostra. O buraco é um blob (centro c, raios,
 * giro) de borda esfiapada e levantada; dentro, o fundo escuro com o brilho do fluido e, conforme kind, um feixe de
 * cabos atravessando ('cables', um deles rompido e faiscando), a coluna de vértebras com o cordão aceso por baixo
 * ('column') ou o osso com o pistão e os cabos ('strut'). O pedaço arrancado fica pendurado (flap: a dobradiça, a
 * largura, o comprimento e o giro).
 */
type BreachKind = 'cables' | 'column' | 'strut'
type Breach = { c: Pt; rx: number; ry: number; rot: number; from: number; kind: BreachKind; flap?: [Pt, number, number, number] }

// Cabo da brecha, de a a b cedendo sag: o contorno escuro, a borracha, os anéis e o brilho.
function Cable({ a, b, sag, r, ring = true }: { a: Pt; b: Pt; sag: number; r: number; ring?: boolean }) {
  const c: Pt[] = [a, add(mid(a, b, 0.33), [0, sag]), add(mid(a, b, 0.66), [0, sag]), b]
  const d = `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={INK} strokeWidth={r * 2 + 1} />
      <path d={d} stroke="#3E4645" strokeWidth={r * 2} />
      {ring && <path d={d} stroke={INK} strokeWidth={r * 2} strokeDasharray="0.6 1.6" opacity={0.6} />}
      <path d={lineAlong(c, -r * 0.45)} stroke={METAL_LIT} strokeWidth={0.4} opacity={0.4} />
    </g>
  )
}

function BreachArt({ b, n, seed }: { b: Breach; n: number; seed: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  const { life } = fluidOf(n)
  const { c, rx, ry, rot, from, kind } = b
  const id = def.id(`bio-breach-${seed}`)
  const hole = blob(c, rx, ry, seed + 3, 0.55, rot)
  const [x, y] = c
  const cut = from + 5 <= n
  return (
    <g className={chip(from, n)}>
      <path d={blob(c, rx * 1.18, ry * 1.14, seed + 1, 0.7, rot)} fill={INK} opacity={0.55} />
      <path d={blob(c, rx * 1.08, ry * 1.06, seed + 2, 0.8, rot)} fill={UNDERSIDE} />
      <clipPath id={id}><path d={hole} /></clipPath>
      <path d={hole} fill={def.url('bio-cavity')} />
      <g clipPath={`url(#${id})`}>
        {charge > 0 && <g opacity={charge}><ellipse className="bio-pulse" cx={x} cy={y + ry * 0.3} rx={rx * 0.8} ry={ry * 0.7} fill={def.url('bio-glow')} style={vars({ '--d': `${num(-noise(seed) * 2)}s` })} /></g>}
        <g transform={`rotate(${rot} ${pt(c)})`}>
          {kind === 'cables' && (
            <g>
              {[-0.55, -0.2, 0.15, 0.5].map((j, k) => (
                <Cable key={k} a={[x - rx * 1.3, y + j * ry]} b={k === 1 && cut ? [x + rx * 0.1, y + j * ry + ry * 0.5] : [x + rx * 1.3, y + j * ry + (k % 2 ? 2 : -2)]} sag={ry * (0.15 + k * 0.06)} r={Math.max(1, ry * 0.1)} />
              ))}
              <path d={`M${num(x - rx * 1.2)} ${num(y + ry * 0.75)}Q${num(x)} ${num(y + ry * 0.9)} ${num(x + rx * 1.2)} ${num(y + ry * 0.7)}`} fill="none" stroke={life} strokeWidth={1.2} opacity={charge * 0.8} className="bio-flow" />
              {cut && <Sparks at={[x + rx * 0.1, y - 0.2 * ry + ry * 0.5]} seed={seed + 30} count={4} spread={8} />}
            </g>
          )}
          {kind === 'column' && (
            <g>
              <path d={`M${num(x - rx * 1.3)} ${num(y + ry * 0.35)}H${num(x + rx * 1.3)}`} stroke={life} strokeWidth={ry * 0.16} opacity={charge * 0.9} className="bio-flow" />
              {samples(6).map((u, k) => {
                const v = vertebra(rx * 0.36, ry * 0.5, ry * 0.4, 0.5)
                return (
                  <g key={k} transform={`translate(${num(x - rx * 1.1 + u * rx * 2.2)} ${num(y - ry * 0.05)})`}>
                    <path d={v.blade} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.4} />
                    <path d={v.body} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                    <path d={v.lit} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.5} />
                  </g>
                )
              })}
              <Cable a={[x - rx * 1.3, y + ry * 0.62]} b={[x + rx * 1.3, y + ry * 0.55]} sag={ry * 0.2} r={Math.max(1, ry * 0.09)} />
              <Cable a={[x - rx * 1.3, y - ry * 0.6]} b={[x + rx * 1.3, y - ry * 0.7]} sag={ry * 0.15} r={Math.max(0.8, ry * 0.07)} />
            </g>
          )}
          {kind === 'strut' && (
            <g>
              <path d={bar([x - rx * 0.9, y - ry * 0.8], [x + rx * 0.8, y + ry * 0.9], Math.max(2, rx * 0.16))} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
              <path d={bar([x - rx * 0.9, y + ry * 0.2], [x + rx * 0.1, y - ry * 0.4], Math.max(1.8, rx * 0.13))} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
              <path d={bar([x + rx * 0.1, y - ry * 0.4], [x + rx * 0.9, y - ry * 0.9], Math.max(0.8, rx * 0.06))} fill={def.url('bio-rod')} stroke={INK} strokeWidth={0.4} />
              <Cable a={[x - rx * 1.3, y + ry * 0.55]} b={[x + rx * 1.3, y + ry * 0.4]} sag={ry * 0.3} r={Math.max(1, ry * 0.08)} />
              <Cable a={[x - rx * 1.2, y - ry * 0.2]} b={[x + rx * 1.3, y + ry * 0.05]} sag={-ry * 0.2} r={Math.max(0.8, ry * 0.06)} ring={false} />
              {[-0.8, 0.8].map((j) => <circle key={j} cx={num(x + rx * j * 0.98 - (j < 0 ? 0 : rx * 0.1))} cy={num(y + ry * j)} r={Math.max(1.6, rx * 0.12)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />)}
            </g>
          )}
        </g>
      </g>
      <path d={hole} fill="none" stroke={INK} strokeWidth={1} />
      <path d={blob(c, rx * 1.02, ry * 1.02, seed + 3, 0.55, rot)} fill="none" stroke={FIBER} strokeWidth={0.8} strokeDasharray="1.4 1.2" opacity={0.7} />
      <path d={`M${num(x - rx)} ${num(y - ry * 0.5)}Q${num(x)} ${num(y - ry * 1.2)} ${num(x + rx)} ${num(y - ry * 0.5)}`} transform={`rotate(${rot} ${pt(c)})`} fill="none" stroke={METAL_LIT} strokeWidth={0.6} opacity={0.35} />
    </g>
  )
}

function Breaches({ list, n, s, seed }: { list: Breach[]; n: number; s: number; seed: number }) {
  return (
    <g>
      {list.filter(({ from }) => from <= n).map((b, k) => (
        <g key={k}>
          <BreachArt b={b} n={n} seed={seed + k * 31} />
          {b.flap && <Flap hinge={b.flap[0]} w={b.flap[1]} h={b.flap[2]} turn={b.flap[3]} skin={SKIN[s]} seed={seed + k * 31 + 9} from={b.from} n={n} />}
        </g>
      ))}
    </g>
  )
}

/*
 * Corte de lâmina (Gashes): três talhos paralelos atravessando a bainha, o do meio mais comprido, de centro c, no ângulo
 * deg e do comprimento len, a partir do degrau from. Cada talho é a fenda em lente, com a borda de cima levantada e
 * brilhando, o avesso de carne e, no fundo, o fio do fluido correndo; da ponta mais baixa do talho do meio pinga o óleo,
 * e nos dois degraus depois de abrir ele jorra.
 */
type Gash = { c: Pt; deg: number; len: number; from: number }
type Cut = Gash & { lines: [Pt, Pt][]; v: Pt; low: Pt; u: Pt }
const gash = (g: Gash): Cut => {
  const r = (g.deg * Math.PI) / 180
  const u: Pt = [Math.cos(r), Math.sin(r)]
  const v: Pt = [-u[1], u[0]]
  const lines = [-1, 0, 1].map((k): [Pt, Pt] => {
    const o = add(g.c, [v[0] * k * 6.8 + u[0] * k * 2.4, v[1] * k * 6.8 + u[1] * k * 2.4])
    const l = (g.len * (k ? 0.78 : 1)) / 2
    return [add(o, [-u[0] * l, -u[1] * l]), add(o, [u[0] * l, u[1] * l])]
  })
  const [a, b] = lines[1]
  return { ...g, lines, u, v, low: a[1] > b[1] ? a : b }
}
const cuts = (list: Gash[]) => list.map(gash)
const lens = (a: Pt, b: Pt, [vx, vy]: Pt, w: number) => {
  const m = mid(a, b)
  return `M${pt(a)}Q${pt(add(m, [vx * w, vy * w]))} ${pt(b)}Q${pt(add(m, [-vx * w, -vy * w]))} ${pt(a)}Z`
}

function Gashes({ list, n, seed }: { list: Cut[]; n: number; seed: number }) {
  const def = useDef()
  const { life } = fluidOf(n)
  const charge = chargeOf(n)
  return (
    <g>
      {list.filter(({ from }) => gone(from, n)).map(({ lines, v, u, low, c, from }, k) => (
        <g key={k} className={chip(from, n)}>
          {lines.map(([a, b], j) => (
            <g key={j}>
              <path d={lens(a, b, v, 6)} fill={INK} opacity={0.45} transform="translate(0.8 1.4)" />
              <path d={lens(a, b, v, 4.8)} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} />
              <path d={lens(mid(a, b, 0.08), mid(a, b, 0.92), v, 2.8)} fill={def.url('bio-cavity')} />
              <path className="bio-flow" d={`M${pt(mid(a, b, 0.18))}L${pt(mid(a, b, 0.82))}`} stroke={life} strokeWidth={1} strokeLinecap="round" opacity={charge} style={vars({ '--d': `${num(-j * 0.7 - k)}s` })} />
              <path d={`M${pt(a)}Q${pt(add(mid(a, b), [-v[0] * 4.6, -v[1] * 4.6]))} ${pt(b)}`} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.55} />
              <path d={`M${pt(mid(a, b, 0.3))}l${num(v[0] * 2.2 + u[0])} ${num(v[1] * 2.2 + u[1])}M${pt(mid(a, b, 0.62))}l${num(v[0] * 2 - u[0])} ${num(v[1] * 2 - u[1])}`} stroke={FIBER} strokeWidth={0.6} strokeLinecap="round" />
            </g>
          ))}
          {n < STEPS && <Drip at={low} d={-k * 0.7 - noise(seed + k)} fall={44} />}
          {n - from < 2 && n < STEPS && <Spurt at={c} dir={[v[0] < 0 ? v[0] : -v[0], -Math.abs(v[1]) - 0.3]} force={chargeOf(n)} seed={seed + k * 7} n={n} />}
        </g>
      ))}
    </g>
  )
}

/*
 * Estilhaço cravado (Shards): os cacos da nave que caem durante a luta se enterram nele. Cada um é uma lasca de osso
 * comprida e torta, enfiada em c e saindo na direção deg, com a ferida escura em volta da base, o anel do fluido aceso
 * nela e o óleo escorrendo para baixo.
 */
type Shard = { c: Pt; deg: number; len: number; from: number }
const shardPath = ({ c, deg, len }: Shard) => {
  const r = (deg * Math.PI) / 180
  const [ux, uy] = [Math.cos(r), Math.sin(r)]
  const [vx, vy] = [-uy, ux]
  const p = (along: number, side: number) => pt(add(c, [ux * along + vx * side, uy * along + vy * side]))
  return {
    body: `M${p(0, -2.8)}L${p(len * 0.45, -2.2)}L${p(len * 0.55, -2.8)}L${p(len, 0.4)}L${p(len * 0.6, 1.6)}L${p(len * 0.3, 2.6)}L${p(0, 3)}Z`,
    edge: `M${p(len * 0.05, -2.2)}L${p(len * 0.45, -1.6)}L${p(len * 0.55, -2.2)}L${p(len * 0.92, 0.2)}`,
    grain: `M${p(len * 0.15, 0.6)}L${p(len * 0.5, 0.2)}M${p(len * 0.2, 1.8)}L${p(len * 0.38, 1.4)}`,
  }
}

function Shards({ list, n, seed }: { list: Shard[]; n: number; seed: number }) {
  const def = useDef()
  const { life } = fluidOf(n)
  const charge = chargeOf(n)
  return (
    <g>
      {list.filter(({ from }) => gone(from, n)).map((shard, k) => {
        const { body, edge, grain } = shardPath(shard)
        const { c } = shard
        return (
          <g key={k} className={chip(shard.from, n)}>
            <path d={blob(c, 6, 4.4, seed + k, 0.6, shard.deg)} fill={INK} />
            <path d={blob(c, 4.6, 3.2, seed + k + 1, 0.5, shard.deg)} fill="#3A2624" />
            <ellipse className="bio-pulse" cx={c[0]} cy={c[1]} rx={3.6} ry={2.4} transform={`rotate(${shard.deg} ${pt(c)})`} fill="none" stroke={life} strokeWidth={0.6} opacity={charge} />
            <path d={body} fill={INK} opacity={0.4} transform="translate(1 1.4)" />
            <path d={body} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
            <path d={edge} fill="none" stroke="#E2DED0" strokeWidth={0.5} opacity={0.6} />
            <path d={grain} fill="none" stroke={BONE_DARK} strokeWidth={0.5} opacity={0.7} />
            <path d={streak(add(c, [0, 2]), 6 + (n - shard.from) * 1.4, 0.6).body} fill={OIL} opacity={0.9} />
            {n < STEPS && <Drip at={add(c, [0, 8 + (n - shard.from) * 1.4])} d={-k * 0.9} fall={40} r={1.1} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Corrosão (Rust), quando o fluido azeda (SOUR_FROM): manchas âmbar-ferrugem comendo a bainha, uma a mais por degrau, na
 * ordem da lista, cada uma com o halo mais claro, a crosta escura e os furinhos da bainha roída. Vai dentro do recorte
 * da parte; fora dele, de uma mancha em cada três, as lascas da crosta se soltam e caem (Flakes).
 */
function Rust({ list, n, seed }: { list: [Pt, number][]; n: number; seed: number }) {
  const { life } = fluidOf(n)
  return (
    <g>
      {list.slice(0, Math.max(0, n - SOUR_FROM + 1)).map(([c, r], k) => (
        <g key={k} className={chip(SOUR_FROM + k, n)}>
          <path d={blob(c, r * 1.25, r * 0.85, seed + k * 3, 0.7)} fill={life} opacity={0.12} />
          <path d={blob(c, r, r * 0.7, seed + k * 3 + 1, 0.8)} fill="#4A3A24" opacity={0.6} />
          <path d={blob(add(c, [r * 0.1, r * 0.05]), r * 0.6, r * 0.42, seed + k * 3 + 2, 0.9)} fill="#2A1E12" opacity={0.7} />
          {[0, 1, 2, 3].map((j) => <circle key={j} cx={c[0] + (noise(seed + k * 7 + j) - 0.5) * r * 1.3} cy={c[1] + (noise(seed + k * 7 + j + 4) - 0.5) * r * 0.9} r={0.5 + noise(seed + k * 7 + j + 8) * 0.8} fill={INK} />)}
        </g>
      ))}
    </g>
  )
}

function Flakes({ list, n, seed }: { list: [Pt, number][]; n: number; seed: number }) {
  if (STILL || n >= STEPS) return null
  return (
    <g>
      {list.slice(0, Math.max(0, n - SOUR_FROM + 1)).filter((_, k) => k % 3 === 0).map(([[x, y], r], k) => (
        <path key={k} className="bio-drip" d={`M${num(x)} ${num(y + r * 0.4)}l1.8 -0.8l0.8 1.4l-2 1Z`} fill="#5A4428"
          style={vars({ '--d': `${num(-noise(seed + k) * 3)}s`, '--fall': `${num(300 - y)}px` })} />
      ))}
    </g>
  )
}

// --- Cabeça (nas coordenadas dela, antes de encolher; ver HEAD_FIT) ---

/*
 * Mangueiras da nuca: saem da base do crânio, arqueiam para trás e mergulham no pescoço (nas coordenadas da cabeça, ele
 * fica embaixo e à direita da nuca), onde entram num colar.
 */
const SKULL_HOSES: Tube[] = [
  { c: [[264, 74], [300, 46], [356, 84], [344, 150]], r: 3.4, from: 11, cut: 0.42 },
  { c: [[278, 84], [312, 70], [342, 106], [330, 152]], r: 3, from: 19, cut: 0.55 },
  { c: [[288, 100], [306, 102], [320, 124], [314, 154]], r: 2.5, from: 23, cut: 0.6 },
]
// Crista de vértebras do alto do crânio, da testa à nuca, com as lâminas deitando para trás; cinco delas partem.
const CREST: Pt[] = [[210, 82], [232, 64], [270, 64], [296, 88]]
const CREST_BREAK = [0, 20, 15, 22, 13, 0, 17]
// Linha do alto do focinho, onde nascem os sulcos.
const topAt = (x: number) => (x < 188 ? 90 - (x - 150) * 0.16 : 84 - (x - 188) * 0.29)
// O focinho em lâminas: sulcos atravessando o dorso do nariz, cada um com o fio claro atrás.
const SNOUT_GROOVES = samples(9).map((u) => 156 + u * 52).map((x) => `M${num(x)} ${num(topAt(x) + 0.6)}Q${num(x + 2.6)} ${num(topAt(x) + 6)} ${num(x + 0.8)} ${num(topAt(x) + 11.5)}`).join('')
const SNOUT_RIDGES = samples(9).map((u) => 154.6 + u * 52).map((x) => `M${num(x)} ${num(topAt(x) + 0.8)}Q${num(x + 2.6)} ${num(topAt(x) + 6)} ${num(x + 0.8)} ${num(topAt(x) + 11)}`).join('')
// A bochecha corrugada, atrás da órbita até a quina, e o osso da maçã por cima.
const CHEEK_GROOVES = samples(9).map((u) => 240 + u * 44).map((x) => `M${num(x)} ${num(99 + (x - 240) * 0.05)}Q${num(x - 2.8)} 106.5 ${num(x)} 114`).join('')
const CHEEK_RIDGES = samples(9).map((u) => 238.6 + u * 44).map((x) => `M${num(x)} ${num(99.4 + (x - 240) * 0.05)}Q${num(x - 2.8)} 106.5 ${num(x)} 113.6`).join('')
// Órbita funda e alongada, inclinada para a nuca, e a borda de osso por baixo dela.
const SOCKET = 'M214 90.5Q224 77.5 248 79Q254 85 245 92.5Q230 97 214 90.5Z'
const SOCKET_RIM = 'M215 92Q231 99 247 92.6'
const EYE: Pt = [236, 86.5]
/*
 * Dentes de agulha na gengiva exposta, do focinho à quina: compridos na frente, curtos atrás. No degrau TEETH_FROM um
 * em cada dois quebra rente, e sobra o toco de ponta serrilhada.
 */
const TEETH_FROM = 20
const TEETH = samples(18).slice(1, -1).map((u): [number, number, number] => {
  const x = 154 + u * 104
  return [x, 112.6 + u * 3.2, 6.2 - u * 3.4 + noise(9400 + Math.round(x)) * 1.6]
})
const needle = ([x, y, len]: [number, number, number]) => `M${num(x - 0.9)} ${num(y)}L${num(x + 0.4)} ${num(y + len)}L${num(x + 0.9)} ${num(y)}Z`
const snapped = ([x, y, len]: [number, number, number]) => `M${num(x - 0.9)} ${num(y)}L${num(x - 0.5)} ${num(y + len * 0.3)}L${num(x)} ${num(y + len * 0.22)}L${num(x + 0.5)} ${num(y + len * 0.34)}L${num(x + 0.9)} ${num(y)}Z`
const NEEDLES = TEETH.map(needle).join('')
const BROKEN_TEETH = TEETH.map((t, k) => (k % 2 ? snapped(t) : needle(t))).join('')
// A gengiva sem lábio, de onde os dentes saem, com as pregas de carne repuxada.
const GUM = 'M150 110.8Q200 114 258 114.8L258 117.6Q200 117.4 150 113.6Z'
const GUM_FOLDS = samples(12).slice(1, -1).map((u) => `M${num(150 + u * 108)} ${num(111.4 + u * 3.6)}l0.8 2`).join('')
// O respiro do focinho: a narina num colar de metal e as fendas da grelha atrás dela.
const VENTS = [0, 1, 2].map((k) => `M${160 + k * 4.5} ${93.6 - k * 0.6}q1.2 2 0 4`).join('')
/*
 * O crânio racha no degrau SKULL_CRACK (da crista à maçã, atrás da órbita, com o fluido brilhando pela fenda) e se abre
 * no SKULL_OPEN: a placa de cima levanta, torta, e no buraco aparecem os gânglios, nódulos de carne acesos ligados por
 * fios, latejando.
 */
const SKULL_CRACK = 11
const SKULL_OPEN = RED_FROM
const CRACK_PATH = crack([258, 64], [272, 102], 7, 4, 9450)
const CRACK_SIDE = crack([262, 80], [290, 90], 4, 3, 9470)
const SKULL_HOLE: Pt = [262, 76]
const GANGLIA = Array.from({ length: 9 }, (_, k): [Pt, number] => [add(SKULL_HOLE, [(noise(9480 + k) - 0.5) * 16, (noise(9490 + k) - 0.5) * 8]), 1.6 + noise(9500 + k) * 2])
const PLATE = 'M250 70Q262 60 276 66L280 74Q266 70 252 78Z'
// A lente da órbita trinca no primeiro golpe depois de acordar (EYE_CRACK): a estrela de fendas sobre o vidro escuro.
const EYE_CRACK = 3
const EYE_CRACKS = [[224, 81], [247, 80.5], [243, 92.5], [219, 90], [233, 79.5]].map((p, k) => crack(EYE, p as Pt, 3, 1.2, 9600 + k * 5)).join('')

function Head({ n, s, jaw, lit = true }: { n: number; s: number; jaw: JawMotion; lit?: boolean }) {
  const def = useDef()
  const charge = chargeOf(n)
  const fluid = fluidOf(n)
  const opened = n >= SKULL_OPEN && n < STEPS
  return (
    <g>
      {/* Modelado do crânio: a bainha, o alto aceso, as cavidades da têmpora e da face, a maçã e o focinho em lâminas. */}
      <Sheath clip="dragon-head-clip" fill={SKIN[s]} form={def.url('bio-skull')} box={[130, 60, 170, 60]} />
      <g clipPath="url(#dragon-head-clip)">
        <ellipse cx={262} cy={90} rx={16} ry={9} fill={def.url('bio-hollow')} />
        <ellipse cx={236} cy={106} rx={28} ry={7} fill={def.url('bio-hollow')} opacity={0.7} />
        <path d={SNOUT_GROOVES} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.55} />
        <path d={SNOUT_RIDGES} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.4} />
        <path d={CHEEK_GROOVES} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.6} />
        <path d={CHEEK_RIDGES} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
        <path d="M206 100.6Q236 99.6 284 102.6" fill="none" stroke={INK} strokeWidth={2.2} opacity={0.45} />
        <path d="M206 98.6Q236 96.6 284 99.6" fill="none" stroke={METAL_LIT} strokeWidth={0.8} opacity={0.5} />
        <ellipse cx={186} cy={86} rx={30} ry={3} fill={def.url('bio-sheen')} />
        <ellipse cx={246} cy={73} rx={18} ry={3.5} fill={def.url('bio-sheen')} />
        {/* A rachadura do crânio: a fenda escura e, por dentro, o fio do fluido. */}
        {gone(SKULL_CRACK, n) && (
          <g className={chip(SKULL_CRACK, n)}>
            <path d={`${CRACK_PATH}${CRACK_SIDE}`} fill="none" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
            <path d={`${CRACK_PATH}${CRACK_SIDE}`} fill="none" stroke={fluid.life} strokeWidth={0.7} opacity={charge} className="bio-flow" />
            <path d={CRACK_PATH} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.4} transform="translate(-1.2 -0.4)" />
          </g>
        )}
      </g>
      {opened && (
        <g className={chip(SKULL_OPEN, n)}>
          <path d={blob(SKULL_HOLE, 11, 7, 9510, 0.6, 18)} fill={INK} />
          <path d={blob(SKULL_HOLE, 9.6, 6, 9512, 0.6, 18)} fill={def.url('bio-cavity')} />
          <ellipse className="bio-pulse" cx={SKULL_HOLE[0]} cy={SKULL_HOLE[1] + 1} rx={9} ry={5} fill={def.url('bio-glow')} opacity={charge} />
          {GANGLIA.map(([[x, y], r], k) => (
            <g key={k} className="bio-beat" style={vars({ '--d': `${num(-noise(9520 + k) * 1.4)}s` })}>
              <circle cx={x} cy={y} r={r} fill="#5A3A38" stroke={INK} strokeWidth={0.4} />
              <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.4} fill={fluid.core} opacity={0.6 * charge} />
            </g>
          ))}
          <path d={GANGLIA.slice(1).map(([p], k) => `M${pt(GANGLIA[k][0])}Q${pt(add(mid(GANGLIA[k][0], p), [0, 2]))} ${pt(p)}`).join('')} fill="none" stroke={fluid.life} strokeWidth={0.4} opacity={0.7 * charge} />
          {/* A placa de cima, levantada e torta, ainda presa por um lado. */}
          <g transform="rotate(-24 252 78)">
            <path d={PLATE} fill={SKIN[s]} stroke={INK} strokeWidth={0.6} />
            <path d={PLATE} fill={def.url('bio-skull')} />
            <path d="M252 77.4Q266 69.4 279.4 73.4" fill="none" stroke={UNDERSIDE} strokeWidth={1.6} />
          </g>
          <Fume at={add(SKULL_HOLE, [4, -4])} seed={9530} thick={0.4 + (n - SKULL_OPEN) * 0.15} />
        </g>
      )}
      {SKULL_HOSES.map((tube, k) => <Hose key={k} tube={tube} n={n} seed={9300 + k} />)}
      <Spine c={CREST} n={7} h={4.6} s={8} lean={0.7} out={1} breaks={CREST_BREAK} step={n} />
      {/* A órbita: o fundo negro, a borda de osso e, aceso, o ponto de fluido lá no fundo, que pisca quando o crânio se abre. */}
      <path d={SOCKET} fill={def.url('bio-socket')} stroke={INK} strokeWidth={0.6} />
      <path d={SOCKET_RIM} fill="none" stroke={BONE} strokeWidth={0.9} opacity={0.55} />
      {lit && charge > 0 && (
        <g opacity={charge}>
          <g className={opened ? 'bio-flicker' : undefined}>
            <circle className="bio-pulse" cx={EYE[0]} cy={EYE[1]} r={7} fill={def.url('bio-eyeglow')} />
            <ellipse cx={EYE[0]} cy={EYE[1]} rx={1.6} ry={1.1} fill={fluid.core} />
          </g>
        </g>
      )}
      {/* Do crânio rachado em diante, a órbita chora o fluido pela face. */}
      {gone(SKULL_CRACK, n) && (
        <g className={chip(SKULL_CRACK, n)}>
          <path d={streak([226, 91], 5 + (n - SKULL_CRACK) * 0.9, -1.6).body} fill={OIL} opacity={0.9} />
          <path d={streak([226, 91], 5 + (n - SKULL_CRACK) * 0.9, -1.6).shine} fill="none" stroke={fluid.life} strokeWidth={0.5} opacity={0.7 * charge} />
        </g>
      )}
      {gone(EYE_CRACK, n) && (
        <g className={chip(EYE_CRACK, n)}>
          <path d={EYE_CRACKS} fill="none" stroke={INK} strokeWidth={0.9} strokeLinejoin="round" />
          <path d={EYE_CRACKS} fill="none" stroke={METAL_LIT} strokeWidth={0.35} opacity={0.75} transform="translate(-0.3 -0.3)" />
          <circle cx={EYE[0]} cy={EYE[1]} r={2.4} fill="none" stroke={METAL_LIT} strokeWidth={0.3} opacity={0.5} />
          {/* O caco que saltou da lente, deixando o furo, e o brilho torto do vidro partido. */}
          <path d="M240.4 82.2l2.8 -0.6l0.4 2.2l-2.2 0.6Z" fill={INK} stroke={METAL_LIT} strokeWidth={0.25} />
          <path d="M228 84.4l3 -1.6" stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" opacity={0.45} />
        </g>
      )}
      {/* A fresta da boca fechada fica no escuro (sem a brasa do fundo); some quando a mandíbula abre. */}
      <path d="M152 113.5Q220 117.5 288 112L290 121Q220 123 154 118.5Z" fill={INK} opacity={0.9}>{jaw.sync('opacity', '0.9', '0')}</path>
      <path d={GUM} fill="#2A1E1E" stroke={INK} strokeWidth={0.5} />
      <path d={GUM_FOLDS} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
      <path className={chip(TEETH_FROM, n)} d={n >= TEETH_FROM ? BROKEN_TEETH : NEEDLES} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.35} />
      <ellipse cx={150.3} cy={97.4} rx={5.2} ry={2.7} transform="rotate(-10 150.3 97.4)" fill="none" stroke={METAL} strokeWidth={1.1} />
      <path d={VENTS} fill="none" stroke={INK} strokeWidth={1} strokeLinecap="round" />
      {/* No sopro, o fundo da boca acende com o fluido. */}
      {charge > 0 && (
        <g opacity={0}>
          {jaw.sync('opacity', '0', String(charge))}
          <ellipse cx={248} cy={118} rx={30} ry={4} fill={def.url('bio-eyeglow')} />
        </g>
      )}
    </g>
  )
}

/*
 * Mangueiras de respiro sob a mandíbula: saem do queixo, descem em alça e voltam para entrar na garganta; com a boca
 * aberta, esticam junto. A mandíbula tem os sulcos da sanfona nos lados; racha no JAW_CRACK, e no JAW_STRIP a bainha
 * do lado cai, mostrando os tendões esticados até a quina e as raízes dos dentes. Do DROOL_FROM em diante, baba.
 */
const JAW_HOSES: Tube[] = [
  { c: [[180, 130], [172, 164], [232, 176], [268, 152]], r: 2.6, from: 7, cut: 0.38 },
  { c: [[204, 133], [202, 160], [248, 164], [276, 145]], r: 2.2, from: 21, cut: 0.45 },
  { c: [[228, 136], [230, 152], [258, 156], [283, 138]], r: 1.8 },
]
const JAW_GROOVES = samples(14).map((u) => 168 + u * 104).map((x) => `M${num(x)} ${num(123 + (x - 168) * 0.02)}Q${num(x + 2)} 129 ${num(x - 0.5)} ${num(135 - Math.abs(x - 222) * 0.06)}`).join('')
const JAW_CRACK = 7
const JAW_STRIP = 21
const JAW_CRACK_PATH = crack([192, 122], [236, 140], 6, 3, 9540)
const JAW_HOLE = 'M190 124Q226 121 268 126L266 134Q226 138 194 133Z'
const TENDONS = [0, 1, 2, 3].map((k) => `M190 ${num(125.5 + k * 2.2)}Q228 ${num(123.5 + k * 2.6)} 268 ${num(127 + k * 1.8)}`).join('')
const ROOTS = TEETH.filter(([x]) => x > 192 && x < 262).map(([x]) => `M${num(x)} 124.4l0.6 3`).join('')
/*
 * Baba do degrau 8 em diante: fios de óleo misturado com o fluido pendendo do lábio de baixo, um a mais a cada quatro
 * degraus e mais compridos com o dano, balançando, com a gota acesa na ponta.
 */
const DROOL_FROM = 8
const DROOL: Pt[] = [[168, 126], [206, 133], [186, 130], [232, 136], [158, 123]]
const drool = ([x, y]: Pt, len: number) => `M${num(x - 0.9)} ${y}Q${num(x - 0.5)} ${num(y + len * 0.6)} ${num(x - 0.2)} ${num(y + len)}L${num(x + 0.2)} ${num(y + len)}Q${num(x + 0.5)} ${num(y + len * 0.6)} ${num(x + 0.9)} ${y}Z`

function Jaw({ n, s }: { n: number; s: number }) {
  const def = useDef()
  const { life } = fluidOf(n)
  const charge = chargeOf(n)
  return (
    <g>
      <Sheath clip="dragon-jaw-clip" fill={SKIN[s]} form={def.url('bio-skull')} box={[140, 110, 160, 34]} />
      <g clipPath="url(#dragon-jaw-clip)">
        <path d={JAW_GROOVES} fill="none" stroke={INK} strokeWidth={1} opacity={0.55} />
        {gone(JAW_CRACK, n) && (
          <g className={chip(JAW_CRACK, n)}>
            <path d={JAW_CRACK_PATH} fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
            <path d={JAW_CRACK_PATH} fill="none" stroke={life} strokeWidth={0.5} opacity={charge} />
          </g>
        )}
        {gone(JAW_STRIP, n) && (
          <g className={chip(JAW_STRIP, n)}>
            <path d={JAW_HOLE} fill={INK} transform="translate(0 0.8)" />
            <path d={JAW_HOLE} fill="#3A2624" stroke={INK} strokeWidth={0.6} />
            <path d={TENDONS} fill="none" stroke="#8A6E66" strokeWidth={1.1} />
            <path d={TENDONS} fill="none" stroke="#D8C2B8" strokeWidth={0.35} opacity={0.6} transform="translate(0 -0.4)" />
            <path d={ROOTS} fill="none" stroke="#E8E2D2" strokeWidth={0.9} strokeLinecap="round" />
            <path d={JAW_HOLE} fill="none" stroke={FIBER} strokeWidth={0.8} strokeDasharray="1.4 1" />
          </g>
        )}
      </g>
      {JAW_HOSES.map((tube, k) => <Hose key={k} tube={tube} n={n} seed={9320 + k} />)}
      {n >= DROOL_FROM && n < STEPS && DROOL.slice(0, 1 + Math.floor((n - DROOL_FROM) / 4)).map((p, k) => {
        const len = 6 + (n - DROOL_FROM) * 1.4 - k * 2
        return (
          <g key={k} className="bio-sway" style={{ ...vars({ '--d': `${-k * 0.9}s`, '--a': '6deg' }), transformOrigin: origin(p) }}>
            <path d={drool(p, len)} fill={OIL} opacity={0.85} />
            <circle cx={p[0]} cy={p[1] + len + 0.6} r={1.2} fill={OIL} />
            <circle cx={p[0] - 0.3} cy={p[1] + len + 0.3} r={0.6} fill={life} opacity={0.7 * charge} />
          </g>
        )
      })}
    </g>
  )
}

// --- Pescoço (nas coordenadas do pescoço do Dragon) ---

/*
 * Pescoço sanfonado: anéis atravessando do dorso (NECK_TOP) à garganta (NECK_BELLY), abaulados para a cabeça; por cima,
 * a coluna exposta, e pelos lados duas mangueiras presas por braçadeiras. No degrau 9 a bainha do meio é arrancada
 * (NECK_BREACH) e fica pendurada, mostrando a coluna de dentro e os cabos; no 17 a ferida fumega. Leva ainda os cortes
 * de lâmina do 3 e do 13, o estilhaço do 16 e, com o fluido azedo, a corrosão.
 */
const NECK_TOP = curveOf(NECK, 0)
const NECK_BELLY = curveOf(NECK, 3)
const NECK_RINGS = samples(18).slice(1, -1).map((t) => {
  const [a, b] = [at(NECK_TOP, t), at(NECK_BELLY, 1 - t)]
  const { tx, ty } = frame(NECK_TOP, t)
  const ring = (d: number) => `M${pt(add(a, [tx * d, ty * d]))}Q${pt(add(mid(a, b), [tx * (8 + d), ty * (8 + d)]))} ${pt(add(b, [tx * d, ty * d]))}`
  return [ring(0), ring(-2.2)]
})
const NECK_HOSES: Tube[] = [
  { c: [[374, 196], [346, 172], [316, 146], [288, 120]], r: 3.2, from: 9, cut: 0.5, clamps: [0.35, 0.7] },
  { c: [[362, 214], [334, 196], [300, 166], [272, 128]], r: 2.6, from: 17, cut: 0.62, clamps: [0.45] },
]
const NECK_BREAKS = [0, 0, 13, 0, 20, 0, 22, 0, 0]
const NECK_RENTS: Rent[] = [[[340, 176], 9, 6.5, -40, 6], [[296, 132], 8, 6, -45, 14], [[352, 210], 9, 6.5, -38, 22], [[282, 108], 6, 5, -50, 20]]
const NECK_BREACH: Breach[] = [{ c: [318, 164], rx: 22, ry: 13, rot: -42, from: 9, kind: 'column', flap: [[334, 182], 20, 26, -14] }]
const NECK_RUNS: Run[] = [[[338, 184], 10, -1, 6], [[318, 180], 14, 1, 9], [[300, 142], 8, -1, 14], [[352, 218], 9, 0, 22]]
// O primeiro golpe depois de acordar já corta o pescoço (3), e outro corte no 13; o estilhaço crava no 16.
const NECK_GASHES = cuts([{ c: [350, 194], deg: -62, len: 28, from: 3 }, { c: [300, 140], deg: -30, len: 16, from: 13 }])
const NECK_SHARDS: Shard[] = [{ c: [306, 128], deg: -140, len: 16, from: 16 }]
const NECK_RUST: [Pt, number][] = [[[330, 170], 7], [[290, 118], 5], [[358, 206], 6], [[312, 152], 5], [[276, 102], 4], [[344, 190], 5]]

function Neck({ n, s }: { n: number; s: number }) {
  const def = useDef()
  return (
    <g>
      <Sheath clip="dragon-neck-clip" fill={SKIN[s]} form={def.url('bio-neck')} box={[240, 70, 150, 180]} />
      <g clipPath="url(#dragon-neck-clip)">
        <path d={NECK_RINGS.map(([groove]) => groove).join('')} fill="none" stroke={INK} strokeWidth={1.8} opacity={0.55} />
        <path d={NECK_RINGS.map(([, ridge]) => ridge).join('')} fill="none" stroke={METAL_LIT} strokeWidth={0.6} opacity={0.3} />
        <Runs list={NECK_RUNS} n={n} />
        <Rust list={NECK_RUST} n={n} seed={10500} />
      </g>
      <Rents list={NECK_RENTS} n={n} seed={9500} />
      <Gashes list={NECK_GASHES} n={n} seed={10520} />
      <Flakes list={NECK_RUST} n={n} seed={10530} />
      <Shards list={NECK_SHARDS} n={n} seed={10540} />
      <Breaches list={NECK_BREACH} n={n} s={s} seed={9560} />
      {NECK_HOSES.map((tube, k) => <Hose key={k} tube={tube} n={n} seed={9340 + k} />)}
      <Spine c={NECK_TOP} n={9} h={6} s={9} lean={-0.6} out={-1} t0={0.12} breaks={NECK_BREAKS} step={n} />
      {n >= 17 && n < STEPS && <Fume at={[318, 160]} seed={9580} thick={0.3 + (n - 17) * 0.12} />}
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

/*
 * Costelas em relevo pelo flanco, da coluna ao ventre, varrendo para trás; entre elas a bainha rasga nos degraus
 * (TORSO_RENTS) e mostra a máquina por dentro. Na cernelha e no dorso, a coluna exposta; no peito, as mangueiras que
 * entram entre as costelas; na garupa, as chaminés. As feridas grandes do tronco, em ordem: o painel do flanco
 * arrancado no 10 (pendurado sob a barriga, TORSO_BREACH), o peito aberto no 15 com a bomba do coração (PUMP), o
 * encaixe da asa de lá arrancado quando ela cai (12) e o toco da cauda quando ela cai (18).
 */
const RIBS = Array.from({ length: 7 }, (_, k): Pt[] => {
  const x = 404 + k * 15
  return [[x, 152 - Math.sin((k / 6) * Math.PI) * 4], [x - 11, 180], [x - 6, 214], [x + 12, 238 - k * 0.8]]
})
const TORSO_RENTS: Rent[] = [
  [[412, 194], 7, 18, -8, 4], [[470, 192], 6.5, 16, -8, 12], [[425, 230], 9, 6, 20, 16],
  [[456, 172], 6, 11, -8, 20], [[364, 214], 10, 7, -30, 22], [[512, 222], 8, 6, 10, 23],
]
const TORSO_BREACH: Breach[] = [{ c: [490, 202], rx: 18, ry: 24, rot: -6, from: 10, kind: 'strut', flap: [[480, 228], 26, 30, 12] }]
const TORSO_RUNS: Run[] = [
  [[412, 214], 12, 0, 4], [[470, 210], 14, -1, 12], [[496, 228], 10, 1, 10], [[425, 236], 8, 0, 16],
  [[364, 222], 10, -1, 22], [[456, 184], 12, 0, 20], [[440, 238], 6, 0, 13], [[392, 230], 9, 1, 15],
]
const TORSO_BREAKS = [0, 0, 7, 0, 0, 23, 0, 16, 0, 18]
const TORSO_GASHES = cuts([
  { c: [456, 212], deg: -62, len: 30, from: 5 }, { c: [406, 214], deg: -50, len: 22, from: 13 },
  { c: [510, 232], deg: -78, len: 18, from: 17 }, { c: [378, 232], deg: -28, len: 20, from: 21 },
])
const TORSO_SHARDS: Shard[] = [{ c: [432, 234], deg: -150, len: 20, from: 4 }, { c: [470, 238], deg: -30, len: 14, from: 20 }]
const TORSO_RUST: [Pt, number][] = [
  [[420, 188], 10], [[470, 214], 9], [[506, 196], 7], [[388, 222], 8], [[450, 166], 6], [[524, 214], 6],
  [[410, 238], 7], [[486, 240], 6], [[436, 204], 5], [[362, 200], 6], [[498, 166], 5], [[456, 190], 5],
]
const CHEST_HOSES: Tube[] = [
  { c: [[344, 196], [352, 166], [392, 154], [404, 178]], r: 3, from: 5, cut: 0.5, clamps: [0.5] },
  { c: [[350, 232], [378, 256], [418, 248], [430, 224]], r: 2.6, from: 15, cut: 0.4 },
]
/*
 * Chaminés da garupa, como tubos de órgão: base, direção, comprimento e o degrau em que caem (0: nunca); do bocal sai o
 * vapor, que vai ficando ralo com a carga. A que cai deixa o toco torto, pingando, e o que sobra das outras fumega
 * escuro a partir do degrau 16.
 */
const STACKS: [Pt, number, number, number][] = [[[512, 168], -62, 26, 0], [[522, 172], -50, 32, 13], [[532, 178], -38, 24, 0]]
const SMOKE_EVERY = [0, 1.1, 0.4]

/*
 * A bomba do coração, no peito aberto (PUMP_FROM): o bulbo de carne nervurada em anéis, preso entre duas válvulas de
 * metal, com o cano que sobe para o pescoço e o que desce para o ventre, batendo (bio-beat) e acendendo a cada batida.
 * Das válvulas escapa vapor a cada batida. Do degrau 22 em diante ela engasga (stutter): bate fora de ritmo e espirra,
 * e o bulbo trinca.
 */
const PUMP_FROM = 15
const PUMP: Pt = [394, 208]
const PUMP_HOLE = blob(PUMP, 17, 22, 9640, 0.5, -10)
const PUMP_RINGS = [-0.55, -0.2, 0.15, 0.5].map((j) => `M${num(PUMP[0] - 8.4)} ${num(PUMP[1] + j * 12)}Q${num(PUMP[0])} ${num(PUMP[1] + j * 12 + 3)} ${num(PUMP[0] + 8.4)} ${num(PUMP[1] + j * 12)}`).join('')

function Pump({ n }: { n: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  const fluid = fluidOf(n)
  const [x, y] = PUMP
  const id = def.id('bio-pump-hole')
  return (
    <g className={chip(PUMP_FROM, n)}>
      <path d={blob(PUMP, 20, 25, 9641, 0.6, -10)} fill={INK} opacity={0.55} />
      <path d={blob(PUMP, 18.6, 23.4, 9642, 0.7, -10)} fill={UNDERSIDE} />
      <clipPath id={id}><path d={PUMP_HOLE} /></clipPath>
      <path d={PUMP_HOLE} fill={def.url('bio-cavity')} />
      <g clipPath={`url(#${id})`}>
        {/* As costelas de dentro, atrás da bomba, e os canos de entrada e saída. */}
        {[-14, -4, 6, 16].map((dy) => <path key={dy} d={`M${x - 22} ${y + dy - 4}Q${x} ${y + dy + 4} ${x + 22} ${y + dy - 6}`} fill="none" stroke={def.url('bio-rib')} strokeWidth={3} />)}
        <Cable a={[x - 2, y - 30]} b={[x - 1, y - 12]} sag={0} r={2.6} />
        <Cable a={[x + 1, y + 12]} b={[x + 14, y + 30]} sag={2} r={2.4} />
        <g className={n >= 22 ? 'bio-beat stutter' : 'bio-beat'} style={vars({ '--d': '0s' })}>
          <ellipse cx={x} cy={y} rx={9.6} ry={13.4} fill={INK} />
          <ellipse cx={x} cy={y} rx={8.6} ry={12.4} fill="#5A3E3A" />
          <ellipse cx={x} cy={y} rx={8.6} ry={12.4} fill={def.url('bio-glow')} opacity={charge * 0.9} />
          <path d={PUMP_RINGS} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.7} />
          <path d={PUMP_RINGS} fill="none" stroke={fluid.core} strokeWidth={0.4} opacity={0.5 * charge} transform="translate(0 -0.8)" />
          <ellipse cx={x - 3} cy={y - 5} rx={2.4} ry={4} fill="#FFFFFF" opacity={0.18} />
        </g>
        {n >= 22 && <path d={crack([x - 5, y - 8], [x + 4, y + 6], 4, 2, 9660)} fill="none" stroke={INK} strokeWidth={0.8} />}
        {[-1, 1].map((side) => (
          <g key={side}>
            <path d={`M${x - 6} ${y + side * 13}h12v${side * 3}h-12Z`} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
            <path d={`M${x - 4} ${y + side * 14.5}h8`} stroke={INK} strokeWidth={0.6} />
            {n < STEPS && <circle className="bio-steam" cx={x + 6} cy={y + side * 14.5} r={1.6} fill="#9AA8A6" opacity={0.4} style={vars({ '--d': `${side * 0.55}s`, '--dx': '8px', '--dy': `${side * 6 - 8}px` })} />}
          </g>
        ))}
      </g>
      <path d={PUMP_HOLE} fill="none" stroke={INK} strokeWidth={1} />
      <path d={blob(PUMP, 17.6, 22.6, 9640, 0.5, -10)} fill="none" stroke={FIBER} strokeWidth={0.8} strokeDasharray="1.4 1.2" opacity={0.7} />
      {n >= 22 && n < STEPS && <Spurt at={[x + 8, y - 8]} dir={[0.8, -0.6]} force={charge * 1.4} seed={9650} n={n} />}
    </g>
  )
}

/*
 * O encaixe da asa de lá, arrancado quando ela cai (faixa 2, degrau 12): o buraco na cernelha com o osso do ombro
 * partido e os cabos rompidos espetados para cima, faiscando.
 */
const SOCKET_AT: Pt = [408, 152]
const SOCKET_CABLES: Pt[][] = [
  [[402, 154], [398, 140], [390, 132], [384, 128]],
  [[408, 152], [410, 136], [418, 126], [424, 122]],
  [[414, 154], [422, 146], [432, 144], [438, 140]],
]

function FarSocket({ n }: { n: number }) {
  const def = useDef()
  const { life } = fluidOf(n)
  return (
    <g className={chip(SOUR_FROM, n)}>
      <path d={blob(SOCKET_AT, 12, 6, 9660, 0.6, -6)} fill={INK} />
      <path d={blob(SOCKET_AT, 10, 4.6, 9661, 0.6, -6)} fill={def.url('bio-cavity')} />
      {SOCKET_CABLES.map((c, k) => (
        <g key={k}>
          <path d={hose(c, 1.8 - k * 0.2).body} fill={def.url('bio-hose')} stroke={INK} strokeWidth={0.5} />
          <path d={hose(c, 1.8 - k * 0.2).grooves} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
          <circle cx={c[3][0]} cy={c[3][1]} r={1.1} fill={life} opacity={chargeOf(n)} />
        </g>
      ))}
      <path d={`M${num(SOCKET_AT[0] - 4)} ${num(SOCKET_AT[1] - 1)}l3 -7l2 3l2 -5l2 8Z`} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
      {n < STEPS && <Sparks at={SOCKET_CABLES[1][3]} seed={9670} count={4} spread={9} />}
    </g>
  )
}

/*
 * O toco da cauda, quando ela cai (faixa 3, degrau 18): a carne rasgada em volta da raiz, o disco da última vértebra
 * com o furo do cordão, os cabos pendurados e o fluido jorrando nos primeiros degraus.
 */
const TAIL_ROOT = TAIL_REST[0]
const TAIL_FALL = 18
const STUMP_CABLES: Pt[][] = [0, 1, 2].map((k) => {
  const a = add(TAIL_ROOT, [4 + k * 2, -12 + k * 10])
  return [a, add(a, [8, 4]), add(a, [10, 12 + k * 4]), add(a, [6 + k * 3, 20 + k * 6])]
})

function TailStump({ n }: { n: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  const [x, y] = TAIL_ROOT
  return (
    <g className={chip(TAIL_FALL, n)}>
      <path d={blob([x + 4, y + 2], 9, 27, 9680, 0.7, -28)} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} />
      <path d={blob([x + 4, y + 2], 6.4, 22, 9681, 0.5, -28)} fill="#3A2826" />
      <ellipse cx={x + 3} cy={y - 2} rx={4.6} ry={8} transform={`rotate(-28 ${x + 3} ${y - 2})`} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
      <circle cx={x + 3} cy={y - 2} r={1.6} fill={INK} />
      <circle className="bio-pulse" cx={x + 3} cy={y - 2} r={1} fill={fluidOf(n).life} opacity={charge} />
      {STUMP_CABLES.map((c, k) => (
        <g key={k} className="bio-sway" style={vars({ '--d': `${-k * 0.7}s`, '--a': '5deg' })}>
          <path d={hose(c, 1.7).body} fill={def.url('bio-hose')} stroke={INK} strokeWidth={0.5} />
          <path d={hose(c, 1.7).grooves} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
          {n < STEPS && <Drip at={c[3]} d={-k * 0.8} fall={60} r={1.1} />}
        </g>
      ))}
      {n - TAIL_FALL < 3 && n < STEPS && <Spurt at={[x + 6, y + 4]} dir={[1, 0.2]} force={charge * 1.3} seed={9690} n={n} />}
      {n < STEPS && <Sparks at={[x + 8, y - 10]} seed={9695} count={3} spread={7} />}
    </g>
  )
}

function Torso({ n, s }: { n: number; s: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  return (
    <g>
      <Sheath clip="dragon-torso-clip" fill={SKIN[s]} form={def.url('bio-body')} box={[330, 140, 220, 120]} />
      <g clipPath="url(#dragon-torso-clip)">
        {RIBS.map((c, k) => (
          <g key={k}>
            <path d={ribbon(c, 3.4, 1.6)} fill={INK} opacity={0.4} transform="translate(1.6 2)" />
            <path d={ribbon(c, 3, 1.4)} fill={def.url('bio-rib')} stroke={INK} strokeWidth={0.5} />
            <path d={`M${track(c, 10).map(({ p }) => pt(add(p, [-1.4, -0.6]))).join('L')}`} fill="none" stroke={METAL_LIT} strokeWidth={0.6} opacity={0.4} />
          </g>
        ))}
        <path d="M352 240Q420 250 520 236" fill="none" stroke={INK} strokeWidth={3} opacity={0.3} />
        <Runs list={TORSO_RUNS} n={n} />
        <Rust list={TORSO_RUST} n={n} seed={10560} />
      </g>
      <Rents list={TORSO_RENTS} n={n} seed={9600} />
      <Gashes list={TORSO_GASHES} n={n} seed={10600} />
      <Flakes list={TORSO_RUST} n={n} seed={10610} />
      <Shards list={TORSO_SHARDS} n={n} seed={10620} />
      {n >= PUMP_FROM && <Pump n={n} />}
      <Breaches list={TORSO_BREACH} n={n} s={s} seed={9700} />
      {CHEST_HOSES.map((tube, k) => <Hose key={k} tube={tube} n={n} seed={9360 + k} />)}
      {n >= SOUR_FROM && <FarSocket n={n} />}
      <Spine c={curveOf(TORSO, 0)} n={4} h={6.5} s={9} lean={0.55} out={1} t0={0.45} breaks={TORSO_BREAKS.slice(0, 4)} step={n} />
      <Spine c={curveOf(TORSO, 1)} n={6} h={6.5} s={10} lean={0.55} out={1} t1={0.86} breaks={TORSO_BREAKS.slice(4)} step={n} />
      {STACKS.map(([base, deg, len, from], k) => {
        const dir: Pt = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
        const broken = gone(from, n)
        const l = broken ? len * 0.35 : len
        const tip = add(base, [dir[0] * l, dir[1] * l])
        const rings = samples(5).slice(1, -1).map((u) => add(base, [dir[0] * l * u, dir[1] * l * u]))
        return (
          <g key={k} className={broken ? chip(from, n) : undefined}>
            <path d={bar(base, tip, 3.4)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} />
            <path d={rings.map((p) => bar(add(p, [-dir[0] * 0.6, -dir[1] * 0.6]), add(p, [dir[0] * 0.6, dir[1] * 0.6]), 3.9)).join('')} fill={METAL} stroke={INK} strokeWidth={0.4} />
            <ellipse cx={tip[0]} cy={tip[1]} rx={3.6} ry={1.6} transform={`rotate(${deg + 90} ${pt(tip)})`} fill={broken ? OIL : INK} stroke={METAL_LIT} strokeWidth={0.5} />
            {broken && <path d={`M${pt(add(tip, [-3, 0]))}l1.6 -3l1.4 2l1.6 -3.4l1.4 4.4Z`} fill={METAL} stroke={INK} strokeWidth={0.4} />}
            {!broken && charge > 0 && SMOKE_EVERY.map((d, j) => (
              <circle key={j} className="bio-steam" cx={tip[0]} cy={tip[1]} r={2.4} fill={n >= 16 ? SMOKE : '#9AA8A6'} opacity={0.25 + charge * 0.4} style={vars({ '--d': `${num(-d - k * 0.7)}s`, '--dx': `${num(dir[0] * 16)}px`, '--dy': `${num(dir[1] * 22)}px` })} />
            ))}
            {broken && <Drip at={tip} d={-k * 0.6} />}
          </g>
        )
      })}
      {n >= 10 && n < STEPS && <Fume at={[492, 188]} seed={9710} thick={0.2 + (n - 10) * 0.06} />}
      {n >= TAIL_FALL && <TailStump n={n} />}
    </g>
  )
}

/*
 * Asa: a membrana escura e lustrosa, e as nervuras feitas tubos (o contorno escuro, o metal e a sanfona riscada por
 * cima), com o fluido correndo por elas. O dano abre furos de borda esfiapada (RIPS) e rasgões compridos (SLASHES), de
 * fio claro na borda, em degraus diferentes; tudo em frações da caixa da membrana.
 */
const RIPS: [number, number, number, number, number][] = [[0.58, 0.52, 0.08, 0.07, 6], [0.36, 0.72, 0.07, 0.06, 12], [0.8, 0.34, 0.05, 0.08, 16], [0.5, 0.26, 0.06, 0.05, 21], [0.24, 0.5, 0.05, 0.05, 23]]
const SLASHES: [Pt, Pt, number, number][] = [[[0.3, 0.38], [0.52, 0.62], 0.022, 10], [[0.62, 0.28], [0.76, 0.6], 0.02, 14], [[0.18, 0.72], [0.44, 0.84], 0.024, 19], [[0.7, 0.72], [0.9, 0.48], 0.018, 22]]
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

function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const def = useDef()
  const clip = `url(#${id}-clip)`
  const rips = RIPS.filter(([, , , , from]) => from <= n)
  const slashes = SLASHES.filter(([, , , from]) => from <= n)
  return (
    <g>
      <use href={`#${id}-membrane`} fill={def.url('bio-membrane')} fillRule="evenodd" />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={3.6} opacity={0.6} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={far ? '#3A4040' : METAL} strokeWidth={2.2} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="0.6 1.4" opacity={0.8} clipPath={clip} />
      <g opacity={chargeOf(n) * (far ? 0.25 : 0.5)}>
        <use className="bio-flow" href={`#${id}-veins`} fill="none" stroke={fluidOf(n).life} strokeWidth={0.6} clipPath={clip} />
      </g>
      {rips.length + slashes.length > 0 && (
        <>
          <defs>
            <pattern id={`${id}-rips`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              <g transform="scale(.01)">
                {rips.map(([x, y, rx, ry, from]) => (
                  <g key={from}>
                    <path d={blob([x * 100, y * 100], rx * 140, ry * 140, 9700 + from, 0.9)} fill="#2A3030" />
                    <path d={blob([x * 100, y * 100], rx * 120, ry * 120, 9705 + from, 0.9)} fill="#141818" />
                    <path d={blob([x * 100, y * 100], rx * 100, ry * 100, 9710 + from, 0.9)} fill="#020303" />
                  </g>
                ))}
                {slashes.map(([a, b, w, from]) => (
                  <g key={from}>
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 160, 9720 + from)} fill="#2A3030" />
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 110, 9730 + from)} fill="#020303" />
                  </g>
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
 * Patas: na coxa (nas coordenadas do osso dela), a sanfona atravessada e o pistão hidráulico, do quadril ao joelho (ou
 * do ombro ao cotovelo): o cilindro com as braçadeiras, a haste polida e os olhais. No degrau from a haste parte: sobra
 * o toco torto, o cilindro faísca e o óleo escorre dele; no mesmo degrau a bainha da coxa é arrancada (LEG_BREACH),
 * mostrando o osso e os cabos, e o pedaço fica pendurado.
 */
const PISTONS: Record<'front' | 'hind', [Pt, Pt, number]> = { hind: [[524, 190], [490, 240], 14], front: [[390, 198], [377, 240], 8] }
const LEG_BREACH: Record<'front' | 'hind', Breach[]> = {
  front: [{ c: [368, 214], rx: 9, ry: 14, rot: 4, from: 8, kind: 'strut', flap: [[362, 228], 13, 20, 10] }],
  hind: [{ c: [486, 220], rx: 13, ry: 17, rot: 24, from: 14, kind: 'cables', flap: [[474, 236], 18, 24, 16] }],
}
const LEG_RUNS: Record<'front' | 'hind', Run[]> = {
  front: [[[370, 230], 14, 0, 8], [[382, 236], 10, -1, 12]],
  hind: [[[484, 238], 16, 1, 14], [[498, 226], 12, 0, 20], [[512, 212], 10, -1, 6]],
}
const LEG_GASHES = { front: cuts([{ c: [372, 226], deg: -80, len: 16, from: 19 }]), hind: cuts([{ c: [488, 214], deg: -58, len: 22, from: 7 }]) }
const LEG_SHARDS: Record<'front' | 'hind', Shard[]> = { front: [{ c: [366, 204], deg: -150, len: 14, from: 9 }], hind: [{ c: [500, 232], deg: -40, len: 12, from: 22 }] }
const thighRings = (kind: 'front' | 'hind') => {
  const { rest, half } = kind === 'hind' ? HIND_LIMB : FRONT_LIMB
  const c: Pt[] = [rest[0], mid(rest[0], rest[1], 0.33), mid(rest[0], rest[1], 0.66), rest[1]]
  return track(c, 7, 0.25, 0.95).map((q, k) => `M${pt(off(q, half[0] * (1 - k * 0.06)))}Q${pt(slide(q, 4).p)} ${pt(off(q, -half[0]))}`).join('')
}
const THIGH_RINGS = { front: thighRings('front'), hind: thighRings('hind') }

function Limb({ kind, n, s }: { kind: 'front' | 'hind'; n: number; s: number }) {
  const def = useDef()
  const [a, b, from] = PISTONS[kind]
  const broken = gone(from, n)
  const knee = mid(a, b, 0.55)
  const len = dist(a, b)
  const dir: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
  const stub = add(mid(a, b, 0.7), [dir[1] * 3, -dir[0] * 3 + 4])
  return (
    <g>
      <rect x={300} y={150} width={260} height={170} fill={SKIN[s]} opacity={0.78} />
      <rect x={300} y={150} width={260} height={170} fill={def.url('bio-leg')} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.45} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.25} transform="translate(-1.2 -0.6)" />
      <Runs list={LEG_RUNS[kind]} n={n} />
      <Breaches list={LEG_BREACH[kind]} n={n} s={s} seed={kind === 'hind' ? 9740 : 9760} />
      <Gashes list={LEG_GASHES[kind]} n={n} seed={kind === 'hind' ? 10640 : 10660} />
      <Shards list={LEG_SHARDS[kind]} n={n} seed={kind === 'hind' ? 10680 : 10700} />
      <g className={broken ? chip(from, n) : undefined}>
        {broken ? <path d={`M${pt(mid(a, b, 0.55))}L${pt(stub)}`} stroke={METAL_LIT} strokeWidth={2.2} strokeLinecap="round" /> : <path d={bar(mid(a, b, 0.5), b, 1.4)} fill={def.url('bio-rod')} stroke={INK} strokeWidth={0.5} />}
        <path d={bar(a, knee, 3.6)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} />
        <path d={[0.15, 0.3, 0.45].map((u) => bar(mid(a, b, u - 0.02), mid(a, b, u + 0.02), 4.1)).join('')} fill={METAL} stroke={INK} strokeWidth={0.4} />
        {[a, ...(broken ? [] : [b])].map(([x, y], k) => (
          <g key={k}>
            <circle cx={x} cy={y} r={3.6} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} />
            <circle cx={x} cy={y} r={1.2} fill={INK} />
          </g>
        ))}
        {broken && (
          <g>
            <path d={`M${pt(add(knee, [-1.6, 0]))}Q${pt(add(knee, [-2.4, 8]))} ${pt(add(knee, [0, 12 + (n - from) * 0.6]))}Q${pt(add(knee, [2.4, 8]))} ${pt(add(knee, [1.6, 0]))}Z`} fill={OIL} />
            {n < STEPS && <Sparks at={knee} seed={kind === 'hind' ? 9780 : 9790} count={4} spread={8} />}
          </g>
        )}
      </g>
    </g>
  )
}

/*
 * Canela (k 1) e metatarso (k 2): a sanfona atravessada, nas coordenadas de repouso da pata. A canela racha no degrau
 * SHIN_CRACK da pata, e o óleo escorre da rachadura até o pé.
 */
const shinRings = (kind: 'front' | 'hind', k: number) => {
  const { rest, half } = kind === 'hind' ? HIND_LIMB : FRONT_LIMB
  const [a, b] = [rest[k], rest[k + 1]]
  const c: Pt[] = [a, mid(a, b, 0.33), mid(a, b, 0.66), b]
  return track(c, 5, 0.15, 0.85).map((q) => `M${pt(off(q, half[k] * 1.1))}Q${pt(slide(q, 2.5).p)} ${pt(off(q, -half[k] * 1.1))}`).join('')
}
const SHIN_RINGS = { front: [1, 2].map((k) => shinRings('front', k)), hind: [1, 2].map((k) => shinRings('hind', k)) }
const SHIN_CRACK = { front: 16, hind: 20 }
const shinCrack = (kind: 'front' | 'hind') => {
  const { rest } = kind === 'hind' ? HIND_LIMB : FRONT_LIMB
  return { path: crack(mid(rest[1], rest[2], 0.15), mid(rest[1], rest[2], 0.75), 5, 3, kind === 'hind' ? 9800 : 9810), low: mid(rest[1], rest[2], 0.75) }
}
const SHIN_CRACKS = { front: shinCrack('front'), hind: shinCrack('hind') }

function Shin({ kind, k, n }: { kind: 'front' | 'hind'; k: number; n: number }) {
  const cracked = k === 1 && gone(SHIN_CRACK[kind], n)
  const { path, low } = SHIN_CRACKS[kind]
  return (
    <g>
      <path d={SHIN_RINGS[kind][k - 1]} fill="none" stroke={INK} strokeWidth={1.1} opacity={0.5} />
      <path d={SHIN_RINGS[kind][k - 1]} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} transform="translate(-0.9 -0.4)" />
      {cracked && (
        <g className={chip(SHIN_CRACK[kind], n)}>
          <path d={path} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={path} fill="none" stroke={fluidOf(n).life} strokeWidth={0.4} opacity={chargeOf(n)} />
          <path d={streak(low, 8 + (n - SHIN_CRACK[kind]) * 1.4, 0).body} fill={OIL} />
        </g>
      )}
    </g>
  )
}

/*
 * Vértebra k da cauda (o desenho fica no recorte da pele dela): a bainha corrugada, com dois sulcos atravessando, e o
 * corpo da vértebra aflorando no dorso, como uma coluna exposta até a ponta. Nos degraus de TAIL_WOUNDS a bainha da
 * vértebra rasga e mostra os cabos de dentro; nos de TAIL_CUTS ela leva os talhos de lâmina, antes de cair no 18.
 */
const TAIL_WOUNDS: Record<number, number> = { 2: 16, 3: 16, 5: 17, 7: 11 }
const TAIL_CUTS: Record<number, Cut[]> = {
  1: cuts([{ c: [TAIL_LEN[1] * 0.5, 0], deg: -72, len: TAIL_HALF[1] * 1.7, from: 6 }]),
  4: cuts([{ c: [TAIL_LEN[4] * 0.5, 0], deg: -66, len: TAIL_HALF[4] * 1.8, from: 10 }]),
  6: cuts([{ c: [TAIL_LEN[6] * 0.5, 0], deg: -60, len: TAIL_HALF[6] * 2, from: 14 }]),
}

function TailPiece({ k, s, n }: { k: number; s: number; n: number }) {
  const def = useDef()
  const [len, h] = [TAIL_LEN[k], TAIL_HALF[k]]
  const bone = vertebra(len, 2 + h * 0.18, 0, 0)
  const wound = TAIL_WOUNDS[k] ?? 0
  // Folgada: o recorte da pele da cauda apara.
  const hull = `M-1 -60H${num(len + 1)}V60H-1Z`
  return (
    <g>
      <path d={hull} fill={SKIN[s]} opacity={0.78} />
      <path d={hull} fill={def.url('bio-tail')} />
      {[0.3, 0.75].map((u) => (
        <g key={u}>
          <path d={`M${num(len * u)} ${num(-h * 1.6)}Q${num(len * u + 4)} 0 ${num(len * u)} ${num(h * 2.4)}`} fill="none" stroke={INK} strokeWidth={0.6 + h * 0.06} opacity={0.5} />
          <path d={`M${num(len * u - 1.4)} ${num(-h * 1.6)}Q${num(len * u + 2.6)} 0 ${num(len * u - 1.4)} ${num(h * 2.4)}`} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
        </g>
      ))}
      {gone(wound, n) && <BreachArt b={{ c: [len * 0.52, h * 0.1], rx: len * 0.32, ry: h * 0.42, rot: 0, from: wound, kind: 'cables' }} n={n} seed={9820 + k * 7} />}
      <Gashes list={TAIL_CUTS[k] ?? []} n={n} seed={10760 + k * 9} />
      <g transform={`translate(${num(len * 0.5)} ${num(-h + 1.2 + h * 0.09)})`}>
        <path d={bone.body} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
        <path d={bone.lit} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.45} />
      </g>
    </g>
  )
}

// Defs das peças, no começo das do Dragon (DragonLook.defs) e da isca.
function Defs({ n = 0 }: { n?: number }) {
  const def = useDef()
  const fluid = fluidOf(n)
  return (
    <defs>
      <linearGradient id={def.id('bio-hose')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8E9896" />
        <stop offset=".4" stopColor="#4A5250" />
        <stop offset="1" stopColor="#161A1A" />
      </linearGradient>
      <linearGradient id={def.id('bio-hose-far')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#4E5654" />
        <stop offset="1" stopColor="#101313" />
      </linearGradient>
      <linearGradient id={def.id('bio-metal')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={METAL_LIT} />
        <stop offset=".45" stopColor={METAL} />
        <stop offset="1" stopColor="#1E2222" />
      </linearGradient>
      <linearGradient id={def.id('bio-rod')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".5" stopColor="#A8B4B2" />
        <stop offset="1" stopColor="#3A4242" />
      </linearGradient>
      <linearGradient id={def.id('bio-bone')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#C8C6B8" />
        <stop offset=".45" stopColor={BONE} />
        <stop offset="1" stopColor={BONE_DARK} />
      </linearGradient>
      <linearGradient id={def.id('bio-bone-dark')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8A8676" />
        <stop offset="1" stopColor="#1E1E1A" />
      </linearGradient>
      <linearGradient id={def.id('bio-rib')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#A6A69A" />
        <stop offset=".5" stopColor="#6E726C" />
        <stop offset="1" stopColor="#2E3230" />
      </linearGradient>
      <linearGradient id={def.id('bio-tooth')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8A8A80" />
        <stop offset=".3" stopColor="#F2F0E6" />
        <stop offset="1" stopColor="#B8BCB4" />
      </linearGradient>
      {/* Volume molhado: o alto aceso, a lateral fosca e a parte de baixo afundando no escuro. */}
      <linearGradient id={def.id('bio-skull')} gradientUnits="userSpaceOnUse" x1="0" y1="62" x2="0" y2="140">
        <stop offset="0" stopColor="#DDE8E6" stopOpacity={0.5} />
        <stop offset=".22" stopColor="#DDE8E6" stopOpacity={0.08} />
        <stop offset=".55" stopColor={INK} stopOpacity={0} />
        <stop offset="1" stopColor={INK} stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id={def.id('bio-neck')} gradientUnits="userSpaceOnUse" x1="346" y1="142" x2="296" y2="190">
        <stop offset="0" stopColor="#DDE8E6" stopOpacity={0.45} />
        <stop offset=".25" stopColor="#DDE8E6" stopOpacity={0.05} />
        <stop offset=".7" stopColor={INK} stopOpacity={0.2} />
        <stop offset="1" stopColor={INK} stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id={def.id('bio-body')} gradientUnits="userSpaceOnUse" x1="0" y1="142" x2="0" y2="256">
        <stop offset="0" stopColor="#DDE8E6" stopOpacity={0.45} />
        <stop offset=".18" stopColor="#DDE8E6" stopOpacity={0.06} />
        <stop offset=".6" stopColor={INK} stopOpacity={0.1} />
        <stop offset="1" stopColor={INK} stopOpacity={0.65} />
      </linearGradient>
      <linearGradient id={def.id('bio-tail')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DDE8E6" stopOpacity={0.4} />
        <stop offset=".35" stopColor="#DDE8E6" stopOpacity={0} />
        <stop offset="1" stopColor={INK} stopOpacity={0.6} />
      </linearGradient>
      <linearGradient id={def.id('bio-leg')} gradientUnits="userSpaceOnUse" x1="0" y1="170" x2="0" y2="310">
        <stop offset="0" stopColor="#DDE8E6" stopOpacity={0.25} />
        <stop offset=".4" stopColor={INK} stopOpacity={0.1} />
        <stop offset="1" stopColor={INK} stopOpacity={0.55} />
      </linearGradient>
      <radialGradient id={def.id('bio-sheen')}>
        <stop offset="0" stopColor="#F2FAF8" stopOpacity={0.55} />
        <stop offset="1" stopColor="#F2FAF8" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bio-hollow')}>
        <stop offset="0" stopColor={INK} stopOpacity={0.7} />
        <stop offset="1" stopColor={INK} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bio-socket')} cx=".45" cy=".55" r=".6">
        <stop offset="0" stopColor="#000" />
        <stop offset=".7" stopColor="#0A0E0E" />
        <stop offset="1" stopColor="#2A3030" />
      </radialGradient>
      <radialGradient id={def.id('bio-eyeglow')}>
        <stop offset="0" stopColor={fluid.core} stopOpacity={0.9} />
        <stop offset=".35" stopColor={fluid.life} stopOpacity={0.45} />
        <stop offset="1" stopColor={fluid.deep} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bio-glow')}>
        <stop offset="0" stopColor={fluid.life} stopOpacity={0.8} />
        <stop offset=".6" stopColor={fluid.deep} stopOpacity={0.5} />
        <stop offset="1" stopColor={fluid.deep} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bio-cavity')} gradientUnits="objectBoundingBox" r=".6">
        <stop offset="0" stopColor="#1A2424" />
        <stop offset="1" stopColor="#020303" />
      </radialGradient>
      {/* Membrana: escura e lustrosa, com o brilho na borda de ataque e o fundo quase negro. */}
      <linearGradient id={def.id('bio-membrane')} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#A8B4B2" stopOpacity={0.35} />
        <stop offset=".3" stopColor="#1A1E1E" stopOpacity={0.35} />
        <stop offset="1" stopColor="#020303" stopOpacity={0.6} />
      </linearGradient>
      <radialGradient id={def.id('bio-oil')} cy=".4">
        <stop offset="0" stopColor="#1E2424" />
        <stop offset=".7" stopColor={OIL} />
        <stop offset="1" stopColor={OIL} stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}


/*
 * Por cima de tudo, refeito a cada golpe ou ataque. Cada golpe do aluno acerta uma das três feridas mais novas (HITS,
 * alternando de um golpe para o outro): espirra óleo e fluido, voam lascas de osso e de metal e um pedaço da bainha
 * girando, e o clarão do fluido pisca no ponto, com o anel do impacto; com o fluido azedo (SOUR_FROM), arcos elétricos
 * saltam do ponto pela bainha. A cada ataque dele, as grelhas do chão diante da cabeça cospem colunas de vapor e uma onda
 * do fluido corre pelo chão; com o peito aberto, o esforço faz a bomba esguichar.
 */
const HITS: [number, Pt][] = [
  [3, [352, 196]], [4, [432, 234]], [5, [456, 212]], [7, [488, 214]], [8, [372, 216]], [10, [490, 202]], [12, [470, 214]],
  [13, [406, 214]], [14, [486, 220]], [15, [394, 208]], [16, [425, 230]], [17, [510, 232]], [18, [520, 194]], [21, [378, 232]],
  [22, [364, 214]], [23, [512, 222]],
]
const SPLASH = Array.from({ length: 16 }, (_, k) => [((k / 16) * 2 + noise(k + 9800) * 0.3) * Math.PI, 14 + noise(k + 9810) * 26])
// Pedaços que voam: o ângulo, a distância, o giro e o tamanho.
const FLUNG = Array.from({ length: 5 }, (_, k) => [-Math.PI * (0.2 + noise(k + 9840) * 0.6), 30 + noise(k + 9850) * 30, (noise(k + 9860) - 0.5) * 720, 2.4 + noise(k + 9870) * 2.4])
const VENTS_AT = [84, 126, 168]

function Over({ n, event, s }: { n: number; event: DragonEvent | null; s: number }) {
  if (STILL || n >= STEPS || n < LURE_STEPS || event === null) return null
  const { life, core } = fluidOf(n)
  if (event.kind === 'attack') {
    return (
      <g key={event.id}>
        <path className="bio-strike" d="M40 309Q120 305 220 309" fill="none" stroke={life} strokeWidth={2.4} opacity={0.6} />
        {VENTS_AT.map((x, k) => (
          <g key={k}>
            <ellipse cx={x} cy={308} rx={14} ry={3} fill={life} opacity={0.25} className="bio-strike" />
            {[0, 1, 2, 3].map((j) => (
              <ellipse key={j} className="bio-vent" cx={x} cy={300} rx={7 + j * 2} ry={9 + j * 3} fill="#B8C8C4" opacity={0.5 - j * 0.08} style={vars({ animationDelay: `${num(k * 0.08 + j * 0.07)}s`, '--dy': `${-60 - j * 22}px` })} />
            ))}
          </g>
        ))}
        {/* O esforço do ataque abre os talhos do flanco: cada um cospe gotas. */}
        {TORSO_GASHES.filter(({ from }) => gone(from, n)).flatMap(({ c, v }, k) => [0, 1, 2].map((j) => (
          <circle key={`${k}-${j}`} className="bio-spark" cx={c[0]} cy={c[1]} r={0.9 + j * 0.3} fill={j ? OIL : life}
            style={vars({ '--dx': `${num(-Math.abs(v[0]) * (10 + j * 6) - 4)}px`, '--dy': `${num(-6 - j * 4)}px`, animationDelay: `${num(k * 0.05 + j * 0.04)}s` })} />
        )))}
        {n >= PUMP_FROM && SPLASH.slice(0, 10).map(([a, r], k) => (
          <circle key={k} className="bio-spark" cx={PUMP[0]} cy={PUMP[1] - 6} r={1 + (k % 3) * 0.4} fill={k % 3 ? OIL : life}
            style={vars({ '--dx': `${num(Math.cos(a) * r * 0.6 - 10)}px`, '--dy': `${num(-Math.abs(Math.sin(a)) * r - 6)}px`, animationDelay: `${num(k * 0.03)}s` })} />
        ))}
      </g>
    )
  }
  const open = HITS.filter(([from]) => from <= n)
  const [, [hx, hy]] = open[open.length - 1 - (event.id % Math.min(3, open.length))]
  return (
    <g key={event.id}>
      <circle className="bio-strike" cx={hx} cy={hy} r={14} fill={life} opacity={0.35} />
      <circle className="bio-ring" cx={hx} cy={hy} r={6} fill="none" stroke={core} strokeWidth={1.4} />
      {SPLASH.map(([a, r], k) => (
        <path key={k} className="bio-spark" d={k % 3 ? `M${num(hx)} ${num(hy)}q-1.2 2 0 3q1.2 -1 0 -3Z` : `M${num(hx - 1.5)} ${num(hy)}l1.5 -1.8l2 0.8l-1 1.6Z`} fill={k % 4 === 0 ? life : k % 3 ? OIL : k % 2 ? BONE : METAL_LIT}
          style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r + 16)}px` })} />
      ))}
      {FLUNG.map(([a, d, turn, size], k) => (
        <path key={k} className="bio-fling" d={`M${num(hx - size)} ${num(hy - size * 0.6)}L${num(hx + size)} ${num(hy - size * 0.8)}L${num(hx + size * 0.7)} ${num(hy + size * 0.7)}L${num(hx - size * 0.8)} ${num(hy + size * 0.5)}Z`}
          fill={k % 2 ? SKIN[s] : METAL} stroke={INK} strokeWidth={0.4} style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d + 40)}px`, '--turn': `${num(turn)}deg` })} />
      ))}
      {n >= RED_FROM && [0, 1, 2].map((k) => (
        <circle key={k} className="bio-steam" cx={hx} cy={hy} r={5 + k * 2} fill={life} opacity={0.22} style={vars({ '--d': `${-k * 0.2}s`, '--dx': `${(k - 1) * 14}px`, '--dy': '-18px' })} />
      ))}
      {n >= SOUR_FROM && [0.4, 2.2, 3.8].map((a, k) => (
        <path key={k} className="bio-arc" d={crack([hx, hy], [hx + Math.cos(a) * 34, hy + Math.sin(a) * 22], 5, 5, event.id * 13 + k * 5)} fill="none" stroke={core} strokeWidth={0.8} strokeLinecap="round" style={vars({ animationDelay: `${k * 0.06}s` })} />
      ))}
    </g>
  )
}

/*
 * Derrotado: a poça de óleo crescendo sob o corpo, com o brilho prateado e, nas manchas do meio, o último fluido
 * vermelho apagando (bio-dying); as mangueiras arrancadas, as lâminas de osso, os dentes quebrados, a chaminé caída, a
 * haste do pistão e os pedaços da bainha espalhados; os últimos fios de fumaça e uma faísca que ainda estala.
 */
const POOLS: [Pt, number][] = [[[300, 312], 46], [[430, 314], 64], [[560, 312], 30]]
const DYING: [Pt, number][] = [[[420, 314], 18], [[318, 312], 10], [[470, 316], 8]]
const LOOSE: Tube[] = [
  { c: [[150, 312], [170, 300], [196, 318], [224, 308]], r: 2.6 },
  { c: [[250, 316], [262, 306], [284, 310], [298, 318]], r: 2 },
  { c: [[598, 310], [612, 300], [628, 318], [646, 310]], r: 2.4 },
  { c: [[352, 318], [370, 312], [384, 322], [404, 316]], r: 1.8 },
]
const FALLEN_BLADES: [Pt, number][] = [[[120, 312], -12], [[214, 316], 160], [[350, 318], 8], [[520, 316], 170], [[620, 316], -6], [[452, 322], 120]]
const LOOSE_TEETH: [Pt, number][] = Array.from({ length: 7 }, (_, k): [Pt, number] => [[180 + noise(k + 9880) * 140, 314 + noise(k + 9890) * 8], (noise(k + 9900) - 0.5) * 300])
const LOOSE_SHARDS: [Pt, number][] = [[[262, 320], -8], [[486, 322], 172], [[612, 318], 20]]
const LOOSE_PLATES: [Pt, number, number][] = [[[236, 318], 20, 7], [[504, 320], -30, 9], [[588, 318], 60, 6], [[388, 324], 10, 8]]

/*
 * Enquanto luta, o que ele derrama fica no chão embaixo dele: dois respingos a cada degrau (SPATTER), cada um na cor do
 * fluido do degrau em que caiu, com o miolo de óleo e a gota que saltou ao lado; e, do peito aberto (PUMP_FROM) em
 * diante, a poça que cresce embaixo da bomba, com o brilho do fluido por cima; e, quando a cauda cai (TAIL_FALL) e ele
 * passa a se arrastar, o rastro de óleo que o toco deixa para trás, mais comprido a cada degrau.
 */
const SPATTER = Array.from({ length: 42 }, (_, k): [Pt, number, number] => [[300 + noise(k + 10800) * 270, 306 + noise(k + 10810) * 16], 1.4 + noise(k + 10820) * 2.6, LURE_STEPS + Math.floor(k / 2)])

function Spatter({ n }: { n: number }) {
  const grow = n - PUMP_FROM
  return (
    <g>
      {grow >= 0 && (
        <g className={chip(PUMP_FROM, n)}>
          <ellipse cx={PUMP[0]} cy={316} rx={10 + grow * 4} ry={1.6 + grow * 0.4} fill={OIL} opacity={0.85} />
          <ellipse cx={PUMP[0] - 4} cy={315.6} rx={4 + grow * 1.6} ry={0.6} fill={fluidOf(n).life} opacity={0.35 * chargeOf(n)} />
        </g>
      )}
      {gone(TAIL_FALL, n) && (
        <g className={chip(TAIL_FALL, n)}>
          <path d={`M${TAIL_ROOT[0]} 312Q${TAIL_ROOT[0] + 30 + (n - TAIL_FALL) * 8} 308 ${TAIL_ROOT[0] + 60 + (n - TAIL_FALL) * 16} 313Q${TAIL_ROOT[0] + 30} 318 ${TAIL_ROOT[0]} 315Z`} fill={OIL} opacity={0.8} />
          <path d={`M${TAIL_ROOT[0] + 6} 312.4Q${TAIL_ROOT[0] + 26 + (n - TAIL_FALL) * 6} 310.6 ${TAIL_ROOT[0] + 46 + (n - TAIL_FALL) * 12} 312.6`} fill="none" stroke={fluidOf(n).deep} strokeWidth={0.8} opacity={0.8} />
          <path d={`M${TAIL_ROOT[0] + 4} 314.6Q${TAIL_ROOT[0] + 24} 316 ${TAIL_ROOT[0] + 40 + (n - TAIL_FALL) * 8} 314`} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.4} />
        </g>
      )}
      {SPATTER.filter(([, , from]) => from <= n && from < STEPS).map(([[x, y], r, from], k) => (
        <g key={k} className={chip(from, n)}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.32} fill={fluidOf(from).deep} opacity={0.9} />
          <ellipse cx={x} cy={y} rx={r * 0.6} ry={r * 0.18} fill={OIL} />
          <circle cx={x + r * 1.5} cy={y + 0.4} r={r * 0.24} fill={fluidOf(from).deep} />
        </g>
      ))}
    </g>
  )
}

function Ground({ n }: { n: number }) {
  const def = useDef()
  if (n < LURE_STEPS) return null
  if (n < STEPS) {
    return (
      <svg overflow="visible">
        <Spatter n={n} />
      </svg>
    )
  }
  return (
    <svg overflow="visible">
      <Spatter n={n} />
      {POOLS.map(([[x, y], r], k) => (
        <g key={k} className="bio-pool">
          <ellipse cx={x} cy={y} rx={r * 1.4} ry={r * 0.16} fill={def.url('bio-oil')} />
          <ellipse cx={x - r * 0.3} cy={y - r * 0.04} rx={r * 0.5} ry={r * 0.03} fill={OIL_SHEEN} opacity={0.35} />
        </g>
      ))}
      {DYING.map(([[x, y], r], k) => <ellipse key={k} className="bio-dying" cx={x} cy={y} rx={r} ry={r * 0.14} fill={FLUIDS[2].life} style={vars({ '--d': `${k * 0.6}s` })} />)}
      {LOOSE_PLATES.map(([[x, y], turn, size], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <path d={`M${-size} 0Q0 ${-size * 0.5} ${size} 0L${size * 0.8} ${size * 0.3}Q0 ${size * 0.05} ${-size * 0.9} ${size * 0.3}Z`} fill={SKIN[4]} stroke={INK} strokeWidth={0.5} />
          <path d={`M${-size * 0.8} 0.2Q0 ${-size * 0.4} ${size * 0.8} 0.2`} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
        </g>
      ))}
      {LOOSE.map((tube, k) => <Hose key={k} tube={{ ...tube, from: 1, cut: 1 }} n={STEPS} seed={9900 + k} />)}
      {FALLEN_BLADES.map(([[x, y], turn], k) => <path key={k} d={vertebra(9, 3, 9, 0.7).blade} transform={`translate(${x} ${y}) rotate(${turn})`} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />)}
      {LOOSE_TEETH.map(([[x, y], turn], k) => <path key={k} d={needle([0, 0, 5])} transform={`translate(${num(x)} ${num(y)}) rotate(${num(turn)})`} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.3} />)}
      {/* A chaminé caída e a haste do pistão. */}
      <g transform="translate(560 318) rotate(-8)">
        <path d={bar([0, 0], [30, 0], 3.4)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} />
        <path d={[8, 15, 22].map((x) => bar([x - 0.6, 0], [x + 0.6, 0], 3.9)).join('')} fill={METAL} stroke={INK} strokeWidth={0.4} />
        <ellipse cx={30} cy={0} rx={1.6} ry={3.6} fill={OIL} stroke={METAL_LIT} strokeWidth={0.5} />
      </g>
      <path d={bar([270, 322], [296, 318], 1.4)} fill={def.url('bio-rod')} stroke={INK} strokeWidth={0.5} />
      {[200, 380, 470].map((x, k) => <circle key={k} className="bio-steam" cx={x} cy={300} r={3} fill={SMOKE} style={vars({ '--d': `${-k * 1.3}s`, '--dx': '6px', '--dy': '-40px' })} />)}
      <Sparks at={[402, 304]} seed={9910} count={3} spread={6} />
      {/* Os estilhaços da nave que estavam cravados nele, soltos, e os cacos da lente da órbita. */}
      {LOOSE_SHARDS.map(([[x, y], turn], k) => (
        <path key={k} d={shardPath({ c: [0, 0], deg: 0, len: 16 - k * 2, from: 0 }).body} transform={`translate(${x} ${y}) rotate(${turn})`} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
      ))}
      {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${num(150 + k * 7)} ${num(318 + (k % 2) * 3)}l1.6 -1.2l1 1.6l-1.8 0.8Z`} fill="#1E2828" stroke={METAL_LIT} strokeWidth={0.3} />)}
    </svg>
  )
}

// O sopro, nos tons do fluido: o vapor gelado, o âmbar doente ou o vermelho, do de fora para o miolo.
const BREATH = [
  [['#9AB8B2', '#3E5A56', '#141E1E'], ['#D8F2EC', '#8FCFC2', '#3E5A56'], ['#FFFFFF', FLUIDS[0].core, FLUIDS[0].life]],
  [['#B8A878', '#5A4A26', '#1E180C'], ['#F2E6C2', '#D8B870', '#5A4A26'], ['#FFFFFF', FLUIDS[1].core, FLUIDS[1].life]],
  [['#B88A82', '#5A2A26', '#1E0C0C'], ['#F2CEC6', '#D8756C', '#5A2A26'], ['#FFFFFF', FLUIDS[2].core, FLUIDS[2].life]],
]

const lookOf = (n: number, wake = false): DragonLook => {
  const fluid = fluidOf(n)
  return {
    ...DRAGON,
    name: 'Dragão biomecânico',
    // Pesado de máquina: a passada é firme e baixa, e os dedos assentam devagar.
    step: { lift: 10, push: 0.3, reach: 1.25, toe: { settle: 1.4 } },
    skin: SKIN,
    far: FAR,
    belly: ['#3A4648', '#384446', '#344042', '#2E383A', '#252C2E'],
    membrane: ['#2A3030', '#283030', '#262C2C', '#222828', '#1C2020'],
    farMembrane: ['#161A1A', '#151919', '#141818', '#121515', '#0E1010'],
    eye: [fluid.core, fluid.life, fluid.deep],
    fire: BREATH[FLUIDS.indexOf(fluid)],
    ember: [fluid.core, fluid.life, fluid.deep],
    light: '#D6E6E2',
    hornless: true,
    nod: 1.8,
    // A asa de lá cai na faixa 2 (degrau 12) e a cauda na 3 (18), quando ele passa a se arrastar.
    detach: { farWing: 2, tail: 3 },
    crawl: 3,
    defs: <Defs n={n} />,
    scene: (s, speed) => <BiomechNave s={s} speed={speed} n={n} lure={n < LURE_STEPS ? n : undefined} wake={wake} />,
    mouth: (s, jaw) => <MouthCorner jaw={jaw} skin={SKIN[s]} field={SCALES.head} flesh={LIP_FLESH[s]} ink={INK} shine={METAL_LIT} wet={OIL_SHEEN} />,
    head: (s, jaw) => <Head n={n} s={s} jaw={jaw} />,
    jaw: (s) => <Jaw n={n} s={s} />,
    torso: (s) => <Torso n={n} s={s} />,
    neck: (s) => <Neck n={n} s={s} />,
    limb: (kind, s) => <Limb kind={kind} n={n} s={s} />,
    shin: (kind, k) => <Shin kind={kind} k={k} n={n} />,
    tail: (k, s) => <TailPiece k={k} s={s} n={n} />,
    wing: (id, far) => <Wing id={id} far={far} n={n} />,
    over: (s, event) => <Over n={n} event={event} s={s} />,
    ground: () => <Ground n={n} />,
  }
}

/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): ele está fundido à parede da nave, num nicho cujo
 * arco são duas colunas de vértebras, como um relevo: o esqueleto de costas para a parede, com a coluna, as costelas em
 * barril com o coração-bomba aceso por trás, as escápulas e a bacia; as asas de morcego abertas pela parede (úmero,
 * antebraço, polegar de garra e três dedos com a membrana nervurada); as patas de trás dobradas, com os dedos abertos na
 * laje; o pescoço, de vértebras sobre a traqueia sanfonada, sai do alto da coluna e desce até a cabeça deitada na laje;
 * a cauda corre pela laje e se enrola no pé do arco. Mangueiras descem do teto e entram no crânio, na boca, na escápula,
 * no alto da coluna e no joelho. Cada golpe é uma fase:
 *  0. adormecido e na sombra (o véu escuro por cima), de órbita apagada; a gaiola respira devagar, o fluido desce fraco
 *     e lento pelas mangueiras até ele, as veias que o prendem à pedra estão escuras e o óleo pinga das braçadeiras;
 *  1. a órbita acende e o véu se desfaz, as veias acendem, a parede racha e brilha pelas fendas, os tubos de órgão
 *     soltam vapor, os dedos das asas estremecem e cai pó do teto;
 *  2. as costelas se abrem no peito e a luz escapa entre elas em raios, o coração bate forte, a cabeça se ergue da laje
 *     bufando vapor, os dedos dos pés se fecham, as mangueiras retesam e faíscam nas entradas, o fluido desce aos borbotões e tudo
 *     treme.
 * Ao sair da isca (wake), em WAKE_MS, quatro atos:
 *  1. convulsão (0–0,9 s): a órbita se abre num clarão, o relevo inteiro estrebucha, o coração dispara em três batidas
 *     cada vez maiores, as costelas se escancaram, a cabeça se descola da laje e a parede racha do peito até o arco;
 *  2. ruptura (0,7–1,7 s): as mangueiras arrebentam uma a uma, fora de ordem (a ponta de cima recua jorrando, a de
 *     baixo despenca girando), o peito explode em luz e onda e a parede voa em lascas, mostrando atrás o nicho vazio do
 *     cenário (BiomechNave, wake);
 *  3. montagem (1,2–3,6 s): uma a uma, as partes do relevo se arrancam e voam em arco até a parte delas no corpo (ver
 *     MORPH); cada uma, ao chegar, se solda num clarão, solta vapor e dá lugar à parte do corpo, que surge ali;
 *  4. rugido (3,7–5,3 s): ele ergue a cabeça e abre as asas num urro que treme a nave, com o bafo e as ondas saindo
 *     da boca e o entulho caindo do teto; o nicho vazio some por último.
 * Curado de volta (sleep), a parede se refaz em volta dele.
 */
const WAKE_MS = 5300
type Entry = 'still' | 'wake' | 'sleep'

// O nicho: as duas colunas de vértebras do arco, da base ao fecho.
const ARCH_L: Pt[] = [[226, 306], [208, 180], [272, 64], [388, 30]]
const ARCH_R: Pt[] = [[552, 306], [572, 180], [504, 64], [388, 30]]
const NICHE = `M226 306C208 180 272 64 388 30C504 64 572 180 552 306Z`
/*
 * O esqueleto em relevo, de costas para a parede e simétrico no eixo do nicho: só o lado esquerdo tem coordenadas, e o
 * direito é ele espelhado (MIRROR).
 */
const AXIS = 389
const MIRROR = `matrix(-1 0 0 1 ${2 * AXIS} 0)`
const mirror = ([x, y]: Pt): Pt => [2 * AXIS - x, y]
const CHEST: Pt = [AXIS, 176]
// Osso de a até b, arqueado bow no meio: úmero, fêmur, dedo.
const limb = (a: Pt, b: Pt, bow: Pt = [0, 0]): Pt[] => [a, add(mid(a, b, 0.33), bow), add(mid(a, b, 0.66), bow), b]
const beside = (c: Pt[], d: Pt) => c.map((p) => add(p, d))
// A coluna vista de costas: onze vértebras (as nove de cima com o processo transverso largo, onde nascem as costelas).
const VERTEBRAE = Array.from({ length: 11 }, (_, k): [Pt, number] => [[AXIS, 100 + k * 14], k < 9 ? 11 : 8])
const backbone = ([x, y]: Pt, w: number) =>
  `M${x - 4} ${y - 5}Q${x} ${y - 6.6} ${x + 4} ${y - 5}L${x + 5} ${y - 1.5}L${x + w} ${y + 1}L${num(x + w - 1.4)} ${num(y + 3.2)}L${x + 5} ${num(y + 2.4)}L${x + 4} ${y + 5}Q${x} ${num(y + 6.2)} ${x - 4} ${y + 5}L${x - 5} ${num(y + 2.4)}L${num(x - w + 1.4)} ${num(y + 3.2)}L${x - w} ${y + 1}L${x - 5} ${y - 1.5}Z`
// Oito costelas de cada lado, das vértebras 1 a 8: saem da ponta do processo, abrem em barril e voltam para dentro.
const RIB_WIDTH = [34, 46, 54, 58, 58, 54, 44, 32]
const RIB_DROP = [28, 34, 38, 40, 40, 36, 28, 18]
const WALL_RIBS = RIB_WIDTH.map((w, k): Pt[] => {
  const y = 114 + k * 14
  return [[AXIS - 9, y], [AXIS - w * 0.75, y - 12], [AXIS - w - 8, y + RIB_DROP[k] * 0.45], [AXIS - w + 4, y + RIB_DROP[k]]]
})
// As artérias de metal que descem dos dois lados da coluna, por trás das costelas, e o coração-bomba entre elas.
const AORTA: Pt[] = [[379, 104], [368, 150], [371, 204], [380, 244]]
const HEART_RINGS = [-0.6, -0.3, 0, 0.3, 0.6].map((j) => `M${AXIS - 21} ${num(184 + j * 30)}Q${AXIS} ${num(190 + j * 30)} ${AXIS + 21} ${num(184 + j * 30)}`).join('')
const SCAPULA = 'M376 108Q362 100 346 106Q342 122 352 142Q362 142 372 126Z'
const SCAPULA_RIDGE = 'M371 111Q358 116 347 108'
const SCAPULA_HOLES: Pt[] = [[360, 122], [356, 132]]
// A bacia: o sacro no eixo, com os furos, e a asa do ílio de cada lado, com o encaixe do fêmur.
const SACRUM = 'M379 246L399 246L395 268Q389 276 383 268Z'
const SACRUM_HOLES: Pt[] = [[385, 252], [393, 252], [386, 260], [392, 260]]
const ILIUM = 'M382 246Q362 230 342 238Q340 256 356 268Q372 268 382 258Z'
const ILIUM_RIDGE = 'M378 246Q362 236 346 242'
/*
 * A asa aberta pela parede, como a de um morcego: o úmero do ombro ao cotovelo, o rádio e a ulna até o punho, o polegar
 * de garra para cima e três dedos longos em leque, com a membrana nervurada entre eles e até o flanco.
 */
const SHOULDER: Pt = [342, 114]
const ELBOW: Pt = [300, 136]
const WRIST: Pt = [270, 92]
const THUMB: Pt = [286, 68]
const WING_TIPS: Pt[] = [[244, 46], [216, 128], [224, 208]]
const FLANK: Pt = [350, 240]
const scallop = (a: Pt, b: Pt) => `Q${pt(mid(mid(a, b), WRIST, 0.24))} ${pt(b)}`
const MEMBRANE = `M${pt(WRIST)}L${pt(WING_TIPS[0])}${scallop(WING_TIPS[0], WING_TIPS[1])}${scallop(WING_TIPS[1], WING_TIPS[2])}${scallop(WING_TIPS[2], FLANK)}L${pt(ELBOW)}Z`
const MEMBRANE_VEINS = [
  ...[mid(WING_TIPS[0], WING_TIPS[1]), mid(WING_TIPS[1], WING_TIPS[2])].map((p) => `M${pt(WRIST)}Q${pt(add(mid(WRIST, p), [4, 4]))} ${pt(mid(p, WRIST, 0.12))}`),
  ...[0.25, 0.5, 0.75].map((u) => [mid(ELBOW, WRIST, u * 0.8), mid(WING_TIPS[2], FLANK, 0.2 + u * 0.7)]).map(([a, b]) => `M${pt(a)}Q${pt(add(mid(a, b), [-6, 2]))} ${pt(mid(b, a, 0.08))}`),
].join('')
const fingerBone = (tip: Pt) => limb(WRIST, tip, [-3, -2])
const WING_BONES: [Pt[], number, number][] = [
  [limb(SHOULDER, ELBOW, [0, 4]), 4.4, 3.2],
  [limb(ELBOW, WRIST), 3.2, 2.4],
  [beside(limb(ELBOW, WRIST), [3, -2.2]), 1.6, 1.2],
  [limb(WRIST, THUMB), 2.4, 1.4],
]
const claw = ([x, y]: Pt, [dx, dy]: Pt) => `M${pt([x - dy * 1.4, y + dx * 1.4])}Q${pt([x + dx * 5, y + dy * 5])} ${pt([x + dx * 5 + dy * 2, y + dy * 5 - dx * 2])}Q${pt([x + dx * 2, y + dy * 2])} ${pt([x + dy * 1.4, y - dx * 1.4])}Z`
// O pescoço: as vértebras sobre a traqueia sanfonada, saindo do alto da coluna para a esquerda e descendo até a nuca.
const WALL_NECK: Pt[][] = [[[389, 96], [366, 84], [330, 94], [318, 132]], [[318, 132], [304, 172], [280, 226], [294, 264]]]
// As patas de trás dobradas como as de um sapo: fêmur, joelho, tíbia e fíbula, tornozelo e os dedos abertos na laje.
const HIP: Pt = [360, 258]
const KNEE: Pt = [324, 222]
const ANKLE: Pt = [326, 290]
const TOES: Pt[] = [[304, 304], [314, 307], [328, 307]]
const LEG_BONES: [Pt[], number, number][] = [
  [limb(HIP, KNEE, [2, 4]), 4, 3],
  [limb(KNEE, ANKLE, [-3, 0]), 3.2, 2.4],
  [beside(limb(KNEE, ANKLE, [-3, 0]), [-4.4, 0]), 1.6, 1.2],
]
const toeOf = (tip: Pt): Pt[] => [ANKLE, mid(ANKLE, tip, 0.4), add(mid(ANKLE, tip, 0.75), [0, -3]), tip]
// A cauda: sai do sacro, corre pela laje para a direita e se enrola no pé do arco.
const WALL_TAIL: Pt[][] = [[[392, 270], [420, 300], [492, 306], [540, 296]], [[540, 296], [588, 286], [606, 240], [578, 224]]]
// A cabeça deitada na laje, nas coordenadas do DragonHead.
const HEAD_AT = 'translate(176 300) scale(.8) translate(-140 -136)'
const lure = ([x, y]: Pt): Pt => [176 + (x - 140) * 0.8, 300 + (y - 136) * 0.8]
// Mangueiras do teto: no crânio, na boca, na escápula, no alto da coluna e no joelho.
const CEILING: Tube[] = [
  { c: [[300, -10], [298, 120], [250, 150], lure([248, 70])], r: 4, clamps: [0.3] },
  { c: [[332, -10], [344, 150], [294, 190], lure([276, 82])], r: 3.4, clamps: [0.45] },
  { c: [[196, -10], [170, 170], [206, 232], lure([206, 120])], r: 3.2, clamps: [0.25, 0.6] },
  { c: [[470, -10], [476, 60], [436, 84], [420, 114]], r: 3.6, clamps: [0.4] },
  { c: [[352, -10], [346, 50], [392, 56], [389, 92]], r: 3, clamps: [0.5] },
  { c: [[620, -10], [600, 120], [506, 150], [458, 214]], r: 3.4, clamps: [0.3, 0.65] },
]
// Onde cada mangueira arrebenta ao acordar: a ponta de cima fica até ali e a de baixo despenca girando.
const SNAP = 0.55
const SNAP_TURN = [-40, 30, -60, 50, -20, 70]
// Quando cada uma arrebenta (s), fora de ordem.
const SNAP_AT = [0.72, 0.9, 0.8, 0.98, 0.76, 1.06]
// As rachaduras que correm do peito até o arco na convulsão: a ponta e quando começa (s).
const RUPTURE = ([[[300, 70], 0.3], [[476, 64], 0.38], [[228, 176], 0.26], [[552, 184], 0.34], [[262, 296], 0.42], [[516, 298], 0.3], [[388, 36], 0.22]] as [Pt, number][])
  .map(([end, d], k): [string, number] => [crack(mid(CHEST, end, 0.15), end, 7, 10, 10800 + k * 13), d])
// A boca dele já de pé, de onde saem o bafo e as ondas do rugido.
const ROAR_AT: Pt = [150, 104]
// O que o rugido solta do teto: x, queda, desvio, giro, atraso depois do rugido (s) e tamanho.
const RUBBLE = Array.from({ length: 16 }, (_, k) => [140 + noise(k + 10940) * 520, 220 + noise(k + 10950) * 90, (noise(k + 10960) - 0.5) * 30, (noise(k + 10970) - 0.5) * 400, noise(k + 10980) * 0.5, 2 + noise(k + 10990) * 2.4])
// Tubos de órgão dos dois lados do nicho: x, altura, raio.
const PIPES: [number, number, number][] = [[150, 170, 7], [166, 214, 8], [184, 150, 6], [200, 196, 7], [578, 200, 7], [594, 160, 8], [612, 222, 7], [628, 140, 6]]
// Fendas na parede: na fase 1 e, mais compridas, na 2.
const FISSURES = [[[300, 120], [338, 168]], [[476, 108], [442, 160]], [[262, 236], [300, 256]], [[520, 230], [488, 270]]].map(([a, b], k) => crack(a as Pt, b as Pt, 5, 8, 9950 + k * 11)).join('')
const FISSURES_WIDE = [[[284, 90], [244, 150]], [[500, 84], [536, 150]], [[240, 268], [272, 214]], [[540, 268], [520, 210]], [[388, 40], [372, 96]]].map(([a, b], k) => crack(a as Pt, b as Pt, 6, 9, 9990 + k * 11)).join('')
const SHARDS_OUT = Array.from({ length: 48 }, (_, k) => {
  const [x, y] = [250 + noise(k + 9960) * 290, 60 + noise(k + 9970) * 230]
  return [x, y, (x - CHEST[0]) * (0.9 + noise(k + 9980)), (y - CHEST[1]) * 0.6 + 110 + noise(k + 9990) * 60, (noise(k + 10000) - 0.5) * 540, 3 + noise(k + 10010) * 6]
})
const SPRAY = Array.from({ length: 30 }, (_, k) => {
  const tube = CEILING[k % CEILING.length]
  const [x, y] = at(tube.c, SNAP + (noise(k + 10020) - 0.5) * 0.1)
  return [x, y, (noise(k + 10030) - 0.5) * 120, 60 + noise(k + 10040) * 120]
})
/*
 * As veias que o prendem à parede: saem do peito e das asas em curvas que se ramificam pela pedra do nicho, escuras na
 * fase 0 e acesas pelo fluido nas outras, pulsando cada uma no seu tempo.
 */
const VEINS = Array.from({ length: 10 }, (_, k) => {
  const a = Math.PI * (0.05 + (k / 9) * 0.9) + (k % 2 ? Math.PI : 0) + (noise(10700 + k) - 0.5) * 0.4
  const reach = 90 + noise(10710 + k) * 70
  const end = add(CHEST, [Math.cos(a) * reach * 1.4, Math.sin(a) * reach * 0.9])
  const bend: Pt = [(noise(10720 + k) - 0.5) * 50, (noise(10730 + k) - 0.5) * 40]
  const main = `M${pt(CHEST)}C${pt(add(mid(CHEST, end, 0.3), bend))} ${pt(add(mid(CHEST, end, 0.7), [-bend[0], bend[1] * 0.5]))} ${pt(end)}`
  const fork = mid(CHEST, end, 0.6)
  return `${main}M${pt(fork)}q${num(bend[1] * 0.6)} ${num(-bend[0] * 0.4)} ${num(Math.cos(a + 0.6) * 30)} ${num(Math.sin(a + 0.6) * 24)}`
})
// Os raios de luz que escapam entre as costelas abertas na fase 2: cunhas saindo do peito.
const RAYS = [-0.6, -0.25, 0.1, 0.45, 2.7, 3.05, 3.4].map((a) => `M${pt(add(CHEST, [Math.cos(a) * 20, Math.sin(a) * 26]))}L${pt(add(CHEST, [Math.cos(a - 0.07) * 150, Math.sin(a - 0.07) * 120]))}L${pt(add(CHEST, [Math.cos(a + 0.07) * 150, Math.sin(a + 0.07) * 120]))}Z`).join('')
// O friso da frente da laje: vértebras deitadas em fila, entalhadas na pedra.
const SLAB_FRIEZE = samples(30).slice(1, -1).map((u) => 124 + u * 520).map((x) => `M${num(x - 6)} 318Q${num(x)} 314.6 ${num(x + 6)} 318Q${num(x)} 321.4 ${num(x - 6)} 318ZM${num(x)} 315.6v-3.4`).join('')
// As narinas da cabeça deitada, de onde sai o vapor na fase 2.
const NOSTRIL = lure([150, 97])
// Pó que cai do teto nas fases 1 e 2: x, atraso e tamanho.
const DUST = Array.from({ length: 14 }, (_, k): [number, number, number] => [180 + noise(k + 10300) * 420, noise(k + 10310) * 4, 0.6 + noise(k + 10320) * 1.2])
/*
 * A montagem, ao acordar, uma parte depois da outra, cada uma saindo em start e chegando em start + dur (STAGE e
 * FLIGHT_CSS passam os tempos ao CSS): o tronco, a cauda, as patas (a da esquerda vai às da frente, a da direita às de
 * trás), o pescoço com a cabeça e, por último, as asas.
 *  - A gaiola e a cauda do relevo se arrancam e voam em arco (passando por arc, a meio caminho; o ponto o vai para at),
 *    crescendo e girando, até o núcleo aceso no peito, de onde o tronco e a cauda do corpo crescem (bio-grow).
 *  - As patas e as asas do corpo surgem por cima das do relevo, ainda na parede, e são elas que voam até o lugar delas
 *    (ver FLIGHTS); para elas, at é a raiz da parte do corpo.
 *  - O pescoço e a cabeça do relevo se apagam na parede enquanto os do corpo se erguem da base do pescoço.
 * Cada uma, menos o pescoço e a cabeça, vem puxada por um tendão de fluido que sai do núcleo.
 */
type Morph = { o: Pt; at: Pt; scale: number; turn: number; arc: Pt; start: number; dur: number }
const MORPH = {
  chest: { o: CHEST, at: [430, 212], scale: 1.15, turn: -75, arc: [0, -12], start: 1.2, dur: 1 },
  tail: { o: [392, 270], at: [522, 222], scale: 1, turn: -10, arc: [10, -30], start: 1.45, dur: 0.95 },
  leg0: { o: HIP, at: [356, 190], scale: 1, turn: 0, arc: [-10, -30], start: 1.65, dur: 0.95 },
  leg1: { o: mirror(HIP), at: [488, 198], scale: 1, turn: 0, arc: [20, -30], start: 1.8, dur: 0.95 },
  neck: { o: [AXIS, 96], at: [345, 195], scale: 0.65, turn: 103, arc: [-30, -20], start: 2, dur: 1 },
  head: { o: lure([220, 95]), at: [202, 85], scale: 0.9, turn: -7, arc: [-20, -40], start: 2, dur: 1 },
  wing0: { o: SHOULDER, at: [392, 160], scale: 1, turn: 0, arc: [0, -50], start: 2.35, dur: 1.1 },
  wing1: { o: mirror(SHOULDER), at: [374, 166], scale: 1, turn: 0, arc: [10, -44], start: 2.45, dur: 1.1 },
} satisfies Record<string, Morph>
type Part = keyof typeof MORPH
const morph = ({ o, at: [x, y], scale, turn, arc, start, dur }: Morph) =>
  vars({ '--ox': `${num(o[0])}px`, '--oy': `${num(o[1])}px`, '--mx': `${num(x - o[0])}px`, '--my': `${num(y - o[1])}px`, '--ax': `${arc[0]}px`, '--ay': `${arc[1]}px`, '--ms': scale, '--mr': `${turn}deg`, '--md': `${start}s`, '--mt': `${dur}s` })
const arrival = (part: Part) => MORPH[part].start + MORPH[part].dur
// O núcleo de luz no peito do corpo, de onde saem os tendões de fluido que puxam cada parte até ele na montagem.
const NUCLEUS: Pt = MORPH.chest.at
const angleTo = ([x, y]: Pt) => (Math.atan2(y - NUCLEUS[1], x - NUCLEUS[0]) * 180) / Math.PI
/*
 * Cada tendão vai do núcleo ao pivô da parte em voo: um traço de comprimento 1 girado e esticado (rotate, scale) para
 * seguir o pivô nos mesmos quadros-chave de bio-tear (0, 15, 55 e 100%), com o ângulo desenrolado para não dar a volta.
 */
const tendon = ({ o, at: dest, arc }: Morph) => {
  const keys: Pt[] = [o, add(o, [0, -6]), add(mid(o, dest, 0.55), arc), dest]
  let turn = angleTo(o)
  const turns = keys.map((p) => (turn += ((angleTo(p) - turn + 540) % 360) - 180))
  return { ...vars(Object.fromEntries(keys.flatMap((p, k) => [[`--r${k}`, `${num(turns[k])}deg`], [`--l${k}`, num(Math.max(dist(p, NUCLEUS), 1))]]))), transformOrigin: origin(NUCLEUS) }
}
// O vapor que sobe de cada parte do corpo quando a do relevo chega nela, cobrindo a troca: centro, raio e quando sobe (s).
const VEIL = ([['chest', [[330, 240], [380, 214], [430, 236], [480, 226]]], ['tail', [[530, 232], [580, 246], [630, 250]]], ['leg0', [[310, 292], [350, 262]]], ['leg1', [[450, 294], [494, 262]]], ['neck', [[292, 206], [262, 150]]], ['head', [[190, 104], [236, 96]]], ['wing0', [[400, 120], [460, 100]]], ['wing1', [[520, 110], [570, 130]]]] as [Part, Pt[]][])
  .flatMap(([part, pts]) => pts.map((p): [Pt, number] => [p, arrival(part) - 0.2]))
  .map(([[x, y], d], k): [number, number, number, number] => [x + (noise(10900 + k) - 0.5) * 16, y + (noise(10910 + k) - 0.5) * 12, 34 + noise(10920 + k) * 20, d + noise(10930 + k) * 0.1])
// As juntas onde cada parte se solda ao corpo ao chegar, num clarão do fluido.
const WELDS = ([['tail', [522, 222]], ['leg0', MORPH.leg0.at], ['leg1', MORPH.leg1.at], ['neck', [345, 195]], ['head', [262, 118]], ['wing0', MORPH.wing0.at], ['wing1', MORPH.wing1.at]] as [Part, Pt][]).map(([part, p]): [Pt, number] => [p, arrival(part)])
// Onde as patas assentam ao chegar, levantando poeira.
const STOMP: [Pt, number][] = [[[316, 306], arrival('leg0')], [[462, 306], arrival('leg1')]]
/*
 * As partes do corpo que voam (bio-fly, no index.css), cada uma pelo seletor dela no corpo: a parte do relevo de onde
 * sai, a raiz dela no corpo (na tela; ROOT_X a leva para o desenho do corpo) e a pose em que surge sobre a do relevo,
 * [escala x, escala y, giro], de onde voa pelo arco do tendão até a raiz, desvirando e passando um pouco do ponto. A asa
 * de trás vai na asa esquerda do relevo e vira do avesso (escala x negativa); as patas surgem encolhidas e dobradas como
 * as do relevo. O pescoço não voa: surge abaixado, com a cabeça sobre a do relevo, deitada na laje, e se ergue em torno
 * da base (o é a própria raiz).
 */
const FLIGHTS: [string, Part, Pt, [number, number, number], Pt?][] = [
  ['.dragon-wing:not(:has(> .dragon-wing-balance))', 'wing0', MORPH.wing0.at, [-0.66, 0.66, -55]],
  ['.dragon-wing:has(> .dragon-wing-balance)', 'wing1', MORPH.wing1.at, [0.66, 0.66, 55]],
  ['.dragon-leg.front.far', 'leg0', [368, 189], [0.6, 0.6, 60]],
  ['.dragon-leg.front.near', 'leg0', [344, 192], [0.6, 0.6, 60]],
  ['.dragon-leg.hind.far', 'leg1', [504, 196], [0.6, 0.6, -60]],
  ['.dragon-leg.hind.near', 'leg1', [472, 200], [0.6, 0.6, -60]],
  ['g.dragon-glide:has(> g.dragon-head)', 'neck', [360, 232], [0.7, 0.7, -55], [360, 232]],
]
// O corpo é desenhado 24 para a esquerda (o translate(-24 0) do Dragon): somado a um ponto da tela, dá o do desenho.
const ROOT_X = 24
const FLIGHT_CSS = [
  ...FLIGHTS.map(([selector, part, root, [sx, sy, turn], o = MORPH[part].o]) => {
    const { arc, start, dur } = MORPH[part]
    const [x0, y0] = [o[0] - root[0], o[1] - root[1]]
    const [x1, y1] = add(mid([x0, y0], [0, 0], 0.55), arc)
    return `.bio-lair.wake ${selector} { transform-origin: ${root[0] + ROOT_X}px ${root[1]}px; --f-from: ${num(x0)}px ${num(y0)}px; --f-lift: ${num(x0)}px ${num(y0 - 8)}px; --f-mid: ${num(x1)}px ${num(y1)}px; --f-scale: ${sx} ${sy}; --f-turn: ${turn}deg; --f-start: ${start}s; --f-dur: ${dur}s; }`
  }),
  `.bio-lair.wake .dragon-hip-balance > g.dragon-glide:not(:has(.dragon-wing, .dragon-head, .dragon-leg)) { transform-origin: ${NUCLEUS[0] + ROOT_X}px ${NUCLEUS[1]}px; }`,
].join('\n')
// Quando ele ruge, logo depois de a última asa chegar.
const ROAR = arrival('wing1') + 0.1
/*
 * Os tempos da montagem e do rugido para o CSS (.bio-lair.wake), que os herda: o começo da montagem, quando assenta
 * cada parte do corpo (um pouco antes da chegada), o rugido e o fim do despertar.
 */
const STAGE = vars({
  '--assemble': `${MORPH.chest.start}s`,
  '--show-body': `${num(arrival('chest') - 0.15)}s`,
  '--show-front': `${num(arrival('leg0') - 0.15)}s`,
  '--show-hind': `${num(arrival('leg1') - 0.15)}s`,
  '--show-neck': `${num(arrival('neck') - 0.15)}s`,
  '--show-wings': `${num(arrival('wing0') - 0.15)}s`,
  '--roar': `${num(ROAR)}s`,
  '--wake': `${WAKE_MS}ms`,
})

function Wall({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const scope = useScope()
  const def = scoped(scope)
  const look = useMemo(() => lookOf(0), [])
  const label = ['adormecido, de órbita apagada', 'acordando, com a órbita acesa e a parede rachando', 'com o peito se abrindo e a cabeça se erguendo da laje'][phase]
  const waking = entry === 'wake'
  const strain = phase === 2 ? 'bio-strain hard' : phase === 1 ? 'bio-strain' : undefined
  return (
    <DefsScope.Provider value={scope}>
      <svg className={`dragon bio-wall bio-${entry} phase-${phase}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão biomecânico fundido na parede da nave, ${label}, com ${hp} de ${max} pontos de vida`}>
        <defs>
          <HeadDefs look={look} />
          <linearGradient id={def.id('wall-niche')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0A0E0E" />
            <stop offset=".6" stopColor="#1A2222" />
            <stop offset="1" stopColor="#0A0C0C" />
          </linearGradient>
          <radialGradient id={def.id('wall-heart')}>
            <stop offset="0" stopColor={LIFE_CORE} stopOpacity={0.9} />
            <stop offset=".3" stopColor={LIFE} stopOpacity={0.5} />
            <stop offset="1" stopColor={LIFE_DEEP} stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('wall-pipe')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#161A1A" />
            <stop offset=".35" stopColor="#7E8886" />
            <stop offset=".55" stopColor="#3A4242" />
            <stop offset="1" stopColor="#0A0C0C" />
          </linearGradient>
          <linearGradient id={def.id('wall-ledge')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6E7876" />
            <stop offset=".25" stopColor="#2E3434" />
            <stop offset="1" stopColor="#0A0C0C" />
          </linearGradient>
          <radialGradient id={def.id('wall-flash')}>
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset=".3" stopColor={LIFE} stopOpacity={0.8} />
            <stop offset="1" stopColor={LIFE_DEEP} stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('wall-steam')}>
            <stop offset="0" stopColor="#C6D4D0" stopOpacity={0.75} />
            <stop offset=".45" stopColor="#8A9C98" stopOpacity={0.5} />
            <stop offset=".8" stopColor="#4E5C5A" stopOpacity={0.18} />
            <stop offset="1" stopColor="#3A4646" stopOpacity={0} />
          </radialGradient>
        </defs>
        <Defs />
        <g className="bio-shake">
          {/* Tubos de órgão dos lados, com a sanfona e o bocal soltando vapor a partir da fase 1. */}
          {PIPES.map(([x, h, r], k) => (
            <g key={k}>
              <path d={`M${x - r} 306V${306 - h}h${r * 2}V306Z`} fill={def.url('wall-pipe')} stroke={INK} strokeWidth={0.7} />
              <path d={samples(Math.round(h / 9)).slice(1, -1).map((u) => `M${x - r} ${num(306 - h * u)}q${r} 2 ${r * 2} 0`).join('')} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.6} />
              <ellipse cx={x} cy={306 - h} rx={r} ry={2.2} fill={INK} stroke="#8A9492" strokeWidth={0.6} />
              {phase > 0 && [0, 1].map((j) => <circle key={j} className="bio-steam" cx={x} cy={306 - h} r={3} fill="#A8B6B2" opacity={0.4} style={vars({ '--d': `${num(-noise(k * 3 + j + 10050) * 3)}s`, '--dx': '4px', '--dy': '-34px' })} />)}
            </g>
          ))}
          {/* O nicho, o arco de vértebras e o fecho com a carranca. */}
          <path d={NICHE} fill={def.url('wall-niche')} />
          <Spine c={ARCH_L} n={14} h={12} s={10} lean={0.5} out={1} tone="bio-bone-dark" />
          <Spine c={ARCH_R} n={14} h={12} s={10} lean={0.5} out={-1} tone="bio-bone-dark" />
          <circle cx={388} cy={32} r={11} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.8} />
          <path d="M381 30q3.5 -6 7 0q3.5 -6 7 0M383 36h10" fill="none" stroke={INK} strokeWidth={1.4} />
          {phase > 0 && (
            <g className={entry === 'still' ? 'bio-crack-in' : undefined}>
              <path d={phase === 2 ? `${FISSURES}${FISSURES_WIDE}` : FISSURES} fill="none" stroke={INK} strokeWidth={2.6} />
              <path d={phase === 2 ? `${FISSURES}${FISSURES_WIDE}` : FISSURES} fill="none" stroke={LIFE} strokeWidth={1.1} opacity={0.8} />
            </g>
          )}
          {waking && RUPTURE.map(([d, delay], k) => (
            <g key={k} className="bio-rupture" style={vars({ '--d': `${delay}s` })}>
              <path d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={3.4} />
              <path d={d} pathLength={1} fill="none" stroke={LIFE_CORE} strokeWidth={1.3} />
            </g>
          ))}
          {/* As veias que o prendem à pedra, acesas a partir da fase 1. */}
          {VEINS.map((d, k) => (
            <g key={k}>
              <path d={d} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" opacity={0.7} />
              <path d={d} fill="none" stroke="#2E3634" strokeWidth={2} strokeLinecap="round" />
              {phase > 0 && <path className="bio-flow" d={d} fill="none" stroke={LIFE} strokeWidth={0.8} strokeLinecap="round" opacity={phase === 2 ? 0.8 : 0.45} style={vars({ '--d': `${num(-noise(10740 + k) * 2.8)}s` })} />}
            </g>
          ))}
          {phase === 2 && <path className="bio-pulse" d={RAYS} fill={def.url('wall-heart')} opacity={0.35} />}
          {/* A laje diante do nicho, com a sanfona e o óleo empoçado. */}
          <path d="M120 300H640L652 330H108Z" fill={def.url('wall-ledge')} />
          <path d={samples(26).slice(1, -1).map((u) => `M${num(120 + u * 520)} 301q-2 14 ${num(-6 + u * 12)} 28`).join('')} fill="none" stroke={INK} strokeWidth={1} opacity={0.6} />
          <ellipse cx={262} cy={312} rx={70} ry={6} fill={def.url('bio-oil')} />
          <ellipse cx={244} cy={311} rx={26} ry={1.2} fill={OIL_SHEEN} opacity={0.3} />
          <path d={SLAB_FRIEZE} fill="none" stroke={INK} strokeWidth={1} opacity={0.55} />
          <path d={SLAB_FRIEZE} fill="none" stroke="#7E8886" strokeWidth={0.4} opacity={0.3} transform="translate(-0.6 -0.6)" />
        </g>

        {/* O relevo dele: cada parte num grupo que se arranca da parede ao acordar (bio-part); o lado direito é o espelho. */}
        <g className={waking ? 'bio-convulse' : undefined}>
          {[0, 1].map((side) => (
            <g key={side} className="bio-part shed" style={morph(MORPH[side ? 'wing1' : 'wing0'])}>
              <g transform={side ? MIRROR : undefined}>
                <path d={MEMBRANE} fill="#1A2020" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
                <path d={MEMBRANE_VEINS} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.7} />
                <path d={MEMBRANE_VEINS} fill="none" stroke="#6E7A78" strokeWidth={0.5} opacity={0.35} transform="translate(0 -1.2)" />
                {WING_TIPS.map((tip, k) => (
                  <g key={k} className={phase > 0 && !waking ? 'bio-twitch' : undefined} style={vars({ '--d': `${num(-k * 0.7 - side * 1.3)}s`, transformOrigin: origin(WRIST) })}>
                    <path d={ribbon(fingerBone(tip), 2.6, 1)} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
                    {[0.42, 0.74].map((u) => <circle key={u} cx={at(fingerBone(tip), u)[0]} cy={at(fingerBone(tip), u)[1]} r={2.8 - u * 1.4} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />)}
                  </g>
                ))}
                {WING_BONES.map(([c, w0, w1], k) => <path key={k} d={ribbon(c, w0, w1)} fill={def.url(k === 2 ? 'bio-bone-dark' : 'bio-bone')} stroke={INK} strokeWidth={0.6} />)}
                <path d={claw(THUMB, [0.55, -0.83])} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.5} />
                {([[SHOULDER, 5.6], [ELBOW, 4.4], [WRIST, 4]] as [Pt, number][]).map(([[x, y], r], k) => (
                  <g key={k}>
                    <circle cx={x} cy={y} r={r} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                    <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill={METAL_LIT} opacity={0.3} />
                  </g>
                ))}
              </g>
            </g>
          ))}
          {/* A cauda, por baixo da bacia e das patas: a bainha afinando, com as vértebras por cima. */}
          <g className="bio-part" style={morph(MORPH.tail)}>
            {WALL_TAIL.map((c, k) => (
              <g key={k}>
                <path d={ribbon(c, k ? 6 : 9, k ? 1.6 : 6)} fill={SKIN[0]} stroke={INK} strokeWidth={0.8} />
                <path d={ribbon(c, k ? 6 : 9, k ? 1.6 : 6)} fill={def.url('bio-body')} opacity={0.7} />
                <Spine c={c} n={k ? 7 : 9} h={k ? 4 : 6} s={k ? 5 : 8} lean={0.6} out={-1} t1={k ? 0.9 : 1} />
              </g>
            ))}
          </g>
          {/* O tronco: as artérias e o coração-bomba aceso por trás, a coluna, as costelas que respiram e se abrem na fase 2, as escápulas e a bacia. */}
          <g className="bio-part" style={morph(MORPH.chest)}>
            <ellipse className={waking ? 'bio-surge' : phase === 2 ? 'bio-beat' : 'bio-pulse'} cx={CHEST[0]} cy={CHEST[1] + 10} rx={40 + phase * 10} ry={56 + phase * 8} fill={def.url('wall-heart')} opacity={[0.2, 0.5, 0.9][phase]} />
            <g className="bio-breathe" style={vars({ '--t': `${[5, 3, 1.2][phase]}s`, transformOrigin: origin(CHEST) })}>
              {[0, 1].map((side) => <g key={side} transform={side ? MIRROR : undefined}><Hose tube={{ c: AORTA, r: 2.6 }} n={phase ? 0 : STEPS - 1} seed={10760 + side} /></g>)}
              <ellipse cx={AXIS} cy={184} rx={22} ry={30} fill={UNDERSIDE} stroke={INK} strokeWidth={0.8} />
              <path d={HEART_RINGS} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.8} />
              <path d={HEART_RINGS} fill="none" stroke={LIFE} strokeWidth={0.6} opacity={[0.15, 0.5, 0.9][phase]} transform="translate(0 -1.2)" />
              {[0, 1].map((side) => (
                <g key={side} transform={side ? MIRROR : undefined}>
                  {WALL_RIBS.map((c, k) => (
                    <g key={k} transform={phase === 2 ? `rotate(${9 - k} ${pt(c[0])})` : undefined}>
                      <g className={waking ? 'bio-splay' : undefined} style={vars({ '--a': `${10 - k}deg`, transformOrigin: origin(c[0]) })}>
                        <path d={ribbon(c, 3, 1.4)} fill={INK} opacity={0.5} transform="translate(1.2 1.6)" />
                        <path d={ribbon(c, 2.8, 1.2)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                        <path d={lineAlong(c, 1, 0.1, 0.8)} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
                      </g>
                    </g>
                  ))}
                  <path d={SCAPULA} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.7} opacity={0.92} />
                  {SCAPULA_HOLES.map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx={2.2 - k * 0.5} ry={1.4 - k * 0.3} fill={INK} />)}
                  <path d={SCAPULA_RIDGE} fill="none" stroke={INK} strokeWidth={1.6} />
                  <path d={SCAPULA_RIDGE} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} transform="translate(0 -1)" />
                  <path d={ILIUM} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.7} />
                  <path d={ILIUM_RIDGE} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
                  <circle cx={HIP[0]} cy={HIP[1]} r={5} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} />
                </g>
              ))}
              {VERTEBRAE.map(([p, w], k) => (
                <g key={k}>
                  <ellipse cx={p[0]} cy={p[1] + 7} rx={3.6} ry={1.3} fill={UNDERSIDE} />
                  {phase > 0 && <ellipse className="bio-pulse" cx={p[0]} cy={p[1] + 7} rx={3} ry={0.8} fill={LIFE} opacity={0.7} style={vars({ '--d': `${-k * 0.15}s` })} />}
                  <path d={backbone(p, w)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.55} strokeLinejoin="round" />
                  <ellipse cx={p[0]} cy={p[1] - 0.6} rx={2} ry={3.4} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
                </g>
              ))}
              <path d={SACRUM} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
              {SACRUM_HOLES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.5} fill={INK} />)}
            </g>
            {/* O miolo do coração, que acende sobre os ossos a cada batida do despertar. */}
            {waking && <circle className="bio-core" cx={AXIS} cy={186} r={14} fill={def.url('wall-flash')} />}
          </g>
          {/* As patas de trás dobradas, com os dedos abertos na laje, que se fecham na fase 2; cada uma vai a uma pata do corpo. */}
          {[0, 1].map((side) => (
            <g key={side} className="bio-part shed" style={morph(MORPH[side ? 'leg1' : 'leg0'])}>
              <g transform={side ? MIRROR : undefined}>
                {LEG_BONES.map(([c, w0, w1], k) => <path key={k} d={ribbon(c, w0, w1)} fill={def.url(k === 2 ? 'bio-bone-dark' : 'bio-bone')} stroke={INK} strokeWidth={0.6} />)}
                <circle cx={HIP[0]} cy={HIP[1]} r={4.2} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                <circle cx={KNEE[0]} cy={KNEE[1]} r={5} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                <ellipse cx={KNEE[0] - 4} cy={KNEE[1] - 2} rx={2.4} ry={3.4} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
                {TOES.map((tip, j) => {
                  const { tx, ty } = frame(toeOf(tip), 1)
                  return (
                    <g key={j} className={phase === 2 && !waking ? 'bio-clench' : undefined} style={{ transformOrigin: origin(ANKLE) }}>
                      <path d={ribbon(toeOf(tip), 2.4, 1.1)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                      <circle cx={at(toeOf(tip), 0.55)[0]} cy={at(toeOf(tip), 0.55)[1]} r={1.8} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
                      <path d={claw(tip, [tx, ty])} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.4} />
                    </g>
                  )
                })}
                <circle cx={ANKLE[0]} cy={ANKLE[1]} r={3.6} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
              </g>
            </g>
          ))}
          {/* O pescoço: a traqueia sanfonada com as vértebras por cima, até a nuca da cabeça deitada. */}
          <g className="bio-part shed" style={morph(MORPH.neck)}>
            {WALL_NECK.map((c, k) => <Hose key={k} tube={{ c, r: 7 }} n={0} seed={10770 + k} />)}
            {WALL_NECK.map((c, k) => <Spine key={k} c={c} n={6} h={10} s={8} lean={-0.4} out={-1} t0={k ? 0 : 0.08} t1={k ? 0.92 : 1} />)}
          </g>
          {/* A baba acesa empoçando na laje diante da boca, a partir da fase 1. */}
          {phase > 0 && (
            <g className={waking ? 'bio-shake' : undefined}>
              <ellipse cx={lure([196, 136])[0]} cy={303} rx={16 + phase * 8} ry={2 + phase} fill={OIL} opacity={0.9} />
              <ellipse className="bio-pulse" cx={lure([196, 136])[0] - 3} cy={302.6} rx={8 + phase * 5} ry={1} fill={LIFE} opacity={0.5} />
              <path d={`M${pt(lure([190, 124]))}Q${num(lure([190, 124])[0] - 2)} 296 ${num(lure([190, 124])[0])} 302`} fill="none" stroke={OIL} strokeWidth={1.2} opacity={0.85} />
            </g>
          )}
          <g className="bio-part shed" style={morph(MORPH.head)}>
            <g className="bio-head" transform={phase === 2 ? `rotate(-5 ${pt(lure([290, 100]))})` : undefined}>
              <g className={waking ? 'bio-lift' : undefined} style={{ transformOrigin: origin(lure([280, 118])) }}>
                <g transform={HEAD_AT}>
                  <DragonHead s={0} look={look} asleep />
                  <Head n={0} s={0} jaw={{ open: (p) => p, sync: () => null }} lit={phase > 0} />
                </g>
              </g>
            </g>
          </g>
        </g>
        {/* Na montagem, o núcleo aceso no peito do corpo e os tendões de fluido que puxam cada parte até ele, por cima dela. */}
        {waking && (
          <g>
            {(Object.keys(MORPH) as Part[]).filter((part) => !['chest', 'neck', 'head'].includes(part)).map((part) => (
              <g key={part} className="bio-tendon" style={{ ...morph(MORPH[part]), ...tendon(MORPH[part]) }}>
                <path d={`M${pt(NUCLEUS)}h1`} fill="none" stroke={INK} strokeWidth={4.2} strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.85} />
                <path className="bio-flow" d={`M${pt(NUCLEUS)}h1`} fill="none" stroke={LIFE} strokeWidth={2.4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <path className="bio-feed" d={`M${pt(NUCLEUS)}h1`} fill="none" stroke={LIFE_CORE} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="2 10" vectorEffect="non-scaling-stroke" style={vars({ '--t': '0.4s' })} />
              </g>
            ))}
            <circle className="bio-nucleus" cx={NUCLEUS[0]} cy={NUCLEUS[1]} r={20} fill={def.url('wall-flash')} />
          </g>
        )}
        {/* O véu de sombra da fase 0, que se desfaz quando ele acorda. */}
        <rect className="nave-fade" x={120} y={0} width={540} height={330} fill="#020303" style={{ opacity: [0.45, 0.18, 0][phase] }} pointerEvents="none" />
        {/*
          * As mangueiras do teto: inteiras e retesando nas fases. Ao acordar, ficam inteiras, retesadas e com o fluido
          * correndo até arrebentarem (bio-taut, em --snap): a ponta de cima recua e a de baixo despenca.
          */}
        {waking ? (
          <g>
            {CEILING.map((tube, k) => (
              <g key={k} style={vars({ '--snap': `${SNAP_AT[k]}s` })}>
                <g className="bio-taut">
                  <g className="bio-strain hard">
                    <Hose tube={tube} n={0} seed={10060 + k} />
                    <path className="bio-feed" d={`M${pt(tube.c[0])}C${pt(tube.c[1])} ${pt(tube.c[2])} ${pt(tube.c[3])}`} fill="none" stroke={LIFE_CORE} strokeWidth={tube.r * 0.9} strokeLinecap="round" strokeDasharray="2 22" style={vars({ '--t': '0.5s' })} />
                    <Sparks at={tube.c[3]} seed={10080 + k * 7} count={3} spread={6} />
                  </g>
                </g>
                <g className="bio-recoil"><Hose tube={{ ...tube, from: 1, cut: SNAP }} n={1} seed={10060 + k} /></g>
                <g className="bio-loose" style={vars({ '--turn': `${SNAP_TURN[k]}deg`, transformOrigin: origin(at(tube.c, SNAP)) })}>
                  <Hose tube={{ c: slice(tube.c, SNAP, 1), r: tube.r }} n={0} seed={10070 + k} />
                </g>
                <circle className="bio-snap" cx={at(tube.c, SNAP)[0]} cy={at(tube.c, SNAP)[1]} r={tube.r * 1.6} fill={def.url('wall-flash')} />
              </g>
            ))}
          </g>
        ) : (
          <g className={strain}>
            {CEILING.map((tube, k) => <Hose key={k} tube={tube} n={phase === 0 ? STEPS - 1 : 0} seed={10060 + k} />)}
            {/* A alimentação: pulsos do fluido descendo pelas mangueiras até ele, mais rápidos a cada fase. */}
            {!STILL && CEILING.map(({ c, r }, k) => (
              <path key={k} className="bio-feed" d={`M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`} fill="none" stroke={LIFE_CORE} strokeWidth={r * 0.9} strokeLinecap="round" strokeDasharray="2 22"
                opacity={[0.25, 0.6, 0.9][phase]} style={vars({ '--t': `${[3.6, 2, 0.9][phase]}s`, '--d': `${num(-noise(10750 + k) * 3)}s` })} />
            ))}
            {phase === 2 && CEILING.map(({ c }, k) => <Sparks key={k} at={c[3]} seed={10080 + k * 7} count={3} spread={6} />)}
          </g>
        )}
        {!waking && CEILING.flatMap(({ c, clamps = [] }, k) => clamps.map((t, j) => <Drip key={`${k}-${j}`} at={add(at(c, t), [0, 3])} d={-noise(k * 5 + j + 10070) * 3} fall={120} r={1.4} />))}
        {phase === 2 && !waking && [0, 1, 2].map((k) => <circle key={k} className="bio-steam" cx={NOSTRIL[0]} cy={NOSTRIL[1]} r={2.4} fill="#A8B6B2" opacity={0.5} style={vars({ '--d': `${-k * 0.5}s`, '--dx': '-16px', '--dy': '-10px' })} />)}
        {phase > 0 && <g className="bio-dustfall">{DUST.map(([x, d, r], k) => <circle key={k} className="bio-dust" cx={x} cy={-4} r={r} fill="#8A9694" style={vars({ '--d': `${num(-d)}s` })} />)}</g>}
        <g className="bio-burst">
          {SPRAY.map(([x, y, dx, dy], k) => <path key={k} className="bio-shard" d={`M${num(x)} ${num(y)}q-1.6 2.6 0 4q1.6 -1.4 0 -4Z`} fill={OIL} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(SNAP_AT[k % CEILING.length] + noise(k + 10080) * 0.15)}s` })} />)}
          {SHARDS_OUT.map(([x, y, dx, dy, turn, r], k) => (
            <path key={k} className="bio-shard" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r * 0.6)}L${num(x + r * 1.2)} ${num(y + r * 0.2)}L${num(x)} ${num(y + r * 0.7)}Z`} fill={k % 4 ? BONE_DARK : BONE} stroke={INK} strokeWidth={0.4}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(1 + noise(k + 10090) * 0.35)}s` })} />
          ))}
          <circle className="bio-flare" cx={lure(EYE)[0]} cy={lure(EYE)[1]} r={26} fill={def.url('wall-flash')} />
          <circle className="bio-flash" cx={CHEST[0]} cy={CHEST[1]} r={90} fill={def.url('wall-flash')} />
          <ellipse className="bio-shock" cx={CHEST[0]} cy={CHEST[1]} rx={120} ry={140} fill="none" stroke={LIFE} strokeWidth={2.2} />
          {VEIL.map(([x, y, r, d], k) => <circle key={k} className="bio-veil" cx={num(x)} cy={num(y)} r={num(r)} fill={def.url('wall-steam')} style={vars({ '--d': `${num(d)}s` })} />)}
          {Object.values(MORPH).map(({ o, start }, k) => <circle key={k} className="bio-veil" cx={num(o[0])} cy={num(o[1])} r={20} fill={def.url('wall-steam')} style={vars({ '--d': `${num(start + 0.15)}s` })} />)}
          {WELDS.map(([[x, y], d], k) => (
            <g key={k} style={vars({ '--d': `${num(d - 0.05)}s` })}>
              <circle className="bio-weld" cx={x} cy={y} r={11} fill={def.url('wall-flash')} />
              <circle className="bio-weld-ring" cx={x} cy={y} r={8} fill="none" stroke={LIFE} strokeWidth={1.4} />
            </g>
          ))}
          {STOMP.map(([[x, y], d], k) => <ellipse key={k} className="bio-stomp" cx={x} cy={y} rx={26} ry={6} fill={def.url('wall-steam')} style={vars({ '--d': `${num(d)}s` })} />)}
          {RUBBLE.map(([x, dy, dx, turn, d, r], k) => (
            <path key={k} className="bio-rubble" d={`M${num(x - r)} -4L${num(x)} ${num(-4 - r * 0.7)}L${num(x + r)} -3L${num(x + r * 0.2)} ${num(-4 + r * 0.8)}Z`} fill={k % 3 ? BONE_DARK : BONE} stroke={INK} strokeWidth={0.4}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(ROAR + 0.25 + d)}s` })} />
          ))}
          {/* O rugido: o bafo e as ondas saindo da boca dele, já de pé. */}
          {[0, 1, 2, 3].map((k) => <circle key={k} className="bio-breath" cx={ROAR_AT[0]} cy={ROAR_AT[1]} r={10} fill={def.url('wall-steam')} style={vars({ '--d': `${num(ROAR + 0.2 + k * 0.08)}s`, '--dx': `${-50 - k * 14}px`, '--dy': `${-14 + k * 8}px` })} />)}
          {[0, 1, 2].map((k) => <ellipse key={k} className="bio-howl" cx={ROAR_AT[0] - 8} cy={ROAR_AT[1]} rx={10} ry={16} fill="none" stroke="#C8D6D2" strokeWidth={1.6} style={vars({ '--d': `${num(ROAR + 0.25 + k * 0.16)}s` })} />)}
        </g>
      </svg>
    </DefsScope.Provider>
  )
}

/**
 * Dragão biomecânico: o dragão europeu feito carne, osso e máquina (ver o topo), andando pela nave biomecânica
 * (BiomechNave), que se desmancha com ele. Cada degrau de dano arrebenta uma coisa nova no corpo (a lista está no topo):
 * talhos de lâmina que jorram, estilhaços da nave cravados, mangueiras que jorram, a bainha rasgada e arrancada em abas
 * penduradas, a máquina à mostra, pistões que faíscam, a lente da órbita trincada, a baba, a corrosão comendo a bainha,
 * o peito aberto com a bomba do coração, o crânio rachado e aberto, os dentes quebrados, a asa de lá e a cauda caindo, e
 * o fluido azedando do verde-água ao âmbar e ao vermelho, respingado no chão embaixo dele. Cada golpe do aluno espirra
 * óleo e lascas de uma das feridas mais novas (e, com o fluido azedo, solta arcos elétricos), e cada ataque dele faz o
 * chão cuspir vapor diante da cabeça e os talhos cuspirem fluido. Derrotado, para, e fica no chão a poça de óleo com os
 * destroços.
 */
export function BiomechDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const lured = n < LURE_STEPS
  const [was, setWas] = useState(lured)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lured) {
    setWas(lured)
    setEntry(STILL ? 'still' : lured ? 'sleep' : 'wake')
  }
  const walled = lured && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau até a parede cobri-lo.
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
  return (
    <div ref={box} className={`bio-lair ${entry}${walled ? ' walled' : ''}`} style={STAGE}>
      <Dragon {...props} look={look} />
      {(lured || entry === 'wake') && <Wall hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
      {/* Por último, para não tirar do corpo o :first-child que o index.css usa. */}
      <style>{FLIGHT_CSS}</style>
    </div>
  )
}
