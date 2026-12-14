import { useEffect, useRef, type CSSProperties } from 'react'
import { add, blob, noise, num, polar, pt, STILL, type Pt } from './art'
import { Asuka, flashEvery, Palanquin } from './Asuka'
import { useTurnOn } from './BakeDanuki'
import { stageOf, type DragonEvent } from './Dragon'
import {
  AMPLITUDE, CLENCH, CYCLE, DISCHARGE, DROOP, DUST, EAR_FLAT, FALLEN, FLYING, HALF, HIT, HIT_AT, IMPACT, L, LUNGE, MOUTH, PUPIL_SLIT,
  RECOIL, ROAR, ROOT, RyuDefs, RyuHead, RyuLook, SCALE_SHARD, SEGMENTS, SHARDS, SHED, Spine, SPLASH, type Look,
} from './Ryu'

/**
 * Visual do corpo do Ryū para o deus do trovão: pele amarelo-ouro com as listras de tigre do Raijin, juba e
 * barbatanas azul-tempestade com o miolo branco de relâmpago e galhada escura de bronze. Sem as nuvens zuiun nem a
 * kanju, que são do Ryū.
 */
const LOOK: Look = {
  id: 'thunder',
  skin: ['#E9B820', '#DFAE22', '#C9A030', '#A89048', '#8A7E5C'],
  belly: ['#F8EDC0', '#F0E4B8', '#E2D6AE', '#CCC2A4', '#B4AE9C'],
  fin: ['#3E52B4', '#3C4EA6', '#46558E', '#555C78', '#5C5F68'],
  flame: ['#CDEBFF', '#C0E0FA', '#A8C6DC', '#94A4B0', '#80868A'],
  horn: ['#3A2C1C', '#3A2C1C', '#4A3C2C', '#5A4E40', '#5E564C'],
  stripe: ['#3A2208', '#3A2410', '#3E2C18', '#463A2A', '#4A4234'],
  edge: '#4A2E06',
  shadow: '#3A2200',
  sheen: '#FFF6C8',
  gold: '#FFFFFF',
  strand: '#141C48',
  plate: '#9A8048',
  ground: '#6A5A40',
  wisps: false,
  jewel: false,
  anatomy: 'thunder',
  // Crista de raio: branca-azulada enquanto ele comanda a tempestade, apagando a cada faixa.
  crest: ['#E4F4FF', '#CFE8FA', '#A8C8DC', '#8A9CA8', '#6E767C'],
}
const BLOOD = '#7E1F19'
const LURE = 0.875
const REVEAL_MS = 2200
const HIDE_MS = 1500

// Raio quebrado de a até b, desviando para os lados (jag) em steps pontos.
const jagged = (a: Pt, b: Pt, steps: number, jag: number, seed: number) => `M${pt(a)}${Array.from({ length: steps - 1 }, (_, k) => {
  const t = (k + 1) / steps
  return `L${pt([a[0] + (b[0] - a[0]) * t + (noise(seed + k) - 0.5) * jag, a[1] + (b[1] - a[1]) * t + (noise(seed + k + 50) - 0.5) * jag])}`
}).join('')}L${pt(b)}`

/**
 * Ataque: o trovão. Atrás da cabeça surge o anel de tambores do deus do trovão (raiko, com o mitsudomoe pintado no
 * couro), que gira e ecoa; da boca sai o raio em direção ao aluno, com os galhos e o clarão em volta.
 */
const DRUM_CENTER: Pt = [-20, -30]
const DRUM_RADIUS = 84
const DRUMS = Array.from({ length: 8 }, (_, k) => add(DRUM_CENTER, polar(DRUM_RADIUS, k * 45 - 90)))
const TOMOE = 'M-1.5 -2.6A1.5 1.5 0 1 1 1.5 -2.6Q1.8 0 3.3 1.8Q0 1.4 -1.1 -1.3Z'
const BOLT = jagged(MOUTH, [-420, 30], 12, 26, 3400)
const BOLT_FORKS = [3, 6, 9].map((k) => {
  const from: Pt = [MOUTH[0] - k * 26, MOUTH[1] + (noise(3400 + k) - 0.5) * 20]
  return jagged(from, add(from, [-46 - noise(3420 + k) * 20, (k % 2 ? 1 : -1) * (24 + noise(3430 + k) * 16)]), 4, 10, 3440 + k * 5)
}).join('')
const BOLT_GLOW = 'M-98 0C-180 -16 -300 -30 -420 -10Q-430 30 -420 60C-300 50 -180 26 -98 6Z'
// Na derrota, as últimas faíscas fugindo do corpo e apagando.
const FIZZLE = [3, 6, 9, 12, 16, 20, 24].map((i, k): [number, number] => [i, (noise(k + 3650) - 0.5) * 14])

