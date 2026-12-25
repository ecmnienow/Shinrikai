import { clamp, drift, lerp, mix3, plateau, plus, ramp, ring, times, track, type V3 } from '../body/kin'
import { POLE, TURNED as SPIN, WRIST, type Bone, type Pose, type Reach, type Side } from './skeleton'
import type { Whip } from './tail'
import type { Stroke } from './wing'

/*
 * Movimento do dragão demoníaco: tudo é função do relógio do svg. A rotina de 32 s alterna calma, três batidas de asa,
 * rugido, a garra que se fecha e o corpo que se vira de lado e volta; golpe, ataque e queda entram por cima dela. s vai de 0 (inteiro) a 4 (derrotado).
 */
/** Hora do último acontecimento de cada tipo; o que ainda não houve fica num passado distante. */
export type Marks = { attack: number; hit: number; worse: number; better: number; dead: number }
/** Feridas: quantas há (hurt) e a hora em que cada uma se abriu e fechou. */
export type Hurts = { hurt: number; since: number[]; shut: number[] }
export type Mood = { s: number; marks: Marks; strike: number; wounds: Hurts }
type Attack = 'claws' | 'fire' | 'gale'
const ATTACKS: Attack[] = ['claws', 'fire', 'gale']
export const attackOf = ({ strike }: Mood) => ATTACKS[strike % ATTACKS.length]

const TAU = Math.PI * 2
const wave = (t: number, period: number, phase = 0) => Math.sin((t / period + phase) * TAU)
const grade = (table: number[], s: number) => lerp(table[Math.floor(s)], table[Math.min(table.length - 1, Math.floor(s) + 1)], s % 1)
/** Faixa de dano contínua: ao mudar, o corpo leva um segundo para assumir a nova. */
export const wear = ({ s, marks }: Mood, t: number) => {
  if (s === 4) return 3
  const from = marks.worse > marks.better ? s - 1 : s + 1
  return lerp(clamp(from, 0, 3), s, ramp(t - Math.max(marks.worse, marks.better), 0, 1))
}
const VIGOR = [1, 0.85, 0.62, 0.4]
/** Quanto a ponta da cauda chega a rolar: a volta inteira enquanto ela se abre, nada quando fica recolhida. */
const TURNED = [1, 1, 0.9, 0]
/** Quanto ele está acuado: perto da morte o corpo treme e verga, mas a cabeça não baixa e a boca não fecha. */
const CORNERED = [0, 0.15, 0.45, 1]

// ——— Rotina ———
const ROUTINE = 32
/**
 * Depois de voltar de lado, ele ainda se vira um pouco para a direita do quadro. Mais que isto, a cabeça, que foi desenhada
 * voltada para o outro lado, se espremeria.
 */
const LOOK = track([[26.1, 0], [28.6, -9], [29.2, -9], [30.6, 0]])
const PHRASES = {
  /** Três batidas de asa que quase o tiram do chão. */
  beats: (c: number) => plateau(c, 6.2, 7.6, 11.4, 13),
  /** Ergue o pé e pisa: sobe até 14, bate em 14,16. */
  lift: (c: number) => plateau(c, 13.2, 13.75, 13.98, 14.14),
  /** Enche o peito antes do rugido. */
  gather: (c: number) => plateau(c, 15, 16.2, 16.25, 16.6),
  roar: (c: number) => plateau(c, 16.25, 16.6, 18.3, 19.6),
  /** O fogo do rugido, que acaba antes de ele baixar a cabeça. */
  flame: (c: number) => plateau(c, 16.35, 16.7, 18.35, 18.6),
  /** Ergue uma garra e a experimenta, dedo por dedo. */
  claw: (c: number) => plateau(c, 20.4, 21.2, 22.2, 23.2),
}
const inRoutine = (t: number) => ((t % ROUTINE) + ROUTINE) % ROUTINE

/** Quanto a rotina vale agora: cede a vez ao golpe, ao ataque e à queda. */
const calm = ({ marks, s }: Mood, t: number) => (1 - plateau(t - marks.attack, 0, 0.25, 2.2, 3)) * (1 - plateau(t - marks.hit, 0, 0.2, 0.6, 1.4)) * (s === 4 ? 1 - ramp(t - marks.dead, 0, 0.4) : 1)

/** Quanto o ataque de fogo ocupa o corpo: acuado, ele ainda ergue a cabeça para atirar. */
const firing = (mood: Mood, t: number) => (attackOf(mood) === 'fire' ? plateau(t - mood.marks.attack, 0.1, 0.8, 1.9, 2.8) : 0)
/** Quanto o corpo já se largou, na queda. */
export const limp = ({ marks, s }: Mood, t: number) => (s === 4 ? ramp(t - marks.dead, 0, 0.9) : 0)
/** Quanto do giro da rotina resta: um ataque ou um golpe o desfaz aos poucos, e não de um tranco. */
const facing = ({ marks, s }: Mood, t: number) => (1 - plateau(t - marks.attack, 0, 0.9, 2.4, 4)) * (1 - plateau(t - marks.hit, 0, 1, 1.4, 3)) * (s === 4 ? 1 - ramp(t - marks.dead, 0, 1.2) : 1)
/** Giro do corpo inteiro: na rotina ele se vira devagar, e menos quando acuado; no fogo, acompanha o lado do jato. */
const yawAt = (mood: Mood, t: number) => LOOK(inRoutine(t))[0] * facing(mood, t) * (1 - 0.35 * grade(CORNERED, wear(mood, t))) + 20 * firing(mood, t)
/** Quanto a rotina girou o corpo há pouco: é o que asas, braços e cauda ainda não acompanharam. */
const dragAt = (mood: Mood, t: number) => (LOOK(inRoutine(t))[0] - LOOK(inRoutine(t - 0.3))[0]) * calm(mood, t)

const breath = (t: number) => 0.85 * wave(t, 4.2) + 0.22 * wave(t, 2.1, 0.1)

// ——— Asas ———
const BEAT = 2.4
/**
 * Batida no tempo t. Em cima, o braço está erguido e as pontas abertas para o alto; na descida, rápida, ele varre para fora
 * e para baixo com o leque aberto e a membrana cheia, e as pontas ficam para trás; na subida, recolhe os dedos.
 */
