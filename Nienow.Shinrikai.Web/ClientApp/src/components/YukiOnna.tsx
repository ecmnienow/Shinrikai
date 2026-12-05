import { useMemo, type CSSProperties } from 'react'
import { add, at, frame, noise, num, polar, pt, STILL, type Pt } from './art'
import { stageOf, type DragonEvent } from './Dragon'

// Kimono e pele perdem o brilho gelado a cada faixa, puxando para um cinza-azulado de neve suja.
const KIMONO = ['#F8FBFE', '#EEF3F9', '#E2EAF3', '#D4DEE9', '#C7D2DE']
const SKIN = ['#F2F6FB', '#ECF1F7', '#E2E8F0', '#D6DEE8', '#CAD3DF']
const HAIR = '#15181F'
const EDGE = '#7D90A6'
const ICE = '#3D6C9C'
const CRYSTALS = [4, 3, 2, 1, 0]
const CRYSTAL_SPOTS: Pt[] = [[214, 58], [482, 64], [528, 176], [192, 206]]
const SNOW = [30, 22, 14, 6, 0]
// Movimento parado (flutuar, cabelo e barra ao vento): amplitude e duração do ciclo por faixa; derrotada, não se mexe.
const AMPLITUDE = [1, 0.75, 0.5, 0.25, 0]
const CYCLE = [3, 3.4, 4, 4.8, 4.8]
const BREATH = [0.9, 0.7, 0.45, 0.2, 0]
const AURA = [0.55, 0.42, 0.3, 0.16, 0]
const FADE = [1, 1, 0.95, 0.88, 0.82]
const HEAD_TILT = [0, 0, -4, -12, -8]
const PUDDLE = [0, 0, 34, 62, 100]

// Curva suave (Catmull-Rom em cúbicas) passando pelos pontos, sem fechar.
const through = (p: Pt[]) => p.slice(0, -1).map((b, i) => {
  const a = p[Math.max(0, i - 1)]
  const c = p[i + 1]
  const e = p[Math.min(p.length - 1, i + 2)]
  return `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`
}).join('')

// Quadros do SMIL: ondas com múltiplos inteiros do ciclo, então o último quadro repete o primeiro e a volta não salta.
const FRAMES = 12
export const wave = (i: number, n: number, shift: number) => Math.sin(2 * Math.PI * (n * (i / FRAMES) + shift))
export const framesOf = <T,>(amp: number, draw: (i: number) => T) => (amp === 0 ? [draw(0)] : Array.from({ length: FRAMES + 1 }, (_, i) => draw(i)))

/**
 * Mecha de cabelo ao longo de uma espinha cúbica: alarga de w0 para w1, afina de novo no fim e termina em pontas de
 * comprimentos bem diferentes, curvadas para dentro. Devolve o contorno, os fios de brilho por dentro e fios soltos
 * que passam da borda.
 */
export function lock(spine: Pt[], w0: number, w1: number, tips: number, seed: number) {
  const p = (t: number, s: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    const half = (w0 + (w1 - w0) * Math.min(t, 1)) * (1 - 0.45 * Math.min(t, 1) ** 2)
    return [x + nx * half * s, y + ny * half * s]
  }
  const edge = (s: number) => Array.from({ length: 25 }, (_, k) => p(k / 24, s))
  const ends = Array.from({ length: tips }, (_, k) => {
    const s0 = -1 + (2 * k) / tips
    const s1 = -1 + (2 * (k + 1)) / tips
    const mid = (s0 + s1) / 2
    const reach = 1.03 + noise(seed + k) * 0.22
    return `Q${pt(p(1 + (reach - 1) * 0.5, s0 * 0.9))} ${pt(p(reach, mid * 0.7))}Q${pt(p(1 + (reach - 1) * 0.4, s1 * 0.9))} ${pt(p(1, s1))}`
  }).join('')
  const right = edge(1).reverse()
  const sheen = [-0.6, -0.35, -0.1, 0.15, 0.4, 0.65].map((s, k) => {
    const a = 0.04 + noise(seed + 20 + k) * 0.2
    const b = Math.min(1.04, a + 0.55 + noise(seed + 30 + k) * 0.3)
    return `M${pt(p(a, s))}Q${pt(p((a + b) / 2, s * 1.08))} ${pt(p(b, s * 0.9))}`
  }).join('')
  const wisps = Array.from({ length: 6 }, (_, k) => {
    const side = k % 2 ? 1 : -1
    const a = 0.45 + noise(seed + 40 + k) * 0.4
    return `M${pt(p(a, side * 0.92))}Q${pt(p(a + 0.1, side * 1.12))} ${pt(p(a + 0.22, side * (1.05 + noise(seed + 50 + k) * 0.25)))}`
  }).join('')
  return { outline: `M${pt(p(0, -1))}${through(edge(-1))}${ends}L${pt(right[0])}${through(right)}Z`, sheen, wisps }
}

