import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, at, blob, curveOf, DefsScope, dist, noise, num, pt, samples, scoped, STILL, useDef, useScope, type Pt } from '../battle/art'
import { DRAGON, Dragon, FRONT_LIMB, HIND_LIMB, NECK, SCALES, TAIL_HALF, TAIL_LEN, TAIL_REST, TORSO, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { MouthCorner } from './parts/MouthCorner'
import { ICHORS, ichorOf, Rlyeh, SHAKERS, STARS_FROM, VOID_FROM } from '../scenes/Rlyeh'

/*
 * Dragão cósmico (lore em lore.ts): a coisa do baixo-relevo de Wilcox e do ídolo do pântano, "polvo, dragão e
 * caricatura humana", sobre o dragão europeu (Dragon). A cabeça é de polvo: o manto bulboso e enrugado sobe da testa e
 * cai para trás por cima da nuca, e o rosto é uma massa de tentáculos que pende do focinho e do queixo, cada um feito de
 * segmentos que giram na junta (Feelers); o olho é de polvo, de pupila em barra. O corpo é escamoso e borrachudo,
 * verde-negro, com as pintas e estrias douradas da pedra do ídolo; as asas são estreitas e a membrana é uma janela para
 * o vazio, com estrelas. Por dentro dele não há carne: as feridas abrem para o escuro estrelado (Rifts), e o icor que
 * vaza é a luz do vazio (ICHORS, que a cidade divide).
 *
 * Degraus de dano: vinte e quatro por batalha. Do 0 ao 2 ele é a isca, o ídolo no pântano da Louisiana (ver Bayou); do
 * 3 em diante anda por R'lyeh, e cada degrau faz uma coisa nova, sem repetir:
 *   3 corta dois tentáculos do rosto e abre três talhos no pescoço;
 *   4 rasga o flanco até o vazio, que pinga icor e solta ciscos de luz;
 *   5 abre um olho no pescoço, fura a asa e corta a cauda;
 *   6 racha o queixo, corta outro tentáculo e rasga o pescoço;
 *   7 abre o peito, e de dentro saem tentáculos se contorcendo; talho na coxa de trás;
 *   8 rasga o manto, que escorre icor, e a coxa de trás; ele começa a babar muco;
 *   9 abre três olhos no manto e dois no ombro; talho no flanco;
 *  10 rasga a asa de comprido, e fios de baba atravessam as feridas tentando refazê-las;
 *  11 rasga as guelras, que sangram e pendem, e corta os tentáculos da face;
 *  12 a asa de lá cai (faixa 2) e o icor fica violeta: as estrelas sangram por dentro dele e pintam a pele;
 *  13 do rasgo do pescoço brotam tentáculos; corta mais dois do rosto e rasga a cauda;
 *  14 a barriga se abre de comprido, e de dentro dela olha o olho grande;
 *  15 o manto estoura como uma bexiga e mostra, por dentro, uma galáxia girando;
 *  16 rasga a pata da frente, abre um olho na coxa e fura de novo a asa;
 *  17 corta os tentáculos do queixo e abre um talho no tronco;
 *  18 a cauda cai (faixa 3), o toco solta tentáculos e ele passa a se arrastar;
 *  19 o icor fica branco, a luz do vazio: o corpo começa a se desfazer em céu, uma mancha por degrau, o olho sangra e
 *     as pontas dos tentáculos acendem;
 *  20 corta quase todos os tentáculos que restam no rosto e rasga o queixo;
 *  21 os olhos do corpo estouram e choram;  22 o olho da barriga fecha e o manto murcha;
 *  23 tudo vaza e pisca; no 24 (derrota) ele estoura como uma bexiga e R'lyeh afunda.
 * Quatro degraus depois de cortado, cada toco de tentáculo solta um broto novo, que cresce: a carne dele se refaz, como
 * no conto, em que ele se recompõe depois de estourado. A cidade cai junto, no seu próprio cronograma (Rlyeh).
 */
const STEPS = 24
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair junto com os 87,5% dos outros (3 de 24).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Vigor no degrau n: cheio ao acordar, caindo até 0,2 no último degrau vivo; derrotado, nenhum.
const vigorOf = (n: number) => (n >= STEPS ? 0 : n < LURE_STEPS ? 1 : 1 - ((n - LURE_STEPS) * 0.8) / (STEPS - 1 - LURE_STEPS))
// O que acontece no degrau from (0: nunca) já aconteceu no degrau n.
const gone = (from: number, n: number) => from > 0 && from <= n
// O que acaba de acontecer neste degrau entra com o tranco (cosmic-chip).
const chip = (from: number, n: number) => (from === n ? 'cosmic-chip' : undefined)
const ichor = (n: number) => ichorOf(Math.min(n, STEPS - 1))

const INK = '#05080A'
const SLIME = '#2E4A22'
const SLIME_LIT = '#B8E08A'
const GOLD = '#D8B85A'
const RIM = '#3A2E2A'
const SCLERA = '#E2DCB0'
const SKIN = ['#2E3E2C', '#2C3A2A', '#2A3428', '#252C24', '#1E221C']
const FAR = ['#1A2419', '#192218', '#171E16', '#151A14', '#111410']
const BELLY = ['#56664A', '#526248', '#4C5A44', '#44503E', '#383F34']
const SUCKER = ['#8A9A70', '#86966C', '#7E8C66', '#727E5E', '#5E6650']
const MANTLE = ['#3A4A34', '#384632', '#343E2E', '#2E3428', '#262A22']
// Canto da boca: a membrana é carne verde-escura e molhada.
const LIP_FLESH = ['#1E2A1A', '#1C2818', '#1A2416', '#161E14', '#121610']

const vars = (v: Record<string, string | number>) => v as CSSProperties
const degOf = (x: number, y: number) => (Math.atan2(y, x) * 180) / Math.PI
const mid = (a: Pt, b: Pt, f = 0.5): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
const origin = ([x, y]: Pt) => `${num(x)}px ${num(y)}px`
const jitter = (seed: number, amp: number): Pt => [(noise(seed) - 0.5) * amp, (noise(seed + 1) - 0.5) * amp]
// Rachadura de a até b em k trechos que ziguezagueiam amp px, com galhos curtos nos cotovelos.
const crack = (a: Pt, b: Pt, k: number, amp: number, seed: number) => {
  const pts = samples(k).map((u, j) => add(mid(a, b, u), j === 0 || j === k ? [0, 0] : jitter(seed + j * 3, amp)))
  const twigs = pts.slice(1, -1).filter((_, j) => j % 2 === 0).map((p, j) => `M${pt(p)}l${num((noise(seed + j * 7 + 40) - 0.5) * amp * 1.6)} ${num(amp * (0.4 + noise(seed + j * 7 + 41)))}`)
  return `M${pts.map(pt).join('L')}${twigs.join('')}`
}
// Lente de a até b, aberta w para cada lado na normal v: a fenda de um talho, um rasgo de bexiga.
const lens = (a: Pt, b: Pt, [vx, vy]: Pt, w: number) => {
  const m = mid(a, b)
  return `M${pt(a)}Q${pt(add(m, [vx * w, vy * w]))} ${pt(b)}Q${pt(add(m, [-vx * w, -vy * w]))} ${pt(a)}Z`
}

// --- Pedaços animados: gota, jorro, ciscos de luz, bafo ---

// Gota de icor nascendo em at e caindo fall px, no atraso d; uma em cada duas acesa.
function Drip({ at: [x, y], d = 0, fall = 36, r = 1.3, lit, n }: { at: Pt; d?: number; fall?: number; r?: number; lit?: boolean; n: number }) {
  return <path className="cosmic-drip" d={`M${num(x)} ${num(y)}q${num(-r)} ${num(r * 1.8)} 0 ${num(r * 2.6)}q${num(r)} ${num(-0.8 * r)} 0 ${num(-r * 2.6)}Z`} fill={lit ? ichor(n).life : SLIME} style={vars({ '--d': `${num(d)}s`, '--fall': `${fall}px` })} />
}

/*
 * Jorro de icor de uma ferida: gotas saindo de at na direção (dx, dy), em arco, em pulsos; uma em cada duas acesa.
 * force (0 a 1) encurta o arco com o vigor que sobra.
 */
function Spurt({ at: [x, y], dir: [dx, dy], force, seed, n }: { at: Pt; dir: Pt; force: number; seed: number; n: number }) {
  const { life, core } = ichor(n)
  if (STILL || force <= 0) return null
  return (
    <g>
      {Array.from({ length: 7 }, (_, k) => {
        const reach = (14 + noise(seed + k) * 18) * force
        return (
          <circle key={k} className="cosmic-jet" cx={x} cy={y} r={0.9 + noise(seed + k + 10) * 1.1} fill={k % 2 ? life : k % 3 ? SLIME : core}
            style={vars({ '--dx': `${num(dx * reach)}px`, '--dy': `${num(dy * reach + 10 + reach * 0.5)}px`, '--d': `${num(-(k / 7) * 1.1)}s` })} />
        )
      })}
    </g>
  )
}

// Ciscos de luz do vazio subindo de uma ferida em at, cada um no seu tempo; count é quantos.
function Motes({ at: [x, y], seed, count = 4, n }: { at: Pt; seed: number; count?: number; n: number }) {
  if (STILL || n >= STEPS) return null
  return (
    <g>
      {Array.from({ length: count }, (_, k) => (
        <circle key={k} className="cosmic-mote" cx={x + (noise(seed + k) - 0.5) * 6} cy={y} r={0.5 + noise(seed + k + 5) * 0.5} fill={ichor(n).core}
          style={vars({ '--d': `${num(-noise(seed + k + 9) * 3)}s`, '--dx': `${num((noise(seed + k + 13) - 0.5) * 16)}px` })} />
      ))}
    </g>
  )
}

// O bafo do miasma saindo de at: bolhas verdes que sobem, crescem e somem; thick (0 a 1) é quanto.
function Reek({ at: [x, y], seed, thick, n }: { at: Pt; seed: number; thick: number; n: number }) {
  if (STILL || thick <= 0) return null
  return (
    <g>
      {[0, 1, 2].map((k) => (
        <circle key={k} className="cosmic-reek" cx={x} cy={y} r={2.4 + thick * 1.6} fill={ichor(n).life} opacity={0.12 + thick * 0.18}
          style={vars({ '--d': `${num(-k * 0.9 - noise(seed) * 2)}s`, '--dx': `${num(4 + noise(seed + k) * 10)}px`, '--dy': `${num(-20 - thick * 18)}px` })} />
      ))}
    </g>
  )
}

/*
 * Escorrido de icor pela pele: o fio de at para baixo com o comprimento len, mais grosso embaixo, com a gota na ponta
 * e o fio aceso por dentro; curva bend px no caminho.
 */
const streak = ([x, y]: Pt, len: number, bend: number) => ({
  body: `M${num(x - 0.9)} ${num(y)}Q${num(x - 1.2 + bend)} ${num(y + len * 0.6)} ${num(x - 1.4 + bend)} ${num(y + len)}Q${num(x + bend)} ${num(y + len + 2.6)} ${num(x + 1.4 + bend)} ${num(y + len)}Q${num(x + 1.2 + bend)} ${num(y + len * 0.6)} ${num(x + 0.9)} ${num(y)}Z`,
  core: `M${num(x - 0.2)} ${num(y + 1)}Q${num(x - 0.3 + bend)} ${num(y + len * 0.6)} ${num(x - 0.4 + bend)} ${num(y + len - 1)}`,
})
// Escorrido: o ponto de partida, o comprimento no degrau em que nasce, o desvio e o degrau (cresce 1,2 px a cada degrau).
type Run = [Pt, number, number, number]
function Runs({ list, n }: { list: Run[]; n: number }) {
  const { life } = ichor(n)
  return (
    <g>
      {list.filter(([, , , from]) => from <= n).map(([p, len, bend, from], k) => {
        const s = streak(p, len + (n - from) * 1.2, bend)
        return (
          <g key={k} className={chip(from, n)}>
            <path d={s.body} fill={SLIME} opacity={0.9} />
            <path d={s.core} fill="none" stroke={life} strokeWidth={0.5} opacity={0.8 * vigorOf(n)} />
          </g>
        )
      })}
    </g>
  )
}

// --- Tentáculos ---

/*
 * Tentáculo articulado: a raiz, o ângulo em que pende, o comprimento, a largura na raiz, quantos segmentos, quanto se
 * enrola (graus por junta, mais na ponta), o lado das ventosas (+1 ou -1), o degrau em que é cortado (from, 0: nunca) e
 * quantos segmentos ficam no toco. Cada segmento gira na junta dele (cosmic-curl), um pouco mais a cada um e atrasado
 * em relação ao de trás, de modo que a onda corre da raiz até a ponta.
 */
type Feeler = { root: Pt; deg: number; len: number; w: number; segs?: number; curl?: number; side?: number; from?: number; keep?: number; seed: number }
const shapeOf = ({ len, w, segs = 5, curl = 10, side = 1, seed }: Feeler) => {
  const weights = samples(segs - 1).map((u) => 1.3 - u * 0.55)
  const total = weights.reduce((sum, x) => sum + x, 0)
  return {
    lens: weights.map((x) => (x / total) * len),
    ws: samples(segs).map((u) => w * (1 - u * 0.86)),
    bends: Array.from({ length: segs }, (_, k) => (k === 0 ? 0 : (noise(seed + k) - 0.5) * 2 * curl + (k === segs - 1 ? curl * 1.8 * side : 0))),
  }
}
// O segmento de 0 a l, de meia-largura a na junta e b na ponta, levemente abaulado.
const segment = (l: number, a: number, b: number) => `M0 ${num(-a)}Q${num(l / 2)} ${num(-(a + b) / 2 - 0.4)} ${num(l)} ${num(-b)}L${num(l)} ${num(b)}Q${num(l / 2)} ${num((a + b) / 2 + 0.4)} 0 ${num(a)}Z`

// calm: parado (a pedra do ídolo, antes de a fase 2 a acordar).
function Feelers({ list, n, s, skin, belly, calm }: { list: Feeler[]; n: number; s: number; skin?: string; belly?: string; calm?: boolean }) {
  return (
    <g>
      {list.map((f, k) => <FeelerArt key={k} f={f} n={n} s={s} skin={skin} belly={belly} calm={calm} />)}
    </g>
  )
}

function FeelerArt({ f, n, s, skin, belly, calm }: { f: Feeler; n: number; s: number; skin?: string; belly?: string; calm?: boolean }) {
  const def = useDef()
  const { lens: ls, ws, bends } = useMemo(() => shapeOf(f), [f])
  const cut = gone(f.from ?? 0, n)
  const last = cut ? (f.keep ?? 1) : ls.length
  const side = f.side ?? 1
  const { life } = ichor(n)
  const fill = skin ?? SKIN[s]
  const under = belly ?? SUCKER[s]
  const piece = (k: number): ReactNode => {
    const [l, a, b] = [ls[k], ws[k], ws[k + 1]]
    const end = k === last - 1
    return (
      <g transform={k ? `translate(${num(ls[k - 1])} 0) rotate(${num(bends[k])})` : undefined}>
        <g className={STILL || calm ? undefined : 'cosmic-curl'} style={vars({ '--a': `${num(2 + k * 2.4)}deg`, '--t': `${num(2.4 + noise(f.seed + 30) * 1.4)}s`, '--d': `${num(-k * 0.32 - noise(f.seed + 31) * 2)}s` })}>
          <path d={segment(l, a, b)} fill={INK} opacity={0.5} transform="translate(0.6 0.8)" />
          <path d={segment(l, a, b)} fill={fill} stroke={INK} strokeWidth={0.5} />
          <path d={segment(l, a, b)} fill={def.url('cosmic-feeler')} />
          {/* As ventosas na face de baixo: o anel pálido e a boca escura. */}
          {[0.28, 0.68].map((u) => {
            const r = (a + (b - a) * u) * 0.36
            return (
              <g key={u}>
                <ellipse cx={num(l * u)} cy={num(side * (a + (b - a) * u) * 0.52)} rx={num(r * 1.2)} ry={num(r)} fill={under} stroke={INK} strokeWidth={0.25} />
                <ellipse cx={num(l * u)} cy={num(side * (a + (b - a) * u) * 0.52)} rx={num(r * 0.45)} ry={num(r * 0.38)} fill={INK} opacity={0.8} />
              </g>
            )
          })}
          <path d={`M0.4 ${num(-side * a * 0.55)}Q${num(l / 2)} ${num(-side * (a + b) * 0.32)} ${num(l)} ${num(-side * b * 0.55)}`} fill="none" stroke={SLIME_LIT} strokeWidth={0.35} opacity={0.35} />
          {k > 0 && <circle r={a * 0.96} fill={fill} />}
          {k > 0 && <circle r={a * 0.96} fill={def.url('cosmic-feeler')} />}
          {/* A ponta enrolada, ou o toco cortado: a carne aberta, o vazio no miolo e o icor pingando. */}
          {end && !cut && n >= VOID_FROM && n < STEPS && <circle className={STILL ? undefined : 'cosmic-twinkle'} cx={num(l + b * 1.2)} cy={num(side * b)} r={b * 0.9 + 0.3} fill={ichor(n).core} opacity={0.8} />}
          {end && !cut && <path d={`M${num(l)} ${num(-b * 0.4)}q${num(b * 3)} ${num(-side * b * 0.5)} ${num(b * 2)} ${num(side * b * 3)}q${num(-b)} ${num(side * b)} ${num(-b * 1.6)} ${num(-side * b * 0.4)}`} fill="none" stroke={fill} strokeWidth={b * 1.4} strokeLinecap="round" />}
          {end && cut && (
            <g className={chip(f.from ?? 0, n)}>
              <path d={blob([l, 0], b * 1.1 + 0.6, b * 1.5 + 0.8, f.seed + 40, 0.8)} fill={RIM} stroke={INK} strokeWidth={0.4} />
              <ellipse cx={num(l)} cy={0} rx={num(b * 0.5 + 0.3)} ry={num(b + 0.4)} fill={def.url('cosmic-void')} />
              <circle cx={num(l)} cy={0} r={0.5} fill={life} opacity={vigorOf(n)} />
              {n < STEPS && <Drip at={[l, b]} d={-noise(f.seed) * 2} r={Math.min(1.4, b * 0.5 + 0.4)} lit={k % 2 === 0} n={n} />}
              {/* A carne se refaz: quatro degraus depois do corte, um broto novo e enrolado nasce do toco e cresce. */}
              {n < STEPS && n - (f.from ?? 0) >= 4 && (
                <g transform={`translate(${num(l)} 0) scale(${num(Math.min(1, (n - (f.from ?? 0) - 3) * 0.25))})`}>
                  <path d={`M0 ${num(-b * 0.5)}q${num(b * 2.4)} ${num(-b * 0.6)} ${num(b * 2.8)} ${num(b * 0.8)}q${num(b * 0.2)} ${num(b * 1.4)} ${num(-b)} ${num(b * 0.9)}q${num(b * 0.4)} ${num(-b * 0.4)} 0 ${num(-b * 0.8)}q${num(-b * 1.2)} ${num(-b * 0.4)} ${num(-b * 1.8)} ${num(b * 0.6)}Z`} fill={SUCKER[s]} stroke={INK} strokeWidth={0.35} />
                  <path d={`M${num(b * 0.4)} ${num(-b * 0.2)}q${num(b)} ${num(-b * 0.3)} ${num(b * 1.6)} ${num(b * 0.4)}`} fill="none" stroke={SLIME_LIT} strokeWidth={0.3} opacity={0.5} />
                </g>
              )}
            </g>
          )}
          {k + 1 < last && piece(k + 1)}
        </g>
      </g>
    )
  }
  return <g transform={`translate(${pt(f.root)}) rotate(${f.deg})`}>{piece(0)}</g>
}

/*
 * O tentáculo cortado, caído no chão: o mesmo desenho, mas deitado e enrolado sobre si, com o corte para cima,
 * ainda se contorcendo devagar (cosmic-writhe) até a derrota.
 */
function Severed({ at: [x, y], len, w, turn, seed, n, s }: { at: Pt; len: number; w: number; turn: number; seed: number; n: number; s: number }) {
  const f: Feeler = { root: [0, 0], deg: 0, len, w, segs: 4, curl: 28, side: seed % 2 ? 1 : -1, seed }
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <g className={n < STEPS && !STILL ? 'cosmic-writhe' : undefined} style={vars({ '--d': `${num(-noise(seed) * 2)}s` })}>
        <FeelerArt f={f} n={n} s={s} />
        <ellipse cx={0} cy={0} rx={w * 0.5} ry={w} fill={RIM} stroke={INK} strokeWidth={0.4} />
        <ellipse cx={0} cy={0} rx={w * 0.25} ry={w * 0.6} fill={ichor(n).life} opacity={0.6 * vigorOf(n)} />
      </g>
    </g>
  )
}

// --- Olhos ---

/*
 * Olho de polvo: a dobra escura da órbita, o globo amarelado e molhado, a íris dourada com o anel do icor e a pupila em
 * barra, que olha em volta (cosmic-look); o olho inteiro pisca de vez em quando (cosmic-blink). Nasce aberto no degrau
 * from (cosmic-open); estourado (burst), fica fechado, inchado, chorando icor pelo canto.
 */
type Eye = { at: Pt; r: number; from: number; burst?: number; rot?: number }

