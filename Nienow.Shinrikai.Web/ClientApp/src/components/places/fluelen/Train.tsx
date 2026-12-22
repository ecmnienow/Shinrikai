import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode, type Ref } from 'react'
import { noise, num, STILL } from '../../battle/art'
import { scale, track, TRACK_FAR, TRAIN_LOOP_S, Z, type Season } from './layout'
import { Coach, COACH, CoachLights, GAP, type CoachKind } from './Coaches'
import { FLAT, Flatcar, Re620, RE620, Re620Lights, Slider, SLIDER, TailLights, Tank, TANK, Timber, TIMBER } from './Freight'
import { PANO, Panorama, PanoLights, PhotoCar, PhotoLights, Re420, RE420, Re420Lights } from './Panorama'
import { Re460, RE460, Re460Lights } from './Re460'
import { Flirt, FlirtLights, TRAV_END, TRAV_MID, type TravKind } from './Traverso'
import { Balises, Lineside } from './Lineside'
import { DIR, GLOW, kit, type Kit } from './trainKit'
import { Paints } from './trainParts'

/**
 * Os trens da margem do Urnersee. Primeiro a InterRegio do Gotthard desce da estação de Flüelen para quem olha (Re 460
 * e seis carros EW IV); meia volta depois, outro trem sobe a margem de costas, rumo ao Gotthard: o Gotthard Panorama
 * Express, que só roda de abril a outubro, ou, no inverno, um cargueiro atrás de uma Re 6/6. Os dois nunca estão na
 * linha ao mesmo tempo. Por fim o Traverso, o trem cor de cobre da linha antiga do Gotthard, desce também para quem
 * olha. Cada um passa uma vez a cada volta de CYCLE_S.
 *
 * Perspectiva por módulos: cada veículo é cortado ao longo do comprimento em trechos de até MOD px de q (e um trecho
 * curto à frente da cabeceira, para os para-choques e o fole), cada um num <g> próprio com a sua animação (Web
 * Animations, geradas aqui porque as chaves vêm da perspectiva). Em cada chave o trecho vai para o seu ponto da linha,
 * com a altura na escala do meio dele e o comprimento esticado até a ponta de trás cair no lugar certo; como cada
 * trecho tem a sua escala, o trem cresce de verdade quando vem para a tela (a frente maior que a cauda) e os trechos
 * seguem emendados. A velocidade é constante na linha: lento ao longe, rápido perto.
 */
const MOD = 18
const CYCLE_S = 3 * TRAIN_LOOP_S
// Onde um trecho entra (atrás das casas da vila, já apagado) e onde o trecho de comprimento len saiu pelo pé do quadro.
const Q_IN = 1140
const qOut = (len: number) => -150 - len
const KEYS = 40

// lights é o mesmo veículo no escuro (TrainLights), só com o que acende.
type Vehicle = { len: number; nose: number; draw: (k: Kit, glow?: Ref<SVGGElement>) => ReactNode; lights?: (k: Kit) => ReactNode }
type Consist = { vehicles: Vehicle[]; speed: number; start: number; coming: boolean }

const IR_CARS: CoachKind[] = ['B', 'B', 'A', 'WR', 'B', 'B']
const TRAV_CARS: TravKind[] = ['head', 'first', 'pan', 'bike', 'mid', 'tail']

