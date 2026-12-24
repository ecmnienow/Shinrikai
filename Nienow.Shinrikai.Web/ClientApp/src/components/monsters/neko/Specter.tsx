import type { CSSProperties } from 'react'
import { curveOf, noise, num, pathOf, useDef, type Pt } from '../../battle/art'
import { edgeFur, hair, litBy, pelt, ruff } from '../kitsune/fur'
import { insideOf, type Tones } from './coat'
import { closed } from './limb'
import { Fur } from './Pelt'
import { tail } from './Tails'

/*
 * O espectro do bakeneko: atrás dela se ergue a cabeça enorme e fumacenta do gato-monstro, de frente, com os olhos
 * acesos e a boca escancarada, como nas gravuras de Kuniyoshi do gato-bruxa da estação de Okabe, de tenugui amarrado e
 * com dois gatos dançando dos lados. É a forma verdadeira da gata velha, que se mostra por um instante: ela fica na
 * frente da boca, e a fumaça se desfaz para baixo. Só é montado no ataque.
 */
const SMOKE: Tones = { skin: '#2A1A44', deep: '#140A24', dark: '#1E1234', light: '#4E367A', bright: '#8E70C8' }
const MID = 330
const mirror = (half: Pt[]): Pt[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]): Pt => [2 * MID - x, y])]
const HEAD = closed(mirror([[330, -24], [366, -21], [400, -9], [428, 17], [446, 52], [454, 92], [446, 130], [428, 160], [400, 184], [366, 202], [330, 208]]))
const inside = insideOf(HEAD)
const NOSE: Pt = [330, 72]
const FLOW = (x: number, y: number) => (Math.atan2(y - NOSE[1], x - NOSE[0]) * 180) / Math.PI + (y > 130 ? (x < MID ? -14 : 14) : 0)
// Sobrancelhas pesadas e maçãs saltadas; as órbitas e as laterais do focinho no fundo.
const LIT = litBy((_, y) => 0.62 - (y - 40) * 0.0016, [
  [276, 24, 30, 9, 24, 0.4], [384, 24, 30, 9, -24, 0.4], [274, 82, 24, 16, -14, 0.3], [386, 82, 24, 16, 14, 0.3], [330, 40, 9, 34, 0, 0.24],
  [284, 46, 28, 12, 8, -0.5], [376, 46, 28, 12, -8, -0.5], [306, 66, 7, 22, 18, -0.4], [354, 66, 7, 22, -18, -0.4],
])
const FUR = pelt([200, -30, 462, 212], FLOW, { step: 9.5, len: (x, y) => 10 + Math.hypot(x - NOSE[0], y - NOSE[1]) * 0.09, seed: 120, width: 2.3, within: inside, lit: LIT })
const EDGE = edgeFur(Array.from({ length: 20 }, (_, k) => curveOf(HEAD, k)), 5, 14, 1, 121, 2.6)
const JOWLS = [ruff([[214, 96], [208, 124], [222, 152], [252, 180]], 26, (t) => 172 - t * 70, () => 44, 122, 1.8, 10), ruff([[446, 96], [452, 124], [438, 152], [408, 180]], 26, (t) => 8 + t * 70, () => 44, 123, 1.8, 10)]

const twin = (d: (x: (v: number) => number) => string) => d((v) => v) + d((v) => 2 * MID - v)
const EAR = twin((x) => `M${x(236)} 30C${x(228)} -4 ${x(230)} -36 ${x(240)} -66C${x(264)} -52 ${x(286)} -34 ${x(300)} -18C${x(276)} -8 ${x(252)} 8 ${x(236)} 30Z`)
const EAR_IN = twin((x) => `M${x(244)} 12C${x(238)} -12 ${x(240)} -34 ${x(246)} -52C${x(264)} -40 ${x(280)} -26 ${x(288)} -16C${x(270)} -8 ${x(254)} 0 ${x(244)} 12Z`)
const EAR_TUFTS = [ruff([[244, 12], [254, 2], [270, -8], [286, -14]], 16, (t) => -96 + t * 30, () => 30, 124, 0.9, 4), ruff([[416, 12], [406, 2], [390, -8], [374, -14]], 16, (t) => -84 - t * 30, () => 30, 125, 0.9, 4)].map((m) => m.fill).join('')

