import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { add, angleOf, at, curveOf, dist, frame, ik, noise, num, polar, pt, samples, STILL, wrap, type Pt } from './art'
import { AMPLITUDE, BELT_STROKES, claw, ClockContext, Dragon, fingerAt, FOLDED, FRONT_LIMB, GAIT_CYCLE, GAIT_FRAMES, GaitContext, GAIT_PHASES, GAIT_SWING, gaitPose, HEAD_FIT, HIND_LIMB, OPEN, FAR_WING_OFFSET, SHOULDER, TAIL_HALF, TAIL_LEN, TAIL_PITCH, TAIL_REST, TORSO, WING_ACTUATOR_BASE, wingActuatorGeometry, wingBeltGeometry, wingJointHardwareGeometry, wingJoints, wingThumb, type BonePart, type DragonEvent, type DragonLook, type JawMotion, type WingPose } from './Dragon'
import { BARREL, Keihin, LASER_LOOP, SHOTS, timeline, TURRET, type Shot } from './Keihin'
import { Rampage } from './KeihinRampage'
import { lerp, oval, ribLine, tube, turn, type Art } from './Skeleton'

/**
 * Degraus de dano: vinte por batalha, cinco em cada faixa de vida do Dragon, para quase todo golpe soltar alguma peça.
 * No degrau 0 ele é a isca, que o primeiro golpe acorda; no 1 anda inteiro; a armadura cai do 2 ao 11, o corpo
 * mecânico do 12 ao 19 e no 20 (derrota) desmonta o que restou. Com menos pontos de vida que degraus, um golpe pula
 * degraus e as peças deles caem juntas. As faixas finais do Dragon caem em degraus inteiros: a 15% (17) as patas de trás
 * caem e ele para; a 5% (19) a cabeça cai.
 *
 * Cada falha do corpo é a causa do que ele faz em seguida:
 * - 13: cai o controlador reserva (ECU-B); o principal (ECU-A, no crânio) segue sozinho, com o led âmbar.
 * - 15: a bomba da frente se solta e arranca a linha de pressão do distribuidor (OilRupture): o acumulador se esvazia
 *   pelo furo, as patas perdem a pressão e ele para na postura baixa. No mesmo golpe rompe o arrefecimento e a turbina
 *   entra em surto.
 * - 16: cai o barramento do pescoço; o ECU-A perde os sensores do corpo (led vermelho).
 * - 17: caem o regulador, que deixa a tensão oscilar (turbina e giroscópio piscam), e o motor da bomba de trás:
 *   as patas de trás, sem pressão, cedem.
 * - 18: caem os tanques; a turbina, sem querosene, apaga e para de girar (FLAMEOUT) e a bateria descarrega sozinha:
 *   o olho fica alaranjado e pisca.
 *   O ligamento nucal rompe e o pescoço cede.
 * - 19: cai a bateria e só as células auxiliares sobram: tudo esmaece (cyber-drained), menos o olho, que segue piscando
 *   até a derrota, e a cabeça cai.
 */
const STEPS = 20
const FRAME_FROM = 12
// Último degrau com passada: ao entrar na postura baixa (25% de vida), o chão e o corpo param.
const MOVING = 14
// Da vida cheia até a metade (degrau 10) anda sempre na passada da faixa 1 no dobro do ritmo, sem afrouxar a cada faixa.
const BRISK = 10
// A passada é STRIDE vezes a do Dragon e o ciclo cresce junto, para o chão seguir na velocidade da vida 13 (0,8 s com
// a passada normal) sem passinhos de pinguim.
const STRIDE = 1.8
const BRISK_GAIT = { band: 1, cycle: (GAIT_CYCLE[1] / 2) * STRIDE }
// Faixa cuja passada (amplitude) as patas usam no degrau n.
const bandOf = (n: number) => (n <= BRISK ? BRISK_GAIT.band : Math.min(4, Math.floor(n / 5)))
// A pressão das patas da frente se perde no primeiro degrau sem passada: é a falha que o faz parar.
const PRESSURE_LOSS = MOVING + 1
const PINNED = 17
const FLAMEOUT = 18
// O ligamento nucal se rompe e o pescoço cede, ameaçando cair, uma faixa antes de a cabeça cair de vez (SLUMP).
const SNAPPED = 18
const SLUMP = 19
// Contado em inteiros, para o degrau virar junto com as faixas do Dragon (pinned e slump comparam a fração da vida).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.floor(((max - hp) * STEPS) / max + 1e-9)) : STEPS)

const NEON = '#3FF2FF'
const HOT = '#FF8A3A'
const SPARK = '#FFF1B0'
// Olho: ciano enquanto há armadura, vermelho sem ela e, sem a turbina (FLAMEOUT, 2 de vida), alaranjado e piscando.
const EYE = (n: number) => (n < FRAME_FROM ? '#62F4FF' : n < FLAMEOUT ? '#FF3B3B' : '#FF7A3A')

/**
 * Peça de metal: contorno (d, com evenodd para anéis), furos escuros, frestas entre painéis (seams), sombra e brilho,
 * a linha de neon (glow: ciano na armadura, alaranjada nos dutos quentes do corpo), parafusos e, se fill, a cor no lugar
 * do degradê do tipo; c, axis e w dizem como ela cai e deita no chão (ver Pile).
 */
type Kind = 'armor' | 'frame'
type Plate = Art & { glow?: string; bolts?: Pt[]; seams?: string; evenodd?: boolean; fill?: string; amber?: Pt[] }
/**
 * Peça solta: slot diz em que parte do Dragon ela vai (e em que sistema está desenhada), from, o degrau em que cai
 * (20: só na derrota), e spark, de onde espirram faíscas depois que ela sai, enquanto a parte ainda tem corpo.
 */
type DrawMotion = { enabled: boolean; resting: boolean; poses?: Pt[][] }
type Piece = { slot: string; kind: Kind; draw: (n: number, motion?: DrawMotion) => ReactNode; c: Pt; axis: number; w: number; from: number; spark?: Pt }

const EDGE: Record<Kind, string> = { armor: '#070B10', frame: '#141A20' }
function Metal({ art, kind, far }: { art: Plate; kind: Kind; far?: boolean }) {
  const edge = far ? '#030507' : EDGE[kind]
  const rule = art.evenodd ? 'evenodd' : undefined
  return (
    <g>
      <path d={art.d} fill={art.fill ?? `url(#cyber-${kind}${far ? '-far' : ''})`} fillRule={rule} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" paintOrder="stroke" />
      {art.seams && <path d={art.seams} fill="none" stroke={edge} strokeWidth={0.7} opacity={0.85} />}
      {art.holes && <path d={art.holes} fill="#04070A" />}
      {art.shade && <path d={art.shade} fill="none" stroke="#000000" strokeWidth={1.1} strokeLinecap="round" opacity={0.4} />}
      {art.light && !far && <path d={art.light} fill="none" stroke={kind === 'armor' ? '#A9C4DA' : '#FFFFFF'} strokeWidth={0.7} strokeLinecap="round" opacity={0.75} />}
      {art.glow && (
        <g className="cyber-neon" fill="none" stroke={kind === 'armor' ? NEON : HOT} strokeLinecap="round" opacity={far ? 0.4 : 1}>
          <path d={art.glow} strokeWidth={3} opacity={0.25} />
          <path d={art.glow} strokeWidth={1} />
        </g>
      )}
      {art.bolts && <path d={art.bolts.map((b) => oval(b, 0.9)).join('')} fill={far ? '#55606A' : '#C9D5DE'} stroke={edge} strokeWidth={0.4} />}
      {art.amber && !far && art.amber.map((p, i) => (
        <g key={`amber-${i}`}>
          <circle cx={p[0]} cy={p[1]} r={1.65} fill="#F28B32" opacity={0.22} />
          <circle cx={p[0]} cy={p[1]} r={0.82} fill="#FFB45C" stroke="#633817" strokeWidth={0.35} />
          <circle cx={p[0] - 0.22} cy={p[1] - 0.22} r={0.22} fill="#FFF0C9" opacity={0.9} />
        </g>
      ))}
    </g>
  )
}

const part = (slot: string, kind: Kind, art: Plate, from: number, far = false, spark?: Pt): Piece => ({ slot, kind, draw: () => <Metal art={art} kind={kind} far={far} />, c: art.c, axis: art.axis, w: art.w, from, spark })

const poly = (ps: Pt[]) => `M${ps.map(pt).join('L')}Z`
const open = (ps: Pt[]) => `M${ps.map(pt).join('L')}`
// Ponto along no sentido deg a partir de p e across para o lado de deg + 90.
const go = (p: Pt, deg: number, along: number, across = 0): Pt => add(add(p, polar(along, deg)), polar(across, deg + 90))
// Lado da luz (em cima, à esquerda) de uma peça no sentido deg: +1 se deg + 90 aponta para ele.
const litSide = (deg: number) => {
  const [nx, ny] = polar(1, deg + 90)
  return nx + ny < 0 ? 1 : -1
}
const centroid = (ps: Pt[]): Pt => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]
// Polilinha deslocada de off para o lado da normal, em cada ponto pela direção dos vizinhos (trilhos, pares de mangueiras).
const offsetLine = (points: Pt[], off: number): Pt[] => points.map((p, i) => {
  const [x0, y0] = points[Math.max(0, i - 1)]
  const [x1, y1] = points[Math.min(points.length - 1, i + 1)]
  const len = Math.max(0.001, Math.hypot(x1 - x0, y1 - y0))
  return [p[0] - ((y1 - y0) / len) * off, p[1] + ((x1 - x0) / len) * off]
})

// Placa chanfrada de a até b, com meia largura w0 na raiz e w1 na ponta; bevel é quanto das quinas o chanfro corta.
const slab = (a: Pt, b: Pt, w0: number, w1: number, bevel = 0.35): Plate => {
  const deg = angleOf(a, b)
  const [k0, k1] = [w0 * bevel, w1 * bevel]
  const lit = litSide(deg)
  return {
    d: poly([go(a, deg, 0, -w0 + k0), go(a, deg, k0, -w0), go(b, deg, -k1, -w1), go(b, deg, 0, -w1 + k1), go(b, deg, 0, w1 - k1), go(b, deg, -k1, w1), go(a, deg, k0, w0), go(a, deg, 0, w0 - k0)]),
    light: open([go(a, deg, k0 + 1, lit * (w0 - 1.2)), go(b, deg, -k1 - 1, lit * (w1 - 1.2))]),
    shade: open([go(a, deg, k0 + 1, -lit * (w0 - 1.4)), go(b, deg, -k1 - 1, -lit * (w1 - 1.4))]),
    c: lerp(a, b, 0.5),
    axis: deg,
    w: Math.max(2, Math.min(w0, w1)),
  }
}
// Mesma placa, com a faixa de neon no meio e um parafuso em cada quina da raiz.
const plated = (a: Pt, b: Pt, w0: number, w1: number, glow = true): Plate => {
  const deg = angleOf(a, b)
  const len = dist(a, b)
  return {
    ...slab(a, b, w0, w1),
    seams: open([go(a, deg, len * 0.55, -w0 * 0.95), go(a, deg, len * 0.55 + 2, w0 * 0.95)]),
    glow: glow ? open([go(a, deg, len * 0.12), go(a, deg, len * 0.45)]) : undefined,
    bolts: [go(a, deg, w0 * 0.5, -w0 * 0.6), go(a, deg, w0 * 0.5, w0 * 0.6)],
  }
}

// Junta de servo: disco com o anel do rolamento, o eixo e, nos grandes, os parafusos em volta.
const disc = (c: Pt, r: number): Plate => ({
  d: oval(c, r),
  holes: oval(c, r * 0.3),
  seams: oval(c, r * 0.66),
  light: `M${pt(add(c, polar(r * 0.82, 195)))}A${num(r * 0.82)} ${num(r * 0.82)} 0 0 1 ${pt(add(c, polar(r * 0.82, 285)))}`,
  shade: `M${pt(add(c, polar(r * 0.82, 15)))}A${num(r * 0.82)} ${num(r * 0.82)} 0 0 1 ${pt(add(c, polar(r * 0.82, 105)))}`,
  bolts: r >= 6 ? [0, 1, 2, 3, 4, 5].map((k) => add(c, polar(r * 0.84, k * 60 + 30))) : undefined,
  c,
  axis: 0,
  w: r,
})

// Pistão hidráulico de a até b: a camisa grossa até 55% e a haste fina saindo dela, com os olhais nas pontas.
const piston = (a: Pt, b: Pt, r: number): Plate => {
  const deg = angleOf(a, b)
  const m = lerp(a, b, 0.55)
  const barrel = slab(a, m, r, r, 0.2)
  const rod = slab(go(m, deg, -1), b, r * 0.42, r * 0.42, 0.1)
  return {
    ...barrel,
    d: barrel.d + rod.d,
    light: `${barrel.light}${rod.light}`,
    holes: oval(go(a, deg, r * 0.6), r * 0.35) + oval(go(b, deg, -r * 0.4), r * 0.25),
    seams: open([go(m, deg, -2.5, -r), go(m, deg, -2.5, r)]),
    c: lerp(a, b, 0.5),
    w: r,
  }
}

// Atuador articulado em objetos independentes: camisa, haste, prensa-gaxeta, olhais, servoválvula e tubo da haste.
// A geometria da camisa e da haste é recalculada separadamente a cada quadro; o dobro de escala
// aumenta a espessura sem deslocar os pontos de ancoragem nem interferir nas articulações.
type HydraulicPistonParts = {
  barrel: Plate
  rod: Plate
  gland: Plate
  baseEye: Plate
  rodEye: Plate
  valve: Plate
  tube: Plate
}
const hydraulicPistonParts = (a: Pt, b: Pt, r: number, fixedBarrelLength = dist(a, b) * 0.59): HydraulicPistonParts => {
  const deg = angleOf(a, b)
  const span = dist(a, b)
  // A camisa mantém o comprimento de repouso e pivota no olhal; quem varia o curso é a haste, presa sempre em b.
  const barrelLen = Math.min(fixedBarrelLength, Math.max(2, span - Math.max(3.2, r * 0.65) - 1.9))
  const m = go(a, deg, barrelLen)
  const rodTip = b
  const barrel = slab(a, m, r, r * 0.94, 0.18)
  // Dupla ação: a servoválvula, sobre a camisa junto ao fundo, recebe pressão e retorno pelo pino furado do olhal (sem
  // mangueira que torça no giro) e manda o óleo à câmara do fundo, por baixo dela, e à da haste pelo tubo rígido que
  // corre pela camisa até a tomada junto à gaxeta.
  const v0 = Math.min(r * 0.9, barrelLen * 0.15)
  const v1 = v0 + Math.min(r * 2.2, barrelLen * 0.4)
  const valve = slab(go(a, deg, v0, -r * 0.75), go(a, deg, v1, -r * 0.75), r * 0.55, r * 0.55, 0.3)
  const port = go(m, deg, -2.6, -r * 0.45)
  const tube = slab(go(a, deg, v1 - 0.5, -r * 0.45), port, r * 0.16, r * 0.16, 0.1)
  const barrelSeams = [
    open([go(a, deg, barrelLen * 0.24, -r * 0.9), go(a, deg, barrelLen * 0.24, r * 0.9)]),
    open([go(a, deg, barrelLen * 0.76, -r * 0.9), go(a, deg, barrelLen * 0.76, r * 0.9)]),
  ].join('')
  const rodStart = go(m, deg, 1.9)
  const rod = slab(rodStart, rodTip, r * 0.43, r * 0.43, 0.12)
  const gland = slab(go(m, deg, -1.5), go(m, deg, 2.5), r * 1.13, r * 1.13, 0.16)
  const baseEye: Plate = {
    d: oval(a, r * 0.72),
    holes: oval(a, r * 0.28),
    seams: oval(a, r * 0.52),
    light: `M${pt(add(a, polar(r * 0.58, 205)))}A${num(r * 0.58)} ${num(r * 0.58)} 0 0 1 ${pt(add(a, polar(r * 0.58, 285)))}`,
    c: a, axis: 0, w: r * 0.72,
  }
  const rodEye: Plate = {
    d: oval(rodTip, r * 0.62),
    holes: oval(rodTip, r * 0.24),
    seams: oval(rodTip, r * 0.45),
    light: `M${pt(add(rodTip, polar(r * 0.49, 205)))}A${num(r * 0.49)} ${num(r * 0.49)} 0 0 1 ${pt(add(rodTip, polar(r * 0.49, 285)))}`,
    c: rodTip, axis: 0, w: r * 0.62,
  }
  return {
    barrel: { ...barrel, seams: barrelSeams, c: lerp(a, m, 0.5), w: r },
    rod: {
      ...rod,
      light: open([go(rodStart, deg, 1, -r * 0.18), go(rodTip, deg, -1, -r * 0.18)]),
      c: lerp(rodStart, rodTip, 0.5), w: r * 0.43,
    },
    gland: { ...gland, light: open([go(m, deg, -0.7, -r * 0.72), go(m, deg, 1.8, -r * 0.72)]), c: m, w: r * 1.13 },
    baseEye,
    rodEye,
    // O conector do motor de torque no meio da válvula e a tomada da haste na ponta do tubo.
    valve: { ...valve, holes: oval(go(a, deg, (v0 + v1) / 2, -r * 0.75), r * 0.2) },
    tube: { ...tube, d: tube.d + oval(port, r * 0.3), holes: oval(port, r * 0.12) },
  }
}

// Barbatana em lâmina: base de b0 a b1 e a ponta em tip, com o gume curvo e o neon pela nervura.
const fin = (b0: Pt, b1: Pt, tip: Pt): Plate => {
  const m = lerp(b0, b1, 0.5)
  return {
    d: `M${pt(b0)}Q${pt(lerp(m, tip, 0.65))} ${pt(tip)}Q${pt(lerp(b1, tip, 0.3))} ${pt(b1)}Z`,
    light: open([lerp(b0, tip, 0.2), lerp(lerp(b0, tip, 0.5), m, 0.15), lerp(b0, tip, 0.85)]),
    glow: open([lerp(m, b1, 0.3), lerp(m, tip, 0.75)]),
    c: lerp(m, tip, 0.35),
    axis: angleOf(b0, b1),
    w: 2.5,
  }
}

// Lâmina em arco (ombreira, joelheira): faixa entre os raios r e r + t, dos ângulos a0 a a1, em volta de c.
const lame = (c: Pt, r: number, t: number, a0: number, a1: number): Plate => {
  const arc = (rr: number, from: number, to: number) => samples(10).map((u) => add(c, polar(rr, from + (to - from) * u)))
  return {
    d: poly([...arc(r + t, a0, a1), ...arc(r, a1, a0)]),
    light: open(arc(r + t - 1.3, a0 + 5, a1 - 5)),
    shade: open(arc(r + 1.3, a0 + 5, a1 - 5)),
    glow: open(arc(r + t * 0.5, a0 + 18, a0 + (a1 - a0) * 0.45)),
    bolts: [add(c, polar(r + t / 2, a0 + 7)), add(c, polar(r + t / 2, a1 - 7))],
    c: add(c, polar(r + t / 2, (a0 + a1) / 2)),
    axis: (a0 + a1) / 2 + 90,
    w: t / 2 + 1,
  }
}

// Ponto à distância off da curva c em t, no lado da normal (para baixo e para a frente, num pescoço ou dorso que desce).
const beside = (c: Pt[], t: number, off: number): Pt => {
  const p = at(c, t)
  const { nx, ny } = frame(c, t)
  return [p[0] + nx * off, p[1] + ny * off]
}
// Faixa ao longo da curva c, de t0 a t1, up para o lado do dorso e down para o do ventre (colares do pescoço).
const band = (c: Pt[], t0: number, t1: number, up: (t: number) => number, down: (t: number) => number): Plate => {
  const ts = samples(6).map((u) => t0 + (t1 - t0) * u)
  const tm = (t0 + t1) / 2
  return {
    d: poly([...ts.map((t) => beside(c, t, -up(t))), ...[...ts].reverse().map((t) => beside(c, t, down(t)))]),
    light: open(ts.slice(1, -1).map((t) => beside(c, t, -up(t) + 1.6))),
    shade: open(ts.slice(1, -1).map((t) => beside(c, t, down(t) - 1.6))),
    seams: open([beside(c, t0 + (t1 - t0) * 0.7, -up(tm) * 0.9), beside(c, t0 + (t1 - t0) * 0.62, down(tm) * 0.9)]),
    glow: open(ts.slice(1, -1).map((t) => beside(c, t, (down(t) - up(t)) * 0.5))),
    bolts: [beside(c, t0 + (t1 - t0) * 0.25, -up(tm) * 0.6), beside(c, t0 + (t1 - t0) * 0.25, down(tm) * 0.7)],
    c: beside(c, tm, (down(tm) - up(tm)) / 2),
    axis: angleOf(at(c, t0), at(c, t1)),
    w: Math.max(3, (t1 - t0) * 30),
  }
}

/**
 * Vértebra mecânica em c, no sentido deg: bloco octogonal de meio comprimento s e meia altura h, com a crista para -y
 * (o dorso, se a coluna corre da cabeça para a cauda) e o pino da junta no meio.
 */
const block = (c: Pt, deg: number, s: number, h: number, crest: number): Plate => {
  const P = (x: number, y: number) => add(c, turn([x, y], deg))
  return {
    d: poly([P(-s, -h * 0.7), P(-s * 0.7, -h), P(s * 0.7, -h), P(s, -h * 0.7), P(s, h * 0.7), P(s * 0.7, h), P(-s * 0.7, h), P(-s, h * 0.7)]) +
      poly([P(-s * 0.5, -h), P(-s * 0.1 + crest * 0.3, -h - crest), P(s * 0.4 + crest * 0.3, -h - crest * 0.9), P(s * 0.6, -h)]),
    holes: oval(P(0, h * 0.1), h * 0.32),
    seams: open([P(-s * 0.62, -h * 0.45), P(s * 0.62, -h * 0.45)]),
    light: open([P(-s * 0.6, -h + 1), P(s * 0.6, -h + 1)]),
    shade: open([P(-s * 0.6, h - 1), P(s * 0.6, h - 1)]),
    c,
    axis: deg,
    w: h + 1,
  }
}

// n posições encaixadas ao longo da cúbica c, com o sentido dela e o meio comprimento que fecha os vãos.
const chain = (c: Pt[], n: number) => {
  const len = samples(24).slice(1).reduce((sum, t, i) => sum + dist(at(c, i / 24), at(c, t)), 0)
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    const { tx, ty } = frame(c, t)
    return { p: at(c, t), deg: (Math.atan2(ty, tx) * 180) / Math.PI, s: len / n / 2.15, t }
  })
}

// Lâmina de chifre ao longo da cúbica c, afinando até a ponta, com a aresta de luz e o gume em neon.
const blade = (c: Pt[], w: number): Plate => {
  const side = (k: number) => samples(10).map((t) => beside(c, t, w * (1 - t) ** 0.8 * k))
  return { d: poly([...side(1), ...side(-1).reverse()]), light: open(side(-0.45).slice(0, 9)), glow: open(side(0.6).slice(1, 9)), c: at(c, 0.4), axis: angleOf(c[0], c[3]), w: w * 0.6 }
}

// Cabo solto, como traço (não contorno): d, a cor da capa e a grossura; cai inteiro.
const cable = (slot: string, d: string, ends: Pt[], color: string, from: number, width = 2.2, spark?: Pt): Piece => ({
  slot,
  kind: 'frame',
  from,
  c: centroid(ends),
  axis: angleOf(ends[0], ends[ends.length - 1]),
  w: width,
  spark,
  draw: () => (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#05080B" strokeWidth={width + 1.4} />
      <path d={d} stroke={color} strokeWidth={width} />
      <path d={d} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.35} transform="translate(-0.4 -0.6)" />
    </g>
  ),
})
// Cabo de aço trançado (tendão): a alma escura, os fios e o torcido das pernas em traço.
const wireRope = (d: string, w: number) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#05080B" strokeWidth={w + 1.1} />
    <path d={d} stroke="#7F8C97" strokeWidth={w} />
    <path d={d} stroke="#E1EAF0" strokeWidth={w * 0.45} strokeDasharray="0.8 0.8" opacity={0.75} />
  </g>
)
// Ponta rompida de um cabo: o trecho solto sai na horizontal, pende até end e lá os fios se abrem em leque.
const frayed = (from: Pt, end: Pt, w: number) => (
  <g>
    {wireRope(`M${pt(from)}Q${pt([end[0], from[1]])} ${pt(end)}`, w)}
    <path d={[-40, -12, 15, 42].map((d) => `M${pt(end)}l${pt(polar(1.8, angleOf([end[0], from[1]], end) + d))}`).join('')} stroke="#C9D3DA" strokeWidth={0.35} fill="none" strokeLinecap="round" />
  </g>
)
// Mangueira sanfonada: anéis curtos ao longo do traço.
const hose = (slot: string, d: string, ends: Pt[], from: number, spark?: Pt): Piece => ({
  slot,
  kind: 'frame',
  from,
  c: centroid(ends),
  axis: angleOf(ends[0], ends[ends.length - 1]),
  w: 3,
  spark,
  draw: () => (
    <g fill="none">
      <path d={d} stroke="#05080B" strokeWidth={6.4} strokeLinecap="round" />
      <path d={d} stroke="#3A444E" strokeWidth={5} strokeLinecap="round" />
      <path d={d} stroke="#8E9AA6" strokeWidth={5} strokeDasharray="1.1 1.7" />
      <path d={d} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.3} transform="translate(-0.5 -1.2)" />
    </g>
  ),
})

// ——— Tronco, no sistema do Dragon ———

// Linhas do alto e do ventre do tronco, da frente para trás, para as placas acompanharem o corpo.
const HULL_TOP = [...samples(20).map((t) => at(curveOf(TORSO, 0), t)), ...samples(20).slice(1).map((t) => at(curveOf(TORSO, 1), t))]
const HULL_BOTTOM = [...samples(20).map((t) => at(curveOf(TORSO, 4), 1 - t)), ...samples(20).slice(1).map((t) => at(curveOf(TORSO, 3), 1 - t))]
const yAt = (line: Pt[], x: number) => {
  if (x <= line[0][0]) return line[0][1]
  const i = line.findIndex((p) => p[0] >= x)
  if (i < 0) return line[line.length - 1][1]
  const [a, b] = [line[i - 1], line[i]]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}
// Ponto do flanco em x, a fração v do alto (0) ao ventre (1).
const hullAt = (x: number, v: number): Pt => [x, yAt(HULL_TOP, x) + (yAt(HULL_BOTTOM, x) - yAt(HULL_TOP, x)) * v]

/**
 * Placa do flanco de x0 a x1, entre as frações v0 e v1 da altura, com as bordas seguindo o corpo, quinas chanfradas e
 * lap px de sobra para cima e para baixo, para encavalar com as vizinhas; neon, se glow, numa faixa contínua de uma
 * placa à outra, na altura band.
 */
const patch = (x0: number, x1: number, v0: number, v1: number, glow?: number, lap = 2): Plate => {
  const c = 3
  const edge = (v: number, dy: number) => samples(6).map((u) => add(hullAt(x0 + c + (x1 - x0 - 2 * c) * u, v), [0, dy]))
  const top = edge(v0, -lap)
  const bottom = edge(v1, lap)
  const mid = (x0 + x1) / 2
  const h = (yAt(HULL_BOTTOM, mid) - yAt(HULL_TOP, mid)) * (v1 - v0)
  return {
    d: poly([add(hullAt(x0, v0), [0, c - lap]), ...top, add(hullAt(x1, v0), [0, c - lap]), add(hullAt(x1, v1), [0, lap - c]), ...[...bottom].reverse(), add(hullAt(x0, v1), [0, lap - c])]),
    light: open(top.slice(1, -1).map((p) => add(p, [0, 1.5]))),
    shade: open(bottom.slice(1, -1).map((p) => add(p, [0, -1.5]))),
    seams: open([hullAt(x0 + (x1 - x0) * 0.62, v0 + 0.04), hullAt(x0 + (x1 - x0) * 0.6, v1 - 0.04)]),
    glow: glow === undefined ? undefined : open(samples(4).map((u) => hullAt(x0 + 2 + (x1 - x0 - 4) * u, glow))),
    bolts: [add(hullAt(x0 + 4, v0), [0, 3 - lap]), add(hullAt(x0 + 4, v1), [0, lap - 3])],
    c: hullAt(mid, (v0 + v1) / 2),
    axis: 0,
    w: Math.max(3, h / 2),
  }
}

// Coluna: da cernelha ao sacro, doze vértebras com a crista para o dorso.
const BACK_LINE: Pt[] = [[366, 170], [410, 146], [480, 144], [516, 190]]
const VERTEBRAE = chain(BACK_LINE, 12)
const SPINE = VERTEBRAE.map(({ p, deg, s, t }) => part('torso', 'frame', block(p, deg, s, 6.5 - 2 * t, 9 - 5 * t), 20))
/**
 * Uma costela por vértebra torácica, que são as nove primeiras; as duas seguintes são lombares, sem costela, e a última
 * é o sacro. A de lá aparece um pouco atrás e acima, na sombra.
 */
const THORACIC = VERTEBRAE.slice(0, 9)
const FAR_RIB_SHIFT: Pt = [7, -4]
const RIB_LINES = THORACIC.map((v, i) => ribLine(v.t, i / 8, [0, 0], 1))
const FAR_RIB_LINES = THORACIC.map((v, i) => ribLine(v.t, i / 8, FAR_RIB_SHIFT, 0.94))
/**
 * Articulação costovertebral: um garfo aparafusado ao ventre da vértebra desce reto, perpendicular à coluna, até o pino
 * que passa pelo olhal da cabeça da costela, logo abaixo do bloco. O garfo é da coluna: quando a costela cai, ele fica, vazio.
 */
const costalJoint = (v: (typeof VERTEBRAE)[number], line: Pt[], far: boolean): Piece => {
  const shift: Pt = far ? FAR_RIB_SHIFT : [0, 0]
  const h = 6.5 - 2 * v.t
  const pin = at(line, samples(40).find((u) => dist(at(line, u), line[0]) >= h + 3.2) ?? 0.1)
  const [ux, uy] = polar(1, v.deg)
  const along = Math.max(-v.s * 0.7, Math.min(v.s * 0.7, (pin[0] - shift[0] - v.p[0]) * ux + (pin[1] - shift[1] - v.p[1]) * uy))
  const pad = add(add(v.p, turn([along, h - 1.2], v.deg)), shift)
  const fork: Plate = { ...slab(pad, pin, 2.6, 2, 0.3), bolts: [add(pad, polar(1.1, angleOf(pad, pin)))] }
  return gadget(far ? 'back' : 'torso', 20, pin, angleOf(pad, pin), 2.6, () => (
    <g>
      <Metal art={fork} kind="frame" far={far} />
      <Metal art={disc(pin, 2.3)} kind="frame" far={far} />
    </g>
  ))
}
// As últimas costelas caem primeiro.
const ribFrom = (i: number) => (i >= 7 ? 14 : i >= 4 ? 16 : i >= 2 ? 18 : 20)
const ribOf = (art: Art, i: number): Plate => ({ ...art, bolts: [art.c], glow: i % 3 === 1 ? art.light : undefined, light: i % 3 === 1 ? undefined : art.light })

// Turbina no peito: o anel da carcaça, com a grade de seis raios por cima do brilho (ver Core).
const CORE: Pt = [432, 204]
const HOUSING: Plate = {
  d: oval(CORE, 17) + oval(CORE, 10.5),
  evenodd: true,
  seams: [0, 60, 120, 180, 240, 300].map((a) => `M${pt(add(CORE, polar(10.5, a)))}L${pt(add(CORE, polar(3.5, a)))}`).join('') + oval(CORE, 14),
  light: `M${pt(add(CORE, polar(15.6, 200)))}A15.6 15.6 0 0 1 ${pt(add(CORE, polar(15.6, 290)))}`,
  bolts: Array.from({ length: 8 }, (_, k) => add(CORE, polar(15.6, k * 45 + 22))),
  c: CORE,
  axis: 0,
  w: 17,
}
// Bacia mecânica: bloco sextavado sobre o quadril, com o eixo das coxas.
const PELVIS_C: Pt = [508, 180]
const HEX = Array.from({ length: 6 }, (_, k) => add(PELVIS_C, polar(15, k * 60)))
const PELVIS_BLOCK: Plate = {
  d: poly(HEX),
  holes: oval(PELVIS_C, 4.2),
  seams: poly(HEX.map((p) => lerp(PELVIS_C, p, 0.62))),
  light: open([HEX[3], HEX[4], HEX[5]].map((p) => lerp(PELVIS_C, p, 0.9))),
  bolts: HEX.map((p) => lerp(PELVIS_C, p, 0.8)),
  c: PELVIS_C,
  axis: 0,
  w: 13,
}
const BELLY_BARS = [444, 458, 472, 486, 500].map((x) => part('torso', 'frame', slab(hullAt(x, 0.82), add(hullAt(x, 0.82), [8, -7]), 1.7, 1.7, 0.2), 16))
const CABLES = [
  cable('torso', 'M372 228Q420 246 470 234', [[372, 228], [470, 234]], '#D83A2E', 13, 2.4, [421, 238]),
  cable('torso', 'M382 234Q436 250 490 230', [[382, 234], [490, 230]], '#E8C23A', 15, 2, [436, 241]),
  cable('torso', 'M392 222Q446 242 504 222', [[392, 222], [504, 222]], '#2A2F36', 18, 2.8, [448, 232]),
]

