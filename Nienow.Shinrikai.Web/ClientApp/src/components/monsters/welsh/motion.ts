import type { Limb } from '../parts/gait'
import { lerp, pulse, smooth, thud } from '../parts/space'

/*
 * O que a batalha soma à marcha e à respiração (rig.ts): os três ataques, o golpe, a saída da lagoa, o rugido, a fúria de quase
 * morto e a queda. Tudo em segundos desde a marca do acontecimento, e em graus onde há giro (positivo abaixa a frente).
 */
/** Pata tirada da marcha: k é quanto vale sobre ela. */
interface Paw { k: number; x: number; y: number; heel: number; toes: number }
export interface Act {
  /** Deslocamento do peito e descida da garupa. */
  chest: [number, number]
  rump: number
  pitch: number
  /** Base e ponta do pescoço, que a cabeça compensa para ficar de nível; droop o leva ao chão com a cabeça junto. */
  neck: number
  crest: number
  droop: number
  head: number
  jaw: number
  /** 0 a 1: o pescoço em S e a boca escancarada do desenho, e o recuo que o antecede. */
  roar: number
  coil: number
  tail: number
  /** Asas: quanto erguem, quanto tombam para quem olha, quanto fecham (0 a 1) e o ar que empurram. */
  lift: number
  tilt: number
  fold: number
  air: number
  /** 0 a 1: as asas sem força, caídas por cima do corpo. */
  wilt: number
  /** Quanto as patas avançam deitado. */
  splay: number
  paws: Partial<Record<Limb, Paw>>
  /** 1 com os olhos fechados. */
  lids: number
  /** Quanto a câmera anda para a frente, para o que sai da boca caber no quadro. */
  camera: number
  limp: number
  /** 0 a 1: acuado, ele encara e rosna. */
  fury: number
  /** 1 vivo; adormecido, só respira. */
  alive: number
  lungs: number
}
export const rest = (): Act => ({ chest: [0, 0], rump: 0, pitch: 0, neck: 0, crest: 0, droop: 0, head: 0, jaw: 0, roar: 0, coil: 0, tail: 0, lift: 0, tilt: 0, fold: 0, air: 0, wilt: 0, splay: 0, paws: {}, lids: 0, camera: 0, limp: 0, fury: 0, alive: 1, lungs: 1 })
/** O que se soma de um ato a outro com peso; o resto tem dono próprio. */
export const SUMS = ['rump', 'pitch', 'neck', 'crest', 'droop', 'head', 'jaw', 'roar', 'coil', 'tail', 'lift', 'tilt', 'fold', 'air', 'camera'] as const

/** Na ordem em que se revezam; quanto cada um dura e quando acerta. */
export const ATTACKS = [
  { name: 'fire', lasts: 3.5, strikes: 1.1 },
  { name: 'gale', lasts: 2.9, strikes: 1.32 },
  { name: 'claw', lasts: 2.4, strikes: 1.02 },
] as const
/** Por quanto tempo ele cospe fogo. */
export const FLAME = 1.65
/** Onde a garra cai, adiante do lugar dela, e onde termina o risco. */
export const SWIPE = [70, 190] as const
/** A saída da lagoa: a água estoura em BURST e ele está de pé em RISE. */
export const BURST = 0.4
export const RISE = 2.2
/** O golpe do dragão branco: quanto o mergulho dele leva até acertar, e até ele sair do quadro. */
export const DIVE = 0.26
export const SWOOP = 0.95
/** A queda: joelhos, garupa e cabeça no chão, e a água que fecha sobre ele. */
export const FALL = { knees: 1.5, rump: 2.05, head: 2.75, water: 6.2 }