function consists(s: Season): Consist[] {
  const ir: Vehicle[] = [
    // O trecho da frente vai 30 px adiante da cabeceira para levar a luz dos faróis no lastro.
    { len: RE460, nose: -30, draw: (k, glow) => <Re460 k={k} s={s} glow={glow} />, lights: (k) => <Re460Lights k={k} /> },
    ...IR_CARS.map((kind, n): Vehicle => ({ len: COACH, nose: -GAP, draw: (k) => <Coach k={k} kind={kind} n={n} s={s} />, lights: (k) => <CoachLights k={k} kind={kind} n={n} /> })),
  ]
  // Do fim do trem (perto de quem olha) para a locomotiva.
  const back: Vehicle[] = s === 3
    ? [
        // O fim do trem vai 12 px além do vagão para levar o redemoinho de neve e o reflexo da lanterna.
        { len: FLAT, nose: -12, draw: (k) => <Flatcar k={k} n={0} s={s} tail />, lights: (k) => <TailLights k={k} /> },
        { len: TANK, nose: -GAP, draw: (k) => <Tank k={k} s={s} /> },
        { len: TIMBER, nose: -GAP, draw: (k) => <Timber k={k} n={0} s={s} /> },
        { len: SLIDER, nose: -GAP, draw: (k) => <Slider k={k} n={1} s={s} /> },
        { len: FLAT, nose: -GAP, draw: (k) => <Flatcar k={k} n={1} s={s} tail={false} /> },
        { len: SLIDER, nose: -GAP, draw: (k) => <Slider k={k} n={2} s={s} /> },
        { len: FLAT, nose: -GAP, draw: (k) => <Flatcar k={k} n={2} s={s} tail={false} /> },
        { len: RE620, nose: -GAP, draw: (k) => <Re620 k={k} s={s} />, lights: (k) => <Re620Lights k={k} /> },
      ]
    : [
        // O último carro vai 10 px além para levar no lastro o vermelho das lanternas, à noite.
        { len: PANO, nose: -10, draw: (k) => <Panorama k={k} n={0} s={s} tail />, lights: (k) => <PanoLights k={k} n={0} tail /> },
        { len: PANO, nose: -GAP, draw: (k) => <Panorama k={k} n={1} s={s} tail={false} />, lights: (k) => <PanoLights k={k} n={1} tail={false} /> },
        { len: PANO, nose: -GAP, draw: (k) => <PhotoCar k={k} s={s} />, lights: (k) => <PhotoLights k={k} /> },
        { len: PANO, nose: -GAP, draw: (k) => <Panorama k={k} n={2} s={s} tail={false} />, lights: (k) => <PanoLights k={k} n={2} tail={false} /> },
        { len: PANO, nose: -GAP, draw: (k) => <Panorama k={k} n={3} s={s} tail={false} />, lights: (k) => <PanoLights k={k} n={3} tail={false} /> },
        { len: RE420, nose: -GAP, draw: (k) => <Re420 k={k} s={s} />, lights: (k) => <Re420Lights k={k} /> },
      ]
  const trav = TRAV_CARS.map((kind, n): Vehicle => ({
    len: kind === 'head' || kind === 'tail' ? TRAV_END : TRAV_MID,
    nose: kind === 'head' ? -30 : -GAP,
    draw: (k, glow) => <Flirt k={k} kind={kind} n={n} s={s} glow={glow} />,
    lights: (k) => <FlirtLights k={k} kind={kind} n={n} />,
  }))
  return [
    { vehicles: ir, speed: 92, start: 0, coming: true },
    { vehicles: back, speed: s === 3 ? 56 : 64, start: TRAIN_LOOP_S, coming: false },
    { vehicles: trav, speed: 84, start: 2 * TRAIN_LOOP_S, coming: true },
  ]
}

// Um trecho: [lo, hi) do veículo v, a g px da ponta do trem voltada para quem olha.
type Module = { lo: number; hi: number; g: number; v: Vehicle; vi: number; total: number; c: Consist }

function modules(c: Consist) {
  const offs = c.vehicles.map((_, i) => c.vehicles.slice(0, i).reduce((sum, v) => sum + v.len + GAP, 0))
  const total = offs[offs.length - 1] + c.vehicles[c.vehicles.length - 1].len
  return c.vehicles.flatMap((v, vi) => {
    const n = Math.ceil(v.len / MOD)
    const cuts = [v.nose, ...Array.from({ length: n + 1 }, (_, i) => (v.len * i) / n)]
    return cuts.slice(1).map((hi, i): Module => ({ lo: cuts[i], hi, g: offs[vi] + cuts[i], v, vi, total, c }))
  })
}