/**
 * Lápide de Sugaru, que o imperador mandou pôr na colina com a inscrição 取雷栖軽之墓 ("túmulo de Sugaru, que pegou o
 * trovão"). Aparece quando o dragão já está exausto (≤25%); derrotado, ele cai sobre ela, a pedra racha e as metades
 * se fecham em volta do pescoço: preso na fenda, como no Ryōiki. front é a parte que fica na frente do corpo.
 */
const STELE: Pt = [152, 286]
const STONE = 'M-13 0V-58Q-13 -66 0 -70Q13 -66 13 -58V0Z'
function Stele({ s, front }: { s: number; front?: boolean }) {
  const split = s === 4
  if (front) return split ? (
    <g transform={`translate(${pt(STELE)})`} className="thunder-clamp">
      <path d="M-13 -46L-9 -51L-5 -47L-1.6 -50L-0.6 -36L-2.4 -20L-1.4 0H-13Z" fill="#9A968C" transform="rotate(-6 -7 0)" stroke="#4A4840" strokeWidth={0.6} />
      <path d="M2.4 -50L6 -46L9 -51L13 -47V0H3L4 -20L1.6 -36Z" fill="#8A867C" transform="rotate(6 7 0)" stroke="#4A4840" strokeWidth={0.6} />
      <path d="M-11 -40l3 2M-10 -22l2 3M6 -34l3 1M8 -14l2 3" stroke="#5A564E" strokeWidth={0.6} />
      <path d="M-14 0H14V5H-14Z" fill="#6E6A60" />
      {[0, 1, 2].map((k) => <path key={k} className="thunder-fizzle" d={jagged([0, -18 + k * 7], [(k - 1) * 9, -30 + k * 5], 3, 5, 3700 + k * 4)} fill="none" stroke="#FFF2A0" strokeWidth={0.9} style={{ '--i': k } as CSSProperties} />)}
    </g>
  ) : null
  return (
    <g transform={`translate(${pt(STELE)})`} className="thunder-stele">
      <ellipse cy="3" rx="22" ry="3" fill="#1A1410" opacity={0.35} />
      <path d="M-18 0H18V5H-18Z" fill="#6E6A60" />
      <g transform={split ? 'rotate(-5 -6 -36)' : undefined}>
        <path d={STONE} fill="#9A968C" stroke="#4A4840" strokeWidth={0.8} />
        <path d="M6 -64Q12 -60 12 -54V-2" fill="none" stroke="#6A665E" strokeWidth={2.2} opacity={0.5} />
        <path d="M-11 -56Q-11 -62 -2 -66" fill="none" stroke="#D8D4C8" strokeWidth={0.8} opacity={0.6} />
        <path d="M-12 -8q4 -3 8 0q-3 2 -8 0ZM8 -40q3 -2 5 1q-2 1 -5 -1Z" fill="#5A7A44" opacity={0.8} />
        <text x="0" y="-60" fontSize="7.4" fill="#3A3830" fontFamily="serif" textAnchor="middle" style={{ writingMode: 'vertical-rl' } as CSSProperties}>取雷栖軽之墓</text>
        {split && <path d="M1 -70L-1 -60L2 -52L-1 -44L1.6 -36" fill="none" stroke="#2A2822" strokeWidth={1.4} strokeLinejoin="round" />}
      </g>
    </g>
  )
}