// Olhos: a amêndoa acesa, a íris em raios e a fenda; a pálpebra pesada por cima lhes dá a raiva.
const EYE = twin((x) => `M${x(248)} 40C${x(262)} 24 ${x(290)} 26 ${x(310)} 52C${x(290)} 62 ${x(262)} 60 ${x(248)} 40Z`)
const LID = twin((x) => `M${x(240)} 34C${x(258)} 14 ${x(292)} 18 ${x(314)} 54C${x(290)} 34 ${x(264)} 28 ${x(240)} 34Z`)
const RAYS = [280, 380].map((cx, e) => Array.from({ length: 34 }, (_, k) => {
  const a = ((k + noise(k + e * 50 + 900)) / 34) * 2 * Math.PI
  const r = 0.6 + noise(k + e * 50 + 940) * 0.4
  return `M${num(cx + Math.cos(a) * 6)} ${num(44 + Math.sin(a) * 6)}L${num(cx + Math.cos(a) * 26 * r)} ${num(44 + Math.sin(a) * 17 * r)}`
}).join('')).join('')
const SLIT = twin((x) => `M${x(280)} 27C${x(284)} 34 ${x(284)} 52 ${x(280)} 60C${x(276)} 52 ${x(276)} 34 ${x(280)} 27Z`)
const STRIPES = twin((x) => `M${x(318)} -18C${x(320)} -4 ${x(318)} 10 ${x(322)} 26C${x(312)} 12 ${x(310)} -4 ${x(312)} -18ZM${x(300)} -14C${x(300)} -2 ${x(298)} 8 ${x(300)} 20C${x(290)} 8 ${x(290)} -4 ${x(292)} -13ZM${x(214)} 76C${x(228)} 78 ${x(242)} 84 ${x(252)} 84C${x(240)} 90 ${x(224)} 86 ${x(212)} 84ZM${x(210)} 104C${x(226)} 104 ${x(238)} 108 ${x(248)} 106C${x(238)} 114 ${x(222)} 114 ${x(210)} 112Z`)
const NOSE_PAD = 'M314 66C320 61 340 61 346 66C345 75 338 82 330 86C322 82 315 75 314 66Z'

// Boca escancarada atrás da gata: a garganta, o céu com as cristas, a língua, as gengivas e os quatro caninos.
const MAW = 'M250 104C264 88 300 94 330 98C360 94 396 88 410 104C418 142 396 190 330 200C264 190 242 142 250 104Z'
const THROAT = 'M282 118C300 108 360 108 378 118C382 144 362 166 330 168C298 166 278 144 282 118Z'
const RIDGES = [0, 1, 2, 3].map((k) => `M${288 + k * 4} ${108 + k * 5}Q330 ${98 + k * 5} ${372 - k * 4} ${108 + k * 5}`).join('')
const GUMS = 'M252 106C266 92 300 97 330 101C360 97 394 92 408 106C394 104 360 106 330 109C300 106 266 104 252 106ZM274 178C296 192 364 192 386 178C368 186 292 186 274 178Z'
const TONGUE = 'M284 172C288 150 308 142 330 146C352 142 372 150 376 172C364 188 346 194 330 194C314 194 296 188 284 172Z'
const FANGS = twin((x) => `M${x(262)} 102C${x(262)} 118 ${x(268)} 134 ${x(278)} 146C${x(284)} 132 ${x(286)} 116 ${x(284)} 103ZM${x(286)} 186C${x(284)} 174 ${x(288)} 162 ${x(296)} 154C${x(302)} 164 ${x(304)} 176 ${x(302)} 190Z`)
const FANG_LIGHT = twin((x) => `M${x(265)} 104C${x(266)} 118 ${x(270)} 130 ${x(277)} 140C${x(272)} 128 ${x(270)} 116 ${x(270)} 104Z`)
const TEETH = Array.from({ length: 6 }, (_, k) => `M${304 + k * 9} 106l3.6 9l3.6 -9Z`).join('') + twin((x) => `M${x(388)} 108l4 12l4 -11l3 9l4 -9Z`)
const WHISKERS = [[-6, 92], [2, 100], [10, 108], [16, 118]].map(([dy, y], k) => hair([300, y - 14], [250, y - 26 + dy], [172 - k * 6, y - 20 + dy * 3], 1.8) + hair([360, y - 14], [410, y - 26 + dy], [488 + k * 6, y - 20 + dy * 3], 1.8)).join('')

