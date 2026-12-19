import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { add, at, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { H, on, SHORE, SNOW, SNOW_SHADE, W, type Season } from './layout'

/**
 * Camada da frente do Kinkaku-ji: o ar de cada estação e o que flutua e cai nele. A luz (o tom do ar, o ofuscamento do
 * verão, a bruma kasumi da primavera, o véu da neve ao longe e a vinheta) fica sempre montada e troca por opacidade e
 * cor; as partículas, caras de animar, só existem na estação atual e, durante a transição, na que sai.
 *
 * Primavera: pétalas da Somei-yoshino caindo com a brisa da esquerda em três profundidades, flores inteiras que os pardais
 * derrubam, as rajadas de hanafubuki, a névoa baixa no fundo do lago e as borboletas brancas. Verão: libélulas
 * shiokara-tombo patrulhando a água, as ageha na margem, a nuvem de mosquitinhos, o cintilar do sol no lago e o
 * tremor do calor sobre as pedras. Outono: folhas de bordo de sete lobos e de cerejeira, as sementes aladas que giram,
 * as aka-tombo e o casal que põe ovos tocando a água, os raios dourados oblíquos com a poeira acesa. Inverno: a neve em
 * três profundidades levada pelo vento, os cristais, a neve que despenca dos galhos e as rajadas de pó.
 */

const vars = (o: Record<string, string | number>) => o as CSSProperties
const range = (seed: number, [a, b]: Pt) => a + (b - a) * noise(seed)
// Ponto local de um desenho em escala k, girado deg graus e posto em c.
const place = (c: Pt, k: number, deg: number) => ([x, y]: Pt): Pt => add(c, add(polar(x * k, deg), polar(y * k, deg + 90)))
// Contorno de trechos locais (o primeiro é o M; de um ponto, L; de três, C) levado para a cena por map.
const trace = (segs: Pt[][], map: (p: Pt) => Pt) =>
  `${segs.map((s, i) => `${i ? (s.length === 3 ? 'C' : 'L') : 'M'}${s.map((p) => pt(map(p))).join(' ')}`).join('')}Z`
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`

/*
 * Lençol de partículas que cai sem emenda: cada uma se repete um período (drift, H) acima e o grupo desce esse período
 * por volta, então o último quadro é igual ao primeiro. As de fora do quadro na largura cobrem a deriva do vento.
 */
const sheet = (n: number, seed: number, drift: number, mark: (p: Pt, i: number) => string) =>
  Array.from({ length: n }, (_, i) => {
    const p: Pt = [-Math.abs(drift) + noise(seed + i * 2) * (W + 2 * Math.abs(drift)), noise(seed + i * 2 + 1) * H]
    return mark(p, i) + mark([p[0] - drift, p[1] - H], i)
  }).join('')

function Sheet({ drift, dur, sway, children }: { drift: number; dur: number; sway: number; children: ReactNode }) {
  return (
    <g className="kk-weather-sway" style={vars({ '--sway': `${sway}px`, animationDuration: `${num(dur / 5)}s` })}>
      <g className="kk-weather-sheet" style={vars({ '--dx': `${drift}px`, animationDuration: `${dur}s` })}>{children}</g>
    </g>
  )
}

// Partícula solta: o grupo de fora desce com o vento, o do meio balança de lado e a forma gira e vira no ar (spin 0
// para a que não gira, como o floco redondo).
type Fall = { x: number; y: number; dx: number; dur: number; sway: number; swayT: number; spin: number; flip: number; lag: number }
type FallRange = { dur: Pt; dx: Pt; sway: Pt; swayT: Pt; spin: Pt; flip: Pt }
const falls = (n: number, seed: number, o: FallRange) => Array.from({ length: n }, (_, i): Fall => {
  const k = seed + i * 11
  const dx = range(k, o.dx)
  const dur = range(k + 3, o.dur)
  return {
    x: -Math.max(dx, 0) + noise(k + 1) * (W + Math.abs(dx)),
    y: noise(k + 2) * H,
    dx,
    dur,
    sway: range(k + 4, o.sway),
    swayT: range(k + 5, o.swayT),
    spin: range(k + 6, o.spin) * (noise(k + 7) < 0.5 ? -1 : 1),
    flip: range(k + 8, o.flip),
    lag: -noise(k + 9) * dur,
  }
})

function Faller({ f, children }: { f: Fall; children: ReactNode }) {
  const lag = `${num(f.lag)}s`
  return (
    <g className="kk-weather-fall" style={vars({ '--from': `${num(-f.y - 70)}px`, '--to': `${num(H + 70 - f.y)}px`, '--dx': `${num(f.dx)}px`, animationDuration: `${num(f.dur)}s`, animationDelay: lag })}>
      <g className="kk-weather-sway" style={vars({ '--sway': `${num(f.sway)}px`, animationDuration: `${num(f.swayT)}s`, animationDelay: lag })}>
        {f.spin === 0 ? children : (
          <g className="kk-weather-tumble" style={{ animationDuration: `${num(Math.abs(f.spin))}s, ${num(f.flip)}s`, animationDirection: `${f.spin < 0 ? 'reverse' : 'normal'}, alternate`, animationDelay: lag }}>
            {children}
          </g>
        )}
      </g>
    </g>
  )
}

/* ---------------------------------------------------------------- Luz ---------------------------------------------------------------- */

// Tom do ar por estação (topo, meio, base, cor e opacidade): rosado e leitoso na primavera, claro com sombra funda no
// verão, dourado de fim de tarde no outono, frio e baixo no inverno.
const WASH: [string, number][][] = [
  [['#FFE2EC', 0.12], ['#FFF0F2', 0.05], ['#F4DAE2', 0.08]],
  [['#FFFDE6', 0.16], ['#FFFFFF', 0], ['#0C2818', 0.1]],
  [['#FFC264', 0.15], ['#FFB058', 0.08], ['#4A1C0A', 0.12]],
  [['#E2EAF8', 0.18], ['#DCE4F0', 0.1], ['#C2CCDA', 0.1]],
]
// Vinheta: as bordas escurecem mais com a luz dura do verão e a baixa do outono.
const VIGNETTE: [string, number][] = [['#4A3440', 0.16], ['#0A1A10', 0.3], ['#3A1808', 0.26], ['#3A4656', 0.18]]
// Faixas de kasumi, a bruma da primavera que deita nas serras de Kitayama e no pé do Kinugasa (centro, raios).
const KASUMI: [number, number, number, number][] = [[300, 250, 420, 24], [840, 272, 520, 20], [560, 304, 660, 22], [1120, 240, 300, 16], [160, 334, 260, 14]]

function Light({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('kk-weather-wash')} x1="0" y1="0" x2="0" y2="1">
          {WASH[s].map(([color, alpha], i) => <stop key={i} offset={i / 2} stopColor={color} stopOpacity={alpha} />)}
        </linearGradient>
        <radialGradient id={def.id('kk-weather-glare')} cx="0.56" cy="0" r="0.7">
          <stop offset="0" stopColor="#FFFFF4" stopOpacity={0.7} />
          <stop offset="0.4" stopColor="#FFF8D8" stopOpacity={0.22} />
          <stop offset="1" stopColor="#FFF8D8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kk-weather-haze')}>
          <stop offset="0" stopColor={['#FBEFF2', '#F4F8FA', '#FCEAD4', '#F2F6FA'][s]} stopOpacity={0.42} />
          <stop offset="0.6" stopColor={['#F8E8EE', '#F4F8FA', '#FCEAD4', '#F2F6FA'][s]} stopOpacity={0.14} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('kk-weather-veil')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SNOW} stopOpacity={0} />
          <stop offset="0.4" stopColor={SNOW} stopOpacity={0.34} />
          <stop offset="0.78" stopColor="#E6ECF4" stopOpacity={0.55} />
          <stop offset="0.9" stopColor="#E6ECF4" stopOpacity={0.3} />
          <stop offset="1" stopColor="#E6ECF4" stopOpacity={0} />
        </linearGradient>
        {/* O pavilhão está perto: o véu rareia diante dele, num degradê largo, para o ouro não desbotar. */}
        <radialGradient id={def.id('kk-weather-veil-hole')}>
          <stop offset="0" stopColor="#000000" stopOpacity={0.78} />
          <stop offset="0.5" stopColor="#000000" stopOpacity={0.6} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
        <mask id={def.id('kk-weather-veil-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          <ellipse cx={752} cy={318} rx={250} ry={190} fill={def.url('kk-weather-veil-hole')} />
        </mask>
      </defs>
      <rect width={W} height={H} fill={def.url('kk-weather-wash')} />
      {/* Sol alto do verão e o brilho mais brando da primavera: o céu estoura perto do topo. */}
      <rect width={W} height={H * 0.7} fill={def.url('kk-weather-glare')} opacity={[0.35, 0.75, 0.2, 0.1][s]} />
      <g opacity={on(s, 0) * 0.8 + on(s, 2) * 0.25}>
        {KASUMI.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-weather-haze')} />)}
      </g>
      {/* Véu da neve que cai ao longe: apaga as serras e o morro atrás do pavilhão, mais grosso rente à água. */}
      <rect y={150} width={W} height={SHORE - 150 + 50} fill={def.url('kk-weather-veil')} mask={def.url('kk-weather-veil-mask')} opacity={on(s, 3)} />
    </g>
  )
}

function Vignette({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('kk-weather-vignette')} cx="0.5" cy="0.46" r="0.75">
          <stop offset="0.55" stopColor={VIGNETTE[s][0]} stopOpacity={0} />
          <stop offset="1" stopColor={VIGNETTE[s][0]} stopOpacity={VIGNETTE[s][1]} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('kk-weather-vignette')} />
    </g>
  )
}

/* ------------------------------------------------------------ Primavera ------------------------------------------------------------- */

// Pétala da Somei-yoshino, de altura 1, com a base embaixo: oval largo com o entalhe raso na ponta.
const PETAL: Pt[][] = [[[0, 0.5]], [[-0.44, 0.32], [-0.52, -0.26], [-0.17, -0.5]], [[0, -0.4]], [[0.17, -0.5]], [[0.52, -0.26], [0.44, 0.32], [0, 0.5]]]
const petal = (c: Pt, size: number, deg = 0) => trace(PETAL, place(c, size, deg))
// Nervuras que saem da base, só nas pétalas grandes.
const petalVeins = (c: Pt, size: number) =>
  [-0.22, 0, 0.22].map((x) => `M${pt(add(c, [0, size * 0.44]))}Q${pt(add(c, [x * size * 0.6, 0]))} ${pt(add(c, [x * size, -size * 0.36]))}`).join('')

const FAR_PETALS = [
  { d: sheet(70, 100, 260, (p, i) => petal(p, 2 + noise(i + 150) * 1.4, noise(i + 151) * 360)), drift: 260, dur: 30, sway: 14 },
  { d: sheet(56, 300, 320, (p, i) => petal(p, 2.8 + noise(i + 350) * 1.6, noise(i + 351) * 360)), drift: 320, dur: 24, sway: 20 },
]
const PETAL_FALLS = falls(40, 500, { dur: [11, 18], dx: [260, 420], sway: [14, 34], swayT: [2.6, 4.6], spin: [2.4, 6], flip: [0.8, 1.8] })
const NEAR_PETAL_FALLS = falls(6, 700, { dur: [6, 9], dx: [420, 620], sway: [30, 60], swayT: [3, 5], spin: [4, 8], flip: [1.2, 2.2] })

// Flor inteira, de cinco pétalas e o tufo de estames, que os pardais (suzume) cortam pelo cálice para chupar o néctar.
const blossom = (c: Pt, r: number) => ({
  petals: Array.from({ length: 5 }, (_, k) => petal(add(c, polar(r * 0.55, k * 72 - 90)), r, k * 72)).join(''),
  stamens: Array.from({ length: 9 }, (_, k) => `M${pt(c)}l${num(Math.cos(k * 0.7) * r * 0.38)} ${num(Math.sin(k * 0.7) * r * 0.38)}`).join(''),
  anthers: Array.from({ length: 9 }, (_, k) => dot(add(c, [Math.cos(k * 0.7) * r * 0.4, Math.sin(k * 0.7) * r * 0.4]), r * 0.05)).join(''),
  calyx: `M${pt(c)}l${num(r * 0.12)} ${num(r * 0.3)}l${num(-r * 0.24)} 0Z`,
})
const BLOSSOM_FALLS = falls(3, 820, { dur: [9, 12], dx: [200, 300], sway: [10, 18], swayT: [3, 4], spin: [3, 5], flip: [1.4, 2] })

// Rajada de hanafubuki: uma nuvem de pétalas que atravessa o quadro de tempos em tempos, levada pelo vento.
const GUST: Pt[] = Array.from({ length: 34 }, (_, i): Pt => {
  const t = noise(i + 900)
  return [t * 520, 140 + t * 180 + (noise(i + 901) - 0.5) * 160]
})
const GUST_PETALS = GUST.map((p, i) => petal(p, 2.2 + noise(i + 902) * 2.4, noise(i + 903) * 360)).join('')

// Névoa baixa no fundo do lago, rente à margem norte: bolsões mais finos diante do pavilhão, para não o apagar.
const MIST: [number, number, number, number, number][] = [
  [80, 440, 180, 14, 0.8], [300, 448, 220, 12, 0.9], [520, 436, 150, 10, 0.7], [720, 440, 140, 8, 0.35],
  [920, 446, 190, 12, 0.8], [1120, 440, 200, 14, 0.9], [1260, 452, 120, 10, 0.7], [420, 462, 260, 9, 0.5], [1000, 466, 240, 8, 0.5],
]

// Borboleta-branca da couve (monshiro-chō), a primeira da primavera, voando em par sobre a margem da frente.
const PIERIS: [Pt, number][] = [[[200, 620], 0.7], [[240, 640], 0.65]]

// Abelhas (nihon-mitsubachi) nas azaleias floridas da beira leste (EAST_EDGE de Shore): zanzam de flor em flor no
// alto das bolas, mais perto de quem olha nas da frente.
const EAST_EDGE: Pt[] = [[1126, 435], [1168, 466], [1226, 532], [1292, 610]]
const AZALEA_TOPS: Pt[] = [[0.29, 17], [0.45, 22], [0.63, 28], [0.83, 34]].map(([t, r]) => add(at(EAST_EDGE, t), [r * 0.6, -r * 0.95]))
const BEES = AZALEA_TOPS.flatMap((c, i) => (i ? [0, 1] : [0]).map((j): Patrol => {
  const k = 5000 + i * 7 + j * 3
  const off = (n: number): Pt => add(c, [(noise(k + n) - 0.5) * (20 + i * 8), (noise(k + n + 1) - 0.5) * (10 + i * 4)])
  return { a: off(0), b: off(2), c: off(4), k: 0.8 + i * 0.14, dur: 4 + noise(k + 6) * 3, lag: -noise(k + 7) * 6 }
}))
// Pólen no ar: o amarelo dos pinheiros em flor, que doura a luz da primavera, mais denso em volta das azaleias.
const POLLEN = [0, 1].map((g) => Array.from({ length: 18 }, (_, i) => {
  const k = 5100 + g * 50 + i * 3
  const p: Pt = i < 6 ? add(AZALEA_TOPS[i % 4], [(noise(k) - 0.5) * 60, (noise(k + 1) - 0.5) * 40]) : [noise(k) * W, 120 + noise(k + 1) * 520]
  return dot(p, 0.5 + noise(k + 2) * 0.6)
}).join(''))

// Abelha de lado, virada para +x: o abdome listrado, o tórax peludo, a cabeça com a antena, o pólen nas patas de trás
// e as asas que zumbem.
function Bee({ k }: { k: number }) {
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <path d="M-3 0C-3 -1.3 -1.4 -1.7 0 -1.4C0.9 -1.2 0.9 1.2 0 1.4C-1.4 1.7 -3 1.3 -3 0Z" fill="#C8902E" />
      <path d="M-2.2 -1.3V1.3M-1.2 -1.6V1.6M-0.3 -1.5V1.5" stroke="#2E2216" strokeWidth={0.45} />
      <circle cx={1.2} r={1} fill="#6A4A2A" />
      <circle cx={2.5} cy={0.2} r={0.7} fill="#1E1812" />
      <path d="M0.6 0.9l-0.4 1.2M1.4 0.9l0.2 1.2M2.8 -0.4l0.8 -1.2" fill="none" stroke="#1E1812" strokeWidth={0.22} />
      <circle cx={0.2} cy={2.1} r={0.45} fill="#E8A830" />
      <g className="kk-weather-whir">
        <ellipse cx={0.2} cy={-2} rx={1.8} ry={0.8} transform="rotate(-24 0.2 -2)" fill="#F4F8FA" fillOpacity={0.55} stroke="#8A9498" strokeWidth={0.1} />
      </g>
    </g>
  )
}

function Spring() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.22 })}>
      <defs>
        <linearGradient id={def.id('kk-weather-petal')} x1="0.5" y1="1" x2="0.5" y2="0">
          <stop offset="0" stopColor="#E2809E" />
          <stop offset="0.4" stopColor="#F4BCCC" />
          <stop offset="1" stopColor="#FCE6EC" />
        </linearGradient>
        <radialGradient id={def.id('kk-weather-petal-soft')} cx="0.5" cy="0.6" r="0.6">
          <stop offset="0" stopColor="#FCE2EA" stopOpacity={0.85} />
          <stop offset="0.6" stopColor="#F6C4D2" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F6C4D2" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('kk-weather-mist')}>
          <stop offset="0" stopColor="#F6F2F4" stopOpacity={0.7} />
          <stop offset="0.5" stopColor="#F2EEF2" stopOpacity={0.35} />
          <stop offset="1" stopColor="#F2EEF2" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g className="kk-weather-drift" style={vars({ '--dx': '46px', animationDuration: '38s' })}>
        {MIST.slice(0, 7).map(([cx, cy, rx, ry, a]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-weather-mist')} opacity={a} />)}
      </g>
      <g className="kk-weather-drift" style={vars({ '--dx': '-34px', animationDuration: '29s' })}>
        {MIST.slice(7).map(([cx, cy, rx, ry, a]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kk-weather-mist')} opacity={a} />)}
      </g>
      {FAR_PETALS.map(({ d, drift, dur, sway }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={k ? '#F2BCCC' : '#EEC8D4'} opacity={k ? 0.9 : 0.7} />
        </Sheet>
      ))}
      {PIERIS.map(([at, k], i) => (
        <g key={i} className="kk-weather-flutter" style={vars({ '--a': `${at[0]}px ${at[1]}px`, '--b': `${at[0] + 140}px ${at[1] - 40}px`, '--c': `${at[0] + 60}px ${at[1] + 30}px`, animationDuration: `${11 + i * 1.4}s`, animationDelay: `${-i * 0.7}s` })}>
          <Butterfly kind={PIERIDAE} k={k} beat={0.16 + i * 0.03} />
        </g>
      ))}
      {POLLEN.map((d, k) => (
        <path key={k} className="kk-weather-mote" d={d} fill="#F2D870" style={{ animationDuration: `${11 + k * 5}s`, animationDelay: `${-k * 4}s` }} />
      ))}
      {BEES.map((p, i) => (
        <Patroller key={i} p={p} hover={0.25}>
          <Bee k={p.k} />
        </Patroller>
      ))}
      {PETAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={petal([f.x, f.y], 4.6 + noise(i + 600) * 2.6)} fill={def.url('kk-weather-petal')} stroke="#D88AA2" strokeWidth={0.3} />
        </Faller>
      ))}
      {BLOSSOM_FALLS.map((f, i) => {
        const b = blossom([f.x, f.y], 4.4)
        return (
          <Faller key={i} f={f}>
            <path d={b.petals} fill="#FBE4EA" stroke="#F0B8C8" strokeWidth={0.3} />
            <path d={b.stamens} stroke="#E8A0B0" strokeWidth={0.3} />
            <path d={b.anthers} fill="#E8C048" />
            <path d={b.calyx} fill="#8A3A3E" />
          </Faller>
        )
      })}
      <g className="kk-weather-gust" style={vars({ '--from': '-760px -120px', '--to': '1460px 220px', animationDuration: '17s', animationDelay: '-4s' })}>
        <path d={GUST_PETALS} fill="#F4C4D2" opacity={0.9} />
      </g>
      {NEAR_PETAL_FALLS.map((f, i) => {
        const size = 12 + noise(i + 720) * 8
        return (
          <Faller key={i} f={f}>
            <path d={petal([f.x, f.y], size)} fill={def.url('kk-weather-petal-soft')} stroke="#F8D0DC" strokeWidth={3} strokeOpacity={0.18} />
            <path d={petalVeins([f.x, f.y], size)} fill="none" stroke="#F2B4C6" strokeWidth={0.6} strokeOpacity={0.4} />
          </Faller>
        )
      })}
    </g>
  )
}

/* -------------------------------------------------------------- Insetos -------------------------------------------------------------- */

/*
 * Libélula de lado e um pouco de cima, virada para +x, com o corpo de ~15 px: a cabeça de olhos enormes, o tórax de
 * faixas, o abdome de dez segmentos e as quatro asas de vidro com a mancha escura (pterostigma) perto da ponta; as do
 * lado de cá encurtadas pela perspectiva.
 */
const DF = {
  abdomen: 'M-0.8 -0.8C-4 -1 -9 -0.72 -13.4 -0.5Q-14.4 0 -13.4 0.5C-9 0.72 -4 1 -0.8 0.8Z',
  tip: 'M-10.2 -0.64C-11.4 -0.6 -12.6 -0.54 -13.4 -0.5Q-14.4 0 -13.4 0.5C-12.6 0.54 -11.4 0.6 -10.2 0.64Z',
  rings: [-2.4, -3.8, -5.2, -6.6, -8, -9.4, -10.8, -12.2].map((x) => `M${x} -0.78V0.78`).join(''),
  appendages: 'M-14.2 -0.2l-1.4 -0.5M-14.2 0.2l-1.4 0.5',
  thorax: 'M-1.4 0C-1.4 -1.7 0.2 -2.3 1.8 -1.9C3 -1.5 3.2 1.5 1.8 1.9C0.2 2.3 -1.4 1.7 -1.4 0Z',
  stripes: 'M-0.6 -1.4L1.2 1.7M0.6 -1.9L2.4 1.2',
  legs: 'M0.4 1.8l-0.4 1.4l-0.8 0.4M1.4 1.9l0.2 1.4l-0.6 0.6M2.4 1.6l0.8 1.2l-0.2 0.6',
  fore: 'M1.6 -0.8C2.4 -4 2 -8.6 0.8 -11.4C0.2 -12.4 -1 -12.2 -1.2 -11C-1 -7.6 -0.4 -3.8 0.6 -0.8Z',
  hind: 'M0.2 -0.8C0.2 -4.4 -1.4 -9 -3.2 -11C-4 -11.8 -5.2 -11.2 -5 -10C-4.6 -6.8 -2.6 -3 -0.6 -0.8Z',
  veins: 'M1.5 -1C2.1 -4.4 1.7 -8.6 0.6 -11.2M0.4 -1.2C-0.6 -4.4 -2.2 -8.4 -3.6 -10.8M1 -5.6L0 -5.4M-0.6 -5.2L-1.8 -5',
  stigma: 'M0.8 -10L0.1 -11.3M-3.3 -9.9L-4.1 -10.9',
}
type DragonflyKind = { body: string; tip: string; thorax: string; stripe: string; eye: string; wing: string; stigma: string }
// Shiokara-tombo macho, azul-cinza empoado com a ponta preta; a fêmea, a mugiwara-tombo cor de palha de faixas pretas;
// a aka-tombo do outono, vermelha, de asas com a base âmbar.
const SHIOKARA: DragonflyKind = { body: '#9AB4CA', tip: '#1E2228', thorax: '#2E3436', stripe: '#141618', eye: '#3E8AA4', wing: '#E8F2F8', stigma: '#1A1A1A' }
const MUGIWARA: DragonflyKind = { body: '#D8B860', tip: '#2A2418', thorax: '#B8984A', stripe: '#2A2418', eye: '#7A8A5A', wing: '#F2F2E4', stigma: '#3A2A18' }
const AKA: DragonflyKind = { body: '#C8301E', tip: '#9A2418', thorax: '#8A4A2E', stripe: '#3A2216', eye: '#8A2A1E', wing: '#F6EEE0', stigma: '#6A2A1A' }

function Dragonfly({ kind, k, still }: { kind: DragonflyKind; k: number; still?: boolean }) {
  const wings = (
    <g className={still ? undefined : 'kk-weather-whir'}>
      <path d={`${DF.fore}${DF.hind}`} fill={kind.wing} fillOpacity={0.32} stroke="#5A6A70" strokeWidth={0.12} />
      <path d={DF.veins} fill="none" stroke="#6A7478" strokeWidth={0.12} strokeOpacity={0.7} />
      <path d={DF.stigma} stroke={kind.stigma} strokeWidth={0.5} />
    </g>
  )
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <g transform="scale(1 -0.4)" opacity={0.85}>{wings}</g>
      <path d={DF.abdomen} fill={kind.body} />
      <path d={DF.tip} fill={kind.tip} />
      <path d={`${DF.rings}${DF.appendages}`} stroke={kind.tip} strokeWidth={0.16} strokeOpacity={0.35} />
      <path d={DF.legs} fill="none" stroke="#1A1A1A" strokeWidth={0.22} />
      <path d={DF.thorax} fill={kind.thorax} />
      <path d={DF.stripes} stroke={kind.stripe} strokeWidth={0.4} />
      <circle cx={3.9} cy={-0.5} r={1.5} fill={kind.eye} />
      <circle cx={4} cy={0.9} r={1.2} fill={shade(kind.eye, 0.8)} />
      <circle cx={4.4} cy={-0.9} r={0.4} fill="#FFFFFF" opacity={0.7} />
      <g transform="scale(1 0.56)">{wings}</g>
    </g>
  )
}

// Patrulha de território: paira em A, dispara para B, paira, dispara para C, volta; vira para onde vai antes do arranque.
type Patrol = { a: Pt; b: Pt; c: Pt; k: number; dur: number; lag: number }
const face = (from: Pt, to: Pt) => (to[0] < from[0] ? -1 : 1)
const patrolStyle = ({ a, b, c, dur, lag }: Patrol) => vars({
  '--a': `${a[0]}px ${a[1]}px`,
  '--b': `${b[0]}px ${b[1]}px`,
  '--c': `${c[0]}px ${c[1]}px`,
  '--f1': face(a, b),
  '--f2': face(b, c),
  '--f3': face(c, a),
  animationDuration: `${dur}s`,
  animationDelay: `${lag}s`,
})

function Patroller({ p, hover = 0.7, children }: { p: Patrol; hover?: number; children: ReactNode }) {
  return (
    <g className="kk-weather-patrol" style={patrolStyle(p)}>
      <g className="kk-weather-hover" style={{ animationDuration: `${num(hover * (1 + noise(p.a[0]) * 0.8))}s` }}>
        {children}
      </g>
    </g>
  )
}

/*
 * Borboleta vista de cima, de corpo em pé, com as asas do lado direito desenhadas e espelhadas: a anterior triangular e a
 * posterior redonda, com a cauda nas ageha. Bate as asas encolhendo-as para o corpo.
 */
const FORE = 'M0.6 -2.6C3 -6.6 8 -10.6 12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4C8 -0.4 4 0.2 0.8 0.4Z'
const HIND_TAILED = 'M0.8 0.2C4.2 0 8.8 0.8 10 3.4C10.4 5.6 9 7.6 6.8 8.6L6.6 13L5.2 9.2C3.6 9.6 2 8.2 1.1 5.8C0.6 3.8 0.4 1.8 0.8 0.2Z'
const HIND_ROUND = 'M0.8 0.2C4.2 0 8.4 0.8 9.6 3.2C10.2 5.4 8.4 7.8 5.6 8.6C3.4 9 1.8 7.8 1.1 5.8C0.6 3.8 0.4 1.8 0.8 0.2Z'
const WING_VEINS = 'M1 -0.4L11.4 -2.4M1 -0.8L12.2 -5.8M0.8 -1.6L11.8 -9.2M0.7 -2.2L6 -8.8M1 0.6L9.4 2.8M1 1L8.4 6.4M1 1.4L5.4 8.4M0.9 1.8L2.6 7.4'
type ButterflyKind = {
  wing: string
  ink: string
  tailed: boolean
  marks: string
  lunules: string
  lunule: string
  spots: string
  spot: string
  eye: string
}
// Ageha (Papilio xuthus): amarelo-creme de listras pretas na anterior, borda preta com lúnulas amarelas, faixa preta com
// manchas azuis e o olho alaranjado junto da cauda.
const AGEHA: ButterflyKind = {
  wing: '#F2E6A4',
  ink: '#1C1A18',
  tailed: true,
  marks: 'M0.8 -1.4L4.6 -6.8L5.8 -6.2L1.6 -0.6ZM12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4L9.4 -1.2C10.6 -4.2 11 -7.6 10.6 -10.6Z' +
    'M2.6 -2.4L7.4 -8.6L8.2 -8.2L3.4 -2.2ZM4.4 -1.8L8.8 -8L9.4 -7.6L5.2 -1.5ZM10 3.4C10.4 5.6 9 7.6 6.8 8.6L6.6 13L5.2 9.2' +
    'C3.6 9.6 2 8.2 1.1 5.8L3 5.4C3.6 7 5 7.6 6.4 7C8 6.2 8.8 4.8 8.6 3.2ZM0.8 0.2C2 0.2 3 0.6 3.4 1.4L1.4 3.2Z',
  lunules: [[11.6, -9.4], [12, -7.2], [11.8, -5], [11, -2.8], [8.8, 4.2], [7.6, 6.4], [5.4, 8.2]].map(([x, y]) => dot([x, y], 0.42)).join(''),
  lunule: '#F2E6A4',
  spots: [[7.4, 6.2], [5.8, 7.6], [4, 7.6]].map(([x, y]) => dot([x, y], 0.5)).join(''),
  spot: '#5C86C8',
  eye: '#E0702C',
}
// Kuro-ageha: veludo negro com o brilho verde-azulado nas nervuras e as lúnulas vermelhas na borda da posterior.
const KURO: ButterflyKind = {
  wing: '#1E1C22',
  ink: '#0C0A0E',
  tailed: true,
  marks: 'M12.8 -11C13.6 -8.4 13 -4.6 11.2 -1.4L10.4 -1.4C11.6 -4.2 12 -7.6 11.8 -10.6Z',
  lunules: [[9, 4.6], [7.6, 6.8], [5.6, 8.4]].map(([x, y]) => dot([x, y], 0.5)).join(''),
  lunule: '#B8302A',
  spots: 'M1.4 0.6C3 0.4 5 0.6 6.4 1.2L5.8 1.8C4.4 1.4 2.8 1.2 1.4 1.4Z',
  spot: '#D8D2C4',
  eye: '#B8302A',
}
// Monshiro-chō: branca de pontas cinza-escuras e duas pintas pretas na anterior.
const PIERIDAE: ButterflyKind = {
  wing: '#F6F4EA',
  ink: '#4A4A48',
  tailed: false,
  marks: 'M12.8 -11C13.4 -9.4 13.2 -8 12.6 -6.8C11.4 -7.6 10.4 -9 10.2 -10.6Z',
  lunules: '',
  lunule: '#F6F4EA',
  spots: `${dot([7.4, -5.6], 0.7)}${dot([7.8, -2.6], 0.6)}`,
  spot: '#2E2E2C',
  eye: '#F6F4EA',
}

function Butterfly({ kind, k, beat }: { kind: ButterflyKind; k: number; beat: number }) {
  const side = (
    <>
      <path d={`${FORE}${kind.tailed ? HIND_TAILED : HIND_ROUND}`} fill={kind.wing} />
      <path d={kind.marks} fill={kind.ink} />
      <path d={WING_VEINS} fill="none" stroke={kind.ink} strokeWidth={0.22} strokeOpacity={0.6} />
      <path d={kind.lunules} fill={kind.lunule} />
      <path d={kind.spots} fill={kind.spot} />
      {kind.tailed && <circle cx={2.4} cy={7.4} r={0.8} fill={kind.eye} />}
      {kind.tailed && <circle cx={2.5} cy={7.5} r={0.3} fill={kind.ink} />}
    </>
  )
  return (
    <g className="place-day" transform={`scale(${k})`}>
      <g className="kk-weather-bob" style={{ animationDuration: `${num(beat * 2)}s` }}>
        <g className="kk-weather-beat" style={{ animationDuration: `${beat}s` }}>
          {side}
          <g transform="scale(-1 1)">{side}</g>
        </g>
        <path d="M0 -3.4C0.8 -3.4 0.8 -1 0.6 2C0.5 4.4 0.3 6 0 6.6C-0.3 6 -0.5 4.4 -0.6 2C-0.8 -1 -0.8 -3.4 0 -3.4Z" fill="#1E1A16" />
        <circle cy={-3.9} r={0.8} fill="#1E1A16" />
        <path d="M-0.3 -4.4C-1 -6.4 -1.8 -8 -2.6 -9M0.3 -4.4C1 -6.4 1.8 -8 2.6 -9" fill="none" stroke="#1E1A16" strokeWidth={0.22} />
        <path d={`${dot([-2.6, -9], 0.35)}${dot([2.6, -9], 0.35)}`} fill="#1E1A16" />
      </g>
    </g>
  )
}

/* --------------------------------------------------------------- Verão --------------------------------------------------------------- */

// Territórios das shiokara-tombo sobre a água: diante da Ashiwara-jima, no reflexo do pavilhão, perto da margem leste e
// uma mais longe, junto da Kuzan-hakkai-seki.
const SHIOKARA_PATROLS: [Patrol, DragonflyKind][] = [
  [{ a: [640, 604], b: [770, 566], c: [700, 646], k: 1.05, dur: 9, lag: -2 }, SHIOKARA],
  [{ a: [300, 560], b: [176, 592], c: [264, 530], k: 0.95, dur: 11, lag: -7 }, SHIOKARA],
  [{ a: [950, 592], b: [1060, 556], c: [880, 624], k: 1, dur: 13, lag: -4 }, MUGIWARA],
  [{ a: [820, 474], b: [904, 488], c: [860, 462], k: 0.6, dur: 10, lag: -1 }, SHIOKARA],
  [{ a: [460, 650], b: [560, 610], c: [400, 600], k: 1.25, dur: 12, lag: -9 }, SHIOKARA],
]

// Brilhos do sol alto na água, estrelas de quatro pontas que acendem e apagam em quatro turnos.
const sparkle = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y - r)}L${num(x + r * 0.16)} ${num(y - r * 0.16)}L${num(x + r)} ${num(y)}L${num(x + r * 0.16)} ${num(y + r * 0.16)}` +
  `L${num(x)} ${num(y + r)}L${num(x - r * 0.16)} ${num(y + r * 0.16)}L${num(x - r)} ${num(y)}L${num(x - r * 0.16)} ${num(y - r * 0.16)}Z`
const GLINTS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 6 }, (_, i) => {
  const k = g * 20 + i
  const far = noise(k + 1100)
  const at: Pt = noise(k + 1101) < 0.7 ? [560 + noise(k + 1102) * 560, 520 + far * 170] : [110 + noise(k + 1102) * 380, 520 + far * 110]
  return sparkle(at, 1.6 + far * 3.4)
}).join(''))
// Riscos de luz que tremem com as glints, compridos e deitados como o sol na marola.
const GLINT_STREAKS = Array.from({ length: 4 }, (_, g) => Array.from({ length: 8 }, (_, i) => {
  const k = g * 30 + i
  const y = 500 + noise(k + 1200) * 200
  const len = 4 + (y - 500) * 0.06
  return `M${num(560 + noise(k + 1201) * 540)} ${num(y)}h${num(len)}`
}).join(''))

