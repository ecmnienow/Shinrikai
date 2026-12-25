import { blob, noise, num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { cushion, fern } from './growth'
import { DUSK, FERN as GREEN, MIST, smooth, soft } from './layout'
import { MossPad } from './Rocks'

/*
 * A cascatinha do fundo, à direita: sai apertada entre dois matacões na névoa, cai num degrau, escorre pela laje em duas
 * fitas que contornam uma pedra, enche um poço raso e desce serpenteando até o riacho da frente, como corguinho. A água corre
 * por traços tracejados (stroke-dashoffset), sem máscara nem recorte.
 */
const LEFT_ROCK: Pt[] = [[498, 238], [496, 216], [503, 194], [516, 174], [530, 154], [543, 138], [552, 134], [554, 156], [551, 186], [547, 214], [545, 238]]
const RIGHT_ROCK: Pt[] = [[563, 128], [574, 120], [590, 124], [604, 138], [613, 162], [617, 196], [619, 238], [576, 238], [571, 208], [567, 178], [564, 150]]
const LEDGE = soft([[546, 170], [552, 165], [566, 164], [572, 169], [566, 173], [550, 173]])
const BUMP = soft([[556, 204], [561, 197], [567, 203], [569, 214], [562, 220], [555, 214]])
// O matacão da esquerda é dois: a junta que os separa.
const SPLIT = smooth([[500, 206], [512, 200], [526, 202], [538, 196], [548, 198]])

// Fita d'água de y0 a y1: o meio corre por mid(t) e a meia largura por half(t), com a borda trêmula.
const ribbon = (y0: number, y1: number, mid: (t: number) => number, half: (t: number) => number, seed: number) => {
  const side = (s: number) => samples(10).map((t): Pt => [mid(t) + s * half(t) * (0.9 + noise(seed + t * 10 + s) * 0.2), y0 + (y1 - y0) * t])
  return { body: soft([...side(-1), ...side(1).reverse()]), lines: [-0.7, -0.4, -0.1, 0.2, 0.5, 0.75].map((u, k) => {
    // Cada fio começa num ponto: com o tracejado igual, juntos eles fariam fileiras.
    const o = noise(seed + k + 40) * 0.2
    return smooth(samples(6).map((t): Pt => [mid(o + t * (1 - o)) + u * half(o + t * (1 - o)), y0 + (y1 - y0) * (o + t * (1 - o))]))
  }).join('') }
}
// O salto de cima, a fita larga da esquerda, que leva quase toda a água, e o fio que escapa pela direita da pedra.
const RIBBONS = [
  ribbon(134, 166, (t) => 558 + t * 1.5, (t) => 4 + t * 2.5, 10),
  ribbon(166, 232, (t) => 557 - t * 10 - Math.sin(t * Math.PI) * 3, (t) => 5 + t * 8, 20),
  ribbon(196, 232, (t) => 568 + t * 7, (t) => 1.6 + t * 3, 30),
]
const LINES = RIBBONS.map((r) => r.lines).join('')

// O corguinho do poço até o riacho: o eixo, a largura de cada ponto e as corredeiras que o atravessam.
const CREEK: [Pt, number][] = [[[560, 236], 12], [[548, 246], 14], [[568, 258], 18], [[554, 270], 24], [[546, 288], 34]]
const CREEK_BODY = soft([...CREEK.map(([[x, y], w]): Pt => [x - w / 2, y]), ...CREEK.slice().reverse().map(([[x, y], w]): Pt => [x + w / 2, y])])
const RIFFLES = CREEK.slice(1).flatMap(([[x, y], w]) => [0, 1].map((n) => `M${num(x - w * 0.38 + n * w * 0.2)} ${num(y - 2 + n * 3)}q${num(w * 0.2)} -1.5 ${num(w * 0.42)} 0`)).join('')

const PADS = [cushion(LEFT_ROCK.slice(1, 8), 5, 36, 1210), cushion(RIGHT_ROCK.slice(0, 6), 6, 40, 1230)]
// Samambaia que pende da fenda do matacão da direita.
const FERN = fern([598, 156], 14, 5, [-20, 60], 1270)
// Manchas de musgo nas faces, mais lavadas quanto mais alto.
const PATCHES = [[512, 214, 12, 7], [528, 186, 8, 6], [600, 214, 14, 8], [588, 180, 9, 7], [606, 232, 10, 4]].map(([x, y, rx, ry], k) => blob([x, y], rx, ry, 1290 + k, 0.6)).join('')

/** Pedras da cascata, paradas (vão no trecho rasterizado do fundo). */
export function FallsRock() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('shiratani-falls-rock')} cx=".25" cy=".2" r="1">
          <stop offset="0" stopColor="#7C7A6A" />
          <stop offset=".45" stopColor="#4A4C44" />
          <stop offset="1" stopColor="#262A26" />
        </radialGradient>
        <linearGradient id={def.id('shiratani-falls-haze')} x1="0" y1="110" x2="0" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={MIST} stopOpacity={0.7} />
          <stop offset=".55" stopColor={MIST} stopOpacity={0.3} />
          <stop offset="1" stopColor={MIST} stopOpacity={0.12} />
        </linearGradient>
      </defs>
      <path d={soft(LEFT_ROCK) + soft(RIGHT_ROCK)} fill={def.url('shiratani-falls-rock')} />
      <path d={smooth(LEFT_ROCK.slice(2, 6))} fill="none" stroke={DUSK} strokeWidth={1.2} opacity={0.35} />
      <path d={SPLIT} fill="none" stroke="#1C201C" strokeWidth={1.6} opacity={0.7} />
      <path d={PATCHES} fill={def.url('shiratani-moss')} opacity={0.85} />
      {PADS.map((pad, k) => <MossPad key={k} pad={pad} />)}
      <path d={FERN.far + FERN.shade} fill={GREEN.deep} />
      <path d={FERN.lit} fill={GREEN.base} />
      <path d={soft(LEFT_ROCK) + soft(RIGHT_ROCK)} fill={def.url('shiratani-falls-haze')} />
    </g>
  )
}

