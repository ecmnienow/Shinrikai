import type { CSSProperties } from 'react'
import { noise, num, type Pt } from './art'
import type { DragonEvent } from './Dragon'

const VERMILION = '#C8402A'
// Kitsune no yomeiri: as lanternas do casamento das raposas atravessam o morro e se apagam uma a uma a cada faixa.
const LANTERNS = [11, 8, 5, 2, 0]
const PROCESSION: Pt[] = Array.from({ length: 11 }, (_, k) => {
  const t = k / 10
  return [36 + t * 214, 176 - Math.sin(t * Math.PI) * 22 + t * 6]
})
// Nuvens que cobrem a lua aos poucos; derrotada, amanhece.
const CLOUDS: [number, number, number][] = [[600, 64, 1.1], [520, 48, 0.8], [560, 78, 1.3], [470, 70, 0.9]]
const DAWN = [0, 0, 0, 0.12, 1]
const STARS: Pt[] = Array.from({ length: 34 }, (_, k) => [noise(k + 900) * 680, 8 + noise(k + 950) * 130])
// Senbon torii subindo o morro de Inari: do portal grande junto à estrada até o santuário no alto, cada vez menores.
const TORII = Array.from({ length: 9 }, (_, k) => {
  const t = k / 8
  return { x: 612 - t * 66 - Math.sin(t * Math.PI) * 26, y: 292 - t * 112, h: 62 * (1 - t * 0.8), fade: 1 - t * 0.55 }
})
// Raposas do cortejo, de pé e de quimono, andando para a direita com a vara da lanterna à frente; a do meio é a noiva,
// levada no kago por duas carregadoras.
const WALKER = 'M-8 12L-7.4 6C-9.6 4.6 -9.8 1 -8 -1.4L-8.8 -5.6L-6.6 -3.4L-5 -5.8L-4.8 -2C-3 -1.6 -1.4 -0.8 -0.6 0.4L-4 0.6C-3.8 4 -3.6 8 -3 12Z'
const WALKER_TAIL = 'M-8 7C-13 7.4 -15.6 4 -15 0.4C-13.2 3 -11 4.2 -8.4 4.4Z'
const BRIDE = 5
const KAGO = 'M-6 2H6V9H-6Z M-8 2L0 -2L8 2Z'
// Vila ao longe: casas de colmo com a janela acesa, que se apaga ao amanhecer.
const HOUSES: [number, number, number][] = [[64, 210, 1], [104, 206, 0.8], [176, 212, 1.1], [436, 208, 0.9]]
const MINKA = 'M-12 0V-8H12V0Z'
const THATCH = 'M-15 -7L-6 -16H6L15 -7Z'
// Vaga-lumes sobre os arrozais, piscando cada um no seu ritmo.
const FIREFLIES: Pt[] = Array.from({ length: 16 }, (_, k) => [20 + noise(k + 500) * 640, 222 + noise(k + 520) * 56])
const SUSUKI: [number, number, number][] = [[18, 300, 1], [34, 302, 0.8], [52, 300, 0.9], [660, 302, 1], [646, 300, 0.75]]

// Nuvem baixa em três lóbulos, centrada em (0, 0).
const CLOUD = 'M-46 6C-52 -4 -40 -14 -28 -9C-24 -22 -4 -24 4 -12C12 -22 34 -18 34 -6C46 -6 50 6 40 10H-40C-46 10 -48 8 -46 6Z'

// Torii: pilares inclinados para dentro, nuki atravessado, kasagi negro de pontas erguidas sobre o shimaki vermelho.
function Torii({ x, y, h, fade }: { x: number; y: number; h: number; fade: number }) {
  const w = h * 0.86
  const post = h * 0.09
  return (
    <g transform={`translate(${num(x)} ${num(y)})`} opacity={num(fade)}>
      <path d={`M${num(-w * 0.36)} 0L${num(-w * 0.33)} ${num(-h * 0.82)}H${num(-w * 0.33 + post)}L${num(-w * 0.36 + post)} 0Z M${num(w * 0.36)} 0L${num(w * 0.33)} ${num(-h * 0.82)}H${num(w * 0.33 - post)}L${num(w * 0.36 - post)} 0Z`} fill={VERMILION} />
      <rect x={num(-w * 0.44)} y={num(-h * 0.7)} width={num(w * 0.88)} height={num(h * 0.07)} fill={VERMILION} />
      <rect x={num(-w * 0.46)} y={num(-h * 0.86)} width={num(w * 0.92)} height={num(h * 0.07)} fill={VERMILION} />
      <path d={`M${num(-w * 0.56)} ${num(-h * 0.98)}Q0 ${num(-h * 0.9)} ${num(w * 0.56)} ${num(-h * 0.98)}L${num(w * 0.5)} ${num(-h * 0.86)}H${num(-w * 0.5)}Z`} fill="#1E1614" />
      <path d={`M${num(-w * 0.36)} 0h${num(post)}M${num(w * 0.36 - post)} 0h${num(post)}`} stroke="#1E1614" strokeWidth={num(Math.max(1, h * 0.05))} />
    </g>
  )
}

