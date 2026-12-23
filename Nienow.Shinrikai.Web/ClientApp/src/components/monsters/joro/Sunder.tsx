import { add, at, num, pt, samples, type Pt } from '../../battle/art'
import { ribbon } from './cloth'
import { HEMOLYMPH, line, mix, pick, smooth } from './look'

/*
 * O corte da derrota (só sem censura): a mulher se solta da aranha pela cintura. As duas bordas são tecido vivo que se
 * rasgou, não uma serra: a pele repuxa em pontas moles, o músculo aparece por baixo, a coluna parte e os tendões esticam.
 * Na emenda os dois sangues se encontram, o vermelho dela e o azul da aranha.
 */
const [SKIN, FLESH, DEEP, WET] = ['#C98A84', '#8E1420', '#3A0408', '#E2606A']
const BLOOD = '#7A0A14'

// Beirada mole de a até b: cada ponta desce um tanto e volta redonda; long é o quanto as maiores pendem.
const flaps = (a: Pt, b: Pt, n: number, long: number, seed: number) => {
  const pts = samples(n * 2).map((u, k): Pt => add(mix(a, b, u), [pick(seed + k, -0.8, 0.8), (k % 2 ? long * pick(seed + k + 30, 0.35, 1) : 0) + Math.sin(Math.PI * u) * 3]))
  return smooth(pts)
}
const UPPER: [Pt, Pt] = [[329, 189], [396, 189]]
const upperBand = (n: number, long: number, seed: number) => `${flaps(UPPER[0], UPPER[1], n, long, seed)}L396 184Q363 190 329 184Z`

// Vértebra partida, com o corpo, a luz e o canal da medula.
const Bone = ({ x, y, turn, broken }: { x: number; y: number; turn: number; broken?: boolean }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <path d={broken ? 'M-4 -3.4L4 -3.4L3.6 0.6L2 -0.4L1.2 2.6L-0.4 0.8L-1.6 3.4L-2.6 0.6L-3.8 1.6Z' : 'M-4.4 -3C-3.4 -1.6 -3.4 1.4 -4.4 2.8H4.4C3.4 1.4 3.4 -1.6 4.4 -3Z'} fill="#E6D3B8" stroke="#5E3A2A" strokeWidth={0.5} />
    <path d="M-3.4 -2.2C-2.6 -1 -2.6 0.6 -3.2 1.8" fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
    <path d="M1.6 -2.4C2.6 -1 2.6 0.8 2 2" fill="none" stroke="#8E5A44" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
    {!broken && <path d="M-6.6 -1.4L-4 -0.6M6.6 -1.4L4 -0.6" stroke="#D2BC9C" strokeWidth={1.4} strokeLinecap="round" />}
  </g>
)

// O tronco cai girado de -100°: para pender no mundo, o tendão sai da carne e dobra para a esquerda daqui.
const TENDONS: Pt[][] = [
  [[338, 192], [337, 199], [331, 202], [323, 201]],
  [[349, 194], [349, 202], [343, 205], [333, 204]],
  [[374, 195], [374, 202], [368, 204], [360, 205]],
  [[385, 193], [385, 200], [379, 203], [369, 202]],
]
// Fibras do músculo, do alto da faixa até a beirada.
const FIBRES = samples(26).map((u, k) => {
  const x = 332 + u * 61
  return `M${num(x)} ${num(188 + Math.sin(Math.PI * u) * 2.6)}l${num(pick(k, -1, 1))} ${num(pick(k + 40, 2.6, 6))}`
}).join('')

/** Borda do tronco, que gira com ele ao tombar. */
export const UpperCut = () => (
  <g className="joro-bleed">
    <path d={TENDONS.map((c) => ribbon(c, (t) => 0.7 * (1 - t * 0.7))).join('')} fill="#D9909A" />
    <path d={TENDONS.map((c) => line(samples(6).map((t) => add(at(c, t), [0.3, 0])))).join('')} fill="none" stroke="#FBE0E0" strokeWidth={0.25} />
    <path d={upperBand(9, 9, 3)} fill={DEEP} />
    <Bone x={363} y={196} turn={4} />
    <Bone x={363.8} y={202.4} turn={-9} broken />
    <path d={upperBand(11, 6.4, 17)} fill={FLESH} />
    <path d={FIBRES} stroke={WET} strokeWidth={0.4} strokeLinecap="round" opacity={0.6} />
    <path d={upperBand(8, 3.4, 29)} fill={SKIN} />
    <path d={flaps([330, 188.4], [395, 188.4], 8, 3, 29)} fill="none" stroke="#FFD9D2" strokeWidth={0.4} opacity={0.6} transform="translate(0 -.8)" />
  </g>
)

