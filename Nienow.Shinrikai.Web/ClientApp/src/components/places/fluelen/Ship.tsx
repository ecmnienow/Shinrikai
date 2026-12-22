import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { at, blob, frame, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { NEAR, PALETTE, SHIP_LOOP_S, SHIP_PATH, SHIP_RUN_S, SNOW, VANISH, type Season } from './layout'
import { box, plan, SE, view, type V3, type View, type Z } from './shipKit'

/**
 * Vapor de rodas da frota do lago (como o Uri, de 1901), chegando pelo largo e descendo na direção da câmera. É um modelo
 * com volume, medido nos três eixos do barco (shipKit.ts) e visto de cima, de três quartos pela proa: o casco branco com
 * a linha d'água escura, o convés de madeira da proa dentro da borda falsa, o salão envidraçado, o convés de cima com os
 * bancos, o toldo da popa e a gente, as caixas das rodas em meia-lua com o leque dourado, a casa do leme com as asas da
 * ponte apoiadas nas caixas, a chaminé creme de topo preto, os dois mastros e a bandeira suíça na popa. O sol vem do
 * alto, à esquerda; a sombra do barco cai na água do lado de lá e o reflexo curto do costado do lado de cá.
 *
 * O percurso faz uma curva: a posição e a escala são Web Animations, na perspectiva do plano da água, e o casco é
 * projetado de novo a cada passo, no rumo daquele ponto. A esteira é desenhada sobre o caminho já feito, e curva com ele.
 *
 * Longe, junto da margem de lá, cruza a motonave pequena que faz a linha de Isleten.
 */
const vars = (o: Record<string, string | number>) => o as CSSProperties
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/* ------------------------------------------------------------- Medidas ------------------------------------------------------------- */

const HALF = 130
// Meia-boca do casco: proa fina, popa redonda.
const beam = (x: number) => 16 * (x > 0 ? (1 - (x / HALF) ** 2.4) ** 0.75 : (1 - (-x / HALF) ** 3.2) ** 0.5)
// Convés principal, com o tosamento (sobe para a proa), e o topo da borda falsa da proa e da popa.
const DECK = (x: number) => 10 + 5 * Math.max(0, x / HALF) ** 2 + 1.5 * Math.max(0, -x / HALF) ** 2
const BULWARK = (x: number) => DECK(x) + 4 * clamp((x - 62) / 10) + 3.5 * clamp((-106 - x) / 8)
const UP = 25

const BOX_X = 26
const BOX_Z = 10
const BOX_R = 21
const HULL = plan(-HALF, HALF, beam, 32)
// Convés principal: o casco mais os balanços que carregam as caixas das rodas.
const MAIN = plan(-HALF, HALF, (x) => Math.max(beam(x), 30 * clamp((33 - Math.abs(x - BOX_X)) / 6)), 52)
const saloonHw = (x: number) => Math.min(12.5, beam(x) - 3)
const SALOON = plan(-94, 70, saloonHw, 20)
const UPPER = plan(-116, 76, (x) => Math.min(16, beam(x) + 2), 24)
const AWNING = box(-114, -42, -15, 15)
const HOUSE = box(-30, -12, -6.5, 6.5)
const WHEELHOUSE = box(22, 36, -6.5, 6.5)
const funnel = (f: number): V3 => [2 - 7 * f, 0, UP + 51 * f]
const FORE: V3[] = [[96, 0, DECK(96)], [92, 0, 84]]
const AFT: V3[] = [[-119, 0, UP], [-122, 0, 80]]
const STERN_STAFF = -126
const BOW_STAFF: V3 = [127, 0, BULWARK(127) + 13]

// Vãos entre x0 e x1, e as vidraças numa parede do lado (que acompanha a meia-largura hw) ou atravessada em x.
const bays = (x0: number, x1: number, n: number, gap = 0.3) => Array.from({ length: n }, (_, i): Pt => [x0 + ((i + gap / 2) * (x1 - x0)) / n, x0 + ((i + 1 - gap / 2) * (x1 - x0)) / n])
const SALOON_BAYS = bays(-90, 66, 15).filter(([a, b]) => b < BOX_X - 21 || a > BOX_X + 21)
const sidePanes = ({ pane }: View, list: Pt[], hw: (x: number) => number, z0: number, z1: number) => list.map(([a, b]) => pane([a, hw(a) + 0.1, z0], [b, hw(b) + 0.1, z1])).join('')
const frontPanes = ({ pane }: View, x: number, list: Pt[], z0: number, z1: number) => list.map(([a, b]) => pane([x, b, z0], [x, a, z1])).join('')
const saloonGlass = (v: View) => sidePanes(v, SALOON_BAYS, saloonHw, 14.5, 20.5) + frontPanes(v, 70.1, bays(-9, 9, 3), 15, 20.5)
const cabinGlass = (v: View) => sidePanes(v, bays(-29, -13, 3), () => 6.5, 28.5, 32) + sidePanes(v, bays(23, 35, 2), () => 6.5, 30.5, 34.5) + frontPanes(v, 36.1, bays(-5.8, 5.8, 3), 30.5, 34.5)
// Lanternas de navegação: nas asas da ponte a verde vai a boreste e a vermelha a bombordo; as brancas, no tope e na popa.
const wing = (y: number): V3 => [28, y * 30, 33.5]
const WHITES: V3[] = [[93, 0, 66], [-129, 0, BULWARK(-129) + 3]]

/* ------------------------------------------------------------- Estação ------------------------------------------------------------- */

type Tones = [string, string, string, string]
// Topo, face ao sol, de raspão e na sombra.
const WHITE: Tones = ['#FFFFFF', '#F8F8F4', '#D4DDE7', '#A5B5C9']
const CLOTHES = [
  ['#5A7AA6', '#E8E0D0', '#A83A3A', '#6A8A4A', '#D8B060'],
  ['#F2F2EA', '#D03A2A', '#2E6EC0', '#F2D44A', '#E88AA0'],
  ['#8A5A2A', '#3A4A6A', '#C8783A', '#5A6A3A', '#B03A2A'],
  ['#2A2E3A', '#7A2A2A', '#3A4A5A', '#1E1E22', '#6A5A4A'],
]
const CROWD = [8, 13, 7, 2]
// Onde fica a gente (x, y, no convés de cima?), na ordem em que o barco enche.
const SPOTS: [number, number, boolean][] = [
  [68, 5, true], [104, -2, false], [-56, 13, true], [52, -8, true], [-86, 12.5, true], [115, 3, false], [44, 10, true],
  [62, -4, true], [-70, 13, true], [92, 6, false], [-102, 11, true], [58, 11, true], [-46, -9, true],
]
const SIGNALS = ['#D52B1E', '#F2C81E', '#2A4A8A', '#FFFFFF', '#2A7A3A']

/* -------------------------------------------------------------- Peças -------------------------------------------------------------- */

function Solid({ v: { walls, top }, plan: pl, z0, z1, c, back = false }: { v: View; plan: Pt[]; z0: Z; z1: Z; c: Tones; back?: boolean }) {
  return (
    <>
      {walls(pl, z0, z1, back).map((d, i) => d && <path key={i} d={d} fill={c[i + 1]} />)}
      {c[0] && <path d={top(pl, z1)} fill={c[0]} />}
    </>
  )
}

// Guarda-corpo sobre um trecho do contorno: o corrimão e um balaústre por ponto.
const rail = ({ line }: View, pts: Pt[], z: number, h: number) => line(pts.map(([x, y]): V3 => [x, y, z + h])) + pts.map(([x, y]) => line([[x, y, z], [x, y, z + h]])).join('')

function Folk({ v, list, s }: { v: View; list: typeof SPOTS; s: Season }) {
  const feet = list.map(([x, y, up]) => v.P([x, y, up ? UP : DECK(x)]))
  return (
    <g>
      {feet.map(([x, y], i) => <path key={i} d={`M${num(x)} ${num(y - 1.4)}v-4.4`} stroke={CLOTHES[s][Math.floor(noise(list[i][0] + 9900) * 5)]} strokeWidth={2.6} strokeLinecap="round" />)}
      <path d={feet.map(([x, y]) => `M${num(x - 1.3)} ${num(y - 8.2)}a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0`).join('')} fill="#E6BE9A" />
    </g>
  )
}

/*
 * Caixa da roda. A de cá mostra a face de fora com o leque e, embaixo do balanço, a boca escura onde as pás passam
 * (fl-ship-wheel as leva para a popa, e as saias brancas das pontas escondem onde nascem e somem). A de lá só aparece
 * pela corcova acima do convés de cima.
 */
function PaddleBox({ v: { P, drum, line, pane, poly }, near }: { v: View; near: boolean }) {
  const { band, rim } = drum(BOX_X, BOX_Z, BOX_R, near ? 14 : -30, near ? 30 : -14)
  if (!near) {
    return (
      <g>
        {band.map((d, i) => d && <path key={i} d={d} fill={WHITE[i + 1]} />)}
        <path d={poly(rim(-14))} fill={WHITE[1]} />
      </g>
    )
  }
  const ray = (deg: number, r0: number, r1: number) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
    return line([[BOX_X + c * r0, 30.1, BOX_Z + s * r0], [BOX_X + c * r1, 30.1, BOX_Z + s * r1]])
  }
  const step = P([-8, 0, 0])
  return (
    <g>
      <path d={pane([BOX_X - 21, 30, 0.2], [BOX_X + 21, 30, 8.4])} fill="#1C2A32" />
      <g className="fl-ship-wheel" style={vars({ '--dx': `${num(step[0])}px`, '--dy': `${num(step[1])}px` })}>
        <path d={[-16, -8, 0, 8, 16].map((x) => line([[BOX_X + x + 1.5, 30, 1], [BOX_X + x - 1.5, 30, 7.6]])).join('')} stroke="#8A6A48" strokeWidth={2.2} />
      </g>
      <path d={pane([BOX_X - 25, 30, 0.2], [BOX_X - 13, 30, 8.4]) + pane([BOX_X + 13, 30, 0.2], [BOX_X + 21.5, 30, 8.4])} fill={WHITE[2]} />
      {band.map((d, i) => d && <path key={i} d={d} fill={WHITE[i + 1]} />)}
      <path d={poly(rim(30))} fill={WHITE[1]} />
      <path d={line(rim(30.1, 18.6))} stroke="#C9A24B" strokeWidth={1.3} fill="none" />
      <path d={[22, 39, 56, 73, 90, 107, 124, 141, 158].map((deg) => ray(deg, 9, 16)).join('')} stroke="#566878" strokeWidth={1.8} />
      <path d={poly(rim(30.1, 6.5))} fill="#D6AE52" />
      <path d={line([[BOX_X - 21, 30.1, BOX_Z], [BOX_X + 21, 30.1, BOX_Z]])} stroke="#C9A24B" strokeWidth={1} />
    </g>
  )
}