// Nuvem de mosquitinhos (ka-bashira) dançando na sombra da margem leste: três turmas que tremem em ritmos diferentes.
const MIDGES = Array.from({ length: 3 }, (_, g) => Array.from({ length: 7 }, (_, i) => {
  const k = g * 10 + i
  return dot([1104 + (noise(k + 1300) - 0.5) * 22, 488 + (noise(k + 1301) - 0.5) * 50], 0.5 + noise(k + 1302) * 0.3)
}).join(''))

// Tremor do calor (kagerō) sobre as pedras da margem da frente e do canto direito: linhas de ar que ondulam.
const shimmerRows = (x0: number, x1: number, y0: number, y1: number, seed: number) => Array.from({ length: 7 }, (_, i) => {
  const y = y0 + ((y1 - y0) * i) / 6 + (noise(seed + i) - 0.5) * 3
  const x = x0 + noise(seed + i + 20) * (x1 - x0) * 0.4
  const len = (x1 - x0) * (0.3 + noise(seed + i + 40) * 0.3)
  return `M${num(x)} ${num(y)}${Array.from({ length: Math.round(len / 12) }, (_, j) => `q3 ${j % 2 ? 0.8 : -0.8} 6 0t6 0`).join('')}`
}).join('')
const SHIMMER = [shimmerRows(20, 520, 624, 668, 1400), shimmerRows(1040, 1270, 650, 690, 1450), shimmerRows(60, 480, 640, 676, 1500)]