// Peito blindado: da frente do tronco até x = 398, com a escotilha acesa e o neon em V.
const CHEST: Plate = (() => {
  const front = samples(10).map((t) => add(at(curveOf(TORSO, 5), t), [-1.5, 0]))
  const top = samples(6).map((t) => add(at(curveOf(TORSO, 0), t * 0.62), [0, -1.5]))
  const back = samples(6).map((v) => hullAt(398 - 4 * v, v))
  const bottom = samples(4).map((u) => add(hullAt(394 - 38 * u, 1), [0, 1.5]))
  return {
    // A abertura oval remove apenas o material externo da armadura. O gimbal continua atrás das costelas,
    // e passa a ficar visível através do alojamento, em vez de parecer uma peça instalada sobre a placa.
    d: poly([...front, ...top.slice(1), ...back, ...bottom]) +
      'M382.3 177.2 C379.7 183.6 370.8 186.0 362.3 182.6 C353.9 179.2 349.1 171.2 351.7 164.8 C354.3 158.4 363.2 156.0 371.7 159.4 C380.1 162.8 384.9 170.8 382.3 177.2Z',
    evenodd: true,
    light: open(top.map((p) => add(p, [1, 2]))),
    shade: open(bottom.map((p) => add(p, [0, -2]))),
    // As emendas foram desviadas do alojamento para não atravessar o rolamento cervical exposto.
    seams: 'M342 214Q368 220 396 214M342 188Q346 193 350 199M390 188Q394 193 397 199',
    glow: 'M348 195L370 211L392 195',
    holes: oval([372, 228], 6.4),
    bolts: [[344, 205], [394, 202], [392, 240], [356, 238]],
    c: [366, 206],
    axis: 0,
    w: 8,
  }
})()
const CHEST_PIECE: Piece = {
  slot: 'torso',
  kind: 'armor',
  from: 11,
  c: CHEST.c,
  axis: 0,
  w: CHEST.w,
  spark: [372, 228],
  draw: () => (
    <g>
      <Metal art={CHEST} kind="armor" />
      <circle cx={372} cy={228} r={4.6} fill="url(#cyber-core)" className="cyber-neon" />
      <circle cx={372} cy={228} r={6.4} fill="none" stroke="#9FB6CC" strokeWidth={0.6} />
    </g>
  ),
}

// Componente desenhado à mão, com o degrau em que cai e como deita no chão (c, axis, w, como em Piece).
const gadget = (slot: string, from: number, c: Pt, axis: number, w: number, draw: (n: number) => ReactNode, spark?: Pt): Piece => ({ slot, kind: 'frame', from, c, axis, w, spark, draw })

// Par hidráulico pela cúbica c: a linha de pressão em malha de aço e a de retorno em borracha, lado a lado.
const hydraulicLines = (slot: string, c: Pt[], from: number, far = false): Piece => {
  const line = samples(10).map((t) => at(c, t))
  return gadget(slot, from, at(c, 0.5), angleOf(c[0], c[3]), 2, () => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={far ? 0.55 : 1}>
      {([[0.8, '#97A8B5', 1.2], [-0.8, '#2B343C', 1.05]] as const).map(([off, tone, width]) => {
        const d = open(offsetLine(line, off))
        return (
          <g key={off}>
            <path d={d} stroke="#05080B" strokeWidth={width + 1} />
            <path d={d} stroke={tone} strokeWidth={width} />
            {off > 0 && <path d={d} stroke="#E1EAF0" strokeWidth={width * 0.45} strokeDasharray="0.5 0.8" opacity={0.6} />}
          </g>
        )
      })}
    </g>
  ))
}

// Flange de encaixe cervical fixado ao tórax. O anel é anular: o centro permanece transparente para
// mostrar o CERVICAL_ROOT_GIMBAL que está alojado atrás das costelas e da armadura peitoral.
const CERVICAL_SOCKET_FLANGE = gadget('torso', 20, [369, 172], 22, 21, () => (
  <g transform="translate(369 172) rotate(22)" strokeLinecap="round" strokeLinejoin="round">
    <path
      d="M20.5 0 C20.5 8.3 11.3 15 0 15 C-11.3 15 -20.5 8.3 -20.5 0 C-20.5 -8.3 -11.3 -15 0 -15 C11.3 -15 20.5 -8.3 20.5 0Z M14.3 -0.2 C14.3 6.7 6.9 12.3 -2.2 12.3 C-11.3 12.3 -18.7 6.7 -18.7 -0.2 C-18.7 -7.1 -11.3 -12.7 -2.2 -12.7 C6.9 -12.7 14.3 -7.1 14.3 -0.2Z"
      fill="#14222D" fillRule="evenodd" stroke="#050A10" strokeWidth={1.8}
    />
    <path d="M20.5 0 C20.5 8.3 11.3 15 0 15 C-11.3 15 -20.5 8.3 -20.5 0 C-20.5 -8.3 -11.3 -15 0 -15 C11.3 -15 20.5 -8.3 20.5 0Z" fill="none" stroke="#91A5B3" strokeWidth={1.0} />
    <path d="M14.3 -0.2 C14.3 6.7 6.9 12.3 -2.2 12.3 C-11.3 12.3 -18.7 6.7 -18.7 -0.2 C-18.7 -7.1 -11.3 -12.7 -2.2 -12.7 C6.9 -12.7 14.3 -7.1 14.3 -0.2Z" fill="none" stroke="#B6C6D0" strokeWidth={0.85} />
    <path d="M-14.5 -7.8Q-11.0 -13.0 -4.8 -14.2M8.0 13.0Q15.0 11.0 17.5 4.5" fill="none" stroke="#D6E4EB" strokeWidth={0.7} opacity={0.85} />
    {[
      [-13.2, -8.0], [13.2, -8.0], [-13.2, 8.0], [13.2, 8.0],
    ].map(([x, y], k) => (
      <g key={k}>
        <circle cx={x} cy={y} r={1.75} fill="#0B141D" stroke="#03080D" strokeWidth={0.55} />
        <circle cx={x} cy={y} r={1.05} fill="#AABAC5" stroke="#273A47" strokeWidth={0.45} />
        <path d={`M${x - 0.55} ${y}h1.1`} stroke="#344B59" strokeWidth={0.45} />
      </g>
    ))}
    <path d="M-20 -2.8L-22.2 -1L-21 3.8L-18.5 2.6M18.5 -2.6L21 -3.8L22.2 1L20 2.8" fill="#263946" stroke="#050A10" strokeWidth={0.8} />
    <path d="M-18.5 -2.2L-20 -0.9M18.5 2.2L20 0.9" stroke="#B7C7D1" strokeWidth={0.6} />
  </g>
), [369, 172])
// Anca: placa que acompanha a curva da garupa, com as venezianas rentes por onde sai o escape da turbina.
const RUMP: Plate = (() => {
  const curve = samples(8).map((t) => add(at(curveOf(TORSO, 2), t), [1.5, 0]))
  return {
    d: poly([...curve, [516, 236], [512, 196], [514, 164]]),
    holes: [176, 180.5, 185, 189.5].map((y) => `M518 ${y}h8.5l1.6 2.2h-8.5Z`).join(''),
    light: open(curve.slice(0, 5).map((p) => add(p, [-1.6, 0]))),
    seams: 'M524 172Q534 200 526 232',
    glow: 'M520 186Q528 200 522 216',
    bolts: [[518, 176], [518, 222]],
    c: [530, 200],
    axis: 90,
    w: 8,
  }
})()

// Flanco em três fileiras desencontradas, de baixo para cima e de trás para a frente, para cada placa encavalar na de
// trás e na de baixo; a do meio leva a faixa de neon que corre o corpo.
const ROWS: [number, number, number[], number, number][] = [
  [0.62, 0.92, [390, 428, 466, 504, 534], 8, -1],
  [0.3, 0.66, [396, 434, 472, 510, 536], 9, 0.5],
  [0, 0.36, [384, 420, 458, 496, 532], 10, -1],
]
const FLANK = ROWS.flatMap(([v0, v1, xs, from, glow]) => xs.slice(1).map((x1, i) => ({ x0: xs[i], x1, v0, v1, from, glow, i })).reverse()
  .map(({ x0, x1, v0, v1, from, glow, i }) => {
    const art = patch(x0, x1, v0, v1, glow < 0 ? undefined : glow)
    return part('torso', 'armor', art, from, false, i % 2 === 0 ? art.c : undefined)
  }))
// Degrau em que cai cada fileira do flanco. Até lá o que ela tapa não aparece por fresta nenhuma, nem com o corpo
// andando: a turbina e o circuito dela (de baixo), os motores (do meio) e o giroscópio (de cima) só animam depois.
const [LOW_FLANK, MID_FLANK, HIGH_FLANK] = ROWS.map((row) => row[3])
const BELLY = [504, 482, 460, 438, 416, 394, 372].map((x, i) => {
  const art = patch(x, x + 24, 0.84, 1, undefined, 3)
  return part('torso', 'armor', art, 7, false, i % 3 === 1 ? art.c : undefined)
})
// Barbatanas do dorso, maiores no meio, com a base escondida sob as placas: as de trás caem antes.
const FRONT_FINS = 9
const FINS = samples(7).map((u, i) => {
  const x = 374 + u * 132
  const size = 10 + 9 * Math.sin(Math.PI * (0.15 + u * 0.7))
  return part('back', 'armor', fin([x - 8, yAt(HULL_TOP, x - 8) + 5], [x + 8, yAt(HULL_TOP, x + 8) + 5], [x + 12, yAt(HULL_TOP, x) - size]), i >= 4 ? 6 : FRONT_FINS)
})
// Topo da crista de uma vértebra do bloco (ver block), com o mesmo meio comprimento s, meia altura h e crista.
const crestOf = ({ p, deg, s }: { p: Pt; deg: number; s: number }, h: number, crest: number, lift = 0) => add(p, turn([s * 0.15 + crest * 0.3, -h - crest * 0.8 - lift], deg))
/**
 * Alavanca da cernelha, inclinada para trás como a espinha alta da cernelha de um cavalo: gira num pino na crista da 2ª
 * vértebra torácica. O ligamento nucal (NUCHAL_TENDON) puxa a ponta para a frente com o peso da cabeça; a mola a gás de
 * tração, presa à crista da 3ª, puxa a orelha do meio para trás. As barbatanas da frente são a carenagem das duas, que
 * passariam por cima delas no desenho: só aparecem quando elas caem.
 */
const crestOfBack = (v: (typeof VERTEBRAE)[number], lift = 0) => crestOf(v, 6.5 - 2 * v.t, 9 - 5 * v.t, lift)
const WITHERS_PIVOT = crestOfBack(VERTEBRAE[1], -2.5)
const WITHERS_TIP = add(WITHERS_PIVOT, polar(8.5, -70))
const WITHERS_LUG = lerp(WITHERS_PIVOT, WITHERS_TIP, 0.7)
const WITHERS_ART: Plate = { ...slab(WITHERS_PIVOT, WITHERS_TIP, 1.9, 1.3, 0.3), holes: oval(WITHERS_PIVOT, 0.7) + oval(WITHERS_TIP, 0.55) }
const WITHERS_LEVER = gadget('back', 20, WITHERS_ART.c, WITHERS_ART.axis, WITHERS_ART.w, (n) => n >= FRONT_FINS && <Metal art={WITHERS_ART} kind="frame" />)
const SPRING_ART = piston(crestOfBack(VERTEBRAE[2], -1.5), WITHERS_LUG, 1.1)
const NUCHAL_SPRING = gadget('back', 18, SPRING_ART.c, SPRING_ART.axis, SPRING_ART.w, (n) => n >= FRONT_FINS && <Metal art={SPRING_ART} kind="frame" />, WITHERS_LUG)

// ——— Eletrônica dentro do esqueleto, entre as costelas de lá e as de cá: cada componente cai sozinho ———

// Refrigeração líquida: mangueira com camisa, núcleo de fluido translúcido e bolhas que percorrem o traçado.
// A falha começa ao atingir 25% de vida: n=15 corresponde a 75% de dano acumulado.
const COOLANT_SPEED = 24
const COOLANT_FAILURE_STEP = 15
// Da ruptura ao surto da turbina: o tempo de a câmara esquentar depois que o líquido para.
const COOLANT_DAMAGE_DURATION = 1.35
const polylineLength = (line: Pt[]) => line.slice(1).reduce((sum, p, i) => sum + dist(line[i], p), 0)
const cubicLength = (curve: Pt[]) => samples(32).slice(1).reduce((sum, t, i) => sum + dist(at(curve, i / 32), at(curve, t)), 0)
const cubicPath = (curve: Pt[]) => `M${pt(curve[0])}C${pt(curve[1])} ${pt(curve[2])} ${pt(curve[3])}`
const liquidTube = (path: string, tone: string, width: number, duration: number, count = 4, phase = 0, stopped = false, covered = false): ReactNode => {
  const bubbleR = Math.max(0.38, Math.min(0.82, width * 0.34))
  const fluidTone = stopped ? '#285567' : tone
  const flowing = !STILL && !stopped && !covered
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Camada externa escura e camisa azul-acinzentada: o fluido fica visivelmente dentro do tubo. */}
      <path d={path} stroke="#03080D" strokeWidth={width + 2.0} />
      <path d={path} stroke={stopped ? '#142A34' : '#183342'} strokeWidth={width + 0.85} />
      <path d={path} stroke={fluidTone} strokeWidth={width * 0.72} opacity={stopped ? 0.62 : 0.92} />
      <path d={path} stroke="#D7FAFF" strokeWidth={Math.max(0.24, width * 0.17)} opacity={stopped ? 0.22 : 0.72} transform="translate(-0.28 -0.32)" />
      {/* O reflexo e as bolhas param quando o circuito perde pressão, e nem correm enquanto a armadura cobre o tubo. */}
      <path d={path} stroke="#F0FDFF" strokeWidth={Math.max(0.22, width * 0.13)} strokeDasharray="0.7 4.8" opacity={stopped ? 0.14 : 0.75}>
        {flowing && <animate attributeName="stroke-dashoffset" from="0" to="-11" dur={`${duration}s`} repeatCount="indefinite" />}
      </path>
      {flowing && Array.from({ length: count }, (_, i) => (
        <g key={`coolant-bubble-${i}`}>
          <circle r={bubbleR} fill="#9BEAFF" fillOpacity={0.9} stroke="#F0FDFF" strokeWidth={Math.max(0.16, width * 0.12)} />
          <circle cx={-bubbleR * 0.28} cy={-bubbleR * 0.3} r={bubbleR * 0.24} fill="#FFFFFF" fillOpacity={0.95} stroke="none" />
          <animateMotion path={path} dur={`${duration}s`} begin={`${(-phase - i * duration / count).toFixed(3)}s`} calcMode="paced" rotate="auto" repeatCount="indefinite" />
        </g>
      ))}
    </g>
  )
}

// Instante, no tempo do documento, em que o circuito rompeu. Vem da marca do relógio comum do Dragon, não de
// um evento SMIL: a ruptura e o surto da turbina montam em pontos diferentes da árvore e o beginEvent de uma não
// chegava às animações da outra. Curado para antes da falha, a marca se apaga e a próxima falha marca um instante novo.
const useRuptureAt = (active: boolean) => useContext(ClockContext).since('coolant-rupture', active)
const at3 = (t: number) => `${t.toFixed(3)}s`

// Ruptura da linha de ida no tórax. O fluido é expelido uma única vez; depois as gotas ficam suspensas
// como resíduo do vazamento. Em movimento reduzido, o dano é mostrado diretamente no estado final.
function CoolantRupture({ active }: { active: boolean }) {
  const t0 = useRuptureAt(active)
  if (!active) return null
  return (
    <g transform="translate(477.6 174.7) rotate(18)">
      {/* Corte transversal que interrompe visualmente a mangueira, com as duas bordas metálicas expostas. */}
      <path d="M0 -3.4L0 3.4" stroke="#02070B" strokeWidth={4.6} strokeLinecap="round" />
      <path d="M-0.9 -2.6L-0.35 -1.05M0.45 1.0L1.0 2.65" stroke="#C0D0D9" strokeWidth={0.78} strokeLinecap="round" />
      <path d="M-1.5 -2.4L-0.7 -1.45M0.7 1.45L1.55 2.5" stroke="#50DDF5" strokeWidth={0.48} strokeLinecap="round" />
      {/* Pequeno clarão de pressão no instante da ruptura. */}
      <circle r={1.1} fill="#9BEAFF" opacity={STILL ? 0.72 : 0}>
        {!STILL && <animate attributeName="r" values="0.5;2.8;1.8" dur="0.55s" begin={at3(t0)} fill="freeze" />}
        {!STILL && <animate attributeName="opacity" values="0;0.95;0.35" dur="0.85s" begin={at3(t0)} fill="freeze" />}
      </circle>
      {STILL ? (
        <g fill="#8FEAFF" stroke="#E9FCFF" strokeWidth={0.28}>
          <circle cx={-3.5} cy={-4.5} r={0.72} />
          <circle cx={2.7} cy={-5.2} r={0.58} />
          <circle cx={4.1} cy={-1.4} r={0.48} />
          <circle cx={-2.8} cy={3.8} r={0.52} />
        </g>
      ) : (
        <g fill="#8FEAFF" stroke="#E9FCFF" strokeWidth={0.28}>
          {[
            { path: 'M0 0Q-2.8 -2.8 -3.5 -5.0', delay: 0.04 },
            { path: 'M0 0Q2.3 -3.8 2.7 -5.7', delay: 0.1 },
            { path: 'M0 0Q4.2 -2.0 4.6 -1.2', delay: 0.16 },
            { path: 'M0 0Q-2.3 2.0 -2.8 4.1', delay: 0.22 },
          ].map((drop, i) => (
            <circle key={i} r={i % 2 ? 0.55 : 0.72} opacity={0}>
              <animateMotion path={drop.path} dur="0.9s" begin={at3(t0 + drop.delay)} fill="freeze" />
              <animate attributeName="opacity" values="0;0.95;0.48" dur="0.9s" begin={at3(t0 + drop.delay)} fill="freeze" />
            </circle>
          ))}
        </g>
      )}
    </g>
  )
}
// Engrenagem de oito dentes, no eixo dos motores.
const gear = (c: Pt, r: number) => poly(Array.from({ length: 16 }, (_, k) => add(c, polar(k % 2 ? r * 0.72 : r, k * 22.5))))
const COPPER = '#C8742E'

/**
 * Carga da bateria e das células auxiliares: a turbina a mantém cheia; em surto (degrau 15) o alternador falha e os picos
 * a gastam; sem chama (FLAMEOUT) ela segura sozinha o que resta.
 */
const chargeOf = (n: number) => (n < COOLANT_FAILURE_STEP ? 1 : n < FLAMEOUT ? 0.55 : 0.2)
// Bateria de partida e de picos, de três células com a carga em cada janela: verde, amarela e vermelha.
const BATTERY = gadget('torso', SLUMP, [473, 211], 0, 10, (n) => {
  const charge = chargeOf(n)
  const color = charge > 0.6 ? '#7CFF6A' : charge > 0.3 ? '#E8C23A' : '#FF3B3B'
  return (
    <g>
      <rect x={458.5} y={199} width={6} height={3} fill="#D83A2E" stroke="#05080B" strokeWidth={0.6} />
      <rect x={480.5} y={199} width={6} height={3} fill="#2A2F36" stroke="#05080B" strokeWidth={0.6} />
      <rect x={452} y={201.5} width={42} height={20} rx={2.5} fill="#1C2A22" stroke="#05080B" strokeWidth={1.4} />
      <path d="M453.5 205H492.5" stroke="#E8B320" strokeWidth={2.2} />
      <path d="M466 206.5V221M480 206.5V221" stroke="#05080B" strokeWidth={0.8} />
      <path d="M454 203H492" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.3} />
      <path d="M458 200.8V198.8H465V200.8M480 200.8V198.8H487V200.8" fill="none" stroke="#B9C7D2" strokeWidth={0.8} />
      <path d="M454 205.8H492M454 220.2H492" stroke="#536B5D" strokeWidth={0.6} />
      {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M${454.5 + k * 7.3} 202.5v-0.8M${454.5 + k * 7.3} 220.7v0.7`} stroke="#A8B5BE" strokeWidth={0.55} />)}
      {[0, 1, 2].map((k) => <rect key={k} x={455 + k * 14} y={209} width={8} height={10} rx={1} fill="#05080B" />)}
      <g className="cyber-neon" fill={color}>
        {[0, 1, 2].map((k) => <rect key={k} x={456 + k * 14} y={210 + 8 * (1 - charge)} width={6} height={Math.max(0.6, 8 * charge)} />)}
      </g>
      <path d="M455 221H491" stroke="#A7B4BD" strokeWidth={0.6} />
      <text x={473} y={208.2} textAnchor="middle" fontSize={2.35} letterSpacing={0.4} fill="#BFD0C4">HV-03</text>
    </g>
  )
}, [473, 210])

/**
 * Controlador reserva (ECU-B) do principal (ECU-A, no crânio), numa caixa vedada de alumínio fundido: aletas de
 * dissipação na tampa, leds de estado atrás de um visor, coxins de borracha nos cantos contra a vibração da passada e,
 * embaixo, os conectores circulares rosqueados: o das fibras de dados, o dos sinais e o da alimentação (ECU_PLUGS).
 */
const ECU_PLUGS = [458, 466, 486]
const BOARD = gadget('torso', 13, [472, 168], 0, 11, () => (
  <g>
    {[[451.5, 156.5], [492.5, 156.5], [451.5, 179.5], [492.5, 179.5]].map(([x, y]) => (
      <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r={2.3} fill="#141A20" stroke="#05080B" strokeWidth={0.6} />
        <circle cx={x} cy={y} r={0.8} fill="#C9D5DE" stroke="#05080B" strokeWidth={0.3} />
      </g>
    ))}
    <rect x={451} y={156} width={42} height={24} rx={2.5} fill="url(#cyber-frame)" stroke="#05080B" strokeWidth={1.3} />
    <path d={Array.from({ length: 6 }, (_, k) => `M455 ${159.5 + k * 3}H477`).join('')} stroke="#141A20" strokeWidth={1.3} />
    <path d={Array.from({ length: 6 }, (_, k) => `M455 ${158.6 + k * 3}H477`).join('')} stroke="#FFFFFF" strokeWidth={0.45} opacity={0.45} />
    <rect x={480} y={158.5} width={10} height={8.5} rx={1} fill="#05080B" stroke="#3A444E" strokeWidth={0.5} />
    <g className="cyber-neon">
      <circle cx={482.8} cy={161.2} r={1.1} fill="#7CFF6A" />
      <circle cx={487.2} cy={161.2} r={1.1} fill="#FF3B3B" />
      <circle cx={482.8} cy={164.6} r={0.8} fill="#E8C23A" />
    </g>
    <text x={485} y={174} textAnchor="middle" fontSize={2.6} letterSpacing={0.45} fill="#D4E3ED">ECU-B</text>
    {ECU_PLUGS.map((x) => (
      <g key={x}>
        <rect x={x - 2.6} y={179.4} width={5.2} height={3.4} rx={0.8} fill="#3A444E" stroke="#05080B" strokeWidth={0.6} />
        <path d={[-1.6, -0.5, 0.6, 1.7].map((dx) => `M${x + dx} 180.2v1.8`).join('')} stroke="#8E9AA6" strokeWidth={0.35} />
      </g>
    ))}
  </g>
), [472, 168])

// Capacitores do barramento em latas vedadas: dois terminais de parafuso na tampa, a válvula de alívio entre eles, e
// a lata assentada num pé de borracha, para a vibração não trincar as ligações. O cabo de cada um desce por trás dela.
const CAPACITORS = ([[414, 15, 12], [422.5, 12, 15], [431, 14, 13]] as const).map(([x, h, from]) => gadget('torso', from, [x, 186 - h / 2], 90, 3.5, () => (
  <g>
    <path d={`M${x - 2.2} ${184.6 - h}Q${x - 5} ${184 - h} ${x - 4.4} ${190 - h}`} fill="none" stroke="#05080B" strokeWidth={1.6} strokeLinecap="round" />
    <path d={`M${x - 2.2} ${184.6 - h}Q${x - 5} ${184 - h} ${x - 4.4} ${190 - h}`} fill="none" stroke="#D83A2E" strokeWidth={0.8} strokeLinecap="round" />
    <path d={`M${x - 4.6} 189.4L${x - 3.6} 186H${x + 3.6}L${x + 4.6} 189.4Z`} fill="#141A20" stroke="#05080B" strokeWidth={0.6} strokeLinejoin="round" />
    <rect x={x - 3.5} y={186 - h} width={7} height={h} rx={1} fill="#2B4FA8" stroke="#05080B" strokeWidth={0.9} />
    <rect x={x + 1} y={187 - h} width={1.5} height={h - 2} fill="#9CB4E8" opacity={0.8} />
    <ellipse cx={x} cy={186 - h} rx={3.5} ry={1.2} fill="#C9D5DE" stroke="#05080B" strokeWidth={0.6} />
    <path d={`M${x - 0.7} ${186 - h}h1.4M${x} ${185.3 - h}v1.4`} stroke="#5E6A75" strokeWidth={0.45} />
    {[-2.2, 2.2].map((dx) => <rect key={dx} x={x + dx - 0.75} y={184.2 - h} width={1.5} height={1.5} rx={0.3} fill="#C9D5DE" stroke="#05080B" strokeWidth={0.4} />)}
  </g>
), [x, 186 - h]))

// Motor elétrico deitado: carcaça cromada com as janelas mostrando o enrolamento de cobre, a tampa, o eixo e a
// engrenagem, e os fios de alimentação.
const motor = (c: Pt, from: number, spark?: Pt) => gadget('torso', from, c, 0, 6.5, (n) => {
  const [x, y] = c
  return (
    <g>
      <rect x={x + 9} y={y - 1.2} width={5} height={2.4} fill="#C9D5DE" stroke="#05080B" strokeWidth={0.5} />
      <path d={gear([x + 15, y], 3.6)} fill="#8E9AA6" stroke="#05080B" strokeWidth={0.6} />
      <path d={`M${x - 11} ${y + 3}Q${x - 16} ${y + 6} ${x - 15} ${y + 10}M${x - 11} ${y + 1}Q${x - 18} ${y + 3} ${x - 18} ${y + 9}`} fill="none" stroke="#D83A2E" strokeWidth={1} />
      <rect x={x - 11} y={y - 6.5} width={21} height={13} rx={3} fill="url(#cyber-frame)" stroke="#141A20" strokeWidth={1.2} />
      <path d={[-6, -3, 0, 3].map((dx) => `M${x + dx} ${y - 4}v8`).join('')} stroke="#05080B" strokeWidth={2.2} />
      <path d={[-6, -3, 0, 3].map((dx) => `M${x + dx} ${y - 3.4}v6.8`).join('')} stroke={COPPER} strokeWidth={1.3} />
      <rect x={x - 12.5} y={y - 5} width={3.2} height={10} rx={1} fill="#3A444E" stroke="#05080B" strokeWidth={0.6} />
      <path d={`M${x - 8} ${y - 5.7}H${x + 7}`} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.6} />
      {[-4.5, -1.5, 1.5, 4.5].map((dy) => <path key={dy} d={`M${x - 8} ${y + dy}h15`} stroke="#24313B" strokeWidth={0.55} opacity={0.8} />)}
      {/* Compressor radial integrado ao motor: carcaça fixa e rotor independente em rotação. */}
      <circle cx={x + 8} cy={y} r={4.45} fill="#0B141D" stroke="#05080B" strokeWidth={0.9} />
      <circle cx={x + 8} cy={y} r={3.85} fill="#263744" stroke="#A8B7C3" strokeWidth={0.6} />
      <g transform={`translate(${x + 8} ${y})`}>
        <g>
          {Array.from({ length: 8 }, (_, k) => (
            <g key={k} transform={`rotate(${k * 45})`}>
              <path d="M0 -1.05Q2.1 -4.2 3.05 -1.0Q1.8 -0.15 0 -1.05Z" fill={k % 2 ? "#5BCFE7" : "#C4D1DA"} stroke="#111B24" strokeWidth={0.35} />
            </g>
          ))}
          {!STILL && n >= MID_FLANK && <animateTransform attributeName="transform" type="rotate" values="0;360" dur="1.35s" repeatCount="indefinite" />}
        </g>
        <circle r={1.45} fill="#101820" stroke="#D7E1E8" strokeWidth={0.65} />
        <circle r={0.58} fill="#72E9FF" className="cyber-neon" />
      </g>
      {[-8, 7].flatMap((dx) => [-4.2, 4.2].map((dy) => <circle key={`${dx}-${dy}`} cx={x + dx} cy={y + dy} r={0.65} fill="#D5DEE5" stroke="#101820" strokeWidth={0.35} />))}
    </g>
  )
}, spark)

// Bomba hidráulica dos pistões da frente, sob o reservatório cromado com o visor do óleo: o motor de cima a gira por um
// par de engrenagens cônicas (a caixa entre a engrenagem dele e a tampa). Pela linha de baixo a pressão vai ao
// distribuidor; pela de cima o retorno volta ao reservatório.
const PUMP = gadget('torso', PRESSURE_LOSS, [403, 226], 90, 6, () => (
  <g>
    <path d="M436 225.8C434 219.5 421 216.5 414.6 218.8" fill="none" stroke="#05080B" strokeWidth={2.6} strokeLinecap="round" />
    <path d="M436 225.8C434 219.5 421 216.5 414.6 218.8" fill="none" stroke="#2B343C" strokeWidth={1.4} strokeLinecap="round" />
    <path d="M409 231Q420 236 430 229" fill="none" stroke="#05080B" strokeWidth={3.6} strokeLinecap="round" />
    <path d="M409 231Q420 236 430 229" fill="none" stroke="#5E6A75" strokeWidth={2.2} strokeLinecap="round" />
    <path d="M400.6 213.2L401.6 206.6H408.4L409.4 213.2Z" fill="#2B3946" stroke="#05080B" strokeWidth={0.8} strokeLinejoin="round" />
    <path d="M405 207.4V212.8" stroke="#B9C7D2" strokeWidth={1.1} />
    <path d="M402.4 208.2H407.6" stroke="#D5E0E7" strokeWidth={0.45} opacity={0.7} />
    <rect x={398.5} y={213} width={9} height={3.2} rx={1} fill="#3A444E" stroke="#05080B" strokeWidth={0.6} />
    <rect x={397} y={216} width={12} height={21} rx={3} fill="url(#cyber-frame)" stroke="#141A20" strokeWidth={1.2} />
    <path d="M397.6 220H408.4M397.6 233H408.4" stroke="#141A20" strokeWidth={0.8} />
    <path d="M398 218.5H408M398 235H408" stroke="#E2E9EE" strokeWidth={0.55} opacity={0.55} />
    <rect x={400.2} y={221.5} width={3.4} height={10} rx={1} fill="#05080B" />
    <rect x={400.2} y={225} width={3.4} height={6.5} rx={1} fill={HOT} opacity={0.85} />
    <path d="M405.2 222.5v7M406.5 222.5v7" stroke="#202A33" strokeWidth={0.6} />
    <circle cx={411.8} cy={217.5} r={3.1} fill="#101820" stroke="#05080B" strokeWidth={0.75} />
    <circle cx={411.8} cy={217.5} r={2.35} fill="#B8C6CF" stroke="#687784" strokeWidth={0.45} />
    <path d="M411.8 217.5l1.25 -1.15" stroke="#D83A2E" strokeWidth={0.65} strokeLinecap="round" />
    <circle cx={411.8} cy={217.5} r={0.45} fill="#111820" />
    <path d="M409.4 213.8L407.7 211.8M414.2 218.5L416.4 219.7" stroke="#B9C5CF" strokeWidth={0.85} />
  </g>
), [403, 226])

// Bobina toroidal de cobre, com o enrolamento em volta do anel e os dois terminais.
const COIL_C: Pt = [388, 183]
const WINDING = Array.from({ length: 22 }, (_, k) => {
  const a = (k * Math.PI * 2) / 22
  return `M${num(COIL_C[0] + 4 * Math.cos(a))} ${num(COIL_C[1] + 2.2 * Math.sin(a))}L${num(COIL_C[0] + 9.6 * Math.cos(a))} ${num(COIL_C[1] + 5.2 * Math.sin(a))}`
}).join('')
const COIL = gadget('torso', 17, COIL_C, 0, 5, () => (
  <g>
    <path d={`M${COIL_C[0] - 6} ${COIL_C[1] - 3}Q${COIL_C[0] - 10} ${COIL_C[1] - 10} ${COIL_C[0] - 6} ${COIL_C[1] - 12}M${COIL_C[0] + 6} ${COIL_C[1] - 3}Q${COIL_C[0] + 10} ${COIL_C[1] - 10} ${COIL_C[0] + 7} ${COIL_C[1] - 12}`} fill="none" stroke={COPPER} strokeWidth={0.9} />
    <ellipse cx={COIL_C[0]} cy={COIL_C[1]} rx={10} ry={5.6} fill="#7A3E14" stroke="#05080B" strokeWidth={1} />
    <path d={WINDING} stroke="#E09A50" strokeWidth={0.9} />
    <ellipse cx={COIL_C[0]} cy={COIL_C[1]} rx={4} ry={2.2} fill="#05080B" />
  </g>
), COIL_C)

// Chicote: os fios finos dos conectores do controlador até a turbina e a bateria, presos por uma braçadeira.
const WIRES: [string, string][] = [['M464.9 182.8Q452 189 446 192', '#3A8CFF'], ['M466 182.8Q456 190 448 196', '#E8C23A'], ['M467.1 182.8Q466 192 466 201', '#4AC26A'], ['M486 182.8Q490 192 488 201', '#D83A2E']]
const HARNESS = gadget('torso', 14, [466, 190], 90, 2, () => (
  <g fill="none" strokeLinecap="round">
    {WIRES.map(([d]) => <path key={d} d={d} stroke="#05080B" strokeWidth={2} />)}
    {WIRES.map(([d, color]) => <path key={d} d={d} stroke={color} strokeWidth={1.1} />)}
    <path d="M457.5 186.6L467 187.6" stroke="#14181C" strokeWidth={2.2} />
  </g>
), [460, 186])

// ——— Sistemas internos de alta densidade: distribuição, refrigeração e transmissão ———
// Estes módulos ficam ENTRE as costelas e não alteram nenhuma peça da carapaça exterior.

// Regulador trifásico: barramento cerâmico, cinco dissipadores, trilhas e conectores de potência.
const REGULATOR = gadget('torso', 17, [452, 188], 0, 9, () => (
  <g>
    <path d="M439 183.5L463.5 183.5L466 186V194.5L463.5 197H439Z" fill="#070C12" stroke="#020407" strokeWidth={1.1} />
    <path d="M440.5 184.8H463L464.5 186.5V193.8L462.8 195.5H440.5Z" fill="#263746" stroke="#8293A2" strokeWidth={0.55} />
    {Array.from({ length: 5 }, (_, k) => (
      <g key={k}>
        <path d={`M${443 + k * 3.6} 183.8v-2.2`} stroke="#05080B" strokeWidth={1.9} />
        <path d={`M${443 + k * 3.6} 183.8v-2.2`} stroke="#B9C7D2" strokeWidth={0.7} />
      </g>
    ))}
    <rect x={442} y={187} width={8} height={5.5} rx={0.7} fill="#101820" stroke="#05080B" strokeWidth={0.55} />
    <path d="M443.2 188.4h2.1l1.1 1.1h2.2M443.2 190.8h1.8" fill="none" stroke="#D4A64C" strokeWidth={0.55} />
    <rect x={453} y={186.5} width={8.2} height={6.2} rx={0.5} fill="#101820" stroke="#05080B" strokeWidth={0.55} />
    <path d="M454.5 188h5.2M454.5 189.8h3.6M454.5 191.5h4.5" stroke="#4CB5C7" strokeWidth={0.55} />
    <circle className="cyber-neon" cx={462.2} cy={186.4} r={0.9} fill="#7CFF6A" />
    <circle cx={462.2} cy={193.3} r={0.75} fill="#E8C23A" />
    <path d="M439.8 196.2h4v2.2h-4zM461.5 196.2h4v2.2h-4z" fill="#8E9AA6" stroke="#05080B" strokeWidth={0.5} />
    <text x={452.4} y={196.1} textAnchor="middle" fontSize={2.6} letterSpacing={0.45} fill="#D4E3ED">TRI-09</text>
  </g>
), [452, 190])

// Banco de fusíveis: quatro cartuchos removíveis, cada um com janela e terminais separados.
const FUSE_BANK = gadget('torso', 18, [493, 190], 90, 6, () => (
  <g>
    <path d="M484 182.5L503 182.5L505 184.5V197L503 199H484L482 197V184.5Z" fill="#080D13" stroke="#020407" strokeWidth={1} />
    <rect x={484} y={184} width={18} height={13} rx={1.1} fill="#303E4B" stroke="#AAB8C4" strokeWidth={0.55} />
    {['#53D8E8', '#E8C23A', '#E17A40', '#53D8E8'].map((color, k) => (
      <g key={k}>
        <rect x={485.2 + k * 4.05} y={186} width={3} height={8.2} rx={0.7} fill="#0A1016" stroke="#05080B" strokeWidth={0.4} />
        <rect x={485.8 + k * 4.05} y={187} width={1.8} height={6.2} rx={0.45} fill={color} opacity={0.82} className={k === 0 || k === 3 ? 'cyber-neon' : undefined} />
        <path d={`M${486.7 + k * 4.05} 184v-1.8M${486.7 + k * 4.05} 194.5v2.3`} stroke="#D4DEE6" strokeWidth={0.55} />
      </g>
    ))}
    <path d="M482.5 181.7h22M482.5 199.4h22" stroke="#C1CCD5" strokeWidth={0.75} />
    <circle cx={484} cy={183.8} r={0.75} fill="#D4A64C" />
    <circle cx={503} cy={183.8} r={0.75} fill="#D4A64C" />
  </g>
), [493, 191])

// Trocador térmico da turbina: duas mangueiras curtas tiram o calor do mancal e da camisa da câmara.
// As bolhas percorrem os dois ramos em sentidos opostos, mantendo visível a circulação mesmo entre as costelas.
const COOLANT_CORE_SUPPLY = 'M414 190C404 193 402 203 408 211C414 219 424 222 431 220C441 217 446 210 451 202C456 194 463 194 470 198'
const COOLANT_CORE_RETURN = 'M461 191C452 195 448 204 442 211C436 218 425 221 416 216C406 211 400 199 403 191C405 185 412 182 418 186'
const COOLANT_LOOP = gadget('back', 20, [432, 207], 0, 22, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  return (
  <g>
    {liquidTube(COOLANT_CORE_SUPPLY, '#45D4F0', 1.7, 3.6, 4, 0, stopped, n < LOW_FLANK)}
    {liquidTube(COOLANT_CORE_RETURN, '#37AFCF', 1.55, 3.9, 4, 0.35, stopped, n < LOW_FLANK)}
    {[[414,190],[470,198],[418,186],[461,191],[431,220]].map(([x,y], k) => (
      <g key={k} transform={`translate(${x} ${y})`}>
        <circle r={1.85} fill="#111B24" stroke="#05080B" strokeWidth={0.65} />
        <circle r={0.95} fill={k % 2 ? '#B6C4CF' : '#55D2E7'} stroke="#293846" strokeWidth={0.3} />
        <path d="M-0.55 -0.1h1.1" stroke="#FFFFFF" strokeWidth={0.3} opacity={0.7} />
      </g>
    ))}
  </g>
  )
}, [432, 204])

// Circuito principal do tórax: ida pelo corredor dorsal e retorno pelo canal ventral,
// sempre atrás das costelas frontais. A curva de retorno fecha o circuito dentro da última costela.
const NECK_COOLANT_TO_TORSO: Pt = [364.2, 176.5]
const NECK_RETURN_TO_TORSO: Pt = [362.7, 180.2]
const COOLANT_THORAX_SUPPLY_CURVE: Pt[] = [NECK_COOLANT_TO_TORSO, [380, 164], [482, 169], [510, 184]]
const COOLANT_THORAX_RETURN_CURVE: Pt[] = [[510, 202], [496, 222], [389, 211], NECK_RETURN_TO_TORSO]
const COOLANT_REAR_BRIDGE_CURVE: Pt[] = [[510, 184], [517, 188], [517, 198], [510, 202]]
const COOLANT_THORAX_SUPPLY = cubicPath(COOLANT_THORAX_SUPPLY_CURVE)
const COOLANT_THORAX_RETURN = cubicPath(COOLANT_THORAX_RETURN_CURVE)
const COOLANT_REAR_BRIDGE = cubicPath(COOLANT_REAR_BRIDGE_CURVE)
const COOLANT_THORAX_SUPPLY_LENGTH = cubicLength(COOLANT_THORAX_SUPPLY_CURVE)
const COOLANT_THORAX_RETURN_LENGTH = cubicLength(COOLANT_THORAX_RETURN_CURVE)
const COOLANT_REAR_BRIDGE_LENGTH = cubicLength(COOLANT_REAR_BRIDGE_CURVE)
const THORAX_COOLANT = gadget('back', 20, [439, 191], 0, 3.2, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  return (
  <g>
    {liquidTube(COOLANT_THORAX_SUPPLY, '#48D7F1', 1.55, COOLANT_THORAX_SUPPLY_LENGTH / COOLANT_SPEED, 5, (HEAD_COOLANT_SUPPLY_LENGTH + NECK_COOLANT_SUPPLY_LENGTH) / COOLANT_SPEED, stopped, n < LOW_FLANK)}
    {liquidTube(COOLANT_REAR_BRIDGE, '#3BC5E2', 1.45, COOLANT_REAR_BRIDGE_LENGTH / COOLANT_SPEED, 2, (HEAD_COOLANT_SUPPLY_LENGTH + NECK_COOLANT_SUPPLY_LENGTH + COOLANT_THORAX_SUPPLY_LENGTH) / COOLANT_SPEED, stopped, n < LOW_FLANK)}
    {liquidTube(COOLANT_THORAX_RETURN, '#299FC5', 1.45, COOLANT_THORAX_RETURN_LENGTH / COOLANT_SPEED, 5, (HEAD_COOLANT_SUPPLY_LENGTH + NECK_COOLANT_SUPPLY_LENGTH + COOLANT_THORAX_SUPPLY_LENGTH + COOLANT_REAR_BRIDGE_LENGTH) / COOLANT_SPEED, stopped, n < LOW_FLANK)}
    <CoolantRupture active={n >= COOLANT_FAILURE_STEP} />
    {[[364,176],[363,180],[510,184],[510,202]].map(([x,y], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${k < 2 ? -18 : 18})`}>
        <rect x={-1.5} y={-2.25} width={3} height={4.5} rx={0.65} fill="#253B49" stroke="#05080B" strokeWidth={0.5} />
        <path d="M-0.75 -1.2H0.75M-0.75 0H0.75M-0.75 1.2H0.75" stroke="#BBD0DC" strokeWidth={0.35} />
      </g>
    ))}
  </g>
  )
}, [439, 191])

