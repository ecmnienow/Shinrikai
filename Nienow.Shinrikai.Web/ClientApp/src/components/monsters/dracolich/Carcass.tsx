import { useContext } from 'react'
import { blob, Censored, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { Crow } from '../../scenes/Nastrond'
import { long, Ossa } from '../parts/Skeleton'
import { HitBurst } from './Bursts'
import { BLOOD, BLOOD_DARK, BLOOD_LIGHT, Bubbles, CLOT, Flies, Maggots, Tube } from './flesh'
import { Loop, MOVES } from './Loop'
import { Swimmer } from './Serpent'
import { vars } from './wounded'

/*
 * Derrotado: o gás estoura a barriga, o sangue se espalha pelo rio, as serpentes abandonam a carcaça a nado e um corvo
 * puxa uma tripa do talho, enquanto as larvas e as moscas tomam conta.
 */
const PUDDLES: [Pt, number][] = [[[170, 309], 20], [[300, 310], 14], [[430, 310], 34], [[560, 309], 20], [[630, 310], 11]]
const BONES = [long([112, 307], [136, 303], 4), long([584, 306], [606, 309], 4.4), long([318, 308], [334, 304], 3.4)]
const TEETH = samples(11).map((u, k): [number, number, number] => [96 + u * 150 + noise(k + 1900) * 14, 304 + noise(k + 1920) * 6, noise(k + 1940) * 360])
const PULLED = 'M396 292C384 300 372 292 360 296C352 298.6 346 296 339 297'

export function Carcass() {
  if (useContext(Censored)) return null
  return (
    <g>
      {PUDDLES.map(([[x, y], r], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g className="lich-pool" style={vars({ '--d': k * 0.25 })}>
            <path d={blob([0, 0.6], r * 1.5, r * 0.22, 520 + k * 7, 0.4)} fill="#3C0708" opacity={0.9} />
            <path d={blob([0, 0], r, r * 0.15, 500 + k * 7, 0.4)} fill={BLOOD} stroke={BLOOD_DARK} strokeWidth={0.6} />
            <ellipse cx={-r * 0.3} cy={-r * 0.05} rx={r * 0.3} ry={r * 0.04} fill={BLOOD_LIGHT} opacity={0.6} />
          </g>
        </g>
      ))}
      {BONES.map((art, k) => <Ossa key={k} art={art} />)}
      {TEETH.map(([x, y, deg], k) => <path key={k} d="M-1.3 -2.6C-1 0 -0.4 2.4 0.6 3.8C1.2 1.6 1.5 -0.8 1.4 -2.6Z" transform={`translate(${num(x)} ${num(y)}) rotate(${num(deg)})`} fill="#ECE4CC" stroke="#5A4A36" strokeWidth={0.4} />)}
      {/* O corvo finca as patas e puxa; a tripa estica a partir do talho. */}
      <g transform="translate(396 292)">
        <Loop {...MOVES.tug}><g transform="translate(-396 -292)"><Tube d={PULLED} w={4} /></g></Loop>
      </g>
      <Loop {...MOVES.tugger}><Crow at={[329, 306]} flip seed={1960} k={1.15} /></Loop>
      <Maggots at={[414, 296]} n={12} seed={1970} r={13} />
      <Maggots at={[486, 298]} n={9} seed={1990} r={10} />
      <Bubbles list={([[402, 300], [440, 303], [468, 302], [520, 304]] as Pt[]).map((p, k): [Pt, number] => [p, 2.4 + k * 0.5])} />
      <Flies at={[430, 262]} n={6} seed={2010} r={30} />
      <Flies at={[150, 268]} n={3} seed={2030} r={18} />
      <Swimmer from={[372, 308]} dir={-1} delay={1.4} />
      <Swimmer from={[486, 311]} dir={1} k={0.9} delay={2} />
      <Swimmer from={[440, 306]} dir={-1} k={0.8} delay={2.9} />
      {!STILL && <HitBurst at={[400, 280]} seed={2050} big />}
      <path d={`M${pt([384, 289])}C392 284 404 290 412 285`} fill="none" stroke={CLOT} strokeWidth={3} strokeLinecap="round" />
    </g>
  )
}
