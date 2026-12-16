import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SVGProps } from 'react'
import { add, angleOf, at, blob, curveOf, dist, frame, noise, num, polar, pt, samples, STILL, useDef, type Pt } from './art'
import { Dragon, EDGE, FRONT_LIMB, Grain, HIND_LIMB, NECK, PLUMES, stageOf, TORSO, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { Teotihuacan } from './Teotihuacan'

/**
 * Dragão do vento, azul e emplumado. É o dragão de sempre (Dragon) com plumagem (plumage): penas no lugar das escamas,
 * asa de penas de voo ultramarinas sob coberteiras turquesa, crista e cauda com plumas verdes e um babado de penas na
 * raiz do pescoço. Em vez de fogo ele sopra rajadas. Caminha por Teotihuacan; com a vida quase cheia, é a estátua de
 * pedra sobre o pedestal, de olhos de obsidiana, e o primeiro golpe a acorda: a pedra estoura em lascas e a cor volta às
 * penas (a transição de cor fica no index.css, enquanto dura WAKE_MS).
 */
const LURE = 0.875
const WAKE_MS = 2600

type Mode = 'stone' | 'wake' | 'live'
type Palette = Record<'skin' | 'far' | 'belly' | 'membrane' | 'farMembrane' | 'flight' | 'farFlight' | 'covert' | 'farCovert' | 'quetzal' | 'tip' | 'shaft', string[]> & { eye: string[]; ember: string[]; light: string }

const LIVE: Palette = {
  skin: ['#2E86C8', '#2B7DBB', '#3A729F', '#4D6A80', '#565F68'],
  far: ['#174B79', '#184672', '#22405E', '#2C3B48', '#2E3338'],
  belly: ['#D3EEF8', '#CAE6F2', '#B5D0DC', '#9EAEB6', '#8F989D'],
  membrane: ['#123E6E', '#133B68', '#1C3A58', '#283846', '#2A3036'],
  farMembrane: ['#0A2443', '#0B223F', '#122437', '#1A232C', '#1C2024'],
  flight: ['#1F4FA6', '#1F4B9D', '#2B4B80', '#3A4A5E', '#3F454F'],
  farFlight: ['#122F66', '#132D60', '#1B2E4F', '#25303D', '#282D33'],
  covert: ['#22A6CC', '#239EC2', '#3589A6', '#4A7685', '#566369'],
  farCovert: ['#146782', '#15617A', '#20566A', '#2E4A55', '#353F44'],
  quetzal: ['#17B58F', '#1AA987', '#2E8F7B', '#4A716A', '#545F5C'],
  tip: ['#0B2552', '#0C244E', '#152844', '#202A35', '#23282E'],
  shaft: ['#E6F8FF', '#DDF3FC', '#C6DEE8', '#A8B6BC', '#98A0A4'],
  eye: ['#D8F4FF', '#3FA9E8', '#0E3E78'],
  ember: ['#E8FBFF', '#7FD3FF', '#2F8FD0'],
  light: '#CFEFFF',
}
const five = (c: string) => [c, c, c, c, c]
// Pedra da estátua: as penas entalhadas ficam no relevo e os olhos são de obsidiana, como os das esculturas de lá.
const STONE: Palette = {
  skin: five('#8E8B80'), far: five('#66635B'), belly: five('#A9A598'), membrane: five('#77746A'), farMembrane: five('#55534C'),
  flight: five('#7E7B71'), farFlight: five('#5E5C55'), covert: five('#9A978B'), farCovert: five('#6C6A62'), quetzal: five('#8A877C'),
  tip: five('#5A584F'), shaft: five('#C9C5B6'),
  eye: ['#4A4A55', '#16161C', '#050507'],
  ember: ['#8E8B80', '#77746A', '#55534C'],
  light: '#EFEBDD',
}
// Sopro: as camadas do fogo do Dragon, de fora para dentro, em ar frio e claro.
const GUST = [['#E8FBFF', '#9EDCF7', '#4AA8E0'], ['#FFFFFF', '#CFF1FF', '#8FD3F5'], ['#FFFFFF', '#FFFFFF', '#DDF7FF']]
const INK = '#06182B'
const BLOOD = '#7A1714'
const RAW = '#D69A9A'
// Quanto as penas balançam no vento, por faixa: menos quanto mais fraco, nada na derrota e na pedra.
const WIND = [6, 5, 3.5, 1.5, 0]

/**
 * Pena de base p, no sentido deg (graus, 0 para trás), de comprimento len, meia largura w e curva curl para a normal:
 * vexilo (vane), ponta escura (tip), raque (shaft), barbas saindo da raque para a ponta (barbs) e uma fenda no vexilo
 * onde o vento separou as barbas (split) e o brilho no vexilo de fora (gloss). seed sorteia a fenda e o desalinho
 * das barbas.
 */
const plume = (p: Pt, deg: number, len: number, w: number, curl = 0, seed = 0) => {
  const d = polar(1, deg)
  const n: Pt = [-d[1], d[0]]
  const P = (a: number, b: number) => pt(add(p, [d[0] * a * len + n[0] * (b * w + curl * a * a * len * 0.1), d[1] * a * len + n[1] * (b * w + curl * a * a * len * 0.1)]))
  const barbs = [0.22, 0.36, 0.5, 0.64, 0.78].map((a, k) => {
    const j = (noise(seed + k) - 0.5) * 0.08
    return `M${P(a, 0)}Q${P(a + 0.06, -0.5)} ${P(a + 0.13 + j, -0.86)}M${P(a + 0.03, 0)}Q${P(a + 0.09, 0.5)} ${P(a + 0.15 - j, 0.82)}`
  }).join('')
  const g = 0.5 + noise(seed + 9) * 0.25
  return {
    vane: `M${P(0, -0.22)}C${P(0.18, -0.95)} ${P(0.6, -0.95)} ${P(0.86, -0.6)}Q${P(0.99, -0.32)} ${P(1.01, 0.04)}Q${P(0.96, 0.4)} ${P(0.82, 0.6)}C${P(0.58, 0.9)} ${P(0.18, 0.78)} ${P(0, 0.22)}Z`,
    tip: `M${P(0.72, -0.82)}Q${P(0.95, -0.45)} ${P(1.01, 0.04)}Q${P(0.96, 0.4)} ${P(0.76, 0.68)}Q${P(0.84, 0)} ${P(0.72, -0.82)}Z`,
    shaft: `M${P(-0.04, 0)}Q${P(0.5, 0.05)} ${P(0.97, 0)}`,
    barbs,
    split: `M${P(g, 0)}L${P(g + 0.07, noise(seed + 10) > 0.5 ? -0.95 : 0.9)}`,
    gloss: `M${P(0.12, -0.5)}Q${P(0.45, -0.78)} ${P(0.8, -0.48)}`,
  }
}
type Plume = ReturnType<typeof plume>

function Feather({ f, fill, tip, shaft, flat }: { f: Plume; fill: string; tip: string; shaft: string; flat?: boolean }) {
  return (
    <>
      <path d={f.vane} fill={fill} stroke={INK} strokeWidth={0.6} strokeOpacity={0.75} />
      {!flat && <path d={f.tip} fill={tip} opacity={0.85} />}
      <path d={f.barbs} fill="none" stroke={INK} strokeWidth={0.4} opacity={0.35} />
      <path d={f.split} fill="none" stroke={INK} strokeWidth={0.7} opacity={0.5} />
      {!flat && <path d={f.gloss} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.3} />}
      <path d={f.shaft} fill="none" stroke={shaft} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />
    </>
  )
}

// Agita no vento em volta de base: gira até amp graus e volta, em dur segundos, adiantado delay segundos.
function Flutter({ base, amp, dur, delay = 0, children }: { base: Pt; amp: number; dur: number; delay?: number; children: ReactNode }) {
  return (
    <g>
      {amp > 0 && !STILL && <animateTransform attributeName="transform" type="rotate" values={[0, amp, -amp * 0.5, amp * 0.3, 0].map((a) => `${num(a)} ${pt(base)}`).join(';')} dur={`${num(dur)}s`} begin={`${num(-delay)}s`} repeatCount="indefinite" />}
      {children}
    </g>
  )
}

// Ponto da borda de uma curva do contorno, d px para fora (normal +1) ou para dentro, e a direção dela em graus.
const rim = (curve: Pt[], t: number, d = 0, side = 1): [Pt, number] => {
  const { tx, ty, nx, ny } = frame(curve, t)
  return [add(at(curve, t), [nx * d * side, ny * d * side]), angleOf([0, 0], [tx, ty])]
}

/* ------------------------------------------------------------------ Cabeça ------------------------------------------------------------------ */

// Crista de plumas na nuca, de trás (mais longas) para a frente; cada uma: base, ângulo (negativo sobe) e tamanho.
const CREST: [Pt, number, number][] = [[[286, 88], -12, 66], [[282, 81], -22, 74], [[276, 76], -31, 68], [[268, 72], -40, 58], [[258, 70], -48, 46], [[248, 69], -55, 34], [[238, 70], -60, 24]]
// Penas curtas que cobrem a raiz da crista, e a sobrancelha emplumada sobre o olho.
const CREST_BASE: [Pt, number, number][] = [[[290, 96], 4, 16], [[286, 90], -6, 17], [[280, 84], -14, 17], [[272, 79], -22, 16], [[262, 76], -28, 14], [[252, 75], -32, 12]]
const BROW: [Pt, number, number][] = [[[224, 80], -14, 20], [[232, 78], -18, 22], [[241, 77], -16, 22]]
// Babado da bochecha, atrás da quina da boca, caindo para trás e para baixo.
const CHEEK: [Pt, number, number][] = [[[290, 104], 24, 26], [[288, 112], 36, 28], [[283, 119], 48, 26], [[276, 124], 58, 22], [[266, 127], 66, 18]]
// Cerdas do canto da boca (vibrissas rictais), como as das aves.
const BRISTLES = 'M240 112q-8 0 -14 3M239 114q-8 2 -13 6M241 110q-7 -2 -12 -1'