/**
 * Cabelo de trás no quadro i: a espinha desce pelas costas e o vento leva a ponta para a direita, ondulando mais na
 * ponta do que na raiz.
 */
const backHair = (i: number, amp: number) => lock([
  [364, 66],
  [392 + 3 * amp * wave(i, 1, 0.1), 122],
  [398 + 7 * amp * wave(i, 1, 0.35), 196 + 3 * amp * wave(i, 2, 0)],
  [462 + 12 * amp * wave(i, 1, 0.6), 248 + 6 * amp * wave(i, 1, 0.85)],
], 21, 30, 9, 7)
// Derrotada, o tronco deita girando -80° (index.css): esta espinha, para cima no desenho em pé, cai no chão à frente
// da cabeça, com o cabelo derramado.
const FALLEN_HAIR = lock([[364, 66], [344, 41], [312, 18], [296, -26]], 21, 30, 9, 7)
const frontLock = (i: number, amp: number, root: Pt, end: Pt, seed: number) => lock([
  root,
  [root[0] + 3, root[1] + 34],
  [end[0] - 2 + 2 * amp * wave(i, 1, seed * 0.1), end[1] - 34],
  [end[0] + 5 * amp * wave(i, 1, seed * 0.1 + 0.3), end[1]],
], 4.5, 7, 4, seed)

/**
 * Metade de baixo do kimono no quadro i: quadril estreito abrindo até a barra, que se desfaz em tiras de névoa
 * arrastadas pelo vento para a direita (o resto do apagamento é a máscara em degradê).
 */
function hem(i: number, amp: number) {
  const left: Pt = [298 - 4 * amp * wave(i, 1, 0), 266]
  const right: Pt = [454 + 8 * amp * wave(i, 1, 0.3), 252 + 4 * amp * wave(i, 2, 0.1)]
  // Divisões desiguais da barra, para as tiras não saírem com a mesma largura.
  const cuts = [0, 0.1, 0.24, 0.33, 0.47, 0.6, 0.71, 0.86, 1]
  const along = (f: number) => add(left, [(right[0] - left[0]) * f, (right[1] - left[1]) * f])
  const lobes = cuts.slice(0, -1).map((f, k) => {
    const a = along(f)
    const b = along(cuts[k + 1])
    const w = b[0] - a[0]
    const len = 14 + 22 * noise(k + 5) + 7 * amp * wave(i, 1, k * 0.13)
    const lean = 7 + 6 * amp * wave(i, 1, k * 0.11 + 0.2)
    const tip: Pt = [a[0] + w * 0.5 + lean, (a[1] + b[1]) / 2 + len]
    return `C${pt([a[0], a[1] + len * 0.55])} ${pt([tip[0] - w * 0.35, tip[1] - len * 0.3])} ${pt(tip)}C${pt([tip[0] - w * 0.05, tip[1] - len * 0.45])} ${pt([b[0], b[1] + len * 0.5])} ${pt(b)}`
  }).join('')
  return `M330 186C326 212 ${num(left[0] + 14)} 244 ${pt(left)}${lobes}C${num(right[0] - 22)} 234 404 210 396 186Z`
}

// Cristal de neve de seis braços, cada um com um par de galhos.
const crystal = (r: number) => Array.from({ length: 6 }, (_, k) => {
  const a = k * 60 - 90
  const m = polar(r * 0.55, a)
  return `M0 0L${pt(polar(r, a))}M${pt(m)}L${pt(add(m, polar(r * 0.32, a - 50)))}M${pt(m)}L${pt(add(m, polar(r * 0.32, a + 50)))}`
}).join('')
const CRYSTAL = crystal(9)

