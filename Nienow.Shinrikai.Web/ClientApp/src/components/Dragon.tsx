import type { CSSProperties } from 'react'

/** Evento da última correção: golpe do aluno (acertos) ou ataque do dragão (erros). */
export interface DragonEvent {
  kind: 'hit' | 'attack'
  /** Muda a cada correção, para a animação repetir mesmo com o mesmo tipo. */
  id: number
}

const SKIN = ['#9d342b', '#96352e', '#82423b', '#6b514d', '#514b49']
const FAR = ['#54201d', '#51211e', '#49302d', '#3d3331', '#302d2c']
const MEMBRANE = ['#713021', '#713021', '#67352c', '#55413c', '#423b39']
const HEAD_TILT = [0, 0, -4, -12, -30]
const WING_DROOP = [0, 0, 6, 22, 48]
// Movimento parado (cabeça, passos, cauda, asa): amplitude e duração do ciclo por faixa; derrotado, não se mexe.
const AMPLITUDE = [1, 0.7, 0.45, 0.2, 0]
const CYCLE = [1.1, 1.5, 2.1, 3, 3]
const LINE = '#24110f'
const WING = 'M395 165 Q371 117 335 45 Q367 32 420 15 Q457 42 500 30 Q520 66 565 80 Q550 111 575 150 Q524 151 480 182 Z'
const TORN_WING = 'M395 165 L360 95 L335 45 L420 15 L428 30 L440 26 L446 44 Q470 44 500 30 L506 48 L520 58 L512 66 L534 70 L565 80 L552 96 L560 104 Q545 120 575 150 L548 150 L540 140 L528 156 L480 182 Z'

// [x, y, meia largura, altura]
const BACK_SPIKES = [[365, 160, 9, -20], [392, 152, 10, -24], [420, 149, 10, -26], [450, 149, 10, -24], [480, 152, 9, -21], [508, 160, 8, -18]]
const TAIL_SPIKES = [[540, 172, 7, -15], [572, 182, 6, -13], [600, 198, 6, -11], [624, 218, 5, -9]]
const NECK_SPIKES = [[278, 104, 5, -12], [288, 122, 6, -14], [302, 140, 7, -16], [318, 155, 7, -17], [338, 166, 8, -18]]

const spike = ([x, y, w, h]: number[], dx: number) =>
  <path key={x} d={`M ${x - w} ${y} Q ${x - w * 0.3} ${y + 2} ${x + dx} ${y + h} Q ${x + w * 0.35} ${y + 3} ${x + w} ${y} Z`} />

/** Faixa de dano: 0 (intacto) a 4 (derrotado). */
export const stageOf = (hp: number, max: number) => {
  const ratio = max > 0 ? hp / max : 0
  if (ratio > 0.75) return 0
  if (ratio > 0.5) return 1
  if (ratio > 0.25) return 2
  return ratio > 0 ? 3 : 4
}

/** Parte do corpo com volume (gradiente), escamas, textura e contorno de luz. */
function Scaled({ d, fill }: { d: string; fill: string }) {
  return (
    <g>
      <path d={d} fill={fill} stroke={LINE} strokeWidth={2.2} strokeLinejoin="round" />
      <path d={d} fill="url(#dragon-skin-gradient)" opacity={0.72} />
      <path d={d} fill="url(#dragon-scales)" opacity={0.62} />
      <path d={d} fill="url(#dragon-grain)" opacity={0.12} />
      <path d={d} fill="none" stroke="#e9a18a" strokeWidth={1.1} opacity={0.16} />
    </g>
  )
}

/**
 * Dragão da batalha. O desenho se degrada por faixa de vida: cortes (≤75%), chifre quebrado, asa rasgada e
 * sangue (≤50%), cor apagada, cabeça e asa caídas e olho fechando (≤25%), derrota (0). Parado, ele investe com a
 * cabeça, marcha e balança a cauda, cada vez menos conforme se machuca. As animações ficam no index.css; aqui
 * não há filtros (desfoque), que pesariam redesenhados a cada quadro.
 */
