import type { CSSProperties } from 'react'
import { pt, samples, useDef } from '../../battle/art'
import { canopy, crest, grove, join, line, mass, pick, relief, type Height } from '../inari/HillsShape'
import { Fuji } from './Fuji'
import { type Scene } from './stage'

/*
 * O fundo em planos: Ōyama e a serra de Tanzawa, as cristas de Hakone, os morros de Sagami e a mata da beira do vale. De
 * longe para perto cada um é mais escuro, e a névoa que dorme nos vales separa um do outro.
 */
// Ōyama (Afuri-san), a montanha de romaria a oeste de Totsuka, à direita do Fuji, com os ombros de Tanzawa.
const OYAMA = relief([[-20, 216], [520, 212], [556, 200], [586, 188], [610, 172], [617, 172.6], [638, 187], [662, 194], [700, 199]], 0.7, 900)
const HAKONE = relief([[-20, 200], [186, 199], [212, 191], [240, 200], [266, 194], [294, 203], [322, 199], [356, 208], [424, 211], [472, 205], [500, 198], [524, 205], [552, 196], [580, 204], [612, 199], [644, 204], [670, 195], [700, 202]], 1.2, 1400)
const SAGAMI = relief([[-20, 214], [210, 212], [276, 217], [340, 219], [430, 219], [520, 215], [590, 218], [640, 212], [700, 210]], 1.8, 1900)
const NEAR: Height = (x) => 224 + Math.sin(x / 70) * 3 + Math.sin(x / 23) * 1.2

/** Contrafortes que descem da crista h: a face da esquerda no escuro e uma aresta estreita acesa do lado da lua. */
const buttress = (h: Height, x0: number, x1: number, step: number, deep: number, seed: number) => {
  const tops = samples(Math.round((x1 - x0) / step)).map((u, k) => {
    const x = x0 + u * (x1 - x0) + pick(seed + k, -0.45, 0.45) * step
    const foot = (dx: number, down: number) => pt([x + dx * step, h(x + dx * step) + down * deep * pick(seed + k + 40, 0.4, 1.2)])
    return { top: pt([x, h(x) + 0.3]), foot, run: pick(seed + k + 80, 0.35, 1) }
  })
  return {
    shade: tops.map(({ top, foot, run }) => `M${top}C${foot(-0.08, 0.3)} ${foot(-run, 0.5)} ${foot(-run * 1.1, 1)}Q${foot(-0.2, 0.9)} ${foot(0.14, 0.94)}Q${foot(0.16, 0.4)} ${top}Z`).join(''),
    lit: tops.map(({ top, foot, run }) => `M${top}Q${foot(0.14, 0.4)} ${foot(0.16, 0.9)}Q${foot(run * 0.5, 0.5)} ${top}Z`).join(''),
  }
}
const OYAMA_FOLDS = buttress(OYAMA, 560, 690, 6.5, 24, 50)
const HAKONE_FOLDS = buttress(HAKONE, 196, 690, 12, 11, 250)
// Mata dos morros: fileiras de copas da mais longe à mais perto, e os cedros (sugi) em ponta na crista de trás.
const FAR_WOOD = grove(SAGAMI, 196, 690, 5.6, 7, 700, 0.6)
const NEAR_WOOD = join([grove(NEAR, 190, 690, 8.4, 11, 500, 0.35), ...[3, 8].map((drop, k) => canopy(NEAR, 190, 690, drop, 4.6, 800 + k * 60))])

// O rio Kashio, que corre pelo vale de Totsuka entre as cristas e as colinas, com os brilhos da lua na água.
const RIVER = 'M186 214Q240 211.4 300 212.6Q360 210 420 213Q480 216 540 212Q580 210 620 213L620 215.6Q580 212.6 540 214.6Q480 218.6 420 215.6Q360 212.6 300 215Q240 213.6 186 216Z'
const GLINTS = [[484, 214.7, 4], [499, 214.4, 6], [545, 212.7, 9], [556, 212.5, 6], [566, 212.2, 4]]
// A ponte de madeira de Yoshida (Yoshida-ōhashi) sobre o Kashio, a da gravura de Totsuka no Tōkaidō de Hiroshige:
// o tabuleiro em arco, os pilares e o guarda-corpo.
const BRIDGE = 'M372 213Q386 208.6 400 213'
const BRIDGE_PIERS = [376, 382, 388, 394]
// Névoa deitada nos vales: x, y, meia largura, meia altura; a de trás solta o Fuji das cristas, a da frente as solta dos morros.
const HIGH_MIST = [[250, 206, 90, 7], [372, 208, 110, 7], [500, 206, 100, 7], [636, 203, 80, 7]]
const VALLEY_MIST = [[230, 218, 80, 6], [330, 219, 90, 6], [452, 221, 90, 6], [560, 218, 90, 6], [650, 217, 70, 6]]