function Funnel({ v: { line, tube } }: { v: View }) {
  const body = tube(funnel(0), funnel(1), 5.6, 5.2)
  const cap = tube(funnel(0.8), funnel(1), 5.3, 5.2)
  return (
    <g>
      <path d={[[-13, 14], [-13, -14], [16, 12], [16, -12]].map(([x, y]) => line([funnel(0.7), [x, y, UP]])).join('')} stroke="#5E6874" strokeWidth={0.5} opacity={0.7} />
      <path d={body.base + body.strip(0, 1)} fill="#E8D49E" />
      <path d={body.strip(0, 0.3)} fill="#F8ECC6" />
      <path d={body.strip(0.66, 1)} fill="#BFA872" />
      <path d={tube(funnel(0.68), funnel(0.74), 5.4, 5.3).strip(0, 1)} fill="#B0362A" />
      <path d={cap.strip(0, 1) + cap.mouth} fill="#1E2024" />
      <path d={cap.strip(0, 0.26)} fill="#4A4E56" />
      <path d={tube(funnel(0.985), funnel(1), 4, 4).mouth} fill="#08090A" />
    </g>
  )
}

// Embandeiramento em arco da primavera: do pau da proa aos topes dos dois mastros e ao pau da popa, com a barriga do cabo.
const DRESS: V3[] = [BOW_STAFF, FORE[1], AFT[1], [STERN_STAFF, 0, 40]]
const DRESS_AT = DRESS.slice(1).flatMap(([x1, , z1], k) => {
  const [x0, , z0] = DRESS[k]
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 9)
  return Array.from({ length: n }, (_, i): V3 => {
    const t = (i + 0.5) / n
    return [x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t - Math.sin(Math.PI * t) * 3]
  })
})

