import { smooth } from './space'

/*
 * O que a batalha soma à marcha e à respiração (rig.ts): os três ataques, o golpe, a saída da terra, a fúria de quase morto e a
 * queda. Tudo em segundos desde a marca do acontecimento.
 */
export interface Act {
  /** Deslocamento do peito e descida da garupa. */
  chest: [number, number]
  rump: number
  /** Giros em graus; positivo abaixa a frente. */
  pitch: number
  neck: number
  /** Giro da base do pescoço, que leva a cabeça até o chão. */
  droop: number
  head: number
  jaw: number
  tail: number
  wing: number
  /** Quanto as patas da frente avançam deitado; as de trás recolhem. */
  splay: number
  /** Pata da frente de cá, tomada pelo pisão: k é quanto vale sobre a marcha. */
  hoof: { k: number; x: number; y: number; pitch: number; toes: number } | null
  /** Tranco nas placas do ombro e da coxa, em graus. */
  knock: number
  limp: number
  /** 0 a 1: acuado, ele para de olhar em volta e encara. */
  fury: number
  /** 1 vivo; preso, o corpo só respira. */
  alive: number
  lungs: number
}
type Attack = 'stomp' | 'roar' | 'gore'
/** Na ordem em que se revezam; quanto cada um dura e quando acerta. */
export const ATTACKS: { name: Attack; lasts: number; strikes: number }[] = [
  { name: 'stomp', lasts: 2.3, strikes: 1.12 },
  { name: 'roar', lasts: 2.7, strikes: 0.8 },
  { name: 'gore', lasts: 2.1, strikes: 0.98 },
]
/** Onde a pata do pisão bate, adiante do lugar dela. */
export const TREAD = 74
/** A saída da terra: o chão estoura em BURST e ele está de pé em RISE. */
export const BURST = 0.45
export const RISE = 2.3
/** A queda: joelhos, garupa e cabeça no chão, e o pedaço do teto que o tombo derruba. */
export const FALL = { knees: 1.55, rump: 2.2, head: 2.85, vault: 4.3 }
/** Segundos que o pedaço do teto leva para chegar ao chão. */
export const CAVE_IN = 1.05

export const REST: Act = { chest: [0, 0], rump: 0, pitch: 0, neck: 0, droop: 0, head: 0, jaw: 0, tail: 0, wing: 0, splay: 0, hoof: null, knock: 0, limp: 0, fury: 0, alive: 1, lungs: 1 }
/** Sobe de a a b e desce de c a d. */
const pulse = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t))
/** Baque em 0 que se amortece; os três primeiros quadros o armam, para não ser um estalo. */
const thud = (t: number, fade = 6) => (t < 0 ? 0 : Math.min(1, t / 0.05) * Math.exp(-fade * t))

