import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { dot, lerp } from './draw'
import { SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * O chão de perto, no pé do quadro: o barranco de capim de onde se olha, mais alto à esquerda, ao pé da bétula, e
 * baixando até sumir na frente da sacada; as pedras de calcário com musgo e líquen, as samambaias ao pé delas, o capim
 * folha a folha e as flores alpinas de cada estação. No inverno é um banco de neve de sombra azul, furado pelas hastes
 * secas. Bank é a parte parada; Tuft, um dos três grupos de capim e flores que balançam.
 */

// Lombo do barranco: a altura do chão em cada x.
const bankTop = (x: number) => {
  const u = Math.min(1, Math.max(0, (x + 10) / 980))
  return 706 - 70 * (1 - u) ** 2.4 + 16 * u ** 6 + Math.sin(x * 0.021) * 2.4
}
const GROUND = `M-10 730L${Array.from({ length: 50 }, (_, i) => `${-10 + i * 20} ${num(bankTop(-10 + i * 20))}`).join('L')}L972 730Z`
const TURF = [['#6AA63C', '#2C5E22'], ['#4E8A30', '#1E4A1C'], ['#96903E', '#4A4620'], ['#E4ECF6', '#9CB0CC']]

/*
 * Capim: cada folha é uma lâmina cheia que afina até a ponta e verga para um lado. Na frente da saída do trem (x de 600
 * a 830) ele fica baixo. STONES são as pedras: centro do pé, raio e semente.
 */
const STONES: [Pt, number, number][] = [[[300, 694], 50, 9100], [[372, 702], 20, 9130], [[880, 728], 30, 9160], [[150, 678], 26, 9190]]
type Blade = { x: number; y: number; h: number; lean: number; w: number; head: boolean; group: number; tone: number }
const BLADES: Blade[] = Array.from({ length: 420 }, (_, i) => {
  const x = -10 + noise(i + 9900) * 965
  // Rente também na frente das pedras, para não as tapar.
  const low = (x > 600 && x < 830) || STONES.some(([[cx], r]) => Math.abs(x - cx) < r * 0.9)
  const h = (13 + noise(i + 9901) * 30) * (1.5 - x / 1300) * (low ? 0.45 : 1)
  return { x, y: bankTop(x) + 5 + noise(i + 9903) * 14, h, lean: (noise(i + 9902) - 0.42) * h * 0.7, w: 1.8 + noise(i + 9905) * 1.8, head: noise(i + 9904) < 0.2, group: i % 4, tone: Math.floor(noise(i + 9906) * 3) }
})
const blade = ({ x, y, h, lean, w }: Blade) =>
  `M${num(x - w / 2)} ${num(y)}Q${num(x - w / 2 + lean * 0.25)} ${num(y - h * 0.6)} ${num(x + lean)} ${num(y - h)}Q${num(x + w / 2 + lean * 0.35)} ${num(y - h * 0.55)} ${num(x + w / 2)} ${num(y)}Z`
const GRASS = [['#3E7A28', '#6CAA3C', '#A2D25A'], ['#2C6424', '#4A8832', '#7CB24A'], ['#6E6A2C', '#A2923E', '#CCB862']]

/*
 * Flores de haste entre o capim. Primavera: as prímulas em tufo rente, as gencianas azuis de estrela e os açafrões roxos
 * e brancos. Verão: margaridas, campânulas penduradas em fila e o trevo vermelho. Outono: os cólquicos lilases, as
 * centáureas de pincel e as umbelas secas da cenoura-brava, que no inverno ainda furam a neve.
 */
type Bloom = { p: Pt; h: number; lean: number; kind: number; group: number; seed: number }
const BLOOMS: Bloom[] = Array.from({ length: 66 }, (_, i) => {
  const x = 60 + noise(i + 9950) * 880
  return { p: [x, bankTop(x) + 6 + noise(i + 9951) * 12], h: (16 + noise(i + 9952) * 26) * (x > 600 && x < 830 ? 0.6 : 1), lean: (noise(i + 9953) - 0.5) * 12, kind: i % 3, group: 1 + Math.floor(noise(i + 9954) * 3), seed: 9960 + i * 7 }
})
const tip = (b: Bloom, k = 1): Pt => [b.p[0] + b.lean * k, b.p[1] - b.h * k]
const stem = (b: Bloom, k = 1) => `M${pt(b.p)}q${num(b.lean * 0.2)} ${num(-b.h * 0.5 * k)} ${num(b.lean * k)} ${num(-b.h * k)}`
// Pétalas em volta de c: n gotas apontando para fora, a flor um pouco deitada.
const petals = ([x, y]: Pt, n: number, r: number, seed: number) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + noise(seed) * 0.6
  return blob([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.72], r * 0.62, r * 0.3, seed + i, 0.1, (a * 180) / Math.PI)
}).join('')
// Taça de pétalas fechadas (açafrão, cólquico), de pé na ponta da haste.
const cup = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y - r * 2.6)}q${num(r * 0.1)} ${num(r * 2.3)} ${num(r)} ${num(r * 2.6)}q${num(r * 0.9)} ${num(-r * 0.3)} ${num(r)} ${num(-r * 2.6)}q${num(-r * 0.5)} ${num(r * 1.2)} ${num(-r)} ${num(-r * 0.5)}q${num(-r * 0.5)} ${num(r * 1.7)} ${num(-r)} ${num(r * 0.5)}Z`
const rays = ([x, y]: Pt, n: number, r: number, open = Math.PI) => Array.from({ length: n }, (_, i) => {
  const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * open
  return `M${num(x)} ${num(y)}l${num(Math.cos(a) * r)} ${num(Math.sin(a) * r)}`
}).join('')

function Blooms({ s, group }: { s: Season; group: number }) {
  const list = BLOOMS.filter((b) => b.group === group)
  const of = (kind: number) => list.filter((b) => b.kind === kind)
  if (s === 3) {
    return (
      <g>
        <path d={of(2).map((b) => `M${pt(b.p)}l${num(b.h * 0.5)} ${num(b.h * 0.1)}`).join('')} stroke={SNOW_SHADE} strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
        <path d={of(2).map((b) => stem(b, 0.8)).join('')} stroke="#6A5440" strokeWidth={1} fill="none" />
        <path d={of(2).map((b) => rays(tip(b, 0.8), 7, 5.4, 2.2)).join('')} stroke="#5A4434" strokeWidth={0.7} />
        <path d={of(2).map((b) => blob([tip(b, 0.8)[0], tip(b, 0.8)[1] - 5.6], 4.4, 1.9, b.seed, 0.3)).join('')} fill={SNOW} />
      </g>
    )
  }
  const green = ['#5E9A3C', '#3E7A30', '#7E8C48'][s]
  // Na primavera as flores ainda são rasteiras.
  const k = s === 0 ? 0.5 : 1
  return (
    <g>
      <path d={list.filter((b) => !(s === 0 && b.kind === 0)).map((b) => stem(b, k)).join('')} stroke={green} strokeWidth={1} fill="none" />
      {s === 0 && (
        <g>
          <path d={of(0).map((b) => [-1, 0, 1].map((d) => blob([b.p[0] + d * 5, b.p[1] - 2], 5, 1.8, b.seed + d, 0.3, d * 24)).join('')).join('')} fill="#5E9A3C" />
          <path d={of(0).flatMap((b) => [-3.4, 0, 3.4].map((dx, i) => petals([b.p[0] + dx, b.p[1] - 6 - (i % 2) * 2.4], 5, 2, b.seed + i * 7))).join('')} fill="#F6D83A" />
          <path d={of(0).flatMap((b) => [-3.4, 0, 3.4].map((dx, i) => dot([b.p[0] + dx, b.p[1] - 6 - (i % 2) * 2.4], 0.8))).join('')} fill="#E8902A" />
          <path d={of(1).map((b) => petals(tip(b, k), 5, 2.7, b.seed)).join('')} fill="#1E3CC8" />
          <path d={of(1).map((b) => petals([tip(b, k)[0] - 0.4, tip(b, k)[1] - 0.4], 5, 1.5, b.seed)).join('')} fill="#4A6EF0" />
          <path d={of(1).map((b) => dot(tip(b, k), 0.8)).join('')} fill="#F4F6FF" />
          <path d={of(2).map((b) => cup(tip(b, k), 2.5)).join('')} fill="#8A5AC2" />
          <path d={of(2).filter((_, i) => i % 3 === 0).map((b) => cup(tip(b, k), 2.5)).join('')} fill="#F4F0FA" />
          <path d={of(2).map((b) => `M${num(tip(b, k)[0])} ${num(tip(b, k)[1] - 1)}v-3.6`).join('')} stroke="#F2A01E" strokeWidth={0.9} strokeLinecap="round" />
        </g>
      )}
      {s === 1 && (
        <g>
          <path d={of(0).map((b) => petals(tip(b), 13, 3.5, b.seed)).join('')} fill="#FFFFFF" />
          <path d={of(0).map((b) => petals([tip(b)[0], tip(b)[1] + 0.8], 13, 3.5, b.seed)).join('')} fill="#C8D2E0" opacity={0.5} />
          <path d={of(0).map((b) => dot(tip(b), 1.7)).join('')} fill="#F2C01E" />
          <path d={of(0).map((b) => dot([tip(b)[0] - 0.5, tip(b)[1] - 0.5], 0.8)).join('')} fill="#FBE26A" />
          <path d={of(1).flatMap((b) => [0, 0.2, 0.4].map((t, i) => {
            const [x, y] = [b.p[0] + b.lean * (1 - t), b.p[1] - b.h * (1 - t)]
            return `M${num(x)} ${num(y)}q${num(3 + i * 0.5)} 0.3 ${num(3.4 + i * 0.5)} ${num(4.4)}l-1.5 1.4l-1.3 -1l-1.3 1.2l-1.1 -1.5q0.6 -2.6 1.8 -4.4Z`
          })).join('')} fill="#5A62CE" />
          <path d={of(1).flatMap((b) => [0, 0.2, 0.4].map((t) => `M${num(b.p[0] + b.lean * (1 - t) + 0.6)} ${num(b.p[1] - b.h * (1 - t) + 1.4)}q1.4 0.6 1.6 2.6`)).join('')} stroke="#9AA4F4" strokeWidth={0.7} fill="none" strokeLinecap="round" />
          <path d={of(2).map((b) => blob(tip(b), 3, 3.4, b.seed, 0.4)).join('')} fill="#BE3460" />
          <path d={of(2).map((b) => rays([tip(b)[0], tip(b)[1] + 2], 9, 4.6, 3.6)).join('')} stroke="#EE82A2" strokeWidth={0.8} strokeLinecap="round" />
          <path d={of(2).map((b) => [-1, 1].map((d) => blob([b.p[0] + b.lean * 0.3 + d * 3, b.p[1] - b.h * 0.4], 3.2, 1.6, b.seed + d, 0.3, d * 30)).join('')).join('')} fill="#3E7A30" />
        </g>
      )}
      {s === 2 && (
        <g>
          <path d={of(0).map((b) => cup(tip(b, 0.6), 3)).join('')} fill="#B67CC8" />
          <path d={of(0).map((b) => `M${num(tip(b, 0.6)[0] - 1)} ${num(tip(b, 0.6)[1] - 1)}q-0.6 -3 0.2 -5.4`).join('')} stroke="#E2BCEC" strokeWidth={0.9} fill="none" strokeLinecap="round" />
          <path d={of(1).map((b) => blob(tip(b), 2.4, 3, b.seed, 0.2)).join('')} fill="#5A6236" />
          <path d={of(1).map((b) => rays([tip(b)[0], tip(b)[1] - 1.6], 9, 5, 2.4)).join('')} stroke="#9A4AB8" strokeWidth={0.9} strokeLinecap="round" />
          <path d={of(2).map((b) => rays(tip(b), 9, 6, 2)).join('')} stroke="#7A5C3A" strokeWidth={0.7} />
          <path d={of(2).map((b) => `M${num(tip(b)[0] - 5)} ${num(tip(b)[1] - 3.6)}q5 -4.6 10 0q-5 1.6 -10 0Z`).join('')} fill="#9A7848" />
        </g>
      )}
    </g>
  )
}

export function Tuft({ s, group }: { s: Season; group: number }) {
  const list = BLADES.filter((b) => b.group === group)
  if (s === 3) {
    const dry = list.filter((_, i) => i % 2 === 0)
    return (
      <g>
        <path d={dry.map((b) => `M${num(b.x)} ${num(b.y - 4)}l${num(b.h * 0.4)} ${num(b.h * 0.08)}`).join('')} stroke={SNOW_SHADE} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
        <path d={dry.map((b) => `M${num(b.x)} ${num(b.y - 4)}q${num(b.lean * 0.2)} ${num(-b.h * 0.4)} ${num(b.lean * 0.7)} ${num(-b.h * 0.7)}`).join('')} stroke="#9A8258" strokeWidth={1} fill="none" strokeLinecap="round" />
        <path d={dry.filter((b) => b.head).map((b) => blob([b.x + b.lean * 0.7, b.y - 4 - b.h * 0.7 - 2], 1.3, 3.6, Math.round(b.x), 0.2, b.lean)).join('')} fill="#B89A66" />
        <Blooms s={s} group={group} />
      </g>
    )
  }
  return (
    <g>
      {GRASS[s].map((ink, tone) => <path key={ink} d={list.filter((b) => b.tone === tone).map(blade).join('')} fill={ink} />)}
      {/* Espigas: rabo-de-gato no verão, já louras no outono. */}
      {s > 0 && <path d={list.filter((b) => b.head).map((b) => blob([b.x + b.lean * 1.04, b.y - b.h - 3], 1.5, 4.6, Math.round(b.x), 0.15, b.lean * 1.4)).join('')} fill={s === 1 ? '#B4BE72' : '#C8A45E'} />}
      <Blooms s={s} group={group} />
    </g>
  )
}

/*
 * Samambaia: a fronde curva com os folíolos alternados que encolhem para a ponta. Na primavera ainda há báculos
 * enrolados entre as frondes novas; no outono ela fica cor de ferrugem; no inverno some debaixo da neve.
 */
function frond([x, y]: Pt, len: number, angle: number, seed: number) {
  const pts = Array.from({ length: 14 }, (_, i): Pt => {
    const t = i / 13
    const a = angle + t * 0.9 * Math.sign(Math.cos(angle) || 1)
    return [x + Math.cos(a) * len * t, y + Math.sin(a) * len * t + t * t * len * 0.35]
  })
  return {
    rib: `M${pts.map(pt).join('L')}`,
    pinnae: pts.slice(1, -1).flatMap((p, i) => {
      const l = len * 0.22 * (1 - i / 13) * (0.8 + noise(seed + i) * 0.4)
      return [-1, 1].map((k) => {
        const a = angle - Math.PI / 2 + k * 1.1
        return blob([p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5], l * 0.55, l * 0.26, seed + i * 2 + k, 0.2, (a * 180) / Math.PI)
      })
    }),
  }
}
const FERNS: [Pt, number][] = [[[246, 690], 46], [[92, 664], 40], [[396, 706], 30], [[846, 724], 32]]
const FRONDS = FERNS.flatMap(([c, l], i) => [-2.5, -2.05, -1.55, -1.1, -0.66].map((a, j) => frond(c, l * (0.7 + noise(i * 5 + j + 9960) * 0.4), a + (noise(i + 9970) - 0.5) * 0.3, 9980 + i * 50 + j * 11)))

/*
 * Pedras de calcário, em planos: o de cima ao sol, o da frente à meia-luz e o da direita na sombra azulada, com as
 * camadas da rocha, as rachaduras, o musgo no alto e no pé e as rosetas do líquen; no inverno, o chapéu de neve.
 * ROCK são os vértices (em raios da pedra) e FACES os planos.
 */
const ROCK: Pt[] = [[-1, 0], [-0.92, -0.42], [-0.6, -0.8], [-0.15, -0.98], [0.35, -0.86], [0.78, -0.5], [1, -0.08], [0.9, 0], [0.1, -0.5], [-0.5, -0.36], [0.25, 0]]
const FACES = { lit: [1, 2, 3, 4, 8, 9], mid: [0, 1, 9, 8, 10], dark: [8, 4, 5, 6, 7, 10] }
const ROCKS = STONES.map(([[x, y], r, seed]) => {
  const v = ROCK.map(([vx, vy], k): Pt => [x + (vx + (noise(seed + k) - 0.5) * 0.14) * r, y + (vy + (noise(seed + k + 20) - 0.5) * 0.12) * r * 0.84])
  const face = (ids: number[]) => `M${ids.map((k) => pt(v[k])).join('L')}Z`
  const brim = [1, 2, 3, 4, 5].map((k) => v[k])
  return {
    r,
    shadow: blob([x + r * 0.3, y + 1], r * 1.2, r * 0.2, seed + 40, 0.2),
    lit: face(FACES.lit),
    mid: face(FACES.mid),
    dark: face(FACES.dark),
    // Aresta acesa entre o plano de cima e o da frente, e a quina escura da direita.
    ridge: `M${[1, 9, 8].map((k) => pt(v[k])).join('L')}`,
    edge: `M${pt(v[4])}L${pt(v[8])}L${pt(v[10])}`,
    strata: [0.3, 0.55, 0.78].map((f) => `M${pt(lerp(v[1], v[0], f))}L${pt(lerp(v[9], lerp(v[0], v[10], 0.4), f))}L${pt(lerp(v[8], v[10], f))}L${pt(lerp(v[5], v[7], f))}`).join(''),
    cracks: `M${pt(lerp(v[2], v[3], 0.5))}L${pt(lerp(v[9], v[8], 0.4))}l${num(-r * 0.06)} ${num(r * 0.2)}M${pt(lerp(v[4], v[5], 0.5))}l${num(-r * 0.1)} ${num(r * 0.22)}l${num(r * 0.06)} ${num(r * 0.16)}`,
    moss: [0, 1, 2, 3].map((k) => blob(lerp(lerp(v[2], v[4], noise(seed + k + 50)), v[9], 0.15 + noise(seed + k + 60) * 0.35), r * (0.16 + noise(seed + k + 70) * 0.16), r * 0.08, seed + k + 80, 0.5, -8)).join('')
      + blob(lerp(v[0], v[10], 0.35), r * 0.34, r * 0.09, seed + 90, 0.5) + blob(lerp(v[10], v[7], 0.6), r * 0.3, r * 0.1, seed + 91, 0.5),
    mossLit: [0, 1].map((k) => blob(lerp(lerp(v[2], v[4], noise(seed + k + 50)), v[9], 0.1 + noise(seed + k + 60) * 0.3), r * 0.1, r * 0.04, seed + k + 95, 0.5, -8)).join(''),
    lichen: Array.from({ length: 9 }, (_, k) => dot(lerp(lerp(v[0], v[7], noise(seed + k + 100)), lerp(v[2], v[4], noise(seed + k + 110)), 0.2 + noise(seed + k + 120) * 0.6), r * 0.025 + 0.6)).join(''),
    snow: `M${brim.map(pt).join('L')}${brim.slice().reverse().map((p, k) => `L${pt(lerp(p, v[k % 2 ? 8 : 9], 0.2 + noise(seed + k + 130) * 0.28))}`).join('')}Z`,
    snowShade: `M${pt(lerp(v[4], v[8], 0.1))}L${pt(v[4])}L${pt(v[5])}L${pt(lerp(v[5], v[8], 0.3))}Z`,
  }
})
const STONE = ['#A8A8A0', '#A6A69C', '#A8A296', '#A0A6B0']
// Folhas douradas da bétula caídas no capim, embaixo dela.
const FALLEN = Array.from({ length: 54 }, (_, i) => {
  const x = 40 + noise(i + 9300) ** 1.5 * 420
  return blob([x, bankTop(x) + 3 + noise(i + 9310) * 20], 4.4, 2.2, 9320 + i, 0.3, noise(i + 9330) * 180)
})
// Covas na neve, onde o vento cavou: meias-luas de sombra azul.
const HOLLOWS = Array.from({ length: 9 }, (_, i) => {
  const x = 40 + i * 104 + noise(i + 9400) * 50
  return `M${num(x)} ${num(bankTop(x) + 8)}q${num(30 + noise(i + 9410) * 30)} ${num(-7)} ${num(70 + noise(i + 9420) * 40)} ${num(4)}q${num(-40)} ${num(1)} ${num(-70 - noise(i + 9420) * 40)} ${num(-4)}Z`
}).join('')

export function Bank({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const back = BLADES.filter((b) => b.group === 0)
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-bank')} x1="0" y1="640" x2="0" y2="722" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={TURF[s][0]} />
          <stop offset="1" stopColor={TURF[s][1]} />
        </linearGradient>
      </defs>
      {/* Fileira de trás do capim, na sombra, que desfaz a linha do barranco. */}
      {!winter && <path d={back.map((b) => blade({ ...b, y: bankTop(b.x) + 3 })).join('')} fill={shade(GRASS[s][0], 0.8)} />}
      <path d={GROUND} fill={def.url('fl-bank')} />
      {winter && <path d={HOLLOWS} fill="#8CA2C4" opacity={0.4} />}
      {/* Crista do banco de neve, acesa contra a sombra de baixo. */}
      {winter && <path d={GROUND} fill="none" stroke={SNOW} strokeWidth={3} strokeLinejoin="round" />}
      {s === 2 && <path d={FALLEN.join('')} fill="#E8B02E" />}
      {s === 2 && <path d={FALLEN.filter((_, i) => i % 3 === 0).join('')} fill="#C8841E" />}
      {ROCKS.map((k, i) => (
        <g key={i}>
          <path d={k.shadow} fill="#0A1A10" opacity={0.3} />
          <path d={k.mid} fill={STONE[s]} />
          <path d={k.lit} fill={shade(STONE[s], 1.26)} />
          <path d={k.dark} fill={winter ? '#5E6A80' : '#5E6470'} />
          <path d={k.strata} fill="none" stroke="#3E424A" strokeWidth={0.7} opacity={0.4} />
          <path d={k.cracks} fill="none" stroke="#2E3036" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />
          <path d={k.edge} fill="none" stroke="#2E3036" strokeWidth={0.8} opacity={0.5} />
          <path d={k.ridge} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinejoin="round" opacity={0.6} />
          {winter ? (
            <g>
              <path d={k.snow} fill={SNOW} />
              <path d={k.snowShade} fill={SNOW_SHADE} opacity={0.8} />
            </g>
          ) : (
            <g>
              <path d={k.lichen} fill="#D8D2A0" opacity={0.8} />
              <path d={k.moss} fill={['#5E8E30', '#3E7228', '#6A7230'][s]} />
              <path d={k.mossLit} fill={['#A2CC56', '#7AAE44', '#A8A84E'][s]} />
            </g>
          )}
        </g>
      ))}
      {!winter && (
        <g>
          <path d={FRONDS.flatMap((f) => f.pinnae.filter((_, i) => i % 2 === 0)).join('')} fill={['#5A9A38', '#2E6A2A', '#9A521E'][s]} />
          <path d={FRONDS.flatMap((f) => f.pinnae.filter((_, i) => i % 2 === 1)).join('')} fill={['#8CC452', '#4E903A', '#C87A2E'][s]} />
          <path d={FRONDS.map((f) => f.rib).join('')} stroke={['#3E6A2A', '#1E4A1E', '#6A3A16'][s]} strokeWidth={0.8} fill="none" />
          {s === 0 && <path d={FERNS.map(([[x, y]], i) => `M${num(x + 3)} ${num(y)}q-2 -14 ${num(5 + (i % 2) * 2)} -18a2.8 2.8 0 1 0 -2.8 -3.2`).join('')} stroke="#A2D45C" strokeWidth={1.6} fill="none" strokeLinecap="round" />}
        </g>
      )}
      {!winter && <path d={back.map(blade).join('')} fill={GRASS[s][0]} />}
    </g>
  )
}
