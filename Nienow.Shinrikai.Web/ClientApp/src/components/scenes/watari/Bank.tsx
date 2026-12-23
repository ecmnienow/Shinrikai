import { at, blob, noise, num, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { blades, fade, plumes, SHORE, tint, W, type Tuft } from './layout'

/*
 * Margem de lá: dois morros baixos esmaecidos pela umidade, a mata escura colada na água e, na beira, a faixa de susuki,
 * ogi e tsuruyoshi entre os salgueiros. A névoa separa cada plano do seguinte. O trecho atrás dela (x de 250 a 460) é o
 * mais baixo e escuro, sem pluma acesa.
 */
const FAR_HILL = 'M0 140C46 126 92 112 142 115C196 119 236 139 292 141C352 143 398 132 450 117C502 102 560 97 612 109C642 116 664 125 680 127V190H0Z'
const NEAR_HILL = 'M0 146C34 137 74 133 116 141C172 151 214 158 282 156C342 154 384 154 434 147C492 139 542 129 594 137C634 143 662 149 680 151V190H0Z'

// Copas da mata: cada uma é um torrão com a luz fria em cima, e a fileira da frente cobre o pé da de trás.
const grove = (y: number, seed: number, step: number, size: number) => samples(Math.round(W / step)).map((u, k) => {
  const x = u * W + (noise(seed + k) - 0.5) * step
  const calm = x > 250 && x < 470 ? 0.8 : 1
  const r = pick(seed + k + 50, 0.7, 1.25) * size * calm
  return blob([x, y - r * 0.35], r * 1.25, r * 0.85, seed + k * 13, 0.42)
}).join('')
const BACK_WOOD = grove(163, 210, 17, 14)
const FRONT_WOOD = grove(173, 330, 14, 11)
// Cedros que passam das copas: x, topo.
const CEDARS: [number, number][] = [[20, 128], [38, 137], [214, 136], [228, 143], [246, 140], [470, 134], [488, 141], [506, 131], [672, 126]]
const cedar = ([x, top]: [number, number]) => {
  const tiers = samples(6).map((u, k): Pt => [2 + u * 8 + (k % 2) * 1.4, top + 5 + u * (170 - top)])
  return `M${x} ${top}${tiers.map(([r, y]) => `L${num(x + r)} ${num(y)}L${num(x + r * 0.55)} ${num(y - 1)}`).join('')}V176H${x - 3}${[...tiers].reverse().map(([r, y]) => `L${num(x - r * 0.55)} ${num(y - 1)}L${num(x - r)} ${num(y)}`).join('')}Z`
}
const CEDAR_LIT = CEDARS.map(([x, top]) => samples(5).map((u) => `M${num(x - 1)} ${num(top + 4 + u * 26)}l${num(-2 - u * 6)} ${num(3.4)}`).join('')).join('')

// Caniçal da beira: uma fileira baixa e apagada de ponta a ponta e, na frente, as touceiras altas, que rareiam e escurecem
// atrás dela. A rajada chega antes na direita, de onde ela sopra.
const CALM: Pt = [246, 462]
const row = (from: number, to: number, gap: number, k: number, plume: number, seed: number) =>
  Array.from({ length: Math.round((to - from) / gap) }, (_, i): Tuft => {
    const size = pick(seed + i + 40, 0.72, 1.25) * k
    return [from + (i + noise(seed + i)) * gap, 188, size, 7 + Math.round(noise(seed + i + 80) * 5), Math.round(plume * pick(seed + i + 120, 0.3, 1.2)), -0.45, seed + i * 17]
  })
const BACK_ROW = row(-6, W, 12, 0.36, 1.4, 9000)
const REEDS = [row(CALM[1] + 6, W + 4, 15, 0.62, 5, 9200), row(CALM[0], CALM[1], 19, 0.36, 1.6, 9400), row(-8, CALM[0], 15, 0.58, 5, 9600)].map((list, k) => {
  const art = list.map(plumes)
  return { calm: k === 1, dur: [1.8, 2, 2.3][k], blades: list.map(blades).join(''), stems: art.map((p) => p.stems).join(''), silk: art.map((p) => p.silk).join(''), hairs: art.map((p) => p.hairs).join('') }
})
const backArt = { blades: BACK_ROW.map(blades).join(''), silk: BACK_ROW.map((t) => plumes(t).silk).join('') }

/** Salgueiro: tronco torto, galhos em leque e os ramos que pendem quase até a água; acende o lado virado para a fresta (gap). */
const willow = (limbs: Pt[][], drop: number, floor: number, gap: number, seed: number) => {
  const [back, front, lit]: string[][] = [[], [], []]
  limbs.forEach((limb, i) => samples(30).slice(5).forEach((t, j) => {
    const k = seed + i * 40 + j
    const [x, y] = at(limb, Math.min(1, t + (noise(k) - 0.5) * 0.04))
    const len = Math.min(drop * (0.3 + noise(k + 300) ** 0.7 * 0.85), floor - y - noise(k + 340) * 22)
    const dx = (limb[3][0] > limb[0][0] ? 1 : -1) * pick(k + 320, 1, 9) - 4
    const strand: Pt[] = [[x, y], [x + dx * 0.8, y - pick(k + 330, 2, 8)], [x + dx, y + len * 0.4], [x + dx * 0.8, y + len]]
    const leaves = samples(Math.round(len / 2.7)).slice(1).map((u, n) => {
      const [lx, ly] = at(strand, u)
      return `M${num(lx)} ${num(ly)}l${num((noise(k + n * 3) - 0.5) * 2.6)} ${num(pick(k + n * 5, 2.4, 4.6))}`
    }).join('')
    const sunny = 0.5 + (x - gap) / 160
    const group = [back, front, lit][noise(k + 360) < 0.44 ? 0 : noise(k + 380) < sunny ? 1 : 2]
    group.push(`M${pt(strand[0])}C${strand.slice(1).map(pt).join(' ')}${leaves}`)
  }))
  return { back: back.join(''), front: front.join(''), lit: lit.join('') }
}
type Willow = { trunk: string; bark: string; limbs: Pt[][]; crown: [number, number, number, number][]; art: ReturnType<typeof willow>; pivot: Pt }
const RIGHT_LIMBS: Pt[][] = [
  [[606, 92], [600, 66], [584, 48], [552, 58]], [[606, 88], [600, 56], [580, 32], [536, 36]], [[608, 84], [606, 48], [600, 24], [576, 14]],
  [[610, 84], [614, 48], [626, 20], [650, 16]], [[612, 90], [624, 60], [644, 40], [674, 44]], [[612, 96], [628, 76], [650, 66], [682, 78]], [[606, 100], [594, 84], [578, 78], [560, 86]], [[608, 90], [604, 62], [612, 40], [622, 34]], [[610, 94], [618, 76], [634, 60], [654, 58]], [[606, 92], [598, 74], [590, 62], [572, 66]],
]
const LEFT_LIMBS: Pt[][] = [
  [[86, 120], [80, 98], [66, 84], [40, 92]], [[86, 116], [80, 88], [62, 68], [28, 72]], [[88, 112], [88, 84], [82, 66], [64, 58]],
  [[90, 112], [94, 86], [104, 66], [126, 66]], [[92, 118], [102, 98], [116, 86], [142, 92]], [[88, 116], [86, 98], [92, 80], [100, 74]], [[90, 118], [98, 104], [108, 94], [122, 98]],
]
const WILLOWS: Willow[] = [
  {
    trunk: 'M76 188C82 172 80 156 84 142C86 132 84 122 82 112L87 114L89 106L93 114L98 110C94 126 95 140 94 152C93 166 96 178 104 188Z',
    bark: 'M84 184C88 168 85 152 89 136M90 186C92 172 90 158 92 144M87 130C88 124 87 120 86 116', pivot: [90, 118],
    limbs: LEFT_LIMBS, crown: [[62, 96, 42, 34], [108, 94, 44, 32], [86, 78, 44, 24]], art: willow(LEFT_LIMBS, 74, 180, 150, 700),
  },
  {
    trunk: 'M586 192C596 172 590 150 598 128C602 114 602 100 596 86L604 90L607 78L612 90L621 80C616 100 618 116 616 134C614 156 620 176 634 192Z',
    bark: 'M598 188C604 168 598 148 605 126M608 190C612 170 606 152 611 130M604 120C607 110 606 100 604 94M617 186C616 176 614 168 614 158', pivot: [608, 94],
    limbs: RIGHT_LIMBS, crown: [[572, 70, 54, 46], [644, 72, 52, 48], [608, 44, 64, 38]], art: willow(RIGHT_LIMBS, 118, 182, 540, 900),
  },
]

export const Haze = ({ y, ry, k, x = W / 2, rx = 460 }: { y: number; ry: number; k: number; x?: number; rx?: number }) => {
  const def = useDef()
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={def.url('bank-haze')} opacity={k} />
}

/** Sacudida da rajada em volta da raiz: dobra a favor do vento, volta e passa do prumo. */
export const Gust = ({ x, y, deg, dur = 2 }: { x: number; y: number; deg: number; dur?: number }) => !STILL && (
  <animateTransform data-on="attack" attributeName="transform" type="rotate" additive="sum" begin="indefinite" dur={`${dur}s`} calcMode="spline"
    values={[0, deg, deg * 0.55, deg * 0.9, -deg * 0.25, 0].map((d) => `${num(d)} ${x} ${y}`).join(';')} keyTimes="0;.16;.34;.5;.76;1" keySplines={Array(5).fill('.4 0 .5 1').join(';')} />
)

export function Bank({ step, red }: { step: number; red: number }) {
  const def = useDef()
  const freed = step === 5
  return (
    <g>
      <defs>
        <linearGradient id={def.id('bank-far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={tint(freed ? '#35536C' : '#34434F')} />
          <stop offset=".7" style={tint(freed ? '#7F9BAA' : '#566874')} />
        </linearGradient>
        <linearGradient id={def.id('bank-near')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={tint(freed ? '#26394A' : '#222E38')} />
          <stop offset=".75" style={tint(freed ? '#4C6474' : '#3E4D58')} />
        </linearGradient>
        <linearGradient id={def.id('bank-wood')} x1="0" y1={146} x2="0" y2={180} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#33444B" />
          <stop offset=".5" stopColor="#1A262C" />
          <stop offset="1" stopColor="#0D1418" />
        </linearGradient>
        <linearGradient id={def.id('bank-thicket')} x1="0" y1={160} x2="0" y2={184} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#26363A" />
          <stop offset=".55" stopColor="#121B1F" />
          <stop offset="1" stopColor="#090E11" />
        </linearGradient>
        <linearGradient id={def.id('bank-blade')} x1="0" y1={150} x2="0" y2={190} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7C8574" />
          <stop offset=".6" stopColor="#3B453E" />
          <stop offset="1" stopColor="#12191A" />
        </linearGradient>
        <linearGradient id={def.id('bank-trunk')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A9BA6" />
          <stop offset=".3" stopColor="#3A464D" />
          <stop offset="1" stopColor="#0C1114" />
        </linearGradient>
        <radialGradient id={def.id('bank-crown')}>
          <stop offset="0" stopColor="#131C1D" stopOpacity={0.95} />
          <stop offset=".6" stopColor="#172122" stopOpacity={0.7} />
          <stop offset="1" stopColor="#1E2A2A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('bank-red')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A0E14" stopOpacity={0} />
          <stop offset="1" stopColor="#6A1016" stopOpacity={0.34} />
        </linearGradient>
        <radialGradient id={def.id('bank-haze')}>
          <stop offset="0" style={tint(red > 0.5 ? '#A87A78' : freed ? '#C6D8E0' : '#9DB0BD')} stopOpacity={0.8} />
          <stop offset=".6" style={tint(red > 0.5 ? '#8A5F60' : freed ? '#A9C2CE' : '#8296A4')} stopOpacity={0.35} />
          <stop offset="1" stopColor="#6E8290" stopOpacity={0} />
        </radialGradient>
      </defs>

      <path d={FAR_HILL} fill={def.url('bank-far')} />
      <Haze x={90} rx={260} y={146} ry={16} k={0.75} />
      <Haze x={570} rx={280} y={144} ry={17} k={0.8} />
      <path d={NEAR_HILL} fill={def.url('bank-near')} />
      <Haze x={200} rx={300} y={158} ry={13} k={0.6} />
      <Haze x={560} rx={260} y={158} ry={13} k={0.6} />

      <path d={CEDARS.map(cedar).join('')} fill="#16211F" />
      <path d={CEDAR_LIT} stroke="#5E727A" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
      <path d={BACK_WOOD} fill={def.url('bank-wood')} />
      <Haze y={172} ry={7} k={0.32} />
      <path d={FRONT_WOOD} fill={def.url('bank-thicket')} />
      <path d={`M0 172H${W}V${SHORE + 4}H0Z`} fill="#090E11" />
      <Haze x={150} rx={190} y={179} ry={8} k={0.4} />
      <Haze x={540} rx={190} y={179} ry={8} k={0.4} />

      {WILLOWS.map(({ trunk, bark, limbs, crown, art, pivot }, i) => (
        <g key={i} fill="none" strokeLinecap="round">
          {crown.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('bank-crown')} />)}
          <path d={art.back} stroke="#2A3733" strokeWidth={0.8} />
          <path d={trunk} fill={def.url('bank-trunk')} />
          <path d={bark} stroke="#0A0F11" strokeWidth={0.8} opacity={0.8} />
          <path d={limbs.map((l) => `M${pt(l[0])}C${l.slice(1).map(pt).join(' ')}`).join('')} stroke="#1A2225" strokeWidth={1.8} />
          <path d={limbs.map((l) => `M${pt(l[0])}C${l.slice(1).map(pt).join(' ')}`).join('')} stroke="#6C7E88" strokeWidth={0.4} opacity={0.35} transform="translate(-.6 -.6)" />
          <g>
            {!STILL && i === 1 && <animateTransform attributeName="transform" type="rotate" values={`-.7 ${pt(pivot)};.9 ${pt(pivot)};-.7 ${pt(pivot)}`} dur="8.6s" repeatCount="indefinite" />}
            <Gust x={pivot[0]} y={pivot[1]} deg={4.5} dur={2.6} />
            <path d={art.front} stroke="#4E5B48" strokeWidth={0.8} />
            <path d={art.lit} stroke="#98A084" strokeWidth={0.7} opacity={0.85} />
          </g>
        </g>
      ))}

      <path d={backArt.blades} fill="#1B2524" />
      <path d={backArt.silk} fill="none" stroke="#5C6A6C" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
      <g transform="translate(0 188)">
        {!STILL && <animateTransform attributeName="transform" type="skewX" additive="sum" values="-1.2;1.6;-1.2" dur="4.8s" repeatCount="indefinite" />}
        {REEDS.map(({ calm, dur, ...art }) => (
          <g key={dur}>
            {!STILL && <animateTransform data-on="attack" attributeName="transform" type="skewX" additive="sum" values="0;26;14;22;-6;0" keyTimes="0;.16;.34;.5;.76;1" dur={`${dur}s`} begin="indefinite" />}
            <g transform="translate(0 -188)" fill="none" strokeLinecap="round">
              <path d={art.blades} fill={calm ? '#1A2422' : def.url('bank-blade')} />
              <path d={art.stems} stroke={calm ? '#323E3C' : '#6B7363'} strokeWidth={0.5} />
              <path d={art.silk} stroke={calm ? '#465457' : '#8C9A9E'} strokeWidth={1.3} opacity={0.6} />
              <path d={art.silk} stroke={calm ? '#5E6E72' : '#C6D2D6'} strokeWidth={0.45} opacity={0.85} />
              <path d={art.hairs} stroke={calm ? '#5E6E72' : '#DCE6E8'} strokeWidth={0.3} opacity={0.7} />
            </g>
          </g>
        ))}
      </g>

      {/* Barranco: a linha escura da terra molhada e o cascalho que a água acabou de largar. */}
      <path d={`M0 ${SHORE - 1}C60 181 130 187 210 184C300 181 380 187 470 184C550 182 620 187 680 183V${SHORE + 8}H0Z`} fill="#0B1013" />
      <path d="M0 186.5C70 184 140 189 220 187M470 187C540 185 620 189 680 186" fill="none" stroke="#8197A6" strokeWidth={0.8} opacity={0.5} />
      <rect y={40} width={W} height={160} fill={def.url('bank-red')} style={fade(red)} />
    </g>
  )
}
