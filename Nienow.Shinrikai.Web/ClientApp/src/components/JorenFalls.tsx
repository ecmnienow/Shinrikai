import type { CSSProperties } from 'react'
import { add, noise, num, polar, pt, samples, type Pt } from './art'
import type { DragonEvent } from './Dragon'

/**
 * Cenário da Jorōgumo: a cachoeira de Jōren, em Izu, onde a lenda diz que ela mora. A queda desce entre paredões de
 * basalto colunar (os prismas do derrame do Hachikubo), com fios de água escorrendo pelas juntas, trepadeiras e a
 * mata no alto; ao pé, o poço verde-escuro com as rochas de musgo, a névoa e o riacho que sai dele. Ao fundo, a serra
 * de Amagi com o cedral na crista e faixas de neblina; à direita, os cedros com a shimenawa e os terraços de wasabi
 * regados pela água da cachoeira; à esquerda, a pedra com o nome do lugar.
 *
 * O resto conta a lenda: um lenhador cochilou à beira do poço e a jorōgumo enrolou fios nos pés dele; ele os passou
 * para um toco, que foi arrastado para dentro d'água, e uma voz disse "かしこい、かしこい" (esperto, esperto). Na isca o
 * toco ainda está ali, com os fios dourados enrolados, o machado cravado, o feixe de lenha e o chapéu do lenhador, e
 * os vaga-lumes rondam o poço. Quando ela se revela, o toco é puxado para o poço e a voz sai da névoa; fica o buraco
 * com as raízes e o rastro até a água. A cada faixa uma das teias dos cedros e do paredão rasga, os vaga-lumes somem,
 * a névoa engrossa e, de 50% para baixo, filhotes de aranha descem pelos fios. Derrotada, amanhece: as estrelas e a
 * lua se apagam, o sol entra entre os cedros e o arco-íris aparece na névoa do poço. No ataque dela as teias tremem;
 * no golpe do aluno, o poço espirra.
 */
const W = 680
const STARS = samples(24).map((u, k) => [num(150 + u * 520), num(6 + noise(k + 900) * 80), num(0.4 + noise(k + 920) * 0.7), num(0.25 + noise(k + 940) * 0.45)])
const MOUNTAINS_FAR = 'M0 132L50 112L104 124L160 92L214 116L266 104L326 126L384 96L448 120L508 86L566 112L622 98L680 116V330H0Z'
const MOUNTAINS_MID = 'M0 168C60 150 110 160 170 140C230 124 280 148 340 138C400 128 450 150 520 132C580 118 630 136 680 128V330H0Z'
// Crista da encosta da frente, que dá o contorno do morro e a base do cedral em silhueta.
const ridge = (x: number) => 192 + 7 * Math.sin(x / 47) + 4 * Math.sin(x / 19 + 1)
const MOUNTAINS_NEAR = `M0 ${num(ridge(0))}${samples(34).map((u) => `L${num(u * W)} ${num(ridge(u * W))}`).join('')}V330H0Z`
const FOREST = samples(84).map((u, k) => {
  const x = 4 + u * 672
  const h = 7 + noise(k + 960) * 9
  return `M${num(x - h * 0.32)} ${num(ridge(x) + 2)}L${num(x)} ${num(ridge(x) - h)}L${num(x + h * 0.32)} ${num(ridge(x) + 2)}Z`
}).join('')
const FOG = [[300, 150, 260], [540, 172, 200], [220, 194, 240], [610, 204, 150]]

