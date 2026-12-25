import { num, useDef } from '../../battle/art'
import { H, PALETTE, W, type Season } from './layout'
import { stack, type Bank, type Stack } from './skyClouds'

/**
 * Céu de Yakushima, por estação: a manhã úmida da primavera, com nuvens que se abrem; o poente em brasa do verão, depois da
 * chuva, como na foto; o azul limpo do outono, riscado de cirros; e o teto prateado do inverno, com o vento noroeste.
 */
// Degradê do zênite ao horizonte: [altura, cor].
const AIR: [number, string][][] = [
  [[0, '#6FA6DA'], [110, '#A9CBE6'], [200, '#DCE6EA'], [270, '#F6EADC']],
  [[0, '#7E8EDC'], [80, '#8C98DC'], [160, '#ACA2D2'], [220, '#D2B2CC'], [275, '#F2C4C4']],
  [[0, '#2C66B4'], [110, '#5A94D0'], [200, '#A6C8E2'], [270, '#F0E4CC']],
  [[0, '#7486A0'], [110, '#9CAABC'], [200, '#C4CCD4'], [270, '#E2E2DE']],
]
// Clarões do ar, por trás das nuvens: [x, y, rx, ry, cor, força].
type Glow = [number, number, number, number, string, number]
const GLOWS: Glow[][] = [
  [[1180, 90, 400, 200, '#FFFAF0', 0.75], [640, 262, 460, 80, '#FFF3E6', 0.7]],
  [
    [240, 40, 420, 210, '#FFC79A', 1], [470, 130, 300, 190, '#FFB070', 0.95], [600, 40, 330, 150, '#FA7E62', 0.95],
    [610, 170, 210, 110, '#F88A7C', 0.8], [1010, 120, 150, 90, '#FFDDB8', 0.8], [660, 262, 260, 70, '#FFD0C4', 0.8],
  ],
  [[1240, 170, 420, 190, '#FFF0D0', 0.8], [660, 268, 480, 80, '#FFEBCB', 0.75]],
  [[760, 236, 460, 90, '#F6EEE0', 0.8], [980, 80, 260, 120, '#DCE4EC', 0.5]],
]
type Ink = [number, string][]
// Camada de nuvens: o campo, as cores (ao longo do quadro) do corpo, da luz e da sombra, e a opacidade de cada pilha.
type Layer = { bank: Bank; ink: Ink; lit: Ink; dark: Ink; o: [number, number, number] }
const flat = (ink: string): Ink => [[0, ink], [1280, ink]]
const LAYERS: Layer[][] = [
  [
    { bank: { seed: 40, wind: -8, along: 210, across: 46, warp: 90, masses: [[420, 60, 260, 90, 0.16], [980, 60, 220, 70, 0.12], [680, 120, 160, 60, -0.16]], from: 0.5, to: 0.8, sun: [16, -12] }, ink: flat('#EEF1F4'), lit: flat('#FFFFFF'), dark: flat('#A9B8CB'), o: [0.3, 0.34, 0.2] },
    { bank: { seed: 77, wind: -3, along: 260, across: 24, warp: 60, masses: [[720, 214, 400, 34, 0.2], [600, 60, 500, 90, -0.2]], from: 0.52, to: 0.8, sun: [12, -10] }, ink: flat('#F4F1EE'), lit: flat('#FFFFFF'), dark: flat('#B4BFCE'), o: [0.26, 0.3, 0.16] },
  ],
  [
    // Véu alto em leque, do ouro ao coral e ao lilás.
    { bank: { seed: 12, wind: -24, along: 330, across: 58, warp: 190, masses: [[330, 40, 260, 160, 0.1], [600, 60, 260, 110, 0.12], [930, 80, 120, 80, -0.14]], from: 0.42, to: 0.78, sun: [-14, 12] }, ink: [[200, '#FFCE9E'], [420, '#FFB66E'], [600, '#F9775E'], [760, '#D46C8C'], [900, '#B08CC4'], [1080, '#F0C0B8'], [1280, '#E4B4C0']], lit: [[200, '#FFE9C0'], [520, '#FFE07C'], [680, '#FFA878'], [900, '#E6B4D0'], [1040, '#FFE6C4'], [1280, '#FFD8C0']], dark: [[200, '#E08C8C'], [520, '#E4584E'], [700, '#B85478'], [900, '#7E70B4'], [1280, '#B68CB0']], o: [0.17, 0.24, 0.18] },
    // A labareda amarela que desce para o fundo do vale e o tufo pêssego ao lado dela.
    { bank: { seed: 246, wind: 46, along: 260, across: 34, warp: 90, masses: [[540, 112, 64, 40, 0.24], [592, 164, 60, 36, 0.3], [640, 214, 46, 30, 0.24], [350, 74, 120, 50, 0.1], [900, 60, 230, 200, -0.5], [220, 130, 120, 60, -0.2], [560, -10, 110, 50, -0.34]], from: 0.6, to: 0.98, sun: [-12, -8] }, ink: [[300, '#FFE0A0'], [560, '#FFD874'], [700, '#FFB890']], lit: flat('#FFF0B0'), dark: flat('#F08A5C'), o: [0.2, 0.2, 0.12] },
    // Nuvens baixas do lado de lá, já na sombra: violeta por baixo, com a borda ainda acesa.
    { bank: { seed: 318, wind: -6, along: 170, across: 34, warp: 90, masses: [[392, 2, 60, 26, 0.36], [770, 98, 110, 34, 0.24], [690, 84, 54, 26, 0.2], [860, 176, 210, 30, 0.16], [300, 150, 120, 60, -0.3], [540, 110, 90, 90, -0.24], [574, 184, 60, 26, -0.3], [940, 60, 60, 50, -0.1]], from: 0.54, to: 0.86, sun: [-10, -14] }, ink: [[360, '#A4587C'], [660, '#DC7484'], [780, '#A0689C'], [900, '#A494CC'], [1100, '#D8B0C8']], lit: [[360, '#F4A088'], [690, '#FFC49C'], [820, '#F0A4B0'], [1000, '#F8DCE0'], [1280, '#FFE0CC']], dark: [[360, '#6E3E68'], [760, '#744C8C'], [900, '#7480C4'], [1280, '#9C88BC']], o: [0.24, 0.3, 0.2] },
    // Riscos deitados junto do horizonte.
    { bank: { seed: 431, wind: -7, along: 190, across: 19, warp: 110, masses: [[850, 196, 200, 40, 0.24], [700, 50, 900, 110, -0.45], [330, 210, 220, 90, -0.4]], from: 0.54, to: 0.9, sun: [-6, -8] }, ink: flat('#C4B4DC'), lit: flat('#FFDCE0'), dark: flat('#7C90D0'), o: [0.2, 0.28, 0.2] },
  ],
  [
    { bank: { seed: 58, wind: -17, along: 380, across: 40, warp: 170, masses: [[520, 60, 260, 70, 0.12], [900, 90, 260, 60, 0.08], [760, 30, 120, 60, -0.1]], from: 0.52, to: 0.88, sun: [14, -12] }, ink: flat('#F4F6F6'), lit: flat('#FFFFFF'), dark: flat('#A8C4E0'), o: [0.16, 0.24, 0.08] },
    { bank: { seed: 91, wind: -2, along: 300, across: 22, warp: 80, masses: [[720, 226, 420, 22, 0.24], [640, 80, 700, 100, -0.4]], from: 0.54, to: 0.84, sun: [10, -8] }, ink: flat('#FBEFD8'), lit: flat('#FFFFF2'), dark: flat('#C6CCD4'), o: [0.2, 0.26, 0.12] },
  ],
  [
    { bank: { seed: 63, wind: 7, along: 240, across: 48, warp: 80, masses: [[400, 40, 300, 90, 0.12], [900, 40, 330, 80, 0.12], [700, 100, 90, 40, -0.14]], from: 0.38, to: 0.76, sun: [10, 16] }, ink: flat('#A7B1BE'), lit: flat('#EEF1F2'), dark: flat('#66748A'), o: [0.24, 0.26, 0.22] },
    { bank: { seed: 142, wind: 4, along: 260, across: 20, warp: 50, masses: [[760, 206, 420, 40, 0.2], [700, 50, 800, 90, -0.3]], from: 0.5, to: 0.82, sun: [8, 12] }, ink: flat('#C3CAD2'), lit: flat('#F6F4EE'), dark: flat('#8A96A8'), o: [0.24, 0.28, 0.18] },
  ],
]
const cache = new Map<Season, Stack[]>()
const stacksOf = (s: Season) => cache.get(s) ?? cache.set(s, LAYERS[s].map(({ bank }) => stack(bank))).get(s)!

