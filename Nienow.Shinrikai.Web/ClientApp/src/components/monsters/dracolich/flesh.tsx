import { createContext, useContext, type ReactNode } from 'react'
import { add, angleOf, at, blob, Censored, frame, noise, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { lerp, Ossa, turn, type Art } from '../parts/Skeleton'
import { Loop, MOVES, spray } from './Loop'

/**
 * A carne do dracolich: as cores, os degradês e as peças de que toda ferida é feita (músculo em feixes, a borda da pele
 * com a gordura, tendões esticados, coágulo, sangue, gosma, tripa, larvas). Censurado (Censored), nada disto aparece.
 */
export const BONE = '#CFC5A6'
export const BONE_SHADE = '#8E8468'
export const BONE_EDGE = '#4A4232'
export const MEAT = '#6E1D17'
export const FIBER = '#2E0A0A'
export const ROT = '#5C6A2A'
export const SLIME = '#47503A'
export const CLOT = '#1E0506'
// Sangue verde do morto-vivo: escuro na borda, claro no brilho que corre pelo fio.
export const BLOOD = '#3E9F33'
export const BLOOD_DARK = '#17491A'
export const BLOOD_LIGHT = '#A6F27E'

export function FleshDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('lich-raw')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A8301F" />
        <stop offset=".5" stopColor={MEAT} />
        <stop offset="1" stopColor="#3A0B0B" />
      </linearGradient>
      <linearGradient id={def.id('lich-fat')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4E3A22" />
        <stop offset="1" stopColor="#B39A66" />
      </linearGradient>
      <radialGradient id={def.id('lich-pit')} cy=".35">
        <stop offset="0" stopColor="#030101" />
        <stop offset=".7" stopColor="#140506" />
        <stop offset="1" stopColor="#3A0D0C" />
      </radialGradient>
      <radialGradient id={def.id('lich-bruise')}>
        <stop offset=".45" stopColor="#1A0A16" stopOpacity={0.85} />
        <stop offset=".72" stopColor="#2A2A12" stopOpacity={0.5} />
        <stop offset="1" stopColor="#2A2A12" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('lich-ichor')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1F5C1E" stopOpacity={0} />
        <stop offset=".22" stopColor="#1F5C1E" stopOpacity={0.85} />
        <stop offset=".65" stopColor={BLOOD} />
        <stop offset="1" stopColor="#74D95A" />
      </linearGradient>
      <linearGradient id={def.id('lich-gore')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5E0E0C" />
        <stop offset=".5" stopColor="#3C0708" />
        <stop offset="1" stopColor="#6E120E" />
      </linearGradient>
      <linearGradient id={def.id('lich-slime')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SLIME} stopOpacity={0} />
        <stop offset=".25" stopColor={SLIME} stopOpacity={0.85} />
        <stop offset=".7" stopColor="#66724A" stopOpacity={0.85} />
        <stop offset="1" stopColor="#A3AE6E" stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={def.id('lich-hide')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8A4236" />
        <stop offset=".5" stopColor="#5C241E" />
        <stop offset="1" stopColor="#3A1613" />
      </linearGradient>
      <linearGradient id={def.id('lich-corpse')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#A9AB86" />
        <stop offset=".55" stopColor="#737659" />
        <stop offset="1" stopColor="#3C3F2E" />
      </linearGradient>
      <radialGradient id={def.id('lich-cyst')} cx=".4" cy=".35">
        <stop offset="0" stopColor="#F2E6A8" stopOpacity={0.75} />
        <stop offset=".7" stopColor="#B99A3E" stopOpacity={0.7} />
        <stop offset="1" stopColor="#6E3A1A" stopOpacity={0.9} />
      </radialGradient>
      <radialGradient id={def.id('lich-mist')}>
        <stop offset="0" stopColor="#B8241C" stopOpacity={0.8} />
        <stop offset=".5" stopColor="#7E1712" stopOpacity={0.4} />
        <stop offset="1" stopColor="#7E1712" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('lich-miasma')}>
        <stop offset="0" stopColor="#B4D68A" stopOpacity={0.34} />
        <stop offset=".6" stopColor="#7EA85E" stopOpacity={0.16} />
        <stop offset="1" stopColor="#7EA85E" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('lich-organ')} cx=".35" cy=".3">
        <stop offset="0" stopColor="#D06A58" />
        <stop offset=".45" stopColor="#8A2620" />
        <stop offset="1" stopColor="#2E0808" />
      </radialGradient>
      <radialGradient id={def.id('lich-lung')} cx=".4" cy=".25">
        <stop offset="0" stopColor="#D9A79A" />
        <stop offset=".6" stopColor="#9A625A" />
        <stop offset="1" stopColor="#4A2422" />
      </radialGradient>
    </>
  )
}

// Feixes do músculo em volta de c, no sentido angle: fusos lado a lado, cada um num tom, com o brilho molhado no alto.
const TONES = ['#64140F', '#7A1D16', '#8C281C']
const fascicles = (c: Pt, r: number, angle: number, seed: number, step = 2.3) => {
  const P = (u: number, v: number) => pt(add(c, turn([u, v], angle)))
  const list = Array.from({ length: Math.ceil((2 * r) / step) }, (_, i) => {
    const v = -r + (i + 0.5) * step
    const bow = (noise(seed + i) - 0.5) * 3 + v * 0.2
    const w = step * (0.7 + noise(seed + i + 20) * 0.35)
    const [from, to] = [-r * (0.2 + noise(seed + i + 60) * 0.5), r * (0.1 + noise(seed + i + 80) * 0.5)]
    return {
      tone: Math.floor(noise(seed + i + 40) * 3),
      d: `M${P(-r * 1.15, v)}Q${P(0, v + bow + w)} ${P(r * 1.15, v)}Q${P(0, v + bow - w)} ${P(-r * 1.15, v)}Z`,
      glint: `M${P(from, v + bow * 0.4 - w * 0.25)}Q${P((from + to) / 2, v + bow * 0.5 - w * 0.35)} ${P(to, v + bow * 0.4 - w * 0.25)}`,
    }
  })
  return {
    tones: TONES.map((_, k) => list.filter(({ tone }) => tone === k).map(({ d }) => d).join('')),
    glints: list.filter((_, i) => i % 2 === 0).map(({ glint }) => glint).join(''),
  }
}

// Feixes já recortados por quem chama: os três tons, as fendas entre eles e o brilho.
function Fascicles({ c, r, angle, seed, step }: { c: Pt; r: number; angle: number; seed: number; step?: number }) {
  const { tones, glints } = fascicles(c, r, angle, seed, step)
  return (
    <g>
      {tones.map((d, k) => <path key={k} d={d} fill={TONES[k]} stroke={FIBER} strokeWidth={0.3} strokeOpacity={0.7} />)}
      <path d={glints} fill="none" stroke="#F2A08A" strokeWidth={0.4} strokeLinecap="round" opacity={0.5} />
    </g>
  )
}

// Contorno de rasgo em volta de c: largo e irregular, com lascas de pele soltas aqui e ali e tiras mais compridas
// embaixo, para onde ela cede.
export const torn = (c: Pt, rx: number, ry: number, seed: number, rot = 0, n = 46) =>
  `M${Array.from({ length: n }, (_, i) => {
    const u = (i / n) * 9
    const wide = 0.8 + 0.34 * (noise(seed + Math.floor(u)) * (1 - (u % 1)) + noise(seed + (Math.floor(u) + 1) % 9) * (u % 1))
    const k = wide + 0.2 * noise(seed + i + 10) ** 5 - 0.05 * noise(seed + i + 90)
    const [x, y] = turn([rx * k * Math.cos((i / n) * 2 * Math.PI), ry * k * Math.sin((i / n) * 2 * Math.PI)], rot)
    return pt(add(c, [x, y + (y > 0 ? noise(seed + i + 50) ** 6 * 5 : 0)]))
  }).join('L')}Z`

/** Do lado de lá do corpo, na sombra: a carne e os buracos escurecem junto com a pele. */
export const Shade = createContext(false)
const SHADE = { fill: '#0A0D09', opacity: 0.5 }

/** Carne viva à mostra: a borda rasgada da pele, a gordura amarela por baixo dela e o músculo em feixes no sentido angle, com podridão e coágulo. */
export function Flesh({ id: name, c, rx, ry, angle, seed, rot = 0 }: { id: string; c: Pt; rx: number; ry: number; angle: number; seed: number; rot?: number }) {
  const censored = useContext(Censored)
  const shaded = useContext(Shade)
  const def = useDef()
  if (censored) return null
  const raw = torn([c[0] - 0.3, c[1] - 0.7], rx - 1, ry - 1, seed, rot)
  return (
    <g>
      <path d={torn(c, rx + 0.9, ry + 0.9, seed, rot)} fill="#1E100C" stroke="#0C0605" strokeWidth={0.5} strokeLinejoin="round" />
      <path d={torn(c, rx, ry, seed, rot)} fill={def.url('lich-fat')} />
      <path d={raw} fill={def.url('lich-raw')} />
      <clipPath id={def.id(name)}><path d={raw} /></clipPath>
      <g clipPath={def.url(name)}>
        <Fascicles c={c} r={Math.max(rx, ry) * 1.15} angle={angle} seed={seed} />
        <path d={blob([c[0] + rx * 0.35, c[1] + ry * 0.25], rx * 0.42, ry * 0.34, seed + 3, 0.6)} fill={ROT} opacity={0.5} />
        <path d={blob([c[0] - rx * 0.4, c[1] + ry * 0.45], rx * 0.4, ry * 0.3, seed + 5, 0.6)} fill={CLOT} opacity={0.75} />
        <path d={raw} fill="none" stroke="#140405" strokeWidth={2.6} opacity={0.5} transform="translate(0 0.9)" />
      </g>
      {shaded && <path d={torn(c, rx + 0.9, ry + 0.9, seed, rot)} {...SHADE} />}
    </g>
  )
}

// Fio de tendão esticado de a a b: grosso onde prende e quase nada no meio, como muco que vai romper; bend o afasta da reta.
export const strand = (a: Pt, b: Pt, w: number, bend = 0) => {
  const n = polar(1, angleOf(a, b) + 90)
  const side = ([x, y]: Pt, k: number): Pt => [x + n[0] * k, y + n[1] * k]
  const m = lerp(a, b, 0.5)
  return `M${pt(side(a, w))}Q${pt(side(m, bend + w * 0.1))} ${pt(side(b, w))}L${pt(side(b, -w))}Q${pt(side(m, bend - w * 0.1))} ${pt(side(a, -w))}Z`
}

/** Tendões e tiras de carne que ainda ligam os lábios da ferida, por cima do que se vê dentro dela. */
export function Strands({ list, w = 1.7, seed }: { list: [Pt, Pt][]; w?: number; seed: number }) {
  if (useContext(Censored)) return null
  const bend = (k: number) => (noise(seed + k) - 0.5) * 7
  const cords = (white: boolean) => list.map(([a, b], k) => ((k % 3 === 1) === white ? strand(a, b, w * (0.7 + noise(seed + k + 9) * 0.7), bend(k)) : '')).join('')
  return (
    <g strokeLinejoin="round">
      <path d={cords(false)} fill="#7E241A" stroke={FIBER} strokeWidth={0.4} />
      <path d={cords(true)} fill="#B59A7E" stroke={FIBER} strokeWidth={0.4} />
      <path d={list.map(([a, b], k) => strand(lerp(a, b, 0.04), lerp(a, b, 0.96), 0.35, bend(k) - 0.4)).join('')} fill="#F6C8B0" opacity={0.6} />
    </g>
  )
}

// Pontos opostos da borda de cima à de baixo de uma cavidade, para os tendões.
const across = (c: Pt, rx: number, ry: number, rot: number, n: number, seed: number) => Array.from({ length: n }, (_, k): [Pt, Pt] => {
  const u = n === 1 ? 0.5 : k / (n - 1)
  const edge = (deg: number) => add(c, turn([rx * 1.02 * Math.cos((deg * Math.PI) / 180), ry * 1.02 * Math.sin((deg * Math.PI) / 180)], rot))
  return [edge(-150 + 120 * u + noise(seed + k) * 14), edge(150 - 120 * u + (noise(seed + k + 5) - 0.5) * 34)]
})

/**
 * Buraco podre: a pele arroxeada em volta, a borda de pele, gordura e músculo e, no meio, o fundo escuro com o que se
 * vê dentro, a sombra do lábio de cima (depth), os coágulos pendurados nele, o fundo molhado e os tendões que o cruzam.
 */
export function Hole({ id: name, c, rx, ry, seed, angle = 70, rot = 0, depth = 0.5, ties = Math.round(rx / 9), children }: { id: string; c: Pt; rx: number; ry: number; seed: number; angle?: number; rot?: number; depth?: number; ties?: number; children: ReactNode }) {
  const censored = useContext(Censored)
  const shaded = useContext(Shade)
  const def = useDef()
  const cavity = blob(c, rx, ry, seed, 0.3, rot)
  return (
    <g>
      {censored
        ? <path d={blob(c, rx * 1.35 + 6, ry * 1.35 + 6, seed + 40, 0.45, rot)} fill="#20241A" opacity={0.5} />
        : <path d={blob(c, rx * 1.4 + 9, ry * 1.4 + 9, seed + 40, 0.4, rot)} fill={def.url('lich-bruise')} />}
      <Flesh id={`${name}-rim`} c={c} rx={rx + 5.4} ry={ry + 5.4} angle={angle} seed={seed + 20} rot={rot} />
      <path d={cavity} fill={censored ? '#100B08' : def.url('lich-pit')} />
      <clipPath id={def.id(name)}><path d={cavity} /></clipPath>
      <g clipPath={def.url(name)}>
        {children}
        <path d={blob([c[0], c[1] - ry * 1.1], rx * 1.3, ry, seed + 60, 0.2, rot)} fill="#000" opacity={depth} />
        {!censored && (
          <>
            <path d={curtain(add(c, turn([-rx * 0.9, -ry * 0.75], rot)), add(c, turn([rx * 0.9, -ry * 0.75], rot)), ry * 0.7, Math.max(4, Math.round(rx / 4)), seed + 70)} fill={CLOT} opacity={0.85} />
            <path d={cavity} fill="none" stroke="#B8402C" strokeWidth={1.6} strokeDasharray="7 3 2 5" opacity={0.55} transform="translate(0 -0.6)" />
          </>
        )}
      </g>
      {ties > 0 && <Strands list={across(c, rx, ry, rot, ties, seed)} seed={seed} />}
      {shaded && <path d={cavity} {...SHADE} />}
    </g>
  )
}

// Ossos à mostra no fundo de um buraco: os mesmos do dragão de ossos, no mesmo lugar do corpo.
export const Bones = ({ list, far }: { list: Art[]; far?: boolean }) => <>{list.map((art, k) => <Ossa key={k} art={art} far={far} />)}</>

/**
 * Corte comprido ao longo da cúbica spine, de meia largura w: os lábios em bicos, a gordura, a carne e a fenda escura
 * no meio. open é o quanto a fenda abre (0 a 1).
 */
const lips = (spine: Pt[], w: number, seed: number, jag: number) => {
  const side = (k: number) => samples(26).map((t, i): Pt => {
    const { nx, ny } = frame(spine, Math.min(0.99, Math.max(0.01, t)))
    const h = w * Math.sin(Math.PI * t) ** 0.7 * (0.86 + jag * (noise(seed + (i >> 2) + k * 30) + 2.4 * noise(seed + i + k * 50) ** 5)) * k
    const [x, y] = at(spine, t)
    return [x + nx * h, y + ny * h]
  })
  return `M${[...side(1), ...side(-1).reverse()].map(pt).join('L')}Z`
}
export function Rip({ id, spine, w, seed, open = 0.4, children }: { id: string; spine: Pt[]; w: number; seed: number; open?: number; children?: ReactNode }) {
  const censored = useContext(Censored)
  const def = useDef()
  if (censored) return null
  const raw = lips(spine, w * 0.78, seed, 0.18)
  const middle = at(spine, 0.5)
  const span = Math.hypot(spine[3][0] - spine[0][0], spine[3][1] - spine[0][1])
  const deg = angleOf(spine[0], spine[3])
  return (
    <g className="lich-rip">
      <path d={lips(spine, w * 1.5, seed + 3, 0.2)} fill="#1A0A16" opacity={0.4} />
      <path d={lips(spine, w * 1.1, seed, 0.24)} fill="#241310" stroke="#0C0605" strokeWidth={0.7} strokeLinejoin="round" />
      <path d={lips(spine, w * 0.96, seed, 0.2)} fill={def.url('lich-fat')} />
      <path d={raw} fill={def.url('lich-raw')} />
      <clipPath id={def.id(id)}><path d={raw} /></clipPath>
      <g clipPath={def.url(id)}>
        <Fascicles c={middle} r={span * 0.55} angle={deg + 74} seed={seed} step={2.6} />
      </g>
      <path d={lips(spine, w * open, seed + 7, 0.3)} fill="#0A0203" stroke="#4A0F0C" strokeWidth={0.5} />
      {children}
      <Strands list={[0.3, 0.52, 0.74].map((t): [Pt, Pt] => {
        const { nx, ny } = frame(spine, t)
        const [x, y] = at(spine, t)
        const h = w * open * 1.3
        return [[x + nx * h, y + ny * h], [x - nx * h + 1.5, y - ny * h]]
      })} w={0.9} seed={seed} />
    </g>
  )
}

/** Cortina de sangue que desce da borda de a a b: dedos de comprimentos sorteados até len, unidos no alto. */
export const curtain = (a: Pt, b: Pt, len: number, n: number, seed: number) => {
  const fingers = Array.from({ length: n }, (_, i) => {
    const [[x0, y0], [x1, y1]] = [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)]
    const [w, m, y] = [x1 - x0, (x0 + x1) / 2, (y0 + y1) / 2]
    const l = len * (0.2 + 0.8 * noise(seed + i) ** 1.6)
    const r = Math.abs(w) * (0.14 + 0.14 * noise(seed + i + 30))
    return `C${num(x0 + w * 0.3)} ${num(y0 + l * 0.12)} ${num(m - r)} ${num(y + l * 0.3)} ${num(m - r)} ${num(y + l)}A${num(r)} ${num(r)} 0 0 0 ${num(m + r)} ${num(y + l)}C${num(m + r)} ${num(y + l * 0.3)} ${num(x1 - w * 0.3)} ${num(y1 + l * 0.12)} ${num(x1)} ${num(y1 + 0.6)}`
  })
  return `M${pt(a)}${fingers.join('')}L${pt(b)}Z`
}

