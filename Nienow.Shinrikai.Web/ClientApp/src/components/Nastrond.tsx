import type { CSSProperties } from 'react'
import { blob, noise, num, pt, samples, STILL, type Pt } from './art'
import { Layer } from './Graveyard'

/**
 * Náströnd, a praia dos cadáveres da Völuspá (38–39 e 66), por onde o dracolich (Níðhöggr) caminha: um salão longe do
 * sol, de portas voltadas para o norte, tecido de espinhas de serpente, com gotas de veneno caindo pelos respiros do
 * teto; ali os perjuros e os assassinos atravessam rios pesados, e Níðhöggr suga os cadáveres dos mortos. Ao fundo, os
 * montes escuros de onde ele vem (Niðafjöll) e a raiz de Yggdrasil que ele rói; no meio, o salão e os condenados com
 * a água pela cintura; na margem, mortos amortalhados, costelas e os corvos esperando a carniça, mais deles a cada
 * faixa; na frente, o rio de veneno em que ele vadeia. A névoa engrossa a cada faixa e o veneno pinga mais depressa.
 * As camadas correm em parallax como as do cemitério (Layer).
 */
const W = 680
// Linha d'água: o rio vai daqui até o fim do quadro; na isca, o corpo some abaixo dela.
export const WATERLINE = 300
const FAR = '#18221E'
const MID = '#0B100E'
const BANK = '#0E1210'
const SPINE = '#4A4E42'
const VENOM = '#6FD86A'

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
// Relevo de 0 a W, fechado por baixo, com as pontas na altura y para a emenda das cópias não aparecer.
const ridge = (y: number, amp: number, step: number, seed: number, sharp = false) => {
  const n = W / step
  const pts = samples(n).map((u, i): Pt => [u * W, i % n === 0 ? y : y - noise(seed + i) * 2 * amp])
  const line = sharp ? pts.slice(1).map((p) => `L${pt(p)}`).join('') : pts.slice(1).map((p, i) => `Q${pt(pts[i])} ${pt(mid(pts[i], p))}`).join('')
  return `M0 330L${pt(pts[0])}${line}L${pt(pts[n])}L${W} 330Z`
}

// Raiz de Yggdrasil descendo do alto até o chão: grossa em cima e afinando, retorcida, com o lenho ao comprido, as
// radicelas e as mordidas de Níðhöggr (lascas arrancadas, com o lenho claro por dentro).
const ROOT = 'M196 -4C200 44 226 66 220 108C214 148 250 176 292 196C318 208 334 230 330 262L346 262C352 228 338 200 312 184C280 162 264 138 268 106C272 62 256 36 270 -4Z'
const ROOT_GRAIN = 'M212 0C214 44 238 70 232 110C228 146 262 174 300 194C322 206 334 228 336 262M232 0C234 40 252 66 246 106C242 140 270 166 304 186M252 0C250 30 262 58 258 96'
const ROOTLETS = 'M300 190C286 210 264 222 250 250M318 204C330 214 350 222 366 246M226 120C210 130 196 152 190 176M262 140C276 150 290 156 306 158'
const BITES: Pt[] = [[262, 92], [222, 138], [300, 192], [336, 240]]

// Salão de Náströnd: casa longa de teto curvo, as paredes tecidas de espinhas (fileiras de vértebras cruzadas), a
// porta para o norte acesa de verde, cabeças de serpente nas pontas da cumeeira e os respiros do teto pingando veneno.
const HALL = 'M392 262V238Q394 218 404 210Q480 192 556 210Q566 218 568 238V262Z'
const vertebrae = (a: Pt, b: Pt, n: number) => samples(n).map((u) => {
  const [x, y] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
  return `M${num(x - 2.2)} ${num(y)}a2.2 1.5 0 1 0 4.4 0a2.2 1.5 0 1 0 -4.4 0M${num(x)} ${num(y - 1.5)}l-0.6 -2`
}).join('')
const WEAVE = [
  ...samples(8).map((u) => vertebrae([392 + u * 160, 262], [412 + u * 160, 196], 9)),
  ...samples(8).map((u) => vertebrae([412 + u * 160, 262], [392 + u * 160, 196], 9)),
].join('')
const VENTS: Pt[] = [[436, 203], [480, 198], [524, 203]]

