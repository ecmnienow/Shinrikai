import { blob, num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { pick } from '../graveyard/layout'
import { Gust } from './Bank'
import { blades, chop, fade, glints, H, lens, plumes, ring, tint, W, WARM, type Foul, type Tuft } from './layout'
import { Bubble, Drift, Drops, Flotsam, Ripple, type Clot } from './River'

/*
 * O que fica na frente dela: a água que engole as pernas, a esteira que a correnteza abre em volta delas e a moldura
 * dos cantos de baixo. A linha d'água é LINE; nada aqui sobe acima dela entre x = 230 e 460.
 */
const LINE = 289
const LEGS: Pt = [367, 291]
// A mesma beira de EDGE, a partir da altura da linha d'água: a água da frente não cobre o cascalho.
const WATER = `M72 ${LINE}Q106 303 128 307.5Q150 312 177 315.5Q204 319 233 325.5L262 332H${W}V${LINE}Z`

// Esteira: a água que se amontoa na canela, à esquerda, e os braços que abrem rio abaixo, cada vez mais rasos.
const BOW = 'M318 292C324 287.5 334 287.8 340 291C334 290 325 290.6 318 292ZM322 296C330 299.5 344 300 356 298C344 301.8 330 301.2 322 296Z'
const WAKE = [[398, 292, 84, 1.5], [404, 296, 112, 1.8], [394, 300, 96, 1.8], [380, 304.5, 128, 2], [410, 309, 92, 1.7], [446, 293.5, 88, 1.2], [470, 301, 104, 1.5]].map(([x, y, w, h]) => lens(x, y, w, h)).join('')
const WAKE_DARK = [[396, 293.8, 92, 1.7], [402, 298.4, 100, 2], [388, 302.6, 110, 2.2], [372, 307.4, 120, 2.2], [452, 296, 90, 1.4]].map(([x, y, w, h]) => lens(x, y, w, h)).join('')
// Anéis que as canelas mandam para fora, bem deitados.
const COLLARS = [48, 68].map((r) => `M${LEGS[0] - r} ${LEGS[1]}q${r} ${num(r * 0.34)} ${r * 2} 0q${-r} ${num(r * 0.29)} ${-r * 2} 0Z`).join('')

const FLOW = [chop(294, 328, 34, 5100, 66), chop(292, 329, 34, 5400, 74)]
const DROPS = [0].map((g) => samples(13).map((_, k) => ring(pick(g * 30 + k + 5600, 250, 640), pick(g * 30 + k + 5700, 294, 324), pick(g * 30 + k + 5800, 4, 8))).join(''))
const RIPPLES = chop(293, 328, 44, 5950, 30)
// A fileira de coágulos que passa na frente das pernas.
const CLOTS: Clot[] = [[148, 306, 32, 131], [292, 319, 20, 149], [440, 308, 34, 163], [588, 303, 18, 181]]

// Fios que contornam a perna antes de seguir, na frente dela.
const CURLS = 'M236 297C272 293 300 297 322 299C340 304 372 307 404 301C446 294 500 299 566 293L640 291C580 297 520 303 470 303C430 304 396 311 362 310C336 309 318 303 296 301C274 299 254 299 236 297ZM210 309C262 305 312 314 366 317C420 319 470 311 540 314C590 316 640 309 690 311L690 314.5C640 313 590 320 540 318C470 315 420 324 364 321.5C312 319 262 309 210 309Z'
const BLOOM = [[300, 303, 44, 6, 3], [398, 312, 62, 7, 17], [520, 302, 70, 7, 29], [636, 314, 60, 9, 41], [262, 322, 46, 6, 53], [470, 324, 60, 6, 67]].map(([x, y, rx, ry, seed]) => blob([x, y], rx, ry, seed, 0.8)).join('')
// Dorsos lisos do rio grosso, em volta dela.
const GLOSS = [[286, 300, 40], [316, 310, 62], [404, 298, 58], [430, 313, 74], [520, 305, 66], [250, 318, 44], [560, 320, 70], [356, 324, 60]].map(([x, y, w]) => `M${x} ${y}C${num(x + w * 0.2)} ${y - 3.4} ${num(x + w * 0.75)} ${y - 3.8} ${x + w} ${y + 0.6}C${num(x + w * 0.7)} ${y - 1.4} ${num(x + w * 0.25)} ${y - 0.8} ${x} ${y}Z`).join('')

/** Seixo molhado do primeiro plano: x, y, meia largura, meia altura, semente. */
const STONES: [number, number, number, number, number][] = [[196, 331, 20, 8, 3], [226, 334, 17, 8, 17], [164, 333, 18, 8, 29], [470, 335, 22, 8, 43], [505, 329, 19, 9, 57], [540, 335, 30, 13, 71], [584, 330, 24, 14, 83], [626, 335, 34, 17, 97], [668, 328, 26, 19, 113], [446, 335, 12, 5, 131]]
const stoneArt = (k: number, dx: number, dy: number) => STONES.map(([x, y, rx, ry, seed]) => blob([x + rx * dx, y + ry * dy], rx * k, ry * k, seed, 0.26)).join('')
const STONE_GLINT = STONES.map(([x, y, rx, ry]) => `M${num(x - rx * 0.62)} ${num(y - ry * 0.56)}q${num(rx * 0.36)} ${num(-ry * 0.36)} ${num(rx * 0.86)} ${num(-ry * 0.26)}M${num(x + rx * 0.4)} ${num(y - ry * 0.7)}l${num(rx * 0.12)} ${num(ry * 0.08)}`).join('')

// Susuki grande do canto direito, contra a claridade: três planos, do mais longe ao mais perto da vista.
const CLUMPS: Tuft[] = [[596, 336, 1.5, 11, 4, -0.5, 6100], [664, 338, 2.1, 13, 5, -0.55, 6200], [632, 342, 1.8, 12, 3, -0.6, 6300]]
const TONES = [['#26313A', '#5C6A74', '#97A7B2'], ['#141C22', '#414D56', '#8496A2'], ['#0B1116', '#2C363E', '#71828E']]
const clumpArt = CLUMPS.map((t) => ({ leaves: blades(t), ...plumes(t) }))

export function Front({ step, foul, censored }: { step: number; foul: Foul; censored: boolean }) {
  const def = useDef()
  const thick = step === 3 || step === 4
  // No lago a claridade é vermelha, e é dela o fio de luz da susuki.
  const rimOf = (k: number) => ({ stroke: step === 4 && !censored ? ['#A8929A', '#94808A', '#806E78'][k] : TONES[k][2], transition: 'stroke 2.2s' })
  const [shallow, deep] = [['#1C2A36', '#1B2832', '#1D2027', foul.line, foul.line, '#2A4256'][step], ['#0B131B', '#0B131A', '#120E14', foul.line, foul.line, '#122231'][step]]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('front-water')} x1="0" y1={LINE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={tint(shallow)} stopOpacity={0} />
          <stop offset=".25" style={tint(shallow)} stopOpacity={0.3} />
          <stop offset="1" style={tint(deep)} stopOpacity={0.55} />
        </linearGradient>
        <radialGradient id={def.id('front-deep')}>
          <stop offset="0" style={tint(deep)} stopOpacity={1} />
          <stop offset=".56" style={tint(deep)} stopOpacity={0.96} />
          <stop offset=".8" style={tint(deep)} stopOpacity={0.55} />
          <stop offset="1" style={tint(deep)} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('front-thick')} x1="0" y1={LINE} x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={foul.line} stopOpacity={0.15} />
          <stop offset=".2" stopColor={foul.line} stopOpacity={0.98} />
          <stop offset="1" stopColor={foul.near} />
        </linearGradient>
        <linearGradient id={def.id('front-stone')} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#5A6A76" />
          <stop offset=".3" stopColor="#232D35" />
          <stop offset="1" stopColor="#070B0E" />
        </linearGradient>
        <clipPath id={def.id('front-line')}><path d={WATER} /></clipPath>
      </defs>

      <g clipPath={def.url('front-line')}>
        <ellipse cx={LEGS[0] + 6} cy={328} rx={132} ry={42} fill={def.url('front-deep')} />
        <path d={WATER} fill={def.url('front-water')} />
        <path d={WATER} fill={def.url('front-thick')} style={fade([0, 0, 0, 0.82, 1, 0][step])} />
        {/* A mortalha devolvida pela água, quebrada; no lago só sobra um rosado. */}
        <path d={glints(LEGS[0], 40, 295, 327, 15, 5000)} style={{ ...fade([0.4, 0.34, 0.26, 0.16, 0.14, 0.5][step]), fill: thick ? foul.sheen : '#C9D3DA' }} />
        <g style={fade([0, 0.95, 1, 0.5, 0, 0][step])}>
          <path d={CURLS} fill={foul.thread} opacity={0.82} />
          <path d={CURLS} fill="none" stroke={foul.edge} strokeWidth={0.5} opacity={0.6} />
        </g>
        <g style={fade([0, 0, 0.9, 0.7, 0, 0][step])}>
          <path d={BLOOM} fill={foul.stain} opacity={0.8} />
        </g>
        <Drift dur={17}>
          <path d={FLOW[1]} style={{ fill: thick ? foul.near : '#05090D', transition: 'fill 2.2s' }} opacity={0.45} />
          <path d={FLOW[0]} style={{ fill: thick ? foul.edge : '#A9BFD0', transition: 'fill 2.2s' }} opacity={0.3} />
          <g style={fade(thick ? 1 : 0)}><Flotsam list={CLOTS} foul={foul} /></g>
        </Drift>
        <path d={GLOSS} fill={foul.sheen} style={fade([0, 0, 0, 0.5, 0.68, 0][step])} />

        {!censored && <g style={fade(step === 4 ? 1 : 0)}><Bubble at={[262, 311, 13, 4.4, 1.9]} boil={step === 4} /></g>}
        <Ripple d={RIPPLES} color={thick ? foul.sheen : '#C9DAE6'} />
        <path d={WAKE_DARK} style={{ fill: thick ? foul.near : '#04080C', transition: 'fill 2.2s' }} opacity={0.6} />
        <g style={{ fill: thick ? foul.sheen : step === 5 ? '#E4EEF2' : '#BED0DC', transition: 'fill 2.2s' }}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;5 .5;0 0" dur="2.6s" repeatCount="indefinite" />}
          <path d={BOW} opacity={0.75} />
          <path d={WAKE} opacity={0.4} />
        </g>
        <path d={COLLARS} style={{ fill: thick ? foul.sheen : '#C6D6E0', transition: 'fill 2.2s' }} opacity={0.5} />
        <path d={glints(207, 18, 296, 327, 10, 5900)} fill={WARM} opacity={thick ? 0.32 : 0.5} />
        <Drops sets={DROPS} step={step} />
      </g>

      <path d={stoneArt(1.08, 0, 0.14)} fill="#03060A" opacity={0.7} />
      <path d={stoneArt(1, 0, 0)} fill={def.url('front-stone')} />
      <path d={stoneArt(0.5, -0.12, -0.4)} fill="#8397A4" opacity={0.18} />
      <path d={STONE_GLINT} fill="none" stroke="#D6E4EE" strokeWidth={0.8} strokeLinecap="round" opacity={0.65} />
      <path d="M150 326q10 -4 20 -2M184 324q12 -3 22 0" fill="none" stroke={WARM} strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />
      {/* O rio que subiu e baba nas pedras da frente. */}
      <path d={STONES.map(([x, y, rx, ry, seed]) => blob([x + rx * 0.1, y - ry * 0.1], rx * 0.82, ry * 0.5, seed + 7, 0.9)).join('')} fill={censored ? '#5A4F38' : foul.thread} style={fade([0, 0, 0.15, 0.45, 0.75, 0][step])} />

      {CLUMPS.map((t, k) => (
        <g key={t[0]}>
          {!STILL && k === 1 && <animateTransform attributeName="transform" type="rotate" values={`-.6 ${t[0]} ${t[1]};.9 ${t[0]} ${t[1]};-.6 ${t[0]} ${t[1]}`} dur="6.4s" repeatCount="indefinite" />}
          <Gust x={t[0]} y={t[1]} deg={-11 - k * 2} dur={2.3 + k * 0.2} />
          <path d={clumpArt[k].stems} fill="none" stroke={TONES[k][1]} strokeWidth={1.4} />
          <path d={clumpArt[k].leaves} fill={TONES[k][0]} />
          <path d={clumpArt[k].leaves} fill="none" style={rimOf(k)} strokeWidth={0.4} opacity={0.35} />
          <path d={clumpArt[k].silk} fill="none" stroke={TONES[k][1]} strokeWidth={3.8} strokeLinecap="round" opacity={0.55} />
          <path d={clumpArt[k].silk} fill="none" style={rimOf(k)} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
          <path d={clumpArt[k].hairs} fill="none" style={rimOf(k)} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
    </g>
  )
}