function beat(t: number, power: number): Stroke {
  const u = t / BEAT
  const phase = TAU * (u + 0.06 * Math.sin(TAU * u))
  const [high, speed] = [Math.cos(phase), -Math.sin(phase)]
  const [down, up] = [Math.max(0, -speed), Math.max(0, speed)]
  return {
    sweep: power * (8 - 14 * high + 12 * down),
    lift: power * (6 + 13 * high + 6 * down - 6 * up),
    pitch: power * (18 * down - 10 * up),
    fold: power * (0.42 * up - 0.06 * down),
    billow: power * (30 * down - 12 * up),
    sag: power * (22 - 26 * high),
  }
}
const REST: Stroke = { sweep: 0, lift: 0, pitch: 0, fold: 0, billow: 6, sag: 0 }
const blend = (parts: Stroke[]): Stroke => parts.reduce((a, b) => ({ sweep: a.sweep + b.sweep, lift: a.lift + b.lift, pitch: a.pitch + b.pitch, fold: a.fold + b.fold, billow: a.billow + b.billow, sag: a.sag + b.sag }))
const scale = (a: Stroke, k: number): Stroke => ({ sweep: a.sweep * k, lift: a.lift * k, pitch: a.pitch * k, fold: a.fold * k, billow: a.billow * k, sag: a.sag * k })

const GALE = track([[0, 0, 0, 0, 0, 0, 0], [0.55, -12, 22, -10, 0.05, -14, -6], [0.82, 24, -2, 22, -0.1, 34, 40], [1.02, 30, -6, 26, 0.05, 20, 50], [1.42, -8, 20, -8, 0.05, -16, -4], [1.68, 24, 0, 20, -0.1, 34, 38], [1.88, 28, -4, 22, 0.05, 18, 46], [2.7, 0, 0, 0, 0, 0, 0]])
const FLARE = track([[0, 0, 0, 0, 0, 0], [0.4, -12, 6, -10, 0.2, -10], [0.75, 16, 10, 10, -0.55, 26], [1.7, 10, 8, 6, -0.45, 14], [2.6, 0, 0, 0, 0, 0]])
/** Queda: o tronco tomba para a esquerda do quadro, e cada asa cede ao próprio peso, uma para cada lado. */
const FALL: Record<Side, (t: number) => number[]> = {
  L: track([[0, 0, 0, 0, 0, 0, 0], [0.35, 20, 22, 10, -0.5, 20, 0], [1, -6, 34, -6, -0.1, -28, 6], [1.55, -10, 50, -10, 0.3, -22, 24], [1.8, -6, 54, -6, 0.2, -6, 16], [2.3, -8, 51, -8, 0.26, -10, 20]]),
  R: track([[0, 0, 0, 0, 0, 0, 0], [0.35, 20, 14, 10, -0.2, 20, 6], [1, 4, -4, -2, 0, -28, 34], [1.6, -18, -30, -12, 0.3, -22, 104], [1.85, -10, -22, -8, 0.15, -6, 88], [2.35, -14, -27, -10, 0.24, -10, 98]]),
}
const stroke = ([sweep, lift, pitch, fold, billow, sag = 0]: number[]): Stroke => ({ sweep, lift, pitch, fold, billow, sag })

/** Batida que chega à altura u da asa (0 no ombro, 1 na ponta): a ponta repete o ombro com atraso. */
export function wingAt(side: Side, mood: Mood, now: number) {
  const s = wear(mood, now)
  const [vigor, cornered] = [grade(VIGOR, s), grade(CORNERED, s)]
  const { marks } = mood
  return (u: number): Stroke => {
    // A de lá bate um instante depois.
    const t = now - 0.42 * u - (side === 'L' ? 0.05 : 0)
    const c = inRoutine(t)
    const routine = calm(mood, t)
    const power = routine * vigor * (0.2 + 0.8 * PHRASES.beats(c)) * (1 - 0.8 * PHRASES.gather(c)) * (1 - 0.85 * PHRASES.roar(c))
    const [gather, roar] = [PHRASES.gather(c) * routine, PHRASES.roar(c) * routine]
    const hush = side === 'L' ? drift(t * 0.7, 3) : drift(t * 0.7, 8)
    const parts = [
      REST,
      // A do lado que vem para cá fica para trás, e a outra se adianta.
      { sweep: (side === 'R' ? -0.9 : 0.9) * dragAt(mood, t), lift: 0.25 * Math.abs(dragAt(mood, t)), pitch: 0, fold: 0, billow: 0, sag: 0 },
      beat(t, power),
      { sweep: 3 * hush, lift: 2.4 * hush, pitch: 2 * hush, fold: 0.05 * hush, billow: 3 * hush, sag: 0 },
      scale({ sweep: -24, lift: 12, pitch: -14, fold: 0.6, billow: -10, sag: 0 }, gather),
      scale({ sweep: 0, lift: -12, pitch: 0, fold: 0.6, billow: -10, sag: 0 }, side === 'L' ? tucking(mood, now) : 0),
      scale({ sweep: 16 + 2 * Math.sin(t * 31), lift: 9 + 1.2 * Math.sin(t * 27), pitch: 10, fold: -0.42, billow: 20, sag: 0 }, roar * vigor),
      // Acuado, ele as mantém abertas para parecer maior, e a rasgada, à direita do quadro, pende um pouco; somada à de um
      // ataque, esta pose tiraria as asas do quadro.
      scale({ sweep: 6, lift: side === 'R' ? 0 : 6, pitch: 4, fold: -0.12, billow: 4 + 1.5 * Math.sin(t * 23), sag: side === 'R' ? 16 : 4 }, cornered * routine),
      scale({ sweep: -30, lift: 16, pitch: -16, fold: 0.3, billow: -18, sag: 0 }, plateau(t - marks.hit, 0, 0.2, 0.24, 1)),
    ]
    if (t > marks.attack) parts.push(stroke((attackOf(mood) === 'gale' ? GALE : FLARE)(t - marks.attack)))
    if (mood.s === 4 && t > marks.dead) parts.push(stroke(FALL[side](t - marks.dead)))
    const all = blend(parts)
    // Recolhida demais, a asa some atrás do braço.
    if (all.sweep < -14) all.sweep = lerp(-14 - 8 * Math.tanh((-14 - all.sweep) / 8), all.sweep, limp(mood, t))
    // A da direita do quadro é a maior: erguida como a outra, ela sairia dele.
    return side === 'R' && all.lift > 0 ? { ...all, lift: all.lift * 0.8 } : all
  }
}