const RIM = 'M334 192C344 184.6 386 184.6 397 191.6C394 199.6 382 203 365 203C348 203 337 199.4 334 192Z'
const CAVITY = 'M339 192.4C348 187.4 382 187.4 391 192.2C388 197.6 379 199.8 365 199.8C351 199.8 342 197.4 339 192.4Z'
const POOL = 'M344 194.6C352 192.4 378 192.4 386 194.4C382 197.8 374 199 365 199C356 199 348 197.8 344 194.6Z'
// Escorridos da borda pela saia: os vermelhos compridos e, do lado do abdome, os azuis.
const RUNS: { c: Pt[]; w: number; blue?: boolean }[] = [
  { c: [[345, 201], [344, 208], [347, 216], [345, 227]], w: 1.3 },
  { c: [[354, 203], [355, 210], [352, 220], [355, 236]], w: 1.6 },
  { c: [[364, 203.4], [364, 208], [366, 214], [365, 220]], w: 1.1 },
  { c: [[374, 203], [375, 210], [373, 216], [376, 229]], w: 1.4, blue: true },
  { c: [[385, 200], [387, 205], [385, 211], [388, 219]], w: 1.2, blue: true },
]
const drops = (blue: boolean) => RUNS.filter((r) => (r.blue ?? false) === blue).map(({ c, w }) => {
  const [x, y] = c[3]
  return `${ribbon(c, (t) => w * (0.5 + 0.5 * t))}M${num(x - w * 1.3)} ${num(y)}a${num(w * 1.3)} ${num(w * 1.7)} 0 1 0 ${num(w * 2.6)} 0Z`
}).join('')
const RIM_FIBRES = samples(30).map((u, k) => {
  const a = Math.PI * (u * 2)
  const [x, y]: Pt = [365 + 29.6 * Math.cos(a), 194 + 7.4 * Math.sin(a)]
  return `M${num(x)} ${num(y)}l${num(-Math.cos(a) * pick(k, 2, 4.6))} ${num(-Math.sin(a) * pick(k + 9, 1, 2))}`
}).join('')

/** Coto que ficou na aranha: a cavidade, a coluna partida e os dois sangues se misturando. */
export const LowerCut = () => (
  <g className="joro-bleed">
    <path d={RIM} fill={SKIN} stroke="#5E1A1E" strokeWidth={0.5} />
    <path d={RIM} fill={FLESH} transform="translate(365 194) scale(.92 .86) translate(-365 -194)" />
    <path d={RIM_FIBRES} stroke={WET} strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
    <path d={CAVITY} fill={DEEP} />
    <path d={POOL} fill={BLOOD} />
    <path d="M368 193C374 192.6 382 193.2 386 194.4C382 197.8 376 198.8 370 199C374 197.6 372 194.6 368 193Z" fill={HEMOLYMPH.base} opacity={0.75} />
    <path d="M362 196C365 194.6 369 197.6 373 195.6M364 198C367 197 370 198.4 372 197.4" fill="none" stroke="#6A2A6E" strokeWidth={0.8} strokeLinecap="round" />
    <Bone x={364.6} y={190.6} turn={176} broken />
    <path d="M347 193.4C352 192 358 191.8 361 192M371 191.8C376 191.8 380 192.2 383 193" fill="none" stroke="#FFC9C4" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
    <g className="joro-drip-in">
      <path d={drops(false)} fill={BLOOD} />
      <path d={drops(true)} fill={HEMOLYMPH.base} />
      <path d={RUNS.map(({ c }) => `M${pt(add(at(c, 0.1), [-0.4, 0]))}L${pt(add(at(c, 0.6), [-0.5, 0]))}`).join('')} stroke="#FFFFFF" strokeWidth={0.35} strokeLinecap="round" opacity={0.5} />
    </g>
  </g>
)
