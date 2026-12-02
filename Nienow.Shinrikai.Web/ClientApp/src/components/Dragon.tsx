import type { CSSProperties } from 'react'

/** Evento da última correção: golpe do aluno (acertos) ou ataque do dragão (erros). */
export interface DragonEvent {
  kind: 'hit' | 'attack'
  /** Muda a cada correção, para a animação repetir mesmo com o mesmo tipo. */
  id: number
}

const SKIN = ['#A32D2D', '#A32D2D', '#93393a', '#7f4a48', '#6b5f5c']
const FAR = ['#791F1F', '#791F1F', '#6d2b2b', '#5f3b39', '#4f4644']
const MEMBRANE = ['#993C1D', '#993C1D', '#8a4228', '#6d4a40', '#5f5450']
// Na derrota, a queda (.dead no index.css) completa a inclinação da cabeça e da asa a partir da faixa anterior.
const HEAD_TILT = [0, 0, -4, -12, -12]
const WING_DROOP = [0, 0, 6, 22, 22]
// Movimento parado (cabeça, passos, cauda, asa): amplitude e duração do ciclo por faixa; derrotado, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.1, 1.5, 2.1, 3, 3]
const LINE = '#3a0e0e'

// [x, y, meia largura, altura]
const BACK_SPIKES = [[365, 160, 9, -20], [392, 152, 10, -24], [420, 149, 10, -26], [450, 149, 10, -24], [480, 152, 9, -21], [508, 160, 8, -18]]
const TAIL_SPIKES = [[540, 172, 7, -15], [572, 182, 6, -13], [600, 198, 6, -11], [624, 218, 5, -9]]
const NECK_SPIKES = [[278, 104, 5, -12], [288, 122, 6, -14], [302, 140, 7, -16], [318, 155, 7, -17], [338, 166, 8, -18]]

const spike = ([x, y, w, h]: number[], dx: number) => <polygon key={x} points={`${x - w},${y} ${x + w},${y} ${x + dx},${y + h}`} />

/** Faixa de dano: 0 (intacto) a 4 (derrotado). */
const stageOf = (hp: number, max: number) => {
  const ratio = max > 0 ? hp / max : 0
  if (ratio > 0.75) return 0
  if (ratio > 0.5) return 1
  if (ratio > 0.25) return 2
  return ratio > 0 ? 3 : 4
}

/** Parte do corpo com as escamas por cima. */
function Scaled({ d, fill }: { d: string; fill: string }) {
  return (
    <>
      <path d={d} fill={fill} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
      <path d={d} fill="url(#dragon-scales)" />
    </>
  )
}

/**
 * Dragão da batalha. O desenho se degrada por faixa de vida: cortes (≤75%), chifre quebrado, asa rasgada e
 * sangue (≤50%), cor apagada, cabeça e asa caídas e olho fechando (≤25%), derrota (0). Parado, ele investe com a
 * cabeça, marcha e balança a cauda, cada vez menos conforme se machuca.
 */