// Matriz que leva o trecho de comprimento len com a ponta de cá em q: ponto da linha, altura na escala do meio dele e o
// comprimento esticado até a ponta de trás cair em q + len (o eixo vertical fica vertical).
function pose(q: number, len: number) {
  const [x, y] = track(q)
  const along = (Z * (scale(q) - scale(q + len))) / len
  const up = scale(q + len / 2)
  return `matrix(${along.toFixed(4)}, ${(((along - up) * DIR[1]) / DIR[0]).toFixed(4)}, 0, ${up.toFixed(4)}, ${num(x)}, ${num(y)})`
}
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const fade = (q: number) => clamp((TRACK_FAR - q) / 60)
// Halo dos faróis: fraco ao longe, cheio quando o trem chega perto.
const glowAt = (q: number, s: Season) => (GLOW[s] / 0.6) * (0.25 + 0.75 * clamp((900 - q) / 1000))

/*
 * Trajeto do trecho no ciclo: a InterRegio tem a frente em Q_IN no início e desce; o trem de costas começa com a
 * locomotiva já fora do quadro, embaixo, e sobe até sumir atrás da vila. Devolve as pontas (qa em ta, qb em tb).
 */
function run(m: Module) {
  const len = m.hi - m.lo
  const { speed: v, start, coming } = m.c
  const qa = coming ? Q_IN + m.g : qOut(m.total) - 20 + m.g
  const qb = coming ? qOut(len) : Q_IN + 60
  return { qa, qb, ta: start, tb: start + Math.abs(qa - qb) / v }
}

function keyframes(m: Module, frame: (q: number) => Keyframe): Keyframe[] {
  const { qa, qb, ta, tb } = run(m)
  const keys = Array.from({ length: KEYS + 1 }, (_, i): Keyframe => ({ ...frame(qa + ((qb - qa) * i) / KEYS), offset: (ta + ((tb - ta) * i) / KEYS) / CYCLE_S }))
  return [{ ...frame(qa), offset: 0, opacity: 0 }, ...keys, { ...frame(qb), offset: 1, opacity: 0 }]
}

// Quando cada trem que vem ocupa o ponto q da linha: da cabeceira passando até a cauda sair, mais 4 s.
function occupancy(list: Module[], q: number) {
  return list.filter((m) => m.c.coming && m.vi === 0 && m.lo === m.v.nose).map((m): [number, number] => {
    const { speed: v, start } = m.c
    return [start + (Q_IN - q) / v, start + (Q_IN + m.total - q) / v + 4]
  })
}

// Trechos do veículo da frente de um trem que vem: levam o halo dos faróis e a luz no lastro.
const isHead = (m: Module) => m.c.coming && m.vi === 0

// Rodas girando só nos trechos perto (q < SPIN_Q): ao longe o giro não se vê e só gasta quadros.
const SPIN_Q = 380
function qAt(m: Module, t: number) {
  const { qa, qb, ta, tb } = run(m)
  return t < ta || t > tb ? Infinity : qa + ((qb - qa) * (t - ta)) / (tb - ta)
}

// Parado: a InterRegio fica inteira de pé na margem, com a frente em STILL_Q; os outros trens não aparecem.
const STILL_Q = 420

