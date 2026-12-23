import { Fragment, createContext, useContext, type ReactNode } from 'react'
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
        <stop offset="0" stopColor="#350B0B" />
        <stop offset=".3" stopColor="#6E1B15" />
        <stop offset=".72" stopColor="#97301F" />
        <stop offset="1" stopColor="#5A150F" />
      </linearGradient>
      <linearGradient id={def.id('lich-fat')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A2A1C" />
        <stop offset=".6" stopColor="#7E6A48" />
        <stop offset="1" stopColor="#B8A272" />
      </linearGradient>
      {/* Lábio de pele virado para fora, sombra do lábio de cima, fio de luz no fundo, e podridão, coágulo e brilho sem borda. */}
      <linearGradient id={def.id('lich-lip')} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#1C1510" />
        <stop offset=".55" stopColor="#3E3527" />
        <stop offset="1" stopColor="#6E6248" />
      </linearGradient>
      <linearGradient id={def.id('lich-under')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#020101" stopOpacity={0.95} />
        <stop offset=".3" stopColor="#060203" stopOpacity={0.62} />
        <stop offset=".7" stopColor="#060203" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('lich-rim')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".45" stopColor="#D8644A" stopOpacity={0} />
        <stop offset="1" stopColor="#E88A6A" stopOpacity={0.75} />
      </linearGradient>
      <radialGradient id={def.id('lich-rot')}>
        <stop offset="0" stopColor="#4E5A2C" stopOpacity={0.62} />
        <stop offset=".5" stopColor="#3E4A22" stopOpacity={0.34} />
        <stop offset="1" stopColor={ROT} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('lich-clot')}>
        <stop offset="0" stopColor="#120304" stopOpacity={0.85} />
        <stop offset=".6" stopColor={CLOT} stopOpacity={0.45} />
        <stop offset="1" stopColor={CLOT} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('lich-wet')}>
        <stop offset="0" stopColor="#FFE3D4" stopOpacity={0.6} />
        <stop offset=".45" stopColor="#F2A08A" stopOpacity={0.2} />
        <stop offset="1" stopColor="#F2A08A" stopOpacity={0} />
      </radialGradient>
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
        <stop offset="1" stopColor="#62C84C" />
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
      <linearGradient id={def.id('lich-corpse')} x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0" stopColor="#B9BA96" />
        <stop offset=".4" stopColor="#868968" />
        <stop offset="1" stopColor="#363929" />
      </linearGradient>
      <radialGradient id={def.id('lich-skull')} cx=".36" cy=".28" r=".85">
        <stop offset="0" stopColor="#DAD8B4" />
        <stop offset=".4" stopColor="#A3A580" />
        <stop offset="1" stopColor="#3E4131" />
      </radialGradient>
      <linearGradient id={def.id('lich-linen')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#A8A082" />
        <stop offset=".5" stopColor="#736C54" />
        <stop offset="1" stopColor="#3E3A2C" />
      </linearGradient>
      {/* Poças: o sangue velho e o verde se diluem no rio, sem borda. */}
      <radialGradient id={def.id('lich-pool')}>
        <stop offset="0" stopColor="#6E1410" stopOpacity={0.92} />
        <stop offset=".6" stopColor="#430A0A" stopOpacity={0.8} />
        <stop offset="1" stopColor="#2A0506" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('lich-pool-ichor')}>
        <stop offset="0" stopColor="#5CB84A" stopOpacity={0.8} />
        <stop offset=".55" stopColor="#2F7A2C" stopOpacity={0.6} />
        <stop offset="1" stopColor="#1C4A1E" stopOpacity={0} />
      </radialGradient>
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
      <linearGradient id={def.id('lich-slough')} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor="#6A7460" />
        <stop offset=".5" stopColor="#454C3C" />
        <stop offset="1" stopColor="#262A20" />
      </linearGradient>
      <radialGradient id={def.id('lich-organ')} cx=".35" cy=".3">
        <stop offset="0" stopColor="#D06A58" />
        <stop offset=".45" stopColor="#8A2620" />
        <stop offset="1" stopColor="#2E0808" />
      </radialGradient>
      {/* Vasos que saem do escuro do corpo. */}
      {[['aorta', '#A8483A'], ['cava', '#5A3E66'], ['vessel', '#1A0506']].map(([tone, color]) => (
        <Fragment key={tone}>
          <linearGradient id={def.id(`lich-${tone}`)} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1E0808" />
            <stop offset="1" stopColor={color} />
          </linearGradient>
          <linearGradient id={def.id(`lich-${tone}-out`)} x1="0" y1="0" x2="0" y2="1">
            <stop offset=".6" stopColor={color} stopOpacity={0} />
            <stop offset=".74" stopColor={color} />
          </linearGradient>
        </Fragment>
      ))}
      <radialGradient id={def.id('lich-heart')} cx=".34" cy=".32" r=".78">
        <stop offset="0" stopColor="#D8604A" />
        <stop offset=".4" stopColor="#9E2A22" />
        <stop offset="1" stopColor="#3A0A0C" />
      </radialGradient>
      <radialGradient id={def.id('lich-lung')} cx=".4" cy=".25">
        <stop offset="0" stopColor="#D9A79A" />
        <stop offset=".6" stopColor="#9A625A" />
        <stop offset="1" stopColor="#4A2422" />
      </radialGradient>
    </>
  )
}