// Tenugui na testa, com as orelhas por fora, as dobras e as bolinhas do shibori.
const HOOD = 'M208 74C206 30 244 -22 330 -26C416 -22 454 30 452 74C438 42 400 14 330 14C260 14 222 42 208 74Z'
const HOOD_FOLDS = twin((x) => `M${x(212)} 62C${x(222)} 26 ${x(262)} -4 ${x(326)} -10C${x(270)} 4 ${x(232)} 28 ${x(212)} 62ZM${x(222)} 38C${x(240)} 4 ${x(280)} -16 ${x(328)} -20C${x(286)} -8 ${x(248)} 10 ${x(222)} 38Z`)
const HOOD_DOTS = Array.from({ length: 34 }, (_, k): Pt => {
  const [a, r] = [Math.PI * (1.04 + ((k % 17) / 16) * 0.92), k < 17 ? 0.93 : 0.79]
  return [330 + Math.cos(a) * 120 * r, 74 + Math.sin(a) * 100 * r]
})

const TAILS = [tail([[250, 200], [196, 212], [180, 130], [210, 74]], 0.8, 0.2, 13, 9), tail([[410, 200], [464, 212], [480, 130], [450, 74]], 0.8, 0.7, 13, 9)]

// Os dois gatos que dançam ao lado, de tenugui, em silhueta com a borda acesa.
const DANCER = 'M-9 0C-9 -8 -8 -14 -7 -18C-12 -28 -11 -40 -6 -48C-10 -54 -10 -62 -8 -68L-11 -80L-3 -73C-1 -74 1 -74 3 -73L11 -80L8 -68C10 -62 10 -54 6 -48C11 -40 12 -28 7 -18C8 -14 9 -8 9 0H3L0 -14L-3 0Z'
const DANCER_LIMBS = 'M-6 -44C-14 -48 -18 -58 -18 -68M7 -42C15 -40 19 -32 20 -24M7 -20C20 -20 24 -34 18 -46'
const DANCER_CLOTH = 'M-10 -67C-6 -76 6 -76 10 -67C4 -71 -4 -71 -10 -67ZM8 -66L15 -61L12 -58L7 -63Z'
const ONIBI: [number, number, number][] = [[196, 40, 1], [470, 30, 0.9], [206, 160, 0.8], [462, 168, 1.1]]
const FLAME = 'M0 2C-8 2 -12 -5 -10 -12C-9 -20 -3 -24 -1 -36C4 -28 8 -26 9 -18C10 -22 9 -25 8 -28C13 -21 14 -11 10 -4C8 0 4 2 0 2Z'

