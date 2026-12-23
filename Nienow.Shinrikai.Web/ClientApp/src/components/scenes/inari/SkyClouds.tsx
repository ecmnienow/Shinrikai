import { blob, noise, num, useDef, type Pt } from '../../battle/art'
import { DAWN, MOON, NIGHT } from './layout'
import { lerp, pick } from './HillsShape'

/*
 * Estratocúmulos da madrugada. Cada nuvem é um banco de lóbulos sobre uma base quase reta: primeiro a mesma silhueta
 * puxada para a lua com o forro de prata (degradê centrado nela, que acende a borda mais perto), depois o corpo escuro e,
 * em cada lóbulo, a barriga da massa. No amanhecer entra por cima a versão rosada, acesa por baixo.
 */
type Lobe = [number, number, number, number, number]
type Bank = { at: Pt; lobes: Lobe[]; body: string; toMoon: Pt; still?: boolean }

const bank = (x: number, y: number, w: number, h: number, seed: number, still = false): Bank => {
  const n = Math.max(7, Math.round(w / 5))
  const lobes = Array.from({ length: n }, (_, k): Lobe => {
    const u = (k + 0.5) / n
    const swell = Math.sin(u * Math.PI) * pick(seed + k, 0.35, 1.15) + 0.14
    const ry = h * swell * 0.6
    return [x + (u - 0.5) * w * 1.9, y - ry * 0.7, (w / n) * pick(seed + k + 20, 1.4, 2.8), ry, seed + k * 13]
  })
  const base: Lobe[] = [[x - w * 0.3, y - h * 0.02, w * 0.62, h * 0.16, seed + 7], [x + w * 0.34, y + h * 0.03, w * 0.58, h * 0.14, seed + 9]]
  const [dx, dy] = [MOON[0] - x, MOON[1] - (y - h)]
  const far = Math.hypot(dx, dy) || 1
  return { at: [x, y], lobes, body: [...lobes, ...base].map(([cx, cy, rx, ry, k]) => blob([cx, cy], rx, ry, k, 0.26)).join(''), toMoon: [(dx / far) * 0.9, Math.min(-0.5, (dy / far) * 1.1)], still }
}

// As quatro primeiras chegam uma a uma e cobrem a lua; a última é o banco parado sobre a serra da esquerda.
const BANKS = [
  bank(616, 78, 54, 25, 3100), bank(516, 62, 42, 19, 3200), bank(566, 92, 62, 32, 3300), bank(470, 88, 50, 20, 3400), bank(66, 126, 84, 15, 3500, true),
]
// Fiapos soltos do vento em volta de cada banco: elipses finas de borda macia.
const strands = ({ at: [x, y], lobes }: Bank) => [0, 1, 2, 3].map((k) => {
  const w = lobes.length * 9
  return [x + pick(k + x, -0.9, 0.9) * w, y + lerp(-2, 9, noise(k + y)), w * pick(k + x + 9, 0.4, 0.8), pick(k + y + 5, 1.6, 3.4)]
})

function Cloud({ cloud, s, delay }: { cloud: Bank; s: number; delay: number }) {
  const def = useDef()
  const { lobes, body, toMoon } = cloud
  return (
    <g className="inari-cloud" style={{ animationDelay: `${delay}s` }}>
      {strands(cloud).map(([x, y, rx, ry]) => <ellipse key={x} cx={num(x)} cy={num(y)} rx={num(rx)} ry={num(ry)} fill={def.url('inari-sky-strand')} />)}
      <g className="inari-dawn" opacity={1 - DAWN[s] * 0.7}>
        <path d={body} fill={def.url('inari-sky-lining')} transform={`translate(${toMoon.map(num).join(' ')})`} />
      </g>
      <path d={body} fill={def.url('inari-sky-cloud')} />
      {lobes.map(([x, y, rx, ry, k]) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx * 0.95)} ry={num(ry * 0.95)} fill={def.url('inari-sky-lobe')} opacity={cloud.still ? 0.5 : 0.85} />)}
      <g className="inari-dawn" opacity={DAWN[s]}>
        <path d={body} fill={def.url('inari-sky-cloud-dawn')} />
        {lobes.map(([x, y, rx, ry, k]) => <ellipse key={k} cx={num(x)} cy={num(y)} rx={num(rx * 0.95)} ry={num(ry * 0.9)} fill={def.url('inari-sky-lobe-dawn')} />)}
      </g>
    </g>
  )
}

/** Nuvens: a cada faixa de vida mais uma cobre a lua (e a cura as desfaz). */
export function SkyClouds({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('inari-sky-lining')} gradientUnits="userSpaceOnUse" cx={MOON[0]} cy={MOON[1]} r="150">
          <stop offset="0" stopColor="#FFFDF0" />
          <stop offset=".3" stopColor="#D3DEFF" />
          <stop offset=".62" stopColor="#7C8EC6" />
          <stop offset="1" stopColor="#46557F" />
        </radialGradient>
        <linearGradient id={def.id('inari-sky-cloud')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4A5A8A" />
          <stop offset=".45" stopColor="#2A3660" stopOpacity={0.98} />
          <stop offset="1" stopColor="#1E294E" stopOpacity={0.94} />
        </linearGradient>
        {/* Volume do lóbulo: claro no alto à direita, escuro embaixo, e sem borda. */}
        <radialGradient id={def.id('inari-sky-lobe')} cx=".6" cy=".3" r=".62">
          <stop offset="0" stopColor="#8D9ED2" stopOpacity={0.62} />
          <stop offset=".45" stopColor="#5566A0" stopOpacity={0.3} />
          <stop offset="1" stopColor="#18213F" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('inari-sky-strand')}>
          <stop offset="0" stopColor="#5C6CA0" stopOpacity={0.5} />
          <stop offset="1" stopColor="#5C6CA0" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('inari-sky-cloud-dawn')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8B7FA8" />
          <stop offset=".55" stopColor="#C58E9E" />
          <stop offset="1" stopColor="#FFC08E" />
        </linearGradient>
        <radialGradient id={def.id('inari-sky-lobe-dawn')} cx=".42" cy=".86" r=".7">
          <stop offset="0" stopColor="#FFD9A6" stopOpacity={0.4} />
          <stop offset=".45" stopColor="#F0A08E" stopOpacity={0.2} />
          <stop offset="1" stopColor="#7E74A0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Cloud cloud={BANKS[4]} s={s} delay={-6} />
      {BANKS.slice(0, 4).map((cloud, k) => <g key={k} className="inari-dawn" opacity={k < s ? 1 : 0}><Cloud cloud={cloud} s={s} delay={-k * 3} /></g>)}
      {/* A lua atrás da nuvem grossa ainda clareia o miolo dela. */}
      <ellipse className="inari-dawn" cx={MOON[0]} cy={MOON[1] + 4} rx="44" ry="26" fill={def.url('inari-sky-halo')} opacity={s === 2 || s === 3 ? 0.5 * NIGHT[s] : 0} />
    </g>
  )
}