// Pancada de luz: uma lufada encrespa a água e o reflexo estoura em riscos de brilho por um instante, dourado diante do
// pavilhão e branco diante da Ashiwara-jima.
const flash = (x0: number, x1: number, y0: number, y1: number, seed: number) => Array.from({ length: 24 }, (_, i) => {
  const f = noise(seed + i)
  return `M${num(x0 + noise(seed + i + 40) * (x1 - x0))} ${num(y0 + f * (y1 - y0))}h${num(3 + f * 10)}`
}).join('')
const FLASHES: [string, string, number][] = [[flash(600, 880, 470, 650, 5200), '#FFE6A0', 9], [flash(150, 520, 525, 640, 5300), '#FFFFF0', 13]]

// Libélulas pousadas na ponta de juncos secos que saem da água, de asas abertas e baixas; de vez em quando levantam
// voo, dão uma volta curta e pousam de novo no mesmo lugar.
const PERCHES: { base: Pt; tip: Pt; kind: DragonflyKind; k: number; lag: number }[] = [
  { base: [1058, 590], tip: [1063, 548], kind: SHIOKARA, k: 0.9, lag: -3 },
  { base: [436, 624], tip: [432, 584], kind: MUGIWARA, k: 1, lag: -9 },
  { base: [880, 562], tip: [884, 532], kind: SHIOKARA, k: 0.75, lag: -14 },
]