/**
 * Fechamento da boca, como o masseter do dracolich: atrás, a bochecha (a mesma pele da cabeça), do arco da bochecha (a–b,
 * presa no crânio) até a quina da mandíbula (c–d); na frente dela, a membrana vermelha da comissura, a pele interna que
 * liga os lábios. Escondem a fresta entre os lábios e o fundo aceso da boca; ao abrir no sopro, a borda de baixo vai com
 * a mandíbula e as duas esticam (a membrana mais, por ser a mais próxima da frente).
 */
export type Fold = { a: Pt; co: Pt; b: Pt; c: Pt; ci: Pt; d: Pt; cl: Pt; cr: Pt }
export const CHEEK_FOLD: Fold = { a: [254, 107], co: [272, 103], b: [292, 102], c: [252, 124], ci: [272, 130], d: [292, 121], cl: [260, 116], cr: [298, 112] }
// A membrana fica na fresta entre os lábios (de cima em y 116, a mandíbula em y 120): fechada, só um fio vermelho.
export const WEB_FOLD: Fold = { a: [234, 115.6], co: [248, 116.2], b: [262, 115.6], c: [234, 119.6], ci: [248, 120.6], d: [262, 120.4], cl: [244, 117.6], cr: [266, 118] }
const FLESH = ['#B8463F', '#AE4540', '#9A4542', '#7E4846', '#6E4A48']
const mix = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
const bez = (p: Pt, c: Pt, q: Pt, t: number) => mix(mix(p, c, t), mix(c, q, t), t)
const opened = (f: Fold, jaw: JawMotion): Fold => ({ ...f, c: jaw.open(f.c), ci: jaw.open(f.ci), d: jaw.open(f.d), cl: jaw.open(f.cl, 0.5), cr: jaw.open(f.cr, 0.5) })

// Contorno, a borda de baixo e de trás (a de cima some na cabeça), o vinco da frente, onde a pele dobra, e as rugas da
// membrana, convergindo para a quina (u ao longo da boca, v de cima para baixo).
function foldShapes({ a, co, b, c, ci, d, cl, cr }: Fold) {
  const at = (u: number, v: number) => mix(bez(a, co, b, u), bez(c, ci, d, u), v)
  return {
    outline: `M${pt(a)}Q${pt(co)} ${pt(b)}Q${pt(cr)} ${pt(d)}Q${pt(ci)} ${pt(c)}Q${pt(cl)} ${pt(a)}Z`,
    edge: `M${pt(b)}Q${pt(cr)} ${pt(d)}Q${pt(ci)} ${pt(c)}`,
    crease: `M${pt(mix(a, co, 0.1))}Q${pt(mix(cl, ci, 0.15))} ${pt(mix(c, ci, 0.1))}`,
    wrinkles: [0.15, 0.32, 0.5, 0.68, 0.85].map((v) => `M${pt(at(0.3, v))}Q${pt(at(0.6, (v + 0.5) / 2))} ${pt(at(0.95, 0.5))}`).join(''),
    wet: `M${pt(at(0.35, 0.25))}Q${pt(at(0.32, 0.5))} ${pt(at(0.35, 0.75))}`,
  }
}

// Caminho da dobra f que acompanha a boca: fechado como está, aberto com a borda de baixo levada pela mandíbula.
export const morph = (f: Fold, jaw: JawMotion) => {
  const [shut, wide] = [foldShapes(f), foldShapes(opened(f, jaw))]
  return (key: keyof typeof shut, props: SVGProps<SVGPathElement>) => <path d={shut[key]} {...props}>{jaw.sync('d', shut[key], wide[key])}</path>
}

function Cheek({ s, c, jaw }: { s: number; c: Palette; jaw: JawMotion }) {
  const def = useDef()
  const [cheek, web] = [morph(CHEEK_FOLD, jaw), morph(WEB_FOLD, jaw)]
  return (
    <g>
      <clipPath id="wind-web">{web('outline', {})}</clipPath>
      {web('outline', { fill: c === STONE ? c.far[s] : FLESH[s] })}
      <g clipPath="url(#wind-web)" fill="none">
        {web('wrinkles', { stroke: '#3A0E0C', strokeWidth: 0.6, opacity: 0.3 })}
        {web('wrinkles', { stroke: '#F0A8A0', strokeWidth: 0.4, opacity: 0.25, transform: 'translate(0 0.7)' })}
        {web('wet', { stroke: '#FFFFFF', strokeWidth: 0.8, strokeLinecap: 'round', opacity: 0.5 })}
        <rect width="680" height="330" fill={def.url('dragon-head-form')} />
      </g>
      <clipPath id="wind-cheek">{cheek('outline', {})}</clipPath>
      {cheek('outline', { fill: c.skin[s] })}
      <Grain clip="wind-cheek" field={PLUMES.head} form={def.url('dragon-head-form')} />
      <g clipPath="url(#wind-cheek)" fill="none">
        {cheek('crease', { stroke: '#1A0605', strokeWidth: 1.4, opacity: 0.35 })}
        {cheek('crease', { stroke: c.shaft[s], strokeWidth: 0.6, opacity: 0.4, transform: 'translate(1.2 0)' })}
      </g>
      {cheek('edge', { fill: 'none', stroke: EDGE, strokeWidth: 0.9, strokeOpacity: 0.65 })}
    </g>
  )
}

// Redemoinhos que saem pelos cantos da boca quando ela abre no sopro, um de cada lado do jato.
const MOUTH_CURLS = ['M158 112C150 106 140 108 140 114C140 120 148 120 148 115C148 111 143 112 143 114', 'M160 124C152 130 142 128 142 122C142 117 150 117 149 121C149 124 145 123 145 122']

function Head({ s, c, mode, jaw }: { s: number; c: Palette; mode: Mode; jaw: JawMotion }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  // Ferido, perde as duas plumas da frente e as outras quebram; fraco, a crista cai; derrotado, deita na nuca.
  const crest = CREST.filter((_, k) => s < 2 || k < CREST.length - 2)
  const droop = [0, 0, 8, 24, 38][s]
  const cut = s >= 2 ? 0.72 : 1
  return (
    <g>
      {crest.map(([p, deg, len], k) => {
        const long = k < 3
        return (
          <Flutter key={k} base={p} amp={amp * (1.2 - k * 0.08)} dur={0.9 + noise(k + 610) * 0.6} delay={noise(k + 620)}>
            <Feather f={plume(p, deg + droop, len * (long ? cut : 1), 5.4 - k * 0.35, -1.4, k + 600)} fill={k % 2 ? c.covert[s] : c.quetzal[s]} tip={c.flight[s]} shaft={c.shaft[s]} />
          </Flutter>
        )
      })}
      {s >= 2 && (
        // Os cotos das plumas quebradas, só a raque e um farrapo de barba.
        <g fill="none" strokeLinecap="round">
          {CREST.slice(0, 3).map(([p, deg, len], k) => (
            <path key={k} d={`M${pt(add(p, polar(len * cut, deg + droop)))}l${num(4 + k)} ${num(-2 - k)}`} stroke={c.shaft[s]} strokeWidth={0.8} opacity={0.7} />
          ))}
        </g>
      )}
      {CREST_BASE.map(([p, deg, len], k) => <Feather key={k} f={plume(p, deg + droop * 0.5, len, 4.2, -0.6, k + 640)} fill={c.covert[s]} tip={c.quetzal[s]} shaft={c.shaft[s]} />)}
      <Cheek s={s} c={c} jaw={jaw} />
      {CHEEK.map(([p, deg, len], k) => (
        <Flutter key={k} base={p} amp={amp * 0.5} dur={1.1 + noise(k + 660) * 0.5} delay={noise(k + 670)}>
          <Feather f={plume(p, deg, len, 3.6, 0.8, k + 650)} fill={k % 2 ? c.belly[s] : c.covert[s]} tip={c.quetzal[s]} shaft={c.shaft[s]} />
        </Flutter>
      ))}
      {s < 4 && BROW.map(([p, deg, len], k) => <Feather key={k} f={plume(p, deg, len, 2.8, -0.5, k + 680)} fill={c.far[s]} tip={c.tip[s]} shaft={c.shaft[s]} flat />)}
      <path d={BRISTLES} fill="none" stroke={INK} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
      {/* Narina: o fio de ar que sai dela, enrolando como o vento. */}
      {s < 4 && mode !== 'stone' && (
        <path className="wind-breath" d="M145 97C138 95 133 98 134 102C135 106 141 105 140 101C139 98 134 99 131 101" fill="none" stroke={c.shaft[s]} strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
      )}
      {s < 4 && mode !== 'stone' && (
        <g fill="none" strokeLinecap="round">
          {MOUTH_CURLS.map((d, k) => (
            <g key={k} opacity={0}>
              {jaw.sync('opacity', '0', '0.85')}
              <path d={d} stroke="#FFFFFF" strokeWidth={1.8} opacity={0.6} />
              <path d={d} stroke="#9EDCF7" strokeWidth={0.7} />
            </g>
          ))}
        </g>
      )}
    </g>
  )
}