/** Sangue velho, quase preto, escorrido e seco sobre as escamas, com o brilho do que ainda está molhado. */
export function Runs({ list }: { list: [Pt, Pt, number, number][] }) {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g>
      <path d={list.map(([a, b, len, n], k) => curtain(a, b, len, n, a[0] + k * 17)).join('')} fill={def.url('lich-gore')} opacity={0.82} />
      <path d={list.map(([a, b, len, n], k) => curtain(add(a, [1.2, 0]), add(b, [-1.2, 0]), len * 0.55, n, a[0] + k * 17)).join('')} fill="#A02318" opacity={0.4} />
    </g>
  )
}

/**
 * Pele derretendo: um fio que pende de at, largo onde nasce e fino até a gota da ponta, esticando e voltando devagar,
 * como gosma. A escala parte do ponto de cima (a origem do g interno), então o fio estica para baixo sem sair do lugar.
 * Na derrota fica parado. hang desfaz a inclinação do corpo, para o fio pender na vertical.
 */
function Drip({ at: [x, y], len, w, seed, s, hang }: { at: Pt; len: number; w: number; seed: number; s: number; hang: number }) {
  const bend = (noise(seed) - 0.5) * 4
  const r = w * 0.62
  const d = `M${num(-w * 0.8)} -2C${num(-w * 0.5)} 0 ${num(-w * 0.35 + bend * 0.4)} ${num(len * 0.35)} ${num(bend - r * 0.5)} ${num(len * 0.86)}A${num(r)} ${num(r)} 0 1 0 ${num(bend + r * 0.5)} ${num(len * 0.86)}C${num(w * 0.35 + bend * 0.4)} ${num(len * 0.35)} ${num(w * 0.5)} 0 ${num(w * 0.8)} -2Z`
  return (
    <g transform={`translate(${num(x)} ${num(y)}) rotate(${hang})`}>
      <g>
        {!STILL && s < 4 && <animateTransform attributeName="transform" type="scale" values="1 1;1 1.35;1 1" dur={`${num(3 + noise(seed + 1) * 2)}s`} repeatCount="indefinite" />}
        <path d={d} fill={useDef().url('lich-slime')} />
        <path d={`M${num(-w * 0.4)} 1Q${num(-w * 0.1 + bend * 0.4)} ${num(len * 0.4)} ${num(bend - r * 0.35)} ${num(len * 0.9)}`} fill="none" stroke="#D3DCA8" strokeWidth={0.45} opacity={0.65} />
      </g>
    </g>
  )
}