function EyeArt({ e, n, s }: { e: Eye; n: number; s: number }) {
  const def = useDef()
  const { at: [x, y], r, from, burst = 0, rot = 0 } = e
  if (!gone(from, n) && from > 0) return null
  const shut = gone(burst, n) || n >= STEPS
  const { life } = ichor(n)
  const seed = Math.round(x * 3 + y)
  return (
    <g className={from === n ? 'cosmic-open' : undefined} transform={`rotate(${rot} ${x} ${y})`} style={vars({ transformOrigin: origin([x, y]) })}>
      <path d={blob([x, y], r * 1.7, r * 1.25, seed, 0.4)} fill={INK} opacity={0.55} />
      <path d={blob([x, y], r * 1.45, r * 1.05, seed + 1, 0.35)} fill={RIM} />
      {!shut ? (
        <g className={STILL ? undefined : 'cosmic-blink'} style={vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(seed) * 6)}s` })}>
          <ellipse cx={x} cy={y} rx={r * 1.15} ry={r * 0.82} fill={def.url('cosmic-sclera')} />
          {/* As veias do branco, mais vermelhas (do icor) quanto mais ferido. */}
          {r > 3 && <path d={[0.4, 2.6, 3.6].map((a) => crack([x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.78], [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.5], 2, r * 0.15, seed + a * 10)).join('')} fill="none" stroke={n >= STARS_FROM ? life : '#8A6A3A'} strokeWidth={0.25} opacity={0.4 + (1 - vigorOf(n)) * 0.4} />}
          <g className={STILL ? undefined : 'cosmic-look'} style={vars({ '--dx': `${num(r * 0.3)}px`, '--d': `${num(-noise(seed + 2) * 5)}s` })}>
            <circle cx={x} cy={y} r={r * 0.68} fill={def.url('cosmic-iris')} />
            <circle cx={x} cy={y} r={r * 0.68} fill="none" stroke={life} strokeWidth={0.4} opacity={0.6 * vigorOf(n)} />
            <rect x={x - r * 0.52} y={y - r * 0.15} width={r * 1.04} height={r * 0.3} rx={r * 0.12} fill={INK} />
          </g>
          <ellipse cx={x - r * 0.35} cy={y - r * 0.32} rx={r * 0.22} ry={r * 0.14} fill="#FFFFFF" opacity={0.75} />
        </g>
      ) : (
        <g className={chip(burst, n)}>
          <path d={`M${num(x - r * 1.2)} ${y}Q${x} ${num(y - r * 0.9)} ${num(x + r * 1.2)} ${y}Q${x} ${num(y + r * 0.5)} ${num(x - r * 1.2)} ${y}Z`} fill={SKIN[s]} stroke={INK} strokeWidth={0.5} />
          <path d={`M${num(x - r * 1.1)} ${num(y + 0.2)}Q${x} ${num(y + r * 0.35)} ${num(x + r * 1.1)} ${num(y + 0.2)}`} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d={streak([x + r * 0.6, y + r * 0.3], 4 + r + (n - burst) * 1.2, 0.6).body} fill={life} opacity={0.7} />
        </g>
      )}
    </g>
  )
}

function Eyes({ list, n, s }: { list: Eye[]; n: number; s: number }) {
  return (
    <g>
      {list.map((e, k) => <EyeArt key={k} e={e} n={n} s={s} />)}
    </g>
  )
}

// --- Feridas ---

/*
 * Rasgo até o vazio: a beira de pele arrancada, enrolada para fora em abas, o halo do icor aceso por dentro dela e, no
 * fundo, o escuro estrelado, com as estrelas piscando e a nebulosa girando devagar (cosmic-spin). O rasgo se alarga um
 * pouco a cada degrau depois de aberto; do degrau sprout em diante, tentáculos finos se contorcem saindo dele.
 */
type Rift = { c: Pt; rx: number; ry: number; rot: number; from: number; sprout?: number }

function RiftArt({ r, n, s }: { r: Rift; n: number; s: number }) {
  const def = useDef()
  const { c, rx, ry, rot, from, sprout = 0 } = r
  if (!gone(from, n)) return null
  const seed = Math.round(c[0] * 7 + c[1] * 3)
  const vigor = vigorOf(n)
  const { life, core } = ichor(n)
  const grow = Math.min(1.25, 0.85 + (n - from) * 0.04)
  const [w, h] = [rx * grow, ry * grow]
  const turn = (rot * Math.PI) / 180
  const local = ([x, y]: Pt): Pt => add(c, [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)])
  const low = local([0, h * 0.95])
  return (
    <g className={chip(from, n)}>
      <path d={blob(c, w * 1.42, h * 1.32, seed, 0.6, rot)} fill={INK} opacity={0.45} />
      {/* As veias que o vazio escurece em volta do rasgo, como uma infecção. */}
      <path d={[0.8, 2.2, 3.4, 4.6, 5.8].map((a, k) => crack(local([Math.cos(a) * w * 1.2, Math.sin(a) * h * 1.2]), local([Math.cos(a) * w * 2.2, Math.sin(a) * h * 2]), 3, 2, seed + k * 4)).join('')} fill="none" stroke="#0A0A1E" strokeWidth={0.7} opacity={0.5} />
      <path d={blob(c, w * 1.26, h * 1.2, seed + 1, 0.7, rot)} fill={RIM} stroke={INK} strokeWidth={0.6} />
      {/* As abas da pele rasgada, viradas para fora, com o avesso claro. */}
      {[0.3, 1.5, 2.6, 3.9, 5.1].map((a, k) => {
        const p = local([Math.cos(a) * w * 1.08, Math.sin(a) * h * 1.08])
        const q = local([Math.cos(a) * w * 1.5, Math.sin(a) * h * 1.45])
        const side = local([Math.cos(a + 0.35) * w * 1.1, Math.sin(a + 0.35) * h * 1.1])
        return <path key={k} d={`M${pt(p)}L${pt(q)}L${pt(side)}Z`} fill={k % 2 ? SKIN[s] : SUCKER[s]} stroke={INK} strokeWidth={0.4} opacity={0.9} />
      })}
      <path d={blob(c, w * 1.08, h * 1.04, seed + 2, 0.6, rot)} fill={life} opacity={0.55 * vigor} />
      <path d={blob(c, w, h, seed + 3, 0.55, rot)} fill={def.url('cosmic-void')} />
      <g>
        <g className={STILL ? undefined : 'cosmic-spin'} style={vars({ transformOrigin: origin(c), '--t': `${num(9 + noise(seed) * 6)}s` })}>
          <path d={`M${pt(c)}m${num(-w * 0.5)} 0a${num(w * 0.5)} ${num(h * 0.28)} ${rot} 1 1 ${num(w * 0.9)} ${num(h * 0.1)}`} fill="none" stroke={core} strokeWidth={0.5} opacity={0.35} />
          <path d={`M${pt(c)}m${num(w * 0.4)} ${num(h * 0.1)}a${num(w * 0.35)} ${num(h * 0.2)} ${rot} 1 1 ${num(-w * 0.7)} ${num(-h * 0.2)}`} fill="none" stroke={life} strokeWidth={0.4} opacity={0.3} />
        </g>
        {Array.from({ length: 3 + Math.round(w * h * 0.06) }, (_, k) => {
          const a = noise(seed + k * 3) * Math.PI * 2
          const d = Math.sqrt(noise(seed + k * 3 + 1)) * 0.72
          const [x, y] = local([Math.cos(a) * w * d, Math.sin(a) * h * d])
          return <circle key={k} className={STILL ? undefined : 'cosmic-twinkle'} cx={num(x)} cy={num(y)} r={num(0.3 + noise(seed + k * 3 + 2) * 0.5)} fill={k % 4 ? '#FFFFFF' : core} style={vars({ '--d': `${num(-noise(seed + k) * 3)}s` })} />
        })}
      </g>
      {n < STEPS && <Drip at={low} d={-noise(seed + 5) * 2} r={1.2} lit n={n} />}
      {n < STEPS && <Drip at={add(low, [w * 0.4, -1])} d={-noise(seed + 6) * 2 - 1} r={0.9} n={n} />}
      <Motes at={c} seed={seed + 9} count={2} n={n} />
      {gone(sprout, n) && (
        <g className={chip(sprout, n)}>
          <Feelers n={n} s={s} list={[0, 1, 2].map((k) => ({ root: local([(k - 1) * w * 0.4, h * 0.2]), deg: rot + 70 + k * 30 + noise(seed + k) * 20, len: 12 + w * 0.6 + k * 3, w: 1.6, segs: 4, curl: 26, side: k % 2 ? 1 : -1, seed: seed + 20 + k }))} />
        </g>
      )}
    </g>
  )
}

function Rifts({ list, n, s }: { list: Rift[]; n: number; s: number }) {
  return (
    <g>
      {list.map((r, k) => <RiftArt key={k} r={r} n={n} s={s} />)}
    </g>
  )
}

/*
 * Talho: a fenda em lente de a até b, escura, com o fio do icor aceso no fundo, a beira de baixo inchada e clara e a
 * gota pingando da ponta de baixo.
 */
type Gash = { a: Pt; b: Pt; from: number; w?: number }

function Gashes({ list, n }: { list: Gash[]; n: number }) {
  const { life } = ichor(n)
  return (
    <g>
      {list.filter(({ from }) => gone(from, n)).map(({ a, b, from, w = 2.2 }, k) => {
        const len = dist(a, b)
        const v: Pt = [(a[1] - b[1]) / len, (b[0] - a[0]) / len]
        const lowEnd = a[1] > b[1] ? a : b
        return (
          <g key={k} className={chip(from, n)}>
            <path d={lens(a, b, v, w + 1.4)} fill={RIM} opacity={0.85} />
            <path d={lens(a, b, v, w)} fill={INK} />
            <path d={`M${pt(mid(a, b, 0.12))}L${pt(mid(a, b, 0.88))}`} stroke={life} strokeWidth={0.6} opacity={0.85 * vigorOf(n)} />
            <path d={`M${pt(a)}Q${pt(add(mid(a, b), [-v[0] * (w + 1), -v[1] * (w + 1)]))} ${pt(b)}`} fill="none" stroke={SLIME_LIT} strokeWidth={0.4} opacity={0.4} />
            {n < STEPS && <Drip at={lowEnd} d={-noise(k + from * 7) * 2} r={1} lit={k % 2 === 0} n={n} />}
          </g>
        )
      })}
    </g>
  )
}

/*
 * Fios de baba (do degrau 10 em diante): a carne tentando se refazer, estendendo pontes de muco entre as beiras das
 * feridas, que cedem no meio e balançam; o fio aceso por dentro.
 */
type Strand = [Pt, Pt, number, number]
function Strands({ list, n }: { list: Strand[]; n: number }) {
  const { life } = ichor(n)
  return (
    <g>
      {list.filter(([, , , from]) => gone(from, n)).map(([a, b, sag, from], k) => {
        const m = add(mid(a, b), [0, sag])
        return (
          <g key={k} className={STILL ? chip(from, n) : 'cosmic-sway'} style={vars({ transformOrigin: origin(a), '--a': '4deg', '--d': `${num(-k * 0.7)}s` })}>
            <path d={`M${pt(a)}Q${pt(m)} ${pt(b)}`} fill="none" stroke={SLIME} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
            <path d={`M${pt(a)}Q${pt(m)} ${pt(b)}`} fill="none" stroke={life} strokeWidth={0.35} opacity={0.6 * vigorOf(n)} />
            <circle cx={m[0]} cy={m[1] - sag * 0.5 + 1} r={1.1} fill={SLIME} />
          </g>
        )
      })}
    </g>
  )
}

// Letras do culto, entalhadas: riscos curtos em fileira, de x0 a x1 na altura y, cada um de um feitio.
const glyphs = (x0: number, x1: number, y: number, size: number, seed: number) =>
  Array.from({ length: Math.floor((x1 - x0) / (size * 1.5)) }, (_, k) => {
    const [x, kind] = [x0 + k * size * 1.5, Math.floor(noise(seed + k) * 5)]
    const h = size
    if (kind === 0) return `M${num(x)} ${num(y)}v${num(-h)}l${num(h * 0.6)} ${num(h * 0.4)}`
    if (kind === 1) return `M${num(x)} ${num(y - h)}q${num(h * 0.8)} ${num(h * 0.5)} 0 ${num(h)}`
    if (kind === 2) return `M${num(x)} ${num(y)}l${num(h * 0.4)} ${num(-h)}l${num(h * 0.4)} ${num(h)}M${num(x + h * 0.15)} ${num(y - h * 0.4)}h${num(h * 0.5)}`
    if (kind === 3) return `M${num(x + h * 0.4)} ${num(y)}v${num(-h)}M${num(x)} ${num(y - h * 0.7)}q${num(h * 0.4)} ${num(-h * 0.5)} ${num(h * 0.8)} 0`
    return `M${num(x)} ${num(y - h * 0.5)}a${num(h * 0.35)} ${num(h * 0.35)} 0 1 0 ${num(h * 0.7)} 0a${num(h * 0.35)} ${num(h * 0.35)} 0 1 0 ${num(-h * 0.7)} 0`
  }).join('')
// Pintas douradas, como as da pedra do ídolo: losangos miúdos espalhados na caixa (x0, y0, x1, y1).
const flecks = (x0: number, y0: number, x1: number, y1: number, count: number, seed: number) =>
  Array.from({ length: count }, (_, k) => {
    const [x, y] = [x0 + noise(seed + k * 2) * (x1 - x0), y0 + noise(seed + k * 2 + 1) * (y1 - y0)]
    const r = 0.4 + noise(seed + k + 300) * 0.7
    return `M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r * 0.6)}L${num(x + r)} ${num(y)}L${num(x)} ${num(y + r * 0.6)}Z`
  }).join('')
// Cromatóforos: as manchas que escurecem e clareiam na pele, como num polvo (cosmic-chroma, só a opacidade).
type Spot = [Pt, number]
const spots = (x0: number, y0: number, x1: number, y1: number, count: number, seed: number): Spot[] =>
  Array.from({ length: count }, (_, k) => [[x0 + noise(seed + k * 2) * (x1 - x0), y0 + noise(seed + k * 2 + 1) * (y1 - y0)], 1.2 + noise(seed + k + 500) * 2.4])
function Chroma({ list, s, seed }: { list: Spot[]; s: number; seed: number }) {
  return (
    <g>
      {list.map(([[x, y], r], k) => (
        <g key={k}>
          <ellipse cx={num(x)} cy={num(y)} rx={num(r * 1.2)} ry={num(r)} fill={k % 3 ? '#151C12' : '#4A3A1C'} opacity={0.55} />
          <ellipse className={STILL ? undefined : 'cosmic-chroma'} cx={num(x)} cy={num(y)} rx={num(r * 0.8)} ry={num(r * 0.65)} fill={k % 3 ? MANTLE[s] : GOLD} opacity={0.5}
            style={vars({ '--d': `${num(-noise(seed + k) * 4)}s`, '--t': `${num(2.6 + noise(seed + k + 1) * 2)}s` })} />
        </g>
      ))}
    </g>
  )
}
// Tubérculos: as verrugas borrachudas da pele, com a sombra embaixo e o brilho molhado em cima.
const Tubercles = ({ list, s }: { list: Spot[]; s: number }) => (
  <g>
    <path d={list.map(([[x, y], r]) => `M${num(x - r)} ${num(y + r * 0.4)}a${num(r)} ${num(r * 0.7)} 0 1 0 ${num(r * 2)} 0Z`).join('')} fill={INK} opacity={0.4} />
    <path d={list.map(([[x, y], r]) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.75)} 0 1 1 ${num(r * 2)} 0a${num(r)} ${num(r * 0.75)} 0 1 1 ${num(-r * 2)} 0Z`).join('')} fill={SKIN[s]} />
    <path d={list.map(([[x, y], r]) => `M${num(x - r * 0.5)} ${num(y - r * 0.25)}q${num(r * 0.5)} ${num(-r * 0.5)} ${num(r)} 0`).join('')} fill="none" stroke={SLIME_LIT} strokeWidth={0.35} opacity={0.5} />
  </g>
)
// Fileira de ventosas ao longo do segmento de a até b: o anel pálido, a boca escura e o brilho.
const suckerRow = (a: Pt, b: Pt, count: number, r0: number, r1: number) =>
  samples(count - 1).map((u) => [mid(a, b, u), r0 + (r1 - r0) * u] as Spot)
const Suckers = ({ list, s }: { list: Spot[]; s: number }) => (
  <g>
    <path d={list.map(([[x, y], r]) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r * 0.8)} 0 1 1 ${num(r * 2)} 0a${num(r)} ${num(r * 0.8)} 0 1 1 ${num(-r * 2)} 0Z`).join('')} fill={SUCKER[s]} stroke={INK} strokeWidth={0.35} />
    <path d={list.map(([[x, y], r]) => `M${num(x - r * 0.45)} ${num(y + 0.2)}a${num(r * 0.45)} ${num(r * 0.35)} 0 1 1 ${num(r * 0.9)} 0a${num(r * 0.45)} ${num(r * 0.35)} 0 1 1 ${num(-r * 0.9)} 0Z`).join('')} fill={INK} opacity={0.75} />
    <path d={list.map(([[x, y], r]) => `M${num(x - r * 0.7)} ${num(y - r * 0.35)}q${num(r * 0.7)} ${num(-r * 0.45)} ${num(r * 1.4)} 0`).join('')} fill="none" stroke="#E8F0C8" strokeWidth={0.3} opacity={0.55} />
  </g>
)

/*
 * O desfazer (do degrau 19 em diante, uma mancha por degrau): a pele vira céu. A mancha é o vazio estrelado com a beira
 * esfarelando, e os farelos de pele sobem girando e somem (cosmic-flake), como cinza; cada mancha cresce um pouco a
 * cada degrau depois de aberta.
 */
type Patch = [Pt, number, number]
function Unmaking({ list, n }: { list: Patch[]; n: number }) {
  const def = useDef()
  const { core } = ichor(n)
  return (
    <g>
      {list.filter(([, , from]) => gone(from, n)).map(([c, r0, from], k) => {
        const r = r0 * (1 + (n - from) * 0.12)
        const seed = 12000 + k * 37
        return (
          <g key={k} className={chip(from, n)}>
            <path d={blob(c, r * 1.15, r, seed, 0.9)} fill={core} opacity={0.18} />
            <path d={blob(c, r, r * 0.85, seed + 1, 0.9)} fill={def.url('cosmic-void')} />
            {[0, 1, 2, 3, 4].map((j) => {
              const a = noise(seed + j) * Math.PI * 2
              return <circle key={j} className={STILL ? undefined : 'cosmic-twinkle'} cx={num(c[0] + Math.cos(a) * r * 0.5 * noise(seed + j + 7))} cy={num(c[1] + Math.sin(a) * r * 0.4 * noise(seed + j + 8))} r={0.45} fill="#FFFFFF" style={vars({ '--d': `${num(-j * 0.6)}s` })} />
            })}
            {!STILL && n < STEPS && [0, 1, 2, 3].map((j) => {
              const a = noise(seed + j + 20) * Math.PI * 2
              return (
                <path key={j} className="cosmic-flake" d={`M${num(c[0] + Math.cos(a) * r)} ${num(c[1] + Math.sin(a) * r * 0.85)}l1.4 -0.8l0.6 1.4l-1.6 0.4Z`} fill={SKIN[3]}
                  style={vars({ '--d': `${num(-noise(seed + j + 30) * 3)}s`, '--dx': `${num(Math.cos(a) * 8)}px`, '--turn': `${num((noise(seed + j + 40) - 0.5) * 360)}deg` })} />
              )
            })}
          </g>
        )
      })}
    </g>
  )
}

// Defs das peças, no começo das do Dragon (DragonLook.defs) e da isca.
function Defs({ n = 0 }: { n?: number }) {
  const def = useDef()
  const { life, core, deep } = ichor(n)
  return (
    <defs>
      <linearGradient id={def.id('cosmic-feeler')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C8E0A0" stopOpacity={0.3} />
        <stop offset=".35" stopColor="#C8E0A0" stopOpacity={0} />
        <stop offset=".7" stopColor={INK} stopOpacity={0.1} />
        <stop offset="1" stopColor={INK} stopOpacity={0.55} />
      </linearGradient>
      <radialGradient id={def.id('cosmic-void')} cx=".45" cy=".4" r=".65">
        <stop offset="0" stopColor="#2A1E52" />
        <stop offset=".35" stopColor="#120E2C" />
        <stop offset=".75" stopColor="#06061A" />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
      <radialGradient id={def.id('cosmic-sclera')} cx=".4" cy=".35" r=".7">
        <stop offset="0" stopColor="#FAF4D2" />
        <stop offset=".55" stopColor={SCLERA} />
        <stop offset="1" stopColor="#6E6A40" />
      </radialGradient>
      <radialGradient id={def.id('cosmic-iris')}>
        <stop offset="0" stopColor="#FFF4B0" />
        <stop offset=".35" stopColor={GOLD} />
        <stop offset=".75" stopColor="#7A5A18" />
        <stop offset="1" stopColor="#2A1E06" />
      </radialGradient>
      <radialGradient id={def.id('cosmic-mantle')} cx=".35" cy=".25" r=".8">
        <stop offset="0" stopColor="#B8D898" stopOpacity={0.4} />
        <stop offset=".35" stopColor="#B8D898" stopOpacity={0.08} />
        <stop offset=".8" stopColor={INK} stopOpacity={0.15} />
        <stop offset="1" stopColor={INK} stopOpacity={0.6} />
      </radialGradient>
      <linearGradient id={def.id('cosmic-form')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#B8D898" stopOpacity={0.22} />
        <stop offset=".4" stopColor="#B8D898" stopOpacity={0} />
        <stop offset=".75" stopColor={INK} stopOpacity={0.12} />
        <stop offset="1" stopColor={INK} stopOpacity={0.45} />
      </linearGradient>
      <linearGradient id={def.id('cosmic-membrane')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#1E2440" />
        <stop offset=".45" stopColor="#0E1024" />
        <stop offset="1" stopColor="#04050C" />
      </linearGradient>
      <linearGradient id={def.id('cosmic-membrane-far')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#12162A" />
        <stop offset="1" stopColor="#020308" />
      </linearGradient>
      <pattern id={def.id('cosmic-stars')} patternUnits="userSpaceOnUse" width={46} height={38}>
        {Array.from({ length: 9 }, (_, k) => <circle key={k} cx={num(noise(13000 + k) * 46)} cy={num(noise(13010 + k) * 38)} r={num(0.25 + noise(13020 + k) * 0.5)} fill={k % 4 ? '#E8ECFF' : core} />)}
      </pattern>
      <pattern id={def.id('cosmic-dust')} patternUnits="userSpaceOnUse" width={60} height={50}>
        {Array.from({ length: 5 }, (_, k) => <ellipse key={k} cx={num(noise(13100 + k) * 60)} cy={num(noise(13110 + k) * 50)} rx={num(5 + noise(13120 + k) * 8)} ry={num(2 + noise(13130 + k) * 3)} fill={k % 2 ? '#5A3A8A' : '#2A4A6A'} opacity={0.18} />)}
      </pattern>
      <radialGradient id={def.id('cosmic-glow')}>
        <stop offset="0" stopColor={core} stopOpacity={0.9} />
        <stop offset=".35" stopColor={life} stopOpacity={0.45} />
        <stop offset="1" stopColor={life} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('cosmic-galaxy')}>
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".12" stopColor={core} />
        <stop offset=".4" stopColor="#6A48B8" stopOpacity={0.7} />
        <stop offset=".75" stopColor="#1A1440" stopOpacity={0.5} />
        <stop offset="1" stopColor="#06061A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('cosmic-miasma')}>
        <stop offset="0" stopColor={life} stopOpacity={0.55} />
        <stop offset=".5" stopColor="#3A5A22" stopOpacity={0.3} />
        <stop offset="1" stopColor="#1A2A10" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('cosmic-pool')} cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#0A0A1E" />
        <stop offset=".7" stopColor="#0A1408" />
        <stop offset="1" stopColor="#0A1408" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

// --- Cabeça (nas coordenadas da cabeça do Dragon, antes de HEAD_FIT) ---

// Pele lisa e borrachuda por cima das escamas da parte (recortada pelo clip dela): o tom e o volume.
function Sheath({ clip, s, box: [x, y, w, h] }: { clip: string; s: number; box: [number, number, number, number] }) {
  const def = useDef()
  return (
    <g clipPath={`url(#${clip})`}>
      <rect x={x} y={y} width={w} height={h} fill={SKIN[s]} opacity={0.86} />
      <rect x={x} y={y} width={w} height={h} fill={def.url('cosmic-form')} />
    </g>
  )
}

