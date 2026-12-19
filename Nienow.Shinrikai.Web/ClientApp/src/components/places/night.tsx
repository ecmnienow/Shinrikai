import type { CSSProperties, ReactNode } from 'react'
import { noise, num, pt, useDef, type Pt } from '../battle/art'
import type { Season } from './season'

/**
 * Noite dos lugares, em três camadas (svgs de classe place-night) que só mudam de opacidade quando a raiz ganha a
 * classe night: o véu que escurece o céu; a tinta azul que multiplica a cena inteira, vazada onde há luz acesa; e, por
 * cima de tudo, as luzes (lua, estrelas, lanternas e o que mais o lugar tiver). Nenhuma cor da cena é trocada: escurecer
 * milhares de elementos por transição repintaria tudo a cada quadro.
 */
const [W, H] = [1280, 720]
const WARM = '#FFD08A'
// Gradiente de luz quente das lanternas, para o que o lugar desenhar dentro de NightLights.
export const GLOW = 'place-night-glow'

export const NightVeil = () => <rect width={W} height={H} fill="#0A1030" opacity={0.72} />

/** Poça de luz: centro, raios e quanto da tinta ela tira. */
export type Pool = [Pt, number, number, number]

/** sky: até que altura a tinta escurece mais, onde o céu não tem svg próprio para o véu ficar entre ele e o resto. */
export function NightTint({ pools, sky }: { pools: Pool[]; sky?: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('place-night-pool')}>
          <stop offset="0" stopColor="#000000" />
          <stop offset="0.55" stopColor="#000000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={def.id('place-night-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A1030" stopOpacity="0.8" />
          <stop offset="0.7" stopColor="#0A1030" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0A1030" stopOpacity="0" />
        </linearGradient>
        <mask id={def.id('place-night-mask')} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <rect width={W} height={H} fill="#FFFFFF" />
          {pools.map(([[x, y], rx, ry, k], i) => <ellipse key={i} cx={num(x)} cy={num(y)} rx={rx} ry={ry} fill={def.url('place-night-pool')} opacity={k} />)}
        </mask>
      </defs>
      <g mask={def.url('place-night-mask')}>
        <rect width={W} height={H} fill="#34427A" />
        {sky && <rect width={W} height={sky} fill={def.url('place-night-sky')} />}
      </g>
    </g>
  )
}

/**
 * Estrelas espalhadas na caixa [x0, x1] x [0, depth], mais ralas para baixo, só onde clear deixa: a camada das luzes
 * fica na frente de tudo, então elas só cabem no trecho de céu que nada cobre.
 */
export const starField = (seed: number, [x0, x1]: Pt, depth: number, clear: (p: Pt) => boolean) =>
  Array.from({ length: 260 }, (_, k): Pt => [x0 + noise(k + seed) * (x1 - x0), noise(k + seed + 1) ** 1.4 * depth]).filter(clear)

// Lua: a cheia do outono (meigetsu) é a maior; na primavera vem enevoada (oborozuki) e no inverno é só um clarão atrás das nuvens.
const MOON_R = [12, 11, 15, 12]
const HALO_R = [96, 52, 64, 120]
const DISC_O = [0.85, 1, 1, 0.22]
const STARS_O = [0.45, 1, 0.9, 0]
const MARIA = 'M-5 -4a4 3 0 1 0 6 1a3 2 0 1 0 -6 -1M2 3a3 2.4 0 1 0 5 1.6a2 1.6 0 1 0 -5 -1.6M-6 4a2 1.6 0 1 0 3 1'

export const twinkle = (k: number, dur: number) => ({ animationDuration: `${dur}s`, animationDelay: `${-k * dur * 0.37}s` }) as CSSProperties

/** Estrelas (três grupos que piscam fora de passo), a lua da estação, o que o lugar acende (children) e as lanternas. */
export function NightLights({ s, moon, stars, lamps, children }: { s: Season; moon: Pt; stars: Pt[]; lamps: Pt[]; children?: ReactNode }) {
  const def = useDef()
  const starPath = (part: number, big: boolean) => stars.filter((_, k) => k % 3 === part && (noise(k + 7002) < 0.16) === big).map((p) => `M${pt(p)}h.01`).join('')
  return (
    <g strokeLinecap="round" fill="none">
      <defs>
        <radialGradient id={def.id('place-night-halo')}>
          <stop offset="0" stopColor="#F4F0DC" stopOpacity="0.7" />
          <stop offset="0.3" stopColor="#C8D4F0" stopOpacity="0.28" />
          <stop offset="1" stopColor="#C8D4F0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={def.id(GLOW)}>
          <stop offset="0" stopColor={WARM} stopOpacity="0.75" />
          <stop offset="0.4" stopColor={WARM} stopOpacity="0.25" />
          <stop offset="1" stopColor={WARM} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g opacity={STARS_O[s]}>
        {[0, 1, 2].map((k) => (
          <g key={k} className="place-night-twinkle" style={twinkle(k, 3.4 + k * 1.1)}>
            <path d={starPath(k, false)} stroke="#E4ECFF" strokeWidth={1.1} />
            <path d={starPath(k, true)} stroke="#FFFFFF" strokeWidth={1.9} />
          </g>
        ))}
      </g>
      <circle cx={moon[0]} cy={moon[1]} r={HALO_R[s]} fill={def.url('place-night-halo')} />
      <g transform={`translate(${pt(moon)}) scale(${MOON_R[s] / 12})`} opacity={DISC_O[s]}>
        <circle r="12" fill="#F6F2DE" />
        <path d={MARIA} fill="#C9C6B4" opacity={0.55} transform="scale(1.3)" />
      </g>
      {children}
      {lamps.map(([x, y], k) => <circle key={k} cx={num(x)} cy={num(y)} r="9" fill={def.url(GLOW)} />)}
      <path d={lamps.map((p) => `M${pt(p)}h.01`).join('')} stroke="#FFF0C8" strokeWidth={2.2} />
    </g>
  )
}