/* -------------------------------------------------------------- Barco -------------------------------------------------------------- */

const FLANK = HULL.slice(0, 33)

function Vessel({ v, s }: { v: View; s: Season }) {
  const { side, P, dot, line, pane, top } = v
  const winter = s === 3
  // Neve pisada no tabuado: um tom abaixo do branco do casco, para o convés não sumir nele.
  const wood = winter ? '#E4EBF4' : '#C8A474'
  const roof = winter ? SNOW : '#ECEEF0'
  const crowd = SPOTS.slice(0, CROWD[s]).map(([x, y, up]): (typeof SPOTS)[number] => [x, y * side, up]).sort((a, b) => a[0] + a[1] - b[0] - b[1])
  const staff = P([STERN_STAFF, 0, 35])
  return (
    <g>
      {/* Casco: a faixa escura da linha d'água, o costado branco, o friso e o convés com os balanços das caixas. */}
      <Solid v={v} plan={HULL} z0={0} z1={2.6} c={['', '#2C3E44', '#1E2C32', '#141E24']} />
      <Solid v={v} plan={HULL} z0={2.6} z1={DECK} c={['', WHITE[1], WHITE[2], WHITE[3]]} />
      <path d={line(FLANK.map(([x, y]): V3 => [x, y, DECK(x) - 3]))} stroke="#B48E52" strokeWidth={0.8} fill="none" />
      <Solid v={v} plan={MAIN} z0={(x) => DECK(x) - 1.8} z1={DECK} c={[wood, WHITE[1], WHITE[2], WHITE[3]]} />
      {winter && <path d={top(plan(72, 122, (x) => Math.min(3.5, beam(x) - 2), 6), DECK)} fill="#B89A72" />}
      {/* Proa: a borda falsa do lado de lá vista por dentro, a escotilha e o cabrestante. */}
      <Solid v={v} plan={HULL} z0={DECK} z1={BULWARK} c={['', WHITE[1], WHITE[2], WHITE[3]]} back />
      <Solid v={v} plan={box(80, 92, -4.5, 4.5)} z0={DECK(86)} z1={DECK(86) + 1.6} c={[roof, '#E4E6E4', '#C4CCD4', '#9CAABA']} />
      <Solid v={v} plan={box(108, 113, -3, 3)} z0={DECK(110)} z1={DECK(110) + 3} c={['#5A626A', '#4A525A', '#3A4048', '#2A3038']} />

      <PaddleBox v={v} near={false} />
      {/* Salão do convés principal: as vidraças do lado e as da frente, com o céu no alto do vidro. */}
      <Solid v={v} plan={SALOON} z0={DECK} z1={23.5} c={WHITE} />
      <path d={sidePanes(v, SALOON_BAYS.map(([a, b]): Pt => [a - 1, b + 1]), saloonHw, 13.6, 21.4)} fill="#8A6844" />
      <path d={saloonGlass(v)} fill="#2C4052" />
      <path d={sidePanes(v, SALOON_BAYS, saloonHw, 18.6, 20.5)} fill="#7FA6C2" opacity={0.55} />

      {/* Bandeira suíça no pau da popa, voando para trás. */}
      <path d={line([[STERN_STAFF, 0, DECK(STERN_STAFF)], [STERN_STAFF, 0, 41]])} stroke="#D8DADC" strokeWidth={0.9} />
      <g className="fl-ship-flag" style={vars({ transformOrigin: `${num(staff[0])}px ${num(staff[1])}px` })}>
        <path d={pane([STERN_STAFF, 0, 30], [STERN_STAFF - 12, 0, 40])} fill="#D52B1E" />
        <path d={pane([STERN_STAFF - 2.6, 0, 34], [STERN_STAFF - 9.4, 0, 36]) + pane([STERN_STAFF - 5, 0, 31.6], [STERN_STAFF - 7, 0, 38.4])} fill="#FFFFFF" />
      </g>

      {/* Convés de cima: a laje, o guarda-corpo de lá, os bancos e a sombra do toldo no tabuado. */}
      <path d={[74, 66].map((x) => line([[x, beam(x) + 2, DECK(x)], [x, beam(x) + 2, 23.5]])).join('')} stroke={WHITE[2]} strokeWidth={0.9} />
      <Solid v={v} plan={UPPER} z0={23.5} z1={UP} c={[wood, WHITE[1], WHITE[2], WHITE[3]]} />
      {winter && <path d={top(plan(-110, 70, () => 3.5, 2), UP)} fill="#B89A72" />}
      <path d={rail(v, [...UPPER.slice(25), UPPER[0]], UP, 5)} stroke="#E4E8EC" strokeWidth={0.7} fill="none" />
      {!winter && <path d={top(box(-110, -38, -16, 4), UP)} fill="#3A2A1A" opacity={0.28} />}
      <path d={[46, 56, 66].map((x) => line([[x, -11, UP + 2.2], [x, -2, UP + 2.2]]) + line([[x, 2, UP + 2.2], [x, 11, UP + 2.2]])).join('') + [-8, 8].map((y) => line([[-108, y, UP + 2.2], [-50, y, UP + 2.2]])).join('')} stroke={winter ? SNOW : '#8A6238'} strokeWidth={1.8} />
      <path d={line(AFT)} stroke="#B98F56" strokeWidth={1.3} />
      <Folk v={v} list={crowd.filter(([x]) => x < -40)} s={s} />

      {/* Toldo da popa nos seus pés (no inverno, só a armação), a casinha da escada, a chaminé. */}
      <path d={[-114, -90, -66, -42].map((x) => [-15, 15].map((y) => line([[x, y, UP], [x, y, 36]])).join('')).join('')} stroke="#D0D4D8" strokeWidth={0.8} />
      {winter
        ? <path d={line([[-114, -15, 36], [-114, 15, 36], [-42, 15, 36], [-42, -15, 36], [-114, -15, 36]]) + line([[-114, 0, 36], [-42, 0, 36]])} stroke="#D0D4D8" strokeWidth={0.8} fill="none" />
        : <Solid v={v} plan={AWNING} z0={35} z1={36.4} c={['#F6F2E6', '#E9E3D2', '#CFCBC2', '#B4B6BA']} />}
      {!winter && <path d={line([[-114, 0, 36.5], [-42, 0, 36.5]])} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.7} />}
      <Solid v={v} plan={HOUSE} z0={UP} z1={33.5} c={[roof, WHITE[1], WHITE[2], WHITE[3]]} />
      <Funnel v={v} />

      {/* Ponte: a asa de lá, a casa do leme com o teto em balanço, a caixa da roda de cá e a asa que se apoia nela. */}
      <Solid v={v} plan={box(25, 31, -30, -6.5)} z0={30} z1={31} c={[wood, WHITE[1], WHITE[2], WHITE[3]]} />
      <path d={dot(wing(-1), 1.1)} fill={side > 0 ? '#C8322A' : '#2E9A5A'} />
      <Solid v={v} plan={WHEELHOUSE} z0={UP} z1={36} c={WHITE} />
      <path d={cabinGlass(v)} fill="#2C4052" />
      <Solid v={v} plan={box(20.5, 38, -8, 8)} z0={36} z1={37.2} c={[roof, '#E4E6E4', '#C4CCD4', '#9CAABA']} />
      <PaddleBox v={v} near />
      <Solid v={v} plan={box(25, 31, 6.5, 30)} z0={30} z1={31} c={[wood, WHITE[1], WHITE[2], WHITE[3]]} />
      <path d={rail(v, [[31, 6.5], [31, 30], [25, 30]], 31, 4)} stroke="#E4E8EC" strokeWidth={0.7} fill="none" />
      <path d={dot(wing(1), 1.1)} fill={side > 0 ? '#2E9A5A' : '#C8322A'} />

      {/* Gente da proa, o guarda-corpo de cá, a borda falsa de cá por fora e o mastro de vante com a verga e os estais. */}
      <Folk v={v} list={crowd.filter(([x]) => x >= -40)} s={s} />
      <path d={rail(v, UPPER.slice(0, 26), UP, 5)} stroke="#F4F6F8" strokeWidth={0.8} fill="none" />
      <Solid v={v} plan={HULL} z0={DECK} z1={BULWARK} c={['', WHITE[1], WHITE[2], WHITE[3]]} />
      <path d={line([FORE[1], [129, 0, BULWARK(129)]]) + line([FORE[1], [70, 12, UP]]) + line([FORE[1], [70, -12, UP]]) + line([AFT[1], [-90, 14, UP]]) + line([AFT[1], [-90, -14, UP]])} stroke="#5E6874" strokeWidth={0.5} opacity={0.7} />
      <path d={line(FORE) + line([[93, -7, 62], [93, 7, 62]])} stroke="#B98F56" strokeWidth={1.5} />
      <path d={line([[127, 0, BULWARK(127)], BOW_STAFF])} stroke="#D8DADC" strokeWidth={0.8} />
      <path d={pane([127, 0, BOW_STAFF[2] - 5], [121, 0, BOW_STAFF[2]])} fill="#F2C81E" />
      {s === 0 && (
        <g>
          <path d={line(DRESS)} stroke="#6A7480" strokeWidth={0.4} fill="none" opacity={0.7} />
          {SIGNALS.map((fill, k) => (
            <path key={fill} d={DRESS_AT.filter((_, i) => i % 5 === k).map((at) => `M${pt(P(at))}h3l-1.5 4Z`).join('')} fill={fill} />
          ))}
        </g>
      )}
    </g>
  )
}