// Chicote óptico de dados: seis fibras com bainhas independentes, saindo do conector de dados do controlador, e
// presilhas de fixação.
const FIBERS: [Pt, string][] = [[[467, 184], '#36C9EE'], [[472, 183.5], '#F0B83E'], [[477, 183], '#67D77C'], [[482, 183], '#D56C54'], [[488, 184], '#4C8FE8'], [[493, 185], '#B58BE8']]
const DATA_LOOM = gadget('torso', 15, [473, 184], 0, 2.5, () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {FIBERS.map(([[x, y], color], k) => {
      const x0 = ECU_PLUGS[0] - 1.4 + k * 0.56
      const d = `M${num(x0)} 182.8C${num(x0 + 3)} 185 ${x - 6} ${y + 0.5} ${x} ${y}`
      return (
        <g key={k}>
          <path d={d} stroke="#05080B" strokeWidth={1.7} />
          <path d={d} stroke={color} strokeWidth={0.72} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.22} opacity={0.35} transform="translate(-0.25 -0.35)" />
        </g>
      )
    })}
    {[[467,184],[481,183],[493,185]].map(([x,y], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(-12)`}>
        <rect x={-1.8} y={-1.75} width={3.6} height={3.5} rx={0.55} fill="#18232D" stroke="#AAB7C2" strokeWidth={0.45} />
        <path d="M-0.9 -0.8h1.8M-0.9 0h1.8M-0.9 0.8h1.8" stroke="#D7E1E9" strokeWidth={0.32} />
      </g>
    ))}
  </g>
), [475, 183])

/**
 * A entrada do distribuidor, na ponta de trás do bloco, depois que a bomba se solta (PRESSURE_LOSS): a linha de pressão
 * dela corre por baixo do bloco até ali, e fica o toco arrancado, com a malha de aço desfiada. No instante do golpe o
 * acumulador descarrega por ele num jato de óleo (o resto do circuito goteja dele em OilDrip).
 */
const OIL = '#E8A94A'
const OIL_PORT: Pt = [441, 233.6]
const OIL_LEAK = add(OIL_PORT, [4.6, 2.8])
const useOilAt = (active: boolean) => useContext(ClockContext).since('oil-rupture', active)
function OilRupture({ active }: { active: boolean }) {
  const t0 = useOilAt(active)
  if (!active) return null
  return (
    <g transform={`translate(${pt(OIL_PORT)})`} fill={OIL} stroke="#5A3510" strokeWidth={0.28}>
      <path d="M0 0Q3 0.6 4.6 2.8" fill="none" stroke="#05080B" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M0 0Q3 0.6 4.6 2.8" fill="none" stroke="#97A8B5" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M4.6 2.8l1.4 0.2M4.6 2.8l0.9 1.3M4.6 2.8l1.5 -0.9" fill="none" stroke="#C7D1D9" strokeWidth={0.4} strokeLinecap="round" />
      {!STILL && ['M4.6 2.8Q9 0 13 3', 'M4.6 2.8Q8 1.6 10.5 6.5', 'M4.6 2.8Q6.5 3.6 7.4 9'].map((path, i) => (
        <circle key={path} r={0.75 - i * 0.1} opacity={0}>
          <animateMotion path={path} dur="0.7s" begin={at3(t0 + i * 0.08)} fill="freeze" />
          <animate attributeName="opacity" values="0;1;0" dur="0.7s" begin={at3(t0 + i * 0.08)} fill="freeze" />
        </circle>
      ))}
    </g>
  )
}
/**
 * O óleo que sobra no circuito pingando do toco (OilRupture) até o chão, e a poça que cresce embaixo. Fica fora do
 * tronco, que na postura baixa vai inclinado: from é o toco já levado para fora dele, e as gotas caem na vertical.
 */
function OilDrip({ from: [x, y] }: { from: Pt }) {
  const t0 = useOilAt(true)
  // A poça fica na linha em que os pés pisam, um pouco abaixo de GROUND.
  const floor = GROUND + 1.2
  const fall = floor - y
  return (
    <g fill={OIL} stroke="#5A3510" strokeWidth={0.28}>
      <g transform={`translate(${num(x)} ${num(floor)})`}>
        <g>
          <ellipse rx={6} ry={1.1} fill="#6B4414" stroke="#2A1806" strokeWidth={0.3} opacity={0.9} />
          <ellipse cx={-1.2} cy={-0.3} rx={2.6} ry={0.35} fill="#F4C980" stroke="none" opacity={0.6} />
          {!STILL && <animateTransform attributeName="transform" type="scale" values="0.1 1;1 1" dur="6s" calcMode="spline" keyTimes="0;1" keySplines=".2 .6 .4 1" begin={at3(t0 + 0.4)} fill="freeze" />}
        </g>
      </g>
      {STILL ? (
        <path d={oval([x, y + fall * 0.4], 0.7)} />
      ) : [0, 0.65].map((delay) => (
        <path key={delay} d="M0 -1.4Q0.75 0 0.75 0.4A0.75 0.75 0 0 1 -0.75 0.4Q-0.75 0 0 -1.4Z" transform={`translate(${num(x)} ${num(y)})`} opacity={0}>
          <animateMotion path={`M0 0V${num(fall)}`} dur="1.3s" calcMode="spline" keyTimes="0;1" keySplines=".55 0 1 1" begin={at3(t0 + 0.5 + delay)} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;1;0" keyTimes="0;0.95;1" dur="1.3s" begin={at3(t0 + 0.5 + delay)} repeatCount="indefinite" />
        </path>
      ))}
    </g>
  )
}

// Distribuidor hidráulico das patas da frente, sob a turbina: bloco usinado e cinco válvulas, uma para cada cilindro das
// duas patas e a do acumulador.
const HYDRAULIC_MANIFOLD = gadget('torso', 17, [426, 231], 0, 12, (n) => (
  <g>
    <OilRupture active={n >= PRESSURE_LOSS} />
    <path d="M410 225.5L438 225.5L441 228V236L438 238.5H410L407.5 236V228Z" fill="#080D13" stroke="#05080B" strokeWidth={1.1} />
    <rect x={410} y={227} width={28} height={9.4} rx={1.1} fill="#394957" stroke="#B4C1CB" strokeWidth={0.55} />
    <path d="M412 228.5H436M412 235H436" stroke="#111B25" strokeWidth={0.65} />
    {Array.from({ length: 5 }, (_, k) => (
      <g key={k} transform={`translate(${413 + k * 5.1} 231.7)`}>
        <circle r={1.7} fill="#111820" stroke="#05080B" strokeWidth={0.55} />
        <circle r={0.9} fill={k === 2 ? '#E8A94A' : '#9EADB9'} />
        <path d="M-0.6 0h1.2" stroke="#273744" strokeWidth={0.45} />
        <path d="M0 -2v-2.2" stroke="#D1D9E0" strokeWidth={0.55} />
      </g>
    ))}
    <path d="M412 225.8v-2.8M420 225.8v-3.7M428 225.8v-3.2M436 225.8v-2.5" stroke="#C7D1D9" strokeWidth={1.15} />
    <path d="M412 238.2v2.2M420 238.2v3.2M428 238.2v2.8M436 238.2v2.1" stroke="#C7D1D9" strokeWidth={1.15} />
    <circle cx={409} cy={227} r={0.8} fill="#D8A34A" />
    <circle cx={439} cy={227} r={0.8} fill="#D8A34A" />
  </g>
), [426, 232])

// Acumulador ao lado do reservatório: garrafa de nitrogênio com o óleo por baixo de uma bexiga. Guarda pressão para o
// pico de cada passada, que a bomba sozinha não daria, e segura as patas por um instante se ela parar.
const ACCUMULATOR = gadget('torso', 17, [388, 223], 90, 4.5, () => (
  <g>
    <path d="M388 234.6C388 239.4 398 239.6 407.6 234.4" fill="none" stroke="#05080B" strokeWidth={2.6} strokeLinecap="round" />
    <path d="M388 234.6C388 239.4 398 239.6 407.6 234.4" fill="none" stroke="#97A8B5" strokeWidth={1.3} strokeLinecap="round" />
    <rect x={386.6} y={208.6} width={2.8} height={3} rx={0.5} fill="#3A444E" stroke="#05080B" strokeWidth={0.5} />
    <rect x={383.5} y={211.2} width={9} height={23.4} rx={4.5} fill="url(#cyber-frame)" stroke="#141A20" strokeWidth={1.1} />
    <path d="M384.6 218H391.4M384.6 228H391.4" stroke="#141A20" strokeWidth={0.6} />
    <path d="M385.2 214.5V231" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.5} />
    <rect x={386.8} y={233.8} width={2.4} height={2} fill="#B9C5CF" stroke="#05080B" strokeWidth={0.45} />
    <text x={388} y={223.6} textAnchor="middle" fontSize={1.9} letterSpacing={0.15} fill="#1A232B" transform="rotate(-90 388 223)">N₂ 210</text>
  </g>
), [388, 223])
// Linhas do distribuidor ao atuador rotativo do ombro de cá, por baixo do peito; dali o óleo desce pela pata (ver limbOf).
const FRONT_LEG_LINES = hydraulicLines('torso', [[412, 240.4], [396, 248], [366, 233], [368, 196]], 17)

// Redutor epicíclico do motor de trás: engrenagem principal, satélites e o eixo que vem do motor. Gira a bomba das patas
// de trás, montada no mesmo eixo atrás dele; daqui só se veem as duas tomadas dela no anel, pressão e retorno, que sobem
// direto ao atuador do quadril. Cada cintura tem o seu circuito: um furo numa linha não derruba as quatro patas.
const PUMP_GEARBOX = gadget('torso', 19, [491, 211], 0, 8, () => (
  <g>
    <path d={gear([490, 210], 8.2)} fill="#151E27" stroke="#05080B" strokeWidth={1} />
    <path d={gear([490, 210], 6.3)} fill="#71808D" stroke="#17212A" strokeWidth={0.65} />
    <circle cx={490} cy={210} r={3.7} fill="#273744" stroke="#D0D9E0" strokeWidth={0.7} />
    <circle cx={490} cy={210} r={1.5} fill="#0A1016" stroke="#8797A4" strokeWidth={0.55} />
    {[0, 120, 240].map((a, k) => {
      const x = 490 + 5 * Math.cos((a * Math.PI) / 180)
      const y = 210 + 5 * Math.sin((a * Math.PI) / 180)
      return <g key={k}><circle cx={x} cy={y} r={1.15} fill="#C9D5DE" stroke="#101820" strokeWidth={0.45} /><circle cx={x} cy={y} r={0.42} fill="#111820" /></g>
    })}
    <path d="M497 210H504L508 206" fill="none" stroke="#05080B" strokeWidth={3.4} strokeLinecap="round" />
    <path d="M497 210H504L508 206" fill="none" stroke="#D7E1E8" strokeWidth={1.2} strokeLinecap="round" />
    <g fill="none" strokeLinecap="round">
      <path d="M492.1 202.1L493.2 196.6M496.7 205.3L500.4 199.6" stroke="#05080B" strokeWidth={2.4} />
      <path d="M492.1 202.1L493.2 196.6" stroke="#97A8B5" strokeWidth={1.3} />
      <path d="M496.7 205.3L500.4 199.6" stroke="#2B343C" strokeWidth={1.2} />
    </g>
    {[[492.1, 202.1], [496.7, 205.3]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.25} fill="#B9C5CF" stroke="#05080B" strokeWidth={0.5} />)}
  </g>
), [491, 211])

// Barras de alimentação rígidas ligam alternador, regulador e banco de energia sem atravessar a cavidade central.
const POWER_BUS = gadget('torso', 18, [463, 229], 0, 2.2, () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M442 218C449 226 457 230 468 230H481C486 230 490 226 493 220" stroke="#05080B" strokeWidth={4.2} />
    <path d="M442 218C449 226 457 230 468 230H481C486 230 490 226 493 220" stroke="#A96C32" strokeWidth={2.5} />
    <path d="M442 218C449 226 457 230 468 230H481C486 230 490 226 493 220" stroke="#F3C27A" strokeWidth={0.55} />
    <path d="M447 221C455 234 467 236 480 234C488 233 495 227 499 218" stroke="#05080B" strokeWidth={3.2} />
    <path d="M447 221C455 234 467 236 480 234C488 233 495 227 499 218" stroke="#657C8E" strokeWidth={1.9} />
    <path d="M447 221C455 234 467 236 480 234C488 233 495 227 499 218" stroke="#B6EFFF" strokeWidth={0.55} strokeDasharray="1 2" />
    {[[447,223],[460,231],[480,234],[495,225]].map(([x,y], k) => (
      <g key={k} transform={`translate(${x} ${y})`}>
        <rect x={-1.6} y={-1.9} width={3.2} height={3.8} rx={0.6} fill="#192630" stroke="#05080B" strokeWidth={0.5} />
        <path d="M-0.7 -1h1.4M-0.7 0.2h1.4" stroke="#CBD7E0" strokeWidth={0.32} />
      </g>
    ))}
  </g>
), [463, 229])

// Oito cabos deixam de cruzar o núcleo: quatro seguem pelo flanco direito e quatro alimentam a bomba pelo lado inferior esquerdo.
const POWER_LOOM = gadget('torso', 16, [452, 216], 0, 2, () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {[
      ['M464 196C471 198 477 202 482 208S489 218 496 220', '#D76C43'],
      ['M466 197C474 199 480 204 485 210S492 219 499 221', '#E8C23A'],
      ['M468 198C477 200 483 206 488 212S495 220 502 222', '#4F91DD'],
      ['M470 199C479 202 486 207 491 214S498 221 505 223', '#6ACB78'],
      ['M405 211C406 218 410 223 416 226', '#B38BE5'],
      ['M407 212C409 219 414 224 420 227', '#E6A8CF'],
      ['M409 213C412 220 417 225 424 228', '#52C7D7'],
      ['M411 214C415 221 420 226 427 229', '#AEBBC7'],
    ].map(([d, color], k) => (
      <g key={k}>
        <path d={d} stroke="#05080B" strokeWidth={1.8} />
        <path d={d} stroke={color} strokeWidth={0.72} />
      </g>
    ))}
    {[[480,205],[490,216],[416,222],[424,228]].map(([x,y], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${k * 8 - 12})`}>
        <rect x={-1.7} y={-1.8} width={3.4} height={3.6} rx={0.55} fill="#303D48" stroke="#05080B" strokeWidth={0.55} />
        <path d="M-1 -0.8h2M-1 0.3h2" stroke="#D1DCE5" strokeWidth={0.32} />
      </g>
    ))}
  </g>
), [452, 216])

// Combustível da turbina, no dorso entre as costelas: o nitrogênio pressuriza o querosene, que desce pela linha de
// alimentação até os injetores da câmara. Cada tanque tem visor de nível, anéis de pressão e válvula superior.
const FUEL_TANKS: Piece[] = ([
  { x: 399, y: 164, color: '#55DDF5', label: 'N₂', line: 'M399 158.3C401 150 418 147 420 154.3' },
  { x: 420, y: 160, color: '#E9A34B', label: 'JP-8', line: 'M424.6 164.2C426 168 429 171 431 175' },
] as const).map(({ x, y, color, label, line }) => gadget('torso', FLAMEOUT, [x, y], -8, 5, () => (
  <g>
    <path d={line} fill="none" stroke="#05080B" strokeWidth={1.9} strokeLinecap="round" />
    <path d={line} fill="none" stroke="#9FB0BD" strokeWidth={0.8} strokeLinecap="round" />
    <g transform={`translate(${x} ${y}) rotate(-8)`}>
      <rect x={-9.5} y={-3.8} width={19} height={7.6} rx={3.6} fill="#09121A" stroke="#05080B" strokeWidth={1.05} />
      <rect x={-7.9} y={-2.65} width={15.8} height={5.3} rx={2.5} fill="url(#cyber-frame)" stroke="#9AAAB7" strokeWidth={0.45} />
      <rect x={-5.9} y={-1.05} width={11.8} height={2.1} rx={0.8} fill="#0B1720" stroke="#172A38" strokeWidth={0.35} />
      <rect x={-5.1} y={-0.62} width={10.2} height={1.25} rx={0.55} fill={color} opacity={0.85} className="cyber-neon" />
      <path d="M-7.8 -2.5v5M7.8 -2.5v5" stroke="#17232D" strokeWidth={1.1} />
      <ellipse cx={-9.2} cy={0} rx={1.7} ry={2.8} fill="#3D4D5A" stroke="#CAD5DE" strokeWidth={0.45} />
      <ellipse cx={9.2} cy={0} rx={1.7} ry={2.8} fill="#263541" stroke="#AAB9C5" strokeWidth={0.45} />
      <path d="M-2.7 -3.5v-2.2h5.4v2.2" fill="#3A444E" stroke="#05080B" strokeWidth={0.65} />
      <circle cx={0} cy={-5.7} r={1.15} fill="#D6E0E7" stroke="#111B24" strokeWidth={0.4} />
      <path d="M-4.5 3.7v1.4M4.5 3.7v1.4" stroke="#C1CDD6" strokeWidth={0.75} />
      <text x={0} y={-0.05} textAnchor="middle" dominantBaseline="middle" fontSize={1.7} letterSpacing={0.15} fill="#E5F4FB">{label}</text>
    </g>
  </g>
), [x, y]))

// Células auxiliares inferiores: dois bancos de energia segmentados sob a turbina. São a última reserva: sem a bateria
// (SLUMP) só elas mantêm acesos o olho, piscando, e os leds, fracos (cyber-drained), até a derrota.
const AUX_POWER_CELLS: Piece[] = ([
  { x: 455, y: 237, tone: '#53D8E8' },
  { x: 477, y: 237, tone: '#E8A83E' },
] as const).map(({ x, y, tone }) => gadget('torso', STEPS, [x, y], 0, 5, (n) => {
  const charge = n < SLUMP ? chargeOf(n) : 0.12
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-9 -4.2H7L9 -2.2V3.2L7 4.2H-9L-10 -2.8Z" fill="#080F16" stroke="#05080B" strokeWidth={0.9} />
      <rect x={-8.1} y={-3.25} width={15.8} height={6.5} rx={1.1} fill="#263743" stroke="#AAB9C5" strokeWidth={0.5} />
      {[-5.5, -1.7, 2.1].map((dx) => (
        <g key={dx}>
          <rect x={dx} y={-2.15} width={2.8} height={4.3} rx={0.55} fill="#0A141C" stroke="#0A0F14" strokeWidth={0.35} />
          <rect x={dx + 0.42} y={-1.6 + 1.3 * (1 - charge)} width={1.95} height={Math.max(0.35, 3.15 * charge)} rx={0.35} fill={tone} opacity={0.9} className="cyber-neon" />
        </g>
      ))}
      <path d="M-7 -3.6H6M-7 3.6H6" stroke="#D5E0E7" strokeWidth={0.45} opacity={0.65} />
      <path d="M-10 -1.8h-1.8M9 1.6h1.8" stroke="#C7D3DC" strokeWidth={1.05} />
      <circle cx={-9} cy={-2.8} r={0.7} fill="#E8B320" />
      <circle cx={8.7} cy={2.7} r={0.7} fill="#66E8FF" />
    </g>
  )
}, [x, y]))


const ELECTRONICS: Piece[] = [
  BOARD, HARNESS, ...CAPACITORS, BATTERY, COIL, PUMP,
  ...FUEL_TANKS, ...AUX_POWER_CELLS,
  motor([390, 203], 18, [390, 203]), motor([508, 212], 17, [508, 212]),
]
// Giroscópio dorsal de estabilização: ocupa o vão central acima da turbina, dentro da caixa torácica.
// O gimbal compensa inclinação/rolagem do tronco; cabos separados levam dados ao regulador e energia ao alternador.
// Esta peça entra em INTRACOSTAL_SYSTEMS e é desenhada ANTES das costelas frontais, nunca sobre elas.
const DORSAL_GYRO = gadget('torso', 18, [443.5, 171.5], 0, 7.5, (n) => {
  const active = n < FRAME_FROM ? '#5ADFF4' : '#FF8A63'
  const dim = n >= PINNED
  return (
    <g>
      {/* Conduítes curtos e protegidos, saindo por baixo do alojamento. */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M440.2 175.8C439.8 179.2 439.9 183.6 440 188" stroke="#05080B" strokeWidth={2.8} />
        <path d="M440.2 175.8C439.8 179.2 439.9 183.6 440 188" stroke="#4A8FA7" strokeWidth={1.55} />
        <path d="M440.2 175.8C439.8 179.2 439.9 183.6 440 188" stroke="#9DEEFF" strokeWidth={0.48} strokeDasharray="1.2 1.5" />
        <path d="M447 175.8C449.8 178.2 452.3 181 454 184.2" stroke="#05080B" strokeWidth={2.8} />
        <path d="M447 175.8C449.8 178.2 452.3 181 454 184.2" stroke="#A96C32" strokeWidth={1.55} />
        <path d="M447 175.8C449.8 178.2 452.3 181 454 184.2" stroke="#F4C77F" strokeWidth={0.48} strokeDasharray="1.1 1.5" />
      </g>
      {/* Sapatas aparafusadas e berço baixo: não ultrapassam o envelope da cavidade. */}
      <path d="M437.4 174.4L438.2 178.2L441 179.1L442 177.1M449.6 174.4L448.8 178.2L446 179.1L445 177.1" fill="none" stroke="#05080B" strokeWidth={2.2} strokeLinejoin="round" />
      <path d="M437.4 174.4L438.2 178.2L441 179.1M449.6 174.4L448.8 178.2L446 179.1" fill="none" stroke="#93A5B3" strokeWidth={0.8} strokeLinejoin="round" />
      <g transform="translate(443.5 171.5)">
        <path d="M-6.3 2.2L-5.2 5.8L-3.7 7H3.7L5.2 5.8L6.3 2.2Z" fill="#101A23" stroke="#05080B" strokeWidth={0.9} />
        <path d="M-4.8 4.8H4.8M-3.8 6H3.8" stroke="#778B9A" strokeWidth={0.55} />
        {/* Carcaça octogonal, compacta para caber entre o banco de capacitores e a placa de circuito. */}
        <path d="M-4.7 -5.1L-3.1 -6.5H3.1L4.7 -5.1V5.1L3.1 6.5H-3.1L-4.7 5.1Z" fill="#101923" stroke="#05080B" strokeWidth={1.05} />
        <path d="M-3.9 -4.7L-2.7 -5.7H2.7L3.9 -4.7V4.7L2.7 5.7H-2.7L-3.9 4.7Z" fill="url(#cyber-frame)" stroke="#AAB9C5" strokeWidth={0.48} />
        {/* Ranhuras de refrigeração usinadas no aro superior. */}
        <path d="M-2.2 -4.9V-3.8M0 -5.1V-3.9M2.2 -4.9V-3.8" stroke="#182630" strokeWidth={0.85} />
        <circle r={4.15} fill="#07121B" stroke="#263B4B" strokeWidth={0.7} />
        <circle r={3.65} fill="none" stroke="#A8BAC7" strokeWidth={0.62} />
        {/* Gimbal interno em rotação independente do corpo. */}
        <g>
          <circle r={3.0} fill="none" stroke={active} strokeWidth={0.82} strokeDasharray="5.2 1.2 1.1 1.2" opacity={dim ? 0.55 : 0.95} />
          <path d="M0 -2.8L0.9 -0.6L2.8 0M0 2.8L-0.9 0.6L-2.8 0" fill="none" stroke="#C8D6E0" strokeWidth={0.72} strokeLinecap="round" />
          {!STILL && n >= HIGH_FLANK && <animateTransform attributeName="transform" type="rotate" values="0;360" dur="4.2s" repeatCount="indefinite" />}
        </g>
        <g>
          <circle r={1.72} fill="#0B1822" stroke="#88A1B2" strokeWidth={0.62} />
          <circle r={1.08} fill={active} opacity={dim ? 0.45 : 0.95} className="cyber-neon" />
          <circle r={0.42} fill="#E8FFFF" opacity={dim ? 0.5 : 1} />
        </g>
        {/* Parafusos de retenção nos quatro cantos. */}
        {[-3.55, 3.55].flatMap((x) => [-3.55, 3.55].map((y) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r={0.58} fill="#253440" stroke="#05080B" strokeWidth={0.3} />
            <path d={`M${x - 0.28} ${y}h0.56`} stroke="#D4DEE6" strokeWidth={0.28} />
          </g>
        ))) }
        <text x={0} y={9.1} textAnchor="middle" fontSize={1.65} letterSpacing={0.18} fill="#C7D9E5">GYR-01</text>
      </g>
      {/* Acoplamentos nos pontos em que os cabos deixam a cavidade do giroscópio. */}
      {[[440, 188], [454, 184.2]].map(([x, y], k) => (
        <g key={k}>
          <circle cx={x} cy={y} r={1.35} fill="#111B24" stroke="#05080B" strokeWidth={0.55} />
          <circle cx={x} cy={y} r={0.62} fill={k ? '#D4A45D' : '#63DFF4'} />
        </g>
      ))}
    </g>
  )
}, [443.5, 171.5])

