import type { CSSProperties } from 'react'
import { noise, num, pt, samples, type Pt } from './art'
import type { DragonEvent } from './Dragon'

/**
 * Cenário da Yuki-onna: o vau do rio na província de Musashi, do conto de Lafcadio Hearn, numa noite de nevasca. Os
 * lenhadores Mosaku e Minokichi não conseguiram atravessar, porque o barqueiro deixou a balsa do outro lado do rio
 * congelado, e se abrigaram na cabana dele, onde ela apareceu. A cabana de sapê nevado tem a janela de treliça acesa, o
 * feixe de lenha e os machados encostados e as pegadas deles até a porta; na outra margem fica a balsa presa no gelo,
 * amarrada ao poste. Ao fundo, três planos de serra nevada com a encosta do lado da lua clara, o pinheiral na crista
 * e faixas de névoa; na frente, a lanterna de pedra, dois jizō de babador vermelho, pinheiros vergados de neve e uma
 * árvore seca.
 *
 * A nevasca é a força dela: a cada faixa as nuvens se abrem e mostram mais estrelas, os pingentes do beiral encolhem e
 * pingam, a janela volta a brilhar, o gelo do rio racha e abre água escura, e os flocos e o vento diminuem. Derrotada,
 * amanhece: a noite se apaga, o sol nasce atrás da serra, os picos ficam rosados e a neve cintila. No golpe do aluno a
 * neve cai dos galhos; no ataque dela, uma rajada varre o chão.
 */
const W = 680
const STARS = samples(40).map((u, k) => [num(10 + u * 660), num(6 + noise(k + 700) * 96), num(0.4 + noise(k + 720) * 0.8), num(0.3 + noise(k + 740) * 0.5)])
// Por faixa: estrelas à mostra, nuvens, comprimento dos pingentes, brilho da janela, rachaduras no gelo, flocos ao fundo e
// rajadas de vento.
const STARS_SHOWN = [10, 18, 26, 34, 0]
const CLOUDS = [0.92, 0.75, 0.55, 0.35, 0]
const ICICLES = [1, 0.8, 0.55, 0.3, 0]
const WINDOW = [0.35, 0.5, 0.65, 0.85, 1]
const CRACKS_SHOWN = [1, 2, 4, 6, 6]
const FAR_SNOW = [40, 30, 20, 10, 0]
const WIND = [4, 3, 2, 1, 0]

// Serra do fundo: picos com a capa de neve de borda serrilhada e a encosta da esquerda, voltada para a lua, mais clara.
const PEAKS: Pt[] = [[60, 128], [160, 90], [262, 118], [392, 100], [520, 86], [640, 108]]
const valley = (k: number) => 148 + noise(k + 760) * 14
const RANGE_FAR = `M0 ${num(valley(0))}${PEAKS.map(([x, y], k) => `L${x} ${y}L${num(k + 1 < PEAKS.length ? (x + PEAKS[k + 1][0]) / 2 : W)} ${num(valley(k + 1))}`).join('')}V330H0Z`
const LIT = PEAKS.map(([x, y], k) => `M${x} ${y}L${num(x - (k ? (x - PEAKS[k - 1][0]) / 2 : x))} ${num(valley(k))}L${num(x + 6)} ${num(valley(k) + 6)}Z`).join('')
const CAPS = PEAKS.map(([x, y], k) => {
  const d = 18 + noise(k + 780) * 10
  const teeth = samples(6).map((u, m) => `L${num(x + 0.62 * d - u * 1.24 * d)} ${num(y + d * (m % 2 ? 0.75 : 1) + noise(k * 9 + m + 790) * 4)}`).join('')
  return `M${x} ${y}${teeth}Z`
}).join('')
const RIDGES = PEAKS.map(([x, y], k) => `M${x} ${y}Q${num(x + 3)} ${num(y + 14)} ${num(x - 2 + noise(k + 800) * 6)} ${num(y + 32)}M${num(x - 8)} ${num(y + 10)}Q${num(x - 12)} ${num(y + 22)} ${num(x - 16)} ${num(y + 30)}`).join('')
// Serra do meio, com o pinheiral nevado em silhueta na crista.
const ridge = (x: number) => 186 + 8 * Math.sin(x / 53 + 0.6) + 4 * Math.sin(x / 21)
const RANGE_MID = `M0 ${num(ridge(0))}${samples(34).map((u) => `L${num(u * W)} ${num(ridge(u * W))}`).join('')}V330H0Z`
const FOREST = samples(90).map((u, k) => {
  const x = 3 + u * 674
  const h = 6 + noise(k + 820) * 9
  return { x, h, tree: `M${num(x - h * 0.3)} ${num(ridge(x) + 2)}L${num(x)} ${num(ridge(x) - h)}L${num(x + h * 0.3)} ${num(ridge(x) + 2)}Z`, snow: `M${num(x - h * 0.12)} ${num(ridge(x) - h * 0.6)}L${num(x)} ${num(ridge(x) - h)}L${num(x + h * 0.12)} ${num(ridge(x) - h * 0.6)}Z` }
})
const FOG: [number, number, number][] = [[200, 160, 240], [520, 150, 220], [120, 204, 200], [470, 210, 260]]
const CLOUD_BANDS = [
  'M60 46C100 30 150 36 190 48C230 40 280 44 300 58C250 66 120 64 60 46Z',
  'M100 74C140 62 200 66 240 76C270 72 310 76 330 86C280 92 150 90 100 74Z',
  'M380 30C420 18 480 22 520 34C560 28 610 32 640 44C590 52 440 50 380 30Z',
  'M420 72C460 62 520 64 560 74C590 70 630 74 660 82C610 90 470 88 420 72Z',
]

