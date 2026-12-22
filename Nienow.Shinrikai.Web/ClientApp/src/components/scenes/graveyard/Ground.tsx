import { add, blob, noise, num, polar, samples, STILL, type Pt } from '../../battle/art'
import { Rat } from './Relics'
import { Tomb } from './Tombs'
import { crack, crest, DIRT, join, pick, poly, ridge, strip, tufts, WIDE } from './layout'

/*
 * O chão onde o dragão pisa, em duas telas de largura: a terra rachada com pedras e raízes, o capim que o luar pega e o
 * ossário espalhado: ossos longos, crânios de gente e de bicho, a caixa torácica meio enterrada, uma fileira de
 * vértebras. Entre eles, velas de promessa, cogumelos e besouros.
 */

const dirtBits = (n: number, seed: number, r0: number, r1: number) => Array.from({ length: n }, (_, k): Pt[] => {
  const [x, y, r] = [10 + noise(seed + k) * (WIDE - 20), 309 + noise(seed + k + 200) * 19, pick(seed + k + 400, r0, r1)]
  return [[x - r, y], [x - r * 0.6, y - r * 0.7], [x + r * 0.3, y - r * 0.8], [x + r, y - r * 0.1], [x + r * 0.4, y + r * 0.4]]
})
const PEBBLES = dirtBits(90, 1200, 0.8, 2)
const ROCKS = dirtBits(22, 1900, 2.6, 5)
const FISSURES = Array.from({ length: 30 }, (_, k) => crack([20 + noise(k + 330) * (WIDE - 60), 311 + noise(k + 370) * 14], noise(k + 410) * 40 - 20 + (k % 2) * 180, pick(k + 450, 12, 30), k * 13)).join('')
const FURROWS = Array.from({ length: 40 }, (_, k) => {
  const x = 10 + noise(k + 530) * (WIDE - 90)
  return `M${num(x)} ${num(310 + noise(k + 570) * 17)}q${num(pick(k + 610, 8, 24))} ${num((noise(k + 650) - 0.5) * 3)} ${num(pick(k + 690, 22, 56))} 0`
}).join('')
const ROOTS = join([[90, 1], [420, -1], [688, 1], [1130, -1]].flatMap(([x, dir]) => [
  strip([[x, 308], [x + dir * 16, 306], [x + dir * 30, 316], [x + dir * 54, 314]], 4.4, 0.8),
  strip([[x + dir * 22, 311], [x + dir * 32, 318], [x + dir * 40, 322], [x + dir * 48, 327]], 2.4, 0.6),
]))

/** Osso longo: a haste afinada no meio, as duas cabeças de cada ponta, a luz no alto e o trincado. */
const LongBone = ({ x, y, len, turn }: { x: number; y: number; len: number; turn: number }) => {
  const h = len / 2
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cx={1} cy={2.4} rx={h + 2} ry={1.5} fill="#030504" opacity={0.6} />
      <path d={`M${-h} -1.2C${-h - 0.6} -3.6 ${-h - 3.6} -3 ${-h - 2.6} -0.4C${-h - 4} 1.8 ${-h - 1} 3.4 ${-h + 0.8} 1.2Q0 0.4 ${h - 0.8} 1.2C${h + 1} 3.4 ${h + 4} 1.8 ${h + 2.6} -0.4C${h + 3.6} -3 ${h + 0.6} -3.6 ${h} -1.2Q0 -0.6 ${-h} -1.2Z`} fill={DIRT.bone} />
      <path d={`M${-h - 2.4} -1.8C${-h - 1.6} -3 ${-h - 0.4} -2.4 ${-h} -1.2Q0 -0.6 ${h} -1.2C${h + 0.4} -2.6 ${h + 1.8} -3 ${h + 2.6} -1.8`} fill="none" stroke={DIRT.boneLit} strokeWidth={0.6} />
      <path d={`M${num(-h * 0.3)} 0.6l2 -.8l1.4 .8M${num(h * 0.4)} -0.6l1 1`} fill="none" stroke={DIRT.boneDark} strokeWidth={0.5} />
    </g>
  )
}
const BONES: [number, number, number, number][] = [[24, 319, 15, 12], [74, 325, 11, -24], [132, 315, 16, 62], [204, 323, 12, -8], [262, 314, 13, 28], [322, 326, 12, -40], [388, 318, 15, 10], [452, 325, 11, 72], [508, 314, 13, -16],
  [598, 324, 16, 22], [646, 315, 12, -38], [734, 321, 14, 6], [802, 314, 12, 48], [856, 326, 15, -12], [936, 317, 11, 30], [986, 325, 13, -52], [1080, 315, 15, 16], [1142, 323, 12, -6], [1218, 316, 13, 66], [1284, 325, 16, -18], [1330, 314, 10, 20]]