// Sela cardânica da raiz cervical: ancorada à coluna dorsal e instalada atrás das costelas frontais.
const CERVICAL_ROOT_GIMBAL = gadget('torso', 20, [366, 171], 0, 11, () => (
  <g>
    <path d="M350 162L357 156H374L382 163V178L374 185H357L350 179Z" fill="#101922" stroke="#03070B" strokeWidth={1.8} strokeLinejoin="round" />
    <path d="M354 164L360 159H372L378 164V177L372 182H360L354 177Z" fill="#354957" stroke="#8195A3" strokeWidth={0.9} strokeLinejoin="round" />
    <path d="M357 160L353 156M375 160L379 156M357 181L353 185M375 181L379 185" stroke="#050A0E" strokeWidth={3.6} strokeLinecap="round" />
    <path d="M357 160L353 156M375 160L379 156M357 181L353 185M375 181L379 185" stroke="#A8BAC6" strokeWidth={1.25} strokeLinecap="round" />
    <circle cx={366} cy={171} r={8.1} fill="#080F15" stroke="#B7C6D0" strokeWidth={1.35} />
    <circle cx={366} cy={171} r={5.8} fill="#263C49" stroke="#668395" strokeWidth={0.9} />
    <circle cx={366} cy={171} r={3.0} fill="#0A141B" stroke="#D2E0E7" strokeWidth={0.85} />
    <path d="M366 167.5V174.5M362.5 171H369.5" stroke="#9FB2BF" strokeWidth={0.8} />
    {[[356, 163], [376, 163], [356, 179], [376, 179]].map(([x, y], k) => (
      <g key={k}>
        <circle cx={x} cy={y} r={1.65} fill="#0C151C" stroke="#C0CDD5" strokeWidth={0.75} />
        <path d={`M${x - 0.7} ${y}h1.4`} stroke="#667E8D" strokeWidth={0.45} />
      </g>
    ))}
  </g>
), [366, 171])

// Sistemas alojados na cavidade torácica: desenhados atrás das costelas frontais, visíveis nos intervalos entre elas.
const INTRACOSTAL_SYSTEMS: Piece[] = [
  REGULATOR, FUSE_BANK, COOLANT_LOOP, THORAX_COOLANT, DATA_LOOM, POWER_BUS, POWER_LOOM,
  HYDRAULIC_MANIFOLD, ACCUMULATOR, FRONT_LEG_LINES, PUMP_GEARBOX, DORSAL_GYRO, CERVICAL_ROOT_GIMBAL,
]

// Berços escapulares externos: as bases ficam presas à superfície lateral do tórax, fora da cavidade protegida.
// A articulação do lado distante é menor e mais escura; os olhais inferiores recebem os atuadores que acompanham as asas.
const shoulderMount = (far: boolean): Piece => {
  const offset: Pt = far ? FAR_WING_OFFSET : [0, 0]
  const center = add(SHOULDER, offset)
  const anchor = add(WING_ACTUATOR_BASE, offset)
  const scale = far ? 0.78 : 1
  const ring = far ? 5.2 : 7.1
  const platePoints: Pt[] = [[-11, -7], [-7, -12], [5, -11], [12, -5], [12, 4], [5, 10], [-7, 9], [-12, 2]].map(([x, y]) => [center[0] + x * scale, center[1] + y * scale])
  return gadget('torso', 20, center, 0, 13 * scale, (n) => (
    <g>
      <path d={`M${pt(center)}L${pt(anchor)}`} stroke="#05090E" strokeWidth={6.2 * scale} strokeLinecap="round" />
      <path d={`M${pt(center)}L${pt(anchor)}`} stroke={far ? '#3A4855' : '#566A79'} strokeWidth={3.4 * scale} strokeLinecap="round" />
      <path d={`M${pt(center)}L${pt(anchor)}`} stroke={far ? '#71818D' : '#B7C6D0'} strokeWidth={0.65 * scale} strokeLinecap="round" opacity={0.8} />
      <path d={poly(platePoints)} fill={far ? '#17232D' : '#263744'} stroke="#050A0F" strokeWidth={1.5 * scale} strokeLinejoin="round" />
      <path d={poly(platePoints.map(([x, y]) => [center[0] + (x - center[0]) * 0.78, center[1] + (y - center[1]) * 0.78]))} fill="none" stroke={far ? '#4B5B68' : '#8497A5'} strokeWidth={0.75 * scale} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sy) => {
        const x = center[0] + sx * 8 * scale
        const y = center[1] + sy * 5.5 * scale
        return <g key={`${sx}-${sy}`}><circle cx={x} cy={y} r={1.1 * scale} fill="#101922" stroke="#C0CDD5" strokeWidth={0.45 * scale} /><path d={`M${x - 0.55 * scale} ${y}h${1.1 * scale}`} stroke="#667D8C" strokeWidth={0.35 * scale} /></g>
      }))}
      {/* Ida e volta do radiador: saem do corredor dorsal do tórax pela passagem de casco e entram na junta rotativa
          do pivô, que leva o líquido ao coletor da asa sem torcer as mangueiras na batida. */}
      {[{ dx: 0.8, deg: 135, tone: '#45D4F0' }, { dx: 7.2, deg: 60, tone: '#2E9FC0' }].map(({ dx, deg, tone }) => {
        const from = add(center, [dx * scale, 13 * scale])
        const to = add(center, polar(ring, deg))
        const d = `M${pt(from)}Q${pt([from[0], to[1] + 3 * scale])} ${pt(to)}`
        return (
          <g key={deg} fill="none" strokeLinecap="round">
            <path d={d} stroke="#03080D" strokeWidth={2.6 * scale} />
            <path d={d} stroke={n >= COOLANT_FAILURE_STEP ? '#285567' : tone} strokeWidth={1.4 * scale} opacity={far ? 0.6 : 1} />
          </g>
        )
      })}
      <path d={poly([[-6, 11], [9, 11], [10, 15], [-7, 15]].map(([x, y]) => add(center, [x * scale, y * scale])))} fill="#1A2731" stroke="#05080C" strokeWidth={0.8 * scale} />
      <circle cx={center[0]} cy={center[1]} r={ring + 1.6 * scale} fill="#0B141C" stroke="#05080C" strokeWidth={0.9 * scale} />
      <circle cx={center[0]} cy={center[1]} r={ring} fill="#080F15" stroke="#05080C" strokeWidth={1.1 * scale} />
      <circle cx={center[0]} cy={center[1]} r={ring * 0.78} fill="none" stroke={far ? '#687987' : '#AABBC6'} strokeWidth={1.0 * scale} />
      <circle cx={center[0]} cy={center[1]} r={ring * 0.53} fill="#111D27" stroke={far ? '#4A5D6A' : '#5F7788'} strokeWidth={0.85 * scale} />
      <circle cx={anchor[0]} cy={anchor[1]} r={3.4 * scale} fill="#101922" stroke={far ? '#667987' : '#C1CFD8'} strokeWidth={0.8 * scale} />
      <circle cx={anchor[0]} cy={anchor[1]} r={1.25 * scale} fill="#050A0F" stroke="#8DA0AD" strokeWidth={0.45 * scale} />
      {far && n >= 15 && <path d={`M${anchor[0] - 2} ${anchor[1] - 2}l4 4m0 -4l-4 4`} stroke="#D08D50" strokeWidth={0.8} opacity={0.8} />}
    </g>
  ), anchor)
}
const WING_SHOULDER_MOUNTS = [shoulderMount(true), shoulderMount(false)]

// Admissão da turbina no flanco baixo, à frente da câmara: na armadura, a tomada com as venezianas; por baixo dela, o
// bocal com a tela do filtro, que a turbina não engole pedra nem folha.
const INTAKE_AT = hullAt(414, 0.74)
const INTAKE_SCOOP = gadget('torso', 8, INTAKE_AT, 0, 6, () => (
  <g transform={`translate(${pt(INTAKE_AT)})`}>
    <path d="M-12 -5.5L-9 -7H10.5L12.5 -4.5V5L10.5 7H-9L-12 5Z" fill="url(#cyber-armor)" stroke="#070B10" strokeWidth={1.4} strokeLinejoin="round" />
    <rect x={-9} y={-4.6} width={19} height={9.4} rx={1.6} fill="#04070A" />
    {[-3, -0.6, 1.8, 4.2].map((y) => <path key={y} d={`M-8.4 ${y - 1}L9.4 ${y - 1}L9.4 ${y}L-8.4 ${y + 0.6}Z`} fill="#3A4A5A" stroke="#070B10" strokeWidth={0.4} />)}
    <path d="M-9 -6.1H9.6" stroke="#A9C4DA" strokeWidth={0.6} opacity={0.7} />
    <path d={[[-10.4, -4], [-10.4, 4], [11.4, -3.4], [11.4, 3.4]].map((p) => oval(p as Pt, 0.8)).join('')} fill="#C9D5DE" stroke="#070B10" strokeWidth={0.35} />
  </g>
), INTAKE_AT)
const INTAKE_FILTER = gadget('torso', 16, INTAKE_AT, 0, 5, () => (
  <g transform={`translate(${pt(INTAKE_AT)})`}>
    <path d="M-9 -5Q-12 0 -9 5L6 3.6Q9 0 6 -3.6Z" fill="#121A21" stroke="#05080B" strokeWidth={1.1} />
    <ellipse cx={-7.6} rx={2.6} ry={5} fill="#05080B" stroke="#8E9AA6" strokeWidth={0.7} />
    <path d="M-9.6 -3.2L-5.6 -3.2M-10 -1L-5.2 -1M-10 1.2L-5.2 1.2M-9.6 3.4L-5.6 3.4M-8.6 -4.6V4.6M-6.6 -4.6V4.6" stroke="#5E6A75" strokeWidth={0.35} />
    <path d="M-4 -4.2L-4 4.2M0 -3.9L0 3.9" stroke="#2A3540" strokeWidth={0.9} />
    <path d="M-3 -4.4Q1 -4.6 5.8 -3.4" stroke="#C9D5DE" strokeWidth={0.5} opacity={0.6} fill="none" />
  </g>
), INTAKE_AT)

// Escape da turbina: o duto, com a manta térmica enrolada (o tracejado claro), corre por dentro do tórax até a anca e
// sai rente pelas venezianas da placa dela (RUMP), longe do radiador da asa.
const EXHAUST_PATH = 'M438 178C462 170 498 166 521 184'
const EXHAUST_DUCT = gadget('back', 20, [480, 172], -10, 5, () => (
  <g fill="none" strokeLinecap="round">
    <path d={EXHAUST_PATH} stroke="#05080B" strokeWidth={7.4} />
    <path d={EXHAUST_PATH} stroke="#7E8B96" strokeWidth={5.6} />
    <path d={EXHAUST_PATH} stroke="#C8D2DA" strokeWidth={5.6} strokeDasharray="0.6 1.6" opacity={0.7} />
  </g>
))

const TORSO_PIECES: Piece[] = [
  NUCHAL_SPRING,
  WITHERS_LEVER,
  ...FINS,
  EXHAUST_DUCT,
  ...FAR_RIB_LINES.map((line, i) => part('back', 'frame', ribOf(tube(line, 3 * 0.94, 1.3), i), ribFrom(i), true)),
  ...FAR_RIB_LINES.map((line, i) => costalJoint(THORACIC[i], line, true)),
  ...ELECTRONICS,
  ...INTRACOSTAL_SYSTEMS,
  // Berços internos e tirantes: reforçam o alojamento da turbina e ancoram os feixes ao esqueleto; ficam
  // dentro da caixa torácica, atrás das costelas de cá. Cada berço amortecido vai do lado de dentro de uma costela
  // (a 3ª e a 7ª) ao anel da carcaça, e cai junto com ela.
  part('torso', 'frame', piston([403, 183], [419, 197], 2.15), 18, false, [411, 190]),
  part('torso', 'frame', piston([459, 183], [445, 197], 2.05), 16, false, [452, 190]),
  part('torso', 'frame', slab([414, 218], [405, 230], 2.5, 1.8, 0.2), 17),
  part('torso', 'frame', slab([445, 218], [456, 232], 2.5, 1.8, 0.2), 17),
  part('torso', 'frame', HOUSING, 20),
  part('torso', 'frame', piston([472, 160], [500, 226], 3), 14, false, [486, 193]),
  part('torso', 'frame', piston([396, 172], [446, 232], 3.4), 16, false, [421, 202]),
  ...RIB_LINES.map((line, i) => {
    const art = tube(line, 3, 1.3)
    return part('torso', 'frame', ribOf(art, i), ribFrom(i), false, i === 7 || i === 5 ? art.c : undefined)
  }),
  ...SPINE,
  ...RIB_LINES.map((line, i) => costalJoint(THORACIC[i], line, false)),
  part('torso', 'frame', PELVIS_BLOCK, 20),
  part('torso', 'frame', slab([370, 244], [438, 234], 3.6, 3, 0.3), 18),
  ...BELLY_BARS,
  ...CABLES,
  INTAKE_FILTER,
  ...BELLY,
  ...FLANK,
  INTAKE_SCOOP,
  part('torso', 'armor', RUMP, 9, false, [526, 200]),
  CHEST_PIECE,
  CERVICAL_SOCKET_FLANGE,
  ...WING_SHOULDER_MOUNTS,
]

// ——— Pescoço: da nuca à cernelha ———

const NECK_LINE: Pt[] = [[276, 96], [290, 128], [326, 156], [366, 172]]
const up = (t: number) => 9 + 12 * t
const down = (t: number) => 14 + 26 * t
// Os colares encavalam da cernelha para a nuca (o da frente por cima) e caem juntos.
const COLLARS = Array.from({ length: 7 }, (_, i) => {
  if (i !== 6) return band(NECK_LINE, i / 7 - 0.02, (i + 1) / 7 + 0.03, up, down)
  // O colar da raiz afina progressivamente nos últimos milímetros para entrar no flange, sem cobrir a placa peitoral.
  const blend = (t: number) => Math.min(1, Math.max(0, (t - 0.82) / 0.18))
  const rootUp = (t: number) => up(t) * (1 - 0.22 * blend(t))
  const rootDown = (t: number) => down(t) * (1 - 0.34 * blend(t))
  return band(NECK_LINE, i / 7 - 0.02, (i + 1) / 7 + 0.03, rootUp, rootDown)
}).reverse()
const NECK_HOSE = samples(12).map((t) => beside(NECK_LINE, t, down(t) * 0.55))
const NECK_LINE_UP = samples(12).map((t) => beside(NECK_LINE, t, -up(t) * 0.45))
// União rotativa de dois canais concêntricos na raiz do crânio. O estator fica no pescoço
// e o rotor acompanha o crânio; ambos partilham o eixo [272,92] depois de HEAD_FIT.
// Os dois canais têm raios locais 6.0 e 4.2, reduzidos a 4.32 e 3.024 no SVG global.
const HEAD_COOLANT_SUPPLY_CURVE: Pt[] = [[287.42, 110.49], [291.6, 106.3], [291.4, 100.1], [284, 98]]
const HEAD_COOLANT_RETURN_CURVE: Pt[] = [[279.8, 104], [277.5, 108], [279.5, 113.9], [284.4, 114.1]]
const HEAD_COOLANT_SUPPLY_PATH = cubicPath(HEAD_COOLANT_SUPPLY_CURVE)
const HEAD_COOLANT_RETURN_PATH = cubicPath(HEAD_COOLANT_RETURN_CURVE)
const HEAD_COOLANT_SUPPLY_LENGTH = cubicLength(HEAD_COOLANT_SUPPLY_CURVE)
const HEAD_COOLANT_RETURN_LENGTH = cubicLength(HEAD_COOLANT_RETURN_CURVE)
// No lado fixo, a ida entra no canal externo no topo e o retorno sai do canal interno à esquerda.
// Os conectores são cúbicas curtas e tangentes à rota cervical, evitando pontas rígidas cruzadas.
const NECK_COOLANT_SUPPLY_ROOT_CURVE: Pt[] = [[272, 87.68], [271.3, 91.2], [275.4, 93.8], beside(NECK_LINE, 0, down(0) * 0.12)]
const NECK_COOLANT_RETURN_ROOT_CURVE: Pt[] = [beside(NECK_LINE, 0, down(0) * 0.12 + 3.8), [269.1, 97.0], [267.3, 94.0], [268.976, 92]]
const neckCoolantSupplyOffset = (t: number) => down(t) * 0.12
// A separação física nominal entre as duas mangueiras é mantida em 3.8 unidades ao longo do pescoço.
const neckCoolantReturnOffset = (t: number) => neckCoolantSupplyOffset(t) + 3.8
const NECK_COOLANT_SUPPLY_POINTS = [
  ...samples(10).map((t) => at(NECK_COOLANT_SUPPLY_ROOT_CURVE, t)),
  ...samples(18).slice(1).map((t) => beside(NECK_LINE, t, neckCoolantSupplyOffset(t))),
]
const NECK_COOLANT_RETURN_POINTS = [
  ...samples(18).reverse().map((t) => beside(NECK_LINE, t, neckCoolantReturnOffset(t))),
  ...samples(10).slice(1).map((t) => at(NECK_COOLANT_RETURN_ROOT_CURVE, t)),
]
const NECK_COOLANT_SUPPLY_PATH = open(NECK_COOLANT_SUPPLY_POINTS)
const NECK_COOLANT_RETURN_PATH = open(NECK_COOLANT_RETURN_POINTS)
const NECK_COOLANT_SUPPLY_LENGTH = polylineLength(NECK_COOLANT_SUPPLY_POINTS)
const NECK_COOLANT_RETURN_LENGTH = polylineLength(NECK_COOLANT_RETURN_POINTS)
const NECK_COOLANT = gadget('neck', 20, at(NECK_LINE, 0.5), angleOf(NECK_LINE[0], NECK_LINE[3]), 3.1, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  const supplyPhase = HEAD_COOLANT_SUPPLY_LENGTH / COOLANT_SPEED
  const returnPhase = (HEAD_COOLANT_SUPPLY_LENGTH + NECK_COOLANT_SUPPLY_LENGTH + COOLANT_THORAX_SUPPLY_LENGTH + COOLANT_REAR_BRIDGE_LENGTH + COOLANT_THORAX_RETURN_LENGTH) / COOLANT_SPEED
  // A linha de fluido é desenhada primeiro. A blindagem passa por cima como uma malha aberta,
  // deixando o núcleo interno visível em vez de formar um segundo tubo preto e opaco.
  const braidBed = stopped ? '#26343D' : '#425B6A'
  const braidMetal = stopped ? '#52616A' : '#A7BBC8'
  const offsetRail = (points: Pt[], offset: number) => open(offsetLine(points, offset))
  const guarded = (points: Pt[], width: number, tone: string) => {
    const railOffset = width + 0.28
    const upperRail = offsetRail(points, railOffset)
    const lowerRail = offsetRail(points, -railOffset)
    // Segmentos diagonais alternados simulam a trama helicoidal de uma mangueira trançada.
    const weave = points.slice(1, -1).map((p, k) => {
      const i = k + 1
      const before = points[i - 1]
      const after = points[i + 1]
      const dx = after[0] - before[0]
      const dy = after[1] - before[1]
      const length = Math.max(0.001, Math.hypot(dx, dy))
      const tx = dx / length
      const ty = dy / length
      const nx = -ty
      const ny = tx
      const run = Math.min(0.9, length * 0.22)
      const cross = width * 0.94 * (i % 2 === 0 ? 1 : -1)
      const a: Pt = [p[0] - tx * run - nx * cross, p[1] - ty * run - ny * cross]
      const b: Pt = [p[0] + tx * run + nx * cross, p[1] + ty * run + ny * cross]
      return open([a, b])
    }).join('')
    return (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Guias laterais da capa, elevadas sobre o tubo flexível. */}
        <path d={upperRail} stroke="#03080D" strokeWidth={1.15} />
        <path d={lowerRail} stroke="#03080D" strokeWidth={1.15} />
        <path d={upperRail} stroke={braidBed} strokeWidth={0.82} />
        <path d={lowerRail} stroke={braidBed} strokeWidth={0.82} />
        <path d={upperRail} stroke={braidMetal} strokeWidth={0.34} opacity={stopped ? 0.58 : 0.92} />
        <path d={lowerRail} stroke={braidMetal} strokeWidth={0.34} opacity={stopped ? 0.58 : 0.92} />
        {/* A trama interrompida é intencional: o fluido permanece legível entre os elos metálicos. */}
        <path d={weave} stroke="#03080D" strokeWidth={1.12} opacity={0.95} />
        <path d={weave} stroke={stopped ? '#687A85' : '#B8C8D1'} strokeWidth={0.5} opacity={stopped ? 0.82 : 0.96} />
        <path d={upperRail} stroke={tone} strokeWidth={0.28} strokeDasharray="0.75 3.2" opacity={stopped ? 0.25 : 0.72} />
      </g>
    )
  }
  return (
    <g data-coolant-state={stopped ? 'isolated' : 'flowing'}>
      {liquidTube(NECK_COOLANT_SUPPLY_PATH, '#4ADAF2', 1.28, NECK_COOLANT_SUPPLY_LENGTH / COOLANT_SPEED, 4, supplyPhase, stopped)}
      {liquidTube(NECK_COOLANT_RETURN_PATH, '#278FB8', 1.18, NECK_COOLANT_RETURN_LENGTH / COOLANT_SPEED, 4, returnPhase, stopped)}
      {guarded(NECK_COOLANT_SUPPLY_POINTS, 1.28, '#53DDF4')}
      {guarded(NECK_COOLANT_RETURN_POINTS, 1.18, '#3AAFD0')}
    </g>
  )
}, at(NECK_LINE, 0.5))
// Barramento de dados, sob as vértebras: o cabo plano que leva os sinais da cabeça até a placa do peito, com
// os frisos dos fios lado a lado, e o módulo de relés preso nele no meio do pescoço.
const NECK_BUS = open(samples(12).map((t) => beside(NECK_LINE, t, down(t) * 0.36)))
const BUS = gadget('neck', 16, at(NECK_LINE, 0.5), angleOf(NECK_LINE[0], NECK_LINE[3]), 2, () => (
  <g fill="none">
    <path d={NECK_BUS} stroke="#05080B" strokeWidth={4.8} />
    <path d={NECK_BUS} stroke="#C3C9CF" strokeWidth={3.6} />
    <path d={NECK_BUS} stroke="#7F8891" strokeWidth={2.2} />
    <path d={NECK_BUS} stroke="#E4E8EC" strokeWidth={0.9} />
  </g>
), beside(NECK_LINE, 0.7, down(0.7) * 0.36))
const RELAY_AT = beside(NECK_LINE, 0.42, down(0.42) * 0.36)
const RELAY = gadget('neck', 17, RELAY_AT, angleOf(NECK_LINE[0], NECK_LINE[3]), 4, () => (
  <g transform={`translate(${pt(RELAY_AT)}) rotate(${num(angleOf(NECK_LINE[1], NECK_LINE[2]))})`}>
    <rect x={-7} y={-4.5} width={14} height={9} rx={1} fill="#1E5E3A" stroke="#05080B" strokeWidth={1} />
    <rect x={-5.5} y={-3} width={5} height={6} rx={0.6} fill="#2A4A9A" />
    <rect x={0.8} y={-3} width={4.4} height={4} rx={0.4} fill="#14181C" />
    <circle className="cyber-neon" cx={3} cy={2.6} r={0.9} fill="#FF3B3B" />
  </g>
), RELAY_AT)

// Três nós de telemetria montados entre os colares, seguindo a curva cervical já existente.
const NECK_SENSOR_NODES = gadget('neck', 18, beside(NECK_LINE, 0.55, down(0.55) * 0.72), angleOf(NECK_LINE[0], NECK_LINE[3]), 3, () => (
  <g>
    {[0.22, 0.52, 0.82].map((t, k) => {
      const p = beside(NECK_LINE, t, down(t) * 0.72)
      const a = angleOf(NECK_LINE[0], NECK_LINE[3])
      return (
        <g key={k} transform={`translate(${pt(p)}) rotate(${num(a)})`}>
          <rect x={-3.2} y={-2.3} width={6.4} height={4.6} rx={1.1} fill="#111C26" stroke="#AABBC8" strokeWidth={0.55} />
          <path d="M-2 -1.1H2M-2 0.9H2" stroke="#435765" strokeWidth={0.45} />
          <circle cx={0} cy={0} r={1.05} fill={k === 1 ? '#E8A34A' : '#55DDF5'} className="cyber-neon" />
          <path d="M-2.2 -2.4v-1.1M2.2 -2.4v-1.1" stroke="#D0DAE2" strokeWidth={0.5} />
        </g>
      )
    })}
  </g>
), beside(NECK_LINE, 0.55, down(0.55) * 0.72))

// Acionamentos intervertebrais: pequenos redutores ficam nos intervalos dos nove blocos cervicais.
// São peças internas separadas dos blocos ósseos; as placas COLLARS continuam sendo desenhadas por cima.
const NECK_SERVO_JOINTS: Piece[] = Array.from({ length: 8 }, (_, i) => {
  const t = (i + 1) / 9
  const center = at(NECK_LINE, t)
  const tangent = frame(NECK_LINE, t)
  const deg = (Math.atan2(tangent.ty, tangent.tx) * 180) / Math.PI
  const size = 3.25 - 0.35 * t
  return gadget('neck', 18, center, deg, size + 1, () => (
    <g transform={`translate(${pt(center)}) rotate(${num(deg)})`}>
      <path d={gear([0, 0], size + 0.75)} fill="#263642" stroke="#05080B" strokeWidth={0.8} />
      <circle r={size * 0.68} fill="#111B24" stroke="#AAB8C4" strokeWidth={0.55} />
      <circle r={size * 0.38} fill="#050B11" stroke="#4B6577" strokeWidth={0.55} />
      <circle r={0.72} fill="#58DDF4" className="cyber-neon" />
      <path d={`M${num(-size - 1.5)} -1.7L${num(-size - 2.8)} -2.7M${num(size + 1.5)} 1.7L${num(size + 2.8)} 2.7`} stroke="#9EABB6" strokeWidth={0.8} strokeLinecap="round" />
    </g>
  ), center)
})

// Dois feixes flexíveis de força e retorno acompanham o dorso cervical por dentro dos colares.
// As abraçadeiras prendem os feixes às juntas, sem alterar a curva ou a posição das vértebras.
const NECK_FORCE_RUN = samples(16).map((t) => beside(NECK_LINE, t, -up(t) * 0.78))
const NECK_RETURN_RUN = samples(16).map((t) => beside(NECK_LINE, t, -up(t) * 0.62))
const NECK_FLEX_HARNESS = gadget('neck', 19, beside(NECK_LINE, 0.5, -up(0.5) * 0.7), angleOf(NECK_LINE[0], NECK_LINE[3]), 4, () => {
  const forcePath = open(NECK_FORCE_RUN)
  const returnPath = open(NECK_RETURN_RUN)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={forcePath} stroke="#05080B" strokeWidth={3.5} />
      <path d={forcePath} stroke="#287D9D" strokeWidth={2.1} />
      <path d={forcePath} stroke="#66DDF4" strokeWidth={0.85} />
      <path d={returnPath} stroke="#05080B" strokeWidth={3.1} />
      <path d={returnPath} stroke="#80502A" strokeWidth={1.9} />
      <path d={returnPath} stroke="#E2A04E" strokeWidth={0.75} />
      {[0.16, 0.34, 0.52, 0.70, 0.88].map((t, k) => {
        const p = beside(NECK_LINE, t, -up(t) * 0.7)
        const a = angleOf(NECK_LINE[0], NECK_LINE[3])
        return (
          <g key={k} transform={`translate(${pt(p)}) rotate(${num(a)})`}>
            <path d="M-2.2 -2.7L-2.2 2.7M2.2 -2.7L2.2 2.7" stroke="#05080B" strokeWidth={2.1} />
            <path d="M-2.2 -2.7L-2.2 2.7M2.2 -2.7L2.2 2.7" stroke="#A9B6C1" strokeWidth={0.75} />
            <circle cx={0} cy={0} r={0.8} fill={k % 2 ? '#D5A04D' : '#66DDF4'} stroke="#101820" strokeWidth={0.35} />
          </g>
        )
      })}
    </g>
  )
}, beside(NECK_LINE, 0.5, -up(0.5) * 0.7))

/**
 * Ligamento nucal: os redutores das juntas sozinhos não aguentariam a cabeça pesada na ponta do pescoço comprido. Um
 * cabo de aço preso por um terminal prensado à crista do atlas corre sobre uma roldana na crista de cada vértebra e,
 * da raiz, sobe à alavanca da cernelha (o trecho entre os dois vai no neckRoot, por cruzar a junta).
 */
const NECK_VERTEBRAE = chain(NECK_LINE, 9)
const crestOfNeck = (v: (typeof NECK_VERTEBRAE)[number], lift = 0) => crestOf(v, 5 + 4 * v.t, 6 + 4 * v.t, lift)
const NUCHAL_RUN = NECK_VERTEBRAE.map((v) => crestOfNeck(v))
const NUCHAL_TENDON = gadget('neck', 19, NUCHAL_RUN[4], angleOf(NUCHAL_RUN[0], NUCHAL_RUN[8]), 1.5, (n) => (
  <g>
    {NECK_VERTEBRAE.slice(1).map((v) => {
      const [x, y] = crestOfNeck(v, -1.6)
      return (
        <g key={v.t}>
          <circle cx={x} cy={y} r={1.6} fill="#1A2630" stroke="#05080B" strokeWidth={0.5} />
          <circle cx={x} cy={y} r={0.55} fill="#B9C6CF" />
        </g>
      )
    })}
    {n < SNAPPED ? wireRope(open(NUCHAL_RUN), 1.2) : (
      <>
        {wireRope(open(NUCHAL_RUN.slice(0, 7)), 1.2)}
        {frayed(NUCHAL_RUN[6], add(lerp(NUCHAL_RUN[6], NUCHAL_RUN[7], 0.7), [0, 6]), 1.2)}
      </>
    )}
    <Metal art={{ ...slab(lerp(NUCHAL_RUN[0], NUCHAL_RUN[1], -0.08), lerp(NUCHAL_RUN[0], NUCHAL_RUN[1], 0.22), 1.3, 1, 0.3), holes: oval(NUCHAL_RUN[0], 0.5) }} kind="frame" />
  </g>
))

/**
 * Pescoço sem o ligamento (SNAPPED), em graus em volta da raiz ao longo de um ciclo: os redutores mal seguram a cabeça,
 * que cede devagar, escorrega acelerando como quem cai, é segura com um tranco e os motores a erguem de volta. Bem
 * amostrado, para o ciclo e a troca de faixa (que parte do quadro mais próximo) não darem saltos.
 */
