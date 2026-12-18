import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, blob, curveOf, DefsScope, noise, num, polar, pt, samples, scoped, STILL, useDef, useScope, type Pt } from '../battle/art'
import { claw, ClockContext, DRAGON, Dragon, fingerAt, FOLDED, FRONT_LIMB, GAIT_PHASES, GaitContext, HIND_LIMB, OPEN, SHOULDER, TAIL_HALF, TAIL_LEN, TAIL_REST, TORSO, wingJoints, wingThumb, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { Ginza, Onlookers } from '../scenes/Ginza'
import { band, beside, block, centroid, chain, disc, fin, gadget, go, HEAD_SLOTS, HULL_TOP, hullAt, lame, MovingPiston, NECK_SAG, open, patch, pieceKit, piston, plated, pointOnBone, poly, slab, Toe, turning, yAt, type DrawMotion, type Kind, type Limb, type LimbSlot, type Piece, type PistonPaint, type Plate } from './parts/Mech'
import { lerp, oval, ribLine, tube } from './parts/Skeleton'

/*
 * Dragão a vapor (lenda em lore.ts): a última karakuri de Tanaka Hisashige, montado em peças soltas como o cibernético
 * (ver Mech). O Dragon só dá os movimentos, só de ossos; o corpo é todo de peças. Por cima, as placas de latão
 * rebitadas: elmo com o sobrolho, focinho, face, guarda do queixo, escamas da crista, colares do pescoço com a placa do
 * fabricante, flanco em três fileiras, ventre, anca com as venezianas, peito com o brasão de engrenagem, escamas do
 * dorso, ombreiras e caneleiras, mangas e espinhos da cauda, e a lona de vela das asas. Por baixo, a máquina: crânio de
 * ferro com a lente, a coroa de foco e o diafragma, os apitos a vapor no lugar dos chifres, o farol, o limpa-trilhos e o
 * pistão da mandíbula; vértebras de ferro, o cilindro que ergue o pescoço com a catraca, os mancais das juntas, o feixe
 * de fios e o cano de cobre; no tronco a caldeira com as cintas, a caixa de fumaça, as chaminés, o domo, a válvula de
 * segurança, o manômetro, o visor do nível, a fornalha com o cinzeiro, a máquina a vapor de biela e manivela com o trem
 * de engrenagens que dá corda à mola real e toca a cauda, o regulador de Watt e a chave de corda, os canos de vapor e as
 * cavernas de ferro; nas patas, vigas, mancais, os cilindros de vapor de cada junta e a válvula de passo do joelho; na
 * cauda, a barra, a corrente de transmissão com as rodas dentadas das juntas e a lanterna vermelha.
 *
 * Vinte e quatro degraus, seis em cada faixa do Dragon: do 0 ao 2 ele é a isca, dobrado na forma do relógio de mil anos (Clock); no 3
 * anda inteiro; o latão cai do 4 ao 12, cada placa num rolo de vapor, e a máquina do 13 ao 23, soltando vapor de onde
 * cada peça saiu; no 24 (derrota) desmonta no chão de Ginza. Cada falha da máquina é a causa do que ele faz em seguida:
 * - 15: a válvula de segurança é arrancada e o vapor escapa sem parar pela sede: a pressão cai mais depressa.
 * - 16: o regulador de Watt cai com a haste do registro, que fica aberto: nada mais segura a máquina.
 * - 17: cai o tambor da mola real e a corrente da cauda para.
 * - 18: o cano de vapor das patas da frente estoura na flange: sem vapor nos cilindros, ele para na postura baixa.
 * - 19: a fornalha cai com a grelha e a portinhola, as brasas se espalham no chão e o fogo apaga: as chaminés param de
 *   fumegar e as engrenagens quase param.
 * - 21: cai o cano de vapor das patas de trás: os cilindros cedem e as patas de trás vão ao chão.
 * - 22: a haste do cilindro do pescoço se parte e o pescoço cede.
 * - 23: sem fogo, a caldeira perde o último vapor e se rompe ao lado da fornalha: a cabeça cai.
 */
const STEPS = 24
const LURE_STEPS = 3
// Último degrau com passada: no seguinte o vapor das patas da frente acaba (PRESSURE_LOSS).
const MOVING = 17
const VALVE_OFF = 15
const GOVERNOR_OFF = 16
const BARREL_OFF = 17
const PRESSURE_LOSS = MOVING + 1
const FLAMEOUT = 19
const PINNED = 21
const SNAPPED = 22
const SLUMP = 23
// Contado em inteiros, para o degrau virar junto com as faixas do Dragon (pinned e slump comparam a fração da vida).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Faixa do Dragon no degrau n: é a passada que as patas e os cilindros usam.
const bandOf = (n: number) => Math.min(4, Math.floor(n / 6))
// Pressão da caldeira: cai um pouco a cada degrau, mais depressa sem a válvula de segurança, e despenca com o fogo apagado.
const pressureOf = (n: number) => {
  if (n >= STEPS) return 0
  if (n >= FLAMEOUT) return 0.34 - (n - FLAMEOUT) * 0.06
  return 1 - Math.max(0, n - LURE_STEPS) * 0.025 - Math.max(0, n - VALVE_OFF + 1) * 0.04
}
// Segundos por volta de uma engrenagem de giro base, mais lenta com a pressão baixa; parada, 0.
const spinOf = (n: number, base: number) => (n >= STEPS || STILL ? 0 : base / pressureOf(n))

const INK = '#1A120A'
const BRASS = '#C0903E'
const BRASS_LIGHT = '#F6DA92'
const BRASS_DARK = '#5A3E14'
const COPPER = '#B8643A'
const COPPER_LIGHT = '#F2AE80'
const IRON = '#34302C'
const STEAM = '#F2EEE6'
const FIRE = '#FF9A30'
const FIRE_CORE = '#FFE8A0'
// Varetas de latão das asas (os ossos do Dragon), escurecendo com a fuligem a cada faixa.
const SKIN = ['#C79A48', '#BE9244', '#AE8640', '#94733C', '#6C5636']
const FAR = ['#7A5826', '#745426', '#6A4E26', '#5A4426', '#423626']

const vars = (v: Record<string, string | number>) => v as CSSProperties

// Engrenagem em volta da origem: raio r até a ponta dos dentes, teeth dentes de profundidade depth.
const gearPath = (r: number, teeth: number, depth = r * 0.2) =>
  `M${Array.from({ length: teeth }, (_, k) => [0, 0.12, 0.38, 0.5].map((f, j) => pt(polar(j === 0 || j === 3 ? r - depth : r, ((k + f) / teeth) * 360))).join('L')).join('L')}Z`
// Vários círculos de raio r num caminho só (rebites, furos).
const dots = (list: Pt[], r: number) => list.map(([x, y]) => `M${num(x - r)} ${num(y)}a${r} ${r} 0 1 0 ${num(2 * r)} 0a${r} ${r} 0 1 0 ${num(-2 * r)} 0`).join('')
// count pontos de a até b, sem as pontas.
const along = (a: Pt, b: Pt, count: number) => samples(count + 1).slice(1, -1).map((u): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
// Mola de comprimento len e raio r, deitada em x e centrada na origem, com turns voltas.
const coil = (len: number, r: number, turns: number) => `M${samples(turns * 12).map((u) => {
  const t = u * turns * 2 * Math.PI
  return pt([u * len - len / 2 - Math.sin(t) * r * 0.8, Math.cos(t) * r])
}).join('L')}`
// Faixa estreita de a até b com a largura w, cantos chanfrados: o corpo de um cilindro pequeno.
const strip = (a: Pt, b: Pt, w: number) => {
  const d = Math.atan2(b[1] - a[1], b[0] - a[0])
  const [nx, ny] = [-Math.sin(d) * (w / 2), Math.cos(d) * (w / 2)]
  const [tx, ty] = [Math.cos(d) * 2, Math.sin(d) * 2]
  return `M${pt([a[0] + tx + nx, a[1] + ty + ny])}L${pt([b[0] - tx + nx, b[1] - ty + ny])}L${pt([b[0], b[1]])}L${pt([b[0] - tx - nx, b[1] - ty - ny])}L${pt([a[0] + tx - nx, a[1] + ty - ny])}L${pt([a[0], a[1]])}Z`
}
// Rachadura de vidro saindo de c em raios, com um anel quebrado em volta.
const shatter = ([x, y]: Pt, r: number, seed: number) => {
  const rays = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * 360 + noise(seed + k) * 40
    const l = r * (0.6 + noise(seed + k + 10) * 0.5)
    const m = add([x, y], polar(l * 0.5, a + 8))
    return `M${pt([x, y])}L${pt(m)}L${pt(add([x, y], polar(l, a - 4)))}`
  }).join('')
  return `${rays}M${pt(add([x, y], polar(r * 0.35, 10)))}A${num(r * 0.35)} ${num(r * 0.35)} 0 1 0 ${pt(add([x, y], polar(r * 0.35, 200)))}`
}

/** Rebites: a cabeça escura e o ponto de brilho em cima à esquerda. */
function Rivets({ list, r = 0.9 }: { list: Pt[]; r?: number }) {
  return (
    <g>
      <path d={dots(list, r)} fill={BRASS_DARK} stroke={INK} strokeWidth={0.25} />
      <path d={dots(list.map(([x, y]) => [x - r * 0.3, y - r * 0.3]), r * 0.42)} fill={BRASS_LIGHT} opacity={0.85} />
    </g>
  )
}
// Fileira de rebites ao longo de d: traços de comprimento zero com ponta redonda, um a cada 3,4 px.
function RivetRow({ d, far }: { d: string; far?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" strokeDasharray="0 3.4">
      <path d={d} stroke={INK} strokeWidth={2.2} opacity={0.55} />
      <path d={d} stroke={far ? '#4A3416' : BRASS_DARK} strokeWidth={1.5} />
      {!far && <path d={d} stroke={BRASS_LIGHT} strokeWidth={0.55} transform="translate(-0.3 -0.3)" />}
    </g>
  )
}

/**
 * Engrenagem com cubo, furos de alívio e eixo, girando em volta de at (spin segundos por volta, dir o sentido; 0 parada).
 * O giro é na origem do grupo transladado, sem depender da caixa do desenho.
 */
function Gear({ at: [x, y], r, teeth, spin = 0, dir = 1, tone = 'brass' }: { at: Pt; r: number; teeth: number; spin?: number; dir?: number; tone?: 'brass' | 'copper' | 'iron' }) {
  const def = useDef()
  const holes = r > 5 ? [0, 1, 2, 3, 4].map((k) => polar(r * 0.42, k * 72 + 20)) : []
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      <g className={spin > 0 ? 'steam-spin' : undefined} style={vars({ '--t': `${num(spin)}s`, '--dir': dir > 0 ? 'normal' : 'reverse' })}>
        <path d={gearPath(r, teeth)} fill={def.url(`steam-${tone}`)} stroke={INK} strokeWidth={0.5} strokeLinejoin="round" />
        <circle r={r * 0.68} fill="none" stroke={INK} strokeWidth={0.45} opacity={0.55} />
        {holes.length > 0 && <path d={dots(holes, r * 0.14)} fill={INK} opacity={0.85} />}
        <circle r={r * 0.22} fill={IRON} stroke={INK} strokeWidth={0.4} />
        <path d={`M${num(-r * 0.12)} 0h${num(r * 0.24)}`} stroke={BRASS_LIGHT} strokeWidth={0.5} opacity={0.6} />
      </g>
    </g>
  )
}

/** Mancal de junta: o anel de latão aparafusado em volta do pino de ferro. */
function Bearing({ at: [x, y], r }: { at: Pt; r: number }) {
  const def = useDef()
  return (
    <g>
      <circle cx={num(x)} cy={num(y)} r={num(r)} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <circle cx={num(x)} cy={num(y)} r={num(r * 0.62)} fill="none" stroke={BRASS_DARK} strokeWidth={0.4} />
      <Rivets list={[0, 1, 2].map((k) => add([x, y], polar(r * 0.8, k * 120 - 90)))} r={Math.max(0.35, r * 0.1)} />
      <circle cx={num(x)} cy={num(y)} r={num(r * 0.36)} fill={IRON} stroke={INK} strokeWidth={0.3} />
    </g>
  )
}
/** Cano de cobre: o contorno escuro, o cobre e o brilho de cima; nas juntas, flanges aparafusadas (ponto e giro). */
function Pipe({ d, w = 3, flanges = [] }: { d: string; w?: number; flanges?: [Pt, number][] }) {
  return (
    <g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={INK} strokeWidth={w + 1.4} />
        <path d={d} stroke={COPPER} strokeWidth={w} />
        <path d={d} stroke={COPPER_LIGHT} strokeWidth={w * 0.3} opacity={0.7} transform="translate(-0.3 -0.5)" />
      </g>
      {flanges.map(([[x, y], deg], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)}) rotate(${num(deg)})`}>
          <path d={`M-1.3 ${-w}h2.6v${w * 2}h-2.6Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
          <path d={dots([[0, -w + 0.8], [0, w - 0.8]], 0.5)} fill={BRASS_DARK} />
        </g>
      ))}
    </g>
  )
}

/** Jato de vapor de um vazamento: puxa da boca (at) na direção deg, em baforadas. */
function Jet({ at: [x, y], deg, size = 1, seed }: { at: Pt; deg: number; size?: number; seed: number }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${num(deg)})`}>
      <path className="steam-jet" d={`M0 -1.2Q${num(10 * size)} -${num(3 * size)} ${num(22 * size)} -${num(5 * size)}L${num(22 * size)} ${num(5 * size)}Q${num(10 * size)} ${num(3 * size)} 0 1.2Z`} fill={STEAM} opacity={0.75} />
      {[0, 1, 2].map((k) => <circle key={k} className="steam-puff" cx={num(14 * size)} cy={0} r={num(3 * size)} fill={STEAM} style={vars({ '--d': `${num(-k * 0.5 - noise(seed + k))}s`, '--dx': `${num(18 * size)}px`, '--dy': `${num(-10 * size)}px` })} />)}
    </g>
  )
}

// ——— Peças: a pintura, o vapor de onde uma saiu e o estouro de uma placa ———

/**
 * Peça pintada: latão polido (armadura) ou ferro fundido (máquina), com as frestas, os furos, a sombra, o brilho, a
 * fileira de rebites no lugar do neon do cibernético (Plate.glow) e os rebites soltos (bolts). fill é uma cor (#) ou o
 * nome de um degradê das defs.
 */
const PAINT: Record<Kind, string> = { armor: 'steam-plate', frame: 'steam-iron' }
function Brass({ art, kind, far }: { art: Plate; kind: Kind; far?: boolean }) {
  const def = useDef()
  const fill = art.fill === undefined ? def.url(`${PAINT[kind]}${far ? '-far' : ''}`) : art.fill.startsWith('#') ? art.fill : def.url(art.fill)
  return (
    <g>
      <path d={art.d} fill={fill} fillRule={art.evenodd ? 'evenodd' : undefined} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" paintOrder="stroke" />
      {art.seams && <path d={art.seams} fill="none" stroke={INK} strokeWidth={0.6} opacity={0.75} />}
      {art.holes && <path d={art.holes} fill="#0A0604" />}
      {art.shade && <path d={art.shade} fill="none" stroke="#000000" strokeWidth={1.1} strokeLinecap="round" opacity={0.35} />}
      {art.light && !far && <path d={art.light} fill="none" stroke={kind === 'armor' ? BRASS_LIGHT : '#A8A094'} strokeWidth={0.7} strokeLinecap="round" opacity={0.75} />}
      {art.glow && <RivetRow d={art.glow} far={far} />}
      {art.bolts && <Rivets list={art.bolts} r={0.85} />}
    </g>
  )
}
const part = (slot: string, kind: Kind, art: Plate, from: number, far = false, spark?: Pt): Piece => ({ slot, kind, draw: () => <Brass art={art} kind={kind} far={far} />, c: art.c, axis: art.axis, w: art.w, from, spark })

// De onde uma peça saiu, enquanto a parte tem corpo: o vapor escapando do furo em baforadas.
function Hiss({ at: [x, y], seed }: { at: Pt; seed: number }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      {[0, 1].map((k) => (
        <circle key={k} className="steam-puff" r={1.6 + k} fill={STEAM}
          style={vars({ '--d': `${num(-noise(seed + k) * 2 - k)}s`, '--dx': `${num((noise(seed + 5) - 0.5) * 16)}px`, '--dy': `${num(-8 - noise(seed + 6) * 10)}px` })} />
      ))}
    </g>
  )
}
// Estouro de uma placa ao se soltar: o rolo de vapor e os rebites que saltam com ele (o grupo cresce e os espalha).
const POPPED: Pt[] = [0, 1, 2, 3, 4, 5].map((k) => polar(4 + noise(k + 8900) * 3, k * 60 + noise(k + 8910) * 30))
const burst = (p: Piece, delay: number) => p.kind === 'armor' && !p.slot.endsWith('ing') && (
  <g className="steam-blast" style={vars({ '--delay': `${num(delay)}s` })}>
    <circle r={6} fill={STEAM} opacity={0.85} />
    <path d={dots(POPPED, 0.6)} fill={BRASS_DARK} stroke={INK} strokeWidth={0.2} />
  </g>
)

/**
 * Cilindro de vapor entre os ossos de uma pata (MovingPiston): camisa de latão, haste de aço, válvula e tubo de cobre.
 * Os degradês estão nas defs da criatura, com o prefixo dela.
 */
const PISTON_PAINT: PistonPaint = { id: 'steam', className: 'steam-cylinder', edge: [INK, '#0A0704'], tube: [COPPER, '#6A3A20'], valve: [BRASS_DARK, '#3A2810'], port: [BRASS_LIGHT, BRASS], glint: '#FFF0C8' }
function SteamPiston(props: Omit<Parameters<typeof MovingPiston>[0], 'paint'>) {
  const def = useDef()
  return <MovingPiston {...props} paint={{ ...PISTON_PAINT, id: def.id('steam') }} />
}

// ——— Cabeça (no sistema dela, antes de encolher; ver HEAD_FIT) ———

const EYE: Pt = [233, 86.2]
// A lente racha neste degrau.
const LENS_CRACK = 16
// O farol se apaga e cai neste degrau, o primeiro da máquina.
const LAMP_OUT = 13
const LAMP: Pt = [196, 85]
/*
 * Apitos a vapor no lugar dos chifres, saindo do alto do crânio para trás: base, direção, comprimento do cano e o degrau
 * em que caem (o de lá antes).
 */
const WHISTLES: [Pt, number, number, number][] = [[[264, 73], -66, 26, 14], [[279, 81], -40, 22, 20]]
// Mancal da dobradiça da mandíbula.
const HINGE: Pt = [287, 112]
// Pistão da mandíbula: preso ao crânio (SKULL_PIN) e à mandíbula (JAW_PIN), que se afasta quando ela abre.
const SKULL_PIN: Pt = [262, 103]
const JAW_PIN: Pt = [271, 128]
const JAW_FREE = 20
// Diafragma atrás da lente: oito lâminas de ferro em volta do olho, que fecham com a pressão (de IRIS_OPEN a IRIS_SHUT).
const IRIS_OPEN = 6
const IRIS_SHUT = 2.4
const irisBlade = (k: number, open: number) => {
  const a = k * 45
  return `M${pt(add(EYE, polar(7.7, a)))}A7.7 7.7 0 0 1 ${pt(add(EYE, polar(7.7, a + 58)))}L${pt(add(EYE, polar(open, a + 88)))}L${pt(add(EYE, polar(open, a + 43)))}Z`
}

// Crânio de ferro fundido, com a órbita, a narina, as emendas das chapas e a fileira de rebites sobre a boca.
const SKULL: Plate = {
  d: 'M288 92C278 77 258 70 238 72C222 74 206 81 190 85C174 88 160 90 151 92C145 93 141 96 141 100C141 105 144 109 150 111C184 114 222 115 256 115C270 115 282 112 289 106C293 101 292 96 288 92Z',
  holes: `${oval(EYE, 10.6)}M146.5 97.5h7.5l-1 1.6h-6.5ZM263 101.5h5.2l-.8 1.3h-4.4Z`,
  seams: 'M192 85L197 112M262 76L265 114M206 100C228 98.5 250 99.5 258 100.5M160 92L162 110',
  light: 'M196 84C214 78 232 73 256 75M150 93C160 91 172 89 186 87',
  shade: 'M152 109C184 112 222 113 256 113',
  glow: 'M164 107.6C190 109.6 222 110.6 254 110.4',
  bolts: [[270, 84], [270, 108], [282, 98], [176, 96]],
  c: [216, 94],
  axis: 0,
  w: 12,
}
// Aletas de refrigeração atrás da bochecha, como as de um cilindro: arcos paralelos da testa à quina da boca.
const FINS = [0, 1, 2, 3, 4, 5].map((k) => `M${270 + k * 3.4} ${86 + k * 0.6}Q${279 + k * 3} 97 ${272 + k * 3.2} ${109 - k * 0.4}`).join('')
const UPPER_TEETH: Plate = { d: Array.from({ length: 9 }, (_, i) => `M${num(155 + i * 11.4)} 111.6l2.6 ${num(7 + (i % 2) * 2.4)}l2.6 ${num(-7 - (i % 2) * 2.4)}Z`).join(''), c: [200, 115], axis: 0, w: 3, fill: 'steam-claw' }
const LOWER_TEETH: Plate = { d: Array.from({ length: 8 }, (_, i) => `M${num(160 + i * 12)} 119.4l2.4 ${num(-5.6 - (i % 2) * 2)}l2.4 ${num(5.6 + (i % 2) * 2)}Z`).join(''), c: [204, 117], axis: 0, w: 3, fill: 'steam-claw' }
const JAW_FRAME: Plate = {
  d: 'M154 117C184 120 222 121 256 120C270 120 282 118 289 112C291 122 280 133 262 136C228 139 190 133 167 127C157 124 152 121 154 117Z',
  holes: oval([270, 126], 2.1),
  seams: `M176 120L180 128M200 122L203 134M222 122.5L224 136M240 121L242 137M258 120L257 134${oval([270, 126], 3.2)}`,
  light: 'M158 118.6C186 121.6 222 122.6 256 121.6',
  shade: 'M170 126C196 132 228 136 260 134',
  bolts: [[276, 122], [216, 128], [185, 124]],
  c: [222, 128],
  axis: 0,
  w: 8,
}
// Placa da dobradiça, atrás da engrenagem da quina: um losango de cantos cortados com quatro parafusos.
const HINGE_PLATE: Plate = { d: 'M278 114L287 104L297 113L288 123Z', light: 'M281 113L287 106.5', bolts: [[281, 114], [287, 107.5], [293.5, 113], [288, 119.5]], c: [287.5, 113.5], axis: 45, w: 5, fill: 'steam-brass' }
/*
 * Latão da cabeça: o elmo sobre o crânio (acima do olho), o focinho com a grelha da narina, a face sob o olho, o
 * sobrolho, as escamas da crista e a guarda da mandíbula.
 */
const HELMET: Plate = {
  d: 'M294 98C294 85 281 72 263 67C247 62.8 229 65.2 212 71C199 75 189 81 186.5 85C185.2 87.2 189 89 195 87.8C207 83.4 218 79.8 230 77.8C241 76 249 79.4 256 85.2C265 92.5 273 100.6 281 105.2C288.5 106.2 293.5 103 294 98Z',
  seams: 'M214 71.5L220 80.5M237 66.2L241 77.2M257 69L261 81L278 94M274 76L284 86L286 98',
  light: 'M190 84C207 76 228 68 246 68.5C265 69 283 81 290 94',
  shade: 'M260 91C268 98 274 103 281 105',
  glow: 'M196 83.6C212 76.6 230 71.8 246 71.6C262 71.6 276 79 284 90',
  bolts: [[202, 84], [270, 79], [286, 96]],
  c: [252, 84],
  axis: 0,
  w: 7,
}
const SNOUT: Plate = {
  d: 'M196 86C180 88 163 90.2 152 93.2L145.2 96.4C141.8 98.2 141.5 101.7 144.8 104.8C148 108 162 108.7 177 107L193.8 103.3L199 101.2C199.2 95.8 198.2 90.3 196 86Z',
  holes: 'M146.5 95.5l4 -1.2v1.1l-4 1.2ZM146.9 98l4.2 -1v1.1l-4.2 1ZM147.5 100.5l4 -0.8v1.1l-4 .8Z',
  seams: 'M164 89Q169 101 163 112M180 88.5L182.8 104.8',
  light: 'M149 94.1C163 91.8 180 89.3 194 87.6',
  shade: 'M153 108C169 109 185 105.8 195 102.8',
  glow: 'M156 92.6C170 90.6 182 89.4 192 88.6',
  bolts: [[190, 92], [190, 100], [167, 104]],
  c: [172, 98],
  axis: 0,
  w: 6,
}
const CHEEK: Plate = {
  d: 'M222 96C240 96 261 100 285 108C281.5 112.3 270.5 116.2 256 116.5C237 116.7 220 114.2 205 113C209 105.5 214.5 99 222 96Z',
  seams: 'M224 97.2L219.5 112.8M257 101L254.5 115.8',
  light: 'M224 97.6C242 97.8 262 101.6 280 107.6',
  shade: 'M218 115C236 118 261 118 278 112.5',
  glow: 'M214 108.6C232 109.6 252 111 270 111.6',
  bolts: [[230, 99], [251, 101], [280, 109]],
  c: [246, 106],
  axis: 0,
  w: 5,
}
const VISOR: Plate = { d: 'M215 81Q231 70 252 76L251 80.5Q232 75 218 84.5Z', light: 'M218 80Q232 72 250 76.6', bolts: along([217, 82], [250, 77], 3), c: [234, 78], axis: -10, w: 3 }
const JAW_GUARD: Plate = {
  d: 'M157 120C186 123 222 124 256 123C268 123 278 121 286 117C284.5 126.2 274.5 133.2 260 135.2C230 138 194 133.2 168 127.2C161 125.4 157 123 157 120Z',
  holes: oval([269, 126.4], 2.15),
  seams: `M201 123.6L205 134M232 121L236 136M261 123.2L260 133.4${oval([269, 126.4], 3.35)}`,
  light: 'M160 121C188 124 224 125 256 124.4',
  shade: 'M170 126C196 132 228 136 260 134',
  glow: 'M176 128C200 132.6 230 133.7 252 132.2',
  bolts: [[164, 122], [278, 122]],
  c: [222, 128],
  axis: 0,
  w: 6,
}
// Limpa-trilhos sob o queixo, como o das locomotivas: barras de ferro descendo da mandíbula, presas pela travessa.
const jawEdge = (x: number) => (x < 190 ? 128 + ((x - 166) / 24) * 6 : 134 + ((x - 190) / 38) * 5)
const CATCHER = samples(8).map((u) => 168 + u * 56)
const CATCHER_RAIL = `M${CATCHER.map((x) => pt([x - 7, jawEdge(x) + 8])).join('L')}`
const CATCHER_BARS = CATCHER.map((x) => `M${num(x)} ${num(jawEdge(x) - 1)}L${num(x - 7)} ${num(jawEdge(x) + 8)}`).join('')
// A grade entorta neste degrau e cai no seguinte da máquina.
const CATCHER_BENT = 14
const CATCHER_FALL = 16
/*
 * Foco da lente: o anel serrilhado é uma coroa dentada, que o pinhão do comando (pelos fios do pescoço) vira para lá e
 * para cá, focando o aluno. Centro, raio, dentes e quanto cada uma vira (o pinhão, ao contrário e raio a raio mais).
 */
const FOCUS_R = 12.2
const FOCUS: [Pt, number, number, number][] = [[EYE, FOCUS_R, 36, 14], [add(EYE, polar(0.92 * (FOCUS_R + 3.6), 35)), 3.6, 10, (-14 * FOCUS_R) / 3.6]]

function Iris({ n }: { n: number }) {
  const def = useDef()
  const open = n >= STEPS ? 0.4 : IRIS_SHUT + (IRIS_OPEN - IRIS_SHUT) * pressureOf(n)
  return (
    <g>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} d={irisBlade(k, open)} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.3} opacity={0.92} />)}
      <circle cx={EYE[0]} cy={EYE[1]} r={open} fill="none" stroke="#0A0604" strokeWidth={0.5} />
    </g>
  )
}

/*
 * O olho atrás da lente, aparafusado através do elmo: o aro de latão com o serrilhado do anel de foco e seis parafusos,
 * o diafragma, o vidro, o brilho do fogo atrás dele e o obturador, duas lâminas que se fecham como pálpebras. Derrotado,
 * a lente fica escura.
 */
function Eye({ n }: { n: number }) {
  const def = useDef()
  const live = n < STEPS
  return (
    <g>
      {FOCUS.map(([c, r, teeth, swing]) => (
        <g key={teeth} transform={`translate(${pt(c)})`}>
          <g className={live && !STILL ? 'steam-focus' : undefined} style={vars({ '--a': `${num(swing)}deg` })}>
            <path d={gearPath(r, teeth, 1.1)} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} strokeLinejoin="round" />
            <circle r={1} fill={IRON} stroke={INK} strokeWidth={0.3} />
          </g>
        </g>
      ))}
      <circle cx={EYE[0]} cy={EYE[1]} r={11} fill="none" stroke={INK} strokeWidth={1} />
      <circle cx={EYE[0]} cy={EYE[1]} r={9.4} fill="none" stroke={def.url('steam-brass')} strokeWidth={3.2} />
      <circle cx={EYE[0]} cy={EYE[1]} r={7.8} fill="#140C06" stroke={INK} strokeWidth={0.5} />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const [x, y] = add(EYE, polar(9.4, k * 60 + 15))
        return <g key={k}><circle cx={num(x)} cy={num(y)} r={0.9} fill={BRASS_DARK} stroke={INK} strokeWidth={0.25} /><path d={`M${num(x - 0.7)} ${num(y)}h1.4`} stroke={INK} strokeWidth={0.3} transform={`rotate(${k * 37} ${num(x)} ${num(y)})`} /></g>
      })}
      {live && <circle cx={EYE[0]} cy={EYE[1]} r={6} fill={def.url('steam-coal')} opacity={0.4 + pressureOf(n) * 0.6} />}
      <Iris n={n} />
      <circle cx={EYE[0]} cy={EYE[1]} r={7.8} fill={live ? def.url('steam-glass') : '#140E0A'} opacity={live ? 1 : 0.6} />
      {live && <circle className="steam-glow" cx={EYE[0]} cy={EYE[1]} r={12} fill={def.url('steam-eyeglow')} opacity={pressureOf(n)} />}
      {live && !STILL && (
        <g>
          <path className="steam-shutter" d={`M${EYE[0] - 7.8} ${EYE[1]}A7.8 7.8 0 0 1 ${EYE[0] + 7.8} ${EYE[1]}Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
          <path className="steam-shutter low" d={`M${EYE[0] - 7.8} ${EYE[1]}A7.8 7.8 0 0 0 ${EYE[0] + 7.8} ${EYE[1]}Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
        </g>
      )}
      <path d={`M${EYE[0] - 5} ${EYE[1] - 3}A6 6 0 0 1 ${EYE[0] + 1} ${EYE[1] - 6}`} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
      {n >= LENS_CRACK && <path className={n === LENS_CRACK ? 'steam-chip' : undefined} d={shatter([EYE[0] + 2, EYE[1] + 1.5], 8, 8200)} fill="none" stroke="#F0F4F4" strokeWidth={0.45} opacity={0.9} />}
    </g>
  )
}

/*
 * Farol de locomotiva no alto do focinho: a caixa de latão com a chaminé do pavio, a lente virada para a frente e o
 * facho que varre a rua à frente dele. Cai com o vidro estilhaçado (LAMP_OUT) e na pilha fica só a fuligem.
 */
function Lamp({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = LAMP
  const lit = n < LAMP_OUT
  return (
    <g>
      {lit && <path className="steam-beam" d={`M${x - 6} ${y - 10}L${x - 90} ${y - 26}L${x - 90} ${y + 16}L${x - 6} ${y - 2}Z`} fill={def.url('steam-beam')} />}
      <path d={`M${x - 4} ${y}l2 -3h8l2 3Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 5} ${y - 3}V${y - 12}h11V${y - 3}Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 6} ${y - 13}h13l-1.4 -2h-10.2Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x} ${y - 15}v-5h2.4v5Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 1} ${y - 20}h4.4l-0.8 -1.8h-2.8Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.3} />
      <path d={`M${x + 2} ${y - 10}h3M${x + 2} ${y - 8}h3M${x + 2} ${y - 6}h3`} stroke={INK} strokeWidth={0.4} opacity={0.6} />
      <ellipse cx={x - 5} cy={y - 7.5} rx={1.6} ry={4} fill={BRASS_LIGHT} stroke={INK} strokeWidth={0.4} />
      <ellipse cx={x - 5.4} cy={y - 7.5} rx={1.1} ry={3.2} fill={lit ? '#FFF2C0' : '#2A2018'} />
      {lit && <ellipse className="steam-flicker" cx={x - 5.4} cy={y - 7.5} rx={3} ry={5} fill={def.url('steam-eyeglow')} />}
      {!lit && <path d={`M${x - 6} ${y - 10}l0.8 2l-0.6 1.4l0.8 1.6l-0.6 2`} fill="none" stroke="#E8F0F0" strokeWidth={0.35} />}
      {!lit && <path d={blob([x + 1, y - 18], 3, 2, 8180, 0.6)} fill="#1A120A" opacity={0.6} />}
      {lit && <circle className="steam-puff" cx={x + 1.2} cy={y - 22} r={1.2} fill="#8A8480" style={vars({ '--d': '-0.7s', '--dx': '4px', '--dy': '-8px' })} />}
    </g>
  )
}