/* ------------------------------------------------------------- Percurso ------------------------------------------------------------- */

const scaleAt = (y: number) => (y - VANISH[1]) / (NEAR[1] - VANISH[1])
// O modelo é medido um pouco menor que o barco na cena: SIZE acerta o comprimento contra o galpão do cais e o trem.
const SIZE = 1.3
/*
 * O caminho em amostras: o ponto, a escala dele, o rumo (para o eixo do casco cair sobre o caminho na tela) e a
 * distância já andada sobre a água, onde um passo para o fundo encolhe com o quadrado da escala e um de lado, com ela.
 */
const TRACE = Array.from({ length: (SHIP_PATH.length - 1) / 3 }, (_, i) => SHIP_PATH.slice(i * 3, i * 3 + 4))
  .flatMap((c, i, all) => Array.from({ length: i === all.length - 1 ? 81 : 80 }, (_, j) => ({ p: at(c, j / 80), c, t: j / 80 })))
  .map(({ p: [x, y], c, t }) => {
    const { tx, ty } = frame(c, t)
    return { x, y, k: scaleAt(y), phi: Math.atan2(SE * tx, ty), d: 0 }
  })
TRACE.slice(1).forEach((b, i) => {
  const a = TRACE[i]
  b.d = a.d + Math.hypot((b.x - a.x) / b.k, (b.y - a.y) / (SE * b.k ** 2))
})
const LENGTH = TRACE[TRACE.length - 1].d
// Onde o barco está na fração u da travessia, a velocidade constante; antes da largada, o caminho segue reto para trás.
function course(u: number) {
  const i = Math.max(1, TRACE.findIndex(({ d }) => d >= Math.min(1, u) * LENGTH))
  const [a, b] = [TRACE[i - 1], TRACE[i]]
  const f = (u * LENGTH - a.d) / (b.d - a.d)
  const mix = (key: 'x' | 'y' | 'k' | 'phi') => a[key] + (b[key] - a[key]) * f
  return { x: mix('x'), y: mix('y'), k: mix('k'), phi: mix('phi') }
}
function pose(u: number) {
  const { x, y, k } = course(u)
  const size = (k * SIZE).toFixed(4)
  return `matrix(${size}, 0, 0, ${size}, ${num(x)}, ${num(y)})`
}
const RUN = SHIP_RUN_S / SHIP_LOOP_S
const STEPS = 70
const COURSE = [
  ...Array.from({ length: STEPS + 1 }, (_, i) => ({ offset: (i / STEPS) * RUN, transform: pose(i / STEPS), opacity: 1 })),
  { offset: RUN, transform: pose(1), opacity: 0 },
  { offset: 1, transform: pose(1), opacity: 0 },
]
// Em quantos passos o casco vira ao longo da travessia: cerca de dez por segundo, meio grau cada um na curva.
const TURNS = 700