/* ------------------------------------------------------------------ Pescoço ------------------------------------------------------------------ */

const neckCurve = (k: number) => curveOf(NECK, k)
// Crina: do dorso do pescoço à nuca, deitada para trás; maiores perto do corpo. Começa acima da raiz e não chega ao
// ombro: o pescoço é desenhado sobre a asa de cá, e as penas dali a atravessariam (o ombro fica com as escapulares).
const MANE: [Pt, number, number][] = [...samples(13).slice(4, -1).map((t): [Pt, number, number] => {
  const [p, deg] = rim(neckCurve(0), t, -1)
  return [p, deg + 180 - 48, 24 - t * 8]
}), ...samples(3).slice(0, -1).map((t): [Pt, number, number] => {
  const [p, deg] = rim(neckCurve(1), t, -1)
  return [p, deg + 180 - 70, 18]
})]
// Penugem clara da garganta, em três fileiras deitadas para baixo, presas ao recorte do pescoço.
const THROAT: [Pt, number, number][] = [3, 4].flatMap((k) => samples(k === 3 ? 14 : 5).slice(0, -1).flatMap((t) => [0, 5, 10].map((d): [Pt, number, number] => {
  const [p, deg] = rim(neckCurve(k), t, -d)
  return [p, deg - 8, 16 - d * 0.5]
})))
// Babado de plumas em volta da raiz do pescoço, em leque para trás e para baixo, abaixo do ombro (por cima dele
// cruzaria a asa de cá): (base, ângulo).
const COLLAR: [Pt, number][] = samples(13).slice(2).map((u): [Pt, number] => [[388 - u * 38, 156 + u * 82], -24 + u * 78])
/**
 * Lâmina de obsidiana partida da macuahuitl, cravada na ferida em p e saindo dela no rumo deg: a lasca prismática preta
 * com as arestas retas da talha, as ondas concoides da fratura, o reflexo vítreo numa das faces e o sangue na base.
 */
const BLADE = [[0, -1.6], [0.3, -2.4], [0.92, -1.2], [1, 0.2], [0.7, 2], [0, 1.6]]

function Obsidian({ at: p, deg, len }: { at: Pt; deg: number; len: number }) {
  const [ux, uy] = polar(1, deg)
  const P = ([u, v]: number[]): Pt => [p[0] + ux * u * len - uy * v, p[1] + uy * u * len + ux * v]
  return (
    <g>
      <path d={`M${BLADE.map((q) => pt(P(q))).join('L')}Z`} fill="#0C0E14" stroke="#000" strokeWidth={0.4} strokeLinejoin="round" />
      <path d={`M${pt(P([0, -0.2]))}L${pt(P([0.92, -0.4]))}`} stroke="#5A6478" strokeWidth={0.5} />
      <path d={`M${pt(P([0.08, -1.4]))}L${pt(P([0.3, -2.2]))}L${pt(P([0.88, -1.1]))}L${pt(P([0.9, -0.5]))}Z`} fill="#3A4458" opacity={0.6} />
      <path d={[0.35, 0.55, 0.75].map((u) => `M${pt(P([u, 1.6]))}Q${pt(P([u + 0.06, 0.4]))} ${pt(P([u, -1.4]))}`).join('')} fill="none" stroke="#2A3040" strokeWidth={0.4} />
      <path d={`M${pt(P([0.5, -1.7]))}L${pt(P([0.82, -1.1]))}`} stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.75} />
      <ellipse cx={num(p[0])} cy={num(p[1])} rx={2.6} ry={1.6} transform={`rotate(${num(deg + 90)} ${num(p[0])} ${num(p[1])})`} fill={BLOOD} opacity={0.9} />
    </g>
  )
}

// Arranhões no pescoço: penas reviradas (de pé, fora do sentido) a partir de 75% e, a partir de 50%, cortes com sangue.
const NECK_RUFFLES: Pt[] = [[300, 134], [318, 160], [336, 150], [292, 118], [326, 188]]
const NECK_CUTS = 'M296 140Q305 148 312 158M305 136Q314 144 321 154M314 132Q322 140 328 148'

function Neck({ s, c, mode }: { s: number; c: Palette; mode: Mode }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  return (
    <g>
      <g clipPath="url(#dragon-neck-clip)">
        {THROAT.map(([p, deg, len], k) => <Feather key={k} f={plume(p, deg, len, 4.6, 0.4, k + 700)} fill={c.belly[s]} tip={c.covert[s]} shaft="#FFFFFF" flat />)}
      </g>
      {MANE.map(([p, deg, len], k) => (
        <Flutter key={k} base={p} amp={amp * 0.7} dur={1 + noise(k + 730) * 0.5} delay={noise(k + 740)}>
          <Feather f={plume(p, deg + (s >= 3 ? 20 : 0), len, 4.4, -0.8, k + 750)} fill={k % 3 === 1 ? c.quetzal[s] : c.covert[s]} tip={c.flight[s]} shaft={c.shaft[s]} />
        </Flutter>
      ))}
      {s >= 1 && (
        <g>
          {NECK_RUFFLES.slice(0, s + 1).map((p, k) => <Feather key={k} f={plume(p, -70 + k * 25, 11, 2.6, 1.2, k + 780)} fill={c.far[s]} tip={c.tip[s]} shaft={c.shaft[s]} flat />)}
          {s >= 2 && (
            <g fill="none" strokeLinecap="round">
              <path d={NECK_CUTS} stroke="#2E0807" strokeWidth={3.2} />
              <path d={NECK_CUTS} stroke={RAW} strokeWidth={1.8} />
              <path d={NECK_CUTS} stroke={BLOOD} strokeWidth={1} />
            </g>
          )}
          {s >= 3 && <Obsidian at={[314, 152]} deg={-130} len={18} />}
        </g>
      )}
      {COLLAR.map(([p, deg], k) => {
        const len = 30 - Math.abs(k - 5) * 1.2
        return (
          <Flutter key={k} base={p} amp={amp * 0.45} dur={1.2 + noise(k + 800) * 0.6} delay={noise(k + 810)}>
            <Feather f={plume(p, deg + (s >= 3 ? 12 : 0), len, 5, 0.6, k + 820)} fill={[c.covert[s], c.quetzal[s], c.flight[s]][k % 3]} tip={k % 3 === 2 ? c.covert[s] : c.tip[s]} shaft={c.shaft[s]} />
          </Flutter>
        )
      })}
      {COLLAR.filter((_, k) => k % 2 === 0).map(([p, deg], k) => <Feather key={k} f={plume(p, deg, 15, 4.4, 0.3, k + 840)} fill={c.belly[s]} tip={c.covert[s]} shaft="#FFFFFF" flat />)}
    </g>
  )
}

/* ------------------------------------------------------------------ Tronco ------------------------------------------------------------------ */

const torsoCurve = (k: number) => curveOf(TORSO, k)
// Crista do dorso, da cernelha à garupa, deitada para trás e encolhendo para a cauda.
const BACK_CREST: [Pt, number, number][] = [0, 1].flatMap((k) => samples(k === 0 ? 7 : 7).slice(k, -1).map((t): [Pt, number, number] => {
  const [p, deg] = rim(torsoCurve(k), t, 1.5)
  const u = (k + t) / 2
  return [p, deg - 18 + u * 10, 30 - u * 16]
}))
// Penugem da frente do peito, presa ao recorte do tronco, em quatro fileiras (a da barriga é a do Dragon, que segue
// pela cauda).
const BELLY_DOWN: [Pt, number, number][] = samples(8).slice(0, -1).flatMap((t) => [0, 5, 10, 15].map((d): [Pt, number, number] => {
  const [p, deg] = rim(torsoCurve(5), t, -d)
  return [p, deg + 160, 16 - d * 0.4]
}))

// Escudo do peito: penas de contorno maiores, em leque para baixo e para trás, da base do pescoço ao ventre.
const BREAST: [Pt, number, number][] = [0, 7].flatMap((d) => samples(7).slice(0, -1).map((t): [Pt, number, number] => [rim(torsoCurve(5), t, -4 - d)[0], 64 + t * 18, 20 - d * 0.6]))

// Arrancadas: penas reviradas (75%), depois falhas de pele à mostra com os canhões e o corte com sangue (50%), maiores
// e sangrando mais na penúltima faixa.
const RUFFLES: Pt[] = [[402, 186], [452, 172], [488, 206], [430, 214], [376, 204], [512, 188]]
const PLUCKED: [Pt, number, number, number][] = [[[438, 190], 16, 9, 1], [[492, 178], 12, 8, 2], [[392, 220], 12, 7, 3]]
const GASHES = ['M414 176Q424 190 432 208', 'M426 172Q436 186 444 204', 'M470 196Q478 206 484 220']
// As lâminas que ficaram nos cortes do corpo (uma por corte aberto): onde entraram, para onde apontam e o tamanho.
const BLADES: [Pt, number, number][] = [[[424, 191], -150, 22], [[436, 186], -40, 18], [[477, 207], -120, 24]]
const DRIPS: [Pt, number][] = [[[432, 208], 14], [[444, 204], 10], [[484, 220], 16], [[398, 226], 12]]