// Tambor do raiko: o couro com o mitsudomoe, o aro com as tachas e a sombra do corpo do tambor atrás.
function Drum({ at: [x, y], k }: { at: Pt; k: number }) {
  return (
    <g transform={`translate(${num(x)} ${num(y)})`}>
      <g className="thunder-drum" style={{ '--i': k } as CSSProperties}>
        <ellipse cx="1.6" cy="1.2" rx="9" ry="9" fill="#5A1E14" />
        <circle r="9" fill="#B8342A" stroke="#3A120C" strokeWidth={0.8} />
        <circle r="6.8" fill="#EADCB8" />
        {[0, 120, 240].map((r) => <path key={r} d={TOMOE} fill="#2A1C12" transform={`rotate(${r})`} />)}
        {Array.from({ length: 8 }, (_, j) => <circle key={j} cx={num(Math.cos((j * Math.PI) / 4) * 7.9)} cy={num(Math.sin((j * Math.PI) / 4) * 7.9)} r="0.6" fill="#E8C060" />)}
      </g>
    </g>
  )
}

function Drums({ attack }: { attack: number | null }) {
  return attack === null ? null : (
    <g key={`drums-${attack}`} className="thunder-drums">
      <circle cx={DRUM_CENTER[0]} cy={DRUM_CENTER[1]} r={DRUM_RADIUS} fill="none" stroke="#B8342A" strokeWidth={2.4} opacity={0.7} />
      <circle cx={DRUM_CENTER[0]} cy={DRUM_CENTER[1]} r={DRUM_RADIUS} fill="none" stroke="#E8C060" strokeWidth={0.6} strokeDasharray="2 5" />
      {DRUMS.map((p, k) => <Drum key={k} at={p} k={k} />)}
    </g>
  )
}

const BREATH = (
  <>
    <path d={BOLT_GLOW} fill="url(#thunder-flash)" opacity={0.6} />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={BOLT} stroke="#FFE068" strokeWidth={7} opacity={0.4} />
      <path d={BOLT_FORKS} stroke="#FFE068" strokeWidth={3.4} opacity={0.4} />
      <path d={BOLT} stroke="#FFFFF0" strokeWidth={2.2} />
      <path d={BOLT_FORKS} stroke="#FFFFF0" strokeWidth={1} />
    </g>
    <circle cx={MOUTH[0]} cy={MOUTH[1]} r="22" fill="url(#thunder-flash)" />
  </>
)

/**
 * Dragão do trovão: o deus do monte Mimoro, que o Nihon Shoki descreve como uma grande serpente que trovejava de olhos
 * faiscando. Usa o corpo do Ryū (RyuLook), o dragão serpentino japonês de quatro patas: as mesmas 28 vértebras, a
 * cabeça com galhada, juba, bigodes e barba e as patas de garra de águia, aqui amarelo-ouro com listras de tigre (a
 * pele do Raijin) e juba azul de tempestade. Ele voa baixo sobre os arrozais e o corpo inteiro ondula.
 *
 * O cenário é Asuka (Asuka.tsx). Acima de LURE da vida é a isca: o palanquim fechado em que os sacerdotes o levaram,
 * com a luz do deus vazando pelas frestas; o primeiro golpe estoura as tábuas e ele sai trovejando; curado de volta,
 * encolhe para dentro e o palanquim se refaz. Na tempestade os raios correm entre as pontas da galhada, faíscas de
 * estática percorrem o dorso e o contorno acende a cada clarão. A cada faixa a carga se apaga como a do Ryū (cortes,
 * galhada quebrada, bigode cortado, juba rasgada, voo baixo e olho semicerrado); exausto (≤25%) aparece a lápide de
 * Sugaru (Stele). Derrotado, ele cai estendido sobre ela e fica preso na fenda, enlameado, soltando as últimas faíscas.
 *
 * No golpe do aluno ele aperta o olho e a mandíbula e escamas, faíscas e sangue voam do flanco; no ataque ele ruge, o
 * anel de tambores do trovão gira atrás da cabeça e o raio sai da boca em direção ao aluno.
 */
