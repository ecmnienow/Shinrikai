import { COOL_BANDS, CRACKS, LOWER, MOUTH, onFace, OUTLINE, UPPER, WARM_BANDS } from './face'
import { noise, pick, poly, pt, soft, type Pt } from './layout'

const TONES = ['#271d20', '#2c2226', '#32272b', '#3a2e33', '#43373b', '#4d4146', '#55494f', '#5d5257', '#655a60', '#6e646a']
const DEEP = onFace(0, 98, -10)

// A goela é um corredor de costelas: cada arco é menor, mais fundo e mais quente que o de fora.
const vault = (k: number, seed: number): Pt[] => [[-1, 1.1], [-1.08, 0.3], [-0.9, -0.4], [-0.44, -0.84], [0, -0.7], [0.44, -0.86], [0.9, -0.38], [1.06, 0.3], [1, 1.1]]
  .map(([u, v], i) => [DEEP[0] + u * 60 * k + (noise(seed + i) - 0.5) * 6 * k, DEEP[1] + v * 37 * k + (noise(seed + i + 40) - 0.5) * 6 * k])
const VAULTS = [1, 0.84, 0.69, 0.55].map((k, i) => ({ gap: soft(vault(k, i * 90 + 7)), rib: soft(vault(k, i * 90 + 7)) + soft(vault(k * 0.91, i * 90 + 11)) }))
// A segunda goela, com os dentes dela, em silhueta contra o fogo.
const GULLET = soft(vault(0.54, 300)) + soft(vault(0.37, 300).map(([x, y]) => [DEEP[0] + (x - DEEP[0]) * 1.14, y + 1]))
const TEETH: [u: number, v: number, w: number, long: number][] = [[-19, -10, 6, 13], [-13.5, -12, 6, 14], [-8, -11, 4, 5], [-3, -11, 4, 7], [3, -11, 4, 4.5], [8, -11, 4, 6], [13.5, -12, 6, 13], [19, -10, 6, 12]]
const GULLET_TEETH = TEETH.map(([u, v, w, long]) => `M${pt([DEEP[0] + u - w / 2, DEEP[1] + v])}Q${pt([DEEP[0] + u - w * 0.3, DEEP[1] + v + long * 0.6])} ${pt([DEEP[0] + u * 0.94, DEEP[1] + v + long])}Q${pt([DEEP[0] + u + w * 0.4, DEEP[1] + v + long * 0.5])} ${pt([DEEP[0] + u + w / 2, DEEP[1] + v])}Z`).join('')

// O morro atrás do rosto, onde o palácio assenta: colunas largas, já na névoa.
const CRAG = Array.from({ length: 11 }, (_, n) => {
  const [x, top, lean] = [622 + n * 17, [214, 188, 172, 166, 170, 164, 168, 163, 169, 172, 166][n], pick(n + 400, -5, 5)]
  const slab = (l: number, r: number) => poly([[x + l, top + lean * (l / 17 - 0.5)], [x + r, top + lean * (r / 17 - 0.5)], [x + r, 424], [x + l, 424]])
  return { body: slab(-0.4, 17.4), lit: slab(0.5, 5), dark: slab(12, 17.4) }
})

