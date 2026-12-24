import { blob, noise, num, useDef } from '../../battle/art'
import { disc } from './house'
import { tone, type Scene } from './stage'

// Sobrado da Mizumoto-ya: a parede de reboco, a janela de ripas rebocadas (mushiko-mado) e a parede corta-fogo (udatsu).
const WALL = 'M0 126H184V171H0Z'
// Sombra do beiral no reboco, com a borda ondulada pelas pontas das telhas.
const EAVE_SHADOW = `M0 126H184V134${Array.from({ length: 23 }, () => 'q-4 2.8 -8 0').join('')}Z`
const EAVE_PENUMBRA = `M0 126H184V138${Array.from({ length: 23 }, () => 'q-4 3 -8 0').join('')}Z`
// Pontas dos caibros (taruki) debaixo das telhas.
const RAFTERS = Array.from({ length: 23 }, (_, k) => `M${3 + k * 8} 128.6h3v2.2h-3Z`).join('')
const RAFTER_FACES = Array.from({ length: 23 }, (_, k) => `M${5.4 + k * 8} 128.6v2.2`).join('')
// Reboco: as passadas da desempenadeira, as manchas do tempo, o escorrido da chuva sob a janela e o pé úmido da parede.
const TROWEL = Array.from({ length: 34 }, (_, k) => {
  const [x, y] = [noise(k + 610) * 176, 140 + noise(k + 640) * 26]
  return x > 32 && x < 156 && y < 170 ? '' : `M${num(x)} ${num(y)}q${num(4 + noise(k) * 5)} ${num(noise(k + 5) * 3 - 3)} ${num(9 + noise(k + 9) * 8)} ${num(noise(k + 13) * 2 - 1)}`
}).join('')
const BLOTCHES = [[20, 146, 15, 7], [172, 150, 9, 10], [6, 160, 9, 8], [164, 164, 13, 5], [30, 136, 9, 4]].map(([x, y, rx, ry], i) => blob([x, y], rx, ry, 700 + i * 20, 0.5)).join('')
const STREAKS = [[38.4, 14], [41, 9], [70, 5], [98, 7], [127, 4], [151, 10], [153.6, 15], [179, 22], [3, 18]].map(([x, len], i) => `M${x} ${i > 6 ? 146 : 168.4 - (i % 2)}l${i > 6 ? 1.2 : 1} 0l-.3 ${i > 6 ? len : Math.min(len, 3)}Z`).join('')
const DAMP = 'M0 156H184V171H0Z'
// Trincas da secagem: cada uma se abre em ramos, com o fio de sombra e a beirada que pega o luar.
const CRACKS = 'M6 137L9.4 143.6L8 149.4L12.4 155L11 160.6M9.4 143.6L14 146.4L15.6 151M12.4 155L17.6 157.4M31 158.6L26.4 161.4L25 167M168 141L165.2 147.4L167 153.6L164.4 159M165.2 147.4L161.8 150'

// Janela: a moldura em ressalto, o vão fundo e as ripas grossas de barro rebocado, arredondadas.
const SURROUND = 'M37 130.6H155V168.4H37Z'
export const OPENING = 'M41.6 134H150.4V165H41.6Z'
const BARS = Array.from({ length: 14 }, (_, k) => 44 + k * 8)
const bars = (dx: number) => BARS.map((x) => `M${x + dx} 134V165`).join('')
const NOTCHES = BARS.flatMap((x, k) => (k % 3 === 1 ? [`M${x - 1.6} ${num(142 + noise(k) * 16)}l1.4 .8l-1 1.2`] : [])).join('')

// Udatsu: a parede corta-fogo rebocada que sobe entre uma casa e outra, na ponta do sobrado, com o telhadinho dela.
const UDATSU = 'M184 126H195V172H184Z'
const UDATSU_CAP = 'M181.4 127L184.4 121H195L198.4 127Z'
const UDATSU_ROLLS = 'M186 121.4L184.4 126.6M189.8 121.4V126.6M193.4 121.4L195 126.6'
const UDATSU_DISCS = [184.2, 189.8, 195.4].map((x) => disc(x, 127.2, 1.6)).join('')

// Caquis secando (hoshigaki) em fieiras debaixo do beiral, como se faz no outono: cada fio, x e quantos.
const HOSHIGAKI = [[160, 6], [167, 7], [174, 6]].flatMap(([x, n]) => Array.from({ length: n }, (_, k) => [x + noise(x + k) * 0.8 - 0.4, 133 + k * 5, 1.8 + noise(x + k + 30) * 0.4]))
const FRUIT = HOSHIGAKI.map(([x, y, r]) => disc(x, y, r, 2.2)).join('')