// ——— Cauda ———
/**
 * Onda que corre da raiz à ponta; a ponta varre mais e chega depois. A raiz fica no chão: quem viaja é a ponta, que se
 * desenrola para a direita do quadro e volta a se fechar, com a cauda inteira indo e vindo em volta do eixo vertical.
 */
export function tailAt(mood: Mood, now: number) {
  const s = wear(mood, now)
  const vigor = grade(VIGOR, s)
  const { marks } = mood
  return (u: number): Whip => {
    const t = now - 1.15 * u
    const c = inRoutine(t)
    const routine = calm(mood, t)
    const far = u ** 1.15
    const lash = (PHRASES.roar(c) * 1.1 + PHRASES.beats(c) * 0.5) * routine
    const strike = t > marks.attack ? ring(t - marks.attack, 0.75, 1.4) : 0
    const flinch = t > marks.hit ? ring(t - marks.hit, 1.3, 2.6) : 0
    const dead = mood.s === 4 ? ramp(t - marks.dead, 0.2, 1.8) : 0
    // O bote soma por cima do balanço: sem ele ceder, uma cauda já aberta passaria da moldura.
    const eased = (b: number, c: number) => (1 - dead) * (1 - 0.72 * plateau(t - marks.attack, 0, b, c, 3.2))
    const live = vigor * eased(0.5, 1.6)
    const slack = 0.31 + 0.25 * wave(t, 6.7, -0.25)
    return {
      swing: -0.7 * far * dragAt(mood, t) + live * (4 * wave(t, 5.2, 0.1) + far * (15 * wave(t, 5.2) + 4 * wave(t, 3.7))) + 20 * far * strike - 14 * far * flinch,
      turn: live * far * (4 * wave(t, 2.9, 0.3) + 5 * lash * wave(t, 1.5)) + 12 * far * strike - 10 * far * flinch,
      reach: dead * (64 * Math.sin(u * 9.2 - 0.5) - 4),
      // Rola para o lado a que vai, um pouco antes de chegar.
      roll: live * far * (20 * wave(t, 5.2, 0.2) + 6 * lash * wave(t, 1.5, 0.2)) + 16 * far * strike,
      open: live * (slack + 0.1 * lash * wave(t, 1.5, 0.25)) + 0.14 * Math.max(0, strike),
      // Aberta, a ponta rola meia volta para os espinhos continuarem em cima; mais devagar do que se abre, senão estala.
      over: Math.max(dead, ramp(grade(TURNED, s) * eased(1.3, 1.3) * slack, 0.16, 0.5)),
      // Morto, a cauda cai estendida no chão.
      lie: dead,
      course: 1 + 9 * Math.sin(u * 8 - 0.7) - 44 * ramp(u, 0.7, 1),
    }
  }
}

// ——— Braços ———
/** ripple é quanto os dedos ondulam sozinhos. */
type Arm = { shift: V3; turn: V3; close: number; splay: number; ripple: number }
const ARM_REST: Arm = { shift: [0, 0, 0], turn: [0, 0, 0], close: 0, splay: 0, ripple: 0 }
/** Trilha de um braço: tempo, deslocamento do pulso (3), giro da mão (3), quanto fecha e quanto os dedos se abrem. */
const armTrack = (keys: number[][]) => {
  const at = track(keys)
  return (t: number): Arm => {
    const [x, y, z, a, b, c, close, splay] = at(t)
    return { shift: [x, y, z], turn: [a, b, c], close, splay, ripple: 0.4 }
  }
}
const O = [0, 0, 0, 0, 0, 0, 0, 0]
/** Garras: o braço do lado direito do quadro sobe e rasga até embaixo; o outro volta por cima. */
const SLASH: Record<Side, (t: number) => Arm> = {
  R: armTrack([[0, ...O], [0.42, 22, -138, 10, 0, 10, -60, 0.1, 1], [0.54, 24, -96, 50, 0, 0, -40, 0, 1.2], [0.66, -22, 6, 86, 0, -6, 6, 0.1, 1.1], [0.8, -84, 58, 72, 6, -10, 30, 0.3, 0.6], [0.98, -92, 72, 56, 6, -10, 36, 0.5, 0], [1.25, -26, 44, 40, 0, 0, 10, 0.3, 0], [1.6, 12, 6, 30, 0, 0, 0, 0.2, 0], [2.1, ...O]]),
  L: armTrack([[0, ...O], [0.4, 26, 6, 24, 0, 0, 0, 0.6, 0], [0.86, -24, -140, 10, 0, -10, 60, 0.1, 1], [0.98, -24, -96, 50, 0, 0, 40, 0, 1.2], [1.1, 24, 8, 86, 0, 6, -6, 0.1, 1.1], [1.24, 88, 62, 72, 6, 10, -30, 0.3, 0.6], [1.42, 96, 76, 56, 6, 10, -36, 0.5, 0], [1.75, 24, 44, 40, 0, 0, -10, 0.3, 0], [2.1, -10, 6, 20, 0, 0, 0, 0.2, 0], [2.5, ...O]]),
}
/** Fogo e vendaval: os braços recolhem e se abrem com as garras espalmadas. */
const OPEN: Record<Side, (t: number) => Arm> = {
  L: armTrack([[0, ...O], [0.5, 26, -30, 24, 0, 0, 18, 0.5, 0], [0.8, -34, -26, 60, 0, -12, -14, -0.2, 1], [1.8, -30, -18, 56, 0, -12, -10, -0.1, 1], [2.7, ...O]]),
  R: armTrack([[0, ...O], [0.5, -26, -30, 24, 0, 0, -18, 0.5, 0], [0.8, 34, -26, 60, 0, 12, 14, -0.2, 1], [1.8, 30, -18, 56, 0, 12, 10, -0.1, 1], [2.7, ...O]]),
}
/** Golpe: os braços saltam para fora, com as garras abertas. */
const GUARD: Record<Side, (t: number) => Arm> = {
  L: armTrack([[0, ...O], [0.18, -26, -38, 14, 0, 0, 10, -0.2, 0.9], [0.4, -20, -28, 12, 0, 0, 8, -0.1, 0.6], [1.1, ...O]]),
  R: armTrack([[0, ...O], [0.2, 28, -40, 14, 0, 0, -10, -0.2, 0.9], [0.4, 22, -30, 12, 0, 0, -8, -0.1, 0.6], [1.1, ...O]]),
}
/** Queda: um se apoia no chão antes de ceder; os dois acabam soltos. */
const LIMP: Record<Side, (t: number) => Arm> = {
  L: armTrack([[0, ...O], [0.3, -30, -40, 40, 0, 0, -20, -0.2, 1], [1, 6, 70, 60, 0, 0, -30, 0.1, 0.6], [1.7, -22, 116, 40, 0, 0, -34, 0.5, 0], [2.4, -26, 122, 36, 0, 0, -38, 0.6, 0]]),
  R: armTrack([[0, ...O], [0.3, 30, -40, 40, 0, 0, 20, -0.2, 1], [1, 10, 60, 70, 0, 0, 34, 0.1, 0.6], [1.7, -6, 112, 60, 0, 0, 44, 0.5, 0], [2.4, -10, 118, 56, 0, 0, 48, 0.6, 0]]),
}
const mirror = { L: 1, R: -1 }