export function Train({ s }: { s: Season }) {
  const list = useMemo(() => consists(s).flatMap(modules), [s])
  const refs = useRef<(SVGGElement | null)[]>([])
  const glows = useRef<(SVGGElement | null)[]>([])
  const occupied = useMemo(() => (q: number) => occupancy(list, q), [list])
  useEffect(() => {
    if (STILL) {
      list.forEach((m, i) => {
        const g = refs.current[i]
        if (g == null || !m.c.coming) return
        g.setAttribute('transform', pose(STILL_Q + m.g, m.hi - m.lo))
        g.setAttribute('opacity', '1')
      })
      list.forEach((m, i) => glows.current[i]?.setAttribute('opacity', String(glowAt(STILL_Q + m.g, s))))
      return
    }
    const duration = CYCLE_S * 1000
    const anims = list.map((m, i) => refs.current[i]?.animate(keyframes(m, (q) => ({ transform: pose(q, m.hi - m.lo), opacity: fade(q) })), { duration, iterations: Infinity }))
    // Só os grupos que têm algo dentro: nos outros trechos do veículo o halo cai fora do recorte.
    list.forEach((m, i) => {
      const g = glows.current[i]
      if (g?.hasChildNodes()) anims.push(g.animate(keyframes(m, (q) => ({ opacity: glowAt(q, s) })), { duration, iterations: Infinity }))
    })
    // Liga e desliga o giro pela variável --wheel, lida no CSS de .fl-train-wheel; só toca no estilo quando muda.
    const wheeled = list.map((_, i) => refs.current[i]?.querySelector('.fl-train-wheel') != null)
    const state = list.map(() => '')
    const timer = setInterval(() => {
      const t = ((Number(anims[0]?.currentTime) || 0) % duration) / 1000
      list.forEach((m, i) => {
        const on = wheeled[i] && qAt(m, t) < SPIN_Q ? 'running' : 'paused'
        if (on === state[i]) return
        state[i] = on
        refs.current[i]?.style.setProperty('--wheel', on)
      })
    }, 400)
    return () => {
      clearInterval(timer)
      anims.forEach((a) => a?.cancel())
    }
  }, [list, s])
  return (
    <g>
      <Paints />
      <Balises />
      {list.map((m, i) => ({ m, i })).sort((a, b) => b.m.g - a.m.g).map(({ m, i }) => (
        // O balanço da caixa (fl-train-bob) é o mesmo em todos os trechos de um veículo, para não abrir as emendas;
        // --spin vira o giro das rodas no trem que vai.
        <g key={i} ref={(g) => { refs.current[i] = g }} opacity={0} style={{ '--bob': `${(-noise(m.vi * 13 + (m.c.coming ? 0 : 7)) * 0.8).toFixed(2)}s`, '--spin': m.c.coming ? 'normal' : 'reverse' } as CSSProperties}>
          {m.v.draw(kit(m.lo, m.hi, m.lo), isHead(m) ? (g) => { glows.current[i] = g } : undefined)}
        </g>
      ))}
      <Lineside s={s} occupied={occupied} cycle={CYCLE_S} />
    </g>
  )
}

/*
 * Os trens de noite, na camada das luzes (a do dia some no escuro): os mesmos trechos com as mesmas chaves e o mesmo
 * ciclo de Train, montados junto com ele, então andam juntos e a troca de estação os pega no mesmo ponto. Cada trecho
 * desenha só o que acende (lights); os que ficam vazios nem ganham animação.
 */
export function TrainLights({ s }: { s: Season }) {
  const list = useMemo(() => consists(s).flatMap(modules), [s])
  const refs = useRef<(SVGGElement | null)[]>([])
  useEffect(() => {
    const lit = list.map((m, i) => ({ m, g: refs.current[i] })).filter(({ g }) => g?.querySelector('path, circle') != null)
    if (STILL) {
      lit.filter(({ m }) => m.c.coming).forEach(({ m, g }) => {
        g?.setAttribute('transform', pose(STILL_Q + m.g, m.hi - m.lo))
        g?.setAttribute('opacity', '1')
      })
      return
    }
    const anims = lit.map(({ m, g }) => g?.animate(keyframes(m, (q) => ({ transform: pose(q, m.hi - m.lo), opacity: fade(q) })), { duration: CYCLE_S * 1000, iterations: Infinity }))
    return () => anims.forEach((a) => a?.cancel())
  }, [list])
  return (
    <g>
      {list.map((m, i) => ({ m, i })).sort((a, b) => b.m.g - a.m.g).map(({ m, i }) => (
        <g key={i} ref={(g) => { refs.current[i] = g }} opacity={0}>
          {m.v.lights?.(kit(m.lo, m.hi, m.lo))}
        </g>
      ))}
    </g>
  )
}