/** Reboco, moldura e o vão escuro: fica atrás da luz da janela e da dona da casa. */
export function UpperWall({ s, dawn }: Scene) {
  const def = useDef()
  const moon = def.url('shop-moonlit')
  return (
    <g fill="none">
      <path d={WALL} fill={def.url('shop-plaster')} />
      <path d={BLOTCHES} fill={tone(dawn, ['#23252E', '#6A5C50'])} opacity={0.08} />
      <path d={TROWEL} stroke={tone(dawn, ['#A8B0C4', '#F2E4D2'])} strokeWidth={0.5} strokeLinecap="round" opacity={0.12} />
      <path d={DAMP} fill={def.url('shop-damp')} />
      <path d={CRACKS} stroke="#16161C" strokeWidth={0.5} opacity={0.5} />
      <path d={CRACKS} stroke={tone(dawn, ['#A6AEC2', '#F0E2CE'])} strokeWidth={0.3} opacity={0.4} transform="translate(-.5 .2)" />

      <path d={SURROUND} fill={def.url('shop-plaster')} />
      <path d="M37 168.4V130.6" stroke="#14151C" strokeWidth={1} opacity={0.5} />
      <path d="M36.4 168.8H155.4" stroke="#0E1018" strokeWidth={1.2} opacity={0.6} />
      <path d="M155 131V168.2M41.6 165.8H150.4" stroke={moon} strokeWidth={0.7} />
      <path d={OPENING} fill={s >= 2 ? def.url('shop-bedroom') : '#0D0B10'} />
      <path d={STREAKS} fill={tone(dawn, ['#14161A', '#5C5040'])} opacity={0.3} />
    </g>
  )
}

/** Ripas da janela, sombra do beiral, caquis e udatsu: tudo o que passa na frente da luz do sobrado. */
export function UpperFront({ s, dawn }: Scene) {
  const def = useDef()
  const moon = def.url('shop-moonlit')
  return (
    <g fill="none">
      <path d={bars(-0.9)} stroke={tone(dawn, ['#26262E', '#6E6256'])} strokeWidth={3.6} />
      <path d={bars(0.3)} stroke={def.url('shop-plaster')} strokeWidth={3} />
      <path d={bars(1.5)} stroke={moon} strokeWidth={0.6} opacity={0.8} />
      <path d={NOTCHES} stroke="#14151C" strokeWidth={0.5} opacity={0.6} />
      {/* Com a lamparina acesa lá dentro, a luz raspa os dois lados de cada ripa. */}
      {s >= 2 && <path d={bars(-2.6) + bars(1.9)} stroke="#FFB458" strokeWidth={0.5} opacity={dawn ? 0.4 : 0.75} />}
      <path d="M41.6 134H150.4V138.4H41.6Z" fill="#07070C" opacity={0.5} />

      <path d={EAVE_PENUMBRA} fill="#0C0F1C" opacity={dawn ? 0.12 : 0.28} />
      <path d={EAVE_SHADOW} fill="#080A14" opacity={dawn ? 0.28 : 0.5} />
      <path d="M0 126H184V128.8H0Z" fill="#0C0A0C" />
      <path d={RAFTERS} fill={tone(dawn, ['#1E1613', '#46342A'])} />
      <path d={RAFTER_FACES} stroke={moon} strokeWidth={0.4} opacity={0.6} />

      {/* Caquis: a sombra de cada fieira cai na parede para a esquerda, e a lua só acende o ombro direito da fruta. */}
      <path d={FRUIT} fill="#0A0A12" opacity={dawn ? 0.2 : 0.4} transform="translate(-3 1.4)" />
      <path d="M160 129V159M167 129V164M174 129V159" stroke="#7A6A48" strokeWidth={0.4} />
      <path d={FRUIT} fill={tone(dawn, ['#6E3016', '#C0602A'])} />
      <path d={HOSHIGAKI.map(([x, y]) => `M${num(x - 1.4)} ${num(y - 0.6)}q-.2 2.2 1.4 2.4`).join('')} stroke="#2E1008" strokeWidth={0.8} opacity={0.6} />
      <path d={HOSHIGAKI.map(([x, y]) => `M${num(x + 0.4)} ${num(y - 1.4)}q1 .6 .9 1.9`).join('')} stroke={tone(dawn, ['#C88A6A', '#FFC890'])} strokeWidth={0.6} strokeLinecap="round" />
      <path d={HOSHIGAKI.map(([x, y]) => `M${num(x - 1)} ${num(y - 2)}q1 -.8 2 0`).join('')} stroke="#2A2E1A" strokeWidth={0.8} />

      <path d={UDATSU} fill={def.url('shop-udatsu')} />
      <path d="M184 126H186.6V172H184Z" fill="#0A0C16" opacity={0.45} />
      <path d="M184 128H195V132.6Q189.6 135 184 132.6Z" fill="#080A14" opacity={0.5} />
      <path d="M187 164.6Q190 162.6 195 164V172H187Z" fill={tone(dawn, ['#1C2220', '#5A5442'])} opacity={0.45} />
      <path d="M189 141l1.4 5l-1 4.4M192.6 154l-1.6 4" stroke="#1A1C24" strokeWidth={0.4} opacity={0.7} />
      <path d="M194.7 128V170" stroke={moon} strokeWidth={0.7} />
      <path d={UDATSU_CAP} fill={tone(dawn, ['#2A303E', '#4E4C58'])} stroke="#0A0D15" strokeWidth={0.4} />
      <path d={UDATSU_ROLLS} stroke="#0D1019" strokeWidth={2} />
      <path d={UDATSU_ROLLS} stroke={tone(dawn, ['#4A5368', '#76727C'])} strokeWidth={1.2} transform="translate(.3 0)" />
      <path d={UDATSU_DISCS} fill={tone(dawn, ['#3C4456', '#62606C'])} stroke="#0B0E17" strokeWidth={0.4} />
      <path d="M184.4 121.2H195L198 126.6" stroke={moon} strokeWidth={0.6} />
    </g>
  )
}