/*
 * Os tentáculos do rosto, pendendo do lábio de cima por cima da mandíbula como uma barba, os da frente inclinados para
 * a frente e os da bochecha para trás; o do meio, o mais comprido, nunca é cortado. Cada um com o degrau em que cai e
 * quantos segmentos ficam no toco.
 */
const FACE: Feeler[] = [
  { root: [146, 106], deg: 106, len: 34, w: 3.6, from: 3, keep: 2, seed: 11 },
  { root: [156, 111], deg: 100, len: 44, w: 4.4, from: 20, keep: 2, seed: 12, side: -1 },
  { root: [168, 113], deg: 95, len: 50, w: 4.8, from: 13, keep: 1, seed: 13 },
  { root: [182, 114.5], deg: 91, len: 58, w: 5.4, seed: 14, side: -1 },
  { root: [196, 115.5], deg: 87, len: 52, w: 5, from: 6, keep: 2, seed: 15 },
  { root: [210, 116], deg: 85, len: 48, w: 4.8, from: 3, keep: 1, seed: 16, side: -1 },
  { root: [224, 116], deg: 82, len: 46, w: 4.6, from: 20, keep: 2, seed: 17 },
  { root: [238, 116], deg: 79, len: 40, w: 4.2, from: 13, keep: 2, seed: 18, side: -1 },
  { root: [252, 116], deg: 76, len: 34, w: 3.8, from: 11, keep: 1, seed: 19 },
  { root: [266, 115.5], deg: 72, len: 28, w: 3.4, from: 11, keep: 2, seed: 20, side: -1 },
]
// Os do queixo, mais curtos, pendendo da borda de baixo da mandíbula; vão com ela quando a boca abre.
const JAW_FEELERS: Feeler[] = [
  { root: [172, 129], deg: 97, len: 30, w: 3.2, from: 17, keep: 1, seed: 31 },
  { root: [192, 134], deg: 93, len: 36, w: 3.6, from: 17, keep: 2, seed: 32, side: -1 },
  { root: [214, 138], deg: 89, len: 34, w: 3.6, seed: 33 },
  { root: [236, 139], deg: 85, len: 30, w: 3.2, from: 6, keep: 1, seed: 34, side: -1 },
  { root: [254, 137], deg: 80, len: 24, w: 2.8, from: 17, keep: 1, seed: 35 },
]

/*
 * O manto: o saco bulboso de polvo que sobe da testa, por cima dos olhos, e cai para trás por cima da nuca, enrugado e
 * pintado, respirando devagar (cosmic-breathe, mais lento com o dano), com o sifão atrás soltando o bafo verde. Rasga no
 * MANTLE_RIP; no MANTLE_BURST estoura no alto, com as abas viradas para fora e, dentro, uma galáxia girando; no
 * MANTLE_SAG murcha.
 */
const MANTLE_SHAPE = 'M198 82C194 52 226 20 270 16C316 12 348 42 342 76C338 98 320 110 298 108C292 100 284 92 272 86C256 78 228 74 198 82Z'
const MANTLE_BASE: Pt = [270, 92]
const MANTLE_WRINKLES = [
  'M208 72Q236 56 270 60', 'M214 62Q246 44 286 48', 'M226 46Q258 32 300 38', 'M248 30Q282 22 316 32',
  'M296 100Q322 92 334 70', 'M288 92Q312 86 326 60', 'M282 84Q302 76 312 48', 'M206 80Q224 70 246 72',
].join('')
const MANTLE_LIGHT = 'M204 66Q216 34 256 22Q232 34 218 56Z'
const MANTLE_VEINS = [crack([230, 70], [262, 34], 6, 3, 13300), crack([300, 96], [330, 54], 5, 3, 13310), crack([262, 70], [300, 50], 4, 2, 13320)].join('')
const MANTLE_SPOTS = spots(206, 24, 336, 100, 30, 13200).filter(([[x, y]]) => ((x - 270) / 66) ** 2 + ((y - 60) / 40) ** 2 < 0.85)
const MANTLE_FLECKS = flecks(210, 28, 334, 100, 40, 13240)
const MANTLE_RIP = 8
const MANTLE_BURST = 15
const MANTLE_SAG = 22
const RIP: [Pt, Pt] = [[234, 56], [262, 74]]
const BURST_AT: Pt = [282, 38]
// As abas do manto estourado: o ângulo em que saem da beira do furo e o comprimento.
const PETALS: [number, number][] = [[-2.9, 14], [-2.2, 18], [-1.5, 16], [-0.8, 19], [-0.1, 15], [0.6, 12], [2.6, 10]]
const SIPHON: Pt = [334, 100]
const EYE: Eye = { at: [233, 86], r: 5.8, from: 0 }
const MANTLE_EYES: Eye[] = [{ at: [226, 62], r: 3, from: 9, burst: 21 }, { at: [328, 62], r: 3.4, from: 9, burst: 21, rot: 20 }, { at: [306, 92], r: 2.6, from: 9, burst: 21, rot: -10 }]
const HEAD_PATCHES: Patch[] = [[[176, 98], 5, 22], [[258, 104], 4, 23]]
const SNOUT_SPOTS = spots(150, 88, 270, 112, 12, 13260)
const SNOUT_FOLDS = samples(8).map((u) => 156 + u * 96).map((x) => `M${num(x)} ${num(96 + (x - 156) * -0.06)}q-2 7 1 13`).join('')
// Do degrau 19 em diante o olho sangra a luz do vazio pela face.
const EYE_BLEED = 19

function Mantle({ n, s }: { n: number; s: number }) {
  const def = useDef()
  const { life, core } = ichor(n)
  const vigor = vigorOf(n)
  const burst = gone(MANTLE_BURST, n)
  const [bx, by] = BURST_AT
  const v: Pt = [0.6, -0.8]
  return (
    <g transform={gone(MANTLE_SAG, n) ? `translate(${pt(MANTLE_BASE)}) scale(.96 .84) translate(${-MANTLE_BASE[0]} ${-MANTLE_BASE[1]})` : undefined}>
      <g className={STILL || n >= STEPS ? undefined : 'cosmic-breathe'} style={vars({ transformOrigin: origin(MANTLE_BASE), '--t': `${num(3.2 + (1 - vigor) * 3)}s` })}>
        <path d={MANTLE_SHAPE} fill={INK} opacity={0.5} transform="translate(1.5 3)" />
        <path d={MANTLE_SHAPE} fill={MANTLE[s]} stroke={INK} strokeWidth={0.8} />
        <Chroma list={MANTLE_SPOTS} s={s} seed={13280} />
        <path d={MANTLE_FLECKS} fill={GOLD} opacity={0.55} />
        <path d={MANTLE_WRINKLES} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.4} />
        <path d={MANTLE_WRINKLES} fill="none" stroke={SLIME_LIT} strokeWidth={0.45} opacity={0.25} transform="translate(-0.8 -1)" />
        <path d={MANTLE_VEINS} fill="none" stroke="#141A10" strokeWidth={0.5} opacity={0.6} />
        <path d={MANTLE_SHAPE} fill={def.url('cosmic-mantle')} />
        <path d={MANTLE_LIGHT} fill="#E8F4D0" opacity={0.16} />
        <path d="M206 70Q222 30 268 20" fill="none" stroke="#E8F4D0" strokeWidth={0.8} opacity={0.3} strokeLinecap="round" />
        {/* A sombra da beira do manto sobre a testa. */}
        <path d="M200 82C228 74 256 78 272 86C258 84 230 82 204 88Z" fill={INK} opacity={0.45} />
        {/* O sifão, o tubo atrás do manto por onde ele solta o bafo. */}
        <path d={`M${pt(add(SIPHON, [-8, -6]))}q10 2 15 12l-4.4 3q-5 -7 -12 -9Z`} fill={MANTLE[s]} stroke={INK} strokeWidth={0.6} />
        <ellipse cx={SIPHON[0] + 5} cy={SIPHON[1] + 7.6} rx={2.4} ry={1.2} transform={`rotate(-34 ${SIPHON[0] + 5} ${SIPHON[1] + 7.6})`} fill={INK} />
        <Eyes list={MANTLE_EYES} n={n} s={s} />
        {gone(MANTLE_RIP, n) && (
          <g className={chip(MANTLE_RIP, n)}>
            <path d={lens(RIP[0], RIP[1], [0.55, -0.83], 5.4)} fill={RIM} stroke={INK} strokeWidth={0.5} />
            <path d={lens(RIP[0], RIP[1], [0.55, -0.83], 3.6)} fill={def.url('cosmic-void')} />
            <path d={lens(RIP[0], RIP[1], [0.55, -0.83], 3.6)} fill="none" stroke={life} strokeWidth={0.6} opacity={0.7 * vigor} />
            <Runs list={[[mid(RIP[0], RIP[1], 0.8), 6, -1.2, MANTLE_RIP], [mid(RIP[0], RIP[1], 0.35), 4, 0.8, MANTLE_RIP + 2]]} n={n} />
          </g>
        )}
        {burst && (
          <g className={chip(MANTLE_BURST, n)}>
            {PETALS.map(([a, len], k) => {
              const root = add(BURST_AT, [Math.cos(a) * 24, Math.sin(a) * 15])
              const tip = add(root, [Math.cos(a) * len, Math.sin(a) * len * 0.8 + (a > 0 ? 6 : 0)])
              const side = add(root, [Math.cos(a + 0.5) * 8, Math.sin(a + 0.5) * 6])
              return (
                <g key={k}>
                  <path d={`M${pt(root)}Q${pt(add(mid(root, tip), [v[0] * 3, v[1] * 3]))} ${pt(tip)}L${pt(side)}Z`} fill={k % 2 ? MANTLE[s] : RIM} stroke={INK} strokeWidth={0.5} />
                  <path d={`M${pt(root)}L${pt(mid(root, tip, 0.8))}`} stroke={life} strokeWidth={0.4} opacity={0.5 * vigor} />
                </g>
              )
            })}
            <path d={blob(BURST_AT, 27, 17, 13350, 0.7)} fill={RIM} stroke={INK} strokeWidth={0.6} />
            <path d={blob(BURST_AT, 24, 15, 13351, 0.6)} fill={life} opacity={0.45 * vigor} />
            <path d={blob(BURST_AT, 22, 13.5, 13352, 0.5)} fill={def.url('cosmic-void')} />
            <g clipPath={`url(#${def.id('cosmic-burst-clip')})`}>
              <clipPath id={def.id('cosmic-burst-clip')}>
                <path d={blob(BURST_AT, 22, 13.5, 13352, 0.5)} />
              </clipPath>
              <g className={STILL ? undefined : 'cosmic-spin'} style={vars({ transformOrigin: origin(BURST_AT), '--t': '14s' })}>
                <ellipse cx={bx} cy={by} rx={20} ry={11} fill={def.url('cosmic-galaxy')} />
                <path d={`M${bx} ${by}q8 -6 16 -2q4 4 -2 8M${bx} ${by}q-8 6 -16 2q-4 -4 2 -8`} fill="none" stroke={core} strokeWidth={1.2} opacity={0.6} strokeLinecap="round" />
                <path d={`M${bx} ${by}q6 -8 13 -7M${bx} ${by}q-6 8 -13 7`} fill="none" stroke="#B8A0FF" strokeWidth={0.6} opacity={0.6} />
                {Array.from({ length: 16 }, (_, k) => {
                  const [a, d] = [noise(13360 + k) * Math.PI * 2, 3 + noise(13380 + k) * 16]
                  return <circle key={k} cx={num(bx + Math.cos(a) * d)} cy={num(by + Math.sin(a) * d * 0.55)} r={num(0.3 + noise(13400 + k) * 0.5)} fill="#FFFFFF" opacity={0.85} />
                })}
              </g>
            </g>
            <circle cx={bx} cy={by} r={2.2} fill="#FFFFFF" opacity={0.9 * vigor} />
            <Motes at={[bx, by - 6]} seed={13420} count={5} n={n} />
            <Runs list={[[[bx - 18, by + 10], 10, -1.5, MANTLE_BURST], [[bx + 14, by + 12], 12, 1, MANTLE_BURST], [[bx - 2, by + 14], 8, 0, MANTLE_BURST + 3]]} n={n} />
          </g>
        )}
        {gone(MANTLE_SAG, n) && <path d="M214 70Q244 64 270 70M226 52Q258 46 296 56M300 88Q318 80 326 66" fill="none" stroke={INK} strokeWidth={1.2} opacity={0.5} />}
      </g>
      {n >= LURE_STEPS && n < STEPS && <Reek at={add(SIPHON, [7, 10])} seed={13430} thick={0.4 + (1 - vigor) * 0.4} n={n} />}
    </g>
  )
}

function Head({ n, s, jaw }: { n: number; s: number; jaw: JawMotion }) {
  const def = useDef()
  const { life } = ichor(n)
  const vigor = vigorOf(n)
  return (
    <g>
      <Sheath clip="dragon-head-clip" s={s} box={[130, 60, 170, 60]} />
      <g clipPath="url(#dragon-head-clip)">
        <Chroma list={SNOUT_SPOTS} s={s} seed={13440} />
        <path d={flecks(146, 86, 290, 114, 26, 13450)} fill={GOLD} opacity={0.5} />
        <path d={SNOUT_FOLDS} fill="none" stroke={INK} strokeWidth={1} opacity={0.35} />
        <path d={SNOUT_FOLDS} fill="none" stroke={SLIME_LIT} strokeWidth={0.35} opacity={0.25} transform="translate(-0.8 0)" />
        <ellipse cx={190} cy={90} rx={34} ry={3} fill="#E8F4D0" opacity={0.12} />
        <ellipse cx={262} cy={104} rx={22} ry={9} fill={INK} opacity={0.25} />
        <Unmaking list={HEAD_PATCHES} n={n} />
      </g>
      {/* A narina: uma fenda funda, molhada. */}
      <path d="M144 96.5Q150 93.5 156 96.5Q150 99.5 144 96.5Z" fill={INK} />
      <path d="M144.6 95.4Q150 92.6 155.4 95.4" fill="none" stroke={SLIME_LIT} strokeWidth={0.4} opacity={0.4} />
      {/* O chamado: anéis saindo do manto o tempo todo, devagar, mais fracos com o dano. */}
      {!STILL && n >= LURE_STEPS && n < STEPS && (
        <g opacity={0.2 + vigor * 0.3}>
          {[0, 1, 2].map((k) => <ellipse key={k} className="cosmic-aura" cx={272} cy={58} rx={46} ry={34} fill="none" stroke={life} strokeWidth={0.9} style={vars({ '--d': `${-k * 1.6}s`, transformOrigin: '272px 58px' })} />)}
        </g>
      )}
      <Mantle n={n} s={s} />
      {/* O olho de polvo, no lugar do do dragão, numa bolsa de pele saltada. */}
      <path d={blob(EYE.at, 10, 8, 13460, 0.25)} fill={SKIN[s]} stroke={INK} strokeWidth={0.5} />
      <path d="M223 79.5Q233 75 244 79.5" fill="none" stroke="#E8F4D0" strokeWidth={0.5} opacity={0.3} />
      <EyeArt e={EYE} n={n} s={s} />
      {gone(EYE_BLEED, n) && <Runs list={[[[236, 91], 5, -0.8, EYE_BLEED], [[230, 91.5], 3, 0.5, EYE_BLEED + 2]]} n={n} />}
      {/* No sopro, o fundo da boca acende com o icor por trás dos tentáculos. */}
      {vigor > 0 && (
        <g opacity={0}>
          {jaw.sync('opacity', '0', num(0.4 + vigor * 0.5))}
          <ellipse cx={220} cy={120} rx={40} ry={10} fill={def.url('cosmic-glow')} />
          <ellipse cx={220} cy={120} rx={14} ry={3} fill={life} opacity={0.6} />
        </g>
      )}
      {/* O bico de polvo no meio da boca, que só aparece quando ela abre no sopro. */}
      <g opacity={0}>
        {jaw.sync('opacity', '0', '1')}
        <path d="M204 114Q212 112 220 116Q214 124 206 126Q208 120 204 114Z" fill="#14100A" stroke={INK} strokeWidth={0.5} />
        <path d="M206 116Q212 115 217 117" fill="none" stroke="#8A7A5A" strokeWidth={0.4} opacity={0.6} />
      </g>
      {/* A dobra carnuda do lábio, de onde saem os tentáculos. */}
      <path d="M144 106Q150 112 184 114.6Q222 116.6 268 115.4" fill="none" stroke={RIM} strokeWidth={3} strokeLinecap="round" />
      <path d="M146 105Q152 110.6 184 113.2Q222 115.2 268 114" fill="none" stroke={SLIME_LIT} strokeWidth={0.5} opacity={0.3} />
      <Feelers list={FACE} n={n} s={s} />
    </g>
  )
}

/*
 * A mandíbula: a pele lisa com as pintas, as dobras de pele atravessadas, a rachadura do JAW_CRACK, o rasgo do queixo
 * do degrau 20 e os tentáculos do queixo. Do degrau 8 em diante, a baba de muco pende do lábio de baixo, balançando.
 */
const JAW_CRACK = 6
const JAW_CRACK_PATH = crack([196, 123], [230, 139], 6, 3, 13470)
const JAW_FOLDS = samples(12).map((u) => 164 + u * 110).map((x) => `M${num(x)} ${num(122 + (x - 164) * 0.02)}q2 6 -0.5 12`).join('')
const JAW_SPOTS = spots(156, 120, 284, 138, 9, 13480)
const CHIN_RIFT: Rift[] = [{ c: [180, 128], rx: 6, ry: 3.6, rot: -8, from: 20 }]
const DROOL_FROM = 8
const DROOL: Pt[] = [[204, 135], [244, 138], [186, 132]]

