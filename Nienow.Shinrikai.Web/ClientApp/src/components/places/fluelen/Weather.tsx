import type { ComponentType, CSSProperties, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { H, onLake, PALETTE, PEAK, SNOW, W, type Season } from './layout'
import { Chough, Circling } from './Sky'

/**
 * Camada da frente de Flüelen: o ar de cada estação e o que flutua, cai e voa baixo nele. A luz (o tom do ar, o clarão
 * do sol à esquerda) e a vinheta ficam sempre montadas e trocam por opacidade e cor; o resto só existe na estação atual
 * e, na transição, na que sai.
 *
 * Em todas, o ar entre os planos: a bruma ao pé das montanhas e sobre a água da margem de lá, que afasta o Gitschen e as
 * serras do vale da vila e do primeiro plano. Tudo em elipses esfumadas, sem faixa que atravesse o quadro.
 * Primavera: a névoa da manhã deitada no lago e no delta, os raios do sol com o pólen aceso neles, as pétalas das
 * macieiras e cerejeiras dos pomares de Uri, a borboleta-limão e as andorinhas-dos-beirais rentes à água.
 * Verão: o arco-íris da pancada da tarde sobre o lago, as plumas dos dentes-de-leão, a libélula-imperador patrulhando a
 * margem, a borboleta-cauda-de-andorinha e as andorinhas.
 * Outono: o föhn, o vento quente do sul que desce o vale do Reuss e arranca as folhas em rajadas lago abaixo (para a
 * direita): faia, bordo-sicômoro e as agulhas douradas dos lariços; os fiapos da muralha do föhn escorrendo pelas cristas;
 * a luz baixa e dourada nos raios e os fios do veranico brilhando nela; o almirante de passagem para o sul, o gaio levando
 * bolotas e a garça-real atravessando o lago devagar.
 * Inverno: o teto baixo que envolve os cumes, a neve em quatro profundidades (o pó miúdo e lento do fundo, dois planos no
 * meio e os flocos desfocados que passam rente à lente), as rajadas de pó, a névoa de vapor sobre a água mais quente que o
 * ar, a garça, duas gralhas que descem para a vila e os tordos-zornais de passagem.
 * As aves e os insetos voam baixo, na frente da paisagem, miúdos como a distância pede; os altos ficam no céu (Sky.tsx).
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties
const range = (seed: number, [a, b]: Pt) => a + (b - a) * noise(seed)
const dot = ([x, y]: Pt, r: number) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(2 * r)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-2 * r)} 0`
// Desenho local girado deg graus, como caminho (braços de um cristal).
const turn = (d: string, deg: number) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => {
  const [a, b] = polar(Number(x), deg)
  const [c, e] = polar(Number(y), deg + 90)
  return `${num(a + c)} ${num(b + e)}`
})

/* -------------------------------------------------------------- Peças -------------------------------------------------------------- */

// Lençol que cai sem emenda: cada partícula se repete um período acima, e o grupo desce esse período por volta.
const sheet = (n: number, seed: number, drift: number, r: Pt) =>
  Array.from({ length: n }, (_, i) => {
    const p: Pt = [-Math.abs(drift) + noise(seed + i * 2) * (W + 2 * Math.abs(drift)), noise(seed + i * 2 + 1) * H]
    const k = range(seed + i * 2 + 7, r)
    return dot(p, k) + dot([p[0] - drift, p[1] - H], k)
  }).join('')

function Sheet({ drift, dur, sway, children }: { drift: number; dur: number; sway: number; children: ReactNode }) {
  return (
    <g className="fl-wx-sway" style={vars({ '--sway': `${sway}px`, animationDuration: `${num(dur / 4)}s` })}>
      <g className="fl-wx-sheet" style={vars({ '--dx': `${drift}px`, animationDuration: `${dur}s` })}>{children}</g>
    </g>
  )
}

// Partícula solta que atravessa a tela de from a to, girando e virando no ar.
type Fall = { from: Pt; to: Pt; dur: number; lag: number; spin: number; flip: number; k: number }
const falls = (n: number, seed: number, from: [Pt, Pt], to: [Pt, Pt], dur: Pt, k: Pt): Fall[] => Array.from({ length: n }, (_, i) => {
  const j = seed + i * 13
  return {
    from: [range(j, [from[0][0], from[1][0]]), range(j + 1, [from[0][1], from[1][1]])],
    to: [range(j + 2, [to[0][0], to[1][0]]), range(j + 3, [to[0][1], to[1][1]])],
    dur: range(j + 4, dur),
    lag: noise(j + 5) * 20,
    spin: 2 + noise(j + 6) * 4,
    flip: 0.8 + noise(j + 7) * 1.4,
    k: range(j + 8, k),
  }
})
function Faller({ f, children }: { f: Fall; children: ReactNode }) {
  return (
    <g className="fl-wx-fall" style={vars({ '--from': `${num(f.from[0])}px ${num(f.from[1])}px`, '--to': `${num(f.to[0])}px ${num(f.to[1])}px`, animationDuration: `${num(f.dur)}s`, animationDelay: `${num(-f.lag)}s` })}>
      <g className="fl-wx-tumble" style={vars({ animationDuration: `${num(f.spin)}s, ${num(f.flip)}s` })} transform={`scale(${num(f.k)})`}>
        {children}
      </g>
    </g>
  )
}

// Névoa: elipses esfumadas (x, y, rx, ry) que derivam devagar.
type Bank = [number, number, number, number]
function Mist({ id, banks, color, alpha, dx, dur }: { id: string; banks: Bank[]; color: string; alpha: number; dx: number; dur: number }) {
  const def = useDef()
  return (
    <g className="fl-wx-drift" style={vars({ '--dx': `${dx}px`, animationDuration: `${dur}s` })}>
      <radialGradient id={def.id(id)}>
        <stop offset="0" stopColor={color} stopOpacity={alpha} />
        <stop offset="0.55" stopColor={color} stopOpacity={alpha * 0.5} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      {banks.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={def.url(id)} />)}
    </g>
  )
}

