import { useContext } from 'react'
import { noise, num, pt, STILL, type Pt } from '../../battle/art'
import { vars, Wounded } from '../../monsters/dracolich/wounded'
import { H, pick, W } from '../graveyard/layout'
import { Flying } from './Birds'
import { figure, POSES } from './Corpse'
import { BARK, BLOOD, BONE, GLOW, longBone, skull, VENOM, VENOM_LIT } from './layout'

/*
 * O que o cenário responde a cada lance: no ataque, o fogo verde dele acende a cena inteira; no golpe, o corpo pesado
 * estremece o chão e o teto solta lascas, ossos e seiva, com os corvos levantando voo. Derrotado, a luz rompe o teto e
 * sobem as almas dos que ele sugava.
 */
export const OMEN_DEFS = (
  <>
    <radialGradient id="nastrond-firelight" cx=".22" cy=".55" r=".85">
      <stop offset="0" stopColor="#E9FFD8" stopOpacity={0.75} />
      <stop offset=".3" stopColor="#7CF07A" stopOpacity={0.4} />
      <stop offset="1" stopColor={VENOM} stopOpacity={0} />
    </radialGradient>
    <linearGradient id="nastrond-breach" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#FBFFE8" stopOpacity={0.75} />
      <stop offset=".6" stopColor="#E4F8D0" stopOpacity={0.28} />
      <stop offset="1" stopColor="#D8F2C8" stopOpacity={0} />
    </linearGradient>
    <radialGradient id="nastrond-day">
      <stop offset="0" stopColor="#FBFFE8" stopOpacity={0.5} />
      <stop offset="1" stopColor="#D8F2C8" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="nastrond-soul" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#F6FFE8" stopOpacity={0.95} />
      <stop offset=".5" stopColor="#BFEFC0" stopOpacity={0.6} />
      <stop offset="1" stopColor="#8FD8A0" stopOpacity={0} />
    </linearGradient>
  </>
)

// Lasca comprida de madeira: rachada nas duas pontas e com a fibra ao longo.
const splinter = (s: number, seed: number) => {
  const j = (i: number) => (noise(seed + i) - 0.5) * s * 0.5
  return {
    body: `M${num(-s * 0.2)} ${num(-s * 2.2)}L${num(s * 0.12)} ${num(-s * 1.5 + j(1))}L${num(s * 0.3)} ${num(-s * 1.9)}L${num(s * 0.42)} ${num(s * 0.6 + j(2))}L${num(s * 0.2)} ${num(s * 2.3)}L${num(s * 0.02)} ${num(s * 1.4 + j(3))}L${num(-s * 0.2)} ${num(s * 1.9)}L${num(-s * 0.38)} ${num(-s * 0.4 + j(4))}Z`,
    fiber: `M${num(-s * 0.1)} ${num(-s * 1.6)}L${num(-s * 0.06)} ${num(s * 1.3)}M${num(s * 0.16)} ${num(-s * 1.1)}L${num(s * 0.2)} ${num(s * 1.1)}`,
  }
}
// O que despenca do teto num golpe: x, altura de onde sai, tamanho, giro e atraso.
const RUBBLE = Array.from({ length: 26 }, (_, k) => ({
  x: 14 + (k / 25) * (W - 28) + (noise(24000 + k) - 0.5) * 20,
  y: 16 + noise(24030 + k) * 20,
  size: pick(24060 + k, 2.4, 6),
  spin: (noise(24090 + k) - 0.5) * 620,
  delay: noise(24120 + k) * 0.45,
  kind: k % 5,
  shard: splinter(pick(24060 + k, 2.4, 6), 24320 + k * 7),
}))
// Poeira só onde caem os pedaços maiores.
const DUST = RUBBLE.filter(({ size }) => size > 5)
const DROPS = Array.from({ length: 22 }, (_, k): [Pt, number, number] => [[noise(24200 + k) * W, 24 + noise(24230 + k) * 26], pick(24260 + k, 0.8, 1.7), noise(24290 + k) * 0.7])
// De onde os corvos levantam voo e para onde vão.
const STARTLED: [Pt, Pt][] = [[[128, 76], [-150, -70]], [[176, 84], [-120, -90]], [[362, 52], [90, -60]], [[420, 58], [150, -54]], [[250, 210], [-190, -150]], [[540, 200], [170, -170]], [[600, 150], [120, -130]]]

const THUMP = `M0 296Q${W / 2} 291 ${W} 296`

