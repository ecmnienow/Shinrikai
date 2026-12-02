import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { add, at, frame, noise, num, polar, pt, samples, STILL, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'

type Tufts = { outer: string; inner: string }

// Vértebras da cadeia e distância entre juntas.
const N = 28
const L = 21
// Meia largura em cada junta: pescoço mais fino sob a juba, corpo cheio e cauda afinando até a ponta.
const HALF = Array.from({ length: N + 1 }, (_, i) => (i === N ? 2.5 : (i < 3 ? 30 + i * 3 : i < 9 ? 40 : Math.max(7, 40 - (i - 9) * 1.65)) / 2))
// Dobra de cada junta em graus, em voo e caído no chão; a raiz é a nuca (a cabeça fica fora da cadeia).
const FLYING = [62, 1, 3, 3, 1, -8, -17, -17, -8, -14, -26, -14, -6, -12, -6, 13, 24, 13, 14, 26, 14, -4, -7, -4, -27, -27, -14, -26]
const FALLEN = [-6, 6, 12, 12, 6, -6, -15, -18, -15, -6, 6, 15, 18, 15, 6, -6, -14, -17, -14, -6, 6, 12, 12, 6, -13, -31, -37, -31]
const ROOT: Pt[] = [[206, 116], [128, 252]]
// Quanto da pose caída entra em cada faixa: exausto (≤25%), já voa baixo e sem força.
const DROOP = [0, 0, 0.08, 0.35, 1]
const SKIN = ['#2E8E6C', '#2C8466', '#3A7B64', '#55706A', '#666B69']
const BELLY = ['#F0DFAE', '#E8D8AA', '#DDCFA6', '#CBC2A3', '#B4AE9E']
const FIN = ['#D6402A', '#C8402C', '#AE4531', '#894B3D', '#6B4D46']
const FLAME = ['#F6A83C', '#EE9F3C', '#D79441', '#AE8756', '#8A7C6A']
const HORN = '#DCC79C'
const IVORY = '#F4EBD3'
const EDGE = '#0F3B2D'
const BLOOD = '#7E1F19'
const HEAD_TILT = [0, 0, 5, 14, -6]
// Pernas: giro extra por faixa, até ficarem largadas no chão.
const FRONT_DROP = [0, 0, 0, 12, 40]
const HIND_DROP = [0, 0, 0, -10, -40]
const GLOW = [1, 0.9, 0.7, 0.45, 0]
const CLOUD_FADE = [1, 1, 0.9, 0.55, 0]
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.4, 1.8, 2.4, 3.2, 3.2]
// Cortes no corpo: vértebra e faixa a partir da qual aparecem.
const CUTS = [[7, 1], [13, 1], [20, 1], [10, 2], [17, 2], [4, 3]]
const TORN = [9, 10, 11, 22]
const PEARL: Pt = [168, 240]

// Folha (língua de chama, tufo de pelo) da base à ponta, com largura w e arqueada bend para um dos lados.
const leaf = (base: Pt, tip: Pt, w: number, bend: number) => {
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1])
  const side = (k: number): Pt => [(base[0] + tip[0]) / 2 - ((tip[1] - base[1]) / len) * k, (base[1] + tip[1]) / 2 + ((tip[0] - base[0]) / len) * k]
  return `M${pt(base)}Q${pt(side(w + bend))} ${pt(tip)}Q${pt(side(bend - w))} ${pt(base)}Z`
}
// Tufos em chama: vermelho por fora e um miolo laranja mais curto.
const tufts = (list: [Pt, Pt, number, number][]): Tufts => ({
  outer: list.map(([base, tip, w, bend]) => leaf(base, tip, w, bend)).join(''),
  inner: list.map(([base, tip, w, bend]) => leaf(base, [base[0] + (tip[0] - base[0]) * 0.7, base[1] + (tip[1] - base[1]) * 0.7], w * 0.45, bend * 0.7)).join(''),
})
// Leque de tufos nascendo ao longo de from→to, cada um com ângulo e comprimento entre os limites dados.
const fan = (from: Pt, to: Pt, count: number, angles: Pt, lengths: Pt, w: number, bend: number, seed: number) => tufts(
  Array.from({ length: count }, (_, k) => {
    const t = count === 1 ? 0 : k / (count - 1)
    const base: Pt = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const len = lengths[0] + (lengths[1] - lengths[0]) * noise(seed + k)
    return [base, add(base, polar(len, angles[0] + (angles[1] - angles[0]) * t)), w, bend]
  }))