function Summer() {
  return (
    <g>
      {FLASHES.map(([d, color, dur], k) => (
        <path key={k} className="kk-weather-flash" d={d} stroke={color} strokeWidth={1.1} strokeLinecap="round" style={{ animationDuration: `${dur}s`, animationDelay: `${-k * 5}s` }} />
      ))}
      {PERCHES.map(({ base, tip, kind, k, lag }, i) => (
        <g key={i}>
          <path d={`M${pt(base)}Q${pt(add(tip, [-2, 20]))} ${pt(tip)}M${pt(add(base, [0, -8]))}q-6 -10 -12 -14`} fill="none" stroke="#8A7A4A" strokeWidth={1} strokeLinecap="round" />
          <path d={`M${pt(base)}l1 14`} stroke="#5A6A4A" strokeWidth={1} strokeOpacity={0.35} />
          <g transform={`translate(${pt(add(tip, [0, -2.4 * k]))}) scale(${i % 2 ? -1 : 1} 1) rotate(-8)`}>
            <g className="kk-weather-perch" style={{ animationDelay: `${lag}s` }}>
              <Dragonfly kind={kind} k={k} still />
            </g>
          </g>
        </g>
      ))}
      {SHIMMER.map((d, k) => (
        <path key={k} className="kk-weather-shimmer" d={d} fill="none" stroke="#FFFCF0" strokeWidth={0.8} strokeOpacity={0.22} style={{ animationDuration: `${1.4 + k * 0.5}s`, animationDelay: `${-k * 0.6}s` }} />
      ))}
      {GLINTS.map((d, k) => (
        <g key={k} className="kk-weather-glint" style={{ animationDuration: `${num(2.6 + k * 0.35)}s`, animationDelay: `${num(-k * 0.9)}s` }}>
          <path d={GLINT_STREAKS[k]} stroke="#FFFFF4" strokeWidth={0.6} strokeLinecap="round" strokeOpacity={0.45} />
          <path d={d} fill="#FFFFF6" />
        </g>
      ))}
      <g className="kk-weather-bob" style={{ animationDuration: '4.4s' }}>
        {MIDGES.map((d, k) => <path key={k} className="kk-weather-midge" d={d} fill="#2A2C24" opacity={0.7} style={{ animationDuration: `${0.5 + k * 0.23}s` }} />)}
      </g>
      {SHIOKARA_PATROLS.map(([p, kind], i) => <Patroller key={i} p={p}><Dragonfly kind={kind} k={p.k} /></Patroller>)}
      <g className="kk-weather-ageha">
        <Butterfly kind={AGEHA} k={1.05} beat={0.22} />
      </g>
      <g className="kk-weather-flutter" style={vars({ '--a': '1196px 500px', '--b': '1250px 566px', '--c': '1150px 586px', animationDuration: '15s', animationDelay: '-6s' })}>
        <Butterfly kind={KURO} k={0.8} beat={0.26} />
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Outono -------------------------------------------------------------- */

/*
 * Folha de iroha-momiji, de raio 1 e o pecíolo para baixo: sete lobos fundos e pontudos (os dois de baixo pequenos),
 * de borda serrilhada dupla, as nervuras saindo da base até cada ponta.
 */
const LOBES: Pt[] = [[-202, 0.42], [-166, 0.74], [-128, 0.94], [-90, 1], [-52, 0.94], [-14, 0.74], [22, 0.42]]
const BASE = polar(0.12, 90)
const SINUSES = [BASE, ...LOBES.slice(1).map(([a], k) => polar(0.3, (a + LOBES[k][0]) / 2)), BASE]
// Borda de um lobo entre o seio e a ponta: barriga lanceolada para fora do eixo e os dentes alternados.
const lobeEdge = (from: Pt, tip: Pt, a: number, len: number, teeth: number) => Array.from({ length: teeth * 2 }, (_, i): Pt => {
  const f = (i + 1) / (teeth * 2 + 1)
  const q: Pt = [from[0] + (tip[0] - from[0]) * f, from[1] + (tip[1] - from[1]) * f]
  const u = polar(1, a)
  const along = q[0] * u[0] + q[1] * u[1]
  const side: Pt = [q[0] - u[0] * along, q[1] - u[1] * along]
  const out = len * (0.09 * Math.sin(Math.PI * f) + (i % 2 ? 0.04 : 0)) / (Math.hypot(...side) || 1)
  return [q[0] + side[0] * out, q[1] + side[1] * out]
})
const maple = (c: Pt, r: number, deg: number, teeth = 3) => {
  const map = place(c, r, deg)
  const outline = LOBES.flatMap(([a, len], k): Pt[] => {
    const tip = polar(len, a)
    return [SINUSES[k], ...lobeEdge(SINUSES[k], tip, a, len, teeth), tip, ...lobeEdge(SINUSES[k + 1], tip, a, len, teeth).reverse()]
  })
  return {
    blade: `M${outline.map((p) => pt(map(p))).join('L')}Z`,
    veins: LOBES.map(([a, len]) => `M${pt(map([0, 0.04]))}L${pt(map(polar(len * 0.86, a)))}`).join(''),
    stem: `M${pt(map(BASE))}Q${pt(map([0.02, 0.4]))} ${pt(map([0.1, 0.66]))}`,
  }
}
// Cores das folhas de bordo no chão do outono de Quioto: carmim, vermelho, laranja, amarelo e as que viram aos poucos.
const MAPLE_COLORS = ['#C8281A', '#B0201C', '#9E1C22', '#E0502A', '#EE7A28', '#E8A830', '#D63A1E']

// Folha de cerejeira (sakura) no outono, oval de ponta comprida e serrilhada, laranja-avermelhada com manchas.
const SAKURA_LEAF: Pt[][] = [[[0, 0.62]], [[-0.36, 0.4], [-0.42, -0.2], [-0.04, -0.62]], [[0, -0.74]], [[0.04, -0.62]], [[0.42, -0.2], [0.36, 0.4], [0, 0.62]]]
const sakuraLeaf = (c: Pt, r: number) => ({
  blade: trace(SAKURA_LEAF, place(c, r, 0)),
  veins: `M${pt(add(c, [0, r * 0.62]))}L${pt(add(c, [0, -r * 0.66]))}` +
    [-0.3, -0.05, 0.2].map((y) => `M${pt(add(c, [0, y * r]))}l${num(-r * 0.3)} ${num(-r * 0.22)}M${pt(add(c, [0, y * r]))}l${num(r * 0.3)} ${num(-r * 0.22)}`).join(''),
  stem: `M${pt(add(c, [0, r * 0.62]))}l${num(r * 0.06)} ${num(r * 0.36)}`,
})

// Sementes aladas do bordo (sâmaras em par, em V), que descem girando como hélices.
const samara = ([x, y]: Pt, r: number) =>
  `M${num(x)} ${num(y)}C${num(x - r * 0.2)} ${num(y - r * 0.5)} ${num(x - r * 0.9)} ${num(y - r * 0.8)} ${num(x - r * 1.1)} ${num(y - r * 0.5)}` +
  `C${num(x - r * 1)} ${num(y - r * 0.2)} ${num(x - r * 0.4)} ${num(y)} ${num(x)} ${num(y)}` +
  `C${num(x + r * 0.2)} ${num(y - r * 0.5)} ${num(x + r * 0.9)} ${num(y - r * 0.8)} ${num(x + r * 1.1)} ${num(y - r * 0.5)}` +
  `C${num(x + r * 1)} ${num(y - r * 0.2)} ${num(x + r * 0.4)} ${num(y)} ${num(x)} ${num(y)}Z`

const FAR_LEAVES = [0, 1, 2].map((c) => ({
  d: sheet(16, 2000 + c * 100, 180, (p, i) => maple(p, 2 + noise(i + c * 30 + 2050) * 1.4, noise(i + c * 30 + 2051) * 360, 0).blade),
  color: ['#B8341E', '#DA6A2A', '#D8A23A'][c],
}))
const LEAF_FALLS = falls(16, 2200, { dur: [12, 19], dx: [120, 260], sway: [24, 52], swayT: [3.2, 5.6], spin: [3, 7], flip: [1.4, 2.8] })
const SAKURA_FALLS = falls(5, 2400, { dur: [11, 16], dx: [100, 200], sway: [20, 40], swayT: [3, 5], spin: [4, 7], flip: [1.6, 2.6] })
const SAMARA_FALLS = falls(9, 2500, { dur: [9, 13], dx: [60, 140], sway: [6, 12], swayT: [2, 3], spin: [0.5, 0.8], flip: [0.6, 0.9] })
const NEAR_LEAF_FALLS = falls(4, 2600, { dur: [7, 10], dx: [260, 420], sway: [50, 90], swayT: [3.6, 5.4], spin: [5, 9], flip: [1.8, 3] })

/*
 * Raios de sol dourado da tarde, oblíquos da esquerda, que atravessam o ar entre as árvores. Cada um é feito de três
 * faixas sobrepostas, da larga e fraca à estreita, para a borda sair macia sem filtro.
 */
const RAYS: [number, number][] = [[60, 70], [250, 46], [430, 96], [690, 54], [900, 80], [1120, 40]]
const ray = (x: number, w: number, k: number) => `M${num(x - w * k)} -20L${num(x + w * k)} -20L${num(x + 380 + w * 1.8 * k)} ${H}L${num(x + 380 - w * 1.8 * k)} ${H}Z`
// Poeira e pólen que acendem dentro dos raios.
const MOTES = [0, 1].map((g) => Array.from({ length: 12 }, (_, i) => {
  const [x, w] = RAYS[(i + g * 3) % RAYS.length]
  const t = 0.1 + noise(g * 40 + i + 2700) * 0.7
  return dot([x + 380 * t + (noise(g * 40 + i + 2701) - 0.5) * w * 2, -20 + 740 * t], 0.6 + noise(g * 40 + i + 2702) * 0.7)
}).join(''))

// Aka-tombo em enxame frouxo no ar do lago, pairando de frente para a brisa.
const AKA_PATROLS: Patrol[] = [
  { a: [420, 380], b: [470, 352], c: [380, 360], k: 0.62, dur: 14, lag: -3 },
  { a: [560, 340], b: [520, 372], c: [600, 360], k: 0.55, dur: 12, lag: -8 },
  { a: [1000, 384], b: [1060, 360], c: [960, 404], k: 0.66, dur: 15, lag: -5 },
  { a: [1160, 420], b: [1110, 444], c: [1190, 452], k: 0.7, dur: 13, lag: -11 },
  { a: [300, 452], b: [360, 430], c: [250, 470], k: 0.75, dur: 16, lag: -1 },
  { a: [900, 300], b: [850, 316], c: [930, 330], k: 0.45, dur: 11, lag: -6 },
]
// Casal em tandem sobre o reflexo do pavilhão: o macho segura a fêmea pela nuca e ela toca a água com a ponta do
// abdome para soltar os ovos, deixando um anel a cada toque.
const DIPS: Pt[] = [[620, 590], [700, 572], [784, 600]]
const DIP_S = 9
// Ponta do abdome da fêmea em relação ao casal, e quanto o casal desce a cada toque.
const EGG_TIP: Pt = [-26.5, 17.3]
const DIP_DEPTH = 9

// Fios de teia que viajam no ar do outono (as aranhinhas soltam um fio e se deixam levar pela brisa) e acendem quando
// cruzam o sol.
const GOSSAMER = Array.from({ length: 7 }, (_, i): [string, number] => {
  const k = 5400 + i * 7
  const len = 40 + noise(k + 2) * 60
  return [`M${num(noise(k) * W)} ${num(140 + noise(k + 1) * 380)}c${num(len * 0.3)} ${num(-6 - noise(k + 3) * 8)} ${num(len * 0.6)} 8 ${num(len)} ${num(-4 + noise(k + 4) * 8)}`, 30 + noise(k + 5) * 40]
})
// Teia redonda armada entre dois galhos do bordo do canto de cima à direita: os fios de amarra, os raios e a espiral.
const WEB_C: Pt = [1112, 96]
const WEB = `M${pt(add(WEB_C, polar(24, -100)))}L1104 38M${pt(add(WEB_C, polar(24, 40)))}L1150 122` +
  Array.from({ length: 16 }, (_, k) => `M${pt(WEB_C)}L${pt(add(WEB_C, polar(20 + noise(k + 5500) * 6, k * 22.5)))}`).join('') +
  `M${pt(add(WEB_C, polar(3, 0)))}${Array.from({ length: 112 }, (_, i) => `L${pt(add(WEB_C, polar((3 + i * 0.18) * (0.85 + noise(((i + 1) % 16) + 5500) * 0.26), (i + 1) * 22.5)))}`).join('')}`

function Autumn() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': -1 })}>
      <defs>
        <linearGradient id={def.id('kk-weather-ray')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD890" stopOpacity={1} />
          <stop offset="0.55" stopColor="#FFC870" stopOpacity={0.45} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('kk-weather-turning')} cx="0.5" cy="0.7" r="0.7">
          <stop offset="0" stopColor="#E8B030" />
          <stop offset="0.5" stopColor="#E86A26" />
          <stop offset="1" stopColor="#C42A1C" />
        </radialGradient>
      </defs>
      {RAYS.map(([x, w], k) => (
        <g key={x} className="kk-weather-ray" style={{ animationDuration: `${num(7 + noise(k + 2800) * 5)}s`, animationDelay: `${-k * 2}s` }}>
          {[1, 0.6, 0.3].map((f) => <path key={f} d={ray(x, w, f)} fill={def.url('kk-weather-ray')} opacity={0.07} />)}
        </g>
      ))}
      {MOTES.map((d, k) => (
        <path key={k} className="kk-weather-mote" d={d} fill="#FFF0C0" style={{ animationDuration: `${9 + k * 4}s`, animationDelay: `${-k * 3}s` }} />
      ))}
      <path className="kk-weather-silk" d={WEB} fill="none" stroke="#FFF8E4" strokeWidth={0.3} style={{ animationDuration: '5s' }} />
      {GOSSAMER.map(([d, dx], k) => (
        <g key={k} className="kk-weather-drift" style={vars({ '--dx': `${num(dx)}px`, animationDuration: `${17 + k * 3}s`, animationDelay: `${-k * 4}s` })}>
          <path className="kk-weather-silk" d={d} fill="none" stroke="#FFF6DC" strokeWidth={0.45} style={{ animationDuration: `${num(2.4 + noise(k + 5450) * 2)}s`, animationDelay: `${-k}s` }} />
        </g>
      ))}
      {FAR_LEAVES.map(({ d, color }, k) => (
        <Sheet key={k} drift={180} dur={34 - k * 4} sway={18}>
          <path d={d} fill={color} opacity={0.8} />
        </Sheet>
      ))}
      {AKA_PATROLS.map((p, i) => <Patroller key={i} p={p}><Dragonfly kind={AKA} k={p.k} /></Patroller>)}
      {DIPS.map(([x, y], k) => (
        <ellipse key={x} className="kk-weather-ring" cx={x + EGG_TIP[0]} cy={y + EGG_TIP[1] + DIP_DEPTH} rx={6} ry={1.6} fill="none" stroke="#E8ECE4" strokeWidth={0.6} style={{ animationDuration: `${DIP_S}s`, animationDelay: `${-((DIP_S - k * 3) % DIP_S)}s` }} />
      ))}
      <g className="kk-weather-dip" style={vars({ ...Object.fromEntries(DIPS.flatMap(([x, y], k) => [[`--x${k + 1}`, `${x}px`], [`--y${k + 1}`, `${y}px`]])), '--depth': `${DIP_DEPTH}px`, animationDuration: `${DIP_S}s` })}>
        <g transform="rotate(-24)">
          <Dragonfly kind={AKA} k={0.95} />
        </g>
        <g transform="translate(-12.5 5.6) rotate(-40) translate(-5 0)">
          <Dragonfly kind={{ ...AKA, body: '#C89A4A', tip: '#7A5A2A', thorax: '#9A7A48' }} k={0.92} />
        </g>
      </g>
      {SAMARA_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={samara([f.x, f.y], 5)} fill="#B88A58" fillOpacity={0.85} stroke="#7A5A34" strokeWidth={0.3} />
          <path d={`${dot([f.x - 0.8, f.y - 0.3], 0.9)}${dot([f.x + 0.8, f.y - 0.3], 0.9)}`} fill="#6A4628" />
        </Faller>
      ))}
      {SAKURA_FALLS.map((f, i) => {
        const leaf = sakuraLeaf([f.x, f.y], 8 + noise(i + 2410) * 3)
        const color = ['#D8642A', '#C8442A', '#E0902E', '#B85A30', '#D07A2C'][i]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} stroke={shade(color, 0.7)} strokeWidth={0.3} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.25)} strokeWidth={0.3} />
            <path d={dot([f.x - 1.4, f.y + 1], 0.9) + dot([f.x + 1.6, f.y - 1.6], 0.6)} fill={shade(color, 0.6)} opacity={0.6} />
          </Faller>
        )
      })}
      {LEAF_FALLS.map((f, i) => {
        const leaf = maple([f.x, f.y], 8 + noise(i + 2210) * 4, 0)
        const color = MAPLE_COLORS[i % MAPLE_COLORS.length]
        const fill = i % 4 === 3 ? def.url('kk-weather-turning') : color
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={fill} stroke={shade(color, 0.72)} strokeWidth={0.25} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.3)} strokeWidth={0.35} strokeOpacity={0.8} />
          </Faller>
        )
      })}
      {NEAR_LEAF_FALLS.map((f, i) => {
        const leaf = maple([f.x, f.y], 20 + noise(i + 2610) * 8, 0, 4)
        const color = ['#C02A1C', '#E2622A', '#D8A030', '#A81E20'][i]
        return (
          <Faller key={i} f={f}>
            <path d={leaf.blade} fill={color} fillOpacity={0.85} stroke={color} strokeWidth={3} strokeOpacity={0.25} />
            <path d={`${leaf.veins}${leaf.stem}`} fill="none" stroke={shade(color, 1.35)} strokeWidth={0.8} strokeOpacity={0.6} />
          </Faller>
        )
      })}
    </g>
  )
}

