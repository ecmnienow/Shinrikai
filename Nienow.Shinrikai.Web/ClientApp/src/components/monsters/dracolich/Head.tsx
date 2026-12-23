import { useContext } from 'react'
import { blob, Censored, noise, num, useDef, type Pt } from '../../battle/art'
import type { JawMotion } from '../Dragon'
import { Blast } from './Bursts'
import { Impaled } from './Fallen'
import { Bleeding, CLOT, FIBER, Flesh, Maggots, Runs, Shred, strand, Strands } from './flesh'
import { Loop, MOVES, swing } from './Loop'
import { Chewing, Horn, LOWER, LOWER_HORNS, Mandible, Skull, UPPER } from './Skull'
import { Wounded } from './wounded'

/*
 * A cabeça do dracolich: o crânio (Skull) e a carne que resta nele, nas coordenadas da cabeça. Cada degrau de dano (n)
 * tira ou abre alguma coisa: o olho salta e fica pendurado pelo nervo, o alto do crânio se quebra.
 */

// Retalhos de couro (centro, meia largura e altura): nuca e focinho.
const HIDE: [Pt, number, number][] = [[[285, 90], 6, 8], [[162, 108], 8, 3.5]]
// Tiras de carne penduradas (ponto de cima, comprimento, meia largura) e sangue escorrendo da boca.
const HEAD_SHREDS: [Pt, number, number][] = [[[262, 79], 12, 3], [[222, 113], 22, 4], [[282, 113], 26, 5], [[152, 112], 10, 2.4], [[198, 113], 16, 3.5]]
const JAW_SHREDS: [Pt, number, number][] = [[[176, 131], 14, 3], [[232, 135], 24, 4.5], [[268, 133], 15, 3]]
const MOUTH_BLOOD: [Pt, number, number][] = [[[270, 115], 16, 0], [[208, 120], 12, 1], [[242, 119], 14, 2]]

// Gengiva crua em volta das raízes: sobe em arco em cada dente e desce em ponta entre eles.
const gum = (teeth: [number, number][], y: (x: number) => number, dir: number, seed: number) => {
  const xs = teeth.map(([x]) => x)
  const roots = xs.map((x, i) => `L${num(x - 2.8)} ${num(y(x) + 0.4 * dir)}Q${num(x)} ${num(y(x) - 1.4 * dir)} ${num(x + 2.8)} ${num(y(x) + 0.4 * dir)}L${num((x + (xs[i + 1] ?? x + 8)) / 2)} ${num(y(x) + (1.8 + noise(seed + i) * 2.4) * dir)}`)
  const rim = [...xs].reverse().flatMap((x, i) => [`L${num(x + 3)} ${num(y(x) - (1.6 + noise(seed + i + 30) * 1.4) * dir)}`, `L${num(x)} ${num(y(x) - (2.6 + noise(seed + i + 50) * 2.4) * dir)}`])
  return `M${num(xs[0] - 4)} ${num(y(xs[0]) - dir)}${roots.join('')}${rim.join('')}Z`
}
const UPPER_GUM = gum(UPPER, (x) => 112.4 + (x - 150) * 0.012, 1, 1000)
const LOWER_GUM = gum(LOWER, (x) => 121.6 + (x - 157) * 0.01, -1, 1040)

function Gum({ d }: { d: string }) {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g>
      <path d={d} fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.6} strokeLinejoin="round" />
      <path d={d} fill="none" stroke="#F2A08A" strokeWidth={0.4} strokeDasharray="2 6" opacity={0.7} transform="translate(0 -0.4)" />
    </g>
  )
}

// Resto das pálpebras e dos músculos do olho: um anel de carne em volta da órbita, com as fibras apontando para ela.
const LIDS = 'M223 84C229 74 251 72 261 78C268 84 266 99 260 106C252 113 238 112 231 109C222 103 219 92 223 84ZM228 86C225 92 228 99 234 104C240 108 250 107 255 102C260 96 261 86 256 82C248 77 232 79 228 86Z'
const LID_FIBERS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * 2 * Math.PI
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return `M${num(243 + 16 * c)} ${num(93 + 13.4 * s)}L${num(243 + (19 + noise(i + 1080) * 3) * c)} ${num(92.6 + (16 + noise(i + 1090) * 3) * s)}`
}).join('')