/**
 * Peça de uma vértebra no espaço da junta: corpo de i até i+1 (eixo x) com tampa redonda no fim, que preenche a
 * cunha do lado de fora quando a junta dobra; o filho desenha por cima a metade de dentro. O dorso fica em -y
 * (barbatana ou juba) e o ventre em +y (faixa creme com placas). Escamas em arcos abertos para a cabeça.
 */
const SEGMENTS = Array.from({ length: N }, (_, i) => {
  const a = HALF[i]
  const b = HALF[i + 1]
  const half = (x: number) => a + ((b - a) * Math.min(x, L)) / L
  const cap = `A${num(b)} ${num(b)} 0 0 1 ${L} ${num(b)}`
  const size = Math.max(1.4, a * 0.15)
  const dark: string[] = []
  const light: string[] = []
  for (let y = -a + size * 1.8, row = 0; y < a * 0.22; y += size * 1.8, row++) {
    for (let x = (row % 2) * (L / 6) + 1; x < L + b * 0.6; x += L / 3) {
      if (Math.abs(y) > (x > L ? Math.sqrt(Math.max(0, b * b - (x - L) ** 2)) : half(x)) - size * 1.2) continue
      dark.push(`M${num(x - size)} ${num(y - size)}Q${num(x + size * 1.3)} ${num(y)} ${num(x - size)} ${num(y + size)}`)
      light.push(`M${num(x - size * 0.6)} ${num(y - size * 0.9)}Q${num(x + size * 0.5)} ${num(y - size * 0.4)} ${num(x + size * 0.15)} ${num(y)}`)
    }
  }
  const h = Math.max(4, 15 - (i - 5) * 0.42)
  const top = (k: number) => num(-a - h * k)
  return {
    body: `M0 ${num(-a)}L${L} ${num(-b)}${cap}L0 ${num(a)}Z`,
    edge: `M0 ${num(-a)}L${L} ${num(-b)}${cap}L0 ${num(a)}`,
    belly: `M0 ${num(a * 0.3)}L${num(L + b * 0.954)} ${num(b * 0.3)}${cap}L0 ${num(a)}Z`,
    plates: [L / 6, L / 2, (5 * L) / 6].map((x) => `M${num(x)} ${num(half(x) * 0.34)}Q${num(x + 2.5)} ${num(half(x) * 0.68)} ${num(x)} ${num(half(x) * 0.97)}`).join(''),
    dark: dark.join(''),
    light: light.join(''),
    ridge: `M0 ${num(-a * 0.55)}L${L} ${num(-b * 0.55)}`,
    fin: `M-3 ${num(-a + 2)}Q${num(L * 0.3)} ${top(0.4)} ${num(L * 0.75)} ${top(1)}Q${num(L * 0.62)} ${top(0.35)} ${L + 2} ${num(-b + 2)}Z`,
    torn: `M-3 ${num(-a + 2)}Q${num(L * 0.3)} ${top(0.4)} ${num(L * 0.5)} ${top(0.5)}L${num(L * 0.58)} ${top(0.22)}L${num(L * 0.67)} ${top(0.55)}L${num(L * 0.8)} ${top(0.2)}L${L + 2} ${num(-b + 2)}Z`,
    vein: `M${num(L * 0.05)} ${num(-a + 1)}Q${num(L * 0.4)} ${top(0.4)} ${num(L * 0.72)} ${num(-a - h + 2)}`,
    cut: `M${num(L * 0.15)} ${num(-a * 0.75)}L${num(L * 0.8)} ${num(a * 0.15)}`,
    drip: `M${num(L * 0.8)} ${num(a * 0.15)}q2.2 6 0 11q-2.2 -5 0 -11Z`,
    mane: i < 5 ? fan([1, -a + 3], [L, -b + 3], 3, [-62, -58], [18, 28], 5, 3, i * 7) : null,
  }
})

// Osso afunilado ao longo de +x, com o músculo saltando do lado de cima e pontas redondas: a junta gira sem fresta.
const bone = (len: number, w0: number, w1: number) =>
  `M0 ${num(-w0)}C${num(len * 0.35)} ${num(-w0 * 1.3)} ${num(len * 0.7)} ${num(-w1 * 1.15)} ${len} ${num(-w1)}` +
  `A${num(w1)} ${num(w1)} 0 0 1 ${len} ${num(w1)}C${num(len * 0.7)} ${num(w1 * 1.05)} ${num(len * 0.35)} ${num(w0 * 1.1)} 0 ${num(w0)}` +
  `A${num(w0)} ${num(w0)} 0 0 1 0 ${num(-w0)}Z`