export function Sky({ s }: { s: Season }) {
  const def = useDef()
  const stacks = stacksOf(s)
  const ramp = (id: string, ink: Ink) => (
    <linearGradient key={id} id={def.id(id)} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
      {ink.map(([x, c]) => <stop key={x} offset={num((x / W) * 100) + '%'} stopColor={c} />)}
    </linearGradient>
  )
  return (
    <g>
      <defs>
        <linearGradient id={def.id('yk-air')} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={H}>
          {AIR[s].map(([y, c]) => <stop key={y} offset={`${num((y / H) * 100)}%`} stopColor={c} />)}
        </linearGradient>
        {GLOWS[s].map(([, , , , c], k) => (
          <radialGradient key={k} id={def.id(`yk-glow-${k}`)}>
            <stop offset="0" stopColor={c} />
            <stop offset="0.45" stopColor={c} stopOpacity="0.62" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        {LAYERS[s].flatMap((l, k) => [ramp(`yk-body-${k}`, l.ink), ramp(`yk-lit-${k}`, l.lit), ramp(`yk-dark-${k}`, l.dark)])}
        <linearGradient id={def.id('yk-low')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.haze[s]} stopOpacity="0" />
          <stop offset="1" stopColor={PALETTE.haze[s]} stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('yk-air')} />
      {GLOWS[s].map(([x, y, rx, ry, , o], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill={def.url(`yk-glow-${k}`)} opacity={o} />)}
      {stacks.map(({ body, lit, dark }, k) => (
        <g key={k}>
          {([['body', body], ['dark', dark], ['lit', lit]] as const).map(([part, paths], j) => (
            <g key={part} fill={def.url(`yk-${part}-${k}`)} fillOpacity={LAYERS[s][k].o[[0, 2, 1][j]]}>
              {paths.map((d, i) => <path key={i} d={d} fillRule="evenodd" />)}
            </g>
          ))}
        </g>
      ))}
      {/* O ar grosso junto da serra lava o pé das nuvens. */}
      <rect y="180" width={W} height="100" fill={def.url('yk-low')} />
    </g>
  )
}
