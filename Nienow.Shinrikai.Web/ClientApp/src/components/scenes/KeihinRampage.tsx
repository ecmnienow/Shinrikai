import { useContext, useRef, type ReactNode } from 'react'
import { blob, noise, num, samples, STILL, type Pt } from '../battle/art'
import { ClockContext, FRONT_LIMB, GAIT_SWING, GaitContext, HIND_LIMB } from '../monsters/Dragon'

/**
 * O dragão cibernético pisoteando Keihin enquanto passa: os tambores de 200 L largados no cais (um palete com dois de
 * óleo, um de produto químico e um de combustível, que pega fogo) amassam no instante em que a pata da frente pousa
 * sobre eles, e cada passo espirra água do concreto molhado. Os tambores correm com o chão numa esteira presa ao relógio
 * da passada (useBelt) e, esmagados, seguem esmagados até sair do quadro.
 */
const W = 680
// Folga fora do quadro, dos dois lados, para o objeto dar a volta sem ser visto.
const MARGIN = 50
const SPAN = W + 2 * MARGIN
// Onde as garras tocam (a linha do chão do Dragon).
const GROUND = 310
// O Dragon desenha o corpo 24 px à esquerda.
const SHIFT = -24
// Gravidade em px/s², na escala do cenário: a cerca de 2 m tem 38 px, então 1 px ≈ 5 cm.
const G = 196

const mod = (a: number, b: number) => ((a % b) + b) % b
// Centro dos dedos de uma pata, em repouso, no mundo.
const toes = (limb: typeof FRONT_LIMB) => (limb.rest[3][0] + limb.digits[2][1][0]) / 2 + SHIFT

/** Laço de animação: rodando (live), com duração e início em segundos do documento, ou parado na fração f. */
type Ride = { live: boolean; dur: number; begin: number; f: number }
type Key = [number, string]

// Atributo ao longo do laço (keys de 0 a 1, em ordem); parado, vale o trecho em que o laço está.
function Track({ attr, keys, ride, type }: { attr: string; keys: Key[]; ride: Ride; type?: string }) {
  if (!ride.live) return null
  const props = { attributeName: attr, values: keys.map((k) => k[1]).join(';'), keyTimes: keys.map((k) => k[0].toFixed(4)).join(';'), dur: `${ride.dur.toFixed(3)}s`, begin: `${ride.begin.toFixed(3)}s`, repeatCount: 'indefinite' }
  return type ? <animateTransform {...props} type={type} /> : <animate {...props} />
}
const still = (keys: Key[], f: number) => keys.filter(([t]) => t <= f).pop()?.[1] ?? keys[0][1]
// Keys a partir da fração h do golpe, com marks em segundos depois (ou antes) dele: antes, o primeiro valor; depois, o
// último.
const after = (h: number, dur: number, marks: [number, string][]): Key[] =>
  [[0, marks[0][1]] as Key, ...marks.map(([s, v]): Key => [Math.min(1, Math.max(0, h + s / dur)), v]), [1, marks[marks.length - 1][1]] as Key]
    .reduce<Key[]>((kept, k) => (k[0] > kept[kept.length - 1][0] + 1e-4 ? [...kept, k] : kept), [[0, marks[0][1]]])
// Aparece de a até b segundos depois do golpe.
const between = (h: number, dur: number, a: number, b = Infinity, fade = 0.04) => after(h, dur, [[0, '0'], [a, '0'], [a + fade, '1'], [b, '1'], [b + fade, '0']])

function Show({ keys, ride, children }: { keys: Key[]; ride: Ride; children: ReactNode }) {
  return <g opacity={still(keys, ride.f)}><Track attr="opacity" keys={keys} ride={ride} />{children}</g>
}
function Move({ keys, ride, type = 'translate', children }: { keys: Key[]; ride: Ride; type?: string; children: ReactNode }) {
  return <g transform={`${type}(${still(keys, ride.f)})`}><Track attr="transform" keys={keys} ride={ride} type={type} />{children}</g>
}