/** Braço solto na rotina: respira com o peito, abre e fecha as garras, e entra nas frases do corpo. */
function resting(side: Side, t: number, vigor: number, cornered: number): Arm {
  const m = mirror[side]
  const c = inRoutine(t)
  const late = t - (side === 'L' ? 0.5 : 0)
  const [beats, gather, roar] = [PHRASES.beats(c), PHRASES.gather(c), PHRASES.roar(c)]
  const claw = side === 'R' ? PHRASES.claw(c) : 0.35 * PHRASES.claw(c - 0.6)
  const pump = beats * Math.sin((t / BEAT) * TAU - 1.2)
  const tremble = roar * Math.sin(t * 39 + m)
  return {
    shift: [
      m * (7 * wave(late, 6.3) + 4 * wave(late, 4.2, 0.2) + 16 * pump + 34 * gather - 36 * roar - 12 * cornered) + tremble * 0.8 - (side === 'R' ? -16 * claw : 0),
      -6 * breath(t - 0.3) + 7 * wave(late, 7.9, 0.3) + 12 * pump - 24 * gather - 30 * roar - (side === 'R' ? 82 : 8) * claw + 4 * cornered,
      vigor * (16 * wave(late, 6.3, 0.25) + 26 * pump) + 14 * gather + 34 * roar + 24 * claw,
    ],
    turn: [6 * wave(late, 5.1), m * (10 * wave(late, 6.3, 0.4) - 12 * roar + 10 * claw), m * (9 * wave(late, 6.3, 0.15) - 10 * pump + 20 * gather - 18 * roar - 8 * cornered) + (side === 'R' ? -14 * claw : 0)],
    close: 0.16 + 0.22 * wave(late, 4.7) + 0.34 * gather - 0.35 * roar - 0.3 * claw - 0.22 * cornered,
    splay: 0.9 * roar + 0.5 * claw,
    ripple: 1 + 3.4 * claw,
  }
}
/** Os dedos fecham em sequência, cada um um pouco depois do vizinho. */
const curls = ({ close, splay, ripple }: Arm, t: number, side: Side) =>
  [0, 1, 2, 3].map((i) => 34 * clamp(close * 1.15 - i * 0.05, -0.5, 1.2) - 12 * splay + ripple * (1.8 + 1.2 * i) * wave(t - i * 0.2, 3.2, side === 'L' ? 0 : 0.4))

/** Onde cada mão fica com ele de lado: as duas adiante do peito, a de cá mais baixa. */
const GOAL: Record<Side, V3> = { L: [124, 266, -46], R: [188, 312, 60] }
/** Quando ele começa a se virar, chega de lado, começa a voltar e chega de frente, em segundos da rotina. */
const ASIDE = [3, 5, 23.3, 25.5]
/** Quanto ele está virado de lado, de 0 a 1: recua um pouco antes de partir e passa um pouco do ponto ao chegar. */
const asideIn = (t: number): number => {
  const c = inRoutine(t)
  const [a, b, d, e] = ASIDE
  const swing = (x: number) => ramp(x, 0, 1) - 0.05 * Math.sin(Math.PI * clamp(x / 0.24)) + 0.035 * Math.sin(Math.PI * clamp((x - 0.86) / 0.5))
  return c < d ? swing((c - a) / (b - a)) : 1 - swing((c - d) / (e - d))
}
/** O mesmo, em combate: ferido de morte de lado, ele se desvira enquanto os joelhos cedem, e cai sempre de frente. */
const sideAt = ({ s, marks }: Mood, t: number) => (s === 4 && t > marks.dead ? asideIn(marks.dead) * (1 - ramp(t - marks.dead, 0, 1.1)) : asideIn(t))
/** Ao passar por trás dele, a asa de lá se recolhe: aberta e de quina, seria uma estaca atrás da cabeça. */
const tucking = (mood: Mood, t: number) => {
  // Começa a fechar antes de o corpo partir e só abre depois de ele chegar; na queda, fecha-se de uma vez.
  const [early, late] = [clamp(sideAt(mood, t + 0.22)), clamp(sideAt(mood, t - 0.16))]
  const open = ramp(Math.min(early, late), 0.66, 1) * (mood.s === 4 ? 1 - ramp(t - mood.marks.dead, 0, 0.2) : 1)
  return ramp(Math.max(early, late), 0, 0.42) * (1 - open)
}
/** O quanto cada pé já passou do passo dele: primeiro o de lá abre o giro, depois o de cá o fecha. */
const stepOf = (side: Side, mood: Mood, t: number) => {
  const s = clamp(sideAt(mood, t))
  return Math.sin(Math.PI * (side === 'L' ? clamp((s - 0.1) / 0.36) : clamp((s - 0.5) / 0.36)))
}
function reach(side: Side, mood: Mood, t: number, vigor: number, cornered: number): Reach {
  const { marks, s } = mood
  const arms: [Arm, number][] = [[resting(side, t, vigor, cornered), calm(mood, t)]]
  if (t > marks.attack) arms.push([(attackOf(mood) === 'claws' ? SLASH : OPEN)[side](t - marks.attack), 1])
  if (t > marks.hit) arms.push([GUARD[side](t - marks.hit), 1])
  if (s === 4) arms.push([LIMP[side](t - marks.dead), 1])
  const sum = arms.reduce((a, [b, k]) => ({ shift: plus(a.shift, b.shift.map((v) => v * k) as V3), turn: plus(a.turn, b.turn.map((v) => v * k) as V3), close: a.close + b.close * k, splay: a.splay + b.splay * k, ripple: a.ripple + b.ripple * k }), ARM_REST)
  // Braço erguido vira o cotovelo para fora.
  const up = clamp(-sum.shift[1] / 110)
  return {
    // De lado ele guarda um terço do gesto: com o braço dobrado à frente do peito, o gesto inteiro bateria no queixo.
    goal: plus(GOAL[side], sum.shift.map((v) => v * -0.67) as V3),
    wrist: plus(WRIST[side], plus(sum.shift, [0.8 * dragAt(mood, t - 0.1), 0, 0])),
    // De lado, o cotovelo de cá é resolvido à parte (skeleton.ts).
    pole: mix3(mix3(POLE[side], [-mirror[side], 0.5, -0.4], up), [0.3, 1, 0], side === 'L' ? ramp(sideAt(mood, t), 0.2, 0.8) : 0),
    turn: sum.turn,
    curl: curls(sum, t, side),
  }
}