/* -------------------------------------------------------------- Inverno -------------------------------------------------------------- */

// Neve de Quioto, úmida e graúda (botan-yuki): o vento a leva para a esquerda. Ao longe, poeira fina; no meio, flocos;
// perto, chumaços grandes e borrados.
const FAR_SNOW = [
  { d: sheet(150, 3000, -60, (p, i) => dot(p, 0.6 + noise(i + 3050) * 0.6)), drift: -60, dur: 46, sway: 10, alpha: 0.75 },
  { d: sheet(130, 3200, -40, (p, i) => dot(p, 0.5 + noise(i + 3250) * 0.5)), drift: -40, dur: 58, sway: 8, alpha: 0.65 },
]
const MID_SNOW = [
  { d: sheet(110, 3400, -150, (p, i) => dot(p, 1.4 + noise(i + 3450) * 0.9)), drift: -150, dur: 24, sway: 22, alpha: 0.85 },
  { d: sheet(80, 3600, -190, (p, i) => dot(p, 1.7 + noise(i + 3650) * 1.1)), drift: -190, dur: 19, sway: 28, alpha: 0.9 },
]
const NEAR_SNOW_FALLS = falls(16, 3800, { dur: [7, 11], dx: [-320, -200], sway: [24, 50], swayT: [3, 5], spin: [0, 0], flip: [1, 1] })

