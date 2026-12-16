import type { CSSProperties } from 'react'
import { blob, noise, num, samples, useDef, type Pt } from './art'
import type { DragonEvent } from './Dragon'

/**
 * Cenário da Nure-onna: Tatami-ga-ura, em Hamada, no litoral de Iwami (Shimane), onde a lenda diz que ela sai do mar
 * do Japão nas noites de chuva. A plataforma de rocha que o mar aplainou é cortada em placas, como tatames, e salpicada
 * das concreções redondas do lugar, com poças de maré entre elas; ao fundo, o cabo com os pinheiros e o rochedo
 * sagrado com o torii, e o mar escuro quebrando na borda da plataforma.
 *
 * O resto conta a lenda: ela pede a um pescador que segure o seu bebê enquanto lava o cabelo; nas mãos dele o bebê
 * vira pedra, pesada a ponto de não deixá-lo fugir, e o ushi-oni sai do mar para devorá-lo. Na isca o barco do pescador
 * está na rocha, com a lanterna acesa e a capa de palha, e o bebê enrolado espera ao lado. Quando ela se revela, o bebê
 * vira pedra (uma concreção a mais) e o ushi-oni começa a subir do mar, mais perto a cada faixa, com os olhos acesos;
 * a lanterna balança e se apaga (≤50%). A chuva diminui faixa a faixa. Derrotada, a chuva para, as nuvens se abrem,
 * amanhece e o ushi-oni afunda. No ataque dela cai um raio; no golpe do aluno, uma onda estoura na borda da rocha.
 */
const W = 680
const SKY = ['#151B26', '#171E2A', '#1B2330', '#222B38', '#7E8CA6']
const SEA = ['#1A2A33', '#1C2C35', '#1F3038', '#24343C', '#4A6672']
const RAIN = [46, 38, 28, 16, 0]
// Quanto o ushi-oni ainda está afundado em cada faixa: aparece ao sair da isca e chega mais perto; derrotada, afunda.
const SUNK = [64, 44, 26, 12, 80]
const HORIZON = 152
const SHELF = 248

const CLOUDS: [number, number, number, number][] = [[80, 22, 120, 26], [250, 12, 150, 30], [450, 26, 140, 28], [620, 14, 120, 24], [170, 50, 110, 18], [540, 54, 130, 20]]
const HEADLAND = 'M0 108C24 98 46 90 70 94C92 98 110 112 132 124C150 134 170 142 196 148L210 152H0Z'
const PINES: [number, number, number][] = [[16, 102, 12], [38, 94, 15], [60, 92, 13], [84, 98, 11], [108, 112, 9]]
// Pinheiro de costa torto pelo vento: tronco inclinado e copas em nuvem.
const pine = ([x, y, h]: [number, number, number]) => `M${x} ${y}q${num(h * 0.15)} ${num(-h * 0.5)} ${num(h * 0.5)} ${num(-h)}` +
  [0, 1, 2].map((k) => `M${num(x + h * (0.1 + k * 0.2) - h * 0.4)} ${num(y - h * (0.4 + k * 0.28))}h${num(h * (0.9 - k * 0.2))}`).join('')
const ISLET = 'M566 166C570 150 576 132 584 124C590 118 598 116 604 122C612 130 616 146 620 166Z'
const TORII = 'M587 116H603M589 118.5H601M590.4 116V124M599.6 116V124'
const WAVES = Array.from({ length: 7 }, (_, k) => {
  const y = HORIZON + 6 + k * k * 2.2
  const len = 10 + k * 5
  return samples(9).map((u, n) => `M${num(u * W + (noise(k * 13 + n) - 0.5) * 40)} ${num(y + (noise(k * 7 + n) - 0.5) * 3)}q${num(len / 2)} -${num(1 + k * 0.4)} ${len} 0`).join('')
})

// Plataforma de Tatami-ga-ura: placas em perspectiva (juntas fugindo para um ponto no horizonte) e borda batida pelo mar.
const SHELF_PATH = `M0 ${SHELF + 6}C120 ${SHELF}  240 ${SHELF + 8} 360 ${SHELF + 2}C480 ${SHELF - 4} 580 ${SHELF + 6} 680 ${SHELF}V330H0Z`
const VANISH: Pt = [340, 120]
const JOINTS = [270, 290, 314].map((y) => `M0 ${y + 2}Q340 ${y - 3} 680 ${y + 1}`).join('') +
  samples(14).map((u) => {
    const x = -200 + u * 1080
    const t = (SHELF + 6 - VANISH[1]) / (330 - VANISH[1])
    return `M${num(VANISH[0] + (x - VANISH[0]) * t)} ${SHELF + 6}L${num(x)} 330`
  }).join('')