export function stomp(t: number, a: Act) {
  const rear = pulse(t, 0.22, 0.95, 1, ATTACKS[0].strikes)
  const slam = thud(t - ATTACKS[0].strikes, 5)
  a.chest[1] += -26 * rear + 17 * slam
  a.pitch += -6 * rear + 2.4 * slam
  a.neck += -8 * rear + 9 * slam
  a.head += -6 * rear + 5 * slam
  a.jaw += 15 * rear + 5 * slam
  a.wing += -7 * rear + 6 * slam
  a.tail += 9 * rear
  a.knock += 5 * slam * Math.sin(30 * t)
  // A pata sobe para a frente, à vista, e bate adiante; dali a marcha a retoma.
  a.hoof = { k: pulse(t, 0.08, 0.35, ATTACKS[0].strikes, ATTACKS[0].strikes + 0.08), x: TREAD + 34 * rear, y: -132 * rear, pitch: 20 * rear, toes: 24 * rear }
}
export function roar(t: number, a: Act) {
  const pull = pulse(t, 0, 0.5, 0.58, 0.8)
  const push = pulse(t, 0.6, 0.85, 2, 2.6)
  a.chest[0] += -14 * pull + 15 * push
  a.chest[1] += 7 * pull - 5 * push
  a.neck += 6 * pull - 9 * push
  a.head += 4 * pull - 8 * push
  a.jaw += 25 * push + 0.8 * push * Math.sin(34 * t)
  a.wing += -4 * pull + 6 * push
  a.tail += 5 * push
}
/** Recua, mergulha até o focinho raspar o chão e arranca com os chifres, de baixo para cima. */
export function gore(t: number, a: Act) {
  const wind = pulse(t, 0.08, 0.5, 0.56, 0.8)
  const drive = pulse(t, 0.56, 0.92, 0.98, 1.24)
  const toss = pulse(t, 0.98, 1.24, 1.34, 2.05)
  a.chest[0] += -22 * wind + 34 * drive + 26 * toss
  a.chest[1] += 4 * wind + 62 * drive - 12 * toss
  a.pitch += -2 * wind + 6 * drive - 5 * toss
  a.droop += -8 * wind + 40 * drive - 12 * toss
  a.neck += -6 * wind + 12 * drive - 20 * toss
  a.head += 8 * wind - 22 * drive - 20 * toss
  a.jaw += 10 * toss
  a.wing += -7 * wind + 5 * drive + 9 * toss
  a.tail += 7 * drive
}
/** k, de 0 a 1, é a dor do golpe, que sobe depressa e passa devagar. */
export function hurt(k: number, t: number, a: Act) {
  a.chest[0] -= 16 * k
  a.pitch -= 2.2 * k
  a.neck -= 8 * k
  a.head -= 5 * k
  a.jaw += 13 * k
  a.wing += 6 * k
  a.knock += 5 * k * Math.sin(36 * t)
}
/** Sai de baixo da terra empurrando com o dorso, e ruge quando se firma. */
export function rise(t: number, a: Act) {
  const up = pulse(t, 0.4, 1.3, 1.7, 2.6)
  a.pitch -= 5 * up
  a.neck += 10 * pulse(t, 0, 0.5, 0.9, 1.6) - 9 * up
  a.head -= 6 * up
  a.jaw += 24 * pulse(t, 1.25, 1.6, 2.3, 3)
  a.wing -= 8 * up
  a.knock += 4 * up * Math.sin(28 * t)
}
/** Quase morto ele fica mais feroz, não abatido: ergue a cabeça, encara e mostra os dentes. */
export function corner(k: number, t: number, a: Act) {
  a.fury = k
  a.neck -= 4.5 * k
  a.head -= 4 * k
  a.jaw += k * (9 + 2 * Math.sin(t * 2.3) + 0.5 * Math.sin(t * 31))
  a.wing -= 4 * k
}
/** Os joelhos cedem, a garupa vai atrás, a cabeça bate no chão e o teto desaba em volta; por fim, o último suspiro. */
export function fall(t: number, a: Act) {
  const cry = pulse(t, 0, 0.35, 0.8, 1.5)
  const knees = smooth(0.75, FALL.knees, t) ** 1.6
  const rump = smooth(1.35, FALL.rump, t) ** 1.6
  const down = smooth(1.7, FALL.head, t) ** 1.7
  a.chest[0] += -8 * cry
  a.chest[1] += -10 * cry + 98 * knees - 5 * thud(t - FALL.knees, 7) * Math.sin(20 * (t - FALL.knees))
  a.rump = 80 * rump
  a.splay = 72 * knees
  a.neck += -10 * cry + 14 * down
  a.droop += 70 * down
  a.pitch += 6 * knees
  a.head += -9 * cry - 106 * down
  a.jaw += 24 * cry + 7 * down * (1 - smooth(3, 4, t)) + 5 * pulse(t, FALL.vault + 0.7, FALL.vault + 1.5, FALL.vault + 2, FALL.vault + 4)
  a.wing += -8 * cry + 16 * rump
  a.tail += 8 * cry - 5 * rump
  a.knock += 5 * (thud(t - FALL.knees) + 0.5 * thud(t - FALL.vault)) * Math.sin(30 * t)
  a.alive = 1 - smooth(0.6, 2, t)
  a.fury = Math.max(a.fury, smooth(0, 1, t))
  a.lungs = 1 - 0.55 * smooth(3, 5, t)
}
