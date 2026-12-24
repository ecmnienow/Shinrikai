import type { CSSProperties } from 'react'
import { num, samples, useDef, type Pt } from '../../battle/art'
import { pick } from '../inari/HillsShape'
import { MOON } from './stage'

/*
 * Nuvens que vão cobrindo a lua, desfiadas pelo vento de outono. Nada tem contorno: cada uma é um punhado de tufos macios
 * pintados duas vezes, primeiro acesos pela lua (creme perto dela, azul longe) e depois o miolo escuro, um pouco menor e
 * empurrado para o lado de lá. O que sobra aceso na beira é o forro de prata.
 */
type Puff = [x: number, y: number, rx: number, ry: number, tilt: number]
const roll = (x: number, y: number, r: number, seed: number) => {
  const puffs = samples(15).map((u, k): Puff => {
    const swell = Math.sin((0.06 + u * 0.88) * Math.PI) * pick(seed + k, 0.4, 1.15)
    const [rx, ry] = [r * pick(seed + k + 20, 0.42, 0.78), r * (0.1 + 0.24 * swell)]
    return [x + (u - 0.5) * r * 3.8, y - ry * 0.75 + (u - 0.5) * r * pick(seed + 90, -0.3, 0.3) + (k % 2) * r * 0.1, rx, ry, pick(seed + k + 40, -14, 4)]
  })
  const wisps = [-1.7, -1, -0.2, 0.7, 1.5, 2.1].map((u, k): Puff => [x + u * r, y + pick(seed + k + 60, -0.3, 0.34) * r, r * pick(seed + k + 70, 0.7, 1.4), r * pick(seed + k + 80, 0.04, 0.09), pick(seed + k, -10, 2)])
  const [dx, dy] = [x - MOON[0], y - MOON[1]]
  const far = Math.hypot(dx, dy) || 1
  // O miolo foge da lua e pende um pouco para baixo, que é onde a nuvem engrossa.
  const away: Pt = [(dx / far) * r * 0.05, (dy / far) * r * 0.05 + r * 0.045]
  return { puffs, wisps, cores: puffs.map(([px, py, rx, ry, tilt]): Puff => [px + away[0], py + away[1], rx * 0.9, ry * 0.84, tilt]) }
}
// Cada faixa traz mais uma para cima da lua; a última é a do amanhecer.
const CLOUDS = ([[502, 72, 30], [596, 54, 28], [552, 84, 36], [522, 44, 26]] as const).map(([x, y, r], k) => roll(x, y, r, 40 + k * 100))
// Aceso por faixas de distância da lua: creme rente a ela, prata e por fim só o azul da noite.
const near = ([x, y]: Puff) => Math.min(2, Math.floor(Math.hypot(x - MOON[0], y - MOON[1]) / 30))
const NIGHT = ['#FFF3D6', '#C9D0EC', '#7F8EC2']
const DAWN = ['#FFD6B4', '#FFC2A0', '#F0A898']

export function Clouds({ s, dawn }: { s: number; dawn: boolean }) {
  const def = useDef()
  const tufts = (list: Puff[], fill: (p: Puff) => string, dy = 0) => list.map((p, k) => (
    <ellipse key={k} rx={num(p[2])} ry={num(p[3])} transform={`translate(${num(p[0])} ${num(p[1] + dy)}) rotate(${num(p[4])})`} fill={def.url(fill(p))} />
  ))
  return (
    <g className="odo-clouds">
      <defs>
        {(dawn ? DAWN : NIGHT).map((color, i) => (
          <radialGradient key={color} id={def.id(`cloud-lit-${i}`)}>
            <stop offset="0" stopColor={color} stopOpacity={0.9} />
            <stop offset=".62" stopColor={color} stopOpacity={0.6} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </radialGradient>
        ))}
        <radialGradient id={def.id('cloud-core')}>
          <stop offset="0" stopColor={dawn ? '#75698E' : '#27315C'} stopOpacity={0.92} />
          <stop offset=".58" stopColor={dawn ? '#85749A' : '#2D3966'} stopOpacity={0.72} />
          <stop offset="1" stopColor={dawn ? '#85749A' : '#2D3966'} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('cloud-wisp')}>
          <stop offset="0" stopColor={dawn ? '#F4B49C' : '#8896C4'} stopOpacity={0.4} />
          <stop offset="1" stopColor={dawn ? '#F4B49C' : '#8896C4'} stopOpacity={0} />
        </radialGradient>
      </defs>
      {CLOUDS.slice(0, s).map(({ puffs, cores, wisps }, i) => (
        <g key={i} className="odo-cloud" style={{ '--i': i } as CSSProperties}>
          {tufts(wisps, () => 'cloud-wisp')}
          {/* Asayake: no amanhecer o sol, ainda abaixo do horizonte, acende a barriga das nuvens, não o alto. */}
          {tufts(puffs, (p) => `cloud-lit-${dawn ? i % 3 : near(p)}`, dawn ? 3 : 0)}
          {tufts(cores, () => 'cloud-core', dawn ? -2.4 : 0)}
        </g>
      ))}
    </g>
  )
}