// Fios de pele derretida, cada um com o ponto de onde pende, o comprimento e a grossura; crescem com o dano. Caído, o
// corpo está no chão e eles o atravessariam. hang: ver Drip.
export function Drips({ list, s, hang = 0 }: { list: [Pt, number, number][]; s: number; hang?: number }) {
  const censored = useContext(Censored)
  if (censored || s === 4) return null
  return <g>{list.map(([p, len, w], k) => <Drip key={k} at={p} len={len * (1 + 0.2 * s)} w={w} seed={k * 7 + p[0]} s={s} hang={hang} />)}</g>
}

/**
 * Fio de sangue verde que escorre de from por len, largo na ferida, fino no meio e cheio na gota da ponta, com o brilho
 * correndo para baixo; hang gira em volta de from para ele pender na vertical no corpo inclinado.
 */
function Blood({ from, len, w = 2.2, seed, s, hang = 0 }: { from: Pt; len: number; w?: number; seed: number; s: number; hang?: number }) {
  const def = useDef()
  const [x, y] = from
  const b = (noise(seed) - 0.5) * 5
  const [e, r] = [x + b * 0.5, w * 0.85]
  const d = `M${num(x - w)} ${num(y - 3)}C${num(x - w * 0.4)} ${num(y + 1)} ${num(x + b - w * 0.4)} ${num(y + len * 0.4)} ${num(e - r * 0.5)} ${num(y + len * 0.9)}A${num(r)} ${num(r)} 0 1 0 ${num(e + r * 0.5)} ${num(y + len * 0.9)}C${num(x + b + w * 0.4)} ${num(y + len * 0.4)} ${num(x + w * 0.4)} ${num(y + 1)} ${num(x + w)} ${num(y - 3)}Z`
  return (
    <g transform={hang ? `rotate(${hang} ${pt(from)})` : undefined}>
      <path d={d} fill={def.url('lich-ichor')} />
      <path d={`M${num(x - 0.3)} ${num(y)}Q${num(x + b)} ${num(y + len * 0.5)} ${num(e - 0.3)} ${num(y + len * 0.95)}`} fill="none" stroke={BLOOD_LIGHT} strokeWidth={0.7} strokeLinecap="round" strokeDasharray="3 7" opacity={0.75}>
        {!STILL && s < 4 && <animate attributeName="stroke-dashoffset" from="10" to="0" dur={`${num(0.9 + noise(seed + 1) * 0.6)}s`} repeatCount="indefinite" />}
      </path>
    </g>
  )
}