// Sangue velho que desceu da órbita, da janela diante dela e da narina.
const WEEPING: [Pt, Pt, number, number][] = [[[230, 105], [256, 104], 17, 6], [[203, 105], [223, 104.5], 11, 5], [[167, 95], [186, 92], 15, 5]]

function Face() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g>
      <Runs list={WEEPING} />
      <path d={LIDS} fillRule="evenodd" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.6} />
      <path d={LID_FIBERS} stroke={FIBER} strokeWidth={0.6} opacity={0.8} />
      <path d="M226 83C233 75 250 74 259 79" fill="none" stroke="#F2A08A" strokeWidth={0.7} opacity={0.7} />
      <Strands list={[[[205, 91], [207, 106]], [[213, 89], [218, 106]], [[172, 89], [176, 96]]]} w={1} seed={1100} />
      <Maggots at={[213, 103]} n={7} seed={1110} r={5} k={0.8} />
      <Maggots at={[176, 93]} n={4} seed={1130} r={4} k={0.65} />
    </g>
  )
}

// Vasos do branco do olho, de trás para a íris, em volta do centro dele.
const EYE_VEINS = 'M-2 -10C-5 -9 -7 -7 -8.4 -4.4M-4.6 -9.2C-6 -8.6 -8.2 -7.4 -9.2 -6M2.4 -10.2C4.6 -8.4 6 -6.6 6.4 -3.6M5.2 -7.4C7 -7 8.4 -5.4 9 -3.6M8.6 -5.8C9.6 -2 8.6 1.4 6.8 3.6M8.8 0.4C8.4 2.6 8.8 4 7.6 6M1.6 -10.4C1 -8 1.8 -6.8 0.8 -5M4 9.4C4.6 7.6 3.6 6.8 4.4 5.4M-6 8.2C-7 7 -8 7.2 -8.8 5.4'
const IRIS_RAYS = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * 2 * Math.PI
  return `M${num(-3 + 2.3 * Math.cos(a))} ${num(2.4 + 2.6 * Math.sin(a))}L${num(-3 + 5 * Math.cos(a))} ${num(2.4 + 5.3 * Math.sin(a))}`
}).join('')
/**
 * Olho que saltou da órbita, do tamanho dela, pendurado pelo nervo: é dele que sai a luz verde, que ilumina a mandíbula e
 * enfraquece na última faixa. Com a cabeça no chão (down), fica encostado no rosto; derrotado, apaga e embaça.
 */
function Eyeball({ s }: { s: number }) {
  const def = useDef()
  const { down } = useContext(Wounded)
  const lit = s < 4
  const nerve = down ? 'M-7 -9C1 -5 1 1 -4 3' : 'M-6 -10C3 -6 5 0 1.4 6C-1 10 1.6 13 0.6 17'
  const [cx, cy] = down ? [-9, 11] : [-1, 26]
  const eye = (
    <>
      <g fill="none" strokeLinecap="round">
        <path d={nerve} stroke={CLOT} strokeWidth={5.2} />
        <path d={nerve} stroke="#A8483A" strokeWidth={3.6} />
        <path d={nerve} stroke="#5E1A16" strokeWidth={3.6} strokeDasharray="0.7 2.4" strokeLinecap="butt" opacity={0.6} />
        <path d={nerve} stroke="#F0C0A4" strokeWidth={0.8} opacity={0.7} transform="translate(-0.9 -0.2)" />
      </g>
      <g transform={`translate(${cx} ${cy}) rotate(${down ? 24 : 0}) scale(1.16)`}>
        {lit && <circle r={s === 3 ? 20 : 27} cx={-2} cy={2} fill={def.url('dracolich-glow')} opacity={0.75} />}
        {/* Os músculos que o moviam, rompidos, ainda presos atrás. */}
        <path d="M-4.6 -8.4L-7.4 -13.6L-5 -12.6L-3.6 -15L-1.4 -9.6ZM1.4 -9.8L2.4 -14.6L4 -12.6L6.6 -14L5 -8.4Z" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.5} strokeLinejoin="round" />
        <circle r={10.6} fill={def.url('lich-eyeball')} stroke="#2A0A08" strokeWidth={0.7} />
        <path d={EYE_VEINS} fill="none" stroke="#A8221C" strokeWidth={0.5} strokeLinecap="round" opacity={0.85} />
        <path d="M-9.4 4.6A10.4 10.4 0 0 0 9.8 3.4A12 9 0 0 1 -9.4 4.6Z" fill="#4A1A12" opacity={0.4} />
        <ellipse cx={-3} cy={2.4} rx={5.5} ry={5.8} fill={def.url(lit ? 'lich-iris' : 'lich-iris-dead')} stroke="#0E2A0E" strokeWidth={0.8} />
        <path d={IRIS_RAYS} stroke={lit ? '#1F6A2A' : '#2E3622'} strokeWidth={0.4} opacity={0.6} />
        <ellipse cx={-3.1} cy={2.4} rx={1.1} ry={4.5} fill="#041006" />
        {lit && <circle cx={-3} cy={2.4} r={11} fill={def.url('dracolich-glow')} opacity={0.5} />}
        <path d="M-7.4 -3C-6 -5.6 -3 -7 -0.4 -6.6" fill="none" stroke="#FFFFFF" strokeWidth={1.5} strokeLinecap="round" opacity={lit ? 0.85 : 0.35} />
        <circle cx={-5.4} cy={-0.6} r={0.9} fill="#FFFFFF" opacity={lit ? 0.9 : 0.3} />
      </g>
    </>
  )
  return (
    <g transform="translate(250 103)">
      <g className="lich-rip">{down ? eye : <Loop {...swing(8)} delay={0.3}>{eye}</Loop>}</g>
    </g>
  )
}