// Condenados atravessando o rio do meio com a água pela cintura (x, base, altura, período do balanço).
const WADERS = [[120, 276, 13, 4.2], [168, 278, 11, 5], [604, 276, 12, 4.6]]

// Margem: mortos amortalhados (centro, giro, tamanho), costelas e os poleiros dos corvos, que aparecem por faixa.
const SHROUDS: [Pt, number, number][] = [[[70, 290], -4, 1], [[214, 288], 6, 0.85], [[452, 291], -2, 1.1], [[610, 289], 5, 0.9]]
const RIBS = [[330, 292], [530, 293]]
// Corvos na margem: poleiro, espelhado (olhando para a direita) e faixa em que chegam.
const PERCHES: [Pt, boolean, number][] = [[[66, 283], false, 0], [[222, 282], true, 0], [[300, 290], false, 1], [[460, 284], true, 1], [[540, 288], false, 2], [[600, 282], true, 2], [[150, 291], false, 3], [[390, 291], true, 3]]

// Corpo amortalhado: o linho manchado, as amarras e a cabeça mais estreita à esquerda.
export function Shroud({ at, turn = 0, k = 1 }: { at: Pt; turn?: number; k?: number }) {
  return (
    <g transform={`translate(${pt(at)}) rotate(${turn}) scale(${k})`}>
      {/* Cabeça à esquerda, ombros, o vão da cintura, os joelhos e os pés para cima, sob o pano. */}
      <path d="M-24 -1C-27 -4 -26 -9 -21 -9.5C-18 -10 -16 -8 -15 -9C-12 -11 -6 -10 -3 -8.4C0 -7.6 4 -7.8 8 -8.8C12 -9.6 15 -8 17 -7C19 -9 22 -10 23 -7.6C24.4 -4 23.6 0 20 1.2C8 2.4 -10 2.4 -24 -1Z" fill="#6E6A58" stroke="#16140F" strokeWidth={0.8} />
      <path d="M-15 -8.8V1.6M-6 -9.6V2M4 -7.8V2.1M13 -8.4V1.8" stroke="#2A2620" strokeWidth={1.2} />
      <path d={blob([-2, -4], 7, 2.6, 70, 0.6)} fill="#4A4A2E" opacity={0.6} />
      <path d={blob([15, -3], 4, 2, 74, 0.6)} fill="#5A2A20" opacity={0.45} />
      <path d="M-23 -8C-19 -9.6 -16 -8.4 -14 -9.4C-8 -10.6 -2 -8 2 -8.2C8 -8.8 13 -9.4 17 -7.4M19 -8.6C21 -9.6 22.6 -8.8 23 -7" fill="none" stroke="#B8B096" strokeWidth={0.7} opacity={0.55} />
      <path d="M-24 -1C-10 2 8 2 20 1.2" fill="none" stroke="#050504" strokeWidth={1.4} opacity={0.6} />
    </g>
  )
}