// Fios de sangue (ponto de onde sai, comprimento, faixa em que aparece); caído, o corpo está no chão e eles o
// atravessariam. hang: ver Drip.
export function Bleeding({ list, s, hang = 0 }: { list: [Pt, number, number][]; s: number; hang?: number }) {
  const censored = useContext(Censored)
  if (censored || s === 4) return null
  return <g>{list.filter(([, , from]) => from <= s).map(([p, len], k) => <Blood key={k} from={p} len={len * (1 + 0.15 * s)} seed={p[0] + k * 5} s={s} hang={hang} />)}</g>
}

// Tripa: contorno escuro, o corpo rosado, os anéis, as veias e o brilho de cima.
export function Tube({ d, w = 5.2 }: { d: string; w?: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#260A0A" strokeWidth={w + 1.8} />
      <path d={d} stroke="#8E4A40" strokeWidth={w} />
      <path d={d} stroke="#B87464" strokeWidth={w * 0.62} transform="translate(-0.3 -0.5)" />
      <path d={d} stroke="#4E1C1A" strokeWidth={w} strokeDasharray="0.7 4.3" opacity={0.55} />
      <path d={d} stroke="#4A1430" strokeWidth={w * 0.16} strokeDasharray="4 5 1 3" opacity={0.7} transform="translate(0.4 1)" />
      <path d={d} stroke="#F4CDBA" strokeWidth={w * 0.2} strokeDasharray="6 4" opacity={0.75} transform="translate(-0.7 -1.2)" />
    </g>
  )
}