// Raposa de pedra guardiã de Inari, sentada, com o babador vermelho; uma leva a chave, a outra a joia (hōju).
function Guardian({ x, flip, emblem }: { x: number; flip: boolean; emblem: 'key' | 'jewel' }) {
  return (
    <g transform={`translate(${x} 300)${flip ? ' scale(-1 1)' : ''}`}>
      <path d="M-16 0H16V-10H-16Z" fill="#6E6A66" />
      <path d="M-13 -10H13V-16H-13Z" fill="#85807A" />
      <path d="M-8 -16C-12 -28 -10 -44 -4 -52C-2 -58 0 -64 4 -66L6 -74L9 -66C13 -64 15 -60 15 -56C17 -54 20 -53 21 -51C18 -49 14 -48 12 -46C12 -38 14 -28 12 -16Z" fill="#A8A29A" stroke="#5E5A56" strokeWidth={0.6} />
      <path d="M-8 -16C-16 -20 -22 -30 -20 -42C-18 -36 -14 -30 -8 -28Z" fill="#9A948C" stroke="#5E5A56" strokeWidth={0.5} />
      <path d="M-6 -44C0 -40 8 -40 13 -44L12 -36C6 -33 0 -34 -5 -37Z" fill={VERMILION} />
      <circle cx="8" cy="-58" r="0.9" fill="#2A2624" />
      {emblem === 'key'
        ? <path d="M18 -50h6m-2 0v3m2 -3v2" stroke="#D9B44A" strokeWidth={1.2} strokeLinecap="round" />
        : <path d="M19 -54C22 -54 24 -51 23 -48C21 -46 18 -47 18 -50C18 -52 18 -54 19 -54Z" fill="#E7D9A0" stroke="#A88A3A" strokeWidth={0.4} />}
    </g>
  )
}

/**
 * Estrada de campo à noite, onde a nogitsune engana os viajantes: céu estrelado e lua entre nuvens, montes ao longe com o
 * casamento das raposas (kitsune no yomeiri) atravessando o morro numa fila de lanternas, arrozais alagados refletindo
 * a lua, o morro de Inari com o senbon torii subindo até o santuário, as raposas de pedra guardando o portal, susuki à
 * beira da estrada de terra. A cada faixa as lanternas se apagam e as nuvens cobrem a lua; derrotada, amanhece e o
 * feitiço se desfaz: o sol nasce atrás dos montes, a vila apaga as luzes e os vaga-lumes somem. O cortejo são raposas de pé
 * levando as lanternas, com a noiva no kago; o marco de pedra da estrada diz 稲荷道 (estrada de Inari). No ataque dela, as
 * lanternas do cortejo se inflamam.
 */