export function ThunderDragon({ hp, max, event }: { hp: number; max: number; event: DragonEvent | null }) {
  const s = stageOf(hp, max)
  const lure = max > 0 && hp / max > LURE
  const reveal = useTurnOn(!lure, REVEAL_MS)
  const hide = useTurnOn(lure, HIDE_MS)
  const shown = !lure || hide
  const fighter = useRef<SVGGElement>(null)
  const body = useRef<SVGGElement>(null)
  const jaw = useRef<SVGGElement>(null)
  const ear = useRef<SVGGElement>(null)
  const pupil = useRef<SVGEllipseElement>(null)
  const bends = FLYING.map((bend, i) => bend + (FALLEN[i] - bend) * DROOP[s])
  const headings = bends.map((_, i) => bends.slice(0, i + 1).reduce((sum, b) => sum + b, 0))
  const root = ROOT[0].map((v, k) => v + (ROOT[1][k] - v) * DROOP[s]) as Pt
  const every = flashEvery(s, lure)
  const motion = { '--amp': AMPLITUDE[s], '--cycle': `${CYCLE[s]}s`, '--every': `${every}s` } as CSSProperties
  // Juntas da espinha no quadro, para o que fica fora da cadeia (golpe, pingos, poeira da queda) seguir o corpo.
  const spine = headings.reduce<Pt[]>((list, h) => [...list, add(list[list.length - 1], polar(L, h))], [root])
  const flank = (i: number, k: number) => add(spine[i], add(polar(L / 2, headings[i]), polar(HALF[i] * k, headings[i] + 90)))
  // Pingos de chuva só onde o ventre está virado para baixo.
  const drips = SEGMENTS.map((_, i) => i).filter((i) => i % 3 === 1 && Math.sin(((headings[i] + 90) * Math.PI) / 180) > 0.3).map((i) => flank(i, 0.9))
  const hit = event?.kind === 'hit' ? event.id : null
  const attack = event?.kind === 'attack' ? event.id : null
  const { skin, belly, edge } = LOOK

  useEffect(() => {
    if (!event || STILL || lure) return
    fighter.current?.animate(event.kind === 'hit' ? HIT : LUNGE, { duration: event.kind === 'hit' ? 350 : 500, easing: 'ease-in-out' })
    jaw.current?.animate(event.kind === 'hit' ? CLENCH : ROAR, { duration: event.kind === 'hit' ? 400 : 900, easing: 'ease-in-out' })
    if (event.kind === 'hit') ear.current?.animate(EAR_FLAT, { duration: 700, easing: 'ease-out' })
    if (event.kind === 'hit') body.current?.animate(RECOIL, { duration: 600, easing: 'ease-out' })
    else pupil.current?.animate(PUPIL_SLIT, { duration: 900, easing: 'ease-in-out' })
  }, [event, lure])

  return (
    <RyuLook.Provider value={LOOK}>
      <svg className={`ryu thunder ${s === 4 ? 'dead' : ''}`} style={motion} viewBox="0 0 680 330" role="img"
        aria-label={lure ? `Palanquim fechado no dique dos arrozais de Asuka, com a luz do trovão vazando, com ${hp} de ${max} pontos de vida` : `Dragão do trovão com ${hp} de ${max} pontos de vida`}>
        <RyuDefs />
        <defs>
          <radialGradient id="thunder-flash">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
            <stop offset=".4" stopColor="#FFF2A0" stopOpacity={0.4} />
            <stop offset="1" stopColor="#FFE060" stopOpacity={0} />
          </radialGradient>
          <filter id="thunder-soft" x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        <Asuka s={s} lure={lure} event={event} />
        {(lure || reveal) && <Palanquin state={reveal ? 'burst' : hide ? 'return' : 'closed'} />}
        {s >= 3 && !lure && <Stele s={s} />}

        {/* Sombra no arrozal: mais nítida onde o corpo passa perto do chão. */}
        {shown && (
          <g filter="url(#thunder-soft)">
            {spine.filter((_, i) => i % 3 === 0).map(([x, y], i) => (
              <ellipse key={i} cx={num(x)} cy="282" rx="16" ry="3.4" fill="#1A1208" opacity={num(Math.max(0.06, 0.34 - (282 - y) / 600))} />
            ))}
          </g>
        )}

        {shown && (
          <g ref={fighter}>
            <g className={reveal ? 'thunder-emerge' : hide ? 'thunder-retreat' : undefined}>
              <g className="ryu-root" ref={body} style={{ transform: `translate(${num(root[0])}px, ${num(root[1])}px)` }}>
                <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="far" />
                <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="body" />
                <Spine s={s} bends={bends} headings={headings} every={every} attack={attack} layer="near" />
                <RyuHead s={s} lure={false} hit={hit} attack={attack} every={every} jaw={jaw} ear={ear} pupil={pupil} behind={<Drums attack={attack} />} breath={BREATH} />
              </g>

              {/* Pingos da chuva escorrendo do ventre enquanto chove. */}
              {s < 3 && (
                <g>
                  {drips.map(([x, y], k) => <path key={k} className="ryu-drip" d={`M${num(x)} ${num(y)}q1.4 3 0 4.6q-1.4 -1.6 0 -4.6Z`} fill="#DCE8E4" style={{ '--i': k } as CSSProperties} />)}
                </g>
              )}
            </g>

            {/* Golpe no flanco: impacto, descarga de faíscas, escamas voando e respingos de chuva e sangue. */}
            {hit !== null && !lure && (
              <g key={hit} transform={`translate(${pt(flank(HIT_AT, 0))})`}>
                <path className="ryu-impact" d={IMPACT} fill="#FFF6D8" stroke="#F5C03A" strokeWidth={1} />
                {s < 3 && (
                  <g className="ryu-impact" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path d={DISCHARGE} stroke="#FFE068" strokeWidth={2.6} opacity={0.5} />
                    <path d={DISCHARGE} stroke="#FFFFF0" strokeWidth={0.9} />
                  </g>
                )}
                {SHARDS.map(({ x, y, r }, k) => (
                  <path key={k} className="ryu-shard" d={SCALE_SHARD} fill={k % 3 ? skin[s] : belly[s]} stroke={edge} strokeWidth={0.5}
                    style={{ '--x': `${num(x)}px`, '--y': `${num(y)}px`, '--r': `${num(r)}deg` } as CSSProperties} />
                ))}
                {SPLASH.map(({ x, y, r }, k) => (
                  <circle key={k} className="ryu-shard" r={num(r)} fill={s >= 1 && k % 3 === 0 ? BLOOD : '#E6F0EC'}
                    style={{ '--x': `${num(x)}px`, '--y': `${num(y)}px`, '--r': '0deg' } as CSSProperties} />
                ))}
              </g>
            )}

            {/* A cada faixa perdida, escamas se soltam e caem girando no arrozal. */}
            {!lure && s > 0 && (
              <g key={`shed-${s}`}>
                {SHED.map(([i, dx, turn], k) => (
                  <g key={k} transform={`translate(${pt(flank(i, 0.3))})`}>
                    <path className="ryu-shed" d={SCALE_SHARD} fill={k % 3 ? skin[s] : belly[s]} stroke={edge} strokeWidth={0.5}
                      style={{ '--x': `${num(dx)}px`, '--r': `${num(turn)}deg`, '--i': k } as CSSProperties} />
                  </g>
                ))}
              </g>
            )}

            {/* Na derrota: lama espirrando onde o corpo bate, fumaça do couro chamuscado e as últimas faíscas fugindo. */}
            {s === 4 && (
              <g>
                {spine.filter((_, i) => i % 4 === 2).map((p, i) => (
                  <g key={i} transform={`translate(${pt(add(p, [0, 16]))})`}>
                    {DUST.map(([x, y, r], k) => <path key={k} className="ryu-dust" d={blob([x, y], r, r * 0.55, 3900 + i * 10 + k, 0.4)} fill="#6A5A40" style={{ '--i': k } as CSSProperties} />)}
                  </g>
                ))}
                {spine.filter((_, i) => i % 6 === 3).map((p, i) => (
                  <path key={i} className="ryu-steam" d={blob(add(p, [0, -10]), 10, 5, 3950 + i * 9, 0.45)} fill="#D8D4C8" style={{ '--i': i } as CSSProperties} />
                ))}
                {FIZZLE.map(([i, dy], k) => (
                  <path key={k} className="thunder-fizzle" d={jagged(add(flank(i, -0.6), [0, dy]), add(flank(i, -0.6), [6, dy - 10]), 3, 5, 3970 + k * 4)}
                    fill="none" stroke="#FFF2A0" strokeWidth={0.9} style={{ '--i': k } as CSSProperties} />
                ))}
              </g>
            )}
          </g>
        )}

        {s === 4 && <Stele s={s} front />}
        <Asuka s={s} lure={lure} event={event} front />
      </svg>
    </RyuLook.Provider>
  )
}