function Jaw({ n, s }: { n: number; s: number }) {
  const { life } = ichor(n)
  return (
    <g>
      <Sheath clip="dragon-jaw-clip" s={s} box={[140, 110, 160, 34]} />
      <g clipPath="url(#dragon-jaw-clip)">
        <path d={JAW_FOLDS} fill="none" stroke={INK} strokeWidth={1} opacity={0.4} />
        <Chroma list={JAW_SPOTS} s={s} seed={13490} />
        <path d={flecks(156, 120, 286, 138, 14, 13500)} fill={GOLD} opacity={0.45} />
        <path d="M160 123Q220 128 284 122" fill="none" stroke="#E8F4D0" strokeWidth={0.6} opacity={0.18} />
        {gone(JAW_CRACK, n) && (
          <g className={chip(JAW_CRACK, n)}>
            <path d={JAW_CRACK_PATH} fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
            <path d={JAW_CRACK_PATH} fill="none" stroke={life} strokeWidth={0.55} opacity={vigorOf(n)} />
          </g>
        )}
      </g>
      <Rifts list={CHIN_RIFT} n={n} s={s} />
      <Feelers list={JAW_FEELERS} n={n} s={s} />
      {n >= DROOL_FROM && n < STEPS && DROOL.slice(0, 1 + Math.floor((n - DROOL_FROM) / 5)).map((p, k) => {
        const len = 8 + (n - DROOL_FROM) * 1.3 - k * 2
        return (
          <g key={k} className={STILL ? undefined : 'cosmic-sway'} style={vars({ '--d': `${-k * 0.9}s`, '--a': '7deg', transformOrigin: origin(p) })}>
            <path d={`M${num(p[0] - 1)} ${p[1]}Q${num(p[0] - 0.4)} ${num(p[1] + len * 0.6)} ${num(p[0] - 0.2)} ${num(p[1] + len)}L${num(p[0] + 0.2)} ${num(p[1] + len)}Q${num(p[0] + 0.5)} ${num(p[1] + len * 0.6)} ${num(p[0] + 1)} ${p[1]}Z`} fill={SLIME} opacity={0.8} />
            <circle cx={p[0]} cy={p[1] + len + 0.8} r={1.4} fill={SLIME} />
            <circle cx={p[0] - 0.3} cy={p[1] + len + 0.5} r={0.6} fill={life} opacity={0.7 * vigorOf(n)} />
          </g>
        )
      })}
    </g>
  )
}

// --- Pescoço (nas coordenadas do pescoço do Dragon) ---

/*
 * Pescoço: a pele lisa franzida em anéis, os tubérculos no dorso e, na garganta, a fileira de ventosas, como na face de
 * baixo de um tentáculo. Perto da cabeça, as guelras: fendas com a aba de pele que abre e fecha (cosmic-gill), deixando
 * ver o brilho do icor; no degrau 11 as abas rasgam e pendem. Leva os três talhos do 3, o olho do 5, o rasgo do 6 (que
 * brota tentáculos no 13) e a mancha do desfazer do 20.
 */
const NECK_TOP = curveOf(NECK, 0)
const NECK_BELLY = curveOf(NECK, 3)
// Ponto do pescoço: t corre da base (0) à cabeça (1), u do dorso (0) à garganta (1).
const across = (t: number, u: number) => mid(at(NECK_TOP, t), at(NECK_BELLY, 1 - t), u)
const NECK_RINGS = samples(16).slice(1, -1).map((t) => {
  const [a, b] = [across(t, -0.05), across(t, 1.05)]
  const m = add(mid(a, b), [-3, -3])
  return `M${pt(a)}Q${pt(m)} ${pt(b)}`
}).join('')
const GILLS = [0.62, 0.7, 0.78, 0.86].map((t, k) => {
  const [a, b] = [across(t, 0.22), across(t + 0.02, 0.64)]
  return { c: mid(a, b), deg: degOf(b[0] - a[0], b[1] - a[1]), len: dist(a, b), k }
})
const GILL_TEAR = 11
const NECK_EYES: Eye[] = [{ at: across(0.14, 0.55), r: 3.8, from: 5, burst: 21, rot: -40 }]
const NECK_GASHES: Gash[] = [
  { a: across(0.22, 0.3), b: across(0.28, 0.62), from: 3 },
  { a: across(0.3, 0.26), b: across(0.36, 0.58), from: 3 },
  { a: across(0.38, 0.34), b: across(0.44, 0.7), from: 3, w: 1.8 },
]
const NECK_RIFTS: Rift[] = [{ c: across(0.5, 0.48), rx: 8, ry: 5, rot: -42, from: 6, sprout: 13 }]
const NECK_RUNS: Run[] = [[across(0.27, 0.6), 8, -1, 3], [across(0.35, 0.56), 6, 1, 4], [across(0.5, 0.62), 10, -1, 6], [across(0.74, 0.62), 6, 0, GILL_TEAR]]
const NECK_SPOTS = spots(250, 90, 384, 236, 22, 13600)
const NECK_TUBERCLES: Spot[] = samples(10).slice(1, -1).map((t) => [across(t, 0.08), 1.4 + (1 - t) * 1.2])
const THROAT: Spot[] = samples(9).slice(1, -1).map((t) => [across(t, 0.86), 1 + (1 - t) * 1.4])
const NECK_PATCHES: Patch[] = [[across(0.3, 0.42), 6, 20]]

function Gill({ c, deg, len, k, n, s }: { c: Pt; deg: number; len: number; k: number; n: number; s: number }) {
  const { life } = ichor(n)
  const torn = gone(GILL_TEAR, n)
  const half = len / 2
  return (
    <g transform={`translate(${pt(c)}) rotate(${num(deg)})`}>
      <path d={`M${num(-half)} 0Q0 ${num(-3.4)} ${num(half)} 0Q0 2.4 ${num(-half)} 0Z`} fill={RIM} stroke={INK} strokeWidth={0.5} />
      <path d={`M${num(-half * 0.8)} 0Q0 -2 ${num(half * 0.8)} 0Q0 1.2 ${num(-half * 0.8)} 0Z`} fill={life} opacity={(torn ? 0.8 : 0.45) * vigorOf(n)} />
      {!torn ? (
        <g className={STILL || n >= STEPS ? undefined : 'cosmic-gill'} style={vars({ transformOrigin: '0px -2px', '--d': `${num(-k * 0.25)}s` })}>
          <path d={`M${num(-half)} -0.2Q0 -4 ${num(half)} -0.2Q0 1.6 ${num(-half)} -0.2Z`} fill={SKIN[s]} stroke={INK} strokeWidth={0.5} />
          <path d={`M${num(-half * 0.8)} -1Q0 -3.2 ${num(half * 0.8)} -1`} fill="none" stroke={SLIME_LIT} strokeWidth={0.35} opacity={0.35} />
        </g>
      ) : (
        <g className={chip(GILL_TEAR, n)}>
          {[-0.6, -0.15, 0.35].map((u, j) => (
            <path key={j} d={`M${num(u * half)} -0.5l${num(half * 0.3)} 0l${num(-1 + j)} ${num(4 + j * 1.6)}Z`} fill={SKIN[s]} stroke={INK} strokeWidth={0.4} />
          ))}
          {n < STEPS && <Drip at={[half * 0.2, 2]} d={-k * 0.6} r={0.9} lit n={n} />}
        </g>
      )}
    </g>
  )
}

function Neck({ n, s }: { n: number; s: number }) {
  const def = useDef()
  return (
    <g>
      <Sheath clip="dragon-neck-clip" s={s} box={[240, 70, 150, 180]} />
      <g clipPath="url(#dragon-neck-clip)">
        <path d={NECK_RINGS} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.32} />
        <path d={NECK_RINGS} fill="none" stroke={SLIME_LIT} strokeWidth={0.45} opacity={0.2} transform="translate(-1 -1)" />
        <Chroma list={NECK_SPOTS} s={s} seed={13620} />
        <path d={flecks(250, 90, 384, 236, 50, 13640)} fill={GOLD} opacity={0.5} />
        <path d={`M${pt(across(0.05, 0.12))}Q${pt(across(0.5, 0.02))} ${pt(across(0.95, 0.15))}`} fill="none" stroke="#E8F4D0" strokeWidth={1.4} opacity={0.12} />
        <Suckers list={THROAT} s={s} />
        <Runs list={NECK_RUNS} n={n} />
        <Unmaking list={NECK_PATCHES} n={n} />
      </g>
      <path d={`M${pt(across(0.1, 1))}Q${pt(across(0.5, 1.1))} ${pt(across(0.9, 1))}`} fill="none" stroke={def.url('cosmic-form')} strokeWidth={4} opacity={0.6} />
      <Tubercles list={NECK_TUBERCLES} s={s} />
      {GILLS.map((g) => <Gill key={g.k} {...g} n={n} s={s} />)}
      {/* As guelras soltam o bafo junto com o sifão, uma de cada vez. */}
      {n >= LURE_STEPS && n < STEPS && GILLS.filter(({ k }) => k % 2 === 0).map(({ c, k }) => <Reek key={k} at={c} seed={13660 + k} thick={0.25 + (1 - vigorOf(n)) * 0.3} n={n} />)}
      <Gashes list={NECK_GASHES} n={n} />
      <Rifts list={NECK_RIFTS} n={n} s={s} />
      <Eyes list={NECK_EYES} n={n} s={s} />
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

/*
 * Tronco: a pele lisa com as estrias do flanco, as pintas e as manchas que mudam, os tubérculos do dorso e, no ventre,
 * a fileira de ventosas. As feridas grandes, em ordem: o rasgo do flanco (4), o do peito, que solta tentáculos (7), os
 * olhos do ombro (9), o talho do flanco (9), o encaixe da asa de lá (12), o olho da barriga (14, fecha no 22), o talho
 * do 17, o toco da cauda (18) e as manchas do desfazer, uma por degrau do 19 ao 23.
 */
const TORSO_STRIAE = [198, 208, 218, 228, 236].map((y, k) => `M${344 + k * 4} ${y}Q${440} ${y + 8 - k} ${536 - k * 3} ${y - 6 + k * 2}`).join('')
const SHOULDER_FOLDS = 'M392 160Q384 190 396 222M404 158Q398 186 408 214M500 160Q508 188 498 220'
// A linha lateral: a fileira de poros do flanco, como a de um peixe, por onde ele sente o mar.
const PORES = samples(15).map((u) => at([[350, 200], [420, 188], [482, 208], [534, 196]], u))
const TORSO_SPOTS = spots(338, 148, 546, 246, 36, 13700)
const BELLY_ROW: Spot[] = [...samples(4).map((u) => at(curveOf(TORSO, 3), u)), ...samples(7).slice(1).map((u) => at(curveOf(TORSO, 4), u))]
  .filter(([x]) => x > 362 && x < 528)
  .map(([x, y], k) => [[x, y - 5.4], 1.6 + (k % 2) * 0.5])
const BACK_TUBERCLES: Spot[] = [...samples(6).slice(2).map((u) => at(curveOf(TORSO, 0), u)), ...samples(8).slice(1, -1).map((u) => at(curveOf(TORSO, 1), u))].map(([x, y], k) => [[x, y + 5], 1.4 + noise(13720 + k) * 1.4])
const TORSO_RIFTS: Rift[] = [
  { c: [472, 200], rx: 12, ry: 8, rot: -8, from: 4 },
  { c: [370, 212], rx: 9, ry: 13, rot: 6, from: 7, sprout: 7 },
]
const SHOULDER_EYES: Eye[] = [{ at: [414, 178], r: 3.2, from: 9, burst: 21 }, { at: [430, 194], r: 2.6, from: 9, burst: 21, rot: 15 }]
const TORSO_GASHES: Gash[] = [{ a: [432, 184], b: [452, 208], from: 9 }, { a: [494, 214], b: [520, 238], from: 17, w: 2.6 }, { a: [500, 182], b: [516, 196], from: 17, w: 1.6 }]
const TORSO_RUNS: Run[] = [[[472, 208], 12, 1, 4], [[378, 224], 10, -1, 7], [[450, 208], 8, 0, 9], [[512, 236], 6, 1, 17], [[420, 184], 9, -1, 12]]
const TORSO_STRANDS: Strand[] = [[[460, 196], [384, 210], 10, 10], [[476, 206], [452, 206], 5, 10], [[376, 222], [440, 238], 6, 14], [[416, 180], [470, 194], 7, 16]]
const TORSO_PATCHES: Patch[] = [[[452, 168], 7, 19], [[512, 204], 6, 20], [[392, 184], 6, 21], [[488, 232], 6, 22], [[430, 214], 7, 23]]
const BELLY_EYE_FROM = 14
const BELLY_EYE_SHUT = 22
const BELLY_EYE: [Pt, Pt] = [[402, 232], [458, 236]]
const FAR_SOCKET: Rift = { c: [408, 152], rx: 11, ry: 5.5, rot: -6, from: 12 }
const TAIL_ROOT = TAIL_REST[0]
const TAIL_FALL = 18
const STUMP_FEELERS: Feeler[] = [0, 1, 2, 3].map((k) => ({ root: add(TAIL_ROOT, [4, -14 + k * 9]), deg: -10 + k * 22, len: 18 + k * 4, w: 2.4 - k * 0.2, segs: 5, curl: 22, side: k % 2 ? 1 : -1, seed: 13740 + k }))

// O olho da barriga: as beiras do rasgo comprido feitas pálpebras e, dentro, o olho enorme que olha em volta; fecha no
// BELLY_EYE_SHUT e passa a chorar.
function BellyEye({ n }: { n: number }) {
  const def = useDef()
  const [a, b] = BELLY_EYE
  const c = mid(a, b)
  const shut = gone(BELLY_EYE_SHUT, n) || n >= STEPS
  const { life } = ichor(n)
  return (
    <g className={chip(BELLY_EYE_FROM, n)}>
      <path d={lens(a, b, [0, -1], 10)} fill={RIM} stroke={INK} strokeWidth={0.7} />
      {shut ? (
        <g className={chip(BELLY_EYE_SHUT, n)}>
          <path d={lens(a, b, [0, -1], 6)} fill={SKIN[3]} stroke={INK} strokeWidth={0.5} />
          <path d={`M${pt(a)}Q${pt(add(c, [0, 1.5]))} ${pt(b)}`} fill="none" stroke={INK} strokeWidth={1.2} />
          <Runs list={[[add(c, [-8, 2]), 6, -1, BELLY_EYE_SHUT], [add(c, [10, 2]), 4, 1, BELLY_EYE_SHUT]]} n={n} />
          <Motes at={c} seed={13760} count={3} n={n} />
        </g>
      ) : (
        <g className={n === BELLY_EYE_FROM ? 'cosmic-open' : undefined} style={vars({ transformOrigin: origin(c) })}>
          <clipPath id={def.id('cosmic-belly-clip')}>
            <path d={lens(a, b, [0, -1], 7.4)} />
          </clipPath>
          <g clipPath={`url(#${def.id('cosmic-belly-clip')})`}>
            <rect x={a[0]} y={c[1] - 9} width={b[0] - a[0]} height={18} fill={def.url('cosmic-sclera')} />
            <g className={STILL ? undefined : 'cosmic-look'} style={vars({ '--dx': '9px', '--d': '-1.3s' })}>
              <circle cx={c[0]} cy={c[1]} r={7.6} fill={def.url('cosmic-iris')} />
              <circle cx={c[0]} cy={c[1]} r={7.6} fill="none" stroke={life} strokeWidth={0.6} opacity={0.7 * vigorOf(n)} />
              <rect x={c[0] - 6} y={c[1] - 1.6} width={12} height={3.2} rx={1.4} fill={INK} />
            </g>
            <ellipse cx={c[0] - 10} cy={c[1] - 3} rx={4} ry={1.4} fill="#FFFFFF" opacity={0.6} />
          </g>
          <path d={`M${pt(a)}Q${pt(add(c, [0, -8]))} ${pt(b)}`} fill="none" stroke={INK} strokeWidth={1.2} />
          <path d={`M${pt(a)}Q${pt(add(c, [0, 7.6]))} ${pt(b)}`} fill="none" stroke={INK} strokeWidth={0.8} />
        </g>
      )}
    </g>
  )
}

function TailStump({ n, s }: { n: number; s: number }) {
  const def = useDef()
  const [x, y] = TAIL_ROOT
  return (
    <g className={chip(TAIL_FALL, n)}>
      <path d={blob([x + 4, y + 2], 9, 27, 13780, 0.7, -28)} fill={RIM} stroke={INK} strokeWidth={0.6} />
      <path d={blob([x + 4, y + 2], 7.4, 23, 13781, 0.5, -28)} fill={ichor(n).life} opacity={0.4 * vigorOf(n)} />
      <path d={blob([x + 4, y + 2], 6.4, 21, 13782, 0.5, -28)} fill={def.url('cosmic-void')} />
      <Feelers list={STUMP_FEELERS} n={n} s={s} />
      {n - TAIL_FALL < 3 && n < STEPS && <Spurt at={[x + 6, y + 4]} dir={[1, 0.2]} force={vigorOf(n) * 1.3} seed={13790} n={n} />}
      <Motes at={[x + 4, y - 6]} seed={13795} count={3} n={n} />
    </g>
  )
}

function Torso({ n, s }: { n: number; s: number }) {
  return (
    <g>
      <Sheath clip="dragon-torso-clip" s={s} box={[330, 140, 220, 120]} />
      <g clipPath="url(#dragon-torso-clip)">
        <path d={TORSO_STRIAE} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.3} />
        <path d={TORSO_STRIAE} fill="none" stroke={SLIME_LIT} strokeWidth={0.4} opacity={0.18} transform="translate(0 -1.2)" />
        <path d={SHOULDER_FOLDS} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.3} />
        <Chroma list={TORSO_SPOTS} s={s} seed={13800} />
        <path d={flecks(338, 148, 546, 246, 90, 13820)} fill={GOLD} opacity={0.5} />
        <path d="M352 166Q430 142 520 160" fill="none" stroke="#E8F4D0" strokeWidth={3} opacity={0.08} />
        <Suckers list={BELLY_ROW} s={s} />
        <path d={PORES.map(([x, y]) => `M${num(x - 1)} ${num(y)}a1 0.8 0 1 1 2 0a1 0.8 0 1 1 -2 0Z`).join('')} fill={INK} stroke={SLIME_LIT} strokeWidth={0.3} strokeOpacity={0.4} />
        <path d={`M${PORES.map(pt).join('L')}`} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.3} transform="translate(0 2)" />
        <Runs list={TORSO_RUNS} n={n} />
        <Unmaking list={TORSO_PATCHES} n={n} />
      </g>
      <Tubercles list={BACK_TUBERCLES} s={s} />
      <Rifts list={TORSO_RIFTS} n={n} s={s} />
      <Gashes list={TORSO_GASHES} n={n} />
      <Eyes list={SHOULDER_EYES} n={n} s={s} />
      {gone(BELLY_EYE_FROM, n) && <BellyEye n={n} />}
      <Strands list={TORSO_STRANDS} n={n} />
      {gone(FAR_SOCKET.from, n) && (
        <g>
          <RiftArt r={FAR_SOCKET} n={n} s={s} />
          <path d="M402 150l3 -8l2 4l3 -6l2 9Z" fill={SUCKER[s]} stroke={INK} strokeWidth={0.5} />
          {n - FAR_SOCKET.from < 2 && n < STEPS && <Spurt at={[410, 150]} dir={[0.4, -1]} force={vigorOf(n)} seed={13840} n={n} />}
        </g>
      )}
      {gone(TAIL_FALL, n) && <TailStump n={n} s={s} />}
    </g>
  )
}

/*
 * Asa: a membrana é uma janela para o vazio, azul-negra com poeira de nebulosa e estrelas que piscam; as nervuras são
 * escuras e borrachudas, com o fio do icor correndo por dentro. O dano abre furos (RIPS) e rasgões (SLASHES), mais
 * fundos ainda, de beira acesa; tudo em frações da caixa da membrana.
 */