const easeIn = (u: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2
const NECK_SAG = samples(48).map((u) => {
  const creep = u < 0.55 ? easeIn(u / 0.55) : easeIn((1 - u) / 0.3)
  const slip = u < 0.55 ? 0 : u < 0.63 ? ((u - 0.55) / 0.08) ** 2 : u < 0.7 ? 1 - 0.12 * Math.sin((Math.PI * (u - 0.63)) / 0.07) : easeIn((1 - u) / 0.3)
  return -10 - 3 * creep - 12 * slip
})

// Colar de raiz: aperta a carcaça cervical sobre a última vértebra e recebe a manga flexível do tórax.
const CERVICAL_ROOT_CLAMP = gadget('neck', 20, [380, 170], 22, 8.5, () => (
  <g transform="translate(380 170) rotate(22)">
    <path d="M-8.2 -4.0L-5.5 -6.7H5.5L8.2 -4.0V4.0L5.5 6.7H-5.5L-8.2 4.0Z" fill="#0B131B" stroke="#03070B" strokeWidth={1.35} strokeLinejoin="round" />
    <ellipse rx={7.35} ry={4.55} fill="#263946" stroke="#93A8B6" strokeWidth={1.05} />
    <ellipse rx={5.55} ry={3.05} fill="#0B141C" stroke="#0A1219" strokeWidth={1.1} />
    <ellipse rx={4.1} ry={2.0} fill="none" stroke="#6B8595" strokeWidth={0.65} />
    <path d="M-6.1 -2.1H6.1M-6.1 2.1H6.1" stroke="#6B8595" strokeWidth={0.6} opacity={0.9} />
    {[-1, 1].flatMap((side) => [-1, 1].map((up) => (
      <circle key={`${side}-${up}`} cx={side * 6.1} cy={up * 3.0} r={1.05} fill="#101A22" stroke="#C6D1D8" strokeWidth={0.65} />
    )))}
    <path d="M-2.8 -4.9L-1.3 -6.2H1.3L2.8 -4.9" fill="none" stroke="#C9F8FF" strokeWidth={0.7} />
  </g>
), [380, 170])

// Manga sanfonada entre a sela torácica e o colar cervical. Os extremos são recalculados pelo Dragon
// em cada faixa de pose, para a ligação acompanhar o crawl sem deslocar a coluna interna.
function CervicalRootCoupling({ thorax, neck }: { thorax: Pt; neck: Pt }) {
  const dx = neck[0] - thorax[0]
  const dy = neck[1] - thorax[1]
  const length = Math.max(1, Math.hypot(dx, dy))
  const ux = dx / length
  const uy = dy / length
  const nx = -uy
  const ny = ux
  const start: Pt = [thorax[0] - ux * 5, thorax[1] - uy * 5]
  const end: Pt = [neck[0] + ux * 6, neck[1] + uy * 6]
  const ex = end[0] - start[0]
  const ey = end[1] - start[1]
  const center = (t: number): Pt => [
    start[0] + ex * t + nx * Math.sin(Math.PI * t) * 0.8,
    start[1] + ey * t + ny * Math.sin(Math.PI * t) * 0.8,
  ]
  const half = (t: number) => 4.2 - Math.sin(Math.PI * t) * 0.35
  const side = (sign: number) => samples(14).map((t) => {
    const c = center(t)
    const w = half(t) * sign
    return [c[0] + nx * w, c[1] + ny * w] as Pt
  })
  const upper = side(1)
  const lower = side(-1).reverse()
  const shell = `M${pt(upper[0])}${upper.slice(1).map((p) => `L${pt(p)}`).join('')}L${lower.map((p) => pt(p)).join('L')}Z`
  const rails = (sign: number) => open(samples(12).map((t): Pt => {
    const c = center(t)
    const w = sign * half(t) * 0.68
    return [c[0] + nx * w, c[1] + ny * w]
  }))
  const crossbars = [0.24, 0.5, 0.76].map((t) => {
    const c = center(t)
    const h = half(t) * 0.94
    return `M${pt([c[0] - nx * h, c[1] - ny * h])}L${pt([c[0] + nx * h, c[1] + ny * h])}`
  }).join('')
  const pivot = (p: Pt) => (
    <g>
      <circle cx={p[0]} cy={p[1]} r={3.55} fill="#081018" stroke="#020609" strokeWidth={1.1} />
      <circle cx={p[0]} cy={p[1]} r={2.35} fill="#334B59" stroke="#91A5B1" strokeWidth={0.75} />
      <circle cx={p[0]} cy={p[1]} r={0.9} fill="#0B141B" stroke="#D3E0E7" strokeWidth={0.5} />
    </g>
  )
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Núcleo curto de borracha metálica: absorve a flexão sem formar uma carcaça bulbosa. */}
      <path d={shell} fill="#080F15" stroke="#020609" strokeWidth={1.15} />
      <path d={rails(1)} fill="none" stroke="#050A0F" strokeWidth={3.3} />
      <path d={rails(-1)} fill="none" stroke="#050A0F" strokeWidth={3.3} />
      <path d={rails(1)} fill="none" stroke="#8EA4B2" strokeWidth={1.25} />
      <path d={rails(-1)} fill="none" stroke="#8EA4B2" strokeWidth={1.25} />
      <path d={rails(1)} fill="none" stroke="#C3F4FF" strokeWidth={0.38} opacity={0.85} />
      <path d={rails(-1)} fill="none" stroke="#C3F4FF" strokeWidth={0.38} opacity={0.65} />
      <path d={crossbars} fill="none" stroke="#071019" strokeWidth={2.4} />
      <path d={crossbars} fill="none" stroke="#91A7B5" strokeWidth={0.82} />
      <path d={`M${pt(center(0.18))}L${pt(center(0.82))}`} fill="none" stroke="#304A59" strokeWidth={2.0} />
      <path d={`M${pt(center(0.2))}L${pt(center(0.78))}`} fill="none" stroke="#A9C4D1" strokeWidth={0.55} />
      {pivot(thorax)}
      {pivot(neck)}
    </g>
  )
}

const HEAD_COOLANT_LINK = gadget('head', 20, [284, 104], 0, 7.4, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  const channel = stopped ? '#285567' : '#4ADAF2'
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Rotor solidário ao crânio: os anéis concêntricos giram sobre o estator fixo do pescoço. */}
      <g transform="translate(284 104)">
        <circle r={7.35} fill="#0A131B" stroke="#03080D" strokeWidth={1.15} />
        <circle r={6.65} fill="#1A2A36" stroke="#8197A5" strokeWidth={0.85} />
        <circle r={6.0} fill="none" stroke="#0A1118" strokeWidth={1.45} />
        <circle r={6.0} fill="none" stroke={channel} strokeWidth={0.82} opacity={stopped ? 0.48 : 0.95} />
        <circle r={4.2} fill="none" stroke="#0A1118" strokeWidth={1.45} />
        <circle r={4.2} fill="none" stroke={stopped ? '#285567' : '#278FB8'} strokeWidth={0.82} opacity={stopped ? 0.5 : 0.95} />
        <circle r={2.15} fill="#0A141D" stroke="#A8BBC7" strokeWidth={0.82} />
        <circle r={1.05} fill="#203C4B" stroke="#D0E0E8" strokeWidth={0.55} />
        <path d="M0 -7.3V-6.2M7.3 0H6.2M0 7.3V6.2M-7.3 0H-6.2" stroke="#C3D2DA" strokeWidth={0.72} />
        {[-135, -45, 45, 135].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M-0.55 -6.95L0.55 -6.95" stroke="#E0EAF0" strokeWidth={0.65} />
            <circle cy={-6.95} r={0.62} fill="#0C151D" stroke="#B8C8D2" strokeWidth={0.48} />
          </g>
        ))}
      </g>
      {/* Ida: a mangueira interna do crânio entrega o fluido ao canal externo do rotor. */}
      {liquidTube(HEAD_COOLANT_SUPPLY_PATH, '#4ADAF2', 1.12, HEAD_COOLANT_SUPPLY_LENGTH / COOLANT_SPEED, 2, 0, stopped)}
      {/* Retorno: o segundo tubo usa o canal concêntrico interno e não cruza a ida. */}
      {liquidTube(HEAD_COOLANT_RETURN_PATH, '#278FB8', 1.02, HEAD_COOLANT_RETURN_LENGTH / COOLANT_SPEED, 2, (HEAD_COOLANT_SUPPLY_LENGTH + NECK_COOLANT_SUPPLY_LENGTH + COOLANT_THORAX_SUPPLY_LENGTH + COOLANT_REAR_BRIDGE_LENGTH + COOLANT_THORAX_RETURN_LENGTH + NECK_COOLANT_RETURN_LENGTH) / COOLANT_SPEED, stopped)}
      <circle cx={287.42} cy={110.49} r={1.35} fill="#101B24" stroke="#B9CAD3" strokeWidth={0.68} />
      <circle cx={284.4} cy={114.1} r={1.25} fill="#101B24" stroke="#7893A2" strokeWidth={0.62} />
    </g>
  )
}, [284, 104])

// Estator fixo da união rotativa: as duas pistas concêntricas coincidem com o rotor depois de HEAD_FIT.
// A ida usa raio 4.32 e o retorno raio 3.024 no referencial global; o centro é o pivô imóvel [272,92].
const NECK_COOLANT_SWIVEL = gadget('neck', 20, [272, 92], 0, 7.2, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  const supply = stopped ? '#285567' : '#4ADAF2'
  const returning = stopped ? '#23495B' : '#278FB8'
  return (
    <g transform="translate(272 92)" strokeLinecap="round" strokeLinejoin="round">
      <circle r={6.2} fill="#0B141D" stroke="#03080D" strokeWidth={1.25} />
      <circle r={5.65} fill="#1A2B37" stroke="#91A5B3" strokeWidth={0.82} />
      <circle r={4.32} fill="none" stroke="#050B11" strokeWidth={1.6} />
      <circle r={4.32} fill="none" stroke={supply} strokeWidth={0.88} opacity={stopped ? 0.5 : 0.95} />
      <circle r={3.024} fill="none" stroke="#050B11" strokeWidth={1.55} />
      <circle r={3.024} fill="none" stroke={returning} strokeWidth={0.82} opacity={stopped ? 0.5 : 0.95} />
      <circle r={1.45} fill="#0A141C" stroke="#AFC0CA" strokeWidth={0.78} />
      {/* Terminais do estator: alimentação no topo e retorno à esquerda. */}
      <path d="M0 -6.2V-4.55M-6.2 0H-3.25" stroke="#050A10" strokeWidth={2.4} />
      <path d="M0 -6.2V-4.55M-6.2 0H-3.25" stroke="#B9CBD5" strokeWidth={0.72} />
      <circle cx={0} cy={-4.32} r={0.84} fill="#101D27" stroke={supply} strokeWidth={0.75} />
      <circle cx={-3.024} cy={0} r={0.78} fill="#101D27" stroke={returning} strokeWidth={0.72} />
      {[-135, -45, 45, 135].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M-0.65 -5.65H0.65" stroke="#D0DCE3" strokeWidth={0.75} />
          <circle cy={-5.1} r={0.65} fill="#0B151D" stroke="#C4D1D9" strokeWidth={0.48} />
        </g>
      ))}
    </g>
  )
}, [272, 92])

// Presilhas transversais prendem os dois tubos nos intervalos dos sete colares.
// As posições são derivadas da mesma linha cervical e mantêm afastamento constante de 3.8 unidades.
const NECK_COOLANT_RETENTION = gadget('neck', 20, at(NECK_LINE, 0.5), angleOf(NECK_LINE[0], NECK_LINE[3]), 4.8, (n) => {
  const stopped = n >= COOLANT_FAILURE_STEP
  // A ferragem continua metálica mesmo sem pressão; apenas o indicador perde a cor ativa.
  const metal = stopped ? '#82929C' : '#D0DCE3'
  const status = stopped ? '#59463E' : '#55DDF5'
  return (
    <g data-coolant-retainers={stopped ? 'isolated' : 'pressurized'} strokeLinecap="round" strokeLinejoin="round">
      {[1, 2, 3, 4, 5, 6].map((k) => {
        const t = k / 7
        const { tx, ty } = frame(NECK_LINE, t)
        const supplyPoint = beside(NECK_LINE, t, neckCoolantSupplyOffset(t))
        const returnPoint = beside(NECK_LINE, t, neckCoolantReturnOffset(t))
        const angle = Math.atan2(ty, tx) * 180 / Math.PI + 90
        const band = (p: Pt) => (
          <g transform={`translate(${pt(p)}) rotate(${num(angle)})`}>
            <path d="M-2.45 -1.05L-2.05 -1.6H2.05L2.45 -1.05V1.05L2.05 1.6H-2.05L-2.45 1.05Z" fill="#071018" stroke="#02070C" strokeWidth={0.68} />
            <path d="M-1.85 -0.95H1.85M-1.85 0.95H1.85" stroke={metal} strokeWidth={0.72} />
            <path d="M-1.45 -1.25V1.25M1.45 -1.25V1.25" stroke="#DCE6EC" strokeWidth={0.42} opacity={stopped ? 0.5 : 0.9} />
            <circle cx={-1.62} cy={0} r={0.34} fill={metal} stroke="#263844" strokeWidth={0.25} />
            <circle cx={1.62} cy={0} r={0.34} fill={metal} stroke="#263844" strokeWidth={0.25} />
            <circle cx={0} cy={0} r={0.46} fill={status} opacity={stopped ? 0.42 : 0.95} className={!stopped ? 'cyber-neon' : undefined} />
          </g>
        )
        return (
          <g key={k}>
            {band(supplyPoint)}
            {band(returnPoint)}
            <path d={`M${pt(supplyPoint)}L${pt(returnPoint)}`} stroke="#050A10" strokeWidth={3.25} />
            <path d={`M${pt(supplyPoint)}L${pt(returnPoint)}`} stroke={metal} strokeWidth={1.42} />
            <path d={`M${pt(supplyPoint)}L${pt(returnPoint)}`} stroke="#E2EBF0" strokeWidth={0.38} opacity={stopped ? 0.34 : 0.82} />
            <circle cx={supplyPoint[0] * 0.88 + returnPoint[0] * 0.12} cy={supplyPoint[1] * 0.88 + returnPoint[1] * 0.12} r={0.52} fill={metal} stroke="#111C25" strokeWidth={0.3} />
            <circle cx={supplyPoint[0] * 0.12 + returnPoint[0] * 0.88} cy={supplyPoint[1] * 0.12 + returnPoint[1] * 0.88} r={0.52} fill={metal} stroke="#111C25" strokeWidth={0.3} />
            <circle cx={(supplyPoint[0] + returnPoint[0]) / 2} cy={(supplyPoint[1] + returnPoint[1]) / 2} r={0.5} fill={status} opacity={stopped ? 0.36 : 0.9} />
          </g>
        )
      })}
    </g>
  )
}, at(NECK_LINE, 0.5))

const NECK_PIECES: Piece[] = [
  hose('neck', open(NECK_HOSE), [NECK_HOSE[0], NECK_HOSE[12]], 18, NECK_HOSE[6]),
  // Barramento, relé e estruturas internas ficam atrás dos tubos de refrigeração.
  BUS,
  RELAY,
  ...NECK_VERTEBRAE.map(({ p, deg, s, t }) => part('neck', 'frame', block(p, deg, s, 5 + 4 * t, 6 + 4 * t), 20)),
  ...NECK_SERVO_JOINTS,
  NECK_FLEX_HARNESS,
  NUCHAL_TENDON,
  NECK_SENSOR_NODES,
  // Camada frontal: a mangueira fica à frente das vértebras e dos servos, mas atrás dos colares.
  // Como os colares caem no estágio 8, a malha e os dois canais ficam expostos imediatamente após essa queda.
  NECK_COOLANT,
  cable('neck', open(NECK_LINE_UP), [NECK_LINE_UP[0], NECK_LINE_UP[12]], '#D83A2E', 18, 1.8, NECK_LINE_UP[8]),
  ...COLLARS.map((art, i) => part('neck', 'armor', art, 8, false, i % 2 === 0 ? art.c : undefined)),
  NECK_COOLANT_RETENTION,
  NECK_COOLANT_SWIVEL,
  CERVICAL_ROOT_CLAMP,
]

// ——— Cabeça, no sistema dela (antes do HEAD_FIT) ———

const SKULL: Plate = {
  d: 'M288 92C278 77 258 70 238 72C222 74 206 81 190 85C174 88 160 90 151 92C145 93 141 96 141 100C141 105 144 109 150 111C184 114 222 115 256 115C270 115 282 112 289 106C293 101 292 96 288 92Z',
  holes: 'M219 88Q229 80 245 83.5Q241 91 221 90.5ZM146.5 97.5h7.5l-1 1.6h-6.5Z M263 101.5h5.2l-.8 1.3h-4.4Z',
  seams: 'M192 85L197 112M262 76L265 114M206 100C230 98 256 100 286 104M160 92L162 110M228 74L226 80M250 82L253 105M184 89L187 107',
  light: 'M196 84C214 78 232 73 256 75M150 93C160 91 172 89 186 87M207 104C222 106 239 107 253 107',
  shade: 'M152 109C184 112 222 113 256 113',
  bolts: [[270, 84], [270, 108], [200, 106], [176, 96], [282, 98]],
  c: [216, 94],
  axis: 0,
  w: 12,
}
// Visor: a fenda do olho acesa, com o halo e a pupila em risco.
function Visor({ n }: { n: number }) {
  // Na derrota o visor se apaga por completo; o alojamento escuro do crânio permanece visível.
  if (n >= STEPS) return null
  return (
    <g className="cyber-power cyber-eye" style={{ '--at': '0.9s' } as CSSProperties}>
      <ellipse cx={232} cy={86.4} rx={12.6} ry={5.7} fill={EYE(n)} opacity={0.38} filter="url(#cyber-glow)" />
      <path d="M220.8 87.4Q229 81.8 243 84.4L240.6 88.9Q230.6 90.1 222.2 89.1Z" fill={EYE(n)} />
      <path d="M225.5 86.2Q232 84.9 239.2 85.6" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.9} />
      <path d="M231.8 84.9L232.6 88.9" stroke="#D8FAFF" strokeWidth={0.45} opacity={0.8} />
      {/* Só na bateria e depois nas células auxiliares, a tensão cai e o olho falha; não esmaece com o resto. */}
      {n >= FLAMEOUT && !STILL && <animate attributeName="opacity" values="1;0.2;1;1;0.5;1" keyTimes="0;0.08;0.16;0.6;0.66;1" dur="1.3s" repeatCount="indefinite" />}
    </g>
  )
}
const SKULL_PIECE: Piece = { slot: 'head', kind: 'frame', from: 20, c: SKULL.c, axis: 0, w: SKULL.w, draw: (n) => <g><Metal art={SKULL} kind="frame" /><Visor n={n} /></g> }
// Presas de aço: as de cima apontando para baixo, as de baixo para cima, alternando o tamanho.
const UPPER_TEETH: Plate = { d: Array.from({ length: 9 }, (_, i) => `M${num(155 + i * 11.4)} 111.6l2.6 ${num(7 + (i % 2) * 2.4)}l2.6 ${num(-7 - (i % 2) * 2.4)}Z`).join(''), c: [200, 115], axis: 0, w: 3 }
const LOWER_TEETH: Plate = { d: Array.from({ length: 8 }, (_, i) => `M${num(160 + i * 12)} 119.4l2.4 ${num(-5.6 - (i % 2) * 2)}l2.4 ${num(5.6 + (i % 2) * 2)}Z`).join(''), c: [204, 117], axis: 0, w: 3 }
const JAW_FRAME: Plate = {
  d: 'M154 117C184 120 222 121 256 120C270 120 282 118 289 112C291 122 280 133 262 136C228 139 190 133 167 127C157 124 152 121 154 117Z',
  holes: oval([270, 126], 2.1),
  seams: 'M176 120L180 128M200 122L203 134M222 122.5L224 136M240 121L242 137M258 120L257 134' + oval([270, 126], 3.2),
  light: 'M158 118.6C186 121.6 222 122.6 256 121.6M184 128C209 133 237 135 253 133.4',
  shade: 'M170 126C196 132 228 136 260 134',
  bolts: [[276, 122], [216, 128], [185, 124]],
  c: [222, 128],
  axis: 0,
  w: 8,
}
// Placas da cabeça: o elmo sobre o crânio (acima do olho), o focinho com as entradas de ar, a face sob o olho, a crista,
// os chifres em lâmina e a guarda da mandíbula.
const HELMET: Plate = {
  d: 'M294 98C294 85 281 72 263 67C247 62.8 229 65.2 212 71C199 75 189 81 186.5 85C185.2 87.2 189 89 195 87.8C207 83.4 218 79.8 230 77.8C241 76 249 79.4 256 85.2C265 92.5 273 100.6 281 105.2C288.5 106.2 293.5 103 294 98Z',
  holes: 'M202 81.2h5.2l1 1.25h-6.2ZM210 78.5h4.8l.8 1.2h-5.6ZM279 88.5h4.5l.8 1.2h-5.3Z',
  seams: 'M214 71.5L220 80.5L222 88M237 66.2L241 77.2L253 84M257 69L261 81L278 94M274 76L284 86L286 98M197 78.2L201 86.5',
  light: 'M190 84C207 76 228 68 246 68.5C265 69 283 81 290 94M224 74C236 71.5 245 73 252 78',
  shade: 'M197 88C214 82 229 80 241 81M260 91C268 98 274 103 281 105',
  glow: 'M214 83.2C225 78.4 237 77.2 248 81.2',
  bolts: [[202, 84], [218, 74], [244, 69], [270, 79], [286, 96]],
  amber: [[207, 83], [269, 78], [285, 95]],
  c: [252, 84],
  axis: 0,
  w: 7,
}
const SNOUT: Plate = {
  d: 'M196 86C180 88 163 90.2 152 93.2L145.2 96.4C141.8 98.2 141.5 101.7 144.8 104.8C148 108 162 108.7 177 107L193.8 103.3L199 101.2C199.2 95.8 198.2 90.3 196 86Z',
  holes: 'M148.2 97.3h5.8l-.8 1.35h-5ZM149.3 101h5.4l-.7 1.2h-4.7ZM158 94.2h4.2l-.6 1.1h-3.6Z',
  seams: 'M161.5 91.2L164 106.8M180 88.5L182.8 104.8M190 88.2L192.2 102.8',
  light: 'M149 94.1C163 91.8 180 89.3 194 87.6M147 105C158 107 173 106.8 184 105.5',
  shade: 'M153 108C169 109 185 105.8 195 102.8',
  glow: 'M163 103.8L188 100.2',
  bolts: [[190, 92], [190, 100], [166, 94]],
  amber: [[188, 96], [153, 99.2]],
  c: [172, 98],
  axis: 0,
  w: 6,
}
const CHEEK: Plate = {
  d: 'M222 96C240 96 261 100 285 108C281.5 112.3 270.5 116.2 256 116.5C237 116.7 220 114.2 205 113C209 105.5 214.5 99 222 96Z',
  holes: oval([267, 106.3], 3.1) + oval([277.2, 109.1], 1.05),
  seams: 'M224 97.2L219.5 112.8M241 98.2L237.5 115.2M257 101L254.5 115.8M267 101.2L267 111.4' + oval([267, 106.3], 4.7),
  light: 'M224 97.6C242 97.8 262 101.6 280 107.6M211 111.2C226 113.6 242 114.4 252 114.2',
  shade: 'M218 115C236 118 261 118 278 112.5',
  glow: 'M218 108C236 109 254 110 263 110.5',
  bolts: [[214, 108], [230, 99], [251, 101], [280, 109]],
  amber: [[230, 100], [280, 109]],
  c: [246, 106],
  axis: 0,
  w: 5,
}
const JAW_GUARD: Plate = {
  d: 'M157 120C186 123 222 124 256 123C268 123 278 121 286 117C284.5 126.2 274.5 133.2 260 135.2C230 138 194 133.2 168 127.2C161 125.4 157 123 157 120Z',
  holes: oval([269, 126.4], 2.15),
  seams: 'M181 122.2L186 131.4M201 123.6L205 134M224 124L227 136M246 123.6L247.5 136M261 123.2L260 133.4' + oval([269, 126.4], 3.35),
  light: 'M160 121C188 124 224 125 256 124.4M176 128C200 133 230 135 249 134',
  shade: 'M170 126C196 132 228 136 260 134',
  glow: 'M177 128.5C202 132.6 230 133.7 252 132.2',
  bolts: [[164, 122], [194, 127], [226, 130], [278, 122]],
  amber: [[194, 127], [278, 122]],
  c: [222, 128],
  axis: 0,
  w: 6,
}
const UP_FAR: Pt[] = [[262, 80], [282, 60], [302, 48], [318, 24]]
const UP_NEAR: Pt[] = [[274, 84], [300, 64], [330, 54], [354, 30]]
/**
 * LIDAR no encaixe do chifre: o chifre sai da cápsula, e o espelho dentro dela varre o horizonte pela janela escura (o
 * reflexo que corre por ela); o chifre de lá tem o par, para cobrir o outro lado. A cápsula é do crânio, então fica
 * como toco depois que o chifre cai.
 */
const HORN_DEG = angleOf(UP_NEAR[0], UP_NEAR[1])
const LIDAR = gadget('head', 20, UP_NEAR[0], HORN_DEG, 6, (n) => (
  <g transform={`translate(${pt(UP_NEAR[0])}) rotate(${num(HORN_DEG)})`}>
    <path d="M-9 0C-9 -5.8 -4 -8.4 2 -8.6L8 -8.2V8.2L2 8.6C-4 8.4 -9 5.8 -9 0Z" fill="url(#cyber-armor)" stroke="#070B10" strokeWidth={1.2} strokeLinejoin="round" />
    <path d="M6.6 -8.9L8.8 -8.4V8.4L6.6 8.9Z" fill="#1B2935" stroke="#05080B" strokeWidth={0.8} strokeLinejoin="round" />
    <path d="M-6.5 -5.4C-4 -7.2 0 -7.6 5 -7.5" fill="none" stroke="#A9C4DA" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
    <rect x={-6.4} y={-1.5} width={11.4} height={3} rx={1.4} fill="#04131A" stroke="#05080B" strokeWidth={0.5} />
    <g className="cyber-power" style={{ '--at': '0.7s' } as CSSProperties}>
      <rect x={-6} y={-1.15} width={1.1} height={2.3} rx={0.45} fill="#9FEFFF" opacity={0.75}>
        {/* Sem a bateria (SLUMP) o motor do espelho para. */}
        {!STILL && n < SLUMP && <animateTransform attributeName="transform" type="translate" values="0 0;9.6 0" dur="0.5s" repeatCount="indefinite" />}
      </rect>
    </g>
    <path d={oval([-5.6, 4.8], 0.7) + oval([3.6, 5.6], 0.7)} fill="#C9D5DE" stroke="#05080B" strokeWidth={0.35} />
  </g>
), UP_NEAR[0])
/**
 * Controlador principal (ECU-A), no crânio sob a face: junto dos sensores da cabeça e longe dos golpes no tronco. Caixa
 * vedada com aletas sobre coxins, e o cabo que entra no crânio pelo respiro. O led diz o que ele ainda comanda: verde
 * com o reserva (ECU-B) no tronco, âmbar depois que ele cai, vermelho sem o barramento do pescoço (BUS), cego para o
 * corpo.
 */
const ECU_A = gadget('head', 20, [242, 105], 0, 10, (n) => (
  <g>
    <path d="M253 104.6C258 104.6 262 104 265 102.6" fill="none" stroke="#05080B" strokeWidth={1.8} strokeLinecap="round" />
    <path d="M253 104.6C258 104.6 262 104 265 102.6" fill="none" stroke="#3A444E" strokeWidth={1} strokeLinecap="round" />
    <path d={[[232, 101.2], [252, 101.2], [232, 108.8], [252, 108.8]].map((p) => oval(p as Pt, 1.3)).join('')} fill="#141A20" stroke="#05080B" strokeWidth={0.4} />
    <rect x={231} y={100.5} width={22} height={9} rx={1.6} fill="url(#cyber-frame)" stroke="#05080B" strokeWidth={1} />
    <path d={Array.from({ length: 6 }, (_, k) => `M${233.5 + k * 1.9} 102.2V107.8`).join('')} stroke="#141A20" strokeWidth={0.9} />
    <rect x={245} y={102} width={6} height={3.8} rx={0.6} fill="#05080B" />
    <circle cx={248} cy={103.9} r={1} fill={n < BOARD.from ? '#7CFF6A' : n < BUS.from ? '#E8C23A' : '#FF3B3B'} className="cyber-neon" />
    <text x={248} y={108.3} textAnchor="middle" fontSize={1.7} letterSpacing={0.2} fill="#D4E3ED">ECU-A</text>
  </g>
))
const HEAD: Piece[] = [
  part('head', 'armor', blade(UP_FAR, 6.5), 6, true),
  part('head', 'frame', slab([272, 82], [290, 52], 1.8, 0.8, 0.2), 12, false, [272, 82]),
  // A alma do chifre de cá nasce dentro da cápsula do LIDAR, no eixo do chifre.
  part('head', 'frame', slab(go(UP_NEAR[0], HORN_DEG, 4), go(UP_NEAR[0], HORN_DEG, 38), 2.2, 1, 0.2), 12),
  SKULL_PIECE,
  ECU_A,
  part('head', 'frame', UPPER_TEETH, 18),
  part('head', 'armor', CHEEK, 9, false, [266, 108]),
  part('head', 'armor', SNOUT, 9, false, [176, 98]),
  ...[[246, 254, 252], [262, 270, 270], [278, 284, 288]].map(([a, b, tip], k) => part('head', 'armor', fin([a, 68 + k * 1.5], [b, 70 + k * 3], [tip, 55 + k * 4]), 10)),
  part('head', 'armor', HELMET, 11, false, [256, 80]),
  part('head', 'armor', blade(UP_NEAR, 8), 6, false, [276, 82]),
  LIDAR,
  // O engate de fluido fica por último para permanecer visível sobre a carenagem, junto ao pivô do crânio.
  HEAD_COOLANT_LINK,
]
// Mantém o degrau de desprendimento e o ponto de faíscas do pistão original da mandíbula.
const JAW_PISTON_RELEASE: Piece = {
  slot: 'jaw', kind: 'frame', from: 18, c: [272, 120], axis: 0, w: 2.2,
  spark: [272, 120], draw: () => null,
}
const JAW: Piece[] = [
  part('jaw', 'frame', LOWER_TEETH, 18),
  part('jaw', 'frame', JAW_FRAME, 20),
  JAW_PISTON_RELEASE,
  part('jaw', 'armor', JAW_GUARD, 9, false, [220, 128]),
]

// ——— Patas ———

type Limb = typeof FRONT_LIMB
type LimbSlot = keyof typeof GAIT_PHASES
// Cinemática, duração, amostragem e defasagem vêm de Dragon.tsx; pistões e ossos calculam a mesma pose.
const legPoseFromAngles = (rest: Pt[], angles: number[]): Pt[] => angles.reduce<Pt[]>((j, deg, k) => [...j, add(j[k], polar(dist(rest[k], rest[k + 1]), deg))], [rest[0]])
const rotateAround = (p: Pt, c: Pt, deg: number): Pt => add(c, polar(dist(c, p), angleOf(c, p) + deg))
const localToBone = (p: Pt, joints: Pt[], rest: Pt[], bone: number): Pt => {
  const shift: Pt = [joints[bone][0] - rest[bone][0], joints[bone][1] - rest[bone][1]]
  const turn = wrap(angleOf(joints[bone], joints[bone + 1]) - angleOf(rest[bone], rest[bone + 1]))
  return rotateAround([p[0] - shift[0], p[1] - shift[1]], rest[bone], -turn)
}
const pointOnBone = (a: Pt, b: Pt, along: number, side: number): Pt => {
  const deg = angleOf(a, b)
  return add(lerp(a, b, along), polar(side, deg + 90))
}

// Haste à mostra com o pistão todo recolhido: a camisa tem o comprimento que sobra disso na passada mais curta.
const PISTON_ROD_MIN_VISIBLE = 3

/**
 * Atuador hidráulico entre dois segmentos articulados. O corpo fica referenciado ao osso proximal e a ponta da haste
 * é recalculada no sistema local desse osso a cada quadro da passada; assim a haste realmente estende/recolhe, em vez
 * de apenas girar como uma peça rígida. O curso é o que a junta dá: para ele crescer, o olhal da haste vai numa orelha
 * longe do pino (ver limbOf), não numa haste que passa do ponto de fixação.
 */
const PISTON_SETTLE = 0.8
type PistonSettle = { from: HydraulicPistonParts; to: HydraulicPistonParts; at: number }
const pickPistonPose = (frames: HydraulicPistonParts[], phase: number) =>
  frames[Math.max(0, Math.min(frames.length - 1, Math.round(phase * (frames.length - 1))))]