/*
 * O ar entre os planos, por estação: a bruma ao pé do Gitschen e das serras do vale (y ~ 340 a 380), mais densa à direita,
 * longe da vila, e a que se deita na água da margem de lá. Leitosa na primavera, rala no verão, dourada no outono, densa e
 * azul-fria no inverno.
 */
const AIR = ['#EEF3F6', '#DFECF4', '#FBE2B4', '#E2E8F0']
const AIR_A = [0.3, 0.2, 0.28, 0.4]
const FOOT: Bank[] = [[850, 362, 500, 40], [1000, 350, 240, 26], [640, 370, 300, 24], [240, 338, 430, 34], [60, 316, 280, 28]]
const SHORE: Bank[] = [[860, 380, 400, 26], [660, 378, 240, 22]]

function Air({ s }: { s: Season }) {
  return (
    <g>
      <Mist id={`fl-wx-foot-${s}`} banks={FOOT} color={AIR[s]} alpha={AIR_A[s]} dx={40} dur={50} />
      <Mist id={`fl-wx-shore-${s}`} banks={SHORE} color={AIR[s]} alpha={AIR_A[s] * 0.8} dx={-50} dur={38} />
    </g>
  )
}

/*
 * Raios: fatias de luz que saem do sol, fora do quadro à esquerda; cada uma em três larguras empilhadas, a mais estreita
 * no meio, para a borda sair macia, e respirando no seu ritmo (uma nuvem passando na frente do sol).
 */
type Ray = [number, number]
function Rays({ id, sun, rays, color, alpha }: { id: string; sun: Pt; rays: Ray[]; color: string; alpha: number }) {
  const def = useDef()
  const wedge = (deg: number, width: number) => `M${pt(sun)}L${pt(polar(1500, deg - width).map((v, k) => v + sun[k]) as Pt)}L${pt(polar(1500, deg + width).map((v, k) => v + sun[k]) as Pt)}Z`
  return (
    <g>
      <radialGradient id={def.id(id)} cx={sun[0]} cy={sun[1]} r="1200" gradientUnits="userSpaceOnUse">
        <stop offset="0.15" stopColor={color} stopOpacity={alpha} />
        <stop offset="0.6" stopColor={color} stopOpacity={alpha * 0.4} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      {rays.map(([deg, width], i) => (
        <g key={i} className="fl-sky-breathe" style={vars({ '--dur': `${7 + i * 1.7}s`, '--low': 0.3, animationDelay: `${-i * 2.3}s` })} fill={def.url(id)}>
          {[1, 0.62, 0.3].map((f) => <path key={f} d={wedge(deg, (width / 2) * f)} />)}
        </g>
      ))}
    </g>
  )
}

// Motas acesas no raio: grãos de pólen e poeira que derivam e piscam quando cruzam a luz, dentro da faixa dos raios.
const motes = (n: number, seed: number, sun: Pt, rays: Ray[]) => Array.from({ length: n }, (_, i): Pt => {
  const [deg, width] = rays[i % rays.length]
  const [x, y] = polar(300 + noise(seed + i) * 600, deg + (noise(seed + i + 1) - 0.5) * width)
  return [sun[0] + x, sun[1] + y]
}).filter(([x, y]) => x > 0 && y > 0 && x < W && y < H)

function Motes({ pts, color }: { pts: Pt[]; color: string }) {
  return (
    <g>
      {[0, 1].map((g) => (
        <g key={g} className="fl-wx-drift" style={vars({ '--dx': `${14 + g * 8}px`, animationDuration: `${6 + g * 2}s`, animationDelay: `${-g * 1.7}s` })}>
          <path className="fl-lake-glint" style={vars({ animationDuration: `${2 + g * 0.8}s` })} d={pts.filter((_, i) => i % 2 === g).map((p) => `M${pt(p)}h.01`).join('')} stroke={color} strokeWidth={1.1 + g * 0.5} strokeLinecap="round" opacity={0.8} />
        </g>
      ))}
    </g>
  )
}

/*
 * Insetos que voam baixo: em volta de c, numa elipse de raios r e r * flat, x e y em vaivém defasados; sem girar o corpo
 * (borboleta e libélula mudam de rumo a toda hora). A batida de asas fica no desenho.
 */
function Hover({ c, r, flat = 0.5, dur, lag = 0, k = 1, children }: { c: Pt; r: number; flat?: number; dur: number; lag?: number; k?: number; children: ReactNode }) {
  return (
    <g transform={`translate(${pt(c)})`}>
      <g className="fl-sky-orbit-x" style={vars({ '--r': `${r}px`, animationDuration: `${dur}s`, animationDelay: `${-lag}s` })}>
        <g className="fl-sky-orbit-y" style={vars({ '--r': `${num(r * flat)}px`, animationDuration: `${num(dur * 0.62)}s`, animationDelay: `${-lag - dur / 3}s` })}>
          <g transform={`scale(${k})`}>{children}</g>
        </g>
      </g>
    </g>
  )
}

// Travessia reta de from a to, com o corpo apontado para o rumo.
function Cross({ from, to, dur, lag, k = 1, children }: { from: Pt; to: Pt; dur: number; lag: number; k?: number; children: ReactNode }) {
  const deg = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  const flip = Math.abs(deg) > 90
  return (
    <g className="fl-sky-cross" style={vars({ '--from': `${from[0]}px ${from[1]}px`, '--to': `${to[0]}px ${to[1]}px`, animationDuration: `${dur}s`, animationDelay: `${-lag}s` })}>
      <g transform={`rotate(${num(flip ? deg + 180 : deg)}) scale(${flip ? -k : k} ${k})`}>{children}</g>
    </g>
  )
}