// Garra na ponta da falange, curvada para o lado da palma (curl ±1).
const claw = (curl: number) => `M0 ${num(-1.8 * curl)}Q6 ${num(-1.4 * curl)} 9.5 ${num(4 * curl)}Q4.5 ${num(1.4 * curl)} 0 ${num(1.8 * curl)}Z`

/**
 * Perna de três dedos e um esporão (como nas pinturas japonesas), com os eixos do quadro: a vértebra desfaz o próprio
 * giro e a perna fica na mesma direção em qualquer pose. Ossos: [comprimento, meia largura no início e no fim, ângulo
 * da junta, balanço]; cada junta balança atrasada em relação à anterior, e os dedos abrem e fecham a garra. curl é o
 * lado da palma.
 */
const FRONT_LEG = { bones: [[20, 7, 5.5, 95, 12], [18, 5.5, 4, 55, 16], [7, 4, 3.4, 12, 14]], curl: -1, tuft: fan([20, 0], [20, 0], 3, [-120, -70], [14, 22], 4, 2, 100) }
const HIND_LEG = { bones: [[20, 8.5, 6, 35, 10], [18, 6, 4, 55, 14], [7, 4, 3.4, -60, 12]], curl: 1, tuft: fan([20, 0], [20, 0], 3, [-80, -35], [16, 24], 4.5, 2, 110) }

// Cabeça no espaço da nuca, olhando para a esquerda; a mandíbula gira em torno do canto da boca (-26, 11).
const HEAD = 'M8 -18C-2 -30 -16 -31 -27 -27C-35 -33 -46 -31 -51 -24C-60 -20 -73 -18 -85 -17C-95 -21 -103 -13 -101 -4C-100 2 -95 6 -88 5C-76 4 -62 6 -50 9C-42 11 -34 12 -28 10C-18 16 -2 19 7 11C12 4 12 -10 8 -18Z'
const LIP = 'M-88 5C-76 4 -62 6 -50 9C-42 11 -34 12 -28 10'
const JAW_PATH = 'M-26 11C-44 12 -62 10 -82 9C-89 9 -93 13 -91 19C-82 25 -58 27 -38 25C-26 24 -16 20 -10 16Z'
// Mucosa da boca, só do canto (-26, 11) até o último dente, em dois leques: um preso à cabeça, abaixo do lábio, e outro
// à mandíbula, acima dela. Aberta até uns 30°, os dois se encontram sem fresta; fechada, cada um some atrás da outra
// peça. Na frente dela a boca fica aberta, como no desenho de perfil.
// fold é só a borda da frente, uma dobra mais escura.
const membrane = (from: number, to: number) => {
  const fold = `M${pt(add([-26, 11], polar(23, from)))}A23 23 0 0 1 ${pt(add([-26, 11], polar(23, to)))}`
  return { fill: `M-26 11L${fold.slice(1)}Z`, fold }
}
const UPPER_MEMBRANE = membrane(172, 188)
const LOWER_MEMBRANE = membrane(176, 204)
// Língua grossa no fundo, arqueada para cima no meio e afinando até a ponta bifurcada.
const TONGUE = 'M-30 16C-34 12 -44 9 -58 6C-72 4 -86 1 -97 -4L-106 -8L-100 -1L-108 2L-97 3C-86 9 -70 13 -54 14C-44 14.5 -36 16 -30 16Z'
const TONGUE_GROOVE = 'M-36 12C-50 8 -70 8 -94 0'
const fangs = (list: number[][], dir: number) => list.map(([x, y, h]) => `M${x - 2} ${y}Q${x - 0.5} ${y + dir * h * 0.6} ${x + 0.4} ${y + dir * h}Q${x + 1} ${y + dir * h * 0.4} ${x + 2} ${y}Z`).join('')
const UPPER_TEETH = fangs([[-86, 5, 10], [-75, 4.6, 4], [-65, 5.6, 4], [-55, 8, 9], [-45, 10, 4]], 1)
const LOWER_TEETH = fangs([[-84, 9, 9], [-72, 9.6, 4], [-62, 10, 4], [-50, 11, 8]], -1)
const ANTLER = 'M-24 -27C-22 -46 -10 -60 8 -70C18 -76 28 -78 36 -76M-16 -46C-24 -54 -27 -62 -24 -72M-2 -62C-6 -72 -4 -80 2 -86M16 -73C18 -80 24 -86 30 -88'
const ANTLER_BROKEN = 'M-24 -27C-22 -46 -10 -60 5 -68M-16 -46C-24 -54 -27 -62 -24 -72M-2 -62C-6 -72 -4 -80 2 -86'
const MANE = fan([-24, -27], [6, 14], 11, [-58, 28], [30, 46], 7, 4, 40)
const MANE_FRONT = fan([-8, -24], [2, 8], 6, [-40, 36], [20, 30], 5, 3, 50)
const BROWS = fan([-46, -28], [-30, -28], 3, [-38, -22], [20, 28], 3.5, 2, 60)
const FRILL = fan([-18, 6], [-4, 14], 4, [-8, 30], [20, 26], 4, -1.5, 70)
const BEARD = fan([-86, 20], [-56, 26], 5, [112, 80], [18, 30], 4, 2, 80)
const TAIL_TUFT = fan([-2, 0], [0, 0], 7, [-55, 45], [26, 42], 6, 3, 90)