/** Corvo pousado, olhando para a esquerda (ou para a direita, flip), bicando de vez em quando. */
export function Crow({ at, flip, k = 1, seed = 0 }: { at: Pt; flip?: boolean; k?: number; seed?: number }) {
  const dur = 3 + noise(seed) * 3
  return (
    <g transform={`translate(${pt(at)}) scale(${flip ? -k : k} ${k})`}>
      <path d="M-1 -2L-1.6 0M1.2 -2L1.4 0" stroke="#050505" strokeWidth={0.8} />
      <path d="M2 -5C6 -6 10 -5 14 -2.6L9 -2.4C6 -2 3 -2 1 -2.6Z" fill="#0A0A0C" />
      <g>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values="0 0 -3;0 0 -3;-30 0 -3;0 0 -3;0 0 -3" keyTimes="0;0.7;0.78;0.86;1" dur={`${num(dur)}s`} begin={`${num(noise(seed + 1) * dur)}s`} repeatCount="indefinite" />}
        <path d="M-11.5 -9.2L-7.4 -10.4C-6.6 -12.4 -3.4 -12.6 -2.2 -10.8C1 -10.6 5 -8.6 7 -5.8C5 -2.4 1 -1.6 -2 -2.4C-4.2 -3.4 -5.2 -5.8 -5.6 -8.2Z" fill="#0E0E12" stroke="#5E7A6A" strokeWidth={0.45} strokeOpacity={0.7} />
        <path d="M-11.5 -9.2L-7.4 -9.8L-7.6 -8.6Z" fill="#3A3A36" />
        {/* Asa dobrada, com o brilho azulado das penas na luz verde. */}
        <path d="M-3 -8.6C1 -8.6 5 -7 9 -4.4C5 -4 1 -4.4 -2.4 -5.6Z" fill="#16161C" stroke="#4A5E6A" strokeWidth={0.4} />
        <path d="M-3 -9.4C0 -9.4 3 -8.4 5.4 -6.6" fill="none" stroke="#7A9AA8" strokeWidth={0.6} opacity={0.6} />
        <circle cx={-5.6} cy={-10.4} r={0.7} fill={VENOM} />
      </g>
    </g>
  )
}

// Asas do corvo em voo: para cima e para baixo, trocadas pelo SMIL.
const WINGS_UP = 'M-1 0Q-4 -8 -12 -11Q-7 -4 -1 1ZM1 0Q5 -8 13 -11Q8 -4 1 1Z'
const WINGS_DOWN = 'M-1 0Q-4 6 -11 9Q-6 2 -1 1ZM1 0Q5 6 12 9Q7 2 1 1Z'
export function Flying({ k = 1, seed = 0 }: { k?: number; seed?: number }) {
  return (
    <g transform={`scale(${k})`}>
      <path d={WINGS_UP} fill="#0A0A0C">
        {!STILL && <animate attributeName="d" values={`${WINGS_UP};${WINGS_DOWN};${WINGS_UP}`} dur={`${num(0.3 + noise(seed) * 0.15)}s`} repeatCount="indefinite" />}
      </path>
      <path d="M-7 0Q0 -3 8 0Q0 2.4 -7 0ZM-7 0L-10 -0.6L-7 -1.2Z" fill="#0E0E12" />
    </g>
  )
}

// Gota de veneno caindo de at até drop px abaixo, de period em period.
function Drip({ at, drop, period, delay }: { at: Pt; drop: number; period: number; delay: number }) {
  if (STILL) return null
  return (
    <ellipse cx={at[0]} cy={at[1]} rx={0.9} ry={1.6} fill={VENOM} opacity={0}>
      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur={`${period}s`} begin={`${delay}s`} repeatCount="indefinite" />
      <animate attributeName="cy" values={`${at[1]};${at[1]};${at[1] + drop}`} keyTimes="0;0.3;1" calcMode="spline" keySplines="0 0 1 1;0.5 0 1 1" dur={`${period}s`} begin={`${delay}s`} repeatCount="indefinite" />
    </ellipse>
  )
}