// Voo de um caco que sai a s do golpe com velocidade v (px/s, y para cima) e cai drop px até o chão, onde para.
const flight = (a: number, [vx, vy]: Pt, drop: number): [number, string][] => {
  const t = (vy + Math.sqrt(vy * vy + 2 * G * drop)) / G
  return samples(6).map((u) => [a + u * t, `${num(vx * u * t)} ${num(-vy * u * t + (G * (u * t) ** 2) / 2)}`])
}
// Caco voando do golpe; some ao tocar o chão, ou fica nele (stay).
function Bit({ ride, h, a = 0, v, drop, stay, children }: { ride: Ride; h: number; a?: number; v: Pt; drop: number; stay?: boolean; children: ReactNode }) {
  const path = flight(a, v, drop)
  const land = path[path.length - 1][0]
  return (
    <Show ride={ride} keys={between(h, ride.dur, a, stay ? Infinity : land, 0.02)}>
      <Move ride={ride} keys={after(h, ride.dur, [[0, '0 0'], ...path])}>{children}</Move>
    </Show>
  )
}

type Belt = { at: number; pace: number; length: number; q: number[]; hit: number[] }
/**
 * Esteira: objetos que correm com o chão num laço de m passos (step: o que o chão corre num período do relógio do
 * evento), para cada um ser destruído sempre no mesmo ponto do laço, num evento. q é onde cada um está no laço
 * (x = q - MARGIN) no instante at; hit, onde é destruído (Infinity: passa inteiro). Nascem alinhados ao evento em aim,
 * k eventos um depois do outro. Ao trocar de faixa ninguém salta: cada um segue de onde está, quem já foi destruído
 * continua destruído e o evento passa a ser o mais perto de aim que ainda está à frente.
 */
function useBelt(pace: number, period: number, event: number, ks: number[], aim: number) {
  const now = useContext(ClockContext).now
  const step = pace * period
  const m = step > 0 ? Math.ceil(SPAN / step) : 1
  const length = step > 0 ? m * step : SPAN
  const belt = useRef<Belt>(undefined)
  const was = belt.current
  if (was === undefined || was.pace !== pace || was.length !== length) {
    const q = was
      ? was.q.map((q) => Math.min(mod(q + was.pace * (now - was.at), was.length), length - 0.01))
      : ks.map((k) => mod((step > 0 ? mod(aim + MARGIN - pace * (event - now), step) : 2 * MARGIN) + k * (step || 150), length))
    const gap = (p: number) => Math.abs(p - MARGIN - aim)
    const hit = q.map((qi, i) => {
      if (step <= 0) return was?.hit[i] ?? Infinity
      const events = Array.from({ length: m }, (_, j) => mod(qi + pace * (event - now), step) + j * step)
      if (was !== undefined && qi >= was.hit[i]) return Math.max(...events.filter((p) => p <= qi))
      const ahead = was === undefined ? events : events.filter((p) => p > qi)
      return ahead.sort((a, b) => gap(a) - gap(b))[0] ?? Infinity
    })
    belt.current = { at: now, pace, length, q, hit }
  }
  const { at, q, hit } = belt.current as Belt
  const live = pace > 0 && !STILL
  return {
    length,
    rides: q.map((qi): Ride => ({ live, dur: length / Math.max(pace, 1e-6), begin: at - qi / Math.max(pace, 1e-6), f: mod(qi + pace * (now - at), length) / length })),
    hits: hit.map((p) => p / length),
  }
}

function Rider({ ride, length, crush, fuel, children }: { ride: Ride; length: number; crush?: number; fuel: boolean; children: ReactNode }) {
  return (
    <g data-sound={crush === undefined ? undefined : 'crush'} data-begin={crush} data-period={ride.dur} data-fuel={fuel}>
      <Move ride={ride} keys={[[0, `${-MARGIN} 0`], [1, `${num(length - MARGIN)} 0`]]}>{children}</Move>
    </g>
  )
}

// ——— Pisada ———