/** Enche o peito, recua o pescoço e cospe fogo para a frente, varrendo de cima para baixo. */
export function fire(t: number, a: Act) {
  const pull = pulse(t, 0.05, 0.75, 0.9, 1.16)
  const push = pulse(t, 0.95, 1.2, 2.65, 3.3)
  const sweep = smooth(1.2, 2.6, t) * push
  a.chest[0] += -34 * pull + 16 * push
  a.chest[1] += 10 * pull - 6 * push
  a.pitch += -2 * pull + 1.5 * push
  a.coil += 0.95 * pull
  a.neck += -8 * pull + 15 * push + 10 * sweep
  a.crest += -6 * push + 6 * sweep
  a.head += 4 * pull + 6 * push + 16 * sweep
  a.roar += 0.92 * push
  a.jaw += (0.8 * Math.sin(43 * t) + 0.5 * Math.sin(61 * t)) * push
  a.lift += 5 * pull - 2 * push
  a.fold += 0.12 * pull
  a.tail += 6 * push
  a.lungs += 1.4 * pull
  a.camera += 330 * pulse(t, 0.15, 1.05, 2.75, 3.5)
}
/** Empina com as asas no alto e desaba com elas: o vento varre tudo para a frente, e as patas racham o chão. */
export function gale(t: number, a: Act) {
  const rear = pulse(t, 0.12, 0.95, 1.05, ATTACKS[1].strikes)
  const down = pulse(t, 1.02, ATTACKS[1].strikes, 1.62, 2.7)
  const slam = thud(t - ATTACKS[1].strikes, 4.5)
  a.chest[0] += -26 * rear + 14 * down
  a.chest[1] += -84 * rear + 17 * slam
  a.pitch += -15 * rear + 2.5 * slam
  a.neck += 3 * rear + 6 * slam
  a.head += 4 * rear
  a.roar += 0.7 * pulse(t, 0.5, 0.95, 1.7, 2.4)
  a.tilt += -20 * rear + 54 * down
  a.lift += 9 * rear - 12 * down
  a.fold += 0.4 * pulse(t, 1.7, 2.05, 2.15, 2.8)
  a.air += pulse(t, 1.05, 1.28, 1.42, 2)
  a.tail += 8 * rear
  a.camera += 120 * pulse(t, 0.6, 1.3, 1.9, 2.9)
  const k = pulse(t, 0.05, 0.4, ATTACKS[1].strikes, ATTACKS[1].strikes + 0.08)
  a.paws.foreN = { k, x: 26 + 52 * rear, y: -152 * rear, heel: 22 * rear, toes: 34 * rear }
  a.paws.foreF = { k, x: 40 * rear - 40, y: -118 * rear, heel: 26 * rear, toes: 30 * rear }
}
/** A garra de cá sobe aberta e desce riscando o chão, que se abre em três sulcos de fogo. */
export function claw(t: number, a: Act) {
  const hit = ATTACKS[2].strikes
  const wind = pulse(t, 0.1, 0.68, 0.8, hit)
  const rake = smooth(hit - 0.02, hit + 0.24, t)
  const slam = thud(t - hit, 5)
  a.chest[0] += -30 * wind + 40 * pulse(t, 0.8, hit, 1.35, 2.2)
  a.chest[1] += -26 * wind + 12 * slam
  a.pitch += -7 * wind + 4 * pulse(t, 0.86, hit + 0.1, 1.4, 2.2)
  a.neck += -4 * wind + 5 * slam
  a.crest += 5 * wind
  a.roar += 0.45 * pulse(t, 0.45, 0.85, 1.4, 2)
  a.lift += 6 * wind - 4 * slam
  a.tail += 7 * wind
  a.camera += 180 * pulse(t, 0.3, 1, 1.7, 2.4)
  a.paws.foreN = {
    k: pulse(t, 0.06, 0.3, 1.62, 1.72),
    // Mais alto que isto o cotovelo passa por cima do ombro e a pele amassa.
    x: lerp(26 + 122 * wind, SWIPE[0] + (SWIPE[1] - SWIPE[0]) * rake, smooth(0.86, hit, t)),
    y: -158 * wind - 9 * pulse(t, hit, hit + 0.05, hit + 0.2, hit + 0.3),
    heel: -30 * wind + 18 * pulse(t, hit - 0.1, hit, hit + 0.18, hit + 0.34),
    toes: -38 * wind + 26 * pulse(t, hit - 0.1, hit, hit + 0.18, hit + 0.36),
  }
}
/** Abaixa a cabeça, enche o peito e ruge para o alto. */
export function cry(t: number, a: Act) {
  a.coil += smooth(0, 0.42, t) * (1 - smooth(0.46, 0.85, t))
  a.roar += pulse(t, 0.5, 0.95, 2.5, 3.5)
}
/** Quanto dura o rugido, do recuo do pescoço à boca que se fecha. */
export const ROAR = 3.7
/** Quanto dura uma batida de asa, em segundos; no comando vão duas emendadas. */
export const FLAP = 1.7
function flapOnce(p: number, a: Act) {
  const up = pulse(p, 0, 0.2, 0.22, 0.42)
  const down = pulse(p, 0.2, 0.46, 0.5, 0.92)
  const back = pulse(p, 0.48, 0.68, 0.7, 0.98)
  a.tilt += -18 * up + 56 * down
  a.lift += 3 * up - 11 * down - 1.5 * back
  a.fold += 0.06 * up + 0.5 * back
  a.air += pulse(p, 0.22, 0.4, 0.46, 0.8)
}
/** Duas batidas emendadas: a segunda sobe enquanto a primeira ainda assenta, e as duas se somam. */
export function flap(t: number, a: Act) {
  flapOnce(t / FLAP, a)
  flapOnce(t / FLAP - 0.92, a)
}
/** Perdido um quarto da vida, ele recua o corpo inteiro e ergue o pescoço antes de rugir. */
export function recoil(t: number, a: Act) {
  const back = pulse(t, 0, 0.45, 1, 2.2)
  a.chest[0] -= 84 * back
  a.chest[1] += 16 * back
  a.pitch -= 3.5 * back
  a.neck -= 9 * back
  a.lift += 7 * back
}
/** k, de 0 a 1, é a dor do golpe, que sobe depressa e passa devagar. */
export function hurt(k: number, t: number, a: Act) {
  a.chest[0] -= 22 * k
  a.chest[1] += 8 * k
  a.pitch -= 2.4 * k
  a.neck -= 9 * k
  a.crest += 7 * k
  a.head -= 5 * k
  a.roar += 0.55 * k
  a.jaw += 3 * k * Math.sin(38 * t)
  a.lift -= 5 * k
  a.tilt += 9 * k
}
/** Sobe da lagoa de asas fechadas, abre-as de uma vez e ruge quando se firma. */
export function rise(t: number, a: Act) {
  // As asas se fecham enquanto o branco ainda desce.
  const up = smooth(-DIVE, 0, t) * (1 - smooth(1.05, 1.75, t))
  a.fold += 0.95 * up
  a.tilt += 12 * up - 16 * pulse(t, 1, 1.5, 1.6, 2.1) + 34 * pulse(t, 1.6, 2, 2.1, 2.9)
  a.air += pulse(t, 1.7, 1.95, 2.05, 2.6)
  a.neck += 16 * up - 6 * pulse(t, 1.1, 1.7, 2.6, 3.4)
  a.pitch -= 7 * pulse(t, 0.5, 1.1, 1.5, 2.4)
  a.roar += pulse(t, 1.15, 1.6, 2.9, 3.8)
}
/** Quase morto ele fica mais feroz, não abatido: ergue a cabeça, abre as asas e rosna. */
export function corner(k: number, t: number, a: Act) {
  a.fury = k
  a.neck -= 5 * k
  a.crest += 6 * k
  a.lift += 1.2 * k
  a.roar += k * (0.3 + 0.09 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 31))
}
/** Os joelhos cedem, a garupa vai atrás, a cabeça bate no chão, as asas murcham; a água sobe e o olho se fecha. */
export function fall(t: number, a: Act) {
  const scream = pulse(t, 0, 0.35, 0.85, 1.6)
  const knees = smooth(0.7, FALL.knees, t) ** 1.6
  const rump = smooth(1.2, FALL.rump, t) ** 1.6
  const down = smooth(1.5, FALL.head, t) ** 1.7
  const wilt = smooth(1.3, 3.6, t)
  a.chest[0] += -14 * scream + 10 * knees
  a.chest[1] += -10 * scream + 112 * knees - 6 * thud(t - FALL.knees, 7) * Math.sin(20 * (t - FALL.knees))
  a.rump += 104 * rump
  a.splay = 88 * knees
  a.neck -= 12 * scream
  // A ponta do pescoço desfaz a curva da base: se fosse só a nuca, ela se abria.
  a.droop += 68 * down
  a.crest -= 32 * down
  a.head -= 43 * down
  a.roar += scream * (1 - knees) + 0.18 * down * (1 - smooth(3, 4.8, t))
  a.lift -= 5 * scream
  a.tilt += 16 * wilt
  a.wilt = wilt
  a.tail += 9 * scream - 4 * rump
  a.lids = smooth(3.6, 5.4, t)
  a.jaw -= 30 * smooth(3.2, 5.2, t)
  a.alive = 1 - smooth(0.6, 2.4, t)
  a.fury = Math.max(a.fury, smooth(0, 1, t)) * (1 - smooth(2.4, 4, t))
  a.lungs = 1 - 0.4 * smooth(3, 5, t)
  a.camera += 120 * smooth(1.4, 3.4, t)
}
