import { useContext } from 'react'
import { blob, Censored, noise, num, useDef, type Pt } from '../../battle/art'
import type { JawMotion } from '../Dragon'
import { Vomit } from './Bursts'
import { Impaled } from './Fallen'
import { Bleeding, BLOOD, BLOOD_LIGHT, CLOT, FIBER, Flesh, Maggots, Runs, Shred, strand, Strands } from './flesh'
import { Loop, MOVES, swing } from './Loop'
import { Serpent } from './Serpent'
import { Chewing, Horn, LOWER, LOWER_HORNS, Mandible, Skull, UPPER } from './Skull'
import { Wounded } from './wounded'

/*
 * A cabeça do dracolich: o crânio (Skull) e a carne que resta nele, nas coordenadas da cabeça. Cada degrau de dano (n)
 * tira ou abre alguma coisa: o olho salta e fica pendurado pelo nervo, o alto do crânio racha e mostra o cérebro, uma
 * serpente sai pela janela diante da órbita.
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

/** Olho que saltou da órbita e balança no nervo, turvo e raiado de sangue, com os músculos dele em fiapos. */
function Eyeball() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g transform="translate(251 104)">
      <Loop {...swing(11)} delay={0.3}>
        <path d="M-1 -3C4 4 -4 8 0 15" fill="none" stroke={CLOT} strokeWidth={3.6} strokeLinecap="round" />
        <path d="M-1 -3C4 4 -4 8 0 15" fill="none" stroke="#B5483A" strokeWidth={2.2} />
        <path d="M-1 -3C4 4 -4 8 0 15" fill="none" stroke="#F0C0A4" strokeWidth={0.7} strokeDasharray="3 2" />
        <path d="M-4 15.5L-6.4 11.4M3.6 15.4L6.6 12.4M-1.6 14.6L-3.4 9.6M2 14.6L3.6 9.4" stroke="#8E2A1E" strokeWidth={1.5} strokeLinecap="round" />
        <circle cy={20.4} r={6.4} fill={def.url('lich-eyeball')} stroke="#2A0A08" strokeWidth={0.7} />
        <path d="M-1 14.4C-3 16 -5 16.6 -5.6 19M1.6 14.4C3.4 16 5 17 5.4 20M0.2 14.2C-0.6 16.4 0.6 17.4 -0.4 18.6M4 24.6C3 25.2 2.4 24.4 1.2 25.4" fill="none" stroke="#A8221C" strokeWidth={0.5} />
        <ellipse cx={-2.2} cy={22} rx={2.9} ry={3} fill="#4E9A3E" stroke="#16300F" strokeWidth={0.6} />
        <ellipse cx={-2.4} cy={22.1} rx={0.8} ry={2.5} fill="#050A04" />
        <ellipse cx={-2.2} cy={22} rx={2.9} ry={3} fill="#E9F2D8" opacity={0.25} />
        <circle cx={-3.6} cy={19} r={0.9} fill="#FFF" opacity={0.85} />
        <path d="M-1 26.6C-0.6 30 -1.4 32 -0.8 35" fill="none" stroke={BLOOD} strokeWidth={1.3} strokeLinecap="round" />
        <circle cx={-0.8} cy={35.6} r={1.3} fill={BLOOD} />
        <circle cx={-1.2} cy={35.2} r={0.4} fill={BLOOD_LIGHT} />
      </Loop>
    </g>
  )
}