/** Respingo do concreto molhado quando a pata pousa em x (h: fração da passada): gotas e um anel que corre com o chão. */
function Splash({ ride, h, x, pace, size }: { ride: Ride; h: number; x: number; pace: number; size: number }) {
  return (
    <g transform={`translate(${num(x)} ${GROUND})`}>
      <Move ride={ride} keys={after(h, ride.dur, [[0, '0 0'], [0.5, `${num(pace * 0.5)} 0`]])}>
        <Show ride={ride} keys={after(h, ride.dur, [[0, '0'], [0.03, '0.55'], [0.5, '0']])}>
          <Move ride={ride} type="scale" keys={after(h, ride.dur, [[0, '0.35'], [0.5, '1']])}>
            <ellipse rx={18 * size} ry={2.4} fill="none" stroke="#9DB8CC" strokeWidth={0.6} />
          </Move>
        </Show>
        {Array.from({ length: 6 }, (_, k) => {
          const side = k % 2 ? 1 : -1
          return (
            <g key={k} transform={`translate(${num(side * (10 + noise(k + 4100) * 6) * size)} -0.5)`}>
              <Bit ride={ride} h={h} v={[side * (15 + noise(k + 4110) * 30), (22 + noise(k + 4120) * 26) * size]} drop={0.5}>
                <circle r={0.55 + noise(k + 4130) * 0.35} fill="#B9D2E2" opacity={0.8} />
              </Bit>
            </g>
          )
        })}
      </Move>
    </g>
  )
}

// ——— Tambores ———

/**
 * Tambor de aço de 200 L (ドラム缶) em pé, na escala do cenário: 12 x 17 px (58 x 88 cm), origem no centro da base. paint
 * é a tinta; spill e sheen, o que vaza e o brilho dele na água; mark, o rótulo (etiqueta branca ou o losango de
 * inflamável); fuel acende ao ser esmagado.
 */
type Load = { paint: string; spill: string; sheen: string; mark?: 'label' | 'flame'; rust?: boolean; fuel?: boolean }
const OIL: Load = { paint: '#1E232A', spill: '#0C0907', sheen: '#7A6AFF' }
const RUST: Load = { paint: '#5E2A18', spill: '#0C0907', sheen: '#3FF2FF', rust: true }
const CHEM: Load = { paint: '#1D4C96', spill: '#8EA060', sheen: '#E4F0A8', mark: 'label' }
const FUEL: Load = { paint: '#B0241A', spill: '#1A1208', sheen: '#FFB25A', mark: 'flame', fuel: true }
const DRUM_TOP = -17

function Body({ load }: { load: Load }) {
  return (
    <g stroke="#05070A" strokeWidth={0.45}>
      <rect x={-6} y={DRUM_TOP} width={12} height={17} fill={load.paint} />
      {load.rust && <path d="M-4 -16V-9M-1.5 -16.2V-12M3.5 -15.8V-6M1 -5V-1" stroke="#9A5228" strokeWidth={0.7} opacity={0.6} />}
      {load.mark === 'label' && <rect x={-3.4} y={-10.6} width={5} height={3.6} fill="#E8ECEF" strokeWidth={0.3} />}
      {load.mark === 'flame' && (
        <g strokeWidth={0.3}>
          <path d="M-1 -11.2L1.6 -8.6L-1 -6L-3.6 -8.6Z" fill="#F4F1E0" stroke="#7A0E08" />
          <path d="M-1 -7.1C-2.2 -7.6 -1.8 -8.8 -1 -10C-0.6 -9 0.2 -8.2 -1 -7.1Z" fill="#C8281E" stroke="none" />
        </g>
      )}
      <rect x={-6} y={DRUM_TOP} width={12} height={17} fill="url(#rampage-cyl)" stroke="none" />
      {/* Aros de rolagem, com a luz do sódio pegando em cima, e as bordas. */}
      <path d="M-6 -11.3H6M-6 -5.7H6M-6.2 -16.4H6.2M-6.2 -0.6H6.2" strokeWidth={0.7} />
      <path d="M-5 -11.9H2M-5 -6.3H2M-5 -16.9H2" stroke="#FFD9A0" strokeWidth={0.35} opacity={0.35} />
      <ellipse cy={DRUM_TOP} rx={6.2} ry={1.2} fill={load.paint} />
      <ellipse cy={DRUM_TOP} rx={6.2} ry={1.2} fill="#000000" opacity={0.3} stroke="none" />
      <circle cx={-3} cy={DRUM_TOP} r={0.6} fill="#8E98A2" strokeWidth={0.25} />
      <circle cx={3.2} cy={DRUM_TOP} r={0.9} fill="#8E98A2" strokeWidth={0.25} />
    </g>
  )
}

