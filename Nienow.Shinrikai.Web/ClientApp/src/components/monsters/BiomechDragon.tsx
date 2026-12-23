import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { add, at, blob, curveOf, DefsScope, dist, frame, noise, num, pt, samples, scoped, slice, STILL, useDef, useScope, type Pt } from '../battle/art'
import { BiomechNave, FLUIDS, fluidOf, NicheBack, RED_FROM, SOUR_FROM } from '../scenes/BiomechNave'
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
 * O volume sai só das formas que batem com a asa (membrana, nervuras, ossos e o traço deles, juntas), para seguir a
 * batida: a membrana cede entre os dedos (escura no meio de cada painel, onde corre a nervura, e clara rente aos
 * ossos, onde estica, com o reflexo molhado correndo ao lado de cada um), é estriada, engrossa na borda em degraus,
 * como pele dobrada, e tem a bainha costurada; as nervuras saltam em relevo, com nós; os ossos correm dentro de
 * bainhas aneladas e as juntas têm coroa de dentes.
 */
// Os degraus da borda da membrana, de fora para dentro: largura do traço (o dobro da distância à borda) e opacidade.
const WING_FOLDS: [number, number][] = [[44, 0.07], [30, 0.08], [18, 0.1], [9, 0.16], [4, 0.3]]
// As estrias da pele, num ladrilho de 5 x 3,6 (em centésimos da caixa da membrana): duas linhas onduladas.
const WING_STRIAE = 'M0 0.9Q1.25 0.3 2.5 0.9T5 0.9M0 2.7Q1.25 2.1 2.5 2.7T5 2.7'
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
  const skin = `${id}-skin${far ? '-far' : ''}`
  return (
    <g>
      <defs>
        <pattern id={skin} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={0.05} height={0.036}>
          <g transform="scale(.01)" fill="none">
            <path d={WING_STRIAE} stroke="#000" strokeWidth={0.4} opacity={0.3} />
            <path d={WING_STRIAE} stroke="#B8C6C4" strokeWidth={0.25} opacity={0.12} transform="translate(0 .5)" />
          </g>
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={def.url('bio-membrane')} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill={`url(#${skin})`} fillRule="evenodd" opacity={far ? 0.5 : 1} />
      <g clipPath={clip} opacity={far ? 0.6 : 1}>
        {[[30, 0.12], [18, 0.14], [9, 0.16]].map(([w, o]) => <use key={w} href={`#${id}-veins`} fill="none" stroke="#000" strokeWidth={w} strokeLinecap="round" opacity={o} />)}
        {WING_FOLDS.map(([w, o]) => <use key={w} href={`#${id}-membrane`} fill="none" stroke="#000" strokeWidth={w} strokeLinejoin="round" opacity={o} />)}
        {[[26, 0.05], [16, 0.06], [8, 0.08]].map(([w, o]) => <use key={w} href={`#${id}-shine`} fill="none" stroke="#B8C6C4" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />)}
        {[[5, 0.06], [1.6, 0.1]].map(([w, o]) => <use key={w} href={`#${id}-shine`} fill="none" stroke="#D8E4E2" strokeWidth={w} strokeLinecap="round" opacity={o} transform="translate(5 7)" />)}
        <use href={`#${id}-membrane`} fill="none" stroke={METAL} strokeWidth={3.2} strokeDasharray="2.6 1.2" opacity={0.55} />
        <use href={`#${id}-membrane`} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.8} />
      </g>
      <use href={`#${id}-veins`} fill="none" stroke="#000" strokeWidth={4.4} opacity={0.45} clipPath={clip} transform="translate(1 1.3)" />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={3.6} opacity={0.6} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={far ? '#3A4040' : METAL} strokeWidth={2.2} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={2.4} strokeDasharray="0.6 1.4" opacity={0.8} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke="#C8D4D2" strokeWidth={0.6} opacity={far ? 0.15 : 0.35} clipPath={clip} transform="translate(-0.6 -0.8)" />
      <use href={`#${id}-veins`} fill="none" stroke="#6A7472" strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0.1 15" opacity={far ? 0.4 : 0.75} clipPath={clip} />
      <use href={`#${id}-shine`} fill="none" stroke="#000" strokeWidth={6.4} strokeLinejoin="round" opacity={0.5} transform="translate(1.2 1.6)" />
      <use href={`#${id}-shine`} fill="none" stroke={INK} strokeWidth={6.6} strokeLinejoin="round" />
      <use href={`#${id}-shine`} fill="none" stroke={far ? '#2E3434' : '#4A5452'} strokeWidth={5} strokeLinejoin="round" />
      <use href={`#${id}-shine`} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="0.6 3.4" opacity={0.55} />
      <use href={`#${id}-shine`} fill="none" stroke="#C8D4D2" strokeWidth={0.8} opacity={far ? 0.15 : 0.4} transform="translate(-1.6 -1.8)" />
      <use href={`#${id}-knuckles`} fill="none" stroke={INK} strokeWidth={5} />
      <use href={`#${id}-knuckles`} fill="none" stroke={far ? '#3A4040' : METAL} strokeWidth={3.6} strokeDasharray="1.3 1.1" />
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
  const limb = kind === 'hind' ? HIND_LIMB : FRONT_LIMB
  return (
    <g>
      <rect x={300} y={150} width={260} height={170} fill={SKIN[s]} opacity={0.78} />
      <rect x={300} y={150} width={260} height={170} fill={def.url('bio-leg')} />
      <circle cx={mid(limb.rest[0], limb.rest[1], 0.3)[0]} cy={mid(limb.rest[0], limb.rest[1], 0.3)[1]} r={limb.half[0] * 0.75} fill={def.url('bio-haunch')} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.45} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.25} transform="translate(-1.2 -0.6)" />
      <HipDisc o={mid(limb.rest[0], limb.rest[1], kind === 'hind' ? 0.22 : 0.08)} r={limb.half[0] * (kind === 'hind' ? 0.42 : 0.5)} spin={!broken} turn={kind === 'hind' ? 1 : -1} />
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
      {[0.3, 0.75].flatMap((u) => [-0.78, 0.42].map((v) => (
        <g key={`${u}${v}`}>
          <circle cx={len * u + 1.6} cy={h * v} r={0.5 + h * 0.05} fill={METAL} stroke={INK} strokeWidth={0.3} />
          <circle cx={len * u + 1.4} cy={h * v - 0.2} r={0.2 + h * 0.02} fill={METAL_LIT} opacity={0.6} />
        </g>
      )))}
      <path d={`M-1 ${num(h * 0.12)}H${num(len + 1)}`} stroke={INK} strokeWidth={1.4 + h * 0.2} />
      <path d={`M-1 ${num(h * 0.12)}H${num(len + 1)}`} stroke="#3A4442" strokeWidth={0.8 + h * 0.15} />
      <path d={`M-1 ${num(h * 0.12)}H${num(len + 1)}`} stroke={fluidOf(n).life} strokeWidth={0.3 + h * 0.04} opacity={chargeOf(n) * 0.6} className="bio-flow" style={vars({ '--d': `${num(-k * 0.3)}s` })} />
      <path d={`M-1 ${num(h * 0.12 - 0.3 - h * 0.05)}H${num(len + 1)}`} stroke={METAL_LIT} strokeWidth={0.3} opacity={0.35} />
      {[0.3, 0.75].map((u) => <path key={u} d={bar([len * u, h * 0.12], [len * u + 2 + h * 0.1, h * 0.12], 0.9 + h * 0.13)} fill={METAL} stroke={INK} strokeWidth={0.3} />)}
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
      {/* O volume redondo do quadril e do ombro: aceso em cima, à frente, e afundando no escuro embaixo, atrás. */}
      <radialGradient id={def.id('bio-haunch')} fx=".34" fy=".3" r=".55">
        <stop offset="0" stopColor="#E8F2F0" stopOpacity={0.16} />
        <stop offset=".45" stopColor="#E8F2F0" stopOpacity={0} />
        <stop offset=".8" stopColor="#000" stopOpacity={0.22} />
        <stop offset="1" stopColor="#000" stopOpacity={0.5} />
      </radialGradient>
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
 * fase 0 e acesas pelo fluido nas outras, pulsando cada uma no seu tempo, e terminam num soquete da pedra (a ponta).
 * A curva principal vai junto, para as válvulas.
 */