/* ----------------------------------------------------------- Bichos ----------------------------------------------------------- */

/*
 * Andorinha-dos-beirais, vista de cima na rasante: azul-preta em cima, o uropígio branco, a cauda curta bifurcada; as
 * asas em foice batem rápido. Cabeça para +x.
 */
const MARTIN_WING = 'M1 -0.4C-0.4 -2.4 -2.6 -4.8 -6.4 -6.6C-4.6 -4 -3.2 -2 -2 -0.4ZM1 0.4C-0.4 2.4 -2.6 4.8 -6.4 6.6C-4.6 4 -3.2 2 -2 0.4Z'
function Martin() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.35, animationDuration: '0.13s' })}>
        <path d={MARTIN_WING} fill="#1A2236" />
      </g>
      <path d="M3 0C2.6 -0.9 1.4 -1.1 0 -1.1L-3 -0.8L-5.4 -1.8L-4.6 0L-5.4 1.8L-3 0.8L0 1.1C1.4 1.1 2.6 0.9 3 0Z" fill="#1E2840" />
      <path d="M-1.6 -0.9L-3.2 -0.8L-3.2 0.8L-1.6 0.9Z" fill="#FFFFFF" />
      <path d="M3 0L3.8 -0.2L3 0.3Z" fill="#111111" />
    </g>
  )
}
const MARTINS = [0, 1].map((i) => ({ from: [1320, 408 + i * 26] as Pt, to: [560, 430 + noise(i + 1300) * 30] as Pt, dur: 8 + noise(i + 1301) * 3, lag: i * 5.5 + noise(i + 1302) * 3 }))

/*
 * Garça-real voando de lado, lenta: pescoço recolhido em S, bico amarelo em adaga, as pernas esticadas para trás além
 * da cauda e as asas largas, cinzentas com as rêmiges escuras, que sobem e descem devagar. Cabeça para +x.
 */
function Heron() {
  return (
    <g>
      <path d="M-14 0.4L-24 1.4M-14 1L-24 2.2" stroke="#4A4440" strokeWidth={0.7} strokeLinecap="round" />
      <path d="M-14 -1C-10 -3 0 -3.4 4 -2C6 -1 6 1 4 1.6C0 2.6 -10 2.6 -14 1Z" fill="#9AA0A8" />
      <path d="M3 -1.6C5 -4 9 -4 9.4 -2C9.6 -0.6 8 0 6.4 -0.4C5 -0.6 4 -0.6 3 0Z" fill="#E8E8E4" />
      <path d="M9.2 -2.2L14 -1.2L9.4 -1.2Z" fill="#E2B030" />
      <path d="M6.6 -3.6L11 -3.2" stroke="#1E1E22" strokeWidth={0.7} strokeLinecap="round" />
      <circle cx="8.4" cy="-2.4" r="0.4" fill="#F2D21E" />
      <g className="fl-sky-flap" style={vars({ '--flap': -0.7, animationDuration: '0.9s' })}>
        <path d="M2 -1.4C0 -8 -6 -14 -14 -16C-10 -10 -9 -5 -10 -1.2Z" fill="#8A929C" />
        <path d="M-10 -1.2C-10.6 -6 -12 -11 -14 -16C-16 -12 -16 -6 -14 -1Z" fill="#2E3238" />
      </g>
    </g>
  )
}
const HERON = { from: [1340, 400] as Pt, to: [520, 384] as Pt, dur: 46, lag: 8, k: 0.62 }