// Paredões de basalto: prismas verticais com leve desvio a cada trecho, fraturas horizontais entre eles e a aresta
// clara de cada coluna do lado da lua.
const CLIFF = 'M0 26C30 22 58 30 80 27L86 32C90 90 94 160 98 254L44 262L0 258Z'
const CLIFF_RIGHT = 'M132 30C152 26 172 34 200 30C212 80 218 150 226 248L176 262L128 254C130 180 130 100 132 30Z'
const COLUMNS = samples(28).map((u, k) => `M${num(u * 228)} 24${[70, 120, 170, 220, 262].map((y, n) => `L${num(u * 228 + (noise(k * 5 + n + 1000) - 0.5) * 4)} ${y}`).join('')}`).join('')
const JOINTS = samples(60).map((_, k) => `M${num(noise(k + 1100) * 222)} ${num(40 + noise(k + 1130) * 210)}h${num(5 + noise(k + 1160) * 4)}`).join('')
const LEDGES = 'M0 40C20 46 40 40 62 48C72 52 80 46 84 52M140 44C160 52 180 44 198 50M4 132C20 128 40 136 60 130M146 150C166 146 186 154 206 148M10 210C30 206 52 214 76 208M150 212C170 208 192 216 214 210'
// Mata pendendo do alto dos paredões e as trepadeiras descendo pelas juntas.
const CANOPY: [number, number, number][] = [[6, 26, 16], [26, 20, 14], [48, 24, 15], [70, 22, 12], [138, 24, 12], [158, 18, 15], [182, 24, 14], [204, 22, 12], [222, 30, 10]]
const VINES = 'M14 30C16 50 12 70 16 92M40 30C38 46 42 58 38 74M74 30C76 40 72 50 76 58M160 30C162 52 158 74 162 96M196 32C198 46 194 58 198 70'
const SEEPS = 'M58 50C60 110 62 170 64 250M170 60C172 130 174 190 176 250'

const FALLS = 'M84 30H134C132 100 132 180 130 258H98C94 180 90 100 84 30Z'
const STREAKS = 'M90 34C93 110 96 180 100 254M102 34C104 110 106 180 108 254M114 34C115 110 116 180 116 254M126 34C126 110 124 180 124 254'
const STREAKS_BACK = 'M96 34C99 110 101 180 104 254M108 34C110 110 111 180 112 254M120 34C121 110 120 180 120 254'
const LIP = 'M84 30Q109 25 134 30Q109 37 84 30Z'
const CHURN: [number, number, number][] = [[100, 256, 10], [114, 252, 13], [128, 256, 9], [108, 260, 8], [122, 261, 7]]
const POOL: Pt = [114, 268]
const ROCKS: [number, number, number, number][] = [[30, 272, 15, 9], [198, 274, 13, 8], [154, 282, 8, 5], [62, 282, 7, 4]]
const STREAM = 'M24 276C14 286 6 294 0 300V320C14 306 30 292 52 282Z'
const GROUND = 'M0 258C80 252 150 262 230 258C320 252 420 258 520 254C600 251 650 256 680 254V330H0Z'
const TUFTS = samples(40).map((_, k) => {
  const [x, y] = [noise(k + 1300) * W, 264 + noise(k + 1320) * 62]
  return `M${num(x)} ${num(y)}q-1 -4 -3 -5M${num(x)} ${num(y)}q0 -5 1 -6M${num(x)} ${num(y)}q1 -4 3 -4`
}).join('')
const PEBBLES = samples(16).map((_, k) => [num(220 + noise(k + 1400) * 450), num(266 + noise(k + 1420) * 58), num(1.4 + noise(k + 1440) * 2.4)])
// Samambaias nos cantos da frente: nervura curva e folíolos que encurtam até a ponta.
const fern = (x: number, dir: number) => samples(10).slice(1).map((t) => {
  const u = 1 - t
  const p: Pt = [x + dir * (2 * u * t * 10 + t * t * 34), 330 - 2 * u * t * 30 - t * t * 50]
  return `M${pt(p)}l${num(-dir * 2 - 7 * u)} ${num(-6 * u - 2)}M${pt(p)}l${num(dir * 7 * u + dir * 2)} ${num(-3 * u - 1)}`
}).join('') + `M${x} 330Q${x + dir * 10} 300 ${x + dir * 34} 280`