export function Distance({ dawn }: Scene) {
  const def = useDef()
  const mist = (list: number[][]) => list.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('far-mist')} />)
  const wood = dawn ? '#4A4632' : '#131C2A'
  return (
    <g>
      <defs>
        {/* Cada serra escurece na crista e clareia para o pé, onde a névoa começa. */}
        {(dawn ? [['oyama', '#6E6488', '#C49098'], ['hakone', '#5C5676', '#B88C90'], ['sagami', '#4E4A54', '#8E7468']] : [['oyama', '#2E3E70', '#4A5C92'], ['hakone', '#24325E', '#40528A'], ['sagami', '#1B2747', '#33446F']]).map(([id, top, foot], i) => (
          <linearGradient key={id} id={def.id(`far-${id}`)} gradientUnits="userSpaceOnUse" x1="0" y1={[172, 196, 211][i]} x2="0" y2={[212, 218, 232][i]}>
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={foot} />
          </linearGradient>
        ))}
        <radialGradient id={def.id('far-mist')}>
          <stop offset="0" stopColor={dawn ? '#FFDCC4' : '#93A6D8'} stopOpacity={dawn ? 0.6 : 0.42} />
          <stop offset="1" stopColor={dawn ? '#FFDCC4' : '#93A6D8'} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Fuji dawn={dawn} />
      <path d={mass(OYAMA, 240)} fill={def.url('far-oyama')} />
      <path d={OYAMA_FOLDS.shade} fill={dawn ? '#4E4870' : '#1C2A58'} opacity={0.28} />
      <path d={OYAMA_FOLDS.lit} fill={dawn ? '#F4B8A0' : '#92A6DC'} opacity={0.18} />
      {mist(HIGH_MIST)}
      <path d={mass(HAKONE, 240)} fill={def.url('far-hakone')} />
      <path d={HAKONE_FOLDS.shade} fill={dawn ? '#48425E' : '#172247'} opacity={0.15} />
      <path d={HAKONE_FOLDS.lit} fill={dawn ? '#F0B098' : '#8498D0'} opacity={0.08} />
      <path d={line(crest(HAKONE, 190))} fill="none" stroke={dawn ? '#FFCEB4' : '#A6B8E6'} strokeWidth={0.5} opacity={0.32} />
      <path d={RIVER} fill={dawn ? '#E8C0AE' : '#6076AC'} opacity={0.9} />
      <g fill="none" stroke={dawn ? '#5A4A3A' : '#141826'}>
        <path d={BRIDGE} strokeWidth={1.4} />
        <path d={BRIDGE} strokeWidth={0.4} transform="translate(0 -2)" />
        <path d={BRIDGE_PIERS.map((x) => `M${x} ${x < 386 ? 211.4 : 211}V216`).join('')} strokeWidth={0.6} />
      </g>
      {mist(VALLEY_MIST)}
      <path d={mass(SAGAMI, 240) + FAR_WOOD.body} fill={def.url('far-sagami')} />
      <path d={FAR_WOOD.lit} fill="none" stroke={dawn ? '#E8AE88' : '#6A80B4'} strokeWidth={0.5} strokeLinecap="round" opacity={0.5} />
      <path d={mass(NEAR, 250) + NEAR_WOOD.body} fill={wood} />
      <path d={NEAR_WOOD.lit} fill="none" stroke={dawn ? '#A88E50' : '#40566E'} strokeWidth={0.45} strokeLinecap="round" opacity={0.42} />
    </g>
  )
}

/** A lua tremendo no rio. */
export const RiverGlints = () => (
  <g>
    {GLINTS.map(([x, y, w], i) => (
      <path key={x} className="odo-star" d={`M${x - w / 2} ${y}h${w}`} stroke="#F4ECD0" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} style={{ '--i': i } as CSSProperties} />
    ))}
  </g>
)