/** Apito a vapor: o cano, a braçadeira, o sino com a boca e a tampa abaulada, e a alavanca. */
function Whistle({ base, deg, len }: { base: Pt; deg: number; len: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${pt(base)}) rotate(${deg})`}>
      <path d={`M-2 -2.4H${len}V2.4H-2Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${num(len * 0.3)} -3.2h2v6.4h-2Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
      <path d={`M${len} -3.8h11v7.6h-11Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${len + 2} -2.6h2.6v5.2h-2.6Z`} fill="#140C06" />
      <path d={`M${len + 11} -3.8q4 3.8 0 7.6Z`} fill={BRASS} stroke={INK} strokeWidth={0.5} />
      <path d={`M${len + 7} -3.8l3 -5h1.6l-2.4 5Z`} fill={IRON} />
      <path d={`M${len} -3h11`} stroke={BRASS_LIGHT} strokeWidth={0.7} opacity={0.7} />
    </g>
  )
}
// No sopro, o apito grita: o vapor sai da boca do sino em jatos (só com ele no lugar).
function Blow({ base, deg, len, jaw }: { base: Pt; deg: number; len: number; jaw: JawMotion }) {
  return (
    <g transform={`translate(${pt(base)}) rotate(${deg})`}>
      <g opacity={0}>
        {jaw.sync('opacity', '0', '1')}
        <path d={`M${len + 3.3} -2.6Q${len} -14 ${len - 8} -22Q${len + 6} -16 ${len + 9} -2.6Z`} fill={STEAM} opacity={0.85} />
        <circle cx={len - 6} cy={-22} r={5} fill={STEAM} opacity={0.6} />
      </g>
    </g>
  )
}

// O pistão da mandíbula: o cilindro preso ao crânio e a haste que acompanha a mandíbula ao abrir.
function JawPiston({ jaw }: { jaw: JawMotion }) {
  const def = useDef()
  const rod = (to: Pt) => `M${pt(SKULL_PIN)}L${pt(to)}`
  return (
    <g>
      <path d={rod(JAW_PIN)} stroke={INK} strokeWidth={2.2} strokeLinecap="round">{jaw.sync('d', rod(JAW_PIN), rod(jaw.open(JAW_PIN)))}</path>
      <path d={rod(JAW_PIN)} stroke="#B8B0A4" strokeWidth={1.1} strokeLinecap="round">{jaw.sync('d', rod(JAW_PIN), rod(jaw.open(JAW_PIN)))}</path>
      <path d={strip(SKULL_PIN, [265, 113], 4.4)} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <circle cx={SKULL_PIN[0]} cy={SKULL_PIN[1]} r={1.6} fill={IRON} stroke={INK} strokeWidth={0.3} />
    </g>
  )
}