function MovingPiston({ limb, phase, bone, aAlong, bAlong, aSide, bSide, radius, n, motion, far }: {
  limb: Limb; phase: number; bone: number; aAlong: number; bAlong: number; aSide: number; bSide: number; radius: number; n: number; motion?: DrawMotion; far: boolean
}) {
  const clock = useContext(ClockContext)
  const { cycle, step } = useContext(GaitContext)
  const stage = bandOf(n)
  const active = Boolean(motion?.enabled && !STILL && n < 17 && stage < 4)
  const staticPose = !motion
    ? limb.rest
    : motion.resting
      ? legPoseFromAngles(limb.rest, limb.dead)
      : n >= 19 && limb === FRONT_LIMB
        ? legPoseFromAngles(limb.rest, [104, 150, 180, 190])
        : limb.rest
  // A mesma tabela de poses é fornecida pela Leg aos ossos e aos pistões. Isso evita que os atuadores
  // continuem numa pose de passada quando a articulação já entrou em repouso, arrasto ou colapso.
  const poses = motion?.poses?.length ? motion.poses : active
    ? samples(GAIT_FRAMES).map((p) => gaitPose(limb.rest, phase, p, stage, step))
    : [staticPose]
  const moving = active && poses.length > 1
  const scaledRadius = radius * 2
  const a = pointOnBone(limb.rest[bone], limb.rest[bone + 1], aAlong, aSide)
  const rodEnd = (joints: Pt[]) => localToBone(pointOnBone(joints[bone + 1], joints[bone + 2], bAlong, bSide), joints, limb.rest, bone)
  // Medida sempre na passada inteira, para a camisa não mudar de tamanho quando a pata para ou deita.
  const barrelLength = Math.min(...samples(GAIT_FRAMES).map((p) => dist(a, rodEnd(gaitPose(limb.rest, phase, p, 0, step))))) - 1.9 - PISTON_ROD_MIN_VISIBLE
  const artFrames = poses.map((joints) => hydraulicPistonParts(a, rodEnd(joints), scaledRadius, barrelLength))
  // Registrar o ciclo antes de amostrar a fase futura, como Morph/Bone fazem para manter o relógio comum.
  const dur = `${cycle}s`
  const begin = moving ? clock.run('walk', cycle) : undefined
  const signature = `${moving ? 'walk' : 'pose'}:${stage}:${motion?.resting ? 'rest' : 'live'}:${n >= 19 && limb === FRONT_LIMB ? 'slump' : 'normal'}:${STILL ? 'still' : 'animated'}:${poses.length}:${poses[0].join()}`
  const last = useRef<{ signature: string; frames: HydraulicPistonParts[]; settle?: PistonSettle }>(undefined)
  const previous = last.current
  const settle = previous && previous.signature !== signature && !STILL
    ? {
        from: pickPistonPose(previous.frames, clock.phase('walk')),
        to: pickPistonPose(artFrames, clock.phase('walk', clock.now + PISTON_SETTLE)),
        at: clock.now,
      }
    : previous?.settle
  useEffect(() => {
    last.current = { signature, frames: artFrames, settle }
  })
  const keyTimes = samples(GAIT_FRAMES).map((t) => t.toFixed(4)).join(';')
  const animate = (key: keyof HydraulicPistonParts, field: 'd' | 'light' | 'holes' | 'seams') => {
    const values = artFrames.map((frame) => frame[key][field] ?? '')
    const from = settle?.from[key][field] ?? ''
    const to = settle?.to[key][field] ?? ''
    return (
      <>
        {begin && values.length > 1 && <animate attributeName="d" values={values.join(';')} keyTimes={keyTimes} dur={dur} begin={begin} repeatCount="indefinite" />}
        {settle && from && to && <animate key={`piston-settle-${key}-${field}-${settle.at}`} attributeName="d" values={`${from};${to}`} begin={`${settle.at.toFixed(3)}s`} dur={`${PISTON_SETTLE}s`} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
      </>
    )
  }
  const paths = (key: keyof HydraulicPistonParts, field: 'd' | 'light' | 'holes' | 'seams') => artFrames.map((frame) => frame[key][field] ?? '')
  const edge = far ? '#030507' : EDGE.frame
  const bodyFill = `url(#cyber-piston-recessed${far ? '-far' : ''})`
  const rodFill = `url(#cyber-piston-rod${far ? '-far' : ''})`
  const eye = (key: 'baseEye' | 'rodEye') => {
    const d = paths(key, 'd')
    const holes = paths(key, 'holes')
    const seams = paths(key, 'seams')
    const light = paths(key, 'light')
    return (
      <g>
        <path d={d[0]} fill={bodyFill} stroke={edge} strokeWidth={1.2} paintOrder="stroke">{animate(key, 'd')}</path>
        {seams[0] && <path d={seams[0]} fill="none" stroke="#101820" strokeWidth={0.8}>{animate(key, 'seams')}</path>}
        {holes[0] && <path d={holes[0]} fill="#04070A">{animate(key, 'holes')}</path>}
        {light[0] && <path d={light[0]} fill="none" stroke="#B9CBD8" strokeWidth={0.65} opacity={far ? 0.18 : 0.3}>{animate(key, 'light')}</path>}
      </g>
    )
  }
  const barrel = paths('barrel', 'd')
  const barrelSeams = paths('barrel', 'seams')
  const barrelLight = paths('barrel', 'light')
  const rod = paths('rod', 'd')
  const rodLight = paths('rod', 'light')
  const gland = paths('gland', 'd')
  const glandLight = paths('gland', 'light')
  const tube = paths('tube', 'd')
  const valve = paths('valve', 'd')
  return (
    <g className="cyber-hydraulic-actuator">
      {eye('baseEye')}
      {/* Camisa/cilindro: objeto independente da haste, com anéis de reforço. */}
      <path d={barrel[0]} fill={bodyFill} stroke={edge} strokeWidth={1.7} strokeLinejoin="round" paintOrder="stroke">{animate('barrel', 'd')}</path>
      {barrelSeams[0] && <path d={barrelSeams[0]} fill="none" stroke="#111923" strokeWidth={0.85}>{animate('barrel', 'seams')}</path>}
      {barrelLight[0] && <path d={barrelLight[0]} fill="none" stroke="#A9BAC8" strokeWidth={0.65} opacity={far ? 0.2 : 0.32}>{animate('barrel', 'light')}</path>}
      <path d={tube[0]} fill={far ? '#5D6B76' : '#B3C1CB'} stroke={edge} strokeWidth={0.55}>{animate('tube', 'd')}</path>
      <path d={paths('tube', 'holes')[0]} fill="#04070A">{animate('tube', 'holes')}</path>
      <path d={valve[0]} fill={far ? '#1B252E' : '#33495A'} stroke={edge} strokeWidth={1.1} strokeLinejoin="round" paintOrder="stroke">{animate('valve', 'd')}</path>
      <path d={paths('valve', 'light')[0]} fill="none" stroke="#A9BAC8" strokeWidth={0.5} opacity={far ? 0.25 : 0.6}>{animate('valve', 'light')}</path>
      <path d={paths('valve', 'holes')[0]} fill={far ? '#7C6A3A' : '#D8A94A'} stroke={edge} strokeWidth={0.3}>{animate('valve', 'holes')}</path>
      {/* Haste cromada: caminho e animação próprios, deslizando para dentro/fora da camisa. */}
      <path d={rod[0]} fill={rodFill} stroke={edge} strokeWidth={1.35} strokeLinejoin="round" paintOrder="stroke">{animate('rod', 'd')}</path>
      {rodLight[0] && <path d={rodLight[0]} fill="none" stroke="#D5E2EB" strokeWidth={0.72} strokeLinecap="round" opacity={far ? 0.3 : 0.58}>{animate('rod', 'light')}</path>}
      {/* Prensa-gaxeta/gland independente, abraçando a saída da haste. */}
      <path d={gland[0]} fill={bodyFill} stroke={edge} strokeWidth={1.2} paintOrder="stroke">{animate('gland', 'd')}</path>
      {glandLight[0] && <path d={glandLight[0]} fill="none" stroke="#C1CED8" strokeWidth={0.65} opacity={far ? 0.2 : 0.4}>{animate('gland', 'light')}</path>}
      {eye('rodEye')}
    </g>
  )
}

/**
 * Pistão da mandíbula: o olhal traseiro fica preso ao crânio; o dianteiro acompanha o maxilar.
 * jaw.open transforma o ponto móvel para a pose aberta, e jaw.sync reutiliza exatamente o ciclo de baforada
 * que gira a mandíbula no DragonHead. Assim o atuador alonga sem se desprender de nenhum dos encaixes. O bloco na
 * camisa é um atuador eletro-hidráulico autônomo (motor e bomba próprios): o pescoço não leva linha hidráulica.
 */
function JawHydraulicPiston({ jaw }: { jaw: JawMotion }) {
  const jawMount: Pt = [258, 128]
  const skullMount: Pt = [270, 110]
  const radius = 2.9
  const barrelLength = dist(jawMount, skullMount) * 0.59
  const closed = hydraulicPistonParts(jawMount, skullMount, radius, barrelLength)
  const extended = hydraulicPistonParts(jaw.open(jawMount), skullMount, radius, barrelLength)
  const animatePart = (key: keyof HydraulicPistonParts, field: 'd' | 'light' | 'holes' | 'seams') => {
    const from = closed[key][field]
    const to = extended[key][field]
    return from && to ? jaw.sync('d', from, to) : null
  }
  return (
    <g className="cyber-hydraulic-actuator" clipPath="url(#cyber-jaw-piston-window)">
      <path d={closed.barrel.d} fill="url(#cyber-piston-recessed)" stroke={EDGE.frame} strokeWidth={1.45} strokeLinejoin="round" paintOrder="stroke">{animatePart('barrel', 'd')}</path>
      {closed.barrel.seams && <path d={closed.barrel.seams} fill="none" stroke="#111923" strokeWidth={0.75}>{animatePart('barrel', 'seams')}</path>}
      <path d={closed.tube.d} fill="#B3C1CB" stroke={EDGE.frame} strokeWidth={0.5}>{animatePart('tube', 'd')}</path>
      <path d={closed.valve.d} fill="#33495A" stroke={EDGE.frame} strokeWidth={0.9} strokeLinejoin="round">{animatePart('valve', 'd')}</path>
      <path d={closed.valve.holes ?? ''} fill="#D8A94A">{animatePart('valve', 'holes')}</path>
      <path d={closed.rod.d} fill="url(#cyber-piston-rod)" stroke={EDGE.frame} strokeWidth={1.15} paintOrder="stroke">{animatePart('rod', 'd')}</path>
      {closed.rod.light && <path d={closed.rod.light} fill="none" stroke="#D5E2EB" strokeWidth={0.65} opacity={0.55}>{animatePart('rod', 'light')}</path>}
      <path d={closed.gland.d} fill="url(#cyber-piston-recessed)" stroke={EDGE.frame} strokeWidth={1.1} paintOrder="stroke">{animatePart('gland', 'd')}</path>
      <path d={closed.baseEye.d} fill={EDGE.frame}>{animatePart('baseEye', 'd')}</path>
      <path d={closed.baseEye.holes ?? ''} fill="#04070A">{animatePart('baseEye', 'holes')}</path>
      <path d={closed.rodEye.d} fill={EDGE.frame}>{animatePart('rodEye', 'd')}</path>
      <path d={closed.rodEye.holes ?? ''} fill="#04070A">{animatePart('rodEye', 'holes')}</path>
    </g>
  )
}

/**
 * Sola de borracha colada na metade de baixo da falange da ponta, de a até tip: é ela que pisa, com os sulcos da banda
 * de rodagem, e não a garra, que só morde o chão como um cravo. No meio, o botão da célula de carga que diz ao controle
 * se o dedo apoiou.
 */
const sole = (a: Pt, tip: Pt): Plate => {
  const [p0, p1] = [add(a, [0.5, 1.3]), add(tip, [1.4, 0.7])]
  const deg = angleOf(p0, p1)
  return {
    ...slab(p0, p1, 1.05, 0.85, 0.6),
    fill: '#1C2126',
    light: undefined,
    seams: [0.35, 0.55, 0.75].map((u) => open([go(lerp(p0, p1, u), deg, 0, -0.9), go(lerp(p0, p1, u), deg, 0.5, 0.9)])).join(''),
    bolts: [lerp(p0, p1, 0.45)],
  }
}

/**
 * Dedos sub-atuados, como os de uma ave e os das garras robóticas adaptativas: um tendão só, que passa atrás do punho,
 * os dobra quando a pata se recolhe no passo, e cada dedo o segue pela própria mola e pelo próprio amortecedor, no dorso
 * dele. O mais longo, mais pesado, dobra mais tarde e, de mola mais dura, menos. No fim do passo o tendão afrouxa e as
 * molas estendem os dedos para receber o chão; a pata pousa sobre o nó e cada amortecedor baixa o seu dedo no tempo
 * dele, sem deixá-lo bater (como o músculo da canela freia a ponta do pé humano), o mais longo primeiro.
 */
// Do dedo mais curto ao mais longo: atraso da dobra (fração do passo), dobra e extensão (graus, na amplitude cheia) e
// quanto o amortecedor leva para deitar o dedo (fração do apoio).
const TOE_SPRINGS = [
  { lag: 0, flex: 16, extend: 9, settle: 0.06 },
  { lag: 0.1, flex: 15, extend: 7, settle: 0.045 },
  { lag: 0.2, flex: 12, extend: 5, settle: 0.03 },
]
const TOE_FRAMES = 48
// Rampa suave de 0 a 1 enquanto v vai de 0 a 1.
const ramp = (v: number) => {
  const t = Math.min(1, Math.max(0, v))
  return t * t * (3 - 2 * t)
}
type ToeDrive = { limb: Limb; claw: number[]; phase: number; toe: number; n: number; motion?: DrawMotion }
// Ângulo do dedo sobre a base (graus; + ergue a ponta) no instante p da passada, na amplitude a, com o nó subindo lift.
const toeAngle = ({ limb, claw: [x, y, size], toe }: ToeDrive, p: number, a: number, lift: number) => {
  const { lag, flex, extend, settle } = TOE_SPRINGS[toe]
  if (p >= GAIT_SWING) {
    // Amortecimento crítico: o dedo deita sem passar do chão.
    const x = (p - GAIT_SWING) / (1 - GAIT_SWING) / settle
    return extend * a * (1 + x) * Math.exp(-x)
  }
  // A dobra segue a subida do nó (sin², a do stride), mas a mola cede antes de a ponta da garra (nib), girada com o
  // dedo e com o pé (que pende 10° no passo), descer a menos de um terço do que o nó subiu: o dedo pende, sem raspar.
  const u = p / GAIT_SWING
  const w = Math.sin(Math.PI * u) ** 2 * a
  const nib: Pt = [x - size * 1.2, y + size * 0.5]
  const scrapes = (deg: number) => rotateAround(rotateAround(nib, limb.digits[toe][0], deg), limb.rest[3], -10 * w)[1] > nib[1] + (lift * w * 2) / 3
  let deg = extend * a * ramp((u - 0.55) / 0.45) - flex * w * ramp((u - lag) / 0.35)
  while (deg < 0 && scrapes(deg)) deg += 0.25
  return deg
}
// Ângulos do dedo ao longo do ciclo, no relógio das patas; nada com a pata parada, deitada ou sem força.
function useToe(drive: ToeDrive) {
  const clock = useContext(ClockContext)
  const { cycle, step } = useContext(GaitContext)
  const { phase, n, motion } = drive
  if (!motion?.enabled || STILL || (motion.poses?.length ?? 0) < 2) return undefined
  const a = AMPLITUDE[bandOf(n)]
  return { dur: `${cycle}s`, begin: clock.run('walk', cycle), angles: samples(TOE_FRAMES).map((p) => toeAngle(drive, (p + phase) % 1, a, step.lift)) }
}
const turning = (values: string[], { dur, begin }: { dur: string; begin: string }, type: 'rotate' | 'translate') => (
  <animateTransform key={`${type}${dur}`} attributeName="transform" type={type} values={values.join(';')} dur={dur} begin={begin} repeatCount="indefinite" />
)
function Toe({ base, drive, children }: { base: Pt; drive: ToeDrive; children: ReactNode }) {
  const flex = useToe(drive)
  return <g>{flex && turning(flex.angles.map((d) => `${num(d)} ${pt(base)}`), flex, 'rotate')}{children}</g>
}
// Amortecedor do dedo: o cilindro gira no pino do pé (pin) e a haste corre nele até o olhal no dorso do dedo (lug).
function ToeDamper({ pin, lug, base, drive, far }: { pin: Pt; lug: Pt; base: Pt; drive: ToeDrive; far: boolean }) {
  const flex = useToe(drive)
  const [deg, len] = [angleOf(pin, lug), dist(pin, lug)]
  const ends = flex?.angles.map((d) => rotateAround(lug, base, d))
  const tone = far ? '-far' : ''
  return (
    <g>
      {flex && ends && turning(ends.map((e) => `${num(wrap(angleOf(pin, e) - deg))} ${pt(pin)}`), flex, 'rotate')}
      <g>
        {flex && ends && turning(ends.map((e) => pt(polar(dist(pin, e) - len, deg))), flex, 'translate')}
        <Metal art={{ ...slab(go(pin, deg, len * 0.3), lug, 0.6, 0.6, 0.2), fill: `url(#cyber-piston-rod${tone})` }} kind="frame" far={far} />
        <Metal art={disc(lug, 0.9)} kind="frame" far={far} />
      </g>
      <Metal art={{ ...slab(pin, go(pin, deg, len * 0.55), 1.1, 1, 0.3), fill: `url(#cyber-piston-recessed${tone})` }} kind="frame" far={far} />
      <Metal art={disc(pin, 1)} kind="frame" far={far} />
    </g>
  )
}

// Degraus em que cai a armadura de cada pata (cintura, osso 0, 1 e 2; a de lá não tem cintura) e os dedos.
const LIMB_ARMOR: Record<string, number[]> = { front: [10, 10, 9, 9], hind: [7, 7, 7, 7], farFront: [0, 6, 4, 4], farHind: [0, 5, 5, 5] }
// A pata dianteira distante só se desprende depois de a marcha cessar e o dragão já estar apoiado.
const TOES: Record<string, number> = { front: 20, hind: 20, farFront: 18, farHind: 15 }

/**
 * Cilindros de cada pata, um por junta que a passada dobra: no osso k, o olhal do fundo a aAlong do osso e aSide para o
 * lado (+ é a frente); o da haste no osso seguinte, a bAlong e bSide. Na frente, cotovelo e punho giram muito (59° e
 * 51° na passada) e a haste pega numa orelha atrás do pino, como o olécrano (bAlong < 0): é o braço de alavanca que dá
 * curso sem a linha do cilindro passar pela junta. Atrás, joelho e jarrete giram só uns 15°; os cilindros, longos,
 * cruzam a junta longe dela. Ombro e quadril giram no atuador rotativo da cintura (o disco), por onde entra o óleo.
 */
const ACTUATORS: Record<'front' | 'hind', { aAlong: number; aSide: number; bAlong: number; bSide: number; radius: number }[]> = {
  front: [{ aAlong: 0.5, aSide: 4, bAlong: -0.25, bSide: -4, radius: 1.9 }, { aAlong: 0.55, aSide: 5, bAlong: -0.35, bSide: -4, radius: 1.3 }],
  hind: [{ aAlong: 0.3, aSide: -7, bAlong: 0.6, bSide: 0, radius: 2.35 }, { aAlong: 0.35, aSide: 6, bAlong: 0.6, bSide: 0, radius: 1.65 }],
}

/**
 * Pata, cada peça no grupo do osso do Dragon que a leva. Corpo: na cintura o atuador rotativo do ombro (ou do quadril);
 * no osso 0 a viga, o cilindro do cotovelo (ou do joelho) e as mangueiras; no 1, o pino do cotovelo (ou do joelho), as
 * duas vigas e o cilindro do punho (ou do jarrete); no 2, o pino do punho, a viga do metapodial e a espora; no 3, os
 * dedos em dois segmentos e as garras de aço. Cada cilindro recebe o par de mangueiras pelo olhal do fundo; as que vão
 * ao osso seguinte passam pelo pino furado da junta. Armadura: ombreira (ou placa da anca) em lâminas, a placa do braço
 * (ou da coxa), a caneleira com a cotoveleira (ou joelheira) e a placa do pé.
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
  const frameOf = (k: number, art: Plate, from = 20) => part(slot(k), 'frame', art, from, far)
  const phase = GAIT_PHASES[part0]
  const specs = ACTUATORS[hind ? 'hind' : 'front']
  const baseOf = (k: number) => pointOnBone(r[k], r[k + 1], specs[k].aAlong, specs[k].aSide)
  const actuator = (k: number): Piece => {
    const { aAlong, bAlong, aSide, bSide, radius } = specs[k]
    const a = baseOf(k)
    const b = pointOnBone(r[k + 1], r[k + 2], bAlong, bSide)
    return {
      slot: slot(k), kind: 'frame', from: 20, c: lerp(a, b, 0.5), axis: angleOf(a, b), w: radius * 2,
      draw: (n, motion) => <MovingPiston limb={limb} phase={phase} bone={k} aAlong={aAlong} bAlong={bAlong} aSide={aSide} bSide={bSide} radius={radius} n={n} motion={motion} far={far} />,
    }
  }
  // Orelha do olhal da haste, que sai do pino para trás do osso k + 1, com o furo do pino do olhal.
  const horn = (k: number): Piece[] => {
    const { bAlong, bSide, radius } = specs[k]
    if (bAlong >= 0) return []
    const tip = pointOnBone(r[k + 1], r[k + 2], bAlong, bSide)
    return [frameOf(k + 1, { ...slab(r[k + 1], tip, radius * 1.5, radius * 1.05, 0.3), holes: oval(tip, radius * 0.35) })]
  }
  // Mangueiras do pino da junta k até o olhal do fundo do cilindro do osso k.
  const feed = (k: number) => {
    const { aAlong, aSide } = specs[k]
    return hydraulicLines(slot(k), [r[k], pointOnBone(r[k], r[k + 1], aAlong * 0.35, aSide * 0.45), pointOnBone(r[k], r[k + 1], aAlong * 0.75, aSide * 0.95), baseOf(k)], 20, far)
  }
  // E as que descem pelo osso 0 até o pino da junta seguinte, do lado oposto ao do cilindro.
  const side = -Math.sign(specs[0].aSide) * 3
  const through = hydraulicLines(slot(0), [r[0], pointOnBone(r[0], r[1], 0.3, side), pointOnBone(r[0], r[1], 0.75, side), r[1]], 20, far)
  const nail = ([x, y, size]: number[], dir = 1): Plate => ({ d: claw([x, y, size], dir), c: [x - size * 0.7 * dir, y + size * 0.2], axis: 0, w: size * 0.4, fill: 'url(#cyber-claw)', light: `M${num(x - size * 0.2 * dir)} ${num(y - size * 0.15)}Q${num(x - size * 0.9 * dir)} ${num(y - size * 0.25)} ${num(x - size * 1.2 * dir)} ${num(y + size * 0.5)}` })
  // Sob as lâminas, a cúpula (lâmina que começa quase no centro), para o fundo não aparecer entre elas.
  const girdle: Piece[] = far ? [] : hind
    ? [lame([498, 204], 2, 16, 186, 354), lame([498, 204], 16, 9, 190, 350), lame([498, 204], 24, 8, 196, 344)].map((art, i) => armor(-1, art, i === 1 ? [498, 190] : undefined))
    : [lame([370, 194], 2, 12, 190, 350), lame([370, 194], 12, 7, 195, 345), lame([370, 194], 18, 7, 200, 340), lame([370, 194], 24, 6.5, 205, 335)].map((art, i) => armor(-1, art, i === 2 ? [370, 178] : undefined))
  return [
    frameOf(-1, disc(r[0], hind ? 11 : 9)),
    frameOf(0, slab(r[0], r[1], hind ? 5.5 : 4.5, hind ? 4.5 : 3.6)),
    through,
    feed(0),
    actuator(0),
    frameOf(1, slab(go(r[1], deg1, 0, -2.4), go(r[2], deg1, 0, -2), hind ? 3.4 : 2.8, hind ? 2.8 : 2.2)),
    frameOf(1, slab(go(r[1], deg1, 0, 2.4), go(r[2], deg1, 0, 2), hind ? 3 : 2.4, hind ? 2.4 : 2)),
    feed(1),
    ...horn(0),
    frameOf(1, disc(r[1], hind ? 7.5 : 6)),
    actuator(1),
    frameOf(2, slab(r[2], r[3], hind ? 3.6 : 3, hind ? 3 : 2.6)),
    frameOf(2, nail(spur, -1)),
    ...horn(1),
    frameOf(2, disc(r[2], hind ? 5.6 : 4.6)),
    // Do dedo mais longo, atrás, ao mais curto, na frente: um dedo cobria a garra do anterior e a pata parecia ter um só.
    // Cada dedo gira na própria base (Toe) e leva por cima o seu amortecedor (ToeDamper).
    ...digits.map(([base, tip], i) => {
      const a: Pt = [lerp(base, tip, 0.45)[0], tip[1] - 1]
      const deg = angleOf(base, a)
      const [pin, lug] = [go(base, deg, -3, 3), go(lerp(base, a, 0.7), deg, 0, 2.4)]
      const drive = { limb, claw: claws[i], phase, toe: i }
      const plates = [slab(base, a, 2.8, 2.3, 0.3), slab(a, tip, 2.3, 1.6, 0.3), sole(a, tip), disc(a, 2), nail(claws[i])].map((art): Piece => ({
        ...frameOf(3, art, toes),
        draw: (n, motion) => <Toe base={base} drive={{ ...drive, n, motion }}><Metal art={art} kind="frame" far={far} /></Toe>,
      }))
      return [...plates, { ...frameOf(3, slab(pin, lug, 1.1, 0.6), toes), draw: (n: number, motion?: DrawMotion) => <ToeDamper pin={pin} lug={lug} base={base} drive={{ ...drive, n, motion }} far={far} /> }]
    }).reverse().flat(),
    frameOf(3, disc(r[3], hind ? 4 : 3.4), toes),
    ...girdle,
    armor(0, plated(lerp(r[0], r[1], 0.06), lerp(r[0], r[1], 0.9), h[0] * 0.95, h[1] * 1.05), lerp(r[0], r[1], 0.5)),
    armor(1, plated(lerp(r[1], r[2], 0.1), lerp(r[1], r[2], 0.95), h[1] * 0.92, h[2] * 1.05), lerp(r[1], r[2], 0.55)),
    armor(1, hind ? lame(r[1], 7, 5.5, 110, 250) : lame(r[1], 5, 4.5, -70, 70)),
    armor(2, plated(lerp(r[2], r[3], 0.02), lerp(r[2], r[3], 0.98), h[2] * 0.95, h[3] * 0.9, false)),
  ]
}

// ——— Cauda: no sistema de cada vértebra do Dragon (+x para a ponta, -y para o dorso) ———

// Lâmina da ponta: a de aço por baixo e a de armadura, maior, por cima.
const SPADE = 'M0 -3C6 -8 12 -14 16 -18C17 -9 22 -3 34 0C22 3 17 9 16 18C12 14 6 8 0 3Z'
const SPADE_ARMOR = 'M-4 -4C4 -11 12 -18 18 -24C20 -12 26 -4 42 0C26 4 20 12 18 24C12 18 4 11 -4 4Z'
// A armadura cai da ponta para a base, dois segmentos por degrau, e depois o corpo, do mesmo jeito.
const TAIL: Piece[] = TAIL_LEN.flatMap((len, k) => {
  const [h0, h1] = [TAIL_HALF[k], TAIL_HALF[k + 1]]
  const slot = `tail${k}`
  const off = Math.floor((TAIL_LEN.length - 1 - k) / 2)
  const tailHalfAt = (u: number) => h0 * 0.92 + (h1 * 0.92 + 1 - h0 * 0.92) * u
  const sleeve = {
    ...slab([-3, 0], [len + 2, 0], h0 * 0.92, h1 * 0.92 + 1, 0.4),
    seams: [0.28, 0.56, 0.82].map((u) => open([[len * u, -tailHalfAt(u) * 0.86], [len * u + 1.4, tailHalfAt(u) * 0.86]])).join(''),
    glow: [
      open([[len * 0.1, -h0 * 0.28], [len * 0.84, -h1 * 0.3]]),
      open([[len * 0.1, h0 * 0.28], [len * 0.84, h1 * 0.3]]),
    ].join(''),
    holes: [0.34, 0.52, 0.7].map((u) => oval([len * u, -tailHalfAt(u) * 0.55], 0.78)).join(''),
    bolts: [[2, -h0 * 0.55], [2, h0 * 0.55], [len * 0.9, -h1 * 0.55], [len * 0.9, h1 * 0.55]] as Pt[],
  }
  const spike = fin([len * 0.15, -h0 * 0.82], [len * 0.7, -h1 * 0.85], [len * 0.95, -h0 * 0.85 - 4 - h0 * 0.45])

  // Mecânica interna da cauda: todos estes módulos são peças de estrutura (frame),
  // posicionadas ANTES das carenagens de armadura. Ficam totalmente ocultas enquanto
  // a blindagem está instalada e aparecem somente quando o respectivo painel se solta.
  const innerFrom = FRAME_FROM + off
  const innerRail: Plate = {
    ...slab([len * 0.1, 0], [len * 0.9, 0], Math.max(0.72, h0 * 0.17), Math.max(0.55, h1 * 0.17), 0.18),
    fill: '#1B2935',
    seams: [0.24, 0.5, 0.76].map((u) => open([[len * u, -Math.max(0.65, (h0 * (1 - u) + h1 * u) * 0.2)], [len * u, Math.max(0.65, (h0 * (1 - u) + h1 * u) * 0.2)]])).join(''),
    light: open([[len * 0.16, -h0 * 0.06], [len * 0.82, -h1 * 0.06]]),
  }
  const innerRailPiece = part(slot, 'frame', innerRail, innerFrom)

  /**
   * Cauda movida por tendões, como as de robôs-serpente: um par antagonista de cabos de aço, um no dorso e um no ventre,
   * vai do cabrestante na raiz (vértebra 0) até o terminal na ponta, passando pelos olhais no aro do disco de cada junta.
   * Girar o cabrestante encurta um cabo e solta o outro, e a cauda inteira enverga; ela é o contrapeso do pescoço. Dentro
   * de cada vértebra o cabo vai reto; ele dobra nos olhais, onde as vértebras se encontram.
   */
  const reach = h0 * 0.4
  const last = k === TAIL_LEN.length - 1
  const drumR = h0 * 0.28
  const drumX = len * 0.45
  const [x0, x1] = [k === 0 ? drumX : 0, last ? len * 0.85 : len]
  const tendon = (side: number): Pt[] => [[x0, side * (k === 0 ? drumR : reach)], [x1, side * h1 * 0.4 * (last ? 0.6 : 1)]]
  const tendons = gadget(slot, innerFrom, [len / 2, 0], 0, 1, () => (
    <g>
      {[-1, 1].map((side) => <g key={side}>{wireRope(open(tendon(side)), Math.max(0.5, h0 * 0.045))}</g>)}
      {k > 0 && [-1, 1].map((side) => <circle key={side} cy={side * reach} r={Math.max(0.6, h0 * 0.07)} fill="none" stroke="#C3CED6" strokeWidth={Math.max(0.3, h0 * 0.03)} />)}
      {last && [-1, 1].map((side) => <Metal key={side} art={slab(add(tendon(side)[1], [-1.4, 0]), add(tendon(side)[1], [1.2, 0]), 0.8, 0.7, 0.3)} kind="frame" />)}
    </g>
  ))
  // Cabrestante da raiz: tambor com os cabos enrolados em sentidos opostos, girado pelo motor hidráulico no eixo.
  const capstan = k === 0 ? [part(slot, 'frame', { ...disc([drumX, 0], drumR), seams: [0.5, 0.75].map((f) => oval([drumX, 0], drumR * f)).join('') }, innerFrom)] : []
  /**
   * Encoder da junta: o disco raiado gira com a vértebra, por isso marca o ângulo dela, e só se mexe quando a cauda
   * balança.
   */
  const hubR = Math.max(1.05, Math.min(2.7, h0 * 0.52))
  const encoder = gadget(slot, innerFrom, [0, 0], 0, hubR, () => (
    <g>
      <circle r={hubR} fill="#1C2C39" stroke="#05080B" strokeWidth={0.5} />
      <path d={Array.from({ length: 6 }, (_, j) => `M0 0L${pt(polar(hubR * 0.85, j * 60))}`).join('')} stroke="#AAB8C4" strokeWidth={0.42} />
      <circle r={hubR * 0.3} fill="#071018" stroke="#90A5B5" strokeWidth={0.45} />
      <circle r={hubR * 0.13} fill="#44CFEA" className="cyber-neon" />
    </g>
  ))

  const pieces = [
    part(slot, 'frame', slab([0, 0], [len, 0], Math.max(2.5, h0 * 0.32), Math.max(2, h1 * 0.32), 0.3), FRAME_FROM + off),
    part(slot, 'frame', disc([0, 0], Math.max(3, h0 * 0.42)), FRAME_FROM + off),
    innerRailPiece,
    ...capstan,
    tendons,
    encoder,
    part(slot, 'armor', spike, 2 + off),
    part(slot, 'armor', sleeve, 2 + off, false, k % 2 === 0 ? [len * 0.4, 0] : undefined),
  ]
  if (k < TAIL_LEN.length - 1) return pieces
  // As lâminas são desenhadas em volta da ponta (0, 0); o centro já vem medido no sistema da vértebra.
  const tip = (p: Piece, c: Pt): Piece => ({ ...p, c, draw: (n) => <g transform={`translate(${num(len)} 0)`}>{p.draw(n)}</g> })
  return [
    tip(part(slot, 'frame', { d: SPADE, light: 'M2 -2L28 -0.5', glow: 'M4 0L30 0', c: [14, 0], axis: 0, w: 4 }, FRAME_FROM), [len + 14, 0]),
    ...pieces,
    tip(part(slot, 'armor', { d: SPADE_ARMOR, seams: 'M10 -12L18 0L10 12', light: 'M-1 -3C8 -10 14 -16 18 -21', glow: 'M2 0L36 0', c: [16, 0], axis: 0, w: 5 }, 2), [len + 16, 0]),
  ]
})

// ——— Asas: varetas e estilhaços, só para cair (no corpo, a asa é a do Dragon, com a pele de WingSkin) ———