/*
 * Percurso do vapor, o mesmo para o barco e para as luzes da noite. A animação fica presa ao início da linha do tempo,
 * para as duas camadas andarem juntas mesmo montadas em horas diferentes, e o desenho lê dela em que passo está. Com
 * movimento reduzido o barco fica parado no meio do lago.
 */
function Run({ children }: { children: (v: View, u: number) => ReactNode }) {
  const ref = useRef<SVGGElement>(null)
  const [step, setStep] = useState(TURNS / 2)
  useEffect(() => {
    const g = ref.current
    if (g == null || STILL) return
    const anim = g.animate(COURSE, { duration: SHIP_LOOP_S * 1000, iterations: Infinity })
    anim.startTime = 0
    let raf = 0
    const follow = () => {
      const u = ((Number(anim.currentTime ?? 0) / 1000) % SHIP_LOOP_S) / SHIP_RUN_S
      setStep(Math.round(Math.min(1, u) * TURNS))
      raf = requestAnimationFrame(follow)
    }
    follow()
    return () => {
      cancelAnimationFrame(raf)
      anim.cancel()
    }
  }, [])
  const u = step / TURNS
  const v = useMemo(() => view(course(u).phi), [u])
  return <g ref={ref} transform={pose(0.5)} opacity={STILL ? 1 : 0}>{children(v, u)}</g>
}