// Borboleta vista de cima, corpo ao longo de x: asa de cima e de baixo de cada lado, a batida achata as asas.
type Wings = { fore: string; hind: string; color: string; mark: string; markColor: string; edge?: string }
// Borboleta-limão, a primeira a voar depois do inverno: amarelo-enxofre com a pinta laranja.
const BRIMSTONE: Wings = {
  fore: 'M0.6 -0.4C2.4 -2 3.2 -5.4 1.4 -7.6C-0.6 -6.6 -1.6 -3.6 -0.8 -0.4Z',
  hind: 'M-0.6 -0.4C-1.6 -2 -2.4 -4.6 -4.2 -5.6C-5 -3.4 -3.6 -1.2 -1 -0.2Z',
  color: '#F2E04A',
  mark: 'M0.6 -4.2L1.1 -3.6L0.6 -3L0.1 -3.6Z',
  markColor: '#E2761E',
}
const SWALLOWTAIL: Wings = {
  fore: 'M0.8 -0.4C3 -2.6 4.4 -6.6 2.4 -9C0 -8.6 -1.6 -4.4 -0.8 -0.4Z',
  hind: 'M-0.6 -0.4C-2 -2 -3.6 -4 -4.4 -5.2L-6.6 -6.6L-5.4 -4.2C-4.6 -2 -3 -0.6 -1 -0.2Z',
  color: '#F2DC7A',
  mark: 'M0.4 -1.4L2.6 -7M-0.2 -1.6L1 -8M-1.4 -1L-4.2 -4.6',
  markColor: '#1E1A16',
  edge: '#1E1A16',
}
// Almirante (Admiral): preto aveludado com a faixa vermelha; migra para o sul em outubro.
const RED_ADMIRAL: Wings = {
  fore: 'M0.6 -0.4C2.6 -2.2 3.8 -5.4 2.2 -7.6C0 -7.2 -1.4 -3.8 -0.8 -0.4Z',
  hind: 'M-0.6 -0.4C-1.8 -2 -3.2 -4 -4.4 -4.6C-5.2 -2.8 -3.8 -1 -1 -0.2Z',
  color: '#1E1A1A',
  mark: 'M0.8 -2.4C1.8 -3.6 2.6 -4.6 2.4 -5.6M-1.2 -3L-3.6 -4.2',
  markColor: '#D8402A',
  edge: '#1E1A1A',
}
const mirrored = (d: string) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${x} ${num(-Number(y))}`)
function Butterfly({ w, beat }: { w: Wings; beat: number }) {
  const wing = (d: string) => d + mirrored(d)
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.15, animationDuration: `${beat}s` })}>
        <path d={wing(w.hind)} fill={w.color} stroke={w.edge} strokeWidth={0.4} />
        <path d={wing(w.fore)} fill={w.color} stroke={w.edge} strokeWidth={0.4} />
        <path d={wing(w.mark)} fill={w.edge ? 'none' : w.markColor} stroke={w.edge ? w.markColor : undefined} strokeWidth={0.6} />
      </g>
      <path d="M2 0H-2.4" stroke="#2A2420" strokeWidth={0.8} strokeLinecap="round" />
    </g>
  )
}

/*
 * Libélula-imperador: tórax verde, abdômen longo azul com a linha preta, olhos grandes verde-azulados e quatro asas de
 * vidro que zunem. Corpo ao longo de x, cabeça para +x.
 */
function Dragonfly() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.55, animationDuration: '0.05s' })}>
        <path d="M1 -0.6C0 -3 -0.6 -7 -0.2 -9.6C1.4 -9 1.6 -4 1.6 -0.6ZM-0.6 -0.6C-1.8 -3 -2.6 -7 -2.4 -9.4C-0.8 -9 -0.2 -4 0 -0.6Z" fill="#E8F2F8" opacity={0.55} />
        <path d="M1 0.6C0 3 -0.6 7 -0.2 9.6C1.4 9 1.6 4 1.6 0.6ZM-0.6 0.6C-1.8 3 -2.6 7 -2.4 9.4C-0.8 9 -0.2 4 0 0.6Z" fill="#E8F2F8" opacity={0.55} />
      </g>
      <path d="M-1 0H-12" stroke="#3A8ACE" strokeWidth={1.3} strokeLinecap="round" />
      <path d="M-2 0H-12" stroke="#1E2A36" strokeWidth={0.35} />
      <path d="M2.4 0a1.6 1.2 0 1 0 -3.2 0a1.6 1.2 0 1 0 3.2 0Z" fill="#5AA046" />
      <path d="M4 0a1.2 1.5 0 1 0 -2.2 0a1.2 1.5 0 1 0 2.2 0Z" fill="#2E8A9E" />
    </g>
  )
}

/* ------------------------------------------------------------ Primavera ------------------------------------------------------------ */

// Pétala de macieira, larga, com o rubor rosa na base; pétala de cerejeira com o entalhe na ponta.
const APPLE = 'M0 -2.6C1.8 -2.6 2.6 -0.6 2 0.8C1.4 2 0.4 2.4 0 2.2C-0.4 2.4 -1.4 2 -2 0.8C-2.6 -0.6 -1.8 -2.6 0 -2.6Z'
const APPLE_BLUSH = 'M0 2.2C0.6 1.4 0.8 0.4 0 -0.4C-0.8 0.4 -0.6 1.4 0 2.2Z'
const CHERRY = 'M0 2.4C-1.6 1.6 -2.2 -0.6 -1.4 -2.2L0 -1.6L1.4 -2.2C2.2 -0.6 1.6 1.6 0 2.4Z'
const PETALS = falls(14, 100, [[-60, 60], [420, 360]], [[420, 560], [1100, 760]], [14, 22], [0.55, 1.1])
// Névoa da manhã deitada na água, longe do cais, e a névoa rasa do delta do Reuss, entre os campos e os choupos.
const LAKE_MIST: Bank[] = [[640, 388], [880, 384], [1110, 390], [760, 398], [1010, 402], [1240, 396]].map(([x, y], i) => [x, y, 170 + noise(i + 200) * 80, 7 + noise(i + 201) * 6])
const DELTA_MIST: Bank[] = [[120, 352, 170, 9], [330, 360, 160, 8], [480, 368, 90, 6]]
const HIGH_SUN: Pt = [-140, -180]
const SPRING_RAYS: Ray[] = [[30, 4], [41, 2.6], [52, 3.4]]
const POLLEN = motes(26, 1200, HIGH_SUN, SPRING_RAYS)

function Spring() {
  return (
    <g>
      <Air s={0} />
      <Mist id="fl-wx-lake-mist" banks={LAKE_MIST} color="#F4F8FA" alpha={0.55} dx={60} dur={30} />
      <Mist id="fl-wx-delta-mist" banks={DELTA_MIST} color="#F6F8F8" alpha={0.55} dx={30} dur={26} />
      <g className="place-day">
        <Rays id="fl-wx-spring-rays" sun={HIGH_SUN} rays={SPRING_RAYS} color="#FFFCEE" alpha={0.075} />
        <Motes pts={POLLEN} color="#FFF4C0" />
        {PETALS.map((f, i) => (
          <Faller key={i} f={f}>
            {i % 3 ? (
              <g>
                <path d={APPLE} fill="#FFFFFF" />
                <path d={APPLE_BLUSH} fill="#F2B8C8" opacity={0.7} />
              </g>
            ) : (
              <path d={CHERRY} fill="#F8DCE4" />
            )}
          </Faller>
        ))}
        <Hover c={[430, 560]} r={34} dur={7} k={0.6}><Butterfly w={BRIMSTONE} beat={0.18} /></Hover>
        {MARTINS.map((m, i) => <Cross key={i} {...m} k={0.55}><Martin /></Cross>)}
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Verão -------------------------------------------------------------- */

/*
 * Arco-íris da pancada da tarde: o sol vem do alto à esquerda e acende a chuva que cai sobre o Gitschen e o lago, à
 * direita; o centro do arco é o ponto oposto ao sol, embaixo à direita, então só a perna esquerda aparece, do lago até
 * acima das copas, na frente da encosta. Por dentro do arco o ar clareia; o secundário mal se vê. Vem e vai com o sol
 * entre as nuvens (fl-sky-breathe).
 */
const BOW_C: Pt = [1250, 600]
const BOW_R = 300
const BOW = ['#E2382A', '#F08A24', '#F4D63A', '#5ABA4A', '#3A8AD8', '#4A4AB0', '#7A3AA8']
const arc = (r: number, a0: number, a1: number) => `M${pt(polar(r, a0).map((v, k) => v + BOW_C[k]) as Pt)}A${r} ${r} 0 0 1 ${pt(polar(r, a1).map((v, k) => v + BOW_C[k]) as Pt)}`
const BOW_RAIN = Array.from({ length: 40 }, (_, i) => `M${num(920 + noise(i + 2400) * 200)} ${num(230 + noise(i + 2401) * 260)}l-3 ${num(16 + noise(i + 2402) * 14)}`).join('')

function Rainbow() {
  const def = useDef()
  return (
    <g className="fl-sky-breathe" style={vars({ '--low': 0, '--dur': '18s' })} fill="none">
      <defs>
        <linearGradient id={def.id('fl-wx-bow-fade')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.2" />
        </linearGradient>
        <mask id={def.id('fl-wx-bow-mask')} maskUnits="userSpaceOnUse" x="880" y="240" width="300" height="340">
          <rect x="880" y="240" width="300" height="340" fill={def.url('fl-wx-bow-fade')} />
        </mask>
      </defs>
      <path d={BOW_RAIN} stroke="#E8EEF4" strokeWidth={0.6} opacity={0.22} />
      <g mask={def.url('fl-wx-bow-mask')}>
        <path d={arc(BOW_R - 26, -178, -124)} stroke="#FFFFFF" strokeWidth={40} opacity={0.06} />
        {BOW.map((c, i) => <path key={i} d={arc(BOW_R - i * 2, -178, -126)} stroke={c} strokeWidth={3.4} opacity={0.14} />)}
        {BOW.map((c, i) => <path key={`s${i}`} d={arc(BOW_R + 36 + i * 2.8, -176, -132)} stroke={c} strokeWidth={3.6} opacity={0.04} />)}
      </g>
    </g>
  )
}

// Pluma de dente-de-leão: o aquênio pardo, o bico fino e o pára-quedas de cerdas abertas.
const PAPPUS = `M0 0V-5${Array.from({ length: 11 }, (_, i) => `M0 -5l${pt(polar(3, 180 + i * 18))}`).join('')}`
const SEEDS = falls(7, 300, [[-40, 340], [200, 640]], [[700, 160], [1300, 420]], [20, 30], [0.6, 1])
const SUMMER_RAYS: Ray[] = [[36, 3], [50, 2]]
const SUMMER_MOTES = motes(14, 1400, HIGH_SUN, SUMMER_RAYS)

function Summer() {
  return (
    <g>
      <Air s={1} />
      <g className="place-day">
        <Rays id="fl-wx-summer-rays" sun={HIGH_SUN} rays={SUMMER_RAYS} color="#FFFFF4" alpha={0.045} />
        <Rainbow />
        <Motes pts={SUMMER_MOTES} color="#FFFDE8" />
        {SEEDS.map((f, i) => (
          <Faller key={i} f={{ ...f, spin: 0, flip: 2.4 }}>
            <path d={PAPPUS} stroke="#FFFFFF" strokeWidth={0.45} fill="none" opacity={0.9} />
            <path d="M0 0.2V2" stroke="#8A6A40" strokeWidth={0.9} strokeLinecap="round" />
          </Faller>
        ))}
        <Hover c={[660, 506]} r={40} flat={0.3} dur={5} k={0.6}><Dragonfly /></Hover>
        <Hover c={[250, 600]} r={32} flat={0.6} dur={8} lag={1} k={0.6}><Butterfly w={SWALLOWTAIL} beat={0.22} /></Hover>
        {MARTINS.map((m, i) => <Cross key={i} {...m} lag={m.lag + 2} k={0.55}><Martin /></Cross>)}
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Outono -------------------------------------------------------------- */

/*
 * Fios do veranico (Altweibersommer): as aranhas jovens soltam um fio e vão com o vento; contra o sol baixo os fios
 * brilham em curvas longas. Cada fio deriva e ondula devagar.
 */
const GOSSAMER = falls(5, 2200, [[-100, 200], [300, 560]], [[900, 100], [1400, 400]], [28, 40], [0.9, 1.4])
const thread = (i: number) => {
  const [a, b] = [10 + noise(i + 2250) * 14, (noise(i + 2251) - 0.5) * 10]
  return `M0 0Q${num(a)} ${num(b)} ${num(a * 2.2)} ${num(b * 0.4 - 4)}T${num(a * 4)} ${num(-6 - noise(i + 2252) * 6)}`
}
// Gaio (Eichelhäher) com a bolota no bico, levando-a para enterrar: corpo rosado, asa preta com o espelho azul e o
// uropígio branco; voo lento. Cabeça para +x.
function Jay() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.3, animationDuration: '0.3s' })}>
        <path d="M1.4 -1C0 -4 -2.6 -7 -6 -7.6C-5.4 -4.6 -4 -2.4 -2.6 -1ZM1.4 1C0 4 -2.6 7 -6 7.6C-5.4 4.6 -4 2.4 -2.6 1Z" fill="#1E1E22" />
        <path d="M0.4 -2.2L-1.6 -3.4L-1.2 -2ZM0.4 2.2L-1.6 3.4L-1.2 2Z" fill="#3A7AD8" />
        <path d="M-1.6 -1.6L-3.6 -3.4M-1.6 1.6L-3.6 3.4" stroke="#F4F4F0" strokeWidth={0.6} />
      </g>
      <path d="M-4 -1L-9 -1.4L-9 1.4L-4 1Z" fill="#141418" />
      <path d="M4.4 0C4 -1.4 2.4 -1.8 0 -1.7L-4.2 -1.1L-4.2 1.1L0 1.7C2.4 1.8 4 1.4 4.4 0Z" fill="#C8A090" />
      <path d="M-2.6 -1L-4.2 -1.1L-4.2 1.1L-2.6 1Z" fill="#FFFFFF" />
      <path d="M4.2 -0.4L5.2 0L4.2 0.4Z" fill="#2A2420" />
      <ellipse cx="5.8" rx="0.8" ry="0.6" fill="#9A6A2A" />
    </g>
  )
}

// Folha de faia: oval de ponta fina, borda ondulada e a nervura do meio.
const BEECH = 'M-4.6 0C-4 -1.4 -3 -2.4 -1.6 -2.6C0 -2.8 1.6 -2.4 3 -1.4C3.8 -0.8 4.6 -0.2 5 0C4.4 0.4 3.6 1 2.6 1.8C1.2 2.6 -0.6 2.8 -2 2.4C-3.4 2 -4.2 1 -4.6 0Z'
// Folha de bordo-sicômoro: cinco lobos de ponta romba, o pecíolo comprido.
const MAPLE = `M0 0.6${[polar(1.2, 160), ...[-162, -126, -90, -54, -18].flatMap((deg, i) => [polar(i === 2 ? 5 : i % 4 === 0 ? 3.4 : 4.6, deg), ...(i < 4 ? [polar(1.6, deg + 18)] : [])]), polar(1.2, 20)].map((p) => `L${pt(p)}`).join('')}Z`
// Tufo de agulhas de lariço: as agulhas curtas em leque, douradas.
const NEEDLES = Array.from({ length: 9 }, (_, i) => `M0 0l${pt(polar(3 + noise(i + 2000) * 1.4, -150 + i * 15))}`).join('')
const LEAF_COLORS = ['#E8A228', '#D07A1E', '#C8961E', '#B85A1A', '#A86A2A']
const MAPLE_COLORS = ['#F0C040', '#E8B030', '#D8A028']
const LEAVES = falls(12, 500, [[-80, 400], [260, 720]], [[900, 240], [1400, 620]], [8, 13], [0.7, 1.5])
const MAPLES = falls(5, 560, [[-80, 340], [200, 680]], [[1000, 260], [1400, 580]], [9, 13], [0.8, 1.3])
const LARCH = falls(8, 600, [[-60, 240], [460, 600]], [[700, 340], [1350, 700]], [10, 15], [0.8, 1.2])
// Rajadas: folhas pequenas e riscos de poeira que passam juntos, rápidos, de tempos em tempos.
const GUST = falls(8, 700, [[-60, 440], [80, 640]], [[1300, 320], [1400, 540]], [4, 5], [0.6, 1]).map((f) => ({ ...f, lag: noise(f.from[0]) * 2 }))
const DUST = Array.from({ length: 30 }, (_, i) => `M${num(noise(i + 800) * 600)} ${num(440 + noise(i + 801) * 240)}h${num(6 + noise(i + 810) * 14)}`).join('')
// O sol do outono vem baixo: os raios deitam quase de lado sobre a vila e o lago.
const LOW_SUN: Pt = [-150, 90]
const AUTUMN_RAYS: Ray[] = [[10, 4], [20, 5], [32, 3]]
const AUTUMN_MOTES = motes(24, 1600, LOW_SUN, AUTUMN_RAYS)
// Fiapos da muralha do föhn que escorrem pelas cristas da esquerda e se desfazem no ar que desce e esquenta.
const SPILL: Bank[] = [[90, 214, 170, 15], [300, 226, 140, 13], [20, 240, 110, 12], [210, 252, 150, 10], [400, 250, 80, 9]]

function Autumn() {
  return (
    <g>
      <Air s={2} />
      <Mist id="fl-wx-spill" banks={SPILL} color="#FFF0D4" alpha={0.55} dx={26} dur={14} />
      <g className="place-day">
        <Rays id="fl-wx-autumn-rays" sun={LOW_SUN} rays={AUTUMN_RAYS} color="#FFD890" alpha={0.085} />
        <Motes pts={AUTUMN_MOTES} color="#FFE4A0" />
        <Cross {...HERON}><Heron /></Cross>
        {GOSSAMER.map((f, i) => (
          <Faller key={`g${i}`} f={{ ...f, spin: 18 + i, flip: 5 + (i % 3) }}>
            <path d={thread(i)} stroke="#FFF8E0" strokeWidth={0.35} fill="none" opacity={0.7} />
          </Faller>
        ))}
        <Hover c={[240, 560]} r={36} flat={0.5} dur={9} lag={3} k={0.6}><Butterfly w={RED_ADMIRAL} beat={0.2} /></Hover>
        <Cross from={[-30, 470]} to={[620, 420]} dur={18} lag={6} k={0.6}><Jay /></Cross>
      </g>
      {LEAVES.map((f, i) => (
        <Faller key={i} f={f}>
          <path d={BEECH} fill={LEAF_COLORS[i % LEAF_COLORS.length]} />
          <path d="M-4.6 0H5" stroke="#6A3A12" strokeWidth={0.3} opacity={0.7} />
        </Faller>
      ))}
      {MAPLES.map((f, i) => (
        <Faller key={`m${i}`} f={f}>
          <path d={MAPLE} fill={MAPLE_COLORS[i % 3]} />
          <path d="M0 0.6V4" stroke="#8A5A20" strokeWidth={0.35} />
        </Faller>
      ))}
      {LARCH.map((f, i) => (
        <Faller key={`l${i}`} f={{ ...f, flip: 3 }}>
          <path d={NEEDLES} stroke={i % 2 ? '#E8A632' : '#D89020'} strokeWidth={0.45} strokeLinecap="round" />
        </Faller>
      ))}
      <g className="fl-wx-gust">
        {GUST.map((f, i) => (
          <Faller key={i} f={f}>
            <path d={BEECH} fill={LEAF_COLORS[(i + 2) % LEAF_COLORS.length]} />
          </Faller>
        ))}
        <g className="fl-wx-drift" style={vars({ '--dx': '700px', animationDuration: '3s' })}>
          <path d={DUST} stroke="#E8D8B0" strokeWidth={0.6} opacity={0.4} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

/* ------------------------------------------------------------- Inverno ------------------------------------------------------------- */

/*
 * Tordo-zornal (Wacholderdrossel), visitante de inverno que desce para as sorveiras e os pomares: dorso castanho, cabeça
 * e uropígio cinzentos, cauda escura e o peito ruivo. Cada um passa sozinho, bem depois do outro. Cabeça para +x.
 */
function Fieldfare() {
  return (
    <g>
      <g className="fl-sky-flap" style={vars({ '--flap': 0.3, animationDuration: '0.18s' })}>
        <path d="M1 -0.8C0 -3.4 -2 -5.6 -5 -6.2C-4.4 -3.8 -3.2 -2 -2 -0.8ZM1 0.8C0 3.4 -2 5.6 -5 6.2C-4.4 3.8 -3.2 2 -2 0.8Z" fill="#7A4E34" />
      </g>
      <path d="M-3 -0.8L-7.6 -1.2L-7.6 1.2L-3 0.8Z" fill="#26221E" />
      <path d="M3.6 0C3.2 -1.2 1.8 -1.5 0 -1.4L-3.2 -0.9L-3.2 0.9L0 1.4C1.8 1.5 3.2 1.2 3.6 0Z" fill="#D89A4A" />
      <path d="M3.6 0C3.2 -1 2.2 -1.3 1.2 -1.3L1 1.3C2.2 1.3 3.2 1 3.6 0Z" fill="#8A929C" />
      <path d="M-2.4 -0.8L-3.2 -0.9L-3.2 0.9L-2.4 0.8Z" fill="#9AA0A8" />
    </g>
  )
}
const FIELDFARES = [0, 1].map((i) => ({ from: [1320, 390 + i * 40] as Pt, to: [-40, 300 + i * 50] as Pt, dur: 13 + i * 3, lag: 4 + i * 8.5 }))

// Neve por plano: longe, o pó miúdo, denso e lento; perto, flocos maiores, mais ralos e mais rápidos, mais levados pelo vento.
const FAR_SNOW = sheet(320, 900, -40, [0.45, 0.9])
const MID_SNOW = sheet(150, 1400, -80, [1, 1.7])
const NEAR_SNOW = sheet(44, 1900, -130, [2, 3.2])
// Flocos fora de foco, rente à lente: poucos, grandes e esfumados.
const BOKEH = Array.from({ length: 12 }, (_, i): [number, number, number] => [-190 + noise(i + 2500) * (W + 380), noise(i + 2501) * H, 5 + noise(i + 2502) * 5])
// Cristal dendrítico de seis braços, com os ramos laterais, para os poucos flocos que passam perto e em foco.
const CRYSTAL = [0, 60, 120, 180, 240, 300].map((deg) => turn('M0 0L0 -5M0 -2L-1.2 -3.2M0 -2L1.2 -3.2M0 -3.6L-0.9 -4.5M0 -3.6L0.9 -4.5', deg)).join('')
const CRYSTALS = falls(4, 950, [[100, -40], [1200, 0]], [[0, 760], [1100, 760]], [14, 20], [0.9, 1.4])
// Rajada de pó: neve fina varrida de lado, num feixe.
const POWDER = Array.from({ length: 70 }, (_, i) => `M${num(noise(i + 1000) * 400)} ${num(300 + noise(i + 1001) * 200 + noise(i + 1002) * 40)}h3`).join('')
/*
 * Teto baixo: a nuvem que envolve o cume do Gitschen e as cristas, com a barriga mais escura, deixando ver as paredes por
 * baixo; e a neve que cai longe, que apaga as serras do fundo.
 */
const CEILING: Bank[] = [[PEAK[0] + 10, 66, 260, 46], [PEAK[0] - 180, 122, 200, 30], [1000, 118, 290, 44], [1210, 150, 230, 40], [170, 196, 330, 34], [430, 232, 190, 22]]
const SNOW_VEIL: Bank[] = [[340, 250, 460, 110], [1000, 220, 480, 130], [680, 150, 360, 120]]

function Winter() {
  const def = useDef()
  return (
    <g>
      <Mist id="fl-wx-snow-veil" banks={SNOW_VEIL} color="#C9D1DC" alpha={0.2} dx={-30} dur={46} />
      <Mist id="fl-wx-ceiling-belly" banks={CEILING.map(([x, y, rx, ry]): Bank => [x + 20, y + ry * 0.55, rx * 0.8, ry * 0.7])} color="#6C778A" alpha={0.4} dx={40} dur={40} />
      <Mist id="fl-wx-ceiling" banks={CEILING} color="#96A0B0" alpha={0.75} dx={40} dur={40} />
      <Air s={3} />
      <Mist id="fl-wx-sea-smoke" banks={LAKE_MIST.map(([x, y, rx, ry]): Bank => [x, y + 2, rx, ry * 0.7])} color="#EEF2F6" alpha={0.45} dx={-50} dur={34} />
      <g className="place-day">
        <Cross {...HERON} lag={20}><Heron /></Cross>
        <Circling b={{ c: [150, 306], r: 26, dur: 7, k: 0.42, lag: 0 }}><Chough /></Circling>
        <Circling b={{ c: [372, 276], r: 18, dur: 6, k: 0.36, lag: 3.7 }}><Chough /></Circling>
        {FIELDFARES.map((m, i) => <Cross key={`f${i}`} {...m} k={0.55}><Fieldfare /></Cross>)}
      </g>
      <Sheet drift={-40} dur={32} sway={8}>
        <path d={FAR_SNOW} fill={SNOW} opacity={0.6} />
      </Sheet>
      <Sheet drift={-80} dur={18} sway={16}>
        <path d={MID_SNOW} fill={SNOW} opacity={0.82} />
      </Sheet>
      <Sheet drift={-130} dur={11} sway={26}>
        <path d={NEAR_SNOW} fill="#FFFFFF" opacity={0.9} />
      </Sheet>
      <Sheet drift={-190} dur={7.5} sway={36}>
        <radialGradient id={def.id('fl-wx-bokeh')}>
          <stop offset="0.2" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <g fill={def.url('fl-wx-bokeh')}>
          {BOKEH.flatMap(([x, y, r], i) => [<circle key={i} cx={num(x)} cy={num(y)} r={num(r)} />, <circle key={`b${i}`} cx={num(x + 190)} cy={num(y - H)} r={num(r)} />])}
        </g>
      </Sheet>
      {CRYSTALS.map((f, i) => (
        <Faller key={i} f={{ ...f, flip: 4 }}>
          <path d={CRYSTAL} stroke="#FFFFFF" strokeWidth={0.5} strokeLinecap="round" />
        </Faller>
      ))}
      <g className="fl-wx-gust" style={vars({ animationDuration: '14s' })}>
        <g className="fl-wx-drift" style={vars({ '--dx': '900px', animationDuration: '3.5s' })}>
          <path d={POWDER} stroke="#FFFFFF" strokeWidth={1.2} opacity={0.5} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

/* -------------------------------------------------------------- Luz -------------------------------------------------------------- */

// Tom do ar por cima de tudo: rosado na primavera, quente no verão, dourado no outono, azul-frio no inverno.
const WASH: [string, number][] = [['#FFE8F0', 0.06], ['#FFF4D0', 0.07], ['#FFC870', 0.14], ['#BCD0F4', 0.12]]
const GLARE = [0.25, 0.4, 0.3, 0.1]
const VIGNETTE: [string, number][] = [['#2A3430', 0.22], ['#16261A', 0.28], ['#2E2010', 0.26], ['#2A323E', 0.22]]
// Ofuscamento do sol na água, na direção dele (à esquerda): o clarão que se deita no lago perto do cais.
const WATER_GLARE = [0.3, 0.45, 0.4, 0.1]
const GLARE_SPOT = onLake(4400, 420, 470)

function Light({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id('fl-wx-glare')} cx="0" cy="0" r="1">
        <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={GLARE[s]} />
        <stop offset="1" stopColor={PALETTE.light[s]} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={def.id('fl-wx-water-glare')}>
        <stop offset="0" stopColor="#FFFFF4" stopOpacity={WATER_GLARE[s]} />
        <stop offset="1" stopColor="#FFFFF4" stopOpacity="0" />
      </radialGradient>
      {/* Outono: o ouro do sol baixo entra de lado e banha a vila e a margem. */}
      <radialGradient id={def.id('fl-wx-low-sun')} cx="0" cy="0.5" r="1">
        <stop offset="0" stopColor="#FFC064" stopOpacity="0.34" />
        <stop offset="0.5" stopColor="#FFC878" stopOpacity="0.12" />
        <stop offset="1" stopColor="#FFC878" stopOpacity="0" />
      </radialGradient>
      <rect width={W} height={H} fill={WASH[s][0]} opacity={WASH[s][1]} style={{ mixBlendMode: 'multiply' }} />
      <ellipse cx="0" cy="0" rx="640" ry="480" fill={def.url('fl-wx-glare')} />
      {s === 2 && <rect x="0" y="40" width="1000" height="600" fill={def.url('fl-wx-low-sun')} />}
      <ellipse cx={Math.min(GLARE_SPOT[0], 640)} cy={GLARE_SPOT[1]} rx="180" ry="26" fill={def.url('fl-wx-water-glare')} />
    </g>
  )
}

function Vignette({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <radialGradient id={def.id('fl-wx-vignette')} cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.6" stopColor={VIGNETTE[s][0]} stopOpacity="0" />
        <stop offset="1" stopColor={VIGNETTE[s][0]} stopOpacity={VIGNETTE[s][1]} />
      </radialGradient>
      <rect width={W} height={H} fill={def.url('fl-wx-vignette')} />
    </g>
  )
}

/* ------------------------------------------------------------ Camadas ------------------------------------------------------------ */

const SCENES: ComponentType[] = [Spring, Summer, Autumn, Winter]

// Camada de uma estação: entra com fade ao montar (menos na primeira pintura) e sai por opacidade.
function Layer({ k, shown, fade }: { k: Season; shown: boolean; fade: boolean }) {
  const [fadeIn] = useState(fade)
  const Scene = SCENES[k]
  return (
    <g className={fadeIn ? 'fl-wx-in' : undefined} opacity={shown ? 1 : 0}>
      <Scene />
    </g>
  )
}

export function Weather({ s, prev }: { s: Season; prev: Season | null }) {
  // A raiz só passa prev depois do efeito dela; até lá a estação que sai vem do último s visto.
  const last = useRef(s)
  const born = useRef(false)
  useEffect(() => {
    last.current = s
    born.current = true
  }, [s])
  const leaving = prev ?? (last.current === s ? null : last.current)
  return (
    <g pointerEvents="none">
      <g className="place-day"><Light s={s} /></g>
      {(leaving == null || leaving === s ? [s] : [leaving, s]).map((k) => <Layer key={k} k={k} shown={k === s} fade={born.current} />)}
      <Vignette s={s} />
    </g>
  )
}