export function InariRoad({ s, event }: { s: number; event: DragonEvent | null }) {
  return (
    <g className="inari">
      <defs>
        <linearGradient id="inari-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B1128" />
          <stop offset=".7" stopColor="#1E2C52" />
          <stop offset="1" stopColor="#3A4A72" />
        </linearGradient>
        <linearGradient id="inari-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A3A6A" stopOpacity={0.6} />
          <stop offset=".6" stopColor="#C77B7A" stopOpacity={0.7} />
          <stop offset="1" stopColor="#F2B27A" />
        </linearGradient>
        <radialGradient id="inari-moon-glow">
          <stop offset="0" stopColor="#F4EEC8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#F4EEC8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="inari-lantern">
          <stop offset="0" stopColor="#FFD27A" stopOpacity={0.9} />
          <stop offset=".4" stopColor="#F29A3A" stopOpacity={0.35} />
          <stop offset="1" stopColor="#F29A3A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="inari-paddy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2C3B5E" />
          <stop offset="1" stopColor="#1A2438" />
        </linearGradient>
        <linearGradient id="inari-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E5444" />
          <stop offset="1" stopColor="#3A3328" />
        </linearGradient>
        <linearGradient id="inari-reflection" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4EEC8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#F4EEC8" stopOpacity={0} />
        </linearGradient>
      </defs>

      <rect width="680" height="300" fill="url(#inari-sky)" />
      <rect className="inari-dawn" width="680" height="300" fill="url(#inari-dawn)" opacity={DAWN[s]} />
      <g fill="#F4F0DC" opacity={1 - DAWN[s]}>
        {STARS.map(([x, y], k) => <circle key={k} className="inari-star" cx={num(x)} cy={num(y)} r={0.5 + (k % 3) * 0.35} style={{ animationDelay: `${-k * 0.37}s` }} />)}
      </g>

      <circle cx="560" cy="58" r="60" fill="url(#inari-moon-glow)" opacity={1 - DAWN[s] * 0.8} />
      <path d="M560 36A22 22 0 1 0 560 80A30 30 0 0 1 560 36Z" fill="#F4EEC8" opacity={1 - DAWN[s] * 0.6} />
      {CLOUDS.slice(0, s).map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
          <path className="inari-cloud" d={CLOUD} fill="#2E3A5E" opacity={0.85} style={{ animationDelay: `${-i * 3}s` }} />
        </g>
      ))}
      <path className="inari-cloud" d={CLOUD} transform="translate(120 52) scale(1.4)" fill="#26304E" opacity={0.7} />

      {s === 4 && <circle className="inari-sunrise" cx="318" cy="190" r="24" fill="#F7C27A" />}
      <path d="M0 196C40 170 84 156 130 162C176 168 208 150 250 152C290 154 316 172 350 176C390 180 420 160 460 156C500 152 540 170 580 168C620 166 650 150 680 156V230H0Z" fill="#1A2440" />
      <path d="M0 208C30 196 70 186 110 190C150 194 200 176 250 180C300 184 330 196 380 198C430 200 470 186 520 188C570 190 620 200 680 194V236H0Z" fill="#141C34" />

      {HOUSES.map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <path d={MINKA} fill="#0E1424" />
          <path d={THATCH} fill="#1A1A24" />
          <path d="M-6 -16L0 -19L6 -16" fill="none" stroke="#2A2A36" strokeWidth={1} />
          <rect x="-7" y="-6" width="5" height="4" fill="#F2C27A" opacity={0.75 * (1 - DAWN[s])} />
          <rect x="3" y="-6" width="4" height="6" fill="#2A2018" />
        </g>
      ))}

      <g key={event?.id} className={event?.kind === 'attack' ? 'inari-flare' : undefined}>
        {PROCESSION.slice(0, LANTERNS[s]).map(([x, y], k) => (
          <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
            <g className="inari-lantern" style={{ animationDelay: `${num(-noise(k + 60) * 2)}s` } as CSSProperties}>
              <circle r="9" fill="url(#inari-lantern)" />
              <path d="M0 -6V-2" stroke="#2A2018" strokeWidth={0.5} />
              <ellipse cy="0.6" rx="1.6" ry="2.2" fill="#FFD48A" />
              <g fill="#0E1424">
                <path d={WALKER} />
                <path d={WALKER_TAIL} />
                <path d="M-4.4 1L-0.4 -6.4" stroke="#0E1424" strokeWidth={0.7} />
                {k === BRIDE && (
                  <g transform="translate(-22 3)">
                    <path d={KAGO} />
                    <path d="M-18 2H18" stroke="#0E1424" strokeWidth={1} />
                    <path d={WALKER} transform="translate(-12 -1) scale(.9)" />
                    <path d={WALKER} transform="translate(18 -1) scale(.9)" />
                    <rect x="-3" y="3.6" width="6" height="3.6" fill="#F2C98A" opacity={0.6} />
                  </g>
                )}
              </g>
            </g>
          </g>
        ))}
      </g>

      <path d="M0 214H680V290H0Z" fill="url(#inari-paddy)" />
      <path d="M0 228H680M0 246H680M0 266H680" stroke="#3E4C6A" strokeWidth={1.4} opacity={0.7} />
      <path d="M120 214L80 290M300 214L290 290M470 214L500 290" stroke="#3E4C6A" strokeWidth={1.2} opacity={0.6} />
      <rect x="540" y="216" width="40" height="70" fill="url(#inari-reflection)" opacity={1 - DAWN[s] * 0.7} />
      <path d="M546 232h26M548 250h22M552 268h14" stroke="#F4EEC8" strokeWidth={0.8} opacity={0.5 * (1 - DAWN[s])} />
      <g stroke="#4E6A4A" strokeWidth={0.8} strokeLinecap="round" opacity={0.75}>
        {Array.from({ length: 46 }, (_, k) => {
          const x = 8 + (k % 23) * 29 + noise(k + 400) * 8
          const y = k < 23 ? 238 : 258
          return <path key={k} d={`M${num(x)} ${y}l-1.5 -5M${num(x)} ${y}l1.6 -4.6M${num(x)} ${y}v-6`} />
        })}
      </g>

      <g fill="#E6F59A" opacity={1 - DAWN[s]}>
        <g className="inari-gust-drift">
          {FIREFLIES.map(([x, y], k) => (
            <circle key={k} className="inari-firefly" cx={num(x)} cy={num(y)} r="1.1" style={{ animationDelay: `${num(-noise(k + 540) * 5)}s` }} />
          ))}
        </g>
      </g>

      <path d="M520 290C524 262 540 234 566 216C590 200 630 190 680 186V290Z" fill="#18213A" />
      {TORII.slice().reverse().map((t, k) => <Torii key={k} {...t} />)}
      <g transform="translate(546 180)">
        <path d="M-12 0V-10H12V0Z" fill="#4A2A22" />
        <path d="M-16 -10L0 -20L16 -10Z" fill="#1E1614" />
        <rect x="-3" y="-7" width="6" height="7" fill="#FFD27A" opacity={0.7 * (1 - DAWN[s])} />
      </g>

      <path d="M0 288C120 284 240 290 340 288C460 286 580 290 680 288V330H0Z" fill="url(#inari-road)" />
      <path d="M0 304C120 301 260 306 400 303C520 301 600 305 680 303M30 316C160 312 300 318 440 315C560 313 620 317 680 315" stroke="#2C261E" strokeWidth={1.2} opacity={0.5} fill="none" />
      <g fill="#7A6E5C">
        {[[90, 308], [184, 322], [254, 306], [452, 318], [520, 307], [610, 324]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="3" ry="1.4" />)}
      </g>

      {/* Michishirube, o marco de pedra do caminho: "estrada de Inari". */}
      <g transform="translate(108 300)">
        <path d="M-7 0V-38L0 -43L7 -38V0Z" fill="#8E8880" stroke="#5E5A56" strokeWidth={0.6} />
        <path d="M-7 -38L0 -43L7 -38" fill="none" stroke="#B4AEA4" strokeWidth={0.8} />
        <g fontSize="8" textAnchor="middle" fill="#3A3632" fontFamily="serif">
          <text y="-29">稲</text>
          <text y="-19">荷</text>
          <text y="-9">道</text>
        </g>
        <path d="M-9 0H9" stroke="#4A4640" strokeWidth={1.4} />
      </g>

      <Guardian x={572} flip={false} emblem="key" />
      <Guardian x={654} flip emblem="jewel" />

      {SUSUKI.map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          <g className="inari-gust-grass"><g className="inari-susuki" fill="none" strokeLinecap="round" style={{ animationDelay: `${-x * 0.03}s` }}>
            <path d="M0 0C-2 -20 -6 -40 -14 -56M0 0C2 -22 4 -42 10 -60M0 0C-1 -16 0 -30 -4 -46" stroke="#6E7A4E" strokeWidth={1} />
            <path d="M-14 -56C-18 -62 -24 -64 -28 -62M10 -60C12 -66 16 -70 22 -70M-4 -46C-8 -52 -10 -56 -10 -62" stroke="#D9CFA8" strokeWidth={3} opacity={0.8} />
          </g></g>
        </g>
      ))}

      {s === 4 && (
        <g className="inari-morning">
          <ellipse cx="340" cy="232" rx="360" ry="14" fill="#F6E2C8" opacity={0.35} />
          <path d="M0 226C120 220 240 230 360 224C480 218 600 228 680 222" stroke="#FBEBD6" strokeWidth={6} opacity={0.3} fill="none" />
        </g>
      )}
    </g>
  )
}