// Cristais de seis braços com as ramas, que giram devagar ao cair: os raros que chegam inteiros.
const crystal = ([x, y]: Pt, r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60
  const tip = add([x, y], polar(r, a))
  const branch = (f: number, len: number) => {
    const b = add([x, y], polar(r * f, a))
    return `M${pt(b)}L${pt(add(b, polar(len, a - 50)))}M${pt(b)}L${pt(add(b, polar(len, a + 50)))}`
  }
  return `M${num(x)} ${num(y)}L${pt(tip)}${branch(0.5, r * 0.32)}${branch(0.75, r * 0.22)}`
}).join('')
const CRYSTAL_FALLS = falls(5, 3900, { dur: [13, 17], dx: [-160, -100], sway: [14, 26], swayT: [3, 5], spin: [8, 14], flip: [3, 5] })

// Neve que despenca dos galhos, do pinheiro do canto esquerdo e do bordo do canto direito: o tufo cai e se desfaz.
const DROPS: [Pt, number][] = [[[120, 84], 0], [[214, 118], 5.5], [[1046, 128], 3], [[1180, 70], 9]]
const POWDER = Array.from({ length: 24 }, (_, i) => dot([(noise(i + 4000) - 0.5) * 22 * noise(i + 4001), noise(i + 4002) * 26], 0.6 + noise(i + 4003) * 1.4)).join('')