// Tira de carne podre pendurada em at, com as fibras ao comprido e a ponta esfiapada, esverdeada, balançando.
export function Shred({ at: p, len, w, seed, s }: { at: Pt; len: number; w: number; seed: number; s: number }) {
  const censored = useContext(Censored)
  const def = useDef()
  if (censored) return null
  const j = (k: number) => (noise(seed + k) - 0.5) * w
  const b = j(8) * 1.6
  const d = `M${num(-w)} 0C${num(-w * 0.5)} ${num(len * 0.3)} ${num(-w * 0.9 + j(1) + b * 0.5)} ${num(len * 0.6)} ${num(-w * 0.35 + b)} ${num(len)}L${num(b + j(2) * 0.3)} ${num(len * 0.8)}L${num(w * 0.3 + b)} ${num(len * 0.93)}C${num(w * 0.2 + b * 0.6)} ${num(len * 0.6)} ${num(w * 0.7 + j(3))} ${num(len * 0.35)} ${num(w)} 0Z`
  const swing = 4 + noise(seed + 4) * 4
  return (
    <g transform={`translate(${pt(p)})`}>
      <g>
        {!STILL && s < 4 && <animateTransform attributeName="transform" type="rotate" values={`${-swing};${swing};${-swing}`} dur={`${num(3 + noise(seed + 5) * 2)}s`} repeatCount="indefinite" />}
        <path d={d} fill={def.url('dracolich-shred')} stroke="#140A06" strokeWidth={0.6} />
        <path d={`M${num(-w * 0.5)} 1Q${num(-w * 0.4 + j(6))} ${num(len * 0.5)} ${num(-w * 0.25)} ${num(len * 0.9)}M${num(w * 0.1)} 1Q${num(j(7))} ${num(len * 0.5)} ${num(w * 0.05)} ${num(len * 0.8)}M${num(w * 0.6)} 1Q${num(w * 0.5)} ${num(len * 0.4)} ${num(w * 0.3)} ${num(len * 0.85)}`} fill="none" stroke={FIBER} strokeWidth={0.5} opacity={0.85} />
        <path d={`M${num(-w * 0.2)} 1L${num(-w * 0.1)} ${num(len * 0.6)}`} stroke="#D9765E" strokeWidth={0.5} opacity={0.6} />
        <ellipse cx={b * 0.8} cy={len * 0.85} rx={w * 0.6} ry={len * 0.14} fill={ROT} opacity={0.7} />
      </g>
    </g>
  )
}