// O tambor achatado pela pata: aros dobrados para fora, a tampa arrancada.
const CRUSHED = 'M-9 0L-8.4 -3L-5.2 -4.4L-1.4 -3.4L2.4 -4.7L6.4 -3.6L8.8 -2.3L9.4 0Z'
function Crushed({ load }: { load: Load }) {
  return (
    <g stroke="#05070A" strokeWidth={0.45}>
      <path d={CRUSHED} fill={load.paint} />
      <path d={CRUSHED} fill="url(#rampage-cyl)" stroke="none" />
      <path d="M-5.2 -4.4L-4.4 -0.4M2.4 -4.7L1.6 -0.4M-8.4 -1.6H9" strokeWidth={0.4} />
      <path d="M-8 -3.1L-5.2 -4.4L-1.4 -3.4L2.4 -4.7L6.2 -3.6" fill="none" stroke="#FFD9A0" strokeWidth={0.3} opacity={0.35} />
    </g>
  )
}

const intact = (h: number, dur: number) => after(h, dur, [[0, '1'], [0.02, '0']])
const crushed = (h: number, dur: number) => after(h, dur, [[0, '0'], [0.02, '1']])
const FLAME = 'M-1.3 0C-1.7 -1.5 -0.6 -3 0 -5C0.4 -3.2 1.8 -1.8 1.3 0Z'

/**
 * Fogo do tambor de combustível: o aço da pata raspa no aço do tambor, a faísca acende o vapor e sobe uma bola de fogo;
 * o que vazou arde no chão por uns segundos, soltando fumaça preta, e fica a mancha queimada.
 */
function Fire({ ride, h }: { ride: Ride; h: number }) {
  const d = ride.dur
  return (
    <>
      <Show ride={ride} keys={after(h, d, [[0, '0'], [0.04, '0'], [0.1, '0.9'], [1.5, '0.5'], [5.5, '0']])}>
        <ellipse cy={0} rx={30} ry={6} fill="url(#rampage-glow)" />
      </Show>
      <Show ride={ride} keys={between(h, d, 0.15, 5, 0.8)}>
        {[-10, -6.5, -2, 1, 4.5, 8.5, 11].map((x, k) => (
          <g key={k} transform={`translate(${x} 0.4) rotate(${num((noise(k + 4750) - 0.5) * 24)}) scale(${num(0.9 + noise(k + 4755) * 0.5)} ${num(0.5 + noise(k + 4760) * 1.3)})`}>
            <g>
              {ride.live && <animateTransform attributeName="transform" type="scale" values="1 1;0.8 1.3;1.1 0.8;1 1" dur={`${num(0.3 + noise(k + 4770) * 0.2)}s`} repeatCount="indefinite" />}
              <path d={FLAME} transform="scale(1.4)" fill="#FF6A1A" opacity={0.9} />
              <path d={FLAME} transform="scale(0.8)" fill="#FFC45A" />
            </g>
          </g>
        ))}
      </Show>
      <Show ride={ride} keys={between(h, d, 0.5, 6, 1)}>
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} cx={-4 + k * 3} cy={-6} r={3} fill="#4A3C34" opacity={0}>
            {ride.live && <animate attributeName="cy" values="-6;-60" dur="3s" begin={`${-k * 0.75}s`} repeatCount="indefinite" />}
            {ride.live && <animate attributeName="r" values="2.5;13" dur="3s" begin={`${-k * 0.75}s`} repeatCount="indefinite" />}
            {ride.live && <animate attributeName="opacity" values="0;0.55;0" dur="3s" begin={`${-k * 0.75}s`} repeatCount="indefinite" />}
          </circle>
        ))}
      </Show>
      <Show ride={ride} keys={after(h, d, [[0, '0'], [0.04, '0'], [0.1, '1'], [0.55, '0.85'], [1.2, '0']])}>
        <Move ride={ride} keys={after(h, d, [[0, '0 -3'], [1.2, '0 -36']])}>
          <Move ride={ride} type="scale" keys={after(h, d, [[0, '0.3'], [0.35, '1.6'], [1.2, '2.2']])}>
            <circle r={17} fill="url(#rampage-glow)" />
            <path d={blob([0, 0], 11, 9, 4700, 0.5)} fill="#E8501A" />
            <path d={blob([-1, 1], 7.5, 6, 4710, 0.5)} fill="#FFA238" />
            <path d={blob([0, 2], 4, 3.4, 4720, 0.4)} fill="#FFF0B8" />
          </Move>
        </Move>
      </Show>
    </>
  )
}