const RIPS: [number, number, number, number, number][] = [[0.56, 0.5, 0.08, 0.07, 5], [0.78, 0.36, 0.06, 0.08, 16], [0.34, 0.7, 0.06, 0.05, 22]]
const SLASHES: [Pt, Pt, number, number][] = [[[0.26, 0.36], [0.56, 0.66], 0.024, 10], [[0.64, 0.66], [0.88, 0.5], 0.02, 19]]
// Constelações desenhadas na membrana (em 0 a 100 da caixa dela): as estrelas de cada uma, ligadas em fila.
const CONSTELLATIONS: Pt[][] = [[[18, 30], [26, 24], [34, 28], [40, 20], [50, 22]], [[60, 60], [66, 52], [74, 56], [70, 66], [60, 60]], [[30, 60], [36, 70], [46, 74]], [[80, 30], [86, 38], [84, 46]]]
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
  const { life } = ichor(n)
  const rips = RIPS.filter(([, , , , from]) => from <= n)
  const slashes = SLASHES.filter(([, , , from]) => from <= n)
  return (
    <g>
      <use href={`#${id}-membrane`} fill={def.url(far ? 'cosmic-membrane-far' : 'cosmic-membrane')} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill={def.url('cosmic-dust')} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill={def.url('cosmic-stars')} fillRule="evenodd" opacity={far ? 0.5 : 0.9} />
      {!STILL && <use className="cosmic-twinkle" href={`#${id}-membrane`} fill={def.url('cosmic-stars')} fillRule="evenodd" transform="translate(23 19)" style={vars({ '--d': '-1.2s', '--t': '4s' })} />}
      <defs>
        <pattern id={`${id}-sky`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          <g transform="scale(.01)">
            <path d={CONSTELLATIONS.map((c) => `M${c.map(pt).join('L')}`).join('')} fill="none" stroke="#B8C8FF" strokeWidth={0.25} opacity={0.35} />
            {CONSTELLATIONS.flat().map(([x, y], k) => <circle key={k} cx={x} cy={y} r={0.7} fill="#FFFFFF" />)}
            <ellipse cx={52} cy={44} rx={6} ry={2.4} transform="rotate(-20 52 44)" fill={def.url('cosmic-galaxy')} />
          </g>
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${id}-sky)`} fillRule="evenodd" opacity={far ? 0.4 : 0.8} />
      <use href={`#${id}-veins`} fill="none" stroke={INK} strokeWidth={3.8} opacity={0.7} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={far ? '#1A2218' : '#2E3C2A'} strokeWidth={2.4} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={SLIME_LIT} strokeWidth={0.5} opacity={0.2} clipPath={clip} transform="translate(-0.6 -0.6)" />
      <g opacity={vigorOf(n) * (far ? 0.3 : 0.6)}>
        <use href={`#${id}-veins`} fill="none" stroke={life} strokeWidth={0.6} clipPath={clip} />
      </g>
      {rips.length + slashes.length > 0 && (
        <>
          <defs>
            <pattern id={`${id}-rips`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              <g transform="scale(.01)">
                {rips.map(([x, y, rx, ry, from]) => (
                  <g key={from}>
                    <path d={blob([x * 100, y * 100], rx * 140, ry * 140, 13900 + from, 0.9)} fill={RIM} />
                    <path d={blob([x * 100, y * 100], rx * 120, ry * 120, 13905 + from, 0.9)} fill={life} opacity={0.5} />
                    <path d={blob([x * 100, y * 100], rx * 100, ry * 100, 13910 + from, 0.9)} fill="#020208" />
                  </g>
                ))}
                {slashes.map(([a, b, w, from]) => (
                  <g key={from}>
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 160, 13920 + from)} fill={RIM} />
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 130, 13925 + from)} fill={life} opacity={0.5} />
                    <path d={slash([a[0] * 100, a[1] * 100], [b[0] * 100, b[1] * 100], w * 100, 13930 + from)} fill="#020208" />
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
 * Patas: na coxa (nas coordenadas de repouso da pata), a pele lisa com as pintas e os anéis franzidos; na da frente, as
 * ventosas pela parte de trás do braço, como num tentáculo; na de trás, os tubérculos. Feridas: o talho da coxa de trás
 * (7), o rasgo dela (8), o olho que abre nela (16, estoura no 21) e o rasgo da pata da frente (16).
 */
type Kind = 'front' | 'hind'
const limbOf = (kind: Kind) => (kind === 'hind' ? HIND_LIMB : FRONT_LIMB)
const thighRings = (kind: Kind) => {
  const { rest, half } = limbOf(kind)
  return samples(6).slice(1, -1).map((u) => {
    const c = mid(rest[0], rest[1], u)
    return `M${pt(add(c, [-half[0], -2]))}Q${pt(add(c, [0, 3]))} ${pt(add(c, [half[0], -2]))}`
  }).join('')
}
const THIGH_RINGS = { front: thighRings('front'), hind: thighRings('hind') }
const ARM_SUCKERS = suckerRow(add(FRONT_LIMB.rest[0], [12, 8]), add(FRONT_LIMB.rest[1], [8, -4]), 5, 2, 1.4)
const HIND_TUBERCLES: Spot[] = Array.from({ length: 8 }, (_, k) => [add(mid(HIND_LIMB.rest[0], HIND_LIMB.rest[1], 0.1 + k * 0.1), [(noise(13940 + k) - 0.5) * 36, 0]), 1.3 + noise(13950 + k)])
const LEG_RIFTS: Record<Kind, Rift[]> = { front: [{ c: [368, 224], rx: 5, ry: 9, rot: 4, from: 16 }], hind: [{ c: [480, 234], rx: 5.4, ry: 8, rot: 22, from: 8 }] }
const LEG_GASHES: Record<Kind, Gash[]> = { front: [], hind: [{ a: [490, 204], b: [502, 228], from: 7 }] }
const LEG_EYES: Record<Kind, Eye[]> = { front: [], hind: [{ at: [508, 214], r: 3.4, from: 16, burst: 21, rot: 30 }] }
const LEG_RUNS: Record<Kind, Run[]> = { front: [[[368, 232], 12, 0, 16]], hind: [[[496, 228], 14, 1, 7], [[480, 242], 10, 0, 8]] }
const LEG_PATCHES: Record<Kind, Patch[]> = { front: [[[362, 206], 5, 21]], hind: [[[500, 240], 6, 20], [[476, 206], 5, 23]] }
const LEG_SPOTS = { front: spots(350, 190, 392, 250, 8, 13960), hind: spots(466, 196, 530, 250, 12, 13980) }

function Limb({ kind, n, s }: { kind: Kind; n: number; s: number }) {
  const def = useDef()
  return (
    <g>
      <rect x={300} y={150} width={260} height={170} fill={SKIN[s]} opacity={0.82} />
      <rect x={300} y={150} width={260} height={170} fill={def.url('cosmic-form')} />
      <Chroma list={LEG_SPOTS[kind]} s={s} seed={kind === 'hind' ? 14000 : 14020} />
      <path d={flecks(340, 186, 534, 254, 40, kind === 'hind' ? 14040 : 14060)} fill={GOLD} opacity={0.5} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={INK} strokeWidth={1.3} opacity={0.35} />
      <path d={THIGH_RINGS[kind]} fill="none" stroke={SLIME_LIT} strokeWidth={0.4} opacity={0.2} transform="translate(-1 -0.8)" />
      {kind === 'front' ? <Suckers list={ARM_SUCKERS} s={s} /> : <Tubercles list={HIND_TUBERCLES} s={s} />}
      <Runs list={LEG_RUNS[kind]} n={n} />
      <Unmaking list={LEG_PATCHES[kind]} n={n} />
      <Gashes list={LEG_GASHES[kind]} n={n} />
      <Rifts list={LEG_RIFTS[kind]} n={n} s={s} />
      <Eyes list={LEG_EYES[kind]} n={n} s={s} />
    </g>
  )
}

/*
 * Canela (k 1) e metatarso (k 2), nas coordenadas de repouso da pata: os anéis franzidos e as ventosas pela parte de
 * trás, menores a cada osso; do degrau 19 em diante o icor escorre da canela até o pé.
 */
const shinOf = (kind: Kind, k: number) => {
  const { rest, half } = limbOf(kind)
  const [a, b] = [rest[k], rest[k + 1]]
  return {
    rings: samples(4).slice(1, -1).map((u) => {
      const c = mid(a, b, u)
      return `M${pt(add(c, [-half[k] * 1.2, -1]))}Q${pt(add(c, [0, 2]))} ${pt(add(c, [half[k] * 1.2, -1]))}`
    }).join(''),
    suckers: suckerRow(add(mid(a, b, 0.2), [half[k] * 0.6, 0]), add(mid(a, b, 0.8), [half[k] * 0.55, 0]), 3, half[k] * 0.22, half[k] * 0.16),
    low: mid(a, b, 0.3),
  }
}
const SHINS = { front: [1, 2].map((k) => shinOf('front', k)), hind: [1, 2].map((k) => shinOf('hind', k)) }
const SHIN_LEAK = 19

function Shin({ kind, k, n, s }: { kind: Kind; k: number; n: number; s: number }) {
  const { rings, suckers, low } = SHINS[kind][k - 1]
  return (
    <g>
      <path d={rings} fill="none" stroke={INK} strokeWidth={1} opacity={0.35} />
      <Suckers list={suckers} s={s} />
      {k === 1 && <Runs list={[[low, 10, 0, SHIN_LEAK]]} n={n} />}
    </g>
  )
}

/*
 * Vértebra k da cauda (o desenho fica no recorte da pele dela): a pele lisa, os anéis franzidos e, na face de baixo, as
 * ventosas, como num tentáculo, menores até a ponta. Leva o talho do 5 (k 1) e o rasgo do 13 (k 3).
 */
const TAIL_GASHES: Record<number, Gash[]> = { 1: [{ a: [TAIL_LEN[1] * 0.35, -TAIL_HALF[1] * 0.5], b: [TAIL_LEN[1] * 0.6, TAIL_HALF[1] * 0.4], from: 5 }] }
const TAIL_PATCHES: Record<number, Patch[]> = { 2: [[[TAIL_LEN[2] * 0.5, -TAIL_HALF[2] * 0.2], TAIL_HALF[2] * 0.4, 19]] }
const TAIL_RIFTS: Record<number, Rift[]> = { 3: [{ c: [TAIL_LEN[3] * 0.5, 0], rx: TAIL_LEN[3] * 0.28, ry: TAIL_HALF[3] * 0.4, rot: 0, from: 13 }] }

function TailPiece({ k, s, n }: { k: number; s: number; n: number }) {
  const def = useDef()
  const [len, h] = [TAIL_LEN[k], TAIL_HALF[k]]
  const hull = `M-1 -60H${num(len + 1)}V60H-1Z`
  const r = Math.max(0.6, h * 0.2)
  return (
    <g>
      <path d={hull} fill={SKIN[s]} opacity={0.82} />
      <path d={hull} fill={def.url('cosmic-form')} />
      <path d={flecks(0, -h, len, h, 6 + Math.round(h * 0.4), 14100 + k * 17)} fill={GOLD} opacity={0.5} />
      {[0.25, 0.7].map((u) => <path key={u} d={`M${num(len * u)} ${num(-h * 1.4)}Q${num(len * u + 3)} 0 ${num(len * u)} ${num(h * 1.6)}`} fill="none" stroke={INK} strokeWidth={0.5 + h * 0.04} opacity={0.3} />)}
      <Suckers list={suckerRow([len * 0.2, h * 0.62], [len * 0.8, h * 0.58], h > 8 ? 3 : 2, r, r * 0.85)} s={s} />
      <Gashes list={TAIL_GASHES[k] ?? []} n={n} />
      <Rifts list={TAIL_RIFTS[k] ?? []} n={n} s={s} />
      <Unmaking list={TAIL_PATCHES[k] ?? []} n={n} />
    </g>
  )
}

// --- Golpes, ataques e o chão ---

/*
 * Cada golpe do aluno acerta uma das três feridas mais novas (HITS, nas coordenadas do dragão): o icor espirra em gotas
 * acesas e de muco, um anel de luz do vazio se abre do ponto, lascas de pele e um pedaço de tentáculo voam girando e,
 * com o icor já estrelado, uma estrela pisca no lugar. Cada ataque dele solta da cabeça os anéis da mente (o chamado
 * que enlouquece) e faz brotar do chão, diante dele, tentáculos que sobem e voltam para baixo.
 */
const HITS: [number, Pt][] = [
  [3, across(0.3, 0.45)], [4, [472, 200]], [5, across(0.14, 0.55)], [6, across(0.5, 0.48)], [7, [370, 212]], [8, [480, 234]],
  [9, [440, 196]], [10, [448, 204]], [11, across(0.74, 0.45)], [12, [408, 152]], [13, add(TAIL_REST[3], [10, -4])], [14, [430, 234]],
  [16, [368, 224]], [17, [506, 226]], [18, TAIL_ROOT], [19, [452, 168]], [20, [512, 204]], [21, [414, 178]], [22, [488, 232]], [23, [430, 214]],
]
const SPLASH = Array.from({ length: 16 }, (_, k) => [((k / 16) * 2 + noise(k + 14200) * 0.3) * Math.PI, 14 + noise(k + 14210) * 26])
const FLUNG = Array.from({ length: 4 }, (_, k) => [-Math.PI * (0.2 + noise(k + 14240) * 0.6), 30 + noise(k + 14250) * 30, (noise(k + 14260) - 0.5) * 720, 2.4 + noise(k + 14270) * 2.4])
// O rosto, de onde sai o chamado (nas coordenadas do dragão), e os tentáculos que brotam do chão: x, altura e atraso.
const FACE_AT: Pt = [200, 96]
// O sifão do manto nas coordenadas do dragão (pela HEAD_FIT), de onde ele solta a tinta quando é ferido, como um polvo.
const fit = ([x, y]: Pt): Pt => [272 + (x - 284) * 0.72, 92 + (y - 104) * 0.72]
const INK_AT = fit(add(SIPHON, [6, 10]))
const INK_PUFFS = Array.from({ length: 6 }, (_, k): [number, number, number] => [18 + noise(k + 14280) * 30, -6 + noise(k + 14290) * 20, 5 + noise(k + 14295) * 6])
const CALL = [0, 1, 2, 3, 4].map((k) => glyphs(FACE_AT[0] - 30, FACE_AT[0] - 14, FACE_AT[1] + (k - 2) * 6, 3.6, 16800 + k * 7))
const ERUPT: [number, number, number][] = [[70, 64, 0.1], [118, 84, 0], [160, 54, 0.18], [96, 46, 0.26], [196, 40, 0.3]]

function Over({ n, event, s }: { n: number; event: DragonEvent | null; s: number }) {
  if (STILL || n >= STEPS || n < LURE_STEPS || event === null) return null
  const { life, core } = ichor(n)
  if (event.kind === 'attack') {
    return (
      <g key={event.id}>
        {[0, 1, 2, 3].map((k) => (
          <ellipse key={k} className="cosmic-psy" cx={FACE_AT[0] - 10} cy={FACE_AT[1]} rx={12} ry={20} fill="none" stroke={k % 2 ? core : life} strokeWidth={1.6 - k * 0.2}
            style={vars({ animationDelay: `${num(k * 0.12)}s`, transformOrigin: origin(FACE_AT) })} />
        ))}
        {ERUPT.map(([x, h, d], k) => (
          <g key={k} className="cosmic-erupt" style={vars({ animationDelay: `${d}s`, transformOrigin: `${x}px 312px` })}>
            <ellipse cx={x} cy={312} rx={8} ry={2} fill={INK} opacity={0.6} />
            <FeelerArt f={{ root: [x, 314], deg: -90 + (k - 2) * 8, len: h, w: 4 + h * 0.04, segs: 6, curl: 16, side: k % 2 ? 1 : -1, seed: 14300 + k }} n={n} s={s} />
            {[0, 1, 2].map((j) => (
              <circle key={j} className="cosmic-spark" cx={x} cy={310} r={1.4} fill={j ? SLIME : life} style={vars({ '--dx': `${(j - 1) * 10}px`, '--dy': `${-10 - j * 6}px`, animationDelay: `${num(d + 0.1 + j * 0.04)}s` })} />
            ))}
          </g>
        ))}
        {/* O chamado: as letras da reza voando do rosto, adiante, crescendo e se apagando. */}
        {CALL.map((glyph, k) => (
          <path key={k} className="cosmic-call" d={glyph} fill="none" stroke={k % 2 ? core : life} strokeWidth={0.9} strokeLinecap="round"
            style={vars({ animationDelay: `${num(0.1 + k * 0.08)}s`, '--dx': `${-90 - k * 16}px`, '--dy': `${(k - 2) * 14}px`, transformOrigin: origin(FACE_AT) })} />
        ))}
        {/* O miasma rola da boca pelo chão, adiante dele. */}
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} className="cosmic-roll" cx={FACE_AT[0] - 20} cy={FACE_AT[1] + 40} r={14 + k * 3} fill={life} opacity={0.18}
            style={vars({ animationDelay: `${num(0.15 + k * 0.1)}s`, '--dx': `${-70 - k * 30}px`, '--dy': `${150 + k * 4}px` })} />
        ))}
        {/* O esforço abre os rasgos: cada um cospe luz do vazio. */}
        {TORSO_RIFTS.filter(({ from }) => gone(from, n)).flatMap(({ c }, k) => [0, 1, 2].map((j) => (
          <circle key={`${k}-${j}`} className="cosmic-spark" cx={c[0]} cy={c[1]} r={0.8 + j * 0.3} fill={j ? core : life}
            style={vars({ '--dx': `${num(-8 - j * 7)}px`, '--dy': `${num(-8 - j * 5)}px`, animationDelay: `${num(k * 0.05 + j * 0.04)}s` })} />
        )))}
      </g>
    )
  }
  const open = HITS.filter(([from]) => from <= n)
  const [, [hx, hy]] = open[open.length - 1 - (event.id % Math.min(3, open.length))]
  return (
    <g key={event.id}>
      <circle className="cosmic-strike" cx={hx} cy={hy} r={14} fill={life} opacity={0.35} />
      {/* A tinta: a nuvem negra que o sifão solta para trás, espalhando e sumindo. */}
      {INK_PUFFS.map(([dx, dy, r], k) => (
        <circle key={k} className="cosmic-ink" cx={INK_AT[0]} cy={INK_AT[1]} r={num(r)} fill={k % 3 ? INK : '#14102A'} opacity={0.7}
          style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, animationDelay: `${num(k * 0.05)}s` })} />
      ))}
      <circle className="cosmic-ring" cx={hx} cy={hy} r={6} fill="none" stroke={core} strokeWidth={1.4} />
      <circle className="cosmic-ring" cx={hx} cy={hy} r={4} fill="#06061A" opacity={0.8} style={vars({ animationDelay: '0.05s' })} />
      {SPLASH.map(([a, r], k) => (
        <path key={k} className="cosmic-spark" d={k % 3 ? `M${num(hx)} ${num(hy)}q-1.2 2 0 3q1.2 -1 0 -3Z` : `M${num(hx - 1.5)} ${num(hy)}l1.5 -1.8l2 0.8l-1 1.6Z`} fill={k % 4 === 0 ? core : k % 3 ? life : k % 2 ? SLIME : SKIN[s]}
          style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r + 16)}px` })} />
      ))}
      {FLUNG.map(([a, d, turn, size], k) => (
        <g key={k} className="cosmic-fling" style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d + 40)}px`, '--turn': `${num(turn)}deg`, transformOrigin: origin([hx, hy]) })}>
          {k === 0 ? (
            <path d={`M${num(hx - size * 1.6)} ${num(hy)}q${num(size * 1.6)} ${num(-size * 1.2)} ${num(size * 3.2)} 0q${num(-size)} ${num(size * 0.8)} ${num(-size * 3.2)} 0Z`} fill={SKIN[s]} stroke={INK} strokeWidth={0.4} />
          ) : (
            <path d={`M${num(hx - size)} ${num(hy - size * 0.6)}L${num(hx + size)} ${num(hy - size * 0.8)}L${num(hx + size * 0.7)} ${num(hy + size * 0.7)}L${num(hx - size * 0.8)} ${num(hy + size * 0.5)}Z`} fill={k % 2 ? SKIN[s] : RIM} stroke={INK} strokeWidth={0.4} />
          )}
        </g>
      ))}
      {n >= STARS_FROM && <path className="cosmic-star" d={`M${hx} ${hy - 9}L${hx + 1.4} ${hy - 1.4}L${hx + 9} ${hy}L${hx + 1.4} ${hy + 1.4}L${hx} ${hy + 9}L${hx - 1.4} ${hy + 1.4}L${hx - 9} ${hy}L${hx - 1.4} ${hy - 1.4}Z`} fill="#FFFFFF" style={vars({ transformOrigin: origin([hx, hy]) })} />}
      {/* Com o icor já branco, o golpe racha o ar em volta da ferida, como vidro, e a luz do vazio passa pelas fendas. */}
      {n >= VOID_FROM && [0.3, 1.5, 2.6, 4, 5.2].map((a, k) => (
        <path key={k} className="cosmic-arc" d={crack([hx, hy], [hx + Math.cos(a) * 26, hy + Math.sin(a) * 20], 4, 4, event.id * 11 + k * 5)} fill="none" stroke={core} strokeWidth={0.8} strokeLinecap="round" style={vars({ animationDelay: `${num(k * 0.04)}s` })} />
      ))}
      {n >= VOID_FROM && [0, 1, 2].map((k) => (
        <circle key={k} className="cosmic-reek" cx={hx} cy={hy} r={4 + k * 2} fill={core} opacity={0.25} style={vars({ '--d': `${-k * 0.2}s`, '--dx': `${(k - 1) * 14}px`, '--dy': '-20px' })} />
      ))}
    </g>
  )
}

/*
 * No chão (nas coordenadas da tela), o que ele derrama: dois respingos de icor a cada degrau (SPATTER), cada um na cor
 * do icor do degrau em que caiu; os tentáculos cortados, cada um onde caiu, ainda se contorcendo; e o rastro do toco
 * depois que a cauda cai. Derrotado, ele estoura como uma bexiga: a nuvem verde sobe, a poça do vazio se abre embaixo,
 * as estrelas sobem dela, e o mar sobe por cima de tudo, com as bolhas, levando R'lyeh de volta para o fundo.
 */
const SPATTER = Array.from({ length: 42 }, (_, k): [Pt, number, number] => [[280 + noise(k + 14400) * 280, 306 + noise(k + 14410) * 16], 1.4 + noise(k + 14420) * 2.6, LURE_STEPS + Math.floor(k / 2)])
// Os tentáculos cortados do rosto e do queixo, caídos sob a cabeça: o degrau em que caem, onde, o tamanho e o giro.
const SEVERED = [...FACE, ...JAW_FEELERS].filter(({ from }) => from !== undefined && from > 0).map((f, k) => ({
  from: f.from ?? 0, at: [104 + noise(14440 + k) * 200, 308 + noise(14450 + k) * 12] as Pt, len: f.len * 0.5, w: f.w * 0.62, turn: (noise(14460 + k) - 0.5) * 60 + (k % 2 ? 180 : 0), seed: 14470 + k,
}))
const CLOUD = Array.from({ length: 12 }, (_, k): [Pt, number, number] => [[320 + noise(k + 14500) * 240, 180 + noise(k + 14510) * 110], 24 + noise(k + 14520) * 30, noise(k + 14530) * 0.6])
const RISING = Array.from({ length: 14 }, (_, k): [number, number, number] => [300 + noise(k + 14540) * 280, noise(k + 14550) * 4, 0.6 + noise(k + 14560) * 1.2])
const BUBBLES = Array.from({ length: 16 }, (_, k): [number, number, number] => [120 + noise(k + 14570) * 460, noise(k + 14580) * 3, 1 + noise(k + 14590) * 2.4])
// Os pedaços do couro que voam quando ele estoura: o ângulo, a distância, o giro e o tamanho.
const SCRAPS = Array.from({ length: 10 }, (_, k): [number, number, number, number] => [-Math.PI * noise(k + 14600) * 1.2 - 0.1, 70 + noise(k + 14610) * 120, (noise(k + 14620) - 0.5) * 900, 3 + noise(k + 14630) * 4])
const WAVE = `M0 6${samples(17).slice(1).map((u, k) => `Q${num(u * 680 - 20)} ${k % 2 ? 0 : 12} ${num(u * 680)} 6`).join('')}V60H0Z`

