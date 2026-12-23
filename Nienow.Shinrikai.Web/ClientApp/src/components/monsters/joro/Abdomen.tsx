import { useMemo } from 'react'
import { add, angleOf, at, blob, noise, num, polar, pt, samples, STILL, useDef, type Pt } from '../../battle/art'
import { KNEE, ROOTS } from './gait'
import { abdomenArt, DENTS, FOLDS, outline, PLACE, skin, toStage } from './dome'
import { Drip } from './Injury'
import { AMPLITUDE, BLOOD, CYCLE, GOLD, line, mix, MOONLIGHT, pick, poly, RED, setae, smooth, YELLOW } from './look'
import { DRIPPING, Spill, WoundDefs, Wounds } from './Wounds'

// As faixas do dorso são cinza-esverdeadas com bordo escuro; como o amarelo, perdem a cor com a vida.
const TEAL = ['#2E5560', '#30515B', '#334B53', '#37454B', '#3A4143']
const TEAL_LIT = ['#6FA6A6', '#6B999A', '#688A8C', '#63797B', '#5D696B']
const DARK = '#0D1019'
const DAWN = '#E9BE8E'

/** Sigilas: covinhas em pares onde os músculos se prendem por dentro. O luar bate na beira de baixo e deixa o fundo escuro. */
const SIGILLA = [-0.56, -0.26, 0.08, 0.38, 0.62].flatMap((u, k) => [-0.7, -0.4].map((v): [number, number, number] => [u + (v > -0.5 ? 0.02 : 0), v, 2.7 - k * 0.3]))
const Sigilla = ({ limp }: { limp: boolean }) => (
  <g>
    {SIGILLA.map(([u, v, r]) => {
      const [x, y] = skin(u, v, limp)
      return (
        <g key={`${u}${v}`} transform={`translate(${num(x)} ${num(y)}) rotate(${num(v * 20)}) scale(${r})`}>
          <path d="M-1 0.1C-1 -0.7 0.2 -0.95 0.9 -0.5C1.3 -0.1 0.9 0.7 0 0.75C-0.6 0.8 -1 0.6 -1 0.1Z" fill="#15120F" opacity={0.78} />
          <path d="M-1 0.2C-0.8 0.9 0.4 1 1 0.35" fill="none" stroke="#F4E3A8" strokeWidth={0.18} strokeLinecap="round" opacity={0.55} />
        </g>
      )
    })}
  </g>
)

// Mancha do coração: o vaso que corre sob a casca no meio do dorso, com um par de ramos a cada sigila.
const heart = (limp: boolean) => {
  const on = (u: number, v: number) => skin(u, v, limp)
  const trunk = samples(14).map((t) => on(-0.84 + t * 1.5, -0.555 + Math.sin(t * 19) * 0.012))
  const twigs = [-0.62, -0.32, 0.02, 0.32, 0.56].flatMap((u) => [-1, 1].map((side) => smooth([on(u, -0.555), on(u + 0.045, -0.555 + side * 0.06), on(u + 0.06, -0.555 + side * 0.13), on(u + 0.1, -0.555 + side * 0.19)])))
  return smooth(trunk) + twigs.join('')
}

/** Mancha vermelha do flanco, junto às fieiras, comida por manchas pretas e com o bordo claro. */
const RED_CELLS: [number, number, number, number][] = [[0.5, 0.52, 0.06, 0.12], [0.6, 0.36, 0.075, 0.13], [0.62, 0.62, 0.07, 0.13], [0.72, 0.46, 0.07, 0.15], [0.76, 0.24, 0.05, 0.1], [0.81, 0.62, 0.045, 0.12], [0.85, 0.38, 0.04, 0.12], [0.53, 0.74, 0.05, 0.07], [0.7, 0.78, 0.06, 0.07]]
const INKBLOTS: [number, number, number, number][] = [[0.565, 0.47, 2.8, 2], [0.68, 0.55, 3.2, 4.6], [0.67, 0.29, 3.6, 1.8], [0.785, 0.4, 2, 4], [0.75, 0.7, 3.4, 1.8], [0.61, 0.72, 2.2, 1.4], [0.83, 0.52, 1.4, 2.6]]
const patch = (list: [number, number, number, number][], limp: boolean, seed: number, k = 1) => list.map(([u, v, ru, rv], n) => smooth(Array.from({ length: 9 }, (_, i): Pt => {
  const a = (i / 9) * 2 * Math.PI
  const r = k * pick(seed + n * 13 + i, 0.8, 1.2)
  return skin(u + ru * r * Math.cos(a), v + rv * r * Math.sin(a), limp)
}), true)).join('')
const RedPatch = ({ limp }: { limp: boolean }) => (
  <g>
    <path d={patch(RED_CELLS, limp, 5600, 1.14)} fill="#2A0610" />
    <path d={patch(RED_CELLS, limp, 5600)} fill={limp ? '#7A1626' : RED} />
    <path d={patch(RED_CELLS.slice(0, 5), limp, 5650, 0.5)} fill="#E8483C" opacity={limp ? 0.15 : 0.5} />
    <path d={INKBLOTS.map(([u, v, rx, ry], n) => blob(skin(u, v, limp), rx, ry, 5700 + n * 13, 0.6, n * 40)).join('')} fill="#10060C" />
  </g>
)