export function Specter() {
  const def = useDef()
  return (
    <g className="neko-specter">
      <linearGradient id={def.id('specter-fade')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".55" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#000000" />
      </linearGradient>
      <radialGradient id={def.id('specter-eye')}>
        <stop offset="0" stopColor="#FFFFC0" />
        <stop offset=".5" stopColor="#D8F060" />
        <stop offset="1" stopColor="#5E8A1E" />
      </radialGradient>
      <radialGradient id={def.id('specter-aura')}>
        <stop offset="0" stopColor="#7A54B8" stopOpacity={0.55} />
        <stop offset="1" stopColor="#7A54B8" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('specter-blaze')}>
        <stop offset="0" stopColor="#D8FF70" stopOpacity={0.6} />
        <stop offset="1" stopColor="#D8FF70" stopOpacity={0} />
      </radialGradient>
      <mask id={def.id('specter-mask')} maskUnits="userSpaceOnUse" x="120" y="-90" width="420" height="320">
        <rect x="120" y="-90" width="420" height="320" fill={def.url('specter-fade')} />
      </mask>
      <ellipse cx={MID} cy="70" rx="200" ry="150" fill={def.url('specter-aura')} />
      <g mask={def.url('specter-mask')}>
        {TAILS.map((of, i) => (
          <g key={i}>
            <path d={of.body()} fill={SMOKE.skin} />
            <path d={of.rings()} fill={SMOKE.deep} />
            <path d={of.light()} fill="none" stroke={SMOKE.light} strokeWidth={1.4} />
          </g>
        ))}
        {JOWLS.map(({ fill, shade, glint }, i) => (
          <g key={i}>
            <path d={shade} fill={SMOKE.deep} />
            <path d={fill} fill={SMOKE.dark} />
            <path d={glint} fill={SMOKE.light} opacity={0.7} />
          </g>
        ))}
        <path d={EAR} fill={SMOKE.dark} stroke={SMOKE.light} strokeWidth={1.4} />
        <path d={EAR_IN} fill="#6A3060" />
        <path d={EAR_TUFTS} fill={SMOKE.bright} opacity={0.6} />
        <path d={EDGE.fill} fill={SMOKE.dark} />
        <path d={EDGE.glint} fill={SMOKE.bright} opacity={0.7} />
        <path d={pathOf(HEAD)} fill={SMOKE.skin} />
        <Fur of={FUR} tones={SMOKE} />
        <path d={STRIPES} fill={SMOKE.deep} opacity={0.85} />
        <path d={HOOD} fill="#24407A" stroke="#101C3C" strokeWidth={1.4} />
        <path d={HOOD_FOLDS} fill="#0E1A3A" opacity={0.6} />
        <path d={HOOD_DOTS.map(([x, y]) => `M${num(x)} ${num(y)}h.1`).join('')} stroke="#D8DCF0" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
        <path d={MAW} fill="#2A0814" stroke="#0E0410" strokeWidth={3} />
        <path d={THROAT} fill="#08020A" />
        <path d={RIDGES} fill="none" stroke="#7A2A48" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
        <path d={GUMS} fill="#8E3050" />
        <path d={TEETH} fill="#E8DCEA" />
        <path d={TONGUE} fill="#9A2E50" />
        <path d="M330 150C332 164 331 178 328 190M296 164C304 156 316 152 326 153" fill="none" stroke="#D8708A" strokeWidth={2} strokeLinecap="round" opacity={0.6} />
        <path d={FANGS} fill="#F0E8F4" stroke="#7A6A8A" strokeWidth={0.8} />
        <path d={FANG_LIGHT} fill="#FFFFFF" />
        <path d={NOSE_PAD} fill="#7A3A66" stroke="#1A0A20" strokeWidth={1.2} />
        <path d="M318 67C324 64 336 64 342 67C336 69 324 69 318 67Z" fill="#D890B8" opacity={0.7} />
        <path d={WHISKERS} fill="#E8DCF8" opacity={0.8} />
      </g>
      {[280, 380].map((x) => <ellipse key={x} cx={x} cy="44" rx="58" ry="40" fill={def.url('specter-blaze')} />)}
      <path d={EYE} fill={def.url('specter-eye')} stroke="#0E0618" strokeWidth={2.4} />
      <path d={RAYS} stroke="#6A8A1A" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
      <path d={SLIT} fill="#0A040E" />
      <path d={LID} fill={SMOKE.deep} />
      <path d="M288 38h.1M388 38h.1" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${MID + side * 158} 214) scale(${side * 0.9} .9)`}>
          <path d={DANCER_LIMBS} fill="none" stroke="#1A0E2C" strokeWidth={5} strokeLinecap="round" />
          <path d={DANCER} fill="#1A0E2C" stroke="#7A5CB0" strokeWidth={0.7} />
          <path d={DANCER_CLOTH} fill="#34508E" />
          <path d="M-4 -61h.1M4 -61h.1" stroke="#D8F060" strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      {/* Fogos-fátuos (onibi) que rondam o espectro. */}
      {ONIBI.map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
          <g className="neko-onibi" style={{ '--i': i } as CSSProperties}>
            <circle cy="-10" r="26" fill={def.url('neko-soul')} opacity={0.35} />
            <path d={FLAME} fill="#5AB0E8" opacity={0.85} />
            <path d={FLAME} fill="#F0FCFF" transform="translate(0 -1) scale(.5)" />
          </g>
        </g>
      ))}
    </g>
  )
}