export function Hellmouth() {
  return (
    <g>
      <defs>
        {[['body', '#443a3e'], ['lit', '#53484c'], ['dark', '#382e32']].map(([key, tone]) => <linearGradient key={key} id={`pand-crag-${key}`} x1="0" y1="165" x2="0" y2="400" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={tone} /><stop offset="1" stopColor="#6a4238" /></linearGradient>)}
        <clipPath id="pand-cliff"><path d={OUTLINE} /></clipPath>
        <clipPath id="pand-mouth"><path d={MOUTH} /></clipPath>
        <linearGradient id="pand-cliff-mist" x1="0" y1="60" x2="0" y2="418" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#6b5f66" stopOpacity={0.04} /><stop offset=".5" stopColor="#5b4a4d" stopOpacity={0.14} /><stop offset=".88" stopColor="#7a4433" stopOpacity={0.08} /><stop offset="1" stopColor="#8f4a30" stopOpacity={0.32} /></linearGradient>
        <radialGradient id="pand-gullet" cx={DEEP[0]} cy={DEEP[1] + 4} r={27} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff9d38" />
          <stop offset=".5" stopColor="#dc5a16" />
          <stop offset="1" stopColor="#8f2f0f" />
        </radialGradient>
        <linearGradient id="pand-gum" x1="0" y1={DEEP[1] - 42} x2="0" y2={DEEP[1] - 6} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#120808" stopOpacity={0.8} /><stop offset="1" stopColor="#120808" stopOpacity={0} /></linearGradient>
        <linearGradient id="pand-upper" x1="0" y1={DEEP[1] - 36} x2="0" y2={DEEP[1] + 8} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#241719" /><stop offset="1" stopColor="#50342c" /></linearGradient>
        <linearGradient id="pand-upper-lit" x1="0" y1={DEEP[1] - 36} x2="0" y2={DEEP[1] + 8} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3a2c2e" /><stop offset=".45" stopColor="#6f5f60" /><stop offset="1" stopColor="#a08878" /></linearGradient>
        <linearGradient id="pand-lower" x1="0" y1={DEEP[1] + 28} x2="0" y2={DEEP[1] - 10} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#4a281e" /><stop offset="1" stopColor="#2c1d1e" /></linearGradient>
        <linearGradient id="pand-lower-lit" x1="0" y1={DEEP[1] + 28} x2="0" y2={DEEP[1] - 10} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#7d5443" /><stop offset="1" stopColor="#7a6c6c" /></linearGradient>
      </defs>
      {(['body', 'lit', 'dark'] as const).map((key) => <path key={key} d={CRAG.map((c) => c[key]).join('')} fill={`url(#pand-crag-${key})`} />)}
      <g clipPath="url(#pand-cliff)">
        <path d="M540 40H806V424H540Z" fill="#241a1d" />
        {COOL_BANDS.map((d, i) => <path key={i} d={d} fill={TONES[i]} />)}
        {WARM_BANDS.map((d, i) => <path key={i} d={d} fill={['#75301b', '#9c4524', '#cc6530'][Math.floor(i / 3)]} opacity={0.2} />)}
        {/* A beira de baixo de cada fenda pega a luz. */}
        <path d={CRACKS} fill="#8d6a5c" opacity={0.55} transform="translate(.8 .7)" />
        <path d={CRACKS} fill="#1b1315" opacity={0.9} />
      </g>
      <g clipPath="url(#pand-mouth)">
        <path d={MOUTH} fill="#230c0b" />
        {VAULTS.map(({ gap, rib }, i) => <g key={i}><path d={gap} fill={['#40120c', '#66200e', '#8f3110', '#b84a14'][i]} /><path d={rib} fillRule="evenodd" fill={['#260d0c', '#38120d', '#54190d', '#74260e'][i]} /></g>)}
        <path d={soft(vault(0.5, 300))} fill="url(#pand-gullet)" />
        <path d={GULLET} fillRule="evenodd" fill="#3a120d" />
        <path d={GULLET_TEETH} fill="#3a120d" />
        <path d={UPPER.map((f) => f.body).join('')} fill="url(#pand-upper)" />
        <path d={UPPER.map((f) => f.lit).join('')} fill="url(#pand-upper-lit)" />
        <path d={LOWER.map((f) => f.body).join('')} fill="url(#pand-lower)" />
        <path d={LOWER.map((f) => f.lit).join('')} fill="url(#pand-lower-lit)" />
        <path d={MOUTH} fill="url(#pand-gum)" />
      </g>
      <path d={OUTLINE} fill="url(#pand-cliff-mist)" />
    </g>
  )
}