// Quebra do alto do crânio: a borda de fora, a de dentro (entre as duas, a espessura do osso) e as rachaduras que saem dela.
const BREAK = 'M245.6 81L248.4 76.4L252.6 77.4L255.8 73.2L261 75L265.4 72.4L271.6 73.8L275.4 76.6L280.6 79.4L283.4 84.6L281 88L282.8 92L276.6 95.6L271.4 93.8L265.8 97L259.6 93.6L253.4 94.8L250.4 90L247.2 87.4Z'
const HOLLOW = 'M248 81.4L250.2 78L253.6 79L257 74.8L261.4 76.6L265.8 74L271 75.4L274.6 78.2L279 80.8L280.8 84.8L278.4 87.4L279.6 90.6L275.6 92.6L271 90.8L265.8 93.6L260.2 90.4L254.8 91.4L252.2 87.6L249.4 85.6Z'
const SPLITS = 'M245.6 81L240.6 78.6L237.8 80.4M253.4 94.8L251.4 99L253 102.6M276.6 95.6L278.8 100.4L276.8 104.6M283.4 84.6L288.2 83.4M265.4 72.4L264 69.8'
// O que sobrou do cérebro: encolhido no fundo, escuro e colado no osso.
const HUSK = 'M250 90C252 86 256 84.6 260 85.6C262 83.8 266 83.6 268.6 85.4C272 84 276.4 85 278 88.6C280 92 277 96 266 96C255 96 249 94 250 90Z'
const HUSK_FOLDS = 'M253.6 90.6C255.4 87.4 258.6 88.8 258 91.6M260.4 86.2C262.6 88 261 90.4 263.4 92M265.4 85C264.6 88 268 88.6 267 91.8M270.6 86C273.4 87.4 271 90 273.6 91.6M275.6 86.8C274.8 89 277 89.4 276.6 91.4'
/** O alto do crânio quebrado (58%): o osso em corte, o vão escuro e, no fundo, a massa seca que foi o cérebro. */
function BrokenCrown() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g className="lich-rip">
      <g transform="translate(274 84) scale(0.78) translate(-265 -84)">
        <path d={SPLITS} fill="none" stroke="#1E170F" strokeWidth={0.8} strokeLinejoin="round" strokeLinecap="round" />
        <path d={BREAK} fill={def.url('lich-diploe')} stroke="#2A2014" strokeWidth={0.7} strokeLinejoin="round" />
        <path d={HOLLOW} fill={def.url('lich-pit')} />
        <clipPath id={def.id('lich-hollow')}><path d={HOLLOW} /></clipPath>
        <g clipPath={def.url('lich-hollow')}>
          <path d={HUSK} fill={def.url('lich-husk')} />
          <path d={HUSK_FOLDS} fill="none" stroke="#120706" strokeWidth={1} strokeLinecap="round" opacity={0.8} />
          <path d={HUSK_FOLDS} fill="none" stroke="#B08A74" strokeWidth={0.35} strokeLinecap="round" opacity={0.55} transform="translate(-0.5 -0.4)" />
          <ellipse cx={262} cy={87.4} rx={6} ry={1.6} fill={def.url('lich-wet')} opacity={0.7} />
          <path d={HOLLOW} fill={def.url('lich-under')} />
          <path d={HOLLOW} fill="none" stroke={def.url('lich-rim')} strokeWidth={0.8} transform="translate(0 -0.4)" />
        </g>
        <Strands list={[[[254, 78], [257, 89]], [[271.6, 75.6], [268, 87.4]]]} w={0.9} seed={1150} />
        {/* Lascas que afundaram e ficaram presas na beira. */}
        <path d="M255.8 73.4L263.2 74.6L260.4 80.6L258.6 77.4Z" fill={def.url('dracolich-bone')} stroke="#2A2014" strokeWidth={0.6} strokeLinejoin="round" />
        <path d="M277 77.4L281.6 82.6L275.2 83.4L276.8 80.6Z" fill="#A8987A" stroke="#2A2014" strokeWidth={0.6} strokeLinejoin="round" />
        <path d="M256.8 74.2L261.8 75.2" stroke="#FFF6DE" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
        <Runs list={[[[252, 91.6], [264, 95.6], 15, 5], [[268, 94.8], [279, 94], 11, 4]]} />
      </g>
    </g>
  )
}