function Torso({ s, c, mode }: { s: number; c: Palette; mode: Mode }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  return (
    <g>
      <defs>
        {/* Some antes da penugem da barriga, que fica com o tom claro da cauda. */}
        <linearGradient id="wind-iris" gradientUnits="userSpaceOnUse" x1="340" y1="140" x2="380" y2="224">
          <stop offset="0" stopColor="#7FF0FF" stopOpacity={0.28} />
          <stop offset=".5" stopColor="#6A7CFF" stopOpacity={0.12} />
          <stop offset=".8" stopColor="#8A5AD8" stopOpacity={0.1} />
          <stop offset="1" stopColor="#8A5AD8" stopOpacity={0} />
        </linearGradient>
      </defs>
      <g clipPath="url(#dragon-torso-clip)">
        {BELLY_DOWN.map(([p, deg, len], k) => <Feather key={k} f={plume(p, deg, len, 5, 0.5, k + 900)} fill={c.belly[s]} tip={c.covert[s]} shaft="#FFFFFF" flat />)}
        {BREAST.map(([p, deg, len], k) => <Feather key={k} f={plume(p, deg, len, 6, 0.6, k + 940)} fill={k % 2 ? c.belly[s] : c.covert[s]} tip={c.quetzal[s]} shaft="#FFFFFF" />)}
        {mode !== 'stone' && <rect x={330} y={140} width={220} height={110} fill="url(#wind-iris)" style={{ mixBlendMode: 'screen' }} />}
        {s >= 1 && RUFFLES.slice(0, s * 2).map((p, k) => <Feather key={k} f={plume(p, -60 + k * 30, 13, 3, 1.4, k + 960)} fill={c.far[s]} tip={c.tip[s]} shaft={c.shaft[s]} flat />)}
        {s >= 2 && PLUCKED.slice(0, s - 1).map(([p, rx, ry, seed], k) => (
          <g key={k}>
            <path d={blob(p, rx * (s >= 3 ? 1.3 : 1), ry * (s >= 3 ? 1.3 : 1), seed * 31, 0.45)} fill={RAW} stroke="#6A2A2A" strokeWidth={0.6} />
            {/* Canhões das penas arrancadas, e uma ou outra pena solta ainda presa. */}
            <path d={samples(6).map((u) => `M${num(p[0] - rx * 0.7 + u * rx * 1.4)} ${num(p[1] - ry * 0.4 + noise(seed + u * 9) * ry * 0.8)}l2.4 -1`).join('')} stroke="#4A1E1E" strokeWidth={0.9} strokeLinecap="round" />
            <Feather f={plume([p[0] + rx * 0.4, p[1] - ry * 0.3], -30, 10, 2.4, 1, seed + 980)} fill={c.covert[s]} tip={c.tip[s]} shaft={c.shaft[s]} flat />
          </g>
        ))}
        {s >= 2 && (
          <g fill="none" strokeLinecap="round">
            {GASHES.slice(0, s - 1).map((d, k) => (
              <g key={k}>
                <path d={d} stroke="#2E0807" strokeWidth={s >= 3 ? 5 : 3.6} />
                <path d={d} stroke={RAW} strokeWidth={s >= 3 ? 2.8 : 2} />
                <path d={d} stroke={BLOOD} strokeWidth={1.1} />
              </g>
            ))}
          </g>
        )}
        {s >= 2 && BLADES.slice(0, s - 1).map(([p, deg, len], k) => <Obsidian key={k} at={p} deg={deg} len={len} />)}
      </g>
      {s >= 3 && DRIPS.map(([[x, y], len], k) => (
        <path key={k} d={`M${x - 1.2} ${y}Q${x - 1.4} ${y + len * 0.7} ${x} ${y + len}Q${x + 1.4} ${y + len * 0.7} ${x + 1.2} ${y}Z`} fill={BLOOD} opacity={0.85} />
      ))}
      <g className="wind-ruffle">
      {BACK_CREST.map(([p, deg, len], k) => (
        <Flutter key={k} base={p} amp={amp * 0.8} dur={0.9 + noise(k + 860) * 0.6} delay={noise(k + 870)}>
          <Feather f={plume(p, deg + (s >= 3 ? 14 : 0), len * (s >= 2 && k % 4 === 1 ? 0.55 : 1), 4.6 - k * 0.12, -1, k + 880)} fill={k % 2 ? c.quetzal[s] : c.covert[s]} tip={c.flight[s]} shaft={c.shaft[s]} />
        </Flutter>
      ))}
      </g>
    </g>
  )
}

/* ------------------------------------------------------------------ Asa ------------------------------------------------------------------ */

/**
 * Penas da asa sobre as formas que batem (Dragon): as de voo ultramarinas, com as pontas escurecendo para a borda de
 * fuga, as coberteiras turquesa com o furta-cor por cima e as raques claras. A de lá, na sombra.
 */
function Plumes({ id, far, c, s, mode }: { id: string; far: boolean; c: Palette; s: number; mode: Mode }) {
  return (
    <g>
      <use href={`#${id}-plumes`} fill={(far ? c.farFlight : c.flight)[s]} stroke={INK} strokeWidth={0.6} strokeOpacity={0.85} />
      <use href={`#${id}-plumes`} fill="url(#wind-flight)" />
      <use href={`#${id}-coverts`} fill={(far ? c.farCovert : c.covert)[s]} stroke={INK} strokeWidth={0.55} strokeOpacity={0.8} />
      {mode !== 'stone' && <use href={`#${id}-coverts`} fill="url(#wind-covert)" opacity={far ? 0.4 : 1} />}
      <use href={`#${id}-quills`} fill="none" stroke={c.shaft[s]} strokeWidth={0.6} strokeLinecap="round" opacity={far ? 0.3 : 0.65} />
    </g>
  )
}

// Degradês da asa, num ponto que todas as camadas alcançam (o cenário, que vem antes de tudo).
function WingDefs() {
  return (
    <defs>
      <radialGradient id="wind-flight" gradientUnits="userSpaceOnUse" cx="398" cy="166" r="220">
        <stop offset=".35" stopColor="#020A18" stopOpacity={0} />
        <stop offset="1" stopColor="#020A18" stopOpacity={0.6} />
      </radialGradient>
      <linearGradient id="wind-covert" gradientUnits="userSpaceOnUse" x1="330" y1="20" x2="580" y2="190">
        <stop offset="0" stopColor="#9FF4FF" stopOpacity={0.35} />
        <stop offset=".45" stopColor="#4FD6E8" stopOpacity={0} />
        <stop offset=".8" stopColor="#7B5BD6" stopOpacity={0.22} />
        <stop offset="1" stopColor="#7B5BD6" stopOpacity={0.3} />
      </linearGradient>
    </defs>
  )
}

/* ------------------------------------------------------------------ Cauda ------------------------------------------------------------------ */

// Leque da ponta da cauda (ângulo, tamanho) e as duas rêmiges compridas do quetzal no meio dele, ondulando.
const FAN: [number, number][] = [[-42, 34], [-28, 40], [-14, 46], [0, 50], [14, 46], [28, 40], [42, 34]]
const STREAMERS: [number, number, number][] = [[-5, 118, 1.6], [7, 100, -1.4]]

function TailFan({ s, c, mode }: { s: number; c: Palette; mode: Mode }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  // Ferido perde uma das rêmiges; fraco, o leque desfalca e fecha; derrotado, fica fechado no chão.
  const spread = [1, 1, 0.9, 0.55, 0.3][s]
  const fan = FAN.filter((_, k) => s < 3 || k % 3 !== 1)
  return (
    <g>
      {STREAMERS.slice(0, s >= 2 ? 1 : 2).map(([deg, len, curl], k) => (
        <Flutter key={k} base={[0, 0]} amp={amp * 1.6} dur={1.3 + k * 0.3} delay={k * 0.4}>
          <Feather f={plume([-4, 0], deg * spread, len * (s >= 3 ? 0.8 : 1), 4.2, curl, 1000 + k)} fill={c.quetzal[s]} tip={c.covert[s]} shaft={c.shaft[s]} />
          {/* O ocelo azul perto da ponta, como o das rêmiges do quetzal. */}
          <ellipse cx={num(len * 0.82 - 4)} cy={num(curl * len * 0.06)} rx={5} ry={2.6} transform={`rotate(${num(deg * spread)} -4 0)`} fill={c.flight[s]} opacity={0.75} />
        </Flutter>
      ))}
      {fan.map(([deg, len], k) => (
        <Flutter key={k} base={[0, 0]} amp={amp * 0.8} dur={1 + noise(k + 1010) * 0.5} delay={noise(k + 1020)}>
          <Feather f={plume([-6, 0], deg * spread, len, 5.6, deg > 0 ? 0.8 : -0.8, k + 1030)} fill={k % 2 ? c.covert[s] : c.flight[s]} tip={k % 2 ? c.flight[s] : c.covert[s]} shaft={c.shaft[s]} />
          {/* Ocelo: o olho turquesa com o miolo escuro perto da ponta de cada pena do leque. */}
          <g transform={`rotate(${num(deg * spread)} -6 0)`}>
            <ellipse cx={num(len * 0.72 - 6)} cy={0} rx={4} ry={2.8} fill={c.quetzal[s]} opacity={0.85} />
            <ellipse cx={num(len * 0.72 - 6)} cy={0} rx={2} ry={1.4} fill={c.tip[s]} />
            <circle cx={num(len * 0.72 - 6.8)} cy={-0.6} r={0.6} fill="#FFFFFF" opacity={0.7} />
          </g>
        </Flutter>
      ))}
      {[-30, -10, 10, 30].map((deg, k) => <Feather key={k} f={plume([-10, 0], deg * spread, 18, 4.4, 0, k + 1040)} fill={c.covert[s]} tip={c.quetzal[s]} shaft={c.shaft[s]} />)}
      {/* Anel de coberteiras curtas onde o leque nasce, cobrindo as raízes. */}
      {[-56, -34, -12, 12, 34, 56].map((deg, k) => <Feather key={k} f={plume([-14, 0], deg * spread, 11, 3.6, 0, k + 1050)} fill={k % 2 ? c.skin[s] : c.covert[s]} tip={c.far[s]} shaft={c.shaft[s]} flat />)}
    </g>
  )
}