// Concreções redondas, maiores à frente; as que ficam atrás dela não aparecem.
const NODULES: [number, number, number][] = [[46, 306, 13], [128, 318, 10], [214, 262, 6], [470, 266, 7], [536, 312, 14], [618, 278, 9], [656, 316, 11], [292, 322, 8]]
const POOLS: [number, number, number, number][] = [[176, 270, 26, 4], [500, 294, 34, 5], [606, 300, 22, 3.5], [90, 286, 20, 3]]
const FOAM = samples(30).map((u, k) => `M${num(u * W)} ${num(SHELF + 2 + noise(k + 40) * 6)}q6 -4 12 0`).join('')

// Barco do pescador puxado para a rocha: casco, borda, remo, mastro com a lanterna e a capa de palha (mino).
const HULL = 'M30 270C60 276 120 278 172 270C168 282 158 292 140 296H54C42 292 34 282 30 270Z'
const GUNWALE = 'M30 270C60 276 120 278 172 270'
const MINO = 'M102 266C104 258 112 254 120 256C126 262 128 270 126 278C118 280 108 279 100 276Z'
const MINO_STRAW = 'M104 262l-2 14M108 259l-1 18M112 257l0 21M116 257l1 21M120 258l2 19M124 262l2 14'
// Bebê enfaixado deitado na rocha (isca) e a pedra em que ele vira.
const BUNDLE = 'M176 296C176 288 184 284 194 285C206 286 214 290 214 296C214 302 206 305 194 305C184 305 176 302 176 296Z'
const BUNDLE_FOLDS = 'M184 287C188 294 188 300 184 304M194 286C198 294 199 300 196 305M206 288C208 294 208 300 206 304'
const STONE = blob([195, 296], 20, 10, 77, 0.18)

// Ushi-oni: cabeça de touro com chifres e corpo de aranha, subindo do mar entre as ondas.
const OXHEAD = 'M496 150C494 138 500 128 512 126C524 124 534 130 536 142C537 150 534 158 528 162H502C498 160 496 156 496 150Z'
const HORNS = 'M500 132C492 126 488 116 492 108C494 116 498 122 506 126ZM530 130C538 124 542 114 538 106C536 114 532 120 524 124Z'
const OXBODY = 'M480 168C484 154 500 148 516 148C534 148 550 154 556 168Z'
const OXLEGS = 'M486 162C476 150 470 140 462 136M490 160C482 144 478 132 476 120M544 160C554 148 560 138 568 134M540 158C548 142 552 130 552 118'

// Isaribi: os fogos dos barcos de pesca de lula no horizonte do mar do Japão; um se apaga a cada faixa.
const FIRES: Pt[] = [[236, 151], [262, 150], [300, 152], [338, 151], [420, 150], [460, 152], [520, 151]]
const FIRES_LEFT = [7, 5, 3, 1, 0]
// Corda sagrada (shimenawa) no rochedo, com as tiras de papel.
const ROCK_ROPE = 'M570 150Q593 156 616 150'
const ROCK_SHIDE = [580, 593, 606].map((x) => `M${x} 153l-2 3l2 3l-2 3`).join('')
// Algas largadas pela maré na borda da plataforma.
const WRACK = 'M300 254c6 -3 12 2 18 -1c5 -2 9 1 14 0M560 252c5 -2 10 2 16 0c6 -3 10 1 16 -1M90 258c6 -2 10 2 16 0'
// Caranguejos que andam de lado na rocha e fogem quando ela sai da poça.
const CRABS: Pt[] = [[262, 314], [600, 296]]
const crab = ([x, y]: Pt) => `M${x - 5} ${y}a5 3.4 0 0 1 10 0Z` +
  [-1, 1].map((d) => `M${x + d * 4} ${y}l${d * 3} 2M${x + d * 3} ${y}l${d * 3} 3M${x + d * 4} ${y - 2}l${d * 3} -3l${d * 1.6} 1`).join('')
// Relâmpago escondido nas nuvens, piscando de vez em quando enquanto chove.
const GLIMMER = 'M150 10L160 30L152 32L166 54'