// Rio congelado entre as margens, com o brilho do gelo, as rachaduras (uma a mais por faixa) e a água aberta.
const RIVER = 'M0 230C120 224 240 234 360 228C480 222 580 232 680 226V244C580 250 480 240 360 246C240 252 120 242 0 248Z'
const RIVER_SHEEN = 'M20 236C90 232 150 238 220 235M300 236C360 232 420 236 470 233M520 234C580 230 630 233 670 231M60 242C120 240 180 244 240 241M400 241C450 238 500 242 560 239'
const CRACKS = [
  'M180 232L196 238L190 244M196 238L212 236',
  'M420 230L428 236L440 238L446 244',
  'M300 233L306 240L298 246M306 240L318 242',
  'M560 230L552 237L562 242',
  'M80 236L92 240L88 246M92 240L104 238',
  'M640 230L630 236L636 242',
]
const OPEN_WATER: [number, number, number][] = [[198, 239, 14], [436, 237, 12], [306, 241, 10]]
const BANK_FAR = 'M0 222C120 216 240 226 360 220C480 214 580 224 680 218V228C580 234 480 224 360 230C240 236 120 226 0 232Z'

// Cabana do barqueiro: paredes de tábuas, sapê grosso com a neve por cima, janela de treliça e a porta corrediça.
const HUT: Pt = [96, 200]
const ROOF = 'M-10 34L40 0L90 34L84 38L40 8L-4 38Z'
const THATCH = 'M-10 34L40 0L90 34C70 32 56 30 40 30C24 30 10 32 -10 34Z'
const ROOF_SNOW = 'M-12 33L40 -2L92 33C86 30 80 29 74 31C66 26 58 28 52 24C46 27 38 25 32 28C24 26 18 30 10 29C4 31 -6 30 -12 33Z'
const EAVE = samples(16).map((u) => -8 + u * 96)
const PLANKS = [8, 16, 24, 32, 48, 56, 64, 72].map((x) => `M${x} 36V62`).join('')