const wingOf = (slot: string, far: boolean, from: number, pose: WingPose = FOLDED): Piece[] => {
  const { elbow, wrist, tips } = wingJoints(pose)
  const cuts = [0, 0.38, 0.7, 1]
  const straight = (a: Pt, b: Pt) => [a, lerp(a, b, 1 / 3), lerp(a, b, 2 / 3), b]
  const phalanx = (tip: Pt, u0: number, u1: number) => [0, 1, 2, 3].map((k) => fingerAt(wrist, tip, u0 + ((u1 - u0) * k) / 3))
  const detachedActuator = wingActuatorGeometry(3, far, FOLDED)
  const actuatorPiece = gadget(slot, from, detachedActuator.c, detachedActuator.axis, detachedActuator.w, () => (
    <g>
      <path d={detachedActuator.barrel} fill="#263744" stroke="#050A0F" strokeWidth={1.35} strokeLinejoin="round" />
      <path d={detachedActuator.rod} fill="#A7B5BF" stroke="#111B23" strokeWidth={0.85} strokeLinejoin="round" />
      <path d={detachedActuator.highlight} fill="none" stroke="#E1EDF3" strokeWidth={0.65} strokeLinecap="round" />
      <path d={detachedActuator.baseEye} fill="#17232D" stroke="#8799A6" strokeWidth={0.75} />
      <path d={detachedActuator.tipEye} fill="#243642" stroke="#D0DCE4" strokeWidth={0.65} />
      <path d={detachedActuator.pivotCap} fill="#15222C" stroke="#AAB9C4" strokeWidth={0.55} fillRule="evenodd" />
    </g>
  ))
  const detachedHinges = wingJointHardwareGeometry(FOLDED)
  const hingePiece = gadget(slot, from, detachedHinges.c, detachedHinges.axis, detachedHinges.w, () => (
    <g>
      <path d={detachedHinges.housings} fill="#101B24" stroke="#02070B" strokeWidth={1.0} />
      <path d={detachedHinges.rims} fill="none" stroke={far ? '#718391' : '#B7C6D0'} strokeWidth={0.82} />
      <path d={detachedHinges.hubs} fill="#304653" stroke="#D0DCE4" strokeWidth={0.58} />
      <path d={detachedHinges.fasteners} fill="#9AABB6" stroke="#071017" strokeWidth={0.42} />
      <path d={detachedHinges.centers} fill="#071017" stroke="#D8E3E9" strokeWidth={0.42} />
    </g>
  ))
  const belts = wingBeltGeometry(FOLDED)
  const beltPiece = gadget(slot, from, lerp(SHOULDER, elbow, 0.5), angleOf(SHOULDER, elbow), 2, () => (
    <g fill="none" strokeLinecap="round">{BELT_STROKES.map((style, k) => <path key={k} d={belts} {...style} />)}</g>
  ))
  return [
    part(slot, 'frame', tube(straight(SHOULDER, elbow), 5, 3.8), from, far),
    actuatorPiece,
    beltPiece,
    hingePiece,
    part(slot, 'frame', tube(straight(elbow, wrist), 4, 3.2), from, far),
    ...tips.flatMap((tip) => [0, 1, 2].map((j) => part(slot, 'frame', tube(phalanx(tip, cuts[j], cuts[j + 1]), 3 - 2 * cuts[j], 3 - 2 * cuts[j + 1]), from, far))),
    part(slot, 'frame', { d: wingThumb(wrist), c: add(wrist, [-10, -5]), axis: 0, w: 3, fill: 'url(#cyber-claw)' }, from, far),
  ]
}
// Triângulos entre os dedos abertos, nas frações rows do pulso à borda, um por painel em cada fileira.
const wingTriangles = (rows: number[]) => {
  const { wrist, tips } = wingJoints(OPEN)
  const ends = [...tips, [474, 172] as Pt]
  return [0, 1, 2, 3].flatMap((i) => rows.map((u) => [lerp(wrist, ends[i], u), lerp(wrist, ends[i + 1], u), lerp(wrist, lerp(ends[i], ends[i + 1], 0.5), u + 0.24)]))
}
// Estilhaços da blindagem da asa: dois triângulos por painel, que saem quando a placa estoura.
const shardsOf = (slot: string, far: boolean, from: number): Piece[] => wingTriangles([0.35, 0.68]).map((tri) =>
  part(slot, 'armor', { d: poly(tri), glow: open([lerp(tri[0], tri[1], 0.2), lerp(tri[0], tri[1], 0.8)]), light: open([lerp(tri[0], tri[2], 0.15), lerp(tri[0], tri[2], 0.85)]), c: centroid(tri), axis: angleOf(tri[0], tri[1]), w: 1.5 }, from, far))
// Cacos da película radiante: translúcidos, com os microcanais e a borda acesa, que se apagam piscando na queda
// (cyber-neon dentro da pilha) como o líquido que escorre deles.
const filmOf = (slot: string, far: boolean, from: number): Piece[] => wingTriangles([0.22, 0.5, 0.76]).map((tri) =>
  gadget(slot, from, centroid(tri), angleOf(tri[0], tri[1]), 1, () => (
    <g className="cyber-neon" opacity={far ? 0.55 : 1}>
      <path d={poly(tri)} fill="url(#cyber-wing-holo)" stroke={NEON} strokeWidth={0.6} strokeOpacity={0.8} strokeLinejoin="round" />
      <path d={poly(tri)} fill="url(#cyber-scan)" opacity={0.6} />
      <path d={open([lerp(tri[0], tri[1], 0.5), tri[2]])} stroke="#C8FCFF" strokeWidth={0.5} opacity={0.6} />
    </g>
  )))
// A asa de lá estoura a placa no degrau 3 e a de cá no 5; a película de lá rompe em cacos no 7 e a de cá no 9. A de
// lá se solta a 25% (o detach do Dragon, degrau 15), a de cá só na derrota.
const FAR_SHARDS = 3
const NEAR_SHARDS = 5
const FAR_BARE = 7
const NEAR_BARE = 9

// Na ordem do desenho, do fundo para a frente.
const PIECES: Piece[] = [
  ...wingOf('farWing', true, 15), ...shardsOf('farWing', true, FAR_SHARDS), ...filmOf('farWing', true, FAR_BARE), ...limbOf(FRONT_LIMB, 'farFront'), ...limbOf(HIND_LIMB, 'farHind'), ...TAIL,
  ...TORSO_PIECES, ...wingOf('wing', false, 20), ...shardsOf('wing', false, NEAR_SHARDS), ...filmOf('wing', false, NEAR_BARE), ...NECK_PIECES, ...HEAD, ...JAW,
  ...limbOf(HIND_LIMB, 'hind'), ...limbOf(FRONT_LIMB, 'front'),
]
const INDEX = new Map(PIECES.map((p, i) => [p, i]))
const BY_SLOT = new Map<string, Piece[]>()
PIECES.forEach((p) => BY_SLOT.set(p.slot, [...(BY_SLOT.get(p.slot) ?? []), p]))
// Patas de trás, que caem juntas quando ele para (degrau 17) e ficam no chão até o fim.
const HIND_LATE = new Set(PIECES.filter((p) => /^(far)?[hH]ind-?\d$/.test(p.slot) && p.from === STEPS))
const HEAD_SLOTS = new Set(['head', 'jaw'])

// Peças no corpo agora, para as que caem partirem de onde estão (ver placed).
const LIVE = new Map<Piece, SVGGElement>()
// Peças da parte que ainda estão no corpo (from > upTo) e, por cima, as faíscas de onde as outras saíram, enquanto a
// parte tiver corpo e ele não estiver derrotado.
const draw = (slot: string, n: number, upTo = n, motion?: DrawMotion) => {
  const own = BY_SLOT.get(slot) ?? []
  const alive = n < STEPS && own.some((p) => p.kind === 'frame' && p.from > upTo)
  return (
    <>
      {own.filter((p) => p.from > upTo).map((p) => <g key={INDEX.get(p)} ref={(el) => (el ? LIVE.set(p, el) : LIVE.delete(p))}>{p.draw(n, motion)}</g>)}
      {alive && !STILL && own.filter((p) => p.spark && p.from <= upTo).map((p) => <Sparks key={`s${INDEX.get(p)}`} at={p.spark as Pt} seed={INDEX.get(p) ?? 0} />)}
    </>
  )
}

/**
 * Faíscas de onde uma peça saiu: a cada período um clarão, um arco elétrico curto e quatro fagulhas que saltam e caem
 * em parábola, cada parte com o próprio ritmo (sorteado pela semente, sempre igual).
 */
const zigzag = (seed: number) => {
  const a = noise(seed + 9) * 360
  return open(samples(5).map((u, k): Pt => add(polar(u * 11, a), polar((k % 2 ? 1 : -1) * (k > 0 && k < 5 ? 2.4 : 0), a + 90))))
}
function Sparks({ at: [x, y], seed }: { at: Pt; seed: number }) {
  const period = 1.3 + noise(seed) * 1.7
  const dur = `${num(period)}s`
  const begin = (k: number) => `${num(-noise(seed + 1) * period - k * 0.06)}s`
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      <circle r={6} fill="url(#cyber-flash)" opacity={0}>
        <animate attributeName="opacity" values="0;1;0.3;0;0" keyTimes="0;0.04;0.1;0.2;1" dur={dur} begin={begin(0)} repeatCount="indefinite" />
      </circle>
      <path d={zigzag(seed)} fill="none" stroke="#C8FCFF" strokeWidth={0.8} strokeLinecap="round" opacity={0}>
        <animate attributeName="opacity" values="0;1;0;1;0;0" keyTimes="0;0.03;0.06;0.09;0.13;1" dur={dur} begin={begin(0)} repeatCount="indefinite" />
      </path>
      {[0, 1, 2, 3].map((k) => {
        const dx = (noise(seed + k * 5 + 2) - 0.5) * 34
        const rise = 7 + noise(seed + k * 5 + 3) * 12
        const fall = 12 + noise(seed + k * 5 + 4) * 22
        const f = Math.min(0.9, (0.45 + noise(seed + k * 5 + 5) * 0.4) / period)
        return (
          <path key={k} d="M-2.6 0H0.8" stroke={k % 2 ? SPARK : '#FFFFFF'} strokeWidth={k % 2 ? 0.9 : 0.7} strokeLinecap="round" opacity={0}>
            <animateMotion path={`M0 0Q${num(dx * 0.5)} ${num(-rise * 2)} ${num(dx)} ${num(fall)}`} keyPoints="0;1;1" keyTimes={`0;${num(f)};1`} calcMode="linear" rotate="auto" dur={dur} begin={begin(k)} repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0.9;0;0" keyTimes={`0;${num(f * 0.6)};${num(f)};1`} dur={dur} begin={begin(k)} repeatCount="indefinite" />
          </path>
        )
      })}
    </g>
  )
}

// Onde fica, no desenho todo, o sistema de cada parte em pé: cabeça (o HEAD_FIT do Dragon), vértebras da cauda e as
// partes do lado de lá, deslocadas como no Dragon.
const OFFSET: Record<string, Pt> = { farFront: [24, -3], farHind: [32, -4], farWing: FAR_WING_OFFSET }
const placeOf = (slot: string) => {
  if (HEAD_SLOTS.has(slot)) return { tf: HEAD_FIT, map: ([x, y]: Pt): Pt => [(x - 284) * 0.72 + 272, (y - 104) * 0.72 + 92], rot: 0, k: 0.72 }
  const tail = /^tail(\d)$/.exec(slot)
  if (tail) {
    const k = Number(tail[1])
    return { tf: `translate(${pt(TAIL_REST[k])}) rotate(${num(TAIL_PITCH[k])})`, map: (p: Pt) => add(TAIL_REST[k], turn(p, TAIL_PITCH[k])), rot: TAIL_PITCH[k], k: 1 }
  }
  const o = OFFSET[slot.replace(/-?\d$/, '')] ?? [0, 0]
  return { tf: `translate(${pt(o)})`, map: (p: Pt) => add(p, o), rot: 0, k: 1 }
}

const GROUND = 306
type Spot = { tf: string; c: Pt; rot: number; k: number }
/**
 * Onde a peça está ao cair: a matriz dela no desenho, lida ainda no corpo (o DOM é o do degrau anterior quando a pilha
 * monta), com a pose, a inclinação e o passo daquele instante; sem ela, a pose em pé (placeOf).
 */
const placed = (p: Piece): Spot => {
  // As asas o Dragon desenha sozinho: a peça vai no sistema da asa que ele marca.
  const el = LIVE.get(p) ?? (LIVE.values().next().value?.closest('svg.dragon')?.querySelector<SVGGElement>(`[data-wing="${p.slot}"]`) ?? undefined)
  const root = el?.closest<SVGSVGElement>('svg.dragon')?.getScreenCTM()
  const own = el?.getScreenCTM()
  if (root && own) {
    const m = root.inverse().multiply(own)
    return { tf: `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => v.toFixed(3)).join(' ')})`, c: [m.a * p.c[0] + m.c * p.c[1] + m.e, m.b * p.c[0] + m.d * p.c[1] + m.f], rot: (Math.atan2(m.b, m.a) * 180) / Math.PI, k: Math.hypot(m.a, m.b) }
  }
  const { tf, map, rot, k } = placeOf(p.slot)
  return { tf: `translate(-24 0) ${tf}`, c: add(map(p.c), [-24, 0]), rot, k }
}

// Raios do estouro de uma placa ao se soltar.
const RAYS = Array.from({ length: 8 }, (_, k) => {
  const a = k * 45 + noise(k + 70) * 20
  return `M${pt(polar(3, a))}L${pt(polar(9 + noise(k + 80) * 6, a))}`
}).join('')

/**
 * Peças caindo de onde estão até o chão, girando até deitar e quicando (o index.css anima, com as classes do dragão de
 * ossos); a placa que estoura solta um clarão com raios e o neon dela morre piscando. Soltas em vida (speed), correm
 * para trás com o chão e somem; paradas, ficam no chão. A pilha pode crescer: cada peça nova lê o lugar ao entrar e só
 * ela cai, as outras seguem deitadas.
 */
function Pile({ pieces, n, speed }: { pieces: Piece[]; n: number; speed?: number }) {
  const [spots] = useState(() => new Map<Piece, Spot>())
  ;[...spots.keys()].filter((p) => !pieces.includes(p)).forEach((p) => spots.delete(p))
  pieces.forEach((p) => spots.has(p) || spots.set(p, placed(p)))
  return (
    <g className="cyber-pile">
      {pieces.map((p) => {
        const i = INDEX.get(p) ?? 0
        const { tf, c: [cx, cy], rot, k } = spots.get(p) as Spot
        const a = (((p.axis + rot) % 180) + 180) % 180
        const dy = Math.max(0, GROUND - p.w * k - cy)
        const dur = 0.35 + Math.sqrt(dy) / 22
        const delay = noise(i + 3) * 0.6
        const style = { transformOrigin: `${num(cx)}px ${num(cy)}px`, '--dx': `${num((noise(i + 1) - 0.5) * 90)}px`, '--dy': `${num(dy)}px`, '--turn': `${num((a <= 90 ? -a : 180 - a) + (noise(i + 7) - 0.5) * 14)}deg`, '--dur': `${num(dur)}s`, '--delay': `${num(delay)}s` } as CSSProperties
        const burst = p.kind === 'armor' && !STILL && (
          <g transform={`translate(${num(cx)} ${num(cy)})`}>
            <g className="cyber-burst" style={{ '--delay': `${num(delay)}s` } as CSSProperties}>
              <circle r={7} fill="url(#cyber-flash)" />
              <path d={RAYS} stroke={SPARK} strokeWidth={0.9} strokeLinecap="round" />
            </g>
          </g>
        )
        const piece = <g className="bone-fall" style={style}><g transform={tf}>{p.draw(n)}</g></g>
        if (!speed) return <g key={i}>{burst}{piece}</g>
        return <g key={i} className="bone-slide" style={{ '--slide': `${num(speed * 1.6)}px`, '--start': `${num(delay + dur + 0.2)}s` } as CSSProperties}>{burst}{piece}</g>
      })}
    </g>
  )
}

/**
 * Microturbina no peito, vista pelo eixo sob a carcaça (HOUSING): o brilho da câmara de combustão, as palhetas fixas
 * do estator em volta e a roda da turbina girando, com o alternador no miolo. A chama pobre de querosene queima azul;
 * com o corpo exposto ela trabalha forçada, rica e vermelha; sem arrefecimento (degrau 15) entra em surto, e parada
 * (degrau 17) falha e quase apaga entre as piscadas. Sem os tanques (FLAMEOUT) a chama morre: a câmara esfria, a roda
 * perde o giro até parar e o surto acaba, porque não há mais o que queimar. A bateria (BATTERY) cobre os picos e a
 * partida, e o que resta depois disso.
 */
// Cor do que só brilhava com a chama acesa, depois do FLAMEOUT.
const EMBER = '#4A3A36'
function Core({ n }: { n: number }) {
  const red = n >= FRAME_FROM
  const unstable = n >= COOLANT_FAILURE_STEP
  const out = n >= FLAMEOUT
  const surging = unstable && !out && !STILL
  // Atrás da fileira de baixo do flanco a turbina não aparece: a roda, o anel e o pulso do brilho só giram depois.
  const spinning = !STILL && !out && n >= LOW_FLANK
  const beat = n >= PINNED ? 0.45 : red ? 0.9 : 1.8
  const tone = red ? '-red' : ''
  const active = out ? '#5C4A44' : red ? '#FF8A63' : '#A9F8FF'
  const unstableTone = red ? '#FF8A63' : '#F0B85C'
  const t0 = useRuptureAt(unstable)
  const tOut = useContext(ClockContext).since('flameout', out)
  const instabilityBegin = at3(t0 + COOLANT_DAMAGE_DURATION)
  return (
    <g className="cyber-power" transform={`translate(${pt(CORE)})`} style={{ '--at': '-0.4s' } as CSSProperties}>
      <g>
        {/* Sem o líquido circulando, a turbina superaquece e entra em surto: pulsos irregulares de chama e de rotação.
            Começam COOLANT_DAMAGE_DURATION depois da ruptura, o tempo de a câmara esquentar sem o líquido (ver o brilho
            de calor abaixo), contados do mesmo instante em que a mangueira rompe e o fluxo para. */}
        {surging && (
          <>
            <animateTransform
              attributeName="transform"
              type="scale"
              values="1 1;1.045 1.045;0.985 0.985;1.065 1.065;0.972 0.972;1.03 1.03;1 1"
              keyTimes="0;0.14;0.29;0.47;0.63;0.82;1"
              dur="0.86s"
              begin={instabilityBegin}
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="1;0.78;1;0.62;0.96;0.48;1"
              keyTimes="0;0.13;0.3;0.48;0.66;0.84;1"
              dur="0.86s"
              begin={instabilityBegin}
              repeatCount="indefinite"
            />
          </>
        )}
      {/* Brilho da câmara de combustão anular, a camisa dela e os oito injetores de combustível em volta. */}
      {out ? (
        // Câmara apagada: a brasa da camisa esfria a partir do instante em que a chama morre.
        <circle r={27} fill={`url(#cyber-core${tone})`} opacity={0.05}>
          {!STILL && <animate attributeName="opacity" values="0.52;0.05" dur="2.5s" begin={at3(tOut)} fill="freeze" />}
        </circle>
      ) : (
        <circle r={31} fill={`url(#cyber-core${tone})`} opacity={unstable && STILL ? 0.34 : 0.52}>
          {spinning && <animate attributeName="r" values="27;33;27" dur={`${beat}s`} repeatCount="indefinite" />}
          {surging && <animate attributeName="opacity" values="0.52;0.27;0.68;0.2;0.52" keyTimes="0;0.18;0.42;0.7;1" dur="0.74s" begin={instabilityBegin} repeatCount="indefinite" />}
        </circle>
      )}
      {/* Calor subindo desde a ruptura: a câmara sem líquido acende até o instante do surto. */}
      {unstable && !out && (
        <circle r={24} fill="url(#cyber-flash)" opacity={STILL ? 0.4 : 0}>
          {!STILL && <animate attributeName="opacity" values="0;0.5" dur={`${COOLANT_DAMAGE_DURATION}s`} begin={at3(t0)} fill="freeze" />}
        </circle>
      )}
      <circle r={29.2} fill="none" stroke="#101B25" strokeWidth={3.2} opacity={0.92} />
      <circle r={29.2} fill="none" stroke={red ? '#A84C39' : '#6D899A'} strokeWidth={0.75} strokeDasharray="4 2.5" opacity={0.9} />
      {Array.from({ length: 8 }, (_, k) => (
        <g key={k} transform={`rotate(${k * 45})`}>
          <rect x={-1.55} y={-32.2} width={3.1} height={6.3} rx={0.7} fill="#202D38" stroke="#05080B" strokeWidth={0.55} />
          <path d="M-0.7 -30.9H0.7M-0.7 -28.7H0.7" stroke={out ? EMBER : red ? '#FF885F' : '#65E9FF'} strokeWidth={0.7} />
          <circle cx={0} cy={-26.2} r={0.82} fill={out ? EMBER : red ? '#FF8A61' : '#C4F8FF'} />
        </g>
      ))}
      <circle r={25.5} fill="none" stroke={red ? '#8D3E31' : '#286B81'} strokeWidth={1.15} strokeDasharray="7 2 1 2" opacity={0.8} />
      <circle r={22} fill="none" stroke={out ? EMBER : red ? '#FF6849' : '#54DFF4'} strokeWidth={0.65} strokeDasharray="1.2 2.2" opacity={0.72} />
      <g>
        <circle r={18.4} fill="none" stroke={active} strokeWidth={0.9} strokeDasharray="11 2.4 2 2.4" opacity={0.9}>
          {spinning && <animateTransform attributeName="transform" type="rotate" values="0;360" dur={`${beat * 3}s`} repeatCount="indefinite" />}
        </circle>
        <circle r={15.8} fill="none" stroke={red ? '#A83C2C' : '#2A8297'} strokeWidth={0.65} strokeDasharray="2 1.8" opacity={0.85} />
      </g>
      {/* Doze palhetas do estator, inclinadas para dar giro ao gás; as quatro maiores são os montantes do mancal. */}
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * 30 * Math.PI) / 180
        const r0 = k % 3 === 0 ? 12.4 : 14.1
        const r1 = k % 3 === 0 ? 19.7 : 17.1
        const lean = k % 3 === 0 ? 0 : 0.22
        const x0 = Math.cos(a) * r0
        const y0 = Math.sin(a) * r0
        const x1 = Math.cos(a + lean) * r1
        const y1 = Math.sin(a + lean) * r1
        return (
          <g key={k}>
            <path d={`M${num(x0)} ${num(y0)}L${num(x1)} ${num(y1)}`} stroke="#07131B" strokeWidth={2.1} strokeLinecap="round" />
            <path d={`M${num(x0)} ${num(y0)}L${num(x1)} ${num(y1)}`} stroke={active} strokeWidth={k % 3 === 0 ? 1.15 : 0.62} strokeLinecap="round" opacity={k % 3 === 0 ? 1 : 0.58} />
            <circle cx={num(x1)} cy={num(y1)} r={k % 3 === 0 ? 1.05 : 0.62} fill={out ? EMBER : red ? '#FF9B7F' : '#D5FCFF'} />
          </g>
        )
      })}
      {/* Roda da turbina: catorze pás curvas no disco; depois da falha do líquido, perde estabilidade e oscila no mancal. */}
      <g>
        <g>
          <circle r={10.3} fill="#08131B" stroke={unstable && !red && STILL ? '#B98743' : red ? '#C94A34' : '#3A9BB0'} strokeWidth={0.9} />
          <circle r={8.2} fill="none" stroke={unstable && !red && STILL ? '#E5B65E' : red ? '#FF795B' : '#6DEBFF'} strokeWidth={1.1} strokeDasharray="3.8 1.5" />
          {/* Sem chama, a roda perde o giro pela inércia até parar. */}
          {!STILL && (out
            ? <animateTransform attributeName="transform" type="rotate" values="0;-420" dur="3.2s" calcMode="spline" keyTimes="0;1" keySplines=".1 .6 .3 1" begin={at3(tOut)} fill="freeze" />
            : spinning && <animateTransform attributeName="transform" type="rotate" values="0;-360" dur={`${beat * 1.7}s`} repeatCount="indefinite" />)}
          {Array.from({ length: 14 }, (_, k) => {
            const a = (k * 360 / 14 * Math.PI) / 180
            const p1 = [Math.cos(a) * 3.4, Math.sin(a) * 3.4]
            const p2 = [Math.cos(a - 0.12) * 6.2, Math.sin(a - 0.12) * 6.2]
            const p3 = [Math.cos(a - 0.42) * 8, Math.sin(a - 0.42) * 8]
            return <path key={k} d={`M${num(p1[0])} ${num(p1[1])}Q${num(p2[0])} ${num(p2[1])} ${num(p3[0])} ${num(p3[1])}`} fill="none" stroke={k % 2 ? '#85C9DA' : '#E4F8FF'} strokeWidth={0.7} opacity={0.9} />
          })}
        </g>
        {surging && <animateTransform attributeName="transform" type="rotate" values="0;2.8;-2.2;3.6;-1.4;0" keyTimes="0;0.18;0.39;0.62;0.82;1" dur="0.72s" begin={instabilityBegin} repeatCount="indefinite" additive="sum" />}
      </g>
      {/* O anel de instabilidade surge somente depois do pulso de ruptura da refrigeração e some com a chama. */}
      {unstable && !out && (
        <g>
          <circle r={5.25} fill="none" stroke={unstableTone} strokeWidth={0.85} strokeDasharray="1.1 1.6" opacity={STILL ? 0.82 : 0}>
            {!STILL && <animate attributeName="opacity" values="0;0.85;0.2;0.72;0.12;0.9;0.18" keyTimes="0;0.08;0.22;0.42;0.58;0.78;1" dur="0.78s" begin={instabilityBegin} repeatCount="indefinite" />}
          </circle>
          <path d="M-6.4 -4.1L-3.9 -1.8L-5.1 0.2M5.9 3.5L3.7 1.6L5.0 -0.4" fill="none" stroke={unstableTone} strokeWidth={0.9} strokeLinecap="round" opacity={STILL ? 0.72 : 0}>
            {!STILL && <animate attributeName="opacity" values="0;0.95;0.15;0.85;0.1" dur="0.66s" begin={instabilityBegin} repeatCount="indefinite" />}
          </path>
        </g>
      )}
      <circle r={4.4} fill={out ? '#2E2420' : unstable && !red && STILL ? '#D8C28D' : red ? '#FFD8C8' : '#E8FFFF'} stroke={out ? EMBER : unstable && !red && STILL ? '#F0B85C' : red ? '#FF7758' : '#65EFFF'} strokeWidth={0.7}>
        {n >= PINNED && !out && !STILL && <animate attributeName="opacity" values="1;0.15;1;0.6;1;0.1;1" keyTimes="0;0.1;0.2;0.45;0.5;0.8;1" dur="1.1s" repeatCount="indefinite" />}
        {surging && (
          <>
            <animate attributeName="opacity" values="1;0.5;0.98;0.18;0.86;0.28;1" keyTimes="0;0.12;0.29;0.47;0.65;0.84;1" dur="0.86s" begin={instabilityBegin} repeatCount="indefinite" />
            <animate attributeName="r" values="4.4;5.25;3.65;5.05;3.8;4.9;4.4" keyTimes="0;0.14;0.31;0.49;0.68;0.86;1" dur="0.86s" begin={instabilityBegin} repeatCount="indefinite" />
          </>
        )}
      </circle>
      {/* Três termopares do gás de escape ao redor do miolo. */}
      {[-90, 30, 150].map((a, k) => {
        const x = Math.cos((a * Math.PI) / 180) * 22
        const y = Math.sin((a * Math.PI) / 180) * 22
        return <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
          <circle r={2.1} fill="#08121A" stroke="#AFC1CE" strokeWidth={0.6} />
          <circle r={0.78} fill={k === 1 && red ? '#FF593D' : k === 1 && unstable ? unstableTone : '#65F3FF'} className="cyber-neon" />
        </g>
      })}
      </g>
    </g>
  )
}

// Tubo de líquido sobre uma forma da asa: camisa escura, fluido e reflexo; drenado, o fluido escurece.
function WingTube({ href, width, drained, clip }: { href: string; width: number; drained: boolean; clip?: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round" clipPath={clip}>
      <use href={href} stroke="#03080D" strokeWidth={width + 1.2} />
      <use href={href} stroke={drained ? '#285567' : '#45D4F0'} strokeWidth={width} />
      <use href={href} stroke="#D7FAFF" strokeWidth={width * 0.25} opacity={drained ? 0.15 : 0.6} transform="translate(-0.25 -0.3)" />
    </g>
  )
}

/**
 * A asa é o radiador do circuito de arrefecimento. O líquido, fluorescente como o do tórax, chega pelo coletor rente ao
 * úmero e ao rádio e se espalha pelas nervuras até a borda de fuga; o neon das nervuras é ele correndo nos canais.
 * Blindada, a membrana de liga com a malha de painéis tem os canais fresados nela. Sem as placas fica a película
 * radiante: um filme fino e translúcido com microcanais (as linhas de varredura) por onde o líquido se espalha e
 * brilha; furada, perde pressão e tremeluz. No degrau 7 (a de lá) ou 9 (a de cá) a película se parte em cacos que
 * caem apagando (filmOf), e fica só o coletor nos ossos,
 * que esvazia quando o circuito rompe (COOLANT_FAILURE_STEP).
 */
function WingSkin({ id, far, n }: { id: string; far: boolean; n: number }) {
  const feed = <WingTube href={`#${id}-feed`} width={far ? 1.6 : 2} drained={n >= COOLANT_FAILURE_STEP} />
  if (n >= (far ? FAR_BARE : NEAR_BARE)) return feed
  if (n < (far ? FAR_SHARDS : NEAR_SHARDS)) {
    return (
      <g>
        <use href={`#${id}-membrane`} fill={far ? '#121A23' : '#1E2A37'} fillRule="evenodd" stroke="#04070A" strokeWidth={1} />
        <use href={`#${id}-membrane`} fill="url(#cyber-wing-plates)" fillRule="evenodd" opacity={far ? 0.45 : 1} />
        <use href={`#${id}-membrane`} fill="url(#cyber-wing-sheen)" fillRule="evenodd" opacity={far ? 0.3 : 0.7} />
        <use className="cyber-neon" href={`#${id}-veins`} fill="none" stroke={NEON} strokeWidth={0.9} opacity={far ? 0.3 : 0.8} clipPath={`url(#${id}-clip)`} />
        {feed}
      </g>
    )
  }
  return (
    <g>
      <g className="cyber-flicker">
        <use href={`#${id}-membrane`} fill="url(#cyber-wing-holo)" fillRule="evenodd" stroke={NEON} strokeWidth={0.6} strokeOpacity={0.7} opacity={far ? 0.4 : 0.75} />
        <use href={`#${id}-membrane`} fill="url(#cyber-scan)" fillRule="evenodd" opacity={far ? 0.3 : 0.6} />
        <use href={`#${id}-veins`} fill="none" stroke="#C8FCFF" strokeWidth={0.5} opacity={0.5} clipPath={`url(#${id}-clip)`} />
      </g>
      {feed}
    </g>
  )
}

// Degradês, padrões e filtros das peças, da doca e da pele da asa.
function Defs() {
  return (
    <defs>
      <linearGradient id="cyber-armor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5E7388" />
        <stop offset=".35" stopColor="#2E3C4C" />
        <stop offset=".8" stopColor="#18212C" />
        <stop offset="1" stopColor="#0E141B" />
      </linearGradient>
      <linearGradient id="cyber-armor-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3542" />
        <stop offset="1" stopColor="#0C1117" />
      </linearGradient>
      <linearGradient id="cyber-frame" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#EEF3F7" />
        <stop offset=".4" stopColor="#A6B2BD" />
        <stop offset=".75" stopColor="#66727E" />
        <stop offset="1" stopColor="#3A444E" />
      </linearGradient>
      <linearGradient id="cyber-frame-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7A8692" />
        <stop offset="1" stopColor="#2E363E" />
      </linearGradient>
      <linearGradient id="cyber-piston-recessed" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#687783" />
        <stop offset="0.38" stopColor="#394854" />
        <stop offset="0.78" stopColor="#202C36" />
        <stop offset="1" stopColor="#121B23" />
      </linearGradient>
      <linearGradient id="cyber-piston-recessed-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#46545F" />
        <stop offset="0.55" stopColor="#26323C" />
        <stop offset="1" stopColor="#111920" />
      </linearGradient>
      <linearGradient id="cyber-piston-rod" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DCE7EF" />
        <stop offset="0.32" stopColor="#8495A3" />
        <stop offset="0.62" stopColor="#52616E" />
        <stop offset="1" stopColor="#202B35" />
      </linearGradient>
      <linearGradient id="cyber-piston-rod-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8C9AA5" />
        <stop offset="0.55" stopColor="#53616C" />
        <stop offset="1" stopColor="#202A33" />
      </linearGradient>
      <linearGradient id="cyber-claw" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F4F8FB" />
        <stop offset=".5" stopColor="#8E9AA6" />
        <stop offset="1" stopColor="#252C33" />
      </linearGradient>
      <radialGradient id="cyber-core">
        <stop offset="0" stopColor="#F2FFFF" />
        <stop offset=".3" stopColor="#5FF4FF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#0A4A66" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="cyber-core-red">
        <stop offset="0" stopColor="#FFF2E8" />
        <stop offset=".3" stopColor="#FF5A3A" stopOpacity={0.85} />
        <stop offset="1" stopColor="#661A0A" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="cyber-flash">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".35" stopColor="#FFE58A" stopOpacity={0.8} />
        <stop offset="1" stopColor="#FF8A3A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="cyber-wing-sheen" gradientUnits="userSpaceOnUse" x1="340" y1="20" x2="560" y2="190">
        <stop offset="0" stopColor="#8FB0CC" stopOpacity={0.4} />
        <stop offset=".5" stopColor="#8FB0CC" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.5} />
      </linearGradient>
      {/* Malha de painéis da asa blindada: losangos de liga com as frestas e um rebite em cada nó. */}
      <pattern id="cyber-wing-plates" patternUnits="userSpaceOnUse" width="16" height="12">
        <path d="M0 6L8 0L16 6L8 12Z" fill="none" stroke="#06090C" strokeWidth={0.8} />
        <path d="M1.2 6L8 1" stroke="#7F98AE" strokeWidth={0.5} opacity={0.6} />
        <circle cx={8} cy={0} r={0.7} fill="#9FB6CC" />
        <circle cx={0} cy={6} r={0.7} fill="#9FB6CC" />
      </pattern>
      {/* Película radiante: o líquido fluorescente brilhando pelo filme translúcido, e os microcanais dele. */}
      <linearGradient id="cyber-wing-holo" gradientUnits="userSpaceOnUse" x1="340" y1="20" x2="520" y2="190">
        <stop offset="0" stopColor={NEON} stopOpacity={0.5} />
        <stop offset="1" stopColor="#1A6AFF" stopOpacity={0.08} />
      </linearGradient>
      <pattern id="cyber-scan" patternUnits="userSpaceOnUse" width="6" height="3">
        <path d="M0 0.5H6" stroke="#C8FCFF" strokeWidth={0.5} />
      </pattern>
      {/* Faixas pretas e amarelas do pórtico e do chão da doca. */}
      <pattern id="cyber-hazard" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(45)">
        <rect width="12" height="12" fill="#E8B320" />
        <rect width="6" height="12" fill="#14171A" />
      </pattern>
      <filter id="cyber-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" /></filter>
      {/* Abaixo da viga do pórtico, onde a talha recolhe os cabos de carga. */}
      <clipPath id="cyber-reel"><rect x="0" y="42" width="680" height="300" /></clipPath>
      {/* Fenda estreita entre a bochecha e o protetor mandibular: só um trecho do atuador fica à mostra. */}
      <clipPath id="cyber-jaw-piston-window"><path d="M262.5 121.5Q266.5 115 270 109L272.8 111Q269 118 265 123.5Z" /></clipPath>
    </defs>
  )
}