/**
 * Lençol de pele arrancado que pende de a a b pelo lado do avesso: a carne grudada nele, as veias, a borda de gordura e
 * a barra em tiras, oscilando como couro molhado.
 */
export function Flap({ a, b, len, seed, delay = 0, hang = 0 }: { a: Pt; b: Pt; len: number; seed: number; delay?: number; hang?: number }) {
  const def = useDef()
  if (useContext(Censored)) return null
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const edge = (u: number): Pt => [dx * u, dy * u]
  const tongues = [0, 1, 2, 3].map((i) => {
    const [[x0, y0], [x1, y1]] = [edge(i / 4), edge((i + 1) / 4)]
    const l = len * (0.45 + noise(seed + i) * 0.75)
    const [tx, ty] = [(x0 + x1) / 2 + (noise(seed + i + 9) - 0.5) * 5, (y0 + y1) / 2 + l]
    return `C${num(x0 - 0.8)} ${num(y0 + l * 0.45)} ${num(tx - 1.4)} ${num(ty - l * 0.25)} ${num(tx)} ${num(ty)}C${num(tx + 1)} ${num(ty - l * 0.3)} ${num(x1 + 0.8)} ${num(y1 + l * 0.5)} ${num(x1)} ${num(y1 + len * 0.24)}`
  })
  const d = `M0 0${tongues.join('')}L${pt([dx, dy])}Q${num(dx / 2)} ${num(dy / 2 - 2)} 0 0Z`
  return (
    <g transform={`translate(${pt(a)}) rotate(${hang})`}>
      <Loop {...MOVES.flap} delay={delay}>
        <path d={d} fill={def.url('lich-hide')} stroke="#120605" strokeWidth={0.5} strokeOpacity={0.7} strokeLinejoin="round" />
        <path d={d} fill="none" stroke="#B39A66" strokeWidth={0.6} strokeDasharray="6 5" opacity={0.55} transform="translate(0.4 -0.3)" />
        <path d={[0.25, 0.5, 0.75].map((u, k) => `M${num(dx * u)} ${num(dy * u)}q${num((noise(seed + k + 20) - 0.5) * 4)} ${num(len * 0.3)} ${num((noise(seed + k + 24) - 0.5) * 3)} ${num(len * 0.62)}m0 ${num(-len * 0.25)}q2 ${num(len * 0.08)} 2.6 ${num(len * 0.2)}`).join('')} fill="none" stroke="#2A0A1C" strokeWidth={0.6} opacity={0.75} />
        <path d={blob([dx * 0.4, dy * 0.4 + len * 0.3], Math.abs(dx) * 0.26, len * 0.16, seed + 30, 0.6)} fill="#A8301F" opacity={0.55} />
      </Loop>
    </g>
  )
}