/**
 * Braço de um dos mortos, arrancado no cotovelo e fisgado entre os dentes: os ossos partidos no alto, a carne mordida, o
 * linho da mortalha e a mão, que ainda abre e fecha. Fica até a cauda cair, quando ele abre a boca e o larga.
 */
function Morsel() {
  if (useContext(Censored)) return null
  return <g transform="translate(177 113)"><Loop {...swing(8)}><Forearm /></Loop></g>
}

/** O braço em si, com a raiz dos ossos na origem e a mão para baixo. */
export function Forearm() {
  const def = useDef()
  const skin = { fill: def.url('lich-corpse'), stroke: '#15130C', strokeWidth: 0.7 }
  return (
    <g>
      <path d="M-5 -3C-6.4 6 -5.2 16 -3.2 28L3 28C4.8 17 6.2 7 4.8 -3Z" {...skin} />
      <path d="M-5.4 -3L-3 5L-1.6 1L0.4 9L2.4 3L4.8 6L5 -3Z" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.5} />
      <path d="M-2 -5L-1.4 7M2 -6L1.8 5" stroke="#1E0E08" strokeWidth={2.8} strokeLinecap="round" />
      <path d="M-2 -5L-1.4 7M2 -6L1.8 5" stroke="#E4D8B4" strokeWidth={1.7} strokeLinecap="round" />
      <path d="M-3.4 10C-2.8 16 -2.4 20 -1.8 27M2.6 9C2.6 15 2 21 1.6 27" fill="none" stroke="#4A4C38" strokeWidth={0.5} />
      <path d="M-1.4 6C-2.4 12 0.6 15 -1 22M2.8 5C2 9 3.4 13 2.4 17" fill="none" stroke="#5E0E0C" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} />
      {/* Mortalha enrolada no pulso, com a ponta solta. */}
      <path d="M-4.2 21C-1 23 2 23 4 20.6L3.6 25.6C1 27.4 -1.6 27.4 -3.8 26Z" fill="#8C866C" stroke="#1E1C14" strokeWidth={0.6} />
      <path d="M3.4 24C7 28 5 33 7.6 39L5.4 38L4.4 41C3.4 35 4 30 1.8 26Z" fill="#6E6A58" stroke="#1E1C14" strokeWidth={0.5} />
      <path d="M-3.4 27C-4.8 31 -4.6 35 -3 38L3 37.4C4.4 33 4 30 3 27Z" {...skin} />
      <g transform="translate(0 37)">
        <Loop {...MOVES.grasp}>
          {([[-2.8, -4.4, 5, -3.2, 10.6], [-0.9, -1.8, 6, -0.8, 12.4], [1.1, 1, 6, 1.8, 11.8], [2.8, 4, 4.4, 3.8, 9]] as number[][]).map(([x, mx, my, ex, ey]) => (
            <g key={x} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${x} 0L${mx} ${my}L${ex} ${ey}`} stroke="#15130C" strokeWidth={2.5} />
              <path d={`M${x} 0L${mx} ${my}L${ex} ${ey}`} stroke="#8A8C6C" strokeWidth={1.5} />
              <path d={`M${ex} ${ey - 0.6}v1.6`} stroke="#1E1610" strokeWidth={1.1} />
            </g>
          ))}
        </Loop>
      </g>
      <path d="M3.4 29L7 32.4L6.4 37" fill="none" stroke="#15130C" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.4 29L7 32.4L6.4 37" fill="none" stroke="#8A8C6C" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

// Baba e sangue grosso entre os dentes de cima e a mandíbula: juntos na boca fechada, esticam e afinam quando ela abre.
const DROOL: [number, number][] = [[161, 1.5], [188, 1.2], [213, 1.7], [237, 1.3], [252, 1.6]]
function Drool({ s, jaw }: { s: number; jaw: JawMotion }) {
  if (useContext(Censored)) return null
  return (
    <g>
      {DROOL.filter(([x]) => s > 1 || x < 215).map(([x, w], k) => {
        const [top, low]: Pt[] = [[x, 114.6], [x + 2, 122.4]]
        const [shut, open] = [strand(top, low, w, 1), strand(top, jaw.open(low), w * 0.8, 1.6)]
        return <path key={x} d={shut} fill={k % 2 ? '#7E1712' : '#7FA84E'} stroke="#1C0A06" strokeWidth={0.3} opacity={0.9}>{jaw.sync('d', shut, open)}</path>
      })}
    </g>
  )
}

export function Head({ s, jaw }: { s: number; jaw: JawMotion }) {
  const def = useDef()
  const censored = useContext(Censored)
  const { n, event } = useContext(Wounded)
  const attack = event?.kind === 'attack' ? event.id : 0
  // O olho saltou: a luz sai com ele, e a órbita fica vazia. Censurado, ele não salta.
  const popped = n >= 4 && !censored
  return (
    <g>
      <Skull s={s} blind={popped} />
      <Face />
      <Gum d={UPPER_GUM} />
      {s <= 1 && !censored && <Chewing s={s} jaw={jaw} attack={attack} />}
      <Horn spine={LOWER_HORNS[1][0]} width={LOWER_HORNS[1][1]} />
      {HIDE.map(([c, rx, ry], k) => (
        <g key={k}>
          <Flesh id={`dracolich-hide-${k}`} c={c} rx={(rx + 3) * (1 - s * 0.12)} ry={(ry + 2.5) * (1 - s * 0.12)} angle={80} seed={310 + k * 11} />
          {/* O couro do focinho já caiu; censurado, fica por cima do osso. */}
          {(k === 0 || censored) && <path d={blob(c, rx * (1 - s * 0.15), ry * (1 - s * 0.15), 330 + k * 11, 0.8)} fill={censored ? '#3E4234' : def.url('lich-lip')} stroke="#1A1C14" strokeWidth={0.6} />}
        </g>
      ))}
      {n >= 7 && <BrokenCrown />}
      {s < 4 && HEAD_SHREDS.filter(([at]) => (s > 1 || at[0] < 160) && (n < 7 || at[1] > 100)).map(([at, len, w], k) => <Shred key={k} at={at} len={len * (1 + 0.15 * s)} w={w} seed={350 + k * 9} s={s} />)}
      <Bleeding list={MOUTH_BLOOD.filter(([at]) => s > 1 || at[0] < 220)} s={s} />
      {s < 4 && <Drool s={s} jaw={jaw} />}
      {s <= 1 && <Morsel />}
      {s <= 1 && <Impaled />}
      {popped && <Eyeball s={s} />}
      {attack > 0 && <Blast key={attack} />}
    </g>
  )
}

const TONGUE = 'M226 118.6C213 120 204 124 200 132C196 141 201 148 197 157C195.6 161 193 163 190 166C194.6 166.4 197.4 164.4 199 161.6C199.6 164.8 201.4 167 204 168.4C203 164 203.4 160.6 204.4 157C207.6 147 205.4 140 209.6 133C213.6 127.4 221 125.6 230 124.4Z'
/** Língua morta, rachada na ponta, pendurada para fora da mandíbula: úlceras, o sulco no meio e a baba na ponta. */
function Tongue() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g transform="translate(216 121)">
      <Loop {...swing(6)} delay={0.9}>
        <g transform="translate(-216 -121)">
          <path d={TONGUE} fill={def.url('lich-tongue')} stroke="#1A070C" strokeWidth={0.8} />
          <path d="M224 121.6C212 123 205 129 203.6 137C202.6 145 203.6 150 200.4 158" fill="none" stroke="#2E0E1A" strokeWidth={0.9} opacity={0.8} />
          <path d="M221 120.6C210 122 203 127 201 135C199.6 142 202.6 148 199 156" fill="none" stroke="#E0A0A8" strokeWidth={0.8} strokeDasharray="7 3" opacity={0.6} />
          {([[205, 131, 1.6], [203, 143, 1.3], [206, 138, 1], [201, 152, 1.2]] as number[][]).map(([x, y, r]) => (
            <g key={y}>
              <circle cx={x} cy={y} r={r} fill="#A8685A" stroke="#5E1E30" strokeWidth={0.7} />
              <circle cx={x + 0.1} cy={y + 0.15} r={r * 0.6} fill="#2E0810" />
            </g>
          ))}
          <path d="M191 165.6C190 170 191 174 190 179" fill="none" stroke="#A3AE6E" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
          <circle cx={190} cy={180} r={1.3} fill="#A3AE6E" opacity={0.85} />
        </g>
      </Loop>
    </g>
  )
}

/** Mandíbula com o que pende dela; no ataque ela escancara para o fogo passar. */
export function Jaw({ s }: { s: number }) {
  const { event } = useContext(Wounded)
  const attack = event?.kind === 'attack' ? event.id : 0
  return (
    <g key={attack} className={attack > 0 ? 'lich-gape' : undefined}>
      <Mandible />
      <Gum d={LOWER_GUM} />
      <Runs list={[[[168, 123], [214, 124], 9, 9], [[222, 124], [250, 124], 7, 5]]} />
      {s < 4 && JAW_SHREDS.filter(([at]) => s > 1 || at[0] < 200).map(([at, len, w], k) => <Shred key={k} at={at} len={len * (1 + 0.15 * s)} w={w} seed={400 + k * 9} s={s} />)}
      <Tongue />
    </g>
  )
}

// Degradês que só a cabeça usa.
export function HeadGoreDefs() {
  const def = useDef()
  return (
    <>
      {/* Osso em corte, poroso no meio, e a massa seca do fundo. */}
      <linearGradient id={def.id('lich-diploe')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8E7E5E" />
        <stop offset=".55" stopColor="#B8A882" />
        <stop offset="1" stopColor="#E6DAB6" />
      </linearGradient>
      <linearGradient id={def.id('lich-husk')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6E4A3E" />
        <stop offset=".5" stopColor="#46291F" />
        <stop offset="1" stopColor="#1E0F0C" />
      </linearGradient>
      <linearGradient id={def.id('lich-tendon')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A8866A" stopOpacity={0} />
        <stop offset=".6" stopColor="#B4946E" stopOpacity={0.7} />
        <stop offset="1" stopColor="#D9C096" stopOpacity={0.9} />
      </linearGradient>
      <radialGradient id={def.id('lich-iris')} cx=".5" cy=".48">
        <stop offset="0" stopColor="#F2FFE4" />
        <stop offset=".45" stopColor="#8CF07A" />
        <stop offset="1" stopColor="#1F7A30" />
      </radialGradient>
      <radialGradient id={def.id('lich-iris-dead')} cx=".5" cy=".48">
        <stop offset="0" stopColor="#8E9A78" />
        <stop offset="1" stopColor="#46523A" />
      </radialGradient>
      <radialGradient id={def.id('lich-eyeball')} cx=".38" cy=".3">
        <stop offset="0" stopColor="#FBF6E4" />
        <stop offset=".6" stopColor="#D8C79E" />
        <stop offset="1" stopColor="#7E4A3A" />
      </radialGradient>
      <linearGradient id={def.id('lich-tongue')} x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4A1A2A" />
        <stop offset=".5" stopColor="#8A4254" />
        <stop offset="1" stopColor="#5A2636" />
      </linearGradient>
    </>
  )
}