/**
 * Canhão de laser no dorso. O braço dorme deitado sobre o dorso, sob a asa, e se ergue no vão entre o pescoço e a asa.
 * A cabeça aponta a lente para o alvo de cada tiro (SHOTS, no relógio do cenário), carrega com a bobina acendendo,
 * dispara com o clarão e o recuo, esfria em brasa e volta a deitar. O braço fica no tronco, que só balança com o passo:
 * a cabeça do dragão gira em CSS, num relógio que não é o do cenário, e erraria o alvo.
 */
const TURRET_MOUNT: Pt = [386, 154]
const TURRET_TIP = add(TURRET, [24, 0])
const TURRET_ARM = dist(TURRET_MOUNT, TURRET_TIP)
const ARM_UP = angleOf(TURRET_MOUNT, TURRET_TIP)
const ARM_REST = -5
function LaserTurret({ armed }: { armed: boolean }) {
  const track = (rest: number | string, keys: (shot: Shot) => [number, number | string][]) =>
    armed && !STILL ? timeline(LASER_LOOP, `${rest}`, SHOTS.flatMap((shot) => keys(shot).map(([t, v]): [number, string] => [t, typeof v === 'number' ? num(v) : v])), true) : undefined
  const arm = track(ARM_REST, ({ at }) => [[at - 3.2, ARM_REST], [at - 2.2, ARM_UP], [at + 1.8, ARM_UP], [at + 2.8, ARM_REST]])
  const aim = track(-ARM_REST, ({ at, aim }) => [[at - 3.2, -ARM_REST], [at - 2.2, -ARM_UP], [at - 1.4, aim - ARM_UP], [at + 0.9, aim - ARM_UP], [at + 1.8, -ARM_UP], [at + 2.8, -ARM_REST]])
  const recoil = track('0 0', ({ at }) => [[at, '0 0'], [at + 0.06, '2.2 0'], [at + 0.6, '0 0']])
  const charge = track(0, ({ at }) => [[at - 1.3, 0], [at, 1], [at + 0.7, 1], [at + 0.8, 0]])
  const flash = track(0, ({ at }) => [[at - 0.01, 0], [at + 0.03, 1], [at + 0.7, 0.8], [at + 0.85, 0]])
  const heat = track(0, ({ at }) => [[at + 0.6, 0], [at + 0.9, 0.9], [at + 3, 0]])
  return (
    <g transform={`translate(${pt(TURRET_MOUNT)})`}>
      <g transform={`rotate(${ARM_REST})`}>
        {arm && <animateTransform attributeName="transform" type="rotate" {...arm} />}
        <rect x={-3} y={-2.6} width={TURRET_ARM + 3} height={5.2} rx={2.6} fill="url(#cyber-armor)" stroke="#070B10" strokeWidth={1} />
        <path d={`M5 3.6H${num(TURRET_ARM * 0.7)}`} stroke="#8A97A3" strokeWidth={1.3} strokeLinecap="round" />
        <path d={`M4 0H${num(TURRET_ARM - 5)}`} stroke="#5FF4FF" strokeWidth={0.6} opacity={0.6} />
        <circle r={3.4} fill="#1B2935" stroke="#070B10" strokeWidth={0.8} />
        <circle r={1} fill="#8A97A3" />
        <g transform={`translate(${num(TURRET_ARM)} 0)`}>
          <g transform={`rotate(${-ARM_REST})`}>
            {aim && <animateTransform attributeName="transform" type="rotate" {...aim} />}
            <g>
              {recoil && <animateTransform attributeName="transform" type="translate" {...recoil} />}
              <rect x={-BARREL} y={-1.9} width={BARREL - 4} height={3.8} rx={1} fill="#1B2935" stroke="#070B10" strokeWidth={0.8} />
              <rect x={-BARREL + 1} y={-1.3} width={BARREL - 6} height={2.6} rx={0.8} fill="#FF7A2A" opacity={0}>
                {heat && <animate attributeName="opacity" {...heat} />}
              </rect>
              <path d={`M${-BARREL + 3} -2.2V2.2M${-BARREL + 5.5} -2.2V2.2M${-BARREL + 8} -2.2V2.2`} stroke="#2A3846" strokeWidth={1.1} />
              <path d={`M${-BARREL + 3} -2.2V2.2M${-BARREL + 5.5} -2.2V2.2M${-BARREL + 8} -2.2V2.2`} stroke="#5FF4FF" strokeWidth={0.7} opacity={0}>
                {charge && <animate attributeName="opacity" {...charge} />}
              </path>
              <rect x={-6} y={-5} width={13} height={10} rx={3} fill="url(#cyber-armor)" stroke="#070B10" strokeWidth={1} />
              <path d="M1.5 -3.6V3.6M3.5 -3.6V3.6M5.5 -3.6V3.6" stroke="#252C33" strokeWidth={0.7} />
              <circle cx={-3} cy={-2.6} r={0.7} fill="#5FF4FF" />
              <circle cx={-BARREL} r={2.4} fill="#04131A" stroke="#8A97A3" strokeWidth={0.7} />
              <circle cx={-BARREL} r={1.3} fill="#5FF4FF" opacity={0.45} />
              <circle cx={-BARREL} r={5} fill="url(#cyber-core)" opacity={0}>
                {charge && <animate attributeName="opacity" {...charge} />}
              </circle>
            </g>
            <circle cx={-BARREL - 1} r={10} fill="url(#cyber-core)" opacity={0}>
              {flash && <animate attributeName="opacity" {...flash} />}
            </circle>
          </g>
        </g>
      </g>
    </g>
  )
}

type Drop = { n: number; lo: number; moved: number }

/**
 * Cenário e peças caídas atrás do corpo. Em movimento, as que caem no degrau (de lo até n) correm com o chão e somem.
 * Parado, uma pilha só, que cresce: as patas de trás (degrau 17), o que cai depois e, na derrota, o que pulou degraus.
 * Num svg interno, que o CSS da derrota não desce junto com o corpo.
 */
function Scene({ s, n, drop, speed, background = true }: { s: number; n: number; drop: Drop; speed: number; background?: boolean }) {
  const pinned = n < STEPS ? n >= PINNED : drop.lo >= PINNED
  const still = PIECES.filter((p) => (p.from > drop.moved && p.from <= Math.min(n, SLUMP)) || (pinned && HIND_LATE.has(p)))
  return (
    <>
      <Defs />
      {background ? <Keihin s={s} speed={speed} armed={s < 3} /> : <g data-cyber-scene-placeholder="true" />}
      {background && s < 4 && <Rampage speed={speed} />}
      <svg overflow="visible">
        {drop.n === n && n <= MOVING && n > drop.lo && <Pile key={`${drop.lo}-${n}`} pieces={PIECES.filter((p) => p.from > drop.lo && p.from <= n)} n={n} speed={speed} />}
        <Pile key="cyber-still-pile" pieces={still} n={n} />
      </svg>
    </>
  )
}

// Derrota: desmonta o que ainda estava no corpo, de onde estava; as patas de trás e a cabeça que já tinham caído ficam.
const collapse = (lo: number) => PIECES.filter((p) => p.from === STEPS && !(lo >= PINNED && HIND_LATE.has(p)) && !(lo >= SLUMP && HEAD_SLOTS.has(p.slot)))

const STEEL = ['#B4C0CB', '#AEBAC5', '#A6B2BD', '#9AA6B1', '#8C97A1']
const STEEL_FAR = ['#5E6A75', '#5A6671', '#56616B', '#505B65', '#48525B']
const lookOf = (n: number, drop: Drop, power: Power, steps: number): DragonLook => ({
  name: 'Dragão cibernético',
  rest: power === 'off' || power === 'boot' || power === 'rise',
  legPose: (part) => {
    const step = power === 'rise' && part !== 'tail' ? riseOf(part, steps) : undefined
    return step && STEP_POSE[kindOf(part)][step]
  },
  // Deitada, a pata fica no giro da derrota até o seu primeiro tempo do levantar.
  legTurn: (part) => ((power === 'rise' ? riseOf(part, steps) : power === 'stand' || power === 'on') ? 0 : REST_TURN[kindOf(part)]),
  skin: STEEL,
  far: STEEL_FAR,
  belly: STEEL,
  membrane: STEEL,
  farMembrane: STEEL_FAR,
  eye: ['#E8FFFF', '#5FF4FF', '#0A4A66'],
  // Baforada de plasma: branca na boca, azul e sumindo no violeta.
  fire: [['#7FE8FF', '#2F8CFF', '#2A1A9A'], ['#D8F8FF', '#6FD0FF', '#2F8CFF'], ['#FFFFFF', '#E0FBFF', '#7FE8FF']],
  ember: ['#E8FFFF', '#5FF4FF', '#0A4A66'],
  tornFrom: 5,
  bare: true,
  mechanicalWing: true,
  tongue: false,
  // A postura baixa começa aos 25% de vida e, nesta aparência, também encerra a marcha.
  gait: n <= BRISK ? BRISK_GAIT : undefined,
  // O pé sobe 12 px na passada da faixa 1 (amplitude 0,7), um décimo da pata, em vez dos 5 do Dragon, e a passada recua
  // meio alcance: a pata se estende bem para trás antes de se erguer. A passada longa (STRIDE) vai junto com BRISK_GAIT.
  step: { lift: 17, push: 0.5, reach: n <= BRISK ? STRIDE : 1 },
  crawl: 3,
  stopAtCrawl: true,
  pinned: 0.15,
  slump: 0.05,
  // A asa distante se desprende aos 25% de vida. A próxima permanece presa enquanto o corpo existe; na derrota,
  // suas peças estruturais entram na pilha final por terem from=STEPS (20), sem um gatilho detach redundante.
  detach: { farWing: 3 },
  // Desligado e ligando, a fábrica e a doca ficam no desenho de baixo (Dock), vivas enquanto o corpo está parado.
  scene: (s, speed) => (power === 'on' || s === 4 ? <Scene s={s} n={n} drop={drop} speed={speed} background={power === 'on'} /> : <Defs />),
  torso: (s) => <>{draw('back', n)}<Core n={n} />{draw('torso', n)}<LaserTurret armed={power === 'on' && s < 3} /></>,
  neck: () => draw('neck', n),
  neckRoot: (_s, _late, thorax, neck) => (
    <>
      <CervicalRootCoupling thorax={thorax([366, 171])} neck={neck([380, 170])} />
      {/* O trecho do ligamento até a cernelha passaria por cima do último colar e da primeira barbatana, que o cobrem: só
          aparece quando os dois caem, e cai com o resto do ligamento. */}
      {n >= FRONT_FINS && n < SNAPPED && wireRope(open([neck(NUCHAL_RUN[8]), thorax(WITHERS_TIP)]), 1.2)}
      {n >= SNAPPED && frayed(thorax(WITHERS_TIP), add(thorax(WITHERS_TIP), [-2.5, 7]), 1.2)}
      {/* O óleo do distribuidor, enquanto ele está no corpo (cai no 17), pinga do toco até o chão. */}
      {n >= PRESSURE_LOSS && n < PINNED && <OilDrip from={thorax(OIL_LEAK)} />}
    </>
  ),
  sag: () => (n === SNAPPED ? NECK_SAG : undefined),
  // A cabeça caída no chão (slump) segue com o que tinha, sem desmontar com o resto na derrota.
  // O pistão da mandíbula fica no mesmo gancho da cabeça para não substituir nem ocultar suas peças.
  head: (_s, jaw) => (
    <>
      {n < 18 && <JawHydraulicPiston jaw={jaw} />}
      {draw('head', n, Math.min(n, SLUMP))}
    </>
  ),
  jaw: () => draw('jaw', n, Math.min(n, SLUMP)),
  // A passada começa no estado 'stand'; os pistões usam o mesmo canal 'walk' e a mesma fase das pernas.
  bone: (limb, k, _stage, poses) => draw(`${limb}${k}`, n, n, {
    enabled: (power === 'on' || power === 'stand') && n > 0 && n <= MOVING,
    resting: power === 'off' || power === 'boot' || power === 'rise',
    poses,
  }),
  wing: (id, far) => <WingSkin id={id} far={far} n={n} />,
  // Num svg interno, não num g: o CSS da derrota desce todo g filho direto do desenho.
  ground: (s) => (s === 4 ? <svg overflow="visible"><Pile pieces={collapse(drop.lo)} n={n} /></svg> : power !== 'on' && <Chargers booting={power !== 'off'} />),
})

// ——— Isca: o dragão inteiro e desligado na doca de manutenção, carregando ———

const JP = "'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif"
// Linhas de código na tela do console: largura e recuo de cada uma.
const CODE = Array.from({ length: 6 }, (_, k): [number, number] => [8 + noise(k + 900) * 26, (noise(k + 920) < 0.4 ? 6 : 0)])
// Manômetro do óleo das patas (油圧), no alto do console: 0 a 250 bar, verde na pressão de trabalho (210, a do acumulador)
// e vermelho no alívio. Desligado, marca só o resíduo; ao ligar (cyber-pressure), sobe com a bomba, passa um pouco quando
// a válvula de alívio abre e assenta antes das juntas se calibrarem. O círculo sem tinta centra o giro no eixo (fill-box).
const GAUGE_C: Pt = [97, 203]
const barAt = (v: number, r: number) => add(GAUGE_C, polar(r, (v / 250) * 240 - 210))
const scaleArc = (v0: number, v1: number, r: number) => `M${pt(barAt(v0, r))}A${r} ${r} 0 0 1 ${pt(barAt(v1, r))}`
const GAUGE = (
  <g>
    <path d="M93.5 222V214H100.5V222" fill="#2A3036" stroke="#05070A" strokeWidth={0.9} />
    <circle cx={GAUGE_C[0]} cy={GAUGE_C[1]} r={13.4} fill="#1A2028" stroke="#05070A" strokeWidth={1.2} />
    <circle cx={GAUGE_C[0]} cy={GAUGE_C[1]} r={11.6} fill="#D9E1E6" stroke="#8E9AA6" strokeWidth={0.6} />
    <path d={scaleArc(190, 220, 9.9)} fill="none" stroke="#4AC26A" strokeWidth={1.6} />
    <path d={scaleArc(230, 250, 9.9)} fill="none" stroke="#D83A2E" strokeWidth={1.6} />
    <path d={Array.from({ length: 11 }, (_, k) => `M${pt(barAt(k * 25, 10.8))}L${pt(barAt(k * 25, k % 2 ? 9.4 : 8.6))}`).join('')} stroke="#14181C" strokeWidth={0.5} />
    {[0, 100, 200].map((v) => <text key={v} x={barAt(v, 6.4)[0]} y={barAt(v, 6.4)[1] + 1} textAnchor="middle" fontSize={2.6} fill="#14181C">{v}</text>)}
    <text x={GAUGE_C[0]} y={GAUGE_C[1] + 4} textAnchor="middle" fontSize={1.8} fill="#5E6A75">bar</text>
    <text x={GAUGE_C[0]} y={GAUGE_C[1] + 8} textAnchor="middle" fontSize={3} fill="#14181C" fontFamily={JP}>油圧</text>
    <g className="cyber-gauge">
      <circle cx={GAUGE_C[0]} cy={GAUGE_C[1]} r={9} fill="none" />
      <path d={`M${GAUGE_C[0] - 0.7} ${GAUGE_C[1] + 2.4}L${GAUGE_C[0]} ${GAUGE_C[1] - 8.6}L${GAUGE_C[0] + 0.7} ${GAUGE_C[1] + 2.4}Z`} fill="#D83A2E" />
    </g>
    <circle cx={GAUGE_C[0]} cy={GAUGE_C[1]} r={1.3} fill="#2A3036" stroke="#8E9AA6" strokeWidth={0.5} />
    <path d={`M${pt(add(GAUGE_C, polar(10.4, 200)))}A10.4 10.4 0 0 1 ${pt(add(GAUGE_C, polar(10.4, 255)))}`} fill="none" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
  </g>
)
/**
 * Doca, no desenho de baixo enquanto ele está desligado: a fábrica calma, o pórtico amarelo e preto com a talha, o
 * console de manutenção com o manômetro do óleo (GAUGE), a tela rolando código, a placa 整備 (manutenção) e o estado,
 * 充電中 (carregando) piscando e, ao ligar, 起動 (ligar); os cabos dele pelo chão até o carregador sob o dragão e a faixa
 * de segurança.
 */
function Dock({ booting }: { booting: boolean }) {
  return (
    <svg className="dragon" viewBox="0 0 680 330" aria-hidden="true">
      <Defs />
      <Keihin s={0} speed={0} calm />
      <rect x={112} y={38} width={13} height={268} fill="url(#cyber-hazard)" stroke="#05070A" strokeWidth={1.2} />
      <rect x={636} y={38} width={13} height={268} fill="url(#cyber-hazard)" stroke="#05070A" strokeWidth={1.2} />
      <rect x={104} y={30} width={552} height={12} fill="url(#cyber-hazard)" stroke="#05070A" strokeWidth={1.2} />
      <path d="M112 42L150 64M649 42L611 64" stroke="#14171A" strokeWidth={4} />
      {REELS.map((x) => <rect key={x} x={x - 9} y={40} width={18} height={9} rx={2} fill="#2A3036" stroke="#05070A" />)}
      {/* Console de manutenção, à esquerda do pórtico, longe da cabeça deitada. */}
      <g transform="translate(-48 0)">
        {GAUGE}
        <path d="M58 306V232L66 222H128L136 232V306Z" fill="#1A2028" stroke="#05070A" strokeWidth={1.2} />
        <rect x={68} y={230} width={58} height={40} rx={2} fill="#04121A" stroke="#2A3A48" />
        <g fill={NEON} opacity={0.8}>
          {CODE.map(([w, x], k) => (
            <rect key={k} x={72 + x} y={234 + k * 4} width={w} height={1.6} rx={0.8}>
              {!STILL && <animate attributeName="opacity" values="0.3;1;0.3" dur={`${num(1.2 + noise(k + 940))}s`} repeatCount="indefinite" />}
            </rect>
          ))}
        </g>
        {booting ? (
          <text className="cyber-blink" x={97} y={266} textAnchor="middle" fontSize={10} fontWeight={700} fill="#FF3B3B" fontFamily={JP}>起動</text>
        ) : (
          <text x={97} y={266} textAnchor="middle" fontSize={8} fill="#7CFF6A" fontFamily={JP} letterSpacing={1}>
            充電中
            {!STILL && <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />}
          </text>
        )}
        <rect x={70} y={276} width={54} height={10} rx={1.5} fill="#0B0F14" stroke="#2A3A48" />
        <text x={97} y={284} textAnchor="middle" fontSize={8} fill="#E8B320" fontFamily={JP}>整備</text>
        {[76, 88, 100, 112].map((x, k) => <circle key={x} cx={x} cy={296} r={2.4} fill={['#3FF2FF', '#FF3B3B', '#E8B320', '#3FF2FF'][k]} opacity={0.85} />)}
      </g>
      <g fill="none" strokeLinecap="round">
        <path d="M88 296C170 312 300 300 398 302" stroke="#05080B" strokeWidth={4.4} />
        <path d="M88 296C170 312 300 300 398 302" stroke="#2A2F36" strokeWidth={3} />
        <path d="M88 290C200 300 330 292 398 297" stroke="#05080B" strokeWidth={3.6} />
        <path d="M88 290C200 300 330 292 398 297" stroke="#D83A2E" strokeWidth={2.2} />
      </g>
      <rect x={300} y={309} width={280} height={4} fill="url(#cyber-hazard)" opacity={0.75} />
      {/* Carregador no chão, sob o peito. */}
      <path d="M396 306V290L400 286H428L432 290V306Z" fill="#1A2028" stroke="#05070A" strokeWidth={1.2} />
      <path d="M416 289L410 297H415L412 304L420 295H415Z" fill="#E8B320" />
    </svg>
  )
}

/**
 * Cabos de carga por cima do corpo, com a luz da carga correndo para ele (devagar desligado, rápida ao ligar): dois da
 * talha no pórtico (REELS) até o pescoço e a cernelha, e um do carregador no chão até a escotilha do peito. Ao ligar
 * os plugues saltam com uma faísca, a talha recolhe os seus para dentro da viga (o clip os corta nela) e o do chão
 * cai. d termina no plugue, que turn gira para seguir o fim do cabo; no desenho inteiro, com ele deitado.
 */
const REELS = [300, 384]
const CHARGERS: { d: string; plug: Pt; turn: number; drop?: boolean }[] = [
  { d: `M${REELS[0]} 42C${REELS[0]} 130 282 170 282 216`, plug: [282, 224], turn: 0 },
  { d: `M${REELS[1]} 42C${REELS[1]} 130 350 160 350 200`, plug: [350, 208], turn: 0 },
  { d: 'M396 296C384 296 366 288 355 285', plug: [348, 282], turn: 110, drop: true },
]
// Os plugues saltam com o neon aceso, um depois do outro, antes de ele se levantar.
const unplugAt = (k: number) => ({ '--delay': `${num(0.7 + k * 0.12)}s` }) as CSSProperties
// Num svg interno, não num g: o CSS da isca desce todo g filho direto do desenho (o corpo deitado).
function Chargers({ booting }: { booting: boolean }) {
  return (
    <svg overflow="visible">
      <g clipPath="url(#cyber-reel)">
        {CHARGERS.map(({ d, plug, turn, drop }, k) => (
          <g key={k} className={drop ? 'cyber-cable drop' : 'cyber-cable'} style={unplugAt(k)}>
            <path d={d} fill="none" stroke="#05080B" strokeWidth={4.6} />
            <path d={d} fill="none" stroke="#2A2F36" strokeWidth={3.2} />
            <path className="cyber-flow" d={d} fill="none" stroke={NEON} strokeWidth={1.2} strokeDasharray="3 9" strokeLinecap="round" />
            <g transform={`translate(${pt(plug)}) rotate(${turn})`}>
              <rect x={-4} y={-11} width={8} height={9} rx={1.2} fill="#E8B320" stroke="#05080B" strokeWidth={0.9} />
              <path d="M-4 -8H4" stroke="#05080B" strokeWidth={0.8} />
              <rect x={-2.6} y={-2} width={5.2} height={3} fill="#8E9AA6" stroke="#05080B" strokeWidth={0.6} />
            </g>
          </g>
        ))}
      </g>
      {booting && CHARGERS.map(({ plug }, k) => (
        <g key={k} transform={`translate(${pt(plug)})`}>
          <g className="cyber-burst" style={unplugAt(k)}>
            <circle r={7} fill="url(#cyber-flash)" />
            <path d={RAYS} stroke={SPARK} strokeWidth={0.9} strokeLinecap="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}

// Desligado, ligando (acende e solta os cabos), apoiando as patas, levantando e andando; NEXT diz quando cada etapa passa
// à seguinte.
type Power = 'off' | 'boot' | 'rise' | 'stand' | 'on'

// ——— Levantar uma pata de cada vez ———

// Ainda com o corpo baixo (a descida da isca), cada pata, uma depois da outra, ergue o pé (lift) e o pousa sob o corpo
// (set), cada tempo num settle dos ossos (SETTLE_MS); a seguinte ergue enquanto a anterior pousa. Com as quatro no chão,
// o corpo sobe.
const SETTLE_MS = 800
type Step = 'lift' | 'set'
const ORDER: BonePart[] = ['front', 'farFront', 'hind', 'farHind']
const RISE = ORDER.flatMap((part, i): [BonePart, Step, number][] => [[part, 'lift', i * SETTLE_MS], [part, 'set', (i + 1) * SETTLE_MS]])
const NEXT: Partial<Record<Power, [Power, number]>> = { boot: ['rise', 1200], rise: ['stand', (ORDER.length + 1) * SETTLE_MS], stand: ['on', 1400] }
const kindOf = (part: BonePart) => (part === 'front' || part === 'farFront' ? 'front' : 'hind')
// Giro da pata deitada no pivô dela (turn da Leg): o da derrota no index.css, que aqui fica de fora (ver
// .cyber-lair:is(.cyber-off, .cyber-boot)). Erguida e pousada, as poses já estão no lugar, sem giro.
const REST_TURN = { front: 80, hind: 8 }
// Pose com o nó dos dedos em knuckle (no desenho do corpo baixo), o punho (ou jarrete) em knuckle + wrist, a raiz em
// root e o cotovelo (ou joelho) resolvido entre os dois, dobrando para o mesmo lado de em pé.
const footAt = ({ rest }: { rest: Pt[] }, knuckle: Pt, wrist: Pt = [rest[2][0] - rest[3][0], rest[2][1] - rest[3][1]], root = rest[0]): Pt[] => {
  const at = add(knuckle, wrist)
  const bend = Math.sign((rest[2][0] - rest[0][0]) * (rest[1][1] - rest[0][1]) - (rest[2][1] - rest[0][1]) * (rest[1][0] - rest[0][0]))
  return [root, ik(root, at, dist(rest[0], rest[1]), dist(rest[1], rest[2]), bend), at, knuckle, add(knuckle, [rest[4][0] - rest[3][0], rest[4][1] - rest[3][1]])]
}
const hock = (deg: number) => polar(dist(HIND_LIMB.rest[2], HIND_LIMB.rest[3]), deg)
// Erguida, o pé sai do chão sem subir ao peito: a da frente com o nó dos dedos 14 acima do apoio, pouco à frente de onde
// vai pousar, e o ombro 12 acima (a escápula desliza), senão o cotovelo, ao passar da frente para trás do ombro, furaria o
// chão; a de trás 22 acima, sob o quadril, com o jarrete à frente. Pousada, o nó dos dedos fica onde fica em pé, 54 acima
// no desenho do corpo baixo: a da frente com a mão como em pé, a de trás com o metatarso de pé e o joelho à frente, para
// não furar o chão. Medidas num modelo do settle da pata inteira (com o giro de quem sai deitada): nenhum dos dois tempos
// passa o pé ou o cotovelo pelo chão, e daí ao levantar o pé fica no chão.
const STEP_POSE: Record<'front' | 'hind', Record<Step, Pt[]>> = {
  front: { lift: footAt(FRONT_LIMB, [334, 226], undefined, [368, 176]), set: footAt(FRONT_LIMB, [343, 240]) },
  hind: { lift: footAt(HIND_LIMB, [496, 217], hock(-130)), set: footAt(HIND_LIMB, [496, 239], hock(-95)) },
}
// O tempo de cada pata depois dos primeiros n passos.
const riseOf = (part: BonePart, n: number) => RISE.slice(0, n).filter(([p]) => p === part).pop()?.[1]
// Os ossos andam no relógio SMIL, a partir do begin do settle marcado no render (o mais recente dentro da peça).
const settleBegin = (el: Element) => Math.max(...[...el.querySelectorAll(`[dur="${SETTLE_MS / 1000}s"]:not([repeatCount])`)].map((a) => parseFloat(a.getAttribute('begin') ?? '')).filter((b) => !isNaN(b)))

/**
 * Dragão cibernético: o dragão em peças de metal, nos mesmos movimentos do Dragon (só de ossos), cada peça solta das
 * outras e presa só à parte que a leva, como no dragão de ossos. Por cima, a armadura de liga escura com faixas de
 * neon ciano: elmo, focinho, face, crista e chifres em lâmina, colares do pescoço, peito com a escotilha acesa, flanco
 * em placas encavaladas, ventre, anca, barbatanas do dorso, ombreira e placa da anca em lâminas, placas e caneleiras
 * das patas, mangas e espinhos da cauda com a lâmina da ponta, e as asas blindadas, que são o radiador. Por baixo, o corpo cromado: crânio
 * com o visor, presas de aço, mandíbula com o pistão, vértebras mecânicas, barramento de dados e relés no pescoço,
 * costelas e, dentro delas, a microturbina com o alternador, placa de circuito, capacitores, bateria, bobina, bomba hidráulica e os motores,
 * com o chicote de fios; tanques de querosene e de nitrogênio, entrada de ar e escape no dorso, células auxiliares, compressores radiais, sensores cervicais,
 * dutos e conduítes da cauda, pistões, cabos, mangueira, bacia sextavada, servos nas juntas,
 * vigas e garras das patas, elos da cauda e varetas das asas. A cada degrau de dano (vinte, cinco por faixa) caem peças: a armadura
 * estoura em clarões, o neon dela morre e do lugar espirram faíscas; sem armadura o olho e a chama da turbina ficam vermelhos, a
 * asa vira a película radiante que tremeluz e se apaga, e cai o corpo; a 15% caem as patas de trás e ele para, a 5% a cabeça cai, e derrotado
 * desmonta inteiro no chão. Caminha pela zona industrial de Keihin, à noite (Keihin).
 *
 * Isca (degrau 0): inteiro, desligado e deitado na doca (rest do Dragon), de neon, olho e turbina apagados, com
 * os cabos de carga no pescoço, na cernelha e no peito. O primeiro golpe o liga (NEXT): o console mostra 起動, a
 * carga corre pelos cabos, a bateria dá a partida na turbina, o manômetro sobe com a bomba, o neon desperta, os plugues
 * saltam, a talha recolhe os cabos, cada junta dá o seu tranco de calibração, ele se levanta com o olho acendendo e só
 * então anda. Curado de volta à isca, volta deitado e desligado.
 */
export function CyberDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const [drop, setDrop] = useState<Drop>(() => ({ n, lo: n === STEPS ? 0 : n, moved: n === STEPS ? 0 : n }))
  if (drop.n !== n) setDrop({ n, lo: drop.n, moved: n <= MOVING ? n : drop.moved })
  const [power, setPower] = useState<Power>(n === 0 ? 'off' : 'on')
  if (n === 0 && power !== 'off') setPower('off')
  const [steps, setSteps] = useState(0)
  if (n > 0 && power === 'off') {
    setPower(STILL ? 'on' : 'boot')
    setSteps(0)
  }
  const lair = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const next = NEXT[power]
    if (next === undefined) return
    const t = setTimeout(() => setPower(next[0]), next[1])
    return () => clearTimeout(t)
  }, [power])
  useEffect(() => {
    if (power !== 'rise') return
    const ts = RISE.map(([, , at], k) => setTimeout(() => setSteps(k + 1), at))
    return () => ts.forEach(clearTimeout)
  }, [power])
  // O CSS da subida do corpo só começa depois de aplicado o DOM pesado do dragão, ~150 ms
  // depois do settle dos ossos no Firefox, e o pé furava o chão ou flutuava. Antes de pintar e a cada quadro do movimento,
  // cada animação vai para o tempo dos ossos da peça que ela move.
  useLayoutEffect(() => {
    const svg = lair.current?.querySelector<SVGSVGElement>(':scope > svg.dragon:last-child')
    if (svg == null) return
    const moves = (lair.current?.getAnimations({ subtree: true }) ?? [])
      .filter((a) => a instanceof CSSAnimation && a.animationName === 'cyber-stand' && Number(a.currentTime) < SETTLE_MS)
      .map((a) => ({ a, begin: settleBegin((a.effect as KeyframeEffect).target!) }))
      .filter(({ begin }) => isFinite(begin))
    let live = true
    const tick = () => {
      if (!live) return
      const now = svg.getCurrentTime()
      moves.forEach(({ a, begin }) => (a.currentTime = Math.max(0, (now - begin) * 1000)))
      if (moves.some(({ begin }) => (now - begin) * 1000 < SETTLE_MS)) requestAnimationFrame(tick)
    }
    tick()
    return () => {
      live = false
    }
  }, [power])
  const look = useMemo(() => lookOf(n, drop, power, steps), [n, drop, power, steps])
  // Apoiando as patas e levantando, segue ligando: as animações do arranque (cyber-boot) não recomeçam.
  return (
    <div ref={lair} className={`bone-lair cyber-lair ${power === 'rise' || power === 'stand' ? `cyber-boot cyber-${power}` : `cyber-${power}`}${n >= SLUMP ? ' cyber-drained' : ''}`}>
      {power !== 'on' && <Dock booting={power !== 'off'} />}
      <Dragon {...props} look={look} />
    </div>
  )
}
