import { at, blob, frame, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { cloud, limb } from '../kinkakuji/trees'
import { add, dot, lerp } from './draw'
import { SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * O pé do quadro: as copas das árvores de folha da encosta logo abaixo de quem olha, que seguram a vista por baixo. São
 * massas escuras e próximas, altas no canto da esquerda (ao pé da bétula) e baixando até a saída do trem, onde só fica
 * o capim rente; voltam, baixas, entre a linha e a sacada. Cada copa é uma bolota em camadas (a sombra funda, o
 * meio-tom, o alto ao sol, que vem da esquerda, e as folhas acesas da beira); as de baixo, mais perto, são maiores e
 * mais escuras, e dois ramos de folhas grandes passam na frente de tudo. No inverno ficam os galhos nus carregados de
 * neve sobre o banco de neve. Bank é o chão; Canopy, uma das três faixas de copas (0 a de trás); Tuft, um dos três
 * grupos de capim e flores.
 */

// Crista das copas: a altura em cada x. Entre 624 e 792 sai o trem, e ali ela fica fora do quadro.
const RIDGE: Pt[] = [[-40, 496], [100, 508], [240, 598], [400, 646], [560, 678], [624, 728], [792, 732], [850, 698], [1000, 694]]
const ridge = (x: number) => {
  const i = Math.max(1, RIDGE.findIndex(([rx]) => rx >= Math.min(1000, x)))
  return lerp(RIDGE[i - 1], RIDGE[i], (Math.min(1000, x) - RIDGE[i - 1][0]) / (RIDGE[i][0] - RIDGE[i - 1][0]))[1]
}
const low = (x: number) => x > 600 && x < 820
const GROUND = `M-40 730L${Array.from({ length: 53 }, (_, i) => `${-40 + i * 20} ${num(ridge(-40 + i * 20) + 22)}`).join('L')}L1000 730Z`
const TURF = [['#1C4420', '#0E2A14'], ['#0E2A18', '#081C10'], ['#1E2C14', '#14180C'], ['#E8EEF6', '#8EA4C4']]

const lens = (c: Pt, len: number, deg: number, w = 0.3) => {
  const side = (k: number) => pt(add(add(c, polar(len * 0.45, deg)), polar(len * w * k, deg + 90)))
  return `M${pt(c)}Q${side(-1)} ${pt(add(c, polar(len, deg)))}Q${side(1)} ${pt(c)}Z`
}
// Folhas soltas na beira de uma bolota, entre os ângulos a0 e a1, apontando para fora: desfazem o contorno liso.
const sprigs = ([x, y]: Pt, rx: number, ry: number, n: number, a0: number, a1: number, len: number, seed: number) =>
  Array.from({ length: n }, (_, k) => {
    const a = a0 + (a1 - a0) * ((k + noise(seed + k)) / n)
    const [dx, dy] = polar(1, a)
    return lens([x + dx * rx, y + dy * ry], len * (0.7 + noise(seed + k + 20) * 0.6), a + (noise(seed + k + 40) - 0.5) * 90)
  }).join('')
// Pinceladas de folhagem: n tufos (a mancha e as folhas que saem dela para cima) sorteados na elipse em volta de c.
const daubs = ([x, y]: Pt, rx: number, ry: number, n: number, size: number, seed: number) =>
  Array.from({ length: n }, (_, k) => {
    const [dx, dy] = polar(Math.sqrt(noise(seed + k)), noise(seed + k + 30) * 360)
    const c: Pt = [x + dx * rx, y + dy * ry]
    const r = size * (0.7 + noise(seed + k + 60) * 0.6)
    return blob(c, r, r * 0.66, seed + k + 90, 0.5, -14) + sprigs(c, r * 0.8, r * 0.5, 5, 170, 350, r * 0.8, seed + k * 9 + 120)
  }).join('')

/*
 * Copas: uma fileira na crista e as outras sorteadas dela para baixo (mais do lado esquerdo), maiores quanto mais
 * perto. depth vai de 0 (na crista) a 1 (no pé do quadro); kind é a espécie, que só muda a cor.
 */
type Clump = { c: Pt; r: number; seed: number; depth: number; kind: number }
const clump = (x: number, depth: number, i: number): Clump => {
  const r = (26 + depth * 52 + noise(i + 9102) * 20) * (low(x) ? 0.5 : 1)
  const n = noise(i * 5 + 9103)
  return { c: [x, ridge(x) + r * 0.8 + depth * (750 - ridge(x))], r, seed: 9200 + i * 13, depth, kind: n < 0.6 + depth * 0.5 ? 0 : n < 0.82 || depth > 0 ? 1 : 2 }
}
const CLUMPS = [
  ...Array.from({ length: 24 }, (_, i) => clump(-34 + i * 45 + noise(i + 9100) * 16, 0, i)),
  ...Array.from({ length: 30 }, (_, i) => clump(-30 + noise(i + 9150) ** 1.6 * 1030, 0.15 + noise(i + 9151) * 0.85, i + 30)).filter((k) => !low(k.c[0])),
].sort((a, b) => a.c[1] - b.c[1])
const MASSES = CLUMPS.map(({ c: [x, y], r, seed, depth, kind }) => {
  const foot: Pt = [x, y + r * 0.8]
  // Galhos nus do inverno: o leque de varas que sai do pé e os raminhos de cada uma.
  const limbs = Array.from({ length: 9 }, (_, j) => {
    const a = -90 + (j - 4) * 19 + (noise(seed + j + 50) - 0.5) * 16
    return { a, mid: add(foot, polar(r * 0.75, a + (noise(seed + j + 60) - 0.5) * 34)), end: add(foot, polar(r * (1.35 + noise(seed + j + 70) * 0.5), a)) }
  })
  return {
    x,
    r,
    band: Math.min(2, Math.floor(depth * 3)),
    k: 1 - depth * 0.58,
    kind,
    deep: cloud([x, y], r, r * 0.86, seed, 8) + sprigs([x, y], r * 0.9, r * 0.78, 16, 150, 400, r * 0.3, seed + 100),
    mid: daubs([x - r * 0.1, y - r * 0.16], r * 0.8, r * 0.66, 11, r * 0.3, seed + 200),
    lit: daubs([x - r * 0.22, y - r * 0.38], r * 0.6, r * 0.42, 8, r * 0.2, seed + 300),
    glint: daubs([x - r * 0.3, y - r * 0.5], r * 0.5, r * 0.3, 5, r * 0.1, seed + 400),
    hole: blob([x + r * 0.3, y + r * 0.34], r * 0.44, r * 0.3, seed + 3, 0.5, -20),
    wood: limbs.map(({ mid, end }) => `M${pt(foot)}Q${pt(mid)} ${pt(end)}`).join(''),
    twigs: limbs.flatMap(({ a, mid, end }, j) => [0.25, 0.4, 0.55, 0.7, 0.82, 0.92].map((t, m) => {
      const p = lerp(lerp(foot, mid, t), lerp(mid, end, t), t)
      return `M${pt(p)}l${pt(polar(r * (0.56 - t * 0.3), a + (m % 2 ? 1 : -1) * (24 + noise(seed + j * 7 + m + 80) * 30)))}`
    })).join(''),
    // Neve pesada deitada sobre o alto da galhada e os punhados presos nas forquilhas.
    snow: cloud([x - r * 0.06, y - r * 0.66], r * 0.4, r * 0.12, seed + 4, 5) + limbs.map(({ mid, end }, j) => blob(add(mid, [0, -r * 0.05]), r * 0.17, r * 0.06, seed + j + 90, 0.4) + blob(lerp(mid, end, 0.8), r * 0.13, r * 0.05, seed + j + 95, 0.4)).join(''),
  }
})
// [sombra, meio-tom, luz, folha acesa] de cada espécie, por estação. A terceira da primavera é a cerejeira-brava em flor.
const LEAF = [
  [['#143818', '#285C26', '#4E8C34', '#96C854'], ['#183C1A', '#30662A', '#62A03A', '#AAD660'], ['#4A4A3C', '#A48E98', '#E6CCD6', '#FFFFFF']],
  [['#0A2012', '#143A1C', '#285A26', '#4E8A36'], ['#0C2414', '#1A4220', '#34662A', '#60943A'], ['#10281A', '#1E4424', '#3A682E', '#6E983E']],
  [['#0C2012', '#1A381A', '#3A5A22', '#8A9432'], ['#1C2610', '#4E4A18', '#A6821E', '#E8BE3E'], ['#2A160C', '#6A3212', '#AA561A', '#DE8E36']],
]

/*
 * Ramos de perto, que passam na frente das copas: a vara e as folhas grandes, alternadas e pendentes, quase em
 * silhueta (uma em cada três pega luz).
 */
const SPRAYS = [[[-20, 622], [50, 596], [130, 610], [216, 668]], [[348, 744], [378, 702], [440, 678], [524, 686]]].map((c, i) => {
  const on = (t: number) => at(c as Pt[], t)
  const leaves = Array.from({ length: 13 }, (_, k) => {
    const t = 0.12 + (k / 12) * 0.88
    const { tx, ty } = frame(c as Pt[], t)
    return lens(on(t), 28 + noise(i * 40 + k + 9700) * 16, (Math.atan2(ty, tx) * 180) / Math.PI + (k % 2 ? 1 : -1) * (38 + noise(i * 40 + k + 9720) * 24) + 14, 0.26)
  })
  return {
    wood: limb(c as Pt[], 4.4, 1),
    dark: leaves.filter((_, k) => k % 3).join(''),
    lit: leaves.filter((_, k) => k % 3 === 0).join(''),
    snow: `M${[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => pt(add(on(t), [0, -3]))).join('L')}L${[1, 0.8, 0.6, 0.4, 0.2, 0].map((t, k) => pt(add(on(t), [0, -7 - noise(i * 9 + k + 9740) * 5 * Math.sin(Math.PI * t)]))).join('L')}Z`,
  }
})

/** Silhueta das copas entre a linha e a sacada, para a máscara da noite; no inverno a galhada nua deixa passar a luz. */
export const CanopyShade = ({ s }: { s: Season }) => <path d={GROUND + (s === 3 ? '' : MASSES.filter((m) => m.x > 790).map((m) => m.deep).join(''))} />

export function Canopy({ s, band }: { s: Season; band: number }) {
  const winter = s === 3
  return (
    <g>
      {MASSES.filter((m) => m.band === band).map((m, i) => {
        if (winter) {
          return (
            <g key={i}>
              <path d={m.deep} fill="#2A2C3C" opacity={0.3 + (1 - m.k) * 0.5} />
              <path d={m.wood} fill="none" stroke="#221C22" strokeWidth={m.r * 0.055} strokeLinecap="round" />
              <path d={m.twigs} fill="none" stroke="#30262C" strokeWidth={m.r * 0.026} strokeLinecap="round" />
              <path d={m.snow} fill={SNOW_SHADE} transform="translate(1.4 3)" />
              <path d={m.snow} fill={SNOW} />
            </g>
          )
        }
        const [deep, mid, lit, glint] = LEAF[s][m.kind].map((ink) => shade(ink, m.k))
        return (
          <g key={i}>
            <path d={m.deep} fill={deep} />
            <path d={m.mid} fill={mid} />
            <path d={m.hole} fill={shade(deep, 0.6)} opacity={0.7} />
            <path d={m.lit} fill={lit} />
            {band === 0 && <path d={m.glint} fill={glint} />}
          </g>
        )
      })}
      {band === 2 && SPRAYS.map((b, i) => (
        <g key={`s${i}`}>
          <path d={b.wood} fill={winter ? '#2A2226' : '#1C1612'} />
          {winter && <path d={b.snow} fill={SNOW} />}
          {!winter && <path d={b.dark} fill={shade(LEAF[s][0][0], 0.45)} />}
          {!winter && <path d={b.lit} fill={shade(LEAF[s][0][0], 0.8)} />}
        </g>
      ))}
    </g>
  )
}

/*
 * Capim, só da saída do trem para a direita, escuro e rente: cada folha é uma lâmina cheia que afina até a ponta e
 * verga para um lado.
 */
type Blade = { x: number; y: number; h: number; lean: number; w: number; head: boolean; group: number; tone: number }
const BLADES: Blade[] = Array.from({ length: 150 }, (_, i) => {
  const x = 540 + noise(i + 9900) * 470
  const h = (12 + noise(i + 9901) * 26) * (low(x) ? 0.5 : 1)
  return { x, y: 722 + noise(i + 9903) * 10, h, lean: (noise(i + 9902) - 0.42) * h * 0.7, w: 1.8 + noise(i + 9905) * 1.8, head: noise(i + 9904) < 0.2, group: i % 4, tone: Math.floor(noise(i + 9906) * 3) }
})
const blade = ({ x, y, h, lean, w }: Blade) =>
  `M${num(x - w / 2)} ${num(y)}Q${num(x - w / 2 + lean * 0.25)} ${num(y - h * 0.6)} ${num(x + lean)} ${num(y - h)}Q${num(x + w / 2 + lean * 0.35)} ${num(y - h * 0.55)} ${num(x + w / 2)} ${num(y)}Z`
const GRASS = [['#24521E', '#3A7028', '#5E9634'], ['#183E1A', '#2A5A22', '#44782C'], ['#3A3A18', '#5E5622', '#8A7A30']]

/*
 * Flores de haste entre o capim. Primavera: as prímulas em tufo rente, as gencianas azuis de estrela e os açafrões roxos
 * e brancos. Verão: margaridas, campânulas penduradas em fila e o trevo vermelho. Outono: os cólquicos lilases, as
 * centáureas de pincel e as umbelas secas da cenoura-brava, que no inverno ainda furam a neve.
 */
type Bloom = { p: Pt; h: number; lean: number; kind: number; group: number; seed: number }
const BLOOMS: Bloom[] = Array.from({ length: 18 }, (_, i) => {
  const x = 548 + noise(i + 9950) * 450
  return { p: [x, 716 + noise(i + 9951) * 8], h: (14 + noise(i + 9952) * 22) * (low(x) ? 0.6 : 1), lean: (noise(i + 9953) - 0.5) * 12, kind: i % 3, group: 1 + Math.floor(noise(i + 9954) * 3), seed: 9960 + i * 7 }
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

export function Bank({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-bank')} x1="0" y1="520" x2="0" y2="722" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={TURF[s][0]} />
          <stop offset="1" stopColor={TURF[s][1]} />
        </linearGradient>
      </defs>
      <path d={GROUND} fill={def.url('fl-bank')} />
      {/* Crista do banco de neve, acesa contra a sombra de baixo. */}
      {winter && <path d={GROUND} fill="none" stroke={SNOW} strokeWidth={3} strokeLinejoin="round" />}
      {!winter && <path d={BLADES.filter((b) => b.group === 0).map(blade).join('')} fill={GRASS[s][0]} />}
    </g>
  )
}