/** Ventre, na frente: a tampa do pulmão foliáceo, com as lâminas por transparência, a fenda por onde ele respira e o sulco. */
const BookLung = ({ limp }: { limp: boolean }) => {
  const [x, y] = skin(-0.6, 0.66, limp)
  return (
    <g>
      <path d={smooth([0.5, 0.64, 0.8, 0.94].map((v, k) => skin(-0.44 + k * 0.012, v, limp)))} fill="none" stroke="#04050A" strokeWidth={1.4} />
      <path d={smooth([0.52, 0.66, 0.8, 0.92].map((v, k) => skin(-0.42 + k * 0.012, v, limp)))} fill="none" stroke="#B08A3C" strokeWidth={0.4} opacity={0.6} />
      <g transform={`translate(${num(x)} ${num(y)}) rotate(24)`}>
        <path d="M-9 0.4C-8.4 -4 -3.4 -6.4 2 -5.8C7 -5.2 9.8 -2.4 9.4 0.8C8.8 4.4 4 6 -1.4 5.6C-6.4 5.2 -9.2 3.4 -9 0.4Z" fill="#8E7644" />
        <path d="M-9 0.4C-8.4 -4 -3.4 -6.4 2 -5.8C7 -5.2 9.8 -2.4 9.4 0.8C5 -2 -3 -2.8 -9 0.4Z" fill="#B4975A" opacity={0.6} />
        <path d={Array.from({ length: 9 }, (_, i) => `M${num(-7 + i * 1.75)} ${num(-3.4 - Math.sin((i / 8) * Math.PI) * 1.4)}q1.3 3.4 0.3 ${num(6.4 + Math.sin((i / 8) * Math.PI) * 2)}`).join('')} fill="none" stroke="#2A1E10" strokeWidth={0.45} opacity={0.65} />
        <path d="M-6.6 4.6C-2 6.6 4.4 6.4 8.2 3.2C5 5.2 -1.4 5.4 -6.6 4.6Z" fill="#020306" />
        <path d="M-6 5.4C-1.4 7.4 5 7 8.8 3.8" fill="none" stroke="#D8B866" strokeWidth={0.35} opacity={0.7} />
      </g>
    </g>
  )
}

/**
 * Fieiras: o par da frente, grosso, o de trás, mais comprido, e o tubérculo anal por cima, saindo da ponta do abdome. O
 * fio que elas soltam pende e balança; derrotada, cai mole até o chão.
 */