// As poças de muco onde as patas pisam (na tela): o brilho molhado e o fio do icor, mais largas com o dano.
const PRINTS: Pt[] = [[FRONT_LIMB.claws[1][0] - 24, 308], [FRONT_LIMB.claws[1][0] - 10, 309], [HIND_LIMB.claws[1][0] - 24, 308], [HIND_LIMB.claws[1][0] - 8, 309]]

function Spatter({ n, s }: { n: number; s: number }) {
  const def = useDef()
  const wide = 1 + (n - LURE_STEPS) * 0.04
  return (
    <g>
      {PRINTS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={num(12 * wide)} ry={1.6} fill={SLIME} opacity={0.6} />
          <ellipse cx={x - 3} cy={y - 0.4} rx={num(5 * wide)} ry={0.5} fill={SLIME_LIT} opacity={0.3} />
          <ellipse cx={x + 2} cy={y + 0.2} rx={num(3 * wide)} ry={0.4} fill={ichor(n).life} opacity={0.3 * vigorOf(n)} />
        </g>
      ))}
      {SPATTER.filter(([, , from]) => from <= n && from < STEPS).map(([[x, y], r, from], k) => (
        <g key={k} className={chip(from, n)}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.32} fill={ichorOf(from).deep} opacity={0.9} />
          <ellipse cx={x} cy={y} rx={r * 0.6} ry={r * 0.18} fill={SLIME} />
          <ellipse cx={x - r * 0.2} cy={y - 0.1} rx={r * 0.3} ry={r * 0.08} fill={ichorOf(from).life} opacity={0.5} />
          <circle cx={x + r * 1.5} cy={y + 0.4} r={r * 0.24} fill={ichorOf(from).deep} />
        </g>
      ))}
      {SEVERED.filter(({ from }) => gone(from, n)).map(({ from, at: p, len, w, turn, seed }) => (
        <g key={seed} className={chip(from, n)}>
          <ellipse cx={p[0]} cy={p[1] + 1.4} rx={len * 0.4} ry={1.4} fill={ichorOf(from).deep} opacity={0.7} />
          <Severed at={p} len={len} w={w} turn={turn} seed={seed} n={n} s={s} />
        </g>
      ))}
      {/* O olho da barriga, fechado, chora o vazio: a poça escura embaixo dele, com as estrelas boiando. */}
      {gone(BELLY_EYE_SHUT, n) && (
        <g className={chip(BELLY_EYE_SHUT, n)}>
          <ellipse cx={mid(...BELLY_EYE)[0] - 24} cy={312} rx={18 + (n - BELLY_EYE_SHUT) * 6} ry={2.4} fill={def.url('cosmic-pool')} />
          {[-8, 2, 10].map((dx) => <circle key={dx} className={STILL ? undefined : 'cosmic-twinkle'} cx={mid(...BELLY_EYE)[0] - 24 + dx} cy={312} r={0.5} fill="#FFFFFF" />)}
        </g>
      )}
      {gone(TAIL_FALL, n) && (
        <g className={chip(TAIL_FALL, n)}>
          <path d={`M${TAIL_ROOT[0] - 24} 312Q${TAIL_ROOT[0] + (n - TAIL_FALL) * 8} 308 ${TAIL_ROOT[0] + 30 + (n - TAIL_FALL) * 16} 313Q${TAIL_ROOT[0]} 318 ${TAIL_ROOT[0] - 24} 315Z`} fill={SLIME} opacity={0.8} />
          <path d={`M${TAIL_ROOT[0] - 18} 312.4Q${TAIL_ROOT[0] + (n - TAIL_FALL) * 6} 310.6 ${TAIL_ROOT[0] + 20 + (n - TAIL_FALL) * 12} 312.6`} fill="none" stroke={ichor(n).life} strokeWidth={0.6} opacity={0.6} />
        </g>
      )}
    </g>
  )
}

/*
 * Os sussurros: letras do culto, aceso no icor, subindo do corpo e se apagando no ar, como o chamado que chega em sonho;
 * mais a cada três degraus.
 */
const WHISPERS = Array.from({ length: 9 }, (_, k): [Pt, number] => [[300 + noise(k + 16200) * 250, 150 + noise(k + 16210) * 100], noise(k + 16220) * 6])
const WHISPER_GLYPHS = WHISPERS.map(([[x, y]], k) => glyphs(x, x + 16, y, 3.4, 16230 + k * 7))

function Whispers({ n }: { n: number }) {
  if (STILL || n >= STEPS) return null
  return (
    <g>
      {WHISPERS.slice(0, 2 + Math.floor((n - LURE_STEPS) / 3)).map(([, d], k) => (
        <path key={k} className="cosmic-whisper" d={WHISPER_GLYPHS[k]} fill="none" stroke={ichor(n).life} strokeWidth={0.7} strokeLinecap="round" style={vars({ '--d': `${num(-d)}s` })} />
      ))}
    </g>
  )
}

// Os tentáculos que boiam na água que sobe, na derrota: onde, o tamanho e o giro.
const FLOATING: [Pt, number, number][] = [[[180, 304], 22, 10], [[470, 306], 28, -160], [[600, 302], 18, 30]]

function Ground({ n, s }: { n: number; s: number }) {
  const def = useDef()
  if (n < LURE_STEPS) return null
  if (n < STEPS) {
    return (
      <svg overflow="visible">
        <Spatter n={n} s={s} />
        <Whispers n={n} />
      </svg>
    )
  }
  const { life, core } = ICHORS[2]
  return (
    <svg overflow="visible">
      <ellipse className="cosmic-pool" cx={420} cy={314} rx={150} ry={12} fill={def.url('cosmic-pool')} />
      <Spatter n={n} s={s} />
      {!STILL && RISING.map(([x, d, r], k) => <circle key={k} className="cosmic-rise" cx={x} cy={312} r={r} fill={k % 3 ? '#FFFFFF' : life} style={vars({ '--d': `${num(-d)}s` })} />)}
      <g className="cosmic-burst">
        {CLOUD.map(([[x, y], r, d], k) => <circle key={k} className="cosmic-cloud" cx={num(x)} cy={num(y)} r={num(r)} fill={def.url('cosmic-miasma')} style={vars({ '--d': `${num(d)}s` })} />)}
        <circle className="cosmic-pop" cx={420} cy={210} r={60} fill={def.url('cosmic-glow')} />
        {SCRAPS.map(([a, d, turn, size], k) => (
          <path key={k} className="cosmic-fling" d={`M${num(420 - size * 1.4)} 210q${num(size * 1.4)} ${num(-size)} ${num(size * 2.8)} 0q${num(-size)} ${num(size * 0.8)} ${num(-size * 2.8)} 0Z`} fill={k % 3 ? SKIN[4] : MANTLE[4]} stroke={INK} strokeWidth={0.4}
            style={vars({ '--dx': `${num(Math.cos(a) * d)}px`, '--dy': `${num(Math.sin(a) * d * 0.7 + 60)}px`, '--turn': `${num(turn)}deg`, transformOrigin: '420px 210px' })} />
        ))}
        <ellipse className="cosmic-shock" cx={420} cy={210} rx={120} ry={90} fill="none" stroke={core} strokeWidth={2} />
      </g>
      {/* O mar sobe e cobre o chão de R'lyeh. */}
      <g className="cosmic-flood">
        <path d={WAVE} transform="translate(0 296)" fill="#06120E" opacity={0.85} />
        <path d={WAVE} transform="translate(-24 300)" fill="#0A1A14" opacity={0.7} />
        <path d="M40 302Q200 298 360 302T680 302" fill="none" stroke="#8AB8A0" strokeWidth={0.6} opacity={0.4} />
        {FLOATING.map(([p, len, turn], k) => (
          <g key={k} className={STILL ? undefined : 'cosmic-bob'} style={vars({ '--d': `${-k * 0.9}s` })}>
            <Severed at={p} len={len} w={2.6} turn={turn} seed={16300 + k} n={n} s={4} />
          </g>
        ))}
        {!STILL && BUBBLES.map(([x, d, r], k) => <circle key={k} className="cosmic-bubble" cx={x} cy={326} r={r} fill="none" stroke="#9AC8B0" strokeWidth={0.5} opacity={0.6} style={vars({ '--d': `${num(-d)}s` })} />)}
      </g>
    </svg>
  )
}

// O sopro, nos tons do icor: o miasma verde, o violeta das estrelas e a luz branca do vazio, do de fora para o miolo.
const BREATH = [
  [['#8AB860', '#3E5A2A', '#142010'], ['#D8F2B8', ICHORS[0].life, '#3E5A2A'], ['#FFFFFF', ICHORS[0].core, ICHORS[0].life]],
  [['#A890D8', '#4A3070', '#180C28'], ['#EEE4FF', ICHORS[1].life, '#4A3070'], ['#FFFFFF', ICHORS[1].core, ICHORS[1].life]],
  [['#9AA4C8', '#2A3050', '#05070F'], ['#F0F4FF', ICHORS[2].life, '#2A3050'], ['#FFFFFF', ICHORS[2].core, ICHORS[2].life]],
]