// Fibras do músculo em volta de c, no sentido angle: riscos finos que se juntam nas pontas, com o vão escuro entre os
// feixes e o fio de luz no alto de cada um.
const fibers = (c: Pt, r: number, angle: number, seed: number, step: number) => {
  const P = (u: number, v: number) => pt(add(c, turn([u, v], angle)))
  const lines = Array.from({ length: Math.ceil((2 * r) / step) }, (_, i) => {
    const v = -r + (i + noise(seed + i) * 0.7) * step
    const bow = v * 0.24 + (noise(seed + i + 20) - 0.5) * 2.4
    const [from, to] = [-r * (0.5 + noise(seed + i + 40) * 0.7), r * (0.4 + noise(seed + i + 60) * 0.8)]
    const at = (u: number, d: number) => P(u, v * (1 - 0.18 * Math.abs(u / r)) + bow * (1 - (u / r) ** 2) + d)
    return (d: number, k = 1) => `M${at(from * k, d)}Q${at((from + to) / 2, d + bow * 0.3)} ${at(to * k, d)}`
  })
  return { gaps: lines.map((line) => line(0)).join(''), deep: lines.filter((_, i) => i % 3 === 0).map((line) => line(0.4, 0.9)).join(''), glints: lines.filter((_, i) => i % 2 === 0).map((line) => line(-0.75, 0.55)).join('') }
}