// ——— Tronco, pescoço e cabeça ———
type Turns = Partial<Record<Bone, V3>>
const add = (into: Turns, from: Turns, k = 1) => {
  if (!k) return
  for (const b in from) {
    const [was, v] = [into[b as Bone], from[b as Bone]!]
    into[b as Bone] = was ? [was[0] + v[0] * k, was[1] + v[1] * k, was[2] + v[2] * k] : [v[0] * k, v[1] * k, v[2] * k]
  }
}
type Beat = { root: V3; turns: Turns }
/** Trilha do tronco: tempo, bacia (3), depois x, y e z do tronco, do pescoço e da cabeça, e a mandíbula. */
const bodyTrack = (keys: number[][]) => {
  const at = track(keys)
  return (t: number): Beat => {
    const [rx, ry, rz, tx, ty, tz, nx, ny, nz, hx, hy, hz, jaw] = at(t)
    const third: V3 = [tx / 3, ty / 3, tz / 3]
    return { root: [rx, ry, rz], turns: { spine: third, chest: third, collar: third, neck1: [nx / 2, ny / 2, nz / 2], neck2: [nx / 2, ny / 2, nz / 2], skull: [hx, hy, hz], jaw: [0, 0, jaw] } }
  }
}
const Z13 = new Array<number>(13).fill(0)
const LUNGES: Record<Attack, (t: number) => Beat> = {
  claws: bodyTrack([[0, ...Z13], [0.42, 6, -4, -10, 6, 32, 4, 0, 10, 6, 0, 6, 4, 3], [0.72, -10, 14, 30, -14, -30, -9, -6, -14, -14, -4, -14, -18, -8], [0.9, -4, 10, 20, -8, -12, -4, -6, -8, -8, -4, -6, -10, 8], [1.18, 8, 14, 30, -14, 20, 5, -6, 2, 2, -4, -6, -14, -10], [1.5, 4, 8, 10, -8, 8, 3, -3, 6, 0, 0, 6, -4, 4], [2.4, ...Z13]]),
  fire: bodyTrack([[0, ...Z13], [0.6, 8, -8, -12, 10, 8, 6, 6, 6, 6, 0, 6, 6, 7], [0.8, 4, -4, 0, 4, 2, 2, 0, 0, -4, 0, 0, -6, -10], [1, -10, 10, 22, -10, -8, -6, -4, -6, -14, 0, -4, -20, -14], [1.7, -8, 8, 20, -9, -4, -5, -4, -3, -8, 0, -2, -10, -14], [2.1, -4, 4, 10, -4, 0, -3, 0, 0, -4, 0, 0, -4, 6], [2.8, ...Z13]]),
  gale: bodyTrack([[0, ...Z13], [0.55, 0, -14, -10, 10, 0, 0, 4, 0, 6, 0, 0, 6, 7], [0.85, 0, 10, 26, -14, 0, -3, -8, -4, -12, -4, -6, -14, -10], [1.05, 0, 12, 24, -12, 0, -3, -8, -4, -12, -4, -6, -14, -10], [1.45, 0, -10, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0, 8], [1.75, 0, 10, 24, -12, 0, -2, -8, 4, -8, -4, 6, -10, -10], [2.7, ...Z13]]),
}
const COLLAPSE = bodyTrack([[0, ...Z13], [0.3, 10, -6, -10, 8, 6, 10, 6, 6, 12, 0, 6, 14, -10], [0.75, 4, 40, 0, -4, -4, 4, 0, 0, 0, 0, 0, 0, 6], [1.05, -2, 74, 8, -8, -8, -6, 0, 0, -14, 0, 0, -14, 0], [1.65, -26, 112, 20, -20, -12, -34, -6, -6, -52, 0, -6, -44, -6], [1.85, -26, 106, 20, -18, -12, -31, -6, -6, -46, 0, -6, -38, 0], [2.2, -28, 113, 20, -20, -12, -35, -6, -6, -54, 0, -6, -47, -4], [2.5, -28, 112, 20, -20, -12, -34, -6, -6, -53, 0, -6, -46, -3]])