// Rajada que levanta a neve fina e a varre na diagonal, da direita para a esquerda.
const SNOW_GUST: Pt[] = Array.from({ length: 50 }, (_, i): Pt => {
  const t = noise(i + 4100)
  return [t * 600, 180 + t * 150 + (noise(i + 4101) - 0.5) * 150]
})

// Neve pousada nos galhos da frente (as almofadas do pinheiro do canto esquerdo e os galhos do bordo da direita, com as
// medidas de Shore), que cintila; e flocos que descem e pousam nela antes de sumir.
const PINE_PADS: [Pt, number][] = [[[262, 102], 34], [[222, 112], 30], [[176, 118], 26], [[214, 150], 22], [[118, 122], 22], [[64, 104], 16], [[204, 34], 34], [[152, 46], 28], [[96, 48], 20]]
const MAPLE_BOUGHS: Pt[][] = [[[1296, -14], [1240, 14], [1150, 12], [1046, 52]], [[1300, 40], [1250, 56], [1196, 92], [1132, 150]], [[1300, 128], [1276, 150], [1254, 182], [1236, 216]]]
const SETTLED: Pt[] = [
  ...PINE_PADS.flatMap(([[x, y], rx], i) => [-0.5, 0, 0.45].map((f, j): Pt => [x + f * rx + (noise(i * 3 + j + 5600) - 0.5) * 6, y - rx * 0.55])),
  ...MAPLE_BOUGHS.flatMap((c) => [0.3, 0.5, 0.7, 0.9].map((t) => add(at(c, t), [0, -2.5]))),
]
const FROST = [0, 1, 2, 3].map((g) => SETTLED.filter((_, i) => i % 4 === g).map((p, i) => sparkle(p, 1.4 + noise(g * 30 + i + 5700) * 1.6)).join(''))
const LANDINGS = SETTLED.filter((_, i) => i % 4 === 1).map((p, i) => ({ p, dur: 10 + noise(i + 5800) * 5, lag: -noise(i + 5801) * 14, dx: 20 + noise(i + 5802) * 30 }))