// O limpa-trilhos: as barras, a travessa de latão e o gancho de engate pendendo da argola; torto a partir de CATCHER_BENT.
function Catcher({ n }: { n: number }) {
  const bent = n >= CATCHER_BENT ? 'rotate(4 200 136)' : undefined
  return (
    <g>
      <g strokeLinecap="round" fill="none">
        <path d={CATCHER_BARS} stroke={INK} strokeWidth={2.4} transform={bent} />
        <path d={CATCHER_BARS} stroke="#5A544E" strokeWidth={1.4} transform={bent} />
        <path d={`M${CATCHER.map((x) => pt([x - 6.6, jawEdge(x) + 2])).join('L')}`} stroke={INK} strokeWidth={1.4} opacity={0.7} />
        <path d={CATCHER_RAIL} stroke={INK} strokeWidth={2.4} />
        <path d={CATCHER_RAIL} stroke={BRASS} strokeWidth={1.3} />
        <path d={CATCHER_RAIL} stroke={BRASS_LIGHT} strokeWidth={0.4} transform="translate(-0.3 -0.4)" />
      </g>
      <g transform={`translate(${num(CATCHER[0] - 8)} ${num(jawEdge(CATCHER[0]) + 8)})`}>
        <g className="steam-dangle" style={vars({ animationDuration: '2.6s' })}>
          <ellipse cx={0} cy={2} rx={1.2} ry={2} fill="none" stroke={INK} strokeWidth={0.8} />
          <path d="M0 4v4q0 3 -3 3q-2 0 -2 -2" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
          <path d="M0 4v4q0 3 -3 3q-2 0 -2 -2" fill="none" stroke="#6A625A" strokeWidth={0.6} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

const HEAD: Piece[] = [
  // O apito de lá fica atrás do crânio; o de cá, por cima do elmo.
  gadget('head', WHISTLES[0][3], WHISTLES[0][0], WHISTLES[0][1], 3, () => <Whistle base={WHISTLES[0][0]} deg={WHISTLES[0][1]} len={WHISTLES[0][2]} />, WHISTLES[0][0]),
  part('head', 'frame', SKULL, STEPS),
  gadget('head', 21, [281, 97], 90, 3, () => (
    <g fill="none">
      <path d={FINS} stroke={INK} strokeWidth={1.6} opacity={0.8} />
      <path d={FINS} stroke="#8A8278" strokeWidth={0.6} transform="translate(-0.6 -0.3)" />
    </g>
  ), [282, 98]),
  part('head', 'frame', UPPER_TEETH, 20),
  gadget('head', 22, HINGE, 0, 6.4, () => <Bearing at={HINGE} r={6.4} />),
  // Na pilha, o pistão da mandíbula solto (no corpo, quem o desenha é a cabeça, que tem o movimento da mandíbula).
  gadget('head', JAW_FREE, lerp(SKULL_PIN, JAW_PIN, 0.5), angleOf(SKULL_PIN, JAW_PIN), 2, (n) => n >= JAW_FREE && <g><path d={strip(SKULL_PIN, JAW_PIN, 2)} fill="#8A8278" stroke={INK} strokeWidth={0.5} /><path d={strip(SKULL_PIN, [265, 113], 4.4)} fill={BRASS} stroke={INK} strokeWidth={0.5} /></g>),
  part('head', 'armor', CHEEK, 10, false, [262, 108]),
  part('head', 'armor', SNOUT, 10, false, [176, 98]),
  ...[[246, 254, 252], [262, 270, 270], [278, 284, 288]].map(([a, b, tip], k) => part('head', 'armor', { ...fin([a, 68 + k * 1.5], [b, 70 + k * 3], [tip, 55 + k * 4]), glow: undefined }, 9)),
  part('head', 'armor', HELMET, 11, false, [256, 80]),
  gadget('head', WHISTLES[1][3], WHISTLES[1][0], WHISTLES[1][1], 3, () => <Whistle base={WHISTLES[1][0]} deg={WHISTLES[1][1]} len={WHISTLES[1][2]} />, WHISTLES[1][0]),
  gadget('head', STEPS, EYE, 0, 11, (n) => <Eye n={n} />),
  part('head', 'armor', VISOR, 11),
  gadget('head', LAMP_OUT, add(LAMP, [0, -8]), 90, 5, (n) => <Lamp n={n} />, add(LAMP, [0, -2])),
]
const JAW: Piece[] = [
  part('jaw', 'frame', LOWER_TEETH, 20),
  part('jaw', 'frame', JAW_FRAME, STEPS),
  gadget('jaw', CATCHER_FALL, [196, 138], 0, 4, (n) => <Catcher n={n} />, [188, 132]),
  part('jaw', 'armor', JAW_GUARD, 10, false, [220, 128]),
  part('jaw', 'frame', HINGE_PLATE, STEPS),
]

// ——— Pescoço, no sistema do Dragon ———

const NECK_LINE: Pt[] = [[276, 96], [290, 128], [326, 156], [366, 172]]
// Meia espessura do pescoço para o dorso (up) e para a garganta (down), da nuca (t = 0) à raiz.
const up = (t: number) => 9 + 12 * t
const down = (t: number) => 14 + 26 * t
const NECK_VERTEBRAE = chain(NECK_LINE, 9)
// Os colares encavalam da cernelha para a nuca (o da frente por cima) e caem juntos.
const COLLARS = Array.from({ length: 7 }, (_, i) => band(NECK_LINE, i / 7 - 0.02, (i + 1) / 7 + 0.03, up, down)).reverse()
/*
 * Cilindro que ergue o pescoço, rente ao dorso: a camisa presa na raiz e a haste até a segunda vértebra. Quando a haste
 * se parte (SNAPPED), nada mais segura a cabeça e o pescoço cede.
 */
const LIFT_BASE = beside(NECK_LINE, 0.9, -up(0.9) * 0.5)
const LIFT: Plate = { ...piston(LIFT_BASE, beside(NECK_LINE, 0.2, -up(0.2) * 0.55), 3.2), fill: 'steam-brass' }
/*
 * Catraca no pino da camisa do cilindro: a roda de dentes de serra gira com o cilindro quando ele ergue o pescoço, e a
 * lingueta, presa ao dorso, deixa subir e não deixa descer se faltar vapor. Cai com a haste partida (SNAPPED).
 */
const PAWL_PIN = add(LIFT_BASE, polar(10, 235))
const ratchet = (r: number, teeth: number) => `M${Array.from({ length: teeth }, (_, k) => [[r - 1.5, k], [r, k + 1], [r - 1.5, k + 1]].map(([rr, u]) => pt(polar(rr, (u / teeth) * 360))).join('L')).join('L')}Z`
function Ratchet() {
  const def = useDef()
  const tip = add(LIFT_BASE, polar(4.4, 215))
  return (
    <g>
      <path d={ratchet(5.4, 12)} transform={`translate(${pt(LIFT_BASE)})`} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} strokeLinejoin="round" />
      <circle cx={num(LIFT_BASE[0])} cy={num(LIFT_BASE[1])} r={1.8} fill={BRASS} stroke={INK} strokeWidth={0.35} />
      <path d={`M${pt(PAWL_PIN)}L${pt(tip)}`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <path d={`M${pt(PAWL_PIN)}L${pt(tip)}`} stroke={BRASS} strokeWidth={0.8} strokeLinecap="round" />
      <circle cx={num(PAWL_PIN[0])} cy={num(PAWL_PIN[1])} r={1.1} fill={IRON} stroke={INK} strokeWidth={0.3} />
    </g>
  )
}
// Cano de cobre do vapor do sopro, pela garganta, do peito à boca, com duas flanges.
const NECK_PIPE = samples(9).map((u) => beside(NECK_LINE, 0.06 + u * 0.92, down(0.06 + u * 0.92) * 0.6))
const flangeAt = (line: Pt[], k: number): [Pt, number] => [line[k], angleOf(line[k - 1], line[k + 1])]
/*
 * Feixe de fios encapados em guta-percha, como os cabos de telégrafo da época, levando os comandos às válvulas da cabeça,
 * presos por grampos de latão.
 */
const CABLE = samples(8).map((u) => beside(NECK_LINE, 0.04 + u * 0.9, down(0.04 + u * 0.9) * 0.28))
// Mancais nas juntas entre as vértebras, onde o pescoço dobra, por baixo dos colares.
const KNUCKLES = NECK_VERTEBRAE.slice(1).map((v, i) => ({ c: lerp(NECK_VERTEBRAE[i].p, v.p, 0.5), r: 2.6 + 2 * v.t }))
/*
 * Placa do fabricante no colar da raiz, oval e rebitada como as das locomotivas: 田中 (Tanaka) e 明治八 (Meiji 8, 1875,
 * o ano da oficina de Ginza), escurecendo de fuligem a cada degrau.
 */
const MAKER = beside(NECK_LINE, 0.76, down(0.76) * 0.45)
function Maker({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = MAKER
  return (
    <g transform={`rotate(-24 ${num(x)} ${num(y)})`}>
      <ellipse cx={num(x)} cy={num(y)} rx={8.6} ry={5.4} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.6} />
      <ellipse cx={num(x)} cy={num(y)} rx={7} ry={4} fill="none" stroke={BRASS_DARK} strokeWidth={0.5} />
      <text x={num(x)} y={num(y + 0.2)} fontSize={3.4} textAnchor="middle" fill="#3A2810" fontFamily="serif" fontWeight={700}>田中</text>
      <text x={num(x)} y={num(y + 3.2)} fontSize={2} textAnchor="middle" fill="#3A2810" fontFamily="serif">明治八</text>
      <Rivets list={[[x - 7.4, y - 2.4], [x + 7.4, y - 2.4], [x, y + 4.6]]} r={0.55} />
      <ellipse cx={num(x)} cy={num(y)} rx={8.6} ry={5.4} fill="#1A120A" opacity={Math.min(n, STEPS) * 0.018} />
    </g>
  )
}
const NECK_PIECES: Piece[] = [
  ...NECK_VERTEBRAE.map(({ p, deg, s, t }) => part('neck', 'frame', block(p, deg, s, 5 + 4 * t, 6 + 4 * t), STEPS)),
  gadget('neck', 19, at(NECK_LINE, 0.5), 0, 4, () => <g>{KNUCKLES.map(({ c, r }, k) => <Bearing key={k} at={c} r={r} />)}</g>),
  gadget('neck', 16, at(CABLE, 0.5), angleOf(CABLE[0], CABLE[7]), 2, () => (
    <g fill="none" strokeLinejoin="round">
      {['#3A2A1A', '#5A2A1A', '#2A3A2A'].map((c, k) => {
        const d = open(CABLE.map(([x, y]) => [x + (k - 1) * 1.4, y - (k - 1) * 1.4]))
        return <g key={k}><path d={d} stroke={INK} strokeWidth={1.6} /><path d={d} stroke={c} strokeWidth={0.9} /></g>
      })}
      {CABLE.slice(1, -1).map((c, k) => <path key={k} d={strip(add(c, [-2.6, 2.2]), add(c, [2.6, -2.2]), 2)} fill={BRASS} stroke={INK} strokeWidth={0.3} />)}
    </g>
  ), CABLE[2]),
  gadget('neck', 20, NECK_PIPE[4], angleOf(NECK_PIPE[0], NECK_PIPE[8]), 2, () => <Pipe d={open(NECK_PIPE)} w={2.6} flanges={[flangeAt(NECK_PIPE, 3), flangeAt(NECK_PIPE, 6)]} />, NECK_PIPE[6]),
  part('neck', 'frame', LIFT, SNAPPED, false, LIFT.c),
  gadget('neck', SNAPPED, LIFT_BASE, 0, 5, () => <Ratchet />),
  ...COLLARS.map((art, i) => part('neck', 'armor', art, 8, false, i % 2 === 0 ? art.c : undefined)),
  gadget('neck', 8, MAKER, -24, 3, (n) => <Maker n={n} />),
]

// ——— Tronco, no sistema do Dragon ———

// Coluna de ferro: da cernelha ao sacro, doze vértebras com a crista para o dorso.
const BACK_LINE: Pt[] = [[366, 170], [410, 146], [480, 144], [516, 190]]
const VERTEBRAE = chain(BACK_LINE, 12)
// Cavernas de ferro, como as do casco de um navio, presas à coluna e cintando a caldeira; as de trás caem primeiro.
const HOOPS = [1, 2, 4, 5, 7, 8]
const hoopFrom = (k: number) => [STEPS, 22, 20, 18, 16, 14][k]
const FAR_SHIFT: Pt = [7, -4]
const hoopOf = (i: number, far: boolean): Plate => ({ ...tube(ribLine(VERTEBRAE[i].t, i / 8, far ? FAR_SHIFT : [0, 0], far ? 0.94 : 1), far ? 2.6 : 2.8, 1.3), bolts: [at(ribLine(VERTEBRAE[i].t, i / 8, far ? FAR_SHIFT : [0, 0], far ? 0.94 : 1), 0.12)] })

/*
 * Caldeira deitada no ventre, como a de uma locomotiva: o tambor de ferro com as três cintas de latão e as costuras
 * rebitadas; atrás da fornalha que cai (FLAMEOUT), a boca fria com a cinza. Em SLUMP rompe ao lado da fornalha: a chapa
 * rasgada em pétalas e, por dentro, os tubos de fogo, uns partidos.
 */
const BARREL = 'M380 168H472Q482 168 482 178V222Q482 232 472 232H380Q370 232 370 222V178Q370 168 380 168Z'
const BANDS = [394, 426, 458]
const FIREBOX: Pt = [424, 212]
const RUPTURE: Pt = [450, 220]
const PETALS = [0, 1, 2, 3, 4, 5, 6].map((k) => {
  const a = k * (360 / 7) + noise(k + 8740) * 20
  const r = 7 + noise(k + 8750) * 3
  return `M${pt(add(RUPTURE, polar(r * 0.9, a - 18)))}L${pt(add(RUPTURE, polar(r + 5 + noise(k + 8760) * 3, a)))}L${pt(add(RUPTURE, polar(r * 0.9, a + 18)))}Z`
}).join('')
const TUBES = [[-4, -3], [0, -3.4], [4, -3], [-5, 1], [-1, 0.6], [3, 0.8], [-3, 4.4], [1.4, 4.2]].map(([dx, dy]): Pt => add(RUPTURE, [dx, dy]))
function Boiler({ n }: { n: number }) {
  const def = useDef()
  return (
    <g>
      <path d={BARREL} fill={def.url('steam-barrel')} stroke={INK} strokeWidth={1.3} />
      <RivetRow d="M378 172.6H476M378 227.4H476" />
      <path d="M376 186H478" stroke="#0A0806" strokeWidth={0.6} opacity={0.5} />
      {BANDS.map((x) => (
        <g key={x}>
          <path d={`M${x - 2.6} 168.4h5.2v63.2h-5.2Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
          <path d={`M${x - 1.6} 170v60`} stroke={BRASS_LIGHT} strokeWidth={0.5} opacity={0.6} />
          <Rivets list={[[x, 171.5], [x, 228.5]]} r={0.7} />
        </g>
      ))}
      {n >= FLAMEOUT && (
        <g>
          <circle cx={FIREBOX[0]} cy={FIREBOX[1]} r={10.6} fill="#120A06" stroke={INK} strokeWidth={0.8} />
          <path d={blob(add(FIREBOX, [0, 5]), 7, 3, 8400, 0.6)} fill="#3A322C" />
        </g>
      )}
      {n >= SLUMP && (
        <g>
          <path d={blob(RUPTURE, 16, 11, 8770, 0.6)} fill="#140C06" opacity={0.45} />
          <path d={blob(RUPTURE, 8.4, 7, 8780, 0.5)} fill="#0A0604" />
          {TUBES.map(([x, y], k) => (
            <g key={k}>
              <circle cx={num(x)} cy={num(y)} r={1.5} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.3} />
              <circle cx={num(x)} cy={num(y)} r={0.8} fill="#0A0604" />
              {k % 3 === 1 && <path d={`M${num(x - 1.4)} ${num(y)}l-1.6 2.4l1.4 0.2`} fill="none" stroke={BRASS_DARK} strokeWidth={0.5} />}
            </g>
          ))}
          <path d={PETALS} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} strokeLinejoin="round" />
          {n < STEPS && <circle className="steam-smoke" cx={RUPTURE[0]} cy={RUPTURE[1] - 4} r={3} fill={STEAM} style={vars({ '--d': '-0.8s', '--t': '4.6s' })} />}
        </g>
      )}
    </g>
  )
}
// Caixa de fumaça à frente da caldeira, de ferro mais escuro, com os dois anéis de rebites e a dobradiça da porta.
const SMOKEBOX: Plate = {
  d: 'M352 164H372V236H352Q344 236 344 228V172Q344 164 352 164Z',
  seams: 'M372 166V234',
  light: 'M348 170V230',
  glow: 'M349.4 168V232M368 168V232',
  bolts: [[358, 200]],
  c: [358, 200],
  axis: 90,
  w: 13,
  fill: 'steam-smokebox',
}
/*
 * Chaminés curtas na caixa de fumaça, de boca alargada como as das locomotivas, com o anel de rebites e a fumaça, que
 * escurece com a pressão e acaba com o fogo; na segunda, a grade fagulheira das locomotivas a lenha.
 */
const STACKS: Pt[] = [[352, 152], [364, 148]]
const FOOT = 166
const SMOKE = [0, 0.7, 1.4]
function Stack({ at: [x, y], n, k }: { at: Pt; n: number; k: number }) {
  const def = useDef()
  const p = pressureOf(n)
  return (
    <g>
      <path d={`M${x - 3.6} ${FOOT}V${y - 16}h7.2V${FOOT}Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.6} />
      <path d={`M${x - 5.4} ${FOOT}h10.8v-2.4h-10.8Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 3.6} ${y - 16}L${x - 6} ${y - 23}h12L${x + 3.6} ${y - 16}Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.6} />
      <path d={`M${x - 6} ${y - 23}h12v-1.6h-12Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <ellipse cx={x} cy={y - 24.4} rx={5} ry={1.2} fill="#0E0A06" />
      {k === 1 && (
        <g>
          <path d={`M${x - 5.4} ${y - 24}Q${x} ${y - 31} ${x + 5.4} ${y - 24}`} fill="#2A2420" fillOpacity={0.4} stroke={INK} strokeWidth={0.5} />
          <path d={`M${x - 3} ${y - 24.6}Q${x - 1.4} ${y - 29} ${x} ${y - 27.6}M${x + 3} ${y - 24.6}Q${x + 1.4} ${y - 29} ${x} ${y - 27.6}M${x - 4.6} ${y - 26}H${x + 4.6}`} fill="none" stroke="#6A625A" strokeWidth={0.3} />
        </g>
      )}
      <Rivets list={along([x - 3.6, y - 6], [x + 3.6, y - 6], 3)} r={0.6} />
      <path d={`M${x + 1.8} ${FOOT - 3}V${y - 15}`} stroke="#8A8278" strokeWidth={0.8} opacity={0.6} />
      {n < FLAMEOUT && SMOKE.map((delay, j) => (
        <circle key={j} className="steam-smoke" cx={x} cy={y - 27} r={3.4 + j} fill={p > 0.5 ? '#8A8480' : '#2E2A28'} style={vars({ '--d': `${num(-delay - k * 0.35)}s`, '--t': `${num(1.6 + (1 - p) * 2)}s` })} />
      ))}
    </g>
  )
}
/*
 * Domo de vapor atrás das chaminés: a cúpula de latão polido sobre o tambor, a tampa com os rebites e o apito grande em
 * cima, que solta baforadas enquanto a pressão está alta; amassa em DOME_DENT e um rebite da base salta, com o fio de
 * ferrugem descendo do furo. Dele saem os canos de vapor das patas.
 */
const STEAM_DOME: Pt = [386, 146]
const DOME_DENT = 12
function SteamDome({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = STEAM_DOME
  return (
    <g>
      <path d={`M${x - 9} ${FOOT}V${y - 2}Q${x - 9} ${y - 13} ${x} ${y - 13}Q${x + 9} ${y - 13} ${x + 9} ${y - 2}V${FOOT}Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.7} />
      <path d={`M${x - 6} ${y - 7}Q${x - 5} ${y - 11} ${x - 1} ${y - 12}`} fill="none" stroke="#FFF4D0" strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
      <path d={`M${x - 10} ${y + 6}h20v-2h-20Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <Rivets list={along([x - 10, y + 5], [x + 10, y + 5], 5).slice(0, n >= DOME_DENT ? 4 : 5)} r={0.5} />
      {n >= DOME_DENT && (
        <g>
          <path d={`M${x + 2} ${y - 10}q3 2 5 6`} fill="none" stroke={INK} strokeWidth={0.8} opacity={0.6} />
          <circle cx={num(x + 20 / 3)} cy={y + 5} r={0.6} fill="#140C06" />
          <path d={`M${num(x + 6.4)} ${y + 5.6}q-0.3 2 0.3 4q0.3 -2 0.3 -4Z`} fill="#7A3A14" opacity={0.6} />
        </g>
      )}
      <path d={`M${x - 1.6} ${y - 13}v-6h3.2v6Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 3} ${y - 19}h6v-9h-6Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 3} ${y - 23}h6M${x - 3} ${y - 26}h6`} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 3.4} ${y - 28}q3.4 -3 6.8 0Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
      {n < STEPS && pressureOf(n) > 0.4 && <circle className="steam-puff" cx={x} cy={y - 30} r={2.6} fill={STEAM} style={vars({ '--d': '-1.3s', '--dx': '-4px', '--dy': '-18px' })} />}
    </g>
  )
}
/*
 * Fornalha no ventre da caldeira: o aro rebitado, a portinhola de ferro com as frestas do respiro mostrando o fogo, as
 * dobradiças e a tramela, e embaixo o cinzeiro com o registro de ar, de onde pingam brasas. Fria na pilha.
 */
const ASH: Pt = [424, 237]
function Firebox({ n }: { n: number }) {
  const def = useDef()
  const lit = n < FLAMEOUT
  const p = pressureOf(n)
  const [x, y] = FIREBOX
  return (
    <g>
      <circle cx={x} cy={y} r={14} fill="none" stroke={INK} strokeWidth={1} />
      <circle cx={x} cy={y} r={12.4} fill="none" stroke={def.url('steam-brass')} strokeWidth={3.2} />
      <Rivets list={[0, 1, 2, 3, 4, 5, 6, 7].map((k) => add(FIREBOX, polar(12.4, k * 45 + 22)))} r={0.75} />
      <circle cx={x} cy={y} r={9.6} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.6} />
      {lit && <circle className="steam-flicker" cx={x} cy={y} r={9} fill={def.url('steam-heat')} opacity={p} />}
      {[-4.5, -1.5, 1.5, 4.5].map((dy) => <path key={dy} d={`M${num(x - Math.sqrt(64 - dy * dy) * 0.75)} ${y + dy}h${num(Math.sqrt(64 - dy * dy) * 1.5)}`} stroke={lit ? FIRE : '#2A2420'} strokeWidth={1.3} strokeLinecap="round" opacity={0.4 + p * 0.6} />)}
      <path d={`M${x - 12} ${y - 5}h4v3h-4ZM${x - 12} ${y + 2}h4v3h-4Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x + 7} ${y}l6 -2.4l0.6 1.4l-5.6 2.6Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
      <circle cx={x} cy={y} r={1.4} fill={BRASS} stroke={INK} strokeWidth={0.4} />
      <path d={`M${ASH[0] - 9} ${ASH[1] - 3}h18l-3 6h-12Z`} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${ASH[0] - 7} ${ASH[1] - 1}h14`} stroke={lit ? FIRE : '#3A322C'} strokeWidth={0.8} opacity={0.4 + p * 0.6} />
      <Rivets list={[[ASH[0] - 6, ASH[1] + 1.6], [ASH[0] + 6, ASH[1] + 1.6]]} r={0.5} />
      {lit && [0, 1].map((k) => <circle key={k} className="steam-drip" cx={ASH[0] - 2 + k * 4} cy={ASH[1] + 3} r={0.8} fill={FIRE_CORE} style={vars({ '--d': `${num(-k * 1.3 - 0.4)}s`, '--fall': '64px' })} />)}
    </g>
  )
}
/** O manômetro: o cano de tomada do domo, o aro, o mostrador com a escala e a faixa vermelha, e o ponteiro que treme. */
const GAUGE: Pt = [406, 194]
function Gauge({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = GAUGE
  const needle = -135 + 270 * (0.08 + pressureOf(n) * 0.82)
  return (
    <g>
      <Pipe d={`M${STEAM_DOME[0] + 4} ${FOOT}C${STEAM_DOME[0] + 10} 172 ${x} 176 ${x} ${y - 9}`} w={1.6} />
      <circle cx={x} cy={y} r={9.4} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.6} />
      <circle cx={x} cy={y} r={7.4} fill="#EDE2C8" stroke={INK} strokeWidth={0.4} />
      <path d={samples(10).map((u) => {
        const a = -225 + 270 * u
        return `M${pt(add(GAUGE, polar(6.8, a)))}L${pt(add(GAUGE, polar(u % 0.5 === 0 ? 4.8 : 5.6, a)))}`
      }).join('')} stroke={INK} strokeWidth={0.4} />
      {[0, 40, 80, 120, 160].map((v, k) => {
        const [tx, ty] = add(GAUGE, polar(3.7, -225 + k * 67.5))
        return <text key={v} x={num(tx)} y={num(ty + 0.6)} textAnchor="middle" fontSize={1.5} fill="#1A1410" fontFamily="serif">{v}</text>
      })}
      <text x={x} y={y + 4.2} textAnchor="middle" fontSize={1.2} fill="#1A1410" fontFamily="serif" letterSpacing={0.2}>LBS</text>
      <path d={`M${pt(add(GAUGE, polar(6.2, 15)))}A6.2 6.2 0 0 1 ${pt(add(GAUGE, polar(6.2, 45)))}`} fill="none" stroke="#B8200E" strokeWidth={1.2} />
      <g transform={`translate(${x} ${y})`}>
        <g className={n < STEPS ? 'steam-needle' : undefined} style={{ rotate: `${num(needle)}deg` }}>
          <path d="M-1.2 0L0 -6.2L1.2 0L0 1.6Z" fill="#1A1410" />
        </g>
      </g>
      <circle cx={x} cy={y} r={1} fill={BRASS} stroke={INK} strokeWidth={0.3} />
      <path d={`M${x - 5} ${y - 3}A6 6 0 0 1 ${x - 1} ${y - 6}`} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
    </g>
  )
}
/*
 * Visor do nível da caldeira ao lado da fornalha: o tubo de vidro entre duas torneiras, a água com bolhas subindo, que
 * baixa com a pressão.
 */
const WATER: Pt = [446, 212]
function WaterGlass({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = WATER
  const level = 3 + pressureOf(n) * 9
  return (
    <g>
      <path d={`M${x - 1.6} ${y - 8}h3.2v16h-3.2Z`} fill="#1C140C" />
      <path d={`M${x - 1.4} ${num(y + 8 - level)}h2.8V${y + 8}h-2.8Z`} fill={def.url('steam-water')} />
      {n < STEPS && [0, 1, 2].map((k) => <circle key={k} className="steam-bubble" cx={x - 0.4 + k * 0.4} cy={y + 7} r={0.4} fill="#E8F4F8" style={vars({ '--d': `${num(-k * 0.5)}s`, '--rise': `${num(-level + 1)}px` })} />)}
      <path d={`M${x - 1.6} ${y - 8}h3.2v16h-3.2Z`} fill={def.url('steam-glass')} opacity={0.7} />
      <path d={`M${x - 0.9} ${y - 7}v14`} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.6} />
      {[y - 10, y + 10].map((cy, k) => (
        <g key={k}>
          <path d={`M${x - 2.8} ${cy - 2}h5.6v4h-5.6Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
          <path d={`M${x + 2.8} ${cy}h3.4M${x + 6.2} ${cy - 2.4}v4.8`} stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
          <path d={`M${x + 2.8} ${cy}h3.4M${x + 6.2} ${cy - 2.4}v4.8`} stroke={BRASS} strokeWidth={0.6} strokeLinecap="round" />
        </g>
      ))}
      {[-2.2, 2.2].map((dx) => <path key={dx} d={`M${x + dx} ${y - 8}v16`} stroke={BRASS_DARK} strokeWidth={0.6} />)}
    </g>
  )
}
/*
 * Válvula de segurança sobre a caldeira, como a de Salter das locomotivas: a alavanca com o contrapeso, que salta e chia
 * enquanto a pressão está alta. Arrancada (VALVE_OFF), a sede fica aberta soltando vapor (ver Leaks).
 */
const VALVE: Pt = [410, 164]
function SafetyValve({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = VALVE
  const popping = n < STEPS && pressureOf(n) > 0.55
  return (
    <g>
      <path d={`M${x - 3.4} ${y + 4}V${y - 3}h6.8V${y + 4}Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 4.6} ${y + 4}h9.2v2h-9.2Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x + 1} ${y - 3}l11 -2`} stroke={INK} strokeWidth={0.8} />
      <g transform={`translate(${x - 1} ${y - 3})`}>
        <g className={popping ? 'steam-pop' : undefined}>
          <path d="M0 0L-14 -2.6" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          <path d="M0 0L-14 -2.6" stroke={BRASS} strokeWidth={0.9} strokeLinecap="round" />
          <path d="M-16.6 -5.2h4.4v5.4h-4.4Z" fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
          <circle r={1.1} fill={IRON} stroke={INK} strokeWidth={0.3} />
        </g>
      </g>
      {popping && [0, 1].map((k) => <circle key={k} className="steam-puff" cx={x} cy={y - 5} r={2.4} fill={STEAM} style={vars({ '--d': `${num(-k * 0.8)}s`, '--dx': '3px', '--dy': '-16px' })} />)}
    </g>
  )
}
// Torneira de purga sob o ventre: na passada solta um jato curto de vapor para baixo, e o condensado pinga.
const PURGE: Pt = [446, 238]
function Purge({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = PURGE
  return (
    <g>
      <path d={`M${x - 1.6} ${y - 6}v8h3.2v-8Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x - 2.6} ${y + 2}h5.2v1.6h-5.2Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d={`M${x + 1.6} ${y - 1}l4 -1`} stroke={INK} strokeWidth={1} strokeLinecap="round" />
      {n < STEPS && <circle className="steam-drip" cx={x} cy={y + 4} r={0.8} fill="#D8ECF0" style={vars({ '--d': '-1.1s', '--fall': '18px' })} />}
      {n < STEPS && <circle className="steam-puff" cx={x} cy={y + 5} r={2.2} fill={STEAM} style={vars({ '--d': '-0.3s', '--dx': '-6px', '--dy': '8px' })} />}
    </g>
  )
}
/*
 * Máquina a vapor que move o trem de engrenagens, deitada sobre a caldeira como a das locomotivas. O cano das patas de
 * trás desce pelo registro à caixa de distribuição do cilindro; a haste do êmbolo corre na cruzeta entre as guias e a
 * biela gira a manivela da engrenagem motora (CRANK), assentada no pedestal aparafusado à caldeira. A motora engrena na
 * intermediária (IDLER), presa à bacia, e esta no tambor da mola real (SPRING), dando corda às karakuri; do eixo da
 * intermediária, um par cônico sobe ao fuso do regulador de Watt, que fecha o registro pela haste quando ela dispara.
 * Os dentes de cada engrenagem são proporcionais ao raio e o tempo de cada volta também, para os dentes casarem.
 */
const CYLINDER_Y = 190
const CRANK: Pt = [468, 190]
const CRANK_R = 11.5
// Raio da manivela, comprimento da biela e segundos por volta com a pressão cheia.
const THROW = 4.5
const ROD = 18
const CRANK_S = 3
const IDLER: Pt = [489, 184]
const IDLER_R = 13
const BARREL_R = 9.5
const THROTTLE: Pt = [430, 165]
// Uma volta da manivela em 24 passos: a posição da cruzeta (em relação ao eixo) e o ângulo da biela, que vai dela ao pino.
const STROKE = samples(24).map((u) => {
  const [px, py] = polar(THROW, u * 360)
  const x = px - Math.sqrt(ROD * ROD - py * py)
  return { x, tilt: angleOf([x, 0], [px, py]) }
})
const HEAD_X = CRANK[0] + STROKE[0].x
// A manivela, a cruzeta e a biela no mesmo relógio do documento (begin 0s), para o pino e a biela não se separarem.
const cranking = (n: number) => {
  const s = spinOf(n, CRANK_S)
  return s > 0 ? { dur: `${num(s)}s`, begin: '0s' } : undefined
}
// Engrenagem motora no pedestal de ferro aparafusado à caldeira, com a manivela e o pino da biela.
function Crank({ n }: { n: number }) {
  const def = useDef()
  const run = cranking(n)
  const [x, y] = CRANK
  return (
    <g>
      <path d={`M${x - 8} 212L${x - 3} ${y}h6L${x + 8} 212Z`} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.6} />
      <path d={`M${x - 10} 212h20v2.4h-20Z`} fill={IRON} stroke={INK} strokeWidth={0.5} />
      <Rivets list={[[x - 7.4, 213.2], [x + 7.4, 213.2]]} r={0.7} />
      <g>
        {run && turning(['0', '360'].map((a) => `${a} ${pt(CRANK)}`), run, 'rotate')}
        <Gear at={CRANK} r={CRANK_R} teeth={16} />
        <path d={strip([x - 2, y], [x + THROW + 2, y], 4.4)} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
        <circle cx={x + THROW} cy={y} r={1.3} fill={BRASS} stroke={INK} strokeWidth={0.3} />
      </g>
    </g>
  )
}
// Cilindro com a caixa de distribuição, as guias, a cruzeta com a haste do êmbolo e a biela; o cano do registro por cima.
function Engine({ n }: { n: number }) {
  const def = useDef()
  const run = cranking(n)
  const y = CYLINDER_Y
  const [tx, ty] = THROTTLE
  return (
    <g>
      <Pipe d={`M${tx} 151.5V${y - 10}`} w={2.2} />
      <path d={`M${tx - 3.4} ${ty - 2.6}h6.8v5.2h-6.8Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${tx} ${ty}L${tx + 7} ${ty - 4}`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      <path d={`M${tx} ${ty}L${tx + 7} ${ty - 4}`} stroke={BRASS} strokeWidth={0.6} strokeLinecap="round" />
      <circle cx={tx} cy={ty} r={1} fill={IRON} stroke={INK} strokeWidth={0.3} />
      {[-3.4, 3.4].map((dy) => <path key={dy} d={`M438 ${y + dy}H456`} stroke={INK} strokeWidth={1.6} strokeLinecap="round" />)}
      {[-3.4, 3.4].map((dy) => <path key={dy} d={`M438 ${y + dy}H456`} stroke="#8A8278" strokeWidth={0.7} strokeLinecap="round" />)}
      <g>
        {run && turning(STROKE.map(({ x }) => `${num(x - STROKE[0].x)} 0`), run, 'translate')}
        <path d={`M${num(HEAD_X - 26)} ${y}H${num(HEAD_X)}`} stroke={INK} strokeWidth={2.2} />
        <path d={`M${num(HEAD_X - 26)} ${y}H${num(HEAD_X)}`} stroke="#D8D2C8" strokeWidth={1} />
        <path d={`M${num(HEAD_X - 2.6)} ${y - 2.6}h5.2v5.2h-5.2Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
        <g>
          {run && turning(STROKE.map(({ tilt }) => `${num(tilt)} ${num(HEAD_X)} ${y}`), run, 'rotate')}
          <path d={strip([HEAD_X, y], [HEAD_X + ROD, y], 2.6)} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
          <path d={`M${num(HEAD_X + 2)} ${y - 0.5}H${num(HEAD_X + ROD - 2)}`} stroke="#8A8278" strokeWidth={0.4} />
          <circle cx={num(HEAD_X + ROD)} cy={y} r={2.2} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
          <circle cx={num(HEAD_X)} cy={y} r={1} fill={IRON} stroke={INK} strokeWidth={0.3} />
        </g>
      </g>
      <path d={`M416 ${y - 5.4}h22v10.8h-22Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.6} />
      {[416, 436].map((x) => <path key={x} d={`M${x - 1} ${y - 6.4}h3v12.8h-3Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />)}
      <path d={`M418 ${y - 3.4}H435`} stroke={BRASS_LIGHT} strokeWidth={0.8} opacity={0.6} />
      <path d={`M${tx - 9} ${y - 10.4}h16v5h-16Z`} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.5} />
      <Rivets list={[[tx - 7.4, y - 8], [tx + 5.4, y - 8], [415.5, y - 4.6], [415.5, y + 4.6], [438.5, y - 4.6], [438.5, y + 4.6]]} r={0.55} />
    </g>
  )
}
// Intermediária presa à bacia, com a caixa do par cônico no cubo e o eixo que sobe ao fuso do regulador.
function Idler({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = IDLER
  return (
    <g>
      <Gear at={IDLER} r={IDLER_R} teeth={18} spin={spinOf(n, (CRANK_S * IDLER_R) / CRANK_R)} dir={-1} tone="copper" />
      <path d={`M${x} ${y - 4}V${GOVERNOR[1] + 2}`} stroke={INK} strokeWidth={2} />
      <path d={`M${x} ${y - 4}V${GOVERNOR[1] + 2}`} stroke="#8A8278" strokeWidth={0.8} />
      <path d={`M${x - 2} 163h4v3h-4Z`} fill={BRASS} stroke={INK} strokeWidth={0.3} />
      <path d={`M${x - 4} ${y - 3}h8v7h-8Z`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${x - 2.6} ${y - 3}l0.8 -2.2h3.6l0.8 2.2Z`} fill={BRASS_DARK} stroke={INK} strokeWidth={0.3} />
      <Rivets list={[[x - 2.6, y + 2.6], [x + 2.6, y + 2.6]]} r={0.5} />
    </g>
  )
}
/*
 * Regulador de Watt na garupa: o fuso, as duas bolas de ferro nos braços, que giram com o fuso (achatadas pela
 * perspectiva) e se abrem mais quanto maior a pressão, e a luva que elas puxam, com a alavanca da haste do registro.
 */
const GOVERNOR: Pt = [489, 150]
// Ponta da alavanca do regulador, que sobe com a luva quando a pressão cresce, e a haste até o registro.
const leverOf = (n: number): Pt => [GOVERNOR[0] - 9, GOVERNOR[1] - 1 - pressureOf(n) * 3]
function Linkage({ n }: { n: number }) {
  const d = `M${pt(leverOf(n))}L${pt(add(THROTTLE, [7, -4]))}`
  return (
    <g strokeLinecap="round">
      <path d={d} stroke={INK} strokeWidth={1.4} />
      <path d={d} stroke={BRASS} strokeWidth={0.6} />
      {[leverOf(n), add(THROTTLE, [7, -4])].map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r={0.9} fill={IRON} stroke={INK} strokeWidth={0.3} />)}
    </g>
  )
}
function Governor({ n }: { n: number }) {
  const def = useDef()
  const spread = 14 + pressureOf(n) * 26
  return (
    <g transform={`translate(${pt(GOVERNOR)})`}>
      <path d="M-3.4 0h6.8v2h-6.8Z" fill={BRASS_DARK} stroke={INK} strokeWidth={0.4} />
      <path d="M0 0V-16" stroke={INK} strokeWidth={1.4} />
      <path d="M0 0V-16" stroke={BRASS_LIGHT} strokeWidth={0.6} />
      <g className={n < STEPS && !STILL ? 'steam-key' : undefined} style={vars({ '--t': `${num(spinOf(n, 0.7))}s` })}>
        {[-1, 1].map((side) => {
          const [bx, by] = polar(10, -90 + side * spread)
          return (
            <g key={side}>
              <path d={`M0 -15L${num(bx)} ${num(by - 5)}`} stroke={INK} strokeWidth={0.9} />
              <path d={`M0 -6L${num(bx * 0.5)} ${num((by - 5) * 0.5 - 3)}`} stroke={INK} strokeWidth={0.6} />
              <circle cx={num(bx)} cy={num(by - 5)} r={2.6} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
              <circle cx={num(bx - 0.8)} cy={num(by - 5.8)} r={0.7} fill="#D8D0C4" opacity={0.6} />
            </g>
          )
        })}
      </g>
      <path d={`M-1.6 ${num(-4 - pressureOf(n) * 3)}h3.2v2.4h-3.2Z`} fill={BRASS} stroke={INK} strokeWidth={0.3} />
      <path d={`M0 ${num(-3 - pressureOf(n) * 3)}L-9 ${num(-1 - pressureOf(n) * 3)}`} stroke={INK} strokeWidth={1} strokeLinecap="round" />
      <circle cy={-16.4} r={1.2} fill={BRASS} stroke={INK} strokeWidth={0.3} />
    </g>
  )
}
/*
 * Mola real das karakuri na garupa: o tambor dentado, que a intermediária gira dando corda, com a mola em espiral por
 * dentro, e a chave de corda cravada nas costas, girando em volta da haste (achatada pela perspectiva).
 */
const SPRING: Pt = [508, 178]
const KEY: Pt = [524, 160]
const SPIRAL = `M${samples(60).map((u) => pt(polar(1.6 + u * 5.2, u * 1080))).join('L')}`
function Mainspring({ n }: { n: number }) {
  const def = useDef()
  const [x, y] = KEY
  const spin = spinOf(n, (CRANK_S * BARREL_R) / CRANK_R)
  return (
    <g>
      <g transform={`translate(${pt(SPRING)})`}>
        <g className={spin > 0 ? 'steam-spin' : undefined} style={vars({ '--t': `${num(spin)}s` })}>
          <path d={gearPath(BARREL_R, 13)} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} strokeLinejoin="round" />
          <circle r={7.2} fill="#1A120A" stroke={BRASS_DARK} strokeWidth={0.6} />
          <path d={SPIRAL} fill="none" stroke="#9A948C" strokeWidth={0.7} />
        </g>
      </g>
      <circle cx={SPRING[0]} cy={SPRING[1]} r={1.4} fill={IRON} stroke={INK} strokeWidth={0.3} />
      <g transform={`translate(${x} ${y}) rotate(26)`}>
        <ellipse cx={0} cy={3} rx={6} ry={2} fill={INK} opacity={0.5} />
        <g className={n < STEPS && !STILL ? 'steam-key' : undefined} style={vars({ '--t': `${num(spinOf(n, 0.9))}s` })}>
          <path d="M-1.6 4V-14H1.6V4Z" fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
          <path d="M-3 -4h6v-2.6h-6Z" fill={BRASS} stroke={INK} strokeWidth={0.4} />
          <path d="M0 -13C-4 -14 -13 -16 -13 -23C-13 -31 -4 -31 0 -23C4 -31 13 -31 13 -23C13 -16 4 -14 0 -13Z" fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.6} />
          <path d={dots([[-7, -23], [7, -23]], 2.6)} fill="#2A1C0C" />
          <path d="M-11 -25C-10 -29 -5 -29 -3 -26" fill="none" stroke={BRASS_LIGHT} strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
        </g>
      </g>
    </g>
  )
}
// Transmissão da cauda (ver Sprocket): o passo da corrente, o raio da roda de cada junta e o pinhão da raiz.
const LINK = 2.3
const pitchOf = (k: number) => TAIL_HALF[k] * 0.42
const TAIL_DRIVE = TAIL_REST[0]
const TAIL_PINION_R = 8
const tailTurn = (n: number) => (n < BARREL_OFF ? spinOf(n, (CRANK_S * TAIL_PINION_R) / CRANK_R) : 0)
// Canos de vapor do domo às patas: o da frente desce pelo ombro, o de trás corre pelo dorso até o quadril.
const FRONT_FEED = 'M382 166C378 174 372 180 368 188'
const FRONT_FLANGE: Pt = [376, 176]
const HIND_FEED = 'M392 152C424 150 456 152 474 160S494 180 496 192'
const HIND_FLANGE: Pt = [487, 172]
/*
 * Vazamentos das falhas, sobre as peças: a sede da válvula de segurança arrancada, o toco do cano das patas da frente e
 * o do cano das de trás.
 */
function Leaks({ n }: { n: number }) {
  if (n >= STEPS || STILL) return null
  return (
    <>
      {n >= VALVE_OFF && <Jet at={add(VALVE, [0, -3])} deg={-100} size={0.7} seed={8600} />}
      {n >= PRESSURE_LOSS && <Jet at={FRONT_FLANGE} deg={205} size={n >= FLAMEOUT ? 0.6 : 1} seed={8610} />}
      {n >= PINNED && <Jet at={HIND_FLANGE} deg={-50} size={0.6} seed={8620} />}
    </>
  )
}
// Flanco em três fileiras desencontradas, de baixo para cima e de trás para a frente, cada placa encavalando na de trás e na de baixo.
const ROWS: [number, number, number[], number, number][] = [
  [0.62, 0.92, [390, 428, 466, 504, 534], 7, 0.84],
  [0.3, 0.66, [396, 434, 472, 510, 536], 9, 0.5],
  [0, 0.36, [384, 420, 458, 496, 532], 10, 0.2],
]
const FLANK = ROWS.flatMap(([v0, v1, xs, from, glow]) => xs.slice(1).map((x1, i) => ({ x0: xs[i], x1, i })).reverse().map(({ x0, x1, i }) => {
  const art = patch(x0, x1, v0, v1, glow)
  return part('torso', 'armor', art, from, false, i % 2 === 0 ? art.c : undefined)
}))
const BELLY = [504, 482, 460, 438, 416, 394, 372].map((x, i) => {
  const art = patch(x, x + 24, 0.84, 1, 0.92, 3)
  return part('torso', 'armor', art, 5, false, i % 3 === 1 ? art.c : undefined)
})
// Escamas de latão no dorso, maiores no meio, com a base sob as placas: as de trás caem antes.
const SCUTES = samples(7).map((u, i) => {
  const x = 374 + u * 132
  const size = 8 + 7 * Math.sin(Math.PI * (0.15 + u * 0.7))
  return part('back', 'armor', fin([x - 8, yAt(HULL_TOP, x - 8) + 5], [x + 8, yAt(HULL_TOP, x + 8) + 5], [x + 11, yAt(HULL_TOP, x) - size]), i >= 4 ? 6 : 10)
})
// Anca: placa que acompanha a curva da garupa, com as venezianas por onde a casa das máquinas respira.
const RUMP: Plate = (() => {
  const curve = samples(8).map((t) => add(at(curveOf(TORSO, 2), t), [1.5, 0]))
  return {
    d: poly([...curve, [516, 236], [512, 196], [514, 164]]),
    holes: [178, 182.5, 187, 191.5].map((y) => `M520 ${y}h8.5l1.6 2.2h-8.5Z`).join(''),
    light: open(curve.slice(0, 5).map((p) => add(p, [-1.6, 0]))),
    seams: 'M524 172Q534 200 526 232',
    glow: 'M518 202Q528 214 522 228',
    bolts: [[518, 176], [518, 222]],
    c: [530, 200],
    axis: 90,
    w: 8,
  }
})()
// Peito: da frente do tronco até x = 398, com o brasão de engrenagem da oficina gravado.
const CHEST: Plate = (() => {
  const front = samples(10).map((t) => add(at(curveOf(TORSO, 5), t), [-1.5, 0]))
  const top = samples(6).map((t) => add(at(curveOf(TORSO, 0), t * 0.62), [0, -1.5]))
  const back = samples(6).map((v) => hullAt(398 - 4 * v, v))
  const bottom = samples(4).map((u) => add(hullAt(394 - 38 * u, 1), [0, 1.5]))
  return {
    d: poly([...front, ...top.slice(1), ...back, ...bottom]),
    light: open(top.map((p) => add(p, [1, 2]))),
    shade: open(bottom.map((p) => add(p, [0, -2]))),
    seams: 'M342 214Q368 220 396 214',
    glow: open(back.map((p) => add(p, [-3, 0]))),
    bolts: [[344, 205], [392, 240], [356, 238]],
    c: [366, 206],
    axis: 0,
    w: 8,
  }
})()
const CREST: Pt = [366, 196]
const TORSO_PIECES: Piece[] = [
  ...VERTEBRAE.map(({ p, deg, s, t }) => part('torso', 'frame', block(p, deg, s, 6.5 - 2 * t, 9 - 5 * t), STEPS)),
  part('torso', 'frame', { d: poly([[492, 178], [512, 174], [524, 186], [520, 206], [500, 210], [488, 196]]), holes: oval([506, 192], 3.6), seams: 'M494 182L518 202', light: 'M494 180L511 176', bolts: [[496, 184], [516, 180], [514, 204]], c: [506, 192], axis: 0, w: 14 }, STEPS),
  gadget('torso', STEPS, [426, 200], 0, 30, (n) => <Boiler n={n} />),
  part('torso', 'frame', SMOKEBOX, STEPS),
  ...HOOPS.map((i, k) => part('torso', 'frame', hoopOf(i, false), hoopFrom(k), false, k === 2 || k === 4 ? at(ribLine(VERTEBRAE[i].t, i / 8, [0, 0], 1), 0.5) : undefined)),
  gadget('torso', STEPS, CRANK, 0, CRANK_R, (n) => <Crank n={n} />),
  gadget('torso', 20, IDLER, 0, IDLER_R, (n) => <Idler n={n} />, IDLER),
  gadget('torso', STEPS, [432, CYLINDER_Y], 0, 6, (n) => <Engine n={n} />),
  gadget('torso', GOVERNOR_OFF, lerp(leverOf(0), THROTTLE, 0.5), angleOf(leverOf(0), THROTTLE), 1, (n) => <Linkage n={n} />),
  gadget('torso', FLAMEOUT, FIREBOX, 0, 14, (n) => <Firebox n={n} />),
  gadget('torso', 14, WATER, 90, 3, (n) => <WaterGlass n={n} />, add(WATER, [0, -10])),
  gadget('torso', 16, GAUGE, 0, 9, (n) => <Gauge n={n} />, add(GAUGE, [0, -10])),
  gadget('torso', 13, PURGE, 90, 2, (n) => <Purge n={n} />, add(PURGE, [0, -6])),
  gadget('torso', VALVE_OFF, VALVE, 0, 4, (n) => <SafetyValve n={n} />),
  gadget('torso', BARREL_OFF, SPRING, 0, 9, (n) => <Mainspring n={n} />, SPRING),
  gadget('torso', 20, TAIL_DRIVE, 0, TAIL_PINION_R, (n) => <Gear at={TAIL_DRIVE} r={TAIL_PINION_R} teeth={11} spin={tailTurn(n)} dir={-1} />, TAIL_DRIVE),
  gadget('torso', 20, STACKS[0], 90, 4, (n) => <Stack at={STACKS[0]} n={n} k={0} />, [STACKS[0][0], FOOT - 2]),
  gadget('torso', STEPS, STACKS[1], 90, 4, (n) => <Stack at={STACKS[1]} n={n} k={1} />),
  gadget('torso', STEPS, STEAM_DOME, 90, 9, (n) => <SteamDome n={n} />),
  gadget('torso', PRESSURE_LOSS, FRONT_FLANGE, 60, 2, () => <Pipe d={FRONT_FEED} w={2.8} flanges={[[FRONT_FLANGE, 60]]} />),
  gadget('torso', PINNED, [450, 152], 0, 2, () => <Pipe d={HIND_FEED} w={2.8} flanges={[[[440, 151], 90], [HIND_FLANGE, 55]]} />),
  part('torso', 'frame', { ...slab([372, 240], [460, 236], 3.2, 2.8, 0.3), glow: 'M376 239.8L456 236.2' }, STEPS),
  ...BELLY,
  ...FLANK,
  part('torso', 'armor', RUMP, 9, false, [526, 200]),
  {
    slot: 'torso', kind: 'armor', from: 12, c: CHEST.c, axis: 0, w: CHEST.w, spark: CREST,
    draw: () => (
      <g>
        <Brass art={CHEST} kind="armor" />
        <path d={gearPath(8, 12)} transform={`translate(${pt(CREST)})`} fill="none" stroke={BRASS_DARK} strokeWidth={0.9} />
        <circle cx={CREST[0]} cy={CREST[1]} r={3} fill="none" stroke={BRASS_DARK} strokeWidth={0.7} />
        <path d={gearPath(8, 12)} transform={`translate(${num(CREST[0] - 0.5)} ${num(CREST[1] - 0.5)})`} fill="none" stroke={BRASS_LIGHT} strokeWidth={0.35} opacity={0.7} />
      </g>
    ),
  },
  part('torso', 'frame', disc(SHOULDER, 6), STEPS),
]
const BACK_PIECES: Piece[] = [
  ...HOOPS.map((i, k) => part('back', 'frame', hoopOf(i, true), hoopFrom(k), true)),
  gadget('back', GOVERNOR_OFF, GOVERNOR, 90, 3, (n) => <Governor n={n} />, add(GOVERNOR, [0, -8])),
  ...SCUTES,
]

// ——— Patas, cada peça no grupo do osso do Dragon que a leva ———

// Degraus em que cai o latão de cada pata (cintura, osso 0, 1 e 2; a de lá não tem cintura) e os dedos.
const LIMB_ARMOR: Record<string, number[]> = { front: [11, 11, 11, 11], hind: [7, 7, 7, 7], farFront: [0, 6, 6, 6], farHind: [0, 6, 6, 6] }
// A pata da frente de lá perde os dedos depois que ele para, já apoiado.
const TOES: Record<string, number> = { front: STEPS, hind: STEPS, farFront: 22, farHind: STEPS }
/**
 * Cilindros de vapor de cada pata, um por junta que a passada dobra (os mesmos pontos do cibernético, ver limbOf lá): no
 * osso k, o olhal do fundo a aAlong do osso e aSide para o lado (+ é a frente); o da haste no osso seguinte, a bAlong e
 * bSide. Na frente a haste pega numa orelha atrás do pino (bAlong < 0), que dá o curso.
 */
const ACTUATORS: Record<'front' | 'hind', { aAlong: number; aSide: number; bAlong: number; bSide: number; radius: number }[]> = {
  front: [{ aAlong: 0.5, aSide: 4, bAlong: -0.25, bSide: -4, radius: 1.9 }, { aAlong: 0.55, aSide: 5, bAlong: -0.35, bSide: -4, radius: 1.3 }],
  hind: [{ aAlong: 0.3, aSide: -7, bAlong: 0.6, bSide: 0, radius: 2.35 }, { aAlong: 0.35, aSide: 6, bAlong: 0.6, bSide: 0, radius: 1.65 }],
}
/*
 * Feixe de molas na coxa de trás, como a suspensão das carruagens: as lâminas de aço empilhadas, da mais longa à mais
 * curta, presas no meio pela braçadeira e nas pontas pelos olhais.
 */
function LeafSpring({ a, b, far }: { a: Pt; b: Pt; far: boolean }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const leaf = (k: number) => {
    const half = (len / 2) * (1 - k * 0.2)
    return `M${num(-half)} ${k * 1.4 - 1.6}Q0 ${k * 1.4 + 1.2} ${num(half)} ${k * 1.4 - 1.6}`
  }
  return (
    <g transform={`translate(${pt(lerp(a, b, 0.5))}) rotate(${num(angleOf(a, b))})`} opacity={far ? 0.6 : 1}>
      {[0, 1, 2, 3].map((k) => <path key={k} d={leaf(k)} fill="none" stroke={INK} strokeWidth={1.5} strokeLinecap="round" />)}
      {[0, 1, 2, 3].map((k) => <path key={k} d={leaf(k)} fill="none" stroke="#8A8E92" strokeWidth={0.7} strokeLinecap="round" />)}
      <path d="M-2 -2h4v7h-4Z" fill={BRASS} stroke={INK} strokeWidth={0.4} />
      {[-1, 1].map((side) => <circle key={side} cx={num((side * len) / 2)} cy={-2.4} r={1.4} fill="none" stroke={INK} strokeWidth={0.8} />)}
    </g>
  )
}
/*
 * Válvula de passo no joelho e no cotovelo: a engrenagem da junta, presa à canela (raio R), gira com ela em volta do
 * pino e engrena no pinhão (raio r) da válvula rotativa na coxa, a deg graus do osso; o pinhão gira R / r vezes o que
 * a junta dobra, e a própria passada abre e fecha o vapor dos cilindros da pata.
 */
const KNEE: Record<'front' | 'hind', { R: number; r: number; deg: number }> = { front: { R: 9, r: 4, deg: -40 }, hind: { R: 11, r: 4.5, deg: 0 } }
const kneeOf = (limb: Limb, hind: boolean) => {
  const { R, r, deg } = KNEE[hind ? 'hind' : 'front']
  return { R, r, pinion: add(limb.rest[1], polar(0.9 * (R + r), angleOf(limb.rest[1], limb.rest[0]) + deg)) }
}
const bendOf = (j: Pt[]) => angleOf(j[1], j[2]) - angleOf(j[0], j[1])
function KneeValve({ limb, hind, far, motion }: { limb: Limb; hind: boolean; far: boolean; motion?: DrawMotion }) {
  const def = useDef()
  const clock = useContext(ClockContext)
  const { cycle } = useContext(GaitContext)
  const { R, r, pinion } = kneeOf(limb, hind)
  const poses = motion?.enabled && !STILL ? (motion.poses ?? []) : []
  const [x, y] = pinion
  return (
    <g opacity={far ? 0.7 : 1}>
      <path d={`M${num(x - r * 0.8)} ${num(y - r * 0.8)}h${num(r * 1.6)}v${num(r * 1.6)}h${num(-r * 1.6)}Z`} transform={`rotate(${num(angleOf(limb.rest[0], limb.rest[1]))} ${pt(pinion)})`} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
      <g>
        {poses.length > 1 && turning(poses.map((j) => `${num(((bendOf(limb.rest) - bendOf(j)) * R) / r)} ${pt(pinion)}`), { dur: `${cycle}s`, begin: clock.run('walk', cycle) }, 'rotate')}
        <Gear at={pinion} r={r} teeth={6} tone="copper" />
      </g>
    </g>
  )
}
/**
 * Pata. Máquina: na cintura o mancal do ombro (ou do quadril); no osso 0 a viga de ferro, o cilindro do cotovelo (ou do
 * joelho) com o cano de cobre que o alimenta e, atrás, o feixe de molas; no 1, o mancal da junta, as duas vigas e o
 * cilindro do punho (ou do jarrete); no 2, o mancal, a viga do metapodial e a espora; no 3, os dedos em dois segmentos,
 * cada um girando na própria base (Toe), e as garras de aço. Latão: ombreira (ou placa da anca) em lâminas, a placa do
 * braço (ou da coxa), a caneleira com a cotoveleira (ou joelheira) e a placa do pé.
 */
const limbOf = (limb: Limb, part0: LimbSlot): Piece[] => {
  const { rest: r, half: h, digits, claws, spur } = limb
  const far = part0.startsWith('far')
  const hind = part0.endsWith('ind')
  const steps = LIMB_ARMOR[part0]
  const toes = TOES[part0]
  const slot = (k: number) => `${part0}${k}`
  const deg1 = angleOf(r[1], r[2])
  const armor = (k: number, art: Plate, spark?: Pt) => part(slot(k), 'armor', art, steps[k + 1], far, spark)
  const frameOf = (k: number, art: Plate, from = STEPS) => part(slot(k), 'frame', art, from, far)
  const phase = GAIT_PHASES[part0]
  const specs = ACTUATORS[hind ? 'hind' : 'front']
  const knee = kneeOf(limb, hind)
  const baseOf = (k: number) => pointOnBone(r[k], r[k + 1], specs[k].aAlong, specs[k].aSide)
  const cylinder = (k: number): Piece => {
    const { aAlong, bAlong, aSide, bSide, radius } = specs[k]
    const a = baseOf(k)
    const b = pointOnBone(r[k + 1], r[k + 2], bAlong, bSide)
    return {
      slot: slot(k), kind: 'frame', from: STEPS, c: lerp(a, b, 0.5), axis: angleOf(a, b), w: radius * 2,
      draw: (n, motion) => <SteamPiston limb={limb} phase={phase} bone={k} aAlong={aAlong} bAlong={bAlong} aSide={aSide} bSide={bSide} radius={radius} stage={bandOf(n)} live={n < PRESSURE_LOSS} slumped={n >= SLUMP && limb === FRONT_LIMB} motion={motion} far={far} />,
    }
  }
  // Orelha do olhal da haste, que sai do pino para trás do osso k + 1, com o furo do pino.
  const horn = (k: number): Piece[] => {
    const { bAlong, bSide, radius } = specs[k]
    if (bAlong >= 0) return []
    const tip = pointOnBone(r[k + 1], r[k + 2], bAlong, bSide)
    return [frameOf(k + 1, { ...slab(r[k + 1], tip, radius * 1.5, radius * 1.05, 0.3), holes: oval(tip, radius * 0.35) })]
  }
  // Cano de cobre do pino da junta k ao olhal do fundo do cilindro do osso k.
  const feed = (k: number) => {
    const line = [r[k], pointOnBone(r[k], r[k + 1], specs[k].aAlong * 0.45, specs[k].aSide * 0.6), baseOf(k)]
    return gadget(slot(k), STEPS, line[1], angleOf(line[0], line[2]), 1.2, () => <g opacity={far ? 0.7 : 1}><Pipe d={open(line)} w={1.3} /></g>)
  }
  const nail = ([x, y, size]: number[], dir = 1): Plate => ({ d: claw([x, y, size], dir), c: [x - size * 0.7 * dir, y + size * 0.2], axis: 0, w: size * 0.4, fill: 'steam-claw', light: `M${num(x - size * 0.2 * dir)} ${num(y - size * 0.15)}Q${num(x - size * 0.9 * dir)} ${num(y - size * 0.25)} ${num(x - size * 1.2 * dir)} ${num(y + size * 0.5)}` })
  const leaf: [Pt, Pt] = [pointOnBone(r[0], r[1], 0.3, 7), pointOnBone(r[0], r[1], 0.78, 5.5)]
  // Sob as lâminas, a cúpula (lâmina que começa quase no centro), para o fundo não aparecer entre elas.
  const girdle: Piece[] = far ? [] : hind
    ? [lame([498, 204], 2, 16, 186, 354), lame([498, 204], 16, 9, 190, 350), lame([498, 204], 24, 8, 196, 344)].map((art, i) => armor(-1, art, i === 1 ? [498, 190] : undefined))
    : [lame([370, 194], 2, 12, 190, 350), lame([370, 194], 12, 7, 195, 345), lame([370, 194], 18, 7, 200, 340), lame([370, 194], 24, 6.5, 205, 335)].map((art, i) => armor(-1, art, i === 2 ? [370, 178] : undefined))
  return [
    frameOf(-1, disc(r[0], hind ? 11 : 9)),
    frameOf(0, slab(r[0], r[1], hind ? 5.5 : 4.5, hind ? 4.5 : 3.6)),
    ...(hind ? [gadget(slot(0), 19, lerp(...leaf, 0.5), angleOf(...leaf), 3, () => <LeafSpring a={leaf[0]} b={leaf[1]} far={far} />, leaf[1])] : []),
    feed(0),
    cylinder(0),
    { ...frameOf(0, disc(knee.pinion, knee.r)), draw: (_: number, motion?: DrawMotion) => <KneeValve limb={limb} hind={hind} far={far} motion={motion} /> },
    frameOf(1, slab(go(r[1], deg1, 0, -2.4), go(r[2], deg1, 0, -2), hind ? 3.4 : 2.8, hind ? 2.8 : 2.2)),
    frameOf(1, slab(go(r[1], deg1, 0, 2.4), go(r[2], deg1, 0, 2), hind ? 3 : 2.4, hind ? 2.4 : 2)),
    feed(1),
    ...horn(0),
    gadget(slot(1), STEPS, r[1], 0, knee.R, () => <g opacity={far ? 0.7 : 1}><Gear at={r[1]} r={knee.R} teeth={Math.round(knee.R * 1.38)} /></g>),
    frameOf(1, disc(r[1], hind ? 7.5 : 6)),
    cylinder(1),
    frameOf(2, slab(r[2], r[3], hind ? 3.6 : 3, hind ? 3 : 2.6)),
    frameOf(2, nail(spur, -1)),
    ...horn(1),
    frameOf(2, disc(r[2], hind ? 5.6 : 4.6)),
    // Do dedo mais longo, atrás, ao mais curto, na frente: um dedo cobria a garra do anterior.
    ...digits.map(([base, tip], i) => {
      const a: Pt = [lerp(base, tip, 0.45)[0], tip[1] - 1]
      const drive = { limb, phase, toe: i }
      return [slab(base, a, 2.8, 2.3, 0.3), slab(a, tip, 2.3, 1.6, 0.3), disc(a, 2), nail(claws[i])].map((art): Piece => ({
        ...frameOf(3, art, toes),
        draw: (n: number, motion?: DrawMotion) => <Toe base={base} drive={{ ...drive, band: bandOf(n), motion }}><Brass art={art} kind="frame" far={far} /></Toe>,
      }))
    }).reverse().flat(),
    frameOf(3, disc(r[3], hind ? 4 : 3.4), toes),
    ...girdle,
    armor(0, plated(lerp(r[0], r[1], 0.06), lerp(r[0], r[1], 0.9), h[0] * 0.95, h[1] * 1.05), lerp(r[0], r[1], 0.5)),
    armor(1, plated(lerp(r[1], r[2], 0.1), lerp(r[1], r[2], 0.95), h[1] * 0.92, h[2] * 1.05), lerp(r[1], r[2], 0.55)),
    armor(1, hind ? lame(r[1], 7, 5.5, 110, 250) : lame(r[1], 5, 4.5, -70, 70)),
    armor(2, plated(lerp(r[2], r[3], 0.02), lerp(r[2], r[3], 0.98), h[2] * 0.95, h[3] * 0.9, false)),
  ]
}

// ——— Cauda, cada vértebra no sistema dela (x ao longo do osso, y para a barriga) ———

// Pá da ponta: a de ferro por baixo e a de latão, maior, por cima.
const SPADE = 'M0 -3C6 -8 12 -14 16 -18C17 -9 22 -3 34 0C22 3 17 9 16 18C12 14 6 8 0 3Z'
const SPADE_ARMOR = 'M-4 -4C4 -11 12 -18 18 -24C20 -12 26 -4 42 0C26 4 20 12 18 24C12 18 4 11 -4 4Z'
const LANTERN_AT = TAIL_LEN.length - 2
/*
 * Lanterna vermelha de cauda no flanco da penúltima vértebra, como a do último vagão: a caixa de latão, o vidro rubro e
 * o halo, que se apaga ao cair.
 */
function Lantern({ len, half, n }: { len: number; half: number; n: number }) {
  const def = useDef()
  const lit = n < 13
  return (
    <g transform={`translate(${num(len * 0.15)} ${num(half * 0.3)})`}>
      <path d="M-0.6 0v-2h1.2v2Z" fill={BRASS_DARK} />
      <path d="M-2.4 -2h4.8v-5h-4.8Z" fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.4} />
      <path d="M-2.8 -7h5.6l-1 -1.4h-3.6Z" fill={BRASS} stroke={INK} strokeWidth={0.3} />
      <circle cx={0} cy={-4.5} r={1.6} fill={lit ? '#E0301A' : '#3A1A14'} stroke={INK} strokeWidth={0.3} />
      {lit && <circle className="steam-flicker" cx={0} cy={-4.5} r={4} fill="#FF4A2A" opacity={0.35} />}
    </g>
  )
}
// Cilindro da raiz que balança a cauda: preso à anca, com a haste até a junta seguinte, a cruzeta e o escape.
function TailCylinder({ len, half }: { len: number; half: number }) {
  const def = useDef()
  const y = -half * 0.2
  return (
    <g>
      <path d={`M${num(len * 0.45)} ${num(y)}H${num(len + 2)}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
      <path d={`M${num(len * 0.45)} ${num(y)}H${num(len + 2)}`} stroke="#C8C0B4" strokeWidth={1} strokeLinecap="round" />
      <path d={strip([len * 0.05, y], [len * 0.5, y], half * 0.4)} fill={def.url('steam-brass')} stroke={INK} strokeWidth={0.5} />
      <path d={`M${num(len * 0.7)} ${num(y - 2.4)}h4v4.8h-4Z`} fill={IRON} stroke={INK} strokeWidth={0.4} />
      <circle className="steam-puff" cx={num(len * 0.05)} cy={num(y)} r={2} fill={STEAM} style={vars({ '--d': '-0.2s', '--dx': '-4px', '--dy': '-10px' })} />
    </g>
  )
}
/*
 * Transmissão da cauda: o tambor da mola real engrena no pinhão da raiz (TAIL_DRIVE), que tem no mesmo eixo a roda
 * dentada da corrente; a corrente corre por cima e por baixo da cauda e abraça a roda dentada de cada junta, que gira
 * em volta da própria junta e por isso fica engrenada com a cauda em qualquer pose. Os dentes de cada roda estão no
 * passo da corrente (LINK) e a volta leva tempo proporcional ao raio, para todas andarem com a mesma corrente. Sem o
 * tambor (BARREL_OFF), a corrente para.
 */
function Sprocket({ k, n }: { k: number; n: number }) {
  const r = pitchOf(k)
  return <Gear at={[0, 0]} r={r * 1.1} teeth={Math.round((2 * Math.PI * r) / LINK)} spin={(tailTurn(n) * r) / pitchOf(0)} dir={-1} tone="iron" />
}
// Corrente de uma vértebra: a de cima corre para a raiz e a de baixo para a ponta, como a roda gira; cada trecho começa
// um elo antes de onde entra, para o deslize de um elo dar a volta sem buraco.
function TailChain({ k, len, n }: { k: number; len: number; n: number }) {
  const turn = tailTurn(n)
  const h0 = TAIL_HALF[k]
  return (
    <g fill="none" strokeDasharray="1.6 0.7">
      {[-1, 1].map((side) => {
        const a: Pt = [0, side * pitchOf(k)]
        const b: Pt = [len, side * pitchOf(k + 1)]
        const [ux, uy] = polar(LINK * side, angleOf(a, b))
        const d = side < 0 ? open([a, [b[0] - ux, b[1] - uy]]) : open([[a[0] - ux, a[1] - uy], b])
        return (
          <g key={side} className={turn > 0 ? 'steam-run' : undefined} style={vars({ '--t': `${num((turn * LINK) / (2 * Math.PI * pitchOf(0)))}s`, '--dx': `${num(ux)}px`, '--dy': `${num(uy)}px` })}>
            <path d={d} stroke={INK} strokeWidth={Math.max(1.2, h0 * 0.14)} />
            <path d={d} stroke="#8A8278" strokeWidth={Math.max(0.6, h0 * 0.07)} />
          </g>
        )
      })}
    </g>
  )
}
/*
 * Em cada vértebra: a barra de ferro, a roda dentada no mancal da junta e a corrente de transmissão, por cima e por
 * baixo; por cima, a manga de latão rebitada e o espinho. O latão cai da ponta para a base, uma vértebra a cada duas
 * por degrau, e depois a máquina, do mesmo jeito.
 */
const TAIL: Piece[] = TAIL_LEN.flatMap((len, k) => {
  const [h0, h1] = [TAIL_HALF[k], TAIL_HALF[k + 1]]
  const slot = `tail${k}`
  const off = Math.floor((TAIL_LEN.length - 1 - k) / 2)
  const from = 13 + off
  const sleeve: Plate = {
    ...slab([-3, 0], [len + 2, 0], h0 * 0.9, h1 * 0.9 + 1, 0.4),
    seams: open([[len * 0.55, -h0 * 0.8], [len * 0.55 + 1.4, h0 * 0.8]]),
    glow: `${open([[len * 0.1, -h0 * 0.55], [len * 0.92, -h1 * 0.55]])}${open([[len * 0.1, h0 * 0.55], [len * 0.92, h1 * 0.55]])}`,
  }
  const pieces = [
    part(slot, 'frame', slab([0, 0], [len, 0], Math.max(2.4, h0 * 0.3), Math.max(2, h1 * 0.3), 0.3), from),
    gadget(slot, from, [0, 0], 0, pitchOf(k), (n) => <Sprocket k={k} n={n} />),
    part(slot, 'frame', disc([0, 0], Math.max(1.6, h0 * 0.16)), from),
    gadget(slot, from, [len / 2, 0], 0, 1, (n) => <TailChain k={k} len={len} n={n} />),
    ...(k === 0 ? [gadget(slot, from, [len * 0.3, -h0 * 0.2], 0, h0 * 0.2, () => <TailCylinder len={len} half={h0} />)] : []),
    ...(k === LANTERN_AT ? [gadget(slot, 13, [len * 0.15, h0 * 0.3 - 4], 0, 2.4, (n) => <Lantern len={len} half={h0} n={n} />)] : []),
    part(slot, 'armor', { ...fin([len * 0.15, -h0 * 0.82], [len * 0.7, -h1 * 0.85], [len * 0.95, -h0 * 0.85 - 4 - h0 * 0.45]), glow: undefined }, 4 + off),
    part(slot, 'armor', sleeve, 4 + off, false, k % 2 === 0 ? [len * 0.4, 0] : undefined),
  ]
  if (k < TAIL_LEN.length - 1) return pieces
  // As pás são desenhadas em volta da ponta (0, 0); o centro já vem medido no sistema da vértebra.
  const tip = (p: Piece, c: Pt): Piece => ({ ...p, c, draw: (n) => <g transform={`translate(${num(len)} 0)`}>{p.draw(n)}</g> })
  return [
    tip(part(slot, 'frame', { d: SPADE, light: 'M2 -2L28 -0.5', c: [14, 0], axis: 0, w: 4 }, 13), [len + 14, 0]),
    ...pieces,
    tip(part(slot, 'armor', { d: SPADE_ARMOR, seams: 'M10 -12L18 0L10 12', light: 'M-1 -3C8 -10 14 -16 18 -21', glow: 'M2 0L36 0', c: [16, 0], axis: 0, w: 5 }, 4), [len + 16, 0]),
  ]
})

// ——— Asas: lona de vela sobre as varetas de latão (os ossos do Dragon) ———

/*
 * A lona de cada asa rasga e queima aos poucos e cai em farrapos (a de lá em FAR_BARE, a de cá em NEAR_BARE): sobram as
 * varetas. Os rasgos e as queimaduras têm o centro em fração da caixa da asa, para acompanhar a batida.
 */
const FAR_BARE = 6
const NEAR_BARE = 12
const PATCHES: [number, number, number, number][] = [[0.52, 0.34, 0.09, 0.07], [0.3, 0.62, 0.07, 0.08], [0.72, 0.68, 0.06, 0.05]]
const RIPS: [number, number, number, number, number][] = [[0.62, 0.5, 0.05, 0.04, 5], [0.4, 0.78, 0.04, 0.035, 8], [0.82, 0.36, 0.035, 0.04, 10]]
// Rizes de vela: duas fileiras de cordinhas para encurtar o pano (y, x inicial e final).
const REEFS: [number, number, number][] = [[0.46, 0.18, 0.86], [0.6, 0.14, 0.8]]
// Queimaduras das brasas do próprio sopro (centro, raio, degrau).
const SCORCH: [number, number, number, number][] = [[0.3, 0.42, 0.06, 4], [0.56, 0.72, 0.05, 7], [0.7, 0.22, 0.045, 9], [0.22, 0.7, 0.05, 11]]
// O pano descostura ao longo de uma nervura neste degrau: os pontos soltos e a fresta.
const SEAM_OPEN = 9
function WingSkin({ id, far, n }: { id: string; far: boolean; n: number }) {
  const def = useDef()
  if (n >= (far ? FAR_BARE : NEAR_BARE)) return null
  const clip = `url(#${id}-clip)`
  const pid = `${id}-steam-cloth`
  return (
    <g>
      <use href={`#${id}-membrane`} fill={far ? '#8C7A58' : '#C9B58C'} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill={def.url('steam-canvas')} fillRule="evenodd" opacity={far ? 0.5 : 0.8} />
      <use href={`#${id}-membrane`} fill={def.url('steam-sail')} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill="none" stroke={INK} strokeWidth={4} opacity={0.35} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke="#3A2A18" strokeWidth={1.8} opacity={0.35} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke="#F4E8CC" strokeWidth={0.55} strokeDasharray="1.6 1.4" opacity={far ? 0.4 : 0.8} clipPath={clip} />
      <defs>
        <pattern id={pid} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
          <g transform="scale(.01)">
            {/* O sol vermelho pintado na lona, como nas velas dos navios japoneses, desbotado e meio coberto de fuligem. */}
            <circle cx={58} cy={56} r={9} fill="#A8321E" opacity={far ? 0.25 : 0.45} />
            <path d={blob([62, 52], 6, 4, 8840, 0.6)} fill="#2A1A0C" opacity={n * 0.02} />
            {PATCHES.map(([x, y, w, h], k) => (
              <g key={k}>
                <rect x={(x - w / 2) * 100} y={(y - h / 2) * 100} width={w * 100} height={h * 100} fill={far ? '#7A6A4E' : '#BCA77C'} stroke="#6A5634" strokeWidth={0.3} />
                <rect x={(x - w / 2) * 100 + 0.6} y={(y - h / 2) * 100 + 0.6} width={w * 100 - 1.2} height={h * 100 - 1.2} fill="none" stroke="#F4E8CC" strokeWidth={0.15} strokeDasharray="0.6 0.5" />
              </g>
            ))}
            {REEFS.map(([y, x0, x1], k) => (
              <g key={k}>
                <path d={`M${x0 * 100} ${y * 100}H${x1 * 100}`} stroke={far ? '#5A4A30' : '#8A7450'} strokeWidth={0.9} opacity={0.55} />
                {samples(9).slice(1, -1).map((u) => <path key={u} d={`M${num((x0 + (x1 - x0) * u) * 100)} ${y * 100}q0.6 1.6 -0.2 2.8`} fill="none" stroke="#3A2A18" strokeWidth={0.35} opacity={0.7} />)}
              </g>
            ))}
            {SCORCH.filter(([, , , from]) => from <= n).map(([x, y, r, from]) => (
              <g key={from}>
                <path d={blob([x * 100, y * 100], r * 100, r * 80, 8820 + from, 0.7)} fill="#2A1A0C" opacity={0.35} />
                <path d={blob([x * 100, y * 100], r * 55, r * 45, 8830 + from, 0.8)} fill="#140C06" opacity={0.5} />
              </g>
            ))}
            {n >= SEAM_OPEN && (
              <g>
                <path d="M46 30L47.4 36L46.6 41L48.2 47L47.4 53L48 60" fill="none" stroke="#0E0A06" strokeWidth={0.7} />
                {[34, 40, 46, 52].map((y) => <path key={y} d={`M${num(47 + (y - 30) * 0.05)} ${y}l1.6 0.8`} stroke="#F4E8CC" strokeWidth={0.3} opacity={0.7} />)}
              </g>
            )}
            {RIPS.filter(([, , , , from]) => from <= n).map(([x, y, rx, ry, from]) => (
              <g key={from}>
                <path d={blob([x * 100, y * 100], rx * 140, ry * 140, 8800 + from, 0.9)} fill="#4A3C28" />
                <path d={blob([x * 100, y * 100], rx * 100, ry * 100, 8810 + from, 0.9)} fill="#0E0A06" />
              </g>
            ))}
          </g>
        </pattern>
      </defs>
      <use href={`#${id}-membrane`} fill={`url(#${pid})`} fillRule="evenodd" />
    </g>
  )
}
// Triângulos entre os dedos abertos, nas frações rows do pulso à borda, um por painel em cada fileira.
const wingTriangles = (rows: number[]) => {
  const { wrist, tips } = wingJoints(OPEN)
  const ends = [...tips, [474, 172] as Pt]
  return [0, 1, 2, 3].flatMap((i) => rows.map((u) => [lerp(wrist, ends[i], u), lerp(wrist, ends[i + 1], u), lerp(wrist, lerp(ends[i], ends[i + 1], 0.5), u + 0.24)]))
}
// Farrapo de lona: o triângulo com as bordas desfiadas (um ponto torto no meio de cada lado), a trama e a fuligem.
function Scrap({ tri, far, seed }: { tri: Pt[]; far: boolean; seed: number }) {
  const def = useDef()
  const ragged = tri.flatMap((p, k) => [p, add(lerp(p, tri[(k + 1) % 3], 0.5), [(noise(seed + k) - 0.5) * 4, (noise(seed + k + 3) - 0.5) * 4])])
  return (
    <g>
      <path d={poly(ragged)} fill={far ? '#8C7A58' : '#C9B58C'} stroke="#4A3A22" strokeWidth={0.5} strokeLinejoin="round" />
      <path d={poly(ragged)} fill={def.url('steam-canvas')} opacity={0.7} />
      <path d={blob(centroid(tri), 3, 2, seed + 7, 0.7)} fill="#2A1A0C" opacity={0.4} />
    </g>
  )
}
const scrapsOf = (slot: string, far: boolean, from: number): Piece[] => wingTriangles([0.3, 0.62]).map((tri, i) => gadget(slot, from, centroid(tri), angleOf(tri[0], tri[1]), 1, () => <Scrap tri={tri} far={far} seed={8950 + i * 10} />))
// Varetas de latão da asa, para a pilha: o úmero, o rádio, as três falanges de cada dedo e o polegar.
const rodsOf = (slot: string, far: boolean, from: number): Piece[] => {
  const { elbow, wrist, tips } = wingJoints(FOLDED)
  const cuts = [0, 0.38, 0.7, 1]
  const straight = (a: Pt, b: Pt) => [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b]
  const phalanx = (tip: Pt, u0: number, u1: number) => [0, 1, 2, 3].map((k) => fingerAt(wrist, tip, u0 + ((u1 - u0) * k) / 3))
  const rod = (art: Plate) => part(slot, 'frame', { ...art, fill: 'steam-pipe' }, from, far)
  return [
    rod(tube(straight(SHOULDER, elbow), 5, 3.8)),
    rod(tube(straight(elbow, wrist), 4, 3.2)),
    ...tips.flatMap((tip) => [0, 1, 2].map((j) => rod(tube(phalanx(tip, cuts[j], cuts[j + 1]), 3 - 2 * cuts[j], 3 - 2 * cuts[j + 1])))),
    part(slot, 'frame', { d: wingThumb(wrist), c: add(wrist, [-10, -5]), axis: 0, w: 3, fill: 'steam-claw' }, from, far),
  ]
}

// ——— Todas as peças, na ordem do desenho, do fundo para a frente ———

const PIECES: Piece[] = [
  ...rodsOf('farWing', true, 18), ...scrapsOf('farWing', true, FAR_BARE), ...limbOf(FRONT_LIMB, 'farFront'), ...limbOf(HIND_LIMB, 'farHind'), ...TAIL,
  ...BACK_PIECES, ...TORSO_PIECES, ...rodsOf('wing', false, STEPS), ...scrapsOf('wing', false, NEAR_BARE), ...NECK_PIECES, ...HEAD, ...JAW,
  ...limbOf(HIND_LIMB, 'hind'), ...limbOf(FRONT_LIMB, 'front'),
]
// Patas de trás, que caem juntas quando o vapor delas acaba (PINNED) e ficam no chão até o fim.
const HIND_LATE = new Set(PIECES.filter((p) => /^(far)?[hH]ind-?\d$/.test(p.slot) && p.from === STEPS))
const { draw, Pile } = pieceKit(PIECES, { steps: STEPS, pile: 'steam-pile', Mark: Hiss, burst })

/*
 * Por cima de tudo, refeito a cada golpe ou ataque: a cada golpe do aluno, rebites, porcas e dentes de engrenagem
 * saltando da última placa caída do tronco (ou da fornalha) num estouro de vapor; a cada ataque dele, o jato de vapor
 * escaldante que varre o chão diante da cabeça, com brasas quicando, enquanto há fogo.
 */
const BLAST: Pt = [118, 296]
const BLAST_CLOUD = Array.from({ length: 9 }, (_, k): [Pt, number, number] => [[BLAST[0] - 60 + k * 16 + noise(k + 9120) * 10, BLAST[1] - noise(k + 9130) * 26], 10 + noise(k + 9140) * 10, k * 0.05])
const BITS = Array.from({ length: 14 }, (_, k) => [((k / 14) * 2 + noise(k + 9100) * 0.3) * Math.PI, 14 + noise(k + 9110) * 24])
const COALS = Array.from({ length: 8 }, (_, k) => [BLAST[0] - 40 + noise(k + 9150) * 90, (noise(k + 9160) - 0.5) * 50, -14 - noise(k + 9170) * 22])
const TORSO_ARMOR = TORSO_PIECES.filter((p) => p.kind === 'armor')
function Over({ n, event }: { n: number; event: DragonEvent | null }) {
  const def = useDef()
  if (STILL || n >= STEPS || n < LURE_STEPS || event === null) return null
  const fallen = TORSO_ARMOR.filter((p) => p.from <= n)
  const [hx, hy] = fallen.length ? fallen.reduce((a, b) => (b.from > a.from ? b : a)).c : FIREBOX
  const lit = n < FLAMEOUT
  if (event.kind === 'attack') {
    return (
      <g key={event.id}>
        {BLAST_CLOUD.map(([[x, y], r, delay], k) => <circle key={k} className="steam-burst" cx={num(x)} cy={num(y)} r={num(r * (0.4 + pressureOf(n) * 0.6))} fill={STEAM} style={vars({ animationDelay: `${delay}s` })} />)}
        {n < VALVE_OFF && <circle className="steam-burst" cx={VALVE[0]} cy={VALVE[1] - 5} r={5} fill={STEAM} />}
        {lit && <circle className="steam-burst" cx={FIREBOX[0]} cy={FIREBOX[1]} r={12} fill={FIRE} opacity={0.6} />}
        {lit && STACKS.map(([x, y], k) => <circle key={`c${k}`} className="steam-burst" cx={x} cy={y - 30} r={7} fill="#2E2A28" opacity={0.8} style={vars({ animationDelay: `${0.1 + k * 0.12}s` })} />)}
        {lit && COALS.map(([x, dx, dy], k) => <circle key={k} className="steam-spark" cx={num(x)} cy={BLAST[1] + 6} r={1.4} fill={k % 2 ? FIRE : FIRE_CORE} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` })} />)}
      </g>
    )
  }
  return (
    <g key={event.id}>
      <path className="steam-spark" d={`M${num(hx - 3)} ${num(hy - 2)}h6l-1 4h-5Z`} fill={def.url('steam-plate')} stroke={INK} strokeWidth={0.4} style={vars({ '--dx': '18px', '--dy': '-10px' })} />
      {[0, 1, 2].map((k) => <circle key={k} className="steam-burst" cx={num(hx + (k - 1) * 5)} cy={num(hy)} r={6} fill={STEAM} style={vars({ animationDelay: `${k * 0.08}s` })} />)}
      <path className="steam-spark" d={coil(6, 1.2, 4)} transform={`translate(${num(hx)} ${num(hy)})`} fill="none" stroke="#B8B0A4" strokeWidth={0.6} style={vars({ '--dx': '-22px', '--dy': '-4px' })} />
      {BITS.map(([a, r], k) => (
        <path key={k} className="steam-spark" d={k % 3 ? `M${num(hx - 1)} ${num(hy)}h2v2h-2Z` : `M${num(hx)} ${num(hy - 1.4)}l1.2 0.7v1.4l-1.2 0.7l-1.2 -0.7v-1.4Z`} fill={k % 2 ? BRASS : '#8A8278'}
          style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r - 10)}px` })} />
      ))}
    </g>
  )
}

// Defs das peças, no começo das do Dragon (DragonLook.defs).
function Defs() {
  const def = useDef()
  const metal = (id: string, stops: [number, string][], x2 = 0.3) => (
    <linearGradient id={def.id(id)} x1="0" y1="0" x2={x2} y2="1">
      {stops.map(([at, c]) => <stop key={at} offset={at} stopColor={c} />)}
    </linearGradient>
  )
  return (
    <defs>
      {metal('steam-brass', [[0, BRASS_LIGHT], [0.4, BRASS], [1, BRASS_DARK]])}
      {metal('steam-copper', [[0, COPPER_LIGHT], [0.45, COPPER], [1, '#4E2410']])}
      {metal('steam-iron', [[0, '#6A645C'], [0.5, IRON], [1, '#16130F']], 0.4)}
      {metal('steam-iron-far', [[0, '#3A3630'], [0.5, '#221F1C'], [1, '#0E0C0A']], 0.4)}
      {metal('steam-pipe', [[0, BRASS_LIGHT], [0.35, BRASS], [1, BRASS_DARK]], 0)}
      {metal('steam-plate', [[0, '#E8C276'], [0.5, '#B08038'], [1, '#6A4818']], 0.5)}
      {metal('steam-plate-far', [[0, '#8A6A34'], [0.5, '#6A4C20'], [1, '#3A2810']], 0.5)}
      {metal('steam-claw', [[0, '#C8C2B8'], [0.5, '#6A645C'], [1, '#1E1A16']], 0.6)}
      {/* O tambor da caldeira, deitado: o brilho de cima, o ferro escuro e o ventre na sombra. */}
      {metal('steam-barrel', [[0, '#3A3630'], [0.18, '#8A8276'], [0.34, '#4A4540'], [0.8, '#24211E'], [1, '#100E0C']], 0)}
      {metal('steam-smokebox', [[0, '#4A4642'], [0.4, '#1E1C1A'], [1, '#0A0908']], 0.2)}
      {/* Camisa de latão e haste de aço dos cilindros das patas (PISTON_PAINT), de cá e de lá. */}
      {metal('steam-piston-recessed', [[0, BRASS_LIGHT], [0.35, BRASS], [1, '#4A3010']], 0)}
      {metal('steam-piston-recessed-far', [[0, '#8A6A34'], [0.4, '#5A4018'], [1, '#2A1C08']], 0)}
      {metal('steam-piston-rod', [[0, '#F4F2EE'], [0.4, '#B8B4AC'], [1, '#5A5650']], 0)}
      {metal('steam-piston-rod-far', [[0, '#8A8680'], [0.5, '#5A5650'], [1, '#2A2824']], 0)}
      <radialGradient id={def.id('steam-glass')} cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#E8F4F0" stopOpacity={0.45} />
        <stop offset=".5" stopColor="#9AC0B8" stopOpacity={0.15} />
        <stop offset="1" stopColor="#1A2A28" stopOpacity={0.35} />
      </radialGradient>
      <radialGradient id={def.id('steam-eyeglow')}>
        <stop offset="0" stopColor={FIRE_CORE} stopOpacity={0.7} />
        <stop offset=".45" stopColor={FIRE} stopOpacity={0.3} />
        <stop offset="1" stopColor={FIRE} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('steam-coal')} cy=".7">
        <stop offset="0" stopColor={FIRE_CORE} />
        <stop offset=".45" stopColor={FIRE} />
        <stop offset="1" stopColor="#8A1A04" />
      </radialGradient>
      <radialGradient id={def.id('steam-heat')}>
        <stop offset="0" stopColor="#FFB050" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FF7A20" stopOpacity={0} />
      </radialGradient>
      {/* Trama da lona: fios cruzados finos. */}
      <pattern id={def.id('steam-canvas')} width={3} height={3} patternUnits="userSpaceOnUse">
        <path d="M0 0.75h3M0 2.25h3" stroke="#6A5A3A" strokeWidth={0.3} opacity={0.5} />
        <path d="M0.75 0v3M2.25 0v3" stroke="#F4E8CC" strokeWidth={0.25} opacity={0.35} />
      </pattern>
      <linearGradient id={def.id('steam-sail')} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#FFF4D8" stopOpacity={0.35} />
        <stop offset=".45" stopColor="#FFF4D8" stopOpacity={0} />
        <stop offset="1" stopColor="#1A1208" stopOpacity={0.35} />
      </linearGradient>
      <linearGradient id={def.id('steam-water')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#3A6A78" />
        <stop offset=".45" stopColor="#8CC0CC" />
        <stop offset="1" stopColor="#2A5260" />
      </linearGradient>
      <linearGradient id={def.id('steam-beam')} x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor="#FFF0C0" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFF0C0" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('steam-pool')}>
        <stop offset="0" stopColor="#0A0806" stopOpacity={0.9} />
        <stop offset=".7" stopColor="#1A1410" stopOpacity={0.6} />
        <stop offset="1" stopColor="#1A1410" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

// ——— Ginza, o chão e a pilha ———

type Drop = { n: number; lo: number; moved: number }
/**
 * Ginza e as peças caídas, atrás do corpo. Andando, as que caem no degrau (de lo até n) correm com o chão e somem.
 * Parado, uma pilha só, que cresce: o que cai depois de ele parar, as patas de trás (PINNED) e, na derrota, o que pulou
 * degraus. Num svg interno, que o CSS da derrota não desce junto com o corpo.
 */
function Scene({ s, n, drop, speed }: { s: number; n: number; drop: Drop; speed: number }) {
  const pinned = n < STEPS ? n >= PINNED : drop.lo >= PINNED
  const still = PIECES.filter((p) => (p.from > drop.moved && p.from <= Math.min(n, SLUMP)) || (pinned && HIND_LATE.has(p)))
  return (
    <>
      <Ginza s={s} speed={speed} lure={n < LURE_STEPS ? n : undefined} />
      <svg overflow="visible">
        {drop.n === n && n <= MOVING && n > drop.lo && <Pile key={`${drop.lo}-${n}`} pieces={PIECES.filter((p) => p.from > drop.lo && p.from <= n)} n={n} speed={speed} />}
        <Pile key="steam-still-pile" pieces={still} n={n} />
      </svg>
    </>
  )
}
// Derrota: desmonta o que ainda estava no corpo, de onde estava; as patas de trás e a cabeça que já tinham caído ficam.
const collapse = (lo: number) => PIECES.filter((p) => p.from === STEPS && !(lo >= PINNED && HIND_LATE.has(p)) && !(lo >= SLUMP && HEAD_SLOTS.has(p.slot)))
/*
 * Embaixo dele, parado: as poças de óleo e água que se juntam e, depois que a fornalha cai, as brasas espalhadas,
 * esfriando uma a uma (o atraso de cada). Derrotado, a poça grande com o brilho do óleo e os últimos fios de vapor.
 */
const PUDDLES: [Pt, number, number][] = [[[300, 312], 14, PRESSURE_LOSS], [[470, 314], 10, 20], [[392, 310], 18, 22]]
const SPILL = Array.from({ length: 9 }, (_, k): [Pt, number, number] => [[378 + noise(k + 9330) * 50, 311 + noise(k + 9340) * 5], 0.8 + noise(k + 9350) * 1.2, noise(k + 9360) * 6])
const SHEEN = ['#C86A8A', '#D8B04A', '#6AB08A', '#5A7AC8']
const WISPS: Pt[] = [[300, 300], [402, 302], [470, 300]]
const coal = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}l${num(r * 0.6)} ${num(-r * 0.9)}l${num(r * 1.3)} ${num(r * 0.3)}l${num(-r * 0.3)} ${num(r * 0.6)}Z`
function Ground({ n, lo }: { n: number; lo: number }) {
  const def = useDef()
  const dead = n >= STEPS
  return (
    <svg overflow="visible">
      {dead && <ellipse className="steam-pool" cx={380} cy={311} rx={120} ry={7} fill={def.url('steam-pool')} />}
      {!dead && PUDDLES.filter(([, , from]) => from <= n).map(([[x, y], r, from]) => <ellipse key={from} className="steam-pool" cx={x} cy={y} rx={r} ry={1.8} fill={def.url('steam-pool')} opacity={0.7} />)}
      {dead && SHEEN.map((c, k) => <ellipse key={c} cx={360 + k * 7} cy={311.5 - k * 0.5} rx={34 - k * 6} ry={1.6 - k * 0.25} fill="none" stroke={c} strokeWidth={0.5} opacity={0.35} />)}
      {n >= FLAMEOUT && SPILL.map(([p, r, delay], k) => (
        <g key={k}>
          <path d={coal(p, r)} fill="#2A2420" />
          <path className="steam-cool" d={coal(p, r)} fill={k % 2 ? FIRE : FIRE_CORE} style={vars({ animationDelay: `${num(delay)}s` })} />
        </g>
      ))}
      {dead && <Pile pieces={collapse(lo)} n={n} />}
      {dead && WISPS.map(([x, y], k) => <circle key={k} className="steam-smoke" cx={x} cy={y - 6} r={4} fill={STEAM} style={vars({ '--d': `${-k * 1.2}s`, '--t': '3.4s' })} />)}
    </svg>
  )
}

const lookOf = (n: number, drop: Drop): DragonLook => ({
  ...DRAGON,
  name: 'Dragão a vapor',
  // Pesado de latão: passada firme, o pé erguido sem pressa e os dedos assentando devagar.
  step: { lift: 10, push: 0.35, reach: 1.35, toe: { settle: 1.4 } },
  skin: SKIN,
  far: FAR,
  belly: SKIN,
  membrane: ['#C9B58C', '#C4B088', '#B8A680', '#A29476', '#7E7466'],
  farMembrane: ['#8C7A58', '#887656', '#7E6E52', '#6C604C', '#524A40'],
  eye: ['#FFF6C8', '#FFB23A', '#7A3406'],
  // O sopro é vapor escaldante, com o miolo ainda em brasa.
  fire: [['#ECE6DC', '#BEB8AE', '#6A6460'], ['#FFFFFF', '#EAE4DA', '#9A948C'], ['#FFF4D8', '#FFC870', '#FF8A30']],
  ember: ['#FFF0C8', '#FFB050', '#C04A10'],
  light: '#FFE6A8',
  tornFrom: 5,
  bare: true,
  tongue: false,
  crawl: 3,
  stopAtCrawl: true,
  pinned: (STEPS - PINNED) / STEPS,
  slump: (STEPS - SLUMP) / STEPS,
  // A asa de lá se solta com as varetas na postura baixa (degrau 18); a de cá só desmonta na derrota.
  detach: { farWing: 3 },
  defs: <Defs />,
  scene: (s, speed) => <Scene s={s} n={n} drop={drop} speed={speed} />,
  torso: () => <>{draw('back', n)}{draw('torso', n)}<Leaks n={n} /></>,
  neck: () => draw('neck', n),
  sag: () => (n === SNAPPED ? NECK_SAG : undefined),
  // A cabeça caída no chão (slump) segue com o que tinha, sem desmontar com o resto na derrota. O pistão da mandíbula e
  // o grito dos apitos ficam no gancho da cabeça, que tem o movimento da mandíbula.
  head: (_s, jaw) => (
    <>
      {n < JAW_FREE && <JawPiston jaw={jaw} />}
      {draw('head', n, Math.min(n, SLUMP))}
      {n < STEPS && WHISTLES.filter(([, , , from]) => n < from).map(([base, deg, len], k) => <Blow key={k} base={base} deg={deg} len={len} jaw={jaw} />)}
      {n < STEPS && !STILL && [0, 1].map((k) => <circle key={k} className="steam-puff" cx={146} cy={97} r={2.2} fill={STEAM} style={vars({ '--d': `${num(-k * 1.4)}s`, '--dx': '-12px', '--dy': '-6px' })} />)}
    </>
  ),
  jaw: () => draw('jaw', n, Math.min(n, SLUMP)),
  bone: (limb, k, _s, poses) => draw(`${limb}${k}`, n, n, { enabled: n >= LURE_STEPS && n <= MOVING, resting: false, poses }),
  wing: (id, far) => <WingSkin id={id} far={far} n={n} />,
  over: (_s, event) => <Over n={n} event={event} />,
  // Num svg interno, não num g: o CSS da derrota desce todo g filho direto do desenho.
  ground: () => n > MOVING && <Ground n={n} lo={drop.lo} />,
})


/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): o dragão dobrado na forma do relógio de mil anos
 * (Mannen-dokei) de Tanaka, do tamanho dele, exposto num estrado diante da oficina. Agachado como uma esfinge, com a
 * cabeça deitada sobre as patas da frente e a cauda enrolada no pé, ele é o próprio relógio: as asas fechadas sobem pelo
 * dorso e fazem as faces de lado da caixa de seis faces (a lona entre as varetas, com o mostrador dos doze signos numa e o
 * das fases da lua na outra), o flanco de latão entre elas é a face da frente, com o relógio ocidental, e no alto fica o
 * planetário sob a cúpula de vidro, com o sol e a lua girando sobre o mapa do Japão. A chave de corda está nas costas.
 * Cada golpe é uma fase:
 *  0. em paz: os ponteiros andam devagar e o olho está fechado no diafragma;
 *  1. a corda dispara: os ponteiros giram loucos, a chave roda sozinha, o sino bate, os apitos, as chaminés e as juntas
 *     chiam, a ponta da cauda bate e o sol do planetário fica rubro;
 *  2. o mostrador se abre como uma porta sobre a fornalha acesa, o olho abre, o farol acende, as garras saem, as juntas
 *     brilham e a cúpula racha.
 * Ao sair da isca (wake) as asas começam a se abrir, a cabeça se ergue e o latão estoura em placas, engrenagens e vidro
 * num rolo de vapor, de onde ele sai andando. Curado de volta (sleep), ele se dobra de novo.
 */
const WAKE_MS = 2400
type Entry = 'still' | 'wake' | 'sleep'

const FLOOR = 300
// A caixa: a face da frente (o flanco) entre left e right e as de lado (as asas), side de largura, que sobem um pouco
// para trás.
const CASE = { left: 378, right: 450, side: 22, top: 128, bottom: 238 }
const CX = (CASE.left + CASE.right) / 2
const DIAL: Pt = [CX, 184]
const DIAL_R = 25
const DOME: Pt = [CX, 121]
const ROMAN: [string, number][] = [['XII', -90], ['III', 0], ['VI', 90], ['IX', 180]]
const ETO = '子丑寅卯辰巳午未申酉戌亥'
// O mostrador dos dias da semana (七曜), entre o III e o VI do ocidental, com o ponteiro próprio.
const WEEK = '日月火水木金土'
const WEEK_AT: Pt = [CX + 9, 193]
// A placa do nome: 萬年自鳴鐘, "relógio que toca sozinho por dez mil anos", o nome de Tanaka para ele.
const NAME_PLATE = { y: 219, w: 52, h: 9 }
// Janela em arco acima do mostrador, com o balanço do escapamento indo e vindo (o pulso do relógio).
const BALANCE: Pt = [CX, 146]
// O sino na quina de trás da cornija, que bate as horas (o "toca sozinho" do nome).
const BELL: Pt = [CASE.right + CASE.side + 8, 104]
/*
 * As asas fechadas: o braço de cada uma é a quina de fora da face de lado, do cotovelo (embaixo) ao punho (em cima, com a
 * garra do polegar); as varetas dos dedos descem dobradas do punho, abertas em leque até a bainha.
 */
const WINGS = [-1, 1].map((dir) => {
  const x = dir < 0 ? CASE.left - CASE.side : CASE.right + CASE.side
  const inner = dir < 0 ? CASE.left : CASE.right
  return {
    dir,
    wrist: [x, CASE.top - 6] as Pt,
    elbow: [x, CASE.bottom + 6] as Pt,
    face: [[x, CASE.top - 3], [inner, CASE.top], [inner, CASE.bottom], [x, CASE.bottom - 2]] as Pt[],
    ribs: [0.3, 0.62, 0.9].map((u): Pt => [x + (inner - x) * u, CASE.bottom - 2 + u * 2]),
    dial: [(x + inner) / 2, DIAL[1]] as Pt,
  }
})
// O corpo agachado: o tronco, a anca de cá com a pata deitada à frente e o pescoço que desce do ombro até a cabeça.
const FOLD_TORSO = 'M342 264C340 242 356 230 382 230H500C528 230 548 246 548 268C548 286 534 297 512 297H370C352 297 343 284 342 264Z'
const FOLD_THIGH = 'M478 236C500 222 540 230 546 256C550 280 534 295 508 295C486 295 470 283 470 263C470 251 472 243 478 236Z'
const NECK: Pt[] = [[380, 220], [362, 224], [346, 236], [330, 250]]
// A cauda enrolada no pé, da anca até a ponta, que sobe na frente do ventre; a meia largura afina a cada gomo.
const COIL: Pt[] = [[544, 258], [562, 266], [568, 285], [552, 297], [522, 299], [486, 299], [452, 299], [426, 296], [410, 286], [411, 273]]
const COIL_HALF = COIL.map((_, k) => 11 - k * 0.8)
// O lado do dorso da cauda em cada ponto: a normal que aponta mais para cima e para fora (para a direita).
const COIL_UP = COIL.map((_, k) => {
  const deg = angleOf(COIL[Math.max(k - 1, 0)], COIL[Math.min(k + 1, COIL.length - 1)])
  const [a, b] = [polar(1, deg + 90), polar(1, deg - 90)]
  return a[1] - 0.6 * a[0] < b[1] - 0.6 * b[0] ? a : b
})
const ARCHER: Pt = [222, FLOOR]
const TARGET: Pt = [170, 280]
// Fumaça de vapor nas juntas da caixa e do planetário: onde, e o atraso (as chaminés, os apitos e a venta têm a sua).
const SEAMS: [Pt, number][] = [
  [[CASE.left, CASE.top + 4], 0], [[CASE.right, CASE.top + 6], 0.8], [[CASE.left - CASE.side, CASE.bottom], 1.5],
  [[CASE.right + CASE.side, CASE.bottom], 0.4], [[CX + 10, DOME[1] + 2], 1.1],
]
// Estilhaços ao acordar: de onde, para onde, giro, tamanho e o tipo (0 latão, 1 ferro, 2 vidro, 3 engrenagem, 4 mola).
const SHARDS = Array.from({ length: 80 }, (_, k) => {
  const x = 250 + noise(k + 9400) * 320
  const y = 110 + noise(k + 9410) * 186
  return [x, y, (x - 410) * (0.8 + noise(k + 9420) * 0.6), (y - 210) * 0.7 + 110 + noise(k + 9430) * 60, (noise(k + 9440) - 0.5) * 700, 3 + noise(k + 9450) * 6, k % 5]
})

/*
 * A exposição na calçada, diante da oficina: o estrado de madeira forrado de feltro vermelho (緋毛氈), com a cortina de
 * listras vermelhas e brancas (紅白幕) na frente, o estandarte (幟) no mastro e duas lanternas de papel nos cantos, que
 * dão a luz quente de baixo. Do lado de lá do sol poente, a sombra cai para a frente e para a esquerda.
 */
const DAIS = { left: 192, right: 592, h: 9 }
const STRIPES = 26
const NOBORI: Pt = [604, 160]
const CHOCHIN: Pt[] = [[DAIS.left + 4, FLOOR - DAIS.h - 15], [DAIS.right - 4, FLOOR - DAIS.h - 15]]
function Dais() {
  const def = useDef()
  const { left, right, h } = DAIS
  const top = FLOOR - h
  const w = (right - left) / STRIPES
  return (
    <g>
      <path d={`M${left} ${FLOOR}H${right}L${right - 40} ${FLOOR + 5}H${left - 70}Z`} fill="#0A0608" opacity={0.35} />
      <path d={`M${left + 4} ${top - 3}H${right - 4}L${right} ${top}H${left}Z`} fill="#8A2218" stroke={INK} strokeWidth={0.5} />
      <path d={`M${left} ${top}H${right}V${FLOOR}H${left}Z`} fill="#BDB09A" stroke={INK} strokeWidth={0.6} />
      <path d={samples(STRIPES).slice(0, -1).filter((_, k) => k % 2 === 0).map((u) => `M${num(left + u * (right - left))} ${top}h${num(w)}V${FLOOR}h${num(-w)}Z`).join('')} fill="#8A2A20" />
      <path d={`M${left} ${top}H${right}V${FLOOR}H${left}Z`} fill={def.url('clock-dusk')} />
      <path d={`M${left} ${top + 0.8}${samples(STRIPES / 2).slice(1).map((u) => `Q${num(left + (u - 1 / STRIPES) * (right - left))} ${top + 4} ${num(left + u * (right - left))} ${top + 0.8}`).join('')}`} fill="none" stroke="#2A1430" strokeWidth={1.4} />
      <path d={`M${left} ${top}H${right}`} stroke="#2A1A10" strokeWidth={1.2} />
      <path d={`M${left} ${FLOOR}H${right}`} stroke="#0A0608" strokeWidth={1} opacity={0.6} />
      <path d={`M${left} ${top}V${FLOOR}M${right} ${top}V${FLOOR}`} stroke="#2A1A10" strokeWidth={1.6} />
    </g>
  )
}
/** O estandarte no mastro de bambu: a faixa de cima vermelha, o nome do relógio e o da oficina embaixo. */
function Nobori() {
  const [x, y] = NOBORI
  return (
    <g>
      <path d={`M${x} ${FLOOR}V${y - 6}`} stroke="#3A2A14" strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M${x} ${y}h16`} stroke="#3A2A14" strokeWidth={0.9} />
      <g className={STILL ? undefined : 'steam-flap'}>
        <path d={`M${x} ${y}h16v70q-8 3 -16 0Z`} fill="#CFC3A8" stroke="#4A3A28" strokeWidth={0.5} />
        <path d={`M${x} ${y}h16v8h-16Z`} fill="#8A2A20" />
        {[...'萬年時計'].map((ch, k) => <text key={k} x={x + 8} y={y + 19 + k * 11} textAnchor="middle" fontSize={9} fill="#1E2440" fontFamily="serif" fontWeight={700}>{ch}</text>)}
        <text x={x + 8} y={y + 66} textAnchor="middle" fontSize={4.6} fill="#A8281C" fontFamily="serif">田中製</text>
        {samples(3).map((u) => <circle key={u} cx={x} cy={y + 12 + u * 56} r={0.9} fill="#3A2A14" />)}
      </g>
    </g>
  )
}
/** Lanterna de papel na vara, acesa, com o halo que tinge o estrado e o pé do dragão. */
function Chochin({ at: [x, y] }: { at: Pt }) {
  const def = useDef()
  return (
    <g>
      <path d={`M${x} ${FLOOR - DAIS.h}V${y + 6}`} stroke="#2A1A10" strokeWidth={1} />
      <circle className={STILL ? undefined : 'steam-flicker'} cx={x} cy={y} r={18} fill={def.url('clock-chochin')} />
      <path d={`M${x - 4.6} ${y - 6}h9.2q2 6 0 12h-9.2q-2 -6 0 -12Z`} fill="#F4C070" stroke="#5A2A14" strokeWidth={0.4} />
      <path d={`M${x - 5.6} ${y - 2}h11.2M${x - 5.8} ${y + 2}h11.6`} stroke="#B8702A" strokeWidth={0.3} />
      <path d={`M${x - 3} ${y - 7}h6v1.4h-6ZM${x - 3} ${y + 5.6}h6v1.4h-6Z`} fill="#1A1008" />
      <text x={x} y={y + 1.8} textAnchor="middle" fontSize={5} fill="#A8281C" fontFamily="serif">祭</text>
    </g>
  )
}

/** Mostrador achatado de lado (sx a largura vista), em volta de c, de raio r. */
function SideDial({ c, r, sx, children }: { c: Pt; r: number; sx: number; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(c)}) scale(${sx} 1)`}>
      <circle r={r + 2.4} fill={BRASS_DARK} stroke={INK} strokeWidth={0.8} />
      <circle r={r} fill="#EDE2C8" stroke={INK} strokeWidth={0.6} />
      {children}
    </g>
  )
}

/** Ao acordar, gira o que leva em volta de at até a graus: as asas se abrem e a cabeça se ergue. */
function Unfold({ at: [x, y], a, children }: { at: Pt; a: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="steam-unfold" style={vars({ '--a': `${a}deg` })}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  )
}

/** Garra cravada no feltro, da ponta do dedo em base para a frente (à esquerda), com o tamanho s. */
const talon = ([x, y]: Pt, s: number) => `M${x} ${y - s * 0.5}q${-s * 1.1} ${-s * 0.1} ${-s * 1.4} ${s * 1.1}q${s * 0.5} ${-s * 0.5} ${s * 1.4} ${-s * 0.1}Z`

function Archer({ phase }: { phase: number }) {
  const [x, y] = ARCHER
  const top = y - 10
  const shoot = phase < 2 && !STILL
  const t = phase === 1 ? '0.8s' : '6s'
  return (
    <g>
      {/* O alvo: os anéis pretos e brancos no cavalete, com as flechas cravadas. */}
      <g transform={phase === 2 ? `rotate(-84 ${TARGET[0]} ${FLOOR})` : undefined}>
        <path d={`M${TARGET[0] - 5} ${FLOOR}L${TARGET[0]} ${TARGET[1]}L${TARGET[0] + 5} ${FLOOR}`} fill="none" stroke="#3A2618" strokeWidth={1.2} />
        {[7, 5.4, 3.8, 2.2].map((r, k) => <circle key={r} cx={TARGET[0]} cy={TARGET[1]} r={r} fill={k % 2 ? '#F0E8D8' : '#1A1410'} stroke={INK} strokeWidth={0.3} />)}
        <path d={`M${TARGET[0] + 1} ${TARGET[1] - 1}l9 -1.4M${TARGET[0] + 2} ${TARGET[1] + 2}l9 0.6`} stroke="#8A6A3A" strokeWidth={0.6} />
      </g>
      {/* O estrado de laca com o friso de ouro. */}
      <path d={`M${x - 13} ${y}V${top}h26V${y}Z`} fill="#140C08" stroke={INK} strokeWidth={0.6} />
      <path d={`M${x - 13} ${top + 2}h26M${x - 13} ${y - 2}h26`} stroke="#C8A050" strokeWidth={0.5} />
      <g transform={phase === 2 ? `rotate(-78 ${x - 13} ${top})` : undefined} className={phase === 2 ? 'steam-crack-in' : undefined}>
        {/* Ajoelhado: o hakama, o quimono, a aljava nas costas, a cabeça com o topete de menino. */}
        <path d={`M${x - 8} ${top}q2 -9 8 -9q7 0 8 9Z`} fill="#3A3A5A" stroke={INK} strokeWidth={0.5} />
        <path d={`M${x - 4} ${top - 8}q0 -9 4 -10q5 1 4 10Z`} fill="#C83A2A" stroke={INK} strokeWidth={0.5} />
        <path d={`M${x + 3} ${top - 16}l5 -4l1 1.4l-5 4Z`} fill="#5A3A1A" stroke={INK} strokeWidth={0.3} />
        <path d={`M${x + 7} ${top - 21}l1 -2M${x + 8} ${top - 20}l1.6 -1.6`} stroke="#E8E0D0" strokeWidth={0.4} />
        <circle cx={x} cy={top - 22} r={3.6} fill="#F4ECE0" stroke={INK} strokeWidth={0.5} />
        <path d={`M${x - 3.4} ${top - 23}q1 -4.6 4 -4.4q3.6 0.4 3 4q-2 -2 -4 -1.6Z`} fill="#1A1410" />
        <circle cx={x + 1.4} cy={top - 27.4} r={1.4} fill="#1A1410" />
        <circle cx={x - 1.6} cy={top - 22} r={0.4} fill="#1A1410" />
        {/* O braço esquerdo estendido segurando o arco, que é alto como o arco japonês, com a pega abaixo do meio. */}
        <path d={`M${x - 2} ${top - 15}L${x - 11} ${top - 16}`} stroke="#C83A2A" strokeWidth={1.8} strokeLinecap="round" />
        <path d={`M${x - 11} ${top - 38}Q${x - 19} ${top - 22} ${x - 11} ${top - 6}`} fill="none" stroke="#3A2010" strokeWidth={1.2} />
        {/* Puxado (a corda em V, a flecha na corda, a mão atrás) e solto (a corda reta), alternando. */}
        <g className={shoot ? 'steam-aim' : undefined} style={vars({ '--t': t })}>
          <path d={`M${x - 11} ${top - 38}L${x + 1} ${top - 16}L${x - 11} ${top - 6}`} fill="none" stroke="#E8E0D0" strokeWidth={0.3} />
          <path d={`M${x + 1} ${top - 16}H${x - 16}`} stroke="#8A6A3A" strokeWidth={0.6} />
          <path d={`M${x - 16} ${top - 16}l2 -1v2Z`} fill="#5A5048" />
          <path d={`M${x + 1} ${top - 15}L${x + 2} ${top - 18}`} stroke="#C83A2A" strokeWidth={1.8} strokeLinecap="round" />
        </g>
        <g className={shoot ? 'steam-aim loose' : undefined} style={vars({ '--t': t })} opacity={shoot ? undefined : 0}>
          <path d={`M${x - 11} ${top - 38}Q${x - 10} ${top - 22} ${x - 11} ${top - 6}`} fill="none" stroke="#E8E0D0" strokeWidth={0.3} />
          <path d={`M${x + 1} ${top - 15}L${x - 3} ${top - 17}`} stroke="#C83A2A" strokeWidth={1.8} strokeLinecap="round" />
        </g>
      </g>
      {/* A flecha solta, voando até o alvo. */}
      {shoot && <path className="steam-arrow" d={`M${x - 16} ${top - 16}h12M${x - 16} ${top - 16}l2 -1v2Z`} stroke="#8A6A3A" strokeWidth={0.6} fill="#5A5048" style={vars({ '--t': t, '--dx': `${TARGET[0] - x + 14}px`, '--dy': `${TARGET[1] - top + 16}px` })} />}
    </g>
  )
}

/** As duas chaminés da caldeira, atrás da anca; com a corda disparada, soltam fumaça. */
function Chimneys({ smoke }: { smoke: boolean }) {
  const def = useDef()
  return (
    <g>
      {[515, 530].map((x, k) => (
        <g key={x}>
          <path d={`M${x - 3.6} 236V${208 + k * 2}h7.2V236Z`} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.6} />
          <path d={`M${x - 6} ${204 + k * 2}h12l-2.4 4h-7.2Z`} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.6} />
          <ellipse cx={x} cy={204 + k * 2} rx={6} ry={1.4} fill="#0E0C0A" stroke={INK} strokeWidth={0.4} />
          <path d={`M${x - 3.6} ${216 + k * 2}h7.2`} stroke={BRASS} strokeWidth={1.2} />
          {smoke && [0, 1].map((j) => <circle key={j} className="steam-smoke" cx={x} cy={200 + k * 2} r={3.4} fill="#5A5450" style={vars({ '--d': `${num(-j * 1.3 - k * 0.6)}s`, '--t': '2.6s' })} />)}
        </g>
      ))}
    </g>
  )
}

/** Pata da frente deitada como a de uma esfinge: o braço do ombro ao cotovelo, o antebraço na laje e as garras. */
function Foreleg({ far, claws }: { far?: boolean; claws: boolean }) {
  const def = useDef()
  const fill = def.url(far ? 'steam-plate-far' : 'fold-brass')
  return (
    <g transform={far ? 'translate(16 -5)' : undefined}>
      <path d="M350 244C354 230 378 230 382 246L370 290H350Z" fill={fill} stroke={INK} strokeWidth={0.7} />
      {/* A ombreira em lâminas sobre o ombro. */}
      <path d="M348 248C352 232 380 230 386 248C376 242 358 242 348 248Z" fill={def.url(far ? 'steam-plate-far' : 'steam-plate')} stroke={INK} strokeWidth={0.6} />
      <path d="M349 254C356 248 374 248 382 254" fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
      <path d="M364 284C366 292 362 298 354 298H302C294 298 292 287 300 285Z" fill={fill} stroke={INK} strokeWidth={0.7} />
      <path d="M318 285V298M336 285V298" stroke={INK} strokeWidth={0.5} opacity={0.6} />
      <RivetRow d="M352 290H306" far={far} />
      <circle cx={360} cy={290} r={4.6} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.6} />
      <circle cx={360} cy={290} r={1.6} fill={BRASS} />
      {/* Os dedos à frente, com as garras no feltro (que saem mais na última fase). */}
      <path d="M302 286C294 286 286 290 284 298H302Z" fill={fill} stroke={INK} strokeWidth={0.6} />
      {[[288, 296], [294, 297], [300, 298]].map((p, k) => <path key={k} d={talon(p as Pt, claws ? 5.4 : 3.6)} fill={def.url('steam-claw')} stroke={INK} strokeWidth={0.4} />)}
    </g>
  )
}

/** A anca de cá dobrada, com as venezianas, o cilindro da pata, o joelho à frente e a pata deitada. */
function Haunch({ claws }: { claws: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d="M500 287L462 291C453 292 451 299 458 299H508Z" fill={def.url('fold-brass-low')} stroke={INK} strokeWidth={0.7} />
      {[[452, 298], [458, 298.6], [464, 299]].map((p, k) => <path key={k} d={talon(p as Pt, claws ? 5 : 3.4)} fill={def.url('steam-claw')} stroke={INK} strokeWidth={0.4} />)}
      <path d={FOLD_THIGH} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.9} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${490 + k * 9} ${244 + k * 2}l14 4l-1 3l-14 -4Z`} fill="#3A2A12" stroke={INK} strokeWidth={0.4} />)}
      <RivetRow d="M480 240C500 228 534 234 542 256" />
      <path d="M476 268C490 262 520 262 540 272" fill="none" stroke={INK} strokeWidth={0.5} opacity={0.6} />
      <RivetRow d="M478 274C492 268 518 268 536 278" />
      {/* O cilindro da pata, do quadril ao joelho. */}
      <path d={strip([534, 240], [494, 280], 6)} fill={def.url('steam-piston-recessed')} stroke={INK} strokeWidth={0.6} />
      <path d={strip([510, 264], [486, 288], 2.2)} fill={def.url('steam-piston-rod')} stroke={INK} strokeWidth={0.4} />
      <circle cx={482} cy={287} r={5} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.6} />
      <circle cx={482} cy={287} r={1.8} fill={BRASS} />
      <circle cx={534} cy={240} r={3} fill={BRASS} stroke={INK} strokeWidth={0.5} />
    </g>
  )
}