const SPINNERETS: { at: Pt; turn: number; len: number; w: number }[] = [
  { at: [78, -1], turn: -16, len: 8, w: 3.6 },
  { at: [77.5, 8], turn: 30, len: 13, w: 3.3 },
  { at: [80, 3], turn: 8, len: 15, w: 4 },
  { at: [75.6, 11], turn: 44, len: 11, w: 3.7 },
]
const nozzle = (w: number, len: number) => `M-3 ${-w}C${num(len * 0.3)} ${num(-w * 1.05)} ${num(len * 0.7)} ${num(-w * 0.8)} ${num(len)} ${num(-w * 0.42)}Q${num(len + 1.4)} 0 ${num(len)} ${num(w * 0.42)}C${num(len * 0.7)} ${num(w * 0.8)} ${num(len * 0.3)} ${num(w * 1.05)} -3 ${w}Z`
const THREAD: Pt[] = [[0, 0], [9, 13], [-5, 27], [3, 46]]
const SLACK: Pt[] = [[0, 0], [6, 12], [2, 28], [20, 31]]
const BEADS = [0.24, 0.41, 0.6, 0.83, 0.97]
function Spinnerets({ s }: { s: number }) {
  const def = useDef()
  const limp = s === 4
  const amp = AMPLITUDE[s]
  const curve = limp ? SLACK : THREAD
  return (
    <g>
      <g transform={`translate(94 5) rotate(${-PLACE[limp ? 1 : 0].tilt})`}>
        <g>
          {!STILL && amp > 0 && <animateTransform attributeName="transform" type="rotate" values={`${num(-7 * amp)};${num(9 * amp)};${num(-7 * amp)}`} dur={`${num(CYCLE[s] * 1.9)}s`} repeatCount="indefinite" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1" keyTimes="0;0.5;1" />}
          <path d={`M${pt(curve[0])}C${curve.slice(1).map(pt).join(' ')}`} fill="none" stroke="#F5E3B0" strokeWidth={1.3} opacity={0.18 * GOLD[s]} />
          <path d={`M${pt(curve[0])}C${curve.slice(1).map(pt).join(' ')}M-3 1C6 8 0 20 ${num(curve[3][0] * 0.6)} ${num(curve[3][1] * 0.72)}`} fill="none" stroke="#F3E6C4" strokeWidth={0.4} strokeLinecap="round" opacity={0.85} />
          {BEADS.map((t, k) => {
            const [x, y] = at(curve, t)
            return <circle key={t} cx={num(x)} cy={num(y)} r={0.5 + (k % 3) * 0.22} fill="#FDFBEF" opacity={0.9} />
          })}
        </g>
      </g>
      {SPINNERETS.map(({ at: root, turn, len, w }, k) => (
        <g key={k} transform={`translate(${pt(root)}) rotate(${turn + (limp ? 16 : 0)})`}>
          <path d={nozzle(w, len)} fill={k === 1 ? '#1E1A1C' : '#33291F'} />
          <path d={nozzle(w, len)} fill={def.url('joro-nozzle')} />
          <path d={`M${num(len * 0.34)} ${num(-w)}Q${num(len * 0.48)} 0 ${num(len * 0.34)} ${w}M${num(len * 0.68)} ${num(-w * 0.8)}Q${num(len * 0.8)} 0 ${num(len * 0.68)} ${num(w * 0.8)}`} fill="none" stroke="#06070C" strokeWidth={0.6} opacity={0.8} />
          <path d={`M${num(len * 0.41)} ${num(-w * 0.9)}Q${num(len * 0.54)} -1 ${num(len * 0.5)} ${num(w * 0.3)}`} fill="none" stroke="#C9A24A" strokeWidth={0.4} opacity={0.6} />
          <path d={setae(12, 9960 + k * 20, (u) => [len * (0.15 + u * 0.8), (u % 0.2 > 0.1 ? 1 : -1) * w * 0.8], (u) => (u % 0.2 > 0.1 ? 40 : -40), 1.2, 2.6)} fill="none" stroke="#9FB0CE" strokeWidth={0.25} opacity={0.6} />
          <path d={[-0.8, 0, 0.8].map((y) => `M${num(len + 0.2)} ${y}l1.6 ${num(y * 0.3)}`).join('')} stroke="#F3E6C4" strokeWidth={0.4} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

// Sombra do fêmur da última pata de cá, que passa na frente do abdome, e da saia sobre a cintura.
const toLocal = ([x, y]: Pt): Pt => polar(Math.hypot(x - PLACE[0].x, y - PLACE[0].y), (Math.atan2(y - PLACE[0].y, x - PLACE[0].x) * 180) / Math.PI - PLACE[0].tilt)
const LEG_SHADE = [[3, 5.4], [3, 3], [2, 3.4]].map(([k, w]) => {
  const off: Pt = k === 3 ? [-7, 13] : [-3, 9]
  const [a, b] = [ROOTS[k], add(KNEE[k], [(KNEE[k][0] - ROOTS[k][0]) * 0.2, (KNEE[k][1] - ROOTS[k][1]) * 0.2])].map((p) => toLocal(add(p, off)))
  const [nx, ny] = polar(w, angleOf(a, b) + 90)
  // Curva-se com a casca, que foge da pata no alto e na barriga.
  const mid = add(mix(a, b, 0.5), [-2, 5])
  return smooth([add(a, [nx, ny]), add(mid, [nx, ny]), add(b, [nx, ny]), add(b, [-nx, -ny]), add(mid, [-nx, -ny]), add(a, [-nx, -ny])], true)
})

const AbdomenDefs = ({ limp }: { limp: boolean }) => {
  const def = useDef()
  return (
    <defs>
      <clipPath id={def.id('joro-shell-clip')}><path d={outline(limp)} /></clipPath>
      {/* Volume: a noite que sobe por baixo; passa por cima das feridas, para elas fazerem parte da casca. */}
      <radialGradient id={def.id('joro-dome')} gradientUnits="userSpaceOnUse" cx="24" cy={limp ? -14 : -34} r={limp ? 98 : 112}>
        <stop offset=".12" stopColor="#1C2146" stopOpacity={0} />
        <stop offset=".38" stopColor="#1A1D3E" stopOpacity={0.16} />
        <stop offset=".62" stopColor="#12152E" stopOpacity={0.4} />
        <stop offset=".84" stopColor="#0B0D20" stopOpacity={0.64} />
        <stop offset="1" stopColor="#05060F" stopOpacity={0.84} />
      </radialGradient>
      <linearGradient id={def.id('joro-waist')} gradientUnits="userSpaceOnUse" x1="-84" y1="6" x2="-34" y2="-8">
        <stop offset="0" stopColor="#06050F" stopOpacity={0.85} />
        <stop offset="1" stopColor="#06050F" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('joro-sheen')}>
        <stop offset="0" stopColor="#F2F7FF" stopOpacity={0.62} />
        <stop offset=".5" stopColor="#DCE8FF" stopOpacity={0.2} />
        <stop offset="1" stopColor="#DCE8FF" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('joro-nozzle')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#C6D6F2" stopOpacity={0.6} />
        <stop offset=".35" stopColor="#8A7440" stopOpacity={0.25} />
        <stop offset="1" stopColor="#030408" stopOpacity={0.8} />
      </linearGradient>
    </defs>
  )
}

/** Abdome da aranha-jorō com os ferimentos até agora; hits é quantos pontos (de 12) ela já perdeu. */
export function Abdomen({ s, hits }: { s: number; hits: number }) {
  const def = useDef()
  const limp = s === 4
  const art = useMemo(() => ({ ...abdomenArt(limp), heart: heart(limp) }), [limp])
  const { x, y, tilt } = PLACE[limp ? 1 : 0]
  const sky = limp ? DAWN : MOONLIGHT
  const [glint, stripe] = [skin(0.2, -0.62, limp), skin(0.02, 0.86, limp)]
  return (
    <g className="joro-abdomen">
      <AbdomenDefs limp={limp} />
      <WoundDefs />
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
        <Spinnerets s={s} />
        <path d={art.fringe} fill="none" stroke={sky} strokeWidth={0.32} opacity={limp ? 0.4 : 0.7} />
        <path d={art.beard} fill="none" stroke="#6E5C36" strokeWidth={0.32} opacity={0.7} />
        <path d={art.outline} fill={YELLOW[s]} />
        <g clipPath={def.url('joro-shell-clip')}>
          <path d={art.bands} fill={TEAL[s]} stroke={DARK} strokeWidth={1.7} strokeOpacity={0.9} />
          <path d={art.veins} fill={TEAL_LIT[s]} opacity={0.42} />
          <path d={art.flank} fill={DARK} />
          {art.yellow.map((d, k) => <path key={k} d={d} fill={YELLOW[s]} opacity={[1, 0.85, 0.6][k]} />)}
          <path d={art.teal} fill={TEAL[s]} />
          <path d={blob(stripe, 40, 3, 5900, 0.5, 2) + blob(add(stripe, [-6, 7]), 30, 2, 5920, 0.6, 3)} fill={YELLOW[s]} opacity={0.4} />
          <path d={art.heart} fill="none" stroke="#3A3416" strokeWidth={0.9} strokeLinecap="round" opacity={0.26} />
          <BookLung limp={limp} />
          <RedPatch limp={limp} />
          <Sigilla limp={limp} />
          <path d={art.furDark} fill="none" stroke="#141018" strokeWidth={0.34} opacity={0.4} />
          <ellipse cx={num(glint[0])} cy={num(glint[1])} rx={44} ry={limp ? 8 : 13} fill={def.url('joro-sheen')} opacity={GOLD[s]} transform={`rotate(4 ${pt(glint)})`} />
          <path d={art.sheen} fill="#EAF1FF" opacity={0.1 * GOLD[s]} />
          <path d={art.furLit} fill="none" stroke="#FFF8DC" strokeWidth={0.32} opacity={0.5} />
          <Wounds hits={hits} limp={limp} />
          {limp && <Folds />}
          <path d={art.outline} fill={def.url('joro-dome')} />
          <path d={art.bounce} fill="#C98F2E" opacity={0.42 * GOLD[s]} />
          <path d={art.rim} fill={sky} opacity={limp ? 0.45 : 0.72} />
          <path d={art.outline} fill={def.url('joro-waist')} />
          {!limp && LEG_SHADE.map((d) => <path key={d} d={d} fill="#06070F" opacity={0.17} />)}
        </g>
        <Spill hits={hits} limp={limp} />
      </g>
    </g>
  )
}

// Pregas da derrota: o vinco que afina, com a crista acesa ao lado, e a casca que amassou no afundado.
const Folds = () => {
  const def = useDef()
  return (
    <g>
      {DENTS.map(([u], k) => {
        const [x, y] = skin(u, -0.84, true)
        return <ellipse key={u} cx={num(x)} cy={num(y + 2)} rx={15 + k * 1.5} ry={6.5} fill={def.url('joro-soak')} />
      })}
      <path d={FOLDS.map(({ lit }) => lit).join('')} fill="#EADFB4" opacity={0.3} />
      <path d={FOLDS.map(({ crease }) => crease).join('')} fill="#05060C" opacity={0.6} />
    </g>
  )
}

// Sem hits, vale o menor número de golpes da faixa: nenhuma gota cai de ferida que ainda não abriu.
const HITS = [2, 3, 6, 9, 12]

/** Gotas de hemolinfa que caem da borda do abdome, uma de cada ferida que escorre até lá; respiram com ele. */
export const Drops = ({ s, hits = HITS[s] }: { s: number; hits?: number }) => (
  <g className="joro-abdomen">
    {s < 4 && DRIPPING.filter(({ from }) => from <= hits).map(({ edge, from }, k) => {
      const [x, y] = toStage(edge)
      return <g key={from} transform={`translate(${num(x)} ${num(y)})`}><Drip w={1} fall={299 - y} dur={2.7 + (k % 3) * 0.8} delay={k * 0.9} /></g>
    })}
  </g>
)

/** Poças de hemolinfa no chão: rasas, de borda recortada, com o reflexo frio do céu e o anel da última gota. */
export const HemoPools = ({ s, hits = HITS[s] }: { s: number; hits?: number }) => (
  <g>
    {DRIPPING.filter(({ from }) => from <= hits).map(({ edge, from }) => {
      const x = toStage(edge)[0] + (s === 4 ? 6 : 0)
      const r = 7 + Math.min(6, hits - from) * 2.6
      const shore = Array.from({ length: 14 }, (_, i): Pt => {
        const a = (i / 14) * 2 * Math.PI
        const k = 0.62 + noise(from * 31 + i) * 0.62
        return [x + r * k * Math.cos(a), 299.6 + r * 0.15 * k * Math.sin(a)]
      })
      return (
        <g key={from} className="joro-hemo-pool">
          <path d={smooth(shore, true)} fill={BLOOD.deep} opacity={0.75} />
          <path d={smooth(shore.map(([a, b]): Pt => [x + (a - x) * 0.86, 299.3 + (b - 299.6) * 0.8]), true)} fill={BLOOD.base} opacity={0.8} />
          <path d={line([[x - r * 0.5, 298.9], [x - r * 0.1, 298.6], [x + r * 0.4, 298.8]])} fill="none" stroke={BLOOD.lit} strokeWidth={0.5} strokeLinecap="round" opacity={0.7} />
          <path d={poly([[x + r * 1.2, 300], [x + r * 1.3, 299.7], [x + r * 1.45, 300], [x + r * 1.3, 300.3]])} fill={BLOOD.base} opacity={0.7} />
        </g>
      )
    })}
  </g>
)