// Pegadas dos dois lenhadores vindo da esquerda até a porta.
const STEPS: Pt[] = samples(9).map((u, k) => [8 + u * 140, 290 - u * 26 + (k % 2 ? 2.4 : -2.4)])
// Pinheiros vergados de neve (x, base, escala) e os pontos dos galhos de onde a neve cai no golpe.
const PINES: [number, number, number][] = [[24, 266, 1.25], [64, 276, 0.85], [606, 262, 1.15], [654, 250, 1.4]]
const pine = (x: number, y: number, k: number) => [0, 1, 2, 3].map((n) => {
  const top = y - (n + 1) * 22 * k - 6 * k
  const w = (30 - n * 6.5) * k
  const base = top + 30 * k
  const jag = samples(6).map((u, m) => `L${num(x + w - u * w * 2)} ${num(base + (m % 2 ? -3 : 1) * k)}`).join('')
  return {
    tree: `M${num(x)} ${num(top)}L${num(x + w)} ${num(base)}${jag}Z`,
    snow: `M${num(x)} ${num(top)}L${num(x + w * 0.85)} ${num(base - 4 * k)}Q${num(x + w * 0.5)} ${num(base - 9 * k)} ${num(x + w * 0.2)} ${num(base - 6 * k)}Q${num(x)} ${num(base - 10 * k)} ${num(x - w * 0.3)} ${num(base - 6 * k)}Q${num(x - w * 0.6)} ${num(base - 9 * k)} ${num(x - w * 0.85)} ${num(base - 4 * k)}Z`,
    tip: [x + (n % 2 ? w : -w) * 0.8, base - 3 * k] as Pt,
  }
})
// Árvore seca: galhos gerados em forquilha, cada um com a linha de neve por cima.
const branches = (from: Pt, len: number, deg: number, depth: number, seed: number): string[] => {
  const to: Pt = [from[0] + len * Math.cos((deg * Math.PI) / 180), from[1] + len * Math.sin((deg * Math.PI) / 180)]
  const self = `M${pt(from)}L${pt(to)}`
  if (depth === 0) return [self]
  const spread = 22 + noise(seed) * 16
  return [self, ...branches(to, len * 0.7, deg - spread, depth - 1, seed * 2 + 1), ...branches(to, len * 0.68, deg + spread * 0.8, depth - 1, seed * 2 + 2)]
}
const BARE = branches([548, 270], 40, -92, 4, 3)
const SPARKLES = samples(22).map((_, k) => [num(noise(k + 860) * W), num(262 + noise(k + 880) * 64)])
const FAR_FLAKES = Array.from({ length: 40 }, (_, k) => [num(noise(k + 900) * W), num(noise(k + 920) * 280), num(0.4 + noise(k + 940) * 0.7)])