/** Tambor em x, em pé na altura base: amassa sob a pata, a tampa salta, o que tinha dentro espirra e se espalha numa poça. */
function Drum({ ride, h, load, x = 0, base = GROUND, seed = 0 }: { ride: Ride; h: number; load: Load; x?: number; base?: number; seed?: number }) {
  const d = ride.dur
  const drop = GROUND - base
  return (
    <g transform={`translate(${x} ${base})`}>
      <Show ride={ride} keys={crushed(h, d)}>
        <g transform={`translate(0 ${drop})`}>
          <Move ride={ride} type="scale" keys={after(h, d, [[0, '0.2 1'], [1.6, '1 1']])}>
            <ellipse cy={0.4} rx={15} ry={1.8} fill={load.spill} opacity={0.9} />
            <path d="M-11 0.2H4M-4 1.1H10" stroke={load.sheen} strokeWidth={0.45} opacity={0.5} />
          </Move>
        </g>
      </Show>
      {/* Desce com a pata nos últimos instantes do passo e só então se rompe. */}
      <Show ride={ride} keys={intact(h, d)}>
        <Move ride={ride} type="scale" keys={after(h, d, [[-0.12, '1 1'], [0, '1.2 0.3']])}><Body load={load} /></Move>
      </Show>
      {/* Achatado, desce junto com o palete rachado até o chão. */}
      <Show ride={ride} keys={crushed(h, d)}>
        <g transform={`translate(0 ${drop})`}>
          <Crushed load={load} />
          {load.fuel && <Show ride={ride} keys={after(h, d, [[0, '0'], [0.3, '0'], [2, '0.75']])}><path d={CRUSHED} fill="#120C08" /></Show>}
        </g>
      </Show>
      <g transform="translate(0 -4.4)">
        <Bit ride={ride} h={h} v={[(noise(seed + 4800) - 0.5) * 50, 40 + noise(seed + 4810) * 12]} drop={4.4 + drop} stay>
          <ellipse rx={5.6} ry={1.1} fill={load.paint} stroke="#05070A" strokeWidth={0.4} />
        </Bit>
      </g>
      {Array.from({ length: 8 }, (_, k) => {
        const side = k % 2 ? 1 : -1
        return (
          <g key={k} transform={`translate(${side * 8} -2)`}>
            <Bit ride={ride} h={h} v={[side * (25 + noise(seed + k + 4820) * 45), 15 + noise(seed + k + 4830) * 25]} drop={2 + drop}>
              <circle r={0.6 + noise(seed + k + 4840) * 0.4} fill={load.spill} stroke={load.sheen} strokeWidth={0.2} strokeOpacity={0.6} />
            </Bit>
          </g>
        )
      })}
      {load.fuel && <Fire ride={ride} h={h} />}
    </g>
  )
}