const lookOf = (n: number, wake = false): DragonLook => {
  const ink = ichor(n)
  return {
    ...DRAGON,
    name: 'Dragão cósmico',
    // Mole, de polvo: a passada é baixa e escorregada, e os dedos assentam devagar, como ventosas.
    step: { lift: 7, push: 0.4, reach: 1.1, toe: { settle: 1.6 } },
    skin: SKIN,
    far: FAR,
    belly: BELLY,
    membrane: ['#141A2C', '#131828', '#121624', '#10131E', '#0C0E16'],
    farMembrane: ['#0A0E18', '#090D16', '#080C14', '#070A10', '#05070C'],
    eye: [ink.core, ink.life, ink.deep],
    fire: BREATH[ICHORS.indexOf(ink)],
    ember: [ink.core, ink.life, ink.deep],
    light: '#C8E8B0',
    hornless: true,
    nod: 2.4,
    // A asa de lá cai na faixa 2 (degrau 12) e a cauda na 3 (18), quando ele passa a se arrastar.
    detach: { farWing: 2, tail: 3 },
    crawl: 3,
    defs: <Defs n={n} />,
    scene: (s, speed) => <Rlyeh s={s} speed={speed} n={n} wake={wake} />,
    mouth: (s, jaw) => <MouthCorner jaw={jaw} skin={SKIN[s]} field={SCALES.head} flesh={LIP_FLESH[s]} ink={INK} shine={SLIME_LIT} wet={ink.life} />,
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

// --- A isca: o ídolo no pântano ---

/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): o pântano ao sul de Nova Orleans, numa noite de
 * novembro, quando o inspetor Legrasse deu com o culto. Ciprestes de barba-de-velho em água preta, e no meio, numa ilha
 * de lama, o anel de fogueiras em volta do monólito de granito com o ídolo em cima: a coisa de pedra verde-negra, de
 * pintas douradas, agachada num pedestal coberto de letras que ninguém lê, os joelhos para cima, as patas da frente
 * abraçando os joelhos, a cabeça de polvo curvada até os tentáculos do rosto roçarem as patas, as asas estreitas
 * dobradas para trás até a borda do bloco e as garras de trás agarradas na beira da frente. O ídolo é ele, adormecido.
 * Cada golpe é uma fase:
 *  0. a dança: os cultistas pulam em volta das fogueiras, as faíscas sobem, o ídolo está apagado na pedra;
 *  1. os olhos do ídolo acendem verdes, o fogo pega o verde no miolo, as lanternas da polícia aparecem entre as
 *     árvores, fogos-fátuos vagam sobre a água e o monólito racha;
 *  2. as estrelas se alinham em fila sobre o ídolo e a luz delas desce nele, os cultistas se prostram, os tentáculos
 *     do ídolo se mexem, as rachaduras do monólito brilham, pontas de tentáculo saem da água e tudo treme.
 * Ao sair da isca (wake), em WAKE_MS:
 *  1. os olhos do ídolo dão um clarão, o monólito se abre e tudo treme (0–0,8 s);
 *  2. o ídolo estoura em lascas num clarão verde, e o sonho rasga: fendas de vazio se abrem no ar (0,8–1,6 s);
 *  3. o pântano se apaga e por trás dele aparece R'lyeh, já de porta aberta (Rlyeh, wake), enquanto o corpo dele
 *     escorre do lugar do ídolo, inchando e se esticando até o tamanho dele (cosmic-ooze, 1–3,4 s);
 *  4. o urro: ele ergue a cabeça, abre as asas e solta da cabeça os anéis do chamado (3,6–5,2 s).
 * Curado de volta (sleep), o pântano volta e o cobre.
 */
const WAKE_MS = 5200
type Entry = 'still' | 'wake' | 'sleep'
const AXIS = 380
const MIRROR = `matrix(-1 0 0 1 ${2 * AXIS} 0)`
// O ídolo: o centro, de onde o corpo escorre no despertar, e a cabeça, de onde sai o clarão.
const IDOL: Pt = [AXIS, 146]
const IDOL_HEAD: Pt = [AXIS, 104]
const ROAR = 3.6
// Onde fica o rosto dele já de pé (na tela), de onde saem os anéis do urro.
const ROAR_AT: Pt = [FACE_AT[0] - 24, FACE_AT[1]]
const STAGE = vars({ '--ox': `${IDOL[0]}px`, '--oy': `${IDOL[1]}px`, '--roar': `${ROAR}s`, '--wake': `${WAKE_MS}ms` })

/*
 * Ciprestes do pântano: o tronco de base alargada em contrafortes, a copa achatada em tufos e a barba-de-velho pendendo
 * dos galhos em fios que balançam (bayou-moss); x, a base na água, a altura, a meia-largura do tronco e a semente.
 */
type Cypress = [number, number, number, number, number]
const CYPRESS: Cypress[] = [[34, 268, 210, 9, 1], [118, 252, 170, 6, 2], [196, 236, 130, 4, 3], [566, 238, 136, 4.4, 4], [640, 260, 196, 8, 5], [258, 222, 92, 2.6, 6], [500, 222, 96, 2.8, 7]]
const trunk = ([x, base, h, w]: Cypress) =>
  `M${num(x - w * 2.6)} ${base}Q${num(x - w * 0.8)} ${num(base - h * 0.12)} ${num(x - w * 0.7)} ${num(base - h * 0.4)}L${num(x - w * 0.4)} ${num(base - h)}L${num(x + w * 0.4)} ${num(base - h)}L${num(x + w * 0.7)} ${num(base - h * 0.4)}Q${num(x + w * 0.8)} ${num(base - h * 0.12)} ${num(x + w * 2.6)} ${base}Q${x} ${num(base - 4)} ${num(x - w * 2.6)} ${base}Z`
const crown = ([x, base, h, w, seed]: Cypress) => [0, 1, 2, 3, 4].map((k) => blob([x + (k - 2) * w * 4 + (noise(seed * 9 + k) - 0.5) * w * 2, base - h + (k % 2 ? 6 : -2) * (w / 5)], w * 3.4, w * 1.4, seed * 20 + k, 0.5)).join('')
const branches = ([x, base, h, w]: Cypress) => `M${x} ${num(base - h * 0.78)}l${num(-w * 6)} ${num(-w * 2.4)}M${x} ${num(base - h * 0.66)}l${num(w * 5.6)} ${num(-w * 2)}M${x} ${num(base - h * 0.9)}l${num(-w * 4)} ${num(-w * 3)}`
const moss = ([x, base, h, w, seed]: Cypress) => Array.from({ length: 7 }, (_, k): [Pt, number] => [[x + (noise(seed * 31 + k) - 0.5) * w * 14, base - h + w * 1.2 + (noise(seed * 37 + k) - 0.2) * h * 0.24], 10 + noise(seed * 41 + k) * h * 0.18])
const KNEES: Pt[] = [[70, 276], [84, 280], [150, 262], [226, 246], [526, 248], [602, 270], [616, 266], [660, 290]]

// As fogueiras em anel em volta do monólito: ângulo no anel e tamanho; as de trás (seno negativo) ficam atrás dele.
const RING: [number, number, number] = [AXIS, 280, 176]
const FIRES = [-2.6, -1.95, -1.2, -0.55, 0.15, 0.9, 1.6, 2.3, 2.95].map((a, k) => ({ at: [RING[0] + Math.cos(a) * RING[2], RING[1] + Math.sin(a) * 22] as Pt, size: 0.75 + Math.sin(a) * 0.25 + (Math.sin(a) > 0 ? 0.1 : 0), back: Math.sin(a) < 0, k }))
// Cultistas: o lugar (pés), a escala e se estão atrás das fogueiras.
const CULTISTS = [-2.9, -2.3, -1.6, -1, -0.3, 0.45, 1.25, 1.9, 2.6].map((a, k) => ({ at: [RING[0] + Math.cos(a) * (RING[2] - 26), RING[1] + 2 + Math.sin(a) * 16] as Pt, size: 0.62 + Math.sin(a) * 0.2, back: Math.sin(a) < 0, k }))
const FRONT_CULTISTS: { at: Pt; size: number; k: number }[] = [{ at: [90, 330], size: 1.9, k: 20 }, { at: [600, 334], size: 2.1, k: 21 }, { at: [250, 330], size: 1.5, k: 22 }]
const LANTERNS: Pt[] = [[52, 196], [132, 204], [176, 190], [612, 200]]
const WISPS: [Pt, number][] = [[[150, 268], 0], [[560, 262], 1.4], [[260, 300], 2.6], [[470, 296], 0.8], [[640, 286], 2]]
// As estrelas que se alinham em fila sobre o ídolo, de onde estavam (dx, dy) até a fila.
const ALIGNED: [Pt, Pt][] = [[[AXIS, 12], [-120, 20]], [[AXIS, 26], [90, -6]], [[AXIS, 40], [-60, 34]], [[AXIS, 54], [150, 14]], [[AXIS, 68], [-170, -20]]]
const SKY_STARS = Array.from({ length: 46 }, (_, k): [number, number, number] => [noise(k + 15000) * 680, noise(k + 15010) * 150, 0.3 + noise(k + 15020) * 0.7])
// Jacarés de olho de fora na água, com o fogo brilhando nos olhos; afundam quando as estrelas se alinham.
// O canto do culto: as letras da reza subindo dos cultistas para o ídolo, e as que já chegaram se apagando nele.
const CHANT = CULTISTS.filter(({ back }) => !back).map(({ at: [x, y] }, k) => ({ glyph: glyphs(x - 6, x + 6, y - 40, 3, 16700 + k * 9), dx: AXIS - x, dy: IDOL[1] - y + 40, d: k * 0.7 }))
const GATORS: Pt[] = [[112, 300], [524, 312], [646, 322]]
// O tambor do culto, na beira da ilha, e quem o bate.
const DRUM: Pt = [316, 310]
// Juncos e taboas na beira, à frente de tudo, balançando; e os vaga-lumes, que somem quando o ídolo acorda.
const REEDS: [number, number, number][] = [[8, 330, 60], [20, 330, 74], [30, 330, 52], [640, 330, 66], [654, 330, 80], [668, 330, 58], [470, 330, 40], [486, 330, 48]]
const FIREFLIES: [Pt, number][] = Array.from({ length: 10 }, (_, k): [Pt, number] => [[40 + noise(k + 16400) * 600, 180 + noise(k + 16410) * 100], noise(k + 16420) * 5])
// A garça que levanta voo do galho quando o ídolo abre os olhos; e as bolhas do gás do pântano subindo na água.
const HERON: Pt = [196, 108]
const MARSH_GAS: [number, number, number][] = [[60, 300, 0], [180, 290, 1.1], [280, 318, 2.3], [520, 296, 0.6], [600, 312, 1.7], [430, 326, 2.9]]
// Na fase 2, a água atrás da ilha incha num domo, com os anéis correndo: algo enorme se mexe embaixo.
const SWELL: Pt = [560, 232]
const SHOOTS: [number, number, number][] = [[86, 316, 28], [208, 322, 36], [548, 320, 30], [632, 314, 24]]
// O monólito e o pedestal.
const MONOLITH = `M${AXIS - 40} 292L${AXIS - 33} 200L${AXIS + 33} 200L${AXIS + 40} 292Z`
const PEDESTAL = `M${AXIS - 44} 186H${AXIS + 44}V202H${AXIS - 44}Z`
const CRACKS = [crack([AXIS - 10, 204], [AXIS - 22, 286], 7, 5, 15100), crack([AXIS + 14, 206], [AXIS + 30, 270], 6, 4, 15110)].join('')
const CRACKS_WIDE = [crack([AXIS, 202], [AXIS + 4, 290], 8, 6, 15120), crack([AXIS - 30, 230], [AXIS - 6, 252], 4, 3, 15130), crack([AXIS + 34, 240], [AXIS + 10, 262], 4, 3, 15140)].join('')

// O ídolo (metade esquerda; a direita é o espelho): asa, coxa com o joelho erguido, canela, pé de garras na beira, braço e pata abraçando o joelho.
const IDOL_WING = `M${AXIS - 18} 124Q${AXIS - 40} 98 ${AXIS - 60} 86Q${AXIS - 68} 92 ${AXIS - 64} 106Q${AXIS - 56} 150 ${AXIS - 42} 186Q${AXIS - 32} 160 ${AXIS - 24} 136Z`
const IDOL_WING_RIBS = `M${AXIS - 60} 88Q${AXIS - 50} 130 ${AXIS - 42} 184M${AXIS - 60} 88Q${AXIS - 42} 120 ${AXIS - 30} 150M${AXIS - 60} 88Q${AXIS - 58} 140 ${AXIS - 50} 176`
const IDOL_BODY = `M${AXIS} 110C${AXIS - 30} 110 ${AXIS - 40} 140 ${AXIS - 36} 164C${AXIS - 32} 182 ${AXIS - 16} 188 ${AXIS} 188C${AXIS + 16} 188 ${AXIS + 32} 182 ${AXIS + 36} 164C${AXIS + 40} 140 ${AXIS + 30} 110 ${AXIS} 110Z`
const IDOL_THIGH = `M${AXIS - 10} 176Q${AXIS - 34} 172 ${AXIS - 38} 150Q${AXIS - 36} 138 ${AXIS - 24} 140Q${AXIS - 12} 150 ${AXIS - 8} 168Z`
const IDOL_SHIN = `M${AXIS - 36} 150Q${AXIS - 42} 168 ${AXIS - 34} 186L${AXIS - 22} 186Q${AXIS - 26} 166 ${AXIS - 24} 148Z`
const IDOL_CLAWS = [0, 1, 2].map((k) => `M${AXIS - 36 + k * 5} 186q-1 6 1 12q1.4 -6 2.4 -12Z`).join('')
const IDOL_ARM = `M${AXIS - 22} 124Q${AXIS - 36} 132 ${AXIS - 38} 146Q${AXIS - 32} 150 ${AXIS - 26} 146Q${AXIS - 24} 136 ${AXIS - 16} 130Z`
const IDOL_PAW = `M${AXIS - 40} 144Q${AXIS - 34} 138 ${AXIS - 22} 142Q${AXIS - 18} 148 ${AXIS - 24} 152Q${AXIS - 34} 154 ${AXIS - 40} 150Z`
const IDOL_FINGERS = [0, 1, 2].map((k) => `M${AXIS - 37 + k * 5} 150q1 3 3 3`).join('')
const IDOL_MANTLE = `M${AXIS - 20} 116C${AXIS - 26} 94 ${AXIS - 14} 80 ${AXIS} 80C${AXIS + 14} 80 ${AXIS + 26} 94 ${AXIS + 20} 116C${AXIS + 10} 112 ${AXIS - 10} 112 ${AXIS - 20} 116Z`
const IDOL_FEELERS: Feeler[] = [-12, -7, -2.5, 2.5, 7, 12].map((dx, k) => ({ root: [AXIS + dx, 115], deg: 90 + dx * 1.6, len: 26 + (2.5 - Math.abs(dx) / 5) * 4, w: 2.6, segs: 4, curl: 8, side: dx < 0 ? 1 : -1, seed: 15200 + k }))
const STONE = '#1C2A1C'
const STONE_LIT = '#3A4A30'
const IDOL_FLECKS = flecks(AXIS - 60, 80, AXIS + 60, 188, 70, 15300)

// Lascas do ídolo e do monólito voando no despertar: de onde (relativo ao ídolo), para onde, o giro, o tamanho e o atraso.
const SHARDS = Array.from({ length: 40 }, (_, k) => {
  const a = noise(k + 15400) * Math.PI * 2
  const r = 60 + noise(k + 15410) * 220
  return { p: add(IDOL, [(noise(k + 15420) - 0.5) * 70, (noise(k + 15430) - 0.5) * 90]), dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.7 - 40, turn: (noise(k + 15440) - 0.5) * 720, size: 2 + noise(k + 15450) * 4, d: 0.8 + noise(k + 15460) * 0.2 }
})
// Para onde vão os fios de muco do ídolo: os pontos do corpo dele já de pé (na tela).
const TETHERS: Pt[] = [[226, 120], [330, 206], [420, 190], [486, 232], [560, 268]]
// O muco que o ídolo espirra ao estourar, grudando no ar e escorrendo: o lugar, o tamanho e quando.
const SPLATS = Array.from({ length: 12 }, (_, k): [Pt, number, number] => [add(IDOL, [(noise(k + 16520) - 0.5) * 240, (noise(k + 16530) - 0.5) * 160]), 3 + noise(k + 16540) * 6, 0.9 + noise(k + 16550) * 0.3])
// As fendas do sonho rasgando o pântano: o centro, o comprimento, a abertura, o giro e quando abrem.
const TEARS: [Pt, number, number, number, number][] = [[[140, 110], 120, 16, -24, 1], [[560, 90], 140, 20, 18, 1.1], [[300, 60], 90, 12, 8, 1.25], [[480, 200], 110, 14, -10, 1.35], [[220, 230], 80, 10, 30, 1.45]]

function CypressArt({ tree, back }: { tree: Cypress; back?: boolean }) {
  const def = useDef()
  const [x, base, , w] = tree
  return (
    <g opacity={back ? 0.7 : 1}>
      <path d={trunk(tree)} fill={def.url('bayou-bark')} stroke="#020403" strokeWidth={0.6} />
      <path d={`M${num(x - w * 0.3)} ${num(base - 6)}L${num(x - w * 0.2)} ${num(base - tree[2] * 0.9)}`} stroke="#3A3A2A" strokeWidth={0.6} opacity={0.4} />
      <path d={branches(tree)} fill="none" stroke="#0A0C08" strokeWidth={w * 0.4} strokeLinecap="round" />
      <path d={crown(tree)} fill="#0C140C" />
      <path d={crown(tree)} fill={def.url('bayou-leaf')} />
      {moss(tree).map(([p, len], k) => (
        <g key={k} className={STILL ? undefined : 'bayou-moss'} style={vars({ transformOrigin: origin(p), '--d': `${num(-noise(tree[4] * 50 + k) * 4)}s` })}>
          <path d={`M${pt(p)}q-2 ${num(len * 0.4)} 1 ${num(len * 0.7)}q2 ${num(len * 0.2)} -1 ${num(len * 0.3)}M${num(p[0] + 2)} ${p[1]}q2 ${num(len * 0.3)} -1 ${num(len * 0.55)}`} fill="none" stroke="#4A5A3E" strokeWidth={0.9} opacity={0.75} />
        </g>
      ))}
    </g>
  )
}

function Fire({ at: [x, y], size, k, phase }: { at: Pt; size: number; k: number; phase: number }) {
  const def = useDef()
  const s = size
  const tongue = (h: number, w: number, lean: number) => `M${num(x - w)} ${y}Q${num(x - w * 1.1)} ${num(y - h * 0.5)} ${num(x + lean)} ${num(y - h)}Q${num(x + w * 0.9)} ${num(y - h * 0.45)} ${num(x + w)} ${y}Z`
  const flick = (j: number) => vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(k * 7 + j) * 0.8)}s`, '--t': `${num(0.5 + noise(k * 7 + j + 3) * 0.4)}s` })
  return (
    <g>
      <ellipse className={STILL ? undefined : 'bayou-glow'} cx={x} cy={y - 8 * s} rx={46 * s} ry={30 * s} fill={def.url('bayou-fireglow')} style={vars({ '--d': `${num(-k * 0.3)}s` })} />
      <path d={`M${num(x - 9 * s)} ${num(y + 1)}l${num(18 * s)} ${num(-4 * s)}M${num(x - 8 * s)} ${num(y - 3 * s)}l${num(16 * s)} ${num(4 * s)}`} stroke="#1A0E06" strokeWidth={2.4 * s} strokeLinecap="round" />
      <g className={STILL ? undefined : 'bayou-flame'} style={flick(0)}>
        <path d={tongue(30 * s, 8 * s, -3 * s)} fill="#C8401A" opacity={0.9} />
      </g>
      <g className={STILL ? undefined : 'bayou-flame'} style={flick(1)}>
        <path d={tongue(22 * s, 6 * s, 2 * s)} fill="#FF9A2A" />
      </g>
      <g className={STILL ? undefined : 'bayou-flame'} style={flick(2)}>
        <path d={tongue(13 * s, 3.6 * s, -1 * s)} fill="#FFE8A0" />
      </g>
      {/* Do despertar do ídolo em diante, o fogo pega o verde por dentro. */}
      {phase > 0 && (
        <g className={STILL ? undefined : 'bayou-flame'} style={flick(3)} opacity={phase === 1 ? 0.55 : 0.9}>
          <path d={tongue(20 * s, 4.4 * s, 1 * s)} fill={ICHORS[0].life} />
          <path d={tongue(10 * s, 2.2 * s, 0)} fill={ICHORS[0].core} />
        </g>
      )}
      {!STILL && [0, 1, 2].map((j) => (
        <circle key={j} className="bayou-ember" cx={x} cy={y - 14 * s} r={0.8} fill={phase === 2 && j === 1 ? ICHORS[0].core : '#FFD27A'}
          style={vars({ '--d': `${num(-noise(k * 11 + j) * 2.4)}s`, '--dx': `${num((noise(k * 11 + j + 5) - 0.5) * 30)}px` })} />
      ))}
      {!STILL && <circle className="bayou-smoke" cx={x} cy={y - 26 * s} r={6 * s} fill="#2A2A24" opacity={0.35} style={vars({ '--d': `${num(-k * 0.7)}s` })} />}
    </g>
  )
}

// Cultista: a silhueta dançando, de braços erguidos (k par) ou um erguido e o outro aberto, ou prostrado na fase 2; o
// contorno do lado do fogo aceso.
function Cultist({ at: [x, y], size, k, phase, rim = true }: { at: Pt; size: number; k: number; phase: number; rim?: boolean }) {
  const dancer = k % 2
    ? 'M-3 -32L3 -32L4 -18L7 0L4 0L0 -13L-3 0L-6 0L-4 -18ZM-3 -30L-10 -42L-8.4 -43L-1.5 -32ZM3 -30L12 -26L12 -24.4L2 -27Z'
    : 'M-3 -32L3 -32L4 -18L6 0L3 0L0 -14L-3 0L-6 0L-4 -18ZM-3 -30L-9 -42L-7.4 -43L-1.5 -32ZM3 -30L9 -42L7.4 -43L1.5 -32Z'
  const bowed = 'M-8 0L8 0L7 -7Q0 -14 -7 -9ZM-7 -6L-17 -2L-17 0L-7 -2Z'
  const down = phase === 2
  return (
    <g className="bayou-cultist" transform={`translate(${num(x)} ${num(y)}) scale(${num(size)})`} style={vars({ '--dx': x < AXIS ? '-280px' : '280px', '--d': `${num(noise(k + 15510) * 0.4)}s` })}>
      <g className={STILL || down ? undefined : 'bayou-dance'} style={vars({ '--d': `${num(-noise(k + 15500) * 1.2)}s`, '--a': `${k % 2 ? 6 : -6}deg` })}>
        <ellipse cx={0} cy={0.5} rx={8} ry={1.6} fill="#000000" opacity={0.4} />
        <path d={down ? bowed : dancer} fill="#060504" />
        <circle cx={down ? -9 : 0} cy={down ? -6 : -36} r={3.2} fill="#060504" />
        {rim && <path d={down ? 'M7 -7Q0 -14 -7 -9' : 'M3 -32L4 -18L7 0'} fill="none" stroke="#FF8A3A" strokeWidth={0.6} opacity={0.6} />}
        {/* Um em cada três leva uma tocha no braço erguido; prostrado, ela fica no chão à frente. */}
        {k % 3 === 0 && (
          <g transform={down ? 'translate(-26 -2) rotate(-80)' : 'translate(-9 -42) rotate(-28)'}>
            <path d="M0 0V12" stroke="#1A0E06" strokeWidth={1.4} strokeLinecap="round" />
            <g className={STILL ? undefined : 'bayou-flame'} style={vars({ transformOrigin: '0px 0px', '--d': `${num(-noise(k + 15520))}s`, '--t': '0.6s' })}>
              <path d="M-2.4 0Q-2.8 -5 0 -9Q2.6 -5 2.4 0Z" fill="#FF9A2A" />
              <path d="M-1.2 0Q-1.2 -3 0 -5Q1.2 -3 1.2 0Z" fill={phase ? ICHORS[0].life : '#FFE8A0'} />
            </g>
          </g>
        )}
      </g>
    </g>
  )
}

// O ídolo, de pedra; lit acende os olhos (fase 1 em diante), stir mexe os tentáculos do rosto (fase 2).
function Idol({ lit, stir }: { lit: boolean; stir: boolean }) {
  const def = useDef()
  const half = (
    <g>
      <path d={IDOL_THIGH} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.7} />
      <path d={IDOL_SHIN} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.7} />
      <path d={IDOL_CLAWS} fill={STONE_LIT} stroke="#020403" strokeWidth={0.4} />
      <path d={IDOL_ARM} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.6} />
      <path d={IDOL_PAW} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.6} />
      <path d={IDOL_FINGERS} fill="none" stroke="#020403" strokeWidth={0.6} />
      <path d={`M${AXIS - 36} 152Q${AXIS - 40} 166 ${AXIS - 33} 184`} fill="none" stroke="#FF9A4A" strokeWidth={0.6} opacity={0.35} />
    </g>
  )
  const wing = (
    <g>
      <path d={IDOL_WING} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.7} />
      <path d={IDOL_WING_RIBS} fill="none" stroke="#020403" strokeWidth={0.8} opacity={0.7} />
    </g>
  )
  return (
    <g>
      {wing}
      <g transform={MIRROR}>{wing}</g>
      <path d={IDOL_BODY} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.8} />
      <path d={`M${AXIS - 18} 130Q${AXIS} 138 ${AXIS + 18} 130M${AXIS - 22} 146Q${AXIS} 154 ${AXIS + 22} 146M${AXIS - 24} 162Q${AXIS} 170 ${AXIS + 24} 162`} fill="none" stroke="#020403" strokeWidth={0.7} opacity={0.5} />
      {half}
      <g transform={MIRROR}>{half}</g>
      <path d={IDOL_MANTLE} fill={def.url('bayou-stone')} stroke="#020403" strokeWidth={0.8} />
      <path d={`M${AXIS - 14} 96Q${AXIS} 86 ${AXIS + 14} 96M${AXIS - 18} 106Q${AXIS} 98 ${AXIS + 18} 106`} fill="none" stroke="#020403" strokeWidth={0.6} opacity={0.5} />
      {/* O volume: a sombra que o manto joga no rosto, o brilho do topo e os lados escurecendo, como pedra polida. */}
      <path d={`M${AXIS - 20} 116C${AXIS - 10} 112 ${AXIS + 10} 112 ${AXIS + 20} 116Q${AXIS + 16} 124 ${AXIS} 124Q${AXIS - 16} 124 ${AXIS - 20} 116Z`} fill="#020403" opacity={0.5} />
      <path d={`M${AXIS - 23} 108Q${AXIS - 18} 101 ${AXIS - 10} 103Q${AXIS - 13} 108 ${AXIS - 23} 108ZM${AXIS + 23} 108Q${AXIS + 18} 101 ${AXIS + 10} 103Q${AXIS + 13} 108 ${AXIS + 23} 108Z`} fill="#020403" opacity={0.55} />
      <g clipPath={def.url('bayou-idol-clip')}>
        <ellipse cx={AXIS - 8} cy={88} rx={9} ry={5} fill={STONE_LIT} opacity={0.6} />
        <ellipse cx={AXIS - 10} cy={124} rx={12} ry={6} fill={STONE_LIT} opacity={0.35} />
        <path d={`M${AXIS - 70} 80V200H${AXIS - 26}Q${AXIS - 34} 140 ${AXIS - 22} 80ZM${AXIS + 70} 80V200H${AXIS + 26}Q${AXIS + 34} 140 ${AXIS + 22} 80Z`} fill="#020403" opacity={0.3} />
        <path d={IDOL_FLECKS} fill={GOLD} opacity={0.75} />
        {!STILL && <path className="bayou-glint" d={IDOL_FLECKS} fill="#FFF0B0" />}
      </g>
      <Feelers list={IDOL_FEELERS} n={0} s={0} skin={STONE} belly={STONE_LIT} calm={!stir} />
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={AXIS + side * 8} cy={110} rx={3.4} ry={2.4} fill="#020403" />
          {lit && (
            <g>
              <circle className={STILL ? undefined : 'bayou-stare'} cx={AXIS + side * 8} cy={110} r={9} fill={def.url('bayou-eye')} />
              <rect x={AXIS + side * 8 - 2.6} y={109.4} width={5.2} height={1.2} rx={0.6} fill={ICHORS[0].core} />
            </g>
          )}
        </g>
      ))}
    </g>
  )
}

function BayouDefs() {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('bayou-sky')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#020404" />
        <stop offset=".55" stopColor="#06100C" />
        <stop offset="1" stopColor="#1A1A10" />
      </linearGradient>
      <linearGradient id={def.id('bayou-water')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0A120C" />
        <stop offset=".5" stopColor="#050A08" />
        <stop offset="1" stopColor="#020403" />
      </linearGradient>
      <linearGradient id={def.id('bayou-mud')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A2A18" />
        <stop offset=".4" stopColor="#1E160C" />
        <stop offset="1" stopColor="#080604" />
      </linearGradient>
      <linearGradient id={def.id('bayou-bark')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#040604" />
        <stop offset=".4" stopColor="#1E1C14" />
        <stop offset="1" stopColor="#060806" />
      </linearGradient>
      <linearGradient id={def.id('bayou-leaf')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3A22" stopOpacity={0.5} />
        <stop offset="1" stopColor="#000000" stopOpacity={0} />
      </linearGradient>
      <clipPath id={def.id('bayou-idol-clip')}>
        {[IDOL_BODY, IDOL_MANTLE].map((d) => <path key={d} d={d} />)}
        {[IDOL_WING, IDOL_THIGH, IDOL_ARM, IDOL_PAW].map((d) => [<path key={d} d={d} />, <path key={`m${d}`} d={d} transform={MIRROR} />])}
      </clipPath>
      <linearGradient id={def.id('bayou-stone')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3A28" />
        <stop offset=".5" stopColor={STONE} />
        <stop offset=".85" stopColor="#1A1810" />
        <stop offset="1" stopColor="#4A2A14" />
      </linearGradient>
      <linearGradient id={def.id('bayou-granite')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4A3A2A" />
        <stop offset=".35" stopColor="#2A2A24" />
        <stop offset=".7" stopColor="#1A1C18" />
        <stop offset="1" stopColor="#3A2A1A" />
      </linearGradient>
      <radialGradient id={def.id('bayou-fireglow')}>
        <stop offset="0" stopColor="#FF9A3A" stopOpacity={0.55} />
        <stop offset=".45" stopColor="#C8501A" stopOpacity={0.2} />
        <stop offset="1" stopColor="#C8501A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bayou-eye')}>
        <stop offset="0" stopColor={ICHORS[0].core} stopOpacity={0.95} />
        <stop offset=".3" stopColor={ICHORS[0].life} stopOpacity={0.55} />
        <stop offset="1" stopColor={ICHORS[0].life} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('bayou-lantern')}>
        <stop offset="0" stopColor="#FFF2B0" stopOpacity={0.9} />
        <stop offset=".3" stopColor="#FFC24A" stopOpacity={0.35} />
        <stop offset="1" stopColor="#FFC24A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('bayou-beam')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.6} />
        <stop offset=".6" stopColor={ICHORS[0].life} stopOpacity={0.25} />
        <stop offset="1" stopColor={ICHORS[0].life} stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('bayou-flash')}>
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".3" stopColor={ICHORS[0].life} stopOpacity={0.8} />
        <stop offset="1" stopColor={ICHORS[0].deep} stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('bayou-fog')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6A7A66" stopOpacity={0} />
        <stop offset=".5" stopColor="#6A7A66" stopOpacity={0.22} />
        <stop offset="1" stopColor="#6A7A66" stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}

const TREELINE = `M0 214${samples(34).map((u, k) => `L${num(u * 680)} ${num(214 - 26 - noise(k + 15600) * 40 - (k % 3 === 0 ? 14 : 0))}`).join('')}L680 214Z`
const ISLAND = `M150 300Q196 262 ${AXIS} 258Q564 262 610 300Q560 318 ${AXIS} 321Q200 318 150 300Z`
const RIPPLES = Array.from({ length: 18 }, (_, k): [number, number, number] => [noise(k + 15700) * 680, 222 + noise(k + 15710) * 104, 10 + noise(k + 15720) * 30])
const MONOLITH_GLYPHS = [214, 228, 242, 256, 270, 284].map((y, k) => glyphs(AXIS - 28, AXIS + 28, y, 4, 15800 + k * 20)).join('')
const PEDESTAL_GLYPHS = glyphs(AXIS - 41, AXIS + 41, 198, 5, 15900)

function Bayou({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const scope = useScope()
  const def = scoped(scope)
  const label = ['com os cultistas dançando em volta do ídolo adormecido', 'com os olhos do ídolo acendendo e a polícia chegando', 'com as estrelas alinhadas sobre o ídolo e os cultistas prostrados'][phase]
  const waking = entry === 'wake'
  const stir = phase === 2 || waking
  return (
    <DefsScope.Provider value={scope}>
      <svg className={`dragon bayou bayou-${entry} phase-${phase}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão cósmico adormecido no ídolo de pedra do pântano, ${label}, com ${hp} de ${max} pontos de vida`}>
        <BayouDefs />
        <Defs />
        <g className="bayou-fade">
          <g className={waking ? 'bayou-quake hard' : phase === 2 ? 'bayou-quake' : undefined}>
            <rect width={680} height={330} fill={def.url('bayou-sky')} />
            {SKY_STARS.map(([x, y, r], k) => <circle key={k} className={STILL ? undefined : 'cosmic-twinkle'} cx={num(x)} cy={num(y)} r={num(r)} fill="#E8ECD8" opacity={0.7} style={vars({ '--d': `${num(-noise(k + 15030) * 4)}s` })} />)}
            <circle cx={596} cy={50} r={30} fill="#9AA890" opacity={0.08} />
            <circle cx={596} cy={50} r={13} fill="#C8C8A4" opacity={0.8} />
            <circle cx={601} cy={47} r={12} fill="#06100C" opacity={0.85} />
            {phase === 2 && (
              <g>
                <path className={STILL ? undefined : 'bayou-beam'} d={`M${AXIS - 4} 8L${AXIS + 4} 8L${AXIS + 30} 200L${AXIS - 30} 200Z`} fill={def.url('bayou-beam')} />
                {ALIGNED.map(([[x, y], [dx, dy]], k) => (
                  <g key={k} className={STILL ? undefined : 'bayou-gather'} style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--d': `${num(k * 0.15)}s` })}>
                    <circle cx={x} cy={y} r={5} fill={def.url('bayou-eye')} />
                    <path d={`M${x} ${y - 4}L${x + 0.8} ${y - 0.8}L${x + 4} ${y}L${x + 0.8} ${y + 0.8}L${x} ${y + 4}L${x - 0.8} ${y + 0.8}L${x - 4} ${y}L${x - 0.8} ${y - 0.8}Z`} fill="#FFFFFF" />
                  </g>
                ))}
              </g>
            )}
            <path d={TREELINE} fill="#040806" />
            {CYPRESS.slice(5).map((tree, k) => <CypressArt key={k} tree={tree} back />)}
            <rect y={212} width={680} height={118} fill={def.url('bayou-water')} />
            {RIPPLES.map(([x, y, w], k) => (
              <path key={k} className={STILL ? undefined : 'bayou-ripple'} d={`M${num(x - w / 2)} ${num(y)}h${num(w)}`} stroke="#3A4A3A" strokeWidth={0.6} opacity={0.4} style={vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(k + 15730) * 3)}s` })} />
            ))}
            {stir && (
              <g>
                <ellipse className={STILL ? undefined : 'bayou-swell'} cx={SWELL[0]} cy={SWELL[1]} rx={60} ry={7} fill="#0E1A12" stroke="#3A4A3A" strokeWidth={0.6} style={vars({ transformOrigin: origin(SWELL) })} />
                {[0, 1, 2].map((k) => (
                  <ellipse key={k} className={STILL ? undefined : 'bayou-wave'} cx={SWELL[0]} cy={SWELL[1]} rx={64} ry={8} fill="none" stroke="#4A5A4A" strokeWidth={0.6}
                    style={vars({ transformOrigin: origin(SWELL), '--d': `${-k * 1.2}s` })} />
                ))}
                <path d={`M${SWELL[0] - 30} ${SWELL[1] - 4}q30 -6 60 0`} fill="none" stroke="#8AA890" strokeWidth={0.5} opacity={0.4} />
              </g>
            )}
            <path d={ISLAND} fill={def.url('bayou-mud')} />
            <path d={`M170 296Q210 268 ${AXIS} 264Q550 268 592 296`} fill="none" stroke="#6A4A26" strokeWidth={1} opacity={0.4} />
            {FIRES.filter(({ back }) => back).map((f) => <Fire key={f.k} {...f} phase={phase} />)}
            {CULTISTS.filter(({ back }) => back).map((c) => <Cultist key={c.k} {...c} phase={phase} />)}
            {/* O monólito de granito, com as letras do culto, e o pedestal do ídolo. */}
            <path d={MONOLITH} fill={def.url('bayou-granite')} stroke="#020403" strokeWidth={0.8} />
            <path d={MONOLITH_GLYPHS} fill="none" stroke="#0A0A08" strokeWidth={0.8} opacity={0.75} />
            <path d={`M${AXIS - 33} 200L${AXIS - 40} 292`} stroke="#FF9A4A" strokeWidth={1.2} opacity={0.3} />
            <path d={`M${AXIS - 36} 260q8 -4 16 2q6 4 14 0`} fill="none" stroke="#2A3A1E" strokeWidth={2.2} opacity={0.7} />
            {phase > 0 && (
              <g className={entry === 'still' ? 'bayou-crack-in' : undefined}>
                <path d={phase === 2 || waking ? `${CRACKS}${CRACKS_WIDE}` : CRACKS} fill="none" stroke="#020403" strokeWidth={2.2} strokeLinejoin="round" />
                <path className={STILL ? undefined : 'cosmic-chroma'} d={phase === 2 || waking ? `${CRACKS}${CRACKS_WIDE}` : CRACKS} fill="none" stroke={ICHORS[0].life} strokeWidth={0.8} opacity={phase === 2 ? 0.9 : 0.4} style={vars({ '--t': '1.4s' })} />
              </g>
            )}
            <path d={PEDESTAL} fill={def.url('bayou-granite')} stroke="#020403" strokeWidth={0.8} />
            <path d={PEDESTAL_GLYPHS} fill="none" stroke="#020403" strokeWidth={0.7} opacity={0.8} />
            <path d={`M${AXIS - 44} 186H${AXIS + 44}`} stroke="#8A6A40" strokeWidth={0.6} opacity={0.5} />
            <g className="bayou-idol">
              <Idol lit={phase > 0 || waking} stir={stir} />
            </g>
            {FIRES.filter(({ back }) => !back).map((f) => (
              <g key={f.k}>
                <path className={STILL ? undefined : 'bayou-ripple'} d={[0, 1, 2, 3, 4].map((j) => `M${num(f.at[0] - (6 - j) * f.size + (j % 2) * 1.5)} ${313 + j * 3.4}h${num((12 - j * 2) * f.size)}`).join('')} stroke="#FF8A2A" strokeWidth={1.3} strokeLinecap="round" opacity={0.4} style={vars({ transformOrigin: origin([f.at[0], 312]), '--d': `${num(-f.k * 0.4)}s` })} />
                <Fire {...f} phase={phase} />
              </g>
            ))}
            {CULTISTS.filter(({ back }) => !back).map((c) => <Cultist key={c.k} {...c} phase={phase} />)}
            {!STILL && phase < 2 && CHANT.map(({ glyph, dx, dy, d }, k) => (
              <path key={k} className="bayou-chant" d={glyph} fill="none" stroke={phase ? ICHORS[0].life : '#FFC27A'} strokeWidth={0.7} strokeLinecap="round"
                style={vars({ '--dx': `${num(dx * 0.8)}px`, '--dy': `${num(dy * 0.8)}px`, '--d': `${num(-d)}s` })} />
            ))}
            {/* O tambor: o couro pulsa a cada batida e o braço de quem bate sobe e desce. */}
            <g>
              <path d={`M${DRUM[0] - 6} ${DRUM[1] - 12}V${DRUM[1]}H${DRUM[0] + 6}V${DRUM[1] - 12}Z`} fill="#2A1A0E" stroke="#020403" strokeWidth={0.6} />
              <path d={`M${DRUM[0] - 6} ${DRUM[1] - 9}l12 6M${DRUM[0] + 6} ${DRUM[1] - 9}l-12 6`} stroke="#8A6A40" strokeWidth={0.5} opacity={0.6} />
              <ellipse className={STILL ? undefined : 'bayou-beat'} cx={DRUM[0]} cy={DRUM[1] - 12} rx={6} ry={1.8} fill="#B8946A" stroke="#020403" strokeWidth={0.5} style={vars({ transformOrigin: origin([DRUM[0], DRUM[1] - 12]) })} />
              <path d={`M${DRUM[0] + 10} ${DRUM[1]}q-1 -8 1 -14q4 -2 6 2q1 6 0 12Z`} fill="#060504" />
              <circle cx={DRUM[0] + 13} cy={DRUM[1] - 17} r={2.6} fill="#060504" />
              <g className={STILL ? undefined : 'bayou-drum'} style={vars({ transformOrigin: origin([DRUM[0] + 12, DRUM[1] - 12]) })}>
                <path d={`M${DRUM[0] + 12} ${DRUM[1] - 12}L${DRUM[0] + 3} ${DRUM[1] - 15}`} stroke="#060504" strokeWidth={1.8} strokeLinecap="round" />
              </g>
            </g>
            {phase < 2 && !waking && GATORS.map(([x, y], k) => (
              <g key={k} className={STILL ? undefined : 'bayou-lurk'} style={vars({ '--d': `${-k * 1.3}s` })}>
                <ellipse cx={x} cy={y + 1} rx={18} ry={2.4} fill="none" stroke="#3A4A3A" strokeWidth={0.5} opacity={0.5} />
                <ellipse cx={x} cy={y} rx={16} ry={1.8} fill="#0A0E08" />
                <circle cx={x - 14} cy={y - 0.6} r={1.4} fill="#0A0E08" />
                {[6, 11].map((dx) => (
                  <g key={dx}>
                    <circle cx={x + dx} cy={y - 1.6} r={2} fill="#0A0E08" />
                    <circle cx={x + dx - 0.4} cy={y - 2} r={0.6} fill={phase === 1 ? ICHORS[0].life : '#FFB04A'} />
                  </g>
                ))}
              </g>
            ))}
            {KNEES.map(([x, y], k) => <path key={k} d={`M${x - 4} ${y}Q${x - 2} ${y - 10} ${x} ${y - 12}Q${x + 2} ${y - 10} ${x + 4} ${y}Z`} fill="#0A0C08" stroke="#020403" strokeWidth={0.4} />)}
            {CYPRESS.slice(0, 5).map((tree, k) => <CypressArt key={k} tree={tree} />)}
            {/* A polícia de Legrasse chegando pela água, de lanterna na mão. */}
            {phase > 0 && LANTERNS.map(([x, y], k) => (
              <g key={k}>
                <path d={`M${x + 5} ${y + 30}V${y + 14}Q${x + 6} ${y + 8} ${x + 12} ${y + 8}Q${x + 18} ${y + 8} ${x + 19} ${y + 14}V${y + 30}Z`} fill="#050605" />
                <circle cx={x + 12} cy={y + 4} r={3.4} fill="#050605" />
                <path d={`M${x + 7.6} ${y + 2.4}h8.8l-1.2 -3h-6.4Z`} fill="#050605" />
                <g className={STILL ? undefined : 'bayou-swing'} style={vars({ transformOrigin: origin([x, y - 6]), '--d': `${-k * 0.6}s` })}>
                  <circle cx={x} cy={y + 2} r={18} fill={def.url('bayou-lantern')} />
                  <path d={`M${x} ${y - 6}V${y - 2}`} stroke="#1A1A14" strokeWidth={0.6} />
                  <rect x={x - 2.6} y={y - 2} width={5.2} height={7} rx={1} fill="#FFE08A" stroke="#2A2214" strokeWidth={0.8} />
                </g>
              </g>
            ))}
            {/* A piroga da polícia, encostada na beira, com mais dois homens. */}
            {phase > 0 && (
              <g>
                <path d="M70 246Q110 254 168 246L162 252Q110 258 76 252Z" fill="#120C06" stroke="#020403" strokeWidth={0.6} />
                <path d="M96 246V230q4 -5 8 0V246ZM130 246V232q4 -5 8 0V246Z" fill="#050605" />
                <circle cx={100} cy={225} r={3} fill="#050605" />
                <circle cx={134} cy={227} r={3} fill="#050605" />
                <path d="M118 238L148 226" stroke="#050605" strokeWidth={1.2} />
                <path d="M74 255Q118 262 164 255" fill="none" stroke="#3A4A3A" strokeWidth={0.5} opacity={0.5} />
              </g>
            )}
            {/* Na fase 2 a polícia atira: o clarão de cada cano, entre as lanternas. */}
            {phase === 2 && !STILL && LANTERNS.map(([x, y], k) => (
              <g key={k} className="bayou-shot" style={vars({ '--d': `${num(-noise(k + 16600) * 3)}s`, transformOrigin: origin([x + 22, y + 14]) })}>
                <path d={`M${x + 19} ${y + 14}l10 -2l-3 2l5 1l-5 1l3 2Z`} fill="#FFE8A0" />
                <circle cx={x + 24} cy={y + 14} r={6} fill={def.url('bayou-lantern')} />
              </g>
            ))}
            {phase > 0 && !STILL && WISPS.map(([[x, y], d], k) => <circle key={k} className="bayou-wisp" cx={x} cy={y} r={3} fill={def.url('bayou-eye')} style={vars({ '--d': `${-d}s` })} />)}
            {stir && SHOOTS.map(([x, y, len], k) => (
              <g key={k} className={STILL ? undefined : 'bayou-rise'} style={vars({ '--d': `${num(k * 0.3)}s` })}>
                <ellipse cx={x} cy={y} rx={10} ry={2} fill="none" stroke="#4A5A4A" strokeWidth={0.6} opacity={0.6} />
                <FeelerArt f={{ root: [x, y], deg: -90 + (k - 1.5) * 10, len, w: 3, segs: 5, curl: 18, side: k % 2 ? 1 : -1, seed: 15950 + k }} n={0} s={2} />
              </g>
            ))}
            {!STILL && MARSH_GAS.map(([x, y, d], k) => <circle key={k} className="bayou-gas" cx={x} cy={y} r={1.6} fill="none" stroke="#6A7A5A" strokeWidth={0.5} style={vars({ '--d': `${-d}s` })} />)}
            {/* A garça: pousada no galho na fase 0; na 1, levanta voo e vai embora. */}
            {phase < 2 && !waking && (
              <g className={phase === 1 && !STILL ? 'bayou-fly' : undefined} style={vars({ transformOrigin: origin(HERON) })}>
                <path d={phase === 1
                  ? `M${HERON[0]} ${HERON[1]}q-10 -8 -20 -4q10 0 16 6q-8 4 -14 10q10 -4 18 -8l10 -2l-6 -2Z`
                  : `M${HERON[0]} ${HERON[1]}q-2 -6 2 -14q4 -3 6 0l-3 3q-2 5 1 9q4 2 2 6l-6 1ZM${HERON[0] + 1} ${HERON[1] + 1}l-1 8M${HERON[0] + 4} ${HERON[1] + 1}l1 8`}
                  fill="#0A0C0A" stroke="#0A0C0A" strokeWidth={0.6} strokeLinejoin="round" />
              </g>
            )}
            {[0, 1, 2].map((k) => <rect key={k} className={STILL ? undefined : 'bayou-drift'} x={-120 + k * 260} y={236 + k * 26} width={460} height={34} fill={def.url('bayou-fog')} style={vars({ '--d': `${-k * 7}s` })} />)}
            {phase === 0 && !STILL && FIREFLIES.map(([[x, y], d], k) => <circle key={k} className="bayou-firefly" cx={num(x)} cy={num(y)} r={0.9} fill="#E8F08A" style={vars({ '--d': `${num(-d)}s` })} />)}
            {REEDS.map(([x, y, h], k) => (
              <g key={k} className={STILL ? undefined : 'bayou-moss'} style={vars({ transformOrigin: origin([x, y]), '--d': `${num(-noise(k + 16430) * 4)}s` })}>
                <path d={`M${x} ${y}Q${x - 2} ${y - h * 0.6} ${x + 3} ${y - h}`} fill="none" stroke="#0A0E08" strokeWidth={1.4} />
                {k % 2 === 0 && <path d={`M${x + 1.4} ${y - h * 0.82}l1.4 -10`} stroke="#1A1008" strokeWidth={3.4} strokeLinecap="round" />}
                <path d={`M${x} ${y}Q${x + 6} ${y - h * 0.4} ${x + 12} ${y - h * 0.55}`} fill="none" stroke="#0A0E08" strokeWidth={1} />
              </g>
            ))}
            {FRONT_CULTISTS.map((c) => <Cultist key={c.k} {...c} phase={phase} rim={false} />)}
          </g>
          {waking && TEARS.map(([c, len, w, turn, d], k) => (
            <g key={k} transform={`translate(${pt(c)}) rotate(${turn})`}>
              <g className="bayou-tear" style={vars({ '--d': `${d}s` })}>
                <path d={lens([-len / 2, 0], [len / 2, 0], [0, 1], w + 3)} fill={ICHORS[0].life} opacity={0.6} />
                <path d={lens([-len / 2, 0], [len / 2, 0], [0, 1], w)} fill={def.url('cosmic-void')} />
                {Array.from({ length: 8 }, (_, j) => <circle key={j} cx={num((noise(16000 + k * 9 + j) - 0.5) * len * 0.8)} cy={num((noise(16050 + k * 9 + j) - 0.5) * w)} r={0.6} fill="#FFFFFF" />)}
              </g>
            </g>
          ))}
        </g>
        {waking && (
          <g>
            <circle className="bayou-flare" cx={IDOL_HEAD[0]} cy={IDOL_HEAD[1] + 6} r={36} fill={def.url('bayou-flash')} />
            <circle className="bayou-flash" cx={IDOL[0]} cy={IDOL[1]} r={160} fill={def.url('bayou-flash')} />
            <ellipse className="bayou-shock" cx={IDOL[0]} cy={IDOL[1]} rx={110} ry={80} fill="none" stroke={ICHORS[0].life} strokeWidth={2.4} />
            {SHARDS.map(({ p: [x, y], dx, dy, turn, size, d }, k) => (
              <path key={k} className="bayou-shard" d={`M${num(x - size)} ${num(y)}L${num(x)} ${num(y - size * 0.7)}L${num(x + size * 1.2)} ${num(y + size * 0.2)}L${num(x)} ${num(y + size * 0.8)}Z`} fill={k % 5 ? STONE : GOLD} stroke="#020403" strokeWidth={0.4}
                style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, '--d': `${num(d)}s`, transformOrigin: origin([x, y]) })} />
            ))}
            {SPLATS.map(([[x, y], r, d], k) => <path key={k} className="bayou-splat" d={blob([x, y], r, r * 0.6, 16500 + k, 0.8)} fill={k % 2 ? SLIME : ICHORS[0].life} opacity={0.8} style={vars({ '--d': `${num(d)}s`, transformOrigin: origin([x, y]) })} />)}
            {/* Fios de muco esticando do lugar do ídolo até o corpo que incha, e arrebentando. */}
            {TETHERS.map(([x, y], k) => (
              <g key={k} className="bayou-tether" style={vars({ transformOrigin: origin(IDOL), '--d': `${num(1.2 + k * 0.12)}s` })}>
                <path d={`M${pt(IDOL)}Q${pt(add(mid(IDOL, [x, y]), [0, 18]))} ${x} ${y}`} fill="none" stroke={SLIME} strokeWidth={1.6} strokeLinecap="round" />
                <path d={`M${pt(IDOL)}Q${pt(add(mid(IDOL, [x, y]), [0, 18]))} ${x} ${y}`} fill="none" stroke={ICHORS[0].life} strokeWidth={0.5} opacity={0.7} />
              </g>
            ))}
            {/* Dos cacos do ídolo brotam os tentáculos, que se esticam e escorrem de volta para dentro do corpo que nasce. */}
            <g className="bayou-sprout" style={vars({ transformOrigin: origin(IDOL) })}>
              <Feelers n={3} s={0} list={[-150, -110, -70, -30, 10, 50, 140].map((deg, k) => ({ root: IDOL, deg, len: 40 + noise(16100 + k) * 30, w: 4.4, segs: 6, curl: 20, side: k % 2 ? 1 : -1, seed: 16110 + k }))} />
            </g>
            {[0, 1, 2, 3].map((k) => (
              <ellipse key={k} className="cosmic-psy roar" cx={ROAR_AT[0] - 10} cy={ROAR_AT[1]} rx={14} ry={22} fill="none" stroke={k % 2 ? ICHORS[0].core : ICHORS[0].life} strokeWidth={2 - k * 0.3}
                style={vars({ animationDelay: `calc(var(--roar) + ${num(0.2 + k * 0.16)}s)`, transformOrigin: origin(ROAR_AT) })} />
            ))}
          </g>
        )}
      </svg>
    </DefsScope.Provider>
  )
}