export function Dragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const skin = SKIN[s]
  const far = FAR[s]
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <svg className={`dragon ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img" aria-label={`Dragão com ${hp} de ${max} pontos de vida`}>
      <defs>
        <pattern id="dragon-scales" width="12" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 9 Q6 1 12 9" fill="none" stroke={LINE} strokeWidth={0.9} opacity={0.45} />
        </pattern>
      </defs>
      <ellipse cx="430" cy="309" rx="190" ry="7" fill="#000" opacity={0.12} />
      <path d="M50 310 L650 310" stroke="currentColor" strokeWidth={1.5} opacity={0.3} />

      <g key={event?.id} className={event?.kind}>
        <g className="dragon-bob">
          <g className="dragon-wing" style={{ transform: `rotate(${WING_DROOP[s]}deg)` }}>
            <path
              d={s < 2
                ? 'M395 165 L360 95 L335 45 L420 15 Q452 46 500 30 Q512 70 565 80 Q538 114 575 150 Q520 146 480 182 Z'
                : 'M395 165 L360 95 L335 45 L420 15 L428 30 L440 26 L446 44 Q470 44 500 30 Q506 48 520 58 L512 66 L534 70 Q550 76 565 80 L552 96 L560 104 Q545 120 575 150 L548 150 L540 140 L528 156 Q500 158 480 182 Z'}
              fill={MEMBRANE[s]} stroke={LINE} strokeWidth={2} strokeLinejoin="round"
            />
            {s >= 2 && <path d="M470 60 L478 82 L470 96 L482 118" fill="none" stroke={LINE} strokeWidth={2} />}
            <path d="M335 45 Q380 70 420 15 M335 45 Q420 80 500 30 M335 45 Q450 100 565 80 M335 45 Q460 130 575 150" fill="none" stroke={LINE} opacity={0.5} />
            <path d="M335 45 L420 15 M335 45 L500 30 M335 45 L565 80 M335 45 L575 150" fill="none" stroke={LINE} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M395 165 L360 95 L335 45" fill="none" stroke={LINE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M333 44 Q322 34 316 38 Q324 40 328 48Z" fill="#F1EFE8" stroke="#444441" />
          </g>
        </g>

        <g className="dragon-leg alt front" style={{ transformOrigin: '372px 220px' }}>
          <path d="M360 220 Q368 262 362 285 L348 308 L380 308 L378 285 Q386 255 384 220Z" fill={far} stroke={LINE} strokeWidth={1.5} />
        </g>
        <g className="dragon-leg hind" style={{ transformOrigin: '516px 205px' }}>
          <path d="M505 205 Q530 245 515 272 L522 308 L548 308 L536 270 Q546 240 528 200Z" fill={far} stroke={LINE} strokeWidth={1.5} />
        </g>

        <g className="dragon-bob">
          <g className="dragon-tail">
            <Scaled d="M510 175 Q600 165 640 215 Q660 255 630 290 L612 302 Q640 258 622 230 Q590 200 520 228 Z" fill={skin} />
            <path d="M612 302 L586 316 L603 296 L596 280 L630 290Z" fill={far} stroke={LINE} strokeWidth={1.5} />
            <g fill={LINE}>{TAIL_SPIKES.map((p) => spike(p, 4))}</g>
          </g>
          <Scaled d="M335 175 Q370 145 445 148 Q525 150 530 200 Q528 248 445 252 Q375 254 345 232 Z" fill={skin} />
          <path d="M345 232 Q375 254 445 252 Q528 248 530 200 Q515 236 445 240 Q382 242 345 220Z" fill="#000" opacity={0.16} />
          <path d="M352 172 Q385 152 445 152 Q505 154 522 178" fill="none" stroke="#fff" strokeWidth={3} opacity={0.18} strokeLinecap="round" />
          <path d="M348 222 Q380 250 445 248 Q505 246 522 222 Q495 238 445 238 Q388 238 348 210Z" fill="#FAC775" stroke="#854F0B" />
          <path d="M368 229 L370 241 M388 233 L389 244 M408 235 L408 246 M428 236 L428 247 M448 236 L447 247 M468 235 L466 246 M488 232 L486 243 M506 227 L503 238" stroke="#BA7517" strokeWidth={1.3} />
          <g fill={LINE}>{BACK_SPIKES.map((p) => spike(p, 4))}</g>
          {s >= 1 && <path d="M396 168 L422 196 M408 164 L434 192 M420 162 L444 188" stroke="#E24B4A" strokeWidth={3} strokeLinecap="round" />}
          {s >= 2 && <path d="M422 196 Q424 208 420 212 Q416 208 422 196Z M444 188 Q446 200 442 204 Q438 200 444 188Z" fill="#E24B4A" />}
        </g>

        <g className="dragon-bob">
          <g className="dragon-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
            <Scaled d="M362 172 Q320 160 292 128 Q278 108 274 90 L250 112 Q262 150 300 185 Q325 205 352 222Z" fill={skin} />
            <path d="M254 112 Q265 150 300 182 Q325 202 350 220 L354 208 Q325 190 305 172 Q274 140 264 106Z" fill="#FAC775" stroke="#854F0B" />
            <path d="M264 124 L272 120 M276 140 L284 135 M288 155 L296 150 M304 170 L311 164 M320 184 L327 178 M336 198 L342 192" stroke="#BA7517" strokeWidth={1.3} />
            <g fill={LINE}>{NECK_SPIKES.map((p) => spike(p, 8))}</g>
            <path d="M264 80 Q300 60 336 64 Q356 66 366 52 Q360 78 332 76 Q300 74 274 94Z" fill="#888780" stroke="#2C2C2A" strokeWidth={1.5} />
            <path d="M272 108 L310 98 L280 114Z M276 116 L314 116 L278 122Z M272 124 L306 134 L270 130Z" fill={LINE} />
            <path d="M146 114 L208 112 L264 116 L246 124 L204 128 L160 124Z" fill="#2a0808" />
            <Scaled d="M272 120 L246 126 L204 130 L170 126 L156 128 L164 136 L206 140 L248 136 L278 126Z" fill={skin} />
            <path d="M196 139 L200 148 L206 139Z M222 138 L227 146 L232 137Z" fill={LINE} />
            <path d="M168 127 L171 119 L174 127Z M184 128 L187 121 L190 128Z M200 129 L203 122 L206 129Z M218 129 L221 123 L224 128Z" fill="#F1EFE8" />
            {s === 4 && <path d="M166 124 Q160 142 146 140 Q154 134 158 124Z" fill="#ED93B1" stroke="#993556" />}
            <Scaled d="M282 98 L276 80 L254 70 L226 72 L200 80 L172 88 L150 96 L138 104 L144 112 L160 114 L176 113 L210 112 L246 114 L272 118 Z" fill={skin} />
            <path d="M150 112 L154 124 L158 112Z M166 113 L169 121 L172 113Z M184 113 L186 120 L189 113Z M202 112 L204 119 L207 112Z M226 113 L228 119 L231 113Z" fill="#F1EFE8" />
            <path d="M176 89 L182 95 M190 84 L196 91 M204 80 L209 87" stroke={LINE} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
            <path d="M156 94 L152 82 L164 92Z M172 88 L170 78 L180 86Z" fill={LINE} />
            <path d="M142 102 L156 98 L150 104Z" fill="#2a0808" />
            <path d="M206 96 L246 84 L254 90 L222 100Z" fill="#000" opacity={0.25} />
            {s < 3 && (
              <>
                <path d="M214 94 L240 86 L246 90 L222 97Z" fill="#FAC775" stroke="#2a0808" />
                <path d="M231 88 L232 95" stroke="#2a0808" strokeWidth={2.2} strokeLinecap="round" />
              </>
            )}
            {s === 3 && <path d="M214 94 L240 86 L246 90 L234 93 Z" fill="#2a0808" />}
            {s === 4 && <path d="M224 86 L236 96 M236 86 L224 96" stroke="#2C2C2A" strokeWidth={2.5} strokeLinecap="round" />}
            <path d="M198 84 L250 70 L262 78 L246 84 L214 92Z" fill={far} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
            {s < 2 ? (
              <>
                <path d="M254 80 Q286 50 320 44 Q340 40 350 24 Q346 52 320 58 Q290 66 266 96Z" fill="#F1EFE8" stroke="#444441" strokeWidth={1.5} />
                <path d="M268 72 L274 80 M282 60 L287 69 M298 51 L301 60 M314 46 L316 55 M330 42 L331 50" stroke="#888780" strokeWidth={1.2} />
              </>
            ) : (
              <path d="M254 80 Q266 66 282 58 L278 66 L290 68 L280 76 Q272 84 266 96Z" fill="#F1EFE8" stroke="#444441" strokeWidth={1.5} />
            )}
            {s < 4 && (
              <g className="dragon-smoke" fill="#B4B2A9">
                <circle cx="140" cy="100" r="4" />
                <circle cx="140" cy="100" r="4" />
                <circle cx="140" cy="100" r="4" />
              </g>
            )}
            {s >= 1 && <path d="M296 140 L312 156 M304 136 L320 152" stroke="#E24B4A" strokeWidth={2.5} strokeLinecap="round" />}
            {s >= 2 && <path d="M262 94 Q265 106 260 111 Q255 106 262 94Z" fill="#E24B4A" />}
          </g>
        </g>

        <g className="dragon-leg front" style={{ transformOrigin: '350px 212px' }}>
          <Scaled d="M352 200 Q318 214 324 250 Q330 270 340 284 L320 308 L362 308 L358 284 Q352 258 376 228 Z" fill={skin} />
          <path d="M330 230 Q336 250 346 262" fill="none" stroke={LINE} strokeWidth={1.5} opacity={0.6} />
          <path d="M322 307 Q312 306 310 314 M334 307 Q326 308 325 315 M346 307 Q340 309 340 316" fill="none" stroke="#F1EFE8" strokeWidth={3} strokeLinecap="round" />
        </g>
        <g className="dragon-leg alt hind" style={{ transformOrigin: '482px 200px' }}>
          <Scaled d="M450 190 Q522 186 520 238 Q514 262 494 272 L502 308 L466 308 L474 274 Q448 256 444 226Z" fill={skin} />
          <path d="M462 206 Q500 200 506 238" fill="none" stroke={LINE} strokeWidth={1.5} opacity={0.6} />
          <path d="M468 307 Q458 306 456 314 M480 307 Q472 308 471 315 M492 307 Q486 309 486 316" fill="none" stroke="#F1EFE8" strokeWidth={3} strokeLinecap="round" />
          {s >= 2 && (
            <>
              <path d="M478 202 L500 222 M468 228 L486 244" stroke="#E24B4A" strokeWidth={3} strokeLinecap="round" />
              <path d="M500 222 Q502 234 498 238 Q494 234 500 222Z" fill="#E24B4A" />
            </>
          )}
        </g>
      </g>
    </svg>
  )
}