export function Dragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const skin = SKIN[s]
  const far = FAR[s]
  const wing = s < 2 ? WING : TORN_WING
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s` } as CSSProperties

  return (
    <svg className="dragon" style={motion} viewBox="0 0 680 330" role="img" aria-label={`Dragão com ${hp} de ${max} pontos de vida`}>
      <defs>
        <linearGradient id="dragon-skin-gradient" x1="0" y1="0" x2=".75" y2="1">
          <stop offset="0" stopColor="#f0a18a" stopOpacity={0.48} />
          <stop offset=".24" stopColor="#bd5542" stopOpacity={0.18} />
          <stop offset=".62" stopColor="#32110f" stopOpacity={0.05} />
          <stop offset="1" stopColor="#100908" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id="dragon-wing-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d47a58" stopOpacity={0.75} />
          <stop offset=".48" stopColor="#713021" stopOpacity={0.28} />
          <stop offset="1" stopColor="#1d0d0b" stopOpacity={0.72} />
        </linearGradient>
        <linearGradient id="dragon-belly-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8b17b" />
          <stop offset=".55" stopColor="#a66d43" />
          <stop offset="1" stopColor="#503326" />
        </linearGradient>
        <linearGradient id="dragon-horn-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0ce" />
          <stop offset=".42" stopColor="#b8a58a" />
          <stop offset="1" stopColor="#51463e" />
        </linearGradient>
        <radialGradient id="dragon-eye-gradient" cx="38%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff3a0" />
          <stop offset=".35" stopColor="#e7a52c" />
          <stop offset="1" stopColor="#8c310e" />
        </radialGradient>
        <pattern id="dragon-scales" width="15" height="12" patternUnits="userSpaceOnUse">
          <path d="M-2 10 Q5 -1 13 8 Q8 13 2 12" fill="#d77a61" fillOpacity={0.12} stroke="#210e0c" strokeWidth={0.8} strokeOpacity={0.48} />
          <path d="M1 10 Q5 5 10 8" fill="none" stroke="#f4b09a" strokeWidth={0.55} strokeOpacity={0.28} />
        </pattern>
        <pattern id="dragon-grain" width="31" height="27" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="6" r=".7" fill="#f7c5a9" />
          <circle cx="19" cy="17" r=".55" fill="#160908" />
          <path d="M24 3l2 1M8 22l3-1" stroke="#f3b39b" strokeWidth={0.6} />
        </pattern>
      </defs>

      <ellipse cx="430" cy="309" rx="190" ry="8" fill="#000" opacity={0.25} />
      <ellipse cx="430" cy="307" rx="130" ry="3" fill="#000" opacity={0.22} />
      <path d="M50 310 L650 310" stroke="currentColor" strokeWidth={1.2} opacity={0.2} />

      <g key={event?.id} className={event?.kind}>
        <g className="dragon-bob">
          <g className="dragon-wing" style={{ transform: `rotate(${WING_DROOP[s]}deg)` }}>
            <path d={wing} fill={MEMBRANE[s]} stroke={LINE} strokeWidth={2.4} strokeLinejoin="round" />
            <path d={wing} fill="url(#dragon-wing-gradient)" opacity={0.7} />
            <path d="M335 45 Q380 70 420 15 M335 45 Q420 80 500 30 M335 45 Q450 100 565 80 M335 45 Q460 130 575 150 M395 165 Q430 117 500 30 M395 165 Q440 145 565 80" fill="none" stroke="#e39a78" strokeWidth={1.2} opacity={0.42} />
            <path d="M335 45 L420 15 M335 45 L500 30 M335 45 L565 80 M335 45 L575 150" fill="none" stroke="#29110e" strokeWidth={4.5} strokeLinecap="round" />
            <path d="M335 45 L420 15 M335 45 L500 30 M335 45 L565 80 M335 45 L575 150" fill="none" stroke="#d18a6b" strokeWidth={1.1} strokeLinecap="round" opacity={0.65} />
            <path d="M395 165 L360 95 L335 45" fill="none" stroke={LINE} strokeWidth={8} strokeLinecap="round" />
            <path d="M335 45 Q322 34 316 38 Q324 40 328 48Z" fill="url(#dragon-horn-gradient)" stroke="#47362d" />
            {s >= 2 && <path d="M470 60 L478 82 L470 96 L482 118" fill="none" stroke="#170b0a" strokeWidth={3} />}
          </g>
        </g>

        <g className="dragon-leg alt" style={{ transformOrigin: '372px 220px' }}>
          <path d="M360 220 Q368 262 362 285 L348 308 Q362 312 380 308 L378 285 Q386 255 384 220Z" fill={far} stroke={LINE} strokeWidth={2} />
          <path d="M356 270 Q366 279 375 273 M351 294l-7 11 M366 296l-3 11" fill="none" stroke="#c17a61" strokeWidth={1.1} opacity={0.35} />
          <path d="M350 307l-5 7 11-3 M365 308l-2 7 10-5" fill="none" stroke="url(#dragon-horn-gradient)" strokeWidth={2} />
        </g>
        <g className="dragon-leg" style={{ transformOrigin: '516px 205px' }}>
          <path d="M505 205 Q530 245 515 272 L522 308 L548 308 L536 270 Q546 240 528 200Z" fill={far} stroke={LINE} strokeWidth={2} />
          <path d="M516 238 Q528 255 521 276 M527 282l8 21" fill="none" stroke="#c17a61" strokeWidth={1.2} opacity={0.35} />
        </g>

        <g className="dragon-bob">
          <g className="dragon-tail">
            <Scaled d="M510 175 Q565 159 612 190 Q660 218 640 267 Q632 287 612 302 Q638 263 622 230 Q590 200 520 228 Z" fill={skin} />
            <path d="M612 302 Q626 285 630 270 L647 258 L632 290Z" fill={far} stroke={LINE} strokeWidth={1.4} />
            <g fill={LINE}>{TAIL_SPIKES.map((p) => spike(p, 4))}</g>
            <path d="M550 184 Q592 185 620 211" fill="none" stroke="#e9a18a" strokeWidth={1.5} opacity={0.28} />
          </g>
          <Scaled d="M335 175 Q370 145 445 148 Q525 150 530 200 Q528 248 445 252 Q375 254 345 232 Q329 214 335 175Z" fill={skin} />
          <path d="M345 232 Q375 254 445 252 Q528 248 530 200 Q515 236 445 240 Q382 242 348 218Z" fill="#160a09" opacity={0.27} />
          <path d="M352 172 Q385 152 445 152 Q505 154 522 178" fill="none" stroke="#ffd0b4" strokeWidth={4} opacity={0.24} strokeLinecap="round" />
          <path d="M348 222 Q380 250 445 248 Q505 246 522 222 Q495 238 445 238 Q388 238 348 210Z" fill="url(#dragon-belly-gradient)" stroke="#573321" strokeWidth={1.5} />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${368 + i * 17} ${228 + Math.sin((i / 8) * Math.PI) * 8} q4 7 1 14`} stroke="#684329" strokeWidth={1.3} opacity={0.65} fill="none" />)}
          <path d="M354 215 Q365 231 382 236 M490 234 Q511 227 520 211" fill="none" stroke="#e6a078" strokeWidth={1.2} opacity={0.24} />
          <g fill={LINE}>{BACK_SPIKES.map((p) => spike(p, 4))}</g>
          <g fill="url(#dragon-horn-gradient)" stroke="#3b201b" strokeWidth={1.1}>
            {BACK_SPIKES.map(([x, y, w, h]) => <path key={x} d={`M${x - w} ${y} Q${x} ${y - 4} ${x + 4} ${y + h} Q${x + 1} ${y + h + 7} ${x - 3} ${y + h + 1}Z`} />)}
          </g>
          {s >= 1 && (
            <>
              <path d="M396 168 L422 196 M408 164 L434 192 M420 162 L444 188" stroke="#5b1717" strokeWidth={4} strokeLinecap="round" />
              <path d="M396 168 L422 196 M408 164 L434 192" stroke="#d85b4c" strokeWidth={1.8} strokeLinecap="round" />
            </>
          )}
          {s >= 2 && <path d="M422 196 Q424 208 420 212 Q416 208 422 196Z M444 188 Q446 200 442 204 Q438 200 444 188Z" fill="#a92321" />}
        </g>

        <g className="dragon-bob">
          <g className="dragon-head" style={{ transform: `rotate(${HEAD_TILT[s]}deg)` }}>
            <Scaled d="M362 172 Q320 160 292 128 Q278 108 274 90 L250 112 Q262 150 300 185 Q325 205 352 222Z" fill={skin} />
            <path d="M254 112 Q265 150 300 182 Q325 202 350 220 L354 208 Q325 190 305 172 Q274 140 264 106Z" fill="url(#dragon-belly-gradient)" stroke="#573321" strokeWidth={1.5} />
            <path d="M264 124 L272 120 M276 140 L284 135 M288 155 L296 150 M304 170 L311 164 M320 184 L327 178 M336 198 L342 192" stroke="#583a2b" strokeWidth={1.5} />
            <g fill={LINE}>{NECK_SPIKES.map((p) => spike(p, 8))}</g>
            <g fill="url(#dragon-horn-gradient)" stroke="#46352c">
              {NECK_SPIKES.map(([x, y, w, h]) => <path key={x} d={`M${x - w} ${y} Q${x} ${y - 3} ${x + 5} ${y + h} Q${x} ${y + h + 5} ${x - w} ${y}Z`} />)}
            </g>
            <path d="M264 80 Q300 60 336 64 Q356 66 366 52 Q360 78 332 76 Q300 74 274 94Z" fill="url(#dragon-horn-gradient)" stroke="#33251f" strokeWidth={1.6} />
            <path d="M272 108 L310 98 L280 114Z M276 116 L314 116 L278 122Z M272 124 L306 134 L270 130Z" fill="#190a09" />

            <path d="M146 114 Q204 108 264 116 L246 130 Q205 140 164 136 Q151 131 146 114Z" fill="#32100e" stroke="#1a0908" strokeWidth={1.5} />
            <Scaled d="M272 120 L246 126 L204 130 L170 126 L156 128 L164 136 L206 140 L248 136 L278 126Z" fill={skin} />
            <path d="M156 128 Q195 135 247 128" fill="none" stroke="#d07a62" opacity={0.4} />
            <path d="M196 139 L200 148 L206 139Z M222 138 L227 146 L232 137Z" fill="#e7d6bd" stroke="#4a2b21" strokeWidth={0.8} />
            <path d="M168 127 L171 119 L174 127Z M184 128 L187 121 L190 128Z M200 129 L203 122 L206 129Z M218 129 L221 123 L224 128Z" fill="#f0dfc8" stroke="#493026" strokeWidth={0.5} />
            {s === 4 && <path d="M166 124 Q160 142 146 140 Q154 134 158 124Z" fill="#9b4b4b" stroke="#542020" />}

            <Scaled d="M282 98 Q276 80 254 70 Q226 72 200 80 Q172 88 150 96 Q138 104 144 112 Q160 114 176 113 L210 112 L246 114 L272 118Z" fill={skin} />
            <path d="M148 105 Q183 89 216 86 Q244 82 262 91" fill="none" stroke="#f0aa8e" strokeWidth={2} opacity={0.35} />
            <path d="M150 112 L154 124 L158 112Z M166 113 L169 121 L172 113Z M184 113 L186 120 L189 113Z M202 112 L204 119 L207 112Z M226 113 L228 119 L231 113Z" fill="#e8d8c1" stroke="#4b2c23" strokeWidth={0.6} />
            <path d="M176 89 L182 95 M190 84 L196 91 M204 80 L209 87 M222 78l5 7" stroke={LINE} strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
            <path d="M156 94 L152 82 L164 92Z M172 88 L170 78 L180 86Z" fill={far} stroke={LINE} />
            <path d="M142 102 Q148 97 156 98 L150 105Z" fill="#170807" />
            <ellipse cx="151" cy="101" rx="2.3" ry="1.2" fill="#080404" />
            <ellipse cx="160" cy="105" rx="1.8" ry="1" fill="#080404" />
            <path d="M206 96 L246 84 L254 90 L222 100Z" fill="#120807" opacity={0.35} />

            {s < 3 && (
              <g>
                <path d="M207 94 Q226 80 246 86 Q250 91 246 96 Q226 101 207 94Z" fill="#160807" stroke="#35120e" strokeWidth={1.3} />
                <ellipse cx="230" cy="91" rx="8" ry="6" fill="url(#dragon-eye-gradient)" />
                <ellipse cx="232" cy="91" rx="2.1" ry="6" fill="#120704" />
                <circle cx="227" cy="88" r="1.8" fill="#fff4d7" />
                <path d="M207 94 Q226 80 246 86" fill="none" stroke="#e5a38a" strokeWidth={1.4} />
              </g>
            )}
            {s === 3 && <path d="M214 94 L240 86 L246 90 L234 93Z" fill="#160807" />}
            {s === 4 && <path d="M222 85 L236 97 M236 85 L222 97" stroke="#160807" strokeWidth={2.8} strokeLinecap="round" />}
            <path d="M198 84 L250 70 L262 78 L246 84 L214 92Z" fill={far} stroke={LINE} strokeWidth={1.5} strokeLinejoin="round" />
            {s < 2 ? (
              <>
                <path d="M254 80 Q286 50 320 44 Q340 40 350 24 Q346 52 320 58 Q290 66 266 96Z" fill="url(#dragon-horn-gradient)" stroke="#3d3029" strokeWidth={1.6} />
                <path d="M268 72 L274 80 M282 60 L287 69 M298 51 L301 60 M314 46 L316 55 M330 42 L331 50" stroke="#756354" strokeWidth={1.2} />
                <path d="M260 79 Q298 51 337 34" fill="none" stroke="#fff0d8" strokeWidth={1.2} opacity={0.7} />
              </>
            ) : (
              <path d="M254 80 Q266 66 282 58 L278 66 L290 68 L280 76 Q272 84 266 96Z" fill="url(#dragon-horn-gradient)" stroke="#46352c" strokeWidth={1.5} />
            )}
            {s < 4 && (
              <g className="dragon-smoke" fill="#b4aaa0">
                <circle cx="140" cy="100" r="4" />
                <circle cx="140" cy="100" r="4" />
                <circle cx="140" cy="100" r="4" />
              </g>
            )}
            {s >= 1 && (
              <>
                <path d="M296 140 L312 156 M304 136 L320 152" stroke="#4e1514" strokeWidth={3.5} strokeLinecap="round" />
                <path d="M296 140 L312 156 M304 136 L320 152" stroke="#c65347" strokeWidth={1.5} strokeLinecap="round" />
              </>
            )}
            {s >= 2 && <path d="M262 94 Q265 106 260 111 Q255 106 262 94Z" fill="#8f201e" />}
            <path d="M177 102 Q188 97 198 99 M184 108 Q195 104 205 106 M239 105l8-3" fill="none" stroke="#e8a18a" opacity={0.42} />
          </g>
        </g>

        <g className="dragon-leg" style={{ transformOrigin: '350px 212px' }}>
          <Scaled d="M352 200 Q318 214 324 250 Q330 270 340 284 L320 308 Q337 313 362 308 L358 284 Q352 258 376 228Z" fill={skin} />
          <path d="M330 230 Q336 250 346 262 M335 260 Q345 271 355 269 M340 284l-13 18" fill="none" stroke={LINE} strokeWidth={1.7} opacity={0.65} />
          <path d="M322 307 Q312 306 310 314 M334 307 Q326 308 325 315 M346 307 Q340 309 340 316" fill="none" stroke="url(#dragon-horn-gradient)" strokeWidth={3.4} strokeLinecap="round" />
          <path d="M310 314l-5 2 7-6 M325 315l-4 2 5-6 M340 316l-3 2 4-6" fill="#eee0c9" stroke="#544338" strokeWidth={0.7} />
        </g>
        <g className="dragon-leg alt" style={{ transformOrigin: '482px 200px' }}>
          <Scaled d="M450 190 Q522 186 520 238 Q514 262 494 272 L502 308 L466 308 L474 274 Q448 256 444 226Z" fill={skin} />
          <path d="M462 206 Q500 200 506 238 M474 274l-5 25" fill="none" stroke={LINE} strokeWidth={1.7} opacity={0.65} />
          <path d="M468 307 Q458 306 456 314 M480 307 Q472 308 471 315 M492 307 Q486 309 486 316" fill="none" stroke="url(#dragon-horn-gradient)" strokeWidth={3.4} strokeLinecap="round" />
          {s >= 2 && (
            <>
              <path d="M478 202 L500 222 M468 228 L486 244" stroke="#4e1514" strokeWidth={4} strokeLinecap="round" />
              <path d="M478 202 L500 222 M468 228 L486 244" stroke="#c65347" strokeWidth={1.5} strokeLinecap="round" />
              <path d="M500 222 Q502 234 498 238 Q494 234 500 222Z" fill="#8f201e" />
            </>
          )}
        </g>
      </g>
    </svg>
  )
}