/**
 * Dragão cósmico: a coisa de R'lyeh (ver o topo), polvo, dragão e caricatura de gente, andando pela cidade que subiu do
 * mar (Rlyeh), que afunda de novo com ele. Cada degrau de dano faz uma coisa nova no corpo (a lista está no topo):
 * tentáculos do rosto e do queixo cortados, que caem no chão e continuam se contorcendo; rasgos até o vazio estrelado,
 * de onde brotam outros tentáculos; olhos que se abrem pelo corpo e depois estouram; o manto rasgado, estourado numa
 * galáxia e murcho; as guelras rasgadas; o olho da barriga; a asa de lá e a cauda caindo; e o icor passando do verde ao
 * violeta e à luz branca do vazio, enquanto o corpo se desfaz em céu. Cada golpe do aluno espirra icor e lascas de uma
 * das feridas mais novas, e nos degraus em que algo grande cai na cidade tudo treme (SHAKERS); cada ataque dele solta
 * os anéis do chamado e faz brotar tentáculos do chão. Derrotado, estoura como uma bexiga e o mar sobe por cima.
 */
export function CosmicDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const lured = n < LURE_STEPS
  const [was, setWas] = useState(lured)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lured) {
    setWas(lured)
    setEntry(STILL ? 'still' : lured ? 'sleep' : 'wake')
  }
  const walled = lured && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau até o pântano cobri-lo.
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
    <div ref={box} className={`cosmic-lair ${entry}${walled ? ' walled' : ''}${quake}`} style={STAGE}>
      <Dragon {...props} look={look} />
      {(lured || entry === 'wake') && <Bayou hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
    </div>
  )
}