// Terraços de wasabi (início e altura de cada degrau): muro de pedra, leito alagado e a fileira de folhas redondas.
const TERRACES: [number, number][] = [[520, 232], [548, 246], [576, 260]]
const CEDARS: [number, number][] = [[588, 9], [640, 13]]
const FAR_CEDARS: [number, number][] = [[560, 5], [614, 6], [668, 7]]
// Copa do sugi em andares de borda serrilhada, alargando para baixo.
const sugi = (x: number, k: number, scale: number) => [0, 1, 2, 3, 4].map((n) => {
  const top = -20 + n * 34 * scale
  const base = top + 48 * scale
  const hw = (22 + n * 7) * scale
  const teeth = samples(8).map((u, m) => `L${num(x + hw - u * hw * 2)} ${num(base - (m % 2 ? 5 * scale : 0) - noise(k * 40 + n * 9 + m) * 3)}`).join('')
  return `M${num(x)} ${num(top)}L${num(x + hw)} ${num(base)}${teeth}Z`
}).join('')
const trunk = (x: number, w: number) => `M${num(x - w * 0.55)} 300L${num(x - w * 0.3)} 0H${num(x + w * 0.3)}L${num(x + w * 0.55)} 300Z`
const SHIDE = [636, 643].map((x) => `M${x} 198l-2.4 3l2.4 3l-2.4 3l2.4 3`)

// Teias pequenas (centro e raio) nos cedros, nos dois paredões e no pé do cedro; rasgam na ordem da lista.
const WEBS: [number, number, number][] = [[614, 132, 24], [190, 70, 18], [44, 104, 18], [664, 226, 14]]
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
// Rasgada, só ficam os raios de cima, e três fios soltos pendem do centro.
const orb = (c: Pt, r: number, torn: boolean) => {
  const end = (j: number, f: number) => add(c, polar(r * f * (0.85 + noise((j % 10) + c[0]) * 0.3), (j % 10) * 36 + 8))
  const kept = (j: number) => !torn || j % 10 >= 5
  const spokes = Array.from({ length: 10 }, (_, j) => (kept(j) ? `M${pt(c)}L${pt(end(j, 1))}` : '')).join('')
  const rings = [0.3, 0.5, 0.7, 0.9].map((f) => Array.from({ length: 10 }, (_, j) => {
    if (!kept(j) || !kept(j + 1)) return ''
    const [a, b] = [end(j, f), end(j + 1, f)]
    return `M${pt(a)}Q${pt(mix(c, mix(a, b, 0.5), 0.92))} ${pt(b)}`
  }).join('')).join('')
  const loose = torn ? [0, 1, 2].map((n) => `M${pt(c)}q${num(-4 + n * 5)} ${num(r * 0.4)} ${num(-2 + n * 3)} ${num(r * (0.6 + noise(n + c[1]) * 0.4))}`).join('') : ''
  return spokes + rings + loose
}
const FIREFLIES = Array.from({ length: 14 }, (_, k) => [num(20 + noise(k + 1200) * 300), num(150 + noise(k + 1220) * 110)])
const GLOWING = [10, 7, 4, 2, 0]
// Filhotes descendo de três teias: x, ponto de onde o fio sai e comprimento.
const SPIDERLINGS: [number, number, number][] = [[606, 150, 30], [622, 146, 46], [190, 82, 40], [52, 116, 34]]
const MIST = [0.75, 0.85, 0.95, 1, 0.55]
const SPLASH = Array.from({ length: 9 }, (_, k) => [num((k - 4) * 9 + (noise(k + 1500) - 0.5) * 6), num(-26 - noise(k + 1520) * 26)])

// Rastro do lenhador: o toco à beira do poço, o machado, o feixe de lenha e o chapéu de junco.
const STUMP = 'M216 288C217 280 216 274 218 268H238C240 274 239 280 240 288C234 291 222 291 216 288Z'
const Stump = () => (
  <g>
    <path d="M214 288Q209 291 204 290M240 288Q246 289 252 292M226 290L224 294" fill="none" stroke="#4A3626" strokeWidth={1.8} strokeLinecap="round" />
    <path d={STUMP} fill="#5A4030" />
    <path d="M220 272V286M226 271V289M233 272V288M237 274V286" stroke="#3E2C20" strokeWidth={0.6} />
    <ellipse cx="228" cy="268" rx="10" ry="3" fill="#B08A5E" />
    <ellipse cx="228" cy="268" rx="6" ry="1.8" fill="none" stroke="#7A5A3A" strokeWidth={0.5} />
    <ellipse cx="228" cy="268" rx="2.6" ry="0.8" fill="none" stroke="#7A5A3A" strokeWidth={0.5} />
  </g>
)
const RAINBOW = ['#E46A6A', '#E9A75A', '#E8DA6A', '#7CC27A', '#6A9AD8', '#8A72C8']
const RAYS = ['M540 0H576L404 330H318Z', 'M600 0H622L520 330H462Z', 'M650 0H668L610 330H574Z']