/**
 * Quadros (SMIL) de um bigode: a curva-base com uma onda que corre da raiz para a ponta, crescendo para a ponta.
 * reach corta o bigode (faixa ≥2). Ondas com período inteiro: o último quadro é igual ao primeiro.
 */
const whisker = (curve: Pt[], phase: number, reach: number) => Array.from({ length: 13 }, (_, f) => `M${samples(16).map((k) => {
  const t = k * reach
  const [x, y] = at(curve, t)
  const { nx, ny } = frame(curve, t)
  const off = 7 * t * Math.sin(2 * Math.PI * (f / 12 + phase - t))
  return pt([x + nx * off, y + ny * off])
}).join('L')}`).join(';')
const UPPER_WHISKER: Pt[] = [[-97, -6], [-132, -30], [-112, -72], [-48, -82]]
const LOWER_WHISKER: Pt[] = [[-93, 2], [-128, 18], [-120, 56], [-60, 64]]
// Em voo, inteiros; da faixa 2 em diante o de baixo cortado; derrotado, caídos no chão.
const WHISKERS = [
  [whisker(UPPER_WHISKER, 0, 1), whisker(LOWER_WHISKER, 0.4, 1)],
  [whisker(UPPER_WHISKER, 0, 1), whisker(LOWER_WHISKER, 0.4, 0.45)],
  [whisker([[-97, -6], [-112, -2], [-116, 14], [-104, 30]], 0, 1), whisker([[-93, 2], [-104, 12], [-100, 26], [-84, 32]], 0, 1)],
]

// Chamas da pérola (tama) em volta dela.
const AURA = tufts(Array.from({ length: 9 }, (_, k) => [polar(8, k * 40), polar(19 + noise(k + 5) * 6, k * 40 + 14), 6, 2]))
const CLOUD = 'M0 0C-8 -2 -10 -14 0 -16C0 -28 18 -32 26 -22C30 -34 52 -36 58 -22C64 -30 82 -28 84 -16C96 -18 104 -6 96 0Z'
const CLOUD_LINES = 'M26 -22C28 -14 38 -14 38 -20C38 -24 33 -25 32 -21M58 -22C58 -12 72 -12 72 -18C72 -22 67 -22 67 -19M0 -16C6 -10 14 -12 13 -17M96 0C110 2 124 -2 140 4'
const CLOUDS = [[396, 262, 1.9, 0], [548, 118, 0.9, 0], [26, 64, 0.8, 0], [214, 314, 1.2, 1], [500, 306, 1.2, 1]]

const HIT = [{ translate: '0 0' }, { translate: '-10px 0' }, { translate: '10px 0' }, { translate: '0 0' }]
const LUNGE = [{ translate: '0 0', scale: '1' }, { translate: '-40px 10px', scale: '1.06' }, { translate: '0 0', scale: '1' }]

function Flame({ part, s }: { part: Tufts; s: number }) {
  return (
    <>
      <path d={part.outer} fill={FIN[s]} />
      <path d={part.inner} fill={FLAME[s]} opacity={0.85} />
    </>
  )
}

