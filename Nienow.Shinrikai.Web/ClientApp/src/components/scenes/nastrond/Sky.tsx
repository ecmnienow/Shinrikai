import { blob, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { H, pick, poly, W } from '../graveyard/layout'
import { BARK, bundle, curve, danglers, GLOW, oozes, scatter, tube, VENOM, type Spine } from './layout'

/*
 * O alto de Náströnd: não há céu, "longe do sol" (Völuspá 38). É o avesso do mundo, com a névoa acesa por baixo pelo
 * veneno, e por cima o teto de raízes de Yggdrasil, por onde vaza uma luz fria. No ar, a poeira de osso, o bando de corvos
 * e, muito longe, outras raízes que descem até o chão como colunas.
 */
export const SKY_DEFS = (
  <>
    <linearGradient id="nastrond-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#060B0A" />
      <stop offset=".25" stopColor="#12211C" />
      <stop offset=".55" stopColor="#2B4A3C" />
      <stop offset=".8" stopColor="#557C61" />
      <stop offset="1" stopColor="#7FA57C" />
    </linearGradient>
    <radialGradient id="nastrond-glow">
      <stop offset="0" stopColor="#F2FFD8" stopOpacity={0.85} />
      <stop offset=".12" stopColor="#D2F5B0" stopOpacity={0.6} />
      <stop offset=".4" stopColor="#93CF8A" stopOpacity={0.28} />
      <stop offset="1" stopColor="#6FB074" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="nastrond-gore-glow">
      <stop offset="0" stopColor="#B5402E" stopOpacity={0.5} />
      <stop offset=".5" stopColor="#7A231C" stopOpacity={0.24} />
      <stop offset="1" stopColor="#5A1614" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="nastrond-shaft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#D8F2D0" stopOpacity={0.3} />
      <stop offset="1" stopColor="#D8F2D0" stopOpacity={0} />
    </linearGradient>
    <linearGradient id="nastrond-cloud" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0B1512" />
      <stop offset=".6" stopColor="#1E352B" />
      <stop offset="1" stopColor="#6C9A74" />
    </linearGradient>
    <linearGradient id="nastrond-pillar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#13211B" />
      <stop offset=".6" stopColor="#37564A" />
      <stop offset="1" stopColor="#5F8A6B" />
    </linearGradient>
    <linearGradient id="nastrond-vault" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#040706" />
      <stop offset="1" stopColor="#1B2A23" />
    </linearGradient>
    <radialGradient id="nastrond-vignette" cx=".42" cy=".62" r=".75">
      <stop offset=".55" stopColor="#020403" stopOpacity={0} />
      <stop offset="1" stopColor="#020403" stopOpacity={0.7} />
    </radialGradient>
  </>
)

// Feixes da luz que vaza por entre as raízes: alto e pé de cada um.
const SHAFTS: [Pt, Pt, number][] = [[[404, 40], [330, 420], 0.9], [[452, 60], [470, 600], 0.55], [[96, 128], [20, 150], 0.7], [[560, 580], [610, 668], 0.5]]
// Poeira de osso em suspensão: dois grãos num traço só, repetido uma tela acima para a queda não ter emenda.
const DUST = (n: number, seed: number) => {
  const one = (dy: number) => Array.from({ length: n }, (_, k) => `M${num(noise(seed + k) * W)} ${num(noise(seed + k + 300) * H + dy)}h.01`).join('')
  return one(0) + one(-H)
}
const FALLS: [string, number, number, number][] = [[DUST(46, 6000), 0.9, 34, 26], [DUST(26, 6700), 1.5, 21, -34]]

const BIRD = 'M-4 0.4C-2.8 -1.8 -1.2 -1.6 0 0C1.2 -1.6 2.8 -1.8 4 0.4C2.6 -0.6 1.2 -0.4 0 1C-1.2 -0.4 -2.6 -0.6 -4 0.4Z'
// Bando que gira longe, sobre o salão: cada metade num compasso de asa.
const FLOCK = [0, 1].map((half) => Array.from({ length: 21 }, (_, k): Pt => {
  const [a, r] = [noise(6900 + k * 2 + half) * Math.PI * 2, 0.35 + noise(6950 + k * 2 + half) * 0.65]
  return [Math.cos(a) * 58 * r, Math.sin(a) * 15 * r - Math.cos(a) * 9 * r]
}))

export function Sky({ censored }: { censored: boolean }) {
  return (
    <g>
      <rect width={W} height={H} fill="url(#nastrond-sky)" />
      <ellipse cx={GLOW[0]} cy={GLOW[1]} rx={330} ry={150} fill="url(#nastrond-glow)" />
      {/* Do outro lado, o vapor vermelho da carniça. */}
      <ellipse cx={590} cy={262} rx={210} ry={96} fill="url(#nastrond-gore-glow)" opacity={censored ? 0.25 : 1} />
      {SHAFTS.map(([[a, b], [c, d], o], k) => <path key={k} d={poly([[a, -4], [b, -4], [d, 292], [c, 292]])} fill="url(#nastrond-shaft)" opacity={o} />)}
    </g>
  )
}

/** Poeira e corvos, soltos do parallax. */
export const Air = () => (
  <g>
    {FALLS.map(([d, w, dur, dx], k) => (
      <path key={k} d={d} stroke="#DDF0CC" strokeWidth={w} strokeLinecap="round" opacity={0.34 - k * 0.1}>
        {!STILL && <animateTransform attributeName="transform" type="translate" from="0 0" to={`0 ${H}`} dur={`${dur}s`} repeatCount="indefinite" />}
        {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} 0;0 0`} dur={`${dur / 2}s`} additive="sum" repeatCount="indefinite" />}
      </path>
    ))}
    <g transform="translate(520 92)" fill="#0A1210" opacity={0.8}>
      {FLOCK.map((birds, half) => (
        <g key={half}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-34 9;-60 -4;-28 -14;0 0" dur="17s" begin={`${-half * 1.4}s`} calcMode="spline" keyTimes="0;0.25;0.5;0.75;1" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1;.4 0 .6 1" repeatCount="indefinite" />}
          {birds.map((p, k) => <path key={k} d={BIRD} transform={`translate(${pt(p)}) scale(${num(pick(7000 + k, 0.6, 1.2))})`} />)}
        </g>
      ))}
    </g>
  </g>
)

// Bancos de nuvem baixa, com a barriga acesa pelo clarão.
const BANKS: [Pt, number, number, number][] = [[[106, 78], 88, 17, 1], [[250, 44], 120, 15, 0.9], [[420, 88], 104, 19, 0.85], [[560, 56], 108, 16, 1], [[330, 128], 96, 12, 0.55], [[600, 140], 74, 10, 0.5], [[90, 150], 82, 11, 0.5]]
const PUFFS = ([[x, y], rx, ry]: [Pt, number, number, number], seed: number) =>
  Array.from({ length: 7 }, (_, k) => blob([x + (k / 6 - 0.5) * rx * 1.5, y + (noise(seed + k) - 0.6) * ry * 0.7], rx * pick(seed + k + 20, 0.24, 0.42), ry * pick(seed + k + 40, 0.6, 1), seed + k * 13, 0.35)).join('')
export const CLOUD_LAYER = (
  <g>
    {BANKS.map((b, k) => <path key={k} d={PUFFS(b, 7100 + k * 60)} fill="url(#nastrond-cloud)" opacity={b[3] * 0.62} />)}
    <path d={BANKS.map(([[x, y], rx, ry]) => `M${num(x - rx * 0.7)} ${num(y + ry * 0.5)}q${num(rx * 0.3)} ${num(ry * 0.5)} ${num(rx * 0.6)} ${num(ry * 0.15)}t${num(rx * 0.7)} 0`).join('')} fill="none" stroke="#B9E0AE" strokeWidth={1.4} strokeLinecap="round" opacity={0.18} />
  </g>
)

// Raízes distantes: colunas que descem do teto e se abrem no chão, meio comidas pela névoa.
const PILLARS: Spine[] = [
  [[60, -10, 26], [66, 60, 17], [52, 130, 13], [58, 200, 15], [48, 262, 26]],
  [[176, -10, 12], [170, 70, 8], [182, 150, 6], [174, 220, 7], [180, 262, 13]],
  [[372, -10, 20], [388, 50, 13], [380, 130, 10], [394, 210, 11], [388, 262, 20]],
  [[486, -10, 9], [480, 80, 6], [490, 170, 5], [484, 262, 10]],
  [[618, -10, 30], [604, 60, 20], [622, 140, 15], [612, 214, 17], [622, 262, 30]],
]
const PILLAR_TUBES = PILLARS.map((s, k) => tube(s, 7400 + k * 40, 0.3))
export const PILLAR_LAYER = (
  <g>
    {PILLAR_TUBES.map((t, k) => (
      <g key={k} opacity={[1, 0.6, 0.85, 0.5, 1][k]}>
        <path d={t.body} fill="url(#nastrond-pillar)" />
        <path d={t.band(-1, -0.2)} fill="#0E1A15" opacity={0.3} />
        <path d={t.band(0.62, 1)} fill="#B5DBA8" opacity={0.3} />
        <path d={t.grain([-0.6, -0.2, 0.2, 0.5])} fill="none" stroke="#0E1A15" strokeWidth={0.8} opacity={0.35} />
      </g>
    ))}
  </g>
)

/*
 * O teto: raízes grossas que atravessam o alto do quadro, cruzadas, com as de trás mais claras; delas pendem radicelas,
 * barba-de-velho e os fios do veneno que ele deixou onde roeu.
 */
const BEAMS_BACK: Spine[] = [
  [[0, 20, 9], [90, 34, 12], [200, 18, 10], [330, 32, 13], [450, 16, 9], [560, 34, 12], [680, 20, 9]],
  [[0, 8, 12], [120, 2, 9], [260, 40, 7], [380, 8, 9], [520, 6, 11], [680, 8, 12]],
]
const BEAMS_FRONT: Spine[] = [
  [[0, 2, 17], [70, 14, 20], [170, 4, 17], [270, 10, 22], [370, -2, 16], [480, 14, 20], [590, 2, 18], [680, 2, 17]],
  [[0, 26, 5], [60, 4, 7], [140, 26, 6], [230, 34, 5], [300, 14, 7], [420, 26, 6], [500, 38, 4], [580, 20, 7], [680, 26, 5]],
]
const [VAULT_BACK, VAULT_FRONT] = [bundle(BEAMS_BACK, 7600, 0.34, [-0.5, 0, 0.5], true), bundle(BEAMS_FRONT, 7700, 0.3, [-0.7, -0.35, 0, 0.35], true)]
const UNDER = scatter([14, 24], [666, 24], 34, 7800, 16)
const MOSS = scatter([24, 22], [650, 24], 15, 7850, 22)
const SLIME = scatter([40, 24], [640, 24], 9, 7880, 30)
export const VAULT_LAYER = (
  <g>
    <path d={danglers(UNDER.filter((_, k) => k % 2), 74, 7900, 16)} fill="none" stroke="#2C4337" strokeWidth={1.1} strokeLinecap="round" />
    <path d={VAULT_BACK.body} fill="#2A4035" />
    <path d={VAULT_BACK.edge} fill="none" stroke="#101A16" strokeWidth={0.8} />
    {/* A luz vem de baixo, do veneno: a barriga das raízes é que acende. */}
    <path d={VAULT_BACK.shade} fill="#6F9A78" opacity={0.4} />
    <path d={VAULT_BACK.grain} fill="none" stroke="#101A16" strokeWidth={0.9} opacity={0.5} />
    <path d={danglers(UNDER.filter((_, k) => k % 2 === 0), 52, 7960, 12)} fill="none" stroke={BARK.dark} strokeWidth={1.8} strokeLinecap="round" />
    <path d={VAULT_FRONT.body} fill="url(#nastrond-vault)" />
    <path d={VAULT_FRONT.edge} fill="none" stroke="#020403" strokeWidth={1} />
    <path d={VAULT_FRONT.grain} fill="none" stroke="#000" strokeWidth={1} opacity={0.5} />
    <path d={VAULT_FRONT.grain} fill="none" stroke="#4E6B58" strokeWidth={0.6} opacity={0.4} transform="translate(0 0.9)" />
    {BEAMS_FRONT.map((s, k) => {
      const t = tube(s, 7700 + k * 31, 0.3, true)
      return <path key={k} d={t.band(-0.98, -0.6)} fill={BARK.rim} opacity={0.34} />
    })}
    {/* Barba-de-velho: leques de fios finos. */}
    <path d={MOSS.map(([x, y], k) => Array.from({ length: 6 }, (_, j) => `M${num(x + j * 1.6)} ${num(y)}q${num((noise(k * 9 + j) - 0.5) * 5)} ${num(9 + noise(k * 9 + j + 3) * 12)} ${num((noise(k * 9 + j + 5) - 0.5) * 3)} ${num(18 + noise(k * 9 + j + 7) * 26)}`).join('')).join('')} fill="none" stroke="#5E7F66" strokeWidth={0.5} opacity={0.7} />
    <path d={oozes(SLIME, 26, 1.5, 8000)} fill={VENOM} opacity={0.75} />
    <path d={SLIME.map(([x, y]) => `M${num(x - 0.5)} ${num(y + 2)}v7`).join('')} stroke="#E6FFD8" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
  </g>
)

/** Escurece as pontas do quadro, atrás do dragão, para o olhar ficar no meio. */
export const VIGNETTE = <rect width={W} height={H} fill="url(#nastrond-vignette)" />

/** Névoa rasteira entre dois planos: y, altura e quanto cobre. */
export const mist = (y: number, h: number, o: number, seed: number) => (
  <g fill="url(#nastrond-fog)" opacity={o}>
    {samples(4).map((u, k) => <ellipse key={k} cx={num(68 + u * 544)} cy={num(y + (noise(seed + k) - 0.5) * h * 0.6)} rx={num(68 + noise(seed + k + 9) * 0.1)} ry={num(h * pick(seed + k + 5, 0.7, 1.2))} transform={`translate(${num(68 + u * 544)} 0) scale(1.9 1) translate(${num(-68 - u * 544)} 0)`} />)}
    <path d={`${curve(samples(8).map((u, k): Pt => [u * W, k % 8 === 0 ? y : y + (noise(seed + k + 30) - 0.5) * h * 0.5]))}V${y + h * 1.6}H0Z`} fill="url(#nastrond-bank-fog)" />
  </g>
)