/** Palete de madeira com dois tambores de óleo: a pata achata os dois e racha as tábuas. */
function Pallet({ ride, h }: { ride: Ride; h: number }) {
  const d = ride.dur
  const boards = (
    <g stroke="#05070A" strokeWidth={0.35}>
      {[-13.5, -1.5, 10.5].map((x) => <rect key={x} x={x} y={-1.9} width={3} height={1.9} fill="#4A3420" />)}
      <rect x={-15} y={-3} width={30} height={1.2} fill="#7A5A36" />
    </g>
  )
  return (
    <g>
      <Show ride={ride} keys={intact(h, d)}><g transform={`translate(0 ${GROUND})`}>{boards}</g></Show>
      <Show ride={ride} keys={crushed(h, d)}>
        <path d={`M-15 ${GROUND - 0.2}L-4 ${GROUND - 1.4}L-3 ${GROUND - 0.4}ZM2 ${GROUND - 0.3}L14 ${GROUND - 1.6}L15 ${GROUND - 0.4}Z`} fill="#6A4E30" stroke="#05070A" strokeWidth={0.35} />
      </Show>
      <Drum ride={ride} h={h} load={OIL} x={-7} base={GROUND - 3} seed={10} />
      <Drum ride={ride} h={h} load={RUST} x={7} base={GROUND - 3} seed={20} />
      {[-11, -5, 4, 12].map((x, k) => (
        <g key={k} transform={`translate(${x} ${GROUND - 2})`}>
          <Bit ride={ride} h={h} v={[(x > 0 ? 1 : -1) * (20 + noise(k + 4900) * 30), 20 + noise(k + 4910) * 15]} drop={2} stay>
            <rect x={-1.6} y={-0.4} width={3.2} height={0.8} fill="#8A6A44" transform={`rotate(${num((noise(k + 4920) - 0.5) * 80)})`} />
          </Bit>
        </g>
      ))}
    </g>
  )
}

/**
 * Destruição em Keihin, atrás do corpo (no cenário): speed é a velocidade do chão (0 parado).
 * Num svg interno, recortado no quadro do cenário, para o que entra e sai pelas bordas não aparecer fora dele.
 */
export function Rampage({ speed }: { speed: number }) {
  const clock = useContext(ClockContext)
  const live = speed > 0 && !STILL
  const { cycle, step: { push } } = useContext(GaitContext)
  const walk = live ? parseFloat(clock.run('walk', cycle)) : 0
  // O pé pousa à frente do repouso a metade do que o chão corre durante o apoio, menos o recuo do passo.
  const reach = ((1 - push) * speed * (1 - GAIT_SWING) * cycle) / 2
  const [front, hind] = [toes(FRONT_LIMB) - reach, toes(HIND_LIMB) - reach]
  // A pata da frente de cá pousa no começo da passada (GAIT_PHASES: 0,25 + 0,75 de apoio), a de trás um quarto depois.
  const belt = useBelt(speed, cycle, walk, [2, 9, 16], front)
  const step: Ride = { live, dur: cycle, begin: walk, f: clock.phase('walk') }
  return (
    // data-sound: o relógio da passada e o instante de cada esmagamento, para a sonoplastia do dragão cibernético.
    <svg overflow="hidden" data-sound={live ? 'walk' : undefined} data-begin={walk} data-period={cycle}>
      <defs>
        <linearGradient id="rampage-cyl">
          <stop offset="0" stopColor="#000000" stopOpacity={0.55} />
          <stop offset=".28" stopColor="#FFFFFF" stopOpacity={0.16} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.6} />
        </linearGradient>
        <radialGradient id="rampage-glow">
          <stop offset="0" stopColor="#FFB040" stopOpacity={0.75} />
          <stop offset="1" stopColor="#FF5A1A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g clipPath="url(#keihin-frame)">
        {belt.rides.map((ride, i) => (
          <Rider key={i} ride={ride} length={belt.length} crush={live && isFinite(belt.hits[i]) ? ride.begin + belt.hits[i] * ride.dur : undefined} fuel={i === 2}>
            {i === 0 && <Pallet ride={ride} h={belt.hits[i]} />}
            {i === 1 && <Drum ride={ride} h={belt.hits[i]} load={CHEM} seed={30} />}
            {i === 2 && <Drum ride={ride} h={belt.hits[i]} load={FUEL} seed={40} />}
          </Rider>
        ))}
        {live && (
          <>
            <Splash ride={step} h={0} x={front} pace={speed} size={1} />
            <Splash ride={step} h={0.25} x={hind} pace={speed} size={1.25} />
          </>
        )}
      </g>
    </svg>
  )
}