/** A água que corre: o salto, as duas fitas da laje, o poço e o corguinho. */
export function Falls() {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-falls-water')} x1="0" x2="1">
          <stop offset="0" stopColor="#EADFCC" />
          <stop offset=".45" stopColor="#DCE8EA" />
          <stop offset="1" stopColor="#8CA6AC" />
        </linearGradient>
        <radialGradient id={def.id('shiratani-spray')}>
          <stop offset="0" stopColor={MIST} stopOpacity={0.5} />
          <stop offset="1" stopColor={MIST} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('shiratani-creek')} x1="0" y1="234" x2="0" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#B4C6C8" />
          <stop offset=".5" stopColor="#5E7E7A" />
          <stop offset="1" stopColor="#36564F" />
        </linearGradient>
      </defs>
      <path d={CREEK_BODY} fill={def.url('shiratani-creek')} />
      <path d={RIFFLES} fill="none" stroke="#E6F0F0" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      <path d={BUMP + LEDGE} fill="#4A4E46" />
      <path d={RIBBONS.map((r) => r.body).join('')} fill={def.url('shiratani-falls-water')} opacity={0.85} />
      <g fill="none" strokeLinecap="round">
        <g stroke="#FFFFFF" strokeWidth={0.9} strokeDasharray="9 4 2 6 13 5 3 8" opacity={0.65}>
          {!STILL && <animate attributeName="stroke-dashoffset" from="0" to="-50" dur="1s" repeatCount="indefinite" />}
          <path d={LINES} />
        </g>
        <g stroke="#6E8A92" strokeWidth={0.6} strokeDasharray="3 9 5 14" opacity={0.6}>
          {!STILL && <animate attributeName="stroke-dashoffset" from="0" to="-31" dur="0.62s" repeatCount="indefinite" />}
          <path d={LINES} transform="translate(1 0)" />
        </g>
      </g>
      <g fill="#FFFFFF">
        {!STILL && <animate attributeName="opacity" values=".85;.55;.9;.85" dur="1.7s" repeatCount="indefinite" />}
        <path d={blob([558, 168], 8, 2.4, 61, 0.6) + blob([552, 234], 24, 3.2, 67, 0.7) + blob([575, 233], 6, 2, 71, 0.6) + blob([556, 202], 3, 1.6, 73, 0.6)} />
      </g>
      <ellipse cx={558} cy={140} rx={34} ry={20} fill={def.url('shiratani-spray')} />
      <ellipse cx={558} cy={230} rx={44} ry={12} fill={def.url('shiratani-spray')} />
    </g>
  )
}