// Junta de perna na ponta do osso anterior: gira base graus e balança ±swing (vezes --amp), atrasada lag do ciclo.
function Joint({ at, base, swing, lag, children }: { at?: Pt; base: number; swing: number; lag: number; children: ReactNode }) {
  return (
    <g transform={at ? `translate(${pt(at)})` : undefined}>
      <g className="ryu-joint" style={{ transform: `rotate(${num(base)}deg)`, '--swing': swing, '--lag': lag } as CSSProperties}>{children}</g>
    </g>
  )
}

function Bone({ len, w0, w1, s }: { len: number; w0: number; w1: number; s: number }) {
  const d = bone(len, w0, w1)
  return (
    <>
      <path d={d} fill={SKIN[s]} stroke={EDGE} strokeWidth={0.8} />
      <path d={d} fill="url(#ryu-cylinder)" />
    </>
  )
}

// Dedo de duas falanges: a de baixo abre e fecha menos que a da ponta, que vem depois.
function Finger({ at, base, curl, s }: { at: Pt; base: number; curl: number; s: number }) {
  return (
    <Joint at={at} base={base} swing={8 * curl} lag={0.4}>
      <Bone len={7} w0={2.5} w1={2.1} s={s} />
      <Joint at={[7, 0]} base={22 * curl} swing={16 * curl} lag={0.5}>
        <Bone len={6} w0={2.1} w1={1.7} s={s} />
        <path d={claw(curl)} transform="translate(5.5 0)" fill={IVORY} stroke="#7A6A4C" strokeWidth={0.5} />
      </Joint>
    </Joint>
  )
}

function Leg({ limb, turn, s, far }: { limb: typeof FRONT_LEG; turn: number; s: number; far?: boolean }) {
  const [upper, fore, palm] = limb.bones
  const c = limb.curl
  return (
    <g className="ryu-leg" style={{ transform: `rotate(${num(turn)}deg) scale(1.2)`, filter: far ? 'brightness(0.6)' : undefined }}>
      <Joint base={upper[3]} swing={upper[4]} lag={0}>
        <Flame part={limb.tuft} s={s} />
        <Bone len={upper[0]} w0={upper[1]} w1={upper[2]} s={s} />
        <Joint at={[upper[0], 0]} base={fore[3]} swing={fore[4]} lag={0.15}>
          <Bone len={fore[0]} w0={fore[1]} w1={fore[2]} s={s} />
          <Joint at={[fore[0], 0]} base={palm[3]} swing={palm[4]} lag={0.3}>
            <Finger at={[2, 0]} base={130 * c} curl={c} s={s} />
            {[-1, 0, 1].map((k) => <Finger key={k} at={[palm[0], k * 2.2]} base={k * 24 + c * 8} curl={c} s={s} />)}
            <Bone len={palm[0]} w0={palm[1]} w1={palm[2]} s={s} />
          </Joint>
        </Joint>
      </Joint>
    </g>
  )
}

/**
 * Vértebra i com o resto da cadeia (children) pendurado na ponta. A cadeia é montada duas três vezes com as mesmas juntas
 * (e as mesmas animações) em três camadas: só as pernas de lá, o corpo por cima delas e, por cima de tudo, só as pernas
 * de cá. Assim nenhuma perna atravessa o corpo nem entra na barriga das vértebras vizinhas.
 */
function Vertebra({ i, s, bend, heading, layer, children }: { i: number; s: number; bend: number; heading: number; layer: 'far' | 'body' | 'near'; children: ReactNode }) {
  const seg = SEGMENTS[i]
  const leg = i === 4 ? { limb: FRONT_LEG, turn: -heading + FRONT_DROP[s] } : i === 15 ? { limb: HIND_LEG, turn: -heading + HIND_DROP[s] } : null
  const legAt = `translate(${L / 2} ${num(HALF[i] * 0.7)})`
  return (
    <g transform={i > 0 ? `translate(${L} 0)` : undefined}>
      <g className="ryu-seg" style={{ transform: `rotate(${num(bend)}deg)`, '--i': i } as CSSProperties}>
        {layer === 'far' && leg && <g transform={`${legAt} translate(-5 -4)`}><Leg {...leg} s={s} far /></g>}
        {layer === 'near' && leg && <g transform={legAt}><Leg {...leg} s={s} /></g>}
        {layer === 'body' && (
          <>
            {seg.mane ? <Flame part={seg.mane} s={s} /> : (
              <g>
                <path d={s >= 2 && TORN.includes(i) ? seg.torn : seg.fin} fill={FIN[s]} stroke="#6E1E14" strokeWidth={0.6} />
                <path d={seg.vein} fill="none" stroke={FLAME[s]} strokeWidth={1} opacity={0.7} />
              </g>
            )}
            <path d={seg.body} fill={SKIN[s]} />
            <path d={seg.belly} fill={BELLY[s]} />
            <path d={seg.dark} fill="none" stroke={EDGE} strokeWidth={0.7} opacity={0.5} />
            <path d={seg.light} fill="none" stroke="#BDF2DA" strokeWidth={0.6} opacity={0.45} />
            <path d={seg.plates} fill="none" stroke="#8C7A52" strokeWidth={0.8} opacity={0.6} />
            <path d={seg.body} fill="url(#ryu-cylinder)" />
            <path d={seg.ridge} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.18} />
            <path d={seg.edge} fill="none" stroke={EDGE} strokeWidth={0.9} opacity={0.65} />
            {CUTS.filter(([k, from]) => k === i && s >= from).map(([k]) => (
              <g key={k} fill="none" strokeLinecap="round">
                <path d={seg.cut} stroke="#C0574B" strokeWidth={3.4} opacity={0.5} />
                <path d={seg.cut} stroke={BLOOD} strokeWidth={1.4} />
                {s >= 2 && <path d={seg.drip} fill={BLOOD} />}
              </g>
            ))}
          </>
        )}
        {children}
      </g>
    </g>
  )
}