function trunk(mood: Mood, t: number, vigor: number, cornered: number): Beat {
  const { marks, s } = mood
  const turns: Turns = {}
  const c = inRoutine(t)
  const routine = calm(mood, t)
  const [beats, gather, roar, claw] = [PHRASES.beats(c), PHRASES.gather(c), PHRASES.roar(c), PHRASES.claw(c)]
  const air = breath(t)
  const sway = wave(t, 9.4)
  const glance = drift(t * 0.55, 0) * (1 - roar) * (1 - gather)
  // Na batida para baixo o corpo sobe; na subida das asas, ele pesa.
  const heave = beats * Math.sin((t / BEAT) * TAU + 0.5)
  // Na calma ele baixa um pouco a cabeça e olha em volta; acuado, não descansa.
  const drowsy = 0.5 * plateau(c, 0.8, 2.6, 5.2, 6.8) * (1 - cornered)
  // Parada ela nunca fica: o focinho desenha um oito deitado no ar.
  const roam = (1 - roar) * (1 - gather) * (1 + drowsy)
  const [nod, turn] = [roam * wave(t, 3.7, 0.1), roam * wave(t, 7.4)]
  // A cabeça vai primeiro, e o corpo atrás dela. Só na rotina: um ataque não se adivinha.
  const lead = -0.25 * (LOOK(inRoutine(t + 0.45))[0] - LOOK(c)[0])
  // Virado, ele devolve parte do giro com o pescoço: a cabeça fica como no desenho, e para a direita quase por inteiro.
  const yaw = yawAt(mood, t)
  const back = lerp(0.4, 0.95, ramp(-yaw, 0, 6)) * yaw
  add(turns, {
    pelvis: [0, 9 * sway - 6 * PHRASES.lift(c), 1.6 * sway + 3.4 * PHRASES.lift(c)],
    spine: [-1.2 * air + 2 * heave, -2 * sway + 3 * glance, -1.8 * sway],
    chest: [1.8 * air - 3 * heave + 7 * gather - 5 * roar, -2 * sway + 6 * glance, -0.9 * sway],
    collar: [1.4 * air + 5 * gather - 3 * roar, -1 * sway + 4 * glance, 1.2 * wave(t, 9.4, 0.12)],
    clavL: [0, 0, 1.6 * air + 5 * gather - 4 * roar - 3 * heave],
    clavR: [0, 0, -1.6 * air - 5 * gather + 4 * roar + 3 * heave],
    neck1: [2 * air + 1.5 * nod, lead + 5 * glance - 3 * claw - 5 * drowsy + 1.5 * turn, -7 * drowsy - 5 * gather + 2.5 * roar - 2 * claw + 1.4 * wave(t - 0.3, 4.2)],
    neck2: [2 * nod + 3 * drowsy, lead + 7 * glance - 6 * claw - 8 * drowsy + 2.5 * turn, -11 * drowsy - 8 * gather + 3.5 * roar - 4 * claw + 1.8 * wave(t - 0.45, 4.2)],
    skull: [3 * nod + 6 * drowsy, lead + 8 * glance + 14 * claw - 12 * drowsy + 4 * turn, -15 * drowsy - 13 * gather + 5 * roar + 6 * claw + 2.2 * wave(t - 0.6, 4.2)],
    jaw: [0, 0, 5 + 5 * wave(t, 4.2, 0.55) + 13 * drowsy + 17 * gather - 15 * roar + 9 * claw],
  }, routine)
  // O pescoço desfaz parte do balanço do corpo: a cabeça paira, como a de quem mira alguma coisa.
  const swayed = (['pelvis', 'spine', 'chest', 'collar'] as const).reduce<V3>((sum, b) => plus(sum, turns[b] ?? [0, 0, 0]), [0, 0, 0])
  add(turns, { neck1: swayed, neck2: swayed, skull: swayed }, -0.11)
  add(turns, { neck1: [0, back / 3, 0], neck2: [0, back / 3, 0], skull: [0, back / 3, 0] })
  // Acuado: curvado para o bote, arfando, com a cabeça voltada para quem o feriu e a boca escancarada num rosnado que treme.
  const pant = wave(t, 1.5)
  add(turns, { spine: [-5 + pant, 0, -2], chest: [-7 + 2.5 * pant, 0, -2.5], collar: [-4, 0, -1], neck1: [0, -1, -3], neck2: [0, -2, -4 + pant], skull: [0, -3, -5 + 1.5 * pant], jaw: [0, 0, -18 + 7 * roar - 3 * pant] }, cornered * (s === 4 ? 1 - ramp(t - marks.dead, 0, 1) : 1) * (1 - firing(mood, t)))
  const lifted = PHRASES.lift(c)
  const thud = ring(c - 14.14, 2.2, 5)
  let root: V3 = [routine * (10 * sway + 12 * lifted), routine * (2.4 * air - 13 * vigor * heave + 8 * gather - 4 * roar - 5 * lifted + 9 * thud) + 13 * cornered, routine * 6 * wave(t, 9.4, 0.2)]
  const join = (b: Beat, k = 1) => {
    root = plus(root, [b.root[0] * k, b.root[1] * k, b.root[2] * k])
    add(turns, b.turns, k)
  }
  if (t > marks.attack) join(LUNGES[attackOf(mood)](t - marks.attack))
  if (t > marks.hit) {
    const [jolt, snap] = [plateau(t - marks.hit, 0, 0.16, 0.2, 0.9), ring(t - marks.hit, 2.1, 3.6) * ramp(t - marks.hit, 0, 0.14)]
    join({ root: [12, 5, -22], turns: { spine: [7, 6, 4], chest: [10, 7, 6], collar: [6, 4, 5], neck1: [2, 2, 4], neck2: [2, 3, 5], skull: [2, 4, 7], jaw: [0, 0, -8] } }, jolt)
    join({ root: [3, 0, 0], turns: { chest: [0, 2, 2], neck2: [0, 2, -5], skull: [0, 3, -9] } }, snap)
  }
  if (s === 4) join(COLLAPSE(t - marks.dead))
  HOLD.forEach(({ bones, most }) => hold(turns, bones, most, 1 - limp(mood, t)))
  return { root, turns }
}
/** Tremor do rugido e do rosnado: rápido demais para as molas, que o apagariam. */
function shiver(mood: Mood, t: number, cornered: number): Turns {
  const [quake, snarl] = [PHRASES.roar(inRoutine(t)) * calm(mood, t) * Math.sin(t * 43), cornered * (1 - limp(mood, t)) * Math.sin(t * 37)]
  return { neck2: [0, 0, 0.36 * quake], skull: [0, 0, 0.5 * quake + 0.33 * snarl], jaw: [0, 0, 1.4 * quake + 0.8 * snarl] }
}
/**
 * Molas: em vez de ir direto à pose pedida, a bacia (root) e cada osso são puxados para ela, com o peso que têm. hz é a rapidez da
 * resposta, damp o quanto ela segura e late o atraso: da bacia para a cabeça elas são mais lentas e mais soltas, e o movimento
 * passa de um osso ao outro como num chicote.
 */