// Veias mortas que se ramificam sob a pele a partir de p, no sentido deg, cada galho mais curto e virado.
const branch = (p: Pt, deg: number, len: number, seed: number, depth: number): string => {
  const q = add(p, polar(len, deg))
  const m = add(p, polar(len * 0.5, deg + (noise(seed) - 0.5) * 50))
  const next = depth === 0 ? '' : [-1, 1].map((k) => branch(q, deg + k * (18 + noise(seed + k + 2) * 26), len * (0.55 + noise(seed + k + 4) * 0.25), seed * 1.7 + k + 6, depth - 1)).join('')
  return `M${pt(p)}Q${pt(m)} ${pt(q)}${next}`
}
export function Veins({ list }: { list: [Pt, number, number][] }) {
  if (useContext(Censored)) return null
  const d = list.map(([p, deg, len], k) => branch(p, deg, len, 40 + k * 3.7, 3)).join('')
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#1C0A1C" strokeWidth={0.9} opacity={0.4} />
      <path d={d} stroke="#7A3A5A" strokeWidth={0.35} opacity={0.45} />
    </g>
  )
}

// Larva em p, virada deg: o corpo, os anéis e a boca escura, para juntar várias num caminho só.
const maggotAt = (p: Pt, deg: number) => {
  const P = (x: number, y: number) => pt(add(p, turn([x, y], deg)))
  return {
    body: `M${P(-2.4, 0.2)}Q${P(-1.7, -1.4)} ${P(0.8, -1.1)}Q${P(2.5, -0.8)} ${P(2.4, 0.4)}Q${P(1.4, 1.4)} ${P(-0.8, 1)}Q${P(-2.2, 0.9)} ${P(-2.4, 0.2)}Z`,
    rings: [-1.2, 0, 1.2].map((x) => `M${P(x, -0.9)}Q${P(x + 0.3, 0)} ${P(x, 0.9)}`).join('') + `M${P(2, 0.1)}L${P(2.3, 0.2)}`,
  }
}
/** Ninho de larvas em volta de at: as de baixo amontoadas, paradas, e uma ou duas por cima se contorcendo. */
export function Maggots({ at: c, n, seed, r = 5, k = 1 }: { at: Pt; n: number; seed: number; r?: number; k?: number }) {
  if (useContext(Censored)) return null
  const place = (i: number): Pt => {
    const [x, y] = polar(r * Math.sqrt(noise(seed + i)), noise(seed + i + 40) * 360)
    return [x, y * 0.6]
  }
  const heap = Array.from({ length: n - 1 - Number(n > 6) }, (_, i) => maggotAt(place(i), noise(seed + i + 80) * 360))
  const live = maggotAt([0, 0], 0)
  return (
    <g transform={`translate(${pt(c)}) scale(${k})`} fill="none" stroke="#5E4E2A" strokeWidth={0.4}>
      <path d={heap.map(({ body }) => body).join('')} fill="#D8CA9C" />
      <path d={heap.map(({ rings }) => rings).join('')} opacity={0.8} />
      {Array.from({ length: n - heap.length }, (_, i) => (
        <g key={i} transform={`translate(${pt(place(i + n))}) rotate(${num(noise(seed + i + 70) * 360)})`}>
          <Loop {...MOVES.maggot} delay={noise(seed + i + 90)}>
            <path d={live.body} fill="#F0E8CC" />
            <path d={live.rings} />
          </Loop>
        </g>
      ))}
    </g>
  )
}