const VEINS = Array.from({ length: 10 }, (_, k): [string, Pt, Pt[]] => {
  const a = Math.PI * (0.05 + (k / 9) * 0.9) + (k % 2 ? Math.PI : 0) + (noise(10700 + k) - 0.5) * 0.4
  const reach = 90 + noise(10710 + k) * 70
  const end = add(CHEST, [Math.cos(a) * reach * 1.4, Math.sin(a) * reach * 0.9])
  const bend: Pt = [(noise(10720 + k) - 0.5) * 50, (noise(10730 + k) - 0.5) * 40]
  const main = `M${pt(CHEST)}C${pt(add(mid(CHEST, end, 0.3), bend))} ${pt(add(mid(CHEST, end, 0.7), [-bend[0], bend[1] * 0.5]))} ${pt(end)}`
  const fork = mid(CHEST, end, 0.6)
  return [`${main}M${pt(fork)}q${num(bend[1] * 0.6)} ${num(-bend[0] * 0.4)} ${num(Math.cos(a + 0.6) * 30)} ${num(Math.sin(a + 0.6) * 24)}`, end, [CHEST, add(mid(CHEST, end, 0.3), bend), add(mid(CHEST, end, 0.7), [-bend[0], bend[1] * 0.5]), end]]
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
 * FLIGHT_CSS passam os tempos ao CSS): o tronco com a cauda, as patas (a da esquerda vai às da frente, a da direita às
 * de trás), o pescoço com a cabeça e, por último, as asas.
 *  - Cada parte do relevo, menos o pescoço e a cabeça, se arranca e é puxada por um tendão de fluido do núcleo aceso
 *    no peito do corpo até o encaixe dela (o ponto o vai para at, passando por arc a meio caminho), encolhendo (scale)
 *    e se desfazendo na metade do caminho (bio-tear).
 *  - Do encaixe, a parte do corpo se forma: o tronco empina para fora da parede e cai para a frente (bio-rear); as
 *    patas, as asas e o pescoço se desdobram em torno da própria junta (bio-unfold, ver FLIGHTS), sem voar soltos.
 *  - O pescoço e a cabeça do relevo se apagam na parede enquanto os do corpo se erguem da base do pescoço.
 */
type Morph = { o: Pt; at: Pt; scale: number; turn: number; arc: Pt; start: number; dur: number }
const MORPH = {
  chest: { o: CHEST, at: [430, 212], scale: 0.7, turn: -12, arc: [0, -6], start: 1.2, dur: 0.9 },
  tail: { o: [392, 270], at: [522, 222], scale: 0.6, turn: -10, arc: [10, -20], start: 1.3, dur: 0.9 },
  leg0: { o: HIP, at: [356, 190], scale: 0.45, turn: 0, arc: [-10, -20], start: 1.75, dur: 0.85 },
  leg1: { o: mirror(HIP), at: [488, 198], scale: 0.45, turn: 0, arc: [20, -20], start: 1.9, dur: 0.85 },
  neck: { o: [AXIS, 96], at: [345, 195], scale: 0.65, turn: 103, arc: [-30, -20], start: 2.1, dur: 0.95 },
  head: { o: lure([220, 95]), at: [202, 85], scale: 0.9, turn: -7, arc: [-20, -40], start: 2.1, dur: 0.95 },
  wing0: { o: SHOULDER, at: [392, 160], scale: 0.4, turn: 0, arc: [0, -30], start: 2.45, dur: 0.95 },
  wing1: { o: mirror(SHOULDER), at: [374, 166], scale: 0.4, turn: 0, arc: [10, -26], start: 2.55, dur: 0.95 },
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
  .map(([[x, y], d], k): [number, number, number, number] => [x + (noise(10900 + k) - 0.5) * 16, y + (noise(10910 + k) - 0.5) * 12, 20 + noise(10920 + k) * 12, d + noise(10930 + k) * 0.1])
// As juntas onde cada parte se solda ao corpo ao chegar, num clarão do fluido.
const WELDS = ([['tail', [522, 222]], ['leg0', MORPH.leg0.at], ['leg1', MORPH.leg1.at], ['neck', [345, 195]], ['head', [262, 118]], ['wing0', MORPH.wing0.at], ['wing1', MORPH.wing1.at]] as [Part, Pt][]).map(([part, p]): [Pt, number] => [p, arrival(part)])
// Onde as patas assentam ao chegar, levantando poeira.
const STOMP: [Pt, number][] = [[[316, 306], arrival('leg0')], [[462, 306], arrival('leg1')]]
/*
 * As partes do corpo que se desdobram (bio-unfold, no BiomechDragon.css), cada uma pelo seletor dela no corpo: a parte do
 * relevo que chega nela, a junta em torno da qual gira (na tela; ROOT_X a leva para o desenho do corpo) e a pose
 * recolhida de onde parte, [escala x, escala y, giro]. As asas saem dobradas rente ao dorso (os dedos juntos, a escala x
 * do desenho delas); as patas da frente saem esticadas para a frente, como quem cai sobre elas, e as de trás para trás,
 * como quem tomou impulso. O pescoço surge abaixado, com a cabeça sobre a do relevo, deitada na laje, e se ergue.
 */
const FLIGHTS: [string, Part, Pt, [number, number, number]][] = [
  ['.dragon-wing:not(:has(> .dragon-wing-balance))', 'wing0', MORPH.wing0.at, [0.3, 0.75, 50]],
  ['.dragon-wing:has(> .dragon-wing-balance)', 'wing1', MORPH.wing1.at, [0.3, 0.75, 44]],
  ['.dragon-leg.front.far', 'leg0', [368, 189], [0.8, 0.8, 42]],
  ['.dragon-leg.front.near', 'leg0', [344, 192], [0.8, 0.8, 48]],
  ['.dragon-leg.hind.far', 'leg1', [504, 196], [0.8, 0.8, -36]],
  ['.dragon-leg.hind.near', 'leg1', [472, 200], [0.8, 0.8, -42]],
  ['g.dragon-glide:has(> g.dragon-head)', 'neck', [360, 232], [0.7, 0.7, -55]],
]
// O corpo é desenhado 24 para a esquerda (o translate(-24 0) do Dragon): somado a um ponto da tela, dá o do desenho.
const ROOT_X = 24
/*
 * Cada parte se desdobra a partir de quando a do relevo, a 30% do caminho, começa a se desfazer, e assenta passando um
 * pouco do ponto logo depois de chegar; o pescoço se ergue o tempo todo. O tronco empina vindo de mais perto do peito
 * do relevo (--r-from, e --r-mid quando já à vista).
 */
const FLIGHT_CSS = [
  ...FLIGHTS.map(([selector, part, root, [sx, sy, turn]]) => {
    const { start, dur } = MORPH[part]
    const [from, span] = part === 'neck' ? [start, dur + 0.2] : [start + dur * 0.3, dur * 0.7 + 0.2]
    return `.bio-lair.wake ${selector} { transform-origin: ${root[0] + ROOT_X}px ${root[1]}px; --f-scale: ${sx} ${sy}; --f-turn: ${turn}deg; --f-start: ${num(from)}s; --f-dur: ${num(span)}s; }`
  }),
  `.bio-lair.wake .dragon-hip-balance > g.dragon-glide:not(:has(.dragon-wing, .dragon-head, .dragon-leg)) { transform-origin: ${NUCLEUS[0] + ROOT_X}px ${NUCLEUS[1]}px; --r-from: ${num((CHEST[0] - NUCLEUS[0]) * 0.6)}px ${num((CHEST[1] - NUCLEUS[1]) * 0.6)}px; --r-mid: ${num((CHEST[0] - NUCLEUS[0]) * 0.42)}px ${num((CHEST[1] - NUCLEUS[1]) * 0.42)}px; }`,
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

/*
 * O detalhe do relevo. Como o resto dele, só o lado esquerdo tem coordenadas e o direito é o espelho (MIRROR); cada
 * pedaço vai no grupo da parte a que pertence (bio-part), para se arrancar com ela ao acordar, e o que é da parede fica
 * no grupo da parede (bio-shake), que some na ruptura.
 */
const cubic = (c: Pt[]) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`
// O ponto a r de p na direção a (radianos).
const ray = (p: Pt, a: number, r: number): Pt => [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]
const rad = (deg: number) => (deg * Math.PI) / 180
// Sextavado de parafuso de raio r em p.
const hex = (p: Pt, r: number) => `M${samples(6).slice(0, -1).map((u) => pt(ray(p, u * 2 * Math.PI, r))).join('L')}Z`
// Coroa de n dentes em volta de p, de r0 a r1: a junta mecânica de um osso.
const cog = (p: Pt, r0: number, r1: number, n: number) =>
  samples(n).slice(0, -1).map((u) => {
    const [a, w] = [u * 2 * Math.PI, Math.PI / n / 2]
    return `M${pt(ray(p, a - w, r0))}L${pt(ray(p, a - w * 0.6, r1))}L${pt(ray(p, a + w * 0.6, r1))}L${pt(ray(p, a + w, r0))}Z`
  }).join('')
// n pontos em volta de p, no raio r, a partir do ângulo a0 (graus): onde vão os parafusos de uma junta.
const around = (p: Pt, r: number, n: number, a0 = 0): Pt[] => samples(n).slice(0, -1).map((u) => ray(p, rad(a0 + u * 360), r))

/*
 * O disco de uma junta em o, de raio r: a tampa abaulada com a coroa de rebites, o anel do rolamento, o cubo dentado no
 * eixo, girando no sentido turn enquanto spin, e o brilho na borda de cima: no alto da coxa, sobre a junta do ombro e
 * do quadril.
 */
function HipDisc({ o, r, spin, turn }: { o: Pt; r: number; spin: boolean; turn: number }) {
  const def = useDef()
  const [x, y] = o
  return (
    <g>
      <circle cx={x + 0.8} cy={y + 1.2} r={r} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.8} />
      <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={INK} strokeWidth={0.9} />
      <circle cx={x} cy={y} r={r * 0.56} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.4} />
      <Bolts list={around(o, r * 0.82, 10, 9)} r={r * 0.09} />
      <g className={spin ? 'bio-spin' : undefined} style={vars({ '--t': `${num(r * 0.8)}s`, '--turn': `${turn * 360}deg`, transformOrigin: `${x}px ${y}px` })}>
        <path d={cog(o, r * 0.26, r * 0.36, 9)} fill={METAL} stroke={INK} strokeWidth={0.4} />
        <circle cx={x} cy={y} r={r * 0.27} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
      </g>
      <circle cx={x} cy={y} r={r * 0.1} fill={INK} />
      <path d={`M${pt(ray(o, rad(200), r * 0.94))}A${num(r * 0.94)} ${num(r * 0.94)} 0 0 1 ${pt(ray(o, rad(320), r * 0.94))}`} fill="none" stroke={METAL_LIT} strokeWidth={0.7} strokeLinecap="round" opacity={0.5} />
    </g>
  )
}
// Lâmina de p na direção (dx, dy), com o comprimento len e a meia-largura w na base: ferrão, costela cervical, espinho.
const blade = (p: Pt, [dx, dy]: Pt, len: number, w: number) =>
  `M${pt(add(p, [-dy * w, dx * w]))}Q${pt(add(p, [dx * len * 0.5 - dy * w * 1.2, dy * len * 0.5 + dx * w * 1.2]))} ${pt(add(p, [dx * len, dy * len]))}Q${pt(add(p, [dx * len * 0.5 + dy * w * 0.5, dy * len * 0.5 - dx * w * 0.5]))} ${pt(add(p, [dy * w, -dx * w]))}Z`

/*
 * Cabo do relevo pelo traçado d: o contorno escuro, a borracha, a sanfona riscada e o brilho do lado da luz. Aceso (lit,
 * de 0 a 1), o fluido corre por dentro, cada um no seu tempo (seed).
 */
function Cord({ d, r, lit = 0, seed = 0, tone = '#3A4442' }: { d: string; r: number; lit?: number; seed?: number; tone?: string }) {
  return (
    <g fill="none">
      <path d={d} stroke={INK} strokeWidth={r * 2 + 1} strokeLinecap="round" />
      <path d={d} stroke={tone} strokeWidth={r * 2} strokeLinecap="round" />
      <path d={d} stroke={INK} strokeWidth={r * 2} strokeDasharray="0.7 1.5" opacity={0.55} />
      <path d={d} stroke={METAL_LIT} strokeWidth={Math.max(0.3, r * 0.4)} strokeLinecap="round" opacity={0.28} transform={`translate(${num(-r * 0.45)} ${num(-r * 0.45)})`} />
      {lit > 0 && <path className="bio-flow" d={d} stroke={LIFE} strokeWidth={r * 0.6} strokeLinecap="round" opacity={lit} style={vars({ '--d': `${num(-noise(seed) * 2.8)}s` })} />}
    </g>
  )
}

// Cabeças de parafuso cravadas no osso ou na pedra, todas num traço só: o sextavado e o brilho.
function Bolts({ list, r = 1.3 }: { list: Pt[]; r?: number }) {
  const def = useDef()
  return (
    <g>
      <path d={list.map((p) => hex(p, r)).join('')} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
      <path d={list.map(([x, y]) => `M${num(x - r * 0.5)} ${num(y - r * 0.35)}h${num(r * 0.6)}`).join('')} fill="none" stroke={METAL_LIT} strokeWidth={r * 0.3} opacity={0.6} />
    </g>
  )
}

/*
 * Pistão do relevo de a até b: o cilindro até m, a haste dali em diante, os olhais das pontas e a janela do fluido, que
 * acende com lit. Na fase 2 (pump) a haste entra e sai do cilindro.
 */
function Piston({ a, m, b, w, lit, pump = false, seed = 0 }: { a: Pt; m: Pt; b: Pt; w: number; lit: number; pump?: boolean; seed?: number }) {
  const def = useDef()
  const len = dist(a, m)
  const [dx, dy] = [(m[0] - a[0]) / len, (m[1] - a[1]) / len]
  return (
    <g>
      <g className={pump ? 'bio-pump' : undefined} style={vars({ '--px': `${num(-dx * w * 1.4)}px`, '--py': `${num(-dy * w * 1.4)}px`, '--d': `${num(-noise(seed) * 1.2)}s` })}>
        <path d={bar(mid(a, m, 0.7), b, w * 0.38)} fill={def.url('bio-rod')} stroke={INK} strokeWidth={0.4} />
        <circle cx={b[0]} cy={b[1]} r={w * 0.8} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
        <circle cx={b[0]} cy={b[1]} r={w * 0.28} fill={INK} />
      </g>
      <path d={bar(a, m, w)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
      <path d={[0.2, 0.85].map((u) => mid(a, m, u)).map((p) => `M${pt(add(p, [-dy * w, dx * w]))}L${pt(add(p, [dy * w, -dx * w]))}`).join('')} stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <path d={bar(mid(a, m, 0.4), mid(a, m, 0.68), w * 0.45)} fill={lit > 0 ? LIFE : '#0E1414'} className={lit > 0 ? 'bio-pulse' : undefined} opacity={lit > 0 ? 0.35 + lit * 0.5 : 1} />
      <path d={`M${pt(add(a, [-dy * w * 0.5, dx * w * 0.5]))}L${pt(add(m, [-dy * w * 0.5, dx * w * 0.5]))}`} stroke={METAL_LIT} strokeWidth={0.4} opacity={0.4} />
      <circle cx={a[0]} cy={a[1]} r={w * 0.8} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
      <circle cx={a[0]} cy={a[1]} r={w * 0.28} fill={INK} />
    </g>
  )
}

/*
 * A membrana da asa é um tecido nervurado, como o das pinturas: as estrias em leque saindo do punho e os anéis em
 * volta dele, recortados na membrana (wall-membrane), a orla escura por dentro da borda e o brilho por fora; por cima, o
 * volume (bio-membrane), aceso na borda de ataque e afundando no escuro embaixo. Entre os dedos, as varetas finas de
 * tendão que a esticam. Tem furos gastos perto da borda e, perto do flanco, os sacos de ovos colados, com o embrião
 * enrolado dentro, alimentados por veias que saem do braço; acendem a partir da fase 1, e na fase 2 os embriões se
 * mexem. Na borda, os cravos que a pregam à parede, com o tecido repuxado em volta.
 */
const WING_FAN = [64, 238].map(rad)
const MEMBRANE_FAN = samples(34).slice(1, -1).map((u) => {
  const a = WING_FAN[0] + (WING_FAN[1] - WING_FAN[0]) * u
  return `M${pt(ray(WRIST, a, 8))}Q${pt(ray(WRIST, a + (u - 0.5) * 0.16, 70))} ${pt(ray(WRIST, a, 170))}`
}).join('')
const MEMBRANE_RINGS = [22, 34, 47, 61, 76, 92, 109, 127, 146].map((r, k) => `M${pt(ray(WRIST, WING_FAN[0], r))}A${r} ${num(r * (0.92 + noise(11000 + k) * 0.1))} 0 0 1 ${pt(ray(WRIST, WING_FAN[1], r))}`).join('')
// As varetas de tendão: duas em cada vão entre os dedos e entre o último dedo e o flanco.
const WING_STAYS = [WING_TIPS[0], WING_TIPS[1], WING_TIPS[2], FLANK].slice(0, -1).flatMap((a, k) => {
  const b = [WING_TIPS[1], WING_TIPS[2], FLANK][k]
  return [0.36, 0.66].map((u) => {
    const end = mid(mid(a, b, u), WRIST, 0.12)
    return `M${pt(mid(WRIST, end, 0.16))}Q${pt(add(mid(WRIST, end, 0.55), [-2, 2]))} ${pt(end)}`
  })
}).join('')
const MEMBRANE_HOLES: [Pt, number, number, number][] = [[[247, 82], 3.2, 2, -60], [[236, 154], 2.6, 1.6, 80], [[284, 199], 3, 1.8, 20], [[318, 212], 2.2, 1.4, 10], [[250, 124], 1.6, 1.2, 40]]
const SACS: [Pt, number][] = [[[292, 176], 5.4], [[306, 190], 4.6], [[281, 191], 4], [[318, 204], 3.6], [[296, 202], 3.2]]
const SAC_VEINS = SACS.map(([p], k) => {
  const from = mid(ELBOW, FLANK, 0.18 + k * 0.1)
  return `M${pt(from)}Q${pt(add(mid(from, p), [-4, 3]))} ${pt(p)}`
}).join('')
// O embrião enrolado num saco de raio r: a cabeça e a espinha em gancho.
const embryo = ([x, y]: Pt, r: number) =>
  `M${num(x + r * 0.5)} ${num(y - r * 0.5)}a${num(r * 0.28)} ${num(r * 0.28)} 0 1 0 0.1 0M${num(x + r * 0.2)} ${num(y - r * 0.3)}C${num(x - r * 0.6)} ${num(y - r * 0.2)} ${num(x - r * 0.5)} ${num(y + r * 0.7)} ${num(x + r * 0.3)} ${num(y + r * 0.5)}`
// O meio da borda em festão entre a e b (o da quadrática de scallop), um pouco para dentro.
const scallopMid = (a: Pt, b: Pt): Pt => mid(mid(mid(a, b), mid(mid(a, b), WRIST, 0.24)), WRIST, 0.04)
const PINS: [Pt, number][] = [[WING_TIPS[0], WING_TIPS[1]], [WING_TIPS[1], WING_TIPS[2]], [WING_TIPS[2], FLANK]].map(([a, b]): [Pt, number] => [scallopMid(a, b), degOf(b[0] - a[0], b[1] - a[1])])
// As farpas da borda: ganchinhos virados para fora, dois em cada festão.
const EDGE_BARBS = [[WING_TIPS[0], WING_TIPS[1]], [WING_TIPS[1], WING_TIPS[2]], [WING_TIPS[2], FLANK]].flatMap(([a, b]) => [0.3, 0.72].map((u) => {
  const c = mid(mid(a, b), WRIST, 0.24)
  const p = add(add([(1 - u) * (1 - u) * a[0], (1 - u) * (1 - u) * a[1]], [2 * u * (1 - u) * c[0], 2 * u * (1 - u) * c[1]]), [u * u * b[0], u * u * b[1]])
  const len = dist(p, WRIST)
  return blade(p, [(p[0] - WRIST[0]) / len, (p[1] - WRIST[1]) / len], 4.2, 1)
})).join('')
/*
 * Cada dedo, que estremece inteiro na fase 1 (bio-twitch): o cabo do tendão ao lado do osso, o sulco dele, a garra na
 * ponta, virada para onde o dedo aponta, e a resina que o fundiu à pedra, pendendo da ponta.
 */
const FINGERS = WING_TIPS.map((tip, k) => {
  const c = fingerBone(tip)
  const { tx, ty } = frame(c, 1)
  return {
    cord: lineAlong(c, 3.8, 0.08, 0.84),
    groove: lineAlong(c, 0.5, 0.06, 0.9),
    hook: claw(add(tip, [tx * 1.5, ty * 1.5]), [tx, ty]),
    strands: [streak(add(tip, [1.5, 1]), 9 + k * 5, -1 + k * 0.8), streak(add(tip, [-2, 2]), 5 + k * 3, 0.6)],
  }
})
// O pistão do antebraço, do lado da membrana, do cotovelo quase ao punho, e os cabos dos dois lados do úmero.
const FOREARM_SIDE: Pt = [-4.6, 3.2]
const WING_PISTON = [0.1, 0.55, 0.9].map((u) => add(mid(ELBOW, WRIST, u), FOREARM_SIDE))
const HUMERUS = limb(SHOULDER, ELBOW, [0, 4])
const ARM_CORDS = [-6.4, 6].map((d) => lineAlong(HUMERUS, d, 0.12, 0.9))
const SHOULDER_BOLTS = around(SHOULDER, 8.4, 7, 20)
// O brilho e a sombra de cada osso do braço, para dar volume: o fio aceso de um lado e o escuro do outro.
const WING_BONE_LIGHT = WING_BONES.map(([c, w0]) => lineAlong(c, w0 * 0.45, 0.08, 0.92)).join('')
const WING_BONE_SHADE = WING_BONES.map(([c, w0]) => lineAlong(c, -w0 * 0.55, 0.08, 0.92)).join('')

function WingSkin({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      <path d={MEMBRANE} fill={def.url('bio-membrane')} />
      <g clipPath={def.url('wall-membrane')} fill="none">
        <path d={MEMBRANE_FAN} stroke={INK} strokeWidth={0.5} opacity={0.4} />
        <path d={MEMBRANE_FAN} stroke="#6E7A78" strokeWidth={0.3} opacity={0.16} transform="translate(-0.6 -0.4)" />
        <path d={MEMBRANE_RINGS} stroke={INK} strokeWidth={0.8} opacity={0.35} />
        <path d={MEMBRANE_RINGS} stroke="#7E8A88" strokeWidth={0.35} opacity={0.2} transform="translate(0 -0.9)" />
        <path d={MEMBRANE} stroke={INK} strokeWidth={5} opacity={0.4} />
        <path d={MEMBRANE} stroke="#5A6664" strokeWidth={0.5} opacity={0.35} transform="translate(1.6 1.2)" />
      </g>
      <path d={WING_STAYS} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
      <path d={WING_STAYS} fill="none" stroke="#8A8676" strokeWidth={0.6} strokeLinecap="round" opacity={0.45} transform="translate(-0.4 -0.4)" />
      {phase > 0 && <path className="bio-flow" d={MEMBRANE_VEINS} fill="none" stroke={LIFE} strokeWidth={0.6} opacity={0.25 * phase} />}
      <path d={EDGE_BARBS} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
      {MEMBRANE_HOLES.map(([p, rx, ry, turn], k) => (
        <g key={k}>
          <path d={blob(p, rx + 0.8, ry + 0.8, 11010 + k, 0.4, turn)} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.5} />
          <path d={blob(p, rx, ry, 11010 + k, 0.5, turn)} fill="#020303" stroke="#4A5654" strokeWidth={0.4} />
          <path d={blob(add(p, [0.6, 0.6]), rx * 0.5, ry * 0.5, 11020 + k, 0.4, turn)} fill="#0E1414" />
        </g>
      ))}
      <path d={SAC_VEINS} fill="none" stroke={INK} strokeWidth={1.1} opacity={0.7} />
      {phase > 0 && <path className="bio-flow" d={SAC_VEINS} fill="none" stroke={LIFE} strokeWidth={0.45} opacity={0.35 * phase} />}
      {SACS.map(([p, r], k) => (
        <g key={k} transform={`rotate(-30 ${pt(p)})`}>
          <ellipse cx={p[0] + 0.8} cy={p[1] + 1} rx={r} ry={r * 1.25} fill={INK} opacity={0.5} />
          <ellipse cx={p[0]} cy={p[1]} rx={r} ry={r * 1.25} fill="#121818" stroke={INK} strokeWidth={0.6} />
          {phase > 0 && <ellipse className="bio-pulse" cx={p[0]} cy={p[1]} rx={r * 0.9} ry={r * 1.1} fill={def.url('wall-heart')} opacity={0.3 + phase * 0.25} style={vars({ '--d': `${num(-k * 0.5)}s` })} />}
          <g className={phase === 2 ? 'bio-twitch' : undefined} style={vars({ '--d': `${num(-k * 0.6)}s`, transformOrigin: origin(p) })}>
            <path d={embryo(p, r)} fill="none" stroke={phase > 0 ? '#8AA49E' : '#4A5654'} strokeWidth={0.6} strokeLinecap="round" />
          </g>
          {phase === 2 && (
            <g>
              <path d={SAC_SPLITS[k].split} fill="none" stroke={INK} strokeWidth={1.2} />
              <path className="bio-pulse" d={SAC_SPLITS[k].split} fill="none" stroke={LIFE_CORE} strokeWidth={0.45} style={vars({ '--d': `${num(-k * 0.4)}s` })} />
              <path d={SAC_SPLITS[k].ooze} fill="none" stroke="#141A18" strokeWidth={0.9} strokeLinecap="round" />
            </g>
          )}
          <path d={`M${num(p[0] - r * 0.55)} ${num(p[1] - r * 0.5)}q${num(r * 0.3)} ${num(-r * 0.45)} ${num(r * 0.75)} ${num(-r * 0.4)}`} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.45} />
        </g>
      ))}
    </g>
  )
}

// Por baixo dos ossos da asa: os cabos do úmero, o pistão do antebraço e as coroas das juntas, e o encaixe do ombro.
function WingRig({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      <circle cx={SHOULDER[0]} cy={SHOULDER[1]} r={9.6} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
      <circle cx={SHOULDER[0]} cy={SHOULDER[1]} r={7.2} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
      <Bolts list={SHOULDER_BOLTS} r={1.1} />
      {ARM_CORDS.map((d, k) => <Cord key={k} d={d} r={1.1} lit={phase * 0.3} seed={11030 + k} />)}
      <Piston a={WING_PISTON[0]} m={WING_PISTON[1]} b={WING_PISTON[2]} w={2.2} lit={phase / 2} pump={phase === 2} seed={11034} />
      <path d={cog(ELBOW, 4.8, 6.8, 11)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
      <path d={cog(WRIST, 4.4, 6.4, 10)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
    </g>
  )
}

// Por cima da asa: o volume dos ossos e os cravos da borda, com o tecido repuxado em volta.
function WingPins() {
  const def = useDef()
  return (
    <g>
      <path d={WING_BONE_SHADE} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.4} />
      <path d={WING_BONE_LIGHT} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
      {PINS.map(([p, deg], k) => (
        <g key={k} transform={`translate(${pt(p)}) rotate(${num(deg)})`}>
          <path d="M-6 1L-2 0.3M2 0.3L6 1M-4 -2.4L-1.2 -0.8M1.2 -0.8L4 -2.4M-3 2.8L-1 1M1 1L3 2.8" fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
          <ellipse cx={0.7} cy={0.9} rx={2.6} ry={1.8} fill={INK} opacity={0.55} />
          <circle r={2.1} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
          <path d="M-1.3 -0.3h2.6" stroke={INK} strokeWidth={0.6} />
          <circle cx={-0.7} cy={-0.8} r={0.5} fill={METAL_LIT} opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

/*
 * O detalhe do tronco. Por trás das costelas, os cabos que correm dos dois lados da coluna com um gânglio em cada vão
 * (acesos a partir da fase 1) e os cabos que correm entre as costelas. No coração-bomba, os dois lóbulos, as coronárias
 * enroladas, a janela do fluido de cada lado, as válvulas que sobem para as artérias (soltando vapor na fase 2), os
 * parafusos da borda e o pistão que o espreme; abaixo dele, as tripas de mangueira enroladas até a bacia. Nas
 * costelas, o sulco, os nódulos e as pontas de cartilagem; nas escápulas, as fibras, os parafusos e os tendões até a
 * coluna; as clavículas, do alto da coluna aos ombros; na bacia, o ísquio com o forame, o encaixe do fêmur e os nervos
 * do sacro descendo até a laje. No alto da coluna, o tronco nervoso de onde saem os cabos.
 */
const PARASPINAL: Pt[] = [[AXIS - 14, 98], [AXIS - 16, 150], [AXIS - 16, 200], [AXIS - 12, 250]]
const NERVE_KNOTS = VERTEBRAE.slice(0, 10).map(([[, y]]) => at(PARASPINAL, (y + 7 - 98) / 152))
const INTERCOSTALS = WALL_RIBS.slice(0, -1).map((c, k) => cubic(slice(c.map((p, j) => mid(p, WALL_RIBS[k + 1][j])), 0.14, 0.82)))
const HEART_LOBE = `M${AXIS - 3} 155Q${AXIS - 24} 157 ${AXIS - 21} 184Q${AXIS - 19} 207 ${AXIS - 3} 213`
const CORONARY = ([[[379, 158], [367, 170], [383, 180], [372, 193]], [[372, 193], [364, 204], [377, 207], [383, 213]], [[383, 170], [377, 176], [380, 184], [375, 188]]] as Pt[][]).map(cubic)
const PORTHOLE: Pt = [375, 184]
const HEART_BOLTS = samples(6).map((u): Pt => [AXIS + Math.cos(rad(112 + u * 136)) * 19.6, 184 + Math.sin(rad(112 + u * 136)) * 28.4])
const VALVE: Pt[] = [[381, 158], [375, 141]]
const HEART_PISTON: Pt[] = [[368, 198], [357, 202], [348, 205]]
const GUT: Tube[] = [
  { c: [[372, 214], [354, 226], [364, 246], [384, 238]], r: 2.4 },
  { c: [[384, 238], [400, 230], [422, 242], [406, 252]], r: 2.4 },
  { c: [[407, 214], [422, 222], [416, 236], [399, 231]], r: 2 },
]
const CARTILAGE = WALL_RIBS.map((c) => {
  const { p, tx, ty } = nodeAt(c, 1)
  return { deg: degOf(tx, ty), pts: [3, 6.2, 9.2].map((d, j): Pt => add(p, [tx * d + j * 0.6, ty * d - j * 0.4])) }
})
const RIB_GROOVES = WALL_RIBS.map((c) => lineAlong(c, -1, 0.12, 0.86))
const RIB_NODES = WALL_RIBS.map((c, k) => [0.32, 0.6].map((t) => at(c, t + k * 0.01)))
const SCAPULA_FIBERS = samples(10).slice(1, -1).map((u) => `M${num(373 - u * 26)} ${num(108 + u * 2)}Q${num(368 - u * 20)} ${num(122 + u * 2)} ${num(366 - u * 10)} 142`).join('')
const SCAPULA_BOLTS: Pt[] = [[367, 114], [352, 111], [360, 137], [368, 124]]
const SCAPULA_TENDONS = ([[[371, 126], [376, 134], [378, 142], [381, 150]], [[366, 136], [370, 148], [375, 158], [380, 166]]] as Pt[][]).map(cubic)
const CLAVICLE: Pt[] = [[AXIS - 6, 99], [372, 88], [354, 92], [344, 106]]
const ISCHIUM = 'M384 262Q362 262 360 280Q360 295 387 294L388 272Z'
const OBTURATOR: Pt = [373, 280]
const HIP_BOLTS = around(HIP, 6.6, 6, 15)
const SACRAL_NERVES = SACRUM_HOLES.map(([x, y], k) => cubic([[x, y], [x + (x - AXIS) * 1.5, y + 14], [x + (x - AXIS) * 3, y + 28], [x + (x - AXIS) * 4 + (k % 2 ? 4 : -4), 302]]))
// Os cabos que saem do alto da coluna, por baixo da primeira vértebra e do pescoço, para o ombro e a escápula.
const STEM: Pt = [AXIS, 92]
const STEM_CORDS = ([[STEM, [380, 92], [366, 98], [352, 104]], [STEM, [382, 98], [378, 102], [379, 106]], [STEM, [376, 86], [360, 80], [346, 92]]] as Pt[][]).map(cubic)

function ChestDeep({ phase }: { phase: number }) {
  return (
    <g>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? MIRROR : undefined}>
          {INTERCOSTALS.map((d, k) => <Cord key={k} d={d} r={0.9} lit={phase * 0.35} seed={11040 + k + side * 9} />)}
          <Cord d={cubic(PARASPINAL)} r={1.5} lit={phase * 0.4} seed={11060 + side} />
          {NERVE_KNOTS.map(([x, y], k) => (
            <g key={k}>
              <ellipse cx={x} cy={y} rx={2.6} ry={1.8} fill={BONE_DARK} stroke={INK} strokeWidth={0.5} />
              {phase > 0 && <ellipse className="bio-pulse" cx={x} cy={y} rx={1.6} ry={1} fill={LIFE} opacity={0.4 + phase * 0.25} style={vars({ '--d': `${num(-k * 0.2 - side * 0.1)}s` })} />}
            </g>
          ))}
        </g>
      ))}
    </g>
  )
}

function HeartWork({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? MIRROR : undefined}>
          <ellipse cx={ATRIUM[0]} cy={ATRIUM[1]} rx={6.4} ry={4.6} transform={`rotate(-20 ${pt(ATRIUM)})`} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} />
          <path d={ATRIUM_RIDGES} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} transform={`rotate(-20 ${pt(ATRIUM)})`} />
          <path d={HEART_LOBE} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.6} />
          <path d={HEART_LOBE} fill="none" stroke="#6E7A78" strokeWidth={0.4} opacity={0.3} transform="translate(1 0)" />
          {CORONARY.map((d, k) => <Cord key={k} d={d} r={0.8} tone="#3A2E2C" lit={phase * 0.3} seed={11070 + k + side * 3} />)}
          <path d={bar(VALVE[0], VALVE[1], 2)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
          <ellipse cx={VALVE[1][0]} cy={VALVE[1][1]} rx={2.8} ry={1.2} transform={`rotate(-18 ${pt(VALVE[1])})`} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
          {phase === 2 && [0, 1].map((k) => <circle key={k} className="bio-steam" cx={VALVE[1][0]} cy={VALVE[1][1]} r={1.6} fill="#A8B6B2" opacity={0.4} style={vars({ '--d': `${num(-k * 1.3 - side * 0.6)}s`, '--dx': `${side ? 6 : -6}px`, '--dy': '-20px' })} />)}
          <circle cx={PORTHOLE[0]} cy={PORTHOLE[1]} r={4.6} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
          <circle cx={PORTHOLE[0]} cy={PORTHOLE[1]} r={3.3} fill="#061010" stroke={INK} strokeWidth={0.4} />
          <circle className={phase === 2 ? 'bio-beat' : 'bio-pulse'} cx={PORTHOLE[0]} cy={PORTHOLE[1]} r={2.6} fill={def.url('wall-heart')} opacity={[0.25, 0.6, 1][phase]} />
          {phase > 0 && <path d={embryo(PORTHOLE, 2.6)} fill="none" stroke={INK} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />}
          <path d={`M${num(PORTHOLE[0] - 1.8)} ${num(PORTHOLE[1] - 1.2)}q1 -1.2 2.4 -1`} fill="none" stroke="#FFFFFF" strokeWidth={0.5} opacity={0.5} />
          <Bolts list={[...HEART_BOLTS, ...around(PORTHOLE, 4.1, 4, 45)]} r={0.9} />
          <Piston a={HEART_PISTON[0]} m={HEART_PISTON[1]} b={HEART_PISTON[2]} w={1.7} lit={phase / 2} pump={phase === 2} seed={11076 + side} />
        </g>
      ))}
      {GUT.map((tube, k) => <Hose key={k} tube={tube} n={phase ? 0 : STEPS - 1} seed={11080 + k} />)}
    </g>
  )
}

// Na escápula: as fibras, os parafusos e os tendões até a coluna; e a clavícula, do alto da coluna ao ombro.
function ScapulaWork({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      <g clipPath={def.url('wall-scapula')} fill="none">
        <path d={SCAPULA_FIBERS} stroke={INK} strokeWidth={0.45} opacity={0.5} />
        <path d={SCAPULA_FIBERS} stroke={METAL_LIT} strokeWidth={0.25} opacity={0.15} transform="translate(-0.6 0)" />
      </g>
      {SCAPULA_TENDONS.map((d, k) => <Cord key={k} d={d} r={0.8} tone={FIBER} lit={phase * 0.2} seed={11090 + k} />)}
      {STEM_CORDS.map((d, k) => <Cord key={k} d={d} r={0.9} tone={FIBER} lit={phase * 0.3} seed={11094 + k} />)}
      <Bolts list={SCAPULA_BOLTS} r={1.1} />
      <path d={ribbon(CLAVICLE, 2.2, 1.5)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
      <path d={lineAlong(CLAVICLE, -0.8, 0.1, 0.9)} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.35} />
      <circle cx={CLAVICLE[3][0]} cy={CLAVICLE[3][1]} r={2.4} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
    </g>
  )
}

/*
 * Na cauda: o cabo que corre por cima, os gomos da bainha, o brilho do dorso e, na ponta enrolada, o ferrão com as
 * farpas; as raízes que a fundem ao pé do arco; com a isca acordando, o óleo pinga da barriga para a laje.
 */
const TAIL_CORD = WALL_TAIL.map((c, k) => lineAlong(c, k ? -3.4 : -6.4, 0.04, k ? 0.86 : 1))
const TAIL_SEGMENTS = WALL_TAIL.map((c, k) => track(c, k ? 9 : 12, 0.04, 0.96).slice(1, -1).map((q, j) => {
  const w = (k ? 6 - (j / 9) * 4.4 : 9 - (j / 12) * 3) * 0.95
  return `M${pt(off(q, w))}Q${pt(off(slide(q, 1.6), 0))} ${pt(off(q, -w))}`
}).join(''))
const TAIL_LIGHT = WALL_TAIL.map((c, k) => lineAlong(c, k ? -2.4 : -4.6, 0.02, k ? 0.9 : 1))
const TAIL_END = nodeAt(WALL_TAIL[1], 1)
const STINGER = blade(TAIL_END.p, [TAIL_END.tx, TAIL_END.ty], 13, 2.4)
const STINGER_BARBS = [1, -1].map((s) => blade(add(TAIL_END.p, [TAIL_END.tx * 5 + TAIL_END.nx * s * 1.6, TAIL_END.ty * 5 + TAIL_END.ny * s * 1.6]), [-TAIL_END.tx * 0.6 + TAIL_END.nx * s * 0.8, -TAIL_END.ty * 0.6 + TAIL_END.ny * s * 0.8], 4.6, 0.9)).join('')
const TAIL_ROOTS = [0.2, 0.42, 0.64].flatMap((t, k) => {
  const q = nodeAt(WALL_TAIL[1], t)
  const p = off(q, 5.6 - t * 3)
  return [0, 1].map((j) => cubic([p, add(p, [4 + j * 2, -2 + j * 4]), add(p, [9 + j * 3, 2 + j * 3]), add(p, [13 + k * 2 + j * 4, -1 + j * 7])]))
})
const TAIL_DRIPS = [0.3, 0.55, 0.8].map((t) => off(nodeAt(WALL_TAIL[0], t), 8))

/*
 * Nas patas: o pistão da coxa, do quadril quase ao joelho, do lado de fora; o tendão do calcanhar, do joelho ao
 * tornozelo; a mangueira da virilha ao joelho; os parafusos da junta do joelho; a membrana entre os dedos; os sulcos
 * das garras e as rachaduras da laje onde elas se cravam.
 */
const THIGH_SIDE: Pt = [-4.6, 4.6]
const LEG_PISTON = [0.14, 0.56, 0.9].map((u) => add(mid(HIP, KNEE, u), THIGH_SIDE))
const ACHILLES = cubic([[330, 228], [335, 250], [335, 272], [330, 288]])
const GROIN: Tube = { c: [[366, 266], [356, 250], [340, 230], [330, 216]], r: 1.8 }
const KNEE_BOLTS = around(KNEE, 7.6, 5, -20)
const TOE_WEB = `M${pt(ANKLE)}L${pt(at(toeOf(TOES[0]), 0.55))}Q${pt(add(at(toeOf(TOES[0]), 0.4), [6, 2]))} ${pt(at(toeOf(TOES[1]), 0.55))}Q${pt(add(at(toeOf(TOES[1]), 0.4), [5, 1]))} ${pt(at(toeOf(TOES[2]), 0.55))}Z`
const TOE_GROOVES = TOES.map((tip) => lineAlong(toeOf(tip), 0.4, 0.1, 0.8))
const CLAW_CRACKS = TOES.map((tip, k) => crack(add(tip, [-1, 1]), add(tip, [-6 + k * 4, 6]), 3, 2, 11120 + k * 7)).join('')

/*
 * No pescoço: a carótida e a jugular correndo por baixo da traqueia e as costelas cervicais saindo de cada vértebra
 * para baixo, viradas para o corpo.
 */
const NECK_VESSELS = WALL_NECK.flatMap((c, k) => [lineAlong(c, -8.6, k ? 0 : 0.1, k ? 0.9 : 1), lineAlong(c, -11.6, k ? 0 : 0.18, k ? 0.82 : 1)])
const CERVICAL = WALL_NECK.flatMap((c, k) => track(c, 12, k ? 0 : 0.08, k ? 0.92 : 1).filter((_, j) => j % 2).map((q) => blade(off(q, -6), [-q.tx * 0.7 - q.nx * 0.7, -q.ty * 0.7 - q.ny * 0.7], 7, 1.6))).join('')
const NECK_GLOW = WALL_NECK.flatMap((c, k) => track(c, 12, k ? 0 : 0.08, k ? 0.92 : 1).filter((_, j) => j % 2).map((q) => q.p))
const NECK_LIGHT = WALL_NECK.map((c, k) => lineAlong(c, 4.6, k ? 0 : 0.06, k ? 0.94 : 1)).join('')

/*
 * Na cabeça deitada: as mangueiras da nuca que a prendem à laje, a resina que escorre do queixo e se empoça embaixo, e
 * as raízes finas que saem da mandíbula para a pedra.
 */
const NAPE_HOSES: Tube[] = [
  { c: [lure([290, 96]), lure([306, 112]), lure([300, 150]), lure([318, 168])], r: 2.2 },
  { c: [lure([284, 112]), lure([296, 132]), lure([284, 160]), lure([296, 172])], r: 1.8 },
]
const JAW_ROOTS = [196, 218, 240, 262].map((x, k) => cubic([lure([x, 132]), lure([x - 3, 137]), lure([x + 4, 142]), lure([x - 2 + k, 148])]))
const CHIN_RESIN = [streak(lure([176, 132]), 6, -0.6), streak(lure([206, 136]), 8, 0.4), streak(lure([244, 136]), 5, 0)]

/*
 * O que é da parede e prende o relevo a ela: o soquete de pedra onde entra cada veia, com o fluido aceso no fundo a
 * partir da fase 1; as raízes que saem das pontas das costelas e se enfiam na pedra; a calha da beira da laje, por onde
 * o fluido corre até ele, com os ralos e o que transborda escorrendo pela frente; as manchas de resina onde ele toca a
 * laje; as rachaduras da laje na fase 2; e, nas pontas da laje, os restos do que a isca atraiu.
 */
const RIB_ROOTS = WALL_RIBS.filter((_, k) => k % 2 === 0).flatMap((c, k) => {
  const { p, tx, ty } = nodeAt(c, 0.5)
  return [-1, 1].map((j) => cubic([p, add(p, [-ty * 5 - 2, tx * 5 + j * 3]), add(p, [-ty * 9 - 6, tx * 9 + j * 6]), add(p, [-ty * 13 - 10 - k * 2, tx * 13 + j * 9])]))
})
const GUTTERS = ['M126 302.4H380', 'M638 302.4H398']
const GRATES = [180, 300, 478, 598]
const SPILL = [150, 238, 344, 434, 540, 626]
const SLAB_CRACKS = ([[[150, 302], [176, 326]], [[282, 302], [270, 328]], [[452, 302], [470, 328]], [[600, 302], [586, 326]]] as [Pt, Pt][]).map(([a, b], k) => crack(a, b, 5, 3, 11140 + k * 9)).join('')
const RESIN_POOLS: [Pt, number][] = [[[316, 307], 14], [[mirror([316, 0])[0], 307], 14], [[456, 307], 22], [[512, 306], 16], [[230, 304], 18]]
// Uma caveira alongada de vítima, deitada de lado em p, no tamanho s: o crânio, a órbita, a boca e o osso do queixo.
const victim = ([x, y]: Pt, s: number) => ({
  skull: `M${num(x - 6 * s)} ${num(y)}Q${num(x - 7 * s)} ${num(y - 6 * s)} ${num(x)} ${num(y - 6.4 * s)}Q${num(x + 9 * s)} ${num(y - 6 * s)} ${num(x + 11 * s)} ${num(y - 2 * s)}Q${num(x + 8 * s)} ${num(y + 1 * s)} ${num(x + 2 * s)} ${num(y + 0.6 * s)}Q${num(x - 2 * s)} ${num(y + 2 * s)} ${num(x - 6 * s)} ${num(y)}Z`,
  eye: [x - 1.6 * s, y - 2.6 * s] as Pt,
  jaw: `M${num(x - 4 * s)} ${num(y + 0.8 * s)}Q${num(x - 2 * s)} ${num(y + 2.6 * s)} ${num(x + 3 * s)} ${num(y + 1.6 * s)}`,
  teeth: samples(5).slice(1, -1).map((u) => `M${num(x - 4 * s + u * 7 * s)} ${num(y + 0.6 * s)}v${num(1.2 * s)}`).join(''),
})
const VICTIMS: [Pt, number, number][] = [[[132, 299], 1, -8], [[622, 298], 1.2, 10], [[640, 301], 0.8, -20]]
const OFFERINGS: [Pt, number, number][] = [[[118, 301], 30, 1], [[146, 301], -20, 0.8], [[606, 302], 60, 1.1], [[632, 304], -40, 0.9], [[648, 300], 10, 0.7]]

function Fusion({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      {VEINS.map(([, [x, y]], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={4.4} fill={def.url('bio-socket')} stroke="#3A4442" strokeWidth={0.8} />
          <circle cx={x} cy={y} r={2.8} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d={cog([x, y], 4.6, 5.8, 8)} fill="#2A3232" stroke={INK} strokeWidth={0.3} />
          {phase > 0 && <circle className="bio-pulse" cx={x} cy={y} r={1.8} fill={LIFE} opacity={0.35 + phase * 0.25} style={vars({ '--d': `${num(-noise(11150 + k) * 2)}s` })} />}
        </g>
      ))}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? MIRROR : undefined}>
          {RIB_ROOTS.map((d, k) => <Cord key={k} d={d} r={0.7} tone={FIBER} lit={phase * 0.2} seed={11160 + k + side * 8} />)}
        </g>
      ))}
    </g>
  )
}

function Slab({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      {GUTTERS.map((d, k) => (
        <g key={k} fill="none">
          <path d={d} stroke={INK} strokeWidth={2.8} />
          <path d={d} stroke="#0E1414" strokeWidth={1.6} />
          {phase > 0 && <path className="bio-feed" d={d} stroke={LIFE} strokeWidth={1.1} strokeDasharray="6 18" opacity={0.35 + phase * 0.3} style={vars({ '--t': `${[3, 2, 0.9][phase]}s` })} />}
          <path d={d} stroke="#7E8886" strokeWidth={0.4} opacity={0.35} transform="translate(0 1.6)" />
        </g>
      ))}
      {GRATES.map((x) => (
        <g key={x}>
          <rect x={x - 8} y={321} width={16} height={6} rx={1} fill="#040606" stroke="#4A5452" strokeWidth={0.6} />
          {phase > 0 && <rect className="bio-pulse" x={x - 7} y={323} width={14} height={3} fill={LIFE} opacity={0.15 + phase * 0.15} />}
          <path d={samples(6).slice(1, -1).map((u) => `M${num(x - 8 + u * 16)} 321v6`).join('')} stroke="#5A6462" strokeWidth={0.8} />
        </g>
      ))}
      {!STILL && phase > 0 && SPILL.map((x, k) => <Drip key={x} at={[x, 304]} d={-noise(11170 + k) * 2.4} fall={22} r={1.1} />)}
      {phase === 2 && (
        <g className="bio-crack-in">
          <path d={SLAB_CRACKS} fill="none" stroke={INK} strokeWidth={1.8} />
          <path d={SLAB_CRACKS} fill="none" stroke={LIFE} strokeWidth={0.6} opacity={0.6} />
        </g>
      )}
      {RESIN_POOLS.map(([[x, y], rx], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={rx} ry={2.6} fill={def.url('bio-oil')} />
          <ellipse cx={x - rx * 0.3} cy={y - 0.6} rx={rx * 0.35} ry={0.6} fill={OIL_SHEEN} opacity={0.35} />
        </g>
      ))}
      {OFFERINGS.map(([[x, y], turn, s], k) => (
        <g key={k} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
          <path d="M-7 -1.2Q-8.6 -2.6 -7.4 -3.4Q-6 -3 -5.6 -1.6H5.6Q6 -3 7.4 -3.4Q8.6 -2.6 7 -1.2Q8.6 0.2 7.4 1.4Q6 1 5.6 -0.4H-5.6Q-6 1 -7.4 1.4Q-8.6 0.2 -7 -1.2Z" fill={k % 2 ? BONE_DARK : BONE} stroke={INK} strokeWidth={0.4} />
          <path d="M-5 -1.6h10" stroke="#C8C6B8" strokeWidth={0.4} opacity={0.5} />
        </g>
      ))}
      {VICTIMS.map(([p, s, turn], k) => {
        const v = victim(p, s)
        return (
          <g key={k} transform={`rotate(${turn} ${pt(p)})`}>
            <path d={v.skull} fill={k % 2 ? BONE_DARK : '#7A786C'} stroke={INK} strokeWidth={0.5} />
            <path d={`M${num(p[0] - 4 * s)} ${num(p[1] - 4.6 * s)}Q${num(p[0] + 2 * s)} ${num(p[1] - 6.6 * s)} ${num(p[0] + 8 * s)} ${num(p[1] - 3.6 * s)}`} fill="none" stroke="#C8C6B8" strokeWidth={0.5} opacity={0.4} />
            <ellipse cx={v.eye[0]} cy={v.eye[1]} rx={1.8 * s} ry={1.3 * s} fill={INK} />
            <path d={v.jaw} fill="none" stroke={INK} strokeWidth={0.9} />
            <path d={v.teeth} stroke="#C8C6B8" strokeWidth={0.4} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * O resto do relevo. Nas vértebras: os forames dos processos transversos, as facetas das juntas no alto, a crista acesa
 * e as rachaduras do tempo em algumas; com a isca acordando, o fluido acende no forame do meio, por onde passa a medula,
 * que é uma mangueira correndo por trás delas. Nas costelas, a haste que liga cada uma à coluna e, entre as de baixo, a
 * cortina de resina que a fase 2 rasga quando elas se abrem, deixando os fiapos pendurados. No coração, os átrios. Na
 * frente do braço, a membrana que vai do ombro ao punho. Nas juntas onde as mangueiras do teto entram, a flange de
 * metal, que racha em volta na fase 2.
 */
const VERTEBRA_CRACKS = [1, 4, 7, 9].map((k) => {
  const [[x, y], w] = VERTEBRAE[k]
  return crack([x - w + 2, y + 1], [x - 3, y + 4], 3, 1.2, 11200 + k * 5)
}).join('')
const SPINAL_CORD: Tube = { c: [[AXIS, 100], [AXIS, 150], [AXIS, 200], [AXIS, 246]], r: 3 }
const RIB_LINKS = WALL_RIBS.map((c): [Pt, Pt] => [add(c[0], [-1.5, 4.6]), at(c, 0.15)])
// A cortina entre as costelas k e k + 1, perto das pontas, e os fiapos que sobram dela em cada uma, rasgada.
const RIB_CURTAINS = [0, 2, 4].map((k) => {
  const [a, b, a2, b2] = [at(WALL_RIBS[k], 0.7), at(WALL_RIBS[k + 1], 0.7), at(WALL_RIBS[k], 0.9), at(WALL_RIBS[k + 1], 0.9)]
  return {
    k,
    web: `M${pt(a)}Q${pt(add(mid(a, a2), [-3, 0]))} ${pt(a2)}Q${pt(add(mid(a2, b2), [-4, 2]))} ${pt(b2)}Q${pt(add(mid(b, b2), [-3, 0]))} ${pt(b)}Q${pt(add(mid(a, b), [3, 2]))} ${pt(a)}Z`,
    folds: [0.3, 0.6].map((u) => `M${pt(mid(a, a2, u))}Q${pt(add(mid(mid(a, a2, u), mid(b, b2, u)), [-2, 1]))} ${pt(mid(b, b2, u))}`).join(''),
    torn: [streak(mid(a, a2, 0.3), 7, -1), streak(mid(a, a2, 0.75), 4, 0.6)],
  }
})
const ATRIUM: Pt = [377, 161]
const ATRIUM_RIDGES = [-0.5, 0, 0.5].map((j) => `M${num(ATRIUM[0] - 5)} ${num(ATRIUM[1] + j * 3)}Q${ATRIUM[0]} ${num(ATRIUM[1] + j * 3 - 1.6)} ${num(ATRIUM[0] + 5)} ${num(ATRIUM[1] + j * 3)}`).join('')
const PROPATAGIUM = `M${pt(WRIST)}Q306 110 ${pt(SHOULDER)}L${pt(ELBOW)}Z`
const PROPATAGIUM_FOLDS = [0.22, 0.45, 0.68, 0.86].map((u) => {
  const a = mid(WRIST, SHOULDER, u)
  return `M${pt(mid(ELBOW, a, 0.2))}Q${pt(add(mid(ELBOW, a, 0.6), [2, -1]))} ${pt(add(a, [0, 2.4]))}`
}).join('')
const THUMB_CORD = lineAlong(limb(WRIST, THUMB), 2.6, 0.12, 0.88)
const SCAPULA_CRACK = crack([350, 110], [364, 136], 4, 2, 11210)
const ILIUM_CRACK = crack([348, 244], [370, 262], 4, 2, 11220)
const SACRUM_CRACK = crack([386, 248], [391, 270], 3, 1.4, 11230)
const HUMERUS_CRACK = crack(at(HUMERUS, 0.3), at(HUMERUS, 0.62), 3, 1, 11234)
const SPUR = blade(add(ANKLE, [2.6, -1.6]), [0.8, -0.6], 6, 1.4)
// As pontas das mangueiras do teto no osso: no crânio, na boca, na escápula da direita e no joelho da direita.
const PORTS_HEAD = CEILING.slice(0, 3).map(({ c, r }): [Pt, number] => [c[3], r])
const PORT_SCAPULA: [Pt, number] = [CEILING[3].c[3], CEILING[3].r]
const PORT_KNEE: [Pt, number] = [mirror(CEILING[5].c[3]), CEILING[5].r]

function Port({ at: p, r, phase }: { at: Pt; r: number; phase: number }) {
  const def = useDef()
  return (
    <g>
      <circle cx={p[0] + 0.8} cy={p[1] + 1} r={r * 2.2} fill={INK} opacity={0.5} />
      <circle cx={p[0]} cy={p[1]} r={r * 2.2} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
      <circle cx={p[0]} cy={p[1]} r={r * 1.5} fill={INK} />
      {phase > 0 && <circle className="bio-pulse" cx={p[0]} cy={p[1]} r={r * 1.2} fill={def.url('wall-heart')} opacity={0.4 + phase * 0.3} />}
      <Bolts list={around(p, r * 1.85, 5, 30)} r={0.7} />
      {phase === 2 && <path d={around(p, r * 2.2, 4, 10).map((q, k) => crack(q, add(q, [(q[0] - p[0]) * 1.4, (q[1] - p[1]) * 1.4]), 2, 1, 11240 + k)).join('')} fill="none" stroke={INK} strokeWidth={0.6} />}
    </g>
  )
}

/*
 * Ao acordar, o que a convulsão arranca da parede antes das partes: os cravos das asas saltam quando cada asa se
 * arranca, e cada soquete das veias cospe lascas de pedra quando a parede racha.
 */
const PINS_OUT = [0, 1].flatMap((side) => PINS.map(([p], k): [Pt, Pt, number] => {
  const q = side ? mirror(p) : p
  return [q, [(q[0] - AXIS) * 0.35 + (noise(11250 + k + side * 3) - 0.5) * 20, 50 + noise(11256 + k + side * 3) * 60], MORPH[side ? 'wing1' : 'wing0'].start + k * 0.04]
}))
const SOCKET_CHIPS = VEINS.flatMap(([, p], k) => [0, 1].map((j): [Pt, Pt, number] => [p, [(p[0] - CHEST[0]) * 0.3 + (j ? 10 : -10), 40 + noise(11260 + k * 2 + j) * 70], 0.8 + noise(11280 + k) * 0.25]))

/*
 * O fecho do arco: em vez do medalhão, uma caveira de frente, de crânio alongado para cima e nervurado, com as órbitas
 * fundas (acesas a partir da fase 1), a cavidade do nariz, a fileira de dentes e os dois tubos que saem dos cantos da
 * boca e descem pelas colunas do arco.
 */
const KEYSTONE = 'M388 12C398 12 404 20 403 30C402 38 398 42 396 46L380 46C378 42 374 38 373 30C372 20 378 12 388 12Z'
const KEYSTONE_RIBS = 'M383 14Q381.6 21 381 27M388 12.4V25M393 14Q394.4 21 395 27M379 18Q377 23 377 28M397 18Q399 23 399 28'
const KEYSTONE_SOCKETS = 'M378.6 29.6Q382.6 25 387 29.4Q383.6 34.4 378.6 29.6ZM389 29.4Q393.4 25 397.4 29.6Q392.4 34.4 389 29.4Z'
const KEYSTONE_NOSE = 'M386.6 35.4L388 31.6L389.4 35.4L388 37.2Z'
const KEYSTONE_TEETH = `M380 40.4Q388 42.6 396 40.4${samples(8).slice(1, -1).map((u) => `M${num(380.6 + u * 14.8)} ${num(41 + Math.sin(u * Math.PI) * 1.1)}v3.6`).join('')}M380.6 45Q388 47.6 395.4 45`
const KEYSTONE_TUBES = ['M379 42C372 46 368 52 362 58', 'M397 42C404 46 408 52 414 58']

/*
 * Os tubos de órgão: a boca de cada um (a fenda de onde sai o som, acesa a partir da fase 1), o pé cônico, o aro do
 * topo e o someiro, a caixa de vento em que todos se apoiam.
 */
const PIPE_MOUTHS = PIPES.map(([x, h, r]) => `M${num(x - r * 0.6)} ${num(306 - h * 0.2)}L${num(x + r * 0.6)} ${num(306 - h * 0.2)}L${num(x + r * 0.4)} ${num(306 - h * 0.2 - r * 1.2)}Q${x} ${num(306 - h * 0.2 - r * 1.6)} ${num(x - r * 0.4)} ${num(306 - h * 0.2 - r * 1.2)}Z`).join('')
const PIPE_LIPS = PIPES.map(([x, h, r]) => `M${num(x - r * 0.7)} ${num(306 - h * 0.2 + 0.8)}H${num(x + r * 0.7)}`).join('')
const PIPE_FEET = PIPES.map(([x, , r]) => `M${num(x - r)} 296L${num(x - r * 0.5)} 306H${num(x + r * 0.5)}L${num(x + r)} 296`).join('')
const WIND_CHESTS = [[140, 212], [568, 638]].map(([x0, x1]) => `M${x0} 294H${x1}V306H${x0}Z`).join('')
const WIND_CHEST_SEAMS = [[140, 212], [568, 638]].flatMap(([x0, x1]) => samples(6).slice(1, -1).map((u) => `M${num(x0 + (x1 - x0) * u)} 294.6V305.4`)).join('')

/*
 * A sombra do relevo na pedra do fundo, puxada para a direita e para baixo (a luz vem do alto à esquerda), que dá a ele
 * o volume de quem salta da parede. É da parede e some com ela na ruptura.
 */
const SHADOW_SHIFT = 'translate(3.4 4.2)'

/*
 * Os pulmões-fole dos dois lados do coração, por trás das costelas: sacos sanfonados que respiram com a gaiola, com as
 * dobras acesas por dentro a partir da fase 1 e o brônquio de mangueira subindo para a coluna.
 */
const LUNG = 'M368 132Q352 134 346 152Q340 178 346 204Q352 222 366 226Q372 206 372 180Q372 150 368 132Z'
const LUNG_FOLDS = samples(10).slice(1, -1).map((u) => {
  const y = 134 + u * 90
  return `M${num(347 - Math.sin(u * Math.PI) * 4)} ${num(y)}Q358 ${num(y + 3)} ${num(371.4 - Math.sin(u * Math.PI) * 0.5)} ${num(y)}`
}).join('')
const BRONCHUS = 'M381 120Q373 124 368 134'

/*
 * A pálpebra da órbita da cabeça deitada (nas coordenadas do DragonHead): fechada na fase 0, uma membrana escura sobre
 * a órbita apagada; na fase 1, só a de baixo, meio aberta; na 2, recolhida.
 */
const LID_HALF = 'M214 90.5Q230 85 247.6 85.6Q253 87 245 92.5Q230 97 214 90.5Z'
const LID_SEAM = 'M215.6 88.6Q231 92 248 85.6'
const LID_HALF_SEAM = 'M216 89.6Q231 86.6 247 86.6'

/*
 * Os rasgos antigos da borda da membrana, com as fibras esfiapadas atravessando, e os capilares entre as veias.
 */
const NOTCHES = [[WING_TIPS[1], WING_TIPS[2], 0.4], [WING_TIPS[2], FLANK, 0.62]].map(([a, b, u]) => {
  const [pa, pb] = [a as Pt, b as Pt]
  const c = mid(mid(pa, pb), WRIST, 0.24)
  const t = u as number
  const p: Pt = [(1 - t) * (1 - t) * pa[0] + 2 * t * (1 - t) * c[0] + t * t * pb[0], (1 - t) * (1 - t) * pa[1] + 2 * t * (1 - t) * c[1] + t * t * pb[1]]
  const len = dist(pa, pb)
  const [tx, ty] = [(pb[0] - pa[0]) / len, (pb[1] - pa[1]) / len]
  const inward = mid(p, WRIST, 7 / dist(p, WRIST))
  return {
    cut: `M${pt(add(p, [-tx * 3.4, -ty * 3.4]))}L${pt(inward)}L${pt(add(p, [tx * 3.4, ty * 3.4]))}Z`,
    fibers: [0.3, 0.55, 0.8].map((f) => `M${pt(mid(add(p, [-tx * 3.4, -ty * 3.4]), inward, f))}L${pt(mid(add(p, [tx * 3.4, ty * 3.4]), inward, f + 0.08))}`).join(''),
  }
})
const CAPILLARIES = Array.from({ length: 42 }, (_, k) => {
  const a = WING_FAN[0] + noise(11300 + k) * (WING_FAN[1] - WING_FAN[0])
  const p = ray(WRIST, a, 18 + noise(11310 + k) * 120)
  const turn = a + (noise(11320 + k) - 0.5) * 2.4
  return `M${pt(p)}q${num(Math.cos(turn) * 4)} ${num(Math.sin(turn) * 4)} ${num(Math.cos(turn + 0.6) * 9)} ${num(Math.sin(turn + 0.6) * 9)}`
}).join('')

/*
 * A crosta do sono: na fase 0 o relevo está coberto de placas de calcário, como quem dorme ali há séculos; ao entrar na
 * fase 1 elas se soltam e caem em lascas (bio-fling), e não voltam. Cada lista é da parte dela: as da asa, as do
 * tronco e as da pata só do lado esquerdo (o direito é o espelho); as da cauda e da cabeça, na tela.
 */
const CRUST_WING: [Pt, number][] = [[at(HUMERUS, 0.5), 4], [at(limb(ELBOW, WRIST), 0.45), 3.4], [at(fingerBone(WING_TIPS[1]), 0.3), 3], [mid(ELBOW, FLANK, 0.5), 5], [[262, 150], 4]]
const CRUST_CHEST: [Pt, number][] = [[at(WALL_RIBS[2], 0.55), 3.6], [at(WALL_RIBS[4], 0.5), 4], [at(WALL_RIBS[6], 0.45), 3.4], [[360, 116], 4.4], [[356, 250], 4]]
const CRUST_LEG: [Pt, number][] = [[at(LEG_BONES[0][0], 0.5), 3.6], [at(LEG_BONES[1][0], 0.5), 3]]
const CRUST_TAIL: [Pt, number][] = [[at(WALL_TAIL[0], 0.3), 4], [at(WALL_TAIL[0], 0.65), 3.6], [at(WALL_TAIL[1], 0.4), 3]]
const CRUST_HEAD: [Pt, number][] = [[lure([200, 76]), 4.6], [lure([268, 72]), 3.6]]

function Crust({ list, phase, seed }: { list: [Pt, number][]; phase: number; seed: number }) {
  if (phase > 1) return null
  return (
    <g>
      {list.map(([p, r], k) => phase === 0 ? (
        <g key={k}>
          <path d={blob(p, r, r * 0.72, seed + k, 0.6, noise(seed + k) * 180)} fill="#6E6C62" stroke="#2A2A24" strokeWidth={0.4} opacity={0.9} />
          <path d={blob(add(p, [-r * 0.25, -r * 0.2]), r * 0.45, r * 0.3, seed + k + 20, 0.5)} fill="#9A988C" opacity={0.5} />
          <path d={[0, 1, 2].map((j) => { const [x, y] = add(p, jitter(seed + k * 3 + j, r)); return `M${num(x)} ${num(y)}h0.6` }).join('')} stroke="#2A2A24" strokeWidth={0.6} strokeLinecap="round" />
        </g>
      ) : (
        <g key={k}>
          {[0, 1, 2].map((j) => {
            const [x, y] = add(p, jitter(seed + k * 3 + j + 40, r))
            return (
              <path key={j} className="bio-fling" d={`M${num(x - 1.4)} ${num(y)}L${num(x)} ${num(y - 1.2)}L${num(x + 1.6)} ${num(y + 0.2)}L${num(x + 0.2)} ${num(y + 1.2)}Z`} fill="#6E6C62" stroke="#2A2A24" strokeWidth={0.3}
                style={vars({ '--dx': `${num((noise(seed + k * 3 + j + 60) - 0.5) * 24)}px`, '--dy': `${num(40 + noise(seed + k * 3 + j + 70) * 60)}px`, '--turn': `${num((noise(seed + k * 3 + j + 80) - 0.5) * 500)}deg`, animationDelay: `${num(noise(seed + k + 90) * 0.6)}s` })} />
            )
          })}
        </g>
      ))}
    </g>
  )
}

/*
 * O resto do detalhe miúdo: as almofadas dos dedos dos pés; as janelas da traqueia, que acendem na fase 2; a placa do
 * púbis, que fecha a bacia embaixo; e as janelas da bainha da cauda, que acendem a partir da fase 1.
 */
const TOE_PADS = TOES.map((tip) => at(toeOf(tip), 0.32))
const TRACHEA_WINDOWS = WALL_NECK.flatMap((c, k) => track(c, 8, k ? 0.1 : 0.2, k ? 0.8 : 0.9).filter((_, j) => j % 2).map((q) => off(q, -3.4)))
const PUBIS = 'M380 288Q389 293 398 288L398 295Q389 300 380 295Z'
const TAIL_WINDOWS = WALL_TAIL.flatMap((c, k) => (k ? [0.25, 0.55] : [0.2, 0.45, 0.7]).map((t) => off(nodeAt(c, t), k ? -1 : -2)))

/*
 * Ao acordar, quando cada parte se arranca da parede: lascas de pedra e fiapos de resina saltando do ponto de onde ela
 * sai, no começo do voo dela.
 */
const TEAR_CHIPS = (Object.keys(MORPH) as Part[]).flatMap((part, k) => [0, 1, 2, 3].map((j): [Pt, Pt, number, number] => {
  const { o, start } = MORPH[part]
  return [add(o, jitter(11400 + k * 8 + j, 18)), [(noise(11460 + k * 8 + j) - 0.5) * 70, 50 + noise(11520 + k * 8 + j) * 80], (noise(11580 + k * 8 + j) - 0.5) * 600, start + j * 0.04]
}))

/*
 * As engrenagens escondidas nas juntas: uma coroa dentada por trás do nó de cada junta da asa e da pata, com os raios
 * vazados. Na fase 2 giram, cada uma no seu tempo, como quem testa o mecanismo antes de acordar. Ponto, raio da coroa,
 * dentes e o período (s; o sinal dá o sentido).
 */
const WING_COGS: [Pt, number, number, number][] = [[SHOULDER, 8.4, 14, 7], [ELBOW, 7, 12, -5], [WRIST, 6.4, 11, 4]]
const LEG_COGS: [Pt, number, number, number][] = [[KNEE, 7.4, 12, -6], [ANKLE, 5.6, 10, 4.5]]

function JointCogs({ list, phase }: { list: [Pt, number, number, number][]; phase: number }) {
  const def = useDef()
  return (
    <g>
      {list.map(([p, r, n, t], k) => (
        <g key={k} className={phase === 2 ? 'bio-spin' : undefined} style={vars({ '--t': `${Math.abs(t)}s`, '--turn': `${Math.sign(t) * 360}deg`, transformOrigin: origin(p) })}>
          <path d={cog(p, r, r + 1.8, n)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
          <circle cx={p[0]} cy={p[1]} r={r} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
          <path d={around(p, r * 0.62, 5, k * 20).map((q) => `M${pt(q)}a${num(r * 0.2)} ${num(r * 0.2)} 0 1 0 0.01 0`).join('')} fill={INK} />
          <circle cx={p[0]} cy={p[1]} r={r * 0.82} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
        </g>
      ))}
    </g>
  )
}

/*
 * A nadadeira da ponta da cauda: a vela de membrana antes do ferrão, do lado de dentro da curva (o de fora é o das
 * lâminas), esticada em raios de osso que se abrem para trás.
 */
const TAIL_VANES = [-1].map((s) => {
  const rays = [0.5, 0.64, 0.78, 0.92].map((t, j) => {
    const q = nodeAt(WALL_TAIL[1], t)
    const len = 26 - j * 4
    return [q.p, [q.p[0] + (q.nx * s - q.tx * 0.25) * len, q.p[1] + (q.ny * s - q.ty * 0.25) * len]] as [Pt, Pt]
  })
  return {
    skin: `M${pt(rays[0][0])}L${pt(rays[0][1])}${rays.slice(1).map(([, tip], j) => `Q${pt(mid(mid(rays[j][1], tip), rays[j][0], 0.1))} ${pt(tip)}`).join('')}L${pt(rays[rays.length - 1][0])}Z`,
    rays: rays.map(([a, b]) => `M${pt(a)}L${pt(b)}`).join(''),
    tips: rays.map(([, b]) => b),
  }
})

/*
 * Os feixes de fibra ao longo da coxa e da canela, como músculos de cabo, por fora do osso; e as ampolas fundidas nos
 * ossos longos, uma janela de vidro com o fluido que sobe a cada fase.
 */
const LEG_FIBERS = [[0, -5.6], [0, 5.2], [1, -4.4], [1, 4]].map(([k, d]) => lineAlong(LEG_BONES[k][0], d, 0.12, 0.88))
const AMPOULES: [Pt, Pt][] = [[at(HUMERUS, 0.36), at(HUMERUS, 0.62)], [at(limb(ELBOW, WRIST), 0.3), at(limb(ELBOW, WRIST), 0.58)]]
const LEG_AMPOULE: [Pt, Pt] = [at(LEG_BONES[0][0], 0.3), at(LEG_BONES[0][0], 0.6)]

function Ampoule({ a, b, w, phase }: { a: Pt; b: Pt; w: number; phase: number }) {
  return (
    <g>
      <path d={bar(a, b, w)} fill={INK} stroke={METAL} strokeWidth={0.5} strokeLinejoin="round" />
      <path className={phase ? 'bio-pulse' : undefined} d={bar(a, mid(a, b, [0.15, 0.55, 0.95][phase]), w * 0.6)} fill={phase ? LIFE : '#2A3432'} opacity={0.4 + phase * 0.25} />
      <path d={bar(mid(a, b, 0.1), mid(a, b, 0.9), w * 0.18)} fill="#FFFFFF" opacity={0.12} transform={`translate(${num(-w * 0.35)} ${num(-w * 0.35)})`} />
      {[a, b].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={w * 0.9} fill={METAL} stroke={INK} strokeWidth={0.4} />)}
    </g>
  )
}

// A mangueira ao longo das duas colunas do arco, presa à pedra, que leva o fluido do fecho até a laje.
const ARCH_HOSES = [ARCH_L, ARCH_R].map((c) => lineAlong(c, c === ARCH_L ? -11 : 11, 0.08, 0.9))

// Os sacos da membrana se rasgando na fase 2: a fenda acesa ao comprido e a gosma pendendo dela.
const SAC_SPLITS = SACS.map(([[x, y], r]) => ({
  split: `M${num(x - r * 0.3)} ${num(y - r * 1.1)}L${num(x + r * 0.15)} ${num(y - r * 0.4)}L${num(x - r * 0.2)} ${num(y + r * 0.2)}L${num(x + r * 0.25)} ${num(y + r * 1.05)}`,
  ooze: `M${num(x + r * 0.25)} ${num(y + r * 1.05)}q${num(r * 0.2)} ${num(r * 0.6)} 0 ${num(r * 1.3)}`,
}))

/*
 * A cabeça deitada: os dois tubos nervurados correndo pelo alto do focinho, da narina à órbita; a baba que pende entre
 * os dentes a partir da fase 1 (acesa na 2); e, na 2, a lágrima de fluido escorrendo da órbita.
 */
const SNOUT_TUBES = [[[150, 100], [172, 94], [196, 92], [214, 88]], [[156, 104], [178, 99], [200, 98], [216, 94]]].map((c) => cubic((c as Pt[]).map(lure)))
const SLAVER = [172, 194, 214, 236].map((x, k) => {
  const [a, b] = [lure([x, 113 + k * 0.6]), lure([x + 1, 121 + k * 0.4])]
  return `M${pt(a)}Q${num(a[0] + 1.6)} ${num((a[1] + b[1]) / 2)} ${pt(b)}`
})
const EYE_TEAR = (() => {
  const [x, y] = lure([238, 92])
  return `M${num(x)} ${num(y)}Q${num(x - 1.4)} ${num(y + 6)} ${num(x + 0.4)} ${num(y + 11)}`
})()

/*
 * As hastes que correm ao longo do pescoço, do lado das veias: um pistão por trecho, da base da cabeça aos ombros, que
 * bombeia na fase 2.
 */
const NECK_RODS = WALL_NECK.map((c): [Pt, Pt, Pt] => [off(nodeAt(c, 0.14), -15), off(nodeAt(c, 0.5), -15), off(nodeAt(c, 0.86), -15)])

/*
 * Os respiros das juntas: na fase 2, as juntas soltam vapor pelas frestas, como uma máquina que aquece antes de
 * andar. Ponto e o rumo do vapor (o lado esquerdo; o direito é o espelho).
 */
const JOINT_VENTS: [Pt, Pt][] = [[SHOULDER, [-10, -26]], [ELBOW, [-18, -14]], [KNEE, [-16, -10]], [[352, 252], [-20, -6]]]

// O pistão que prende a bacia ao fêmur, do ílio à coxa.
const HIP_PISTON: [Pt, Pt, Pt] = [[350, 244], [340, 232], at(LEG_BONES[0][0], 0.42)]

/*
 * As placas de fusão: onde o relevo encontra a pedra, nas pontas da asa, no focinho, na ponta da cauda e embaixo dos
 * pés, a carne vira chapa rebitada soldada na parede, com o cordão de solda aceso a partir da fase 1.
 */
const FUSION_PLATES: [Pt, number, number][] = [[WING_TIPS[0], 9, 0], [mirror(WING_TIPS[0]), 9, 1], [WING_TIPS[2], 7, 2], [mirror(WING_TIPS[2]), 7, 3], [lure([142, 108]), 8, 4], [TAIL_END.p, 7, 5], [[318, 309], 8, 6], [mirror([318, 309]), 8, 7]]
const plate = ([x, y]: Pt, r: number, seed: number) => `M${samples(7).slice(0, -1).map((u) => pt(ray([x, y], u * 2 * Math.PI + noise(11900 + seed) * 2, r * (0.8 + noise(11910 + seed * 7 + Math.round(u * 7)) * 0.4)))).join('L')}Z`
const PLATE_CRACKS = FUSION_PLATES.map(([p, r], k) => crack(p, ray(p, noise(11930 + k) * 6.28, r * 1.9), 3, 2, 11940 + k * 5)).join('')

/*
 * As gavinhas de resina que escorrem do relevo para a parede: da borda da asa, das pontas das costelas e da cauda,
 * curvas que afinam até uma gota, escuras, com o brilho do óleo; na fase 2 o fluido corre por dentro delas.
 */
const TENDRILS = [
  ...[0.15, 0.4, 0.65, 0.9].map((u) => mid(WING_TIPS[1], WING_TIPS[2], u)),
  ...[0.3, 0.7].map((u) => mid(WING_TIPS[2], FLANK, u)),
  ...WALL_RIBS.filter((_, k) => k % 3 === 1).map((c) => at(c, 1)),
  at(WALL_TAIL[0], 0.85), at(WALL_TAIL[1], 0.3),
].flatMap((p, k): [Pt, Pt][] => {
  const a = Math.atan2(p[1] - CHEST[1], p[0] - CHEST[0]) + (noise(11960 + k) - 0.5) * 0.8
  const len = 14 + noise(11980 + k) * 14
  const end = add(ray(p, a, len), [0, len * 0.5])
  return k > 7 ? [[p, end]] : [[p, end], [mirror(p), mirror(end)]]
}).map(([p, end], k) => {
  const bend = add(mid(p, end), [(noise(12000 + k) - 0.5) * 8, 3])
  return {
    body: `M${pt(add(p, [-1.4, 0]))}Q${pt(add(bend, [-0.8, 0]))} ${pt(end)}Q${pt(add(bend, [0.8, 0]))} ${pt(add(p, [1.4, 0]))}Z`,
    core: `M${pt(p)}Q${pt(bend)} ${pt(end)}`,
    drop: end,
  }
})

/*
 * Os crânios no lado de fora das colunas do arco, entre as mangueiras e a pedra, como num ossuário: de frente, com as
 * órbitas, o nariz e os dentes; acendem por dentro a partir da fase 1, do pé para o fecho.
 */
const skullFront = ([x, y]: Pt, s: number) => ({
  cap: `M${num(x - 3.6 * s)} ${num(y + 1.6 * s)}C${num(x - 4.6 * s)} ${num(y - 4 * s)} ${num(x - 2 * s)} ${num(y - 5.4 * s)} ${num(x)} ${num(y - 5.4 * s)}C${num(x + 2 * s)} ${num(y - 5.4 * s)} ${num(x + 4.6 * s)} ${num(y - 4 * s)} ${num(x + 3.6 * s)} ${num(y + 1.6 * s)}L${num(x + 2.4 * s)} ${num(y + 4 * s)}H${num(x - 2.4 * s)}Z`,
  holes: `M${num(x - 2.8 * s)} ${num(y - 0.8 * s)}q${num(1.2 * s)} ${num(-1.8 * s)} ${num(2.2 * s)} ${num(0.2 * s)}q${num(-1 * s)} ${num(1.2 * s)} ${num(-2.2 * s)} ${num(-0.2 * s)}ZM${num(x + 0.6 * s)} ${num(y - 0.6 * s)}q${num(1 * s)} ${num(-2 * s)} ${num(2.2 * s)} ${num(-0.2 * s)}q${num(-1.2 * s)} ${num(1.4 * s)} ${num(-2.2 * s)} ${num(0.2 * s)}ZM${num(x - 0.6 * s)} ${num(y + 2 * s)}L${num(x)} ${num(y + 0.8 * s)}L${num(x + 0.6 * s)} ${num(y + 2 * s)}Z`,
  teeth: samples(4).slice(1, -1).map((u) => `M${num(x - 2.2 * s + u * 4.4 * s)} ${num(y + 3 * s)}v${num(1.2 * s)}`).join(''),
  eyes: [[x - 1.7 * s, y - 0.7 * s], [x + 1.7 * s, y - 0.5 * s]] as Pt[],
})
const ARCH_SKULLS = [ARCH_L, ARCH_R].flatMap((c, side) => track(c, 9, 0.12, 0.84).map((q) => skullFront(off(q, side ? 20 : -20), 0.9)))

/*
 * As escamas de osso embutidas na membrana ao longo do bordo de ataque, cada uma com o rebite no meio; os esporões
 * do cotovelo e do punho; os esporões das costelas de fora; e as placas rebitadas da coxa.
 */
const SCUTES = [0.2, 0.38, 0.56, 0.74].map((u, k) => blob(mid(mid(WRIST, WING_TIPS[0], u), ELBOW, 0.12), 3.4 - k * 0.4, 2.2 - k * 0.2, 12100 + k, 0.3, -40))
const SCUTE_RIVETS = [0.2, 0.38, 0.56, 0.74].map((u) => mid(mid(WRIST, WING_TIPS[0], u), ELBOW, 0.12))
const JOINT_SPURS = [blade(ELBOW, [0.2, 1], 11, 2.4), blade(WRIST, [-0.4, -1], 9, 2), blade(SHOULDER, [-0.6, -0.8], 8, 2)].join('')
const RIB_SPURS = WALL_RIBS.map((c) => {
  const q = nodeAt(c, 0.62)
  return blade(off(q, 1.2), [q.nx * 0.8 + q.tx * 0.6, q.ny * 0.8 + q.ty * 0.6], 4.6, 1.2)
})
const THIGH_PLATES = [0.3, 0.52, 0.74].map((t) => {
  const q = nodeAt(LEG_BONES[0][0], t)
  return { d: bar(off(q, -2), off(nodeAt(LEG_BONES[0][0], t + 0.14), -2), 2.6), rivet: off(q, -2) }
})

/*
 * Os fios de resina que pendem da borda de baixo da asa, entre o último dedo e o flanco, como de uma teia velha.
 */
const WING_RESIN = [0.15, 0.32, 0.5, 0.68, 0.84].map((u, k) => streak(mid(WING_TIPS[2], FLANK, u), 5 + noise(12140 + k) * 7, (noise(12150 + k) - 0.5) * 1.2))

// Os anéis de cartilagem dos dedos da asa: os sulcos atravessando o osso, mais juntos perto do punho.
const FINGER_RINGS = WING_TIPS.map((tip) => [0.12, 0.2, 0.3, 0.54, 0.62, 0.86].map((u) => {
  const q = nodeAt(fingerBone(tip), u)
  return `M${pt(off(q, -2.4 + u))}L${pt(off(q, 2.4 - u))}`
}).join(''))

/*
 * As garras riscando a laje: a partir da fase 1, os dedos dos pés arranham a pedra diante deles, e na 2 os riscos
 * brilham com o fluido que mina deles. Pé esquerdo; o direito é o espelho.
 */
const CLAW_SCORES = TOES.flatMap(([x], k) => [0, 1].map((j) => `M${num(x - 1 + j * 2.4)} ${num(309 + k)}l${num(-4 - k)} ${num(7 + j)}`)).join('')

// O pistão da mandíbula, da nuca ao canto da boca, que range na fase 2.
const JAW_PISTON: [Pt, Pt, Pt] = [lure([278, 96]), lure([273, 108]), lure([266, 122])]

/*
 * O cordão umbilical: a mangueira grossa que sai do fundo da bacia e mergulha na calha da laje, por onde o fluido
 * desce até ele; o soquete onde entra na pedra.
 */
const UMBILICAL: Tube = { c: [[AXIS, 276], [AXIS - 8, 284], [AXIS + 8, 292], [AXIS, 303]], r: 2.8 }
const UMBILICAL_SOCKET: Pt = [AXIS, 304]

// O veneno pingando do ferrão a partir da fase 1.
const STINGER_TIP = add(TAIL_END.p, [TAIL_END.tx * 12, TAIL_END.ty * 12])

/*
 * Os arcos elétricos da fase 2: faíscas saltando das juntas de metal para a pedra do nicho, cada uma no seu tempo.
 * Do lado esquerdo; o direito é o espelho.
 */
const ARCS = ([[ELBOW, [262, 152]], [WRIST, [252, 72]], [KNEE, [302, 236]], [SHOULDER, [330, 92]]] as [Pt, Pt][]).flatMap(([a, b], k) => [crack(a, b, 6, 5, 12160 + k * 7), crack(mirror(a), mirror(b), 6, 5, 12190 + k * 7)])

/*
 * Os olhos da parede: pálpebras de carne embutidas na pedra do nicho, entre as veias. Fechadas na fase 0, entreabertas
 * na 1, com a fresta acesa, e abertas na 2, a íris de fluido com a pupila em fenda seguindo o ataque.
 */
const WALL_EYES: [Pt, number][] = [[[248, 112], 1], [[530, 112], 1], [[236, 252], 0.85], [[542, 252], 0.85], [[304, 38], 0.75], [[474, 38], 0.75]]
const eyeLid = ([x, y]: Pt, s: number, open: number) => `M${num(x - 6 * s)} ${num(y)}Q${num(x)} ${num(y - 4.4 * s)} ${num(x + 6 * s)} ${num(y)}Q${num(x)} ${num(y - 4.4 * s + open * 8 * s)} ${num(x - 6 * s)} ${num(y)}Z`

function WallEye({ at: [x, y], s, phase, k }: { at: Pt; s: number; phase: number; k: number }) {
  const def = useDef()
  const open = [0, 0.3, 0.9][phase]
  return (
    <g>
      <path d={blob([x, y], 8 * s, 5.4 * s, 12220 + k, 0.25)} fill="#1E1A1A" stroke={INK} strokeWidth={0.6} />
      <path d={`M${num(x - 6 * s)} ${num(y)}Q${num(x)} ${num(y - 4.4 * s)} ${num(x + 6 * s)} ${num(y)}Q${num(x)} ${num(y + 4.4 * s)} ${num(x - 6 * s)} ${num(y)}Z`} fill="#0A0C0C" />
      {phase > 0 && (
        <g>
          <circle className={phase === 2 ? 'bio-pulse' : undefined} cx={x} cy={y} r={2.6 * s} fill={def.url('wall-heart')} />
          <circle cx={x} cy={y} r={2 * s} fill={LIFE} opacity={0.5 + phase * 0.2} />
          <ellipse cx={x} cy={y} rx={0.5 * s} ry={1.8 * s} fill={INK} />
        </g>
      )}
      <path d={eyeLid([x, y], s, 1 - open)} fill="#3A3230" stroke={INK} strokeWidth={0.5} />
      <path d={`M${num(x - 6 * s)} ${num(y)}Q${num(x)} ${num(y - 4.4 * s + (1 - open) * 8 * s)} ${num(x + 6 * s)} ${num(y)}`} fill="none" stroke={INK} strokeWidth={0.8} />
      <path d={`M${num(x - 4 * s)} ${num(y - 2.6 * s)}Q${num(x)} ${num(y - 4.6 * s)} ${num(x + 4 * s)} ${num(y - 2.6 * s)}`} fill="none" stroke="#6A5A56" strokeWidth={0.4} opacity={0.6} />
      {[-1, 0, 1].map((j) => <path key={j} d={`M${num(x + j * 3 * s)} ${num(y - 3.2 * s + Math.abs(j) * 0.8 * s)}l${num(j * 0.8 * s)} ${num(-1.6 * s)}`} stroke={INK} strokeWidth={0.4} />)}
    </g>
  )
}

// A engrenagem grande por trás do sacro, que gira devagar na fase 2.
const PELVIC_COG: [Pt, number, number, number][] = [[[AXIS, 258], 12, 18, 14]]

/*
 * O papo sob a mandíbula: na fase 2, uma bolsa de membrana que enche e esvazia com a respiração, com as veias e o
 * fluido aceso por dentro.
 */
const GULAR = (() => {
  const [x, y] = lure([222, 131])
  return { at: [x, y] as Pt, sac: `M${num(x - 12)} ${num(y)}Q${num(x - 10)} ${num(y + 7)} ${num(x)} ${num(y + 7.4)}Q${num(x + 10)} ${num(y + 7)} ${num(x + 12)} ${num(y)}Z`, veins: `M${num(x - 8)} ${num(y + 1)}q2 4 6 5M${num(x + 1)} ${num(y + 0.6)}q-1 3 1 6M${num(x + 8)} ${num(y + 1)}q-2 4 -5 5` }
})()

// A vítima presa entre as costelas de baixo, do lado direito: o crânio deitado e os ossos da mão agarrados à costela.
const CAGED = victim([AXIS + 24, 222], 0.9)
const CAGED_HAND = [0, 1, 2, 3].map((k) => `M${AXIS + 30 + k * 1.6} ${232 + k * 0.4}q${num(0.6 - k * 0.2)} -3 ${num(-0.4 + k * 0.3)} -5.6`).join('')

/*
 * Os circuitos gravados na membrana da asa e na pedra em volta das placas de fusão: trilhas em ângulo reto com os nós
 * de solda, como numa placa, acesas a partir da fase 1.
 */
const circuit = (p: Pt, seed: number, n: number, step: number) => {
  let [x, y] = p
  const route = [`M${pt(p)}`]
  const nodes: Pt[] = []
  for (let k = 0; k < n; k++) {
    const len = step * (0.5 + noise(seed + k))
    if (k % 2) y += noise(seed + k + 40) > 0.5 ? len : -len
    else x += noise(seed + k + 40) > 0.5 ? len : -len
    route.push(`L${num(x)} ${num(y)}`)
    nodes.push([x, y])
  }
  return { route: route.join(''), nodes }
}
const WING_CIRCUITS = Array.from({ length: 10 }, (_, k) => circuit(mid(mid(WRIST, WING_TIPS[1 + (k % 2)], 0.3 + noise(12300 + k) * 0.6), ELBOW, noise(12310 + k) * 0.4), 12320 + k * 50, 4, 8))
const WALL_CIRCUITS = FUSION_PLATES.filter((_, k) => k < 4).flatMap(([p], k) => [0, 1].map((j) => circuit(p, 12900 + k * 60 + j * 30, 5, 7)))

// Os rebites da bainha da cauda, ao longo do lado de dentro da curva.
const TAIL_RIVETS = WALL_TAIL.flatMap((c, k) => track(c, k ? 6 : 10, 0.05, k ? 0.7 : 0.95).map((q) => off(q, k ? -3 : -4.6)))

/*
 * As teias do sono: nos cantos entre o relevo e a parede, teias de séculos, inteiras na fase 0; na 1 rasgadas, só os
 * fios que sobram pendendo; na 2 já não há nada. Centro, raio, ângulos (graus) e quantos fios.
 */
const WEBS: [Pt, number, number, number, number][] = [[[252, 60], 16, 200, 330, 5], [[358, 100], 12, 190, 300, 4], [[298, 248], 14, 100, 220, 5], [[528, 288], 12, 190, 320, 4], [[212, 270], 12, 150, 290, 4]]
const WEB_PARTS = WEBS.flatMap(([c, r, a0, a1, n], k) => {
  const spokes = samples(n - 1).map((u) => ray(c, rad(a0 + (a1 - a0) * u), r))
  const rings = [0.4, 0.7, 1].map((f) => spokes.map((s) => mid(c, s, f)).map((p, j) => (j ? `Q${pt(mid(mid(mid(c, spokes[j - 1], f), p), c, 0.12))} ${pt(p)}` : `M${pt(p)}`)).join(''))
  const torn = spokes.filter((_, j) => j % 2 === 0).map((s, j) => {
    const end = add(mid(c, s, 0.6), [noise(12400 + k * 5 + j) * 3, 6 + noise(12420 + k * 5 + j) * 6])
    return `M${pt(c)}Q${pt(add(mid(c, end), [2, 0]))} ${pt(end)}`
  })
  const whole = { spokes: spokes.map((s) => `M${pt(c)}L${pt(s)}`).join(''), rings: rings.join(''), torn: torn.join('') }
  return k < 3 ? [whole, { spokes: whole.spokes, rings: whole.rings, torn: whole.torn, mirror: true }] : [whole]
})

/*
 * Os poros do osso: furinhos espalhados pela diáfise do úmero, do antebraço, do fêmur e da tíbia, como no osso de
 * verdade, um pouco para os lados da linha do meio.
 */
const pores = (c: Pt[], w: number, seed: number) => track(c, 9, 0.14, 0.86).map((q, k) => off(q, (noise(seed + k) - 0.5) * w * 1.1))
const WING_PORES = [pores(HUMERUS, 4, 12500), pores(limb(ELBOW, WRIST), 3, 12520)].flat()
const LEG_PORES = [pores(LEG_BONES[0][0], 3.6, 12540), pores(LEG_BONES[1][0], 2.8, 12560)].flat()

/*
 * Os ossinhos do punho e do tornozelo, agrupados em volta da junta como no esqueleto, e o trocânter, o calombo do
 * fêmur logo abaixo da bacia.
 */
const CARPALS = around(WRIST, 4.6, 5, 200).filter((_, k) => k !== 2).map((p, k) => blob(p, 1.6, 1.2, 12580 + k, 0.2))
const TARSALS = around(ANKLE, 4.2, 5, 140).filter((_, k) => k < 4).map((p, k) => blob(p, 1.5, 1.1, 12590 + k, 0.2))
const TROCHANTER = blob(add(at(LEG_BONES[0][0], 0.12), [-4.4, 0]), 3, 2.2, 12600, 0.2)

// Os arcos hemais: os ossos em V por baixo das vértebras da cauda, do lado de dentro da curva.
const CHEVRONS = WALL_TAIL.flatMap((c, k) => track(c, k ? 6 : 9, 0.08, k ? 0.6 : 0.92).map((q) => {
  const [a, tip] = [off(q, -2.4), off(q, k ? -6 : -9)]
  return `M${pt(add(a, [q.tx * 1.4, q.ty * 1.4]))}L${pt(add(tip, [q.tx * 0.4, q.ty * 0.4]))}L${pt(add(a, [-q.tx * 1.4, -q.ty * 1.4]))}`
})).join('')

// Os processos da escápula: o acrômio, que encaixa no ombro, e o coracoide, o gancho de baixo.
const ACROMION = 'M348 106Q342 104 340 108Q344 110 348 110Z'
const CORACOID = 'M368 128Q366 134 360 135Q364 131 364 127Z'

// As cabeças das costelas: o nó com que cada uma se articula na vértebra.
const RIB_HEADS = WALL_RIBS.map((c) => add(c[0], [-0.6, 0.4]))

/*
 * As válvulas das veias da parede: anéis de metal atravessando cada veia em dois pontos, que acendem a partir da fase
 * 1 em sequência, do peito para a pedra.
 */
const VEIN_VALVES = VEINS.flatMap(([, , c], k) => [0.35, 0.7].map((t): [Pt, number, number] => {
  const q = nodeAt(c, t)
  return [q.p, (Math.atan2(q.ty, q.tx) * 180) / Math.PI, k * 0.3 + t]
}))

// Os cordões de solda onde o osso vira metal: ziguezagues atravessando o úmero junto ao ombro e o fêmur junto ao joelho.
const weld = (c: Pt[], t: number, w: number) => samples(6).map((u, k) => off(nodeAt(c, t + (u - 0.5) * 0.08), (k % 2 ? 1 : -1) * w)).map((p, k) => `${k ? 'L' : 'M'}${pt(p)}`).join('')
const WING_WELD = weld(HUMERUS, 0.16, 3.6)
const LEG_WELD = weld(LEG_BONES[0][0], 0.86, 3)

/*
 * A resina que escorreu das costelas e endureceu: pingentes nas pontas de baixo, que na fase 2 amolecem e pingam.
 */
const RIB_ICICLES = WALL_RIBS.filter((_, k) => k % 2).map((c, k) => {
  const p = at(c, 0.86)
  const len = 4 + noise(12620 + k) * 4
  return { p, d: `M${num(p[0] - 1)} ${num(p[1])}Q${num(p[0] - 0.4)} ${num(p[1] + len * 0.7)} ${num(p[0])} ${num(p[1] + len)}Q${num(p[0] + 0.4)} ${num(p[1] + len * 0.7)} ${num(p[0] + 1)} ${num(p[1])}Z`, tip: [p[0], p[1] + len] as Pt }
})

/*
 * A caixa da voz no meio do pescoço: o gargalo de metal atravessado pela traqueia, com a grade por onde sai o rugido,
 * acesa por dentro na fase 2.
 */
const LARYNX = (() => {
  const q = nodeAt(WALL_NECK[1], 0.42)
  return { at: q.p, deg: (Math.atan2(q.ty, q.tx) * 180) / Math.PI }
})()

/*
 * Os rostos afundados na pedra do nicho: vítimas antigas que a parede engoliu até a borda do rosto, a boca aberta no
 * grito e o tubo saindo dela para dentro da pedra. De olhos fechados até a fase 1; na 2 as órbitas se abrem, acesas.
 */
const SUNKEN: [Pt, number, number][] = [[[332, 62], 0.8, 0], [[500, 262], 0.9, 12], [[446, 62], 0.8, 0]]
const FACE = 'M-6 0C-7 -9 7 -9 6 0C6 7 2 10.4 0 10.4C-2 10.4 -6 7 -6 0Z'
const FACE_STONE = 'M-10 -2C-11 -13 11 -13 10 -2C10 10 4 15 0 15C-4 15 -10 10 -10 -2ZM-6 0C-6 7 -2 10.4 0 10.4C2 10.4 6 7 6 0C7 -9 -7 -9 -6 0Z'
const FACE_LIDS = 'M-4.2 -0.4Q-2.6 0.8 -1 -0.4M1 -0.4Q2.6 0.8 4.2 -0.4'
const FACE_SOCKETS = 'M-4.4 -0.6Q-2.6 -2.6 -0.8 -0.6Q-2.6 1.2 -4.4 -0.6ZM0.8 -0.6Q2.6 -2.6 4.4 -0.6Q2.6 1.2 0.8 -0.6Z'
const FACE_MOUTH = 'M-1.8 5.4Q0 3.6 1.8 5.4Q1.6 8.6 0 9Q-1.6 8.6 -1.8 5.4Z'
const FACE_CHEEKS = 'M-5 2Q-4 5 -2.4 6.6M5 2Q4 5 2.4 6.6M-0.6 1.4L0 3.2L0.6 1.4'

function Sunken({ at: [x, y], s, turn, phase, k }: { at: Pt; s: number; turn: number; phase: number; k: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Cord d={`M0 7C${k % 2 ? 3 : -3} 12 ${k % 2 ? 8 : -8} 14 ${k % 2 ? 12 : -12} 22`} r={1.2} lit={phase * 0.3} seed={12700 + k} />
      <path d={FACE} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
      <path d="M-4.6 -5Q0 -8 4.6 -5" fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
      <path d={FACE_CHEEKS} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
      {phase === 2 ? (
        <g>
          <path d={FACE_SOCKETS} fill={INK} />
          <path className="bio-pulse" d={FACE_SOCKETS} fill={LIFE} opacity={0.6} transform="scale(.5)" style={vars({ '--d': `${-k * 0.5}s` })} />
        </g>
      ) : <path d={FACE_LIDS} fill="none" stroke={INK} strokeWidth={0.7} />}
      <path d={FACE_MOUTH} fill={INK} />
      {phase > 0 && <path d={FACE_MOUTH} fill={LIFE} opacity={0.15 * phase} transform="translate(0 1.4) scale(.6)" />}
      <path d={FACE_STONE} fill="#22282A" fillRule="evenodd" stroke={INK} strokeWidth={0.5} opacity={0.95} />
      <path d="M-9 -6Q-6 -11 0 -11.6M7 8Q4 13 0 14" fill="none" stroke="#4A5654" strokeWidth={0.5} opacity={0.6} />
    </g>
  )
}

/*
 * A órbita por dentro (nas coordenadas do DragonHead): o anel esclerótico, as placas de osso em volta do olho, como
 * nas aves e nos dinossauros; e a fenestra antes da órbita, a abertura no crânio com o cabo passando por dentro.
 */
const SCLERAL = around(EYE, 1, 10).map(([x, y]) => [EYE[0] + (x - EYE[0]) * 6.4, EYE[1] + (y - EYE[1]) * 4.2] as Pt).map((p, k) => blob(p, 1.5, 1.1, 12800 + k, 0.15, (k * 36) % 180))
const FENESTRA = 'M188 96Q194 90 204 94Q206 100 198 103Q190 103 188 96Z'
const FENESTRA_CORD = 'M186 98C192 96 198 100 206 98'

// Os barbilhões do queixo: cabos finos pendendo da mandíbula até a laje, balançando com o ar do nicho.
const BARBELS = [168, 186, 204].map((x, k) => {
  const [a, b] = [lure([x, 128]), lure([x - 4 + k * 2, 146 + k * 2])]
  return `M${pt(a)}C${num(a[0] - 2)} ${num(a[1] + 6)} ${num(b[0] + 3)} ${num(b[1] - 6)} ${pt(b)}`
})

// As cristas do ílio, espinhos curtos na borda de cima, e a crista do úmero, onde o músculo do voo se prende.
const ILIAC_SPINES = [0.2, 0.45, 0.7].map((u) => {
  const p: Pt = [378 - u * 32, 246 - Math.sin(u * Math.PI) * 9]
  return blade(p, [-0.3, -1], 4.6 - u * 2, 1.4)
}).join('')
const DELTOID = blob(add(at(HUMERUS, 0.3), [1.6, 3.2]), 3.4, 1.8, 12820, 0.2, 20)

// Os tubos que correm ao longo dos dedos da asa, do punho às garras, e os tendões dos dedos dos pés.
const FINGER_TUBES = WING_TIPS.map((tip) => lineAlong(fingerBone(tip), 3.6, 0.08, 0.82))
const TOE_TENDONS = TOES.map((tip) => `M${pt(add(ANKLE, [-2, 2]))}Q${pt(add(mid(ANKLE, tip), [-1, 3.4]))} ${pt(at(toeOf(tip), 0.8))}`)

// Os bulbos de bomba nas veias do pescoço, que incham e murcham com o pulso a partir da fase 1.
const NECK_BULBS = WALL_NECK.flatMap((c, k) => [0.3, 0.7].map((t) => off(nodeAt(c, t), -10.2 - (k ? 0 : 0.6))))

// A onda do pulso que sai do peito e corre pela parede do nicho a partir da fase 1.
const RIPPLES = [0, 1, 2]

/*
 * Os cabos de amarra: cabos de aço das pontas das costelas de fora até argolas na pedra, que seguram o relevo na
 * parede. Retesados nas fases 0 e 1; na 2 os de cima arrebentam, e sobram as pontas desfiadas, pendendo.
 */
const TETHERS = WALL_RIBS.filter((_, k) => k % 3 === 0).map((c, k): [Pt, Pt] => [at(c, 0.7), add(at(c, 0.7), [-30 - k * 4, 8 + k * 6])])
const fray = (a: Pt, b: Pt, k: number) => {
  const end = mid(a, b, 0.32)
  return `M${pt(a)}Q${pt(add(mid(a, end), [0, 3]))} ${pt(add(end, [0, 6]))}${[-1, 0, 1].map((j) => `M${pt(add(end, [0, 6]))}l${num(j * 1.4 + noise(13000 + k) * 0.6)} ${num(2.4 + Math.abs(j))}`).join('')}`
}

// Os tubos que correm dos dois lados da coluna, da nuca ao sacro, por baixo das vértebras.
const SPINE_TUBES = [-1, 1].map((s) => `M${AXIS + s * 7} 96C${AXIS + s * 9} 140 ${AXIS + s * 5} 200 ${AXIS + s * 7} 248`)

// As molas: do úmero ao antebraço, por dentro do cotovelo, e da tíbia ao calcanhar.
const coil = (a: Pt, b: Pt, n: number, r: number) => {
  const len = dist(a, b)
  const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]
  return `M${pt(a)}${samples(n * 2).slice(1, -1).map((u, k) => `L${pt(add(mid(a, b, u), [nx * r * (k % 2 ? 1 : -1), ny * r * (k % 2 ? 1 : -1)]))}`).join('')}L${pt(b)}`
}
const ELBOW_SPRING = coil(at(HUMERUS, 0.7), at(limb(ELBOW, WRIST), 0.22), 6, 1.6)
const ANKLE_SPRING = coil(at(LEG_BONES[1][0], 0.6), add(ANKLE, [-4, 3]), 5, 1.4)

// As manchas de lágrima: o escorrido escuro na pedra embaixo de cada olho da parede.
const EYE_STAINS = WALL_EYES.map(([[x, y], s], k) => `M${num(x - 2 * s)} ${num(y + 3 * s)}Q${num(x - 2.6 * s)} ${num(y + 12 * s)} ${num(x - 1.4 * s + noise(13020 + k))} ${num(y + 20 * s)}L${num(x - 0.4 * s)} ${num(y + 20 * s)}Q${num(x - 1 * s)} ${num(y + 10 * s)} ${num(x + 0.4 * s)} ${num(y + 3.4 * s)}Z`).join('')

// A crosta do sono também no arco e no fecho.
const CRUST_ARCH: [Pt, number][] = [[at(ARCH_L, 0.35), 4.4], [at(ARCH_L, 0.7), 3.6], [at(ARCH_R, 0.5), 4], [at(ARCH_R, 0.82), 3.4], [[394, 20], 3.6]]

// A poeira que os dedos levantam da laje quando se fecham na fase 2.
const TOE_DUST = [...TOES, ...TOES.map(mirror)].map((p) => add(p, [0, 2]))

// A engrenagem da dobradiça da mandíbula.
const JAW_COG: [Pt, number, number, number][] = [[lure([280, 116]), 4.4, 10, -3]]

// As mangueiras que vêm dos tubos de órgão até as pontas de baixo da asa, levando o ar do órgão para a membrana.
const ORGAN_HOSES = [[[206, 210], [212, 226], [218, 220], [224, 208]], [[198, 180], [204, 170], [210, 150], [216, 128]]].map((c) => cubic(c as Pt[]))

/*
 * Mãos espalmadas empurrando de dentro: na membrana da asa, as das vítimas que ela engoliu, marcando a pele por trás;
 * na pedra do nicho, mãos saindo da parede até o pulso. Palma em p, girada deg, no tamanho s.
 */
const hand = ([x, y]: Pt, s: number) => {
  const fingers = [[-3, -7.4, -10], [-1, -8.6, -3], [1.2, -8.2, 3], [3.2, -6.8, 10], [4.4, -1.6, 50]] as [number, number, number][]
  const palm = `M${num(x - 3.6 * s)} ${num(y + 4 * s)}Q${num(x - 4.4 * s)} ${num(y - 1 * s)} ${num(x - 3.6 * s)} ${num(y - 3.4 * s)}H${num(x + 3.8 * s)}Q${num(x + 4.6 * s)} ${num(y)} ${num(x + 3.4 * s)} ${num(y + 4 * s)}Z`
  return palm + fingers.map(([fx, fy, deg]) => {
    const [bx, by] = [x + fx * s, y - 3 * s]
    const [tx, ty] = [x + fx * s + Math.sin((deg * Math.PI) / 180) * Math.abs(fy) * 0.6 * s, y + fy * s]
    return `M${num(bx - 0.8 * s)} ${num(by)}L${num(tx - 0.7 * s)} ${num(ty + 0.6 * s)}Q${num(tx)} ${num(ty - 0.6 * s)} ${num(tx + 0.7 * s)} ${num(ty + 0.6 * s)}L${num(bx + 0.8 * s)} ${num(by)}Z`
  }).join('')
}
const MEMBRANE_HANDS: [Pt, number, number][] = [[[262, 168], 1, -20], [[246, 110], 0.8, -60]]
const WALL_HANDS: [Pt, number, number][] = [[[360, 44], 0.8, -150], [[418, 44], 0.8, 150], [[468, 286], 0.8, 10]]

// A crina de cabos: fios finos saindo da nuca da cabeça deitada e entrando na pedra atrás do pescoço.
const MANE = [0, 1, 2, 3, 4, 5].map((k) => {
  const a = lure([268 + k * 5, 84 + k * 2])
  const b: Pt = [a[0] + 14 + k * 4, a[1] - 26 - k * 4]
  return `M${pt(a)}C${num(a[0] + 2)} ${num(a[1] - 10)} ${num(b[0] - 8)} ${num(b[1] + 6)} ${pt(b)}`
})

// As lágrimas que escorrem das órbitas da caveira do fecho a partir da fase 1.
const KEYSTONE_TEARS = 'M382.8 31.6Q382 38 383 44M393.2 31.6Q394 38 393 44'

/*
 * Os escapes do coração: dois canos subindo de trás do coração por trás das escápulas, que soltam vapor na fase 2.
 */
const EXHAUSTS = [-1, 1].map((s) => ({ d: `M${AXIS + s * 14} 176C${AXIS + s * 22} 160 ${AXIS + s * 20} 120 ${AXIS + s * 28} 96`, mouth: [AXIS + s * 28, 96] as Pt }))

// Os cílios da borda da membrana: os fios curtos ao longo dos festões de baixo, virados para fora.
const CILIA = [[WING_TIPS[1], WING_TIPS[2]], [WING_TIPS[2], FLANK]].flatMap(([a, b]) => samples(14).slice(1, -1).map((u) => {
  const c = mid(mid(a, b), WRIST, 0.24)
  const p: Pt = [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]]
  const len = dist(p, WRIST)
  return `M${pt(p)}l${num(((p[0] - WRIST[0]) / len) * 3)} ${num(((p[1] - WRIST[1]) / len) * 3 + 1)}`
})).join('')

/*
 * Os grampos de ferro cravados na pedra por cima do relevo, prendendo-o: sobre a cauda, os tornozelos e a borda da asa
 * junto ao flanco. Na fase 2 já estão tortos, meio arrancados; ao acordar saltam longe no arranque da parte que
 * prendiam. Ponto, ângulo (graus), vão e a parte.
 */
const STAPLES: [Pt, number, number, Part][] = [
  [at(WALL_TAIL[0], 0.3), 20, 12, 'tail'], [at(WALL_TAIL[0], 0.7), 8, 11, 'tail'], [at(WALL_TAIL[1], 0.45), -60, 8, 'tail'],
  [add(ANKLE, [0, -6]), 90, 8, 'leg0'], [add(mirror(ANKLE), [0, -6]), 90, 8, 'leg1'],
  [mid(WING_TIPS[2], FLANK, 0.7), 15, 9, 'wing0'], [mirror(mid(WING_TIPS[2], FLANK, 0.7)), -15, 9, 'wing1'],
]
const staple = ([x, y]: Pt, w: number) => `M${num(x - w / 2)} ${num(y + 2)}V${num(y - 3)}Q${num(x - w / 2)} ${num(y - 5)} ${num(x - w / 2 + 2)} ${num(y - 5)}H${num(x + w / 2 - 2)}Q${num(x + w / 2)} ${num(y - 5)} ${num(x + w / 2)} ${num(y - 3)}V${num(y + 2)}`

/*
 * A língua: bifurcada, nervurada como um tubo, pendendo da ponta da boca sobre a laje. Na fase 2 se mexe, como quem
 * prova o ar.
 */
const TONGUE = cubic([lure([146, 117]), lure([132, 122]), lure([126, 132]), lure([114, 136])])
const TONGUE_TIP = lure([114, 136])
const TONGUE_FORK = `M${pt(TONGUE_TIP)}l-4 -1.6M${pt(TONGUE_TIP)}l-3.6 1.8`

// A faixa de glifos gravada por dentro do arco: sinais da máquina repetidos ao longo das colunas.
const GLYPHS = ['M-2 -2h4v4h-4zM0 -2v4', 'M-2 2L0 -2L2 2M-1 0.6h2', 'M-2 -2a2 2 0 1 0 4 0M0 0v2', 'M-2 0h4M-1 -2v4M1 -2v4']
const ARCH_GLYPHS = [ARCH_L, ARCH_R].flatMap((c, side) => track(c, 16, 0.14, 0.86).map((q, k): [Pt, number, string] => [off(q, side ? -11 : 11), (Math.atan2(q.ty, q.tx) * 180) / Math.PI, GLYPHS[k % GLYPHS.length]]))

/*
 * As seringas cravadas no relevo, presas à pedra: no pescoço e nas duas coxas. O fluido verde vai baixando a cada
 * fase (é o que o desperta) e o êmbolo acompanha; ao acordar, saltam junto com a parte em que estavam.
 * Ponta da agulha, ângulo da agulha (graus) e a parte.
 */
const SYRINGES: [Pt, number, Part][] = [[at(WALL_NECK[1], 0.42), 160, 'neck'], [mid(HIP, KNEE, 0.4), -150, 'leg0'], [mirror(mid(HIP, KNEE, 0.4)), -30, 'leg1']]
const SYRINGE_LEVEL = [0.9, 0.55, 0.15]
const SYRINGE_TICKS = samples(6).slice(1, -1).map((u) => `M${num(-12 - u * 22)} -3.6v${u * 6 % 2 > 1 ? 2.4 : 1.4}`).join('')

function Syringe({ tip, deg, phase }: { tip: Pt; deg: number; phase: number }) {
  const level = SYRINGE_LEVEL[phase]
  return (
    <g transform={`translate(${pt(tip)}) rotate(${deg})`}>
      <path d="M0 0H-12" stroke={INK} strokeWidth={1.4} />
      <path d="M-1 0H-12" stroke={METAL_LIT} strokeWidth={0.5} />
      <rect x={-14.4} y={-2} width={3} height={4} fill={METAL} stroke={INK} strokeWidth={0.4} />
      <rect x={-34} y={-3.6} width={22} height={7.2} rx={1} fill="#0A1414" stroke={INK} strokeWidth={0.6} />
      <rect className="bio-flow" x={-34} y={-3} width={22} height={6} fill={LIFE} opacity={0.55} style={{ scale: `${level} 1`, transformOrigin: '-12px 0px', transition: 'scale 1.4s ease-in-out' }} />
      <g style={{ translate: `${num(22 * (1 - level))}px 0px`, transition: 'translate 1.4s ease-in-out' }}>
        <rect x={-36.4} y={-3.2} width={2.4} height={6.4} fill="#1A1E1E" stroke={INK} strokeWidth={0.4} />
        <path d="M-36.4 0H-58" stroke={INK} strokeWidth={2} />
        <path d="M-36.4 0H-58" stroke={METAL} strokeWidth={1} />
        <path d="M-58 -4.4V4.4" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M-58 -4V4" stroke={METAL_LIT} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      </g>
      <path d={SYRINGE_TICKS} stroke="#C8D2D0" strokeWidth={0.35} opacity={0.6} />
      <path d="M-33 -2.6H-13" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.18} />
      <path d="M-34 -6V6" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M-34 -5.6V5.6" stroke={METAL} strokeWidth={0.9} strokeLinecap="round" />
      <ellipse cx={-1} cy={0} rx={1.6} ry={2.2} fill="#141A18" opacity={0.7} />
    </g>
  )
}

/*
 * O manômetro cravado na escápula esquerda: mostrador, escala e o ponteiro que sobe a cada fase; na 2 treme no fim
 * da escala.
 */
const GAUGE: Pt = [366, 118]
const GAUGE_TICKS = samples(7).map((u) => {
  const a = ((-220 + u * 260) * Math.PI) / 180
  return `M${num(GAUGE[0] + Math.cos(a) * 2.6)} ${num(GAUGE[1] + Math.sin(a) * 2.6)}L${num(GAUGE[0] + Math.cos(a) * 3.4)} ${num(GAUGE[1] + Math.sin(a) * 3.4)}`
}).join('')
const GAUGE_NEEDLE = [-200, -110, 10]

// O cabo do nervo: da coluna, pelo ílio e pela coxa até o calcanhar, por fora do osso.
const SCIATIC = cubic([[376, 250], [352, 262], [326, 230], [330, 272]])

// O pente de cartuchos no lado de dentro da cauda: cápsulas de metal enfileiradas, acesas na fase 2.
const CARTRIDGES = track(WALL_TAIL[0], 8, 0.22, 0.78).map((q) => ({ p: off(q, 6), deg: (Math.atan2(q.ty, q.tx) * 180) / Math.PI }))

// As rugas da membrana onde ela puxa: junto ao flanco e ao pulso, finas e em leque.
const MEMBRANE_CREASES = [
  ...[-0.5, -0.25, 0, 0.25].map((j) => `M${pt(add(FLANK, [-4, -4]))}q${num(-10 + j * 6)} ${num(-6 + j * 10)} ${num(-22 + j * 10)} ${num(-12 + j * 16)}`),
  ...[0, 1, 2].map((j) => `M${pt(add(WRIST, [-2, 6]))}q${num(-4 - j * 2)} ${num(8 + j * 3)} ${num(-12 - j * 4)} ${num(16 + j * 6)}`),
].join('')

/*
 * A trompa do ouvido: um cone de metal nervurado saindo da nuca para cima, com a boca escura. Na fase 2 a boca
 * acende, como se ouvisse a chegada.
 */
const EAR_BASE: Pt = [269, 248]
const EAR_MOUTH: Pt = [273, 214]
const EAR = (() => {
  const len = dist(EAR_BASE, EAR_MOUTH)
  const [nx, ny] = [-(EAR_MOUTH[1] - EAR_BASE[1]) / len, (EAR_MOUTH[0] - EAR_BASE[0]) / len]
  const side = (p: Pt, r: number, s: number): Pt => add(p, [nx * r * s, ny * r * s])
  return {
    body: `M${pt(side(EAR_BASE, 1.8, -1))}Q${pt(side(mid(EAR_BASE, EAR_MOUTH, 0.7), 2.6, -1))} ${pt(side(EAR_MOUTH, 6.4, -1))}L${pt(side(EAR_MOUTH, 6.4, 1))}Q${pt(side(mid(EAR_BASE, EAR_MOUTH, 0.7), 2.6, 1))} ${pt(side(EAR_BASE, 1.8, 1))}Z`,
    ribs: [0.3, 0.5, 0.68, 0.84].map((u) => `M${pt(side(mid(EAR_BASE, EAR_MOUTH, u), 1.8 + u * u * 4.4, -1))}L${pt(side(mid(EAR_BASE, EAR_MOUTH, u), 1.8 + u * u * 4.4, 1))}`).join(''),
    deg: (Math.atan2(EAR_MOUTH[1] - EAR_BASE[1], EAR_MOUTH[0] - EAR_BASE[0]) * 180) / Math.PI + 90,
  }
})()

// O cascalho que se solta do arco na fase 2 e cai até a laje.
const ARCH_RUBBLE = [ARCH_L, ARCH_R].flatMap((c, side) => [0.3, 0.5, 0.68, 0.84].map((t, k): [Pt, number, number] => [off(nodeAt(c, t), side ? -8 : 8), 306 - nodeAt(c, t).p[1], noise(13400 + k + side * 4) * 2.4]))
const pebble = ([x, y]: Pt, k: number) => blob([x, y], 1.2 + noise(13410 + k) * 0.8, 1 + noise(13420 + k) * 0.6, 13430 + k, 0.3)

// A mancha úmida do bafo na laje diante da narina, que cresce a cada fase.
const BREATH_STAIN = add(NOSTRIL, [-10, 12])

/*
 * As bolsas da membrana: sacos translúcidos inchados na pele da asa, cada um com uma cria enrolada. Escuros na fase 0,
 * acendem na 1 e pulsam na 2, com a cria se mexendo.
 */
const MEMBRANE_PODS: [Pt, number][] = [[[300, 190], 6], [[290, 148], 4.6]]
const POD_VEINS = MEMBRANE_PODS.map(([[x, y], r], k) => [0, 1, 2, 3].map((j) => {
  const a = (j / 4) * 2 * Math.PI + noise(13500 + k) * 0.6
  return `M${num(x + Math.cos(a) * r * 0.9)} ${num(y + Math.sin(a) * r * 1.1)}q${num(Math.cos(a + 0.6) * r * 0.5)} ${num(Math.sin(a + 0.6) * r * 0.5)} ${num(Math.cos(a) * r * 0.9)} ${num(Math.sin(a) * r * 0.9)}`
}).join('')).join('')

/*
 * O parasita: um verme segmentado agarrado pela ventosa ao lado das costelas, pendendo, com as perninhas em cada
 * anel. Na fase 2 se contorce; ao despertar, cai.
 */
const PARASITE: Pt[] = [[462, 196], [474, 206], [484, 222], [474, 242]]
const PARASITE_RINGS = track(PARASITE, 10, 0.08, 0.96).map((q, k) => ({ q, r: 3.6 - k * 0.26 }))
const PARASITE_LEGS = PARASITE_RINGS.filter((_, k) => k % 2).map(({ q, r }) => [-1, 1].map((s) => `M${pt(off(q, s * r))}l${num(q.nx * s * 2.4 + q.tx * 1.2)} ${num(q.ny * s * 2.4 + q.ty * 1.2)}`).join('')).join('')
const SUCKER: Pt = [462, 196]
const SUCKER_TEETH = samples(11).slice(0, -1).map((u) => {
  const a = u * 2 * Math.PI
  return `M${num(SUCKER[0] + Math.cos(a) * 1.6)} ${num(SUCKER[1] + Math.sin(a) * 1.6)}L${num(SUCKER[0] + Math.cos(a) * 3)} ${num(SUCKER[1] + Math.sin(a) * 3)}`
}).join('')

// --- O despertar, no detalhe ---

// O crânio do fecho do arco, desenhado no arco e, na ruptura, na cópia que despenca até a laje (bio-rubble).
function Keystone({ phase }: { phase: number }) {
  const def = useDef()
  return (
    <g>
      <path d={KEYSTONE} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.8} />
      <path d={KEYSTONE_RIBS} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.6} />
      <path d={KEYSTONE_RIBS} fill="none" stroke={METAL_LIT} strokeWidth={0.3} opacity={0.35} transform="translate(-0.6 -0.4)" />
      <path d={KEYSTONE_SOCKETS} fill={INK} />
      {phase > 0 && <path className="bio-pulse" d={KEYSTONE_SOCKETS} fill={LIFE} opacity={phase * 0.3} transform="translate(388 30) scale(.45) translate(-388 -30)" />}
      <path d={KEYSTONE_NOSE} fill={INK} />
      {phase > 0 && <path d={KEYSTONE_TEARS} fill="none" stroke={phase === 2 ? LIFE : '#141A18'} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />}
      <path d={KEYSTONE_TEETH} fill="none" stroke={INK} strokeWidth={0.6} />
    </g>
  )
}
// Quando o fecho se solta (logo depois do clarão do peito) e onde ele bate na laje.
const KEYSTONE_DROP = 1.05
const KEYSTONE_LAND: Pt = [394, 302]

// As faíscas que espirram de cada solda quando a parte chega: ponto de saída, deslocamento e atraso.
const WELD_SPARKS = WELDS.flatMap(([p, d], k) => [0, 1, 2, 3, 4, 5].map((j): [Pt, Pt, number] => {
  const a = (j / 6) * 2 * Math.PI + noise(13600 + k * 6 + j) * 0.8
  const reach = 18 + noise(13650 + k * 6 + j) * 16
  return [p, [Math.cos(a) * reach, Math.sin(a) * reach + 14], d - 0.04]
}))

// O fluido que esguicha da pedra onde cada parte se arranca, no começo do voo dela.
const TEAR_SPURTS = Object.values(MORPH).flatMap(({ o, start }, k) => [0, 1, 2, 3, 4].map((j): [Pt, Pt, number] => {
  const a = -Math.PI / 2 + (noise(13700 + k * 5 + j) - 0.5) * 2.4
  const reach = 14 + noise(13750 + k * 5 + j) * 20
  return [o, [Math.cos(a) * reach, Math.sin(a) * reach + 30], start + 0.05 + j * 0.02]
}))

// A convulsão sacode o ar dos tubos de órgão: cada bocal solta um sopro, um atrás do outro.
const PIPE_BLASTS = PIPES.map(([x, h], k): [Pt, number] => [[x, 306 - h], 0.08 + (k % 4) * 0.12 + noise(13800 + k) * 0.08])

// Os olhos da parede se escancaram em clarões, em sequência, enquanto o relevo estrebucha.
const EYE_FLARES = WALL_EYES.map(([p, s], k): [Pt, number, number] => [p, 7 * s, 0.12 + k * 0.11])

// A laje racha a partir de debaixo do peito na terceira batida, antes de a parede sumir.
const SLAB_RUPTURE = [[[389, 300], [300, 308], 0.72], [[389, 300], [478, 308], 0.74], [[360, 302], [330, 312], 0.82], [[420, 302], [452, 313], 0.84]].map(([a, b, d], k) => ({ d: crack(a as Pt, b as Pt, 5, 2.4, 13820 + k * 7), delay: d as number }))

// O pó que a cabeça levanta ao se descolar da laje.
const HEAD_DUST: [Pt, number][] = [[lure([200, 130]), 0.3], [lure([250, 134]), 0.4], [lure([170, 128]), 0.5]]

// As ondas de cada batida do coração na convulsão, crescendo do peito.
const BEATS = [0.13, 0.43, 0.78]

// Os vidros das seringas estilhaçam quando elas saltam: os cacos saem da ponta de cada uma.
const SYRINGE_GLASS = SYRINGES.flatMap(([tip, , part], k) => [0, 1, 2, 3].map((j): [Pt, Pt, number, number] => [tip, [(noise(13840 + k * 4 + j) - 0.5) * 40, 10 + noise(13860 + k * 4 + j) * 30], (noise(13880 + k * 4 + j) - 0.5) * 400, MORPH[part].start - 0.1]))

// Os fios das teias arrebentados pela convulsão, que voam soltos.
const WEB_SNAPS = WEBS.slice(0, 4).flatMap(([[x, y]], k) => [0, 1].map((j): [string, Pt] => [`M${num(x)} ${num(y)}q${j ? 6 : -6} 4 ${j ? 10 : -12} 2`, [j ? 20 : -24, 16 + k * 4]]))

// As faíscas das garras riscando a laje quando as patas se arrancam.
const TOE_SPARKS = [...TOES.map((p): [Pt, Part] => [p, 'leg0']), ...TOES.map((p): [Pt, Part] => [mirror(p), 'leg1'])].map(([p, part], k): [Pt, Pt, number] => [p, [(k < 3 ? -1 : 1) * (10 + noise(13900 + k) * 14), -8 - noise(13910 + k) * 10], MORPH[part].start + 0.08])

/*
 * Os arcos do núcleo: enquanto cada parte voa, raios do fluido saltam do núcleo aceso até onde ela vai se soldar,
 * piscando (bio-tether) até ela chegar. Dois traçados por parte, um piscando no contratempo do outro.
 */
const NUCLEUS_ARCS = (Object.keys(MORPH) as Part[]).filter((part) => part !== 'chest').flatMap((part, k) => [0, 1].map((j) => ({
  d: crack(NUCLEUS, MORPH[part].at, 6, 7, 14000 + k * 13 + j * 5),
  start: MORPH[part].start + 0.15 + j * 0.07,
  t: MORPH[part].dur - 0.1,
})))

// A poça que o fluido derramado na montagem deixa na laje, crescendo debaixo dele e secando no fim.
const WAKE_SPILL: Pt = [404, 309]

// A crosta da parede que o rugido sacode do corpo já montado: de onde cai e quanto, até a laje.
const SHAKE_OFF = [[262, 140], [300, 178], [338, 214], [362, 196], [420, 186], [452, 214], [496, 224], [540, 238], [584, 236], [330, 250], [410, 248]].map(([x, y], k): [Pt, number, number, number] => [[x, y], 306 - y, (noise(14100 + k) - 0.5) * 360, ROAR + 0.15 + noise(14120 + k) * 0.3])

// O fluido que jorra de cada mangueira no rompimento, e as braçadeiras que saltam dela.
const HOSE_GUSH = CEILING.flatMap((tube, k) => [0, 1, 2, 3, 4, 5].map((j): [Pt, Pt, number] => [at(tube.c, SNAP), [(noise(14200 + k * 6 + j) - 0.5) * 50, 20 + noise(14240 + k * 6 + j) * 50], SNAP_AT[k] + j * 0.03]))
const HOSE_CLAMPS = CEILING.flatMap((tube, k) => (tube.clamps ?? []).map((u, j): [Pt, Pt, number, number] => [at(tube.c, u), [(noise(14280 + k * 2 + j) - 0.5) * 70, 40 + noise(14290 + k * 2 + j) * 60], (noise(14300 + k * 2 + j) - 0.5) * 720, SNAP_AT[k] + 0.04]))

// Os crânios do arco que a ruptura derruba (um sim, outro não), despencando até a laje.
const SKULL_FALLS = [ARCH_L, ARCH_R].flatMap((c, side) => track(c, 9, 0.12, 0.84).map((q) => off(q, side ? 20 : -20))).filter((_, k) => k % 2).map((p, k) => ({
  skull: skullFront(p, 0.9),
  fall: 302 - p[1],
  at: 1.05 + noise(14320 + k) * 0.3,
  turn: (noise(14330 + k) - 0.5) * 300,
  dx: (noise(14340 + k) - 0.5) * 24,
}))

// A pedra dos rostos afundados se esfarela em lascas no clarão do peito.
const FACE_CRUMBS = SUNKEN.flatMap(([[x, y], s], k) => [0, 1, 2, 3, 4, 5].map((j): [Pt, Pt, number] => {
  const a = (j / 6) * 2 * Math.PI + noise(14360 + k * 6 + j)
  return [[x + Math.cos(a) * 9 * s, y + Math.sin(a) * 9 * s], [Math.cos(a) * 30, Math.sin(a) * 20 + 50], (noise(14400 + k * 6 + j) - 0.5) * 500]
}))

// As bolsas da membrana estouram quando a asa se arranca, espirrando o fluido.
const POD_BURSTS = MEMBRANE_PODS.flatMap(([p], k) => [p, mirror(p)].flatMap((q, side) => [0, 1, 2].map((j): [Pt, Pt, number] => [q, [(side ? 1 : -1) * (8 + j * 8), 18 + j * 10 + k * 6], MORPH[side ? 'wing1' : 'wing0'].start + 0.06 + j * 0.03])))

// Os raios que saem da órbita no clarão do primeiro instante, em leque.
const EYE_RAYS = samples(9).slice(0, -1).map((u) => {
  const a = u * 2 * Math.PI + 0.2
  const [x, y] = lure(EYE)
  return `M${num(x + Math.cos(a) * 6)} ${num(y + Math.sin(a) * 6)}L${num(x + Math.cos(a) * (26 + (u * 8 % 2) * 12))} ${num(y + Math.sin(a) * (26 + (u * 8 % 2) * 12))}`
}).join('')

// A costura de cada solda: um arco aceso que esfria (bio-cool) depois do clarão, soltando um fio de vapor.
const WELD_SEAMS = WELDS.map(([[x, y], d], k): [string, Pt, number] => {
  const a = noise(14900 + k) * Math.PI
  const [dx, dy] = [Math.cos(a) * 9, Math.sin(a) * 9]
  return [`M${num(x - dx)} ${num(y - dy)}Q${num(x - dy * 0.4)} ${num(y + dx * 0.4)} ${num(x + dx)} ${num(y + dy)}`, [x, y], d]
})

// Os farrapos da membrana do relevo que ficam na pedra quando cada asa se arranca e caem esvoaçando até a laje.
const MEMBRANE_SHREDS = [0, 1].flatMap((side) => [[WING_TIPS[0], WING_TIPS[1]], [WING_TIPS[1], WING_TIPS[2]], [WING_TIPS[2], FLANK]].flatMap(([a, b], k) => [0.3, 0.7].map((u, j) => {
  const [x, y] = side ? mirror(mid(a, b, u)) : mid(a, b, u)
  return { x, y, fall: 304 - y, turn: (noise(14920 + side * 6 + k * 2 + j) - 0.5) * 400, dx: (side ? 1 : -1) * (10 + noise(14940 + k + j) * 30), d: MORPH[side ? 'wing1' : 'wing0'].start + 0.05 + j * 0.06 }
})))

// Os sulcos que as garras riscam na laje ao assentar, desenhando-se para trás do pé (bio-rupture), e os parafusos que o tranco solta do relevo.
const SCRAPES = STOMP.map(([[x, y], d]) => ({ d: [0, 1, 2].map((j) => `M${num(x - 4 + j * 5)} ${num(y + 1 + j * 0.6)}q${num(-6 - j)} 0.6 ${num(-14 - j * 2)} 0.4`).join(''), at: d + 0.05 }))
const BOLT_RAIN = STOMP.flatMap(([[x], d], k) => [0, 1, 2, 3].map((j): [Pt, number, number] => [[x - 40 + j * 26 + noise(14980 + k * 4 + j) * 10, 80 + noise(14990 + k * 4 + j) * 120], d + 0.04 + j * 0.05, (noise(15000 + k * 4 + j) - 0.5) * 600]))

/*
 * A ignição antes do rugido: com o corpo inteiro, o fluido corre do peito pela espinha até a cabeça e a ponta da cauda,
 * acendendo uma junta de cada vez (quando, pela distância ao peito).
 */
const IGNITION = ([[262, 150], [292, 206], [330, 240], [380, 214], [430, 236], [480, 226], [530, 232], [580, 246], [630, 250]] as Pt[])
  .map((p): [Pt, number] => [p, ROAR - 0.45 + dist(p, [380, 214]) * 0.0015])

// O pó que o bafo do rugido varre da laje, para longe da boca.
const ROAR_GUST = Array.from({ length: 12 }, (_, k): [Pt, number] => [[110 + k * 16, 300 + noise(14960 + k) * 6], -40 - noise(14970 + k) * 60])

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
          <clipPath id={def.id('wall-membrane')}>
            <path d={MEMBRANE} />
          </clipPath>
          <clipPath id={def.id('wall-scapula')}>
            <path d={SCAPULA} />
          </clipPath>
        </defs>
        <Defs />
        <g className="bio-shake">
          {/* Tubos de órgão dos lados, com a sanfona e o bocal soltando vapor a partir da fase 1. */}
          <path d={WIND_CHESTS} fill={def.url('wall-pipe')} stroke={INK} strokeWidth={0.7} />
          <path d={WIND_CHEST_SEAMS} stroke={INK} strokeWidth={0.6} opacity={0.6} />
          {PIPES.map(([x, h, r], k) => (
            <g key={k}>
              <path d={`M${x - r} 306V${306 - h}h${r * 2}V306Z`} fill={def.url('wall-pipe')} stroke={INK} strokeWidth={0.7} />
              <path d={samples(Math.round(h / 9)).slice(1, -1).map((u) => `M${x - r} ${num(306 - h * u)}q${r} 2 ${r * 2} 0`).join('')} fill="none" stroke={INK} strokeWidth={1.2} opacity={0.6} />
              <ellipse cx={x} cy={306 - h} rx={r} ry={2.2} fill={INK} stroke="#8A9492" strokeWidth={0.6} />
              {phase > 0 && [0, 1].map((j) => <circle key={j} className="bio-steam" cx={x} cy={306 - h} r={3} fill="#A8B6B2" opacity={0.4} style={vars({ '--d': `${num(-noise(k * 3 + j + 10050) * 3)}s`, '--dx': '4px', '--dy': '-34px' })} />)}
            </g>
          ))}
          <path d={PIPE_FEET} fill={def.url('wall-pipe')} stroke={INK} strokeWidth={0.6} />
          <path d={PIPE_MOUTHS} fill={INK} />
          {phase > 0 && <path className="bio-pulse" d={PIPE_MOUTHS} fill={LIFE} opacity={phase * 0.25} />}
          <path d={PIPE_LIPS} stroke="#8A9492" strokeWidth={0.5} opacity={0.6} />
          {/* O nicho, o arco de vértebras e o fecho com a caveira. */}
          <path d={NICHE} fill={def.url('wall-niche')} />
          <NicheBack phase={phase} />
          {ARCH_GLYPHS.map(([[x, y], deg, g], k) => (
            <path key={k} d={g} transform={`translate(${num(x)} ${num(y)}) rotate(${num(deg)})`} fill="none" stroke={phase ? LIFE : INK} strokeWidth={0.5} opacity={phase ? 0.2 + phase * 0.2 : 0.7} />
          ))}
          {ARCH_HOSES.map((h, k) => <Cord key={k} d={h} r={2.2} lit={phase * 0.3} seed={11620 + k} />)}
          <Spine c={ARCH_L} n={14} h={12} s={10} lean={0.5} out={1} tone="bio-bone-dark" />
          <Spine c={ARCH_R} n={14} h={12} s={10} lean={0.5} out={-1} tone="bio-bone-dark" />
          {ARCH_SKULLS.map(({ cap, holes, teeth, eyes }, k) => (
            <g key={k}>
              <path d={cap} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
              <path d={holes} fill={INK} />
              <path d={teeth} stroke={INK} strokeWidth={0.4} />
              {phase > 0 && eyes.map(([x, y], j) => <circle key={j} className="bio-pulse" cx={x} cy={y} r={0.5} fill={LIFE} opacity={0.6} style={vars({ '--d': `${num(-(k % 9) * 0.2)}s` })} />)}
            </g>
          ))}
          <Crust list={CRUST_ARCH} phase={phase} seed={13040} />
          {[0, 1].map((side) => (
            <g key={side} transform={side ? MIRROR : undefined}>
              {ORGAN_HOSES.map((h, k) => <Cord key={k} d={h} r={1.6} lit={phase * 0.3} seed={13060 + k + side * 2} />)}
            </g>
          ))}
          {KEYSTONE_TUBES.map((t, k) => <Cord key={k} d={t} r={1.4} lit={phase * 0.35} seed={11600 + k} />)}
          <g className={waking ? 'bio-taut' : undefined} style={vars({ '--snap': `${KEYSTONE_DROP}s` })}>
            <Keystone phase={phase} />
          </g>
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
          {VEINS.map(([d], k) => (
            <g key={k}>
              <path d={d} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" opacity={0.7} />
              <path d={d} fill="none" stroke="#2E3634" strokeWidth={2} strokeLinecap="round" />
              {phase > 0 && <path className="bio-flow" d={d} fill="none" stroke={LIFE} strokeWidth={0.8} strokeLinecap="round" opacity={phase === 2 ? 0.8 : 0.45} style={vars({ '--d': `${num(-noise(10740 + k) * 2.8)}s` })} />}
            </g>
          ))}
          {VEIN_VALVES.map(([[x, y], deg, delay], k) => (
            <g key={k} transform={`rotate(${num(deg)} ${num(x)} ${num(y)})`}>
              <rect x={x - 1.2} y={y - 2.6} width={2.4} height={5.2} rx={0.6} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} />
              {phase > 0 && <rect className="bio-pulse" x={x - 0.5} y={y - 1.8} width={1} height={3.6} fill={LIFE} opacity={0.7} style={vars({ '--d': `${num(-delay)}s` })} />}
            </g>
          ))}
          <Fusion phase={phase} />
          {SUNKEN.map(([p, s, turn], k) => <Sunken key={k} at={p} s={s} turn={turn} phase={phase} k={k} />)}
          <path d={EYE_STAINS} fill="#0A0C0C" opacity={0.6} />
          {WALL_HANDS.map(([[x, y], s, deg], k) => (
            <g key={k} transform={`rotate(${deg} ${x} ${y})`}>
              <ellipse cx={x} cy={y + 5 * s} rx={5.4 * s} ry={2.4 * s} fill="#0A0C0C" opacity={0.8} />
              <path d={hand([x, y], s)} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.45} strokeLinejoin="round" />
              <path d={`M${num(x - 3 * s)} ${num(y - 2 * s)}Q${num(x)} ${num(y - 3.4 * s)} ${num(x + 3 * s)} ${num(y - 2 * s)}`} fill="none" stroke={METAL_LIT} strokeWidth={0.35} opacity={0.35} />
            </g>
          ))}
          {WALL_EYES.map(([p, s], k) => <WallEye key={k} at={p} s={s} phase={phase} k={k} />)}
          {phase > 0 && !waking && RIPPLES.map((k) => <ellipse key={k} className="bio-ripple" cx={CHEST[0]} cy={CHEST[1]} rx={60} ry={70} fill="none" stroke={LIFE} strokeWidth={1.2} style={vars({ '--d': `${num(-k * [3, 1.6][phase - 1] / 3)}s`, '--t': `${[3, 1.6][phase - 1]}s` })} />)}
          {phase === 2 && <path className="bio-pulse" d={RAYS} fill={def.url('wall-heart')} opacity={0.35} />}
          {/* A laje diante do nicho, com a sanfona e o óleo empoçado. */}
          <path d="M120 300H640L652 330H108Z" fill={def.url('wall-ledge')} />
          <path d={samples(26).slice(1, -1).map((u) => `M${num(120 + u * 520)} 301q-2 14 ${num(-6 + u * 12)} 28`).join('')} fill="none" stroke={INK} strokeWidth={1} opacity={0.6} />
          <ellipse cx={262} cy={312} rx={70} ry={6} fill={def.url('bio-oil')} />
          <ellipse cx={244} cy={311} rx={26} ry={1.2} fill={OIL_SHEEN} opacity={0.3} />
          <path d={SLAB_FRIEZE} fill="none" stroke={INK} strokeWidth={1} opacity={0.55} />
          <path d={SLAB_FRIEZE} fill="none" stroke="#7E8886" strokeWidth={0.4} opacity={0.3} transform="translate(-0.6 -0.6)" />
          <Slab phase={phase} />
          {waking && SLAB_RUPTURE.map(({ d: c, delay }, k) => (
            <g key={k} className="bio-rupture" style={vars({ '--d': `${delay}s` })}>
              <path d={c} pathLength={1} fill="none" stroke={INK} strokeWidth={2.4} />
              <path d={c} pathLength={1} fill="none" stroke={LIFE_CORE} strokeWidth={0.9} />
            </g>
          ))}
          <ellipse cx={BREATH_STAIN[0]} cy={BREATH_STAIN[1]} rx={[6, 10, 14][phase]} ry={[1.6, 2.4, 3][phase]} fill="#0A1010" opacity={0.55} />
          {phase === 2 && <ellipse className="bio-pulse" cx={BREATH_STAIN[0]} cy={BREATH_STAIN[1]} rx={10} ry={2} fill="none" stroke={LIFE} strokeWidth={0.3} opacity={0.4} />}
          {phase > 0 && [0, 1].map((side) => (
            <g key={side} transform={side ? MIRROR : undefined}>
              <path d={CLAW_SCORES} fill="none" stroke={INK} strokeWidth={1} strokeLinecap="round" />
              <path d={CLAW_SCORES} fill="none" stroke={phase === 2 ? LIFE : '#5A6462'} strokeWidth={0.35} strokeLinecap="round" opacity={0.7} transform="translate(0.3 -0.3)" />
            </g>
          ))}
          {TENDRILS.map(({ body, core, drop }, k) => (
            <g key={k}>
              <path d={body} fill="#121816" stroke={INK} strokeWidth={0.4} />
              <path d={core} fill="none" stroke={phase === 2 ? LIFE : OIL_SHEEN} strokeWidth={0.35} opacity={phase === 2 ? 0.6 : 0.35} className={phase === 2 ? 'bio-pulse' : undefined} />
              <circle cx={drop[0]} cy={drop[1] + 0.8} r={1.3} fill="#121816" stroke={INK} strokeWidth={0.3} />
            </g>
          ))}
          {FUSION_PLATES.map(([p, r, k]) => (
            <g key={k}>
              <path d={plate(p, r, k)} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.7} opacity={0.9} />
              <path d={plate(p, r * 0.78, k)} fill="none" stroke={phase ? LIFE : INK} strokeWidth={phase ? 0.6 : 0.9} strokeDasharray="1.4 0.8" opacity={phase ? 0.4 + phase * 0.2 : 0.6} />
              <Bolts list={around(p, r * 0.9, 6, k * 17)} r={0.8} />
            </g>
          ))}
          <path d={PLATE_CRACKS} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.7} />
          {WALL_CIRCUITS.map(({ route, nodes }, k) => (
            <g key={k}>
              <path d={route} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.7} />
              <path d={route} fill="none" stroke={phase ? LIFE : '#4A5654'} strokeWidth={0.35} opacity={phase ? 0.3 + phase * 0.2 : 0.5} />
              {nodes.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={0.8} fill={INK} stroke={METAL} strokeWidth={0.3} />)}
            </g>
          ))}
          <g transform={SHADOW_SHIFT} fill={INK} opacity={0.4}>
            {[0, 1].map((side) => (
              <g key={side} transform={side ? MIRROR : undefined}>
                <path d={MEMBRANE} />
                <path d={SCAPULA} />
                {WALL_RIBS.map((c, k) => <path key={k} d={ribbon(c, 2.8, 1.2)} />)}
                {LEG_BONES.map(([c, w0, w1], k) => <path key={k} d={ribbon(c, w0, w1)} />)}
              </g>
            ))}
            {WALL_TAIL.map((c, k) => <path key={k} d={ribbon(c, k ? 6 : 9, k ? 1.6 : 6)} />)}
            {WALL_NECK.map((c, k) => <path key={k} d={ribbon(c, 7, 7)} />)}
          </g>
        </g>

        {/* O relevo dele: cada parte num grupo que se arranca da parede ao acordar (bio-part); o lado direito é o espelho. */}
        <g className={waking ? 'bio-convulse' : undefined}>
          {[0, 1].map((side) => (
            <g key={side} className="bio-part" style={morph(MORPH[side ? 'wing1' : 'wing0'])}>
              <g className={waking ? 'bio-thrash' : undefined} style={vars({ '--a': '2.4deg', transformOrigin: origin(side ? mirror(SHOULDER) : SHOULDER) })}>
                <g transform={side ? MIRROR : undefined}>
                  <path d={MEMBRANE} fill="#1A2020" stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
                  <path d={MEMBRANE_VEINS} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.7} />
                  <path d={MEMBRANE_VEINS} fill="none" stroke="#6E7A78" strokeWidth={0.5} opacity={0.35} transform="translate(0 -1.2)" />
                  <WingSkin phase={phase} />
                  <g clipPath={def.url('wall-membrane')}>
                    {WING_CIRCUITS.map(({ route, nodes }, k) => (
                      <g key={k}>
                        <path d={route} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.6} />
                        <path d={route} fill="none" stroke={phase ? LIFE : '#5A6664'} strokeWidth={0.25} opacity={phase ? 0.25 + phase * 0.2 : 0.4} />
                        {nodes.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={0.6} fill="#2A3230" stroke={INK} strokeWidth={0.25} />)}
                      </g>
                    ))}
                  </g>
                  {MEMBRANE_HANDS.map(([[x, y], s, deg], k) => (
                    <g key={k} transform={`rotate(${deg} ${x} ${y})`}>
                      <path d={hand([x, y], s)} fill="#0A0E0E" opacity={0.7} transform="translate(0.8 1)" />
                      <path d={hand([x, y], s)} fill="#5A6664" stroke="#141A18" strokeWidth={0.4} strokeLinejoin="round" opacity={0.55} />
                    </g>
                  ))}
                  {MEMBRANE_PODS.map(([p, r], k) => (
                    <g key={k}>
                      <ellipse cx={p[0] + 0.8} cy={p[1] + 1} rx={r} ry={r * 1.2} fill={INK} opacity={0.5} />
                      <ellipse cx={p[0]} cy={p[1]} rx={r} ry={r * 1.2} fill="#1A2220" stroke={INK} strokeWidth={0.5} />
                      {phase > 0 && <ellipse className={phase === 2 ? 'bio-beat' : undefined} cx={p[0]} cy={p[1]} rx={r * 0.85} ry={r} fill={LIFE} opacity={phase * 0.18} style={vars({ '--d': `${-k * 0.4}s` })} />}
                      <g className={phase === 2 && !waking ? 'bio-twitch' : undefined} style={vars({ '--d': `${-k * 0.7}s`, transformOrigin: origin(p) })}>
                        <path d={embryo(p, r * 0.9)} fill="none" stroke={phase ? '#8AA49E' : '#3A4644'} strokeWidth={0.5} strokeLinecap="round" />
                      </g>
                      <path d={`M${num(p[0] - r * 0.5)} ${num(p[1] - r * 0.6)}q${num(r * 0.3)} ${num(-r * 0.4)} ${num(r * 0.7)} ${num(-r * 0.4)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.25} />
                    </g>
                  ))}
                  <path d={POD_VEINS} fill="none" stroke="#141A18" strokeWidth={0.5} opacity={0.8} />
                  <path d={MEMBRANE_CREASES} fill="none" stroke="#0E1414" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
                  <path d={MEMBRANE_CREASES} fill="none" stroke="#5A6664" strokeWidth={0.3} strokeLinecap="round" opacity={0.25} transform="translate(0.6 -0.4)" />
                  <path d={CILIA} fill="none" stroke="#2A3230" strokeWidth={0.5} strokeLinecap="round" />
                  <path d={SCUTES.join('')} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
                  {SCUTE_RIVETS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.7} fill={METAL} stroke={INK} strokeWidth={0.3} />)}
                  <path d={CAPILLARIES} clipPath={def.url('wall-membrane')} fill="none" stroke={INK} strokeWidth={0.35} opacity={0.55} />
                  {phase > 0 && <path d={CAPILLARIES} clipPath={def.url('wall-membrane')} fill="none" stroke={LIFE} strokeWidth={0.25} opacity={phase * 0.2} />}
                  {NOTCHES.map(({ cut, fibers }, k) => (
                    <g key={k}>
                      <path d={cut} fill="#080B0B" stroke={INK} strokeWidth={0.5} />
                      <path d={fibers} stroke="#3A4644" strokeWidth={0.35} />
                    </g>
                  ))}
                  <path d={PROPATAGIUM} fill="#1A2020" stroke={INK} strokeWidth={0.7} strokeLinejoin="round" />
                  <path d={PROPATAGIUM} fill={def.url('bio-membrane')} />
                  <path d={PROPATAGIUM_FOLDS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.5} />
                  <WingRig phase={phase} />
                  <Cord d={THUMB_CORD} r={0.7} lit={phase * 0.3} seed={11039} />
                  {WING_TIPS.map((tip, k) => (
                    <g key={k} className={phase > 0 && !waking ? 'bio-twitch' : undefined} style={vars({ '--d': `${num(-k * 0.7 - side * 1.3)}s`, transformOrigin: origin(WRIST) })}>
                      <Cord d={FINGERS[k].cord} r={0.9} lit={phase * 0.3} seed={11036 + k} />
                      {FINGERS[k].strands.map(({ body, shine }, j) => (
                        <g key={j}>
                          <path d={body} fill="#141A18" opacity={0.9} />
                          <path d={shine} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.5} />
                        </g>
                      ))}
                      <path d={ribbon(fingerBone(tip), 2.6, 1)} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
                      <path d={FINGERS[k].groove} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.5} />
                      <path d={FINGER_RINGS[k]} stroke={INK} strokeWidth={0.5} opacity={0.6} />
                      {[0.42, 0.74].map((u) => <circle key={u} cx={at(fingerBone(tip), u)[0]} cy={at(fingerBone(tip), u)[1]} r={2.8 - u * 1.4} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />)}
                      <path d={FINGERS[k].hook} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.4} />
                    </g>
                  ))}
                  <JointCogs list={WING_COGS} phase={phase} />
                  {FINGER_TUBES.map((t, k) => <Cord key={k} d={t} r={0.7} lit={phase * 0.3} seed={12840 + k} />)}
                  <path d={ELBOW_SPRING} fill="none" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
                  <path d={ELBOW_SPRING} fill="none" stroke={METAL_LIT} strokeWidth={0.4} strokeLinejoin="round" opacity={0.6} />
                  <path d={DELTOID} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                  <path d={JOINT_SPURS} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.5} />
                  {WING_BONES.map(([c, w0, w1], k) => <path key={k} d={ribbon(c, w0, w1)} fill={def.url(k === 2 ? 'bio-bone-dark' : 'bio-bone')} stroke={INK} strokeWidth={0.6} />)}
                  {AMPOULES.map(([a, b], k) => <Ampoule key={k} a={a} b={b} w={k ? 1.4 : 1.8} phase={phase} />)}
                  <path d={claw(THUMB, [0.55, -0.83])} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.5} />
                  {([[SHOULDER, 5.6], [ELBOW, 4.4], [WRIST, 4]] as [Pt, number][]).map(([[x, y], r], k) => (
                    <g key={k}>
                      <circle cx={x} cy={y} r={r} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill={METAL_LIT} opacity={0.3} />
                    </g>
                  ))}
                  <WingPins />
                  {CARPALS.map((c, k) => <path key={k} d={c} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.4} />)}
                  {WING_PORES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.35} fill={INK} opacity={0.55} />)}
                  <path d={WING_WELD} fill="none" stroke={INK} strokeWidth={1} />
                  <path d={WING_WELD} fill="none" stroke={phase ? LIFE : '#8A9492'} strokeWidth={0.4} opacity={phase ? 0.7 : 0.5} />
                  <path d={HUMERUS_CRACK} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
                  {phase === 2 && <path className="bio-pulse" d={HUMERUS_CRACK} fill="none" stroke={LIFE} strokeWidth={0.3} />}
                  <Crust list={CRUST_WING} phase={phase} seed={11700 + side * 40} />
                  {WING_RESIN.map(({ body, shine }, k) => (
                    <g key={k}>
                      <path d={body} fill="#141A18" opacity={0.9} />
                      <path d={shine} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.45} />
                    </g>
                  ))}
                </g>
              </g>
            </g>
          ))}
          {/* A cauda, por baixo da bacia e das patas: a bainha afinando, com as vértebras por cima. */}
          <g className="bio-part" style={morph(MORPH.tail)}>
            <g className={waking ? 'bio-thrash' : undefined} style={vars({ '--a': '-3deg', transformOrigin: origin(MORPH.tail.o) })}>
              <path d={CHEVRONS} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
              <path d={CHEVRONS} fill="none" stroke="#8A8676" strokeWidth={0.7} strokeLinejoin="round" />
              {TAIL_VANES.map(({ skin, rays, tips }, k) => (
                <g key={k}>
                  <path d={skin} fill="#4A5654" stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
                  <path d={skin} fill={def.url('bio-membrane')} opacity={0.25} />
                  <path d={rays} stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
                  <path d={rays} stroke="#A8A494" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
                  {phase > 0 && <path className="bio-flow" d={rays} stroke={LIFE} strokeWidth={0.35} opacity={0.3 * phase} />}
                  {tips.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={0.9} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.3} />)}
                </g>
              ))}
              {WALL_TAIL.map((c, k) => (
                <g key={k}>
                  <path d={ribbon(c, k ? 6 : 9, k ? 1.6 : 6)} fill={SKIN[0]} stroke={INK} strokeWidth={0.8} />
                  <path d={ribbon(c, k ? 6 : 9, k ? 1.6 : 6)} fill={def.url('bio-body')} opacity={0.7} />
                  <path d={TAIL_SEGMENTS[k]} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.45} />
                  <path d={TAIL_LIGHT[k]} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.3} />
                  <Cord d={TAIL_CORD[k]} r={k ? 0.8 : 1.2} lit={phase * 0.35} seed={11110 + k} />
                  <Spine c={c} n={k ? 7 : 9} h={k ? 4 : 6} s={k ? 5 : 8} lean={0.6} out={-1} t1={k ? 0.9 : 1} />
                </g>
              ))}
              {TAIL_ROOTS.map((d, k) => <Cord key={k} d={d} r={0.6} tone={FIBER} seed={11114 + k} />)}
              {TAIL_WINDOWS.map(([x, y], k) => (
                <g key={k}>
                  <ellipse cx={x} cy={y} rx={1.8} ry={1.2} fill={INK} stroke={METAL} strokeWidth={0.4} />
                  {phase > 0 && <ellipse className="bio-pulse" cx={x} cy={y} rx={1.1} ry={0.7} fill={LIFE} opacity={0.4 + phase * 0.25} style={vars({ '--d': `${num(-k * 0.22)}s` })} />}
                </g>
              ))}
              {TAIL_RIVETS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.7} fill={METAL} stroke={INK} strokeWidth={0.3} />)}
              {CARTRIDGES.map(({ p, deg }, k) => (
                <g key={k} transform={`translate(${pt(p)}) rotate(${num(deg + 90)})`}>
                  <rect x={-1.6} y={-3.4} width={3.2} height={5.4} rx={0.6} fill={METAL} stroke={INK} strokeWidth={0.4} />
                  <path d="M-1.6 0.4H1.6M-1.6 1.2H1.6" stroke={INK} strokeWidth={0.3} />
                  <path d="M-1.6 -3.4Q0 -5.6 1.6 -3.4Z" fill={phase === 2 ? LIFE : '#5A4436'} stroke={INK} strokeWidth={0.3} opacity={phase === 2 ? 0.8 : 1} />
                  <path d="M-0.8 -2.6V-0.4" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.5} />
                </g>
              ))}
              <Crust list={CRUST_TAIL} phase={phase} seed={11800} />
              {phase > 0 && !waking && <Drip at={STINGER_TIP} d={-0.7} fall={300 - STINGER_TIP[1]} r={0.9} />}
              <path d={STINGER_BARBS} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
              <path d={STINGER} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.5} />
              {phase > 0 && !waking && TAIL_DRIPS.map((p, k) => <Drip key={k} at={p} d={-noise(11118 + k) * 2.4} fall={6} r={1} />)}
            </g>
          </g>
          {/* O tronco: as artérias e o coração-bomba aceso por trás, a coluna, as costelas que respiram e se abrem na fase 2, as escápulas e a bacia. */}
          <g className="bio-part" style={morph(MORPH.chest)}>
            <ellipse className={waking ? 'bio-surge' : phase === 2 ? 'bio-beat' : 'bio-pulse'} cx={CHEST[0]} cy={CHEST[1] + 10} rx={40 + phase * 10} ry={56 + phase * 8} fill={def.url('wall-heart')} opacity={[0.2, 0.5, 0.9][phase]} />
            <g className="bio-breathe" style={vars({ '--t': `${[5, 3, 1.2][phase]}s`, transformOrigin: origin(CHEST) })}>
              {[0, 1].map((side) => <g key={side} transform={side ? MIRROR : undefined}><Hose tube={{ c: AORTA, r: 2.6 }} n={phase ? 0 : STEPS - 1} seed={10760 + side} /></g>)}
              {[0, 1].map((side) => (
                <g key={side} transform={side ? MIRROR : undefined}>
                  <Cord d={BRONCHUS} r={1.6} lit={phase * 0.3} seed={11610 + side} />
                  <path d={LUNG} fill="#1C2222" stroke={INK} strokeWidth={0.7} />
                  <path d={LUNG} fill={def.url('bio-membrane')} opacity={0.6} />
                  <path d={LUNG_FOLDS} fill="none" stroke={INK} strokeWidth={1} opacity={0.75} />
                  <path d={LUNG_FOLDS} fill="none" stroke={phase ? LIFE : '#5A6664'} strokeWidth={0.4} opacity={[0.3, 0.35, 0.6][phase]} transform="translate(0 1)" />
                </g>
              ))}
              <ChestDeep phase={phase} />
              {EXHAUSTS.map(({ d: e }, k) => <Cord key={k} d={e} r={2} lit={phase * 0.25} seed={13120 + k} />)}
              <ellipse cx={AXIS} cy={184} rx={22} ry={30} fill={UNDERSIDE} stroke={INK} strokeWidth={0.8} />
              <path d={HEART_RINGS} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.8} />
              <path d={HEART_RINGS} fill="none" stroke={LIFE} strokeWidth={0.6} opacity={[0.15, 0.5, 0.9][phase]} transform="translate(0 -1.2)" />
              <HeartWork phase={phase} />
              <Hose tube={SPINAL_CORD} n={phase ? 0 : STEPS - 1} seed={11190} />
              {[0, 1].map((side) => (
                <g key={side} transform={side ? MIRROR : undefined}>
                  {TETHERS.map(([a, b], k) => (
                    <g key={k}>
                      {phase < 2 || k ? (
                        <g>
                          <path d={`M${pt(a)}L${pt(b)}`} stroke={INK} strokeWidth={1.4} />
                          <path d={`M${pt(a)}L${pt(b)}`} stroke={METAL} strokeWidth={0.7} strokeDasharray="1.2 0.6" />
                        </g>
                      ) : (
                        <g>
                          <path d={fray(a, b, k)} fill="none" stroke={METAL} strokeWidth={0.7} />
                          <path d={fray(b, a, k + 1)} fill="none" stroke={METAL} strokeWidth={0.7} />
                        </g>
                      )}
                      <circle cx={b[0]} cy={b[1]} r={2} fill="none" stroke={METAL} strokeWidth={1} />
                      <circle cx={b[0]} cy={b[1]} r={0.8} fill={INK} />
                    </g>
                  ))}
                  {phase < 2 && RIB_CURTAINS.map(({ k, web, folds }) => (
                    <g key={k}>
                      <path d={web} fill="#121616" stroke={INK} strokeWidth={0.5} opacity={0.85} />
                      <path d={folds} fill="none" stroke="#5A6664" strokeWidth={0.4} opacity={0.4} />
                    </g>
                  ))}
                  {WALL_RIBS.map((c, k) => (
                    <g key={k} transform={phase === 2 ? `rotate(${9 - k} ${pt(c[0])})` : undefined}>
                      <g className={waking ? 'bio-splay' : undefined} style={vars({ '--a': `${10 - k}deg`, transformOrigin: origin(c[0]) })}>
                        <path d={ribbon(c, 3, 1.4)} fill={INK} opacity={0.5} transform="translate(1.2 1.6)" />
                        <path d={ribbon(c, 2.8, 1.2)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                        <path d={lineAlong(c, 1, 0.1, 0.8)} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
                        <path d={RIB_GROOVES[k]} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.5} />
                        <circle cx={RIB_HEADS[k][0]} cy={RIB_HEADS[k][1]} r={1.8} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.4} />
                        {k % 2 === 1 && (
                          <g>
                            <path d={RIB_ICICLES[(k - 1) / 2].d} fill="#141A18" stroke={INK} strokeWidth={0.3} />
                            {phase === 2 && !waking && <Drip at={RIB_ICICLES[(k - 1) / 2].tip} d={-noise(12640 + k) * 2.4} fall={24} r={0.8} />}
                          </g>
                        )}
                        {k % 2 === 0 && <path d={RIB_SPURS[k]} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.35} />}
                        {RIB_NODES[k].map(([x, y], j) => <ellipse key={j} cx={x} cy={y} rx={1.8} ry={1.3} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.35} />)}
                        {CARTILAGE[k].pts.map(([x, y], j) => <ellipse key={j} cx={x} cy={y} rx={1.7 - j * 0.3} ry={1.2 - j * 0.2} transform={`rotate(${num(CARTILAGE[k].deg)} ${num(x)} ${num(y)})`} fill="#6A6C60" stroke={INK} strokeWidth={0.4} />)}
                        <path d={bar(RIB_LINKS[k][0], RIB_LINKS[k][1], 0.8)} fill={def.url('bio-rod')} stroke={INK} strokeWidth={0.3} />
                        <circle cx={RIB_LINKS[k][1][0]} cy={RIB_LINKS[k][1][1]} r={1.1} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.3} />
                        {phase === 2 && RIB_CURTAINS.find((r) => r.k === k)?.torn.map(({ body, shine }, j) => (
                          <g key={j}>
                            <path d={body} fill="#121616" opacity={0.9} />
                            <path d={shine} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.4} />
                          </g>
                        ))}
                      </g>
                    </g>
                  ))}
                  <path d={SCAPULA} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.7} opacity={0.92} />
                  {SCAPULA_HOLES.map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx={2.2 - k * 0.5} ry={1.4 - k * 0.3} fill={INK} />)}
                  <path d={SCAPULA_RIDGE} fill="none" stroke={INK} strokeWidth={1.6} />
                  <path d={SCAPULA_RIDGE} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} transform="translate(0 -1)" />
                  <path d={SCAPULA_CRACK} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
                  {phase === 2 && <path className="bio-pulse" d={`${SCAPULA_CRACK}${ILIUM_CRACK}`} fill="none" stroke={LIFE} strokeWidth={0.3} />}
                  <path d={`${ACROMION}${CORACOID}`} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.45} />
                  {!side && (
                    <g>
                      <circle cx={GAUGE[0]} cy={GAUGE[1]} r={5} fill={METAL} stroke={INK} strokeWidth={0.6} />
                      <circle cx={GAUGE[0]} cy={GAUGE[1]} r={3.8} fill="#C8D0C4" stroke={INK} strokeWidth={0.4} />
                      <path d={GAUGE_TICKS} stroke={INK} strokeWidth={0.35} />
                      <g className={waking ? 'bio-spin' : undefined} style={{ rotate: `${GAUGE_NEEDLE[phase]}deg`, transformOrigin: origin(GAUGE), transition: 'rotate 1.2s ease-out', ...vars({ '--t': '0.35s', '--turn': '360deg' }) }}>
                        <g className={phase === 2 && !waking ? 'bio-twitch' : undefined} style={vars({ transformOrigin: origin(GAUGE) })}>
                          <path d={`M${pt(GAUGE)}h3.2`} stroke="#8A2A20" strokeWidth={0.5} strokeLinecap="round" />
                        </g>
                      </g>
                      <circle cx={GAUGE[0]} cy={GAUGE[1]} r={0.7} fill={INK} />
                      <path d={`M${num(GAUGE[0] - 3)} ${num(GAUGE[1] - 2.2)}Q${pt(add(GAUGE, [0, -4]))} ${num(GAUGE[0] + 3)} ${num(GAUGE[1] - 2.2)}`} fill="none" stroke="#FFFFFF" strokeWidth={0.4} opacity={0.3} />
                      <Bolts list={[add(GAUGE, [-5.8, 2]), add(GAUGE, [5.8, 2])]} r={0.7} />
                    </g>
                  )}
                  <ScapulaWork phase={phase} />
                  <path d={ISCHIUM} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
                  <ellipse cx={OBTURATOR[0]} cy={OBTURATOR[1]} rx={4.4} ry={6} fill={INK} />
                  <path d={`M${OBTURATOR[0] - 4} ${OBTURATOR[1] + 2}q4 5 8 0`} fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
                  <path d={ILIUM} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.7} />
                  <path d={ILIUM_RIDGE} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
                  <path d={ILIUM_CRACK} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
                  <path d={ILIAC_SPINES} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
                  <circle cx={HIP[0]} cy={HIP[1]} r={7.4} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
                  <Bolts list={HIP_BOLTS} r={1} />
                  <circle cx={HIP[0]} cy={HIP[1]} r={5} fill={UNDERSIDE} stroke={INK} strokeWidth={0.6} />
                  <Crust list={CRUST_CHEST} phase={phase} seed={11760 + side * 30} />
                </g>
              ))}
              {SPINE_TUBES.map((t, k) => <Cord key={k} d={t} r={1.4} lit={phase * 0.15} seed={13080 + k} />)}
              <path d={CAGED.skull} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
              <circle cx={CAGED.eye[0]} cy={CAGED.eye[1]} r={1.2} fill={INK} />
              <path d={CAGED.jaw} fill="none" stroke={INK} strokeWidth={0.5} />
              <path d={CAGED.teeth} stroke={INK} strokeWidth={0.35} />
              <path d={CAGED_HAND} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
              <path d={CAGED_HAND} fill="none" stroke="#8A8676" strokeWidth={0.7} strokeLinecap="round" />
              {VERTEBRAE.map(([p, w], k) => (
                <g key={k}>
                  <ellipse cx={p[0]} cy={p[1] + 7} rx={3.6} ry={1.3} fill={UNDERSIDE} />
                  {phase > 0 && <ellipse className="bio-pulse" cx={p[0]} cy={p[1] + 7} rx={3} ry={0.8} fill={LIFE} opacity={0.7} style={vars({ '--d': `${-k * 0.15}s` })} />}
                  <path d={backbone(p, w)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.55} strokeLinejoin="round" />
                  <ellipse cx={p[0]} cy={p[1] - 0.6} rx={2} ry={3.4} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
                  {phase > 0 && <ellipse className="bio-pulse" cx={p[0]} cy={p[1] - 0.6} rx={0.8} ry={2} fill={LIFE} opacity={0.7} style={vars({ '--d': `${-k * 0.15}s` })} />}
                  {[-1, 1].map((s) => <ellipse key={s} cx={p[0] + s * (w - 3.6)} cy={p[1] + 1.4} rx={1.3} ry={0.8} fill={INK} />)}
                  {[-1, 1].map((s) => <circle key={s} cx={p[0] + s * 3.2} cy={p[1] - 5} r={1.3} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.35} />)}
                  <path d={`M${p[0] - 3} ${p[1] - 4.6}Q${p[0]} ${p[1] - 6} ${p[0] + 3} ${p[1] - 4.6}`} fill="none" stroke={METAL_LIT} strokeWidth={0.45} opacity={0.5} />
                </g>
              ))}
              <JointCogs list={PELVIC_COG} phase={phase} />
              <path d={PUBIS} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.6} />
              <path d="M381 291.4Q389 296 397 291.4" fill="none" stroke={METAL_LIT} strokeWidth={0.4} opacity={0.3} />
              <path d={SACRUM} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
              <path d={VERTEBRA_CRACKS} fill="none" stroke={INK} strokeWidth={0.45} opacity={0.7} />
              {SACRUM_HOLES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={1.5} fill={INK} />)}
              <path d={SACRUM_CRACK} fill="none" stroke={INK} strokeWidth={0.45} opacity={0.7} />
              {SACRAL_NERVES.map((d, k) => <Cord key={k} d={d} r={0.7} tone={FIBER} lit={phase * 0.3} seed={11100 + k} />)}
            </g>
            <Port at={PORT_SCAPULA[0]} r={PORT_SCAPULA[1]} phase={phase} />
            <Hose tube={UMBILICAL} n={phase ? 0 : STEPS - 1} seed={12240} />
            {phase > 0 && <path className="bio-feed" d={cubic(UMBILICAL.c)} fill="none" stroke={LIFE_CORE} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="2 12" opacity={0.4 * phase} style={vars({ '--t': `${[3, 2, 0.9][phase]}s` })} />}
            <ellipse cx={UMBILICAL_SOCKET[0]} cy={UMBILICAL_SOCKET[1]} rx={5} ry={1.8} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.5} />
            {/* O miolo do coração, que acende sobre os ossos a cada batida do despertar. */}
            {waking && <circle className="bio-core" cx={AXIS} cy={186} r={14} fill={def.url('wall-flash')} />}
          </g>
          {/* As patas de trás dobradas, com os dedos abertos na laje, que se fecham na fase 2; cada uma vai a uma pata do corpo. */}
          {[0, 1].map((side) => (
            <g key={side} className="bio-part" style={morph(MORPH[side ? 'leg1' : 'leg0'])}>
              <g transform={side ? MIRROR : undefined}>
                <Hose tube={GROIN} n={phase ? 0 : STEPS - 1} seed={11124 + side} />
                <path d={TOE_WEB} fill="#161C1C" stroke={INK} strokeWidth={0.5} opacity={0.9} />
                {TOE_TENDONS.map((t, k) => <Cord key={k} d={t} r={0.6} tone={FIBER} seed={12850 + k} />)}
                <Cord d={ACHILLES} r={1} tone={FIBER} lit={phase * 0.25} seed={11126 + side} />
                <Piston a={LEG_PISTON[0]} m={LEG_PISTON[1]} b={LEG_PISTON[2]} w={2.4} lit={phase / 2} pump={phase === 2} seed={11128 + side} />
                <Cord d={SCIATIC} r={1.3} tone="#4A3E3A" lit={phase * 0.3} seed={13300 + side} />
                {LEG_FIBERS.map((f, k) => <Cord key={k} d={f} r={1} tone={FIBER} lit={phase * 0.2} seed={11630 + k + side * 4} />)}
                <JointCogs list={LEG_COGS} phase={phase} />
                <Piston a={HIP_PISTON[0]} m={HIP_PISTON[1]} b={HIP_PISTON[2]} w={1.8} lit={phase / 2} pump={phase === 2} seed={11650 + side} />
                {LEG_BONES.map(([c, w0, w1], k) => <path key={k} d={ribbon(c, w0, w1)} fill={def.url(k === 2 ? 'bio-bone-dark' : 'bio-bone')} stroke={INK} strokeWidth={0.6} />)}
                <path d={TROCHANTER} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                {LEG_PORES.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.35} fill={INK} opacity={0.55} />)}
                <path d={LEG_WELD} fill="none" stroke={INK} strokeWidth={1} />
                <path d={LEG_WELD} fill="none" stroke={phase ? LIFE : '#8A9492'} strokeWidth={0.4} opacity={phase ? 0.7 : 0.5} />
                {THIGH_PLATES.map(({ d, rivet: [x, y] }, k) => (
                  <g key={k}>
                    <path d={d} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.4} opacity={0.9} />
                    <circle cx={x} cy={y} r={0.6} fill={METAL_LIT} opacity={0.6} />
                  </g>
                ))}
                <Ampoule a={LEG_AMPOULE[0]} b={LEG_AMPOULE[1]} w={1.6} phase={phase} />
                <circle cx={HIP[0]} cy={HIP[1]} r={4.2} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                <circle cx={KNEE[0]} cy={KNEE[1]} r={5} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                <ellipse cx={KNEE[0] - 4} cy={KNEE[1] - 2} rx={2.4} ry={3.4} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
                <Bolts list={KNEE_BOLTS} r={1} />
                {side === 1 && <Port at={PORT_KNEE[0]} r={PORT_KNEE[1]} phase={phase} />}
                {TOES.map((tip, j) => {
                  const { tx, ty } = frame(toeOf(tip), 1)
                  return (
                    <g key={j} className={phase === 2 && !waking ? 'bio-clench' : undefined} style={{ transformOrigin: origin(ANKLE) }}>
                      <ellipse cx={TOE_PADS[j][0]} cy={TOE_PADS[j][1] + 1.6} rx={2.6} ry={1.4} fill="#2A2E2C" stroke={INK} strokeWidth={0.4} />
                      <path d={ribbon(toeOf(tip), 2.4, 1.1)} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.5} />
                      <path d={TOE_GROOVES[j]} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.5} />
                      <circle cx={at(toeOf(tip), 0.55)[0]} cy={at(toeOf(tip), 0.55)[1]} r={1.8} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />
                      <path d={claw(tip, [tx, ty])} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.4} />
                    </g>
                  )
                })}
                <path d={ANKLE_SPRING} fill="none" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
                <path d={ANKLE_SPRING} fill="none" stroke={METAL_LIT} strokeWidth={0.4} strokeLinejoin="round" opacity={0.6} />
                {TARSALS.map((t, k) => <path key={k} d={t} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.4} />)}
                <circle cx={ANKLE[0]} cy={ANKLE[1]} r={3.6} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.6} />
                <path d={SPUR} fill={def.url('bio-tooth')} stroke={INK} strokeWidth={0.4} />
                <path d={CLAW_CRACKS} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.8} />
                <Crust list={CRUST_LEG} phase={phase} seed={11840 + side * 20} />
              </g>
            </g>
          ))}
          {/* O pescoço: a traqueia sanfonada com as vértebras por cima, até a nuca da cabeça deitada. */}
          <g className="bio-part shed" style={morph(MORPH.neck)}>
            {NECK_VESSELS.map((d, k) => <Cord key={k} d={d} r={k % 2 ? 1.1 : 1.5} tone={k % 2 ? '#2E3634' : '#3A2E2C'} lit={phase * 0.35} seed={11130 + k} />)}
            {NECK_RODS.map(([a, m, b], k) => <Piston key={k} a={a} m={m} b={b} w={1.6} lit={phase / 2} pump={phase === 2} seed={11660 + k} />)}
            <path d={CERVICAL} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.45} />
            {NECK_BULBS.map(([x, y], k) => (
              <g key={k} className={phase > 0 && !waking ? 'bio-beat' : undefined} style={{ transformOrigin: origin([x, y]) }}>
                <ellipse cx={x} cy={y} rx={2.4} ry={1.8} fill="#3A2E2C" stroke={INK} strokeWidth={0.4} />
                {phase > 0 && <ellipse cx={x - 0.4} cy={y - 0.3} rx={1.2} ry={0.8} fill={LIFE} opacity={0.3 + phase * 0.2} />}
              </g>
            ))}
            {WALL_NECK.map((c, k) => <Hose key={k} tube={{ c, r: 7 }} n={0} seed={10770 + k} />)}
            <path d={NECK_LIGHT} fill="none" stroke={METAL_LIT} strokeWidth={0.6} opacity={0.25} />
            <g transform={`rotate(${num(LARYNX.deg)} ${pt(LARYNX.at)})`}>
              <rect x={LARYNX.at[0] - 7} y={LARYNX.at[1] - 8.4} width={14} height={16.8} rx={3} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} />
              {[-4, -1.4, 1.2, 3.8].map((dx) => <rect key={dx} x={LARYNX.at[0] + dx} y={LARYNX.at[1] - 5.6} width={1.4} height={11.2} rx={0.6} fill={INK} />)}
              {phase === 2 && [-4, -1.4, 1.2, 3.8].map((dx, k) => <rect key={dx} className="bio-pulse" x={LARYNX.at[0] + dx + 0.3} y={LARYNX.at[1] - 4.6} width={0.8} height={9.2} fill={LIFE} style={vars({ '--d': `${-k * 0.15}s` })} />)}
              <path d={`M${num(LARYNX.at[0] - 6)} ${num(LARYNX.at[1] - 7)}h12`} stroke={METAL_LIT} strokeWidth={0.5} opacity={0.4} />
              <Bolts list={[[LARYNX.at[0] - 5.4, LARYNX.at[1] - 6.8], [LARYNX.at[0] + 5.4, LARYNX.at[1] - 6.8], [LARYNX.at[0] - 5.4, LARYNX.at[1] + 6.8], [LARYNX.at[0] + 5.4, LARYNX.at[1] + 6.8]]} r={0.7} />
            </g>
            {TRACHEA_WINDOWS.map(([x, y], k) => (
              <g key={k}>
                <circle cx={x} cy={y} r={1.6} fill={INK} stroke={METAL} strokeWidth={0.4} />
                {phase === 2 && <circle className="bio-pulse" cx={x} cy={y} r={1} fill={LIFE} style={vars({ '--d': `${num(-k * 0.2)}s` })} />}
              </g>
            ))}
            {WALL_NECK.map((c, k) => <Spine key={k} c={c} n={6} h={10} s={8} lean={-0.4} out={-1} t0={k ? 0 : 0.08} t1={k ? 0.92 : 1} />)}
            {phase > 0 && NECK_GLOW.map(([x, y], k) => <circle key={k} className="bio-pulse" cx={x} cy={y} r={1.3} fill={LIFE} opacity={0.7} style={vars({ '--d': `${num(-k * 0.18)}s` })} />)}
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
                {MANE.map((m, k) => <Cord key={k} d={m} r={0.6} tone={k % 2 ? FIBER : '#2E3634'} lit={phase * 0.2} seed={13140 + k} />)}
                {NAPE_HOSES.map((tube, k) => <Hose key={k} tube={tube} n={phase ? 0 : STEPS - 1} seed={11136 + k} />)}
                {JAW_ROOTS.map((d, k) => <Cord key={k} d={d} r={0.6} tone={FIBER} seed={11138 + k} />)}
                <path d={EAR.body} fill={def.url('bio-metal')} stroke={INK} strokeWidth={0.6} strokeLinejoin="round" />
                <path d={EAR.ribs} stroke={INK} strokeWidth={0.8} opacity={0.75} />
                <ellipse cx={EAR_MOUTH[0]} cy={EAR_MOUTH[1]} rx={6.4} ry={2.2} transform={`rotate(${num(EAR.deg)} ${pt(EAR_MOUTH)})`} fill={INK} stroke={METAL} strokeWidth={0.9} />
                {phase === 2 && <ellipse className="bio-pulse" cx={EAR_MOUTH[0]} cy={EAR_MOUTH[1]} rx={3.6} ry={1.1} transform={`rotate(${num(EAR.deg)} ${pt(EAR_MOUTH)})`} fill={LIFE} opacity={0.6} />}
                <g className={phase === 2 && !waking ? 'bio-sway' : undefined} style={vars({ '--d': '-0.6s', transformOrigin: origin(lure([146, 117])) })}>
                  <path d={TONGUE} fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
                  <path d={TONGUE} fill="none" stroke="#5A3A38" strokeWidth={2.2} strokeLinecap="round" />
                  <path d={TONGUE} fill="none" stroke={INK} strokeWidth={2.2} strokeDasharray="0.5 1.6" opacity={0.6} />
                  <path d={TONGUE_FORK} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
                  <path d={TONGUE_FORK} fill="none" stroke="#5A3A38" strokeWidth={0.8} strokeLinecap="round" />
                </g>
                <g transform={HEAD_AT}>
                  <DragonHead s={0} look={look} asleep />
                  <Head n={0} s={0} jaw={{ open: (p) => p, sync: () => null }} lit={phase > 0} />
                  {SCLERAL.map((p, k) => <path key={k} d={p} fill={def.url('bio-bone')} stroke={INK} strokeWidth={0.4} />)}
                  <path d={FENESTRA} fill="#060808" stroke={INK} strokeWidth={0.8} />
                  <path d={FENESTRA_CORD} fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
                  <path d={FENESTRA_CORD} fill="none" stroke={phase ? LIFE : '#4A5654'} strokeWidth={0.8} strokeLinecap="round" opacity={phase ? 0.7 : 1} />
                  {phase === 0 && (
                    <g>
                      <path d={SOCKET} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.8} />
                      <path d={LID_SEAM} fill="none" stroke={INK} strokeWidth={1.4} />
                    </g>
                  )}
                  {phase === 1 && (
                    <g>
                      <path d={LID_HALF} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.8} />
                      <path d={LID_HALF_SEAM} fill="none" stroke={METAL_LIT} strokeWidth={0.5} opacity={0.35} />
                    </g>
                  )}
                </g>
                <Crust list={CRUST_HEAD} phase={phase} seed={11880} />
                {CHIN_RESIN.map(({ body, shine }, k) => (
                  <g key={k}>
                    <path d={body} fill="#141A18" opacity={0.9} />
                    <path d={shine} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} opacity={0.5} />
                  </g>
                ))}
                {phase === 2 && (
                  <g className="bio-breathe" style={vars({ '--t': '1.2s', transformOrigin: origin(GULAR.at) })}>
                    <path d={GULAR.sac} fill="#2A2422" stroke={INK} strokeWidth={0.6} />
                    <path d={GULAR.sac} fill={def.url('wall-heart')} opacity={0.5} />
                    <path d={GULAR.veins} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.7} />
                  </g>
                )}
                {BARBELS.map((b, k) => (
                  <g key={k} className={STILL ? undefined : 'bio-sway'} style={vars({ '--d': `${-k * 0.8}s`, transformOrigin: origin(lure([168 + k * 18, 128])) })}>
                    <path d={b} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
                    <path d={b} fill="none" stroke={OIL_SHEEN} strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
                  </g>
                ))}
                <JointCogs list={JAW_COG} phase={phase} />
                <Piston a={JAW_PISTON[0]} m={JAW_PISTON[1]} b={JAW_PISTON[2]} w={1.6} lit={phase / 2} pump={phase === 2} seed={12250} />
                {SNOUT_TUBES.map((t, k) => <Cord key={k} d={t} r={1.1 - k * 0.2} seed={11670 + k} />)}
                {phase > 0 && SLAVER.map((t, k) => (
                  <g key={k}>
                    <path d={t} fill="none" stroke="#141A18" strokeWidth={0.9} strokeLinecap="round" opacity={0.85} />
                    <path d={t} fill="none" stroke={phase === 2 ? LIFE : OIL_SHEEN} strokeWidth={0.3} opacity={0.5} />
                  </g>
                ))}
                {phase === 2 && <path className="bio-pulse" d={EYE_TEAR} fill="none" stroke={LIFE} strokeWidth={0.7} strokeLinecap="round" />}
                {PORTS_HEAD.map(([p, r], k) => <Port key={k} at={p} r={r} phase={phase} />)}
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
        <g className={waking ? 'bio-shard' : undefined} style={waking ? vars({ '--dx': '14px', '--dy': '70px', '--turn': '120deg', animationDelay: `${num(MORPH.chest.start - 0.2)}s` }) : undefined}>
          <g className={phase === 2 && !waking ? 'bio-sway' : undefined} style={vars({ '--d': '-1.1s', transformOrigin: origin(SUCKER) })}>
            <path d={PARASITE_LEGS} fill="none" stroke={INK} strokeWidth={0.6} strokeLinecap="round" />
            {[...PARASITE_RINGS].reverse().map(({ q, r }, k) => <ellipse key={k} cx={q.p[0]} cy={q.p[1]} rx={r} ry={r * 0.7} transform={`rotate(${num((Math.atan2(q.ny, q.nx) * 180) / Math.PI)} ${pt(q.p)})`} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.45} />)}
            <path d={lineAlong(PARASITE, -1, 0.1, 0.94)} fill="none" stroke={phase ? LIFE : '#5A6664'} strokeWidth={0.4} opacity={0.3 + phase * 0.2} />
          </g>
          <circle cx={SUCKER[0]} cy={SUCKER[1]} r={3.4} fill="#2A2422" stroke={INK} strokeWidth={0.6} />
          <circle cx={SUCKER[0]} cy={SUCKER[1]} r={1.6} fill={INK} />
          <path d={SUCKER_TEETH} stroke="#C8C4B2" strokeWidth={0.4} />
        </g>
        {SYRINGES.map(([tip, deg, part], k) => (
          <g key={k} className={waking ? 'bio-shard' : undefined}
            style={waking ? vars({ '--dx': `${num((noise(13320 + k) - 0.5) * 80)}px`, '--dy': `${num(-40 - noise(13330 + k) * 30)}px`, '--turn': `${num((noise(13340 + k) - 0.5) * 540)}deg`, animationDelay: `${num(MORPH[part].start - 0.1)}s` }) : undefined}>
            <Syringe tip={tip} deg={deg} phase={phase} />
          </g>
        ))}
        {STAPLES.map(([p, deg, w, part], k) => (
          <g key={k} transform={`rotate(${deg} ${pt(p)})`}>
            <g className={waking ? 'bio-shard' : undefined} transform={phase === 2 && !waking ? `rotate(${k % 2 ? 14 : -12} ${pt(p)}) translate(0 -1.6)` : undefined}
              style={waking ? vars({ '--dx': `${num((noise(13200 + k) - 0.5) * 60)}px`, '--dy': `${num(-30 - noise(13210 + k) * 30)}px`, '--turn': `${num((noise(13220 + k) - 0.5) * 720)}deg`, animationDelay: `${num(MORPH[part].start - 0.05)}s` }) : undefined}>
              <path d={staple(p, w)} fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              <path d={staple(p, w)} fill="none" stroke={METAL} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M${num(p[0] - w / 2 + 1.6)} ${num(p[1] - 5.4)}H${num(p[0] + w / 2 - 1.6)}`} stroke={METAL_LIT} strokeWidth={0.5} opacity={0.6} />
            </g>
            {!waking && [-1, 1].map((s) => <ellipse key={s} cx={p[0] + (s * w) / 2} cy={p[1] + 2.4} rx={1.4} ry={0.7} fill={INK} />)}
          </g>
        ))}
        {phase < 2 && !waking && WEB_PARTS.map(({ spokes, rings, torn, ...rest }, k) => (
          <g key={k} transform={'mirror' in rest ? MIRROR : undefined} fill="none" stroke="#9AA4A0">
            {phase === 0 ? (
              <g>
                <path d={spokes} strokeWidth={0.25} opacity={0.5} />
                <path d={rings} strokeWidth={0.2} opacity={0.4} />
              </g>
            ) : <path d={torn} strokeWidth={0.25} opacity={0.45} />}
          </g>
        ))}
        {phase === 2 && !waking && EXHAUSTS.map(({ mouth: [x, y] }, k) => [0, 1].map((j) => <circle key={`${k}-${j}`} className="bio-steam" cx={x} cy={y} r={2.2} fill="#A8B6B2" opacity={0.45} style={vars({ '--d': `${num(-j * 1.3 - k * 0.6)}s`, '--dx': `${k ? 8 : -8}px`, '--dy': '-30px' })} />))}
        {phase === 1 && !waking && <circle className="bio-steam" cx={NOSTRIL[0]} cy={NOSTRIL[1]} r={1.8} fill="#A8B6B2" opacity={0.35} style={vars({ '--d': '0s', '--dx': '-10px', '--dy': '-6px' })} />}
        {phase === 2 && !waking && ARCH_RUBBLE.map(([p, fall, dl], k) => <path key={k} className="bio-drip" d={pebble(p, k)} fill="#4A5250" stroke={INK} strokeWidth={0.3} style={vars({ '--d': `${num(-dl)}s`, '--fall': `${num(fall)}px` })} />)}
        {phase === 2 && !waking && TOE_DUST.map(([x, y], k) => <circle key={k} className="bio-steam" cx={x} cy={y} r={1.6} fill="#6A7472" opacity={0.4} style={vars({ '--d': `${num(-noise(13100 + k) * 2.6)}s`, '--dx': `${k < 3 ? -6 : 6}px`, '--dy': '-6px' })} />)}
        {phase === 2 && !waking && ARCS.map((a, k) => (
          <g key={k} className="bio-zap" style={vars({ '--d': `${num(-noise(12260 + k) * 2.4)}s`, '--dx': '0px', '--dy': '0px' })}>
            <path d={a} fill="none" stroke={LIFE} strokeWidth={1.4} opacity={0.5} />
            <path d={a} fill="none" stroke={LIFE_CORE} strokeWidth={0.5} />
          </g>
        ))}
        {phase === 2 && !waking && JOINT_VENTS.flatMap(([p, [dx, dy]], k) => [p, mirror(p)].map((q, side) => (
          <circle key={`${k}-${side}`} className="bio-steam" cx={q[0]} cy={q[1]} r={2.6} fill="#A8B6B2" opacity={0.4} style={vars({ '--d': `${num(-noise(12120 + k * 2 + side) * 2.6)}s`, '--dx': `${side ? -dx : dx}px`, '--dy': `${dy}px` })} />
        )))}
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
          {PINS_OUT.map(([[x, y], [dx, dy], d], k) => <circle key={k} className="bio-shard" cx={x} cy={y} r={2} fill={METAL} stroke={INK} strokeWidth={0.4} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          {TEAR_CHIPS.map(([[x, y], [dx, dy], turn, delay], k) => (
            <path key={k} className="bio-shard" d={`M${num(x - 2.4)} ${num(y)}L${num(x)} ${num(y - 1.8)}L${num(x + 2.6)} ${num(y + 0.4)}L${num(x + 0.4)} ${num(y + 2)}Z`} fill={k % 3 ? '#3A4442' : BONE_DARK} stroke={INK} strokeWidth={0.3}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(delay)}s` })} />
          ))}
          {SOCKET_CHIPS.map(([[x, y], [dx, dy], d], k) => (
            <path key={k} className="bio-shard" d={`M${num(x - 2)} ${num(y)}l2 -1.6l2.2 1.2l-1.4 1.8Z`} fill="#3A4442" stroke={INK} strokeWidth={0.3}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${k % 2 ? 200 : -160}deg`, animationDelay: `${num(d)}s` })} />
          ))}
          {/* A convulsão: as veias acendem a cada batida, as ondas saem do peito, os tubos sopram e os olhos da parede se escancaram. */}
          <g className="bio-throb3">
            {VEINS.map(([v], k) => <path key={k} d={v} fill="none" stroke={LIFE_CORE} strokeWidth={1} strokeLinecap="round" />)}
          </g>
          {BEATS.map((d, k) => <ellipse key={k} className="bio-weld-ring" cx={CHEST[0]} cy={CHEST[1]} rx={30 + k * 12} ry={36 + k * 14} fill="none" stroke={LIFE} strokeWidth={1.2 - k * 0.2} style={vars({ '--d': `${d}s` })} />)}
          {PIPE_BLASTS.map(([[x, y], d], k) => <circle key={k} className="bio-veil" cx={x} cy={y - 4} r={9} fill={def.url('wall-steam')} style={vars({ '--d': `${num(d)}s` })} />)}
          {EYE_FLARES.map(([[x, y], r, d], k) => (
            <g key={k} style={vars({ '--d': `${num(d)}s` })}>
              <circle className="bio-weld" cx={x} cy={y} r={r} fill={def.url('wall-flash')} />
              <circle className="bio-weld-ring" cx={x} cy={y} r={r * 0.7} fill="none" stroke={LIFE} strokeWidth={0.8} />
            </g>
          ))}
          {HEAD_DUST.map(([[x, y], d], k) => <ellipse key={k} className="bio-stomp" cx={x} cy={y} rx={14} ry={4} fill={def.url('wall-steam')} style={vars({ '--d': `${d}s` })} />)}
          {WEB_SNAPS.map(([w, [dx, dy]], k) => <path key={k} className="bio-shard" d={w} fill="none" stroke="#8A9492" strokeWidth={0.3} style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--turn': `${k % 2 ? 90 : -70}deg`, animationDelay: `${num(0.2 + k * 0.06)}s` })} />)}
          {/* A ruptura: as mangueiras jorram e soltam as braçadeiras, os rostos se esfarelam, e o crânio do fecho e os do arco despencam até a laje. */}
          {HOSE_GUSH.map(([[x, y], [dx, dy], d], k) => <path key={k} className="bio-shard" d={`M${num(x)} ${num(y)}q-1.4 2.4 0 3.6q1.4 -1.2 0 -3.6Z`} fill={k % 3 ? LIFE : LIFE_CORE} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          {HOSE_CLAMPS.map(([[x, y], [dx, dy], turn, d], k) => (
            <rect key={k} className="bio-shard" x={x - 3.4} y={y - 1.6} width={6.8} height={3.2} rx={0.8} fill={METAL} stroke={INK} strokeWidth={0.5}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(d)}s` })} />
          ))}
          {FACE_CRUMBS.map(([[x, y], [dx, dy], turn], k) => <path key={k} className="bio-shard" d={`M${num(x - 1.8)} ${num(y)}l1.6 -1.4l2 0.8l-1.2 1.6Z`} fill="#3A4442" stroke={INK} strokeWidth={0.3} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(0.95 + (k % 6) * 0.02)}s` })} />)}
          {SKULL_FALLS.map(({ skull: { cap, holes, teeth }, fall, at, turn, dx }, k) => (
            <g key={k} className="bio-rubble" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(fall)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(at)}s` })}>
              <path d={cap} fill={def.url('bio-bone-dark')} stroke={INK} strokeWidth={0.5} />
              <path d={holes} fill={INK} />
              <path d={teeth} stroke={INK} strokeWidth={0.4} />
            </g>
          ))}
          <g className="bio-rubble" style={vars({ '--dx': '8px', '--dy': `${KEYSTONE_LAND[1] - 34}px`, '--turn': '150deg', '--d': `${KEYSTONE_DROP}s` })}>
            <Keystone phase={phase} />
          </g>
          <ellipse className="bio-stomp" cx={KEYSTONE_LAND[0]} cy={KEYSTONE_LAND[1]} rx={22} ry={5} fill={def.url('wall-steam')} style={vars({ '--d': `${KEYSTONE_DROP + 0.85}s` })} />
          {/* A montagem: o fluido esguicha da pedra onde cada parte se arranca, os vidros e as garras faíscam, e cada solda espirra faíscas. */}
          <g className="bio-spill">
            <ellipse cx={WAKE_SPILL[0]} cy={WAKE_SPILL[1]} rx={130} ry={5} fill={OIL} opacity={0.85} />
            <ellipse cx={WAKE_SPILL[0] - 20} cy={WAKE_SPILL[1] - 0.6} rx={70} ry={1.6} fill={LIFE} opacity={0.25} />
            <path d={`M${WAKE_SPILL[0] - 90} ${WAKE_SPILL[1] - 1}q20 -1.6 40 0M${WAKE_SPILL[0] + 30} ${WAKE_SPILL[1] - 1.2}q24 -1.4 50 0`} fill="none" stroke={OIL_SHEEN} strokeWidth={0.5} opacity={0.5} />
          </g>
          {NUCLEUS_ARCS.map(({ d: arc, start, t }, k) => (
            <g key={k} className="bio-tether" style={vars({ '--d': `${num(start)}s`, '--t': `${num(t)}s` })}>
              <path d={arc} fill="none" stroke={LIFE} strokeWidth={1.6} opacity={0.4} />
              <path d={arc} fill="none" stroke={LIFE_CORE} strokeWidth={0.5} />
            </g>
          ))}
          {POD_BURSTS.map(([[x, y], [dx, dy], d], k) => <circle key={k} className="bio-shard" cx={x} cy={y} r={1.1} fill={LIFE} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          {TEAR_SPURTS.map(([[x, y], [dx, dy], d], k) => <path key={k} className="bio-shard" d={`M${num(x)} ${num(y)}q-1.2 2 0 3q1.2 -1 0 -3Z`} fill={LIFE} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          {SYRINGE_GLASS.map(([[x, y], [dx, dy], turn, d], k) => <path key={k} className="bio-shard" d={`M${num(x - 1.4)} ${num(y)}l1.2 -1.6l1.4 1.2l-1 1.4Z`} fill="#A8C4BE" opacity={0.7} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(d)}s` })} />)}
          {TOE_SPARKS.map(([[x, y], [dx, dy], d], k) => <path key={k} className="bio-shard" d={`M${num(x)} ${num(y)}l${num(dx * 0.12)} ${num(dy * 0.12)}`} stroke={LIFE_CORE} strokeWidth={0.6} strokeLinecap="round" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          {WELD_SPARKS.map(([[x, y], [dx, dy], d], k) => <path key={k} className="bio-shard" d={`M${num(x)} ${num(y)}l${num(dx * 0.1)} ${num(dy * 0.1)}`} stroke={k % 3 ? LIFE_CORE : '#FFFFFF'} strokeWidth={0.7} strokeLinecap="round" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': '0deg', animationDelay: `${num(d)}s` })} />)}
          <path className="bio-flare" d={EYE_RAYS} stroke={LIFE_CORE} strokeWidth={1} strokeLinecap="round" />
          <ellipse className="bio-stomp" cx={CHEST[0]} cy={300} rx={60} ry={6} fill={def.url('wall-steam')} style={vars({ '--d': '0.95s' })} />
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
          {WELD_SEAMS.map(([seam, [x, y], d], k) => (
            <g key={k}>
              <path className="bio-cool" d={seam} fill="none" stroke={LIFE_CORE} strokeWidth={1.4} strokeLinecap="round" style={vars({ '--d': `${num(d)}s` })} />
              <circle className="bio-veil" cx={x} cy={y - 6} r={6} fill={def.url('wall-steam')} style={vars({ '--d': `${num(d + 0.3)}s` })} />
            </g>
          ))}
          {MEMBRANE_SHREDS.map(({ x, y, fall, turn, dx, d }, k) => (
            <path key={k} className="bio-rubble" d={`M${num(x - 4)} ${num(y)}q2 -2 4 -0.6q2 1.4 4 -0.4l-1 4q-3 1.6 -6 0.4Z`} fill="#2A3232" stroke={INK} strokeWidth={0.4}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(fall)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(d)}s` })} />
          ))}
          {SCRAPES.map(({ d: groove, at }, k) => (
            <g key={k} className="bio-rupture" style={vars({ '--d': `${num(at)}s` })}>
              <path d={groove} pathLength={1} fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
              <path d={groove} pathLength={1} fill="none" stroke="#5A6260" strokeWidth={0.4} />
            </g>
          ))}
          {BOLT_RAIN.map(([[x, y], d, turn], k) => (
            <g key={k} className="bio-rubble" style={vars({ '--dx': '0px', '--dy': `${num(304 - y)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(d)}s` })}>
              <rect x={x - 1} y={y - 3} width={2} height={5} fill={METAL} stroke={INK} strokeWidth={0.4} />
              <rect x={x - 2.2} y={y - 4} width={4.4} height={1.6} fill={METAL} stroke={INK} strokeWidth={0.4} />
            </g>
          ))}
          {STOMP.map(([[x, y], d], k) => <ellipse key={k} className="bio-stomp" cx={x} cy={y} rx={26} ry={6} fill={def.url('wall-steam')} style={vars({ '--d': `${num(d)}s` })} />)}
          {RUBBLE.map(([x, dy, dx, turn, d, r], k) => (
            <path key={k} className="bio-rubble" d={`M${num(x - r)} -4L${num(x)} ${num(-4 - r * 0.7)}L${num(x + r)} -3L${num(x + r * 0.2)} ${num(-4 + r * 0.8)}Z`} fill={k % 3 ? BONE_DARK : BONE} stroke={INK} strokeWidth={0.4}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(ROAR + 0.25 + d)}s` })} />
          ))}
          {/* O rugido: o bafo e as ondas saindo da boca dele, já de pé, e a crosta da parede que ele sacode do corpo. */}
          {IGNITION.map(([[x, y], d], k) => (
            <g key={k} style={vars({ '--d': `${num(d)}s` })}>
              <circle className="bio-weld" cx={x} cy={y} r={7} fill={def.url('wall-flash')} />
              <circle className="bio-weld-ring" cx={x} cy={y} r={5} fill="none" stroke={LIFE} strokeWidth={0.8} />
            </g>
          ))}
          {ROAR_GUST.map(([[x, y], dx], k) => (
            <ellipse key={k} className="bio-shard" cx={x} cy={y} rx={5} ry={1.6} fill={def.url('wall-steam')}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': '-4px', '--turn': '0deg', animationDelay: `${num(ROAR + 0.05 + k * 0.02)}s` })} />
          ))}
          {SHAKE_OFF.map(([[x, y], fall, turn, at], k) => (
            <path key={k} className="bio-rubble" d={`M${num(x - 2.6)} ${num(y)}L${num(x - 0.4)} ${num(y - 2)}L${num(x + 2.8)} ${num(y - 0.4)}L${num(x + 0.6)} ${num(y + 2)}Z`} fill={k % 2 ? '#3A4442' : BONE_DARK} stroke={INK} strokeWidth={0.3}
              style={vars({ '--dx': `${num((noise(14140 + k) - 0.5) * 20)}px`, '--dy': `${num(fall)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(at)}s` })} />
          ))}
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
      {/* Por último, para não tirar do corpo o :first-child que o BiomechDragon.css usa. */}
      <style>{FLIGHT_CSS}</style>
    </div>
  )
}