/* ------------------------------------------------------------------ Vento ------------------------------------------------------------------ */

// Correntes de ar passando pelo corpo (da frente para trás), cada uma uma curva longa com um traço que corre nela.
const STREAKS = ['M60 140C160 120 260 150 360 132C450 116 540 128 660 110', 'M40 196C140 186 220 210 300 200C380 190 430 168 520 176', 'M80 262C180 252 280 270 380 262C480 254 560 272 660 260', 'M120 90C200 70 300 92 380 70C440 54 520 66 600 48', 'M20 230C90 226 160 240 230 232']
// Espirais do sopro no ataque, saindo da boca para a frente: (x, y, raio, atraso).
const WHORLS: [number, number, number, number][] = [[150, 100, 9, 0], [118, 92, 12, 0.08], [88, 108, 14, 0.16], [56, 96, 16, 0.24], [30, 112, 12, 0.32]]
const whorl = ([x, y, r]: number[]) => `M${x + r} ${y}a${r} ${r} 0 1 0 ${num(-r * 0.4)} ${num(r * 0.9)}a${num(r * 0.6)} ${num(r * 0.6)} 0 1 1 ${num(r * 0.2)} ${num(-r * 1.1)}a${num(r * 0.3)} ${num(r * 0.3)} 0 1 0 ${num(-r * 0.3)} ${num(r * 0.5)}`
// Penas que voam no golpe: onde estavam no corpo e para onde vão (dx, dy, giro).
const PLUCKS = Array.from({ length: 18 }, (_, k) => ({
  at: (k < 12 ? [370 + noise(k + 1100) * 170, 150 + noise(k + 1110) * 80] : [420 + noise(k + 1100) * 140, 40 + noise(k + 1110) * 100]) as Pt,
  dx: 40 + noise(k + 1120) * 90,
  dy: -60 - noise(k + 1130) * 70,
  turn: (noise(k + 1140) - 0.5) * 540,
  deg: noise(k + 1150) * 360,
}))
const vars = (v: Record<string, string | number>) => v as CSSProperties

// O que o jato do ataque arranca e leva: folhas de pirul, terra e pedrinhas, de baixo da boca para a frente (dx, dy).
const DEBRIS = Array.from({ length: 14 }, (_, k) => ({
  at: [150 - noise(k + 1900) * 40, 100 + (noise(k + 1910) - 0.5) * 30] as Pt,
  dx: -120 - noise(k + 1920) * 120,
  dy: (noise(k + 1930) - 0.5) * 60,
  kind: k % 3,
  turn: (noise(k + 1940) - 0.5) * 900,
}))

// Espirais de vento girando em volta dele, numa órbita achatada, enquanto está forte.
const AURA = [0, 1, 2, 3]