/** Crânio de gente, de três quartos: testa, órbitas fundas, a maçã do rosto, o nariz e os dentes, meio na terra. */
const Skull = ({ x, y, k, turn, jaw = false }: { x: number; y: number; k: number; turn: number; jaw?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <ellipse cx={1.6} cy={6} rx={8.4} ry={1.7} fill="#030504" opacity={0.65} />
    <g transform={`rotate(${turn})`}>
      {jaw && <path d="M-4.4 5L-3.6 8.4C-2 9.8 2.4 9.8 4 8.2L5 4.6L3.6 6.4H-3Z" fill="#7D775F" stroke={DIRT.boneDark} strokeWidth={0.4} />}
      <path d="M-6.4 0.4C-7.6 -5 -3.8 -8.4 0.6 -8.4C5.6 -8.4 8 -4.6 6.8 0C6.6 1.8 5.2 2.2 4.8 3.4L4.4 5.8H-3.8L-4 3.4C-5 2.6 -6.2 2 -6.4 0.4Z" fill="url(#graveyard-skull)" />
      <path d="M-6.2 -1C-6.8 -5.4 -3.4 -8.2 0.6 -8.2C2 -8.2 3.4 -7.8 4.6 -7" fill="none" stroke={DIRT.boneLit} strokeWidth={0.7} />
      <path d="M-5 -0.4C-5 -2.6 -1.4 -2.8 -1 -0.8C-0.8 1.2 -2 2 -3.2 1.8C-4.4 1.8 -5 1 -5 -0.4ZM1.4 -0.8C1.6 -2.8 5.4 -2.6 5.4 -0.4C5.4 1.2 4.6 1.8 3.4 1.8C2 1.8 1.2 1 1.4 -0.8ZM0.2 1L-0.8 3.2L0.2 2.8L1.2 3.2Z" fill="#080B09" />
      <path d="M-5.2 -1.8C-4 -3.2 -2 -3 -0.8 -1.6M1.2 -1.6C2.4 -3 4.6 -3 5.6 -1.6" fill="none" stroke={DIRT.boneLit} strokeWidth={0.5} />
      <path d="M-3.4 4.2H4M-2.4 4.2V5.8M-1.2 4.2V5.8M0 4.2V5.8M1.2 4.2V5.8M2.4 4.2V5.8M3.4 4.2V5.8" stroke={DIRT.boneDark} strokeWidth={0.45} />
      <path d="M2.4 -8L1.6 -6L3 -5L2.4 -3.6M-4.4 -6L-3 -5.2" fill="none" stroke={DIRT.boneDark} strokeWidth={0.5} />
    </g>
  </g>
)
const SKULLS: [number, number, number, number, boolean][] = [[98, 319, 1, -10, true], [294, 322, 0.86, 16, false], [474, 316, 1.05, -6, true], [664, 323, 0.9, 24, false], [776, 318, 1, -18, true], [908, 322, 0.84, 8, false], [1112, 319, 1.1, -4, true], [1306, 320, 0.9, 20, false]]

/** Crânio de bicho com chifres (um cervo velho), de perfil. */
const Beast = ({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <ellipse cx={0} cy={5} rx={17} ry={1.8} fill="#030504" opacity={0.6} />
    <path d="M6 -4C10 -14 8 -20 14 -27M9 -12C5 -16 3 -20 4 -25M10.4 -17C14 -18 17 -21 18 -25M2 -4C2 -11 -3 -15 -2 -22M1.4 -10C-3 -11 -6 -14 -7 -18" fill="none" stroke="#6B674F" strokeWidth={1.9} strokeLinecap="round" />
    <path d="M5.4 -4.4C9.4 -14 7.4 -20 13.4 -27M1.4 -4.4C1.4 -11 -3.6 -15 -2.6 -22" fill="none" stroke={DIRT.boneLit} strokeWidth={0.5} />
    <path d="M-16 4C-17 1.4 -14 0 -9 -1C-4 -4.6 4 -6.4 8.6 -3C11 -0.6 10 3 7 4.4C2 3.6 -4 4.8 -8 4.4Z" fill="url(#graveyard-skull)" />
    <path d="M-15.6 2C-14 0.4 -12 -0.4 -9 -1C-4 -4.6 4 -6.4 8.6 -3" fill="none" stroke={DIRT.boneLit} strokeWidth={0.7} />
    <path d="M1.4 -1.6a2.3 2 0 1 0 4.6 0a2.3 2 0 1 0 -4.6 0M-13.6 1.4C-12 0 -9 0 -8 1C-9.6 2.2 -12 2.6 -13.6 1.4Z" fill="#080B09" />
    <path d="M-8 4.4L-7.6 6L-6.6 4.5L-6 6L-5 4.4L-4.4 6L-3.4 4.4L-2.6 5.8L-1.8 4.2" fill="none" stroke={DIRT.bone} strokeWidth={0.8} />
  </g>
)

// Caixa torácica meio enterrada: a espinha rente à terra e as costelas, com as de lá na sombra.
const CAGE = (x: number) => {
  const arc = (k: number, far: boolean) => {
    const bx = x + k * 9
    const h = 21 - Math.abs(k - 2.6) * 2.6
    return strip([[bx, 324], [bx - 10, 324 - h * 0.6], [bx - 6, 324 - h], [bx + (far ? 9 : 5), 324 - h * (far ? 0.86 : 0.94)]], 2.4, 0.8)
  }
  return { near: join(samples(6).map((_, k) => arc(k, false))), far: join(samples(5).map((_, k) => arc(k + 0.4, true))) }
}
const CAGES = [544, 1170].map(CAGE)
// Fileira de vértebras soltas, da maior à menor.
const VERTEBRAE = Array.from({ length: 11 }, (_, k): [number, number, number] => [326 + k * 8.4 - k * k * 0.16, 317 + Math.sin(k * 0.6) * 2.6, 3.6 - k * 0.19])
// De lado: o corpo redondo, a apófise deitada para trás e a de baixo; por cima vão o canal da medula e a luz.
const vertebra = ([x, y, r]: [number, number, number]) =>
  `M${num(x - r * 0.9)} ${num(y - r * 0.7)}Q${num(x)} ${num(y - r * 0.5)} ${num(x + r * 0.1)} ${num(y - r * 0.9)}L${num(x + r * 1.1)} ${num(y - r * 2.3)}L${num(x + r * 1.5)} ${num(y - r * 2)}L${num(x + r * 0.9)} ${num(y - r * 0.6)}Q${num(x + r * 0.6)} ${num(y)} ${num(x + r * 0.9)} ${num(y + r * 0.7)}L${num(x + r * 0.5)} ${num(y + r * 1.3)}L${num(x - r * 0.2)} ${num(y + r * 0.8)}L${num(x - r * 0.9)} ${num(y + r * 0.7)}Q${num(x - r * 0.6)} ${num(y)} ${num(x - r * 0.9)} ${num(y - r * 0.7)}Z`

/** Velas de promessa derretidas numa pedra, com a chama que treme e o halo quente na terra. */
const Candles = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cy={1} rx={34} ry={9} fill="url(#graveyard-candle)" opacity={0.5} />
    <circle cy={-10} r={24} fill="url(#graveyard-candle)" opacity={0.55} />
    <path d="M-12 3C-13 0 -9 -1.6 0 -1.8C9 -1.6 13 0 12 3C6 5 -6 5 -12 3Z" fill="#2B362D" stroke="#8B8A62" strokeWidth={0.4} />
    {[[-7, 7, 0], [-2.4, 11, 1], [2.6, 6, 2], [7, 9, 3]].map(([dx, h, k]) => (
      <g key={k} transform={`translate(${dx} 0.6)`}>
        <path d={`M-1.9 1C-2.4 0 -1.6 -0.4 -1.7 ${-h}H1.7C1.6 -2 1.7 -1 2.3 0.6C1.4 1.6 -1 1.6 -1.9 1ZM-1.7 ${-h}L-1.9 ${-h + 3.4}L-1.2 ${-h + 2}M0.6 ${-h}L1 ${-h + 4}L1.6 ${-h + 1.6}`} fill="#D8CDA6" />
        <path d={`M0.4 1V${-h}H1.7V0.6Z`} fill="#8F7F57" opacity={0.6} />
        <path d={`M0 ${-h}V${-h - 1.4}`} stroke="#1A120A" strokeWidth={0.5} />
        <g transform={`translate(0 ${-h - 1})`}>
          <path d="M0 0.4C-1.5 -0.8 -1 -2.6 0 -5C1 -2.6 1.5 -0.8 0 0.4Z" fill="#FFB648">
            {!STILL && <animateTransform attributeName="transform" type="scale" values="1 1;0.86 1.16;1.1 0.9;0.94 1.08;1 1" dur={`${0.7 + k * 0.13}s`} repeatCount="indefinite" />}
          </path>
          <path d="M0 0.2C-0.7 -0.5 -0.5 -1.5 0 -2.6C0.5 -1.5 0.7 -0.5 0 0.2Z" fill="#FFF6D0" />
        </g>
      </g>
    ))}
  </g>
)

/** Cogumelos pálidos que brilham de leve, em touceira. */
const Mushrooms = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <circle cy={-5} r={13} fill="url(#graveyard-wisp)" opacity={0.45} />
    {[[-5, 6, 3.2], [0, 9, 4], [4.6, 5, 2.8], [8, 3, 2], [-8.4, 3, 2]].map(([dx, h, r], i) => (
      <g key={i} transform={`translate(${dx} 0) rotate(${dx * 1.4})`}>
        <path d={`M-0.7 0L-0.5 ${-h}H0.5L0.8 0Z`} fill="#9FB096" />
        <path d={`M${-r} ${-h + 0.6}C${-r} ${num(-h - r * 1.1)} ${r} ${num(-h - r * 1.1)} ${r} ${-h + 0.6}Q0 ${num(-h - 0.6)} ${-r} ${-h + 0.6}Z`} fill="#7FAE83" />
        <path d={`M${num(-r * 0.9)} ${num(-h - 0.2)}C${num(-r * 0.7)} ${num(-h - r * 0.8)} 0 ${num(-h - r * 0.9)} ${num(r * 0.3)} ${num(-h - r * 0.7)}`} fill="none" stroke="#DDF7D0" strokeWidth={0.6} />
        <path d={`M${num(-r * 0.2)} ${num(-h - r * 0.4)}h.01M${num(r * 0.4)} ${num(-h - r * 0.2)}h.01`} stroke="#DDF7D0" strokeWidth={0.8} strokeLinecap="round" />
      </g>
    ))}
  </g>
)