// Yukiwa (anel de neve), o motivo estampado no kimono: seis pétalas em volta de um miolo.
const yukiwa = (r: number) => Array.from({ length: 6 }, (_, k) => {
  const [x, y] = polar(r * 0.62, k * 60)
  return `M${num(x + r * 0.38)} ${num(y)}a${num(r * 0.38)} ${num(r * 0.38)} 0 1 0 0 .1`
}).join('')
const YUKIWA = yukiwa(7)
const YUKIWA_SPOTS: Pt[] = [[350, 224], [408, 236], [322, 254], [290, 192], [378, 146]]

// Forma animada pelos quadros; com um quadro só (derrotada) ou movimento reduzido, fica parada.
export const flow = (frames: string[], dur: string) => (frames.length > 1 && !STILL ? <animate attributeName="d" values={frames.join(';')} dur={dur} repeatCount="indefinite" /> : null)

// Mecha com contorno, fios soltos e brilho, todos com o mesmo vento.
export function Hair({ frames, dur }: { frames: ReturnType<typeof lock>[]; dur: string }) {
  return (
    <g>
      <path d={frames[0].outline} fill={HAIR}>{flow(frames.map((f) => f.outline), dur)}</path>
      <path d={frames[0].wisps} fill="none" stroke={HAIR} strokeWidth={0.7} strokeLinecap="round">{flow(frames.map((f) => f.wisps), dur)}</path>
      <path d={frames[0].sheen} fill="none" stroke="#7D90AE" strokeWidth={0.7} strokeLinecap="round" opacity={0.45}>{flow(frames.map((f) => f.sheen), dur)}</path>
    </g>
  )
}

// Rachaduras de gelo: brilho largo e claro por baixo, fio escuro por cima.
function Crack({ d }: { d: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#E6F6FF" strokeWidth={2.6} opacity={0.8} />
      <path d={d} stroke={ICE} strokeWidth={0.9} />
    </g>
  )
}

const FACE = 'M354 57C366 57 374 67 374 80C374 93 368 103 359 108C353 111.5 346 111 341 107C337.5 104 336 100 335.5 97C335 95 335.5 94 336 93C334.5 92 333 90 333.2 88.5C333.5 86.5 335 85 335.5 82C335.5 76 336 70 339 65C343 59.5 348 57 354 57Z'
const NECK = 'M344 100C346 108 346 116 343 124L366 124C363 116 363 108 364 100Z'
// Franja repartida ao meio: cobre o alto da testa e desce pelas têmporas.
const CAP = 'M334.5 84C333 68 340 53 354 50.5C369 49 380 59 381 75C381 87 379 98 375 108L372.5 88C371 76 365 67 356 63.5C350 66.5 343 71 338.5 77C337 80 335.8 82 334.5 84Z'
// Kimono amarrado à moda dos mortos (lado direito por cima), como no shiroshōzoku.
export const TORSO = 'M344 118C335 122 327 127 321 134C317 146 319 160 325 174L329 192H395L397 174C401 158 401 144 395 133C389 125 379 120 366 118Z'
export const COLLAR = 'M343 118C350 134 360 152 373 172L379 170C368 150 358 132 351 117Z'
export const UNDER_COLLAR = 'M362 117C359 125 356 133 352 141L356 145C360 136 364 127 368 118Z'
export const OBI = 'M326 168C348 173 374 173 397 166L399 189C375 195 349 195 328 191Z'
export const SLEEVE = 'M331 128C311 128 289 132 266 137L262 157C259 172 258 190 261 206C263 216 268 223 278 224C292 225 306 214 318 200C324 192 329 182 331 170Z'
export const SLEEVE_TORN = 'M331 128C311 128 289 132 266 137L262 157C259 172 258 190 261 206C263 214 266 219 271 222L276 212L281 223C293 223 300 216 304 211L309 218L318 200C324 192 329 182 331 170Z'
export const SLEEVE_BACK = 'M384 128C398 132 407 146 411 162C415 180 421 200 425 218C427 230 420 238 409 238C397 238 390 229 388 214L384 170Z'
export const HAND = 'M265 141C259 140 252 139 246 137.5C242 136.6 238 136.8 234.6 136.4C232.6 136.2 232.4 138.2 234.4 138.8L244.4 140.6C240 141 234.6 141.2 230.4 141.6C228.2 142 228.6 144 230.8 144L244.6 143.6C240.4 144.6 235.4 145.8 231.8 147C230 147.6 230.8 149.6 232.6 149.2L245.6 146.6C242.6 148.2 239.6 150 237.2 151.4C235.6 152.4 236.8 154 238.4 153.4L249 149.2C253 151.6 258 152.6 264 152.6Z'
const FOLDS = 'M342 194C338 220 326 248 314 274M358 196C358 226 352 254 346 282M377 196C381 224 389 250 399 278M391 194C403 216 421 238 441 260'
export const SLEEVE_FOLDS = 'M300 140C298 168 292 196 284 220M318 150C316 172 312 192 304 210M276 146C274 170 270 194 268 214'
const MIST: { cx: number; cy: number; rx: number; delay: number }[] = [
  { cx: 316, cy: 288, rx: 70, delay: 0 },
  { cx: 396, cy: 292, rx: 84, delay: -2.4 },
  { cx: 462, cy: 284, rx: 56, delay: -4.1 },
]
const SHARDS: Pt[] = [[-26, -18], [-34, 6], [-12, 26], [18, -28], [28, 14], [6, -34]]