function Tremor({ censored }: { censored: boolean }) {
  return (
    <g>
      {DUST.map(({ x, y, size, delay }, k) => <ellipse key={k} className="nastrond-dust" cx={num(x)} cy={num(y + 6)} rx={num(size * 3)} ry={num(size * 4)} fill="url(#nastrond-fog)" style={vars({ '--d': `${delay.toFixed(2)}s` })} />)}
      {RUBBLE.map(({ x, y, size, spin, delay, kind, shard }, k) => (
        <g key={k} transform={`translate(${num(x)} ${num(y)})`}>
          <g className="nastrond-rubble" style={vars({ '--drop': `${num(302 - y)}px`, '--spin': `${num(spin)}deg`, '--d': `${delay.toFixed(2)}s` })}>
            {kind === 0
              ? <path d={longBone([0, 0], size * 2.6, 20, size * 0.26)} fill={BONE.lit} stroke="#0B0E09" strokeWidth={0.6} />
              : (
                <>
                  <path d={shard.body} fill={kind < 3 ? '#A9835A' : BARK.lit} stroke="#0B0E09" strokeWidth={0.6} strokeLinejoin="round" />
                  <path d={shard.fiber} stroke={kind < 3 ? '#4A3020' : BARK.dark} strokeWidth={0.5} />
                </>
              )}
          </g>
        </g>
      ))}
      {DROPS.map(([p, r, d], k) => (
        <path key={k} className="nastrond-bloodrain" d={`M${pt(p)}c${num(-r)} ${num(r * 2)} ${num(-r)} ${num(r * 3.4)} 0 ${num(r * 3.6)}c${num(r)} ${num(-r * 0.2)} ${num(r)} ${num(-r * 1.6)} 0 ${num(-r * 3.6)}Z`} fill={censored ? VENOM : BLOOD.lit} style={vars({ '--drop': `${num(300 - p[1])}px`, '--d': `${d.toFixed(2)}s` })} />
      ))}
      {STARTLED.map(([[x, y], [dx, dy]], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <g className="nastrond-startle" style={vars({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--d': `${(k * 0.07).toFixed(2)}s` })}><Flying k={1.05} seed={24400 + k} /></g>
        </g>
      ))}
      <path className="nastrond-thump" d={THUMP} fill="none" stroke={VENOM_LIT} strokeWidth={2} />
    </g>
  )
}

/** Clarão do fogo dele sobre o cenário e, no golpe, o que cai do teto. Remonta a cada lance, para recomeçar. */
export function Reaction({ censored }: { censored: boolean }) {
  const { event } = useContext(Wounded)
  if (event == null || STILL) return null
  return event.kind === 'attack'
    ? <rect key={event.id} className="nastrond-firelight" width={W} height={H} fill="url(#nastrond-firelight)" />
    : <g key={event.id}><Tremor censored={censored} /></g>
}

// Rasgos no teto por onde a luz desce, do alto ao chão.
const BREACHES: [number, number, number, number][] = [[196, 236, 120, 250], [300, 322, 272, 340], [372, 430, 380, 520], [520, 544, 560, 640]]
/** Alma de um devorado: o corpo de luz, que se desfaz em fio da cintura para baixo. */
const SOULS = Array.from({ length: 11 }, (_, k) => {
  const at: Pt = [44 + k * 60 + (noise(24500 + k) - 0.5) * 30, 268 + noise(24520 + k) * 18]
  const size = pick(24540 + k, 0.8, 1.25)
  const body = figure(at, size, k % 3 ? POSES.plead : POSES.wade, {}, 24560 + k, false)
  const face = skull([at[0] + (k % 3 ? -1 : 3) * size, at[1] - 19 * size], 2.6 * size)
  const veil = `M${num(at[0] - 4 * size)} ${num(at[1] - 9 * size)}C${num(at[0] - 7 * size)} ${num(at[1] + 6 * size)} ${num(at[0] + 3 * size)} ${num(at[1] + 14 * size)} ${num(at[0] - 3 * size)} ${num(at[1] + 34 * size)}C${num(at[0] + 7 * size)} ${num(at[1] + 18 * size)} ${num(at[0] + 7 * size)} ${num(at[1] + 4 * size)} ${num(at[0] + 4 * size)} ${num(at[1] - 9 * size)}Z`
  // Só da cintura para cima: as pernas são o véu.
  return { body: body.skin.split('Z').slice(0, 8).join('Z') + 'Z', veil, face, dur: pick(24600 + k, 7, 12), delay: noise(24620 + k) * 8, sway: (noise(24640 + k) - 0.5) * 34 }
})
const MOTES = Array.from({ length: 60 }, (_, k) => `M${num(noise(24700 + k) * W)} ${num(120 + noise(24800 + k) * 180)}h.01`).join('')

/** Com ele morto: a luz do mundo de cima entra pelos rasgos e as almas sobem por ela. */
export function Release() {
  return (
    <g className="nastrond-release">
      <ellipse cx={GLOW[0] + 130} cy={40} rx={360} ry={150} fill="url(#nastrond-day)" />
      {BREACHES.map(([a, b, c, d], k) => (
        <g key={k} fill="url(#nastrond-breach)" opacity={0.7}>
          {!STILL && <animate attributeName="opacity" values="0.45;0.8;0.45" dur={`${5 + k * 1.3}s`} repeatCount="indefinite" />}
          {[0, 0.14, 0.27, 0.38].map((u) => {
            const [top, foot] = [(b - a) * u, (d - c) * u]
            return <path key={u} d={`M${num(a + top)} -4L${num(b - top)} -4L${num(d - foot)} 300H${num(c + foot)}Z`} opacity={0.3} />
          })}
        </g>
      ))}
      {SOULS.map(({ body, veil, face, dur, delay, sway }, k) => (
        <g key={k} opacity={STILL ? 0.6 : 0}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 10;${num(sway)} -110;${num(-sway * 0.4)} -250`} dur={`${num(dur)}s`} begin={`${num(-delay)}s`} repeatCount="indefinite" />}
          {!STILL && <animate attributeName="opacity" values="0;0.85;0.7;0" keyTimes="0;0.16;0.6;1" dur={`${num(dur)}s`} begin={`${num(-delay)}s`} repeatCount="indefinite" />}
          <path d={veil} fill="url(#nastrond-soul)" />
          <path d={body} fill="#E4FBD8" opacity={0.75} />
          <path d={face.bone} fill="#F6FFE8" />
          <path d={face.dark} fill="#4E7A5E" opacity={0.8} />
        </g>
      ))}
      <path d={MOTES} stroke="#F6FFE0" strokeWidth={1.6} strokeLinecap="round" opacity={0.7}>
        {!STILL && <animateTransform attributeName="transform" type="translate" values="0 40;8 -160" dur="16s" repeatCount="indefinite" />}
        {!STILL && <animate attributeName="opacity" values="0;0.8;0" dur="16s" repeatCount="indefinite" />}
      </path>
    </g>
  )
}