/** Besouro que atravessa um trecho do chão e volta. */
const Beetle = ({ x, y, span, dur }: { x: number; y: number; span: number; dur: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g>
      {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${span} 2;${span} 2;0 0;0 0`} keyTimes="0;0.4;0.5;0.9;1" dur={`${dur}s`} repeatCount="indefinite" />}
      <ellipse rx={2.4} ry={1.5} fill="#0B100D" />
      <path d="M-2.4 -1L-3.6 -2M-2.4 1L-3.6 1.8M0 -1.4L-0.4 -2.6M0 1.4L-0.4 2.6M2 -1L3.2 -2M2 1L3.2 1.8" stroke="#0B100D" strokeWidth={0.4} />
      <path d="M-1.6 -0.9Q0 -1.5 1.4 -0.8" fill="none" stroke="#8FC59A" strokeWidth={0.5} />
    </g>
  </g>
)

// Folhas mortas: losangos curvos com a nervura.
const LEAVES = Array.from({ length: 46 }, (_, k) => {
  const p: Pt = [12 + noise(k + 2200) * (WIDE - 24), 309 + noise(k + 2300) * 19]
  const deg = noise(k + 2400) * 180
  const len = pick(k + 2500, 2.4, 4.6)
  const [a, b, c] = [add(p, polar(len, deg)), add(p, polar(len * 0.45, deg + 90)), add(p, polar(-len, deg))]
  return { d: `M${num(a[0])} ${num(a[1])}Q${num(b[0])} ${num(b[1])} ${num(c[0])} ${num(c[1])}Q${num(2 * p[0] - b[0])} ${num(2 * p[1] - b[1])} ${num(a[0])} ${num(a[1])}Z`, vein: `M${num(a[0])} ${num(a[1])}L${num(c[0])} ${num(c[1])}` }
})
/** A terra; por cima dela vão as fendas da alma e, depois, o ossário (OSSUARY). */
export const SOIL = (
  <g>
    <path d={ridge(306, 2.5, 40, 700, WIDE)} fill="url(#graveyard-dirt)" />
    <path d={crest(306, 2.5, 40, 700, WIDE)} fill="none" stroke="#64805F" strokeWidth={0.9} opacity={0.65} />
    <path d={FURROWS} fill="none" stroke="#4A5E48" strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
    <path d={FISSURES} fill="none" stroke="#030504" strokeWidth={0.9} strokeLinejoin="round" opacity={0.85} />
    <path d={ROOTS.body} fill="#1D241A" />
    <path d={ROOTS.lit} fill="#66785A" opacity={0.7} />
    <path d={PEBBLES.map(poly).join('')} fill="#3A4A3C" />
    <path d={ROCKS.map(poly).join('')} fill="#2A382E" stroke="#6F8A70" strokeWidth={0.4} />
    <path d={LEAVES.map(({ d }) => d).join('')} fill="#3B3B24" />
    <path d={LEAVES.map(({ vein }) => vein).join('')} stroke="#83805A" strokeWidth={0.35} opacity={0.8} />
  </g>
)
export const OSSUARY = (
  <g>
    {CAGES.map(({ near, far }, k) => (
      <g key={k}>
        <path d={far.body} fill="#57533F" />
        <path d={near.body} fill={DIRT.bone} />
        <path d={near.lit} fill={DIRT.boneLit} />
        <path d={blob([[544, 1170][k] + 22, 325], 34, 2.6, k + 90, 0.4)} fill="#131A14" />
      </g>
    ))}
    <path d={VERTEBRAE.map(vertebra).join('')} fill={DIRT.bone} stroke={DIRT.boneDark} strokeWidth={0.4} />
    <path d={VERTEBRAE.map(([x, y, r]) => `M${num(x + r * 0.3)} ${num(y - r * 0.7)}h.01`).join('')} stroke="#0B0F0C" strokeWidth={1.3} strokeLinecap="round" />
    <path d={VERTEBRAE.map(([x, y, r]) => `M${num(x - r * 0.7)} ${num(y - r * 0.5)}Q${num(x - r * 0.45)} ${num(y)} ${num(x - r * 0.7)} ${num(y + r * 0.5)}M${num(x + r * 0.3)} ${num(y - r * 1.1)}L${num(x + r * 1.1)} ${num(y - r * 2.2)}`).join('')} fill="none" stroke={DIRT.boneLit} strokeWidth={0.6} />
    {BONES.map(([x, y, len, turn]) => <LongBone key={x} x={x} y={y} len={len} turn={turn} />)}
    <Beast x={160} y={322} />
    <Beast x={1020} y={320} flip />
    {SKULLS.map(([x, y, k, turn, jaw]) => <Skull key={x} x={x} y={y} k={k} turn={turn} jaw={jaw} />)}
    <Mushrooms x={52} y={310} k={0.9} />
    <Mushrooms x={620} y={311} />
    <Mushrooms x={884} y={310} k={0.8} />
    <Mushrooms x={1250} y={311} k={1.1} />
    <Candles x={236} y={317} />
    <Candles x={842} y={316} />
    {/* Duas lápides no plano dos pés, maiores e mais escuras que as do pátio. */}
    <g opacity={0.96}>
      <Tomb x={694} y={311} h={52} kind="gothic" lean={-6} emblem="skull" />
      <Tomb x={1316} y={311} h={30} kind="broken" lean={5} />
    </g>
    <Rat x={440} y={326} span={120} dur={17} />
    <Rat x={1010} y={313} span={150} dur={23} />
    <Beetle x={350} y={325} span={-60} dur={13} />
    <Beetle x={1090} y={326} span={70} dur={16} />
    <path d={tufts(8, WIDE - 14, 309, 82, 9, 1500)} fill="none" stroke={DIRT.grass} strokeWidth={1} strokeLinecap="round" />
    <path d={tufts(12, WIDE - 12, 309, 40, 7, 1700)} fill="none" stroke={DIRT.grassLit} strokeWidth={0.6} strokeLinecap="round" />
  </g>
)

export const GROUND_DEFS = (
  <>
    <linearGradient id="graveyard-dirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#26332A" />
      <stop offset=".3" stopColor="#161F18" />
      <stop offset="1" stopColor="#090D0A" />
    </linearGradient>
    <linearGradient id="graveyard-skull" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#C6BE9C" />
      <stop offset=".6" stopColor="#8D866A" />
      <stop offset="1" stopColor="#514D3B" />
    </linearGradient>
  </>
)