const SPRINGS: [bone: Bone | 'root', hz: number, damp: number, late: number][] = [
  ['root', 5, 0.9, 0], ['pelvis', 5, 0.9, 0], ['spine', 4.6, 0.86, 0], ['chest', 4.2, 0.82, 0.01], ['collar', 3.8, 0.8, 0.01],
  ['neck1', 3.2, 0.78, 0.015], ['neck2', 2.6, 0.66, 0.03], ['skull', 2.1, 0.54, 0.045], ['jaw', 3.4, 0.55, 0.045],
]
/** Passado que uma mola ainda sente, em quantas amostras, e o avanço que compensa o atraso delas: o fogo sai com a cabeça já no lugar. */
const [SPAN, SAMPLES, AHEAD] = [0.72, 12, 0.09]
/** Quanto cada amostra pesa em cada osso: a resposta da mola a um toque, sem depender do quadro anterior. */
const PULLS = SPRINGS.map(([bone, hz, damp, late]) => {
  const [w, ring] = [TAU * hz, TAU * hz * Math.sqrt(1 - damp * damp)]
  const felt = Array.from({ length: SAMPLES }, (_, i) => Math.max(0, ((i + 0.5) / SAMPLES) * SPAN - late)).map((age) => Math.exp(-damp * w * age) * Math.sin(ring * age))
  const all = felt.reduce((a, b) => a + b, 0)
  return { bone, felt: felt.map((v) => v / all) }
})
function sprung(mood: Mood, t: number): Beat {
  // Um golpe não se adivinha: na hora em que chega, o avanço das molas ainda não vale para ele, e só depois cresce.
  const late = (mark: number) => mark + AHEAD * (1 - ramp(t - mark, 0, 0.45))
  const { attack, hit, worse, better, dead } = mood.marks
  const met: Mood = { ...mood, marks: { attack: late(attack), hit: late(hit), worse: late(worse), better: late(better), dead: late(dead) } }
  const past = Array.from({ length: SAMPLES }, (_, i) => {
    const then = t + AHEAD - ((i + 0.5) / SAMPLES) * SPAN
    const s = wear(met, then)
    return trunk(met, then, grade(VIGOR, s), grade(CORNERED, s))
  })
  const beat: Beat = { root: [0, 0, 0], turns: {} }
  PULLS.forEach(({ bone, felt }) => {
    const pulled = [0, 1, 2].map((c) => felt.reduce((sum, k, i) => sum + k * ((bone === 'root' ? past[i].root : past[i].turns[bone])?.[c] ?? 0), 0)) as V3
    if (bone === 'root') beat.root = pulled
    else beat.turns[bone] = pulled
  })
  add(beat.turns, shiver(mood, t, grade(CORNERED, wear(mood, t))))
  return beat
}
/**
 * Quanto cada parte pode sair da pose do desenho, em graus (x, y e z somados nos ossos dela): além disto apareceria o que ele
 * não mostra, e a cabeça viraria outra. Só a queda passa daqui, e aos poucos: firm vai de 1 a 0.
 */
const HOLD: { bones: Bone[]; most: V3 }[] = [
  { bones: ['neck1', 'neck2', 'skull'], most: [14, 18, 24] },
  { bones: ['pelvis', 'spine', 'chest', 'collar'], most: [24, 22, 14] },
]
function hold(turns: Turns, bones: Bone[], most: V3, firm: number) {
  const sum = bones.reduce<V3>((all, b) => plus(all, turns[b] ?? [0, 0, 0]), [0, 0, 0])
  const keep = sum.map((v, i) => (Math.abs(v) < 0.01 ? 1 : lerp(1, (most[i] * Math.tanh(v / most[i])) / v, firm)))
  bones.forEach((b) => {
    const v = turns[b]
    if (v) turns[b] = [v[0] * keep[0], v[1] * keep[1], v[2] * keep[2]]
  })
}

/** Pés: o que perde o peso ergue o calcanhar; o da esquerda do quadro pisa na rotina e avança nas garras. */
const STRIDE = track([[0, 0, 0, 0], [0.34, -8, -26, 20], [0.66, -20, 0, 34], [1.7, -20, 0, 34], [2, -8, -16, 14], [2.3, 0, 0, 0]])
function feetAt(mood: Mood, t: number): Pose['feet'] {
  const routine = calm(mood, t)
  const sway = wave(t, 9.4) * routine
  const up = PHRASES.lift(inRoutine(t)) * routine
  // O calcanhar do lado que vem para cá se ergue com o giro.
  const pivot = 0.3 * yawAt(mood, t)
  const stride = attackOf(mood) === 'claws' && t > mood.marks.attack ? STRIDE(t - mood.marks.attack) : [0, 0, 0]
  return {
    L: { move: plus(plus([-6 * up, -40 * up, 26 * up], stride as V3), times([4, -24, 10], stepOf('L', mood, t))), heel: 7 * Math.max(0, sway) + Math.max(0, -pivot) },
    R: { move: times([-6, -20, 12], stepOf('R', mood, t)), heel: 6 * Math.max(0, -sway) + Math.max(0, pivot) },
  }
}