/**
 * Ryū, dragão japonês da batalha, alternativa ao dragão europeu com o mesmo contrato. Corpo de serpente em 28
 * vértebras encaixadas: cada junta tem a sua dobra e uma onda corre da nuca à cauda (atraso por vértebra), então o
 * corpo inteiro ondula; entre as faixas as juntas giram com transição até a pose nova. Voa entre nuvens segurando a
 * pérola; a cada faixa a pele e as chamas se apagam: cortes (≤75%), chifre quebrado, bigode cortado, barbatanas
 * rasgadas e pérola rachada (≤50%), voo baixo e olho semicerrado (≤25%) e, derrotado, cai estendido no chão com a
 * pérola apagada. Os golpes animam o desenho pela Web Animations, sem remontar a cadeia, para não perder as
 * transições.
 */
export function Ryu({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const fighter = useRef<SVGGElement>(null)
  const bends = FLYING.map((bend, i) => bend + (FALLEN[i] - bend) * DROOP[s])
  const headings = bends.map((_, i) => bends.slice(0, i + 1).reduce((sum, b) => sum + b, 0))
  const root = ROOT[0].map((v, k) => v + (ROOT[1][k] - v) * DROOP[s])
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  useEffect(() => {
    if (!event || STILL) return
    fighter.current?.animate(event.kind === 'hit' ? HIT : LUNGE, { duration: event.kind === 'hit' ? 350 : 500, easing: 'ease-in-out' })
  }, [event])

  const chain = (layer: 'far' | 'body' | 'near') => SEGMENTS.reduceRight<ReactNode>((child, _, i) => (
    <Vertebra i={i} s={s} bend={bends[i]} heading={headings[i]} layer={layer}>{child}</Vertebra>
  ), layer === 'body' && (
    <g className="ryu-tail">
      <Flame part={TAIL_TUFT} s={s} />
    </g>
  ))

  const clouds = (front: number) => CLOUDS.filter((c) => c[3] === front).map(([x, y, k], i) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      <g className="ryu-cloud" style={{ opacity: CLOUD_FADE[s], animationDelay: `${-i * 2.3}s` }}>
        <path d={CLOUD} fill="#E8EEF2" fillOpacity={0.9} stroke="#93A9BA" strokeWidth={1.1} />
        <path d={CLOUD_LINES} fill="none" stroke="#93A9BA" strokeWidth={1.1} strokeLinecap="round" />
      </g>
    </g>
  ))

  return (
    <svg className={`ryu ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Ryū com ${hp} de ${max} pontos de vida`}>
      <defs>
        {/* Volume de cilindro na largura de cada vértebra: dorso com brilho, flanco limpo e ventre na sombra. */}
        <linearGradient id="ryu-cylinder" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06261C" stopOpacity={0.4} />
          <stop offset=".16" stopColor="#FFFFFF" stopOpacity={0.2} />
          <stop offset=".42" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".75" stopColor="#06261C" stopOpacity={0.1} />
          <stop offset="1" stopColor="#06261C" stopOpacity={0.42} />
        </linearGradient>
        <linearGradient id="ryu-head-form" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.24} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#06261C" stopOpacity={0.4} />
        </linearGradient>
        <radialGradient id="ryu-membrane" gradientUnits="userSpaceOnUse" cx="-26" cy="11" r="23">
          <stop offset="0" stopColor="#5A1613" />
          <stop offset=".55" stopColor="#8E2E28" />
          <stop offset="1" stopColor="#B5534B" />
        </radialGradient>
        <linearGradient id="ryu-tongue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E0716A" />
          <stop offset="1" stopColor="#9C302A" />
        </linearGradient>
        <radialGradient id="ryu-iris" cx=".45" cy=".4" r=".7">
          <stop offset="0" stopColor="#FFF2B0" />
          <stop offset=".4" stopColor="#F5C03A" />
          <stop offset="1" stopColor="#B5560F" />
        </radialGradient>
        <radialGradient id="ryu-pearl" cx=".35" cy=".3" r=".75">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".4" stopColor="#E2F5FF" />
          <stop offset=".8" stopColor="#82C6EE" />
          <stop offset="1" stopColor="#3C84C0" />
        </radialGradient>
        <radialGradient id="ryu-halo">
          <stop offset="0" stopColor="#9ED8FF" stopOpacity={0.6} />
          <stop offset=".5" stopColor="#6CB8F0" stopOpacity={0.18} />
          <stop offset="1" stopColor="#6CB8F0" stopOpacity={0} />
        </radialGradient>
        <filter id="ryu-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="ryu-head-clip"><path d={HEAD} /></clipPath>
      </defs>

      <ellipse cx="370" cy="300" rx={s === 4 ? 270 : 200} ry="6" fill="#161313" opacity={[0.12, 0.12, 0.15, 0.22, 0.32][s]} filter="url(#ryu-soft-shadow)" />
      <path d="M40 300 H640" stroke="currentColor" strokeWidth={1} opacity={0.16} />
      {clouds(0)}

      <g ref={fighter}>
        <g className="ryu-root" style={{ transform: `translate(${num(root[0])}px, ${num(root[1])}px)` }}>
          {chain('far')}
          {chain('body')}
          {chain('near')}

          <g className="ryu-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
            <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} transform="translate(12 -3)" fill="none" stroke="#4E3E27" strokeWidth={5.5} strokeLinecap="round" />
            <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} transform="translate(12 -3)" fill="none" stroke="#A8936A" strokeWidth={3.6} strokeLinecap="round" />
            <Flame part={MANE} s={s} />

            <path d={UPPER_MEMBRANE.fill} fill="url(#ryu-membrane)" />
            <path d={UPPER_MEMBRANE.fold} fill="none" stroke="#5E1A16" strokeWidth={0.8} opacity={0.7} />
            <g className="ryu-jaw">
              <Flame part={BEARD} s={s} />
              <path d={TONGUE} fill="url(#ryu-tongue)" stroke="#6E1F1B" strokeWidth={0.6} />
              <path d={TONGUE_GROOVE} fill="none" stroke="#7A2420" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
              <path d={LOWER_MEMBRANE.fill} fill="url(#ryu-membrane)" />
              <path d={LOWER_MEMBRANE.fold} fill="none" stroke="#5E1A16" strokeWidth={0.8} opacity={0.7} />
              <path d={JAW_PATH} fill={SKIN[s]} stroke={EDGE} strokeWidth={0.9} />
              <path d="M-84 18C-74 22 -56 23 -40 22" fill="none" stroke={BELLY[s]} strokeWidth={3} strokeLinecap="round" opacity={0.85} />
              <path d={JAW_PATH} fill="url(#ryu-head-form)" />
              <path d={LOWER_TEETH} fill={IVORY} stroke="#8A7A5A" strokeWidth={0.4} />
            </g>

            <path d={HEAD} fill={SKIN[s]} stroke={EDGE} strokeWidth={0.9} />
            <g clipPath="url(#ryu-head-clip)">
              <path d="M-14 -6q3 2 0 5M-8 -11q3 2 0 5M-20 -1q3 2 0 5M-6 -1q3 2 0 5M0 -7q3 2 0 5M-2 -15q3 2 0 5M-26 -6q3 2 0 5" fill="none" stroke={EDGE} strokeWidth={0.7} opacity={0.5} />
              <path d="M-60 -6C-52 -2 -42 0 -34 2M-40 -9C-32 -3 -22 1 -12 3" fill="none" stroke={EDGE} strokeWidth={0.8} opacity={0.4} />
              <rect x="-104" y="-34" width="114" height="50" fill="url(#ryu-head-form)" />
            </g>
            <Flame part={FRILL} s={s} />
            <Flame part={MANE_FRONT} s={s} />
            <path d="M-32 -24C-50 -23 -68 -16 -84 -14" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.4} />
            <path d={LIP} fill="none" stroke={EDGE} strokeWidth={1.4} />
            <path d={UPPER_TEETH} fill={IVORY} stroke="#8A7A5A" strokeWidth={0.4} />
            <path d="M-95 -12q4 -4 8 -1q-4 1 -8 1Z" fill="#0E1F18" />
            <path d="M-86 -14C-91 -18 -96 -16 -97 -11" fill="none" stroke={EDGE} strokeWidth={0.9} opacity={0.5} />

            {s < 4 && (
              <g>
                <path d="M-56 -15Q-48 -24 -37 -18Q-46 -12 -56 -15Z" fill="#1A0F0A" />
                <ellipse cx="-46.5" cy="-17.2" rx="5.2" ry="3.6" fill="url(#ryu-iris)" />
                <ellipse cx="-46" cy="-17.2" rx="1" ry="3.2" fill="#120804" />
                <circle cx="-48" cy="-18.6" r="0.8" fill="#FFFFFF" />
                {s === 3 && <path d="M-56 -15Q-48 -24 -37 -18Q-47 -16.4 -56 -15Z" fill={SKIN[s]} />}
              </g>
            )}
            {s === 4 && <path d="M-56 -15Q-46 -13.6 -37 -18" fill="none" stroke="#1A0F0A" strokeWidth={1.3} strokeLinecap="round" />}
            <path d="M-61 -18Q-50 -32 -32 -28Q-44 -24 -61 -18Z" fill={SKIN[s]} stroke={EDGE} strokeWidth={0.9} />
            <path d="M-56 -21Q-48 -28 -36 -27" fill="none" stroke="#FFFFFF" strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
            <Flame part={BROWS} s={s} />
            {s >= 2 && <path d="M-30 -20Q-26 -14 -29 -6Q-31 -13 -30 -20Z" fill={BLOOD} />}

            <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke="#5E4B30" strokeWidth={6.5} strokeLinecap="round" />
            <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke={HORN} strokeWidth={4.5} strokeLinecap="round" />
            <path d={s >= 2 ? ANTLER_BROKEN : ANTLER} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" opacity={0.35} transform="translate(-0.8 -0.8)" />
            {s >= 2 && <path d="M3 -71L6 -66L8 -70L7 -66Z" fill="#5E4B30" />}

            {WHISKERS[[0, 0, 1, 1, 2][s]].map((values, k) => (
              <path key={k} d={values.slice(0, values.indexOf(';'))} fill="none" stroke="#EADBB0" strokeWidth={2} strokeLinecap="round" opacity={0.95}>
                {!STILL && s < 4 && <animate attributeName="d" values={values} dur={`${CYCLE[s] * 2 + k * 0.3}s`} repeatCount="indefinite" />}
              </path>
            ))}
          </g>
        </g>

        <g transform={`translate(${pt(PEARL)})`}>
          <g className="ryu-pearl" style={{ transform: s === 4 ? 'translate(28px, 50px)' : undefined }}>
            <g className="ryu-pearl-bob">
              <circle r="34" fill="url(#ryu-halo)" opacity={GLOW[s]} />
              <g className="ryu-aura" opacity={GLOW[s] * 0.8}>
                <path d={AURA.outer} fill="#7DC3F2" opacity={0.55} />
                <path d={AURA.inner} fill="#D8F0FF" opacity={0.8} />
              </g>
              <circle r="11" fill="url(#ryu-pearl)" stroke="#2F6E9E" strokeWidth={0.6} />
              <circle r="11" fill="#2B3138" opacity={[0, 0, 0.12, 0.35, 0.6][s]} />
              <ellipse cx="-3.6" cy="-4.2" rx="3.4" ry="2.2" fill="#FFFFFF" opacity={0.8} transform="rotate(-30 -3.6 -4.2)" />
              {s >= 2 && <path d="M2 -11L0 -5L4 -1L1 4L3 10M0 -5L-4 -3M4 -1L8 0" fill="none" stroke="#1F3D55" strokeWidth={0.8} strokeLinejoin="round" />}
            </g>
          </g>
        </g>
      </g>

      {clouds(1)}
    </svg>
  )
}