function Wind({ s, c }: { s: number; c: Palette }) {
  return (
    <g>
      {s < 2 && (
        <g transform="translate(430 170) scale(1 .42)">
          {AURA.map((k) => (
            <g key={k} className="wind-orbit" style={vars({ '--i': k })}>
              <g transform="translate(250 0) scale(1 2.2)" opacity={s === 0 ? 0.5 : 0.3}>
                <path d={whorl([0, 0, 7])} fill="none" stroke="#EAF8FF" strokeWidth={1.4} strokeLinecap="round" />
                <path d="M7 0C12 -4 18 -4 22 0" fill="none" stroke="#EAF8FF" strokeWidth={0.8} strokeLinecap="round" />
              </g>
            </g>
          ))}
        </g>
      )}
      {s < 4 && STREAKS.slice(0, 5 - s).map((d, k) => (
        <path key={k} className="wind-streak" d={d} fill="none" stroke="#EAF8FF" strokeWidth={k % 2 ? 0.9 : 1.4} strokeLinecap="round" opacity={[0.4, 0.35, 0.25, 0.14][s]} style={vars({ '--i': k, '--d': noise(k + 1160) })} />
      ))}
      <g className="wind-gust" fill="none" strokeLinecap="round">
        {WHORLS.map((w, k) => (
          <g key={k} style={vars({ '--d': `${w[3]}s` })}>
            <path d={whorl(w)} stroke="#FFFFFF" strokeWidth={2.2} opacity={0.75} />
            <path d={whorl(w)} stroke="#7FD3FF" strokeWidth={0.8} />
          </g>
        ))}
        <path d="M170 104C130 100 90 112 40 104M168 110C126 116 84 124 30 120M166 98C128 86 90 84 50 76" stroke="#EAF8FF" strokeWidth={1.2} opacity={0.6} />
        {DEBRIS.map(({ at: [x, y], dx, dy, kind, turn }, k) => {
          const style = vars({ '--d': `${num(0.04 + k * 0.025)}s`, '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--r': `${num(turn)}deg` })
          if (kind === 1) return <circle key={k} className="wind-debris" style={style} cx={x} cy={y} r={1.3} fill="#9A8A6A" />
          return kind === 0
            ? <path key={k} className="wind-debris" style={style} d={`M${x} ${y}q3 -2.4 6 0q-3 2.4 -6 0Z`} fill="#6E8E4A" stroke="#3A5228" strokeWidth={0.4} />
            : <path key={k} className="wind-debris" style={style} d={`M${x} ${y}l2 -1.4l1.8 1l-0.6 1.8l-2.2 0.4Z`} fill="#7A7468" stroke="#3A3832" strokeWidth={0.3} />
        })}
        {/* Onda de choque diante da boca e a poeira que o jato levanta do chão à frente. */}
        <g style={vars({ '--d': '0.05s' })}><ellipse cx={120} cy={104} rx={16} ry={30} stroke="#EAF8FF" strokeWidth={1.6} opacity={0.7} /></g>
        <g style={vars({ '--d': '0.2s' })}><path d="M40 308C50 292 70 288 86 296C98 286 118 290 122 306" fill="#CDBFA4" stroke="none" opacity={0.5} /></g>
      </g>
      {PLUCKS.map(({ at: p, dx, dy, turn, deg }, k) => (
        <g key={k} className="wind-pluck" style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--r': `${num(turn)}deg`, '--i': k })}>
          <Feather f={plume(p, deg, 12, 2.8, 1, k + 1170)} fill={k % 3 ? c.covert[s] : c.quetzal[s]} tip={c.flight[s]} shaft={c.shaft[s]} />
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------------ Pedra ------------------------------------------------------------------ */

// Rachaduras da estátua: tronco quebrado em zigue-zague, com um ramo.
const crack = (p: Pt, deg: number, len: number, seed: number) => {
  const pts = samples(5).map((u, k): Pt => add(add(p, polar(u * len, deg)), polar((noise(seed + k) - 0.5) * 6, deg + 90)))
  const fork = add(pts[2], polar(len * 0.35, deg + (noise(seed + 9) > 0.5 ? 40 : -40)))
  return `M${pts.map(pt).join('L')}M${pt(pts[2])}L${pt(fork)}`
}
const CRACKS = [crack([372, 158], 70, 40, 1200), crack([452, 150], 100, 34, 1210), crack([506, 172], 60, 30, 1220), crack([318, 128], 52, 36, 1230), crack([214, 78], 20, 22, 1240), crack([360, 236], 90, 40, 1250), crack([484, 236], 85, 44, 1260), crack([420, 60], 40, 50, 1270), crack([500, 40], 70, 42, 1280)].join('')
// Liquens e o que restou da pintura (vermelho e turquesa, como nas esculturas de Teotihuacan).
const LICHEN: [Pt, number, number, string][] = [[[468, 156], 12, 5, '#9FA05A'], [[386, 174], 8, 5, '#C9C6A8'], [[300, 120], 7, 4, '#9FA05A'], [[520, 200], 9, 6, '#C9C6A8'], [[452, 70], 10, 6, '#9FA05A'], [[350, 270], 7, 4, '#C9C6A8'], [[486, 262], 8, 5, '#9FA05A']]
const PIGMENT: [Pt, number, number, string][] = [[[262, 56], 14, 8, '#A8453A'], [[372, 196], 12, 18, '#3FA7A0'], [[420, 210], 20, 10, '#A8453A'], [[500, 100], 22, 12, '#3FA7A0'], [[334, 226], 8, 8, '#A8453A']]
// Lascas que estouram da pedra ao acordar: espalhadas pelo corpo, cada uma com o rumo e o giro da queda.
const SHARDS = Array.from({ length: 34 }, (_, k) => {
  const zone = [[[440, 196], 90, 40], [[320, 150], 50, 50], [[230, 80], 50, 22], [[470, 90], 100, 70], [[370, 260], 20, 40], [[490, 260], 25, 40]][k % 6] as [Pt, number, number]
  const p = add(zone[0], [(noise(k + 1300) - 0.5) * 2 * zone[1], (noise(k + 1310) - 0.5) * 2 * zone[2]])
  const r = 2.5 + noise(k + 1320) * 4
  const d = samples(5).slice(0, -1).map((u, j) => pt(add(p, polar(r * (0.6 + noise(k * 7 + j + 1330) * 0.6), u * 360 + noise(k + 1340) * 40)))).join('L')
  return { d: `M${d}Z`, dx: (noise(k + 1350) - 0.3) * 140, dy: 40 + noise(k + 1360) * 90, turn: (noise(k + 1370) - 0.5) * 720 }
})

// A frente da pedra ao voltar a dormir: uma borda serrilhada de crosta que sobe dos pés até a crista, com poeira de pedra.
const CREEP = `M60 0${samples(29).slice(1).map((u, k) => `L${num(60 + u * 600)} ${num((noise(k + 1960) - 0.5) * 10)}`).join('')}`

function Statue() {
  return (
    <g className="wind-stone">
      {LICHEN.map(([p, rx, ry, fill], k) => <path key={k} d={blob(p, rx, ry, k * 17 + 1400, 0.6)} fill={fill} opacity={0.45} />)}
      {PIGMENT.map(([p, rx, ry, fill], k) => <path key={k} d={blob(p, rx, ry, k * 13 + 1420, 0.5)} fill={fill} opacity={0.22} style={{ mixBlendMode: 'multiply' }} />)}
      <path d={CRACKS} fill="none" stroke="#2E2C28" strokeWidth={1} strokeLinejoin="round" opacity={0.7} />
      <path d={CRACKS} fill="none" stroke="#D8D4C6" strokeWidth={0.5} opacity={0.5} transform="translate(0.7 0.7)" />
      <g className="wind-creep">
        <path d={CREEP} fill="none" stroke="#8E8B80" strokeWidth={6} strokeLinejoin="round" opacity={0.6} />
        <path d={CREEP} fill="none" stroke="#D8D4C6" strokeWidth={1.2} strokeLinejoin="round" />
        {samples(12).map((u, k) => <circle key={k} cx={num(80 + u * 560)} cy={num(4 + noise(k + 1990) * 6)} r={1 + noise(k + 2000)} fill="#A9A598" />)}
      </g>
    </g>
  )
}

// Ao acordar: as rachaduras acendem com o vento de dentro, as lascas estouram e caem, e um anel de poeira sobe.
function Waking() {
  return (
    <g className="wind-waking">
      <path className="wind-crack" d={CRACKS} fill="none" stroke="#BFF2FF" strokeWidth={2.4} strokeLinejoin="round" />
      <path className="wind-crack" d={CRACKS} fill="none" stroke="#FFFFFF" strokeWidth={0.8} />
      {SHARDS.map(({ d, dx, dy, turn }, k) => (
        <path key={k} className="wind-shard" d={d} fill={k % 3 ? '#8E8B80' : '#A9A598'} stroke="#3A3832" strokeWidth={0.5} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--r': `${num(turn)}deg`, '--i': k })} />
      ))}
      <ellipse className="wind-dust" cx={420} cy={300} rx={200} ry={18} fill="#CDBFA4" />
    </g>
  )
}

/* ------------------------------------------------------------------ Patas ------------------------------------------------------------------ */

/**
 * Calças de penas no osso de cima (ombro ou coxa), no sistema dele: fileiras de penas de contorno deitadas para a
 * ponta da pata, de baixo para cima (a de cima cobre a raiz da de baixo, como telhas), e a franja mais comprida caindo
 * sobre o cotovelo ou o joelho, balançando no vento. Ferida, a coxa perde penas e sangra; fraca, também o ombro.
 */
const TROUSER_ROWS = [0.7, 0.56, 0.42, 0.28, 0.14, 0]
const LIMB_WOUND: Record<'front' | 'hind', [number, number, number]> = { front: [0.5, 0.3, 3], hind: [0.45, -0.25, 2] }

function Trousers({ kind, s, c, mode }: { kind: 'front' | 'hind'; s: number; c: Palette; mode: Mode }) {
  const limb = kind === 'front' ? FRONT_LIMB : HIND_LIMB
  const [a, b] = limb.rest
  const deg = angleOf(a, b)
  const len = dist(a, b)
  const [ux, uy] = polar(1, deg)
  const half = (u: number) => limb.half[0] + (limb.half[1] - limb.half[0]) * u + limb.bulge[0] * Math.sin(Math.PI * u)
  const on = (u: number, v: number): Pt => [a[0] + ux * u * len - uy * v * half(u), a[1] + uy * u * len + ux * v * half(u)]
  const amp = mode === 'stone' ? 0 : WIND[s]
  const [wu, wv, from] = LIMB_WOUND[kind]
  return (
    <g>
      {samples(5).map((v, k) => {
        const p = on(0.84, v * 1.6 - 0.8)
        return (
          <Flutter key={k} base={p} amp={amp * 0.4} dur={1.2 + noise(k + 1500) * 0.4} delay={noise(k + 1510)}>
            <Feather f={plume(p, deg + (v - 0.5) * 16, 24, 4.6, 0.6, k + 1520)} fill={k % 2 ? c.covert[s] : c.skin[s]} tip={c.quetzal[s]} shaft={c.shaft[s]} />
          </Flutter>
        )
      })}
      {TROUSER_ROWS.map((u, row) => samples(4).map((v, k) => (
        <Feather key={`${row}-${k}`} f={plume(on(u, (v * 2 - 1) * 0.82), deg + (v - 0.5) * 12 + 6, 17, 5, 0.3, row * 10 + k + 1540)} fill={(row + k) % 3 ? c.skin[s] : c.covert[s]} tip={c.far[s]} shaft={c.shaft[s]} flat />
      )))}
      {s >= from && (
        <g>
          <path d={blob(on(wu, wv), 8, 6, kind === 'front' ? 1600 : 1610, 0.5, deg)} fill={RAW} stroke="#6A2A2A" strokeWidth={0.6} />
          <path d={samples(4).map((u) => `M${pt(on(wu - 0.08 + u * 0.16, wv - 0.2 + noise(u * 9 + 1620) * 0.4))}l1.8 -1.2`).join('')} stroke="#4A1E1E" strokeWidth={0.8} strokeLinecap="round" />
          <path d={`M${pt(on(wu - 0.15, wv + 0.3))}L${pt(on(wu + 0.12, wv - 0.35))}`} stroke="#2E0807" strokeWidth={3} strokeLinecap="round" />
          <path d={`M${pt(on(wu - 0.15, wv + 0.3))}L${pt(on(wu + 0.12, wv - 0.35))}`} stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" />
        </g>
      )}
    </g>
  )
}

/* ------------------------------------------------------------------ Mandíbula ------------------------------------------------------------------ */

// Barba de penas sob o queixo, presa à mandíbula (abre com ela): curta na frente e mais longa para a garganta.
const BEARD: Pt[] = [[176, 130], [186, 133], [198, 135], [210, 137], [222, 138.5], [234, 139], [246, 138.5], [258, 137], [268, 135]]

function Beard({ s, c, mode }: { s: number; c: Palette; mode: Mode }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  return (
    <g>
      {BEARD.map((p, k) => (
        <Flutter key={k} base={p} amp={amp * 0.35} dur={1 + noise(k + 1640) * 0.5} delay={noise(k + 1650)}>
          <Feather f={plume(p, 84 - k * 4 + (s === 4 ? -30 : 0), 8 + k * 1.6, 2.6, 0.5, k + 1660)} fill={k < 4 ? c.belly[s] : c.covert[s]} tip={k < 4 ? c.covert[s] : c.quetzal[s]} shaft={c.shaft[s]} />
        </Flutter>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------------ Escapulares ------------------------------------------------------------------ */

// Escapulares: o leque de penas do ombro, deitado para trás sobre o dorso (da última para a primeira, que fica por
// cima). Vão com o tronco, embaixo da asa de cá, que as cobre ao abrir e fechar.
const SCAPULARS = samples(8).map((u): [Pt, number, number] => [[384 + u * 40, 158 + u * 10 - Math.sin(u * Math.PI) * 4], -16 + u * 26, 42 - u * 14]).reverse()

function Scapulars({ s, c, mode }: { s: number; c: Palette; mode: Mode }) {
  const amp = mode === 'stone' ? 0 : WIND[s]
  return (
    <g>
      {SCAPULARS.map(([p, deg, len], k) => (
        <Flutter key={k} base={p} amp={amp * 0.5} dur={1.1 + noise(k + 1680) * 0.5} delay={noise(k + 1690)}>
          <Feather f={plume(p, deg + (s >= 3 ? 16 : 0), len * (s >= 2 && k % 3 === 0 ? 0.6 : 1), 5.6, -0.6, k + 1700)} fill={[c.covert[s], c.flight[s], c.quetzal[s]][k % 3]} tip={k % 3 === 1 ? c.covert[s] : c.tip[s]} shaft={c.shaft[s]} />
        </Flutter>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------------ Em volta do corpo ------------------------------------------------------------------ */

// Penas que se soltam sozinhas do corpo ferido e o vento leva para trás, sem parar (mais quanto mais ferido).
const MOLT_FROM: Pt[] = [[420, 170], [470, 160], [380, 200], [510, 190], [440, 230], [350, 150]]
const MOLTING = [0, 2, 4, 6, 0]
// Pés no chão (x, y) e a fase do passo em que cada um pousa, para a poeira subir ali: de cá frente e trás, de lá.
const FEET: [number, number, number][] = [[320, 307, 0.25], [468, 307, 0], [344, 304, 0.75], [498, 303, 0.5]]
// Gotas da chuva de Tláloc pousadas nas penas do dorso e do pescoço, e as que escorrem.
const BEADS: Pt[] = [[400, 150], [430, 148], [462, 150], [494, 156], [520, 168], [352, 160], [330, 140], [312, 124], [372, 156], [446, 162]]

function Molt({ s, c }: { s: number; c: Palette }) {
  return (
    <g>
      {MOLT_FROM.slice(0, MOLTING[s]).map((p, k) => (
        <g key={k} className="wind-molt" style={vars({ '--dx': `${num(170 + noise(k + 1720) * 90)}px`, '--dy': `${num((noise(k + 1730) - 0.6) * 90)}px`, '--r': `${num(240 + noise(k + 1740) * 360)}deg`, '--t': `${num(3 + noise(k + 1750) * 2)}s`, '--d': `${num(-k * 0.9)}s` })}>
          <Feather f={plume(p, noise(k + 1760) * 360, 11, 2.6, 1.2, k + 1770)} fill={k % 2 ? c.covert[s] : c.quetzal[s]} tip={c.flight[s]} shaft={c.shaft[s]} />
        </g>
      ))}
    </g>
  )
}

function Dust() {
  return (
    <g>
      {FEET.map(([x, y, phase], k) => (
        <g key={k} className="wind-puff" style={vars({ '--p': phase })}>
          {[0, 1, 2].map((j) => <circle key={j} cx={x + j * 5 - 4} cy={y - j * 1.5} r={2.4 + j} fill="#CDBFA4" style={vars({ '--j': j })} />)}
        </g>
      ))}
    </g>
  )
}

function Rain() {
  return (
    <g>
      {BEADS.map(([x, y], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={1.6} ry={1.2} fill="#DDF3FF" opacity={0.75} />
          <ellipse cx={x + 0.4} cy={y + 0.5} rx={1} ry={0.6} fill="#2A4060" opacity={0.4} />
          <circle cx={x - 0.5} cy={y - 0.4} r={0.45} fill="#FFFFFF" />
          {k % 3 === 0 && <ellipse className="wind-drip" cx={x} cy={y + 2} rx={0.9} ry={1.4} fill="#DDF3FF" opacity={0.7} style={vars({ '--d': `${num(-noise(k + 1780) * 2)}s` })} />}
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------------ Oferendas ------------------------------------------------------------------ */

/**
 * Oferendas ao pé do pedestal da estátua: o incensário de barro de três pés com o copal fumegando, a concha-trompete
 * (atecocolli) do deus, o prato com espigas de milho amarelo, azul e vermelho, um colar de contas de jade e flores de
 * cempasúchil. Ao acordar, o vento apaga a fumaça e as leva junto com o pedestal.
 */
const MARIGOLDS: Pt[] = [[256, 326], [272, 329], [288, 327], [534, 327], [552, 329], [566, 326]]
const EARS: [Pt, number, string][] = [[[580, 314], -14, '#E8C04A'], [[592, 313], 4, '#4A5A9A'], [[604, 315], 18, '#A83A3A']]
const BEAD_STRAND = samples(9).map((u): Pt => [612 + u * 30, 326 - Math.sin(u * Math.PI) * 5])
const SMOKE = ['M206 296C200 280 214 268 206 252C198 236 212 222 204 204', 'M210 296C220 282 206 270 216 256C226 242 214 230 222 214', 'M202 296C194 286 198 276 192 266C186 256 194 246 188 236']

function Marigold({ at: [x, y] }: { at: Pt }) {
  return (
    <g>
      {samples(9).slice(0, -1).map((u, k) => <circle key={k} cx={num(x + Math.cos(u * 2 * Math.PI) * 2.6)} cy={num(y + Math.sin(u * 2 * Math.PI) * 1.6)} r={1.6} fill="#E8862A" />)}
      <circle cx={x} cy={y} r={2} fill="#F4A83A" />
      <circle cx={x} cy={y} r={0.8} fill="#B85A14" />
    </g>
  )
}

function Offerings() {
  return (
    <g className="wind-offering">
      <defs>
        <radialGradient id="wind-ember">
          <stop offset="0" stopColor="#FFE08A" />
          <stop offset=".5" stopColor="#FF8A2A" stopOpacity={0.8} />
          <stop offset="1" stopColor="#B8300E" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="wind-jade" cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#E6FFF4" />
          <stop offset=".35" stopColor="#3FB08F" />
          <stop offset="1" stopColor="#0E3A2C" />
        </radialGradient>
        <linearGradient id="wind-clay" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7A3A22" />
          <stop offset=".45" stopColor="#B86A42" />
          <stop offset="1" stopColor="#6A2E1A" />
        </linearGradient>
      </defs>
      {/* Incensário: os três pés, a tigela com a faixa vermelha e os cravos, a brasa e a fumaça do copal. */}
      <path d="M192 316l-3 10h5l2 -10M204 317l0 11h5l-1 -11M216 316l3 10h-5l-2 -10" fill="#6A2E1A" stroke="#3A160A" strokeWidth={0.5} />
      <path d="M186 298L226 298L218 317L194 317Z" fill="url(#wind-clay)" stroke="#3A160A" strokeWidth={0.7} />
      <path d="M189 304H223L221 309H191Z" fill="#9A2A1E" opacity={0.8} />
      {samples(6).map((u, k) => <path key={k} d={`M${num(191 + u * 30)} 312l2 -3l2 3Z`} fill="#C88A5A" stroke="#3A160A" strokeWidth={0.4} />)}
      <ellipse cx={206} cy={298} rx={20} ry={3.4} fill="#4A1E10" stroke="#3A160A" strokeWidth={0.6} />
      <ellipse className="wind-glow" cx={206} cy={297} rx={14} ry={3} fill="url(#wind-ember)" />
      <g className="wind-copal" fill="none" strokeLinecap="round">
        {SMOKE.map((d, k) => <path key={k} d={d} stroke="#ECE6DA" strokeWidth={3 - k * 0.6} opacity={0.3} style={vars({ '--i': k })} />)}
      </g>
      {/* Concha-trompete: a espiral, a boca rosada e o bocal de cera. */}
      <path d="M228 326C226 318 234 312 244 314C254 316 262 322 260 328C252 330 236 330 228 326Z" fill="#EADBC4" stroke="#6A5440" strokeWidth={0.6} />
      <path d="M244 314C240 318 242 324 248 324C252 324 252 320 249 319" fill="none" stroke="#9A7E60" strokeWidth={0.6} />
      <path d="M252 318C258 320 262 324 260 328C256 329 252 327 252 324Z" fill="#E8A8A0" />
      <path d="M228 326L222 327L223 324Z" fill="#5A3A20" />
      {/* Prato com as espigas, cada uma com os grãos em fileiras e a palha aberta. */}
      <ellipse cx={592} cy={321} rx={24} ry={5} fill="url(#wind-clay)" stroke="#3A160A" strokeWidth={0.6} />
      {EARS.map(([[x, y], rot, fill], k) => (
        <g key={k} transform={`rotate(${rot} ${x} ${y})`}>
          <path d={`M${x - 3} ${y + 6}Q${x - 8} ${y - 2} ${x - 2} ${y - 9}M${x + 3} ${y + 6}Q${x + 8} ${y - 2} ${x + 2} ${y - 9}`} fill="#C8B888" stroke="#7A6A40" strokeWidth={0.4} />
          <ellipse cx={x} cy={y - 2} rx={3.4} ry={8} fill={fill} stroke="#3A2A1A" strokeWidth={0.5} />
          {samples(5).slice(1, -1).flatMap((u) => [-1.5, 0, 1.5].map((dx) => <circle key={`${u}${dx}`} cx={num(x + dx)} cy={num(y - 9 + u * 14)} r={0.6} fill="#000" opacity={0.25} />))}
        </g>
      ))}
      {BEAD_STRAND.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={1.8} fill="url(#wind-jade)" stroke="#0E3A2C" strokeWidth={0.4} />)}
      {MARIGOLDS.map((p, k) => <Marigold key={k} at={p} />)}
    </g>
  )
}

/* ------------------------------------------------------------------ Derrota ------------------------------------------------------------------ */

// Penas arrancadas deitadas no chão molhado em volta do corpo caído, e as poças onde a chuva cai.
const FALLEN = Array.from({ length: 18 }, (_, k) => ({ at: [120 + noise(k + 1800) * 540, 312 + noise(k + 1810) * 14] as Pt, deg: noise(k + 1820) * 360, len: 16 + noise(k + 1830) * 12 }))
const PUDDLES: [Pt, number][] = [[[180, 322], 26], [[330, 326], 18], [[600, 320], 30], [[470, 327], 14]]

function Fallen({ c }: { c: Palette }) {
  return (
    <g>
      {PUDDLES.map(([[x, y], r], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.16} fill="#4E5E6E" opacity={0.7} />
          <ellipse cx={x - r * 0.3} cy={y - 0.6} rx={r * 0.4} ry={r * 0.04} fill="#E0E8F0" opacity={0.4} />
          {[0, 1].map((j) => <ellipse key={j} className="wind-ripple" cx={num(x + (noise(k * 3 + j + 1840) - 0.5) * r)} cy={y} rx={4} ry={0.8} fill="none" stroke="#DDE6EE" strokeWidth={0.5} style={vars({ '--d': `${num(-noise(k * 3 + j + 1850) * 1.6)}s` })} />)}
        </g>
      ))}
      {FALLEN.map(({ at: [x, y], deg, len }, k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) scale(1 .55) translate(${num(-x)} ${num(-y)})`}>
          <Feather f={plume([x, y], deg, len, 3, 1, k + 1860)} fill={[c.covert[4], c.quetzal[4], c.flight[4]][k % 3]} tip={c.tip[4]} shaft={c.shaft[4]} />
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------------ Aves ------------------------------------------------------------------ */

/**
 * Quetzal macho de perfil, voltado para a esquerda: corpo verde iridescente, peito vermelho, a crista em pente, o bico
 * amarelo, a asa que bate (SMIL, no relógio do dragão) e as duas coberteiras da cauda longas, ondulando atrás.
 */
function Quetzal({ flap }: { flap: number }) {
  return (
    <g>
      <path d="M8 1C22 2 36 -2 50 4M8 2C22 6 34 6 46 12" fill="none" stroke="#1E9A6A" strokeWidth={1.6} strokeLinecap="round">
        <animate attributeName="d" dur="1.4s" repeatCount="indefinite" values="M8 1C22 2 36 -2 50 4M8 2C22 6 34 6 46 12;M8 1C22 -2 36 4 50 0M8 2C22 2 34 10 46 8;M8 1C22 2 36 -2 50 4M8 2C22 6 34 6 46 12" />
      </path>
      <ellipse cx={0} cy={0} rx={9} ry={5} fill="#1E9A6A" stroke="#0A3A28" strokeWidth={0.5} />
      <path d="M-6 2C-2 6 4 6 7 3C4 1 -2 1 -6 2Z" fill="#C8202A" />
      <path d="M6 2C8 4 10 4 12 3" fill="none" stroke="#F4F0E6" strokeWidth={1.2} strokeLinecap="round" />
      <circle cx={-7} cy={-3} r={4} fill="#24B07A" stroke="#0A3A28" strokeWidth={0.5} />
      <path d="M-10 -5C-8 -9 -5 -9 -3 -6" fill="#24B07A" stroke="#0A3A28" strokeWidth={0.5} />
      <path d="M-11 -3L-14 -2L-11 -1.6Z" fill="#E8C04A" />
      <circle cx={-8.4} cy={-3.6} r={0.8} fill="#000" />
      <path d="M-2 -2C2 -10 8 -12 12 -10C8 -6 4 -3 1 -1Z" fill="#168A5A" stroke="#0A3A28" strokeWidth={0.5}>
        <animateTransform attributeName="transform" type="scale" dur={`${flap}s`} repeatCount="indefinite" values="1 1;1 -0.6;1 1" />
      </path>
    </g>
  )
}

// Os quetzais que acompanham o deus voando alto atrás dele enquanto está forte: (y, escala, duração, atraso).
const FLOCK: [number, number, number, number][] = [[30, 0.7, 14, 0], [52, 0.5, 18, -7], [18, 0.4, 22, -13]]

function Flock() {
  return (
    <g>
      {FLOCK.map(([y, k, dur, delay], i) => (
        <g key={i} className="wind-fly" style={vars({ '--t': `${dur}s`, '--d': `${delay}s` })}>
          <g transform={`translate(720 ${y}) scale(${k})`}>
            <Quetzal flap={0.3 + i * 0.05} />
          </g>
        </g>
      ))}
    </g>
  )
}

/**
 * O ninho de beija-flor (huitzitzilin, a ave dos guerreiros mortos) que fez casa no focinho da estátua: a taça de fibra
 * e líquen com dois ovinhos, e o beija-flor pairando em cima. Ao acordar, ele foge e o ninho cai com as lascas.
 */
const NEST: Pt = [204, 92]

function Nest() {
  const [x, y] = NEST
  return (
    <g>
      <g className="wind-nest">
        {/* Forro de penugem e uma pena verde de quetzal que o beija-flor trançou na borda. */}
        <path d={`M${x + 4} ${y - 3}Q${x + 12} ${y - 14} ${x + 22} ${y - 16}`} fill="none" stroke="#1E9A6A" strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M${x + 4} ${y - 3}Q${x + 12} ${y - 14} ${x + 22} ${y - 16}`} fill="none" stroke="#E8C04A" strokeWidth={0.4} />
        {[-6, -1, 5].map((dx, k) => <circle key={k} cx={x + dx} cy={y - 3.4} r={1.6} fill="#F4F0E6" opacity={0.8} />)}
        <path d={`M${x - 9} ${y - 4}Q${x - 8} ${y + 6} ${x} ${y + 6}Q${x + 8} ${y + 6} ${x + 9} ${y - 4}Z`} fill="#8A7A5A" stroke="#4A3A22" strokeWidth={0.6} />
        <path d={samples(6).map((u) => `M${num(x - 8 + u * 16)} ${y - 3}q${num((noise(u * 7 + 2010) - 0.5) * 4)} 4 0 8`).join('')} fill="none" stroke="#5A4A30" strokeWidth={0.5} />
        <ellipse cx={x - 2.5} cy={y - 4} rx={2} ry={1.4} fill="#F4F0E6" />
        <ellipse cx={x + 2} cy={y - 4.2} rx={2} ry={1.4} fill="#F4F0E6" />
        <path d={`M${x - 9} ${y - 4}Q${x} ${y - 1} ${x + 9} ${y - 4}`} fill="none" stroke="#9FA05A" strokeWidth={1.6} />
      </g>
      <g className="wind-hummer">
        <g transform={`translate(${x + 2} ${y - 16})`}>
          <path d="M-9 -1L-4 -0.4" stroke="#1A1A1A" strokeWidth={0.6} />
          <ellipse cx={0} cy={0} rx={4} ry={2.2} fill="#2EA87A" transform="rotate(-20)" />
          <circle cx={-3.4} cy={-1} r={1.8} fill="#1E8A6A" />
          <path d="M-3 0.6Q-1 2.6 1 1.6" fill="none" stroke="#C83A6A" strokeWidth={1.2} />
          {/* Cauda bifurcada e o reflexo rubi da garganta (gorjal), que só brilha de um ângulo. */}
          <path d="M3 1L8 3.4L5.4 1.2Z" fill="#1E6A4A" />
          <path d="M3 0.6L8 0.4L5.2 -0.2Z" fill="#164E38" />
          <path d="M-4.6 0.2Q-3.6 1.6 -2.2 1.2" fill="none" stroke="#FF6A9A" strokeWidth={0.5} opacity={0.8} />
          <ellipse cx={1} cy={-3} rx={1.4} ry={4} fill="#DDF3FF" opacity={0.5}>
            <animate attributeName="ry" dur="0.08s" repeatCount="indefinite" values="4;1;4" />
          </ellipse>
        </g>
      </g>
    </g>
  )
}

/* ------------------------------------------------------------------ Aparência ------------------------------------------------------------------ */

const lookOf = (s: number, mode: Mode): DragonLook => {
  const c = mode === 'stone' ? STONE : LIVE
  return {
    name: 'Dragão do vento',
    // Pernas de ave: passada longa e alta, e o tendão flexor fecha os dedos mais e mais depressa ao erguer o pé.
    step: { lift: 13, push: 0.5, reach: 1.6, toe: { flex: 1.5, lag: 0.5 } },
    skin: c.skin,
    far: c.far,
    belly: c.belly,
    membrane: c.membrane,
    farMembrane: c.farMembrane,
    eye: c.eye,
    fire: GUST,
    ember: c.ember,
    light: c.light,
    tornFrom: 2,
    scene: (s, speed) => (
      <>
        <WingDefs />
        <Teotihuacan s={s} speed={speed} calm={mode === 'stone'} plinth={mode !== 'live'} />
        {mode !== 'stone' && s < 2 && !STILL && <Flock />}
      </>
    ),
    plumage: (s) => <TailFan s={s} c={c} mode={mode} />,
    wing: (id, far) => <Plumes id={id} far={far} c={c} s={s} mode={mode} />,
    head: (s, jaw) => <Head s={s} c={c} mode={mode} jaw={jaw} />,
    jaw: (s) => <Beard s={s} c={c} mode={mode} />,
    neck: (s) => <Neck s={s} c={c} mode={mode} />,
    torso: (s) => (
      <>
        <Torso s={s} c={c} mode={mode} />
        <Scapulars s={s} c={c} mode={mode} />
      </>
    ),
    limb: (kind, s) => <Trousers kind={kind} s={s} c={c} mode={mode} />,
    over: (s, _event, speed) => (mode === 'stone' ? <><Statue /><Nest /></> : (
      <>
        {mode === 'wake' && <><Waking /><Nest /></>}
        {speed > 0 && !STILL && <Dust />}
        {s === 3 && <Rain />}
        <Wind s={s} c={c} />
        {!STILL && <Molt s={s} c={c} />}
      </>
    )),
    ground: (s) => (mode === 'live' ? s === 4 && <svg overflow="visible"><Fallen c={c} /></svg> : <Offerings />),
  }
}

/**
 * Com a vida acima de LURE, a estátua de pedra parada sobre o pedestal; ao cair abaixo dela (wake), a cor volta, a
 * pedra estoura e ele desce andando; curado de volta (sleep), a cor some até a pedra e só então ele para.
 */
export function WindDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(props.hp, props.max)
  const lure = props.max > 0 && props.hp / props.max > LURE
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<'still' | 'wake' | 'sleep'>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const statue = lure && entry === 'still'
  const mode: Mode = lure ? 'stone' : entry === 'wake' ? 'wake' : 'live'
  const look = useMemo(() => lookOf(s, mode), [s, mode])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (statue) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [statue])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`wind-lair ${entry} ${statue ? 'statue' : ''}`}>
      <Dragon {...props} look={look} />
    </div>
  )
}