const Spiderling = ({ x, y, len, k }: { x: number; y: number; len: number; k: number }) => (
  <g className="joren-spiderling" style={{ '--i': k, '--len': `${len}px` } as CSSProperties}>
    <path d={`M${x} ${y}V${y + len}`} stroke="#EEDDAE" strokeWidth={0.4} opacity={0.7} />
    <g transform={`translate(${x} ${y + len})`}>
      <path d="M-1 0L-5 -3L-7 0M-1 1L-6 1L-7 4M1 0L5 -3L7 0M1 1L6 1L7 4M-1 2L-4 5M1 2L4 5M-1 -1L-4 -4M1 -1L4 -4" fill="none" stroke="#141824" strokeWidth={0.6} />
      <circle r="1.6" fill="#141824" />
      <ellipse cy="4" rx="2" ry="2.8" fill="#141824" />
      <path d="M-1.6 3.4H1.6M-1.4 5H1.4" stroke="#F2C531" strokeWidth={0.6} />
    </g>
  </g>
)

export function JorenFalls({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const dawn = s === 4
  const torn = (k: number) => !lure && k < s
  return (
    <g>
      <defs>
        <linearGradient id="joren-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1C2040" />
          <stop offset=".55" stopColor="#4A4F78" />
          <stop offset="1" stopColor="#9A85A2" />
        </linearGradient>
        <linearGradient id="joren-dawn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E80B2" />
          <stop offset=".5" stopColor="#E3A6A2" />
          <stop offset="1" stopColor="#F6D69C" />
        </linearGradient>
        <linearGradient id="joren-cliff" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#363B4A" />
          <stop offset=".5" stopColor="#262A35" />
          <stop offset="1" stopColor="#1C1F28" />
        </linearGradient>
        <linearGradient id="joren-falls" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8FA8BE" />
          <stop offset=".5" stopColor="#EAF3FA" />
          <stop offset="1" stopColor="#A9C2D4" />
        </linearGradient>
        <linearGradient id="joren-reflect" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EAF3FA" stopOpacity={0.6} />
          <stop offset="1" stopColor="#EAF3FA" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="joren-pool" cy=".3">
          <stop offset="0" stopColor="#4F7A80" />
          <stop offset=".7" stopColor="#2C4A52" />
          <stop offset="1" stopColor="#1A2C32" />
        </radialGradient>
        <linearGradient id="joren-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3E4E38" />
          <stop offset=".4" stopColor="#2E3A2A" />
          <stop offset="1" stopColor="#1A2118" />
        </linearGradient>
        <linearGradient id="joren-bark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4A3628" />
          <stop offset=".4" stopColor="#3A2A20" />
          <stop offset="1" stopColor="#1E1612" />
        </linearGradient>
        <linearGradient id="joren-ray" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF4D0" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFF4D0" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="joren-mist">
          <stop offset="0" stopColor="#EEF4F8" stopOpacity={0.7} />
          <stop offset="1" stopColor="#EEF4F8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="joren-moon-halo">
          <stop offset=".3" stopColor="#F6E7C0" stopOpacity={0.35} />
          <stop offset="1" stopColor="#F6E7C0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="joren-sun">
          <stop offset="0" stopColor="#FFF2C4" stopOpacity={0.95} />
          <stop offset=".35" stopColor="#FFD58A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFB070" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="joren-firefly">
          <stop offset="0" stopColor="#F4FFB0" stopOpacity={1} />
          <stop offset=".35" stopColor="#C8F06A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#C8F06A" stopOpacity={0} />
        </radialGradient>
        <filter id="joren-blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="joren-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" /></filter>
        <mask id="joren-crescent"><circle cx="490" cy="40" r="15" fill="#fff" /><circle cx="497" cy="35" r="13.5" fill="#000" /></mask>
        <clipPath id="joren-frame"><rect width={W} height={330} rx={14} /></clipPath>
        <clipPath id="joren-rock"><path d={CLIFF + CLIFF_RIGHT} /></clipPath>
        <clipPath id="joren-pool-clip"><ellipse cx={POOL[0]} cy={POOL[1]} rx="106" ry="15" /></clipPath>
      </defs>
      <g clipPath="url(#joren-frame)">
        <rect width={W} height={330} fill="url(#joren-sky)" />
        {dawn && (
          <g className="joren-dawn">
            <rect width={W} height={330} fill="url(#joren-dawn-sky)" />
            <circle cx="470" cy="150" r="130" fill="url(#joren-sun)" />
            <path d="M500 78q4 -3 8 0q4 -3 8 0M528 64q3 -2 6 0q3 -2 6 0M452 92q3 -2 5 0q3 -2 5 0" fill="none" stroke="#4A3A44" strokeWidth={0.9} strokeLinecap="round" />
          </g>
        )}
        <g className="joren-night">
          {STARS.map(([x, y, r, o], k) => <circle key={k} className={k % 3 === 0 ? 'seiryoden-star' : undefined} cx={x} cy={y} r={r} fill="#F2ECF8" opacity={o} style={{ '--i': k } as CSSProperties} />)}
          <circle cx="490" cy="40" r="56" fill="url(#joren-moon-halo)" />
          <circle cx="490" cy="40" r="15" fill="#F6EBD0" mask="url(#joren-crescent)" />
        </g>

        {/* Serra de Amagi: três planos, o da frente com o cedral na crista, e a neblina deitada entre eles. */}
        <path d={MOUNTAINS_FAR} fill="#4B4F70" opacity={0.7} />
        <path d={MOUNTAINS_MID} fill="#3C4160" opacity={0.85} />
        <g filter="url(#joren-blur)">
          {FOG.slice(0, 2).map(([x, y, r]) => <ellipse key={x} className="seiryoden-mist" cx={x} cy={y} rx={r} ry="9" fill="#B8B4C8" opacity={dawn ? 0.55 : 0.3} style={{ '--i': x } as CSSProperties} />)}
        </g>
        <path d={MOUNTAINS_NEAR} fill="#2E3448" />
        <path d={FOREST} fill="#232A38" />
        <g filter="url(#joren-blur)">
          {FOG.slice(2).map(([x, y, r]) => <ellipse key={x} className="seiryoden-mist" cx={x} cy={y} rx={r} ry="8" fill="#C8C2D4" opacity={dawn ? 0.5 : 0.26} style={{ '--i': x } as CSSProperties} />)}
        </g>

        {/* Terraços de wasabi, com a água correndo nos leitos. */}
        {TERRACES.map(([x, y], k) => (
          <g key={y}>
            <path d={`M${x} ${y}H680V${y + 4}H${x}Z`} fill="#5E7E86" opacity={0.85} />
            <path className="joren-water slow" d={`M${x + 4} ${y + 2}H680`} stroke="#CFE4EA" strokeWidth={0.7} strokeDasharray="6 14" opacity={0.6} />
            <path d={`M${x - 3} ${y + 4}H680V${y + 14}H${x - 6}Z`} fill="#3E423E" />
            <path d={samples(Math.round((680 - x) / 9)).map((u, m) => `M${num(x + u * (680 - x))} ${y + (m % 2 ? 4 : 9)}v5M${num(x + u * (680 - x))} ${y + 9}h9`).join('')} stroke="#2A2C2A" strokeWidth={0.6} />
            {samples(Math.round((680 - x) / 8)).map((u, m) => (
              <g key={m}>
                <circle cx={num(x + 3 + u * (674 - x))} cy={y - 1.5} r={num(3 + noise(m + k * 30 + 1600) * 1.2)} fill="#4E7A36" />
                <circle cx={num(x + 2 + u * (674 - x))} cy={y - 2.6} r="1.4" fill="#86B456" opacity={0.8} />
              </g>
            ))}
          </g>
        ))}

        {/* Paredões de basalto colunar com a mata no alto, trepadeiras e os fios d'água das juntas. */}
        <path d={CLIFF + CLIFF_RIGHT} fill="url(#joren-cliff)" />
        <g clipPath="url(#joren-rock)">
          <path d={COLUMNS} fill="none" stroke="#14161E" strokeWidth={1.1} opacity={0.8} />
          <path d={COLUMNS} fill="none" stroke="#5A6078" strokeWidth={0.6} opacity={0.45} transform="translate(1.6 0)" />
          <path d={JOINTS} stroke="#14161E" strokeWidth={0.9} opacity={0.7} />
          <path className="joren-water" d={SEEPS} fill="none" stroke="#CFE0EC" strokeWidth={0.8} strokeDasharray="6 12" opacity={0.35} />
        </g>
        <path d={LEDGES} fill="none" stroke="#4F6A48" strokeWidth={2.6} strokeDasharray="16 3 7 5 11 4" strokeLinecap="round" opacity={0.85} />
        <path d={LEDGES} fill="none" stroke="#7A9A62" strokeWidth={1} strokeLinecap="round" opacity={0.5} transform="translate(0 -1.4)" />
        <path d={VINES} fill="none" stroke="#2A2A1E" strokeWidth={0.8} />
        <path d={VINES} fill="none" stroke="#3E5E36" strokeWidth={3} strokeDasharray="1.5 4" strokeLinecap="round" />
        {CANOPY.map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#1E2A22" />
            <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.55} fill="#2C3E30" />
          </g>
        ))}

        {/* A queda: borda espumando, lençol com dois planos de fios correndo, o reflexo e a espuma batendo no poço. */}
        <path d={FALLS} fill="url(#joren-falls)" />
        <path className="joren-water slow" d={STREAKS_BACK} fill="none" stroke="#C8D8E6" strokeWidth={2.2} strokeDasharray="20 26" opacity={0.5} />
        <path className="joren-water" d={STREAKS} fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeDasharray="14 22" opacity={0.75} />
        <path d={LIP} fill="#FFFFFF" opacity={0.85} />
        <path d="M84 30C88 40 86 52 90 60M134 30C130 40 132 54 130 62" fill="none" stroke="#5E7286" strokeWidth={1.2} opacity={0.6} />
        <path d={GROUND} fill="url(#joren-ground)" />
        <path d={TUFTS} fill="none" stroke="#4F6A48" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
        {PEBBLES.map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={num(Number(r) * 0.5)} fill="#4A4E50" opacity={0.7} />)}
        <ellipse cx={POOL[0]} cy={POOL[1]} rx="106" ry="15" fill="url(#joren-pool)" />
        <g clipPath="url(#joren-pool-clip)">
          <ellipse cx="114" cy="268" rx="22" ry="14" fill="url(#joren-reflect)" />
          {[0, 1, 2].map((k) => <ellipse key={k} className="joren-ripple" cx="114" cy="264" rx="30" ry="4" fill="none" stroke="#CFE4EA" strokeWidth={0.8} style={{ '--i': k } as CSSProperties} />)}
          <path className="joren-water slow" d="M20 270Q114 262 210 270M34 276Q114 270 196 276" fill="none" stroke="#9DB4C6" strokeWidth={0.6} strokeDasharray="8 16" opacity={0.5} />
        </g>
        <ellipse cx={POOL[0]} cy={POOL[1] - 13} rx="104" ry="3" fill="#1A2428" opacity={0.6} />
        {CHURN.map(([x, y, r], k) => <circle key={k} className="joren-mist" cx={x} cy={y} r={r} fill="#F4F8FA" opacity={0.75} style={{ animationDelay: `${-k * 0.7}s` }} />)}
        <path d={STREAM} fill="#2C4A52" />
        <path className="joren-water" d="M30 280C20 290 10 298 2 306M40 282C30 292 18 302 8 314" fill="none" stroke="#9DB4C6" strokeWidth={0.7} strokeDasharray="5 10" opacity={0.6} />
        {ROCKS.map(([x, y, w, h]) => (
          <g key={x}>
            <path d={`M${x - w} ${y}Q${x - w * 0.8} ${y - h} ${x} ${y - h}Q${x + w * 0.8} ${y - h} ${x + w} ${y}Z`} fill="#2E3238" />
            <path d={`M${x - w * 0.7} ${num(y - h * 0.6)}Q${x} ${num(y - h * 1.15)} ${num(x + w * 0.6)} ${num(y - h * 0.7)}`} fill="none" stroke="#4F6A48" strokeWidth={2.4} strokeLinecap="round" />
            <path d={`M${x - w} ${y}Q${x} ${y + 2} ${x + w} ${y}`} fill="none" stroke="#CFE4EA" strokeWidth={0.6} opacity={0.5} />
          </g>
        ))}
        {/* Pedra com o nome da cachoeira. */}
        <path d="M18 258V230Q28 220 38 230V258Z" fill="#5E605E" stroke="#3A3C3A" strokeWidth={0.8} />
        <text x="28" y="232" fill="#22241F" fontSize="6.4" writingMode="vertical-rl" fontFamily="serif">浄蓮の滝</text>
        <g className="joren-mists" style={{ opacity: MIST[s] }}>
          {[[90, 250, 40], [130, 246, 46], [110, 236, 34], [60, 256, 30], [168, 254, 30], [114, 224, 28]].map(([x, y, r], k) => (
            <circle key={k} className="joren-mist" cx={x} cy={y} r={r} fill="url(#joren-mist)" style={{ animationDelay: `${-k * 1.3}s` }} />
          ))}
        </g>
        {dawn && (
          <g className="joren-dawn" fill="none" strokeWidth={2.6} opacity={0.34} filter="url(#joren-soft)">
            {RAINBOW.map((c, k) => {
              const r = 78 - k * 2.6
              return <path key={c} d={`M${num(118 - r)} 262A${num(r)} ${num(r * 0.9)} 0 0 1 ${num(118 + r)} 262`} stroke={c} />
            })}
          </g>
        )}

        {/* Cedros: os do fundo, mais apagados, e os dois da frente, um deles com a shimenawa e as shide. */}
        {FAR_CEDARS.map(([x, w], k) => (
          <g key={x} opacity={0.75}>
            <path d={trunk(x, w)} fill="#2A2420" />
            <path d={sugi(x, k + 10, 0.7)} fill="#26342E" />
          </g>
        ))}
        {CEDARS.map(([x, w], k) => (
          <g key={x}>
            <path d={trunk(x, w)} fill="url(#joren-bark)" />
            <path d={[-0.25, 0, 0.22].map((f) => `M${num(x + f * w)} 300C${num(x + f * w + 1)} 220 ${num(x + f * w - 1)} 120 ${num(x + f * w * 0.6)} 0`).join('')} fill="none" stroke="#1A120E" strokeWidth={0.7} opacity={0.7} />
            <path d={sugi(x, k, 1)} fill="#1E2C24" stroke="#3A5444" strokeWidth={0.8} />
          </g>
        ))}
        <path d="M632 192Q640 200 648 192" fill="none" stroke="#D9C9A0" strokeWidth={4} />
        <path d="M632 192Q640 200 648 192" fill="none" stroke="#9A8A62" strokeWidth={4} strokeDasharray="1.4 2.4" />
        {SHIDE.map((d, k) => <path key={d} className="garden-shide" d={d} fill="none" stroke="#F4F1EA" strokeWidth={1.6} strokeLinejoin="bevel" style={{ animationDelay: `${-k * 0.6}s` }} />)}
        {dawn && RAYS.map((d) => <path key={d} className="joren-dawn joren-ray" d={d} fill="url(#joren-ray)" />)}

        <path d={fern(4, 1) + fern(676, -1)} fill="none" stroke="#3E6A3A" strokeWidth={1.2} strokeLinecap="round" />

        {/* Rastro do lenhador: na isca o toco com os fios dourados e o machado cravado; depois, o buraco, as raízes
            arrancadas, o sulco até o poço e o machado caído. */}
        {lure ? (
          <g>
            <Stump />
            <path d="M228 267L247 251" stroke="#8C6C4C" strokeWidth={1.8} strokeLinecap="round" />
            <path d="M222 268L224 262H232L233 268Z" fill="#9AA0A8" stroke="#5A5E66" strokeWidth={0.5} />
            <g className="joren-glint" fill="none" stroke="#F5D27A" strokeWidth={0.6}>
              <ellipse cx="228" cy="277" rx="12.5" ry="2.6" />
              <ellipse cx="228" cy="282" rx="12.8" ry="2.6" />
              <path d="M216 280Q190 278 168 272" />
            </g>
          </g>
        ) : (
          <g>
            <ellipse cx="228" cy="288" rx="12" ry="3.4" fill="#120E0A" />
            <path d="M218 287L212 282M222 286L220 279M234 286L237 280M238 288L244 284" stroke="#5A4030" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M218 288Q198 284 186 276" fill="none" stroke="#141A12" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
            <path d="M228 286Q204 292 182 276" fill="none" stroke="#EEDDAE" strokeWidth={0.5} opacity={0.6} />
            <path d="M248 297L272 292" stroke="#8C6C4C" strokeWidth={1.8} strokeLinecap="round" />
            <path d="M243 293L249 292L250 300L244 300Z" fill="#9AA0A8" stroke="#5A5E66" strokeWidth={0.5} />
            <g className="joren-drag"><Stump /></g>
          </g>
        )}
        <g transform="translate(270 292)">
          {[-7, -3.5, 0].map((y, k) => <path key={y} d={`M${-16 + k * 2} ${y}H${14 - k}`} stroke={k % 2 ? '#6A4E36' : '#5A4030'} strokeWidth={3.4} strokeLinecap="round" />)}
          {[-7, -3.5, 0].map((y, k) => <circle key={y} cx={-16 + k * 2} cy={y} r="1.7" fill="#B08A5E" stroke="#5A4030" strokeWidth={0.4} />)}
          <path d="M-6 -9V2M6 -9V2" stroke="#C9B27A" strokeWidth={1} />
        </g>
        <path d="M194 296L206 288L218 296Q206 299 194 296Z" fill="#C8A86A" stroke="#7A6440" strokeWidth={0.5} />
        <path d="M206 288L198 296M206 288L206 298M206 288L214 296" stroke="#9A7E4E" strokeWidth={0.4} />
        <text className="joren-voice" x="186" y="104" fill="#F4ECD0" fontSize="12" writingMode="vertical-rl" fontFamily="serif" filter="url(#joren-soft)">かしこい、かしこい</text>

        <g key={event?.id} className={event ? `joren-${event.kind}` : undefined}>
          <g className="joren-web" fill="none" stroke="#EEDDAE" strokeWidth={0.5}>
            {WEBS.map(([x, y, r], k) => <path key={x} d={orb([x, y], r, torn(k) || dawn)} opacity={dawn ? 0.5 : 0.75} />)}
            {WEBS.map(([x, y], k) => <circle key={x} className="joro-dew" cx={x + 6} cy={y - 8} r="1.1" fill="#FFFDF2" stroke="none" style={{ animationDelay: `${-k}s` }} />)}
          </g>
          {!lure && s >= 2 && !dawn && SPIDERLINGS.slice(0, s === 2 ? 2 : 4).map(([x, y, len], k) => <Spiderling key={x} x={x} y={y} len={len} k={k} />)}
          <g className="joren-splash" transform={`translate(${POOL[0]} ${POOL[1] - 6})`}>
            {SPLASH.map(([dx, dy], k) => <circle key={k} r={1.2 + (k % 3) * 0.5} fill="#E4F0F6" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` } as CSSProperties} />)}
          </g>
        </g>
        {!dawn && FIREFLIES.slice(0, lure ? FIREFLIES.length : GLOWING[s]).map(([x, y], k) => (
          <circle key={k} className="joren-firefly" cx={x} cy={y} r="4" fill="url(#joren-firefly)" style={{ '--i': k, '--dx': `${num((noise(k + 1240) - 0.5) * 40)}px`, '--dy': `${num((noise(k + 1260) - 0.5) * 24)}px` } as CSSProperties} />
        ))}
      </g>
    </g>
  )
}