/** O tronco por baixo da caixa, com a placa do fabricante, e a chave de corda nas costas. */
function Torso({ fast }: { fast: boolean }) {
  const def = useDef()
  return (
    <g>
      <path d={FOLD_TORSO} fill={def.url('fold-brass-low')} stroke={INK} strokeWidth={0.9} />
      <path d="M344 258H548M352 280H540" fill="none" stroke={INK} strokeWidth={0.5} opacity={0.55} />
      <RivetRow d="M384 254H470" />
      <RivetRow d="M384 276H470" />
      <ellipse cx={428} cy={266} rx={13} ry={7} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.6} />
      <text x={428} y={265} textAnchor="middle" fontSize={4.6} fill="#2A1A0A" fontFamily="serif" fontWeight={700}>田中</text>
      <text x={428} y={270} textAnchor="middle" fontSize={2.6} fill="#2A1A0A" fontFamily="serif">製造所</text>
      <g transform="translate(486 228) rotate(-62)">
        <g className={fast && !STILL ? 'steam-key turn' : undefined} style={vars({ '--t': '0.5s' })}>
          <path d="M0 -1.6H13V1.6H0Z" fill={BRASS} stroke={INK} strokeWidth={0.5} />
          <path d="M12 0C13 -4.6 15 -13 22 -13C31 -13 31 -3 22 0C31 3 31 13 22 13C15 13 13 4.6 12 0Z" fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.6} />
          <path d={dots([[23, -6.4], [23, 6.4]], 2.6)} fill="#1A100A" />
        </g>
      </g>
    </g>
  )
}