function Winter() {
  const def = useDef()
  return (
    <g style={vars({ '--flat': 0.6 })}>
      <defs>
        <radialGradient id={def.id('kk-weather-flake')}>
          <stop offset="0" stopColor={SNOW} stopOpacity={0.95} />
          <stop offset="0.5" stopColor={SNOW} stopOpacity={0.6} />
          <stop offset="1" stopColor={SNOW_SHADE} stopOpacity={0} />
        </radialGradient>
      </defs>
      {FAR_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      {DROPS.map(([[x, y], lag], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path className="kk-weather-powder" d={POWDER} fill={SNOW} style={vars({ '--dx': `${k < 2 ? 16 : -20}px`, animationDelay: `${-lag}s` })} />
        </g>
      ))}
      {MID_SNOW.map(({ d, drift, dur, sway, alpha }, k) => (
        <Sheet key={k} drift={drift} dur={dur} sway={sway}>
          <path d={d} fill={SNOW} opacity={alpha} />
        </Sheet>
      ))}
      <g className="kk-weather-gust" style={vars({ '--from': '1380px -60px', '--to': '-760px 160px', animationDuration: '21s', animationDelay: '-12s' })}>
        <path d={SNOW_GUST.map((p, i) => dot(p, 0.7 + noise(i + 4102) * 1.2)).join('')} fill={SNOW} opacity={0.75} />
      </g>
      {LANDINGS.map(({ p, dur, lag, dx }, i) => (
        <circle key={i} className="kk-weather-land" cx={p[0]} cy={p[1]} r={1.7} fill={SNOW} style={vars({ '--dx': `${num(dx)}px`, animationDuration: `${num(dur)}s`, animationDelay: `${num(lag)}s` })} />
      ))}
      {FROST.map((d, k) => (
        <path key={k} className="kk-weather-glint" d={d} fill="#FFFFFF" style={{ animationDuration: `${num(2.2 + k * 0.45)}s`, animationDelay: `${num(-k * 0.7)}s` }} />
      ))}
      {CRYSTAL_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={crystal([f.x, f.y], 3.2 + noise(i + 3910) * 1.6)} fill="none" stroke={SNOW} strokeWidth={0.5} strokeLinecap="round" />
        </Faller>
      ))}
      {NEAR_SNOW_FALLS.map((f, i) => (
        <Faller key={i} f={f}>
          <ellipse cx={f.x} cy={f.y} rx={5 + noise(i + 3810) * 6} ry={4.6 + noise(i + 3811) * 5} fill={def.url('kk-weather-flake')} />
        </Faller>
      ))}
    </g>
  )
}

/* -------------------------------------------------------------- Camadas -------------------------------------------------------------- */

const SCENES: ComponentType[] = [Spring, Summer, Autumn, Winter]

// Camada de uma estação: entra com fade ao montar (menos na primeira pintura) e sai por opacidade.
function Layer({ k, shown, fade }: { k: Season; shown: boolean; fade: boolean }) {
  const [fadeIn] = useState(fade)
  const Scene = SCENES[k]
  return (
    <g className={fadeIn ? 'kk-weather-in' : undefined} opacity={shown ? 1 : 0}>
      <Scene />
    </g>
  )
}

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  // A raiz só passa prev depois do efeito dela; até lá a estação que sai vem do último s visto, senão ela desmontaria e
  // voltaria num quadro.
  const last = useRef(s)
  const born = useRef(false)
  useEffect(() => {
    last.current = s
    born.current = true
  }, [s])
  const leaving = prev ?? (last.current === s ? null : last.current)
  return (
    <g className="kk-weather" pointerEvents="none">
      <g className="place-day"><Light s={s} /></g>
      {(leaving == null || leaving === s ? [s] : [leaving, s]).map((k) => <Layer key={k} k={k} shown={k === s} fade={born.current} />)}
      <Vignette s={s} />
    </g>
  )
}