/* --------------------------------------------------------------- Água --------------------------------------------------------------- */

/*
 * Desenho na água no passo u do percurso. Da popa para trás os pontos saem do caminho já feito (wake), trazidos para o
 * sistema do barco, que é onde o grupo é desenhado.
 */
// Bigode da proa de um lado, e a espuma que a roda joga para trás.
const TAIL = -360
const CREST_AT = Array.from({ length: 7 }, (_, i) => i)
function onWater(v: View, u: number) {
  const { side, P, SHADOW, line, poly } = v
  const here = course(u)
  const wake = (x: number, y: number): Pt => {
    if (x >= 0) return P([x, y, 0])
    const [there, k] = [course(u + (x * SIZE) / LENGTH), here.k * SIZE]
    // De um lado e de outro do caminho, no rumo que o barco tinha ali.
    const [dx, dy] = [-Math.cos(there.phi) * y * side, Math.sin(there.phi) * y * side * SE]
    return [(there.x - here.x) / k + (dx * there.k) / here.k, (there.y - here.y) / k + (dy * there.k) / here.k]
  }
  const wakeLine = (pts: Pt[]) => `M${pts.map(([x, y]) => pt(wake(x, y))).join('L')}`
  // Faixa na água de x0, junto ao barco, até TAIL, entre duas bordas (y em x0, y em TAIL) que abrem e tremem com o ruído.
  const streak = (x0: number, a: Pt, b: Pt, seed: number) => {
    const edge = ([y0, y1]: Pt, k: number) => Array.from({ length: 13 }, (_, i): Pt => [x0 + ((TAIL - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12 + (noise(seed + k + i) - 0.5) * 9 * Math.min(1, i / 3)])
    return `${wakeLine([...edge(a, 0), ...edge(b, 40).reverse()])}Z`
  }
  const [ax, ay] = P([1, 0, 0])
  const axis = (Math.atan2(ay, ax) * 180) / Math.PI
  return {
    far: wake(TAIL, 0),
    shadow: (pl: Pt[], z: number) => poly(pl.map(([x, y]): V3 => [x + SHADOW[0] * z, y + SHADOW[1] * z, 0])),
    bowWave: (k: number) => poly([[133, 0, 0], [116, k * 15, 0], [96, k * 23, 0], [78, k * 26, 0], [84, k * beam(84), 0], [100, k * beam(100), 0], [116, k * beam(116), 0]]),
    churn: (k: number) => blob(P([BOX_X - 14, k * 35, 0]), 34, 8, 9930 + k, 0.5, axis) + blob(P([BOX_X - 44, k * 37, 0]), 22, 6, 9933 + k, 0.5, axis),
    // As duas faixas de espuma das rodas, o miolo revolto atrás da popa e os braços do V, que nascem na proa.
    wash: [1, -1].map((k) => streak(20, [k * 30, k * 66], [k * 17, k * 30], 9700 + k)).join(''),
    core: streak(-110, [9, 30], [-9, -30], 9720),
    arms: [1, -1].map((k) => streak(122, [k * 5, k * 176], [k * 2, k * 160], 9740 + k)).join(''),
    crests: [1, -1].flatMap((k) => CREST_AT.map((i) => wakeLine([[30 - i * 62, k * (36 + i * 20)], [14 - i * 62, k * (30 + i * 18)]]))).join(''),
    mirror: poly([...FLANK.map(([x, y]): V3 => [x, y, 0]), ...[...FLANK].reverse().map(([x, y]): V3 => [x, y, -0.85 * DECK(x)])]),
    ripples: (zs: number[]) => zs.map((z) => line(FLANK.map(([x, y]): V3 => [x, y, z]))).join(''),
  }
}
const FOAM = Array.from({ length: 6 }, (_, i) => ({ k: i % 2 ? 1 : -1, lag: i * 0.7, r: 5 + noise(i + 9960) * 3 }))
const PUFFS = Array.from({ length: 7 }, (_, i) => ({ lag: i * 0.9, r: 4.4 + noise(i + 9950) * 2.4, seed: 9980 + i * 20 }))

/*
 * Luzes do vapor para a camada place-night (Night.tsx): só o que acende, no mesmo percurso e na mesma projeção do
 * barco. As vidraças do salão e das casas, o clarão delas no costado, as lanternas de navegação e o reflexo curto e
 * quebrado na água do lado de cá.
 */
export function ShipLights() {
  return (
    <Run>
      {(v, u) => {
        const { side, dot, line } = v
        const glow = (at: V3, r: number, fill: string) => (
          <>
            <path d={dot(at, r * 4)} fill={fill} opacity={0.22} />
            <path d={dot(at, r)} fill={fill} />
          </>
        )
        const [near, far] = side > 0 ? ['#4CF08A', '#FF5040'] : ['#FF5040', '#4CF08A']
        return (
          <>
            <path d={sidePanes(v, SALOON_BAYS, beam, -13, -4)} fill="#FFC870" opacity={0.22} />
            <path d={onWater(v, u).ripples([-6, -9.5])} stroke="#0A2030" strokeWidth={1.2} strokeDasharray="7 5 12 4" fill="none" opacity={0.5} />
            <path d={saloonGlass(v)} stroke="#FFC870" strokeWidth={3} opacity={0.16} />
            <path d={saloonGlass(v)} fill="#FFDC96" />
            <path d={cabinGlass(v)} fill="#FFDC96" opacity={0.75} />
            {glow(wing(1), 1.2, near)}
            {glow(wing(-1), 1.2, far)}
            {WHITES.map((at, i) => <g key={i}>{glow(at, 1.1, '#FFF6D8')}</g>)}
            <path d={line([[28, 30, -3], [28, 30, -16]])} stroke={near} strokeWidth={1.4} strokeDasharray="3 2" opacity={0.45} />
          </>
        )
      }}
    </Run>
  )
}

// Motonave da linha de Isleten, longe, junto à margem de lá: de lado, pequena demais para mais que casco, salão e esteira.
function Launch({ s }: { s: Season }) {
  return (
    <g className="fl-lake-cross" style={vars({ '--from': '470px 386px', '--to': '1340px 392px', animationDuration: '96s', animationDelay: '-30s' })}>
      <g className="fl-lake-bob">
        <path d="M-7 0.4l-14 1.2v0.5l14 -0.8Z" fill="#FFFFFF" opacity={0.4} />
        <path d="M-6 -1h11.6q1.4 0 2 -0.6q-0.4 1.6 -2 1.6h-11Z" fill="#F4F4F0" />
        <path d="M-4.8 -1v-1.4h7.4l0.8 1.4Z" fill={s === 3 ? SNOW : '#E6EAEC'} />
        <path d="M-4.4 -1.9h6.6" stroke="#2E3E4A" strokeWidth={0.5} />
        <path d="M-5.8 -0.1h12.6" stroke="#2A4A8A" strokeWidth={0.3} />
      </g>
    </g>
  )
}

export function Ship({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <Launch s={s} />
      <Run>
        {(v, u) => {
          const { P, SHADOW, line } = v
          const { far, shadow, bowWave, churn, wash, core, arms, crests, mirror, ripples } = onWater(v, u)
          const [aft, drift, top0] = [P([-95, 0, 0]), P([-80, 0, 34]), P(funnel(1.03))]
          return (
            <>
              <linearGradient id={def.id('fl-ship-fade')} gradientUnits="userSpaceOnUse" x1={P([60, 0, 0])[0]} y1={P([60, 0, 0])[1]} x2={far[0]} y2={far[1]}>
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="0.25" stopColor="#F2FAFA" stopOpacity={0.62} />
                <stop offset="0.6" stopColor="#E4F2F2" stopOpacity={0.3} />
                <stop offset="1" stopColor="#E4F2F2" stopOpacity={0} />
              </linearGradient>
              {/* Esteira e a sombra do barco na água, do lado de lá. */}
              <g fill={def.url('fl-ship-fade')}>
                <path d={arms} opacity={0.32} />
                <path d={core} opacity={0.5} />
                <path d={wash} opacity={0.9} />
                <path d={crests} stroke={def.url('fl-ship-fade')} strokeWidth={1.3} fill="none" opacity={0.6} />
              </g>
              <g fill="#0A2634" stroke="#0A2634" opacity={0.3}>
                <path d={[0, 6, 12].map((z) => shadow(HULL, z)).join('') + [18, UP].map((z) => shadow(UPPER, z)).join('') + (s === 3 ? '' : shadow(AWNING, 36))} stroke="none" />
                <path d={line([[SHADOW[0] * UP, SHADOW[1] * UP, 0], [funnel(1)[0] + SHADOW[0] * 76, SHADOW[1] * 76, 0]])} strokeWidth={9} strokeLinecap="round" fill="none" />
              </g>
              {FOAM.map((f, i) => (
                <path key={i} className="fl-ship-wake" d={blob(P([BOX_X - 24, f.k * 30, 0]), f.r * 1.5, f.r * 0.7, 9940 + i)} fill="#FFFFFF" style={vars({ '--dx': `${num(aft[0])}px`, '--dy': `${num(aft[1])}px`, animationDelay: `${-f.lag}s` })} />
              ))}
              <path d={bowWave(-1) + churn(-1)} fill="#FFFFFF" opacity={0.8} />
              {/* Reflexo do costado de cá: curto, e quebrado pelas rugas do lago. */}
              <path d={mirror} fill="#FFFFFF" opacity={0.26} />
              <path d={ripples([-3, -6.5, -10])} stroke={PALETTE.lake[s]} strokeWidth={1.3} strokeDasharray="10 4 5 6 14 5" fill="none" opacity={0.8} />
              <Vessel v={v} s={s} />
              <path d={bowWave(1)} fill="#FFFFFF" opacity={0.9} className="fl-ship-churn" />
              <path d={churn(1)} fill="#FFFFFF" opacity={0.9} className="fl-ship-churn" style={vars({ animationDelay: '-0.25s' })} />
              {/* Fumaça: sobe da chaminé e fica para trás, na popa. */}
              <g style={vars({ '--dx': `${num(drift[0])}px`, '--dy': `${num(drift[1])}px` })}>
                {PUFFS.map((p, i) => (
                  <g key={i} className="fl-ship-smoke" style={vars({ animationDelay: `${-p.lag}s` })}>
                    <path d={blob(top0, p.r, p.r * 0.8, p.seed, 0.35)} fill={s === 3 ? '#C4C8CE' : '#DAD8D2'} />
                    <path d={blob([top0[0] - p.r * 0.25, top0[1] - p.r * 0.3], p.r * 0.6, p.r * 0.45, p.seed + 13, 0.3)} fill="#FFFFFF" opacity={0.5} />
                  </g>
                ))}
              </g>
            </>
          )
        }}
      </Run>
    </g>
  )
}