/** Moscas rondando um ponto, em voltas tortas. */
export function Flies({ at: c, n, seed, r = 12 }: { at: Pt; n: number; seed: number; r?: number }) {
  if (useContext(Censored) || STILL) return null
  return (
    <g transform={`translate(${pt(c)})`}>
      {Array.from({ length: n }, (_, k) => {
        const [a, b] = [r * (0.6 + noise(seed + k) * 0.7), r * (0.3 + noise(seed + k + 5) * 0.5)]
        return (
          <g key={k}>
            <ellipse rx={0.9} ry={0.6} fill="#07080A" />
            <path d="M0 -0.3L-1.2 -1.3M0 -0.3L1.2 -1.3" stroke="#A9B8A0" strokeWidth={0.4} opacity={0.7} />
            <animateMotion path={`M${num(-a)} 0C${num(-a)} ${num(-b * 1.6)} ${num(a * 0.4)} ${num(-b)} ${num(a)} ${num(b * 0.2)}S${num(-a * 0.2)} ${num(b * 1.4)} ${num(-a)} 0Z`} dur={`${num(1.6 + noise(seed + k + 9) * 1.8)}s`} begin={`${num(-noise(seed + k + 13) * 3)}s`} repeatCount="indefinite" />
          </g>
        )
      })}
    </g>
  )
}

/**
 * Jato de artéria que sai de at no sentido deg a cada batida do coração, com as gotas que ele solta; o sangue aqui é o
 * vermelho velho por baixo e o verde por cima, como se os dois corressem juntos.
 */
export function Spurt({ at: p, deg, len = 24, delay = 0, k = 1 }: { at: Pt; deg: number; len?: number; delay?: number; k?: number }) {
  if (useContext(Censored) || STILL) return null
  return (
    <g transform={`translate(${pt(p)}) scale(${k})`}>
      <g transform={`rotate(${deg})`}>
      <Loop {...MOVES.spurt} delay={delay}>
        <g fill="none" strokeLinecap="round">
          <path d={`M0 1C${num(len * 0.3)} -2 ${num(len * 0.6)} -1 ${num(len * 0.82)} 6M0 -1C${num(len * 0.35)} -7 ${num(len * 0.75)} -6 ${num(len)} 2`} stroke="#6E120E" strokeWidth={2} />
          <path d={`M0 0C${num(len * 0.3)} -4.4 ${num(len * 0.65)} -3.6 ${num(len * 0.92)} 3.6`} stroke={BLOOD} strokeWidth={1.7} />
          <path d={`M1 -0.6C${num(len * 0.3)} -5.4 ${num(len * 0.6)} -4.8 ${num(len * 0.8)} -1`} stroke={BLOOD_LIGHT} strokeWidth={0.5} strokeDasharray="5 3 2 4" opacity={0.8} />
        </g>
      </Loop>
      </g>
      {[0, 1, 2].map((i) => {
        const a = (deg * Math.PI) / 180
        return (
          <Loop key={i} {...spray(len * (1.1 + i * 0.25) * Math.cos(a), len * 0.7 * Math.sin(a))} delay={delay + i * 0.06}>
            <circle r={num(1.5 - i * 0.3)} fill={i === 1 ? '#7E1712' : BLOOD} />
          </Loop>
        )
      })}
    </g>
  )
}

/** Bolhas de gás da podridão que incham no sangue da ferida e estouram. */
export function Bubbles({ list }: { list: [Pt, number][] }) {
  if (useContext(Censored) || STILL) return null
  return (
    <g>
      {list.map(([[x, y], r], k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
          <Loop {...MOVES.bubble} delay={k * 0.7 + noise(x)}>
            <circle cy={num(-r * 0.7)} r={r} fill="#6E8A3A" fillOpacity={0.5} stroke="#C6E58A" strokeWidth={0.5} />
            <circle cx={num(-r * 0.35)} cy={num(-r * 1.1)} r={num(r * 0.25)} fill="#F2FFD8" />
          </Loop>
        </g>
      ))}
    </g>
  )
}