/**
 * Yuki-onna da batalha, alternativa ao dragão com o mesmo contrato: mulher das neves de kimono branco e cabelo negro
 * comprido, flutuando sobre a névoa (a barra se desfaz em tiras), com o sopro gelado saindo da boca, cristais de neve
 * em volta e nevasca ao fundo. A cada faixa de vida a neve e os cristais diminuem e ela derrete: rachaduras de gelo na
 * manga (≤75%), no rosto e na saia, manga rasgada, gotas pingando e poça no chão (≤50%), olhos se fechando, cabeça e
 * braço caindo (≤25%) e, derrotada, afunda curvada num monte de neve (0). Cabelo e barra ao vento são SMIL; o resto
 * fica no index.css. O único desfoque é o da sombra no chão.
 */
export function YukiOnna({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const amp = AMPLITUDE[s]
  const kimono = KIMONO[s]
  const skin = SKIN[s]
  const dur = `${CYCLE[s] * 2}s`
  const art = useMemo(() => ({
    hair: s === 4 ? [FALLEN_HAIR] : framesOf(amp, (i) => backHair(i, amp)),
    near: framesOf(amp, (i) => frontLock(i, amp, [376, 80], [370, 190], 3)),
    far: framesOf(amp, (i) => frontLock(i, amp, [341, 72], [331, 168], 5)),
    hem: framesOf(amp, (i) => hem(i, amp)),
  }), [amp, s])
  const motion = { '--amp': amp, '--cycle': `${CYCLE[s]}s`, '--breath': BREATH[s] } as CSSProperties

  return (
    <svg className={`yuki s${s} ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Yuki-onna com ${hp} de ${max} pontos de vida`}>
      <defs>
        <radialGradient id="yuki-aura">
          <stop offset="0" stopColor="#BFE3FF" stopOpacity={0.5} />
          <stop offset=".55" stopColor="#8CC4F2" stopOpacity={0.14} />
          <stop offset="1" stopColor="#8CC4F2" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="yuki-cloth" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <stop offset=".45" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#4F6A8C" stopOpacity={0.32} />
        </linearGradient>
        <linearGradient id="yuki-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#4F6A8C" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id="yuki-face" x1="0" y1="0" x2="1" y2=".3">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <stop offset=".5" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#56708F" stopOpacity={0.4} />
        </linearGradient>
        <linearGradient id="yuki-obi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DCE9F6" />
          <stop offset=".5" stopColor="#B4CBE3" />
          <stop offset="1" stopColor="#8CA8C8" />
        </linearGradient>
        <radialGradient id="yuki-iris" cx=".45" cy=".4" r=".6">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".4" stopColor="#A9E2FF" />
          <stop offset="1" stopColor="#3F86C4" />
        </radialGradient>
        <radialGradient id="yuki-blush">
          <stop offset="0" stopColor="#9EC3EA" stopOpacity={0.45} />
          <stop offset="1" stopColor="#9EC3EA" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="yuki-puff">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset=".6" stopColor="#BFDDF5" stopOpacity={0.4} />
          <stop offset="1" stopColor="#BFDDF5" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="yuki-glow">
          <stop offset="0" stopColor="#CFEFFF" stopOpacity={0.8} />
          <stop offset="1" stopColor="#7FC2F5" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="yuki-gust" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset=".6" stopColor="#CBEBFF" stopOpacity={0.4} />
          <stop offset="1" stopColor="#CBEBFF" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="yuki-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8D4F2" stopOpacity={0.7} />
          <stop offset="1" stopColor="#5E93C2" stopOpacity={0.5} />
        </linearGradient>
        <linearGradient id="yuki-drift" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#C9D9EA" />
        </linearGradient>
        {/* A barra se apaga em direção ao chão: opaca até a cintura das pernas, transparente nas tiras. */}
        <linearGradient id="yuki-fade" gradientUnits="userSpaceOnUse" x1="0" y1="232" x2="0" y2="292">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
        <mask id="yuki-hem-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="680" height="330">
          <rect width="680" height="330" fill="url(#yuki-fade)" />
        </mask>
        <filter id="yuki-soft-shadow" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <clipPath id="yuki-face-clip"><path d={FACE} /></clipPath>
        <clipPath id="yuki-sleeve-clip"><path d={s < 2 ? SLEEVE : SLEEVE_TORN} /></clipPath>
        {/* Derrotada, ela afunda: o que passa do chão não aparece. */}
        <clipPath id="yuki-ground"><rect width="680" height="302" /></clipPath>
      </defs>

      <circle cx="362" cy="150" r="170" fill="url(#yuki-aura)" opacity={AURA[s]} />
      {/* Flocos espalhados pela altura toda, para o quadro parado (movimento reduzido) também parecer nevasca. */}
      {Array.from({ length: SNOW[s] }, (_, i) => {
        const y = noise(i + 210) * 290
        return (
          <circle
            key={i}
            className="yuki-snow"
            cx={num(40 + noise(i + 60) * 600)}
            cy={num(y)}
            r={num(0.8 + noise(i + 90) * 1.6)}
            fill="#C6DAEE"
            style={{ '--dx': `${num((noise(i + 120) - 0.3) * 50)}px`, '--from': `${num(-y - 10)}px`, '--to': `${num(300 - y)}px`, '--fall': `${num(5 + noise(i + 150) * 5)}s`, animationDelay: `${num(-noise(i + 180) * 10)}s` } as CSSProperties}
          />
        )
      })}

      <ellipse cx="372" cy="300" rx="120" ry="6" fill="#161A20" opacity={0.25} filter="url(#yuki-soft-shadow)" />
      <path d="M54 300 H646" stroke="currentColor" strokeWidth={1} opacity={0.16} />
      <path d="M150 300C190 293 224 295 252 297C280 292 310 291 340 296C372 290 410 291 444 296C478 292 512 294 540 297C566 294 590 296 610 300Z" fill="url(#yuki-drift)" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />
      {s >= 2 && (
        <g>
          <ellipse cx="368" cy="302" rx={PUDDLE[s]} ry={3 + s} fill="url(#yuki-water)" />
          <path d={`M${368 - PUDDLE[s] * 0.6} 301 Q368 ${299 - s * 0.5} ${368 + PUDDLE[s] * 0.5} 301`} fill="none" stroke="#FFFFFF" strokeWidth={0.8} opacity={0.7} />
          {s < 4 && <ellipse className="yuki-ripple" cx="352" cy="302" rx="10" ry="2" fill="none" stroke="#E6F6FF" strokeWidth={0.8} />}
        </g>
      )}

      <g clipPath="url(#yuki-ground)">
        <g key={event?.id} className={event?.kind}>
          <g className="yuki-pose" opacity={FADE[s]}>
            <g className="yuki-float">
              <g className="yuki-upper">
                <g className="yuki-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                  <Hair frames={art.hair} dur={dur} />
                  <Hair frames={art.far} dur={dur} />
                </g>
                <g className="yuki-far-sleeve">
                  <path d={SLEEVE_BACK} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                  <path d={SLEEVE_BACK} fill="url(#yuki-sleeve)" />
                  <path d="M392 150C396 176 400 200 404 228M402 156C407 180 412 204 418 226" fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.4} />
                </g>
              </g>

              <g className="yuki-skirt" mask="url(#yuki-hem-mask)">
                <path d={art.hem[0]} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5}>{flow(art.hem, dur)}</path>
                <path d={art.hem[0]} fill="url(#yuki-cloth)">{flow(art.hem, dur)}</path>
                <path d={FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.9} opacity={0.45} />
                <path d={FOLDS} fill="none" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.6} transform="translate(3 0)" />
                <g fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5}>
                  {YUKIWA_SPOTS.slice(0, 3).map(([x, y]) => <path key={x} d={YUKIWA} transform={`translate(${x} ${y})`} />)}
                </g>
                {s >= 2 && <Crack d="M386 214L380 226L386 234L379 246M380 226L372 230M386 234L394 240" />}
              </g>

              <g className="yuki-upper">
                <path d={NECK} fill={skin} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
                <path d="M344 112C350 116 358 117 364 112L364 124H343Z" fill="#56708F" opacity={0.22} />
                <path d={TORSO} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                <path d={TORSO} fill="url(#yuki-cloth)" />
                <path d={UNDER_COLLAR} fill="#DCEAF7" stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.5} />
                <path d={COLLAR} fill="#FFFFFF" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
                <path d="M351 117C358 132 367 150 379 170" fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.5} />
                <path d="M330 150C340 156 352 160 362 162M388 140C390 150 392 160 392 168" fill="none" stroke="#6E86A3" strokeWidth={0.7} opacity={0.35} />
                <path d={YUKIWA} transform={`translate(${YUKIWA_SPOTS[4][0]} ${YUKIWA_SPOTS[4][1]})`} fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5} />
                <path d={OBI} fill="url(#yuki-obi)" stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
                <path d="M328 175C350 180 374 180 397 173M329 186C350 190 374 190 398 184" fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.6} />
                <path d="M327 180C350 185 374 184 398 178" fill="none" stroke="#6D8DB5" strokeWidth={1.8} />
                <path d={CRYSTAL} transform="translate(362 183) scale(.42)" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />

                <g className="yuki-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
                  <Hair frames={art.near} dur={dur} />
                  <path d={FACE} fill={skin} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
                  <g clipPath="url(#yuki-face-clip)">
                    <rect x="330" y="55" width="46" height="58" fill="url(#yuki-face)" />
                    <ellipse cx="358" cy="93" rx="7" ry="4" fill="url(#yuki-blush)" />
                    <ellipse cx="339.5" cy="93" rx="3.5" ry="2.5" fill="url(#yuki-blush)" />
                  </g>
                  <path d="M346.5 80Q345 86 343.5 90.5Q345.2 92 347.4 91" fill="none" stroke="#8193AB" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
                  <path d="M351 76Q357 72.6 363.4 74.8M338.6 76.4Q341.6 74.4 345 75.4" fill="none" stroke="#3B4253" strokeWidth={0.8} strokeLinecap="round" />

                  {s < 4 && (
                    <g>
                      {s < 2 && <circle cx="356" cy="82" r="7" fill="url(#yuki-glow)" />}
                      <path d="M351 82.5Q356 78.8 361.6 81.6Q356.6 84.8 351 82.5Z" fill="#F7FBFF" />
                      <circle cx="355.8" cy="82" r="2.3" fill="url(#yuki-iris)" />
                      <circle cx="355.8" cy="82" r="0.8" fill="#1E3550" />
                      {s === 3 && <path d="M350.8 82.6Q356 78.4 361.8 81.4Q356.4 82.2 350.8 82.6Z" fill={skin} />}
                      <path d={s === 3 ? 'M350.6 82.6Q356 81.4 362.2 81.2' : 'M350.6 82.6Q356 78 362.2 81.2l1.4 -.8'} fill="none" stroke="#1D222C" strokeWidth={1.1} strokeLinecap="round" />
                      {s < 3 && (
                        <g>
                          <path d="M338 82.4Q341 79.6 344.6 81.4Q341.4 83.8 338 82.4Z" fill="#F7FBFF" />
                          <circle cx="341.6" cy="81.9" r="1.5" fill="url(#yuki-iris)" />
                        </g>
                      )}
                      <path d={s < 3 ? 'M337.8 82.4Q341 79.2 344.8 81.2' : 'M337.8 82.6Q341 82 344.8 81.6'} fill="none" stroke="#1D222C" strokeWidth={0.9} strokeLinecap="round" />
                    </g>
                  )}
                  {s === 4 && <path d="M351 82.4Q356 84.4 362 81.6M338 82.6Q341 83.8 344.6 82" fill="none" stroke="#1D222C" strokeWidth={1} strokeLinecap="round" />}

                  <path d="M341.4 99Q344 97.8 346 98.6Q348.4 97.8 350.6 99.4Q347 102 343.6 101.2Z" fill="#8E86B0" />
                  <path d="M341.4 99.2Q346 100 350.6 99.4" fill="none" stroke="#4E4870" strokeWidth={0.6} />
                  {s >= 2 && <Crack d="M359.5 86L361.5 92L358.6 97L361 103M361.5 92L366 94.5" />}

                  <path d={CAP} fill={HAIR} />
                  <path d="M353.6 52Q350 58 347 66M357 52.6Q362 58 366 66M344 56Q340 64 338 74M364 54Q372 62 376 76" fill="none" stroke="#7D90AE" strokeWidth={0.7} opacity={0.45} />
                  {s >= 3 && <path d="M356 64C354 76 357 88 356 100C355 106 352 110 350 114" fill="none" stroke={HAIR} strokeWidth={1.4} strokeLinecap="round" />}

                  {BREATH[s] > 0 && (
                    <g transform="translate(339 99)">
                      {[0, 1, 2, 3].map((k) => (
                        <circle key={k} className="yuki-breath" r="7" fill="url(#yuki-puff)" style={{ animationDelay: `${-k * 0.6}s` }} />
                      ))}
                      {[0, 1, 2].map((k) => (
                        <circle key={k} className="yuki-sparkle" r="0.9" fill="#FFFFFF" style={{ animationDelay: `${-k * 0.8}s`, '--dy': `${(k - 1) * 8}px` } as CSSProperties} />
                      ))}
                    </g>
                  )}
                </g>

                <g className="yuki-arm">
                  <path d={HAND} fill={skin} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.6} />
                  <path d="M246 140.4L252 141.4M246.4 143.4L252 143.8M247 146.2L252.6 146" fill="none" stroke="#8193AB" strokeWidth={0.5} opacity={0.6} />
                  <path d={s < 2 ? SLEEVE : SLEEVE_TORN} fill={kimono} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
                  <g clipPath="url(#yuki-sleeve-clip)">
                    <rect x="256" y="126" width="78" height="100" fill="url(#yuki-sleeve)" />
                    <path d={SLEEVE_FOLDS} fill="none" stroke="#6E86A3" strokeWidth={0.8} opacity={0.4} />
                    <path d={YUKIWA} transform={`translate(${YUKIWA_SPOTS[3][0]} ${YUKIWA_SPOTS[3][1]})`} fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5} />
                  </g>
                  <path d="M266 137L262 157" stroke="#DCEAF7" strokeWidth={2.2} strokeLinecap="round" />
                  {s >= 1 && <Crack d="M300 160L306 170L301 178L309 188L304 198M306 170L314 168M301 178L294 182" />}
                  {s >= 2 && s < 4 && (
                    <g fill="#BFE3FF">
                      <path className="yuki-drip" d="M231 149Q233 152 231 154Q229 152 231 149Z" />
                      <path className="yuki-drip" d="M272 224Q274 227 272 229Q270 227 272 224Z" style={{ animationDelay: '-0.9s' }} />
                    </g>
                  )}
                </g>
              </g>
            </g>
          </g>

          <g className="yuki-gust">
            <path d="M246 134L92 92Q66 140 92 188L246 154Z" fill="url(#yuki-gust)" />
            <path d="M236 140L120 116M236 146L104 142M236 150L118 170" fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
          </g>
          <g className="yuki-shards" transform="translate(362 150)">
            {SHARDS.map(([dx, dy], k) => (
              <path key={k} d="M0 -4L2.4 1.6L-2.2 2.4Z" fill="#E6F6FF" stroke={ICE} strokeWidth={0.5} style={{ '--dx': `${dx * 1.6}px`, '--dy': `${dy * 1.6}px` } as CSSProperties} />
            ))}
          </g>
        </g>
      </g>

      {s < 4 && MIST.map(({ cx, cy, rx, delay }) => (
        <ellipse key={cx} className="yuki-mist" cx={cx} cy={cy} rx={rx} ry="14" fill="url(#yuki-puff)" opacity={0.7} style={{ animationDelay: `${delay}s` }} />
      ))}

      {CRYSTAL_SPOTS.slice(0, CRYSTALS[s]).map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className="yuki-crystal" style={{ animationDelay: `${-i * 0.9}s` }}>
            <circle r="18" fill="url(#yuki-glow)" opacity={0.6} />
            <path d={CRYSTAL} fill="none" stroke="#6FA6D8" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
            <path d={CRYSTAL} fill="none" stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" />
          </g>
        </g>
      ))}
    </svg>
  )
}