/** A cauda enrolada no pé: os gomos de latão com as rodas dentadas das juntas e os espinhos, e a lâmina da ponta. */
function Coil({ phase }: { phase: number }) {
  const def = useDef()
  const last = COIL.length - 1
  const edge = (k: number, s: number) => add(COIL[k], polar(COIL_HALF[k] * s, angleOf([0, 0], COIL_UP[k])))
  const tip = COIL[last]
  const deg = angleOf(COIL[last - 1], tip)
  return (
    <g>
      {COIL.slice(0, -1).map((p, k) => {
        const mid = at([p, p, COIL[k + 1], COIL[k + 1]], 0.5)
        const up = COIL_UP[k]
        const h = COIL_HALF[k] * 0.9
        const along = angleOf(p, COIL[k + 1])
        return <path key={k} d={poly([add(go(mid, along, -2.6), polar(h, angleOf([0, 0], up))), add(mid, polar(h + 6, angleOf([0, 0], up))), add(go(mid, along, 2.6), polar(h, angleOf([0, 0], up)))])} fill="#2A2018" stroke={INK} strokeWidth={0.4} />
      })}
      <g transform={`translate(${pt(tip)})`}>
        <g className={phase === 1 && !STILL ? 'steam-twitch' : undefined} transform={phase === 2 ? 'rotate(-34)' : undefined}>
          <path d={poly([go([0, 0], deg, 0, -4), go([0, 0], deg, 7, -8), go([0, 0], deg, 18, 0), go([0, 0], deg, 7, 8), go([0, 0], deg, 0, 4)])} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.7} />
          <path d={open([go([0, 0], deg, 1, 0), go([0, 0], deg, 15, 0)])} stroke={INK} strokeWidth={0.5} opacity={0.6} />
        </g>
      </g>
      {COIL.slice(0, -1).map((_, j) => {
        const k = last - 1 - j
        return <path key={k} d={poly([edge(k, 1), edge(k + 1, 1), edge(k + 1, -1), edge(k, -1)])} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.7} />
      })}
      {COIL.slice(1, -1).map((p, k) => <Gear key={k} at={p} r={COIL_HALF[k + 1] * 0.42} teeth={8} spin={phase > 0 && !STILL ? 1.4 : 0} tone="iron" />)}
      <RivetRow d={open(COIL.map((_, k) => edge(k, 0.6)))} />
    </g>
  )
}