// Fibras já recortadas por quem chama, sobre o vermelho do leito.
function Fibers({ c, r, angle, seed, step = 1.9 }: { c: Pt; r: number; angle: number; seed: number; step?: number }) {
  const { gaps, deep, glints } = fibers(c, r, angle, seed, step)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={gaps} stroke={FIBER} strokeWidth={0.5} opacity={0.5} />
      <path d={deep} stroke="#1E0506" strokeWidth={1.1} opacity={0.42} />
      <path d={glints} stroke="#EE9A80" strokeWidth={0.45} opacity={0.38} />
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

/** Carne viva à mostra: a borda rasgada da pele, a gordura amarela por baixo dela e o músculo em feixes no sentido angle, com podridão e coágulo; rim é só a borda de um buraco, sem o que o fundo dele cobriria. */
export function Flesh({ id: name, c, rx, ry, angle, seed, rot = 0, rim }: { id: string; c: Pt; rx: number; ry: number; angle: number; seed: number; rot?: number; rim?: boolean }) {
  const censored = useContext(Censored)
  const shaded = useContext(Shade)
  const def = useDef()
  if (censored) return null
  const raw = torn([c[0], c[1] - 0.6], rx - 1.3, ry - 1.3, seed, rot)
  return (
    <g>
      <path d={torn(c, rx + 1.1, ry + 1.1, seed, rot)} fill={def.url('lich-lip')} stroke="#0C0705" strokeWidth={0.45} strokeOpacity={0.8} strokeLinejoin="round" />
      <path d={torn([c[0], c[1] + 0.4], rx - 0.1, ry - 0.3, seed, rot)} fill={def.url('lich-fat')} />
      <path d={raw} fill={def.url('lich-raw')} />
      <clipPath id={def.id(name)}><path d={raw} /></clipPath>
      <g clipPath={def.url(name)}>
        <Fibers c={c} r={Math.max(rx, ry) * 1.1} angle={angle} seed={seed} />
        {!rim && <ellipse cx={c[0] + rx * 0.35} cy={c[1] + ry * 0.2} rx={rx * 0.62} ry={ry * 0.5} fill={def.url('lich-rot')} />}
        {!rim && <ellipse cx={c[0] - rx * 0.4} cy={c[1] - ry * 0.1} rx={rx * 0.6} ry={ry * 0.6} fill={def.url('lich-clot')} />}
        <path d={raw} fill="none" stroke="#0E0304" strokeWidth={2.6} opacity={0.4} transform="translate(0 1)" />
        <path d={raw} fill="none" stroke={def.url('lich-rim')} strokeWidth={1} transform="translate(0 -0.7)" />
        {!rim && <ellipse cx={c[0] - rx * 0.15} cy={c[1] + ry * 0.55} rx={rx * 0.42} ry={ry * 0.2} fill={def.url('lich-wet')} />}
      </g>
      {shaded && <path d={torn(c, rx + 0.9, ry + 0.9, seed, rot)} {...SHADE} />}
    </g>
  )
}

// Fio de tendão esticado de a a b: abre em leque onde nasce da carne e é quase nada no meio; bend o afasta da reta.
export const strand = (a: Pt, b: Pt, w: number, bend = 0) => {
  const deg = angleOf(a, b)
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const P = (u: number, k: number) => pt(add(lerp(a, b, u), polar(k, deg + 90)))
  const root = Math.min(0.2, 5 / Math.max(len, 1))
  const side = (k: number) => `C${P(root, k * w * 0.55 + bend * 0.4)} ${P(0.34, k * w * 0.24 + bend)} ${P(0.5, k * w * 0.2 + bend)}`
  return `M${P(-0.02, w * 1.7)}${side(1)}C${P(0.66, w * 0.24 + bend)} ${P(1 - root, w * 0.55 + bend * 0.4)} ${P(1.02, w * 1.7)}L${P(1.05, 0)}L${P(1.02, -w * 1.7)}C${P(1 - root, -w * 0.55 + bend * 0.4)} ${P(0.66, -w * 0.24 + bend)} ${P(0.5, -w * 0.2 + bend)}C${P(0.34, -w * 0.24 + bend)} ${P(root, -w * 0.55 + bend * 0.4)} ${P(-0.02, -w * 1.7)}L${P(-0.05, 0)}Z`
}

/** Tendões e tiras de carne que ainda ligam os lábios da ferida, por cima do que se vê dentro dela. */
export function Strands({ list, w = 1.7, seed }: { list: [Pt, Pt][]; w?: number; seed: number }) {
  if (useContext(Censored)) return null
  const bend = (k: number) => (noise(seed + k) - 0.5) * 7
  const cords = (k0: number, thick: number, shift = 0) => list.map(([a, b], k) => (k0 < 0 || (k % 3 === 1 ? 1 : 0) === k0 ? strand(add(a, [shift, 0]), add(b, [shift, 0]), w * thick * (0.7 + noise(seed + k + 9) * 0.6), bend(k)) : '')).join('')
  return (
    <g>
      <path d={cords(-1, 1.1, 0.7)} fill="#0E0304" opacity={0.45} />
      <path d={cords(0, 0.95)} fill="#84291D" />
      <path d={cords(1, 0.85)} fill="#A88468" />
      <path d={cords(-1, 0.3, -0.35)} fill="#FFD9C4" opacity={0.4} />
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
      <Flesh id={`${name}-rim`} c={c} rx={rx + 5.4} ry={ry + 5.4} angle={angle} seed={seed + 20} rot={rot} rim />
      <path d={cavity} fill={censored ? '#100B08' : def.url('lich-pit')} />
      <clipPath id={def.id(name)}><path d={cavity} /></clipPath>
      <g clipPath={def.url(name)}>
        {children}
        {censored
          ? <path d={blob([c[0], c[1] - ry * 1.1], rx * 1.3, ry, seed + 60, 0.2, rot)} fill="#000" opacity={depth} />
          : (
            <>
              <path d={curtain(add(c, turn([-rx * 1.05, -ry * 1.12], rot)), add(c, turn([rx * 1.05, -ry * 1.12], rot)), ry * 1.15, Math.max(4, Math.round(rx / 4)), seed + 70)} fill="#2A0708" opacity={0.9} />
              <path d={cavity} fill={def.url('lich-under')} opacity={Math.min(1, depth * 1.7)} />
              <path d={cavity} fill="none" stroke={def.url('lich-rim')} strokeWidth={1.3} transform="translate(0 -0.6)" />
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
      <path d={lips(spine, w * 1.5, seed + 3, 0.2)} fill="#1A0A16" opacity={0.3} />
      <path d={lips(spine, w * 1.08, seed, 0.24)} fill={def.url('lich-lip')} stroke="#0C0705" strokeWidth={0.45} strokeOpacity={0.8} strokeLinejoin="round" />
      <path d={lips(spine, w * 0.94, seed + 1, 0.2)} fill={def.url('lich-fat')} />
      <path d={raw} fill={def.url('lich-raw')} />
      <clipPath id={def.id(id)}><path d={raw} /></clipPath>
      <g clipPath={def.url(id)}>
        <Fibers c={middle} r={span * 0.55} angle={deg + 74} seed={seed} />
        <path d={raw} fill="none" stroke="#0E0304" strokeWidth={2.4} opacity={0.35} />
        <path d={raw} fill="none" stroke={def.url('lich-rim')} strokeWidth={0.9} />
      </g>
      <path d={lips(spine, w * open * 1.18, seed + 7, 0.3)} fill="#2A0606" opacity={0.7} />
      <path d={lips(spine, w * open * 0.86, seed + 7, 0.3)} fill="#060102" />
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
      <path d={list.map(([a, b, len, n], k) => curtain(add(a, [1.2, 0]), add(b, [-1.2, 0]), len * 0.55, n, a[0] + k * 17)).join('')} fill="#A8301F" opacity={0.3} />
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
  const r = w * 0.5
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
  const [e, r] = [x + b * 0.5, w * 0.7]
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
        <ellipse cx={b * 0.8} cy={len * 0.72} rx={w * 0.7} ry={len * 0.26} fill={def.url('lich-rot')} />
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
        <ellipse cx={dx * 0.4} cy={dy * 0.4 + len * 0.3} rx={Math.abs(dx) * 0.45} ry={len * 0.3} fill={def.url('lich-clot')} />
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

// Fio de sangue em arco, grosso na saída e fino na ponta, seguido das gotas em que ele se quebra.
const jetOf = (len: number) => {
  const drops = [[0.8, -1.6, 0.9], [0.9, -0.2, 0.7], [0.97, 1.4, 0.95], [1.08, 3.6, 0.6]].map(([u, y, r]) => `M${num(len * u - r)} ${y}a${r} ${r * 0.8} 24 1 0 ${r * 2} 0a${r} ${r * 0.8} 24 1 0 ${-r * 2} 0Z`).join('')
  return `M0 -1.5C${num(len * 0.25)} -5.4 ${num(len * 0.5)} -5.4 ${num(len * 0.74)} -2.6C${num(len * 0.5)} -4.2 ${num(len * 0.25)} -3.4 0 1.3Z${drops}`
}
/** Jato de artéria que sai de at no sentido deg a cada batida do coração, com as gotas que ele solta. */
export function Spurt({ at: p, deg, len = 24, delay = 0, k = 1 }: { at: Pt; deg: number; len?: number; delay?: number; k?: number }) {
  if (useContext(Censored) || STILL) return null
  return (
    <g transform={`translate(${pt(p)}) scale(${k})`}>
      <g transform={`rotate(${deg})`}>
      <Loop {...MOVES.spurt} delay={delay}>
        <path d={jetOf(len)} fill="#7E1712" />
        <path d={`M1 -0.7C${num(len * 0.25)} -4.2 ${num(len * 0.42)} -4.6 ${num(len * 0.58)} -3.6`} fill="none" stroke="#D8604A" strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
      </Loop>
      </g>
      {[0, 1, 2].map((i) => {
        const a = (deg * Math.PI) / 180
        return (
          <Loop key={i} {...spray(len * (1.1 + i * 0.25) * Math.cos(a), len * 0.7 * Math.sin(a))} delay={delay + i * 0.06}>
            <circle r={num(1.3 - i * 0.3)} fill="#7E1712" />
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
