import type { CSSProperties } from 'react'
import { blob, ellipse, noise, num, pathOf, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import type { DragonEvent } from '../../monsters/Dragon'
import { Still } from '../Still'
import { prism } from './basalt'
import { MOSS, pick, ROCK, tufts, WATER, type Joren } from './layout'
import { Logs, Stones, type Stone } from './stones'

/*
 * O poço da Jorōgumo: verde-escuro e fundo, com a queda refletida em faixas que tremem, a espuma que ferve no pé dela e se
 * abre em anéis, as pedras de musgo com a linha d'água e o riacho que sai pela esquerda. A névoa engrossa com o dano dela
 * (mist) e no acerto do aluno a água espirra.
 */
const FALL: Pt = [112, 260]
const SHORE = 'M9 263C20 256 52 254 84 253.4H146C178 254 207 257.4 217 263C224 268.6 214 275 196 278.6C176 282.6 150 284.6 124 284.8C100 285 80 283 66 283.8C54 284.6 47 291 37 299C25 308.6 10 318 -4 328V291C4 287 12 283 14 279C5 275 1 268 9 263Z'

/** Lasca de brilho deitada na água, com as pontas finas. */
const glint = (x: number, y: number, w: number, h: number) => `M${num(x - w)} ${num(y)}Q${num(x)} ${num(y - h)} ${num(x + w)} ${num(y)}Q${num(x)} ${num(y + h)} ${num(x - w)} ${num(y)}Z`
// Reflexo da queda: faixas que se partem e se afastam do eixo quanto mais longe do pé dela.
const mirror = (seed: number, n: number, w: number) => samples(n).map((t, k) => glint(FALL[0] + (noise(seed + k) - 0.5) * (6 + t * 20), 263 + t * 20, w * (1 - t * 0.5) * pick(seed + k + 40, 0.35, 1.1), pick(seed + k + 80, 0.6, 1.5))).join('')
const MIRRORS = [mirror(100, 13, 22), mirror(200, 11, 15)]
// Pé dos paredões espelhado, e as ondas miúdas que recebem a lua do lado de cá.
const DARK = Array.from({ length: 26 }, (_, k) => {
  const x = noise(300 + k) < 0.5 ? pick(330 + k, 18, 74) : pick(330 + k, 150, 208)
  return glint(x, pick(360 + k, 257, 272), pick(390 + k, 6, 20), pick(420 + k, 0.7, 1.8))
}).join('')
const RIPPLES = Array.from({ length: 34 }, (_, k) => glint(pick(500 + k, 26, 212), pick(540 + k, 258, 283), pick(580 + k, 2.5, 9), pick(620 + k, 0.25, 0.6))).join('')

// Espuma no pé da queda, em três valores: a base na sombra, o corpo e o alto aceso.
const foam = (seed: number, n: number, lift: number, r: number) => Array.from({ length: n }, (_, k) => {
  const u = (k + noise(seed + k)) / n
  const swell = Math.sin(Math.PI * u)
  return blob([80 + u * 64, 261 - swell * lift * pick(seed + k + 30, 0.4, 1)], r * pick(seed + k + 60, 0.6, 1.3) * (0.6 + swell * 0.6), r * pick(seed + k + 90, 0.45, 0.8), seed + k * 7, 0.5)
}).join('')
const CHURN: [string, string, number][] = [[foam(700, 20, 9, 4.4), '#8FB5C6', 0.6], [foam(800, 30, 11, 2.9), '#D3E7EF', 0.7], [foam(900, 46, 12, 1.7), '#FFFFFF', 0.85]]
// Renda de espuma que a correnteza leva: anéis furados e bolhas soltas.
const lace = (seed: number) => Array.from({ length: 12 }, (_, k) => {
  const [x, y] = [pick(seed + k, 62, 168), pick(seed + k + 20, 262, 276)]
  const r = pick(seed + k + 40, 1.6, 5)
  return blob([x, y], r * 1.8, r * 0.34, seed + k * 5, 0.6) + (r > 3 ? blob([x + r * 0.3, y], r * 0.8, r * 0.14, seed + k * 5 + 2, 0.4) : '')
}).join('')
const LACE: [string, number, number][] = [[lace(1000), 9, 0], [lace(1100), 9, -4.5], [lace(1200), 12, -7]]

const drops = (seed: number) => Array.from({ length: 11 }, (_, k) => `M${num(pick(seed + k, 86, 140))} ${num(pick(seed + k + 20, 240, 260))}h.01`).join('')
const STONES: Stone[] = [[77, 262, 9, 7, 11], [147, 262.6, 10, 8, 23], [167, 266, 6.4, 4.4, 37], [27, 268, 14, 9, 43], [47, 272.4, 5, 3, 53, false], [203, 270, 12, 8, 61]]
const NEAR_STONES: Stone[] = [[186, 278, 6, 4, 71, false], [155, 282.6, 10, 6, 79], [92, 284, 7, 3.6, 89, false], [66, 285.4, 9, 5.6, 97], [46, 296, 5, 3.4, 103, false], [16, 281, 8, 6, 107], [12, 304, 6, 4, 113]]
// Seixos da beira, do lado de cá, metade dentro d'água.
const PEBBLES = Array.from({ length: 64 }, (_, k): [number, number, number] => {
  const [x, y] = polar(1, 8 + noise(1960 + k) * 124)
  return [114 + x * 104 + (noise(2030 + k) - 0.5) * 5, 268 + y * 16.4 + (noise(2100 + k) - 0.5) * 3, pick(2170 + k, 0.6, 2.4)]
})
const pebbles = (k: number, lift: number) => PEBBLES.map(([x, y, r]) => ellipse(x + lift, y - lift, r * k, r * k * 0.55)).map(pathOf).join('')

// Junco-de-pedra (石菖) nas margens, atrás das pedras da frente.
const SEDGE = tufts(57, 76, 284, 3, 12, 131) + tufts(146, 166, 281, 3, 13, 149) + tufts(180, 193, 277, 2, 9, 163)
const LOGS = [prism([204, 263], 5.4, 24, 189, 71), prism([53, 265], 4.8, 24, 186, 97)]

// Lascas de luz que descem o riacho, e a corredeira na saída do poço, onde o fundo é raso.
const CURRENTS = [0, 1].map((part) => Array.from({ length: 13 }, (_, k) => {
  const [t, side] = [noise(1700 + part * 30 + k), (noise(1720 + part * 30 + k) - 0.5) * (12 + noise(1700 + part * 30 + k) * 14)]
  const [x, y, w] = [48 - t * 48 + side * 0.5, 284 + t * 32 + side * 0.8, pick(1740 + part * 30 + k, 3, 8)]
  return `M${num(x + w)} ${num(y - w * 0.6)}Q${num(x + 0.6)} ${num(y - 0.5)} ${num(x - w)} ${num(y + w * 0.6)}Q${num(x - 0.6)} ${num(y + 0.5)} ${num(x + w)} ${num(y - w * 0.6)}Z`
}).join(''))
const RIFFLE = Array.from({ length: 16 }, (_, k) => {
  const u = noise(1800 + k)
  return blob([18 + u * 40, 283 + u * 4 + noise(1820 + k) * 5], pick(1840 + k, 1.4, 4.4), pick(1860 + k, 0.4, 0.9), 1880 + k, 0.6)
}).join('')

// Névoa: centro, raios, o quanto sobe e o período.
const MIST: [number, number, number, number, number, number][] = [[112, 238, 46, 34, -8, 7], [92, 252, 60, 18, -4, 9], [146, 250, 62, 17, -5, 8], [114, 214, 30, 36, -12, 11], [54, 262, 54, 11, -2, 10], [186, 262, 52, 11, -3, 12]]

// Respingo do acerto: gotas em leque e lâminas finas de água que sobem e arqueiam para fora.
const SPLASH = Array.from({ length: 16 }, (_, k): [string, string, number] => [num((k - 7.5) * 6.4 + (noise(k + 1500) - 0.5) * 8), num(-22 - Math.sin(((k + 0.5) / 16) * Math.PI) * 30 - noise(k + 1520) * 18), pick(k + 1540, 0.7, 1.9)])
const CROWN = [-1.3, -0.92, -0.5, -0.16, 0.24, 0.6, 0.98, 1.34].map((u, k) => {
  const h = pick(k + 1560, 14, 30) * (1.25 - Math.abs(u) * 0.5)
  const [base, tip, w]: [Pt, Pt, number] = [[u * 11, 3], [u * 35, -h * 0.62], pick(k + 1580, 1.4, 2.8)]
  return `M${pt(base)}Q${num(u * 17 - w)} ${num(-h * 1.5)} ${pt(tip)}Q${num(u * 17 + w)} ${num(-h * 1.24)} ${pt(base)}Z`
}).join('')

export const POOL_DEFS = (
  <>
    <radialGradient id="joren-pool-water" gradientUnits="userSpaceOnUse" cx={FALL[0]} cy="256" r="112" gradientTransform={`translate(${FALL[0]} 256) scale(1 0.3) translate(${-FALL[0]} -256)`}>
      <stop offset="0" stopColor="#A9CEDA" />
      <stop offset=".22" stopColor="#4E8290" />
      <stop offset=".5" stopColor="#1F4B50" />
      <stop offset="1" stopColor="#0D2627" />
    </radialGradient>
    <linearGradient id="joren-pool-stream" gradientUnits="userSpaceOnUse" x1="60" y1="282" x2="0" y2="324">
      <stop offset="0" stopColor={WATER.deep} stopOpacity={0} />
      <stop offset=".3" stopColor="#23474F" stopOpacity={0.85} />
      <stop offset="1" stopColor="#122A33" />
    </linearGradient>
    <radialGradient id="joren-pool-mist">
      <stop offset="0" stopColor="#E2EFF6" stopOpacity={0.72} />
      <stop offset=".5" stopColor="#D3E4EE" stopOpacity={0.3} />
      <stop offset="1" stopColor="#D3E4EE" stopOpacity={0} />
    </radialGradient>
    <clipPath id="joren-pool-shore"><path d={SHORE} /></clipPath>
  </>
)

const loop = (type: 'translate', values: string, dur: number, begin = 0) => !STILL && <animateTransform attributeName="transform" type={type} values={values} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />
const fade = (values: string, dur: number, begin = 0) => !STILL && <animate attributeName="opacity" values={values} dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" />

export function Pool({ mist, event }: Joren & { event: DragonEvent | null }) {
  return (
    <g>
      <Still name="joren-pool" box={[0, 246, 226, 84]}>
        <path d={SHORE} fill="none" stroke="#070D0E" strokeWidth={3.4} strokeLinejoin="round" opacity={0.6} />
        <path d={SHORE} fill="url(#joren-pool-water)" />
        <path d={SHORE} fill="url(#joren-pool-stream)" />
        <g clipPath="url(#joren-pool-shore)">
          <path d={DARK} fill="#061315" opacity={0.55} />
          <path d={RIPPLES} fill="#BFDCE4" opacity={0.32} />
          <path d={SHORE} fill="none" stroke="#050B0C" strokeWidth={2.6} opacity={0.45} />
        </g>
        <Logs list={LOGS} />
        <Stones list={STONES} />
        <path d={pebbles(1, 0)} fill={ROCK.base} />
        <path d={pebbles(0.6, 0.35)} fill={ROCK.lit} opacity={0.7} />
      </Still>

      <g clipPath="url(#joren-pool-shore)">
        {MIRRORS.map((d, k) => <path key={k} d={d} fill={WATER.foam} opacity={0.42 + k * 0.2}>{loop('translate', k ? '-1.6 0;1.8 0.3;-1.6 0' : '1.4 0;-1.8 -0.3;1.4 0', 2.3 + k * 0.8)}</path>)}
        {[0, 1, 2, 3].map((k) => (
          <ellipse key={k} cx={FALL[0]} cy={FALL[1] + 2} rx={50 + k * 12} ry={7 + k * 2} fill="none" stroke={WATER.foam} strokeWidth={0.55} strokeDasharray="26 5 44 9 13 7 60 12" opacity={0.2}>
            {!STILL && <animate attributeName="rx" values="22;106" dur="5.2s" begin={`${-k * 1.3}s`} repeatCount="indefinite" />}
            {!STILL && <animate attributeName="ry" values="3;20" dur="5.2s" begin={`${-k * 1.3}s`} repeatCount="indefinite" />}
            {fade('0;0.5;0.22;0', 5.2, -k * 1.3)}
          </ellipse>
        ))}
        {LACE.map(([d, dur, begin], k) => <path key={k} d={d} fill={WATER.foam} fillRule="evenodd" opacity={0.4}>{loop('translate', '6 -5;-26 9', dur, begin)}{fade('0;0.7;0.5;0', dur, begin)}</path>)}
        {CURRENTS.map((d, k) => <path key={k} d={d} fill="#CFE6EC" opacity={0.5}>{loop('translate', '9 -6;-15 10', 1.6, -k * 0.8)}{fade('0;0.75;0', 1.6, -k * 0.8)}</path>)}
        <path d={RIFFLE} fill={WATER.foam} opacity={0.6}>{loop('translate', '0.8 -0.4;-0.8 0.5;0.8 -0.4', 0.8)}</path>
      </g>
      {CHURN.map(([d, fill, o], k) => <path key={fill} d={d} fill={fill} opacity={o}>{loop('translate', k % 2 ? '0 0.6;0.8 -0.9;0 0.6' : '0.5 -0.8;-0.6 0.7;0.5 -0.8', 0.9 + k * 0.23)}</path>)}
      {[0, 1, 2].map((k) => (
        <path key={k} d={drops(1300 + k * 50)} stroke="#FFFFFF" strokeWidth={1.3 - k * 0.3} strokeLinecap="round" opacity={0.8}>
          {loop('translate', '0 8;-1 -7;-2 -10;-2 -6;-3 8', 1.1 + k * 0.27, -k * 0.4)}
          {fade('0;1;0.9;0.7;0', 1.1 + k * 0.27, -k * 0.4)}
        </path>
      ))}
      <path d={SEDGE} fill="none" stroke="#24402C" strokeWidth={1} strokeLinecap="round" />
      <path d={SEDGE} fill="none" stroke={MOSS.lit} strokeWidth={0.4} strokeLinecap="round" opacity={0.7} transform="translate(0.4 -0.2)" />
      <Stones list={NEAR_STONES} />
      <g className="joren-mists" style={{ opacity: mist }} fill="url(#joren-pool-mist)">
        {MIST.map(([x, y, rx, ry, up, dur], k) => (
          <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry}>
            {loop('translate', `0 2;${pt([k % 2 ? 5 : -5, up])};0 2`, dur, -k * 1.7)}
            {fade('0.65;1;0.65', dur, -k * 1.7)}
          </ellipse>
        ))}
      </g>
      <g key={event?.id} className={event ? `joren-${event.kind}` : undefined}>
        <g transform={`translate(${FALL[0]} ${FALL[1] + 6})`} fill="#E9F5FA">
          <path className="joren-crown" d={CROWN} opacity={0} />
          <g className="joren-splash">
            {SPLASH.map(([dx, dy, r], k) => <circle key={k} r={r} opacity={0} style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />)}
          </g>
        </g>
      </g>
    </g>
  )
}