// Raio do ataque: ziguezague do céu até o mar.
const BOLT = 'M412 0L398 40L410 42L390 92L404 94L380 150'

export function IwamiShore({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const def = useDef()
  const dawn = s === 4
  const rain = lure ? RAIN[0] : RAIN[s]
  const sunk = lure ? 90 : SUNK[s]
  const lit = lure || s < 2
  return (
    <g>
      <defs>
        <linearGradient id={def.id('iwami-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKY[lure ? 0 : s]} />
          <stop offset="1" stopColor={dawn ? '#E8B48E' : '#38465A'} />
        </linearGradient>
        <linearGradient id={def.id('iwami-sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dawn ? '#9AAAB8' : '#2C3E4A'} />
          <stop offset="1" stopColor={SEA[lure ? 0 : s]} />
        </linearGradient>
        <linearGradient id={def.id('iwami-shelf')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4E4A44" />
          <stop offset=".4" stopColor="#3E3B37" />
          <stop offset="1" stopColor="#2A2826" />
        </linearGradient>
        <radialGradient id={def.id('iwami-nodule')} cx=".38" cy=".32" r=".7">
          <stop offset="0" stopColor="#8A8274" />
          <stop offset=".6" stopColor="#5A544C" />
          <stop offset="1" stopColor="#36322E" />
        </radialGradient>
        <radialGradient id={def.id('iwami-lantern')}>
          <stop offset="0" stopColor="#FFE2A0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFB050" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('iwami-sun')} cy="1">
          <stop offset="0" stopColor="#FFE6B0" stopOpacity={0.95} />
          <stop offset="1" stopColor="#F2A878" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('iwami-eye')}>
          <stop offset="0" stopColor="#FFDA6A" />
          <stop offset=".5" stopColor="#E0401E" stopOpacity={0.8} />
          <stop offset="1" stopColor="#E0401E" stopOpacity={0} />
        </radialGradient>
        <clipPath id={def.id('iwami-under')}><rect width={W} height={HORIZON + 22} /></clipPath>
      </defs>

      <rect width={W} height={HORIZON + 2} fill={def.url('iwami-sky')} />
      {dawn && <ellipse className="iwami-sun" cx="560" cy={HORIZON} rx="150" ry="60" fill={def.url('iwami-sun')} />}
      <g className={dawn ? 'iwami-clouds iwami-part' : 'iwami-clouds'} fill={dawn ? '#5C6478' : '#262E3C'}>
        {CLOUDS.map(([x, y, rx, ry], k) => (
          <path key={k} d={blob([x, y], rx, ry, k * 11 + 3, 0.35)} opacity={0.9 - k * 0.06} style={{ '--drift': `${num(10 + noise(k) * 16)}px` } as CSSProperties} />
        ))}
      </g>
      <path d={HEADLAND} fill="#121820" />
      <g fill="none" stroke="#121820" strokeWidth={4} strokeLinecap="round">
        {PINES.map((p) => <path key={p[0]} d={pine(p)} />)}
      </g>

      <rect y={HORIZON} width={W} height={SHELF - HORIZON + 10} fill={def.url('iwami-sea')} />
      <g className="iwami-swell" fill="none" stroke={dawn ? '#D8E2EA' : '#6E8494'} strokeLinecap="round">
        {WAVES.map((d, k) => <path key={k} d={d} strokeWidth={0.6 + k * 0.15} opacity={0.25 + k * 0.06} style={{ animationDelay: `${num(-k * 0.6)}s` }} />)}
      </g>
      {FIRES.slice(0, lure ? FIRES_LEFT[0] : FIRES_LEFT[s]).map(([x, y], k) => (
        <g key={x} className="iwami-fire" style={{ animationDelay: `${num(-noise(k + 70) * 2)}s` }}>
          <circle cx={x} cy={y} r="4" fill={def.url('iwami-lantern')} />
          <circle cx={x} cy={y} r="0.9" fill="#FFE8B0" />
          <path d={`M${x - 4} ${y + 2}h8`} stroke="#0E1418" strokeWidth={1.2} />
        </g>
      ))}
      <path d={ISLET} fill="#151B22" />
      <path d={ROCK_ROPE} fill="none" stroke="#C8B07A" strokeWidth={1.4} />
      <path d={ROCK_SHIDE} fill="none" stroke="#E8E4D8" strokeWidth={0.8} />
      <path d={TORII} fill="none" stroke="#9A3A2C" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M574 166Q593 162 612 166" fill="none" stroke="#B8C8D2" strokeWidth={0.8} opacity={0.4} />

      {/* O ushi-oni sobe do mar atrás das ondas: o que está abaixo da linha d'água não aparece. */}
      <g clipPath={def.url('iwami-under')}>
        <g className="iwami-oni" style={{ translate: `0 ${sunk}px` }}>
          <path d={OXLEGS} fill="none" stroke="#0E1216" strokeWidth={3.2} strokeLinecap="round" />
          <path d={OXBODY} fill="#0E1216" />
          <path d={HORNS} fill="#2A2420" />
          <path d={OXHEAD} fill="#0E1216" />
          {!dawn && (
            <g className="iwami-oni-eyes">
              <circle cx="508" cy="144" r="5" fill={def.url('iwami-eye')} />
              <circle cx="524" cy="144" r="5" fill={def.url('iwami-eye')} />
            </g>
          )}
          <path d="M480 166q10 -4 20 0q10 -4 20 0q10 -4 20 0q10 -4 20 0" fill="none" stroke="#9AB0BE" strokeWidth={1} opacity={0.6} />
        </g>
      </g>

      <path d={SHELF_PATH} fill={def.url('iwami-shelf')} />
      <path d={JOINTS} fill="none" stroke="#1E1C1A" strokeWidth={1} opacity={0.7} />
      <path d={JOINTS} fill="none" stroke="#7A746A" strokeWidth={0.5} opacity={0.25} transform="translate(0 1.2)" />
      {POOLS.map(([x, y, rx, ry], k) => (
        <g key={k}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={dawn ? '#8EA2B2' : '#26343E'} />
          <ellipse cx={x - rx * 0.2} cy={y - ry * 0.3} rx={rx * 0.5} ry={ry * 0.25} fill="#C8D6E0" opacity={dawn ? 0.5 : 0.18} />
          {rain > 0 && <circle className="iwami-drip" cx={x + (noise(k) - 0.5) * rx} cy={y} r={ry * 0.7} fill="none" stroke="#9AB0BE" strokeWidth={0.5} style={{ animationDelay: `${num(-noise(k + 5) * 2)}s` }} />}
        </g>
      ))}
      {NODULES.map(([x, y, r], k) => (
        <g key={k}>
          <ellipse cx={x + r * 0.3} cy={y + r * 0.55} rx={r * 1.1} ry={r * 0.35} fill="#1A1816" opacity={0.6} />
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.82} fill={def.url('iwami-nodule')} />
          <path d={`M${x - r * 0.5} ${y - r * 0.2}q${num(r * 0.4)} ${num(r * 0.3)} ${num(r * 0.9)} ${num(r * 0.1)}`} fill="none" stroke="#2A2622" strokeWidth={0.6} opacity={0.6} />
        </g>
      ))}
      <path className="iwami-foam" d={FOAM} fill="none" stroke="#C8D6DE" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
      <path d={WRACK} fill="none" stroke="#4A4A26" strokeWidth={2} strokeLinecap="round" />
      {CRABS.map((c) => (
        <g key={c[0]} className="iwami-crab" fill="#8A3A26" stroke="#8A3A26" strokeWidth={0.7} strokeLinecap="round">
          <path d={crab(c)} />
        </g>
      ))}

      <g>
        <ellipse cx="100" cy="296" rx="76" ry="5" fill="#141210" opacity={0.6} />
        <path d="M44 286L20 300M150 290L176 302" stroke="#5A4630" strokeWidth={2.4} strokeLinecap="round" />
        <path d={HULL} fill="#4A3A2A" stroke="#2A2018" strokeWidth={0.8} />
        <path d="M40 280C70 285 120 286 162 280M46 288C76 292 116 292 150 288" fill="none" stroke="#2E241A" strokeWidth={0.7} />
        <path d={GUNWALE} fill="none" stroke="#6A5440" strokeWidth={2.2} />
        <path d="M130 268L176 238" stroke="#6A5440" strokeWidth={2} strokeLinecap="round" />
        <path d={MINO} fill="#7A6A44" stroke="#4A3E26" strokeWidth={0.6} />
        <path d={MINO_STRAW} fill="none" stroke="#5A4C2E" strokeWidth={0.6} />
        <path d="M60 272V200" stroke="#5A4630" strokeWidth={2.2} />
        <path d="M60 204H80" stroke="#5A4630" strokeWidth={1.6} />
        <g className={lit ? 'iwami-lantern' : 'iwami-lantern out'}>
          <path d="M78 204V210" stroke="#2A2018" strokeWidth={0.8} />
          {lit && <circle className="iwami-glow" cx="78" cy="220" r="26" fill={def.url('iwami-lantern')} />}
          <rect x="72" y="210" width="12" height="18" rx="5" fill={lit ? '#F2C878' : '#8A7A62'} stroke="#3A2A1C" strokeWidth={0.8} />
          <path d="M72.4 214H83.6M72 219H84M72.4 224H83.6" stroke="#5A3A20" strokeWidth={0.5} />
          <rect x="74" y="208" width="8" height="2.4" fill="#2A2018" />
          <rect x="74" y="227.6" width="8" height="2.4" fill="#2A2018" />
        </g>
      </g>

      {lure ? (
        <g className="iwami-baby">
          <ellipse cx="196" cy="305" rx="22" ry="3" fill="#141210" opacity={0.6} />
          <path d={BUNDLE} fill="#3E5A7A" stroke="#22344A" strokeWidth={0.7} />
          <path d={BUNDLE_FOLDS} fill="none" stroke="#22344A" strokeWidth={0.6} />
          <circle cx="180" cy="294" r="5.6" fill="#EAD2C0" stroke="#A88A78" strokeWidth={0.5} />
          <path d="M178 294q1 1 2 0M181.6 294q1 1 2 0" fill="none" stroke="#5A4034" strokeWidth={0.5} />
        </g>
      ) : (
        <g className="iwami-stone">
          <ellipse cx="198" cy="306" rx="24" ry="3.4" fill="#141210" opacity={0.6} />
          <path d={STONE} fill={def.url('iwami-nodule')} />
          <path d="M184 290q4 6 2 12M202 288q-2 6 2 14" fill="none" stroke="#2A2622" strokeWidth={0.6} opacity={0.7} />
          <path className="iwami-cloth" d={BUNDLE} fill="#3E5A7A" />
        </g>
      )}

      {rain > 0 && <path className="iwami-glimmer" d={GLIMMER} fill="none" stroke="#C8D4F0" strokeWidth={1.2} />}
      {rain > 0 && (
        <g fill="none" stroke="#A8BCCB" strokeWidth={0.6} strokeLinecap="round">
          {Array.from({ length: Math.ceil(rain / 4) }, (_, k) => {
            const [x, y] = [noise(k + 600) * W, SHELF + 10 + noise(k + 630) * 70]
            return <path key={k} className="iwami-splash" d={`M${num(x - 3)} ${num(y)}l-1 -3M${num(x)} ${num(y)}v-4M${num(x + 3)} ${num(y)}l1 -3`} style={{ animationDelay: `${num(-noise(k + 660) * 0.9)}s` }} />
          })}
        </g>
      )}
      {rain > 0 && (
        <g className="iwami-rain" stroke="#A8BCCB" strokeWidth={0.7} strokeLinecap="round" opacity={0.45}>
          {Array.from({ length: rain }, (_, k) => {
            const [x, y] = [noise(k + 300) * (W + 60) - 30, noise(k + 330) * 330]
            return <path key={k} d={`M${num(x)} ${num(y)}l-5 14`} style={{ animationDelay: `${num(-noise(k + 360) * 0.7)}s` }} />
          })}
        </g>
      )}

      {event?.kind === 'attack' && (
        <g key={event.id}>
          <rect className="iwami-flash" width={W} height="330" fill="#E8F0FF" />
          <path className="iwami-bolt" d={BOLT} fill="none" stroke="#F4F8FF" strokeWidth={2.4} strokeLinejoin="round" />
        </g>
      )}
      {event?.kind === 'hit' && (
        <g key={event.id} className="iwami-spray" fill="#D8E4EA">
          {samples(10).map((u, k) => {
            const at: Pt = [470 + u * 160, SHELF + 2]
            return <circle key={k} cx={num(at[0])} cy={num(at[1])} r={1.4 + noise(k + 80) * 2} style={{ '--dx': `${num((noise(k + 90) - 0.5) * 30)}px`, '--dy': `${num(-20 - noise(k + 95) * 40)}px` } as CSSProperties} />
          })}
          <path d={`M470 ${SHELF + 2}Q550 ${SHELF - 30} 630 ${SHELF + 2}`} fill="none" stroke="#E4EEF2" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
    </g>
  )
}