/** A asa fechada que é uma face de lado da caixa: a lona entre as varetas, o braço na quina, o punho com a garra. */
function Wing({ k, fast }: { k: number; fast: boolean }) {
  const def = useDef()
  const { dir, wrist, elbow, face, ribs, dial } = WINGS[k]
  const [x0] = wrist
  return (
    <Unfold at={elbow} a={dir * 50}>
      <path d={poly(face)} fill={dir < 0 ? '#C9B58C' : '#9C8A64'} stroke={INK} strokeWidth={0.6} />
      <path d={poly(face)} fill={def.url('steam-canvas')} opacity={0.8} />
      <path d={poly(face)} fill={def.url('steam-sail')} />
      <rect x={Math.min(x0, face[1][0]) + 4} y={CASE.bottom - 26} width={9} height={8} fill={dir < 0 ? '#BCA77C' : '#8A7A58'} stroke="#6A5634" strokeWidth={0.3} />
      <path d={ribs.map((r) => `M${pt(wrist)}L${pt(r)}`).join('')} stroke={INK} strokeWidth={2.2} />
      <path d={ribs.map((r) => `M${pt(wrist)}L${pt(r)}`).join('')} stroke={dir < 0 ? BRASS : '#8A6A30'} strokeWidth={1.2} />
      <SideDial c={dial} r={18} sx={0.36}>
        {dir < 0
          ? [...ETO].map((ch, j) => {
            const [x, y] = polar(13, j * 30 - 90)
            return <text key={j} x={num(x)} y={num(y + 2)} textAnchor="middle" fontSize={5.4} fill="#1A1410" fontFamily="serif">{ch}</text>
          })
          : <>
            <circle r={9} fill="#1A2440" />
            {[[-13, -6], [12, -9], [-10, 10], [13, 8]].map(([x, y], j) => <circle key={j} cx={x} cy={y} r={0.9} fill="#C8A050" />)}
          </>}
        <g className={fast && !STILL ? 'steam-hand' : undefined} style={vars({ '--t': dir < 0 ? '1.6s' : '2.2s' })}>
          {dir < 0 ? <path d="M0 0L0 -9" stroke={INK} strokeWidth={1.2} /> : <path d="M0 -9A9 9 0 0 1 0 9A4 9 0 0 0 0 -9Z" fill="#F0E8C8" />}
        </g>
        <circle r={1.2} fill={BRASS} stroke={INK} strokeWidth={0.3} />
      </SideDial>
      {/* O braço da asa na quina, do cotovelo ao punho, e a garra do polegar no alto. */}
      <path d={`M${pt(elbow)}L${pt(wrist)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d={`M${pt(elbow)}L${pt(wrist)}`} stroke={def.url('steam-pipe')} strokeWidth={4.4} strokeLinecap="round" />
      <path d={`M${x0 - 0.8 * dir} ${elbow[1] - 4}V${wrist[1] + 4}`} stroke={BRASS_LIGHT} strokeWidth={0.8} opacity={0.6} />
      <path d={`M${x0} ${wrist[1] - 3}q${-8 * dir} -3 ${-11 * dir} -15q${6 * dir} 7 ${13 * dir} 9Z`} fill={def.url('steam-claw')} stroke={INK} strokeWidth={0.5} />
      {[wrist, elbow].map((p, j) => (
        <g key={j}>
          <circle cx={p[0]} cy={p[1]} r={4.4} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.6} />
          <circle cx={p[0]} cy={p[1]} r={1.6} fill={IRON} />
        </g>
      ))}
    </Unfold>
  )
}

/** A face da frente, o flanco de latão: as pilastras, o balanço, o mostrador ocidental (na última fase aberto sobre a
 *  fornalha) e a placa do nome. */
function Face({ phase }: { phase: number }) {
  const def = useDef()
  const fast = phase > 0
  const { left, right, top, bottom } = CASE
  return (
    <g>
      <path d={`M${left} ${top}H${right}V${bottom}H${left}Z`} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.8} />
      <path d={`M${left + 5} ${top + 4}V${bottom - 4}M${right - 5} ${top + 4}V${bottom - 4}M${left} ${bottom - 14}H${right}`} fill="none" stroke={INK} strokeWidth={0.5} opacity={0.5} />
      <RivetRow d={`M${left + 8} ${bottom - 10}H${right - 8}`} />
      <RivetRow d={`M${left + 8} ${top + 22}V${bottom - 18}`} />
      <RivetRow d={`M${right - 8} ${top + 22}V${bottom - 18}`} />
      {[left, right].map((x) => (
        <g key={x}>
          <path d={`M${x - 2.4} ${bottom - 3}V${top + 4}h4.8V${bottom - 3}Z`} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.5} />
          <path d={`M${x - 3.6} ${top + 4}h7.2v-3h-7.2ZM${x - 3.6} ${bottom - 3}h7.2v-3h-7.2Z`} fill={BRASS} stroke={INK} strokeWidth={0.4} />
        </g>
      ))}
      {/* A janela do balanço: o arco envidraçado, a roda de balanço com a espiral e a âncora. */}
      <path d={`M${BALANCE[0] - 9} ${BALANCE[1] + 6}V${BALANCE[1] - 1}A9 7 0 0 1 ${BALANCE[0] + 9} ${BALANCE[1] - 1}V${BALANCE[1] + 6}Z`} fill="#140C06" stroke={INK} strokeWidth={0.6} />
      <g transform={`translate(${pt(BALANCE)})`}>
        <g className={STILL ? undefined : 'steam-balance'} style={vars({ '--t': fast ? '0.12s' : '0.5s' })}>
          <circle r={5} fill="none" stroke={BRASS_LIGHT} strokeWidth={0.9} />
          <path d="M-5 0H5M0 -5V5" stroke={BRASS} strokeWidth={0.5} />
          <path d="M0 0m-1 0a1 1 0 1 1 2 0a2 2 0 1 1 -4 0a3 3 0 1 1 6 0" fill="none" stroke="#9AB0B8" strokeWidth={0.3} />
        </g>
      </g>
      <Gear at={add(BALANCE, [5, 2.5])} r={2.6} teeth={12} spin={STILL ? 0 : fast ? 0.6 : 12} tone="copper" />
      <path d={`M${BALANCE[0] - 9} ${BALANCE[1] + 6}V${BALANCE[1] - 1}A9 7 0 0 1 ${BALANCE[0] + 9} ${BALANCE[1] - 1}V${BALANCE[1] + 6}Z`} fill={def.url('clock-dome')} stroke={def.url('clock-brass')} strokeWidth={1.4} />
      {phase < 2 ? (
        <g>
          <circle cx={DIAL[0]} cy={DIAL[1]} r={DIAL_R + 3} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.8} />
          <circle cx={DIAL[0]} cy={DIAL[1]} r={DIAL_R} fill="#F0E6CC" stroke={INK} strokeWidth={0.6} />
          <path d={samples(60).slice(0, -1).map((u, k) => `M${pt(add(DIAL, polar(DIAL_R - 1, u * 360)))}L${pt(add(DIAL, polar(DIAL_R - (k % 5 ? 2.4 : 4.4), u * 360)))}`).join('')} stroke={INK} strokeWidth={0.4} />
          {ROMAN.map(([t, a]) => {
            const [x, y] = add(DIAL, polar(DIAL_R - 9, a))
            return <text key={t} x={num(x)} y={num(y + 2.2)} textAnchor="middle" fontSize={6} fill="#1A1410" fontFamily="serif">{t}</text>
          })}
          <g transform={`translate(${pt(DIAL)})`}>
            <g className="steam-hand" style={vars({ '--t': fast ? '9s' : '600s' })}><path d="M-1.4 1L0 -12L1.4 1Z" fill="#1A1410" /></g>
            <g className="steam-hand" style={vars({ '--t': fast ? '0.9s' : '60s' })}><path d="M-0.9 2L0 -19L0.9 2Z" fill="#1A1410" /></g>
          </g>
          <circle cx={WEEK_AT[0]} cy={WEEK_AT[1]} r={5.6} fill="#E6D8B8" stroke={INK} strokeWidth={0.4} />
          {[...WEEK].map((ch, k) => {
            const [x, y] = add(WEEK_AT, polar(3.9, (k / 7) * 360 - 90))
            return <text key={k} x={num(x)} y={num(y + 0.8)} textAnchor="middle" fontSize={2.2} fill="#1A1410" fontFamily="serif">{ch}</text>
          })}
          <g transform={`translate(${pt(WEEK_AT)})`}>
            <g className="steam-hand" style={vars({ '--t': fast ? '2.4s' : '900s' })}><path d="M-0.5 0L0 -2.8L0.5 0Z" fill="#8A1A0A" /></g>
          </g>
          <circle cx={DIAL[0]} cy={DIAL[1]} r={1.6} fill={BRASS} stroke={INK} strokeWidth={0.4} />
          <path d={`M${DIAL[0] - 16} ${DIAL[1] - 12}A20 20 0 0 1 ${DIAL[0] - 4} ${DIAL[1] - 20}`} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
        </g>
      ) : (
        <g className="steam-crack-in">
          <circle cx={DIAL[0]} cy={DIAL[1]} r={DIAL_R + 3} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.8} />
          <circle cx={DIAL[0]} cy={DIAL[1]} r={DIAL_R} fill="#0E0804" />
          {/* Atrás do mostrador, a fornalha acesa: as brasas na grelha, as engrenagens do trem e o clarão. */}
          <g clipPath={def.url('clock-door')}>
            <Gear at={[DIAL[0] - 12, DIAL[1] - 12]} r={11} teeth={14} spin={STILL ? 0 : 3} />
            <Gear at={[DIAL[0] + 14, DIAL[1] - 10]} r={8} teeth={11} spin={STILL ? 0 : (3 * 8) / 11} dir={-1} tone="copper" />
            <path d={`M${DIAL[0] - 22} ${DIAL[1] + 4}H${DIAL[0] + 22}V${DIAL[1] + 26}H${DIAL[0] - 22}Z`} fill={def.url('steam-coal')} />
            <path d={dots(Array.from({ length: 9 }, (_, k): Pt => [DIAL[0] - 16 + k * 4, DIAL[1] + 8 + noise(k + 9600) * 4]), 1.8)} fill={FIRE_CORE} opacity={0.8} />
            <path d={`M${DIAL[0] - 22} ${DIAL[1] + 14}H${DIAL[0] + 22}M${DIAL[0] - 22} ${DIAL[1] + 18}H${DIAL[0] + 22}`} stroke={IRON} strokeWidth={1.4} />
            <circle className="steam-glow" cx={DIAL[0]} cy={DIAL[1] + 6} r={22} fill={def.url('clock-glow')} />
          </g>
          {/* A porta do mostrador, vista de lado na dobradiça. */}
          <g transform={`translate(${DIAL[0] - DIAL_R - 3} ${DIAL[1]}) scale(0.22 1)`}>
            <circle cx={-DIAL_R} r={DIAL_R + 3} fill={def.url('clock-brass')} stroke={INK} strokeWidth={2.4} />
            <circle cx={-DIAL_R} r={DIAL_R} fill="#D8CCAE" stroke={INK} strokeWidth={1.6} />
          </g>
        </g>
      )}
      <path d={`M${CX - NAME_PLATE.w / 2} ${NAME_PLATE.y}h${NAME_PLATE.w}v${NAME_PLATE.h}h${-NAME_PLATE.w}Z`} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.5} />
      <text x={CX} y={NAME_PLATE.y + 7} textAnchor="middle" fontSize={6.4} fill="#2A1A0A" fontFamily="serif" fontWeight={700} letterSpacing={1.2}>萬年自鳴鐘</text>
      <Rivets list={[[CX - NAME_PLATE.w / 2 + 2, NAME_PLATE.y + 4.5], [CX + NAME_PLATE.w / 2 - 2, NAME_PLATE.y + 4.5]]} r={0.6} />
    </g>
  )
}

/** A cornija, o planetário sob a cúpula (o mapa, o sol e a lua em órbita), o remate e o sino da quina. */
function Planetarium({ phase, live }: { phase: number; live: boolean }) {
  const def = useDef()
  const fast = phase > 0
  const [l, r] = [CASE.left - CASE.side - 4, CASE.right + CASE.side + 4]
  return (
    <g>
      <path d={`M${l} ${CASE.top - 2}L${CASE.left} ${CASE.top + 1}H${CASE.right}L${r} ${CASE.top - 2}L${CASE.right} ${CASE.top - 7}H${CASE.left}Z`} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.6} />
      <ellipse cx={DOME[0]} cy={DOME[1]} rx={34} ry={6} fill={BRASS_DARK} stroke={INK} strokeWidth={0.6} />
      <ellipse cx={DOME[0]} cy={DOME[1] - 1} rx={30} ry={4.6} fill={def.url('clock-sky')} />
      {/* O anel das vinte e quatro estações solares (二十四節気) em volta do mapa, as divisas maiores nas quatro estações. */}
      <path d={samples(24).slice(0, -1).map((u, k) => {
        const a = u * 2 * Math.PI
        const [c, sn] = [Math.cos(a), Math.sin(a)]
        const len = k % 6 ? 1 : 2.2
        return `M${num(DOME[0] + c * 32)} ${num(DOME[1] + sn * 5.4)}L${num(DOME[0] + c * (32 + len))} ${num(DOME[1] + sn * (5.4 + len * 0.18))}`
      }).join('')} stroke="#2A1A0A" strokeWidth={0.5} />
      <path d={blob([DOME[0] + 4, DOME[1] - 1], 9, 1.6, 9500, 0.5, -20)} fill="#6A9A5A" />
      <path d={`M${DOME[0] - 30} ${DOME[1] - 1}A30 38 0 0 1 ${DOME[0] + 30} ${DOME[1] - 1}`} fill={def.url('clock-dome')} stroke="#8AB0B8" strokeWidth={0.6} />
      {[['#FFD060', 24, 7, fast ? 2 : 24, 3.4], ['#E8E8F0', 16, 4.6, fast ? 1.3 : 16, 2.2]].map(([color, rx, ry, dur, size], k) => (
        <g key={k}>
          <ellipse cx={DOME[0]} cy={DOME[1] - 14 - k * 6} rx={Number(rx)} ry={Number(ry)} fill="none" stroke="#C8A050" strokeWidth={0.4} opacity={0.6} />
          <circle r={Number(size)} fill={k === 0 && fast ? '#FF5A2A' : String(color)} stroke={INK} strokeWidth={0.3}>
            {!STILL && <animateMotion dur={`${dur}s`} repeatCount="indefinite" path={`M${DOME[0] + Number(rx)} ${DOME[1] - 14 - k * 6}A${rx} ${ry} 0 1 1 ${DOME[0] - Number(rx)} ${DOME[1] - 14 - k * 6}A${rx} ${ry} 0 1 1 ${DOME[0] + Number(rx)} ${DOME[1] - 14 - k * 6}`} />}
          </circle>
        </g>
      ))}
      <path d={`M${DOME[0] - 18} ${DOME[1] - 22}A22 28 0 0 1 ${DOME[0] - 4} ${DOME[1] - 36}`} fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.5} />
      <path d={`M${DOME[0] - 3} ${DOME[1] - 38}h6l-1 -6h-4Z`} fill={BRASS} stroke={INK} strokeWidth={0.5} />
      <path d={`M${DOME[0]} ${DOME[1] - 44}l-2 -3l2 -10l2 10Z`} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.5} />
      {[-20, 20].map((dx, k) => <Gear key={dx} at={[DOME[0] + dx, DOME[1] + 1]} r={3.4} teeth={8} spin={STILL ? 0 : fast ? 0.8 : 8} dir={k ? -1 : 1} />)}
      {phase === 2 && <path className="steam-crack-in" d={`M${DOME[0] + 6} ${DOME[1] - 30}l-3 6l4 4l-2 7M${DOME[0] + 3} ${DOME[1] - 24}l-6 2`} fill="none" stroke="#F0F8F8" strokeWidth={0.6} />}
      {phase === 2 && live && <circle className="steam-puff" cx={DOME[0]} cy={DOME[1] - 56} r={3.4} fill={STEAM} style={vars({ '--d': '-0.5s', '--dx': '6px', '--dy': '-24px' })} />}
      {/* O sino: o braço, a campânula e o martelo, que bate solto quando a corda dispara. */}
      <path d={`M${CASE.right + CASE.side} ${CASE.top - 6}V${BELL[1] - 10}H${BELL[0]}V${BELL[1] - 8}`} fill="none" stroke={INK} strokeWidth={1.4} />
      <path d={`M${CASE.right + CASE.side} ${CASE.top - 6}V${BELL[1] - 10}H${BELL[0]}V${BELL[1] - 8}`} fill="none" stroke={BRASS} strokeWidth={0.7} />
      <path d={`M${BELL[0] - 6} ${BELL[1] + 2}Q${BELL[0] - 6} ${BELL[1] - 8} ${BELL[0]} ${BELL[1] - 8}Q${BELL[0] + 6} ${BELL[1] - 8} ${BELL[0] + 6} ${BELL[1] + 2}Z`} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.6} />
      <path d={`M${BELL[0] - 3.6} ${BELL[1] - 4}q1 -2.6 3 -3`} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.6} />
      <g transform={`translate(${BELL[0] + 10} ${BELL[1] - 10})`}>
        <g className={fast && !STILL ? 'steam-strike' : undefined}>
          <path d="M0 0L-3 10" stroke={INK} strokeWidth={0.9} />
          <circle cx={-3.2} cy={10.6} r={1.6} fill={IRON} stroke={INK} strokeWidth={0.4} />
        </g>
      </g>
      {fast && !STILL && [0, 1].map((k) => <path key={k} className="steam-ring" d={`M${BELL[0] + 8 + k * 3} ${BELL[1] - 6}q3 4 0 8`} fill="none" stroke="#FFE6A8" strokeWidth={0.6} style={vars({ '--d': `${-k * 0.25}s` })} />)}
    </g>
  )
}

// A cabeça deitada sobre as patas: o olho na lente, o farol no focinho e os dois apitos atrás do sobrolho.
const EYE_AT: Pt = [306, 249]
const HEAD_LAMP: Pt = [262, 243]
const PIPES: [Pt, number, number][] = [[[316, 230], -72, 19], [[328, 234], -52, 15]]
/** O pescoço em colares de latão, do ombro até a nuca, com a placa do fabricante. */
function Neck() {
  const def = useDef()
  const half = (t: number) => 15 - t * 4
  const edge = (t0: number, t1: number, s: number) => samples(4).map((u): Pt => beside(NECK, t0 + (t1 - t0) * u, s * half(t0 + (t1 - t0) * u)))
  const collar = (t0: number, t1: number) => poly([...edge(t0, t1, -1), ...edge(t0, t1, 1).reverse()])
  const plate = beside(NECK, 0.5, 0)
  return (
    <g>
      {[5, 4, 3, 2, 1, 0].map((k) => <path key={k} d={collar(k / 6, Math.min(1, (k + 1.25) / 6))} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.7} />)}
      {[0.1, 0.27, 0.43, 0.6, 0.77, 0.93].map((t) => <RivetRow key={t} d={open([beside(NECK, t, -half(t) + 3), beside(NECK, t, half(t) - 3)])} />)}
      <ellipse cx={plate[0]} cy={plate[1]} rx={6} ry={4} fill={def.url('clock-brass')} stroke={INK} strokeWidth={0.5} />
      <text x={plate[0]} y={plate[1] + 1.4} textAnchor="middle" fontSize={3.6} fill="#2A1A0A" fontFamily="serif" fontWeight={700}>田中</text>
    </g>
  )
}
function Head({ phase, live }: { phase: number; live: boolean }) {
  const def = useDef()
  const awake = phase === 2
  return (
    <g>
      {PIPES.map(([base, deg, len], k) => {
        const tip = go(base, deg, len)
        return (
          <g key={k}>
            <path d={strip(base, tip, 4.4)} fill={def.url('steam-pipe')} stroke={INK} strokeWidth={0.6} />
            <path d={strip(go(base, deg, len * 0.62), go(base, deg, len * 0.78), 4.6)} fill={INK} />
            <circle cx={tip[0]} cy={tip[1]} r={2.4} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.5} />
            {phase > 0 && live && <circle className="steam-puff" cx={tip[0]} cy={tip[1]} r={2.6} fill={STEAM} style={vars({ '--d': `${-k * 0.7}s`, '--dx': '8px', '--dy': '-16px' })} />}
          </g>
        )
      })}
      {/* O limpa-trilhos da locomotiva embaixo do queixo. */}
      <path d={samples(5).map((u) => `M${num(246 + u * 22)} 285l-3 8`).join('')} stroke={IRON} strokeWidth={1.2} />
      <path d="M239 293H266M244 285H272" stroke={INK} strokeWidth={1} />
      {/* O maxilar fechado e os dentes à mostra na linha da boca. */}
      <path d="M334 271C340 278 336 287 326 288L252 286C243 285 240 281 244 277Z" fill={def.url('fold-brass-low')} stroke={INK} strokeWidth={0.8} />
      <RivetRow d="M258 282L324 284" />
      <path d={samples(14).slice(0, -1).map((u) => `M${num(252 + u * 76)} 273l1.6 5l1.6 -5Z`).join('')} fill="#EDE6D6" stroke={INK} strokeWidth={0.3} />
      {/* Os espinhos do alto do elmo. */}
      {[[304, 229], [292, 233], [280, 239]].map(([x, y], k) => <path key={k} d={`M${x - 3} ${y + 2}l5 -10l3 9Z`} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.5} />)}
      {/* O elmo: o focinho comprido, o sobrolho e a nuca; embaixo dele, a placa negra da face e a da bochecha. */}
      <path d="M338 242C334 226 312 222 294 230L258 249C245 255 236 262 236 270C236 275 241 277 249 276L334 272C342 264 342 252 338 242Z" fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.9} />
      <path d="M336 252C326 246 312 245 300 248L276 258L270 266L336 264Z" fill="#1E1812" stroke={INK} strokeWidth={0.5} />
      <path d="M336 262C320 259 300 261 282 266L272 272L334 271Z" fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.6} />
      <path d="M324 237C310 231 294 236 286 247L291 249C298 240 310 237 322 242Z" fill={def.url('steam-plate')} stroke={INK} strokeWidth={0.6} />
      <path d="M272 252C270 262 268 268 266 275M252 258C252 266 250 272 248 276" fill="none" stroke={INK} strokeWidth={0.5} opacity={0.5} />
      <RivetRow d="M250 258L290 238C304 231 322 230 333 239" />
      <RivetRow d="M284 268L332 266" />
      <ellipse cx={241} cy={266} rx={2} ry={1.4} fill="#0E0A06" />
      {phase > 0 && live && <circle className="steam-puff" cx={238} cy={266} r={2.6} fill={STEAM} style={vars({ '--d': '-0.3s', '--dx': '-14px', '--dy': '-6px' })} />}
      {/* O farol no alto do focinho, apagado em paz; aceso, joga o facho para a frente. */}
      {awake && <path className="steam-crack-in" d={`M${HEAD_LAMP[0] - 6} ${HEAD_LAMP[1] - 2}L${HEAD_LAMP[0] - 70} ${HEAD_LAMP[1] - 18}V${HEAD_LAMP[1] + 16}Z`} fill={def.url('steam-beam')} />}
      <path d={`M${HEAD_LAMP[0] - 5} ${HEAD_LAMP[1] + 5}V${HEAD_LAMP[1] - 4}h10V${HEAD_LAMP[1] + 5}Z`} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.6} />
      <path d={`M${HEAD_LAMP[0] - 2} ${HEAD_LAMP[1] - 4}v-4h4v4Z`} fill={IRON} stroke={INK} strokeWidth={0.4} />
      <path d={`M${HEAD_LAMP[0] - 7} ${HEAD_LAMP[1] - 3}h2.4v7h-2.4Z`} fill={awake ? FIRE_CORE : '#3A4A48'} stroke={INK} strokeWidth={0.4} />
      {/* O olho na lente de aro aparafusado: em paz, o diafragma fechado; na última fase, aberto e aceso, piscando. */}
      <circle cx={EYE_AT[0]} cy={EYE_AT[1]} r={8.4} fill={def.url('fold-brass')} stroke={INK} strokeWidth={0.7} />
      <path d={dots(samples(8).slice(0, -1).map((u) => add(EYE_AT, polar(7, u * 360))), 0.6)} fill={BRASS_DARK} />
      {awake ? (
        <g className="steam-crack-in">
          <circle className="steam-glow" cx={EYE_AT[0]} cy={EYE_AT[1]} r={13} fill={def.url('steam-eyeglow')} />
          <g className="steam-blink">
            <circle cx={EYE_AT[0]} cy={EYE_AT[1]} r={5.6} fill="#FFB23A" stroke={INK} strokeWidth={0.4} />
            <ellipse cx={EYE_AT[0]} cy={EYE_AT[1]} rx={1.3} ry={4.6} fill="#2A0E02" />
            <circle cx={EYE_AT[0] - 1.8} cy={EYE_AT[1] - 2.2} r={1} fill="#FFFFFF" />
          </g>
        </g>
      ) : (
        <g>
          <circle cx={EYE_AT[0]} cy={EYE_AT[1]} r={5.6} fill={def.url('steam-iron')} stroke={INK} strokeWidth={0.4} />
          <path d={samples(6).slice(0, -1).map((u) => `M${pt(add(EYE_AT, polar(5.6, u * 360)))}L${pt(add(EYE_AT, polar(1.2, u * 360 + 70)))}`).join('')} stroke="#8A847A" strokeWidth={0.4} />
        </g>
      )}
    </g>
  )
}

function Clock({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const scope = useScope()
  const def = scoped(scope)
  const fast = phase > 0
  const live = entry === 'still'
  const label = ['dormindo em paz', 'com a corda disparada e vapor nas juntas', 'com o mostrador aberto sobre a fornalha e o olho aceso'][phase]
  return (
    <DefsScope.Provider value={scope}>
      <svg className={`dragon steam-clock steam-${entry}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão a vapor dobrado na forma do relógio de mil anos, ${label}, com ${hp} de ${max} pontos de vida`}>
        <Defs />
        <defs>
          <linearGradient id={def.id('clock-brass')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={BRASS_DARK} />
            <stop offset=".35" stopColor="#A87A38" />
            <stop offset=".72" stopColor="#F0C27C" />
            <stop offset="1" stopColor="#7A5222" />
          </linearGradient>
          {/* O latão do corpo no entardecer: o brilho quente do céu em cima e a sombra embaixo. */}
          <linearGradient id={def.id('fold-brass')} x1="0" y1="0" x2="0.15" y2="1">
            <stop offset="0" stopColor="#F2CC84" />
            <stop offset=".35" stopColor={BRASS} />
            <stop offset=".8" stopColor="#7A5622" />
            <stop offset="1" stopColor="#4A3212" />
          </linearGradient>
          <linearGradient id={def.id('fold-brass-low')} x1="0" y1="0" x2="0.1" y2="1">
            <stop offset="0" stopColor="#B08038" />
            <stop offset=".6" stopColor="#6A4818" />
            <stop offset="1" stopColor="#3A2810" />
          </linearGradient>
          {/* O vidro reflete o céu do poente: laranja de um lado, roxo na borda. */}
          <radialGradient id={def.id('clock-dome')} cx=".62" cy=".3" r=".8">
            <stop offset="0" stopColor="#FFD8A8" stopOpacity={0.45} />
            <stop offset=".5" stopColor="#C890A8" stopOpacity={0.12} />
            <stop offset="1" stopColor="#3A2A48" stopOpacity={0.45} />
          </radialGradient>
          <radialGradient id={def.id('clock-sky')}>
            <stop offset="0" stopColor="#2A3A6A" />
            <stop offset="1" stopColor="#141A34" />
          </radialGradient>
          <linearGradient id={def.id('clock-dusk')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F0A060" stopOpacity={0.14} />
            <stop offset=".45" stopColor="#140A10" stopOpacity={0.16} />
            <stop offset="1" stopColor="#140A10" stopOpacity={0.4} />
          </linearGradient>
          <radialGradient id={def.id('clock-chochin')}>
            <stop offset="0" stopColor="#FFC060" stopOpacity={0.4} />
            <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('clock-glow')}>
            <stop offset="0" stopColor={FIRE_CORE} />
            <stop offset=".35" stopColor={FIRE} stopOpacity={0.7} />
            <stop offset="1" stopColor="#8A2A04" stopOpacity={0} />
          </radialGradient>
          <clipPath id={def.id('clock-door')}><circle cx={DIAL[0]} cy={DIAL[1]} r={DIAL_R} /></clipPath>
        </defs>
        <g className="steam-clock-stand"><Dais /><Nobori /></g>
        <g className={phase === 2 ? 'steam-clock-body steam-tremor' : 'steam-clock-body'}>
          <g transform={`translate(0 ${-DAIS.h})`}>
            <Archer phase={phase} />
            <Chimneys smoke={fast && live && !STILL} />
            <Foreleg far claws={phase === 2} />
            <Torso fast={fast} />
            <Haunch claws={phase === 2} />
            <Coil phase={phase} />
            <Wing k={1} fast={fast} />
            <Face phase={phase} />
            <Wing k={0} fast={fast} />
            <Planetarium phase={phase} live={live} />
            {phase === 2 && (
              <g className="steam-crack-in steam-glow">
                <path d={`M${CASE.left} ${CASE.top}V${CASE.bottom}M${CASE.right} ${CASE.top}V${CASE.bottom}M${CASE.left} ${CASE.bottom}H${CASE.right}`} stroke={FIRE} strokeWidth={1.6} opacity={0.8} />
              </g>
            )}
            <Foreleg claws={phase === 2} />
            <Unfold at={NECK[0]} a={20}>
              <Neck />
              <Head phase={phase} live={live} />
            </Unfold>
            {fast && live && !STILL && SEAMS.map(([[x, y], delay], k) => (
              <circle key={k} className="steam-puff" cx={x} cy={y} r={3} fill={STEAM} style={vars({ '--d': `${num(-delay)}s`, '--dx': `${num((x - CX) * 0.3)}px`, '--dy': '-20px' })} />
            ))}
          </g>
        </g>
        <g className="steam-clock-stand">{CHOCHIN.map((c, k) => <Chochin key={k} at={c} />)}</g>
        {entry !== 'wake' && <Onlookers lure={phase} />}
        <g className="steam-burst-out">
          {SHARDS.map(([x, y, dx, dy, turn, r, kind], k) => {
            const style = vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(0.3 + noise(k + 9460) * 0.3)}s` })
            if (kind === 4) return <path key={k} className="steam-shard" d={coil(r * 2, 1.4, 5)} transform={`translate(${num(x)} ${num(y)})`} fill="none" stroke="#B8B0A4" strokeWidth={0.7} style={style} />
            if (kind === 3) return <g key={k} className="steam-shard" style={style}><Gear at={[x, y]} r={r} teeth={8} /></g>
            return <path key={k} className="steam-shard" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r * 0.8)}L${num(x + r * 1.2)} ${num(y + r * 0.2)}L${num(x)} ${num(y + r)}Z`} fill={['#C0903E', '#34302C', '#CFE8F0'][kind]} stroke={INK} strokeWidth={0.4} opacity={kind === 2 ? 0.7 : 1} style={style} />
          })}
          {samples(9).map((u, k) => <circle key={k} className="steam-cloud" cx={num(250 + u * 320)} cy={180 + (k % 3) * 36} r={30} fill={STEAM} style={vars({ animationDelay: `${num(0.25 + k * 0.04)}s` })} />)}
          <circle className="steam-flash" cx={DIAL[0]} cy={DIAL[1]} r={70} fill={def.url('clock-glow')} />
          <ellipse className="steam-shock" cx={410} cy={210} rx={170} ry={110} fill="none" stroke={STEAM} strokeWidth={2.4} />
        </g>
      </svg>
    </DefsScope.Provider>
  )
}


/**
 * Dragão a vapor: o dragão europeu de latão e vapor em peças soltas (ver o topo), andando por Ginza (Ginza). Cada golpe
 * solta peças, que caem de onde estão num rolo de vapor; andando, ficam para trás com a rua, e parado, se amontoam no
 * chão. Cada golpe do aluno faz saltar rebites e porcas da última placa caída, e cada ataque dele varre o chão com
 * vapor escaldante. Derrotado, desmonta no chão, sobre a poça de óleo e as brasas.
 */
export function SteamDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const [drop, setDrop] = useState<Drop>(() => ({ n, lo: n === STEPS ? 0 : n, moved: n === STEPS ? 0 : n }))
  if (drop.n !== n) setDrop({ n, lo: drop.n, moved: n <= MOVING ? n : drop.moved })
  const lure = n < LURE_STEPS
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  // A isca dobrada não cobre o dragão em pé (as asas e a cabeça passam dela): voltando a ela, ele some enquanto ela
  // aparece, ainda andando como no primeiro degrau, e só para de vez escondido.
  const asleep = lure && entry === 'still'
  const shown = asleep ? n : Math.max(n, LURE_STEPS)
  const look = useMemo(() => lookOf(shown, drop), [shown, drop])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (asleep) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [asleep])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`steam-lair ${entry}${lure ? ' hidden' : ''}`}>
      <Dragon {...props} look={look} />
      {(lure || entry === 'wake') && <Clock hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
    </div>
  )
}