/** Pose inteira do corpo no instante t. */
export function poseAt(mood: Mood, t: number): Pose {
  const s = wear(mood, t)
  const [vigor, cornered] = [grade(VIGOR, s), grade(CORNERED, s)]
  const { turns } = trunk(mood, t, vigor, cornered)
  const { root, turns: pulled } = sprung(mood, t)
  const c = inRoutine(t)
  const fire = surge(mood, t)
  const [side, lead, legs] = [sideAt(mood, t), sideAt(mood, t + 0.14), clamp(sideAt(mood, t - 0.05))]
  const all = { ...turns, ...pulled }
  // O tronco gira mais do que as pernas, quase tudo na cintura, e o pescoço devolve o que a cabeça não precisa.
  const twist = -side * (SPIN.torso - SPIN.legs)
  add(all, { spine: [-5 * side, 0.62 * twist, 0], chest: [-6 * side, 0.26 * twist, 0], collar: [-4 * side, 0.12 * twist, 0], neck1: [0, side * SPIN.torso - lead * SPIN.head, -12 * lead], neck2: [0, 0, -13 * lead], skull: [0, 0, -25 * lead], jaw: [0, 0, 7 * lead] })
  // De perfil ele olha adiante: não cabeceia na calma, e só para rugir e soprar ergue o focinho.
  const rest = lead * calm(mood, t)
  add(all, { neck1: [0, 0, 5], neck2: [0, 0, 8], skull: [0, 0, 11] }, rest * 0.5 * plateau(c, 0.8, 2.6, 5.2, 6.8))
  add(all, { neck1: [0, 0, 3], neck2: [0, 0, 5], skull: [0, 0, 12], jaw: [0, 0, -9] }, rest * PHRASES.roar(c) * 1.5)
  // De frente também há um momento em que ele baixa o focinho e olha adiante.
  const bow = (1 - clamp(lead)) * calm(mood, t) * plateau(c, 26.2, 27.4, 29.6, 30.9)
  add(all, { neck1: [0, 0, -5], neck2: [0, 0, -9], skull: [0, 0, -24], jaw: [0, 0, 8] }, bow)
  return {
    root,
    side: Math.max(0, side),
    bow,
    trail: Math.max(0, sideAt(mood, t - 0.16)),
    furl: tucking(mood, t),
    yaw: yawAt(mood, t) * (1 - legs) + SPIN.legs * side,
    turns: all,
    // O ar estufa a garganta, e o fogo a alarga por onde passa.
    swell: { neck1: 0.012 * breath(t) + 0.13 * fire(190), neck2: 0.012 * breath(t - 0.2) + 0.13 * fire(152) },
    breath: calm(mood, t) * (breath(t) * (1 + 0.6 * cornered) + 1.6 * PHRASES.gather(c) - 1.2 * PHRASES.roar(c)),
    hands: { L: reach('L', mood, t, vigor, cornered), R: reach('R', mood, t, vigor, cornered) },
    feet: feetAt(mood, t),
  }
}
/** Força do jato de fogo que sai da boca, de 0 a 1. */
export function breathed(mood: Mood, t: number) {
  if (mood.s === 4) return 0
  const roar = PHRASES.flame(inRoutine(t)) * calm(mood, t) * grade([0.7, 0.58, 0.36, 0], wear(mood, t))
  return Math.max(roar, attackOf(mood) === 'fire' ? plateau(t - mood.marks.attack, 1.03, 1.15, 1.85, 2.03) : 0)
}
/** Segundos desde a pisada; negativo antes dela. */
export const stomped = (mood: Mood, t: number) => (calm(mood, t) > 0.9 ? inRoutine(t) - 14.14 : -1)
/** Tosse de fumaça no lugar do rugido, quando a lava já não dá para o fogo. */
export const coughed = (mood: Mood, t: number) => PHRASES.roar(inRoutine(t)) * calm(mood, t) * clamp(wear(mood, t) - 2)
/** O fogo que sobe do ventre à garganta antes de sair: quanto ele acende o que está na altura y do corpo. */
export function surge(mood: Mood, t: number) {
  const c = inRoutine(t)
  const [age, long] = attackOf(mood) === 'fire' && t - mood.marks.attack < 1.2 ? [t - mood.marks.attack, 0.95] : [calm(mood, t) > 0.5 ? c - 15.1 : -1, 1.35]
  if (mood.s === 4 || age < 0 || age > long + 0.3) return () => 0
  const front = 430 - 350 * (age / long)
  return (y: number) => 0.75 * Math.exp(-(((y - front) / 46) ** 2))
}
/** Quanto a lava do corpo se acende: antes do fogo sair, ela já sobe à garganta. */
export const blaze = (mood: Mood, t: number) =>
  mood.s === 4 ? 0 : Math.max(breathed(mood, t), 0.5 * PHRASES.gather(inRoutine(t)) * calm(mood, t), (attackOf(mood) === 'fire' ? 1 : 0.55) * plateau(t - mood.marks.attack, 0.2, 0.8, 1.6, 2.4))
/** Quanto o olho está aberto, de 0 a 1: pisca de tempos em tempos, menos quando acuado, aperta no golpe e se fecha na queda. */
export function eyelid(mood: Mood, t: number) {
  const c = t % 5.3
  const blink = Math.max(plateau(c, 3.1, 3.18, 3.22, 3.34), plateau(c, 3.5, 3.57, 3.6, 3.7)) * (1 - fury(mood, t))
  return mood.s === 4 ? 1 - ramp(t - mood.marks.dead, 1.2, 2) : 1 - Math.max(blink, 0.8 * plateau(t - mood.marks.hit, 0, 0.05, 0.35, 0.6))
}
/** Calor que sobe ao rosto quando o corpo já se apaga, de 0 a 1; morto, ele some. */
export const fury = (mood: Mood, t: number) => grade(CORNERED, wear(mood, t)) * (mood.s === 4 ? 1 - ramp(t - mood.marks.dead, 0.4, 1.6) : 1)
const SACCADE = 0.85
/** Para onde a íris vai: chega antes da cabeça, e aos saltos, como todo olho que procura. */
export const gaze = (t: number) => {
  const k = Math.floor(t / SACCADE)
  const [from, to] = [k, k + 1].map((i) => 0.6 * drift((i * SACCADE + 0.35) * 0.55, 0))
  return lerp(from, to, ramp(t - k * SACCADE, 0, 0.09))
}
/** Vento que as batidas fortes levantam, em segundos desde a última descida das asas; negativo quando não há. */
export const downwash = (mood: Mood, t: number) => (PHRASES.beats(inRoutine(t)) * calm(mood, t) > 0.6 ? ((t / BEAT + 0.86) % 1) * BEAT : -1)
/** Quanto as garras de um lado estão rasgando agora. */
export const clawing = (mood: Mood, t: number, side: Side) => (attackOf(mood) === 'claws' ? plateau(t - mood.marks.attack - (side === 'L' ? 0.46 : 0), 0.57, 0.62, 0.78, 0.9) : 0)