const FAR_LAYER = (
  <g>
    <path d={ridge(232, 34, 40, 4100, true)} fill="#141C18" stroke="#2A3A30" strokeWidth={0.8} />
    <path d={ridge(250, 18, 68, 4200)} fill={FAR} />
    <path d={ROOTLETS} fill="none" stroke="#18201C" strokeWidth={3} strokeLinecap="round" />
    <path d={ROOT} fill="url(#nastrond-root)" stroke="#0A0E0C" strokeWidth={1} />
    <path d={ROOT_GRAIN} fill="none" stroke="#0A0E0C" strokeWidth={0.8} opacity={0.7} />
    <path d="M200 0C204 44 228 68 224 108C220 144 250 170 288 190" fill="none" stroke="#3E4E44" strokeWidth={1.2} opacity={0.6} />
    {BITES.map((c, k) => (
      <g key={k}>
        <path d={blob(c, 7, 4, 4150 + k * 7, 0.5, 60)} fill="#5A5444" stroke="#0A0E0C" strokeWidth={0.8} />
        <path d={blob(c, 4, 2, 4170 + k * 7, 0.5, 60)} fill="#2A2820" opacity={0.6} />
      </g>
    ))}
  </g>
)

function MidLayer({ s }: { s: number }) {
  return (
    <g>
      <path d={ridge(266, 5, 85, 4300)} fill={MID} />
      <path d="M0 270H680V280H0Z" fill="#0E1A14" />
      <path d={samples(17).map((u) => `M${num(u * W)} 272h${num(10 + noise(u * 40 + 4400) * 18)}`).join('')} stroke="#2E4A36" strokeWidth={0.6} opacity={0.6} />
      <g>
        <path d={HALL} fill="#121612" />
        <clipPath id="nastrond-hall"><path d={HALL} /></clipPath>
        <g clipPath="url(#nastrond-hall)">
          <path d={WEAVE} fill="none" stroke={SPINE} strokeWidth={0.8} opacity={0.85} />
          <path d="M392 262V196H568V262Z" fill="url(#nastrond-hall-shade)" />
        </g>
        <path d="M400 212Q480 192 560 212" fill="none" stroke="#5A6050" strokeWidth={1.2} />
        {/* Cabeças de serpente nas pontas da cumeeira. */}
        <path d="M404 210C398 204 394 198 388 196L384 198L390 200C392 204 396 208 400 212Z" fill={SPINE} />
        <path d="M556 210C562 204 566 198 572 196L576 198L570 200C568 204 564 208 560 212Z" fill={SPINE} />
        <path d="M466 262V240Q472 234 478 240V262Z" fill="#050806" />
        <path d="M466 262V240Q472 234 478 240V262Z" fill="url(#nastrond-door)" />
        {VENTS.map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx={3.4} ry={1.4} fill="#050806" />)}
        {VENTS.map(([x, y], k) => <Drip key={k} at={[x + 3, y + 1]} drop={24 + k * 6} period={[2.4, 2, 1.7, 1.4, 3][s]} delay={k * 0.7} />)}
      </g>
      {WADERS.map(([x, y, h, dur], k) => (
        <g key={k} transform={`translate(${x} ${y})`} fill="#070A08">
          <g>
            {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-2 1;0 0" dur={`${dur}s`} repeatCount="indefinite" />}
            <path d={`M-3 0C-4 ${num(-h * 0.5)} -2 ${num(-h * 0.8)} 1 ${num(-h * 0.8)}C3 ${num(-h * 0.7)} 4 ${num(-h * 0.4)} 3 0Z`} />
            <circle cx={-1} cy={num(-h * 0.92)} r={num(h * 0.16)} />
            <path d={`M2 ${num(-h * 0.6)}L6 ${num(-h * 0.2)}`} stroke="#070A08" strokeWidth={1.2} />
          </g>
          <ellipse cy={0.5} rx={6} ry={1} fill="none" stroke="#2E4A36" strokeWidth={0.6} />
        </g>
      ))}
    </g>
  )
}