export function SnowPass({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const dawn = s === 4
  const band = lure ? 0 : s
  return (
    <g>
      <defs>
        <linearGradient id="snowpass-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#10172A" />
          <stop offset=".55" stopColor="#2A3858" />
          <stop offset="1" stopColor="#56688A" />
        </linearGradient>
        <linearGradient id="snowpass-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E74A8" />
          <stop offset=".5" stopColor="#D9A2AE" />
          <stop offset="1" stopColor="#F4D2A4" />
        </linearGradient>
        <radialGradient id="snowpass-sun">
          <stop offset="0" stopColor="#FFF4D2" stopOpacity={0.95} />
          <stop offset=".35" stopColor="#FFD49A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFB48A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="snowpass-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8F0F8" />
          <stop offset=".5" stopColor="#C6D4E4" />
          <stop offset="1" stopColor="#9AAEC6" />
        </linearGradient>
        <linearGradient id="snowpass-ice" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6E86A6" />
          <stop offset=".5" stopColor="#8EA6C2" />
          <stop offset="1" stopColor="#5A7090" />
        </linearGradient>
        <linearGradient id="snowpass-wall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4A3A2E" />
          <stop offset="1" stopColor="#2C221C" />
        </linearGradient>
        <radialGradient id="snowpass-moon">
          <stop offset=".25" stopColor="#E8F0FA" stopOpacity={0.45} />
          <stop offset="1" stopColor="#E8F0FA" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="snowpass-window">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.85} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <filter id="snowpass-blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id="snowpass-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#snowpass-frame)">
        <rect width={W} height={330} fill="url(#snowpass-sky)" />
        {dawn && (
          <g className="snowpass-dawn">
            <rect width={W} height={330} fill="url(#snowpass-dawn)" />
            <circle cx="560" cy="112" r="140" fill="url(#snowpass-sun)" />
            <circle cx="560" cy="112" r="16" fill="#FFF2D6" />
          </g>
        )}
        <g className="snowpass-night">
          {STARS.slice(0, STARS_SHOWN[band]).map(([x, y, r, o], k) => <circle key={k} className="seiryoden-star" cx={x} cy={y} r={r} fill="#E8EEF8" opacity={o} style={{ '--i': k } as CSSProperties} />)}
          <circle cx="170" cy="54" r="64" fill="url(#snowpass-moon)" />
          <circle cx="170" cy="54" r="15" fill="#E8EEF6" />
          <path d="M164 48a3 3 0 1 0 .1 0M176 60a2 2 0 1 0 .1 0M172 46a1.4 1.4 0 1 0 .1 0" fill="#C8D2E2" opacity={0.6} />
          {/* Nuvens da nevasca, que se abrem a cada faixa. */}
          <g opacity={CLOUDS[band]}>
            {CLOUD_BANDS.map((d, k) => <path key={k} className="snowpass-cloud" d={d} fill="#3A4866" opacity={0.85} style={{ '--i': k } as CSSProperties} />)}
          </g>
        </g>

        {/* Serra do fundo com a neve dos picos, o lado da lua e as arestas; serra do meio com o pinheiral. */}
        <path d={RANGE_FAR} fill="#3A4A6A" />
        <path d={LIT} fill="#5A6C8E" opacity={0.6} />
        <path d={CAPS} fill={dawn ? '#F2D4D6' : '#C9D6E8'} opacity={0.9} />
        <path d={RIDGES} fill="none" stroke="#2A3650" strokeWidth={1} opacity={0.6} />
        <g filter="url(#snowpass-blur)">
          {FOG.slice(0, 2).map(([x, y, r]) => <ellipse key={x} className="seiryoden-mist" cx={x} cy={y} rx={r} ry="9" fill="#B8C4D8" opacity={dawn ? 0.5 : 0.3} style={{ '--i': x } as CSSProperties} />)}
        </g>
        <path d={RANGE_MID} fill="#2C3A56" />
        {FOREST.map(({ x, tree, snow }) => (
          <g key={x}>
            <path d={tree} fill="#1C2638" />
            <path d={snow} fill="#B8C8DC" opacity={0.7} />
          </g>
        ))}
        <g filter="url(#snowpass-blur)">
          {FOG.slice(2).map(([x, y, r]) => <ellipse key={x} className="seiryoden-mist" cx={x} cy={y} rx={r} ry="8" fill="#C8D2E2" opacity={dawn ? 0.45 : 0.28} style={{ '--i': x } as CSSProperties} />)}
        </g>

        {/* O rio congelado: margem de lá nevada, gelo com brilho, rachaduras e, de 50% para baixo, água aberta. */}
        <path d={BANK_FAR} fill="#D2DEEC" />
        <path d={RIVER} fill="url(#snowpass-ice)" />
        <path d={RIVER_SHEEN} fill="none" stroke="#DCE8F4" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
        {band >= 2 && OPEN_WATER.slice(0, band - 1).map(([x, y, r]) => (
          <g key={x}>
            <ellipse cx={x} cy={y} rx={r} ry="2.6" fill="#1E2A40" />
            <path className="joren-water slow" d={`M${x - r + 3} ${y}H${x + r - 3}`} stroke="#6E86A6" strokeWidth={0.6} strokeDasharray="3 5" />
          </g>
        ))}
        <path d={CRACKS.slice(0, CRACKS_SHOWN[band]).join('')} fill="none" stroke="#2E3E58" strokeWidth={0.8} strokeLinecap="round" />

        {/* A balsa do barqueiro presa no gelo da outra margem, amarrada ao poste, com a vara e a neve por cima. */}
        <g transform="translate(212 222)">
          <path d="M-30 0H28L22 7H-24Z" fill="#3A2C24" />
          <path d="M-30 0H28L26 2H-28Z" fill="#5A4636" />
          <path d="M-28 -1.4C-16 -4 10 -4 28 -1.4V0H-28Z" fill="#E4ECF6" />
          <path d="M-6 0L14 -30" stroke="#4A3A2E" strokeWidth={1.2} strokeLinecap="round" />
          <path d="M40 -14V4" stroke="#3A2C24" strokeWidth={2.4} />
          <path d="M38.6 -15H41.4V-13H38.6Z" fill="#E4ECF6" />
          <path d="M28 0Q34 -6 40 -8" fill="none" stroke="#8A7458" strokeWidth={0.6} />
        </g>

        <path d="M0 252C80 246 160 256 240 250C340 244 440 254 540 248C600 245 650 250 680 248V330H0Z" fill="url(#snowpass-ground)" />
        <path d="M0 262C60 256 120 262 170 258M220 266C300 260 380 268 460 262M500 264C560 258 620 264 680 258" fill="none" stroke="#FFFFFF" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
        <path d="M30 300C90 294 150 302 210 296M420 306C500 298 580 306 660 298" fill="none" stroke="#8EA2BE" strokeWidth={6} strokeLinecap="round" opacity={0.25} />

        {/* Cabana do barqueiro, onde os lenhadores se abrigaram. */}
        <g transform={`translate(${pt(HUT)})`}>
          <ellipse cx="30" cy="70" rx={34 * WINDOW[band] + 6} ry="8" fill="url(#snowpass-window)" opacity={WINDOW[band]} />
          <path d="M-2 36H82V64H-2Z" fill="url(#snowpass-wall)" />
          <path d={PLANKS} stroke="#1E1814" strokeWidth={0.6} opacity={0.8} />
          <path d="M-2 36H82M-2 64H82" stroke="#1E1814" strokeWidth={1.4} />
          {/* Janela de treliça acesa e a porta corrediça entreaberta, com o fio de luz. */}
          <path d="M8 42H26V54H8Z" fill="#FFC870" opacity={WINDOW[band]} />
          <path d="M8 42H26V54H8ZM14 42V54M20 42V54M8 48H26" fill="none" stroke="#2A1E16" strokeWidth={0.9} />
          <path d="M44 40H64V64H44Z" fill="#2A201A" stroke="#1E1814" strokeWidth={0.8} />
          <path d="M44 40H48V64H44Z" fill="#FFC870" opacity={WINDOW[band] * 0.8} />
          <path d="M50 40V64M57 40V64" stroke="#3A2C22" strokeWidth={0.5} />
          <path d={THATCH} fill="#5A4A34" />
          <path d={ROOF} fill="#3E3226" />
          <path d="M6 26L40 4L74 26M14 30L40 12L66 30" fill="none" stroke="#7A6648" strokeWidth={0.6} opacity={0.7} />
          <path d={ROOF_SNOW} fill="#E8F0F8" />
          <path d="M-12 33C-6 30 4 31 10 29" fill="none" stroke="#B8C8DC" strokeWidth={0.8} />
          {/* Pingentes do beiral: encolhem e pingam conforme a nevasca enfraquece. */}
          {EAVE.map((x, k) => {
            const len = (3 + noise(k + 960) * 9) * ICICLES[band]
            return len > 0 && (
              <g key={k}>
                <path d={`M${num(x - 1.2)} 35L${num(x)} ${num(35 + len)}L${num(x + 1.2)} 35Z`} fill="#DCEAF8" opacity={0.9} />
                {band > 0 && k % 3 === 0 && <circle className="snowpass-drip" cx={num(x)} cy={num(36 + len)} r="0.8" fill="#DCEAF8" style={{ '--i': k } as CSSProperties} />}
              </g>
            )
          })}
          {/* Feixe de lenha e os dois machados dos lenhadores encostados na parede, e a neve amontoada no pé. */}
          <g transform="translate(70 52)">
            {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={4 + (k % 3) * 4} cy={8 - Math.floor(k / 3) * 4} r="2.2" fill="#7A5E40" stroke="#4A3626" strokeWidth={0.5} />)}
            <path d="M0 5H16" stroke="#3A2C20" strokeWidth={0.8} />
          </g>
          <path d="M-8 64L-4 40M-2 64L2 42" stroke="#6A5038" strokeWidth={1.2} strokeLinecap="round" />
          <path d="M-6 42l-3 1l1 3l3 -1ZM0 44l-3 1l1 3l3 -1Z" fill="#9AA4B0" />
          <path d="M-6 66C10 58 30 62 44 64C60 66 76 58 90 66Z" fill="#E8F0F8" />
        </g>
        {STEPS.map(([x, y], k) => <ellipse key={k} cx={num(x)} cy={num(y)} rx="3.2" ry="1.2" fill="#8FA6C0" opacity={0.45} />)}

        {/* Árvore seca, com a neve assentada em cada galho. */}
        <path d={BARE.join('')} fill="none" stroke="#2A2420" strokeWidth={1.6} strokeLinecap="round" />
        <path d={BARE.join('')} fill="none" stroke="#E8F0F8" strokeWidth={0.7} strokeLinecap="round" transform="translate(0 -1)" opacity={0.8} />
        <path d="M545 270L546 236L550 236L552 270Z" fill="#2A2420" />

        {/* Pinheiros vergados de neve; no golpe a neve cai dos galhos. */}
        {PINES.map(([x, y, k]) => {
          const tiers = pine(x, y, k)
          return (
            <g key={x}>
              <path d={`M${num(x - 2 * k)} ${y}L${num(x - 1.4 * k)} ${num(y - 14 * k)}H${num(x + 1.4 * k)}L${num(x + 2 * k)} ${y}Z`} fill="#2A2018" />
              {tiers.map((p, n) => (
                <g key={n}>
                  <path d={p.tree} fill={n % 2 ? '#1A2A28' : '#1E302C'} />
                  <path d={p.snow} fill="#E4ECF6" />
                </g>
              ))}
              <g key={event?.id} className={event?.kind === 'hit' ? 'snowpass-fall' : undefined}>
                {tiers.map((p, n) => <circle key={n} className="snowpass-clump" cx={num(p.tip[0])} cy={num(p.tip[1])} r={num(2.6 * k)} fill="#F0F6FC" style={{ '--i': n } as CSSProperties} />)}
              </g>
            </g>
          )
        })}

        {/* Lanterna de pedra com o chapéu nevado. */}
        <g transform="translate(204 302)">
          <path d="M-8 0H8L6 -4H-6Z" fill="#5A626E" />
          <path d="M-2.4 -4V-14H2.4V-4Z" fill="#6A727E" />
          <path d="M-6 -14H6V-24H-6Z" fill="#6A727E" />
          <path d="M-3 -16H3V-22H-3Z" fill="#2A2E36" />
          <path d="M-11 -24L0 -31L11 -24Z" fill="#5A626E" />
          <path d="M-12 -24.6C-6 -28 -2 -31 0 -32C2 -31 6 -28 12 -24.6C6 -26.4 -6 -26.4 -12 -24.6Z" fill="#EEF4FA" />
          <circle cy="-33.4" r="1.6" fill="#EEF4FA" />
        </g>
        {/* Dois jizō à beira do caminho, de touca e babador vermelhos, com neve na cabeça e nos ombros. */}
        {[[644, 314, 1], [668, 308, 0.85]].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path d="M-9 0C-10 -10 -8 -18 -6 -22H6C8 -18 10 -10 9 0Z" fill="#7A828E" />
            <circle cy="-27" r="6.4" fill="#848C98" />
            <path d="M-6.4 -28A6.4 6.4 0 0 1 6.4 -28C4 -31 -4 -31 -6.4 -28Z" fill="#C8303A" />
            <path d="M-7 -20Q0 -12 7 -20L6 -22H-6Z" fill="#C8303A" />
            <path d="M-2 -26q2 1 4 0" fill="none" stroke="#4A525E" strokeWidth={0.6} />
            <path d="M-7 -30C-4 -35 4 -35 7 -30C3 -31 -3 -31 -7 -30Z" fill="#F0F6FC" />
            <path d="M-8 -21C-6 -24 -3 -23 -1 -22M1 -22C3 -23 6 -24 8 -21" fill="none" stroke="#F0F6FC" strokeWidth={1.6} strokeLinecap="round" />
            <path d="M-10 0C-4 -3 4 -3 10 0Z" fill="#E8F0F8" />
          </g>
        ))}

        {/* Neve cintilando no chão, mais ainda no amanhecer. */}
        {SPARKLES.slice(0, dawn ? 22 : 10).map(([x, y], k) => <path key={k} className="seiryoden-star" d={`M${x} ${y}m-1.6 0h3.2m-1.6 -1.6v3.2`} stroke="#FFFFFF" strokeWidth={0.6} style={{ '--i': k } as CSSProperties} />)}

        {/* Flocos miúdos ao fundo e rajadas de vento atravessando, menos a cada faixa. */}
        {FAR_FLAKES.slice(0, FAR_SNOW[band]).map(([x, y, r], k) => (
          <circle key={k} className="yuki-snow" cx={x} cy={y} r={r} fill="#DCE6F2" opacity={0.7} style={{ '--dx': '-40px', '--from': `${num(-Number(y) - 10)}px`, '--to': `${num(300 - Number(y))}px`, '--fall': `${num(8 + noise(k + 980) * 6)}s`, animationDelay: `${num(-noise(k + 990) * 14)}s` } as CSSProperties} />
        ))}
        {Array.from({ length: WIND[band] }, (_, k) => (
          <path key={k} className="snowpass-wind" d={`M${W} ${num(60 + k * 52 + noise(k + 1000) * 20)}q-120 -10 -240 6t-240 -4`} fill="none" stroke="#E8F0F8" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} style={{ '--i': k } as CSSProperties} />
        ))}
        {/* Rajada do ataque dela varrendo a neve do chão para a esquerda. */}
        <g key={event?.id} className={event?.kind === 'attack' ? 'snowpass-gust' : undefined}>
          {[0, 1, 2].map((k) => <path key={k} className="snowpass-sweep" d={`M330 ${282 + k * 9}q-60 -14 -140 -4q-40 4 -70 -6`} fill="none" stroke="#F4F8FC" strokeWidth={2.4 - k * 0.6} strokeLinecap="round" style={{ '--i': k } as CSSProperties} />)}
        </g>
      </g>
    </g>
  )
}