const CROWN = 'M247 79L252 74.4L258 76L263 72.6L270 74L277 77L283 84L279 87L281 92L272 94.6L266 91L259 92.6L254 88L248 86Z'
const FOLDS = 'M250 82C253 78 257 82 260 78C263 75 266 80 270 77C273 76 276 80 279 82M251 86C255 83 258 88 262 84C266 81 269 87 273 83C276 81 278 86 280 87M258 91C261 87 265 91 268 88C271 86 274 91 277 90M264 73.6C264 78 262 81 264 86'
/** O alto do crânio estourado: a tampa em lascas, a meninge rasgada e o cérebro podre pulsando, escorrendo pela têmpora. */
function Brain() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g className="lich-rip">
      <path d={CROWN} fill="#0C0304" stroke="#2A2218" strokeWidth={1} strokeLinejoin="round" />
      <clipPath id={def.id('lich-crown')}><path d={`${CROWN}M240 60H292V80H240Z`} /></clipPath>
      <g clipPath={def.url('lich-crown')}>
        <g transform="translate(265 84)">
          <Loop {...MOVES.brain}>
            <g transform="translate(-265 -84)">
              <path d={blob([265, 83], 17, 10.5, 1150, 0.22)} fill={def.url('lich-lung')} stroke="#3A1212" strokeWidth={0.7} />
              <path d={FOLDS} fill="none" stroke="#4E1A1E" strokeWidth={1.3} strokeLinecap="round" />
              <path d={FOLDS} fill="none" stroke="#F6D8C8" strokeWidth={0.5} strokeLinecap="round" opacity={0.7} transform="translate(-0.7 -0.9)" />
              <path d="M255 76C258 80 256 84 259 89M272 76C270 81 274 85 271 91" fill="none" stroke="#7E1420" strokeWidth={0.6} />
              <path d={blob([273, 87], 5, 3, 1160, 0.5)} fill="#5C6A2A" opacity={0.6} />
            </g>
          </Loop>
        </g>
      </g>
      <path d={CROWN} fill="none" stroke="#E9DFC0" strokeWidth={0.6} opacity={0.6} transform="translate(0.4 0.9)" />
      {/* Lascas do osso ainda presas pela meninge. */}
      {['M250 75L244 66L252 69L255 73.6Z', 'M270 73.6L276 63L279 69L277 76.6Z', 'M282 85L291 82L288 88L281 90.6Z'].map((d) => <path key={d} d={d} fill={def.url('dracolich-bone')} stroke="#4A4232" strokeWidth={0.7} strokeLinejoin="round" />)}
      <Runs list={[[[253, 87], [268, 92], 20, 5], [[270, 94], [281, 91], 14, 3]]} />
      <Maggots at={[260, 80]} n={5} seed={1170} r={4} k={0.7} />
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
function Drool({ jaw }: { jaw: JawMotion }) {
  if (useContext(Censored)) return null
  return (
    <g>
      {DROOL.map(([x, w], k) => {
        const [top, low]: Pt[] = [[x, 114.6], [x + 2, 122.4]]
        const [shut, open] = [strand(top, low, w, 1), strand(top, jaw.open(low), w * 0.8, 1.6)]
        return <path key={x} d={shut} fill={k % 2 ? '#7E1712' : '#7FA84E'} stroke="#1C0A06" strokeWidth={0.3} opacity={0.9}>{jaw.sync('d', shut, open)}</path>
      })}
    </g>
  )
}

export function Head({ s, jaw }: { s: number; jaw: JawMotion }) {
  const censored = useContext(Censored)
  const { n, event } = useContext(Wounded)
  return (
    <g>
      <Skull s={s} />
      <Face />
      <Gum d={UPPER_GUM} />
      {s <= 1 && !censored && <Chewing s={s} jaw={jaw} />}
      <Horn spine={LOWER_HORNS[1][0]} width={LOWER_HORNS[1][1]} />
      {HIDE.map(([c, rx, ry], k) => (
        <g key={k}>
          <Flesh id={`dracolich-hide-${k}`} c={c} rx={(rx + 3) * (1 - s * 0.12)} ry={(ry + 2.5) * (1 - s * 0.12)} angle={80} seed={310 + k * 11} />
          {/* O couro do focinho já caiu; censurado, fica por cima do osso. */}
          {(k === 0 || censored) && <path d={blob(c, rx * (1 - s * 0.15), ry * (1 - s * 0.15), 330 + k * 11, 0.8)} fill="#3E4234" stroke="#1A1C14" strokeWidth={0.7} />}
        </g>
      ))}
      {n >= 7 && <Brain />}
      {s < 4 && HEAD_SHREDS.filter(([at]) => s > 1 || at[0] < 160).map(([at, len, w], k) => <Shred key={k} at={at} len={len * (1 + 0.15 * s)} w={w} seed={350 + k * 9} s={s} />)}
      <Bleeding list={MOUTH_BLOOD.filter(([at]) => s > 1 || at[0] < 220)} s={s} />
      {s < 4 && <Drool jaw={jaw} />}
      {s <= 1 && <Morsel />}
      {s <= 1 && <Impaled />}
      {n >= 4 && <Eyeball />}
      {n >= 10 && s < 4 && (
        <Serpent root={[213, 99]} neck="M0 0C-6 -14 -14 -20 -22 -15C-31 -9 -24 2 -32 8" tip={[-32, 8]} deg={150} w={5.4} delay={0.4} />
      )}
      {event?.kind === 'attack' && <Vomit key={event.id} />}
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
              <circle cx={x} cy={y} r={r} fill="#C9B45A" stroke="#4A1018" strokeWidth={0.6} />
              <circle cx={x} cy={y} r={r * 0.45} fill="#3A0A10" />
            </g>
          ))}
          <path d="M191 165.6C190 170 191 174 190 179" fill="none" stroke="#A3AE6E" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
          <circle cx={190} cy={180} r={1.3} fill="#A3AE6E" opacity={0.85} />
        </g>
      </Loop>
    </g>
  )
}

/** Mandíbula com o que pende dela; no ataque ela escancara para o vômito passar. */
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