function BankLayer({ s }: { s: number }) {
  return (
    <g>
      <path d={ridge(294, 3, 40, 4500)} fill={BANK} stroke="#2E3E34" strokeWidth={0.9} />
      <path d={samples(34).map((u, k) => `M${num(u * W)} ${num(292 - noise(k + 4600) * 3)}l${num(2 + noise(k + 4700) * 3)} 0.6`).join('')} stroke="#2A302A" strokeWidth={0.8} />
      {SHROUDS.map(([at, turn, k], i) => <Shroud key={i} at={at} turn={turn} k={k} />)}
      {RIBS.map(([x, y], k) => (
        <g key={k} stroke="#6E6A58" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.7}>
          <path d={`M${x - 14} ${y}H${x + 14}`} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${x - 11 + i * 7} ${y}q-4 -9 ${3 + i} -${12 - i}`} />)}
        </g>
      ))}
      {PERCHES.filter(([, , from]) => from <= s).map(([at, flip], k) => <Crow key={k} at={at} flip={flip} k={0.75} seed={k * 7 + 4800} />)}
    </g>
  )
}

// Rio da frente: veneno escuro, com reflexos que correm com o chão e ossos boiando.
const STREAM = (
  <g>
    <path d={`M0 ${WATERLINE}H${W}V330H0Z`} fill="url(#nastrond-stream)" />
    <path d={samples(26).map((u, k) => `M${num(u * W)} ${num(WATERLINE + 3 + noise(k + 4900) * 24)}h${num(8 + noise(k + 5000) * 22)}`).join('')} stroke="#3E7A4A" strokeWidth={0.7} opacity={0.5} />
    {[[90, 318, 12, 20], [260, 324, 10, -30], [420, 316, 13, 10], [590, 322, 9, 60]].map(([x, y, len, turn], k) => (
      <g key={k} transform={`translate(${x} ${y}) rotate(${turn})`} fill="#8A8470" stroke="#8A8470" opacity={0.55}>
        <path d={`M${-len / 2} 0H${len / 2}`} strokeWidth={1.8} />
        {[-1, 1].flatMap((side) => [-1, 1].map((up) => <circle key={`${side}${up}`} cx={(side * len) / 2} cy={up * 1.1} r={1.3} stroke="none" />))}
      </g>
    ))}
    <g transform="translate(330 320) rotate(14)" opacity={0.65}>
      <path d="M-5 0A5 5 0 1 1 5 0L4 3H-4ZM-3 3H3L2.5 5.5H-2.5Z" fill="#8A8470" />
      <circle cx={-2} cy={0.4} r={1.4} fill="#0B0E0C" />
      <circle cx={2} cy={0.4} r={1.4} fill="#0B0E0C" />
    </g>
  </g>
)

export function NastrondDefs() {
  return (
    <defs>
      <linearGradient id="nastrond-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#040506" />
        <stop offset=".55" stopColor="#0C1210" />
        <stop offset="1" stopColor="#2A4030" />
      </linearGradient>
      <linearGradient id="nastrond-root" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#2E3A33" />
        <stop offset=".45" stopColor="#1A221E" />
        <stop offset="1" stopColor="#0C110E" />
      </linearGradient>
      <radialGradient id="nastrond-miasma" cx=".5" cy="1">
        <stop offset="0" stopColor="#4E9A5A" stopOpacity={0.5} />
        <stop offset="1" stopColor="#3E8A4A" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="nastrond-hall-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#000" stopOpacity={0.6} />
      </linearGradient>
      <radialGradient id="nastrond-door" cx=".5" cy=".8">
        <stop offset="0" stopColor={VENOM} stopOpacity={0.6} />
        <stop offset="1" stopColor={VENOM} stopOpacity={0} />
      </radialGradient>
      <linearGradient id="nastrond-stream" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#14281C" />
        <stop offset=".3" stopColor="#0A1610" />
        <stop offset="1" stopColor="#030604" />
      </linearGradient>
      <linearGradient id="nastrond-surface" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A5A36" stopOpacity={0.7} />
        <stop offset=".15" stopColor="#0E2216" stopOpacity={0.55} />
        <stop offset="1" stopColor="#030604" stopOpacity={0.75} />
      </linearGradient>
      <radialGradient id="nastrond-fog">
        <stop offset="0" stopColor="#9AC2A0" stopOpacity={0.18} />
        <stop offset="1" stopColor="#9AC2A0" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="nastrond-bubble" cx=".35" cy=".35">
        <stop offset="0" stopColor="#D8FFC8" stopOpacity={0.9} />
        <stop offset=".6" stopColor={VENOM} stopOpacity={0.35} />
        <stop offset="1" stopColor={VENOM} stopOpacity={0.1} />
      </radialGradient>
      <clipPath id="nastrond-frame"><rect width={W} height={330} rx={14} /></clipPath>
    </defs>
  )
}

/** Cenário de Náströnd (ver o topo do arquivo); speed 0 deixa as camadas paradas, como na isca. */
export function Nastrond({ s, speed }: { s: number; speed: number }) {
  const fog = 0.6 + Math.min(s, 3) * 0.25
  return (
    <svg overflow="hidden">
      <NastrondDefs />
      <g clipPath="url(#nastrond-frame)">
        <rect width={W} height={330} fill="url(#nastrond-sky)" />
        {samples(14).map((u, k) => <circle key={k} cx={num(u * W)} cy={num(6 + noise(k + 5100) * 90)} r={num(0.4 + noise(k + 5120) * 0.5)} fill="#C8D8C0" opacity={num(0.1 + noise(k + 5140) * 0.3)} />)}
        <ellipse cx={340} cy={300} rx={420} ry={120} fill="url(#nastrond-miasma)" />
        <Layer speed={speed} factor={0.05}>
          <g fill="#050706" opacity={0.8}>
            {[[80, 60, 90], [300, 36, 110], [520, 70, 100]].map(([x, y, rx], k) => <path key={k} d={blob([x, y], rx, rx * 0.12, 5200 + k * 7, 0.3)} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={0.12}>{FAR_LAYER}</Layer>
        <Layer speed={speed} factor={0.35}><MidLayer s={s} /></Layer>
        <Layer speed={speed} factor={0.6}>
          <g fill="url(#nastrond-fog)" opacity={fog}>
            {[[90, 268, 130], [330, 262, 120], [560, 272, 150]].map(([x, y, rx], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={rx * 0.13} />)}
          </g>
        </Layer>
        <Layer speed={speed} factor={0.75}><BankLayer s={s} /></Layer>
        <Layer speed={speed} factor={1}>{STREAM}</Layer>
      </g>
    </svg>
  )
}

/**
 * Superfície do rio, na frente de tudo: o veneno translúcido sobre os pés (que vadeiam) e, na isca, sobre o corpo
 * submerso. Num svg interno: o CSS da derrota desce todo g filho direto do desenho.
 */
export function Surface() {
  return (
    <svg overflow="visible">
      <path d={`M0 ${WATERLINE}H${W}V330H0Z`} fill="url(#nastrond-surface)" clipPath="url(#nastrond-frame)" />
      <path d={`M0 ${WATERLINE + 0.5}H${W}`} stroke="#7CC88A" strokeWidth={0.8} opacity={0.35} />
      <path d={`M0 ${WATERLINE + 0.5}H${W}`} stroke="#B8F0B0" strokeWidth={0.6} strokeDasharray="14 30 6 22" opacity={0.4}>
        {!STILL && <animate attributeName="stroke-dashoffset" from="0" to="-72" dur="6s" repeatCount="indefinite" />}
      </path>
    </svg>
  )
}

// Derrotado, os corvos descem um a um sobre a carcaça (poleiro, espelhado, atraso em s).
const CARRION: [Pt, boolean, number][] = [[[214, 300], false, 1.2], [[352, 301], true, 1.9], [[470, 299], false, 2.6], [[560, 301], true, 3.4]]

export function Carrion() {
  return (
    <svg overflow="visible">
      {CARRION.map(([at, flip, delay], k) => (
        <g key={k} className="nastrond-land" style={{ animationDelay: `${delay}s` } as CSSProperties}>
          <Crow at={at} flip={flip} seed={k * 13 + 5600} />
        </g>
      ))}
    </svg>
  )
}
